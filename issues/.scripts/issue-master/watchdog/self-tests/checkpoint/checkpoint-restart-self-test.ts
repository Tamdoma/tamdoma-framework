#!/usr/bin/env bun

import {
  emptyCheckpointContextRotationState,
  evaluateCheckpointOpportunity,
  ownedCompletedWorkflowRecords,
  recordCheckpointObservation,
  recordClearAdoption,
  recordClearRequested,
  recordSuccessorAttempt,
  recordSuccessorDelivered,
  type CheckpointContextRotationState,
  type CheckpointFingerprint
} from '../../../../checkpoint-context-rotation';
import { targetKey, type TranscriptEvidence } from '../../../../pair-orchestrator';
import { assert } from '../../watchdog-contract';
import { checkpointScope } from '../../watchdog-infrastructure';
import type { CheckpointConsumerSelfTestContext } from './checkpoint-self-test-context';
import type { CheckpointSuccessorSelfTestContext } from './checkpoint-successor-self-test';
import { checkpointSnapshotRaw } from './poll-cycle-fixtures';

interface RestartStates {
  attempting: CheckpointContextRotationState;
  clearRequested: CheckpointContextRotationState;
  cleared: CheckpointContextRotationState;
  delivered: CheckpointContextRotationState;
  observed: CheckpointContextRotationState;
}

function usageTranscript(tokens: number): TranscriptEvidence {
  return {
    kind: 'usage',
    usage: {
      model: 'claude-test',
      runtime: 'claude',
      sessionId: 'session-a',
      sourcePath: 'transcript.jsonl',
      tokens
    }
  };
}

function createRestartStates(
  context: CheckpointConsumerSelfTestContext,
  successor: CheckpointSuccessorSelfTestContext
): RestartStates {
  const scope = checkpointScope(context.target, 'a');
  const observedRecords = ownedCompletedWorkflowRecords(context.successorRecords, 'a');
  const baseline = evaluateCheckpointOpportunity({
    completedRecords: [],
    scope,
    sessionId: 'session-a1',
    state: emptyCheckpointContextRotationState()
  }).state;
  const fingerprint: CheckpointFingerprint = {
    record: observedRecords[0],
    sessionId: 'session-a1',
    slot: 'a',
    targetKey: targetKey(context.targetRef)
  };
  const observed = recordCheckpointObservation({
    disposition: 'above-threshold',
    fingerprint,
    observedRecords,
    scope,
    state: baseline,
    threshold: 150,
    usedTokens: 150
  });
  const clearRequested = recordClearRequested({
    expectedSuccessor: successor.expectedFixture,
    fingerprint,
    observedRecords,
    scope,
    state: observed,
    threshold: 150,
    usedTokens: 150
  });
  const cleared = recordClearAdoption({
    expectedSuccessor: successor.expectedFixture,
    fingerprint,
    observedRecords,
    replacementSessionId: 'session-a2',
    scope,
    state: clearRequested,
    threshold: 150,
    usedTokens: 150
  });
  const attempting = recordSuccessorAttempt({
    attempt: successor.attemptFixture,
    expectedSuccessor: successor.expectedFixture,
    fingerprint,
    observedRecords,
    replacementSessionId: 'session-a2',
    scope,
    state: cleared,
    threshold: 150,
    usedTokens: 150
  });
  const delivered = recordSuccessorDelivered({
    attempt: successor.attemptFixture,
    expectedSuccessor: successor.expectedFixture,
    fingerprint,
    observedRecords,
    replacementSessionId: 'session-a2',
    scope,
    state: attempting,
    threshold: 150,
    usedTokens: 150
  });
  return { attempting, cleared, clearRequested, delivered, observed };
}

async function assertObservationRestart(
  context: CheckpointConsumerSelfTestContext,
  states: RestartStates
): Promise<void> {
  const result = await context.runCase({
    checkpointState: states.observed,
    freshNextStep: 'unified.synthesize',
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: usageTranscript(1)
  });
  assert(
    result.counts.clear === 1 && result.counts.successor === 1 && result.counts.transcript === 0,
    'expected durable observation restart to continue without re-reading stale usage'
  );
}

async function assertClearRestart(context: CheckpointConsumerSelfTestContext, states: RestartStates): Promise<void> {
  const result = await context.runCase({
    checkpointState: states.clearRequested,
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: usageTranscript(150)
  });
  assert(
    result.counts.clear === 0 && result.counts.successor === 0,
    'expected persisted clear-requested boundary to prevent blind clear retry'
  );
}

async function assertReplacementRestart(
  context: CheckpointConsumerSelfTestContext,
  states: RestartStates
): Promise<void> {
  const result = await context.runCase({
    checkpointState: states.clearRequested,
    freshNextStep: 'unified.synthesize',
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, { sessionId: 'session-a2' }),
    transcript: usageTranscript(150)
  });
  assert(
    result.counts.clear === 0 &&
      result.counts.successor === 1 &&
      result.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'successor-delivered',
    `expected replacement-session restart reconciliation with one successor: ${JSON.stringify({ counts: result.counts, stage: result.state.trackers['issue:checkpoint-fixture|a']?.stage })}`
  );
}

async function assertTerminalRestarts(
  context: CheckpointConsumerSelfTestContext,
  states: RestartStates
): Promise<void> {
  const adoption = await context.runCase({
    checkpointState: states.cleared,
    freshNextStep: 'unified.synthesize',
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, { sessionId: 'session-a2' }),
    transcript: usageTranscript(150)
  });
  assert(
    adoption.counts.clear === 0 && adoption.counts.successor === 1,
    'expected cleared restart continuation with one successor'
  );
  for (const [name, checkpointState] of [
    ['attempt', states.attempting],
    ['delivered', states.delivered]
  ] as const) {
    const result = await context.runCase({
      checkpointState,
      initialNextStep: 'unified.synthesize',
      records: context.successorRecords,
      snapshot: checkpointSnapshotRaw(context.root, { sessionId: 'session-a2' }),
      transcript: usageTranscript(150)
    });
    assert(
      result.counts.clear === 0 && result.counts.successor === 0,
      `expected persisted ${name} restart to prevent destructive transport`
    );
  }
}

export async function runCheckpointRestartSelfTests(
  context: CheckpointConsumerSelfTestContext,
  successor: CheckpointSuccessorSelfTestContext
): Promise<void> {
  const states = createRestartStates(context, successor);
  await assertObservationRestart(context, states);
  await assertClearRestart(context, states);
  await assertReplacementRestart(context, states);
  await assertTerminalRestarts(context, states);
}
