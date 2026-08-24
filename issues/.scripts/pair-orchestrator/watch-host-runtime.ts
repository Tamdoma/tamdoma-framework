/* eslint-disable max-lines -- the aggregate watch host keeps one cycle's orchestration seam; splitting it would scatter cycle state. */

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { type HerdrConnector, type HostEffects, type OperationalState } from './connector-contract';
import { BoundaryParseError, selectSnapshotSession, type SessionSnapshot } from './command-boundaries';
import { CommandAbortedError, DiagnosticsOperationError } from './diagnostics-boundaries';
import { emitNarration } from './diagnostics-rendering';
import { LIFECYCLE_TIMEOUT_MS, RETRY_BACKOFF_MS, SOURCE_DRAIN_BOUND_MS, SUPERVISION_DEADMAN_MS } from './driver-model';
import { benchOnError, errorBenchHolds, nextErrorBenchRetryDeadline } from './failure-recovery';
import type { ReconciliationOptions } from './iteration-context';
import { notifyOnce } from './adoption-evidence';
import { emitOperationalNarration, persistHandoverDiagnostics } from './narration';
import type { SharedSnapshotReader, WatchControlGeneration, WatchControlStore } from './pair-binding';
import { createSharedSnapshotReader, logDetachedHandoffs } from './pair-binding';
import { discoverPairOutcomes, discoveryOutcomeIdentity } from './pair-discovery';
import { persistPassBoundary, persistWatchLockRefusal } from './pass-boundary-persistence';
import { validateTemplates } from './prompt-templates';
import type { WatchHostOutcome, WatchSourceSnapshot, WatchWorkerOptions } from './reconciliation-contract';
import {
  flushAllFailureNarrationTails,
  pauseWithFlag,
  readPauseFlag,
  reconcileMergeRelease,
  resumeWithFlag
} from './reconciliation-scheduler';
import type { SessionLockHandle } from './session-lock';
import {
  SessionLockProtocolError,
  SessionLockRefusalError,
  acknowledgePairHandoverRequest,
  consumePendingWakeToken,
  recordBlockCapReleases,
  releaseSessionLock,
  runStatusMigrateAll
} from './session-lock';
import { readWatchSourceSnapshot } from './wake-actions';
import { reloadableSourceChange, sameWatchSourceSnapshot, watchSourcePaths } from './watch-sources';
import { pendingQuestionFailureWarning, readPendingQuestionMarkers } from './pending-question-store';
import type { SupervisionTriggerSource } from './supervision-trigger-source';
import { acquireWatchSessionLock, handoverDiagnosticsRecord } from './watch-host-handover';
import { createWatchPairLoop, type WatchPairLoopRuntime } from './watch-pair-loop';

const SUPERVISION_LIVENESS_SCRIPT = 'issues/.scripts/issue-master-liveness.ts';

interface WatchRuntimeState {
  config: IssuesOrchestrator;
  migrationComplete: boolean;
  tailsFlushed: boolean;
  diagnosticsFailure: DiagnosticsOperationError | null;
  sourceDrain: Promise<void> | null;
  uncommittedSourceHeld: boolean;
}

interface WatchHostRuntime {
  workerOptions: WatchWorkerOptions;
  options: ReconciliationOptions;
  effects: HostEffects;
  connector: HerdrConnector;
  operational: OperationalState;
  sourceAtLaunch: WatchSourceSnapshot;
  snapshots: SharedSnapshotReader;
  lock: SessionLockHandle;
  stopController: AbortController;
  triggers: SupervisionTriggerSource;
  control: WatchControlStore;
  loops: Map<string, Promise<void>>;
  pairLoop: WatchPairLoopRuntime;
  state: WatchRuntimeState;
}

function publishControl(runtime: WatchHostRuntime, next: Omit<WatchControlGeneration, 'generation'>): void {
  runtime.control.current = { ...next, generation: runtime.control.current.generation + 1 };
  for (const notify of runtime.control.waiters) notify();
}

