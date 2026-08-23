import { BoundaryParseError } from './liveness-model';
import { assert } from './liveness-policy';
import {
  ISSUE_MASTER_MONITOR_EPOCH_EXTENSION_KEY,
  advanceMonitorEpoch,
  bindMonitorWatcher,
  classifyMonitorWatcher,
  emptyIssueMasterMonitorEpochState,
  laneBindingKey,
  laneWakeWatcherKey,
  monitorBinding,
  parseIssueMasterMonitorEpochState,
  pruneSlotMonitorBindings,
  reconcileMonitorBinding,
  retireMonitorWatchers,
  slotBindingKey,
  slotSuccessorWatcherKey,
  writeIssueMasterMonitorEpochState,
  type MonitorEpochState
} from './monitor-epochs';

const AT = '2026-08-01T00:00:00.000Z';
const LANE = laneBindingKey('ws');
const WAKE = laneWakeWatcherKey('ws');

function boundLane(): MonitorEpochState {
  return bindMonitorWatcher(
    reconcileMonitorBinding(emptyIssueMasterMonitorEpochState(), {
      at: AT,
      bindingKey: LANE,
      paneId: 'pane-im',
      sessionId: 'session-1'
    }),
    {
      at: AT,
      bindingKey: LANE,
      expectedAction: 'wake-fingerprint',
      paneId: 'pane-im',
      sessionId: 'session-1',
      targetKey: 'issue-master-board',
      watcherKey: WAKE,
      workspaceId: 'ws'
    }
  );
}

function assertPredecessorRetirement(): void {
  const bound = boundLane();
  assert(classifyMonitorWatcher(bound, WAKE).kind === 'live', 'expected a freshly bound wake monitor to be live');
  const cleared = advanceMonitorEpoch(bound, {
    at: '2026-08-01T00:01:00.000Z',
    bindingKey: LANE,
    cause: 'acknowledged-clear',
    paneId: 'pane-im',
    sessionId: 'session-2'
  });
  const verdict = classifyMonitorWatcher(cleared, WAKE);
  assert(
    verdict.kind === 'retired' && verdict.reason === 'epoch-advanced' && monitorBinding(cleared, LANE)?.epoch === 2,
    `expected a new clear epoch to retire the predecessor monitor: ${JSON.stringify({ verdict, binding: monitorBinding(cleared, LANE) })}`
  );
}

function assertReconciliationIdempotence(): void {
  const bound = boundLane();
  const unchanged = reconcileMonitorBinding(bound, {
    at: '2026-08-01T00:05:00.000Z',
    bindingKey: LANE,
    paneId: 'pane-im',
    sessionId: 'session-1'
  });
  assert(
    unchanged === bound && classifyMonitorWatcher(unchanged, WAKE).kind === 'live',
    'expected an unchanged pane and session to leave the epoch and its watcher alone'
  );
  const replacedPane = reconcileMonitorBinding(bound, {
    at: '2026-08-01T00:05:00.000Z',
    bindingKey: LANE,
    paneId: 'pane-im-2',
    sessionId: 'session-1'
  });
  const paneVerdict = classifyMonitorWatcher(replacedPane, WAKE);
  assert(
    monitorBinding(replacedPane, LANE)?.cause === 'pane-replacement' &&
      paneVerdict.kind === 'retired' &&
      paneVerdict.reason === 'epoch-advanced',
    'expected a replaced pane to advance the epoch and retire its watcher'
  );
  const rotated = reconcileMonitorBinding(bound, {
    at: '2026-08-01T00:05:00.000Z',
    bindingKey: LANE,
    paneId: 'pane-im',
    sessionId: 'session-2'
  });
  assert(
    monitorBinding(rotated, LANE)?.cause === 'session-rotation' && monitorBinding(rotated, LANE)?.epoch === 2,
    'expected a rotated session to advance the epoch exactly once'
  );
}

function assertSuccessorAdoptionExactOnce(): void {
  const adopted = advanceMonitorEpoch(boundLane(), {
    at: '2026-08-01T00:01:00.000Z',
    bindingKey: LANE,
    cause: 'acknowledged-clear',
    paneId: 'pane-im',
    sessionId: 'session-2'
  });
  const steady = reconcileMonitorBinding(adopted, {
    at: '2026-08-01T00:02:00.000Z',
    bindingKey: LANE,
    paneId: 'pane-im',
    sessionId: 'session-2'
  });
  assert(
    steady === adopted &&
      monitorBinding(steady, LANE)?.epoch === 2 &&
      classifyMonitorWatcher(steady, WAKE).kind === 'retired',
    'expected successor adoption to advance exactly once and keep the predecessor wake retired'
  );
}

