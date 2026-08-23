#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY,
  emptyCheckpointContextRotationState
} from '../../../checkpoint-context-rotation';
import {
  ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY,
  livenessStatePath,
  mergeOwnedExtensions,
  observeStopBoard,
  parseIssueMasterContainmentState,
  readPersistedLivenessState,
  renderLivenessState,
  replacePersistedLivenessState,
  updateLivenessExtension,
  type JsonValue,
  type LivenessState
} from '../../../issue-master-liveness';
import type { ObservationEffects } from '../../liveness-model';
import type { CommandRequest, WarningRecord } from '../watchdog-contract';
import { pauseFlagPath } from '../../../lifecycle/repository-discovery';
import { defaultDriverHostArguments, parseContextSidecarMetric } from '../infrastructure/default-host';
import {
  CommandExecutionError,
  assert,
  herdrRequest,
  processStartedAtRequest,
  runCommand,
  runCommandWithRetry
} from '../watchdog-contract';
import { createSerializedStateUpdater, updateCheckpointState } from '../watchdog-infrastructure';
import { pollWatchdogOnce } from '../poll-cycle-api';
import { checkpointTestTarget, emptyCheckpointHostDependencies } from './checkpoint/poll-cycle-fixtures';
import type { WatchdogSelfTestContext } from './self-test-context';

const CONTAINED_EXTENSION: JsonValue = {
  protocol: 'issue-master-containment/v1',
  records: [
    {
      target_key: 'issue:broken',
      target_path: 'broken',
      kind: 'run-status',
      reason: 'degraded:status-malformed',
      verdict: 'malformed',
      remedy: { action: 'repair' },
      diagnostic: { message: 'broken' }
    }
  ]
};

function assertOwnedExtensionMerge(): void {
  const current = {
    issue_master_containment: { protocol: 'issue-master-containment/v1', records: [{ stale: true }] },
    issue_master_escalation: { episode: { keep: true } },
    session_handoff_bridge: { rotation: { keep: true } }
  };
  const candidate = {
    issue_master_containment: CONTAINED_EXTENSION,
    candidate_foreign: { discard: true }
  };
  const merged = mergeOwnedExtensions(current, candidate);
  assert(merged.issue_master_containment === CONTAINED_EXTENSION, 'expected candidate containment ownership');
  assert(
    merged.issue_master_escalation === current.issue_master_escalation &&
      merged.session_handoff_bridge === current.session_handoff_bridge &&
      !('candidate_foreign' in merged),
    'expected persisted foreign namespace ownership'
  );
}

function assertQuietContainmentPersistence(context: WatchdogSelfTestContext, state: LivenessState): void {
  updateLivenessExtension(context.root, 'ws', 'foreign', () => ({ keep: true }));
  replacePersistedLivenessState(context.root, 'ws', {
    ...state,
    extensions: { ...state.extensions, [ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY]: CONTAINED_EXTENSION }
  });
  const contained = readPersistedLivenessState(context.root, 'ws');
  assert(
    contained !== null &&
      parseIssueMasterContainmentState(contained.extensions).records.length === 1 &&
      'foreign' in contained.extensions,
    'expected quiet persistence to write containment and preserve foreign extensions'
  );
  replacePersistedLivenessState(context.root, 'ws', state);
  const healed = readPersistedLivenessState(context.root, 'ws');
  assert(
    healed !== null &&
      parseIssueMasterContainmentState(healed.extensions).records.length === 0 &&
      'foreign' in healed.extensions,
    'expected next quiet persistence to heal containment without losing foreign extensions'
  );
}

function assertMalformedContainmentFatal(context: WatchdogSelfTestContext, state: LivenessState): void {
  const filePath = livenessStatePath(context.root, 'ws');
  fs.writeFileSync(
    filePath,
    renderLivenessState({
      ...state,
      extensions: { issue_master_containment: { protocol: 'issue-master-containment/v0', records: [] } }
    }),
    'utf8'
  );
  let fatal = false;
  try {
    readPersistedLivenessState(context.root, 'ws');
  } catch (error) {
    fatal = error instanceof Error && error.name === 'BoundaryParseError' && error.message.includes('protocol');
  } finally {
    fs.writeFileSync(filePath, renderLivenessState(state), 'utf8');
  }
  assert(fatal, 'expected a malformed persisted containment namespace to remain fatal');
}

