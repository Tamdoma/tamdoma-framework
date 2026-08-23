import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { readPersistedLivenessState, replacePersistedLivenessState } from './liveness-persistence';
import type { BoardObservation, LivenessState, TargetObservation } from './liveness-model';
import { DEADMAN_MS } from './liveness-model';
import { nextWatchdogDeadline, WATCHDOG_DEADLINE_RETRY_MS } from './liveness-wake-extension-policy';
import { assert, evaluateWatchdog, targetFingerprint, withDeliveredTransport } from './liveness-policy';
import { baseObservation, FIXTURE_WORKSPACE_ID } from './liveness-self-test-fixtures';
import { parseStalenessState, parseStallAlarmState, STALL_ALARM_HOLD_MS } from './wake-observables';

export function assertPaneStalenessPolicy(): void {
  assertNoWatchdogCadenceIdentifier();
  const initial = baseObservation([]);
  const target = initial.targets[0];
  const blockedTarget: TargetObservation = {
    ...target,
    actionObservations: [
      {
        actionId: 'implementation-execute',
        fingerprint: 'blocked',
        outcome: 'target-unsettled',
        prompt: '/implement-issue issues/open/fixture',
        semanticKey: 'implementation_execute',
        slot: 'b'
      }
    ]
  };
  const observedTarget = { ...blockedTarget, targetFingerprint: targetFingerprint(blockedTarget) };
  const first = evaluateWatchdog(null, { ...initial, targets: [observedTarget] }, Date.parse(initial.observedAt));
  assert(first.kind === 'quiet', 'expected a newly blocked pane to remain quiet before its deadline');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'liveness-staleness-persistence-'));
  replacePersistedLivenessState(root, FIXTURE_WORKSPACE_ID, first.nextState);
  const persistedFirst = readPersistedLivenessState(root, FIXTURE_WORKSPACE_ID);
  assert(persistedFirst !== null, 'expected the first blocked-pane state to persist');
  assert(
    parseStalenessState(persistedFirst.extensions).entries[0]?.first_observed_at === initial.observedAt,
    'expected persistence to preserve the first-observed staleness timestamp'
  );
  const deadlineAt = Date.parse(initial.observedAt) + 120_000;
  const due = evaluateWatchdog(
    persistedFirst,
    { ...initial, observedAt: new Date(deadlineAt).toISOString(), targets: [observedTarget] },
    deadlineAt
  );
  assert(
    due.kind === 'wake-pane' && due.reason === 'staleness' && due.changedSlugs.join(',') === 'fixture',
    `expected one target-qualified staleness wake, got ${JSON.stringify(due)}`
  );
  const delivered = withDeliveredTransport(due.nextState, {
    actionFingerprint: due.actionFingerprint,
    committedAt: new Date(deadlineAt).toISOString(),
    deliveredAt: new Date(deadlineAt + 1).toISOString(),
    prompt: due.prompt,
    reason: due.reason,
    workspaceId: due.workspaceId
  });
  replacePersistedLivenessState(root, FIXTURE_WORKSPACE_ID, delivered);
  const persistedDelivered = readPersistedLivenessState(root, FIXTURE_WORKSPACE_ID);
  assert(persistedDelivered !== null, 'expected the delivered staleness state to persist');
  const unchanged = evaluateWatchdog(
    persistedDelivered,
    { ...initial, observedAt: new Date(deadlineAt + 2).toISOString(), targets: [observedTarget] },
    deadlineAt + 2
  );
  assert(unchanged.kind === 'quiet', 'expected an unchanged expired pane to wake once');
  assertDeadlineSelection(persistedFirst, persistedDelivered, initial.observedAt);
  assertStallAlarmLatch(root, persistedFirst, observedTarget, initial.observedAt);
  fs.rmSync(root, { recursive: true });
}

