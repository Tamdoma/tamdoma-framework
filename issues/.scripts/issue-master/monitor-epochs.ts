import type { JsonValue } from './liveness-model';
import { BoundaryParseError } from './liveness-model';
import { asArray, asNumber, asObject, asString, assertExactKeys, assertOneOf, required } from './liveness-policy';

export const ISSUE_MASTER_MONITOR_EPOCH_EXTENSION_KEY = 'issue_master_monitor_epochs';
export const ISSUE_MASTER_MONITOR_EPOCH_PROTOCOL = 'issue-master-monitor-epochs/v1';

const MONITOR_EPOCH_CAUSES = ['acknowledged-clear', 'initial-binding', 'pane-replacement', 'session-rotation'] as const;

export type MonitorEpochCause = (typeof MONITOR_EPOCH_CAUSES)[number];

export interface MonitorBindingRecord {
  binding_key: string;
  cause: MonitorEpochCause;
  epoch: number;
  pane_id: string;
  session_id: string;
  updated_at: string;
}

export interface MonitorWatcherRecord {
  binding_key: string;
  bound_at: string;
  epoch: number;
  expected_action: string;
  pane_id: string;
  session_id: string;
  target_key: string;
  watcher_key: string;
  workspace_id: string;
}

export interface MonitorEpochState {
  protocol: typeof ISSUE_MASTER_MONITOR_EPOCH_PROTOCOL;
  bindings: readonly MonitorBindingRecord[];
  watchers: readonly MonitorWatcherRecord[];
}

export type MonitorWatcherVerdict =
  | { kind: 'live' }
  | { kind: 'retired'; reason: 'binding-absent' | 'epoch-advanced' | 'pane-replaced' | 'session-replaced' };

const SLOT_BINDING_PREFIX = 'slot|';

export function laneBindingKey(workspaceId: string): string {
  return `lane|${workspaceId}`;
}

export function slotBindingKey(targetKey: string, slot: string): string {
  return `${SLOT_BINDING_PREFIX}${targetKey}|${slot}`;
}

export function laneWakeWatcherKey(workspaceId: string): string {
  return `${laneBindingKey(workspaceId)}|wake`;
}

export function slotSuccessorWatcherKey(targetKey: string, slot: string): string {
  return `${slotBindingKey(targetKey, slot)}|successor`;
}

export function emptyIssueMasterMonitorEpochState(): MonitorEpochState {
  return { protocol: ISSUE_MASTER_MONITOR_EPOCH_PROTOCOL, bindings: [], watchers: [] };
}

function parseBinding(value: JsonValue, field: string): MonitorBindingRecord {
  const record = asObject(value, field);
  assertExactKeys(record, ['binding_key', 'cause', 'epoch', 'pane_id', 'session_id', 'updated_at'], field);
  const epoch = asNumber(required(record, 'epoch', field), `${field}.epoch`);
  if (!Number.isInteger(epoch) || epoch < 1)
    throw new BoundaryParseError('json', `${field}.epoch`, `expected a positive integer, got ${JSON.stringify(epoch)}`);
  return {
    binding_key: asString(required(record, 'binding_key', field), `${field}.binding_key`),
    cause: assertOneOf(
      asString(required(record, 'cause', field), `${field}.cause`),
      MONITOR_EPOCH_CAUSES,
      `${field}.cause`
    ),
    epoch,
    pane_id: asString(required(record, 'pane_id', field), `${field}.pane_id`),
    session_id: asString(required(record, 'session_id', field), `${field}.session_id`),
    updated_at: asString(required(record, 'updated_at', field), `${field}.updated_at`)
  };
}

