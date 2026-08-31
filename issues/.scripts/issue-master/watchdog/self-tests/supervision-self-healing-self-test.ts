#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { assert, CommandExecutionError, herdrRequest } from '../watchdog-contract';
import type { TransportDependencies, WarningRecord, WatchdogWarningRecord } from '../watchdog-contract';
import { parseLivenessState } from '../../liveness-codec';
import type { BoardObservation, TargetObservation } from '../../liveness-model';
import { renderLivenessState } from '../../liveness-persistence';
import { nextState } from '../../liveness-policy';
import { ISSUE_MASTER_ESCALATION_PROTOCOL, writeIssueMasterEscalationState } from '../../../issue-master-liveness';
import { pollWatchdogOnce } from '../poll-cycle-runtime';
import type { WatchdogSelfTestContext } from './self-test-context';
import {
  DEAD_PANE_BLOCK_REASON,
  DEAD_PANE_RESPAWN_CAP,
  DEAD_PANE_RESPAWN_RETRY_MS,
  parseDeadPaneRecoveryState,
  remediateDeadPanes,
  writeDeadPaneRecoveryState
} from '../../dead-pane-remediation';
import { reconcileLanesForHost, watchdogLockEvidence } from '../../lane-activation';
import {
  LANE_ABSENCE_GRACE_MS,
  LANE_LAUNCH_FAILURE_CAP,
  LANE_LAUNCH_RETRY_MS,
  LANE_RECONCILE_PROTOCOL,
  emptyLaneReconcileState,
  laneGiveUpReason,
  lanePresenceFromDriverObservation,
  lanePresenceFromLockEvidence,
  nextLaneReconcileDeadline,
  parseLaneReconcileState,
  reconcileSupervisionLanes,
  writeLaneReconcileState,
  type LaneObservation,
  type LaneReconcileState,
  type SupervisionLane
} from '../../lane-reconciliation';
import { laneLaunchRequest } from '../../lane-launch';
import type { JsonValue, LivenessState } from '../../liveness-model';
import type { SessionLockEvidence } from '../../../pair-orchestrator';
import { readPersistedLivenessState, writePersistedLivenessState } from '../../liveness-persistence';

const START = '2026-08-01T00:00:00.000Z';
const CONTROL_ROOT = process.platform === 'win32' ? 'D:/control' : '/control';

function atMs(offsetMs: number): { now: string; nowMs: number } {
  const nowMs = Date.parse(START) + offsetMs;
  return { now: new Date(nowMs).toISOString(), nowMs };
}

function stateWith(
  lane: SupervisionLane,
  overrides: Partial<LaneReconcileState['lanes']['driver']>
): LaneReconcileState {
  const empty = emptyLaneReconcileState();
  return { ...empty, lanes: { ...empty.lanes, [lane]: { ...empty.lanes[lane], ...overrides } } };
}

function extensionsWith(
  lane: SupervisionLane,
  overrides: Partial<LaneReconcileState['lanes']['driver']>
): Readonly<Record<string, JsonValue>> {
  return writeLaneReconcileState({}, stateWith(lane, overrides));
}

function absentDriver(ready = true): LaneObservation {
  return { lane: 'driver', presence: { kind: 'absent', evidence: 'unclaimed-lock' }, ready };
}

const LIVE_WATCHDOG: LaneObservation = { lane: 'watchdog', presence: { kind: 'live' }, ready: true };

function lockOwner(overrides: Partial<{ execRoot: string | null; pid: number; startedAt: string }> = {}): string {
  return `${JSON.stringify({
    pid: overrides.pid ?? 4242,
    startedAt: overrides.startedAt ?? '2026-08-01T00:00:00.000Z',
    sessionName: 'issue-master-watchdog',
    socketPath: 'issue-master-watchdog',
    workspaceId: 'ws',
    execRoot: 'execRoot' in overrides ? overrides.execRoot : CONTROL_ROOT,
    diagnosticsRunId: null,
    paneId: 'pane-im',
    ownership: { kind: 'session-owned', sessionId: 'session-im' }
  })}\n`;
}

// ---------------------------------------------------------------------------
// Ledger codec, including the chunk-01 driver-only ledger it supersedes.
// ---------------------------------------------------------------------------