// The busy-pane path: evidence due against a working pane arms a held stall alarm instead of
// waiting for strict idleness, and the hold's expiry latches a deadman-style delivery.
function assertStallAlarmLatch(
  root: string,
  persistedFirst: LivenessState,
  observedTarget: TargetObservation,
  observedAt: string
): void {
  const busyAt = Date.parse(observedAt) + 120_000;
  const busyBase = baseObservation([], 'working');
  const busyObservation: BoardObservation = {
    ...busyBase,
    observedAt: new Date(busyAt).toISOString(),
    targets: [observedTarget]
  };
  const armed = evaluateWatchdog(persistedFirst, busyObservation, busyAt);
  assert(armed.kind === 'quiet', 'expected a busy lane with due evidence to arm the stall alarm without waking');
  assert(
    parseStallAlarmState(armed.nextState.extensions).entries[0]?.first_due_at === busyObservation.observedAt,
    'expected the stall alarm to record when evidence first went due against the busy pane'
  );
  replacePersistedLivenessState(root, FIXTURE_WORKSPACE_ID, armed.nextState);
  const persistedArmed = readPersistedLivenessState(root, FIXTURE_WORKSPACE_ID);
  assert(persistedArmed !== null, 'expected the armed stall alarm state to persist');
  assert(
    parseStallAlarmState(persistedArmed.extensions).entries.length === 1,
    'expected persistence to preserve the armed stall alarm entry'
  );
  assert(
    nextWatchdogDeadline(persistedArmed, busyAt).atMs === busyAt + STALL_ALARM_HOLD_MS,
    'expected the loop deadline to target the stall-alarm hold expiry for the busy lane'
  );
  const holdAt = busyAt + STALL_ALARM_HOLD_MS;
  const latched = evaluateWatchdog(
    persistedArmed,
    { ...busyObservation, observedAt: new Date(holdAt).toISOString() },
    holdAt
  );
  assert(
    latched.kind === 'wake-pane' && latched.reason === 'staleness' && latched.changedSlugs.join(',') === 'fixture',
    `expected the expired stall alarm to latch a deliverable wake, got ${JSON.stringify(latched)}`
  );
}

function assertNoWatchdogCadenceIdentifier(): void {
  const watchdogLoop = fs.readFileSync(path.join(import.meta.dir, 'watchdog', 'watchdog-loop-runtime.ts'), 'utf8');
  assert(
    !/\bPOLL_MS\b/u.test(watchdogLoop),
    'expected the watchdog hot path to remain free of retired cadence-driven evaluation'
  );
}

function assertDeadlineSelection(first: LivenessState, delivered: LivenessState, observedAt: string): void {
  const deadlineAt = Date.parse(observedAt) + 120_000;
  const busyNow = deadlineAt + DEADMAN_MS + 1;
  const lane = first.lanes[FIXTURE_WORKSPACE_ID];
  const nonSelectable = {
    ...first,
    lanes: {
      ...first.lanes,
      [FIXTURE_WORKSPACE_ID]: { ...lane, issueMaster: { ...lane.issueMaster, status: 'working' as const } }
    }
  };
  assert(
    nextWatchdogDeadline(nonSelectable, busyNow).atMs === busyNow + WATCHDOG_DEADLINE_RETRY_MS,
    'expected an overdue busy lane to poll promptly so the stall alarm can arm'
  );
  const nearDeadlineNow = Date.parse(observedAt) + DEADMAN_MS - 60_000;
  const nearDeadline = {
    ...delivered,
    lanes: {
      ...delivered.lanes,
      [FIXTURE_WORKSPACE_ID]: {
        ...lane,
        lastActivityAt: observedAt,
        lastWake: null,
        transport: { kind: 'idle' as const }
      }
    }
  };
  assert(
    nextWatchdogDeadline(nearDeadline, nearDeadlineNow).atMs === nearDeadlineNow + 60_000,
    'expected an unrelated evaluation to preserve a selectable lane deadman deadline near expiry'
  );
  assert(
    nextWatchdogDeadline(nearDeadline, nearDeadlineNow + 60_001).atMs ===
      nearDeadlineNow + 60_001 + WATCHDOG_DEADLINE_RETRY_MS,
    'expected an overdue selectable deadline to use only the bounded delivery retry'
  );
  const blockedNow = nearDeadlineNow + 60_001;
  assert(
    nextWatchdogDeadline(nearDeadline, blockedNow, new Set([FIXTURE_WORKSPACE_ID])).atMs === blockedNow + DEADMAN_MS,
    'expected an overdue rotation-blocked lane to remain silent until a new event or deadman horizon'
  );
}