async function assertSerializedUpdates(context: WatchdogSelfTestContext, stateA: LivenessState): Promise<void> {
  let persistedState: LivenessState = { ...stateA, extensions: { foreign: { keep: true } } };
  let writes = 0;
  const updater = createSerializedStateUpdater(
    context.scope,
    {
      ...context.createPollFixture({ previous: persistedState, runHerdr: () => '' }).dependencies,
      readState: (): LivenessState => persistedState,
      writeState: (_scope, state: LivenessState): void => {
        writes += 1;
        persistedState = state;
        if (writes === 1)
          persistedState = {
            ...persistedState,
            extensions: { ...persistedState.extensions, interleaved: { keep: true } }
          };
      }
    },
    persistedState
  );
  const wakeCommit = updater.commitWake({
    ...stateA,
    extensions: {
      overwritten: true,
      [ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY]: {
        protocol: 'issue-master-containment/v1',
        records: []
      }
    },
    observedAt: '2026-08-01T00:00:03.000Z'
  });
  const checkpointCommit = updater.mutate((current) =>
    updateCheckpointState(current, emptyCheckpointContextRotationState())
  );
  const [wakeCommitted, checkpointCommitted] = await Promise.all([wakeCommit, checkpointCommit]);
  assert(
    wakeCommitted.observedAt === '2026-08-01T00:00:03.000Z' &&
      'foreign' in wakeCommitted.extensions &&
      parseIssueMasterContainmentState(wakeCommitted.extensions).records.length === 0 &&
      !('overwritten' in wakeCommitted.extensions),
    'expected wake commit to own containment and preserve latest foreign extensions'
  );
  assert(
    checkpointCommitted.observedAt === '2026-08-01T00:00:03.000Z' &&
      CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY in checkpointCommitted.extensions &&
      'interleaved' in checkpointCommitted.extensions,
    'expected checkpoint transform to reparse and preserve interleaved extensions'
  );
}

async function assertCommitFailure(context: WatchdogSelfTestContext, persistedState: LivenessState): Promise<void> {
  let propagated = false;
  try {
    await createSerializedStateUpdater(
      context.scope,
      {
        ...context.createPollFixture({ previous: persistedState, runHerdr: () => '' }).dependencies,
        readState: (): LivenessState => persistedState,
        writeState: (): void => {
          throw new Error('serialized commit failed');
        }
      },
      persistedState
    ).mutate((current) => ({ ...current, observedAt: '2026-08-01T00:00:04.000Z' }));
  } catch (error) {
    propagated = error instanceof Error && error.message === 'serialized commit failed';
  }
  assert(propagated, 'expected serialized updater commit errors to propagate');
}

function assertRetrySuccess(root: string): void {
  const warnings: WarningRecord[] = [];
  let attempts = 0;
  const output = runCommandWithRetry(
    herdrRequest(root, ['api', 'snapshot']),
    'herdr',
    (record: WarningRecord): void => {
      warnings.push(record);
    },
    (request: CommandRequest): string => {
      attempts += 1;
      if (attempts === 1) throw new CommandExecutionError(request, null, 'partial', 'timed out', 'timed out');
      return 'ok';
    }
  );
  assert(output === 'ok' && attempts === 2, 'expected one retry after timeout');
  assert(
    warnings.length === 1 && warnings[0].boundary === 'herdr' && warnings[0].status === null,
    'expected structured timeout warning'
  );
}

function assertRetryFailure(): void {
  const warnings: WarningRecord[] = [];
  let finalError: CommandExecutionError | null = null;
  let attempts = 0;
  try {
    runCommandWithRetry(
      processStartedAtRequest(1234),
      'process',
      (record: WarningRecord): void => {
        warnings.push(record);
      },
      (request: CommandRequest): string => {
        attempts += 1;
        throw new CommandExecutionError(request, 7, 'stdout-fixture', 'stderr-fixture', 'non-zero exit');
      }
    );
  } catch (error) {
    finalError = error instanceof CommandExecutionError ? error : null;
  }
  assert(attempts === 2 && warnings.length === 1, 'expected retry then final process failure');
  assert(
    finalError !== null &&
      finalError.message.includes('"timeoutMs":15000') &&
      finalError.message.includes('"status":7') &&
      finalError.message.includes('stdout-fixture') &&
      finalError.message.includes('stderr-fixture'),
    'expected contextual command execution error'
  );
}

