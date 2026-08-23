import {
  HANDOFF_DEADLINE_MS,
  type AdvanceRotationRequest,
  type AdvanceRotationResult,
  type ContextMetric,
  type HandoffBridgeState,
  type RotationEffects,
  type RotationSession,
  type RotationState
} from './session-rotation-codec';
import { evaluateGitEvidence, expectedSuccessorPath, highestRootHandoff } from './session-rotation-git-policy';
import {
  adoptSelfResumedReplacement,
  failInitialRotation,
  failRotation,
  handoffPrompt,
  handoffStageEscalated,
  holdHandoffStage,
  holdThresholdTrigger,
  observeGit,
  renderSurfaceHold,
  resumeFailure,
  resumePrompt,
  ROTATION_HOLD_ESCALATION_EVALUATIONS,
  sessionSettled,
  stageDeliveryHold,
  surfaceEscalation,
  warnRotationHold,
  type ClearRequestedState,
  type HandoffRequestedState,
  type HandoffVerifiedState,
  type ResumeRequestedState
} from './session-rotation-policy-support';

export { evaluateGitEvidence, expectedSuccessorPath, highestRootHandoff, ROTATION_HOLD_ESCALATION_EVALUATIONS };

export function metricTriggersRotation(request: {
  metric: ContextMetric | null;
  sessionId: string;
  threshold: number;
}): boolean {
  if (request.metric === null || request.metric.sessionId !== request.sessionId) return false;
  // The threshold is an absolute token count, deliberately independent of the model's native
  // context window so the trigger point does not move when the session model changes.
  // No staleness gate: the sidecar only updates on statusline renders (session activity),
  // while rotation only evaluates idle sessions — a freshness window would reject exactly
  // the sessions rotation must catch. A matched session's last rendered token count can
  // only understate current usage, so a stale reading at threshold is valid evidence.
  return request.metric.contextWindow.totalInputTokens >= request.threshold;
}

async function requestHandoff(
  request: AdvanceRotationRequest,
  session: RotationSession,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const surface = effects.readSurface(session.paneId);
  if (surface.kind !== 'empty-input') {
    const held = surfaceEscalation(request, session, surface, effects);
    if (held !== null) return held;
  }
  const head = effects.head();
  if (head.kind === 'failed')
    return failInitialRotation(
      { state: request.bridge, session, baselineHead: 'unavailable', expectedPath: 'unavailable', reason: head.reason },
      effects
    );
  const baselineHead = head.value.trim();
  // No predecessor is the ordinary base case of a fresh control root: the first
  // rotation creates the first handoff (session one) instead of superseding one.
  const predecessor = highestRootHandoff(effects.listRootFiles());
  const expectedPath = expectedSuccessorPath(predecessor, effects.localDate());
  if (effects.pathExists(expectedPath))
    return failInitialRotation(
      {
        state: request.bridge,
        session,
        baselineHead,
        expectedPath,
        reason: 'expected successor path already exists before rotation'
      },
      effects
    );
  const requestedAt = effects.now();
  const requestedRotation: HandoffRequestedState = {
    kind: 'handoff-requested',
    heldEvaluations: 0,
    sourceSessionId: session.sessionId,
    // Durable pane anchor: the post-clear replacement is unregistered, so ownership
    // classification cannot supply the pane the reconciliation step must join on.
    sourcePaneId: session.paneId,
    baselineHead,
    predecessorPath: predecessor?.name ?? null,
    expectedPath,
    requestedAt,
    deadlineAt: new Date(Date.parse(requestedAt) + HANDOFF_DEADLINE_MS).toISOString()
  };
  const requested: HandoffBridgeState = {
    ...request.bridge,
    rotation: requestedRotation
  };
  effects.writeBridge(requested);
  const delivery = await effects.deliverPrompt(session, handoffPrompt(expectedPath, predecessor?.name ?? null));
  if (delivery.kind === 'failed-delivery')
    return failRotation(
      {
        state: requested,
        source: requestedRotation,
        session,
        observedHead: baselineHead,
        reason: JSON.stringify(delivery)
      },
      effects
    );
  return { bridge: requested, blocksLivenessWake: true };
}

