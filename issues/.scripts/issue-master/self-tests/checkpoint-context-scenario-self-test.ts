import { issueTarget } from '../checkpoint-context-benchmark';
import { assert } from '../checkpoint-context-codec';
import type {
  CheckpointContextRotationState,
  CheckpointFingerprint,
  CheckpointScope,
  CheckpointSuccessorExpectation,
  CompletedWorkflowRecord
} from '../checkpoint-context-model';
import {
  evaluateCheckpointOpportunity,
  ownedCompletedWorkflowRecords,
  recordCheckpointObservation,
  recordClearAdoption,
  recordClearRequested,
  recordNoSuccessor,
  recordSuccessorAttempt,
  recordSuccessorDelivered,
  shouldRotateAtThreshold
} from '../checkpoint-context-policy';
import { emptyCheckpointContextRotationState } from '../checkpoint-context-state';

export interface CheckpointScenario {
  aboveObserved: CheckpointContextRotationState;
  attempting: CheckpointContextRotationState;
  baselineRecords: readonly CompletedWorkflowRecord[];
  belowThreshold: CheckpointContextRotationState;
  cleared: CheckpointContextRotationState;
  clearRequested: CheckpointContextRotationState;
  expectedSuccessor: CheckpointSuccessorExpectation;
  fingerprint: CheckpointFingerprint;
  laterFingerprint: CheckpointFingerprint;
  scopeA: CheckpointScope;
  scopeB: CheckpointScope;
}

interface BaselineScenario {
  baselineRecords: readonly CompletedWorkflowRecord[];
  baselineState: CheckpointContextRotationState;
  fingerprint: CheckpointFingerprint;
  observedRecords: readonly CompletedWorkflowRecord[];
}

interface ObservationScenario extends BaselineScenario {
  aboveObserved: CheckpointContextRotationState;
  belowThreshold: CheckpointContextRotationState;
  laterFingerprint: CheckpointFingerprint;
}

function createBaselineScenario(scope: CheckpointScope): BaselineScenario {
  const baselineRecords = ownedCompletedWorkflowRecords({ 'planning.position.a': 'complete' }, 'a');
  const baseline = evaluateCheckpointOpportunity({
    completedRecords: baselineRecords,
    scope,
    sessionId: 'session-a1',
    state: emptyCheckpointContextRotationState()
  });
  assert(baseline.kind === 'baseline', 'expected first observation baseline');
  const repeated = evaluateCheckpointOpportunity({
    completedRecords: baselineRecords,
    scope,
    sessionId: 'session-a1',
    state: baseline.state
  });
  assert(repeated.kind === 'none', 'expected repeated poll noop');
  const observedRecords = ownedCompletedWorkflowRecords(
    { 'planning.position.a': 'complete', 'planning.rebuttal.round1.a': 'complete' },
    'a'
  );
  const oneDelta = evaluateCheckpointOpportunity({
    completedRecords: observedRecords,
    scope,
    sessionId: 'session-a1',
    state: baseline.state
  });
  assert(oneDelta.kind === 'newly-completed', 'expected one delta candidate');
  assert(oneDelta.fingerprint.record.key === 'planning.rebuttal.round1.a', 'expected rebuttal delta fingerprint');
  return { baselineRecords, baselineState: baseline.state, fingerprint: oneDelta.fingerprint, observedRecords };
}

function createObservationScenario(scope: CheckpointScope, baseline: BaselineScenario): ObservationScenario {
  const belowThreshold = recordCheckpointObservation({
    disposition: 'below-threshold',
    fingerprint: baseline.fingerprint,
    observedRecords: baseline.observedRecords,
    scope,
    state: baseline.baselineState,
    threshold: 150,
    usedTokens: 100
  });
  assert(
    belowThreshold.trackers['issue:alpha|a']?.stage?.kind === 'checkpoint-observed',
    'expected checkpoint observation stage'
  );
  assert(shouldRotateAtThreshold(150, 150), 'expected inclusive threshold');
  assert(shouldRotateAtThreshold(151, 150), 'expected above threshold rotation');
  assert(!shouldRotateAtThreshold(149, 150), 'expected below threshold noop');
  const laterRecords = ownedCompletedWorkflowRecords(
    {
      'planning.position.a': 'complete',
      'planning.rebuttal.round1.a': 'complete',
      'planning.rebuttal.round2.classify': 'not-required'
    },
    'a'
  );
  const later = evaluateCheckpointOpportunity({
    completedRecords: laterRecords,
    scope,
    sessionId: 'session-a1',
    state: belowThreshold
  });
  assert(later.kind === 'newly-completed', 'expected a later record after a consumed checkpoint');
  assert(later.fingerprint.record.key === 'planning.rebuttal.round2.classify', 'expected later record fingerprint');
  const multi = evaluateCheckpointOpportunity({
    completedRecords: ownedCompletedWorkflowRecords(
      {
        'planning.position.a': 'complete',
        'planning.rebuttal.round1.a': 'complete',
        'planning.synthesize': 'complete'
      },
      'a'
    ),
    scope,
    sessionId: 'session-a1',
    state: baseline.baselineState
  });
  assert(multi.kind === 'multiple-delta' && multi.added.length === 2, 'expected multiple delta refusal');
  const aboveObserved = recordCheckpointObservation({
    disposition: 'above-threshold',
    fingerprint: baseline.fingerprint,
    observedRecords: baseline.observedRecords,
    scope,
    state: baseline.baselineState,
    threshold: 150,
    usedTokens: 300
  });
  return { ...baseline, aboveObserved, belowThreshold, laterFingerprint: later.fingerprint };
}