function requestStop(
  runtime: WatchHostRuntime,
  stopKind: WatchHostOutcome,
  reason: 'operator-stop' | 'source-reload' | 'config-disabled' | 'diagnostics-unavailable'
): void {
  if (runtime.control.current.stopKind !== undefined) return;
  publishControl(runtime, { ...runtime.control.current, stopKind });
  logDetachedHandoffs(
    runtime.operational,
    runtime.effects,
    reason === 'diagnostics-unavailable' ? 'source-reload' : reason
  );
  if (reason === 'source-reload') {
    runtime.state.sourceDrain = drainThenAbortOutsideDispatchCriticalWindow(
      runtime.operational,
      runtime.effects,
      runtime.stopController
    ).catch((error: Error) => {
      if (!(error instanceof SourceDrainTimeoutError)) throw error;
      runtime.effects.warn(
        JSON.stringify({
          kind: 'source-drain-timeout',
          timeoutMs: error.timeoutMs,
          unresolvedDeliveries: runtime.operational.inFlight.size
        })
      );
    });
  } else runtime.stopController.abort();
}

// The in-flight descriptor map is memory-only: an abort between prompt submission and the
// observed start strands a submitted prompt with no recoverable observation record, while an
// abort during settling is recovered from settlement evidence by the successor host (D8).
export function dispatchCriticalWindowHolds(operational: Pick<OperationalState, 'inFlight'>): boolean {
  for (const descriptor of operational.inFlight.values())
    if (descriptor.phase === 'submitting' || descriptor.phase === 'pending-start') return true;
  return false;
}

export class SourceDrainTimeoutError extends Error {
  readonly timeoutMs: number;

  constructor(timeoutMs: number) {
    super(`Source drain exceeded ${timeoutMs} ms before delivery start was recorded`);
    this.name = 'SourceDrainTimeoutError';
    this.timeoutMs = timeoutMs;
  }
}

export async function drainThenAbortOutsideDispatchCriticalWindow(
  operational: OperationalState,
  effects: Pick<HostEffects, 'appendText' | 'execRoot' | 'log' | 'now' | 'sleep' | 'warn'>,
  stopController: AbortController
): Promise<void> {
  try {
    let remainingMs = SOURCE_DRAIN_BOUND_MS;
    while (dispatchCriticalWindowHolds(operational) && remainingMs > 0) {
      const delay = Math.min(RETRY_BACKOFF_MS, remainingMs);
      await effects.sleep(delay);
      remainingMs -= delay;
    }
    if (dispatchCriticalWindowHolds(operational)) throw new SourceDrainTimeoutError(SOURCE_DRAIN_BOUND_MS);
  } finally {
    stopController.abort();
  }
}

function requestHandoverDrain(runtime: WatchHostRuntime): void {
  if (runtime.control.current.stopKind !== undefined) return;
  publishControl(runtime, { ...runtime.control.current, stopKind: 'handover-retired' });
}

function narrateWatchDriver(runtime: WatchHostRuntime, reason: string): void {
  emitOperationalNarration(runtime.operational, runtime.effects, 'watch', {
    channel: 'log',
    kind: 'driver',
    target: 'watch',
    reason
  });
}

async function togglePause(runtime: WatchHostRuntime): Promise<void> {
  const result = (await readPauseFlag(runtime.options.pauseFilePath, runtime.effects))
    ? await resumeWithFlag(runtime.options.pauseFilePath, runtime.effects)
    : await pauseWithFlag(runtime.options.pauseFilePath, runtime.effects);
  narrateWatchDriver(runtime, result);
}

function subscribeWatchControls(runtime: WatchHostRuntime): () => void {
  return runtime.effects.subscribeControls({
    pause: (): void => {
      void togglePause(runtime);
      runtime.triggers.push({ kind: 'file-change' });
    },
    quit: (): void => {
      flushAllFailureNarrationTails(runtime.operational, runtime.effects);
      runtime.state.tailsFlushed = true;
      narrateWatchDriver(runtime, 'stop requested; detaching local observations');
      requestStop(runtime, 'completed', 'operator-stop');
      runtime.triggers.push({ kind: 'stop' });
    }
  });
}

