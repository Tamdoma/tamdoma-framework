#!/usr/bin/env bun

import { evaluateWatchdog, evaluateWatchdogState, type LivenessState } from '../../issue-master-liveness';
import { advanceSessionRotation, type HandoffBridgeState } from '../../issue-master-session-rotation';
import { deriveLaneHealth } from '../liveness-ownership';
import { deriveHealth } from '../liveness-policy';
import { remediateDeadPanes, writeDeadPaneRecoveryState, type DeadPaneRemediation } from '../dead-pane-remediation';
import {
  LANE_ABSENCE_GRACE_MS,
  lanePresenceFromDriverObservation,
  reconcileSupervisionLanes,
  writeLaneReconcileState,
  type LaneBlock,
  type LaneReconcileDecision
} from '../lane-reconciliation';
import type { TransportDependencies, WatchdogScope } from './watchdog-contract';
import { CommandExecutionError } from './watchdog-contract';
import { createSerializedStateUpdater, defaultDependencies } from './watchdog-infrastructure';
import { pollLivenessOnce, rotationEffects, rotationSession } from './checkpoint-policy';
import { processCheckpointCandidates } from './checkpoint-consumer-api';
import { runEscalationOnce } from './escalation-api';
import { advanceLaneEpochOnAdoption, isWakeStarved, retireStaleLaneMonitors } from './monitor-epoch-policy';

interface LaneAdoption {
  at: string;
  paneId: string;
  sessionId: string;
  workspaceId: string;
}

function rotationBridge(rotation: HandoffBridgeState['rotation']): HandoffBridgeState {
  return { rotation };
}

// A rotation that ends back in 'monitoring' on a session other than the one it started from
// has adopted a successor; that is the boundary the lane's monitor epoch advances on.
export function laneAdoption(request: {
  at: string;
  previousRotation: HandoffBridgeState['rotation'];
  rotation: HandoffBridgeState['rotation'];
  session: { paneId: string; sessionId: string };
  workspaceId: string;
}): readonly LaneAdoption[] {
  const rotation = request.rotation;
  if (rotation.kind !== 'monitoring' || rotation.sessionId === null) return [];
  return request.previousRotation.kind === 'monitoring' && request.previousRotation.sessionId === rotation.sessionId
    ? []
    : [
        {
          at: request.at,
          paneId: request.session.paneId,
          sessionId: rotation.sessionId,
          workspaceId: request.workspaceId
        }
      ];
}

function withWakeStarvedHealth(
  state: LivenessState,
  lane: LivenessState['lanes'][string]
): LivenessState['lanes'][string] {
  if (!isWakeStarved(state, lane)) return lane;
  const reasons = [...new Set([...lane.degradedReasons, 'degraded:wake-starved'])].sort();
  return { ...lane, degradedReasons: reasons, health: deriveLaneHealth(lane.issueMaster, lane.identity, reasons) };
}

export interface WatchdogPollCycleResult {
  readonly state: LivenessState;
  readonly blockedWorkspaceIds: ReadonlySet<string>;
}

