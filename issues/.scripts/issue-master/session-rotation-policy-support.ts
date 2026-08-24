import {
  type AdvanceRotationRequest,
  type AdvanceRotationResult,
  type GitEvidence,
  type GitObservationRequest,
  type HandoffBridgeState,
  type PromptSurface,
  type RotationEffects,
  type RotationSession,
  type RotationState
} from './session-rotation-codec';
import { evaluateGitEvidence, highestRootHandoff } from './session-rotation-git-policy';

export function handoffPrompt(expectedPath: string, predecessorPath: string | null): string {
  const supersede = predecessorPath === null ? '' : `, delete the superseded ${predecessorPath} in that same commit,`;
  const predecessorCompanion = predecessorPath === null ? '' : ` and ${predecessorPath} with state delete`;
  const predecessorCommit = predecessorPath === null ? '' : `, deleted predecessor ${predecessorPath}`;
  return `Create the successor handoff at ${expectedPath}${supersede} and commit that exact new path before ending this turn. Write a delta-only handoff of about fifteen lines: decisions made this session, in-flight dispatches, critical findings, and next actions. Do not restate the board, supervision state, git state, operator delegations, or open debt — the successor fresh-reads all of those. Record any new operator delegation in issues/continuity/delegations.yaml with bun issues/.scripts/lifecycle.ts delegation-add '<json>' and any new open debt in issues/continuity/debt.yaml with bun issues/.scripts/lifecycle.ts debt-add '<json>'. Then run exactly one bun issues/.scripts/lifecycle.ts continuity-commit '<claim-json>' invocation. The claim has "message", optional "debt" and "delegations" arrays containing the exact newly recorded rows when present, and "companions" entries shaped {"path":"...","state":"add"} or {"path":"...","state":"delete"} for ${expectedPath} with state add${predecessorCompanion}. A rotation with no new continuity rows omits both row arrays. That one invocation commits the added handoff${predecessorCommit} and any newly recorded continuity rows. Do not use raw git commit or report completion without this one commit. After that commit, end the turn immediately and start no further work: rotation can only clear this session while it sits idle, and the successor session resumes the mission from the handoff.`;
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
// undiagnosable; each hold now emits a structured warning naming its gate. Monitoring-stage
// holds carry no request context yet, so their rows keep the 'unavailable' sentinels.
export function warnRotationHold(
  request: {
    baselineHead?: string;
    expectedPath?: string;
    reason: string;
    rotationState: RotationState['kind'];
    session: RotationSession;
  },
  effects: RotationEffects
): void {
  effects.warn({
    boundary: 'session-handoff-rotation',
    sourceSessionId: request.session.sessionId,
    baselineHead: request.baselineHead ?? 'unavailable',
    expectedPath: request.expectedPath ?? 'unavailable',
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

// Consecutive over-threshold evaluations a hold gate may decline before delivery escalates to the
// next turn boundary. Evaluations run at least once per watchdog poll cycle, so the natural idle
// window gets several chances first; the observed failure mode was a session held indefinitely.
export const ROTATION_HOLD_ESCALATION_EVALUATIONS = 5;

function monitoringHeldEvaluations(state: RotationState): number {
  return state.kind === 'monitoring' ? state.heldEvaluations : 0;
}

// A threshold evaluation declined by a hold gate: the consecutive-hold counter advances with the
// warning, so a session that never presents an idle empty-input surface accumulates evidence
// toward escalation instead of holding forever.
export function holdThresholdTrigger(
  request: { reason: string; request: AdvanceRotationRequest; session: RotationSession },
  effects: RotationEffects
): AdvanceRotationResult {
  warnRotationHold({ session: request.session, rotationState: 'monitoring', reason: request.reason }, effects);
  const monitoring = request.request.bridge.rotation;
  const bridge: HandoffBridgeState = {
    ...request.request.bridge,
    rotation: {
      kind: 'monitoring',
      sessionId: monitoring.kind === 'monitoring' ? monitoring.sessionId : null,
      heldEvaluations: monitoringHeldEvaluations(monitoring) + 1
    }
  };
  effects.writeBridge(bridge);
  return { bridge, blocksLivenessWake: true };
}

// A surface typed input can reach: an idle or occupied composer takes it directly, and an
// unsettled pane is a working agent whose composer queues it to the next turn boundary (the
// same contract latched-deadman delivery relies on). Only a read failure or an unrecognized
// surface proves no composer, and those always hold.
export function deliverableSurface(surface: PromptSurface): boolean {
  return surface.kind !== 'non-input' || surface.reason === 'unsettled-pane';
}

// A handoff-stage evaluation declined by a hold gate: the durable counter on the rotation state
// advances with the warning, mirroring the monitoring-stage escalation ledger, so a delivery or
// verification stage that never sees a settled idle surface escalates instead of holding until
// the deadline fail/recover livelock.
export function holdHandoffStage(
  request: {
    bridge: HandoffBridgeState;
    reason: string;
    session: RotationSession;
    state: HandoffRequestedState | HandoffVerifiedState | ClearRequestedState | ResumeRequestedState;
  },
  effects: RotationEffects
): AdvanceRotationResult {
  warnRotationHold(
    {
      session: request.session,
      rotationState: request.state.kind,
      baselineHead: request.state.baselineHead,
      expectedPath: request.state.expectedPath,
      reason: request.reason
    },
    effects
  );
  const bridge: HandoffBridgeState = {
    ...request.bridge,
    rotation: { ...request.state, heldEvaluations: request.state.heldEvaluations + 1 }
  };
  effects.writeBridge(bridge);
  return { bridge, blocksLivenessWake: true };
}

export function handoffStageEscalated(state: { heldEvaluations: number }): boolean {
  return state.heldEvaluations >= ROTATION_HOLD_ESCALATION_EVALUATIONS;
}

// Surface gate for a handoff-stage delivery (clear command, resume prompt). Empty input
// delivers immediately; past the escalation limit any surface with a composer delivers too,
// queueing at the next turn boundary. Returns null when the caller should deliver.
export function stageDeliveryHold(
  request: {
    bridge: HandoffBridgeState;
    session: RotationSession;
    stage: string;
    state: HandoffVerifiedState | ClearRequestedState;
  },
  effects: RotationEffects
): AdvanceRotationResult | null {
  const state = request.state;
  const surface = effects.readSurface(request.session.paneId);
  if (surface.kind === 'empty-input') return null;
  if (!(handoffStageEscalated(state) && deliverableSurface(surface)))
    return holdHandoffStage(
      {
        bridge: request.bridge,
        session: request.session,
        state,
        reason: `${request.stage} held: surface ${renderSurfaceHold(surface)}`
      },
      effects
    );
  warnRotationHold(
    {
      session: request.session,
      rotationState: state.kind,
      baselineHead: state.baselineHead,
      expectedPath: state.expectedPath,
      reason: `${request.stage} escalated: delivering at the next turn boundary after ${state.heldEvaluations} held evaluations (surface ${renderSurfaceHold(surface)})`
    },
    effects
  );
  return null;
}

// The empty-input gate is a politeness rule, not a delivery requirement: typed input to a pane
// queues behind the current turn. At the escalation limit the handoff prompt is delivered into the
// occupied surface anyway and lands at the next turn boundary — the fix for a continuously busy
// session whose composer never drains. A surface with no composer to queue into always holds.
export function surfaceEscalation(
  request: AdvanceRotationRequest,
  session: RotationSession,
  surface: PromptSurface,
  effects: RotationEffects
): AdvanceRotationResult | null {
  const held = monitoringHeldEvaluations(request.bridge.rotation);
  if (deliverableSurface(surface) && held >= ROTATION_HOLD_ESCALATION_EVALUATIONS) {
    warnRotationHold(
      {
        session,
        rotationState: 'monitoring',
        reason: `threshold trigger escalated: delivering handoff at the next turn boundary after ${held} held evaluations (surface ${renderSurfaceHold(surface)})`
      },
      effects
    );
    return null;
  }
  return holdThresholdTrigger(
    { request, session, reason: `threshold trigger held: surface ${renderSurfaceHold(surface)}` },
    effects
  );
}

// A 'delivered' resume is transport truth only: the prompt can land in a just-cleared
// composer and never submit (the observed stranding recurrence), so the rotation stays
// resume-requested until the replacement is observed running. Working, done, or blocked
// proves a turn ran after the clear — the resume or an operator prompt submitted; an idle
// replacement with an empty composer proves the prompt vanished and it is redelivered
// within the hold-escalation budget. An unobserved replacement (no session, or the
// registry still reporting the cleared source id) holds silently: there is nothing to
// redeliver into, and a registry mismatch surfaces loudly at the deadline.
export async function verifyResume(
  request: AdvanceRotationRequest,
  state: ResumeRequestedState,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  const session = request.session;
  if (Date.parse(effects.now()) > Date.parse(state.deadlineAt))
    return failRotation(
      {
        state: request.bridge,
        source: state,
        session,
        observedHead: state.observedHead,
        reason: 'resume verification deadline exceeded'
      },
      effects
    );
  if (session === null || session.sessionId === state.sourceSessionId)
    return { bridge: request.bridge, blocksLivenessWake: true };
  if (session.status === 'working' || session.status === 'done' || session.status === 'blocked') {
    const monitoring: HandoffBridgeState = {
      ...request.bridge,
      rotation: { kind: 'monitoring', sessionId: session.sessionId, heldEvaluations: 0 }
    };
    effects.writeBridge(monitoring);
    return { bridge: monitoring, blocksLivenessWake: false };
  }
  if (session.status !== 'idle')
    return holdHandoffStage(
      {
        bridge: request.bridge,
        session,
        state,
        reason: `resume verification held: replacement status ${session.status}`
      },
      effects
    );
  const surface = effects.readSurface(session.paneId);
  if (surface.kind === 'occupied-input')
    return failRotation(
      {
        state: request.bridge,
        source: state,
        session,
        observedHead: state.observedHead,
        reason: 'resume prompt staged but never submitted'
      },
      effects
    );
  if (surface.kind !== 'empty-input')
    return holdHandoffStage(
      {
        bridge: request.bridge,
        session,
        state,
        reason: `resume verification held: surface ${renderSurfaceHold(surface)}`
      },
      effects
    );
  return redeliverResume(request, state, session, effects);
}

async function redeliverResume(
  request: AdvanceRotationRequest,
  state: ResumeRequestedState,
  session: RotationSession,
  effects: RotationEffects
): Promise<AdvanceRotationResult> {
  if (handoffStageEscalated(state))
    return failRotation(
      {
        state: request.bridge,
        source: state,
        session,
        observedHead: state.observedHead,
        reason: 'resume redelivery budget exhausted'
      },
      effects
    );
  const latestHandoff = highestRootHandoff(effects.listRootFiles());
  if (latestHandoff === null)
    return resumeFailure(
      { bridge: request.bridge, rotation: state, session, reason: 'no root handoff found at resume redelivery' },
      effects
    );
  warnRotationHold(
    {
      session,
      rotationState: state.kind,
      baselineHead: state.baselineHead,
      expectedPath: state.expectedPath,
      reason: 'resume not observed: replacement idle with empty composer, redelivering resume prompt'
    },
    effects
  );
  const held: ResumeRequestedState = { ...state, heldEvaluations: state.heldEvaluations + 1 };
  const bridge: HandoffBridgeState = { ...request.bridge, rotation: held };
  effects.writeBridge(bridge);
  const delivery = await effects.deliverPrompt(session, resumePrompt(latestHandoff.name));
  if (delivery.kind === 'failed-delivery')
    return resumeFailure({ bridge, rotation: held, session, reason: JSON.stringify(delivery) }, effects);
  return { bridge, blocksLivenessWake: true };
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