async function announceWatchStart(runtime: WatchHostRuntime): Promise<void> {
  const diagnosticsRun = runtime.operational.narration.diagnostics.run;
  if (runtime.workerOptions.diagnostics.firstWorker && diagnosticsRun !== null) {
    narrateWatchDriver(runtime, `diagnostics at ${diagnosticsRun.filePath}`);
  }
  narrateWatchDriver(
    runtime,
    `watching Herdr session ${runtime.lock.owner.sessionName} from ${runtime.options.execRoot} (p pause/resume, q or Ctrl+C stop)`
  );
  await runtime.connector.notify(
    'Pair orchestrator started',
    `Herdr session ${runtime.lock.owner.sessionName}; C-fix counters reset for this driver run`
  );
}

async function stopForSourceAdvance(runtime: WatchHostRuntime): Promise<boolean> {
  const current = await readWatchSourceSnapshot(runtime.effects);
  if (sameWatchSourceSnapshot(runtime.sourceAtLaunch, current)) return false;
  const uncommittedPaths = await runtime.effects.readUncommittedSourcePaths();
  if (!reloadableSourceChange({ launch: runtime.sourceAtLaunch, current, uncommittedPaths })) {
    // Narrated once per hold: the edit stays on disk across every later cycle, and repeating the
    // line each time would bury the journal the hold is meant to be visible in.
    if (!runtime.state.uncommittedSourceHeld) {
      runtime.state.uncommittedSourceHeld = true;
      narrateWatchDriver(runtime, 'driver source differs only in uncommitted edits; holding the running code');
    }
    return false;
  }
  flushAllFailureNarrationTails(runtime.operational, runtime.effects);
  runtime.state.tailsFlushed = true;
  narrateWatchDriver(runtime, 'driver source advanced on disk; relaunching with the new code');
  requestStop(
    runtime,
    runtime.operational.narration.diagnostics.kind === 'available' ? 'reload' : 'reload-diagnostics-unavailable',
    'source-reload'
  );
  return true;
}

async function acceptPendingPairHandover(runtime: WatchHostRuntime): Promise<boolean> {
  const pending = recordBlockCapReleases(
    runtime.operational,
    await consumePendingWakeToken(runtime.lock.directory, runtime.effects)
  );
  const handovers = pending.kind === 'handover' || pending.kind === 'wake-and-handover' ? pending.requests : [];
  if (handovers.length === 0) return false;
  const first = handovers[0];
  const currentSessionId = selectSnapshotSession(
    await runtime.connector.snapshot(),
    first.request.contender.workspaceId,
    first.request.contender.paneId
  );
  const acknowledged = await acknowledgePairHandoverRequest(runtime.lock, currentSessionId, runtime.effects);
  if (acknowledged === null) return false;
  const now = runtime.effects.now();
  await persistHandoverDiagnostics(
    runtime.operational,
    runtime.effects,
    handoverDiagnosticsRecord(acknowledged, runtime.lock.owner, {
      kind: 'handover-acknowledged',
      classification: 'acknowledged-draining',
      latestValidation: 'request-consumed',
      requestAgeMs: Date.parse(now) - Date.parse(first.request.publishedAt),
      timestamp: now
    })
  );
  requestHandoverDrain(runtime);
  return true;
}

async function handoverStopsWatch(runtime: WatchHostRuntime): Promise<boolean> {
  try {
    return await acceptPendingPairHandover(runtime);
  } catch (error) {
    if (!(error instanceof SessionLockProtocolError || error instanceof BoundaryParseError)) throw error;
    emitOperationalNarration(runtime.operational, runtime.effects, 'watch', {
      channel: 'warn',
      kind: 'driver',
      target: 'watch',
      reason: 'session handover request refused; incumbent retained'
    });
    return false;
  }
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
    narrateWatchDriver(runtime, 'stopped by orchestrator.enabled');
    requestStop(runtime, 'completed', 'config-disabled');
    return false;
  }
  runtime.state.config = config;
  validateTemplates(config);
  runtime.operational.paused = await readPauseFlag(runtime.options.pauseFilePath, runtime.effects);
  publishControl(runtime, {
    config,
    paused: runtime.operational.paused,
    stopKind: runtime.control.current.stopKind
  });
  return !(await handoverStopsWatch(runtime));
}

