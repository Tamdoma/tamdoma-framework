#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { LockOwner, SessionLockEvidenceInputs } from './adoption-lock-policy';
import {
  decideSessionLock,
  parseLockOwner,
  resolveSessionLockEvidence,
  sessionLockIdentity
} from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type { SnapshotAgent } from './command-boundaries';
import { CommandExecutionError } from './command-boundaries';
import type { HostEffects } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import { normalizeFilesystemPath } from './pair-discovery';
import { templateConfig } from './self-test-fixtures';
import { runSessionLockHandoverSelfTests } from './session-lock-handover-self-test';
import {
  acquireSessionLock,
  acquireSessionLockOrRequestWake,
  consumePendingWakeToken,
  createPendingWakeToken,
  liveSessionLockDirectory,
  ordinaryWakeRequested,
  releaseSessionLock
} from './session-lock';
import type { SessionLockHandle } from './session-lock';
import { assert, assertRejects, watchSourceSnapshotFixture } from './test-harness';
import { runWakeHost, watchLifecyclePath, watchMergeDrainPath } from './wake-actions';

async function acquireOperatorLock(effects: HostEffects): Promise<SessionLockHandle> {
  const result = await acquireSessionLock(effects, {
    currentSessionId: null,
    diagnosticsRunId: null,
    launchOwner: { kind: 'operator-shell-owned' },
    pairHostKind: 'watch',
    paneId: effects.paneId
  });
  if (result.kind !== 'acquired') throw new Error('Expected operator-owned fixture lock acquisition');
  return result.handle;
}

async function runOwnerReclaimSelfTest(root: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([
      [101, '2026-07-28T00:00:0101Z'],
      [202, '2026-07-28T00:00:0202Z']
    ])
  };
  const firstEffects = memoryLockEffects(root, 101, store);
  const first = await acquireOperatorLock(firstEffects);
  assert((await liveSessionLockDirectory(firstEffects)) === first.directory, 'expected a live lock directory');
  await assertRejects(async () => {
    await acquireOperatorLock(memoryLockEffects(root, 202, store));
  }, 'already owns Herdr session');
  store.processStartedAt.delete(101);
  assert((await liveSessionLockDirectory(firstEffects)) === null, 'expected a dead owner not to count as a live run');
  store.processStartedAt.set(202, '2026-07-28T00:00:0202Z');
  const reclaimed = await acquireOperatorLock(memoryLockEffects(root, 202, store));
  assert(reclaimed.owner.pid === 202, 'expected dead-owner lock reclaim');
  assert(
    !store.directories.has(reclaimed.pendingWakeDirectory),
    'expected dead-owner reclaim to drain any pending wake token'
  );
  await releaseSessionLock(reclaimed, memoryLockEffects(root, 202, store));
  assert(store.directories.size === 0, 'expected lock release');
  assert(first.owner.pid === 101, 'expected first lock owner fixture');
}

async function runPidReuseSelfTest(root: string): Promise<void> {
  const reuseStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[303, 'process-start-a']])
  };
  const original = await acquireOperatorLock(memoryLockEffects(root, 303, reuseStore));
  reuseStore.processStartedAt.set(303, 'process-start-b');
  const reusedPid = await acquireOperatorLock(
    memoryLockEffects(root, 404, {
      ...reuseStore,
      processStartedAt: new Map([...reuseStore.processStartedAt, [404, 'process-start-c']])
    })
  );
  assert(reusedPid.owner.pid === 404, 'expected PID reuse with a different creation time to be reclaimable');
  await releaseSessionLock(
    reusedPid,
    memoryLockEffects(root, 404, {
      ...reuseStore,
      processStartedAt: new Map([...reuseStore.processStartedAt, [404, 'process-start-c']])
    })
  );
  assert(original.owner.startedAt === 'process-start-a', 'expected lock owner to record OS process creation time');
}

