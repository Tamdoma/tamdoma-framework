import {
  type AdvanceRotationRequest,
  type AdvanceRotationResult,
  type HandoffBridgeState,
  type RotationEffects,
  type RotationSession
} from './session-rotation-codec';
import { highestRootHandoff } from './session-rotation-git-policy';
import { renderSurfaceHold, resumePrompt, sessionSettled, warnRotationHold } from './session-rotation-policy-support';

// Whether the replacement was actually taken over. Callers arriving from `monitoring` cannot read
// this off the returned bridge the way the `failed` path can — from monitoring both the holds and
// the adoption report kind 'monitoring' — and a caller that guessed wrong would drop the operator's
// clear evidence on a hold and strand the successor for good.
export interface ReplacementResumeResult extends AdvanceRotationResult {
  adopted: boolean;
}

// A rotation that failed because the operator cleared the pane mid-flight leaves a fresh
// replacement session sitting idle with no resume prompt; silently adopting it strands the
// successor until the operator types the resume invocation manually. A settled replacement
// with an empty composer therefore receives the same resume prompt the automatic clear
// path delivers; an unsettled one holds the failed latch — background tasks keep panes
// 'working', so a running status alone never proves the replacement resumed.
export async function resumeReplacementSession(
  request: AdvanceRotationRequest,
  session: RotationSession,
  effects: RotationEffects
): Promise<ReplacementResumeResult> {
  const monitoring: HandoffBridgeState = {
    ...request.bridge,
    rotation: { kind: 'monitoring', sessionId: session.sessionId, heldEvaluations: 0 }
  };
  const latestHandoff = highestRootHandoff(effects.listRootFiles());
  if (latestHandoff === null) {
    effects.writeBridge(monitoring);
    return { adopted: true, bridge: monitoring, blocksLivenessWake: false };
  }
  if (!sessionSettled(session)) {
    warnRotationHold(
      { session, rotationState: 'failed', reason: `replacement resume held: session unsettled (${session.status})` },
      effects
    );
    return { adopted: false, bridge: request.bridge, blocksLivenessWake: true };
  }
  const surface = effects.readSurface(session.paneId);
  if (surface.kind !== 'empty-input') {
    warnRotationHold(
      { session, rotationState: 'failed', reason: `replacement resume held: surface ${renderSurfaceHold(surface)}` },
      effects
    );
    return { adopted: false, bridge: request.bridge, blocksLivenessWake: true };
  }
  const delivery = await effects.deliverPrompt(session, resumePrompt(latestHandoff.name));
  if (delivery.kind === 'failed-delivery') {
    warnRotationHold(
      { session, rotationState: 'failed', reason: `replacement resume delivery failed: ${JSON.stringify(delivery)}` },
      effects
    );
    return { adopted: false, bridge: request.bridge, blocksLivenessWake: true };
  }
  effects.writeBridge(monitoring);
  return { adopted: true, bridge: monitoring, blocksLivenessWake: true };
}

// An operator clear produces a replacement session the monitoring latch has no way to recognise:
// the metric it watches resets with the session, so a cleared pane reads as healthy and idle
// forever. The SessionStart hook recorded the clear as it happened, and that marker is the same
// proof of a replacement that the `failed` path gets from sourceSessionId. It routes to the same
// resume delivery, which keeps its own guards: an unsettled session or an occupied composer holds
// rather than types over the operator.
export async function resumeOperatorClearedSession(
  request: AdvanceRotationRequest,
  session: RotationSession,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const resumed = await resumeReplacementSession(request, session, effects);
  // The marker is consumed only once the resume actually landed. Dropping it on a hold would
  // strand the successor exactly as before, because the hold exists to retry on the next pass.
  if (resumed.adopted) effects.consumeOperatorClear();
  return resumed;
}