async function verifyHandoff(
  request: AdvanceRotationRequest,
  state: HandoffRequestedState,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const readiness = verifyHandoffReadiness(request, state, effects);
  if (readiness.kind === 'halted') return readiness.result;
  const evidence = observeGit(state, effects);
  if (evidence.kind === 'pending') return { bridge: request.bridge, blocksLivenessWake: true };
  if (evidence.kind === 'observation-failed' || evidence.kind === 'failed')
    return failRotation(
      {
        state: request.bridge,
        source: state,
        session: readiness.session,
        observedHead: evidence.observedHead,
        reason: evidence.reason
      },
      effects
    );
  const verifiedRotation: HandoffVerifiedState = {
    ...state,
    kind: 'handoff-verified',
    addingCommit: evidence.addingCommit,
    observedHead: evidence.observedHead,
    verifiedAt: effects.now()
  };
  const verified: HandoffBridgeState = {
    ...request.bridge,
    rotation: verifiedRotation
  };
  effects.writeBridge(verified);
  return requestClear({ ...request, bridge: verified }, verifiedRotation, effects);
}

type HandoffReadiness = { kind: 'ready'; session: RotationSession } | { kind: 'halted'; result: AdvanceRotationResult };

function verifyHandoffReadiness(
  request: AdvanceRotationRequest,
  state: HandoffRequestedState,
  effects: RotationEffects
): HandoffReadiness {
  if (Date.parse(effects.now()) > Date.parse(state.deadlineAt))
    return {
      kind: 'halted',
      result: failRotation(
        {
          state: request.bridge,
          source: state,
          session: request.session,
          observedHead: null,
          reason: 'handoff deadline exceeded'
        },
        effects
      )
    };
  if (request.session === null || request.session.sessionId !== state.sourceSessionId)
    return {
      kind: 'halted',
      result: failRotation(
        {
          state: request.bridge,
          source: state,
          session: request.session,
          observedHead: null,
          reason: 'source session changed before verified clear'
        },
        effects
      )
    };
  // Settled-session and empty-surface are politeness gates here — the git evidence that
  // follows is the real verification, and the clear delivery re-gates its own surface. Past
  // the escalation limit both are skipped so a continuously busy session cannot hold a
  // committed handoff into the deadline fail/recover livelock (T10's starvation, one stage
  // later). Every decline advances the durable held counter on the rotation state.
  if (handoffStageEscalated(state)) return { kind: 'ready', session: request.session };
  if (!sessionSettled(request.session))
    return {
      kind: 'halted',
      result: holdHandoffStage(
        {
          bridge: request.bridge,
          session: request.session,
          state,
          reason: 'handoff verification held: session unsettled'
        },
        effects
      )
    };
  const verifySurface = effects.readSurface(request.session.paneId);
  if (verifySurface.kind !== 'empty-input')
    return {
      kind: 'halted',
      result: holdHandoffStage(
        {
          bridge: request.bridge,
          session: request.session,
          state,
          reason: `handoff verification held: surface ${renderSurfaceHold(verifySurface)}`
        },
        effects
      )
    };
  return { kind: 'ready', session: request.session };
}

