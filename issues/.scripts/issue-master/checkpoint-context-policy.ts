import {
  RUN_STATUS_RECORD_VALUE_OPTIONS,
  workflowRunStatusRecordOwner,
  type RunStatusRecords,
  type WorkflowRunStatusRecordKey
} from '../lifecycle';
import type { Slot, TranscriptEvidence } from '../pair-orchestrator';
import {
  attemptsEqual,
  compareCompletedRecords,
  fingerprintsEqual,
  isWorkflowRecordKey,
  recordIdentity,
  recordSet,
  stageFingerprint,
  validateTrackerSemantics
} from './checkpoint-context-codec';
import {
  CHECKPOINT_CONTEXT_ROTATION_PROTOCOL,
  type BootstrapFreshnessProof,
  type CheckpointContextRotationState,
  type CheckpointFingerprint,
  type CheckpointObservedStage,
  type CheckpointOpportunity,
  type CheckpointScope,
  type CheckpointStage,
  type CheckpointSuccessorAttempt,
  type CheckpointSuccessorExpectation,
  type CheckpointTracker,
  type CompletedWorkflowRecord,
  type JsonPrimitive
} from './checkpoint-context-model';
import { targetKey, trackerKey, withTracker } from './checkpoint-context-state';

// Both arguments are absolute token counts; the trigger point is independent of the model's
// native context window.
export function shouldRotateAtThreshold(usedTokens: number, threshold: number): boolean {
  return usedTokens >= threshold;
}

export function classifyBootstrapEvidence(
  proof: BootstrapFreshnessProof,
  evidence: TranscriptEvidence
): 'proven-fresh' | 'unproven' | 'usage' {
  if (evidence.kind === 'usage') return 'usage';
  return proof.kind === 'none' ? 'unproven' : 'proven-fresh';
}

export function ownedCompletedWorkflowRecords(
  records: RunStatusRecords,
  slot: Slot
): readonly CompletedWorkflowRecord[] {
  return Object.keys(RUN_STATUS_RECORD_VALUE_OPTIONS)
    .filter((key): key is WorkflowRunStatusRecordKey => isWorkflowRecordKey(key))
    .flatMap((key): readonly CompletedWorkflowRecord[] => {
      const value = records[key];
      if (value === undefined) return [];
      const owner = workflowRunStatusRecordOwner(key);
      return owner.kind === 'slot' && owner.slot === slot ? [{ key, value }] : [];
    })
    .sort(compareCompletedRecords);
}

export function sortCheckpointScopes(scopes: readonly CheckpointScope[]): readonly CheckpointScope[] {
  return [...scopes].sort((left, right) => trackerKey(left).localeCompare(trackerKey(right)));
}

