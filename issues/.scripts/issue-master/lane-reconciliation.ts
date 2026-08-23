import type { SessionLockEvidence } from '../pair-orchestrator';
import { asNullableString, asNumber, asObject, asString, assertExactKeys, required } from './json-boundary';
import { BoundaryParseError, type DriverObservation, type JsonValue } from './liveness-model';
import { normalizePath } from './path-normalization';

export const LANE_RECONCILE_EXTENSION_KEY = 'issue_master_lane_reconcile';
export const LANE_RECONCILE_PROTOCOL = 'issue-master-lane-reconcile/v1';
// Superseded by the key above: chunk 01 tracked the driver lane alone. Retained so a liveness file
// written before this chunk still seeds the driver lane's ledger instead of restarting its history.
export const LEGACY_DRIVER_RESPAWN_EXTENSION_KEY = 'issue_master_driver_respawn';

// The lanes that must be running while an issue-master is active in a workspace.
export const SUPERVISION_LANES = ['driver', 'watchdog'] as const;

export type SupervisionLane = (typeof SUPERVISION_LANES)[number];

// A lane settles its session lock within seconds of launch; two minutes of continuous absence
// proves an ownerless lane rather than an in-progress restart. Activation passes 0 instead: a
// session start is a discrete event with no in-progress restart to confuse it, and the lock still
// arbitrates a duplicate.
export const LANE_ABSENCE_GRACE_MS = 120_000;
// One launch per window: a launched lane needs time to acquire its lock before absence can clear.
export const LANE_LAUNCH_RETRY_MS = 300_000;
// Three launches that never took prove the lane cannot be repaired by relaunching it.
export const LANE_LAUNCH_FAILURE_CAP = 3;

// Affirmative absence proof, withheld judgement, or a live owner. Only `absent` authorizes a
// launch: an unreadable, legacy, or foreign-rooted lock, every observer-degraded verdict, and a
// live locally-rooted owner not explicitly marked as a `watch` pair host are missing evidence,
// not an empty lane.
export type LanePresence =
  | { readonly kind: 'absent'; readonly evidence: 'owner-process-gone' | 'unclaimed-lock' }
  | { readonly kind: 'live' }
  | {
      readonly kind: 'withheld';
      readonly reason:
        'foreign-live-owner' | 'legacy-lock' | 'observer-degraded' | 'unreadable-lock' | 'unproven-pair-host';
    };

export interface LaneRespawnRecord {
  absent_since: string | null;
  consecutive_failures: number;
  last_launch_at: string | null;
}

export interface LaneReconcileState {
  protocol: typeof LANE_RECONCILE_PROTOCOL;
  lanes: Readonly<Record<SupervisionLane, LaneRespawnRecord>>;
}

export interface LaneObservation {
  readonly lane: SupervisionLane;
  readonly presence: LanePresence;
  readonly ready: boolean;
}

export interface LaneBlock {
  readonly lane: SupervisionLane;
  readonly reason: string;
}

export interface LaneReconcileDecision {
  readonly blocks: readonly LaneBlock[];
  readonly launches: readonly SupervisionLane[];
  readonly state: LaneReconcileState;
}

const RECORD_KEYS = ['absent_since', 'consecutive_failures', 'last_launch_at'] as const;

export function emptyLaneRespawnRecord(): LaneRespawnRecord {
  return { absent_since: null, consecutive_failures: 0, last_launch_at: null };
}

export function emptyLaneReconcileState(): LaneReconcileState {
  return {
    protocol: LANE_RECONCILE_PROTOCOL,
    lanes: { driver: emptyLaneRespawnRecord(), watchdog: emptyLaneRespawnRecord() }
  };
}

export function laneGiveUpReason(lane: SupervisionLane): string {
  return `dead:supervision-${lane}-unrecoverable`;
}

// The driver lane's presence as the board observation already proves it: `observeDriver` resolves
// the same session lock, pid, start time, and exec root this module reads directly for the
// watchdog lane, so the two hosts share one evidence discipline rather than two readers.
export function lanePresenceFromDriverObservation(kind: DriverObservation['kind']): LanePresence {
  if (kind === 'live') return { kind: 'live' };
  return kind === 'absent'
    ? { kind: 'absent', evidence: 'unclaimed-lock' }
    : { kind: 'withheld', reason: 'observer-degraded' };
}