async function requestClear(
  request: AdvanceRotationRequest,
  state: HandoffVerifiedState,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  if (Date.parse(effects.now()) > Date.parse(state.deadlineAt))
    return failRotation(
      {
        state: request.bridge,
        source: state,
        session: request.session,
        observedHead: state.observedHead,
        reason: 'verified-clear deadline exceeded'
      },
      effects
    );
  if (request.session === null || request.session.sessionId !== state.sourceSessionId)
    return failRotation(
      {
        state: request.bridge,
        source: state,
        session: request.session,
        observedHead: state.observedHead,
        reason: 'source session changed before clear delivery'
      },
      effects
    );
  if (!sessionSettled(request.session) && !handoffStageEscalated(state))
    return holdHandoffStage(
      { bridge: request.bridge, session: request.session, state, reason: 'clear delivery held: session unsettled' },
      effects
    );
  const clearHold = stageDeliveryHold(
    { bridge: request.bridge, session: request.session, stage: 'clear delivery', state },
    effects
  );
  if (clearHold !== null) return clearHold;
  const clearRequestedRotation: ClearRequestedState = {
    ...state,
    kind: 'clear-requested',
    clearCommand: request.clearCommand,
    clearRequestedAt: effects.now()
  };
  const clearRequested: HandoffBridgeState = {
    ...request.bridge,
    rotation: clearRequestedRotation
  };
  effects.writeBridge(clearRequested);
  const delivery = await effects.deliverCommand(request.session, request.clearCommand);
  if (delivery.kind === 'failed-delivery')
    return failRotation(
      {
        state: clearRequested,
        source: clearRequestedRotation,
        session: request.session,
        observedHead: state.observedHead,
        reason: JSON.stringify(delivery)
      },
      effects
    );
  if (delivery.kind === 'blocked') return { bridge: clearRequested, blocksLivenessWake: true };
  // A 'cleared' delivery already observed the replacement session on the pane, so the
  // resume prompt chains immediately instead of waiting for the next poll cycle. The
  // freshly cleared composer is not re-read: the only text it can hold this instant is
  // autosuggest ghost text, which the prompt submission overrides. A crash between the
  // clear and the resume leaves 'clear-requested' persisted, which the next poll
  // recovers through requestResume.
  return deliverResume(
    {
      bridge: clearRequested,
      rotation: clearRequestedRotation,
      replacementSessionId: delivery.replacementSessionId,
      session: { ...request.session, sessionId: delivery.replacementSessionId }
    },
    effects
  );
}

async function deliverResume(
  request: {
    bridge: HandoffBridgeState;
    replacementSessionId: string;
    rotation: ClearRequestedState;
    session: RotationSession;
  },
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const latestHandoff = highestRootHandoff(effects.listRootFiles());
  if (latestHandoff === null)
    return resumeFailure(
      {
        bridge: request.bridge,
        rotation: request.rotation,
        session: request.session,
        reason: 'no root handoff found at resume'
      },
      effects
    );
  const resumeRequestedRotation: ResumeRequestedState = {
    ...request.rotation,
    kind: 'resume-requested',
    replacementSessionId: request.replacementSessionId,
    resumeRequestedAt: effects.now()
  };
  const resumeRequested: HandoffBridgeState = {
    ...request.bridge,
    rotation: resumeRequestedRotation
  };
  effects.writeBridge(resumeRequested);
  const delivery = await effects.deliverPrompt(request.session, resumePrompt(latestHandoff.name));
  if (delivery.kind === 'failed-delivery')
    return resumeFailure(
      {
        bridge: resumeRequested,
        rotation: resumeRequestedRotation,
        session: request.session,
        reason: JSON.stringify(delivery)
      },
      effects
    );
  const monitoring: HandoffBridgeState = {
    ...request.bridge,
    rotation: { kind: 'monitoring', sessionId: request.replacementSessionId, heldEvaluations: 0 }
  };
  effects.writeBridge(monitoring);
  return { bridge: monitoring, blocksLivenessWake: true };
}

