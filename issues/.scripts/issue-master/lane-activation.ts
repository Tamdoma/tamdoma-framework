#!/usr/bin/env bun

import * as os from 'node:os';
import * as path from 'node:path';
import {
  BoundaryParseError as PairBoundaryParseError,
  parseLockOwner,
  resolveSessionLockEvidence,
  type SessionLockEvidence
} from '../pair-orchestrator';
import { launchLane, laneLaunchRequest } from './lane-launch';
import {
  LANE_ABSENCE_GRACE_MS,
  driverLanePresenceFromLockEvidence,
  lanePresenceFromLockEvidence,
  nextLaneReconcileDeadline,
  reconcileSupervisionLanes,
  SUPERVISION_LANES,
  writeLaneReconcileState,
  type LaneBlock,
  type LaneReconcileDecision,
  type LaneReconcileState,
  type SupervisionLane
} from './lane-reconciliation';
import { nextState } from './liveness-policy';
import { updatePersistedLivenessStateWithResult } from './liveness-persistence';
import type { JsonValue, LivenessState } from './liveness-model';

interface LaneObservationDependencies {
  readonly extensions: () => Readonly<Record<string, JsonValue>>;
  readonly lockEvidence: (lane: SupervisionLane) => SessionLockEvidence;
  readonly now: () => string;
  readonly nowMs: () => number;
}

function reconcileSupervisionLaneDecision(
  request: { controlRoot: string; graceMs: number },
  dependencies: LaneObservationDependencies
): LaneReconcileDecision {
  const extensions = dependencies.extensions();
  return reconcileSupervisionLanes({
    extensions,
    graceMs: request.graceMs,
    now: dependencies.now(),
    nowMs: dependencies.nowMs(),
    observations: SUPERVISION_LANES.map((lane) => ({
      lane,
      presence:
        lane === 'driver'
          ? driverLanePresenceFromLockEvidence(dependencies.lockEvidence(lane), request.controlRoot)
          : lanePresenceFromLockEvidence(dependencies.lockEvidence(lane), request.controlRoot),
      ready: true
    }))
  });
}

export function watchdogLockEvidence(request: {
  ownerPath: string;
  processStartedAt: (pid: number) => string | undefined;
  readOwner: (ownerPath: string) => string | null;
}): SessionLockEvidence {
  const raw = request.readOwner(request.ownerPath);
  if (raw === null) return { kind: 'absent' };
  try {
    const owner = parseLockOwner(raw, request.ownerPath);
    if (owner.execRoot === null) return { kind: 'legacy' };
    return request.processStartedAt(owner.pid) === owner.startedAt ? { kind: 'live', owner } : { kind: 'stale', owner };
  } catch (error) {
    if (error instanceof PairBoundaryParseError) return { kind: 'unreadable' };
    throw error;
  }
}

export function laneActivationEnvironment(
  env: NodeJS.ProcessEnv
): { paneId: string; socketPath: string | null; workspaceId: string } | null {
  const workspaceId = (env.HERDR_WORKSPACE_ID ?? '').trim();
  const paneId = (env.HERDR_PANE_ID ?? '').trim();
  if (workspaceId.length === 0 || paneId.length === 0) return null;
  const socketPath = (env.HERDR_SOCKET_PATH ?? '').trim();
  return { paneId, socketPath: socketPath.length === 0 ? null : socketPath, workspaceId };
}

function activationFallbackState(observedAt: string): LivenessState {
  return nextState(null, {
    observedAt,
    currentObservationExtensions: {},
    targets: [],
    lanes: {},
    driver: {
      kind: 'degraded',
      coverage: [],
      outcomes: [],
      cursor: null,
      pid: null,
      reason: 'activation-lane-reconcile',
      runId: null
    },
    health: { kind: 'degraded', reasons: ['activation-lane-reconcile'] }
  });
}

function promoteWatchdogGiveUpHealth(state: LivenessState, blocks: readonly LaneBlock[]): LivenessState {
  const block = blocks.find(({ lane }) => lane === 'watchdog');
  return block === undefined
    ? state
    : {
        ...state,
        health:
          state.health.kind === 'ambiguous'
            ? state.health
            : { kind: 'dead', reasons: [...new Set([...state.health.reasons, block.reason])].sort() }
      };
}

function nextPersistedActivationState(request: {
  blocks: readonly LaneBlock[];
  current: LivenessState | null;
  observedAt: string;
  state: LaneReconcileState;
}): LivenessState {
  const base = request.current ?? activationFallbackState(request.observedAt);
  return promoteWatchdogGiveUpHealth(
    { ...base, extensions: writeLaneReconcileState(base.extensions, request.state) },
    request.blocks
  );
}

function driverLockEvidence(request: {
  processStartedAt: (pid: number) => string | undefined;
  readOwner: (ownerPath: string) => string | null;
  socketPath: string | null;
  workspaceId: string;
}): SessionLockEvidence {
  // No socket path is observer misconfiguration, not an empty lane: `unreadable` withholds the
  // launch exactly as the watchdog's `socket-path-missing` degradation does.
  if (request.socketPath === null) return { kind: 'unreadable' };
  return resolveSessionLockEvidence({
    socketPath: request.socketPath,
    temporaryDirectory: os.tmpdir(),
    workspaceId: request.workspaceId,
    readOwner: request.readOwner,
    processStartedAt: request.processStartedAt
  });
}

