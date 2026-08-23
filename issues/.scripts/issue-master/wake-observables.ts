import type {
  ActionObservation,
  BoardObservation,
  JsonValue,
  LivenessState,
  ProvisionalPairObservation,
  TargetObservation,
  WakeReason
} from './liveness-model';
import { BoundaryParseError } from './liveness-model';
import { asArray, asObject, asString, assertExactKeys, assertOneOf, required } from './json-boundary';
import { ISSUE_PHASES } from '../lifecycle';
import {
  ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL,
  parseMergerAttentionState,
  writeMergerAttentionState
} from './merger-attention';

export const ISSUE_MASTER_WAKE_OBSERVABLES_EXTENSION_KEY = 'issue_master_wake_observables';
export const ISSUE_MASTER_WAKE_OBSERVABLES_PROTOCOL = 'issue-master-wake-observables/v1';
export const ISSUE_MASTER_INPUT_WAITS_EXTENSION_KEY = 'issue_master_input_waits';
export const ISSUE_MASTER_INPUT_WAITS_PROTOCOL = 'issue-master-input-waits/v1';
export const ISSUE_MASTER_STALENESS_EXTENSION_KEY = 'issue_master_staleness';
export const ISSUE_MASTER_STALENESS_PROTOCOL = 'issue-master-staleness/v1';
export const PANE_STALENESS_MS = 120_000;
export const ISSUE_MASTER_STALL_ALARM_EXTENSION_KEY = 'issue_master_stall_alarm';
export const ISSUE_MASTER_STALL_ALARM_PROTOCOL = 'issue-master-stall-alarm/v1';
// How long wake evidence may stay due-but-undeliverable against a busy pane before the lane
// latches a deadman-style delivery. Idle panes deliver immediately; this bounds the wait when the
// issue-master's own supervision tasks hold its pane at `working` and strict idleness never comes.
export const STALL_ALARM_HOLD_MS = 300_000;

export interface InputWaitState {
  protocol: typeof ISSUE_MASTER_INPUT_WAITS_PROTOCOL;
  current: readonly string[];
  delivered: readonly string[];
}

// The board poll already sees why a target moved; only the fingerprint survived into the next poll,
// and a hash cannot say what changed. These four fields are the smallest record that separates the
// observable classes from each other, and they are derived from the same observation the wake
// decision reads — nothing here is a second source of truth about the board.
export interface WakeObservableRecord {
  action_keys: readonly string[];
  driver_blocked_keys: readonly string[];
  pane_blocked_keys: readonly string[];
  phase: string;
  target_key: string;
}

export interface WakeObservableState {
  protocol: typeof ISSUE_MASTER_WAKE_OBSERVABLES_PROTOCOL;
  targets: readonly WakeObservableRecord[];
}

export interface StalenessEntry {
  key: string;
  target_key: string;
  first_observed_at: string;
  delivered_at: string | null;
}

export interface StalenessState {
  protocol: typeof ISSUE_MASTER_STALENESS_PROTOCOL;
  entries: readonly StalenessEntry[];
}

export interface StallAlarmEntry {
  workspace_id: string;
  first_due_at: string;
}

export interface StallAlarmState {
  protocol: typeof ISSUE_MASTER_STALL_ALARM_PROTOCOL;
  entries: readonly StallAlarmEntry[];
}

const PANE_BLOCKED_OUTCOMES: readonly ActionObservation['outcome'][] = [
  'occupied-input',
  'target-unsettled',
  'unrecognized-surface'
];

const DRIVER_BLOCKED_OUTCOMES: readonly ActionObservation['outcome'][] = ['covered-by-driver', 'degraded-driver'];

const RECORD_KEYS = ['action_keys', 'driver_blocked_keys', 'pane_blocked_keys', 'phase', 'target_key'] as const;
const STALENESS_ENTRY_KEYS = ['delivered_at', 'first_observed_at', 'key', 'target_key'] as const;
const STALL_ALARM_ENTRY_KEYS = ['first_due_at', 'workspace_id'] as const;

