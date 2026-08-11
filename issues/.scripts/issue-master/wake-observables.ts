import type { ActionObservation, JsonValue, TargetObservation, WakeReason } from './liveness-model';
import { BoundaryParseError } from './liveness-model';
import { asArray, asObject, asString, assertExactKeys, assertOneOf, required } from './json-boundary';
import { ISSUE_PHASES } from '../lifecycle';

export const ISSUE_MASTER_WAKE_OBSERVABLES_EXTENSION_KEY = 'issue_master_wake_observables';
export const ISSUE_MASTER_WAKE_OBSERVABLES_PROTOCOL = 'issue-master-wake-observables/v1';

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

const PANE_BLOCKED_OUTCOMES: readonly ActionObservation['outcome'][] = [
  'occupied-input',
  'target-unsettled',
  'unrecognized-surface'
];

const DRIVER_BLOCKED_OUTCOMES: readonly ActionObservation['outcome'][] = ['covered-by-driver', 'degraded-driver'];

const RECORD_KEYS = ['action_keys', 'driver_blocked_keys', 'pane_blocked_keys', 'phase', 'target_key'] as const;

export function wakeActionKey(action: Pick<ActionObservation, 'semanticKey' | 'slot'>): string {
  return `${action.slot}|${action.semanticKey}`;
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

export function observeWakeObservables(targets: readonly TargetObservation[]): WakeObservableState {
  return {
    protocol: ISSUE_MASTER_WAKE_OBSERVABLES_PROTOCOL,
    targets: [...targets]
      .sort((left, right) => left.targetKey.localeCompare(right.targetKey))
      .map((target) => ({
        action_keys: [...new Set(target.actionObservations.map(wakeActionKey))].sort(),
        driver_blocked_keys: sortedKeys(target.actionObservations, DRIVER_BLOCKED_OUTCOMES),
        pane_blocked_keys: sortedKeys(target.actionObservations, PANE_BLOCKED_OUTCOMES),
        phase: target.phase,
        target_key: target.targetKey
      }))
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
    phase: assertOneOf(asString(required(record, 'phase', field), `${field}.phase`), ISSUE_PHASES, `${field}.phase`),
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
