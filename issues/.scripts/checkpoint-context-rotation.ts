#!/usr/bin/env bun

export {
  CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY,
  CHECKPOINT_CONTEXT_ROTATION_PROTOCOL
} from './issue-master/checkpoint-context-model';
export {
  emptyCheckpointContextRotationState,
  parseCheckpointContextRotationState,
  writeCheckpointContextRotationState
} from './issue-master/checkpoint-context-state';
export type {
  BootstrapFreshnessProof,
  CheckpointContextRotationState,
  CheckpointFingerprint,
  CheckpointObservedStage,
  CheckpointOpportunity,
  CheckpointScope,
  CheckpointStage,
  CheckpointSuccessorAttempt,
  CheckpointSuccessorExpectation,
  CheckpointTracker,
  CompletedWorkflowRecord
} from './issue-master/checkpoint-context-model';
export {
  classifyBootstrapEvidence,
  evaluateCheckpointOpportunity,
  ownedCompletedWorkflowRecords,
  pruneCheckpointState,
  recordCheckpointFailure,
  recordCheckpointObservation,
  recordClearAdoption,
  recordClearRequested,
  recordNoSuccessor,
  recordSuccessorAttempt,
  recordSuccessorDelivered,
  shouldRotateAtThreshold,
  sortCheckpointScopes
} from './issue-master/checkpoint-context-policy';

if (import.meta.main && process.argv.includes('--self-test')) {
  const { runSelfTest } = await import('./issue-master/checkpoint-context-self-test');
  runSelfTest();
}
