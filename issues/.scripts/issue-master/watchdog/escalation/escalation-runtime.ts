#!/usr/bin/env bun

import {
  evaluateEscalation,
  parseIssueMasterEscalationState,
  writeIssueMasterEscalationState,
  type EscalationEvaluation,
  type EscalationState,
  type LivenessState
} from '../../../issue-master-liveness';
import type { SerializedStateUpdater, TransportDependencies, WatchdogScope } from '../watchdog-contract';
import type { HeldGatesRead } from './escalation-model';
import { escalationPayload } from './escalation-payload';
import { escalationWarning } from './escalation-delivery';

export function applyEscalationState(state: LivenessState, escalationState: EscalationState): LivenessState {
  return { ...state, extensions: writeIssueMasterEscalationState(state.extensions, escalationState) };
}

function readHeldGates(scope: WatchdogScope, dependencies: TransportDependencies): HeldGatesRead {
  try {
    return { kind: 'available', gates: dependencies.readHeldOperatorGates(scope) };
  } catch (error) {
    dependencies.warnEscalation({
      boundary: 'escalation',
      kind: 'gates-unavailable',
      reason: error instanceof Error ? error.message : String(error)
    });
    return { kind: 'unavailable' };
  }
}

function sameEscalationEpisode(left: EscalationState['episode'], right: EscalationState['episode']): boolean {
  if (left === null || right === null) return left === right;
  return (
    left.first_unhealthy_at === right.first_unhealthy_at &&
    left.last_kind === right.last_kind &&
    left.last_escalated_at === right.last_escalated_at &&
    left.last_reasons.length === right.last_reasons.length &&
    left.last_reasons.every((reason, index) => reason === right.last_reasons[index])
  );
}

export async function runEscalationOnce(
  request: { scope: WatchdogScope; primaryState: LivenessState; updater: SerializedStateUpdater },
  dependencies: TransportDependencies
): Promise<LivenessState> {
  const { scope, primaryState, updater } = request;
  const knobs = dependencies.escalationConfig(scope);
  const escalationState = parseIssueMasterEscalationState(primaryState.extensions);
  const evaluation: EscalationEvaluation = evaluateEscalation({
    escalationState,
    health: primaryState.health,
    holdMs: knobs.holdMs,
    nowMs: dependencies.nowMs(),
    repeatMs: knobs.repeatMs
  });
  const observedState = sameEscalationEpisode(escalationState.episode, evaluation.observedState.episode)
    ? primaryState
    : await updater.mutate((current) => applyEscalationState(current, evaluation.observedState));
  if (evaluation.action === 'none') return observedState;
  const payload = escalationPayload({
    action: evaluation.action,
    facts: evaluation.payloadFacts,
    gates: readHeldGates(scope, dependencies),
    repeatMs: knobs.repeatMs
  });
  const result = dependencies.deliverEscalation({
    action: evaluation.action,
    controlRoot: scope.controlRoot,
    payload
  });
  if (result.kind !== 'delivered') {
    dependencies.warnEscalation(escalationWarning(evaluation.action, result));
    return observedState;
  }
  return await updater.mutate((current) => applyEscalationState(current, evaluation.deliveredState));
}