export function lanePresenceFromLockEvidence(evidence: SessionLockEvidence, controlRoot: string): LanePresence {
  if (evidence.kind === 'absent') return { kind: 'absent', evidence: 'unclaimed-lock' };
  if (evidence.kind === 'unreadable') return { kind: 'withheld', reason: 'unreadable-lock' };
  if (evidence.kind === 'legacy') return { kind: 'withheld', reason: 'legacy-lock' };
  if (normalizePath(evidence.owner.execRoot ?? '') !== normalizePath(controlRoot))
    return { kind: 'withheld', reason: 'foreign-live-owner' };
  return evidence.kind === 'stale' ? { kind: 'absent', evidence: 'owner-process-gone' } : { kind: 'live' };
}

export function driverLanePresenceFromLockEvidence(evidence: SessionLockEvidence, controlRoot: string): LanePresence {
  const presence = lanePresenceFromLockEvidence(evidence, controlRoot);
  return presence.kind === 'live' && evidence.kind === 'live' && evidence.owner.pairHostKind !== 'watch'
    ? { kind: 'withheld', reason: 'unproven-pair-host' }
    : presence;
}

function asNullableTimestamp(value: JsonValue, field: string): string | null {
  const timestamp = asNullableString(value, field);
  if (timestamp !== null && Number.isNaN(Date.parse(timestamp)))
    throw new BoundaryParseError('json', field, `expected a parseable timestamp, got ${JSON.stringify(timestamp)}`);
  return timestamp;
}

function parseRecord(value: JsonValue, field: string): LaneRespawnRecord {
  const record = asObject(value, field);
  assertExactKeys(record, RECORD_KEYS, field);
  const failures = asNumber(required(record, 'consecutive_failures', field), `${field}.consecutive_failures`);
  if (!Number.isInteger(failures) || failures < 0)
    throw new BoundaryParseError('json', `${field}.consecutive_failures`, `expected a counter, got ${failures}`);
  return {
    absent_since: asNullableTimestamp(required(record, 'absent_since', field), `${field}.absent_since`),
    consecutive_failures: failures,
    last_launch_at: asNullableTimestamp(required(record, 'last_launch_at', field), `${field}.last_launch_at`)
  };
}

// Chunk 01's driver-only ledger, read as the driver lane's opening record. Its shape is fixed and
// no longer written, so it is migrated here rather than kept as a parallel codec.
function legacyDriverRecord(extensions: Readonly<Record<string, JsonValue>>): LaneRespawnRecord {
  const raw = extensions[LEGACY_DRIVER_RESPAWN_EXTENSION_KEY];
  if (raw === undefined) return emptyLaneRespawnRecord();
  const field = LEGACY_DRIVER_RESPAWN_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'absent_since', 'last_spawn_at'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== 'issue-master-driver-respawn/v1')
    throw new BoundaryParseError('json', `${field}.protocol`, `unsupported-future ${JSON.stringify(protocol)}`);
  return {
    absent_since: asNullableTimestamp(required(record, 'absent_since', field), `${field}.absent_since`),
    consecutive_failures: 0,
    last_launch_at: asNullableTimestamp(required(record, 'last_spawn_at', field), `${field}.last_spawn_at`)
  };
}

export function parseLaneReconcileState(extensions: Readonly<Record<string, JsonValue>>): LaneReconcileState {
  const raw = extensions[LANE_RECONCILE_EXTENSION_KEY];
  if (raw === undefined)
    return {
      protocol: LANE_RECONCILE_PROTOCOL,
      lanes: { driver: legacyDriverRecord(extensions), watchdog: emptyLaneRespawnRecord() }
    };
  const field = LANE_RECONCILE_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'lanes'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== LANE_RECONCILE_PROTOCOL)
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${LANE_RECONCILE_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  const lanes = asObject(required(record, 'lanes', field), `${field}.lanes`);
  assertExactKeys(lanes, SUPERVISION_LANES, `${field}.lanes`);
  return {
    protocol: LANE_RECONCILE_PROTOCOL,
    lanes: {
      driver: parseRecord(required(lanes, 'driver', `${field}.lanes`), `${field}.lanes.driver`),
      watchdog: parseRecord(required(lanes, 'watchdog', `${field}.lanes`), `${field}.lanes.watchdog`)
    }
  };
}

export function laneReconcileExtensionValue(state: LaneReconcileState): JsonValue {
  return {
    protocol: state.protocol,
    lanes: Object.fromEntries(SUPERVISION_LANES.map((lane) => [lane, { ...state.lanes[lane] }]))
  };
}

export function writeLaneReconcileState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: LaneReconcileState
): Readonly<Record<string, JsonValue>> {
  const retained = Object.fromEntries(
    Object.entries(extensions).filter(([namespace]) => namespace !== LEGACY_DRIVER_RESPAWN_EXTENSION_KEY)
  );
  return { ...retained, [LANE_RECONCILE_EXTENSION_KEY]: laneReconcileExtensionValue(state) };
}