export function wakeActionKey(action: Pick<ActionObservation, 'semanticKey' | 'slot'>): string {
  return `${action.slot}|${action.semanticKey}`;
}

export function emptyInputWaitState(): InputWaitState {
  return { protocol: ISSUE_MASTER_INPUT_WAITS_PROTOCOL, current: [], delivered: [] };
}

export function observeInputWaits(targets: readonly TargetObservation[]): readonly string[] {
  return [
    ...new Set(targets.flatMap((target) => target.inputWaitKeys.map((key) => `${target.targetKey}|${key}`)))
  ].sort();
}

export function parseInputWaitState(extensions: Readonly<Record<string, JsonValue>>): InputWaitState {
  const raw = extensions[ISSUE_MASTER_INPUT_WAITS_EXTENSION_KEY];
  if (raw === undefined) return emptyInputWaitState();
  const field = ISSUE_MASTER_INPUT_WAITS_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'current', 'delivered'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_INPUT_WAITS_PROTOCOL)
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_INPUT_WAITS_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  const stringList = (key: 'current' | 'delivered'): readonly string[] =>
    asArray(required(record, key, field), `${field}.${key}`)
      .map((entry, index) => asString(entry, `${field}.${key}[${index}]`))
      .sort();
  return {
    protocol: ISSUE_MASTER_INPUT_WAITS_PROTOCOL,
    current: stringList('current'),
    delivered: stringList('delivered')
  };
}

export function writeInputWaitState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: InputWaitState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_INPUT_WAITS_EXTENSION_KEY]: {
      protocol: state.protocol,
      current: [...new Set(state.current)].sort(),
      delivered: [...new Set(state.delivered)].sort()
    }
  };
}

function sortedKeys(
  actions: readonly ActionObservation[],
  outcomes: readonly ActionObservation['outcome'][]
): string[] {
  return [...new Set(actions.filter((action) => outcomes.includes(action.outcome)).map(wakeActionKey))].sort();
}

export function emptyWakeObservableState(): WakeObservableState {
  return { protocol: ISSUE_MASTER_WAKE_OBSERVABLES_PROTOCOL, targets: [] };
}

export function emptyStalenessState(): StalenessState {
  return { protocol: ISSUE_MASTER_STALENESS_PROTOCOL, entries: [] };
}

export function emptyStallAlarmState(): StallAlarmState {
  return { protocol: ISSUE_MASTER_STALL_ALARM_PROTOCOL, entries: [] };
}

function parseStallAlarmEntry(value: JsonValue, field: string): StallAlarmEntry {
  const record = asObject(value, field);
  assertExactKeys(record, STALL_ALARM_ENTRY_KEYS, field);
  const firstDueAt = asString(required(record, 'first_due_at', field), `${field}.first_due_at`);
  if (!Number.isFinite(Date.parse(firstDueAt))) throw new BoundaryParseError('json', field, 'expected ISO timestamps');
  return {
    workspace_id: asString(required(record, 'workspace_id', field), `${field}.workspace_id`),
    first_due_at: firstDueAt
  };
}

export function parseStallAlarmState(extensions: Readonly<Record<string, JsonValue>>): StallAlarmState {
  const raw = extensions[ISSUE_MASTER_STALL_ALARM_EXTENSION_KEY];
  if (raw === undefined) return emptyStallAlarmState();
  const field = ISSUE_MASTER_STALL_ALARM_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'entries'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_STALL_ALARM_PROTOCOL)
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_STALL_ALARM_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  return {
    protocol: ISSUE_MASTER_STALL_ALARM_PROTOCOL,
    entries: asArray(required(record, 'entries', field), `${field}.entries`)
      .map((entry, index) => parseStallAlarmEntry(entry, `${field}.entries[${index}]`))
      .sort((left, right) => left.workspace_id.localeCompare(right.workspace_id))
  };
}