function assertLedgerCodec(): void {
  const written = writeLaneReconcileState({}, stateWith('driver', { absent_since: START }));
  const parsed = parseLaneReconcileState(written);
  assert(
    parsed.protocol === LANE_RECONCILE_PROTOCOL &&
      parsed.lanes.driver.absent_since === START &&
      parsed.lanes.watchdog.absent_since === null,
    'expected the lane ledger to round trip'
  );
  const empty = parseLaneReconcileState({});
  assert(
    empty.lanes.driver.last_launch_at === null && empty.lanes.watchdog.consecutive_failures === 0,
    'expected an absent ledger to parse as the empty state'
  );
  const migrated = parseLaneReconcileState({
    issue_master_driver_respawn: {
      protocol: 'issue-master-driver-respawn/v1',
      absent_since: START,
      last_spawn_at: START
    }
  });
  assert(
    migrated.lanes.driver.absent_since === START && migrated.lanes.driver.last_launch_at === START,
    'expected the superseded driver-respawn ledger to seed the driver lane'
  );
  assert(
    writeLaneReconcileState(
      { issue_master_driver_respawn: { protocol: 'issue-master-driver-respawn/v1' } },
      emptyLaneReconcileState()
    ).issue_master_driver_respawn === undefined,
    'expected the superseded ledger key to be dropped on write'
  );
  let refused = false;
  try {
    parseLaneReconcileState({ issue_master_lane_reconcile: { protocol: 'issue-master-lane-reconcile/v9', lanes: {} } });
  } catch {
    refused = true;
  }
  assert(refused, 'expected an unknown ledger protocol to refuse');
  for (const field of ['absent_since', 'last_launch_at'] as const) {
    let refusedTimestamp = false;
    try {
      parseLaneReconcileState({
        issue_master_lane_reconcile: {
          protocol: LANE_RECONCILE_PROTOCOL,
          lanes: {
            driver: { absent_since: null, consecutive_failures: 0, last_launch_at: null },
            watchdog: {
              absent_since: field === 'absent_since' ? 'not-a-timestamp' : null,
              consecutive_failures: 0,
              last_launch_at: field === 'last_launch_at' ? 'not-a-timestamp' : null
            }
          }
        }
      });
    } catch {
      refusedTimestamp = true;
    }
    assert(refusedTimestamp, `expected ${field} to refuse an unparseable timestamp`);
  }
}

function assertNextLaneReconcileDeadlines(): void {
  const deadlineAtStart = (state: LaneReconcileState): number | null =>
    nextLaneReconcileDeadline(state, LANE_ABSENCE_GRACE_MS, Date.parse(START));
  assert(deadlineAtStart(emptyLaneReconcileState()) === null, 'expected no deadline without absence');
  const absence = stateWith('watchdog', { absent_since: START });
  assert(
    deadlineAtStart(absence) === Date.parse(START) + LANE_ABSENCE_GRACE_MS,
    'expected the absence grace boundary as the next deadline'
  );
  const launch = stateWith('driver', { last_launch_at: atMs(45_000).now });
  assert(
    deadlineAtStart(launch) === Date.parse(atMs(45_000).now) + LANE_LAUNCH_RETRY_MS,
    'expected the launch retry boundary as the next deadline'
  );
  const launchedWithOldAbsence = stateWith('driver', { absent_since: START, last_launch_at: atMs(45_000).now });
  assert(
    deadlineAtStart(launchedWithOldAbsence) === Date.parse(START) + LANE_ABSENCE_GRACE_MS,
    'expected the earliest deadline from one lane'
  );
  const capped = stateWith('driver', {
    absent_since: START,
    consecutive_failures: LANE_LAUNCH_FAILURE_CAP,
    last_launch_at: atMs(45_000).now
  });
  assert(
    deadlineAtStart(capped) === Date.parse(START) + LANE_ABSENCE_GRACE_MS,
    'expected a capped lane to retain its recorded deadlines'
  );
  const empty = emptyLaneReconcileState();
  const both = {
    ...empty,
    lanes: {
      driver: { ...empty.lanes.driver, absent_since: atMs(90_000).now },
      watchdog: { ...empty.lanes.watchdog, last_launch_at: START }
    }
  };
  assert(
    deadlineAtStart(both) === Date.parse(atMs(90_000).now) + LANE_ABSENCE_GRACE_MS,
    'expected the earliest open lane deadline'
  );
  const elapsedDriver = stateWith('driver', {
    absent_since: atMs(-600_000).now,
    consecutive_failures: LANE_LAUNCH_FAILURE_CAP,
    last_launch_at: atMs(-600_000).now
  });
  const futureWatchdog = {
    ...elapsedDriver,
    lanes: {
      ...elapsedDriver.lanes,
      watchdog: { ...elapsedDriver.lanes.watchdog, absent_since: atMs(30_000).now }
    }
  };
  assert(
    nextLaneReconcileDeadline(futureWatchdog, LANE_ABSENCE_GRACE_MS, atMs(60_000).nowMs) ===
      atMs(30_000).nowMs + LANE_ABSENCE_GRACE_MS,
    'expected an elapsed lane deadline not to mask a future lane deadline'
  );
}

// ---------------------------------------------------------------------------
// Scenario 1: a proven-absent lane relaunches within one reconciliation interval.
// ---------------------------------------------------------------------------