function evaluateActiveStage(
  tracker: CheckpointTracker,
  state: CheckpointContextRotationState,
  sessionId: string
): CheckpointOpportunity | null {
  const stage = tracker.stage;
  if (stage?.kind === 'clear-requested') {
    return tracker.sessionId === sessionId
      ? { kind: 'clear-ambiguous', fingerprint: stage.fingerprint, state }
      : { kind: 'replacement-session', fingerprint: stage.fingerprint, replacementSessionId: sessionId, state };
  }
  if (stage?.kind === 'checkpoint-observed' && stage.disposition === 'above-threshold') {
    return {
      kind: 'clear-pending',
      fingerprint: stage.fingerprint,
      state,
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  if (stage?.kind !== 'cleared-with-replacement-session') return null;
  return stage.successorAttempt === null
    ? {
        kind: 'successor-pending',
        fingerprint: stage.fingerprint,
        replacementSessionId: stage.replacementSessionId,
        state
      }
    : {
        kind: 'successor-ambiguous',
        attempt: stage.successorAttempt,
        fingerprint: stage.fingerprint,
        replacementSessionId: stage.replacementSessionId,
        state
      };
}

function evaluateRecordDelta(request: {
  currentRecords: readonly CompletedWorkflowRecord[];
  scope: CheckpointScope;
  sessionId: string;
  state: CheckpointContextRotationState;
  tracker: CheckpointTracker;
}): CheckpointOpportunity {
  const previousSet = recordSet(request.tracker.observedRecords);
  const added = request.currentRecords.filter((record) => !previousSet.has(recordIdentity(record)));
  if (added.length === 0) {
    const unchanged =
      request.tracker.sessionId === request.sessionId &&
      JSON.stringify(request.tracker.observedRecords) === JSON.stringify(request.currentRecords);
    return {
      kind: 'none',
      state: unchanged
        ? request.state
        : withTracker(request.state, request.scope, {
            observedRecords: request.currentRecords,
            sessionId: request.sessionId,
            stage: null
          })
    };
  }
  if (added.length > 1) return { kind: 'multiple-delta', added, state: request.state };
  return {
    kind: 'newly-completed',
    fingerprint: {
      targetKey: targetKey(request.scope.target),
      slot: request.scope.slot,
      sessionId: request.sessionId,
      record: added[0]
    },
    state: request.state
  };
}

export function evaluateCheckpointOpportunity(request: {
  completedRecords: readonly CompletedWorkflowRecord[];
  scope: CheckpointScope;
  sessionId: string;
  state: CheckpointContextRotationState;
}): CheckpointOpportunity {
  const key = trackerKey(request.scope);
  const tracker = request.state.trackers[key];
  const currentRecords = [...request.completedRecords].sort(compareCompletedRecords);
  if (tracker === undefined) {
    return {
      kind: 'baseline',
      state: withTracker(request.state, request.scope, {
        observedRecords: currentRecords,
        sessionId: request.sessionId,
        stage: null
      })
    };
  }
  const active = evaluateActiveStage(tracker, request.state, request.sessionId);
  return active ?? evaluateRecordDelta({ ...request, currentRecords, tracker });
}

function expectationsEqual(
  left: CheckpointSuccessorExpectation | null,
  right: CheckpointSuccessorExpectation | null
): boolean {
  return left === null ? right === null : right !== null && left.phase === right.phase && attemptsEqual(left, right);
}

function assertSameClearEvidence(
  previous: Extract<
    CheckpointStage,
    { kind: 'checkpoint-observed' | 'clear-requested' | 'cleared-with-replacement-session' }
  >,
  next: Extract<
    CheckpointStage,
    { kind: 'clear-requested' | 'cleared-with-replacement-session' | 'successor-delivered' | 'no-successor' }
  >
): void {
  if (
    !fingerprintsEqual(previous.fingerprint, next.fingerprint) ||
    previous.threshold !== next.threshold ||
    previous.usedTokens !== next.usedTokens
  ) {
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: checkpoint evidence changed`);
  }
  if (
    previous.kind !== 'checkpoint-observed' &&
    !expectationsEqual(previous.expectedSuccessor, next.expectedSuccessor)
  ) {
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: expected successor changed`);
  }
}

function assertObservationTransition(previous: CheckpointStage | null, next: CheckpointObservedStage): void {
  if (previous === null) return;
  const active =
    previous.kind === 'clear-requested' ||
    previous.kind === 'cleared-with-replacement-session' ||
    (previous.kind === 'checkpoint-observed' && previous.disposition === 'above-threshold');
  if (active) throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}`);
  const previousFingerprint = stageFingerprint(previous);
  if (previousFingerprint !== null && fingerprintsEqual(previousFingerprint, next.fingerprint))
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: fingerprint was already consumed`);
}

function assertClearRequestTransition(
  previous: CheckpointStage | null,
  next: Extract<CheckpointStage, { kind: 'clear-requested' }>
): void {
  if (previous?.kind !== 'checkpoint-observed' || previous.disposition !== 'above-threshold')
    throw new Error(`Illegal checkpoint transition ${previous?.kind ?? 'null'} -> ${next.kind}`);
  assertSameClearEvidence(previous, next);
}

function assertClearedTransition(
  previous: CheckpointStage | null,
  next: Extract<CheckpointStage, { kind: 'cleared-with-replacement-session' }>
): void {
  if (next.successorAttempt === null) {
    if (previous?.kind !== 'clear-requested')
      throw new Error(`Illegal checkpoint transition ${previous?.kind ?? 'null'} -> ${next.kind}`);
    assertSameClearEvidence(previous, next);
    return;
  }
  assertSuccessorAttemptTransition(previous, next);
}