export function writeStallAlarmState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: StallAlarmState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_STALL_ALARM_EXTENSION_KEY]: {
      protocol: state.protocol,
      entries: state.entries.map((entry) => ({ ...entry }))
    }
  };
}

// A lane's hold starts when its wake evidence is first observed due and clears the moment nothing
// is due — a delivered wake settles the evidence, so delivery clears the entry without special
// handling here.
export function nextStallAlarmState(
  previous: StallAlarmState,
  dueWorkspaceIds: readonly string[],
  observedAt: string
): StallAlarmState {
  const byWorkspace = new Map(previous.entries.map((entry) => [entry.workspace_id, entry]));
  return {
    protocol: ISSUE_MASTER_STALL_ALARM_PROTOCOL,
    entries: [...dueWorkspaceIds]
      .sort((left, right) => left.localeCompare(right))
      .map((workspaceId) => byWorkspace.get(workspaceId) ?? { workspace_id: workspaceId, first_due_at: observedAt })
  };
}

export function stallAlarmDueWorkspaceIds(state: StallAlarmState, nowMs: number): ReadonlySet<string> {
  return new Set(
    state.entries
      .filter((entry) => nowMs - Date.parse(entry.first_due_at) >= STALL_ALARM_HOLD_MS)
      .map((entry) => entry.workspace_id)
  );
}

function parseStalenessEntry(value: JsonValue, field: string): StalenessEntry {
  const record = asObject(value, field);
  assertExactKeys(record, STALENESS_ENTRY_KEYS, field);
  const delivered = required(record, 'delivered_at', field);
  const firstObservedAt = asString(required(record, 'first_observed_at', field), `${field}.first_observed_at`);
  const deliveredAt = delivered === null ? null : asString(delivered, `${field}.delivered_at`);
  if (
    !Number.isFinite(Date.parse(firstObservedAt)) ||
    (deliveredAt !== null && !Number.isFinite(Date.parse(deliveredAt)))
  )
    throw new BoundaryParseError('json', field, 'expected ISO timestamps');
  return {
    key: asString(required(record, 'key', field), `${field}.key`),
    target_key: asString(required(record, 'target_key', field), `${field}.target_key`),
    first_observed_at: firstObservedAt,
    delivered_at: deliveredAt
  };
}

export function parseStalenessState(extensions: Readonly<Record<string, JsonValue>>): StalenessState {
  const raw = extensions[ISSUE_MASTER_STALENESS_EXTENSION_KEY];
  if (raw === undefined) return emptyStalenessState();
  const field = ISSUE_MASTER_STALENESS_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'entries'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_STALENESS_PROTOCOL)
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_STALENESS_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  return {
    protocol: ISSUE_MASTER_STALENESS_PROTOCOL,
    entries: asArray(required(record, 'entries', field), `${field}.entries`)
      .map((entry, index) => parseStalenessEntry(entry, `${field}.entries[${index}]`))
      .sort((left, right) => left.key.localeCompare(right.key))
  };
}

export function writeStalenessState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: StalenessState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_STALENESS_EXTENSION_KEY]: {
      protocol: state.protocol,
      entries: state.entries.map((entry) => ({ ...entry }))
    }
  };
}

export function nextWakeObservationExtensions(request: {
  previous: LivenessState | null;
  observation: BoardObservation;
}): Readonly<Record<string, JsonValue>> {
  const { previous, observation } = request;
  const previousExtensions = previous?.extensions ?? {};
  const observables = observeWakeObservables(observation.targets, observation.provisionalPairs ?? []);
  // The observation writes only the current merger question; the delivered key lives in the
  // persisted state, survives while the question persists, and resets when the merger settles so
  // the same question re-wakes after a later merge blocks on it again.
  const mergerCurrent = parseMergerAttentionState(observation.currentObservationExtensions).current;
  return writeMergerAttentionState(
    writeInputWaitState(
      writeStalenessState(
        writeWakeObservableState({ ...previousExtensions, ...observation.currentObservationExtensions }, observables),
        nextStalenessState(parseStalenessState(previousExtensions), observables, observation.observedAt)
      ),
      { ...parseInputWaitState(previousExtensions), current: observeInputWaits(observation.targets) }
    ),
    {
      protocol: ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL,
      current: mergerCurrent,
      delivered_key: mergerCurrent === null ? null : parseMergerAttentionState(previousExtensions).delivered_key
    }
  );
}

