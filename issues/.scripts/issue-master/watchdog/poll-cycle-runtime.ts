#!/usr/bin/env bun

import { evaluateWatchdog, evaluateWatchdogState, type LivenessState } from '../../issue-master-liveness';
import { advanceSessionRotation, type HandoffBridgeState } from '../../issue-master-session-rotation';
import { deriveHealth } from '../liveness-policy';
import type { TransportDependencies, WatchdogScope } from './watchdog-contract';
import { createSerializedStateUpdater, defaultDependencies } from './watchdog-infrastructure';
import { pollLivenessOnce, rotationEffects, rotationSession } from './checkpoint-policy';
import { processCheckpointCandidates } from './checkpoint-consumer-api';
import { runEscalationOnce } from './escalation-api';
import { advanceLaneEpochOnAdoption, retireStaleLaneMonitors } from './monitor-epoch-policy';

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
function laneAdoption(request: {
  at: string;
  rotation: HandoffBridgeState['rotation'];
  session: { paneId: string; sessionId: string };
  workspaceId: string;
}): readonly LaneAdoption[] {
  const rotation = request.rotation;
  if (rotation.kind !== 'monitoring' || rotation.sessionId === null) return [];
  return rotation.sessionId === request.session.sessionId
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

export async function pollWatchdogOnce(
  scope: WatchdogScope,
  dependencies: TransportDependencies = defaultDependencies()
): Promise<LivenessState> {
  const previous = dependencies.readState(scope);
  const config = dependencies.rotationConfig(scope);
  const observation = dependencies.observe(scope, previous);
  const nowMs = Date.parse(observation.observedAt);
  const evaluation = evaluateWatchdog(previous, observation, nowMs);
  const updatedLanes = { ...(evaluation.nextState.lanes ?? {}) };
  const rotationBlockedWakeWorkspaces = new Set<string>();
  const adoptions: LaneAdoption[] = [];
  for (const [workspaceId, lane] of Object.entries(updatedLanes).sort(([left], [right]) => left.localeCompare(right))) {
    const session = rotationSession({ lane, workspaceId });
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
    const reasons =
      metric === null ? [...lane.degradedReasons, 'degraded:context-sidecar-missing'] : lane.degradedReasons;
    if (rotation.blocksLivenessWake) rotationBlockedWakeWorkspaces.add(workspaceId);
    adoptions.push(
      ...laneAdoption({ at: observation.observedAt, rotation: rotation.bridge.rotation, session, workspaceId })
    );
    updatedLanes[workspaceId] = {
      ...lane,
      rotation: rotation.bridge.rotation,
      degradedReasons: [...new Set(reasons)].sort(),
      health: reasons.length === 0 ? lane.health : { kind: 'degraded', reasons: [...new Set(reasons)].sort() }
    };
  }
  // Retirement reconciles against the board observation taken before this cycle's rotation,
  // so the adoptions apply last: otherwise the pre-rotation session id would be reconciled
  // back over the successor and spend an epoch doing it.
  const rotatedState = adoptions.reduce(
    advanceLaneEpochOnAdoption,
    retireStaleLaneMonitors({
      ...evaluation.nextState,
      health: deriveHealth(updatedLanes, observation.driver, observation.targets),
      lanes: updatedLanes
    })
  );
  const rotatedEvaluation = evaluateWatchdogState(previous, rotatedState, nowMs, rotationBlockedWakeWorkspaces);
  const updater = createSerializedStateUpdater(scope, dependencies, rotatedState);
  const checkpointState = await processCheckpointCandidates({
    scope,
    dependencies,
    fallbackState: rotatedState,
    host: dependencies.checkpointHost,
    updater
  });
  // Checkpoint processing owns only the extensions namespace; adopting its full state
  // would resurrect the previously persisted board observation and freeze observedAt.
  const primaryState = await pollLivenessOnce(
    {
      scope,
      evaluation: { ...rotatedEvaluation, nextState: { ...rotatedState, extensions: checkpointState.extensions } },
      updater
    },
    dependencies
  );
  return await runEscalationOnce({ scope, primaryState, updater }, dependencies);
}