function createClearScenario(
  scope: CheckpointScope,
  observation: ObservationScenario,
  expectedSuccessor: CheckpointSuccessorExpectation
): { cleared: CheckpointContextRotationState; clearRequested: CheckpointContextRotationState } {
  const stage = observation.aboveObserved.trackers['issue:alpha|a']?.stage;
  assert(
    stage?.kind === 'checkpoint-observed' && stage.disposition === 'above-threshold',
    'expected above-threshold observation before clear request'
  );
  const pending = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: 'session-a1',
    state: observation.aboveObserved
  });
  assert(
    pending.kind === 'clear-pending' && pending.usedTokens === 300,
    'expected restart continuation from a durable above-threshold observation'
  );
  const clearRequested = recordClearRequested({
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    scope,
    state: observation.aboveObserved,
    threshold: 150,
    usedTokens: 300
  });
  const ambiguous = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: 'session-a1',
    state: clearRequested
  });
  assert(ambiguous.kind === 'clear-ambiguous', 'expected same-session clear ambiguity');
  const replacement = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: 'session-a2',
    state: clearRequested
  });
  assert(
    replacement.kind === 'replacement-session' && replacement.replacementSessionId === 'session-a2',
    'expected replacement session reconciliation'
  );
  const cleared = recordClearAdoption({
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    replacementSessionId: 'session-a2',
    scope,
    state: clearRequested,
    threshold: 150,
    usedTokens: 300
  });
  return { cleared, clearRequested };
}

function createSuccessorScenario(
  scope: CheckpointScope,
  observation: ObservationScenario,
  clear: ReturnType<typeof createClearScenario>,
  expectedSuccessor: CheckpointSuccessorExpectation
): CheckpointContextRotationState {
  const pending = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: 'session-a2',
    state: clear.cleared
  });
  assert(pending.kind === 'successor-pending', 'expected successor continuation after clear');
  const attempt = { actionId: 'check-review-a', semanticKey: 'check_review' };
  const attempting = recordSuccessorAttempt({
    attempt,
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    replacementSessionId: 'session-a2',
    scope,
    state: clear.cleared,
    threshold: 150,
    usedTokens: 300
  });
  const ambiguous = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: 'session-a2',
    state: attempting
  });
  assert(ambiguous.kind === 'successor-ambiguous', 'expected pending successor ambiguity to refuse resend');
  const delivered = recordSuccessorDelivered({
    attempt,
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    replacementSessionId: 'session-a2',
    scope,
    state: attempting,
    threshold: 150,
    usedTokens: 300
  });
  assert(
    delivered.trackers['issue:alpha|a']?.stage?.kind === 'successor-delivered',
    'expected delivered successor terminal stage'
  );
  const noSuccessor = recordNoSuccessor({
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    reason: 'operator-gate',
    replacementSessionId: 'session-a2',
    scope,
    state: clear.cleared,
    threshold: 150,
    usedTokens: 300
  });
  assert(noSuccessor.trackers['issue:alpha|a']?.stage?.kind === 'no-successor', 'expected no-successor terminal stage');
  return attempting;
}

export function createCheckpointScenario(): CheckpointScenario {
  const scopeA: CheckpointScope = { slot: 'a', target: issueTarget('alpha') };
  const scopeB: CheckpointScope = { slot: 'b', target: issueTarget('beta') };
  const expectedSuccessor: CheckpointSuccessorExpectation = {
    actionId: 'check-review-a',
    phase: 'C-ready',
    semanticKey: 'check_review'
  };
  const observation = createObservationScenario(scopeA, createBaselineScenario(scopeA));
  const clear = createClearScenario(scopeA, observation, expectedSuccessor);
  const attempting = createSuccessorScenario(scopeA, observation, clear, expectedSuccessor);
  return {
    aboveObserved: observation.aboveObserved,
    attempting,
    baselineRecords: observation.baselineRecords,
    belowThreshold: observation.belowThreshold,
    cleared: clear.cleared,
    clearRequested: clear.clearRequested,
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    laterFingerprint: observation.laterFingerprint,
    scopeA,
    scopeB
  };
}
