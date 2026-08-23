#!/usr/bin/env bun

import {
  type CheckpointSuccessorAttempt,
  type CheckpointSuccessorExpectation
} from '../../../../checkpoint-context-rotation';
import { type TranscriptEvidence } from '../../../../pair-orchestrator';
import { assert } from '../../watchdog-contract';
import { qualifyCheckpointSuccessor } from '../../checkpoint-policy';
import type { CheckpointConsumerSelfTestContext } from './checkpoint-self-test-context';
import { checkpointSnapshotRaw } from './poll-cycle-fixtures';

export interface CheckpointSuccessorSelfTestContext {
  attemptFixture: CheckpointSuccessorAttempt;
  expectedFixture: CheckpointSuccessorExpectation;
}

function usageTranscript(): TranscriptEvidence {
  return {
    kind: 'usage',
    usage: {
      model: 'claude-test',
      runtime: 'claude',
      sessionId: 'session-a',
      sourcePath: 'transcript.jsonl',
      tokens: 150
    }
  };
}

async function assertDeliveredSuccessor(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const result = await context.runCase({
    freshNextStep: 'unified.synthesize',
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: usageTranscript()
  });
  assert(
    result.counts.clear === 1 &&
      result.counts.successor === 1 &&
      result.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'successor-delivered',
    `expected one unchanged same-slot successor delivery: ${JSON.stringify({ counts: result.counts, stage: result.state.trackers['issue:checkpoint-fixture|a']?.stage })}`
  );
}

async function assertDecisionDrift(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const changedAction = await context.runCase({
    freshNextStep: 'planning.position.a',
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: usageTranscript()
  });
  assert(
    changedAction.counts.successor === 0 &&
      changedAction.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'no-successor',
    'expected changed successor decision to remain clear-only'
  );
  const changedPhase = await context.runCase({
    freshNextStep: 'unified.synthesize',
    freshPhase: 'P-synth',
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: usageTranscript()
  });
  assert(
    changedPhase.counts.successor === 0 &&
      changedPhase.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'no-successor' &&
      changedPhase.state.trackers['issue:checkpoint-fixture|a']?.stage?.reason === 'phase-changed-during-clear',
    'expected phase drift to remain clear-only'
  );
}

async function assertUnavailableSuccessors(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const absent = await context.runCase({
    freshStatusAbsent: true,
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: usageTranscript()
  });
  assert(
    absent.counts.successor === 0 &&
      absent.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'no-successor',
    'expected absent successor state to remain clear-only'
  );
  for (const nextStep of ['operator.answers.wait', 'implementation.position.b'] as const) {
    const result = await context.runCase({
      freshNextStep: nextStep,
      initialNextStep: 'unified.synthesize',
      records: context.successorRecords,
      snapshot: checkpointSnapshotRaw(context.root, {}),
      transcript: usageTranscript()
    });
    assert(
      result.counts.successor === 0 &&
        result.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'no-successor',
      `expected ${nextStep} successor to remain clear-only`
    );
  }
}

function assertQualificationPolicy(expectedFixture: CheckpointSuccessorExpectation): void {
  const changed = qualifyCheckpointSuccessor({
    decision: {
      actions: [{ id: 'planning-position-a', kind: 'standard', semanticKey: 'planning_position', slot: 'a' }],
      kind: 'dispatch'
    },
    expected: expectedFixture,
    freshPhase: 'P-draft',
    slot: 'a'
  });
  assert(
    changed.kind === 'no-successor' && changed.reason === 'action-changed-during-clear',
    'expected same-slot action identity drift to refuse successor delivery'
  );
  for (const decision of [
    { kind: 'terminal', reason: 'terminal-fixture' },
    { kind: 'stale', reason: 'stale-fixture' }
  ] as const) {
    assert(
      qualifyCheckpointSuccessor({ decision, expected: expectedFixture, freshPhase: 'P-draft', slot: 'a' }).kind ===
        'no-successor',
      `expected ${decision.kind} decision to refuse successor delivery`
    );
  }
}

export async function runCheckpointSuccessorSelfTests(
  context: CheckpointConsumerSelfTestContext
): Promise<CheckpointSuccessorSelfTestContext> {
  await assertDeliveredSuccessor(context);
  await assertDecisionDrift(context);
  await assertUnavailableSuccessors(context);
  const expectedFixture: CheckpointSuccessorExpectation = {
    actionId: 'unified-synthesize',
    phase: 'P-draft',
    semanticKey: 'unified_synthesize'
  };
  const attemptFixture: CheckpointSuccessorAttempt = {
    actionId: expectedFixture.actionId,
    semanticKey: expectedFixture.semanticKey
  };
  assertQualificationPolicy(expectedFixture);
  return { attemptFixture, expectedFixture };
}