function assertLaneRespawnTransitions(): void {
  const firstSighting = reconcileSupervisionLanes({
    extensions: {},
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [absentDriver(), LIVE_WATCHDOG],
    ...atMs(0)
  });
  assert(
    firstSighting.launches.length === 0 && firstSighting.state.lanes.driver.absent_since === START,
    'expected the first absent sighting to open the ledger without launching'
  );
  const withinGrace = reconcileSupervisionLanes({
    extensions: extensionsWith('driver', { absent_since: START }),
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [absentDriver(), LIVE_WATCHDOG],
    ...atMs(LANE_ABSENCE_GRACE_MS - 1)
  });
  assert(withinGrace.launches.length === 0, 'expected absence within the grace window to stay quiet');
  const graceElapsed = reconcileSupervisionLanes({
    extensions: extensionsWith('driver', { absent_since: START }),
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [absentDriver(), LIVE_WATCHDOG],
    ...atMs(LANE_ABSENCE_GRACE_MS)
  });
  assert(
    graceElapsed.launches.join('|') === 'driver' &&
      graceElapsed.state.lanes.driver.last_launch_at === atMs(LANE_ABSENCE_GRACE_MS).now,
    'expected absence past the grace window to launch and stamp the ledger'
  );
  const withinRetry = reconcileSupervisionLanes({
    extensions: writeLaneReconcileState({}, graceElapsed.state),
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [absentDriver(), LIVE_WATCHDOG],
    ...atMs(LANE_ABSENCE_GRACE_MS + LANE_LAUNCH_RETRY_MS - 1)
  });
  assert(withinRetry.launches.length === 0, 'expected the retry window to suppress a duplicate launch');
  const retryElapsed = reconcileSupervisionLanes({
    extensions: writeLaneReconcileState({}, graceElapsed.state),
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [absentDriver(), LIVE_WATCHDOG],
    ...atMs(LANE_ABSENCE_GRACE_MS + LANE_LAUNCH_RETRY_MS)
  });
  assert(
    retryElapsed.launches.join('|') === 'driver' && retryElapsed.state.lanes.driver.consecutive_failures === 1,
    'expected a still-absent lane to relaunch and count the launch that did not take'
  );
}

// ---------------------------------------------------------------------------
// Scenarios 3, 4 and 5: no launch without affirmative absence proof, ever.
// ---------------------------------------------------------------------------

function assertLaneLaunchExclusions(): void {
  const notReady = reconcileSupervisionLanes({
    extensions: extensionsWith('driver', { absent_since: START }),
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [absentDriver(false), LIVE_WATCHDOG],
    ...atMs(LANE_ABSENCE_GRACE_MS)
  });
  assert(notReady.launches.length === 0, 'expected an unselected lane to suppress the launch');
  const degraded = reconcileSupervisionLanes({
    extensions: extensionsWith('driver', { absent_since: START }),
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [
      { lane: 'driver', presence: lanePresenceFromDriverObservation('degraded'), ready: true },
      LIVE_WATCHDOG
    ],
    ...atMs(LANE_ABSENCE_GRACE_MS)
  });
  assert(
    degraded.launches.length === 0 && degraded.state.lanes.driver.absent_since === null,
    'expected a degraded observer verdict to clear absence without launching'
  );
  const live = reconcileSupervisionLanes({
    extensions: extensionsWith('driver', { absent_since: START, last_launch_at: START }),
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [{ lane: 'driver', presence: lanePresenceFromDriverObservation('live'), ready: true }, LIVE_WATCHDOG],
    ...atMs(LANE_ABSENCE_GRACE_MS)
  });
  assert(
    live.launches.length === 0 && live.state.lanes.driver.absent_since === null,
    'expected a live lane to close the ledger without launching'
  );
  const cappedExtensions = extensionsWith('driver', {
    absent_since: START,
    consecutive_failures: LANE_LAUNCH_FAILURE_CAP,
    last_launch_at: START
  });
  const capped = reconcileSupervisionLanes({
    extensions: cappedExtensions,
    graceMs: LANE_ABSENCE_GRACE_MS,
    observations: [absentDriver(), LIVE_WATCHDOG],
    ...atMs(LANE_ABSENCE_GRACE_MS + LANE_LAUNCH_RETRY_MS)
  });
  assert(
    capped.launches.length === 0 && capped.blocks.map((block) => block.reason).join('|') === laneGiveUpReason('driver'),
    'expected the launch cap to surface a named block instead of relaunching forever'
  );
}