async function runWakeTokenSelfTests(root: string): Promise<void> {
  const contendedStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([
      [501, 'start-501'],
      [502, 'start-502']
    ])
  };
  const contendedOwner = await acquireOperatorLock(memoryLockEffects(root, 501, contendedStore));
  const contended = await acquireSessionLockOrRequestWake(memoryLockEffects(root, 502, contendedStore));
  assert(
    contended.kind === 'contended' &&
      contended.owner.pid === contendedOwner.owner.pid &&
      contended.owner.sessionName === contendedOwner.owner.sessionName &&
      contendedStore.directories.has(contendedOwner.pendingWakeDirectory),
    'expected a contended wake to carry the incumbent and create a pending token'
  );
  await consumePendingWakeToken(contendedOwner.directory, memoryLockEffects(root, 501, contendedStore));
  assert(
    (await consumePendingWakeToken(contendedOwner.directory, memoryLockEffects(root, 501, contendedStore))).kind ===
      'none',
    'expected lock owner to drain the pending token'
  );
  await releaseSessionLock(contendedOwner, memoryLockEffects(root, 501, contendedStore));

  const beforeReleaseStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[601, 'start-601']])
  };
  const beforeRelease = await acquireOperatorLock(memoryLockEffects(root, 601, beforeReleaseStore));
  assert(
    (await consumePendingWakeToken(beforeRelease.directory, memoryLockEffects(root, 601, beforeReleaseStore))).kind ===
      'none',
    'expected empty final owner check'
  );
  await createPendingWakeToken(beforeRelease.directory, memoryLockEffects(root, 601, beforeReleaseStore));
  await releaseSessionLock(beforeRelease, memoryLockEffects(root, 601, beforeReleaseStore));
  assert(
    ordinaryWakeRequested(
      await consumePendingWakeToken(beforeRelease.directory, memoryLockEffects(root, 601, beforeReleaseStore))
    ),
    'expected token created between empty check and release to survive for post-release recheck'
  );

  const afterReleaseStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[701, 'start-701']])
  };
  const afterRelease = await acquireOperatorLock(memoryLockEffects(root, 701, afterReleaseStore));
  await releaseSessionLock(afterRelease, memoryLockEffects(root, 701, afterReleaseStore));
  await createPendingWakeToken(afterRelease.directory, memoryLockEffects(root, 701, afterReleaseStore));
  assert(
    ordinaryWakeRequested(
      await consumePendingWakeToken(afterRelease.directory, memoryLockEffects(root, 701, afterReleaseStore))
    ),
    'expected token created between release and post-release recheck to survive'
  );
}

// A pre-exec-root owner records the locale-formatted creation time the old probe returned. The
// unified probe reports the same instant as ISO-8601, so an exact comparison can never match and only
// the process-existence fallback can tell a live legacy owner from a dead one.
const LEGACY_OWNER_STARTED_AT = 'Sunday, August 2, 2026 17:30:30';

const LEGACY_OWNER_PROBED_STARTED_AT = '2026-08-02T15:30:30.3279550Z';

const LEGACY_OWNER_JSON = JSON.stringify({
  pid: 901,
  startedAt: LEGACY_OWNER_STARTED_AT,
  sessionName: 'fixture',
  socketPath: 'socket'
});

// The exec-root field is what attributes a lock to one repository. New locks must round-trip it, and
// locks written before it existed must still parse so a post-deploy driver refuses or reclaims them
// instead of crashing at the acquire site.
async function runLockSchemaSelfTest(root: string): Promise<void> {
  const schemaStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[801, 'start-801']])
  };
  const schemaEffects = memoryLockEffects(root, 801, schemaStore);
  const schemaHandle = await acquireOperatorLock(schemaEffects);
  const schemaOwnerPath = path.join(schemaHandle.directory, 'owner.json');
  const roundTripped = parseLockOwner(schemaStore.files.get(schemaOwnerPath) ?? '', schemaOwnerPath);
  assert(
    roundTripped.execRoot === normalizeFilesystemPath(root) &&
      roundTripped.paneId === schemaEffects.paneId &&
      roundTripped.ownership.kind === 'operator-shell-owned',
    `expected the current operator-owned lock schema, got ${JSON.stringify(roundTripped)}`
  );
  await releaseSessionLock(schemaHandle, schemaEffects);

  assert(
    parseLockOwner(LEGACY_OWNER_JSON, 'legacy-owner').ownership.kind === 'legacy',
    'expected a pre-ownership lock to parse only as legacy instead of throwing'
  );
}

