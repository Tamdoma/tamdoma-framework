import {
  HANDOFF_DEADLINE_MS,
  type AdvanceRotationRequest,
  type AdvanceRotationResult,
  type ContextMetric,
  type GitEvidence,
  type GitObservationRequest,
  type HandoffBridgeState,
  type RotationEffects,
  type RotationSession,
  type RotationState
} from './session-rotation-codec';
import { evaluateGitEvidence, expectedSuccessorPath, highestRootHandoff } from './session-rotation-git-policy';

export { evaluateGitEvidence, expectedSuccessorPath, highestRootHandoff };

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

function handoffPrompt(expectedPath: string, predecessorPath: string | null): string {
  const supersede = predecessorPath === null ? '' : `, delete the superseded ${predecessorPath} in that same commit,`;
  return `Create the successor handoff at ${expectedPath}${supersede} and commit that exact new path before ending this turn. Do not report completion without the commit. After that commit, end the turn immediately and start no further work: rotation can only clear this session while it sits idle, and the successor session resumes the mission from the handoff.`;
}

function resumePrompt(latestHandoffName: string): string {
  return `/issue-master Read the latest handoff ${latestHandoffName} before resuming control-root work.`;
}

type ActiveRotationState = Exclude<RotationState, { kind: 'failed' } | { kind: 'monitoring' }>;

// 'done' is ready-with-unseen-output: only pane focus marks output seen, and no operator
// focuses an autonomously rotating pane, so a session that finished its handoff turn reports
// 'done' indefinitely. Treating only 'idle' as settled stalled verification until the
// handoff deadline killed otherwise-complete rotations.
function sessionSettled(session: RotationSession): boolean {
  return session.status === 'idle' || session.status === 'done';
}

function failRotation(
  request: {
    observedHead: string | null;
    reason: string;
    session: RotationSession | null;
    source: ActiveRotationState;
    state: HandoffBridgeState;
  },
  effects: RotationEffects
): AdvanceRotationResult {
  const failed: HandoffBridgeState = {
    ...request.state,
    rotation: {
      kind: 'failed',
      sourceSessionId: request.source.sourceSessionId,
      baselineHead: request.source.baselineHead,
      expectedPath: request.source.expectedPath,
      observedHead: request.observedHead,
      reason: request.reason,
      failedAt: effects.now()
    }
  };
  effects.writeBridge(failed);
  effects.warn({
    boundary: 'session-handoff-rotation',
    sourceSessionId: request.source.sourceSessionId,
    baselineHead: request.source.baselineHead,
    expectedPath: request.source.expectedPath,
    observedHead: request.observedHead,
    observedStatus: request.session?.status ?? null,
    reason: request.reason,
    rotationState: request.source.kind
  });
  return { bridge: failed, blocksLivenessWake: true };
}

function failInitialRotation(
  request: {
    baselineHead: string;
    expectedPath: string;
    reason: string;
    session: RotationSession;
    state: HandoffBridgeState;
  },
  effects: RotationEffects
): AdvanceRotationResult {
  const observedHead = request.baselineHead === 'unavailable' ? null : request.baselineHead;
  const failed: HandoffBridgeState = {
    ...request.state,
    rotation: {
      kind: 'failed',
      sourceSessionId: request.session.sessionId,
      baselineHead: request.baselineHead,
      expectedPath: request.expectedPath,
      observedHead,
      reason: request.reason,
      failedAt: effects.now()
    }
  };
  effects.writeBridge(failed);
  effects.warn({
    boundary: 'session-handoff-rotation',
    sourceSessionId: request.session.sessionId,
    baselineHead: request.baselineHead,
    expectedPath: request.expectedPath,
    observedHead,
    observedStatus: request.session.status,
    reason: request.reason,
    rotationState: request.state.rotation.kind
  });
  return { bridge: failed, blocksLivenessWake: true };
}

function observeGit(
  state: { baselineHead: string; expectedPath: string },
  effects: RotationEffects
): GitEvidence | { kind: 'observation-failed'; observedHead: string | null; reason: string } {
  const head = effects.head();
  if (head.kind === 'failed') return { kind: 'observation-failed', observedHead: null, reason: head.reason };
  const observedHead = head.value.trim();
  const observationRequest: GitObservationRequest = {
    baselineHead: state.baselineHead,
    expectedPath: state.expectedPath,
    observedHead
  };
  const mergeBase = effects.mergeBase(observationRequest);
  if (mergeBase.kind === 'failed') return { kind: 'observation-failed', observedHead, reason: mergeBase.reason };
  const log = effects.addLog(observationRequest);
  if (log.kind === 'failed') return { kind: 'observation-failed', observedHead, reason: log.reason };
  const path = effects.pathExistsAtHead(observationRequest);
  if (path.kind === 'failed') return { kind: 'observation-failed', observedHead, reason: path.reason };
  return evaluateGitEvidence({
    baselineHead: state.baselineHead,
    observedHead,
    mergeBase: mergeBase.value.trim(),
    addLog: log.value,
    expectedPath: state.expectedPath,
    pathExists: path.exists
  });
}