function assertContextSidecarBoundary(): void {
  assert(
    parseContextSidecarMetric(
      JSON.stringify({
        context_window_size: 200_000,
        total_input_tokens: null,
        updated: '2026-08-01T00:00:00.000Z',
        used_percentage: null
      }),
      'null-sidecar',
      'session'
    ) === null,
    'expected an unreported context sidecar to remain quiet'
  );
  for (const [raw, source] of [
    ['{', 'malformed-sidecar'],
    [JSON.stringify({ total_input_tokens: 1 }), 'invalid-sidecar']
  ] as const) {
    let contextual = false;
    try {
      parseContextSidecarMetric(raw, source, 'session');
    } catch (error) {
      contextual =
        error instanceof Error && error.name === 'ContextSidecarParseError' && error.message.includes(source);
    }
    assert(contextual, `expected contextual refusal for ${source}`);
  }
}

function assertDefaultDriverPauseKeys(): void {
  const pauseDirectory = path.join('plugin', 'config');
  const rootA = path.join('control', 'repo-a');
  const rootB = path.join('control', 'repo-b');
  const pauseArgument = (controlRoot: string): string => {
    const args = defaultDriverHostArguments(controlRoot, pauseDirectory);
    const pauseIndex = args.indexOf('--pause-file');
    return args[pauseIndex + 1];
  };
  assert(
    pauseArgument(rootA) === pauseFlagPath(pauseDirectory, rootA),
    'expected the default driver and plugin/CLI to share the control-root pause key'
  );
  assert(pauseArgument(rootA) !== pauseArgument(rootB), 'expected default drivers to use distinct pause keys');
}

function stopSnapshotRaw(root: string): string {
  const agents = ['a', 'b'].map((suffix) => ({
    agent: 'claude',
    agent_session: { value: `session-${suffix}` },
    agent_status: 'idle',
    cwd: root,
    pane_id: `pane-${suffix}`,
    revision: 1,
    state_change_seq: 1,
    tab_id: `tab-${suffix}`,
    workspace_id: `workspace-${suffix}`
  }));
  const layouts = ['a', 'b'].map((suffix) => ({
    panes: [{ pane_id: `pane-${suffix}`, rect: { height: 1, width: 1, x: 0, y: 0 } }],
    tab_id: `tab-${suffix}`,
    workspace_id: `workspace-${suffix}`
  }));
  const tabs = ['a', 'b'].map((suffix) => ({
    label: 'ISSUE-MASTER',
    tab_id: `tab-${suffix}`,
    workspace_id: `workspace-${suffix}`
  }));
  return JSON.stringify({
    id: '1',
    result: {
      snapshot: {
        agents,
        layouts,
        panes: [{ pane_id: 'pane-a' }, { pane_id: 'pane-b' }],
        protocol: 1,
        tabs,
        version: '1'
      },
      type: 'session_snapshot'
    }
  });
}

function initializeStopObservationRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-stop-observation-'));
  runCommand({ args: ['init', '-b', 'main'], command: 'git', cwd: root, timeoutMs: 10_000 });
  runCommand({ args: ['config', 'user.email', 'stop@example.com'], command: 'git', cwd: root, timeoutMs: 10_000 });
  runCommand({ args: ['config', 'user.name', 'Stop Fixture'], command: 'git', cwd: root, timeoutMs: 10_000 });
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  runCommand({ args: ['add', 'issues/config.yaml'], command: 'git', cwd: root, timeoutMs: 10_000 });
  runCommand({ args: ['commit', '-m', 'fixture'], command: 'git', cwd: root, timeoutMs: 10_000 });
  return root;
}

