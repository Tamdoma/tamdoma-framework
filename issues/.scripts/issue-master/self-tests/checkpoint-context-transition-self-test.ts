import { assert } from '../checkpoint-context-codec';
import {
  classifyBootstrapEvidence,
  recordClearAdoption,
  recordNoSuccessor,
  recordSuccessorAttempt,
  recordSuccessorDelivered
} from '../checkpoint-context-policy';
import type { CheckpointScenario } from './checkpoint-context-scenario-self-test';

function assertIllegalTransition(callback: () => void, message: string): void {
  let rejected = false;
  try {
    callback();
  } catch (error) {
    rejected = error instanceof Error && error.message.includes('Illegal checkpoint transition');
  }
  assert(rejected, message);
}

function assertDeliveryRequiresAttempt(scenario: CheckpointScenario): void {
  assertIllegalTransition(
    () =>
      recordSuccessorDelivered({
        attempt: { actionId: 'check-review-a', semanticKey: 'check_review' },
        expectedSuccessor: scenario.expectedSuccessor,
        fingerprint: scenario.fingerprint,
        observedRecords: scenario.baselineRecords,
        replacementSessionId: 'session-a2',
        scope: scenario.scopeA,
        state: scenario.cleared,
        threshold: 150,
        usedTokens: 300
      }),
    'expected delivery without a persisted attempt to be rejected'
  );
}

function assertTransitionOrdering(scenario: CheckpointScenario): void {
  assertIllegalTransition(
    () =>
      recordClearAdoption({
        expectedSuccessor: scenario.expectedSuccessor,
        fingerprint: scenario.fingerprint,
        observedRecords: scenario.baselineRecords,
        replacementSessionId: 'session-a2',
        scope: scenario.scopeA,
        state: scenario.aboveObserved,
        threshold: 150,
        usedTokens: 300
      }),
    'expected clear adoption before clear request rejection'
  );
  assertIllegalTransition(
    () =>
      recordSuccessorAttempt({
        attempt: { actionId: scenario.expectedSuccessor.actionId, semanticKey: scenario.expectedSuccessor.semanticKey },
        expectedSuccessor: scenario.expectedSuccessor,
        fingerprint: scenario.fingerprint,
        observedRecords: scenario.baselineRecords,
        replacementSessionId: 'session-a2',
        scope: scenario.scopeA,
        state: scenario.clearRequested,
        threshold: 150,
        usedTokens: 300
      }),
    'expected successor attempt before clear adoption rejection'
  );
  assertIllegalTransition(
    () =>
      recordNoSuccessor({
        expectedSuccessor: scenario.expectedSuccessor,
        fingerprint: scenario.fingerprint,
        observedRecords: scenario.baselineRecords,
        reason: 'changed',
        replacementSessionId: 'session-a2',
        scope: scenario.scopeA,
        state: scenario.attempting,
        threshold: 150,
        usedTokens: 300
      }),
    'expected no-successor after a persisted attempt rejection'
  );
}

function assertBootstrapEvidence(): void {
  assert(
    classifyBootstrapEvidence({ kind: 'bound-bootstrap' }, { kind: 'bootstrap-pending' }) === 'proven-fresh',
    'expected bound bootstrap proof'
  );
  assert(
    classifyBootstrapEvidence({ kind: 'just-cleared' }, { kind: 'bootstrap-pending' }) === 'proven-fresh',
    'expected just-cleared bootstrap proof'
  );
  assert(
    classifyBootstrapEvidence({ kind: 'none' }, { kind: 'bootstrap-pending' }) === 'unproven',
    'expected unproven bootstrap refusal'
  );
  assert(
    classifyBootstrapEvidence(
      { kind: 'none' },
      {
        kind: 'usage',
        usage: {
          model: 'claude-test',
          runtime: 'claude',
          sessionId: 'session-a',
          sourcePath: 'transcript.jsonl',
          tokens: 1
        }
      }
    ) === 'usage',
    'expected usage evidence to bypass bootstrap proof'
  );
}

export function runCheckpointTransitionSelfTests(scenario: CheckpointScenario): void {
  assertDeliveryRequiresAttempt(scenario);
  assertTransitionOrdering(scenario);
  assertBootstrapEvidence();
}