function clearUndiscoveredErrorBenches(state: OperationalState, snapshot: SessionSnapshot): void {
  if (snapshot.tabs.length === 0) return;
  const discoveredTabIds = new Set(snapshot.tabs.map(({ tabId }) => tabId));
  for (const [tabId, record] of state.benched)
    if (record.kind === 'error' && !discoveredTabIds.has(tabId)) state.benched.delete(tabId);
}

async function reconcileWatchPairs(runtime: WatchHostRuntime): Promise<void> {
  const { connector, effects, operational: state, options } = runtime;
  const snapshot = await runtime.snapshots.read(runtime.stopController.signal);
  clearUndiscoveredErrorBenches(state, snapshot);
  const outcomes = discoverPairOutcomes(snapshot, options.execRoot, options.workspaceId);
  const tabIds = new Set(outcomes.map((outcome) => (outcome.kind === 'pair' ? outcome.pair.tabId : outcome.tabId)));
  await Promise.all(
    [...state.benched]
      .filter(([tabId, record]) => record.kind === 'error' && !tabIds.has(tabId))
      .map(([tabId]) => errorBenchHolds(tabId, options.execRoot, effects, state))
  );
  for (const outcome of outcomes) {
    if (outcome.kind === 'pair' && runtime.loops.has(outcome.pair.tabId)) {
      if (state.benched.get(outcome.pair.tabId)?.kind === 'error') state.benched.delete(outcome.pair.tabId);
      continue;
    }
    const discovered = discoveryOutcomeIdentity(outcome);
    if (await errorBenchHolds(discovered.tabId, options.execRoot, effects, state, discovered.label)) continue;
    if (outcome.kind === 'refusal') {
      await benchOnError(outcome.tabId, outcome.label, outcome.error, options.execRoot, connector, effects, state);
    } else {
      state.benched.delete(outcome.pair.tabId);
      const loop = createWatchPairLoop(outcome.pair, runtime.pairLoop);
      runtime.loops.set(outcome.pair.tabId, loop);
    }
  }
  await reconcileMergeRelease({ ...runtime, config: runtime.state.config, snapshot });
}

async function reconcileSupervisionLanesOutOfProcess(runtime: WatchHostRuntime): Promise<number | null> {
  const warn = (reason: string, details: Readonly<Record<string, string | number>>): null => {
    runtime.effects.warn(JSON.stringify({ kind: 'supervision-lane-probe-failed', reason, ...details }));
    return null;
  };
  try {
    const result = await runtime.effects.execute({
      command: process.execPath,
      args: [path.join(runtime.options.execRoot, SUPERVISION_LIVENESS_SCRIPT), 'reconcile-lanes', '--continuous'],
      cwd: runtime.options.execRoot,
      timeoutMs: LIFECYCLE_TIMEOUT_MS,
      signal: runtime.stopController.signal
    });
    if (result.exitStatus !== 0)
      return warn('non-zero-exit', { exitStatus: result.exitStatus, stdout: result.stdout, stderr: result.stderr });
    const value = result.stdout.match(/^Supervision lanes: next-deadline-at (.*)$/m)?.[1];
    if (value === undefined) return warn('missing-next-deadline', { stdout: result.stdout, stderr: result.stderr });
    if (value === 'none') return null;
    const deadlineMs = Date.parse(value);
    return Number.isNaN(deadlineMs) ? warn('unparseable-next-deadline', { value }) : deadlineMs;
  } catch (error) {
    return warn('execution-error', { message: error instanceof Error ? error.message : String(error) });
  }
}