async function rotateObservedLanes(request: {
  scope: WatchdogScope;
  dependencies: TransportDependencies;
  previous: LivenessState | null;
  observation: ReturnType<TransportDependencies['observe']>;
}): Promise<{
  blockedWorkspaceIds: ReadonlySet<string>;
  nowMs: number;
  rotatedState: LivenessState;
}> {
  const { scope, dependencies, previous, observation } = request;
  const config = dependencies.rotationConfig(scope);
  const nowMs = Date.parse(observation.observedAt);
  const evaluation = evaluateWatchdog(previous, observation, nowMs);
  const updatedLanes = { ...(evaluation.nextState.lanes ?? {}) };
  const blockedWorkspaceIds = new Set<string>();
  const adoptions: LaneAdoption[] = [];
  for (const [workspaceId, lane] of Object.entries(updatedLanes).sort(([left], [right]) => left.localeCompare(right))) {
    const currentLane = withWakeStarvedHealth(evaluation.nextState, lane);
    updatedLanes[workspaceId] = currentLane;
    const session = rotationSession({ lane: currentLane, workspaceId });
    if (session === null) continue;
    const metric = dependencies.readContextSidecar(session.sessionId);
    const rotation = await advanceSessionRotation(
      {
        bridge: rotationBridge(lane.rotation),
        clearCommand: config.clearCommand,
        metric,
        session,
        threshold: config.threshold
      },
      { ...rotationEffects(scope, dependencies), writeBridge: (): void => {} }
    );
    const reasons = [...currentLane.degradedReasons, ...(metric === null ? ['degraded:context-sidecar-missing'] : [])];
    if (rotation.blocksLivenessWake) blockedWorkspaceIds.add(workspaceId);
    adoptions.push(
      ...laneAdoption({
        at: observation.observedAt,
        previousRotation: currentLane.rotation,
        rotation: rotation.bridge.rotation,
        session,
        workspaceId
      })
    );
    updatedLanes[workspaceId] = {
      ...currentLane,
      rotation: rotation.bridge.rotation,
      degradedReasons: [...new Set(reasons)].sort(),
      health: reasons.length === 0 ? lane.health : { kind: 'degraded', reasons: [...new Set(reasons)].sort() }
    };
  }
  const rotatedState = adoptions.reduce(
    advanceLaneEpochOnAdoption,
    retireStaleLaneMonitors({
      ...evaluation.nextState,
      health: deriveHealth({
        additionalReasons: observation.health.reasons,
        driver: observation.driver,
        lanes: updatedLanes,
        targets: observation.targets
      }),
      lanes: updatedLanes
    })
  );
  return { blockedWorkspaceIds, nowMs, rotatedState };
}

// The ownerless-lane duty: a lane proven absent past the grace window is relaunched by the
// watchdog itself, so a quiet workspace regains its owners without pane activity. The ledger
// is an observation-owned extension, so it rides the cycle's ordinary state persistence through
// every quiet, deferred, and delivered path.
function supervisionLanePaneId(lanes: LivenessState['lanes'], workspaceId: string): string | null {
  const lane = lanes[workspaceId];
  return lane !== undefined && lane.identity.kind === 'selected' && lane.issueMaster.selection === 'matched'
    ? lane.issueMaster.paneId
    : null;
}

