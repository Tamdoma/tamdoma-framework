#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { sessionLockIdentity } from './adoption-lock-policy';
import type { SessionSnapshot } from './command-boundaries';
import { BoundaryParseError, CommandExecutionError, OrchestratorRefusalError, refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { emitCommandFailureNarration, paneNarrationContext } from './connector-contract';
import { refuseNonCurrentStatus, targetArguments } from './diagnostics-rendering';
import { loadPersistedOwnedBenches } from './bench-owner-store';
import { loadPersistedReapedBenches } from './failure-recovery';
import type { DriverRunStatusToken, Slot } from './driver-model';
import { PARK_RELEASE_FORM, SETTLE_DEBOUNCE_MS, WAKE_SETTLE_BUDGET_MS } from './driver-model';
import { createHerdrConnector } from './herdr-connector';
import type { ReconciliationOptions } from './iteration-context';
import { freshCapture } from './iteration-context';
import type { PresentVersionedStatusRead } from './lifecycle-boundary-codec';
import { isNonCurrentStatusRead, targetKey } from './lifecycle-boundary-codec';
import type { TargetRef } from './lifecycle-boundary-model';
import { emitOperationalNarration } from './narration';
import { adoptPair, writePairFileQueued } from './pair-adoption';
import type { DiscoveredPair } from './pair-discovery';
import { discoverPairOutcomes } from './pair-discovery';
import { releasePairFile } from './pair-file-codec';
import { persistSettledWakeBoundary } from './pass-boundary-persistence';
import type { AdoptedPair } from './postcondition-policy';
import { validateTemplates } from './prompt-templates';
import type { RepositoryReconciliationRequest, WatchHostOutcome, WatchSourceSnapshot } from './reconciliation-contract';
import type { PairReconciliationScheduler } from './reconciliation-scheduler';
import {
  createOperationalState,
  createPairReconciliationScheduler,
  drainPairReconciliations,
  eligibleControlRoots,
  flushAllFailureNarrationTails,
  handleWakePassFailure,
  initializeStandaloneNarration,
  readPauseFlag,
  reconcileMergeRelease,
  retireStaleImplementationFootprints,
  scheduleRepositoryReconciliation,
  waitForReconciliationsOrWake
} from './reconciliation-scheduler';
import { ACTION_CLASSIFICATION } from './reducer-model';
import type { SessionLockHandle } from './session-lock';
import {
  acquireSessionLockOrRequestWake,
  consumePendingWakeToken,
  ordinaryWakeRequested,
  recordBlockCapReleases,
  readTargetStatus,
  refuseMalformedStatus,
  releaseSessionLock,
  runLifecycleCommand,
  runStatusMigrateAll
} from './session-lock';
import type { LockOwner } from './session-lock-contract';
import { reloadableSourceChange, sameWatchSourceSnapshot, watchSourcePaths } from './watch-sources';
export {
  changedWatchSourcePaths,
  reloadableSourceChange,
  sameWatchSourceSnapshot,
  watchLifecyclePath,
  watchMergeDrainPath,
  watchSourcePaths
} from './watch-sources';

export interface WakePassRequest {
  lock: SessionLockHandle;
  options: ReconciliationOptions;
  effects: HostEffects;
  sourceAtLaunch: WatchSourceSnapshot;
  migratedRoots: Set<string>;
  wakeOperational: OperationalState;
}

type EligibleControlRoot = Awaited<ReturnType<typeof eligibleControlRoots>>[number];

interface WakeRootRuntime {
  operational: OperationalState;
  scheduler: PairReconciliationScheduler;
}

async function drainWakeSchedulers(
  runtimes: ReadonlyMap<string, WakeRootRuntime>,
  connector: HerdrConnector,
  effects: HostEffects,
  outcome: WatchHostOutcome
): Promise<WatchHostOutcome> {
  for (const [root, runtime] of runtimes) {
    try {
      await drainPairReconciliations(runtime.scheduler);
    } catch (error) {
      if (!(
        error instanceof OrchestratorRefusalError ||
        error instanceof BoundaryParseError ||
        error instanceof CommandExecutionError
      ))
        throw error;
      await handleWakePassFailure({ root, error, operational: runtime.operational, connector, effects });
    }
  }
  return outcome;
}

function unavailableRegistrySnapshot(): SessionSnapshot {
  return {
    id: 'registry-unavailable',
    agents: [],
    layouts: [],
    tabs: [],
    paneIds: [],
    protocol: 0,
    version: 'registry-unavailable'
  };
}

async function readWakeSnapshot(
  connector: HerdrConnector,
  effects: HostEffects,
  wakeOperational: OperationalState
): Promise<SessionSnapshot> {
  try {
    return await connector.snapshot();
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    await emitCommandFailureNarration(wakeOperational, effects, error, {
      channel: 'warn',
      kind: 'bench',
      target: 'watch',
      pair: 'watch',
      slot: null,
      action: `${error.request.args[0] ?? 'command'}:${error.request.args[1] ?? 'run'}`,
      subject: 'wake registry snapshot',
      disposition: 'reconciling the configured control root'
    });
    return unavailableRegistrySnapshot();
  }
}

export function wakeRootRuntime(
  root: string,
  runtimes: Map<string, WakeRootRuntime>,
  wakeOperational: OperationalState
): WakeRootRuntime {
  const existing = runtimes.get(root);
  if (existing !== undefined) return existing;
  const runtime = {
    operational: createOperationalState(undefined, wakeOperational.narration, {
      blockCapReleases: wakeOperational.blockCapReleases,
      blockCapRevocations: wakeOperational.blockCapRevocations,
      passCounters: wakeOperational.passCounters
    }),
    scheduler: createPairReconciliationScheduler()
  };
  runtimes.set(root, runtime);
  return runtime;
}

async function reconcileEligibleRoot(
  ...[entry, request, snapshot, connector, runtimes]: [
    EligibleControlRoot,
    WakePassRequest,
    SessionSnapshot,
    HerdrConnector,
    Map<string, WakeRootRuntime>
  ]
): Promise<void> {
  if (entry.kind === 'failure') {
    await connector.notify('Pair wake failed', `${entry.root}: ${entry.error.message.slice(0, 300)}`);
    return;
  }
  const knownRoot = runtimes.has(entry.root);
  const runtime = wakeRootRuntime(entry.root, runtimes, request.wakeOperational);
  if (!knownRoot) {
    await loadPersistedReapedBenches(entry.root, request.effects, runtime.operational);
    await loadPersistedOwnedBenches(entry.root, request.effects, runtime.operational);
  }
  if (!request.migratedRoots.has(entry.root)) {
    await runStatusMigrateAll(entry.root, request.effects);
    request.migratedRoots.add(entry.root);
  }
  try {
    validateTemplates(entry.config);
    retireStaleImplementationFootprints(entry.root, runtime.operational, request.effects);
    const reconciliationRequest: RepositoryReconciliationRequest & { readonly snapshot: SessionSnapshot } = {
      config: entry.config,
      options: { ...request.options, execRoot: entry.root },
      connector,
      effects: request.effects,
      operational: runtime.operational,
      snapshot
    };
    scheduleRepositoryReconciliation(reconciliationRequest, runtime.scheduler);
    await reconcileMergeRelease(reconciliationRequest);
  } catch (error) {
    if (!(
      error instanceof OrchestratorRefusalError ||
      error instanceof BoundaryParseError ||
      error instanceof CommandExecutionError
    ))
      throw error;
    await handleWakePassFailure({
      root: entry.root,
      error,
      operational: runtime.operational,
      connector,
      effects: request.effects
    });
  }
}

// The wake host must stop as soon as the driver source it launched from moves, so the next launch
// runs the merged code. Kept beside the pass rather than inside it: the pass's loop is already at
// the readability ceiling, and this branch is a self-contained question with a nullable answer.
async function sourceAdvancedOutcome(request: WakePassRequest): Promise<WatchHostOutcome | null> {
  const { effects, sourceAtLaunch, wakeOperational } = request;
  const current = await readWatchSourceSnapshot(effects);
  if (sameWatchSourceSnapshot(sourceAtLaunch, current)) return null;
  // One reload rule for both hosts: uncommitted source is not code anyone chose to run, so it never
  // stops a host. The relaunch happens on the commit.
  if (
    !reloadableSourceChange({
      launch: sourceAtLaunch,
      current,
      uncommittedPaths: await effects.readUncommittedSourcePaths()
    })
  )
    return null;
  emitOperationalNarration(wakeOperational, effects, 'watch', {
    channel: 'log',
    kind: 'driver',
    target: 'watch',
    reason: 'driver source advanced on disk; stopping wake host for relaunch with the new code'
  });
  return wakeOperational.narration.diagnostics.kind === 'available' ? 'reload' : 'reload-diagnostics-unavailable';
}

export async function runWakePass(request: WakePassRequest): Promise<WatchHostOutcome> {
  const { lock, options, effects, wakeOperational } = request;
  const connector = createHerdrConnector(
    options.execRoot,
    effects,
    wakeOperational,
    SETTLE_DEBOUNCE_MS,
    effects.herdrBinPath
  );
  const runtimes = new Map<string, WakeRootRuntime>();
  const drainAll = (outcome: WatchHostOutcome): Promise<WatchHostOutcome> =>
    drainWakeSchedulers(runtimes, connector, effects, outcome);
  const settleDeadlineAtMs = Date.parse(effects.now()) + WAKE_SETTLE_BUDGET_MS;
  // The pending-wake directory is a sibling of the lock directory, so watching the lock directory
  // alone never surfaces a contended contender's wake token before the next natural pass.
  const triggers = effects.openTriggerSource(
    [lock.directory, lock.pendingWakeDirectory],
    watchSourcePaths(),
    async (): Promise<void> => {
      await connector.snapshot();
    },
    (record): void => effects.warn(JSON.stringify(record))
  );
  try {
    for (;;) {
      recordBlockCapReleases(wakeOperational, await consumePendingWakeToken(lock.directory, effects));
      if (await readPauseFlag(options.pauseFilePath, effects)) return await drainAll('completed');
      const advanced = await sourceAdvancedOutcome(request);
      if (advanced !== null) return await drainAll(advanced);
      const snapshot = await readWakeSnapshot(connector, effects, wakeOperational);
      for (const entry of await eligibleControlRoots(snapshot, options.execRoot, options.workspaceId, effects)) {
        await reconcileEligibleRoot(entry, request, snapshot, connector, runtimes);
      }
      if (
        ordinaryWakeRequested(
          recordBlockCapReleases(wakeOperational, await consumePendingWakeToken(lock.directory, effects))
        )
      )
        continue;
      const schedulers = [...runtimes.values()].map((runtime) => runtime.scheduler);
      const waited = await waitForReconciliationsOrWake({
        lockDirectory: lock.directory,
        schedulers,
        effects,
        operational: wakeOperational,
        triggers,
        settleDeadlineAtMs
      });
      if (waited === 'wake') continue;
      if (waited === 'stale-settle') {
        emitOperationalNarration(wakeOperational, effects, 'watch', {
          channel: 'log',
          kind: 'driver',
          target: 'watch',
          reason:
            'wake settle budget exhausted with reconciliations still in flight; releasing the session lock so the next wake resumes the pending owners'
        });
        return 'stale-settle';
      }
      return await drainAll('completed');
    }
  } finally {
    triggers.close();
  }
}

export async function runWakeHost(
  options: ReconciliationOptions,
  effects: HostEffects
): Promise<WatchHostOutcome | 'contended'> {
  const identity = sessionLockIdentity(effects.socketPath, effects.temporaryDirectory, effects.workspaceId);
  const operational = createOperationalState(undefined, initializeStandaloneNarration(options.execRoot, effects));
  const sourceAtLaunch = await readWatchSourceSnapshot(effects);
  const migratedRoots = new Set<string>();
  let finalOutcome: WatchHostOutcome | 'contended' = 'contended';
  let blocker: LockOwner | undefined;
  let failure: { error: unknown } | undefined;
  try {
    for (;;) {
      const acquired = await acquireSessionLockOrRequestWake(effects);
      if (acquired.kind === 'contended') {
        blocker = acquired.owner;
        break;
      }
      let outcome: WatchHostOutcome;
      try {
        outcome = await runWakePass({
          lock: acquired.handle,
          options,
          effects,
          sourceAtLaunch,
          migratedRoots,
          wakeOperational: operational
        });
      } finally {
        await releaseSessionLock(acquired.handle, effects);
      }
      finalOutcome = outcome;
      if (outcome === 'reload' || outcome === 'reload-diagnostics-unavailable' || outcome === 'stale-settle') break;
      if (
        !ordinaryWakeRequested(
          recordBlockCapReleases(operational, await consumePendingWakeToken(identity.directory, effects))
        )
      )
        break;
    }
  } catch (error) {
    failure = { error };
  }
  flushAllFailureNarrationTails(operational, effects);
  await persistSettledWakeBoundary({
    operational,
    effects,
    outcome: failure === undefined ? finalOutcome : 'failed',
    blocker,
    failure
  });
  return finalOutcome;
}

export function pairContainsPane(pair: DiscoveredPair, paneId: string): boolean {
  return pair.slots.a.paneId === paneId || pair.slots.b.paneId === paneId;
}

export async function resolveFocusedPair(
  paneId: string,
  connector: HerdrConnector,
  effects: HostEffects
): Promise<{ root: string; config: IssuesOrchestrator; pair: DiscoveredPair }> {
  return resolveSnapshotPair(await connector.snapshot(), paneId, effects);
}

export async function resolveSnapshotPair(
  snapshot: SessionSnapshot,
  paneId: string,
  effects: HostEffects
): Promise<{ root: string; config: IssuesOrchestrator; pair: DiscoveredPair }> {
  const agents = snapshot.agents.filter((agent) => agent.paneId === paneId);
  if (agents.length !== 1)
    refuse('focused-pane', `Expected focused pane to resolve exactly once in the Herdr snapshot`, {
      paneId,
      matches: agents.length
    });
  const root = path.resolve(agents[0].cwd);
  const config = await effects.readOrchestratorConfig(root);
  if (config?.enabled !== true)
    refuse('focused-pane', `Focused pane cwd is not an orchestrator-enabled lifecycle control root`, { paneId, root });
  const pairs = discoverPairOutcomes(snapshot, root, effects.workspaceId).flatMap((outcome) =>
    outcome.kind === 'pair' && pairContainsPane(outcome.pair, paneId) ? [outcome.pair] : []
  );
  if (pairs.length !== 1)
    refuse('focused-pane', `Expected focused pane to belong to exactly one eligible pair`, {
      paneId,
      matches: pairs.length
    });
  return { root, config, pair: pairs[0] };
}

export async function runAdoptReleaseAction(
  execRoot: string,
  paneId: string,
  effects: HostEffects
): Promise<'adopted' | 'released'> {
  const operational = createOperationalState(undefined, initializeStandaloneNarration(execRoot, effects));
  const connector = createHerdrConnector(execRoot, effects, operational, SETTLE_DEBOUNCE_MS, effects.herdrBinPath);
  const focused = await resolveFocusedPair(paneId, connector, effects);
  const adopted = await adoptPair(focused.pair, focused.config, focused.root, effects, operational);
  if (adopted.released) {
    await adoptPair(focused.pair, focused.config, focused.root, effects, operational, 'clear-released');
    await connector.notify('Pair adopted', `${focused.pair.label} will be driven by the orchestrator`);
    return 'adopted';
  }
  await writePairFileQueued(adopted.pairPath, effects, operational, (current) => releasePairFile(current));
  await connector.notify('Pair released', `${focused.pair.label} will not be driven until adopted again`);
  return 'released';
}

export function panesSettled(pair: DiscoveredPair): boolean {
  return (['a', 'b'] as const).every((slot) => pair.slots[slot].status !== 'working');
}

export async function writeParkHold(execRoot: string, target: TargetRef, effects: HostEffects): Promise<void> {
  await runLifecycleCommand(
    execRoot,
    [['status', 'write'].join('-'), ...targetArguments(target), 'park.hold'],
    effects
  );
}

export async function readVersionedTargetStatus(
  execRoot: string,
  target: TargetRef,
  effects: HostEffects
): Promise<PresentVersionedStatusRead> {
  const statusBoundary = await readTargetStatus(execRoot, target, effects);
  if (statusBoundary.kind === 'malformed') refuseMalformedStatus(statusBoundary.error, target);
  if (isNonCurrentStatusRead(statusBoundary.value)) refuseNonCurrentStatus(statusBoundary.value, target);
  if (statusBoundary.value.statusState === 'absent')
    refuse('run-status-absent', `Run status is absent for ${targetKey(target)}`);
  return statusBoundary.value;
}

export async function parkPair(
  adopted: AdoptedPair,
  execRoot: string,
  connector: HerdrConnector,
  effects: HostEffects
): Promise<'parked'> {
  const capture = await freshCapture(adopted, execRoot, connector, effects);
  if (capture.phase !== 'P-draft')
    refuse('focused-pane', `Focused target is not in the parkable phase`, {
      target: targetKey(capture.target),
      phase: capture.phase
    });
  if (!panesSettled(capture.pair))
    refuse('focused-pane', `Focused target has an in-flight pane`, { target: targetKey(capture.target) });
  if (capture.status.next_step === 'park.hold') return 'parked';
  if (capture.status.next_step === 'park.release')
    refuse('focused-pane', `Focused target is already releasing from park`, { target: targetKey(capture.target) });
  await writeParkHold(execRoot, capture.target, effects);
  return 'parked';
}

export async function unparkPair(
  ...[adopted, execRoot, paneId, connector, effects]: [AdoptedPair, string, string, HerdrConnector, HostEffects]
): Promise<'unparked'> {
  const before = await readVersionedTargetStatus(execRoot, adopted.target, effects);
  if (before.status.next_step !== 'park.hold')
    refuse('focused-pane', `Focused target is not parked`, { target: targetKey(adopted.target) });
  const pane = (['a', 'b'] as const)
    .map((slot) => adopted.pair.slots[slot])
    .find((candidate) => candidate.paneId === paneId);
  if (pane === undefined)
    refuse('focused-pane', `Focused pane is not part of the adopted pair`, {
      target: targetKey(adopted.target),
      paneId
    });
  const slot: Slot = adopted.pair.slots.a.paneId === paneId ? 'a' : 'b';
  const narration = paneNarrationContext(adopted.pair.label, slot, 'park-release');
  const pending = await connector.submitPrompt(pane, PARK_RELEASE_FORM, { narration });
  const started = await connector.observeStart(pending, undefined, narration);
  if (started.kind === 'expired')
    refuse('focused-pane', `Park release prompt was not delivered`, { target: targetKey(adopted.target), paneId });
  if (started.kind === 'detached')
    refuse('focused-pane', `Park release prompt detached locally`, { target: targetKey(adopted.target), paneId });
  const ended = await connector.observeEnd(started.started, undefined, narration);
  if (ended.kind === 'detached')
    refuse('focused-pane', `Park release prompt detached locally`, { target: targetKey(adopted.target), paneId });
  if (ended.kind === 'unobserved')
    refuse('focused-pane', `Park release prompt completion was not observed`, {
      target: targetKey(adopted.target),
      paneId
    });
  if (ended.ended.settledStatus === 'blocked')
    refuse('focused-pane', `Park release prompt blocked`, { target: targetKey(adopted.target), paneId });
  const after = await readVersionedTargetStatus(execRoot, adopted.target, effects);
  if (!isSubstantiveParkSuccessor(after.status.next_step)) {
    refuse('focused-pane', `Park release did not produce a substantive successor`, {
      target: targetKey(adopted.target)
    });
  }
  return 'unparked';
}

export function isSubstantiveParkSuccessor(nextStep: DriverRunStatusToken): boolean {
  return nextStep !== 'park.release' && ACTION_CLASSIFICATION[nextStep].kind === 'driveable';
}

export async function readWatchSourceSnapshot(
  effects: Pick<HostEffects, 'readWatchSources'>
): Promise<WatchSourceSnapshot> {
  return await effects.readWatchSources();
}
