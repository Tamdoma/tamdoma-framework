import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { MergeQueueSummary } from '../merge-drain';
import { parseLockOwner, sessionLockIdentity, type CurrentLockOwner } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type { CommandRequest } from './command-boundaries';
import type { HostEffects } from './connector-contract';
import { parseDiagnosticsRecord, type CommandResult } from './diagnostics-rendering';
import { type HandoverDiagnosticsRecord } from './driver-model';
import { templateConfig } from './self-test-fixtures';
import {
  acknowledgePairHandoverRequest,
  publishPairHandoverRequest,
  releaseSessionLock,
  type SessionLockHandle
} from './session-lock';
import { assert, watchSourceSnapshotFixture } from './test-harness';
import { runWatchHost } from './watch-supervisor';

function pairHandoverSnapshotRaw(root: string, sessionId = 'session-new'): string {
  return JSON.stringify({
    id: 'pair-handover-fixture',
    result: {
      type: 'session_snapshot',
      snapshot: {
        agents: [
          {
            agent: 'claude',
            agent_session: { value: sessionId },
            agent_status: 'idle',
            cwd: root,
            pane_id: 'pane-driver',
            revision: 1,
            state_change_seq: 1,
            tab_id: 'tab-driver',
            workspace_id: 'workspace-1'
          }
        ],
        tabs: [],
        layouts: [],
        panes: [{ pane_id: 'pane-driver' }],
        protocol: 17,
        version: 'fixture'
      }
    }
  });
}

function incumbentPairOwner(root: string): CurrentLockOwner {
  return {
    pid: 903,
    startedAt: 'start-903',
    sessionName: 'fixture',
    socketPath: path.join(root, 'sessions', 'fixture', 'herdr.sock'),
    workspaceId: 'workspace-1',
    execRoot: root.replaceAll('\\', '/'),
    diagnosticsRunId: null,
    paneId: 'pane-driver',
    ownership: { kind: 'session-owned', sessionId: 'session-old' }
  };
}

function commandHas(request: CommandRequest, command: string, argument: string): boolean {
  return request.command === command && request.args.includes(argument);
}

function commonWatchHostCommand(request: CommandRequest, root: string, onPairTargets: () => void): CommandResult {
  if (commandHas(request, 'bun', 'status-migrate-all')) return { exitStatus: 0, stdout: '{"results":[]}', stderr: '' };
  if (commandHas(request, 'bun', 'pair-targets')) {
    onPairTargets();
    return { exitStatus: 0, stdout: '[]', stderr: '' };
  }
  if (commandHas(request, 'git', 'worktree'))
    return { exitStatus: 0, stdout: `worktree ${root}\nHEAD ${'a'.repeat(40)}\n`, stderr: '' };
  if (commandHas(request, 'git', 'rev-parse')) return { exitStatus: 0, stdout: `${'a'.repeat(40)}\n`, stderr: '' };
  if (request.args.slice(0, 2).join(' ') === 'notification show') return { exitStatus: 0, stdout: '', stderr: '' };
  throw new Error(`unexpected pair handover command ${JSON.stringify(request)}`);
}

interface IncumbentFixtureState {
  pairTargetReads: number;
  requestPublished: boolean;
  snapshotReads: number;
}

function incumbentEffects(request: {
  root: string;
  base: HostEffects;
  identity: ReturnType<typeof sessionLockIdentity>;
  successor: CurrentLockOwner;
  store: MemoryLockStore;
  state: IncumbentFixtureState;
  events: string[];
}): HostEffects {
  const { root, base, identity, successor, store, state, events } = request;
  const effects: HostEffects = {
    ...base,
    execute: (command): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (command.args.slice(0, 2).join(' ') === 'api snapshot') {
          state.snapshotReads += 1;
          return {
            exitStatus: 0,
            stdout: pairHandoverSnapshotRaw(root, state.snapshotReads === 1 ? 'session-old' : 'session-new'),
            stderr: ''
          };
        }
        return commonWatchHostCommand(command, root, () => {
          state.pairTargetReads += 1;
        });
      }),
    readWatchSources: (): Promise<ReturnType<typeof watchSourceSnapshotFixture>> =>
      Promise.resolve(
        watchSourceSnapshotFixture({
          driverText: 'driver-stable',
          lifecycleText: 'lifecycle-stable',
          mergeDrainText: 'merge-drain-stable'
        })
      ),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> => Promise.resolve(templateConfig()),
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve({ eligibleIdentities: [], eligibleCount: 0, signature: 'empty' }),
    sleep: async (): Promise<void> => {
      if (state.requestPublished) return;
      const incumbentRaw = store.files.get(path.join(identity.directory, 'owner.json'));
      if (incumbentRaw === undefined) throw new Error('Expected incumbent owner before successor publication');
      await publishPairHandoverRequest(
        identity.directory,
        { contender: successor, incumbentOwnerRaw: incumbentRaw },
        effects
      );
      state.requestPublished = true;
      events.push('successor-waiting');
    },
    removeDirectory: async (directory): Promise<void> => {
      if (directory === identity.directory) events.push('incumbent-released');
      await base.removeDirectory(directory);
    }
  };
  return effects;
}