function assertSuccessorAttemptTransition(
  previous: CheckpointStage | null,
  next: Extract<CheckpointStage, { kind: 'cleared-with-replacement-session' }>
): void {
  if (previous?.kind !== 'cleared-with-replacement-session' || previous.successorAttempt !== null)
    throw new Error(`Illegal checkpoint transition ${previous?.kind ?? 'null'} -> ${next.kind}`);
  assertSameClearEvidence(previous, next);
  if (previous.replacementSessionId !== next.replacementSessionId)
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: replacement session changed`);
}

function assertDeliveredTransition(
  previous: CheckpointStage | null,
  next: Extract<CheckpointStage, { kind: 'successor-delivered' }>
): void {
  if (previous?.kind !== 'cleared-with-replacement-session' || previous.successorAttempt === null)
    throw new Error(`Illegal checkpoint transition ${previous?.kind ?? 'null'} -> ${next.kind}`);
  assertSameClearEvidence(previous, next);
  const attemptChanged =
    previous.replacementSessionId !== next.replacementSessionId ||
    !attemptsEqual(previous.successorAttempt, next.attempt);
  if (attemptChanged)
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: successor attempt changed`);
}

function assertNoSuccessorTransition(
  previous: CheckpointStage | null,
  next: Extract<CheckpointStage, { kind: 'no-successor' }>
): void {
  if (previous?.kind !== 'cleared-with-replacement-session' || previous.successorAttempt !== null)
    throw new Error(`Illegal checkpoint transition ${previous?.kind ?? 'null'} -> ${next.kind}`);
  assertSameClearEvidence(previous, next);
  if (previous.replacementSessionId !== next.replacementSessionId)
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: replacement session changed`);
}

function assertLegalStageTransition(previous: CheckpointStage | null, next: CheckpointStage): void {
  switch (next.kind) {
    case 'checkpoint-observed':
      return assertObservationTransition(previous, next);
    case 'clear-requested':
      return assertClearRequestTransition(previous, next);
    case 'cleared-with-replacement-session':
      return assertClearedTransition(previous, next);
    case 'successor-delivered':
      return assertDeliveredTransition(previous, next);
    case 'no-successor':
      return assertNoSuccessorTransition(previous, next);
    case 'failed-with-evidence':
      return;
  }
}

function reduceTrackerTransition(request: {
  currentState: CheckpointContextRotationState;
  observedRecords: readonly CompletedWorkflowRecord[];
  scope: CheckpointScope;
  sessionId: string;
  stage: CheckpointStage;
}): CheckpointContextRotationState {
  const key = trackerKey(request.scope);
  const previous = request.currentState.trackers[key];
  if (previous !== undefined) validateTrackerSemantics(key, previous, `trackers.${key}`);
  assertLegalStageTransition(previous?.stage ?? null, request.stage);
  const nextTracker: CheckpointTracker = {
    observedRecords: [...request.observedRecords].sort(compareCompletedRecords),
    sessionId: request.sessionId,
    stage: request.stage
  };
  validateTrackerSemantics(key, nextTracker, `trackers.${key}`);
  return withTracker(request.currentState, request.scope, nextTracker);
}

export function recordCheckpointObservation(
  request: {
    fingerprint: CheckpointFingerprint;
    observedRecords: readonly CompletedWorkflowRecord[];
    scope: CheckpointScope;
    state: CheckpointContextRotationState;
    threshold: number;
  } & (
    | { disposition: 'above-threshold' | 'below-threshold'; usedTokens: number }
    | { disposition: 'proven-fresh'; usedTokens?: never }
  )
): CheckpointContextRotationState {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.fingerprint.sessionId,
    stage:
      request.disposition === 'proven-fresh'
        ? {
            kind: 'checkpoint-observed',
            disposition: request.disposition,
            fingerprint: request.fingerprint,
            threshold: request.threshold
          }
        : {
            kind: 'checkpoint-observed',
            disposition: request.disposition,
            fingerprint: request.fingerprint,
            threshold: request.threshold,
            usedTokens: request.usedTokens
          }
  });
}

export function recordClearRequested(request: {
  expectedSuccessor: CheckpointSuccessorExpectation | null;
  fingerprint: CheckpointFingerprint;
  observedRecords: readonly CompletedWorkflowRecord[];
  scope: CheckpointScope;
  state: CheckpointContextRotationState;
  threshold: number;
  usedTokens: number;
}): CheckpointContextRotationState {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.fingerprint.sessionId,
    stage: {
      kind: 'clear-requested',
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}

export function recordClearAdoption(request: {
  expectedSuccessor: CheckpointSuccessorExpectation | null;
  fingerprint: CheckpointFingerprint;
  observedRecords: readonly CompletedWorkflowRecord[];
  replacementSessionId: string;
  scope: CheckpointScope;
  state: CheckpointContextRotationState;
  threshold: number;
  usedTokens: number;
}): CheckpointContextRotationState {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.replacementSessionId,
    stage: {
      kind: 'cleared-with-replacement-session',
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      replacementSessionId: request.replacementSessionId,
      successorAttempt: null,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}

export function recordSuccessorAttempt(request: {
  attempt: CheckpointSuccessorAttempt;
  expectedSuccessor: CheckpointSuccessorExpectation;
  fingerprint: CheckpointFingerprint;
  observedRecords: readonly CompletedWorkflowRecord[];
  replacementSessionId: string;
  scope: CheckpointScope;
  state: CheckpointContextRotationState;
  threshold: number;
  usedTokens: number;
}): CheckpointContextRotationState {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.replacementSessionId,
    stage: {
      kind: 'cleared-with-replacement-session',
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      replacementSessionId: request.replacementSessionId,
      successorAttempt: request.attempt,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}

export function recordSuccessorDelivered(request: {
  attempt: CheckpointSuccessorAttempt;
  expectedSuccessor: CheckpointSuccessorExpectation;
  fingerprint: CheckpointFingerprint;
  observedRecords: readonly CompletedWorkflowRecord[];
  replacementSessionId: string;
  scope: CheckpointScope;
  state: CheckpointContextRotationState;
  threshold: number;
  usedTokens: number;
}): CheckpointContextRotationState {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.replacementSessionId,
    stage: {
      kind: 'successor-delivered',
      attempt: request.attempt,
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      replacementSessionId: request.replacementSessionId,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}

export function recordNoSuccessor(request: {
  expectedSuccessor: CheckpointSuccessorExpectation | null;
  fingerprint: CheckpointFingerprint;
  observedRecords: readonly CompletedWorkflowRecord[];
  reason: string;
  replacementSessionId: string;
  scope: CheckpointScope;
  state: CheckpointContextRotationState;
  threshold: number;
  usedTokens: number;
}): CheckpointContextRotationState {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.replacementSessionId,
    stage: {
      kind: 'no-successor',
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      reason: request.reason,
      replacementSessionId: request.replacementSessionId,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}

export function recordCheckpointFailure(request: {
  evidence: Readonly<Record<string, JsonPrimitive>>;
  fingerprint: CheckpointFingerprint | null;
  observedRecords: readonly CompletedWorkflowRecord[];
  reason: string;
  scope: CheckpointScope;
  sessionId: string;
  state: CheckpointContextRotationState;
}): CheckpointContextRotationState {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.sessionId,
    stage: {
      kind: 'failed-with-evidence',
      evidence: request.evidence,
      fingerprint: request.fingerprint,
      reason: request.reason
    }
  });
}

export function pruneCheckpointState(
  state: CheckpointContextRotationState,
  scopes: readonly CheckpointScope[]
): CheckpointContextRotationState {
  const allowed = new Set(sortCheckpointScopes(scopes).map((scope) => trackerKey(scope)));
  return {
    protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL,
    trackers: Object.fromEntries(Object.entries(state.trackers).filter(([key]) => allowed.has(key)))
  };
}
