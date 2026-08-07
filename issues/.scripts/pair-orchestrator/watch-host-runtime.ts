import type { IssuesOrchestrator } from '../lifecycle';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import { emitNarration } from './diagnostics-rendering';
import { WATCH_POLL_MS } from './driver-model';
import { benchOnError, errorBenchHolds } from './failure-recovery';
import type { WatchHostOptions } from './iteration-context';
import { emitOperationalNarration } from './narration';
import type { SharedSnapshotReader, WatchControlGeneration, WatchControlStore } from './pair-binding';
import { createSharedSnapshotReader, logDetachedHandoffs, sleepUntilControlChange } from './pair-binding';
import { discoverPairOutcomes } from './pair-discovery';
import { validateTemplates } from './prompt-templates';
import type { TemplateValidation } from './reducer-policy';
import type { WatchHostOutcome, WatchSourceSnapshot, WatchWorkerOptions } from './reconciliation-contract';
import {
  flushAllFailureNarrationTails,
  pauseWithFlag,
  readPauseFlag,
  reconcileMergeRelease,
  resumeWithFlag
} from './reconciliation-scheduler';
import type { SessionLockHandle } from './session-lock';
import { acquireSessionLock, consumePendingWakeToken, releaseSessionLock, runStatusMigrateAll } from './session-lock';
import { readWatchSourceSnapshot } from './wake-actions';
import { sameWatchSourceSnapshot } from './watch-sources';
import type { WatchPairLoopRuntime } from './watch-pair-loop';
import { createWatchPairLoop } from './watch-pair-loop';

interface WatchRuntimeState {
  config: IssuesOrchestrator;
  validation: TemplateValidation;
  migrationComplete: boolean;
  tailsFlushed: boolean;
}

interface WatchHostRuntime {
  workerOptions: WatchWorkerOptions;
  options: WatchHostOptions;
  effects: HostEffects;
  connector: HerdrConnector;
  operational: OperationalState;
  sourceAtLaunch: WatchSourceSnapshot;
  snapshots: SharedSnapshotReader;
  lock: SessionLockHandle;
  stopController: AbortController;
  control: WatchControlStore;
  loops: Map<string, Promise<void>>;
  pairLoop: WatchPairLoopRuntime;
  state: WatchRuntimeState;
}

function publishControl(runtime: WatchHostRuntime, next: Omit<WatchControlGeneration, 'generation'>): void {
  runtime.control.current = { ...next, generation: runtime.control.current.generation + 1 };
}

function requestStop(
  runtime: WatchHostRuntime,
  stopKind: WatchHostOutcome,
  reason: 'operator-stop' | 'source-reload' | 'config-disabled'
): void {
  if (runtime.control.current.stopKind !== undefined) return;
  publishControl(runtime, { ...runtime.control.current, stopKind });
  logDetachedHandoffs(runtime.operational, runtime.effects, reason);
  runtime.stopController.abort();
}

async function togglePause(runtime: WatchHostRuntime): Promise<void> {
  const result = (await readPauseFlag(runtime.options.pauseFilePath, runtime.effects))
    ? await resumeWithFlag(runtime.options.pauseFilePath, runtime.effects)
    : await pauseWithFlag(runtime.options.pauseFilePath, runtime.effects);
  emitOperationalNarration(runtime.operational, runtime.effects, 'watch', {
    channel: 'log',
    kind: 'driver',
    target: 'watch',
    reason: result
  });
}

function subscribeWatchControls(runtime: WatchHostRuntime): () => void {
  return runtime.effects.subscribeControls({
    pause: (): void => {
      void togglePause(runtime);
    },
    quit: (): void => {
      flushAllFailureNarrationTails(runtime.operational, runtime.effects);
      runtime.state.tailsFlushed = true;
      emitOperationalNarration(runtime.operational, runtime.effects, 'watch', {
        channel: 'log',
        kind: 'driver',
        target: 'watch',
        reason: 'stop requested; detaching local observations'
      });
      requestStop(runtime, 'completed', 'operator-stop');
    }
  });
}