async function requestResume(
  request: AdvanceRotationRequest,
  state: ClearRequestedState,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const session = request.session;
  const adopted = adoptSelfResumedReplacement(request, state, effects);
  if (adopted !== null) return adopted;
  if (Date.parse(effects.now()) > Date.parse(state.deadlineAt))
    return failRotation(
      {
        state: request.bridge,
        source: state,
        session,
        observedHead: state.observedHead,
        reason: 'fresh-session deadline exceeded'
      },
      effects
    );
  // A not-yet-observed or unsettled replacement never escalates: a blocked replacement is a
  // permission prompt typed input must not reach, and adoption already handles a working one.
  // Only the surface gate escalates, covering the snapshot-race misread of an idle pane.
  if (session === null || session.sessionId === state.sourceSessionId || !sessionSettled(session)) {
    if (session === null) return { bridge: request.bridge, blocksLivenessWake: true };
    return holdHandoffStage(
      {
        bridge: request.bridge,
        session,
        state,
        reason:
          session.sessionId === state.sourceSessionId
            ? 'resume held: replacement session not observed'
            : `resume held: replacement session unsettled (${session.status})`
      },
      effects
    );
  }
  const resumeHold = stageDeliveryHold({ bridge: request.bridge, session, stage: 'resume', state }, effects);
  if (resumeHold !== null) return resumeHold;
  return deliverResume(
    { bridge: request.bridge, replacementSessionId: session.sessionId, rotation: state, session },
    effects
  );
}

async function advanceFailedRotation(
  request: AdvanceRotationRequest,
  state: Extract<RotationState, { kind: 'failed' }>,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  if (request.session === null) return { bridge: request.bridge, blocksLivenessWake: true };
  if (request.session.sessionId === state.sourceSessionId)
    return recoverCommittedHandoff(request, state, request.session, effects);
  return resumeReplacementSession(request, request.session, effects);
}

// A rotation that failed because the operator cleared the pane mid-flight leaves a fresh
// replacement session sitting idle with no resume prompt; silently adopting it strands the
// successor until the operator types the resume invocation manually. A settled replacement
// with an empty composer therefore receives the same resume prompt the automatic clear
// path delivers; a working replacement already resumed on its own and is only adopted.
async function resumeReplacementSession(
  request: AdvanceRotationRequest,
  session: RotationSession,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const monitoring: HandoffBridgeState = {
    ...request.bridge,
    rotation: { kind: 'monitoring', sessionId: session.sessionId, heldEvaluations: 0 }
  };
  const latestHandoff = highestRootHandoff(effects.listRootFiles());
  if (!sessionSettled(session) || latestHandoff === null) {
    effects.writeBridge(monitoring);
    return { bridge: monitoring, blocksLivenessWake: false };
  }
  const surface = effects.readSurface(session.paneId);
  if (surface.kind !== 'empty-input') {
    warnRotationHold(
      { session, rotationState: 'failed', reason: `replacement resume held: surface ${renderSurfaceHold(surface)}` },
      effects
    );
    return { bridge: request.bridge, blocksLivenessWake: true };
  }
  const delivery = await effects.deliverPrompt(session, resumePrompt(latestHandoff.name));
  if (delivery.kind === 'failed-delivery') {
    warnRotationHold(
      { session, rotationState: 'failed', reason: `replacement resume delivery failed: ${JSON.stringify(delivery)}` },
      effects
    );
    return { bridge: request.bridge, blocksLivenessWake: true };
  }
  effects.writeBridge(monitoring);
  return { bridge: monitoring, blocksLivenessWake: true };
}