function parseWatcher(value: JsonValue, field: string): MonitorWatcherRecord {
  const record = asObject(value, field);
  assertExactKeys(
    record,
    [
      'binding_key',
      'bound_at',
      'epoch',
      'expected_action',
      'pane_id',
      'session_id',
      'target_key',
      'watcher_key',
      'workspace_id'
    ],
    field
  );
  return {
    binding_key: asString(required(record, 'binding_key', field), `${field}.binding_key`),
    bound_at: asString(required(record, 'bound_at', field), `${field}.bound_at`),
    epoch: asNumber(required(record, 'epoch', field), `${field}.epoch`),
    expected_action: asString(required(record, 'expected_action', field), `${field}.expected_action`),
    pane_id: asString(required(record, 'pane_id', field), `${field}.pane_id`),
    session_id: asString(required(record, 'session_id', field), `${field}.session_id`),
    target_key: asString(required(record, 'target_key', field), `${field}.target_key`),
    watcher_key: asString(required(record, 'watcher_key', field), `${field}.watcher_key`),
    workspace_id: asString(required(record, 'workspace_id', field), `${field}.workspace_id`)
  };
}

export function parseIssueMasterMonitorEpochState(extensions: Readonly<Record<string, JsonValue>>): MonitorEpochState {
  const raw = extensions[ISSUE_MASTER_MONITOR_EPOCH_EXTENSION_KEY];
  if (raw === undefined) return emptyIssueMasterMonitorEpochState();
  const field = ISSUE_MASTER_MONITOR_EPOCH_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'bindings', 'watchers'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_MONITOR_EPOCH_PROTOCOL) {
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_MONITOR_EPOCH_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  }
  return {
    protocol: ISSUE_MASTER_MONITOR_EPOCH_PROTOCOL,
    bindings: asArray(required(record, 'bindings', field), `${field}.bindings`)
      .map((entry, index) => parseBinding(entry, `${field}.bindings[${index}]`))
      .sort((left, right) => left.binding_key.localeCompare(right.binding_key)),
    watchers: asArray(required(record, 'watchers', field), `${field}.watchers`)
      .map((entry, index) => parseWatcher(entry, `${field}.watchers[${index}]`))
      .sort((left, right) => left.watcher_key.localeCompare(right.watcher_key))
  };
}

export function writeIssueMasterMonitorEpochState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: MonitorEpochState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_MONITOR_EPOCH_EXTENSION_KEY]: {
      protocol: state.protocol,
      bindings: [...state.bindings]
        .sort((left, right) => left.binding_key.localeCompare(right.binding_key))
        .map((binding) => ({ ...binding })),
      watchers: [...state.watchers]
        .sort((left, right) => left.watcher_key.localeCompare(right.watcher_key))
        .map((watcher) => ({ ...watcher }))
    }
  };
}

export function monitorBinding(state: MonitorEpochState, bindingKey: string): MonitorBindingRecord | null {
  return state.bindings.find((binding) => binding.binding_key === bindingKey) ?? null;
}

export interface MonitorEpochRequest {
  at: string;
  bindingKey: string;
  paneId: string;
  sessionId: string;
}

// Advancing an epoch is the retirement boundary: it happens in the clear or rotation code
// path itself, so every watcher already bound to the predecessor epoch is stale from that
// instant rather than from its next firing. The watcher records stay as the evidence of
// what was retired and why; `bindMonitorWatcher` replaces them by key, so they do not grow.
export function advanceMonitorEpoch(
  state: MonitorEpochState,
  request: MonitorEpochRequest & { cause: Exclude<MonitorEpochCause, 'initial-binding'> }
): MonitorEpochState {
  const previous = monitorBinding(state, request.bindingKey);
  const next: MonitorBindingRecord = {
    binding_key: request.bindingKey,
    cause: request.cause,
    epoch: (previous?.epoch ?? 0) + 1,
    pane_id: request.paneId,
    session_id: request.sessionId,
    updated_at: request.at
  };
  return {
    protocol: ISSUE_MASTER_MONITOR_EPOCH_PROTOCOL,
    bindings: [...state.bindings.filter((binding) => binding.binding_key !== request.bindingKey), next].sort(
      (left, right) => left.binding_key.localeCompare(right.binding_key)
    ),
    watchers: state.watchers
  };
}