async function notifyPendingQuestions(runtime: WatchHostRuntime): Promise<void> {
  const scan = readPendingQuestionMarkers(runtime.options.execRoot);
  scan.failures.forEach((failure) => runtime.effects.warn(pendingQuestionFailureWarning(failure)));
  for (const marker of scan.markers) {
    await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
      key: `${marker.pane_id}|${marker.question_id}|${marker.opened_at}`,
      title: `Question pending: ${marker.pane_id}`,
      body: `Question ${marker.question_id} is pending in pane ${marker.pane_id}`,
      pair: 'watch',
      event: {
        channel: 'log',
        kind: 'driver',
        target: 'watch',
        reason: `question ${marker.question_id} pending in pane ${marker.pane_id}`
      }
    });
  }
}

function futureLaneDeadlineOrUndefined(
  deadline: number | null,
  now: number,
  probeStartedAt: number | undefined
): number | undefined {
  if (deadline === null) return undefined;
  if (deadline > now) return deadline;
  return probeStartedAt !== undefined && deadline > probeStartedAt ? now + RETRY_BACKOFF_MS : undefined;
}

async function runWatchCycle(runtime: WatchHostRuntime): Promise<boolean> {
  if (runtime.control.current.stopKind !== undefined || (await stopForSourceAdvance(runtime))) return false;
  if (!(await refreshWatchControl(runtime))) return false;
  await notifyPendingQuestions(runtime);
  let laneDeadline: number | null = null;
  let probeStartedAt: number | undefined;
  if (!runtime.operational.paused) {
    await reconcileWatchPairs(runtime);
    probeStartedAt = Date.parse(runtime.effects.now());
    laneDeadline = await reconcileSupervisionLanesOutOfProcess(runtime);
  }
  if (runtime.options.once || runtime.control.current.stopKind !== undefined) return false;
  const now = Date.parse(runtime.effects.now());
  const futureLaneDeadline = futureLaneDeadlineOrUndefined(laneDeadline, now, probeStartedAt);
  const retryDeadline = runtime.operational.paused
    ? undefined
    : nextErrorBenchRetryDeadline(runtime.operational.benched, now);
  await runtime.triggers.next(
    {
      atMs: Math.min(
        now + SUPERVISION_DEADMAN_MS,
        retryDeadline ?? now + SUPERVISION_DEADMAN_MS,
        futureLaneDeadline ?? now + SUPERVISION_DEADMAN_MS
      ),
      kind: 'deadman'
    },
    runtime.stopController.signal
  );
  return true;
}

async function runWatchLoop(runtime: WatchHostRuntime): Promise<void> {
  let watching = true;
  while (watching) watching = await runWatchCycle(runtime);
  await Promise.all([...runtime.loops.values()]);
  if (runtime.state.sourceDrain !== null) await runtime.state.sourceDrain;
  if (runtime.state.diagnosticsFailure !== null) throw runtime.state.diagnosticsFailure;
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
  const options: ReconciliationOptions = workerOptions;
  validateTemplates(config);
  const snapshots = createSharedSnapshotReader(connector);
  let lock: SessionLockHandle;
  try {
    lock = await acquireWatchSessionLock({ workerOptions, effects, connector, operational });
  } catch (error) {
    if (!(error instanceof SessionLockRefusalError)) throw error;
    return persistWatchLockRefusal({ state: operational, effects, refusal: error });
  }
  const sourceAtLaunch = await readWatchSourceSnapshot(effects);
  const stopController = new AbortController();
  const control: WatchControlStore = { current: { generation: 0, config, paused: false }, waiters: new Set() };
  const loops = new Map<string, Promise<void>>();
  const triggers = effects.openTriggerSource(
    [lock.directory, lock.pendingWakeDirectory, options.pauseFilePath, path.join(options.execRoot, 'issues', 'open')],
    watchSourcePaths(),
    async (): Promise<void> => {
      await connector.snapshot();
    },
    (record): void => effects.warn(JSON.stringify(record))
  );
  // The loop callback closes over `runtime`, which is declared below and initialized before any
  // loop can invoke the callback.
  const pairLoop: WatchPairLoopRuntime = {
    options,
    control,
    snapshots,
    connector,
    effects,
    operational,
    stopSignal: stopController.signal,
    registry: loops,
    onDiagnosticsFailure: (error): void => {
      runtime.state.diagnosticsFailure = error;
      requestStop(runtime, 'reload-diagnostics-unavailable', 'diagnostics-unavailable');
    }
  };
  const runtime: WatchHostRuntime = {
    workerOptions,
    options,
    effects,
    connector,
    operational,
    sourceAtLaunch,
    snapshots,
    lock,
    stopController,
    triggers,
    control,
    loops,
    pairLoop,
    state: {
      config,
      migrationComplete: false,
      tailsFlushed: false,
      diagnosticsFailure: null,
      sourceDrain: null,
      uncommittedSourceHeld: false
    }
  };
  return runtime;
}