// Deploy rollover: mutual exclusion must survive a lock written by the previous schema.
async function runLegacyLockRolloverSelfTest(root: string): Promise<void> {
  const legacyLiveStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([
      [901, LEGACY_OWNER_PROBED_STARTED_AT],
      [902, 'start-902']
    ])
  };
  const legacyLiveEffects = memoryLockEffects(root, 902, legacyLiveStore);
  const legacyIdentity = sessionLockIdentity(
    legacyLiveEffects.socketPath,
    legacyLiveEffects.temporaryDirectory,
    legacyLiveEffects.workspaceId
  );
  legacyLiveStore.directories.add(legacyIdentity.directory);
  legacyLiveStore.files.set(path.join(legacyIdentity.directory, 'owner.json'), LEGACY_OWNER_JSON);
  await assertRejects(async () => {
    await acquireOperatorLock(legacyLiveEffects);
  }, 'already owns Herdr session');

  const legacyDeadStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[902, 'start-902']])
  };
  const legacyDeadEffects = memoryLockEffects(root, 902, legacyDeadStore);
  legacyDeadStore.directories.add(legacyIdentity.directory);
  legacyDeadStore.files.set(path.join(legacyIdentity.directory, 'owner.json'), LEGACY_OWNER_JSON);
  const upgraded = await acquireOperatorLock(legacyDeadEffects);
  const upgradedOwner = parseLockOwner(
    legacyDeadStore.files.get(path.join(upgraded.directory, 'owner.json')) ?? '',
    'upgraded-owner'
  );
  assert(
    upgradedOwner.pid === 902 && upgradedOwner.execRoot === normalizeFilesystemPath(root),
    'expected reclaiming a dead legacy lock to rewrite it in the exec-root schema'
  );
  await releaseSessionLock(upgraded, legacyDeadEffects);
}

// Per-workspace drivers must coexist under one Herdr socket: the lock identity incorporates the
// workspace, so workspace A and workspace B acquire without contention and each owner record
// carries its own workspace.
async function runWorkspaceDisjointLockSelfTest(root: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([
      [111, 'start-111'],
      [222, 'start-222']
    ])
  };
  const effectsA = memoryLockEffects(root, 111, store, 'workspace-a');
  const effectsB = memoryLockEffects(root, 222, store, 'workspace-b');
  const lockA = await acquireOperatorLock(effectsA);
  const lockB = await acquireOperatorLock(effectsB);
  assert(lockA.directory !== lockB.directory, 'expected workspace-scoped lock identities to be disjoint');
  const ownerA = parseLockOwner(store.files.get(path.join(lockA.directory, 'owner.json')) ?? '', 'owner-a');
  const ownerB = parseLockOwner(store.files.get(path.join(lockB.directory, 'owner.json')) ?? '', 'owner-b');
  assert(
    ownerA.workspaceId === 'workspace-a' && ownerB.workspaceId === 'workspace-b',
    'expected each lock owner record to carry its own workspace'
  );
  await releaseSessionLock(lockB, effectsB);
  await releaseSessionLock(lockA, effectsA);
  assert(store.directories.size === 0, 'expected both workspace locks to release');
}

