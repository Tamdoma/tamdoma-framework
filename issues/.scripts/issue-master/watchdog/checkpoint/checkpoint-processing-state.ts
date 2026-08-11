import * as checkpoint from '../../../checkpoint-context-rotation';
import type { LivenessState } from '../../../issue-master-liveness';
import * as epoch from '../../monitor-epochs';
import type { IssuesConfig } from '../../../lifecycle';
import * as pairApi from '../../../pair-orchestrator';
import type {
  CheckpointHostDependencies,
  JsonPrimitive,
  SerializedStateUpdater,
  TransportDependencies,
  WatchdogScope
} from '../watchdog-contract';
import type { activePairTargetRef } from '../watchdog-contract';
import { normalizePath } from '../../path-normalization';
import * as runtime from '../watchdog-infrastructure';
import * as policy from '../checkpoint-policy';

export type Target = ReturnType<CheckpointHostDependencies['activeTargets']>[number];
export type StatusRead = NonNullable<ReturnType<CheckpointHostDependencies['readTargetStatus']>>;
export type Slot = 'a' | 'b';
export type Pane = pairApi.DiscoveredPair['slots']['a'];
export type Config = NonNullable<IssuesConfig['orchestrator']>;
export type Opportunity = ReturnType<typeof checkpoint.evaluateCheckpointOpportunity>;
export type RotationOpportunity = Extract<Opportunity, { kind: 'clear-pending' | 'newly-completed' }>;
export type Scope = ReturnType<typeof runtime.checkpointScope>;
export type Connector = ReturnType<typeof pairApi.createHerdrConnector>;
export type Operational = ReturnType<typeof pairApi.createOperationalState>;

export function parsedCheckpointStatus(statusRead: StatusRead): pairApi.VersionedParsedRunStatus {
  const parsed = pairApi.parseLifecycleStatusJson(JSON.stringify(statusRead), 'checkpoint status');
  if (!('statusState' in parsed) || parsed.statusState !== 'present')
    throw new Error('Expected present checkpoint status');
  return parsed.status;
}

export function pairMap(
  snapshot: pairApi.SessionSnapshot,
  controlRoot: string,
  workspaceId: string
): ReadonlyMap<string, pairApi.DiscoveredPair> {
  const pairs = new Map<string, pairApi.DiscoveredPair>();
  for (const outcome of pairApi.discoverPairOutcomes(snapshot, normalizePath(controlRoot), workspaceId)) {
    if (outcome.kind === 'pair' && !pairs.has(outcome.pair.label)) pairs.set(outcome.pair.label, outcome.pair);
  }
  return pairs;
}

export interface CheckpointStateController {
  checkpoint(): checkpoint.CheckpointContextRotationState;
  commit(): Promise<void>;
  epochs(): epoch.MonitorEpochState;
  latest(): LivenessState;
  replace(next: checkpoint.CheckpointContextRotationState): void;
  replaceEpochs(next: epoch.MonitorEpochState): void;
}

export interface ProcessingEnvironment {
  connector: Connector;
  dependencies: TransportDependencies;
  driver: LivenessState['driver'];
  host: CheckpointHostDependencies;
  operational: Operational;
  snapshot: pairApi.SessionSnapshot;
  state: CheckpointStateController;
  watchdogScope: WatchdogScope;
}

export interface SlotContext extends ProcessingEnvironment {
  observedRecords: readonly checkpoint.CompletedWorkflowRecord[];
  pair: pairApi.DiscoveredPair;
  pane: Pane;
  scope: Scope;
  slot: Slot;
  statusRead: StatusRead;
  target: Target;
  targetRef: ReturnType<typeof activePairTargetRef>;
  tracker: checkpoint.CheckpointTracker | undefined;
}

export function coveredByDriver(context: SlotContext, benchFingerprint: string): boolean {
  if (context.driver.kind === 'degraded') return true;
  return context.driver.coverage.some(
    (entry) =>
      entry.targetKey === pairApi.targetKey(context.targetRef) && entry.benchStateKeyFingerprint === benchFingerprint
  );
}

export interface SuccessorRequest {
  activePair: pairApi.DiscoveredPair;
  config: Config;
  expectedSuccessor: checkpoint.CheckpointSuccessorExpectation | null;
  fingerprint: checkpoint.CheckpointFingerprint;
  replacementSessionId: string;
  threshold: number;
  usedTokens: number;
}

export interface FailureRequest {
  extras?: Readonly<Record<string, JsonPrimitive>>;
  fingerprint: checkpoint.CheckpointFingerprint | null;
  reason: string;
  sessionId: string;
}

export interface RotationRequest {
  config: Config;
  expectedSuccessor: checkpoint.CheckpointSuccessorExpectation | null;
  fingerprint: checkpoint.CheckpointFingerprint;
  threshold: number;
  usedTokens: number;
}

export type SuccessorSubmission = { kind: 'started' } | { error?: string; kind: 'failed'; reason: string };
export type UsageEvaluation = { kind: 'stop' } | { kind: 'rotate'; usedTokens: number };
export type ClearEvaluation =
  { kind: 'stop' } | { kind: 'cleared'; pair: pairApi.DiscoveredPair; replacementSessionId: string };