function promoteDriverGiveUpHealth(state: LivenessState, blocks: readonly LaneBlock[]): LivenessState {
  const block = blocks.find(({ lane }) => lane === 'driver');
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

function launchReconciledLanes(
  scope: WatchdogScope,
  dependencies: TransportDependencies,
  decision: LaneReconcileDecision,
  paneId: string | null
): CommandExecutionError | null {
  decision.blocks
    .filter((block) => block.lane !== 'driver')
    .forEach((block) =>
      dependencies.warn({
        boundary: 'supervision-lane',
        lane: block.lane,
        workspaceId: scope.workspaceId,
        reason: block.reason
      })
    );
  if (!decision.launches.includes('driver') || paneId === null) return null;
  try {
    dependencies.spawnDriverHost(scope, { paneId });
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    dependencies.warn({
      boundary: 'herdr',
      command: error.request.command,
      args: error.request.args,
      cwd: error.request.cwd,
      timeoutMs: error.request.timeoutMs,
      status: error.status,
      stdout: error.stdout,
      stderr: error.stderr
    });
    return error;
  }
  return null;
}

// A dead agent pane is remediated after the state write, for the same reason the lane launch is:
// the ledger that bounds the attempt must be durable before the attempt runs, so a crash between
// the two costs one refused launch rather than an unbounded retry.
function remediateDeadPanesForScope(
  scope: WatchdogScope,
  dependencies: TransportDependencies,
  remediation: DeadPaneRemediation
): CommandExecutionError | null {
  let firstError: CommandExecutionError | null = null;
  remediation.blocks.forEach((block) =>
    dependencies.warn({
      boundary: 'dead-pane',
      workspaceId: scope.workspaceId,
      targetKey: block.targetKey,
      interruptedStep: block.interruptedStep,
      reason: block.reason
    })
  );
  for (const respawn of remediation.respawns) {
    try {
      dependencies.respawnAgentPane(scope, { paneId: respawn.paneId, runtime: respawn.runtime });
    } catch (error) {
      if (!(error instanceof CommandExecutionError)) throw error;
      dependencies.warn({
        boundary: 'process',
        command: error.request.command,
        args: error.request.args,
        cwd: error.request.cwd,
        timeoutMs: error.request.timeoutMs,
        status: error.status,
        stdout: error.stdout,
        stderr: error.stderr
      });
      if (firstError === null) firstError = error;
    }
  }
  return firstError;
}

export async function pollWatchdogCycle(
  scope: WatchdogScope,
  dependencies: TransportDependencies = defaultDependencies()
): Promise<WatchdogPollCycleResult> {
  const previous = dependencies.readState(scope);
  const observation = dependencies.observe(scope, previous);
  const rotation = await rotateObservedLanes({ scope, dependencies, previous, observation });
  const rotatedEvaluation = evaluateWatchdogState(
    previous,
    rotation.rotatedState,
    rotation.nowMs,
    rotation.blockedWorkspaceIds
  );
  const updater = createSerializedStateUpdater(scope, dependencies, rotation.rotatedState);
  const checkpointState = await processCheckpointCandidates({
    scope,
    dependencies,
    fallbackState: rotation.rotatedState,
    host: dependencies.checkpointHost,
    updater
  });
  // Checkpoint processing owns only the extensions namespace; adopting its full state
  // would resurrect the previously persisted board observation and freeze observedAt.
  const lanePaneId = supervisionLanePaneId(rotation.rotatedState.lanes, scope.workspaceId);
  const reconciliation = reconcileSupervisionLanes({
    extensions: previous?.extensions ?? {},
    graceMs: LANE_ABSENCE_GRACE_MS,
    now: observation.observedAt,
    nowMs: rotation.nowMs,
    observations: [
      {
        lane: 'driver',
        presence: lanePresenceFromDriverObservation(observation.driver.kind),
        ready: lanePaneId !== null
      },
      // This cycle is the watchdog lane running: a process cannot observe its own absence, so its
      // own liveness is the proof, and issue-master activation is the host that reconciles it.
      { lane: 'watchdog', presence: { kind: 'live' }, ready: true }
    ]
  });
  const deadPanes = remediateDeadPanes({
    extensions: previous?.extensions ?? {},
    now: observation.observedAt,
    nowMs: rotation.nowMs,
    targets: observation.targets
  });
  const primaryState = await pollLivenessOnce(
    {
      scope,
      evaluation: {
        ...rotatedEvaluation,
        nextState: promoteDriverGiveUpHealth(
          {
            ...rotation.rotatedState,
            extensions: writeDeadPaneRecoveryState(
              writeLaneReconcileState(checkpointState.extensions, reconciliation.state),
              deadPanes.state
            )
          },
          reconciliation.blocks
        )
      },
      updater
    },
    dependencies
  );
  let launchError = launchReconciledLanes(scope, dependencies, reconciliation, lanePaneId);
  const remediationError = remediateDeadPanesForScope(scope, dependencies, deadPanes);
  if (launchError === null) launchError = remediationError;
  const escalated = await runEscalationOnce({ scope, primaryState, updater }, dependencies);
  if (launchError !== null) throw launchError;
  return {
    state: escalated,
    blockedWorkspaceIds: rotation.blockedWorkspaceIds
  };
}

export async function pollWatchdogOnce(
  scope: WatchdogScope,
  dependencies: TransportDependencies = defaultDependencies()
): Promise<LivenessState> {
  return (await pollWatchdogCycle(scope, dependencies)).state;
}