function assertLockEvidenceMatrix(): void {
  const cases: readonly { evidence: SessionLockEvidence; expected: string }[] = [
    { evidence: { kind: 'absent' }, expected: 'absent' },
    { evidence: { kind: 'unreadable' }, expected: 'withheld' },
    { evidence: { kind: 'legacy' }, expected: 'withheld' }
  ];
  cases.forEach((entry) =>
    assert(
      lanePresenceFromLockEvidence(entry.evidence, CONTROL_ROOT).kind === entry.expected,
      `expected ${entry.evidence.kind} lock evidence to read as ${entry.expected}`
    )
  );
  const readOwner =
    (raw: string | null): ((ownerPath: string) => string | null) =>
    (): string | null =>
      raw;
  const liveOwner = watchdogLockEvidence({
    ownerPath: 'owner.json',
    processStartedAt: (): string => '2026-08-01T00:00:00.000Z',
    readOwner: readOwner(lockOwner())
  });
  assert(
    lanePresenceFromLockEvidence(liveOwner, CONTROL_ROOT).kind === 'live',
    'expected a matching pid start time to prove the watchdog lane live'
  );
  const successor = lanePresenceFromLockEvidence(liveOwner, `${CONTROL_ROOT}-other`);
  assert(
    successor.kind === 'withheld' && successor.reason === 'foreign-live-owner',
    'expected a live owner rooted elsewhere to withhold rather than contest the lane'
  );
  const deadOwner = watchdogLockEvidence({
    ownerPath: 'owner.json',
    processStartedAt: (): undefined => undefined,
    readOwner: readOwner(lockOwner())
  });
  assert(
    lanePresenceFromLockEvidence(deadOwner, CONTROL_ROOT).kind === 'absent',
    'expected a recorded pid that no longer exists to prove absence'
  );
  const foreignDeadOwner = lanePresenceFromLockEvidence(deadOwner, `${CONTROL_ROOT}-other`);
  assert(
    foreignDeadOwner.kind === 'withheld',
    'expected a dead owner rooted elsewhere to withhold rather than prove absence'
  );
  const unclaimed = watchdogLockEvidence({
    ownerPath: 'owner.json',
    processStartedAt: (): undefined => undefined,
    readOwner: readOwner(null)
  });
  assert(unclaimed.kind === 'absent', 'expected an unclaimed watchdog lock to read as absent');
  const unreadable = watchdogLockEvidence({
    ownerPath: 'owner.json',
    processStartedAt: (): undefined => undefined,
    readOwner: readOwner('{ not json')
  });
  assert(unreadable.kind === 'unreadable', 'expected a malformed owner file to withhold rather than prove absence');
}

