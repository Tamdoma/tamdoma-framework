#!/usr/bin/env bun

import {
  emptyCheckpointContextRotationState,
  evaluateCheckpointOpportunity,
  ownedCompletedWorkflowRecords,
  recordCheckpointObservation,
  recordClearAdoption,
  recordClearRequested,
  type CheckpointContextRotationState,
  type CheckpointFingerprint
} from '../../../../checkpoint-context-rotation';
import { targetKey, type TranscriptEvidence } from '../../../../pair-orchestrator';
import {
  advanceMonitorEpoch,
  bindMonitorWatcher,
  emptyIssueMasterMonitorEpochState,
  monitorBinding,
  slotBindingKey,
  slotSuccessorWatcherKey,
  type MonitorEpochState
} from '../../../monitor-epochs';
import { assert } from '../../watchdog-contract';
import { checkpointScope } from '../../watchdog-infrastructure';
import type { CheckpointConsumerSelfTestContext } from './checkpoint-self-test-context';
import type { CheckpointSuccessorSelfTestContext } from './checkpoint-successor-self-test';
import { checkpointSnapshotRaw } from './poll-cycle-fixtures';

const TRACKER_KEY = 'issue:checkpoint-fixture|a';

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

interface AdoptedFixture {
  checkpointState: CheckpointContextRotationState;
  clearRequestedState: CheckpointContextRotationState;
  epochState: MonitorEpochState;
}

// The persisted shape a watchdog restart finds after an acknowledged clear: the slot's
// successor watcher bound to the epoch that clear opened.
function adoptedFixture(
  context: CheckpointConsumerSelfTestContext,
  successor: CheckpointSuccessorSelfTestContext
): AdoptedFixture {
  const scope = checkpointScope(context.target, 'a');
  const observedRecords = ownedCompletedWorkflowRecords(context.successorRecords, 'a');
  const key = targetKey(context.targetRef);
  const fingerprint: CheckpointFingerprint = {
    record: observedRecords[0],
    sessionId: 'session-a1',
    slot: 'a',
    targetKey: key
  };
  const baseline = evaluateCheckpointOpportunity({
    completedRecords: [],
    scope,
    sessionId: 'session-a1',
    state: emptyCheckpointContextRotationState()
  }).state;
  const clearRequestedState = recordClearRequested({
    expectedSuccessor: successor.expectedFixture,
    fingerprint,
    observedRecords,
    scope,
    state: recordCheckpointObservation({
      disposition: 'above-threshold',
      fingerprint,
      observedRecords,
      scope,
      state: baseline,
      threshold: 150,
      usedTokens: 150
    }),
    threshold: 150,
    usedTokens: 150
  });
  const advanced = advanceMonitorEpoch(emptyIssueMasterMonitorEpochState(), {
    at: '2026-08-01T00:00:00.000Z',
    bindingKey: slotBindingKey(key, 'a'),
    cause: 'acknowledged-clear',
    paneId: 'pane-a',
    sessionId: 'session-a2'
  });
  return {
    checkpointState: recordClearAdoption({
      expectedSuccessor: successor.expectedFixture,
      fingerprint,
      observedRecords,
      replacementSessionId: 'session-a2',
      scope,
      state: clearRequestedState,
      threshold: 150,
      usedTokens: 150
    }),
    clearRequestedState,
    epochState: bindMonitorWatcher(advanced, {
      at: '2026-08-01T00:00:00.000Z',
      bindingKey: slotBindingKey(key, 'a'),
      expectedAction: successor.expectedFixture.semanticKey,
      paneId: 'pane-a',
      sessionId: 'session-a2',
      targetKey: key,
      watcherKey: slotSuccessorWatcherKey(key, 'a'),
      workspaceId: 'ws'
    })
  };
}

async function assertStaleSuccessorRetires(
  context: CheckpointConsumerSelfTestContext,
  fixture: AdoptedFixture
): Promise<void> {
  const result = await context.runCase({
    checkpointState: fixture.checkpointState,
    freshNextStep: 'unified.synthesize',
    initialNextStep: 'unified.synthesize',
    monitorEpochState: fixture.epochState,
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, { sessionId: 'session-a3' }),
    transcript: usageTranscript(150)
  });
  const stage = result.state.trackers[TRACKER_KEY]?.stage;
  assert(
    result.counts.clear === 0 &&
      result.counts.successor === 0 &&
      stage?.kind === 'no-successor' &&
      stage.reason === 'monitor-retired:epoch-advanced',
    `expected a rotated slot to retire its predecessor successor monitor without dispatch: ${JSON.stringify({ counts: result.counts, stage })}`
  );
  assert(
    monitorBinding(result.epochs, slotBindingKey(targetKey(context.targetRef), 'a'))?.epoch === 2,
    'expected the unannounced rotation to advance the slot epoch exactly once'
  );
}

async function assertLiveSuccessorStillDispatches(
  context: CheckpointConsumerSelfTestContext,
  fixture: AdoptedFixture
): Promise<void> {
  const result = await context.runCase({
    checkpointState: fixture.checkpointState,
    freshNextStep: 'unified.synthesize',
    initialNextStep: 'unified.synthesize',
    monitorEpochState: fixture.epochState,
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, { sessionId: 'session-a2' }),
    transcript: usageTranscript(150)
  });
  assert(
    result.counts.successor === 1 && result.state.trackers[TRACKER_KEY]?.stage?.kind === 'successor-delivered',
    `expected an unrotated slot to keep its live successor monitor: ${JSON.stringify({ counts: result.counts, stage: result.state.trackers[TRACKER_KEY]?.stage })}`
  );
}

async function assertEpochAdvancesOncePerAcknowledgedClear(
  context: CheckpointConsumerSelfTestContext,
  fixture: AdoptedFixture
): Promise<void> {
  const bindingKey = slotBindingKey(targetKey(context.targetRef), 'a');
  const submitted = await context.runCase({
    checkpointState: fixture.clearRequestedState,
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: usageTranscript(150)
  });
  assert(
    submitted.counts.clear === 0 && monitorBinding(submitted.epochs, bindingKey) === null,
    'expected an unacknowledged clear submission to open no epoch'
  );
  const acknowledged = await context.runCase({
    freshNextStep: 'unified.synthesize',
    initialNextStep: 'unified.synthesize',
    records: context.successorRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: usageTranscript(150)
  });
  assert(
    acknowledged.counts.clear === 1 && monitorBinding(acknowledged.epochs, bindingKey)?.epoch === 1,
    `expected one acknowledged clear to open exactly one epoch: ${JSON.stringify({ counts: acknowledged.counts, bindings: acknowledged.epochs.bindings })}`
  );
}

export async function runCheckpointMonitorEpochSelfTests(
  context: CheckpointConsumerSelfTestContext,
  successor: CheckpointSuccessorSelfTestContext
): Promise<void> {
  const fixture = adoptedFixture(context, successor);
  await assertStaleSuccessorRetires(context, fixture);
  await assertLiveSuccessorStillDispatches(context, fixture);
  await assertEpochAdvancesOncePerAcknowledgedClear(context, fixture);
}
