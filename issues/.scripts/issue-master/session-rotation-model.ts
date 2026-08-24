import type { DeliveryOutcome } from '../pair-orchestrator';

export interface ContextWindowMetric {
  contextWindowSize: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  usedPercentage: number;
}

export interface ContextMetric {
  contextWindow: ContextWindowMetric;
  sessionId: string;
  updatedAt: string;
}

export interface HandoffBase {
  baselineHead: string;
  deadlineAt: string;
  expectedPath: string;
  // Consecutive delivery/verification evaluations declined by a hold gate (unsettled session
  // or non-empty surface). At the escalation limit the stage proceeds anyway — typed input
  // queues at the next turn boundary — so a continuously busy session cannot starve the
  // handoff pipeline the way it once starved the threshold trigger.
  heldEvaluations: number;
  // null on a first rotation: a control root that has never rotated has no
  // predecessor handoff to supersede.
  predecessorPath: string | null;
  requestedAt: string;
  sourcePaneId: string;
  sourceSessionId: string;
}

export interface VerifiedHandoff extends HandoffBase {
  addingCommit: string;
  observedHead: string;
  verifiedAt: string;
}

export type RotationState =
  // heldEvaluations counts consecutive over-threshold evaluations declined by a hold gate
  // (unsettled session or non-empty surface); at the escalation limit the handoff prompt is
  // delivered anyway and queues to the next turn boundary, so a continuously busy session
  // cannot starve rotation indefinitely.
  | { heldEvaluations: number; kind: 'monitoring'; sessionId: string | null }
  | ({ kind: 'handoff-requested' } & HandoffBase)
  | ({ kind: 'handoff-verified' } & VerifiedHandoff)
  | ({ clearCommand: string; clearRequestedAt: string; kind: 'clear-requested' } & VerifiedHandoff)
  | ({
      clearCommand: string;
      clearRequestedAt: string;
      kind: 'resume-requested';
      replacementSessionId: string;
      resumeRequestedAt: string;
    } & VerifiedHandoff)
  | {
      baselineHead: string;
      expectedPath: string;
      failedAt: string;
      kind: 'failed';
      observedHead: string | null;
      reason: string;
      sourceSessionId: string;
    };

export interface HandoffBridgeState {
  rotation: RotationState;
}

export interface RotationSession {
  paneId: string;
  revision: number;
  sessionId: string;
  stateChangeSeq: number;
  status: 'blocked' | 'done' | 'idle' | 'unknown' | 'working';
  workspaceId: string;
}

export type PromptSurface =
  { kind: 'empty-input' } | { body: string; kind: 'occupied-input' } | { kind: 'non-input'; reason: string };
export type DeliveryResult = DeliveryOutcome | { kind: 'blocked' };
// A successful clear proves the replacement session: delivery blocks until the pane's
// session id changes, so the observed id rides back for immediate resume chaining.
export type ClearDeliveryResult =
  | { kind: 'cleared'; replacementSessionId: string }
  | Extract<DeliveryOutcome, { kind: 'failed-delivery' }>
  | { kind: 'blocked' };
export type ObservationResult = { kind: 'ok'; value: string } | { kind: 'failed'; reason: string };
export type PathObservationResult = { exists: boolean; kind: 'ok' } | { kind: 'failed'; reason: string };

export interface GitObservationRequest {
  baselineHead: string;
  expectedPath: string;
  observedHead: string;
}

// The evidence that an operator, not the watchdog, cleared the pane. The monitoring latch cannot
// derive this: it acts only on the context metric, and a freshly cleared session sits far under
// threshold, so it returns no-action on every pass while the successor waits at an empty composer.
// Nor can a session-id comparison stand in — monitoring routinely names a session other than the
// live one during wake-starvation recovery, so inequality alone proves nothing. Only the
// SessionStart hook can tell the two apart, because it observes `source: 'clear'` at the moment the
// replacement session is born while the rotation latch shows no clear was ever requested. It writes
// that observation here for the next rotation pass to consume.
export interface OperatorClearMarker {
  paneId: string;
  recordedAt: string;
  sessionId: string;
  workspaceId: string;
}

export interface RotationEffects {
  addLog(request: GitObservationRequest): ObservationResult;
  consumeOperatorClear(): void;
  deliverCommand(session: RotationSession, command: string): Promise<ClearDeliveryResult>;
  deliverPrompt(session: RotationSession, prompt: string): Promise<DeliveryResult>;
  head(): ObservationResult;
  listRootFiles(): readonly string[];
  localDate(): string;
  mergeBase(request: GitObservationRequest): ObservationResult;
  now(): string;
  readOperatorClear(): OperatorClearMarker | null;
  pathExists(relativePath: string): boolean;
  pathExistsAtHead(request: GitObservationRequest): PathObservationResult;
  readSurface(paneId: string): PromptSurface;
  warn(record: RotationWarning): void;
  writeBridge(state: HandoffBridgeState): void;
}

export interface RotationWarning {
  baselineHead: string;
  boundary: 'session-handoff-rotation';
  expectedPath: string;
  observedHead: string | null;
  observedStatus: RotationSession['status'] | null;
  reason: string;
  rotationState: RotationState['kind'];
  sourceSessionId: string;
}

export interface AdvanceRotationRequest {
  bridge: HandoffBridgeState;
  clearCommand: string;
  metric?: ContextMetric | null;
  session: RotationSession | null;
  threshold: number;
}

export interface AdvanceRotationResult {
  blocksLivenessWake: boolean;
  bridge: HandoffBridgeState;
}

export interface GitEvidenceRequest {
  addLog: string;
  baselineHead: string;
  expectedPath: string;
  mergeBase: string;
  observedHead: string;
  pathExists: boolean;
}

export type GitEvidence =
  | { addingCommit: string; kind: 'verified'; observedHead: string }
  | { kind: 'pending'; observedHead: string; reason: string }
  | { kind: 'failed'; observedHead: string; reason: string };
