import {
  type AdvanceRotationRequest,
  type AdvanceRotationResult,
  type HandoffBridgeState,
  type RotationEffects,
  type RotationSession
} from './session-rotation-codec';
import { highestRootHandoff } from './session-rotation-git-policy';
import {
  handoffStageEscalated,
  renderSurfaceHold,
  resumePrompt,
  sessionSettled,
  warnRotationHold
} from './session-rotation-policy-support';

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
  // An issue-master hosts its watchdog inside its own pane, so its agent_status is permanently
  // 'working': `sessionSettled` is never true for it, and `classifyPromptSurface` maps every
  // non-idle status to `non-input`, so the empty-composer gate below is unreachable too. Both
  // settle gates are therefore shut by construction for the exact panes this path exists to
  // rescue, and an uncounted hold made that permanent. Only `monitoring` carries a settle budget,
  // so only it can escalate; the `failed` latch keeps its existing hold-and-retry posture, and its
  // shape deliberately gains no counter field — writing one onto a non-monitoring rotation is the
  // boundary error that wedged a watchdog for twenty-two hours.
  const rotation = request.bridge.rotation;
  const escalated = rotation.kind === 'monitoring' && handoffStageEscalated(rotation);
  if (!sessionSettled(session) && !escalated)
    return holdReplacementResume(
      { request, session, reason: `replacement resume held: session unsettled (${session.status})` },
      effects
    );
  const surface = effects.readSurface(session.paneId);
  // Typed input the operator is still composing is never overwritten, at any escalation. Every
  // other surface delivers once escalated and queues to the next turn boundary, which is the same
  // posture `stageDeliveryHold` already takes for the clear and handoff stages.
  if (surface.kind === 'occupied-input' || (surface.kind !== 'empty-input' && !escalated))
    return holdReplacementResume(
      { request, session, reason: `replacement resume held: surface ${renderSurfaceHold(surface)}` },
      effects
    );
  const delivery = await effects.deliverPrompt(session, resumePrompt(latestHandoff.name));
  if (delivery.kind === 'failed-delivery')
    return holdReplacementResume(
      { request, session, reason: `replacement resume delivery failed: ${JSON.stringify(delivery)}` },
      effects
    );
  effects.writeBridge(monitoring);
  return { adopted: true, bridge: monitoring, blocksLivenessWake: true };
}

// A monitoring hold must advance the settle budget it is waiting on, or the escalation that exists
// to break it is never reached: this hold returned the bridge unchanged, so `heldEvaluations` stayed
// at its initial value forever and no amount of waiting could escalate. A monitoring hold also stops
// silencing liveness wakes — a rotation that cannot complete must not also make the pane deaf, which
// is how one held resume took every issue-master off the board. The `failed` latch is unchanged.
function holdReplacementResume(
  request: { reason: string; request: AdvanceRotationRequest; session: RotationSession },
  effects: RotationEffects
): ReplacementResumeResult {
  const rotation = request.request.bridge.rotation;
  warnRotationHold({ session: request.session, rotationState: rotation.kind, reason: request.reason }, effects);
  if (rotation.kind !== 'monitoring')
    return { adopted: false, bridge: request.request.bridge, blocksLivenessWake: true };
  const bridge: HandoffBridgeState = {
    ...request.request.bridge,
    rotation: { ...rotation, heldEvaluations: rotation.heldEvaluations + 1 }
  };
  effects.writeBridge(bridge);
  return { adopted: false, bridge, blocksLivenessWake: false };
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