type HandoffRequestedState = Extract<RotationState, { kind: 'handoff-requested' }>;
type HandoffVerifiedState = Extract<RotationState, { kind: 'handoff-verified' }>;
type ClearRequestedState = Extract<RotationState, { kind: 'clear-requested' }>;
type ResumeRequestedState = Extract<RotationState, { kind: 'resume-requested' }>;

// Rotation declines were historically silent, which made every non-firing poll
// undiagnosable; each hold now emits a structured warning naming its gate.
function warnRotationHold(
  request: { reason: string; rotationState: RotationState['kind']; session: RotationSession },
  effects: RotationEffects
): void {
  effects.warn({
    boundary: 'session-handoff-rotation',
    sourceSessionId: request.session.sessionId,
    baselineHead: 'unavailable',
    expectedPath: 'unavailable',
    observedHead: null,
    observedStatus: request.session.status,
    reason: request.reason,
    rotationState: request.rotationState
  });
}

function renderSurfaceHold(surface: ReturnType<RotationEffects['readSurface']>): string {
  if (surface.kind === 'occupied-input') return 'occupied-input';
  if (surface.kind === 'non-input') return `non-input (${surface.reason})`;
  return surface.kind;
}

async function requestHandoff(
  request: AdvanceRotationRequest,
  session: RotationSession,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const surface = effects.readSurface(session.paneId);
  if (surface.kind !== 'empty-input') {
    warnRotationHold(
      { session, rotationState: 'monitoring', reason: `threshold trigger held: surface ${renderSurfaceHold(surface)}` },
      effects
    );
    return { bridge: request.bridge, blocksLivenessWake: false };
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
  if (!sessionSettled(request.session)) {
    warnRotationHold(
      { session: request.session, rotationState: state.kind, reason: 'handoff verification held: session unsettled' },
      effects
    );
    return { kind: 'halted', result: { bridge: request.bridge, blocksLivenessWake: true } };
  }
  const verifySurface = effects.readSurface(request.session.paneId);
  if (verifySurface.kind !== 'empty-input') {
    warnRotationHold(
      {
        session: request.session,
        rotationState: state.kind,
        reason: `handoff verification held: surface ${renderSurfaceHold(verifySurface)}`
      },
      effects
    );
    return { kind: 'halted', result: { bridge: request.bridge, blocksLivenessWake: true } };
  }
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
  const clearSurface = sessionSettled(request.session) ? effects.readSurface(request.session.paneId) : null;
  if (clearSurface === null || clearSurface.kind !== 'empty-input') {
    warnRotationHold(
      {
        session: request.session,
        rotationState: state.kind,
        reason:
          clearSurface === null
            ? 'clear delivery held: session unsettled'
            : `clear delivery held: surface ${renderSurfaceHold(clearSurface)}`
      },
      effects
    );
    return { bridge: request.bridge, blocksLivenessWake: true };
  }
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

function resumeFailure(
  request: {
    bridge: HandoffBridgeState;
    reason: string;
    rotation: ClearRequestedState | ResumeRequestedState;
    session: RotationSession;
  },
  effects: RotationEffects
): AdvanceRotationResult {
  return failRotation(
    {
      state: request.bridge,
      source: request.rotation,
      session: request.session,
      observedHead: request.rotation.observedHead,
      reason: request.reason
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
    rotation: { kind: 'monitoring', sessionId: request.replacementSessionId }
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
  // A fresh post-clear session only runs a turn if something already prompted it
  // (an operator manual resume). Delivering the resume prompt would inject a
  // redundant command into live work, and holding would fail an already
  // successful rotation at the deadline — complete it instead.
  if (session !== null && session.sessionId !== state.sourceSessionId && session.status === 'working') {
    warnRotationHold(
      { session, rotationState: state.kind, reason: 'replacement session self-resumed before resume delivery' },
      effects
    );
    const monitoring: HandoffBridgeState = {
      ...request.bridge,
      rotation: { kind: 'monitoring', sessionId: session.sessionId }
    };
    effects.writeBridge(monitoring);
    return { bridge: monitoring, blocksLivenessWake: false };
  }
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
  if (session === null || session.sessionId === state.sourceSessionId || !sessionSettled(session)) {
    if (session !== null)
      warnRotationHold(
        {
          session,
          rotationState: state.kind,
          reason:
            session.sessionId === state.sourceSessionId
              ? 'resume held: replacement session not observed'
              : `resume held: replacement session unsettled (${session.status})`
        },
        effects
      );
    return { bridge: request.bridge, blocksLivenessWake: true };
  }
  const resumeSurface = effects.readSurface(session.paneId);
  if (resumeSurface.kind !== 'empty-input') {
    warnRotationHold(
      { session, rotationState: state.kind, reason: `resume held: surface ${renderSurfaceHold(resumeSurface)}` },
      effects
    );
    return { bridge: request.bridge, blocksLivenessWake: true };
  }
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
    rotation: { kind: 'monitoring', sessionId: session.sessionId }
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
  const session = request.session;
  if (session === null || !sessionSettled(session)) return { bridge: request.bridge, blocksLivenessWake: false };
  const triggers = metricTriggersRotation({
    metric: request.metric ?? null,
    sessionId: session.sessionId,
    threshold: request.threshold
  });
  return triggers ? requestHandoff(request, session, effects) : { bridge: request.bridge, blocksLivenessWake: false };
}