function hostLockEvidence(request: {
  controlRoot: string;
  issueMasterWorkspaceDirectory: (controlRoot: string, workspaceId: string) => string;
  processStartedAt: (pid: number) => string | undefined;
  readOwner: (ownerPath: string) => string | null;
  socketPath: string | null;
  workspaceId: string;
}): (lane: SupervisionLane) => SessionLockEvidence {
  return (lane: SupervisionLane): SessionLockEvidence =>
    lane === 'driver'
      ? driverLockEvidence({
          processStartedAt: request.processStartedAt,
          readOwner: request.readOwner,
          socketPath: request.socketPath,
          workspaceId: request.workspaceId
        })
      : watchdogLockEvidence({
          ownerPath: path.join(
            request.issueMasterWorkspaceDirectory(request.controlRoot, request.workspaceId),
            'watchdog.lock',
            'owner.json'
          ),
          processStartedAt: request.processStartedAt,
          readOwner: request.readOwner
        });
}

interface LaneHostOverrides {
  readonly launch?: (lane: SupervisionLane) => void;
  readonly lockEvidence?: (lane: SupervisionLane) => SessionLockEvidence;
  readonly now?: () => string;
  readonly persist?: typeof updatePersistedLivenessStateWithResult;
  readonly warn?: (record: Readonly<Record<string, string>>) => void;
}

export async function reconcileLanesForHost(
  request: {
    controlRoot: string;
    graceMs: number;
    paneId: string;
    socketPath: string | null;
    workspaceId: string;
  },
  overrides: LaneHostOverrides = {}
): Promise<{ decision: LaneReconcileDecision; nextDeadlineMs: number | null }> {
  const { pauseFlagPath } = await import('../lifecycle/repository-discovery');
  const { processStartedAt, readLockOwnerFile } = await import('./liveness-boundaries');
  const { issueMasterWorkspaceDirectory } = await import('./liveness-persistence');
  const { runHerdr } = await import('./watchdog/watchdog-contract');
  const observedAt = overrides.now?.() ?? new Date().toISOString();
  const lockEvidence =
    overrides.lockEvidence ??
    hostLockEvidence({
      controlRoot: request.controlRoot,
      issueMasterWorkspaceDirectory,
      processStartedAt,
      readOwner: readLockOwnerFile,
      socketPath: request.socketPath,
      workspaceId: request.workspaceId
    });
  const observedEvidence = {
    driver: lockEvidence('driver'),
    watchdog: lockEvidence('watchdog')
  } as const;
  const persist = overrides.persist ?? updatePersistedLivenessStateWithResult;
  const warn = overrides.warn ?? ((record): void => console.warn(JSON.stringify(record)));
  const launch =
    overrides.launch ??
    ((lane: SupervisionLane): void => {
      const pauseFilePath = pauseFlagPath(
        runHerdr(request.controlRoot, ['plugin', 'config-dir', 'tamdoma-issue-lifecycle']).trim(),
        request.controlRoot
      );
      launchLane(
        laneLaunchRequest({ controlRoot: request.controlRoot, lane, pauseFilePath }),
        { paneId: request.paneId, workspaceId: request.workspaceId },
        (record): void => console.warn(JSON.stringify(record))
      );
    });
  const reconciled = persist(request.controlRoot, request.workspaceId, (current) => {
    const decision = reconcileSupervisionLaneDecision(
      { controlRoot: request.controlRoot, graceMs: request.graceMs },
      {
        extensions: (): Readonly<Record<string, JsonValue>> => current?.extensions ?? {},
        lockEvidence: (lane: SupervisionLane): SessionLockEvidence => observedEvidence[lane],
        now: (): string => observedAt,
        nowMs: (): number => Date.parse(observedAt)
      }
    );
    return {
      result: decision,
      state: nextPersistedActivationState({
        blocks: decision.blocks,
        current,
        observedAt,
        state: decision.state
      })
    };
  });
  const decision = reconciled.result;
  decision.blocks.forEach((block) => warn({ boundary: 'supervision-lane', lane: block.lane, reason: block.reason }));
  decision.launches.forEach((lane) => launch(lane));
  return {
    decision,
    nextDeadlineMs: nextLaneReconcileDeadline(decision.state, request.graceMs, Date.parse(observedAt))
  };
}

export async function runLaneReconcileCli(argv: readonly string[]): Promise<number> {
  if (argv.length > 1 || (argv.length === 1 && argv[0] !== '--continuous')) {
    console.error('Usage: issue-master-liveness.ts reconcile-lanes [--continuous]');
    return 1;
  }
  const graceMs = argv.length === 1 ? LANE_ABSENCE_GRACE_MS : 0;
  const environment = laneActivationEnvironment(process.env);
  if (environment === null) {
    console.error('reconcile-lanes requires HERDR_WORKSPACE_ID and HERDR_PANE_ID; run it from inside a Herdr pane');
    return 1;
  }
  const { readConfig, resolveControlRoot } = await import('../lifecycle');
  const execRoot = process.cwd();
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const { decision, nextDeadlineMs } = await reconcileLanesForHost({
    controlRoot,
    graceMs,
    paneId: environment.paneId,
    socketPath: environment.socketPath,
    workspaceId: environment.workspaceId
  });
  console.log(
    `Supervision lanes: launched ${decision.launches.length === 0 ? 'none' : decision.launches.join(', ')}\n` +
      `Supervision lanes: next-deadline-at ${nextDeadlineMs === null ? 'none' : new Date(nextDeadlineMs).toISOString()}`
  );
  return 0;
}
