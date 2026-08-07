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
  BoardObservation,
  DriverObservation,
  HealthState,
  JsonObject,
  JsonValue,
  LivenessState,
  StopEvaluation,
  TargetObservation,
  TransportState,
  WakeReason,
  WarningRecord,
  WatchdogEvaluation,
  WorkspaceIssueMasterLane
} from './liveness-model';
import { BOUND_REASON_LIMIT, BoundaryParseError, DEADMAN_MS, LIVENESS_PROTOCOL } from './liveness-model';
import { initialWorkspaceLane, selectedLaneSession } from './liveness-ownership';

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function parseJson(raw: string, source: string): JsonValue {
  try {
    return JSON.parse(raw) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError('json', source, error.message);
    throw error;
  }
}

export function asArray(value: JsonValue, field: string): JsonValue[] {
  if (!Array.isArray(value)) throw new BoundaryParseError('json', field, 'expected an array');
  return value;
}

export function asNullableString(value: JsonValue, field: string): string | null {
  return value === null ? null : asString(value, field);
}

export function asNumber(value: JsonValue, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new BoundaryParseError('json', field, 'expected a finite number');
  return value;
}

export function asObject(value: JsonValue, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new BoundaryParseError('json', field, 'expected an object');
  return value;
}

export function asString(value: JsonValue, field: string): string {
  if (typeof value !== 'string') throw new BoundaryParseError('json', field, 'expected a string');
  return value;
}

export function assertExactKeys(record: JsonObject, keys: readonly string[], field: string): void {
  const unexpected = Object.keys(record).filter((key) => !keys.includes(key));
  if (unexpected.length > 0) throw new BoundaryParseError('json', field, `unexpected key(s): ${unexpected.join(', ')}`);
  const missing = keys.filter((key) => record[key] === undefined);
  if (missing.length > 0) throw new BoundaryParseError('json', field, `missing key(s): ${missing.join(', ')}`);
}

export function assertOneOf<T extends string>(value: string, options: readonly T[], field: string): T {
  if (options.includes(value as T)) return value as T;
  throw new BoundaryParseError('json', field, `expected one of ${options.join(', ')}, got ${JSON.stringify(value)}`);
}

