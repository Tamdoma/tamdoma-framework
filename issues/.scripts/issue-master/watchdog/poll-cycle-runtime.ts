#!/usr/bin/env bun

import { evaluateWatchdog, evaluateWatchdogState, type LivenessState } from '../../issue-master-liveness';
import { advanceSessionRotation, type HandoffBridgeState } from '../../issue-master-session-rotation';
import { deriveHealth } from '../liveness-policy';
import type { TransportDependencies, WatchdogScope } from './watchdog-contract';
import { createSerializedStateUpdater, defaultDependencies } from './watchdog-infrastructure';
import { pollLivenessOnce, rotationEffects, rotationSession } from './checkpoint-policy';
import { processCheckpointCandidates } from './checkpoint-consumer-api';
import { runEscalationOnce } from './escalation-api';

function rotationBridge(rotation: HandoffBridgeState['rotation']): HandoffBridgeState {
  return { rotation };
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
    updatedLanes[workspaceId] = {
      ...lane,
      rotation: rotation.bridge.rotation,
      degradedReasons: [...new Set(reasons)].sort(),
      health: reasons.length === 0 ? lane.health : { kind: 'degraded', reasons: [...new Set(reasons)].sort() }
    };
  }
  const rotatedState = {
    ...evaluation.nextState,
    health: deriveHealth(updatedLanes, observation.driver, observation.targets),
    lanes: updatedLanes
  };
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