export function createStateController(
  initialLatest: LivenessState,
  initialCheckpoint: checkpoint.CheckpointContextRotationState,
  initialEpochs: epoch.MonitorEpochState,
  updater: SerializedStateUpdater
): CheckpointStateController {
  let latestState = initialLatest;
  let checkpointState = initialCheckpoint;
  let epochState = initialEpochs;
  return {
    checkpoint: (): checkpoint.CheckpointContextRotationState => checkpointState,
    commit: async (): Promise<void> => {
      latestState = await updater.mutate((current) =>
        runtime.updateMonitorEpochState(runtime.updateCheckpointState(current, checkpointState), epochState)
      );
      checkpointState = runtime.checkpointTrackerState(latestState);
      epochState = runtime.monitorEpochState(latestState);
    },
    epochs: (): epoch.MonitorEpochState => epochState,
    latest: (): LivenessState => latestState,
    replace: (next: checkpoint.CheckpointContextRotationState): void => {
      checkpointState = next;
    },
    replaceEpochs: (next: epoch.MonitorEpochState): void => {
      epochState = next;
    }
  };
}

export function slotMonitorKeys(context: SlotContext): { bindingKey: string; watcherKey: string } {
  const key = pairApi.targetKey(context.targetRef);
  return {
    bindingKey: epoch.slotBindingKey(key, context.slot),
    watcherKey: epoch.slotSuccessorWatcherKey(key, context.slot)
  };
}

// The clear boundary: the slot's epoch advances once, which drops the predecessor's
// successor watcher, and the fresh expectation is bound to the new epoch.
export function bindSlotSuccessorMonitor(
  context: SlotContext,
  request: { expectedSuccessor: checkpoint.CheckpointSuccessorExpectation | null; replacementSessionId: string }
): void {
  const keys = slotMonitorKeys(context);
  const at = context.state.latest().observedAt;
  const advanced = epoch.advanceMonitorEpoch(context.state.epochs(), {
    at,
    bindingKey: keys.bindingKey,
    cause: 'acknowledged-clear',
    paneId: context.pane.paneId,
    sessionId: request.replacementSessionId
  });
  context.state.replaceEpochs(
    request.expectedSuccessor === null
      ? advanced
      : epoch.bindMonitorWatcher(advanced, {
          at,
          bindingKey: keys.bindingKey,
          expectedAction: request.expectedSuccessor.semanticKey,
          paneId: context.pane.paneId,
          sessionId: request.replacementSessionId,
          targetKey: pairApi.targetKey(context.targetRef),
          watcherKey: keys.watcherKey,
          workspaceId: context.watchdogScope.workspaceId
        })
  );
}

// A pending successor is only dispatched while its binding is still the live one. Any pane
// replacement or further session rotation reconciles the epoch forward, which retires the
// watcher, and the tracker terminates instead of narrating at a dead context.
export async function retireStaleSuccessorMonitor(context: SlotContext, request: SuccessorRequest): Promise<boolean> {
  if (request.expectedSuccessor === null) return false;
  const keys = slotMonitorKeys(context);
  const reconciled = epoch.reconcileMonitorBinding(context.state.epochs(), {
    at: context.state.latest().observedAt,
    bindingKey: keys.bindingKey,
    paneId: context.pane.paneId,
    sessionId: context.pane.sessionId
  });
  context.state.replaceEpochs(reconciled);
  const verdict = epoch.classifyMonitorWatcher(reconciled, keys.watcherKey);
  if (verdict.kind === 'live') return false;
  await recordNoSuccessor(context, request, `monitor-retired:${verdict.reason}`);
  return true;
}

export async function recordFailure(context: SlotContext, request: FailureRequest): Promise<void> {
  context.state.replace(
    checkpoint.recordCheckpointFailure({
      evidence: policy.checkpointFailureEvidence(context.target, context.slot, context.pane, request.extras),
      fingerprint: request.fingerprint,
      observedRecords: context.observedRecords,
      reason: request.reason,
      scope: context.scope,
      sessionId: request.sessionId,
      state: context.state.checkpoint()
    })
  );
  await context.state.commit();
}

export async function recordNoSuccessor(
  context: SlotContext,
  request: SuccessorRequest,
  reason: string
): Promise<void> {
  context.state.replace(
    checkpoint.recordNoSuccessor({
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      observedRecords: context.observedRecords,
      reason,
      replacementSessionId: request.replacementSessionId,
      scope: context.scope,
      state: context.state.checkpoint(),
      threshold: request.threshold,
      usedTokens: request.usedTokens
    })
  );
  await context.state.commit();
}

export async function handleImmediateOpportunity(context: SlotContext, opportunity: Opportunity): Promise<boolean> {
  if (opportunity.kind === 'baseline' || opportunity.kind === 'none') {
    await context.state.commit();
    return true;
  }
  if (opportunity.kind === 'multiple-delta') {
    await recordFailure(context, {
      extras: { added: opportunity.added.length },
      fingerprint: null,
      reason: 'multiple-delta',
      sessionId: context.pane.sessionId
    });
    return true;
  }
  if (opportunity.kind === 'clear-ambiguous') {
    await recordFailure(context, {
      fingerprint: opportunity.fingerprint,
      reason: 'clear-ambiguous',
      sessionId: context.pane.sessionId
    });
    return true;
  }
  if (opportunity.kind === 'successor-ambiguous') {
    await recordFailure(context, {
      extras: { actionId: opportunity.attempt.actionId },
      fingerprint: opportunity.fingerprint,
      reason: 'successor-ambiguous',
      sessionId: context.pane.sessionId
    });
    return true;
  }
  return false;
}