async function announceWatchStart(runtime: WatchHostRuntime): Promise<void> {
  const diagnosticsRun = runtime.operational.narration.diagnostics.run;
  if (runtime.workerOptions.diagnostics.firstWorker && diagnosticsRun !== null) {
    emitOperationalNarration(runtime.operational, runtime.effects, 'watch', {
      channel: 'log',
      kind: 'driver',
      target: 'watch',
      reason: `diagnostics at ${diagnosticsRun.filePath}`
    });
  }
  emitOperationalNarration(runtime.operational, runtime.effects, 'watch', {
    channel: 'log',
    kind: 'driver',
    target: 'watch',
    reason: `watching Herdr session ${runtime.lock.owner.sessionName} from ${runtime.options.execRoot} (p pause/resume, q or Ctrl+C stop)`
  });
  await runtime.connector.notify(
    'Pair orchestrator started',
    `Herdr session ${runtime.lock.owner.sessionName}; C-fix counters reset for this driver run`
  );
  if (runtime.state.validation.missingRequired.length > 0) {
    await runtime.connector.notify(
      'Pair orchestrator template gates',
      `Missing required templates: ${runtime.state.validation.missingRequired.join(', ')}`
    );
  }
}

async function stopForSourceAdvance(runtime: WatchHostRuntime): Promise<boolean> {
  if (sameWatchSourceSnapshot(runtime.sourceAtLaunch, await readWatchSourceSnapshot(runtime.effects))) return false;
  flushAllFailureNarrationTails(runtime.operational, runtime.effects);
  runtime.state.tailsFlushed = true;
  emitOperationalNarration(runtime.operational, runtime.effects, 'watch', {
    channel: 'log',
    kind: 'driver',
    target: 'watch',
    reason: 'driver source advanced on disk; relaunching with the new code'
  });
  requestStop(
    runtime,
    runtime.operational.narration.diagnostics.kind === 'available' ? 'reload' : 'reload-diagnostics-unavailable',
    'source-reload'
  );
  return true;
}

async function refreshWatchControl(runtime: WatchHostRuntime): Promise<boolean> {
  if (!runtime.state.migrationComplete) {
    await runStatusMigrateAll(runtime.options.execRoot, runtime.effects);
    runtime.state.migrationComplete = true;
  }
  const config = await runtime.effects.readOrchestratorConfig(runtime.options.execRoot);
  if (config?.enabled !== true) {
    flushAllFailureNarrationTails(runtime.operational, runtime.effects);
    runtime.state.tailsFlushed = true;
    emitOperationalNarration(runtime.operational, runtime.effects, 'watch', {
      channel: 'log',
      kind: 'driver',
      target: 'watch',
      reason: 'stopped by orchestrator.enabled'
    });
    requestStop(runtime, 'completed', 'config-disabled');
    return false;
  }
  runtime.state.config = config;
  runtime.state.validation = validateTemplates(config);
  runtime.operational.paused = await readPauseFlag(runtime.options.pauseFilePath, runtime.effects);
  publishControl(runtime, {
    config,
    validation: runtime.state.validation,
    paused: runtime.operational.paused,
    stopKind: runtime.control.current.stopKind
  });
  await consumePendingWakeToken(runtime.lock.directory, runtime.effects);
  return true;
}

async function reconcileWatchPairs(runtime: WatchHostRuntime): Promise<void> {
  const snapshot = await runtime.snapshots.read(runtime.stopController.signal);
  for (const outcome of discoverPairOutcomes(snapshot, runtime.options.execRoot, runtime.options.workspaceId)) {
    const outcomeTabId = outcome.kind === 'pair' ? outcome.pair.tabId : outcome.tabId;
    if (await errorBenchHolds(outcomeTabId, runtime.options.execRoot, runtime.effects, runtime.operational)) continue;
    if (outcome.kind === 'refusal') {
      await benchOnError(
        outcome.tabId,
        outcome.label,
        outcome.error,
        runtime.options.execRoot,
        runtime.connector,
        runtime.effects,
        runtime.operational
      );
    } else if (!runtime.loops.has(outcome.pair.tabId)) {
      const loop = createWatchPairLoop(outcome.pair, runtime.pairLoop);
      runtime.loops.set(outcome.pair.tabId, loop);
    }
  }
  await reconcileMergeRelease({
    config: runtime.state.config,
    validation: runtime.state.validation,
    options: runtime.options,
    connector: runtime.connector,
    effects: runtime.effects,
    operational: runtime.operational,
    snapshot
  });
}