// The resolver is the single read/parse/probe chain shared by the observer and the prune exemption.
function runLockEvidenceSelfTest(root: string): void {
  const evidenceOwner: LockOwner = {
    pid: 1001,
    startedAt: 'start-1001',
    sessionName: 'fixture',
    socketPath: 'socket',
    workspaceId: 'workspace-1',
    execRoot: 'D:/repo',
    diagnosticsRunId: null,
    pairHostKind: 'watch',
    paneId: 'pane-driver',
    ownership: { kind: 'operator-shell-owned' }
  };
  const evidenceInputs = (
    readOwner: (ownerPath: string) => string | null,
    startedAt: string | undefined
  ): SessionLockEvidenceInputs => ({
    socketPath: path.join(root, 'sessions', 'evidence', 'herdr.sock'),
    temporaryDirectory: root,
    workspaceId: 'workspace-1',
    readOwner,
    processStartedAt: (): string | undefined => startedAt
  });

  assert(
    resolveSessionLockEvidence(evidenceInputs(() => null, undefined)).kind === 'absent',
    'expected a missing owner file to resolve as absent lock evidence'
  );
  assert(
    resolveSessionLockEvidence(evidenceInputs(() => '{not-json', undefined)).kind === 'unreadable',
    'expected an unparseable owner file to resolve as unreadable rather than throwing'
  );
  assert(
    resolveSessionLockEvidence(evidenceInputs(() => LEGACY_OWNER_JSON, LEGACY_OWNER_PROBED_STARTED_AT)).kind ===
      'legacy',
    'expected a pre-exec-root owner to resolve as legacy lock evidence'
  );
  assert(
    resolveSessionLockEvidence(evidenceInputs(() => JSON.stringify(evidenceOwner), undefined)).kind === 'stale',
    'expected a dead owner to resolve as stale lock evidence'
  );
  const liveEvidence = resolveSessionLockEvidence(
    evidenceInputs(() => JSON.stringify(evidenceOwner), evidenceOwner.startedAt)
  );
  assert(
    liveEvidence.kind === 'live' && liveEvidence.owner.pid === evidenceOwner.pid,
    `expected a matching start time to resolve as live lock evidence, got ${JSON.stringify(liveEvidence)}`
  );
  assert(
    resolveSessionLockEvidence(evidenceInputs(() => JSON.stringify(evidenceOwner), 'start-other')).kind === 'stale',
    'expected PID reuse with a different start time to resolve as stale, not live'
  );
}

export async function runLockSelfTests(root: string): Promise<void> {
  assert(
    decideSessionLock(undefined, false, { kind: 'reclaim-claimant' }).kind === 'acquire',
    'expected absent lock acquisition'
  );
  const owner: LockOwner = {
    pid: 1,
    startedAt: 'start',
    sessionName: 'fixture',
    socketPath: 'socket',
    workspaceId: 'workspace-1',
    execRoot: 'D:/repo',
    diagnosticsRunId: null,
    pairHostKind: 'watch',
    paneId: 'pane-driver',
    ownership: { kind: 'operator-shell-owned' }
  };
  assert(decideSessionLock(owner, true, { kind: 'reclaim-claimant' }).kind === 'refuse', 'expected live lock refusal');
  assert(
    decideSessionLock(owner, false, { kind: 'reclaim-claimant' }).kind === 'reclaim',
    'expected dead lock reclaim'
  );
  await runSessionLockHandoverSelfTests(root);
  await runOwnerReclaimSelfTest(root);
  await runPidReuseSelfTest(root);
  await runWakeTokenSelfTests(root);
  await runLockSchemaSelfTest(root);
  await runLegacyLockRolloverSelfTest(root);
  await runWorkspaceDisjointLockSelfTest(root);
  runLockEvidenceSelfTest(root);
}

export async function runStaleWakeHostSelfTest(root: string, pausePath: string): Promise<void> {
  const staleStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[803, 'start-803']])
  };
  const staleBaseEffects = memoryLockEffects(root, 803, staleStore);
  let staleDriverReads = 0;
  let staleCommands = 0;
  await runWakeHost(
    { execRoot: root, workspaceId: 'workspace-1', once: true, pauseFilePath: pausePath },
    {
      ...staleBaseEffects,
      readUncommittedSourcePaths: (): Promise<readonly string[]> => Promise.resolve([]),
      readWatchSources: () =>
        Promise.resolve().then(() => {
          staleDriverReads += 1;
          return watchSourceSnapshotFixture({
            driverText: staleDriverReads === 1 ? 'driver-before' : 'driver-after',
            lifecycleText: 'lifecycle-stable',
            mergeDrainText: 'merge-drain-stable'
          });
        }),
      execute: (): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          staleCommands += 1;
          throw new Error('stale wake host must not migrate or reconcile');
        })
    }
  );
  assert(staleCommands === 0, 'expected source advance to stop a stale wake host before migration or reconciliation');
  assert(staleStore.directories.size === 0, 'expected stale wake host to release its session lock');
}

