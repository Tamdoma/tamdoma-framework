import {
  type AdvanceRotationResult,
  type GitEvidence,
  type GitObservationRequest,
  type HandoffBridgeState,
  type RotationEffects,
  type RotationSession,
  type RotationState
} from './session-rotation-codec';
import { evaluateGitEvidence } from './session-rotation-git-policy';

export function handoffPrompt(expectedPath: string, predecessorPath: string | null): string {
  const supersede = predecessorPath === null ? '' : `, delete the superseded ${predecessorPath} in that same commit,`;
  return `Create the successor handoff at ${expectedPath}${supersede} and commit that exact new path before ending this turn. Do not report completion without the commit. After that commit, end the turn immediately and start no further work: rotation can only clear this session while it sits idle, and the successor session resumes the mission from the handoff.`;
}

export function resumePrompt(latestHandoffName: string): string {
  return `/issue-master Read the latest handoff ${latestHandoffName} before resuming control-root work.`;
}

type ActiveRotationState = Exclude<RotationState, { kind: 'failed' } | { kind: 'monitoring' }>;

// 'done' is ready-with-unseen-output: only pane focus marks output seen, and no operator
// focuses an autonomously rotating pane, so a session that finished its handoff turn reports
// 'done' indefinitely. Treating only 'idle' as settled stalled verification until the
// handoff deadline killed otherwise-complete rotations.
export function sessionSettled(session: RotationSession): boolean {
  return session.status === 'idle' || session.status === 'done';
}

export function failRotation(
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

export function failInitialRotation(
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

export function observeGit(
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

export type HandoffRequestedState = Extract<RotationState, { kind: 'handoff-requested' }>;
export type HandoffVerifiedState = Extract<RotationState, { kind: 'handoff-verified' }>;
export type ClearRequestedState = Extract<RotationState, { kind: 'clear-requested' }>;
export type ResumeRequestedState = Extract<RotationState, { kind: 'resume-requested' }>;

// Rotation declines were historically silent, which made every non-firing poll
// undiagnosable; each hold now emits a structured warning naming its gate.
export function warnRotationHold(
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

export function renderSurfaceHold(surface: ReturnType<RotationEffects['readSurface']>): string {
  if (surface.kind === 'occupied-input') return 'occupied-input';
  if (surface.kind === 'non-input') return `non-input (${surface.reason})`;
  return surface.kind;
}

export function resumeFailure(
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