type WatchRuntimeSettlement =
  { kind: 'completed'; outcome: WatchHostOutcome } | { kind: 'failed'; outcome: 'failed'; error: unknown };

async function settleStoppedWatchLoops(
  runtime: WatchHostRuntime,
  outcome: WatchHostOutcome
): Promise<WatchRuntimeSettlement> {
  try {
    await Promise.all([...runtime.loops.values()]);
    return { kind: 'completed', outcome };
  } catch (error) {
    return { kind: 'failed', outcome: 'failed', error };
  }
}

async function settleWatchRuntime(runtime: WatchHostRuntime): Promise<WatchRuntimeSettlement> {
  try {
    await announceWatchStart(runtime);
    await runWatchLoop(runtime);
    return { kind: 'completed', outcome: runtime.control.current.stopKind ?? 'completed' };
  } catch (error) {
    if (error instanceof DiagnosticsOperationError)
      return { kind: 'completed', outcome: 'reload-diagnostics-unavailable' };
    const stopKind = runtime.control.current.stopKind;
    if (error instanceof CommandAbortedError && stopKind !== undefined)
      return settleStoppedWatchLoops(runtime, stopKind);
    return { kind: 'failed', outcome: 'failed', error };
  }
}

type BoundaryPersistence = { kind: 'persisted' } | { kind: 'failed'; error: unknown };

async function persistSettledWatchBoundary(
  runtime: WatchHostRuntime,
  settlement: WatchRuntimeSettlement
): Promise<BoundaryPersistence> {
  try {
    await persistPassBoundary({
      state: runtime.operational,
      effects: runtime.effects,
      host: 'watch',
      outcome: settlement.outcome
    });
    return { kind: 'persisted' };
  } catch (error) {
    return { kind: 'failed', error };
  }
}

async function cleanupWatchRuntime(
  runtime: WatchHostRuntime,
  unsubscribe: () => void,
  settlement: WatchRuntimeSettlement
): Promise<BoundaryPersistence> {
  if (!runtime.state.tailsFlushed) flushAllFailureNarrationTails(runtime.operational, runtime.effects);
  unsubscribe();
  runtime.triggers.close();
  const boundary = await persistSettledWatchBoundary(runtime, settlement);
  await releaseSessionLock(runtime.lock, runtime.effects);
  return boundary;
}

async function executeWatchRuntime(runtime: WatchHostRuntime): Promise<WatchHostOutcome> {
  const unsubscribe = subscribeWatchControls(runtime);
  const settlement = await settleWatchRuntime(runtime);
  const boundary = await cleanupWatchRuntime(runtime, unsubscribe, settlement);
  if (boundary.kind === 'failed') {
    if (settlement.kind === 'failed')
      throw new AggregateError(
        [settlement.error, boundary.error],
        'Watch runtime and pass-boundary persistence failed'
      );
    throw boundary.error;
  }
  if (settlement.kind === 'failed') throw settlement.error;
  return settlement.outcome;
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
    await persistPassBoundary({ state: operational, effects, host: 'watch', outcome: 'disabled' });
    return 'completed';
  }
  return executeWatchRuntime(await initializeWatchRuntime(workerOptions, effects, connector, operational, config));
}
