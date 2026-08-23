import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { MergeQueueSummary } from '../merge-drain';
import { sessionLockIdentity } from './adoption-lock-policy';
import { memoryLockEffects, type MemoryLockStore } from './adoption-self-test';
import { CommandExecutionError } from './command-boundaries';
import type { HostEffects } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { templateConfig } from './self-test-fixtures';
import { releaseSessionLock, type SessionLockHandle } from './session-lock';
import { assert, watchSourceSnapshotFixture } from './test-harness';
import { tolerantIncumbentProbe } from './watch-host-handover';
import {
  commonWatchHostCommand,
  incumbentPairOwner,
  pairHandoverSnapshotRaw
} from './watch-host-handover-test-fixtures';
import { runWatchHost } from './watch-supervisor';

interface FlakyProbeFixtureState {
  nowMs: number;
  released: boolean;
}

function flakyProbeEffects(request: {
  root: string;
  base: HostEffects;
  identity: ReturnType<typeof sessionLockIdentity>;
  incumbentHandle: SessionLockHandle;
  state: FlakyProbeFixtureState;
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
    readUncommittedSourcePaths: (): Promise<readonly string[]> => Promise.resolve([]),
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
      Promise.resolve({ eligibleIdentities: [], eligibleCount: 0, signature: 'empty', heldExclusions: [] }),
    processStartedAt: (pid): Promise<string | undefined> => {
      if (
        pid === incumbentHandle.owner.pid &&
        state.nowMs >= Date.parse('2026-08-01T00:00:10.000Z') &&
        state.nowMs < Date.parse('2026-08-01T00:00:15.000Z')
      )
        return Promise.resolve(undefined);
      return base.processStartedAt(pid);
    },
    writeTextAtomic: async (filePath, content): Promise<void> => {
      if (filePath === path.join(identity.directory, 'owner.json') && !state.released) events.push('stolen-lock');
      await base.writeTextAtomic(filePath, content);
    },
    now: (): string => new Date(state.nowMs).toISOString(),
    sleep: async (milliseconds): Promise<void> => {
      state.nowMs += milliseconds;
      if (!state.released && state.nowMs >= Date.parse('2026-08-01T00:00:30.000Z')) {
        state.released = true;
        await releaseSessionLock(incumbentHandle, effects);
        events.push('incumbent-released');
      }
    }
  };
  return effects;
}

async function runPairFlakyProbeNoStealSelfTest(root: string): Promise<void> {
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
  const diagnosticsPath = path.join(root, 'issues', 'run', 'pair-orchestrator', 'flaky-probe-fixture.jsonl');
  store.files.set(diagnosticsPath, '');
  const events: string[] = [];
  const state: FlakyProbeFixtureState = { nowMs: Date.parse('2026-08-01T00:00:00.000Z'), released: false };
  const effects = flakyProbeEffects({ root, base, identity, incumbentHandle, state, events });
  const outcome = await runWatchHost(
    {
      execRoot: root,
      workspaceId: 'workspace-1',
      paneId: 'pane-driver',
      launchOwner: { kind: 'session-owned', sessionId: 'session-new' },
      once: true,
      pauseFilePath: path.join(root, 'pause.flag'),
      diagnostics: {
        run: { runId: 'flaky-probe-fixture', filePath: diagnosticsPath },
        available: true,
        firstWorker: false
      }
    },
    effects
  );
  assert(outcome === 'completed', `expected the contender to wait out the flaky probe and complete, got ${outcome}`);
  assert(
    events.join('|') === 'incumbent-released',
    `expected no lock steal before the incumbent's own release, got ${events.join('|')}`
  );
}

async function runTolerantIncumbentProbeSelfTest(): Promise<void> {
  const warnings: string[] = [];
  const probeFailure = new CommandExecutionError(
    { command: 'powershell', args: [], cwd: '.', timeoutMs: 1_000 },
    'timeout',
    null,
    '',
    '',
    'probe timed out'
  );
  assert(
    (await tolerantIncumbentProbe(
      () => Promise.reject(probeFailure),
      (message) => warnings.push(message)
    )) === true,
    'expected a failed liveness probe to read as a live incumbent'
  );
  assert(
    warnings.length === 1 && warnings[0].includes('incumbent-probe-failed'),
    `expected a structured probe-failure warning, got ${JSON.stringify(warnings)}`
  );
  assert(
    (await tolerantIncumbentProbe(
      () => Promise.resolve(false),
      (message) => warnings.push(message)
    )) === false && warnings.length === 1,
    'expected a conclusive dead probe to pass through unchanged'
  );
  let rethrown = false;
  try {
    await tolerantIncumbentProbe(
      () => Promise.reject(new Error('unexpected-probe-error')),
      (message) => warnings.push(message)
    );
  } catch (error) {
    rethrown = error instanceof Error && error.message === 'unexpected-probe-error';
  }
  assert(rethrown, 'expected a non-command probe error to propagate');
}

export async function runWatchHostHandoverProbeSelfTests(root: string): Promise<void> {
  await runPairFlakyProbeNoStealSelfTest(root);
  await runTolerantIncumbentProbeSelfTest();
}