export function nextStalenessState(
  previous: StalenessState,
  observables: WakeObservableState,
  observedAt: string
): StalenessState {
  const byKey = new Map(previous.entries.map((entry) => [entry.key, entry]));
  const entries = observables.targets.flatMap((target) =>
    target.pane_blocked_keys.map((actionKey) => {
      const key = `${target.target_key}|${actionKey}`;
      return (
        byKey.get(key) ?? { key, target_key: target.target_key, first_observed_at: observedAt, delivered_at: null }
      );
    })
  );
  return {
    protocol: ISSUE_MASTER_STALENESS_PROTOCOL,
    entries: entries.sort((left, right) => left.key.localeCompare(right.key))
  };
}

export function dueStalenessEntries(state: StalenessState, nowMs: number): readonly StalenessEntry[] {
  return state.entries.filter(
    (entry) => entry.delivered_at === null && nowMs - Date.parse(entry.first_observed_at) >= PANE_STALENESS_MS
  );
}

export function earliestStalenessDeadline(state: StalenessState): number | null {
  const deadlines = state.entries
    .filter((entry) => entry.delivered_at === null)
    .map((entry) => Date.parse(entry.first_observed_at) + PANE_STALENESS_MS);
  return deadlines.length === 0 ? null : Math.min(...deadlines);
}

export function withDeliveredStaleness(state: StalenessState, deliveredAt: string): StalenessState {
  const deliveredAtMs = Date.parse(deliveredAt);
  return {
    ...state,
    entries: state.entries.map((entry) =>
      entry.delivered_at === null && deliveredAtMs - Date.parse(entry.first_observed_at) >= PANE_STALENESS_MS
        ? { ...entry, delivered_at: deliveredAt }
        : entry
    )
  };
}

export function observeWakeObservables(
  targets: readonly TargetObservation[],
  provisionalPairs: readonly ProvisionalPairObservation[] = []
): WakeObservableState {
  return {
    protocol: ISSUE_MASTER_WAKE_OBSERVABLES_PROTOCOL,
    targets: [
      ...targets.map((target) => ({
        action_keys: [...new Set(target.actionObservations.map(wakeActionKey))].sort(),
        driver_blocked_keys: sortedKeys(target.actionObservations, DRIVER_BLOCKED_OUTCOMES),
        pane_blocked_keys: sortedKeys(target.actionObservations, PANE_BLOCKED_OUTCOMES),
        phase: target.phase,
        target_key: target.targetKey
      })),
      ...provisionalPairs.map((target) => ({
        action_keys: [wakeActionKey(target)],
        driver_blocked_keys: [],
        pane_blocked_keys: [],
        phase: 'bootstrap',
        target_key: target.targetKey
      }))
    ].sort((left, right) => left.target_key.localeCompare(right.target_key))
  };
}

function parseRecord(value: JsonValue, field: string): WakeObservableRecord {
  const record = asObject(value, field);
  assertExactKeys(record, RECORD_KEYS, field);
  const stringList = (key: string): readonly string[] =>
    asArray(required(record, key, field), `${field}.${key}`).map((entry, index) =>
      asString(entry, `${field}.${key}[${index}]`)
    );
  return {
    action_keys: stringList('action_keys'),
    driver_blocked_keys: stringList('driver_blocked_keys'),
    pane_blocked_keys: stringList('pane_blocked_keys'),
    phase: assertOneOf(
      asString(required(record, 'phase', field), `${field}.phase`),
      [...ISSUE_PHASES, 'bootstrap'] as const,
      `${field}.phase`
    ),
    target_key: asString(required(record, 'target_key', field), `${field}.target_key`)
  };
}