function assertRetirementIsIdempotentAndSafe(): void {
  const empty = emptyIssueMasterMonitorEpochState();
  assert(
    retireMonitorWatchers(empty, LANE).watchers.length === 0,
    'expected retiring an absent predecessor to be a safe no-op'
  );
  const retired = retireMonitorWatchers(boundLane(), LANE);
  assert(
    retired.watchers.length === 0 &&
      retireMonitorWatchers(retired, LANE).watchers.length === 0 &&
      classifyMonitorWatcher(retired, WAKE).kind === 'live',
    'expected explicit retirement to be idempotent and to leave nothing watching'
  );
}

function assertSlotPruning(): void {
  const active = slotBindingKey('issue:kept', 'a');
  const stale = slotBindingKey('issue:merged', 'b');
  let state = boundLane();
  for (const bindingKey of [active, stale]) {
    state = bindMonitorWatcher(state, {
      at: AT,
      bindingKey,
      expectedAction: 'fidelity_audit',
      paneId: 'pane-a',
      sessionId: 'session-a2',
      targetKey: bindingKey,
      watcherKey: `${bindingKey}|successor`,
      workspaceId: 'ws'
    });
  }
  const pruned = pruneSlotMonitorBindings(state, [active]);
  assert(
    monitorBinding(pruned, LANE) !== null &&
      monitorBinding(pruned, active) !== null &&
      monitorBinding(pruned, stale) === null &&
      pruned.watchers.every((watcher) => watcher.binding_key !== stale),
    'expected slot pruning to drop retired targets while keeping lane bindings'
  );
}

function assertCodecRoundTrip(): void {
  const state = bindMonitorWatcher(boundLane(), {
    at: AT,
    bindingKey: slotBindingKey('issue:slug', 'a'),
    expectedAction: 'fidelity_audit',
    paneId: 'pane-a',
    sessionId: 'session-a2',
    targetKey: 'issue:slug',
    watcherKey: slotSuccessorWatcherKey('issue:slug', 'a'),
    workspaceId: 'ws'
  });
  const extensions = writeIssueMasterMonitorEpochState({}, state);
  const parsed = parseIssueMasterMonitorEpochState(
    JSON.parse(JSON.stringify(extensions)) as Readonly<Record<string, never>>
  );
  assert(
    JSON.stringify(parsed) === JSON.stringify(state),
    `expected a monitor epoch round trip: ${JSON.stringify({ parsed, state })}`
  );
  assert(
    JSON.stringify(parseIssueMasterMonitorEpochState({})) === JSON.stringify(emptyIssueMasterMonitorEpochState()),
    'expected an absent namespace to parse as empty'
  );
}

function assertStrictBoundary(): void {
  const rejections: readonly { field: string; value: unknown }[] = [
    { field: 'protocol', value: { protocol: 'issue-master-monitor-epochs/v2', bindings: [], watchers: [] } },
    { field: 'exact keys', value: { protocol: 'issue-master-monitor-epochs/v1', bindings: [] } },
    {
      field: 'epoch',
      value: {
        protocol: 'issue-master-monitor-epochs/v1',
        bindings: [
          { binding_key: LANE, cause: 'initial-binding', epoch: 0, pane_id: 'p', session_id: 's', updated_at: AT }
        ],
        watchers: []
      }
    },
    {
      field: 'cause',
      value: {
        protocol: 'issue-master-monitor-epochs/v1',
        bindings: [{ binding_key: LANE, cause: 'guessed', epoch: 1, pane_id: 'p', session_id: 's', updated_at: AT }],
        watchers: []
      }
    }
  ];
  for (const rejection of rejections) {
    let raised: unknown = null;
    try {
      parseIssueMasterMonitorEpochState({
        [ISSUE_MASTER_MONITOR_EPOCH_EXTENSION_KEY]: rejection.value as never
      });
    } catch (error) {
      raised = error;
    }
    assert(
      raised instanceof BoundaryParseError,
      `expected a strict monitor epoch boundary rejection for ${rejection.field}`
    );
  }
}

export function runMonitorEpochSelfTests(): void {
  assertPredecessorRetirement();
  assertReconciliationIdempotence();
  assertSuccessorAdoptionExactOnce();
  assertRetirementIsIdempotentAndSafe();
  assertSlotPruning();
  assertCodecRoundTrip();
  assertStrictBoundary();
}