async function runWatchCycle(runtime: WatchHostRuntime): Promise<boolean> {
  if (runtime.control.current.stopKind !== undefined || (await stopForSourceAdvance(runtime))) return false;
  if (!(await refreshWatchControl(runtime))) return false;
  if (!runtime.operational.paused) await reconcileWatchPairs(runtime);
  if (runtime.options.once || runtime.control.current.stopKind !== undefined) return false;
  await sleepUntilControlChange(WATCH_POLL_MS, runtime.effects, runtime.stopController.signal);
  return true;
}

async function runWatchLoop(runtime: WatchHostRuntime): Promise<void> {
  let watching = true;
  while (watching) watching = await runWatchCycle(runtime);
  await Promise.all([...runtime.loops.values()]);
}

async function initializeWatchRuntime(
  ...[workerOptions, effects, connector, operational, config]: [
    WatchWorkerOptions,
    HostEffects,
    HerdrConnector,
    OperationalState,
    IssuesOrchestrator
  ]
): Promise<WatchHostRuntime> {
  const options: WatchHostOptions = workerOptions;
  const sourceAtLaunch = await readWatchSourceSnapshot(effects);
  const validation = validateTemplates(config);
  const snapshots = createSharedSnapshotReader(connector);
  const lock = await acquireSessionLock(
    effects,
    workerOptions.diagnostics.available ? workerOptions.diagnostics.run.runId : null
  );
  const stopController = new AbortController();
  const control: WatchControlStore = { current: { generation: 0, config, validation, paused: false } };
  const loops = new Map<string, Promise<void>>();
  const pairLoop = {
    options,
    control,
    snapshots,
    connector,
    effects,
    operational,
    stopSignal: stopController.signal,
    registry: loops
  };
  return {
    workerOptions,
    options,
    effects,
    connector,
    operational,
    sourceAtLaunch,
    snapshots,
    lock,
    stopController,
    control,
    loops,
    pairLoop,
    state: { config, validation, migrationComplete: false, tailsFlushed: false }
  };
}

async function executeWatchRuntime(runtime: WatchHostRuntime): Promise<WatchHostOutcome> {
  const unsubscribe = subscribeWatchControls(runtime);
  try {
    await announceWatchStart(runtime);
    await runWatchLoop(runtime);
  } catch (error) {
    if (!(error instanceof CommandAbortedError && runtime.control.current.stopKind !== undefined)) throw error;
    await Promise.all([...runtime.loops.values()]);
    return runtime.control.current.stopKind;
  } finally {
    if (!runtime.state.tailsFlushed) flushAllFailureNarrationTails(runtime.operational, runtime.effects);
    unsubscribe();
    await releaseSessionLock(runtime.lock, runtime.effects);
  }
  return runtime.control.current.stopKind ?? 'completed';
}

export async function runWatchHostRuntime(
  workerOptions: WatchWorkerOptions,
  effects: HostEffects,
  connector: HerdrConnector,
  operational: OperationalState
): Promise<WatchHostOutcome> {
  const config = await effects.readOrchestratorConfig(workerOptions.execRoot);
  if (config?.enabled !== true) {
    emitNarration(effects, {
      channel: 'log',
      kind: 'driver',
      target: 'watch',
      reason: 'disabled by orchestrator.enabled'
    });
    return 'completed';
  }
  return executeWatchRuntime(await initializeWatchRuntime(workerOptions, effects, connector, operational, config));
}