export function parseWakeObservableState(extensions: Readonly<Record<string, JsonValue>>): WakeObservableState {
  const raw = extensions[ISSUE_MASTER_WAKE_OBSERVABLES_EXTENSION_KEY];
  if (raw === undefined) return emptyWakeObservableState();
  const field = ISSUE_MASTER_WAKE_OBSERVABLES_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'targets'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_WAKE_OBSERVABLES_PROTOCOL)
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_WAKE_OBSERVABLES_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  return {
    protocol: ISSUE_MASTER_WAKE_OBSERVABLES_PROTOCOL,
    targets: asArray(required(record, 'targets', field), `${field}.targets`)
      .map((entry, index) => parseRecord(entry, `${field}.targets[${index}]`))
      .sort((left, right) => left.target_key.localeCompare(right.target_key))
  };
}

export function writeWakeObservableState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: WakeObservableState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_WAKE_OBSERVABLES_EXTENSION_KEY]: {
      protocol: state.protocol,
      targets: [...state.targets]
        .sort((left, right) => left.target_key.localeCompare(right.target_key))
        .map((target) => ({
          action_keys: [...target.action_keys],
          driver_blocked_keys: [...target.driver_blocked_keys],
          pane_blocked_keys: [...target.pane_blocked_keys],
          phase: target.phase,
          target_key: target.target_key
        }))
    }
  };
}

function sameList(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((entry, index) => entry === right[index]);
}

function released(previous: readonly string[], next: readonly string[]): boolean {
  return previous.some((key) => !next.includes(key));
}

// One target's answer. `agent-settled` folds the driver's release into the pane's because both name
// the same observable from the issue-master's seat: an executor that was holding the action let go
// of it. The plan's fourth token, `file-change`, is the residual — the target's artifacts moved the
// rendered prompt or its containment evidence without touching phase, action set, or occupancy.
function classifyTarget(previous: WakeObservableRecord | undefined, next: WakeObservableRecord): WakeReason {
  if (previous === undefined || previous.phase !== next.phase) return 'lifecycle';
  if (!sameList(previous.action_keys, next.action_keys)) return 'run-status';
  if (
    released(previous.pane_blocked_keys, next.pane_blocked_keys) ||
    released(previous.driver_blocked_keys, next.driver_blocked_keys)
  )
    return 'agent-settled';
  return 'file-change';
}

const REASON_PRIORITY: readonly WakeReason[] = ['lifecycle', 'run-status', 'agent-settled', 'file-change'];

function unchanged(previous: WakeObservableRecord | undefined, next: WakeObservableRecord): boolean {
  return (
    previous !== undefined &&
    previous.phase === next.phase &&
    sameList(previous.action_keys, next.action_keys) &&
    sameList(previous.pane_blocked_keys, next.pane_blocked_keys) &&
    sameList(previous.driver_blocked_keys, next.driver_blocked_keys)
  );
}

// A board poll can move several targets at once, so the wake reports the most structural change it
// found rather than an arbitrary one: a phase boundary is what the issue-master must look at first.
// A target that left the board entirely is a lifecycle change too — it was merged, parked, or
// retired, and nothing else can remove it.
export function classifyWakeReason(previous: WakeObservableState, next: WakeObservableState): WakeReason {
  const byKey = new Map(previous.targets.map((target) => [target.target_key, target]));
  const nextKeys = new Set(next.targets.map((target) => target.target_key));
  const found = new Set<WakeReason>(
    next.targets
      .filter((target) => !unchanged(byKey.get(target.target_key), target))
      .map((target) => classifyTarget(byKey.get(target.target_key), target))
  );
  if (previous.targets.some((target) => !nextKeys.has(target.target_key))) found.add('lifecycle');
  return REASON_PRIORITY.find((reason) => found.has(reason)) ?? 'file-change';
}