// A first sighting seeds epoch 1 without retiring anything; every later sighting that
// changes the pane or the session is a rotation the owning code path did not announce,
// and advances the epoch exactly once.
export function reconcileMonitorBinding(state: MonitorEpochState, request: MonitorEpochRequest): MonitorEpochState {
  const previous = monitorBinding(state, request.bindingKey);
  if (previous === null) {
    return {
      protocol: ISSUE_MASTER_MONITOR_EPOCH_PROTOCOL,
      bindings: [
        ...state.bindings,
        {
          binding_key: request.bindingKey,
          cause: 'initial-binding' as const,
          epoch: 1,
          pane_id: request.paneId,
          session_id: request.sessionId,
          updated_at: request.at
        }
      ].sort((left, right) => left.binding_key.localeCompare(right.binding_key)),
      watchers: state.watchers
    };
  }
  if (previous.pane_id === request.paneId && previous.session_id === request.sessionId) return state;
  return advanceMonitorEpoch(state, {
    ...request,
    cause: previous.pane_id === request.paneId ? 'session-rotation' : 'pane-replacement'
  });
}

export interface MonitorWatcherRequest {
  at: string;
  bindingKey: string;
  expectedAction: string;
  paneId: string;
  sessionId: string;
  targetKey: string;
  watcherKey: string;
  workspaceId: string;
}

export function bindMonitorWatcher(state: MonitorEpochState, request: MonitorWatcherRequest): MonitorEpochState {
  const bound = reconcileMonitorBinding(state, {
    at: request.at,
    bindingKey: request.bindingKey,
    paneId: request.paneId,
    sessionId: request.sessionId
  });
  const binding = monitorBinding(bound, request.bindingKey);
  if (binding === null) throw new Error(`Missing monitor epoch binding ${request.bindingKey}`);
  const watcher: MonitorWatcherRecord = {
    binding_key: request.bindingKey,
    bound_at: request.at,
    epoch: binding.epoch,
    expected_action: request.expectedAction,
    pane_id: request.paneId,
    session_id: request.sessionId,
    target_key: request.targetKey,
    watcher_key: request.watcherKey,
    workspace_id: request.workspaceId
  };
  return {
    ...bound,
    watchers: [...bound.watchers.filter((entry) => entry.watcher_key !== request.watcherKey), watcher].sort(
      (left, right) => left.watcher_key.localeCompare(right.watcher_key)
    )
  };
}

// An unregistered watcher key is not evidence of staleness — nothing is being watched, so
// nothing retires. Only a watcher whose recorded binding has since moved is retired.
export function classifyMonitorWatcher(state: MonitorEpochState, watcherKey: string): MonitorWatcherVerdict {
  const watcher = state.watchers.find((entry) => entry.watcher_key === watcherKey);
  if (watcher === undefined) return { kind: 'live' };
  const binding = monitorBinding(state, watcher.binding_key);
  if (binding === null) return { kind: 'retired', reason: 'binding-absent' };
  if (binding.epoch !== watcher.epoch) return { kind: 'retired', reason: 'epoch-advanced' };
  if (binding.pane_id !== watcher.pane_id) return { kind: 'retired', reason: 'pane-replaced' };
  if (binding.session_id !== watcher.session_id) return { kind: 'retired', reason: 'session-replaced' };
  return { kind: 'live' };
}

// Retiring by binding key is how a clear or rotation drops its predecessor monitors at the
// boundary; it is idempotent and safe when the binding never carried a watcher.
export function retireMonitorWatchers(state: MonitorEpochState, bindingKey: string): MonitorEpochState {
  return { ...state, watchers: state.watchers.filter((watcher) => watcher.binding_key !== bindingKey) };
}

// Lane bindings outlive any single board, so only the slot family is garbage-collected —
// against the same active-scope list that prunes the checkpoint trackers.
export function pruneSlotMonitorBindings(
  state: MonitorEpochState,
  activeBindingKeys: readonly string[]
): MonitorEpochState {
  const allowed = new Set(activeBindingKeys);
  const retained = (bindingKey: string): boolean =>
    !bindingKey.startsWith(SLOT_BINDING_PREFIX) || allowed.has(bindingKey);
  return {
    protocol: ISSUE_MASTER_MONITOR_EPOCH_PROTOCOL,
    bindings: state.bindings.filter((binding) => retained(binding.binding_key)),
    watchers: state.watchers.filter((watcher) => retained(watcher.binding_key))
  };
}
