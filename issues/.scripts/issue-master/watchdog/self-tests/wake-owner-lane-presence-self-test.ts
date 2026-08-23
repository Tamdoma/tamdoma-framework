#!/usr/bin/env bun

import type { LockOwner, SessionLockEvidence } from '../../../pair-orchestrator';
import { assert } from '../watchdog-contract';
import {
  LANE_ABSENCE_GRACE_MS,
  driverLanePresenceFromLockEvidence,
  emptyLaneReconcileState,
  lanePresenceFromLockEvidence,
  reconcileSupervisionLanes,
  writeLaneReconcileState,
  type LaneObservation,
  type LanePresence,
  type LaneReconcileState
} from '../../lane-reconciliation';

const START = '2026-08-01T00:00:00.000Z';
const CONTROL_ROOT = process.platform === 'win32' ? 'D:/control' : '/control';

function atMs(offsetMs: number): { now: string; nowMs: number } {
  const nowMs: number = Date.parse(START) + offsetMs;
  return { now: new Date(nowMs).toISOString(), nowMs };
}

function lockOwner(pairHostKind: LockOwner['pairHostKind']): LockOwner {
  return {
    pid: 4242,
    startedAt: START,
    sessionName: 'issue-master-watchdog',
    socketPath: 'issue-master-watchdog',
    workspaceId: 'ws',
    execRoot: CONTROL_ROOT,
    diagnosticsRunId: null,
    pairHostKind,
    paneId: 'pane-im',
    ownership: { kind: 'session-owned', sessionId: 'session-im' }
  };
}

function liveEvidence(pairHostKind: LockOwner['pairHostKind']): SessionLockEvidence {
  return { kind: 'live', owner: lockOwner(pairHostKind) };
}

function staleEvidence(pairHostKind: LockOwner['pairHostKind']): SessionLockEvidence {
  return { kind: 'stale', owner: lockOwner(pairHostKind) };
}

function assertPresence(actual: LanePresence, expected: LanePresence, message: string): void {
  assert(JSON.stringify(actual) === JSON.stringify(expected), `${message}: got ${JSON.stringify(actual)}`);
}

function assertDriverPresenceEvidenceMatrix(): void {
  const cases: readonly { name: string; evidence: SessionLockEvidence; expected: LanePresence }[] = [
    { name: 'watch owner', evidence: liveEvidence('watch'), expected: { kind: 'live' } },
    {
      name: 'wake owner',
      evidence: liveEvidence('wake'),
      expected: { kind: 'withheld', reason: 'unproven-pair-host' }
    },
    {
      name: 'unproven owner',
      evidence: liveEvidence(null),
      expected: { kind: 'withheld', reason: 'unproven-pair-host' }
    },
    {
      name: 'stale owner',
      evidence: staleEvidence('wake'),
      expected: { kind: 'absent', evidence: 'owner-process-gone' }
    },
    { name: 'absent lock', evidence: { kind: 'absent' }, expected: { kind: 'absent', evidence: 'unclaimed-lock' } }
  ];
  cases.forEach((entry) =>
    assertPresence(
      driverLanePresenceFromLockEvidence(entry.evidence, CONTROL_ROOT),
      entry.expected,
      `expected ${entry.name} driver presence`
    )
  );
}

function driverObservation(presence: LanePresence): LaneObservation {
  return { lane: 'driver', presence, ready: true };
}

function watchdogObservation(): LaneObservation {
  return { lane: 'watchdog', presence: { kind: 'live' }, ready: true };
}

function assertWithheldPreservesLedger(): void {
  const empty: LaneReconcileState = emptyLaneReconcileState();
  const seeded: LaneReconcileState = {
    ...empty,
    lanes: {
      ...empty.lanes,
      driver: { absent_since: START, consecutive_failures: 2, last_launch_at: START }
    }
  };
  const wake: LanePresence = driverLanePresenceFromLockEvidence(liveEvidence('wake'), CONTROL_ROOT);
  assertPresence(wake, { kind: 'withheld', reason: 'unproven-pair-host' }, 'expected a wake owner to be withheld');
  const decision = reconcileSupervisionLanes({
    extensions: writeLaneReconcileState({}, seeded),
    graceMs: 0,
    observations: [driverObservation(wake), watchdogObservation()],
    ...atMs(1_000)
  });
  assert(
    decision.launches.length === 0 &&
      decision.state.lanes.driver.absent_since === null &&
      decision.state.lanes.driver.consecutive_failures === 2 &&
      decision.state.lanes.driver.last_launch_at === START,
    'expected a withheld wake owner to preserve the driver ledger'
  );
}

function assertPostReleaseRelaunch(): void {
  const absent: LanePresence = { kind: 'absent', evidence: 'unclaimed-lock' };
  const first = reconcileSupervisionLanes({
    extensions: {},
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [driverObservation(absent), watchdogObservation()],
    ...atMs(0)
  });
  const second = reconcileSupervisionLanes({
    extensions: writeLaneReconcileState({}, first.state),
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [driverObservation(absent), watchdogObservation()],
    ...atMs(LANE_ABSENCE_GRACE_MS)
  });
  assert(
    second.launches.join('|') === 'driver',
    'expected a released absent driver lane to relaunch at the grace boundary'
  );
}

function assertWatchdogPresenceIsUnchanged(): void {
  assertPresence(
    lanePresenceFromLockEvidence(liveEvidence(null), CONTROL_ROOT),
    { kind: 'live' },
    'expected the watchdog lane classifier to keep an unproven owner live'
  );
}

export function runWakeOwnerLanePresenceSelfTests(): void {
  assertDriverPresenceEvidenceMatrix();
  assertWithheldPreservesLedger();
  assertPostReleaseRelaunch();
  assertWatchdogPresenceIsUnchanged();
}