async function runPairIncumbentRetirementSelfTest(root: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([
      [903, 'start-903'],
      [904, 'start-904']
    ])
  };
  const base = memoryLockEffects(root, 903, store);
  const identity = sessionLockIdentity(base.socketPath, base.temporaryDirectory, base.workspaceId);
  const diagnosticsPath = path.join(root, 'issues', 'run', 'pair-orchestrator', 'incumbent-fixture.jsonl');
  store.files.set(diagnosticsPath, '');
  const successor: CurrentLockOwner = {
    ...incumbentPairOwner(root),
    pid: 904,
    startedAt: 'start-904',
    ownership: { kind: 'session-owned', sessionId: 'session-new' }
  };
  const events: string[] = [];
  const state: IncumbentFixtureState = { snapshotReads: 0, pairTargetReads: 0, requestPublished: false };
  const effects = incumbentEffects({ root, base, identity, successor, store, state, events });
  const outcome = await runWatchHost(
    {
      execRoot: root,
      workspaceId: 'workspace-1',
      paneId: 'pane-driver',
      launchOwner: { kind: 'session-owned', sessionId: 'session-old' },
      once: false,
      pauseFilePath: path.join(root, 'pause.flag'),
      diagnostics: {
        run: { runId: 'incumbent-fixture', filePath: diagnosticsPath },
        available: true,
        firstWorker: false
      }
    },
    effects
  );
  assert(outcome === 'handover-retired', `expected terminal incumbent retirement, got ${outcome}`);
  assert(
    events.join('|') === 'successor-waiting|incumbent-released',
    `expected a waiting successor before incumbent release, got ${events.join('|')}`
  );
  assert(
    state.pairTargetReads === 0 && state.snapshotReads === 3,
    `expected acknowledgement to stop before another reconciliation admission, got ${JSON.stringify(state)}`
  );
  assert(
    store.processStartedAt.get(successor.pid) === successor.startedAt && !store.directories.has(identity.directory),
    'expected the live successor to remain present when terminal incumbent retirement released the lock'
  );
}

interface SuccessorFixtureState {
  acknowledged: boolean;
  nowMs: number;
  released: boolean;
  successorOwnerRaw: string;
}

function successorEffects(request: {
  root: string;
  base: HostEffects;
  identity: ReturnType<typeof sessionLockIdentity>;
  incumbentHandle: SessionLockHandle;
  state: SuccessorFixtureState;
  events: string[];
}): HostEffects {
  const { root, base, identity, incumbentHandle, state, events } = request;
  const effects: HostEffects = {
    ...base,
    execute: (command): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (command.args.slice(0, 2).join(' ') === 'api snapshot')
          return { exitStatus: 0, stdout: pairHandoverSnapshotRaw(root), stderr: '' };
        return commonWatchHostCommand(command, root, () => undefined);
      }),
    readWatchSources: (): Promise<ReturnType<typeof watchSourceSnapshotFixture>> => {
      events.push('source-read');
      return Promise.resolve(
        watchSourceSnapshotFixture({
          driverText: 'driver-stable',
          lifecycleText: 'lifecycle-stable',
          mergeDrainText: 'merge-drain-stable'
        })
      );
    },
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> => Promise.resolve(templateConfig()),
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve({ eligibleIdentities: [], eligibleCount: 0, signature: 'empty' }),
    makeDirectoryExclusive: async (directory): Promise<boolean> => {
      const acquired = await base.makeDirectoryExclusive(directory);
      if (acquired && state.released) events.push('successor-acquired');
      return acquired;
    },
    writeTextAtomic: async (filePath, content): Promise<void> => {
      if (filePath === path.join(identity.directory, 'owner.json') && state.released) state.successorOwnerRaw = content;
      await base.writeTextAtomic(filePath, content);
    },
    now: (): string => new Date(state.nowMs).toISOString(),
    sleep: async (milliseconds): Promise<void> => {
      state.nowMs += milliseconds;
      if (!state.acknowledged && state.nowMs >= Date.parse('2026-08-01T00:02:40.000Z')) {
        state.acknowledged = true;
        await acknowledgePairHandoverRequest(incumbentHandle, 'session-new', effects);
        events.push('incumbent-acknowledged');
      }
      if (!state.released && state.nowMs >= Date.parse('2026-08-01T00:03:31.000Z')) {
        state.released = true;
        await releaseSessionLock(incumbentHandle, effects);
        events.push('incumbent-released');
      }
    }
  };
  return effects;
}