export function wakeHostSnapshotRaw(badRoot: string, goodRoot: string): string {
  const agents: readonly SnapshotAgent[] = [
    {
      agent: 'pi',
      sessionId: 'bad-session',
      status: 'idle',
      cwd: badRoot,
      paneId: 'bad-pane',
      tabId: 'bad-tab',
      workspaceId: 'workspace-1',
      revision: 1,
      stateChangeSeq: 10
    },
    {
      agent: 'pi',
      sessionId: 'good-session',
      status: 'idle',
      cwd: goodRoot,
      paneId: 'good-pane',
      tabId: 'good-tab',
      workspaceId: 'workspace-1',
      revision: 2,
      stateChangeSeq: 20
    }
  ];
  return JSON.stringify({
    id: 'wake-fixture',
    result: {
      type: 'session_snapshot',
      snapshot: {
        agents: agents.map((agent) => ({
          agent: agent.agent,
          agent_session: { value: agent.sessionId },
          agent_status: agent.status,
          cwd: agent.cwd,
          pane_id: agent.paneId,
          tab_id: agent.tabId,
          workspace_id: agent.workspaceId,
          revision: agent.revision,
          state_change_seq: agent.stateChangeSeq
        })),
        tabs: [
          { tab_id: 'bad-tab', workspace_id: 'workspace-1', label: 'bad' },
          { tab_id: 'good-tab', workspace_id: 'workspace-1', label: 'good' }
        ],
        layouts: [],
        panes: [{ pane_id: 'bad-pane' }, { pane_id: 'good-pane' }],
        protocol: 17,
        version: 'fixture'
      }
    }
  });
}

export async function runWakeMigrationFailureSelfTest(root: string, pausePath: string): Promise<void> {
  const repoRoot = path.join(root, 'migration-failure-repo');
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[804, 'start-804']])
  };
  const base = memoryLockEffects(root, 804, store);
  store.files.set(PAIR_ORCHESTRATOR_ENTRY_PATH, 'driver-stable');
  store.files.set(watchLifecyclePath(), 'lifecycle-stable');
  store.files.set(watchMergeDrainPath(), 'merge-drain-stable');
  const commands: string[] = [];
  await assertRejects(async (): Promise<void> => {
    await runWakeHost(
      { execRoot: root, workspaceId: 'workspace-1', once: true, pauseFilePath: pausePath },
      {
        ...base,
        fileExists: async (filePath): Promise<boolean> =>
          filePath === path.join(repoRoot, 'issues', 'config.yaml') || base.fileExists(filePath),
        readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> => Promise.resolve(templateConfig()),
        execute: (request): Promise<CommandResult> =>
          Promise.resolve().then(() => {
            commands.push([request.command, ...request.args].join(' '));
            if (request.args[0] === 'api' && request.args[1] === 'snapshot')
              return { exitStatus: 0, stdout: wakeHostSnapshotRaw(repoRoot, repoRoot), stderr: '' };
            if (request.args.includes('status-migrate-all'))
              throw new CommandExecutionError(
                request,
                'nonzero-exit',
                1,
                '',
                'status-migrate-all failed',
                'Command failed'
              );
            throw new Error(`migration failure must stop before reconciliation ${JSON.stringify(request)}`);
          })
      }
    );
  }, 'status-migrate-all failed');
  assert(
    commands.length === 2 && commands[1].includes('status-migrate-all'),
    `expected snapshot then one fatal migration command, got ${commands.join('|')}`
  );
  assert(store.directories.size === 0, 'expected migration failure to release the wake session lock');
}