export function required(record: JsonObject, key: string, field: string): JsonValue {
  const value = record[key];
  if (value === undefined) throw new BoundaryParseError('json', field, `missing ${key}`);
  return value;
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
export function boardFingerprint(targets: readonly TargetObservation[]): string {
  return sha256(
    targets.map((target) => ({ targetKey: target.targetKey, targetFingerprint: target.targetFingerprint }))
  );
}
export function authorizedActionFingerprint(actions: readonly AuthorizedActionSummary[]): string | null {
  return actions.length === 0 ? null : sha256(actions.map((action) => action.fingerprint));
}
export function changedSlugs(
  previous: Readonly<Record<string, string>>,
  targets: readonly TargetObservation[]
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

export function deriveHealth(
  lanes: Readonly<Record<string, Pick<WorkspaceIssueMasterLane, 'health'>>>,
  driver: DriverObservation,
  targets: readonly TargetObservation[]
): HealthState {
  const laneReasons = Object.entries(lanes).flatMap(([workspaceId, lane]) =>
    lane.health.reasons.map((reason) => `${workspaceId}:${reason}`)
  );
  const reasons = [
    ...laneReasons,
    ...(driver.kind === 'degraded' ? [driver.reason] : []),
    ...targets.flatMap((target) => (target.quietReason?.startsWith('degraded:') ? [target.quietReason] : []))
  ];
  const uniqueReasons = [...new Set(reasons)].sort();
  if (Object.values(lanes).some((lane) => lane.health.kind === 'ambiguous'))
    return { kind: 'ambiguous', reasons: uniqueReasons };
  if (Object.values(lanes).some((lane) => lane.health.kind === 'dead')) return { kind: 'dead', reasons: uniqueReasons };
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
  const targetFingerprints = Object.fromEntries(
    observation.targets.map((target) => [target.targetKey, target.targetFingerprint])
  );
  const actions = observation.targets
    .flatMap((target) => target.authorizedActions)
    .sort((left, right) => left.fingerprint.localeCompare(right.fingerprint));
  return {
    protocol: LIVENESS_PROTOCOL,
    observedAt: observation.observedAt,
    targetFingerprints,
    boardFingerprint: boardFingerprint(observation.targets),
    changedSlugs: changedSlugs(previous?.targetFingerprints ?? {}, observation.targets),
    authorizedActions: actions,
    authorizedActionFingerprint: authorizedActionFingerprint(actions),
    driver: observation.driver,
    health: deriveHealth(lanes, observation.driver, observation.targets),
    lanes,
    extensions: { ...(previous?.extensions ?? {}), ...observation.currentObservationExtensions }
  };
}

export function blockReason(actions: readonly AuthorizedActionSummary[]): string {
  const joined = actions
    .map((action) => `${action.targetPath} ${action.actionId}[${action.slot}]`)
    .sort()
    .join(', ');
  return joined.length <= BOUND_REASON_LIMIT
    ? `Wake required for ${joined}`
    : `Wake required for ${joined.slice(0, BOUND_REASON_LIMIT - 1)}…`;
}
export function wakePrompt(changed: readonly string[], reason: WakeReason): string {
  return `/issue-master wake changed=${changed.length === 0 ? 'none' : [...changed].sort().join(',')} reason=${reason}`;
}

export function evaluateStop(previous: LivenessState | null, observation: BoardObservation): StopEvaluation {
  const state = nextState(previous, observation);
  return state.authorizedActions.length === 0
    ? { kind: 'quiet', nextState: state }
    : { kind: 'block-stop', nextState: state, reason: blockReason(state.authorizedActions) };
}

function laneStrictlyIdle(lane: WorkspaceIssueMasterLane): boolean {
  return (
    lane.identity.kind === 'selected' && lane.issueMaster.selection === 'matched' && lane.issueMaster.status === 'idle'
  );
}

function laneDeadmanDue(lane: WorkspaceIssueMasterLane, nowMs: number): boolean {
  const activityMs = lane.lastActivityAt === null ? null : Date.parse(lane.lastActivityAt);
  const wakeMs = lane.lastWake === null ? null : Date.parse(lane.lastWake.sentAt);
  const baseline = activityMs === null ? wakeMs : wakeMs === null ? activityMs : Math.max(activityMs, wakeMs);
  return baseline !== null && nowMs - baseline >= DEADMAN_MS;
}

function nextLaneTransport(
  previous: WorkspaceIssueMasterLane | undefined,
  lane: WorkspaceIssueMasterLane,
  observedAt: string,
  nowMs: number
): TransportState {
  if (lane.transport.kind === 'committed') return lane.transport;
  const sessionId = selectedLaneSession(lane);
  if (sessionId === null) return { kind: 'idle' };
  if (lane.transport.kind === 'latched-deadman')
    return lane.transport.sessionId === sessionId ? lane.transport : { kind: 'idle' };
  const previousDue = previous === undefined ? false : laneDeadmanDue(previous, nowMs);
  return laneStrictlyIdle(lane) || (!laneDeadmanDue(lane, nowMs) && !previousDue)
    ? lane.transport
    : { kind: 'latched-deadman', dueAt: observedAt, sessionId };
}

function nextWatchdogState(
  previous: LivenessState | null,
  observation: BoardObservation,
  nowMs: number
): LivenessState {
  const state = nextState(previous, observation);
  const lanes = Object.fromEntries(
    Object.entries(state.lanes).map(([workspaceId, lane]) => [
      workspaceId,
      {
        ...lane,
        transport: nextLaneTransport(previous?.lanes[workspaceId], lane, state.observedAt, nowMs)
      }
    ])
  );
  return { ...state, lanes };
}

function digestWakeDue(previous: LivenessState | null, state: LivenessState, lane: WorkspaceIssueMasterLane): boolean {
  if (state.authorizedActionFingerprint === null) return false;
  if (state.authorizedActionFingerprint !== lane.lastSuccessfullyDeliveredActionFingerprint) return true;
  return previous !== null && previous.authorizedActionFingerprint === null;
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
      if (lane.transport.kind === 'committed' || !laneStrictlyIdle(lane)) return false;
      return (
        digestWakeDue(previous, state, lane) || lane.transport.kind === 'latched-deadman' || laneDeadmanDue(lane, nowMs)
      );
    });
  if (selected === undefined)
    return state.health.kind === 'dead' || state.health.kind === 'ambiguous'
      ? { kind: 'record-dead', nextState: state }
      : { kind: 'quiet', nextState: state };
  const [workspaceId, lane] = selected;
  const reason: WakeReason = digestWakeDue(previous, state, lane) ? 'digest' : 'deadman';
  return {
    kind: 'wake-pane',
    actionFingerprint: state.authorizedActionFingerprint ?? sha256({ observedAt: state.observedAt, reason: 'deadman' }),
    changedSlugs: state.changedSlugs,
    nextState: state,
    prompt: wakePrompt(state.changedSlugs, reason),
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

export function withCommittedTransport(
  state: LivenessState,
  request: {
    actionFingerprint: string;
    committedAt: string;
    prompt: string;
    reason: WakeReason;
    workspaceId: string;
  }
): LivenessState {
  const lane = state.lanes[request.workspaceId];
  if (lane === undefined) throw new Error(`Missing workspace lane ${request.workspaceId}`);
  return {
    ...state,
    lanes: {
      ...state.lanes,
      [request.workspaceId]: {
        ...lane,
        transport: {
          kind: 'committed',
          actionFingerprint: request.actionFingerprint,
          committedAt: request.committedAt,
          prompt: request.prompt,
          reason: request.reason
        }
      }
    }
  };
}

export function withDeliveredTransport(
  state: LivenessState,
  request: {
    actionFingerprint: string;
    committedAt: string;
    deliveredAt: string;
    prompt: string;
    reason: WakeReason;
    workspaceId: string;
  }
): LivenessState {
  const lane = state.lanes[request.workspaceId];
  if (lane === undefined) throw new Error(`Missing workspace lane ${request.workspaceId}`);
  const lastWake = {
    actionFingerprint: request.actionFingerprint,
    changedSlugs: state.changedSlugs,
    prompt: request.prompt,
    reason: request.reason,
    sentAt: request.deliveredAt
  };
  const transport = {
    kind: 'delivered' as const,
    actionFingerprint: request.actionFingerprint,
    committedAt: request.committedAt,
    deliveredAt: request.deliveredAt,
    prompt: request.prompt,
    reason: request.reason
  };
  return {
    ...state,
    lanes: {
      ...state.lanes,
      [request.workspaceId]: {
        ...lane,
        lastSuccessfullyDeliveredActionFingerprint: request.actionFingerprint,
        transport,
        lastWake
      }
    }
  };
}