// A delivery-probe timeout can classify a prompt as failed-delivery while the pane is
// mid-turn processing that very prompt, latching the rotation 'failed' even though the
// handoff landed. The committed successor at expectedPath, descended from baselineHead,
// is the exact evidence the rotation was chasing, so it advances the rotation toward the
// clear on the same session; anything short of verified evidence keeps the terminal latch.
async function recoverCommittedHandoff(
  request: AdvanceRotationRequest,
  state: Extract<RotationState, { kind: 'failed' }>,
  session: RotationSession,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const latched: AdvanceRotationResult = { bridge: request.bridge, blocksLivenessWake: true };
  // Failures before the handoff request captured git context carry 'unavailable'
  // sentinels; there is no gate to re-check.
  if (state.baselineHead === 'unavailable' || state.expectedPath === 'unavailable') return latched;
  const evidence = observeGit(state, effects);
  if (evidence.kind !== 'verified') return latched;
  const now = effects.now();
  const verifiedRotation: HandoffVerifiedState = {
    kind: 'handoff-verified',
    heldEvaluations: 0,
    sourceSessionId: state.sourceSessionId,
    sourcePaneId: session.paneId,
    baselineHead: state.baselineHead,
    // The failed state does not retain the predecessor name, and the handoff commit
    // already deleted the file; nothing downstream of prompt construction reads it.
    predecessorPath: null,
    expectedPath: state.expectedPath,
    requestedAt: state.failedAt,
    // The original deadline died with the failed state; a fresh window keeps the
    // recovered clear from failing 'deadline exceeded' on arrival.
    deadlineAt: new Date(Date.parse(now) + HANDOFF_DEADLINE_MS).toISOString(),
    addingCommit: evidence.addingCommit,
    observedHead: evidence.observedHead,
    verifiedAt: now
  };
  const verified: HandoffBridgeState = {
    ...request.bridge,
    rotation: verifiedRotation
  };
  effects.writeBridge(verified);
  effects.warn({
    boundary: 'session-handoff-rotation',
    sourceSessionId: state.sourceSessionId,
    baselineHead: state.baselineHead,
    expectedPath: state.expectedPath,
    observedHead: evidence.observedHead,
    observedStatus: session.status,
    reason: 'failed rotation recovered: committed successor handoff observed',
    rotationState: state.kind
  });
  return requestClear({ ...request, bridge: verified }, verifiedRotation, effects);
}

export async function advanceSessionRotation(
  request: AdvanceRotationRequest,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const state = request.bridge.rotation;
  if (state.kind === 'failed') return advanceFailedRotation(request, state, effects);
  if (state.kind === 'resume-requested')
    return failRotation(
      {
        state: request.bridge,
        source: state,
        session: request.session,
        observedHead: state.observedHead,
        reason: 'resume delivery outcome is ambiguous after restart'
      },
      effects
    );
  if (state.kind === 'handoff-requested') return verifyHandoff(request, state, effects);
  if (state.kind === 'handoff-verified') return requestClear(request, state, effects);
  if (state.kind === 'clear-requested') return requestResume(request, state, effects);
  return monitorThreshold(request, state, effects);
}

async function monitorThreshold(
  request: AdvanceRotationRequest,
  state: Extract<RotationState, { kind: 'monitoring' }>,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const session = request.session;
  if (session === null) return { bridge: request.bridge, blocksLivenessWake: false };
  const triggers = metricTriggersRotation({
    metric: request.metric ?? null,
    sessionId: session.sessionId,
    threshold: request.threshold
  });
  // The hold counter is a consecutive over-threshold streak, so a trigger that stops firing
  // (a metric reset on session change) clears it.
  if (!triggers)
    return {
      bridge:
        state.heldEvaluations === 0
          ? request.bridge
          : { ...request.bridge, rotation: { ...state, heldEvaluations: 0 } },
      blocksLivenessWake: false
    };
  // Once over threshold, rotation must win the race against new work: wake delivery is held (queued,
  // not dropped) so the current turn is the last one and the surface drains to idle — under exactly
  // the load that makes rotation urgent, an idle observation window never opens on its own. A session
  // that still never settles escalates past this gate at the hold limit: the handoff prompt queues
  // behind the running turn and lands at the next turn boundary.
  if (sessionSettled(session) || state.heldEvaluations >= ROTATION_HOLD_ESCALATION_EVALUATIONS)
    return requestHandoff(request, session, effects);
  return holdThresholdTrigger(
    { request, session, reason: `threshold trigger held: session unsettled (${session.status})` },
    effects
  );
}