function assertStopWorkspaceIsolation(): void {
  const root = initializeStopObservationRoot();
  const declarationReads: string[] = [];
  let processReads = 0;
  const effects: ObservationEffects = {
    now: (): string => '2026-08-01T00:00:00.000Z',
    observeClaimantProcesses: () => {
      processReads += 1;
      return [
        { executable: 'claude', pid: 41, startedAt: '2026-08-01T00:00:00.000Z' },
        { executable: 'claude', pid: 42, startedAt: '2026-08-01T00:00:00.000Z' }
      ];
    },
    readSessionDeclarations: (tuple) => {
      declarationReads.push(`${tuple.workspaceId}:${tuple.paneId}`);
      const claimantPid = tuple.workspaceId === 'workspace-a' ? 41 : 42;
      return [
        {
          claimantExecutable: 'claude',
          claimantPid,
          claimantStartedAt: '2026-08-01T00:00:00.000Z',
          cwd: root,
          declaredAt: '2026-08-01T00:00:00.000Z',
          paneId: tuple.paneId,
          sessionId: tuple.workspaceId === 'workspace-a' ? 'session-a' : 'session-b',
          workspaceId: tuple.workspaceId
        }
      ];
    },
    readText: (filePath): never => {
      throw new Error(`Unexpected target text read ${filePath}`);
    },
    readTargetStatus: (target): never => {
      throw new Error(`Unexpected target status read ${target.stateFilePath}`);
    },
    resolveGitRoot: (): string => root,
    resolveProcessCwd: (): string => root,
    runHerdr: (args): string => {
      if (args.length === 2 && args[0] === 'api' && args[1] === 'snapshot') return stopSnapshotRaw(root);
      throw new Error(`Unexpected Herdr request ${JSON.stringify(args)}`);
    }
  };
  try {
    const observation = observeStopBoard({ controlRoot: root, effects, paneId: 'pane-b', workspaceId: 'workspace-b' });
    assert(
      Object.keys(observation.lanes).join(',') === 'workspace-b' &&
        observation.lanes['workspace-b']?.identity.kind === 'selected' &&
        declarationReads.join(',') === 'workspace-b:pane-b' &&
        processReads === 1,
      'expected Stop observation to classify only the caller workspace tuple'
    );
    observeStopBoard({ controlRoot: root, effects, paneId: 'pane-a', workspaceId: 'workspace-b' });
    assert(
      declarationReads.join(',') === 'workspace-b:pane-b' && processReads === 1,
      'expected a mismatched caller pane to avoid registry and process inspection'
    );
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}

// Checkpoint processing reads the persisted previous state through the serialized
// updater; adopting that state wholesale as the poll result froze observedAt whenever
// an active target existed. The poll must persist the fresh observation and keep only
// the checkpoint-owned extensions from the checkpoint pass.
async function assertPollAdoptsFreshObservation(context: WatchdogSelfTestContext): Promise<void> {
  const previous = context.makeState();
  const freshObservedAt = '2026-08-01T00:32:00.000Z';
  const fixture = context.createPollFixture({
    previous,
    observe: () => ({ ...context.quietObservation(), observedAt: freshObservedAt }),
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot')
        return context.snapshotRaw({ cwd: context.root, sessionId: 'session-im', status: 'idle' });
      throw new Error(`unexpected fresh-observation poll command ${args.join(' ')}`);
    }
  });
  const dependencies = {
    ...fixture.dependencies,
    checkpointHost: {
      ...emptyCheckpointHostDependencies(),
      activeTargets: (): readonly ReturnType<typeof checkpointTestTarget>[] => [checkpointTestTarget(context.root)]
    }
  };
  const result = await pollWatchdogOnce(context.scope, dependencies);
  const lastWrite = fixture.writes.at(-1);
  assert(
    result.observedAt === freshObservedAt && lastWrite?.observedAt === freshObservedAt,
    'expected checkpoint processing with active targets to persist the fresh observation'
  );
  assert(
    lastWrite !== undefined && CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY in lastWrite.extensions,
    'expected the fresh persisted state to retain checkpoint extensions'
  );
}

export async function runWatchdogStateSelfTests(context: WatchdogSelfTestContext): Promise<void> {
  const state = context.makeState();
  replacePersistedLivenessState(context.root, 'ws', state);
  assert(
    readPersistedLivenessState(context.root, 'ws')?.protocol === 'issue-master-liveness/v6',
    'expected state roundtrip'
  );
  await assertPollAdoptsFreshObservation(context);
  assertOwnedExtensionMerge();
  assertQuietContainmentPersistence(context, state);
  assertMalformedContainmentFatal(context, state);
  await assertSerializedUpdates(context, state);
  await assertCommitFailure(context, state);
  assertRetrySuccess(context.root);
  assertRetryFailure();
  assertContextSidecarBoundary();
  assertDefaultDriverPauseKeys();
  assertStopWorkspaceIsolation();
}