async function assertContinuousHostGrace(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-reconcile-continuous-'));
  const workspaceId = 'workspace-continuous';
  try {
    const coldLaunches: string[] = [];
    await runReconcileHost({
      clock: atMs(0),
      evidence: { driver: { kind: 'absent' }, watchdog: { kind: 'absent' } },
      launches: coldLaunches,
      root,
      workspaceId,
      graceMs: LANE_ABSENCE_GRACE_MS
    });
    assert(coldLaunches.length === 0, 'expected a continuous host to wait after the first absence sighting');
    const withinGraceLaunches: string[] = [];
    await runReconcileHost({
      clock: atMs(LANE_ABSENCE_GRACE_MS - 1),
      evidence: { driver: { kind: 'absent' }, watchdog: { kind: 'absent' } },
      launches: withinGraceLaunches,
      root,
      workspaceId,
      graceMs: LANE_ABSENCE_GRACE_MS
    });
    assert(withinGraceLaunches.length === 0, 'expected a continuous host to launch nothing within the grace window');
    const liveWatchdog = watchdogLockEvidence({
      ownerPath: 'owner.json',
      processStartedAt: (): string => '2026-08-01T00:00:00.000Z',
      readOwner: (): string => lockOwner()
    });
    const boundaryLaunches: string[] = [];
    await runReconcileHost({
      clock: atMs(LANE_ABSENCE_GRACE_MS),
      evidence: { driver: { kind: 'absent' }, watchdog: liveWatchdog },
      launches: boundaryLaunches,
      root,
      workspaceId,
      graceMs: LANE_ABSENCE_GRACE_MS
    });
    assert(boundaryLaunches.join('|') === 'driver', 'expected one absent lane to launch at the grace boundary');
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}

function runReconcileHost(request: {
  clock: { now: string; nowMs: number };
  evidence: Readonly<Record<SupervisionLane, SessionLockEvidence>>;
  graceMs: number;
  launches: string[];
  root: string;
  workspaceId: string;
}): Promise<Awaited<ReturnType<typeof reconcileLanesForHost>>> {
  return reconcileLanesForHost(
    {
      controlRoot: request.root,
      graceMs: request.graceMs,
      paneId: 'pane-test',
      socketPath: null,
      workspaceId: request.workspaceId
    },
    {
      lockEvidence: (lane): SessionLockEvidence => request.evidence[lane],
      launch: (lane): void => {
        request.launches.push(lane);
      },
      now: (): string => request.clock.now,
      warn: (): void => {}
    }
  );
}

async function assertLaunchFailureAfterObservation(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-reconcile-launch-'));
  const workspaceId = 'workspace-launch';
  const observed: SupervisionLane[] = [];
  try {
    let threw = false;
    let persistedBeforeLaunch = false;
    try {
      await reconcileLanesForHost(
        { controlRoot: root, graceMs: 0, paneId: 'pane-test', socketPath: null, workspaceId },
        {
          lockEvidence: (lane: SupervisionLane): SessionLockEvidence => {
            observed.push(lane);
            return { kind: 'absent' };
          },
          launch: (): void => {
            const persisted = readPersistedLivenessState(root, workspaceId);
            persistedBeforeLaunch =
              persisted !== null && parseLaneReconcileState(persisted.extensions).lanes.driver.last_launch_at === START;
            throw new Error('runHerdr failed');
          },
          now: (): string => START,
          warn: (): void => {}
        }
      );
    } catch (error) {
      threw = error instanceof Error && error.message === 'runHerdr failed';
    }
    assert(observed.join('|') === 'driver|watchdog', 'expected both lanes to be observed before a launch failure');
    assert(persistedBeforeLaunch && threw, 'expected launch failure after the reconciliation state was persisted');
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}

// ---------------------------------------------------------------------------
// Scenario 2: a session start with no lanes running brings both lanes up.
// ---------------------------------------------------------------------------

async function activationFixture(evidence: Readonly<Record<SupervisionLane, SessionLockEvidence>>): Promise<{
  decision: Awaited<ReturnType<typeof reconcileLanesForHost>>['decision'];
  launches: string[];
  persisted: Readonly<Record<string, JsonValue>>[];
}> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-activation-'));
  const launches: string[] = [];
  try {
    const result = await runReconcileHost({
      clock: atMs(0),
      evidence,
      graceMs: 0,
      launches,
      root,
      workspaceId: 'workspace-activation'
    });
    const persisted = readPersistedLivenessState(root, 'workspace-activation');
    return {
      decision: result.decision,
      launches,
      persisted: persisted === null ? [] : [persisted.extensions]
    };
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}

async function assertActivationBringsUpBothLanes(): Promise<void> {
  const cold = await activationFixture({ driver: { kind: 'absent' }, watchdog: { kind: 'absent' } });
  assert(cold.persisted.length === 1, 'expected activation to persist its shared ledger');
  const coldLedger = parseLaneReconcileState(cold.persisted[0]);
  assert(
    cold.launches.join('|') === 'driver|watchdog',
    `expected a cold session start to launch both lanes, got ${cold.launches.join('|')}`
  );
  assert(
    coldLedger.lanes.driver.last_launch_at === START && coldLedger.lanes.watchdog.last_launch_at === START,
    'expected activation to stamp the shared ledger before launching'
  );
  const liveDriver = watchdogLockEvidence({
    ownerPath: 'owner.json',
    processStartedAt: (): string => '2026-08-01T00:00:00.000Z',
    readOwner: (): string => lockOwner()
  });
  const partial = await activationFixture({ driver: liveDriver, watchdog: { kind: 'absent' } });
  assert(
    partial.launches.join('|') === 'watchdog',
    'expected activation to leave a live lane alone and start only the missing one'
  );
  const misconfigured = await activationFixture({ driver: { kind: 'unreadable' }, watchdog: liveDriver });
  assert(
    misconfigured.launches.length === 0,
    'expected activation to launch nothing without affirmative absence proof'
  );
}

function deadLivenessState(): LivenessState {
  return nextState(null, {
    currentObservationExtensions: {},
    driver: {
      kind: 'absent',
      coverage: [],
      outcomes: [],
      cursor: null,
      pid: null,
      reason: 'watch-process-missing',
      runId: null
    },
    health: { kind: 'ok', reasons: [] },
    lanes: {
      ws: {
        issueMaster: {
          selection: 'absent',
          paneId: null,
          revision: null,
          rootRefusal: null,
          sessionId: null,
          stateChangeSeq: null,
          status: null,
          tabId: null
        },
        identity: { kind: 'absent' },
        degradedReasons: ['existing-dead-reason'],
        health: { kind: 'dead', reasons: ['existing-dead-reason'] }
      }
    },
    observedAt: START,
    targets: []
  });
}

function ambiguousLivenessState(): LivenessState {
  return nextState(null, {
    currentObservationExtensions: {},
    driver: {
      kind: 'absent',
      coverage: [],
      outcomes: [],
      cursor: null,
      pid: null,
      reason: 'watch-process-missing',
      runId: null
    },
    health: { kind: 'ok', reasons: [] },
    lanes: {
      ws: {
        issueMaster: {
          selection: 'duplicate-agents',
          paneId: null,
          revision: null,
          rootRefusal: null,
          sessionId: null,
          stateChangeSeq: null,
          status: null,
          tabId: 'tab-im'
        },
        identity: { kind: 'absent' },
        degradedReasons: ['existing-ambiguous-reason'],
        health: { kind: 'ambiguous', reasons: ['existing-ambiguous-reason'] }
      }
    },
    observedAt: START,
    targets: []
  });
}

function requirePersistedLivenessState(root: string, workspaceId: string): LivenessState {
  const state = readPersistedLivenessState(root, workspaceId);
  if (state === null) throw new Error(`expected persisted liveness state for ${workspaceId}`);
  return state;
}

async function assertWatchdogGiveUpHealth(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-health-'));
  try {
    const cappedExtensions = extensionsWith('watchdog', {
      absent_since: START,
      consecutive_failures: LANE_LAUNCH_FAILURE_CAP,
      last_launch_at: START
    });
    const deadWorkspaceId = 'workspace-dead';
    writePersistedLivenessState(root, deadWorkspaceId, {
      ...deadLivenessState(),
      extensions: cappedExtensions
    });
    const dead = await runReconcileHost({
      clock: atMs(LANE_ABSENCE_GRACE_MS + LANE_LAUNCH_RETRY_MS),
      evidence: { driver: { kind: 'unreadable' }, watchdog: { kind: 'absent' } },
      graceMs: LANE_ABSENCE_GRACE_MS,
      launches: [],
      root,
      workspaceId: deadWorkspaceId
    });
    assert(
      dead.decision.blocks.length === 1 && dead.decision.blocks[0].lane === 'watchdog',
      'expected the capped watchdog decision to carry a watchdog block'
    );
    const persisted = requirePersistedLivenessState(root, deadWorkspaceId);
    assert(
      persisted.health.kind === 'dead' && persisted.health.reasons.includes('dead:supervision-watchdog-unrecoverable'),
      'expected a watchdog give-up block to persist dead health'
    );

    const ambiguousWorkspaceId = 'workspace-ambiguous';
    writePersistedLivenessState(root, ambiguousWorkspaceId, {
      ...ambiguousLivenessState(),
      extensions: cappedExtensions
    });
    const ambiguousDecision = await runReconcileHost({
      clock: atMs(LANE_ABSENCE_GRACE_MS + LANE_LAUNCH_RETRY_MS),
      evidence: { driver: { kind: 'unreadable' }, watchdog: { kind: 'absent' } },
      graceMs: LANE_ABSENCE_GRACE_MS,
      launches: [],
      root,
      workspaceId: ambiguousWorkspaceId
    });
    const ambiguous = requirePersistedLivenessState(root, ambiguousWorkspaceId);
    assert(
      ambiguousDecision.decision.blocks.length === 1 &&
        ambiguousDecision.decision.blocks[0].lane === 'watchdog' &&
        ambiguous.health.kind === 'ambiguous' &&
        ambiguous.health.reasons.join('|') === 'ws:existing-ambiguous-reason',
      'expected ambiguous health to remain untouched by a watchdog give-up block'
    );

    const untouchedWorkspaceId = 'workspace-untouched';
    writePersistedLivenessState(root, untouchedWorkspaceId, deadLivenessState());
    const untouchedDecision = await runReconcileHost({
      clock: atMs(0),
      evidence: { driver: { kind: 'unreadable' }, watchdog: { kind: 'unreadable' } },
      graceMs: 0,
      launches: [],
      root,
      workspaceId: untouchedWorkspaceId
    });
    const untouched = requirePersistedLivenessState(root, untouchedWorkspaceId);
    assert(
      untouchedDecision.decision.blocks.length === 0 &&
        untouched.health.kind === 'dead' &&
        untouched.health.reasons.join('|') === 'ws:existing-dead-reason',
      'expected a decision without blocks to leave health untouched'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function assertLaneLaunchRequests(): void {
  const driver = laneLaunchRequest({ controlRoot: CONTROL_ROOT, lane: 'driver', pauseFilePath: '/tmp/pause.flag' });
  assert(
    driver.args.includes('watch') && driver.args.includes('--session-owner') && driver.cwd === CONTROL_ROOT,
    'expected the driver lane to launch the session-owned watch host'
  );
  const watchdog = laneLaunchRequest({ controlRoot: CONTROL_ROOT, lane: 'watchdog', pauseFilePath: '/tmp/pause.flag' });
  assert(
    watchdog.args[0].endsWith('issue-master-watchdog.ts') && watchdog.args.includes('--session-owner'),
    'expected the watchdog lane to launch the session-owned watchdog'
  );
}

// ---------------------------------------------------------------------------
// Scenario 6: a dead agent pane is respawned, or named, and its dispatch is kept.
// ---------------------------------------------------------------------------

function deadPaneTarget(overrides: { nextStep?: string | null } = {}): TargetObservation {
  return {
    phase: 'I-ready',
    targetKey: 'issue:console-flash-spawn-coverage',
    targetPath: 'console-flash-spawn-coverage',
    quietReason: null,
    actionObservations: [],
    authorizedActions: [],
    benchStateKeyFingerprint: null,
    containment: null,
    inputWaitKeys: [],
    reconcile: {
      acknowledged: false,
      coverage: 'uncovered',
      deadPanes: [{ paneId: 'wR:p2D', runtime: 'pi', slot: 'b' }],
      failureReason: null,
      nextStep: 'nextStep' in overrides ? (overrides.nextStep ?? null) : 'implementation.execute',
      paneBlocked: false
    },
    targetFingerprint: 'fixture'
  };
}

function assertDeadPaneRemediation(): void {
  const targets = [deadPaneTarget()];
  const first = remediateDeadPanes({ extensions: {}, targets, ...atMs(0) });
  assert(
    first.respawns.map((entry) => `${entry.paneId}:${entry.runtime}`).join('|') === 'wR:p2D:pi',
    'expected a dead pane to be respawned on the runtime the pair file declares'
  );
  assert(
    first.state.records[0].interrupted_step === 'implementation.execute' && first.state.records[0].attempts === 1,
    'expected the in-flight step to be pinned on the recovery record'
  );
  const withinRetry = remediateDeadPanes({
    extensions: writeDeadPaneRecoveryState({}, first.state),
    targets,
    ...atMs(DEAD_PANE_RESPAWN_RETRY_MS - 1)
  });
  assert(withinRetry.respawns.length === 0, 'expected the respawn retry window to suppress a duplicate launch');
  let ledger = first.state;
  for (let attempt = 1; attempt < DEAD_PANE_RESPAWN_CAP; attempt += 1) {
    ledger = remediateDeadPanes({
      extensions: writeDeadPaneRecoveryState({}, ledger),
      targets,
      ...atMs(DEAD_PANE_RESPAWN_RETRY_MS * (attempt + 1))
    }).state;
  }
  const capped = remediateDeadPanes({
    extensions: writeDeadPaneRecoveryState({}, ledger),
    targets,
    ...atMs(DEAD_PANE_RESPAWN_RETRY_MS * (DEAD_PANE_RESPAWN_CAP + 1))
  });
  assert(
    capped.respawns.length === 0 &&
      capped.blocks.length === 1 &&
      capped.blocks[0].reason === DEAD_PANE_BLOCK_REASON &&
      capped.blocks[0].interruptedStep === 'implementation.execute',
    'expected an unrecoverable pane to surface a named block naming the dispatch it interrupted'
  );
  const recovered = remediateDeadPanes({
    extensions: writeDeadPaneRecoveryState({}, capped.state),
    targets: [],
    ...atMs(DEAD_PANE_RESPAWN_RETRY_MS * (DEAD_PANE_RESPAWN_CAP + 2))
  });
  assert(
    recovered.state.records.length === 0 && recovered.blocks.length === 0,
    'expected a recovered pane to close its record so the owed step returns to ordinary reconciliation'
  );
  const roundTrip = parseDeadPaneRecoveryState(writeDeadPaneRecoveryState({}, capped.state));
  assert(
    roundTrip.records[0].pane_id === 'wR:p2D' && roundTrip.records[0].slot === 'b',
    'expected the dead-pane recovery ledger to round trip'
  );
}

// ---------------------------------------------------------------------------
// The poll host end to end: an absent driver relaunches, a dead pane respawns.
// ---------------------------------------------------------------------------

function absentDriverRespawnSetup(context: WatchdogSelfTestContext): {
  observationAt: (observedAt: string) => BoardObservation;
  previous: LivenessState;
  runHerdr: (args: readonly string[]) => string;
} {
  const base = context.quietObservation();
  const previousState = nextState(null, { ...base, observedAt: START });
  const previous = parseLivenessState(
    renderLivenessState({
      ...previousState,
      extensions: writeLaneReconcileState(previousState.extensions, stateWith('driver', { absent_since: START }))
    }),
    'respawn previous state'
  );
  const runHerdr = (args: readonly string[]): string => {
    if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
    if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
    throw new Error(`unexpected respawn poll command ${args.join(' ')}`);
  };
  return {
    observationAt: (observedAt: string): BoardObservation => ({ ...base, observedAt, targets: [deadPaneTarget()] }),
    previous,
    runHerdr
  };
}

function previousWithEscalatedEpisode(previous: LivenessState): LivenessState {
  return parseLivenessState(
    renderLivenessState({
      ...previous,
      extensions: writeIssueMasterEscalationState(previous.extensions, {
        protocol: ISSUE_MASTER_ESCALATION_PROTOCOL,
        episode: {
          first_unhealthy_at: START,
          last_kind: 'dead',
          last_reasons: ['fixture'],
          last_escalated_at: START
        }
      })
    }),
    'launch failure previous state'
  );
}

function assertLaunchWarning(
  warnings: readonly WatchdogWarningRecord[],
  boundary: 'herdr' | 'process',
  error: CommandExecutionError
): void {
  const warning = warnings.find(
    (record): record is WarningRecord => 'command' in record && 'boundary' in record && record.boundary === boundary
  );
  assert(warning !== undefined, `expected one ${boundary} warning`);
  assert(
    warning.command === error.request.command &&
      JSON.stringify(warning.args) === JSON.stringify(error.request.args) &&
      warning.cwd === error.request.cwd &&
      warning.timeoutMs === error.request.timeoutMs &&
      warning.status === error.status &&
      warning.stdout === error.stdout &&
      warning.stderr === error.stderr,
    `expected the ${boundary} warning to retain the command failure context`
  );
}

function observedFailureDependencies(
  fixture: ReturnType<WatchdogSelfTestContext['createPollFixture']>,
  dependencies: TransportDependencies,
  boundary: 'herdr' | 'process',
  events: string[]
): TransportDependencies {
  return {
    ...dependencies,
    deliverEscalation: () => {
      events.push('escalation');
      return { kind: 'delivered' };
    },
    warn: (record: WatchdogWarningRecord): void => {
      if ('command' in record && 'boundary' in record && record.boundary === boundary) events.push('warning');
      fixture.dependencies.warn(record);
    }
  };
}

async function assertLaunchFailureOutcome(request: {
  context: WatchdogSelfTestContext;
  fixture: ReturnType<WatchdogSelfTestContext['createPollFixture']>;
  dependencies: TransportDependencies;
  error: CommandExecutionError;
  boundary: 'herdr' | 'process';
  events: string[];
}): Promise<void> {
  const { context, fixture, dependencies, error, boundary, events } = request;
  let rejection: CommandExecutionError | null = null;
  try {
    await pollWatchdogOnce(context.scope, dependencies);
  } catch (caught) {
    if (!(caught instanceof CommandExecutionError))
      throw new Error(`expected a CommandExecutionError rejection, got ${String(caught)}`);
    events.push('rejection');
    rejection = caught;
  }
  assertLaunchWarning(fixture.warnings, boundary, error);
  assert(
    events.join('|') === 'warning|escalation|rejection',
    `expected warning, escalation, rejection order, got ${events}`
  );
  assert(rejection === error, 'expected the exact launch error instance to propagate');
}

async function assertDriverLaunchFailure(context: WatchdogSelfTestContext): Promise<void> {
  const setup = absentDriverRespawnSetup(context);
  const error = new CommandExecutionError(
    herdrRequest(context.root, ['watch', '--session-owner']),
    23,
    'driver stdout',
    'driver stderr',
    'driver launch failed',
    null
  );
  const events: string[] = [];
  let attempts = 0;
  const fixture = context.createPollFixture({
    previous: previousWithEscalatedEpisode(setup.previous),
    observe: (): BoardObservation => setup.observationAt('2026-08-01T00:05:00.000Z'),
    runHerdr: setup.runHerdr
  });
  const dependencies = observedFailureDependencies(
    fixture,
    {
      ...fixture.dependencies,
      spawnDriverHost: (): void => {
        attempts += 1;
        throw error;
      }
    },
    'herdr',
    events
  );
  await assertLaunchFailureOutcome({ context, fixture, dependencies, error, boundary: 'herdr', events });
  assert(attempts === 1, `expected one driver launch attempt, got ${attempts}`);
  assert(
    fixture.agentRespawns.join('|') === 'wR:p2D:pi',
    'expected agent remediation to continue after driver failure'
  );
}

async function assertAgentRespawnFailure(context: WatchdogSelfTestContext): Promise<void> {
  const setup = absentDriverRespawnSetup(context);
  const error = new CommandExecutionError(
    herdrRequest(context.root, ['agent', 'respawn', 'wR:p2D']),
    29,
    'agent stdout',
    'agent stderr',
    'agent respawn failed',
    null
  );
  const events: string[] = [];
  let attempts = 0;
  const fixture = context.createPollFixture({
    previous: previousWithEscalatedEpisode(setup.previous),
    observe: (): BoardObservation => setup.observationAt('2026-08-01T00:05:00.000Z'),
    runHerdr: setup.runHerdr
  });
  const dependencies = observedFailureDependencies(
    fixture,
    {
      ...fixture.dependencies,
      respawnAgentPane: (): void => {
        attempts += 1;
        throw error;
      }
    },
    'process',
    events
  );
  await assertLaunchFailureOutcome({ context, fixture, dependencies, error, boundary: 'process', events });
  assert(attempts === 1, `expected one agent respawn attempt, got ${attempts}`);
  assert(fixture.driverSpawns.join('|') === 'pane-im', 'expected driver remediation to continue after agent failure');
}

export async function assertAbsentDriverRespawn(context: WatchdogSelfTestContext): Promise<void> {
  const setup = absentDriverRespawnSetup(context);
  const fixture = context.createPollFixture({
    previous: setup.previous,
    observe: (): BoardObservation => setup.observationAt('2026-08-01T00:05:00.000Z'),
    runHerdr: setup.runHerdr
  });
  await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    fixture.driverSpawns.join('|') === 'pane-im',
    `expected one issue-master-pane driver spawn, got ${fixture.driverSpawns.join('|')}`
  );
  assert(
    fixture.agentRespawns.join('|') === 'wR:p2D:pi',
    `expected the dead pane's agent to be respawned, got ${fixture.agentRespawns.join('|')}`
  );
  const stamped = fixture.writes.at(-1);
  assert(
    stamped !== undefined &&
      parseLaneReconcileState(stamped.extensions).lanes.driver.last_launch_at === '2026-08-01T00:05:00.000Z',
    'expected the launch to stamp the persisted ledger'
  );
  assert(
    stamped !== undefined && parseDeadPaneRecoveryState(stamped.extensions).records.length === 1,
    'expected the dead-pane attempt to be recorded before the respawn runs'
  );
  const retry = context.createPollFixture({
    previous: stamped ?? null,
    observe: (): BoardObservation => setup.observationAt('2026-08-01T00:06:00.000Z'),
    runHerdr: setup.runHerdr
  });
  await pollWatchdogOnce(context.scope, retry.dependencies);
  assert(retry.driverSpawns.length === 0, 'expected the retry window to suppress a duplicate spawn');
  assert(retry.agentRespawns.length === 0, 'expected the retry window to suppress a duplicate agent respawn');
  await assertDriverLaunchFailure(context);
  await assertAgentRespawnFailure(context);
}

export async function runSupervisionSelfHealingSelfTests(): Promise<void> {
  assertLedgerCodec();
  assertNextLaneReconcileDeadlines();
  assertLaneRespawnTransitions();
  assertLaneLaunchExclusions();
  assertLockEvidenceMatrix();
  await assertContinuousHostGrace();
  await assertLaunchFailureAfterObservation();
  await assertActivationBringsUpBothLanes();
  await assertWatchdogGiveUpHealth();
  assertLaneLaunchRequests();
  assertDeadPaneRemediation();
}
