import { createHash } from 'node:crypto';
import { type ActivePairTarget } from '../lifecycle';
import {
  type DiscoveredPair,
  type DriveAction,
  type PairFile,
  type PairRecord,
  type TargetRef
} from '../pair-orchestrator';
import type {
  AuthorizedActionSummary,
  ActionObservation,
  BoardObservation,
  DriverObservation,
  HealthState,
  JsonValue,
  LivenessState,
  StopEvaluation,
  TargetObservation,
  ProvisionalPairObservation,
  TransportState,
  WakeReason,
  WarningRecord,
  WatchdogEvaluation,
  WorkspaceIssueMasterLane
} from './liveness-model';
import { LIVENESS_PROTOCOL } from './liveness-model';
import { provisionalAuthorizedActions } from './provisional-pair-policy';
// The JSON boundary primitives live one level below this policy so a codec may use them without
// importing the policy that consumes the codec.
export {
  asArray,
  asNullableString,
  asNumber,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  parseJson,
  required
} from './json-boundary';
import { initialWorkspaceLane, selectedLaneSession } from './liveness-ownership';
import {
  classifyWakeReason,
  dueStalenessEntries,
  nextStallAlarmState,
  nextWakeObservationExtensions,
  parseInputWaitState,
  parseStalenessState,
  parseStallAlarmState,
  parseWakeObservableState,
  stallAlarmDueWorkspaceIds,
  writeStallAlarmState
} from './wake-observables';
import * as wakeExtension from './liveness-wake-extension-policy';
import { parseMergerAttentionState } from './merger-attention';
import {
  ISSUE_MASTER_RECONCILE_PROTOCOL,
  parseReconcileState,
  reconcileDifferences,
  writeReconcileState
} from './reconcile';

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function stableStringify(value: JsonValue): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string')
    return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    .join(',')}}`;
}

export function sha256(value: JsonValue): string {
  return createHash('sha256').update(stableStringify(value)).digest('hex');
}
export function structuredWarning(record: WarningRecord): void {
  console.warn(JSON.stringify(record));
}
export function activePairTargetRef(target: ActivePairTarget): TargetRef {
  return target.target === 'issue'
    ? { target: 'issue', slug: target.slug, phase: target.phase, stateFilePath: target.stateFilePath }
    : {
        target: 'series',
        series: target.series,
        leaf: target.leaf,
        phase: target.phase,
        stateFilePath: target.stateFilePath
      };
}
export function targetPathFromKey(value: string): string {
  if (value.startsWith('issue:')) return value.slice(6);
  if (value.startsWith('seed:')) return value.slice(5);
  const parts = value.split(':');
  if (parts.length === 3 && parts[0] === 'series') return `${parts[1]}/${parts[2]}`;
  throw new Error(`Unsupported target key ${JSON.stringify(value)}`);
}
export function runtimeForAction(
  action: DriveAction,
  pairFile: PairFile,
  pair: DiscoveredPair | null
): PairRecord['runtime'] | null {
  return pairFile[action.slot]?.runtime ?? pair?.slots[action.slot].runtime ?? null;
}
export function actionId(action: DriveAction): string {
  return action.id;
}

export function actionObservation(
  action: DriveAction,
  fingerprint: string,
  outcome: ActionObservation['outcome'],
  prompt: string
): ActionObservation {
  return {
    actionId: actionId(action),
    fingerprint,
    outcome,
    prompt,
    semanticKey: action.semanticKey,
    slot: action.slot
  };
}

export function emptyPromptActionObservation(
  action: DriveAction,
  targetKeyValue: string,
  outcome: ActionObservation['outcome']
): ActionObservation {
  return actionObservation(
    action,
    sha256({
      actionId: action.id,
      prompt: '',
      semanticKey: action.semanticKey,
      slot: action.slot,
      targetKey: targetKeyValue
    }),
    outcome,
    ''
  );
}
export function actionSummaryFingerprint(summary: Omit<AuthorizedActionSummary, 'fingerprint'>): string {
  return sha256(summary);
}
export function targetFingerprint(target: TargetObservation): string {
  return sha256({
    actionObservations: target.actionObservations.map((action) => ({
      actionId: action.actionId,
      fingerprint: action.fingerprint,
      outcome: action.outcome,
      prompt: action.prompt,
      semanticKey: action.semanticKey,
      slot: action.slot
    })),
    benchStateKeyFingerprint: target.benchStateKeyFingerprint,
    containment: target.containment,
    phase: target.phase,
    quietReason: target.quietReason,
    targetKey: target.targetKey,
    targetPath: target.targetPath
  });
}
type FingerprintedObservation = Pick<TargetObservation | ProvisionalPairObservation, 'targetKey' | 'targetFingerprint'>;

export function boardFingerprint(targets: readonly FingerprintedObservation[]): string {
  return sha256(
    targets.map((target) => ({ targetKey: target.targetKey, targetFingerprint: target.targetFingerprint }))
  );
}
export function authorizedActionFingerprint(actions: readonly AuthorizedActionSummary[]): string | null {
  return actions.length === 0 ? null : sha256(actions.map((action) => action.fingerprint));
}
export function changedSlugs(
  previous: Readonly<Record<string, string>>,
  targets: readonly (FingerprintedObservation & { targetPath: string })[]
): readonly string[] {
  const next = new Map(targets.map((target) => [target.targetKey, target.targetFingerprint]));
  return [
    ...new Set([
      ...targets
        .filter((target) => previous[target.targetKey] !== target.targetFingerprint)
        .map((target) => target.targetPath),
      ...Object.keys(previous)
        .filter((key) => !next.has(key))
        .map(targetPathFromKey)
    ])
  ].sort();
}

function activityFingerprint(lane: WorkspaceIssueMasterLane): string | null {
  const sessionId = selectedLaneSession(lane);
  const observed = lane.issueMaster;
  if (
    observed.selection !== 'matched' ||
    sessionId === null ||
    observed.revision === null ||
    observed.stateChangeSeq === null ||
    observed.status === null
  )
    return null;
  return sha256({
    revision: observed.revision,
    sessionId,
    stateChangeSeq: observed.stateChangeSeq,
    status: observed.status
  });
}

function laneWithActivity(
  previous: WorkspaceIssueMasterLane | undefined,
  observed: BoardObservation['lanes'][string],
  observedAt: string
): WorkspaceIssueMasterLane {
  const initial = initialWorkspaceLane(observed);
  const retained =
    previous === undefined
      ? initial
      : {
          ...initial,
          lastSuccessfullyDeliveredActionFingerprint: previous.lastSuccessfullyDeliveredActionFingerprint,
          lastWake: previous.lastWake,
          rotation: previous.rotation,
          transport: previous.transport
        };
  const fingerprint = activityFingerprint(retained);
  return {
    ...retained,
    activityFingerprint: fingerprint,
    lastActivityAt:
      fingerprint === null ? null : previous?.activityFingerprint === fingerprint ? previous.lastActivityAt : observedAt
  };
}

export function deriveHealth(request: {
  additionalReasons?: readonly string[];
  driver: DriverObservation;
  lanes: Readonly<Record<string, Pick<WorkspaceIssueMasterLane, 'health'>>>;
  targets: readonly TargetObservation[];
}): HealthState {
  const laneReasons = Object.entries(request.lanes).flatMap(([workspaceId, lane]) =>
    lane.health.reasons.map((reason) => `${workspaceId}:${reason}`)
  );
  const reasons = [
    ...laneReasons,
    ...(request.driver.kind === 'degraded' ? [request.driver.reason] : []),
    ...request.targets.flatMap((target) => (target.quietReason?.startsWith('degraded:') ? [target.quietReason] : [])),
    ...(request.additionalReasons ?? [])
  ];
  const uniqueReasons = [...new Set(reasons)].sort();
  if (Object.values(request.lanes).some((lane) => lane.health.kind === 'ambiguous'))
    return { kind: 'ambiguous', reasons: uniqueReasons };
  if (Object.values(request.lanes).some((lane) => lane.health.kind === 'dead'))
    return { kind: 'dead', reasons: uniqueReasons };
  return reasons.length === 0 ? { kind: 'ok', reasons: [] } : { kind: 'degraded', reasons: uniqueReasons };
}

export function nextState(previous: LivenessState | null, observation: BoardObservation): LivenessState {
  const lanes = Object.fromEntries(
    Object.entries(observation.lanes)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([workspaceId, lane]) => [
        workspaceId,
        laneWithActivity(previous?.lanes[workspaceId], lane, observation.observedAt)
      ])
  );
  const observedTargets = [...observation.targets, ...(observation.provisionalPairs ?? [])];
  const targetFingerprints = Object.fromEntries(
    observedTargets.map((target) => [target.targetKey, target.targetFingerprint])
  );
  const provisionalActions = provisionalAuthorizedActions(observation.provisionalPairs ?? []);
  const actions = [...observation.targets.flatMap((target) => target.authorizedActions), ...provisionalActions].sort(
    (left, right) => left.fingerprint.localeCompare(right.fingerprint)
  );
  return {
    protocol: LIVENESS_PROTOCOL,
    observedAt: observation.observedAt,
    targetFingerprints,
    boardFingerprint: boardFingerprint(observedTargets),
    changedSlugs: changedSlugs(previous?.targetFingerprints ?? {}, observedTargets),
    authorizedActions: actions,
    authorizedActionFingerprint: authorizedActionFingerprint(actions),
    driver: observation.driver,
    health: deriveHealth({
      additionalReasons: observation.health.reasons,
      driver: observation.driver,
      lanes,
      targets: observation.targets
    }),
    lanes,
    extensions: writeReconcileState(nextWakeObservationExtensions({ previous, observation }), {
      protocol: ISSUE_MASTER_RECONCILE_PROTOCOL,
      differences: reconcileDifferences({
        previousTargetKeys: Object.keys(previous?.targetFingerprints ?? {}),
        targets: observation.targets
      })
    })
  };
}

// The wake's dedup identity. Authorised actions alone cannot express a failure, a milestone, or a
// dead pane, so the reconciler's difference keys join them: an owed bell is a distinct wake even
// when the driver's dispatch vocabulary has nothing to authorise. An empty difference list leaves
// the identity exactly as it was, so the healthy path's fingerprint is unchanged.
export function wakeEvidenceFingerprint(state: LivenessState): string | null {
  const keys = parseReconcileState(state.extensions).differences.map((entry) => entry.key);
  if (keys.length === 0) return state.authorizedActionFingerprint;
  return sha256({ actions: state.authorizedActionFingerprint, reconcile: keys });
}

export function evaluateStop(previous: LivenessState | null, observation: BoardObservation): StopEvaluation {
  const state = nextState(previous, observation);
  return state.authorizedActions.length === 0
    ? { kind: 'quiet', nextState: state }
    : { kind: 'block-stop', nextState: state, reason: wakeExtension.blockReason(state.authorizedActions) };
}

function laneStrictlyIdle(lane: WorkspaceIssueMasterLane): boolean {
  return (
    lane.identity.kind === 'selected' && lane.issueMaster.selection === 'matched' && lane.issueMaster.status === 'idle'
  );
}

function laneDeadmanDue(lane: WorkspaceIssueMasterLane, nowMs: number): boolean {
  return wakeExtension.laneDeadmanAtMs(lane, nowMs) <= nowMs;
}

// Every wake-authorizing observable except the deadman itself: the evidence classes a strictly
// idle lane would deliver on this cycle. The stall alarm holds against exactly this disjunction,
// so a delivered wake — which settles each class — clears the alarm with no extra bookkeeping.
function laneWakeEvidenceDue(
  previous: LivenessState | null,
  state: LivenessState,
  lane: WorkspaceIssueMasterLane,
  nowMs: number
): boolean {
  return (
    wakeExtension.inputWaitWakeDue(state) ||
    wakeExtension.mergerAttentionWakeDue(state) ||
    digestWakeDue(previous, state, lane) ||
    dueStalenessEntries(parseStalenessState(state.extensions), nowMs).length > 0
  );
}

interface LaneTransportRequest {
  previous: WorkspaceIssueMasterLane | undefined;
  lane: WorkspaceIssueMasterLane;
  observedAt: string;
  nowMs: number;
  stallAlarmDue: boolean;
}

function nextLaneTransport(request: LaneTransportRequest): TransportState {
  const { previous, lane, observedAt, nowMs } = request;
  if (lane.transport.kind === 'committed') return lane.transport;
  const sessionId = selectedLaneSession(lane);
  if (sessionId === null) return { kind: 'idle' };
  if (lane.transport.kind === 'latched-deadman')
    return lane.transport.sessionId === sessionId ? lane.transport : { kind: 'idle' };
  const previousDue = previous === undefined ? false : laneDeadmanDue(previous, nowMs);
  return laneStrictlyIdle(lane) || (!laneDeadmanDue(lane, nowMs) && !previousDue && !request.stallAlarmDue)
    ? lane.transport
    : { kind: 'latched-deadman', dueAt: observedAt, sessionId };
}

function nextWatchdogState(
  previous: LivenessState | null,
  observation: BoardObservation,
  nowMs: number
): LivenessState {
  const state = nextState(previous, observation);
  const stall = nextStallAlarmState(
    parseStallAlarmState(previous?.extensions ?? {}),
    Object.entries(state.lanes)
      .filter(([, lane]) => laneWakeEvidenceDue(previous, state, lane, nowMs))
      .map(([workspaceId]) => workspaceId),
    state.observedAt
  );
  const stallDue = stallAlarmDueWorkspaceIds(stall, nowMs);
  const lanes = Object.fromEntries(
    Object.entries(state.lanes).map(([workspaceId, lane]) => [
      workspaceId,
      {
        ...lane,
        transport: nextLaneTransport({
          previous: previous?.lanes[workspaceId],
          lane,
          observedAt: state.observedAt,
          nowMs,
          stallAlarmDue: stallDue.has(workspaceId)
        })
      }
    ])
  );
  return { ...state, lanes, extensions: writeStallAlarmState(state.extensions, stall) };
}

function digestWakeDue(previous: LivenessState | null, state: LivenessState, lane: WorkspaceIssueMasterLane): boolean {
  const fingerprint = wakeEvidenceFingerprint(state);
  if (fingerprint === null) return false;
  if (fingerprint !== lane.lastSuccessfullyDeliveredActionFingerprint) return true;
  return previous !== null && wakeEvidenceFingerprint(previous) === null;
}

function reconcileDue(state: LivenessState): boolean {
  return parseReconcileState(state.extensions).differences.length > 0;
}

function selectedWakeReason(request: {
  previous: LivenessState | null;
  state: LivenessState;
  lane: WorkspaceIssueMasterLane;
  inputWaitDue: boolean;
  mergerAttentionDue: boolean;
  stalenessDue: boolean;
}): WakeReason {
  if (request.inputWaitDue) return 'input-wait';
  if (request.mergerAttentionDue) return 'merger-attention';
  if (digestWakeDue(request.previous, request.state, request.lane))
    return reconcileDue(request.state)
      ? 'reconcile'
      : classifyWakeReason(
          parseWakeObservableState(request.previous?.extensions ?? {}),
          parseWakeObservableState(request.state.extensions)
        );
  return request.stalenessDue ? 'staleness' : 'deadman';
}

function selectedActionFingerprint(
  state: LivenessState,
  inputWaitDue: boolean,
  reason: WakeReason,
  nowMs: number
): string {
  if (inputWaitDue) return sha256([...parseInputWaitState(state.extensions).current]);
  if (reason === 'merger-attention') return sha256(parseMergerAttentionState(state.extensions).current);
  if (reason === 'staleness')
    return sha256(dueStalenessEntries(parseStalenessState(state.extensions), nowMs).map((entry) => entry.key));
  return wakeEvidenceFingerprint(state) ?? sha256({ observedAt: state.observedAt, reason: 'deadman' });
}

export function evaluateWatchdogState(
  previous: LivenessState | null,
  state: LivenessState,
  nowMs: number,
  blockedWorkspaceIds: ReadonlySet<string>
): WatchdogEvaluation {
  const selected = Object.entries(state.lanes)
    .sort(([left], [right]) => left.localeCompare(right))
    .filter(([workspaceId]) => !blockedWorkspaceIds.has(workspaceId))
    .filter(([, lane]) => lane.identity.kind === 'selected' && lane.issueMaster.selection === 'matched')
    .find(([, lane]) => {
      if (lane.transport.kind === 'committed') return false;
      // A latched deadman is an already-authorized wake whose delivery was deferred. Waiting for
      // strict idleness deadlocks a session whose own supervision background tasks keep the pane
      // at `working`, so the latch itself keeps the lane deliverable.
      if (lane.transport.kind === 'latched-deadman') return true;
      if (!laneStrictlyIdle(lane)) return false;
      return laneWakeEvidenceDue(previous, state, lane, nowMs) || laneDeadmanDue(lane, nowMs);
    });
  if (selected === undefined)
    return state.health.kind === 'dead' || state.health.kind === 'ambiguous'
      ? { kind: 'record-dead', nextState: state }
      : { kind: 'quiet', nextState: state };
  const [workspaceId, lane] = selected;
  const inputWaitDue = wakeExtension.inputWaitWakeDue(state);
  const mergerAttentionDue = wakeExtension.mergerAttentionWakeDue(state);
  const stalenessDue = dueStalenessEntries(parseStalenessState(state.extensions), nowMs).length > 0;
  const reason = selectedWakeReason({ previous, state, lane, inputWaitDue, mergerAttentionDue, stalenessDue });
  const changed = wakeExtension.wakeTargetPaths(state, reason, nowMs);
  return {
    kind: 'wake-pane',
    actionFingerprint: selectedActionFingerprint(
      state,
      inputWaitDue && (wakeEvidenceFingerprint(state) === null || digestWakeDue(previous, state, lane)),
      reason,
      nowMs
    ),
    changedSlugs: changed,
    nextState: state,
    prompt: wakeExtension.wakePromptWithEvidence(state, changed, reason),
    reason,
    workspaceId
  };
}

export function evaluateWatchdog(
  previous: LivenessState | null,
  observation: BoardObservation,
  nowMs: number
): WatchdogEvaluation {
  const state = nextWatchdogState(previous, observation, nowMs);
  return evaluateWatchdogState(previous, state, nowMs, new Set<string>());
}

export { withCommittedTransport, withDeliveredTransport } from './liveness-wake-extension-policy';