export function sameLaneReconcileState(left: LaneReconcileState, right: LaneReconcileState): boolean {
  return SUPERVISION_LANES.every(
    (lane) =>
      left.lanes[lane].absent_since === right.lanes[lane].absent_since &&
      left.lanes[lane].consecutive_failures === right.lanes[lane].consecutive_failures &&
      left.lanes[lane].last_launch_at === right.lanes[lane].last_launch_at
  );
}

export function nextLaneReconcileDeadline(state: LaneReconcileState, graceMs: number, nowMs: number): number | null {
  const candidates = SUPERVISION_LANES.flatMap((lane) => {
    const record = state.lanes[lane];
    return [
      ...(record.last_launch_at === null ? [] : [Date.parse(record.last_launch_at) + LANE_LAUNCH_RETRY_MS]),
      ...(record.absent_since === null ? [] : [Date.parse(record.absent_since) + graceMs])
    ].filter((candidate) => candidate > nowMs);
  });
  return candidates.length === 0 ? null : Math.min(...candidates);
}

interface LaneVerdict {
  block: LaneBlock | null;
  launch: boolean;
  record: LaneRespawnRecord;
}

// A launch whose retry window has elapsed while the lane is still absent did not take. Counting it
// at that boundary is what makes the reconciler bounded: it re-probes through the next pass instead
// of a second synchronous lock read, and three failed launches name an operator block rather than
// relaunching forever.
function decideAbsentLane(request: {
  graceMs: number;
  nowMs: number;
  now: string;
  observation: LaneObservation;
  record: LaneRespawnRecord;
}): LaneVerdict {
  const { graceMs, now, nowMs, observation, record } = request;
  const absentSince = record.absent_since ?? now;
  const retryElapsed =
    record.last_launch_at === null || nowMs - Date.parse(record.last_launch_at) >= LANE_LAUNCH_RETRY_MS;
  // Clamped at the cap so a blocked lane's ledger stays readable instead of counting every pass it
  // is still absent for.
  const failures = Math.min(
    LANE_LAUNCH_FAILURE_CAP,
    record.consecutive_failures + (record.last_launch_at !== null && retryElapsed ? 1 : 0)
  );
  const held = { ...record, absent_since: absentSince, consecutive_failures: failures };
  if (failures >= LANE_LAUNCH_FAILURE_CAP)
    return {
      block: { lane: observation.lane, reason: laneGiveUpReason(observation.lane) },
      launch: false,
      record: held
    };
  const launch = observation.ready && retryElapsed && nowMs - Date.parse(absentSince) >= graceMs;
  return { block: null, launch, record: launch ? { ...held, last_launch_at: now } : held };
}

function decideLane(request: {
  graceMs: number;
  nowMs: number;
  now: string;
  observation: LaneObservation;
  record: LaneRespawnRecord;
}): LaneVerdict {
  if (request.observation.presence.kind === 'live')
    return { block: null, launch: false, record: emptyLaneRespawnRecord() };
  return request.observation.presence.kind === 'withheld'
    ? { block: null, launch: false, record: { ...request.record, absent_since: null } }
    : decideAbsentLane(request);
}

// The one reconciliation pass over the required lane set. Both hosts run it: the watchdog poll with
// the ordinary grace window, and issue-master activation with none, because a session start is the
// one moment at which nobody is watching for the lanes it needs.
export function reconcileSupervisionLanes(request: {
  extensions: Readonly<Record<string, JsonValue>>;
  graceMs: number;
  now: string;
  nowMs: number;
  observations: readonly LaneObservation[];
}): LaneReconcileDecision {
  const previous = parseLaneReconcileState(request.extensions);
  const verdicts = new Map<SupervisionLane, LaneVerdict>(
    request.observations.map((observation) => [
      observation.lane,
      decideLane({
        graceMs: request.graceMs,
        now: request.now,
        nowMs: request.nowMs,
        observation,
        record: previous.lanes[observation.lane]
      })
    ])
  );
  return {
    blocks: SUPERVISION_LANES.flatMap((lane) => {
      const block = verdicts.get(lane)?.block;
      return block === undefined || block === null ? [] : [block];
    }),
    launches: SUPERVISION_LANES.filter((lane) => verdicts.get(lane)?.launch === true),
    state: {
      protocol: LANE_RECONCILE_PROTOCOL,
      lanes: Object.fromEntries(
        SUPERVISION_LANES.map((lane) => [lane, verdicts.get(lane)?.record ?? previous.lanes[lane]])
      ) as Readonly<Record<SupervisionLane, LaneRespawnRecord>>
    }
  };
}