function handoverRecords(store: MemoryLockStore, diagnosticsPath: string): readonly HandoverDiagnosticsRecord[] {
  return (store.files.get(diagnosticsPath) ?? '')
    .trim()
    .split('\n')
    .filter((line) => line.length > 0)
    .map((line, index) => parseDiagnosticsRecord(line, `pair handover diagnostics ${index}`))
    .filter((record): record is HandoverDiagnosticsRecord => 'kind' in record && record.kind.startsWith('handover-'));
}

async function runPairHandoverWatchHostSelfTest(root: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([
      [903, 'start-903'],
      [904, 'start-904']
    ])
  };
  const base = memoryLockEffects(root, 904, store);
  const identity = sessionLockIdentity(base.socketPath, base.temporaryDirectory, base.workspaceId);
  const incumbent = incumbentPairOwner(root);
  const incumbentHandle: SessionLockHandle = {
    directory: identity.directory,
    pendingWakeDirectory: `${identity.directory}.pending-wake`,
    owner: incumbent,
    ownerRaw: `${JSON.stringify(incumbent)}\n`
  };
  store.directories.add(identity.directory);
  store.files.set(path.join(identity.directory, 'owner.json'), incumbentHandle.ownerRaw);
  const diagnosticsPath = path.join(root, 'issues', 'run', 'pair-orchestrator', 'handover-fixture.jsonl');
  store.files.set(diagnosticsPath, '');
  const events: string[] = [];
  const state: SuccessorFixtureState = {
    nowMs: Date.parse('2026-08-01T00:00:00.000Z'),
    acknowledged: false,
    released: false,
    successorOwnerRaw: ''
  };
  const effects = successorEffects({ root, base, identity, incumbentHandle, state, events });
  const outcome = await runWatchHost(
    {
      execRoot: root,
      workspaceId: 'workspace-1',
      paneId: 'pane-driver',
      launchOwner: { kind: 'session-owned', sessionId: 'session-new' },
      once: true,
      pauseFilePath: path.join(root, 'pause.flag'),
      diagnostics: {
        run: { runId: 'handover-fixture', filePath: diagnosticsPath },
        available: true,
        firstWorker: false
      }
    },
    effects
  );
  const records = handoverRecords(store, diagnosticsPath);
  assert(outcome === 'completed', `expected successor host completion, got ${outcome}`);
  assert(
    events.indexOf('incumbent-released') < events.indexOf('successor-acquired') &&
      events.indexOf('successor-acquired') < events.indexOf('source-read'),
    `expected release, ordinary acquire, then source read, got ${events.join('|')}`
  );
  assert(
    records.map((record) => `${record.kind}:${'requestAgeMs' in record ? record.requestAgeMs : -1}`).join('|') ===
      'handover-waiting:0|handover-stalled:150000|handover-stalled:210000',
    `expected pair waiting and 150/60-second stall evidence, got ${JSON.stringify(records)}`
  );
  const successorOwner = parseLockOwner(state.successorOwnerRaw, 'successor owner');
  assert(
    successorOwner.ownership.kind === 'session-owned' && successorOwner.ownership.sessionId === 'session-new',
    `expected pinned successor owner bytes, got ${state.successorOwnerRaw}`
  );
}

export async function runWatchHostHandoverSelfTests(root: string): Promise<void> {
  await runPairIncumbentRetirementSelfTest(root);
  await runPairHandoverWatchHostSelfTest(root);
}
