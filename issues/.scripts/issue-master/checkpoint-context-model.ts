import type { IssuePhase, WorkflowRunStatusRecordKey, WorkflowRunStatusRecordValue } from '../lifecycle';
import type { Slot, TargetRef } from '../pair-orchestrator';

export type JsonPrimitive = boolean | null | number | string;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export const CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY = 'checkpoint_context_rotation';
export const CHECKPOINT_CONTEXT_ROTATION_PROTOCOL = 'checkpoint-context-rotation/v1';

export interface CompletedWorkflowRecord {
  key: WorkflowRunStatusRecordKey;
  value: WorkflowRunStatusRecordValue;
}

export interface CheckpointScope {
  slot: Slot;
  target: TargetRef;
}

export interface CheckpointFingerprint {
  record: CompletedWorkflowRecord;
  sessionId: string;
  slot: Slot;
  targetKey: string;
}

export interface CheckpointSuccessorAttempt {
  actionId: string;
  semanticKey: string;
}

export interface CheckpointSuccessorExpectation extends CheckpointSuccessorAttempt {
  phase: IssuePhase;
}

export type CheckpointObservedStage =
  | {
      kind: 'checkpoint-observed';
      disposition: 'above-threshold' | 'below-threshold';
      fingerprint: CheckpointFingerprint;
      threshold: number;
      usedTokens: number;
    }
  | {
      kind: 'checkpoint-observed';
      disposition: 'proven-fresh';
      fingerprint: CheckpointFingerprint;
      threshold: number;
      usedTokens?: never;
    };

export type CheckpointStage =
  | CheckpointObservedStage
  | {
      kind: 'clear-requested';
      expectedSuccessor: CheckpointSuccessorExpectation | null;
      fingerprint: CheckpointFingerprint;
      threshold: number;
      usedTokens: number;
    }
  | {
      kind: 'cleared-with-replacement-session';
      expectedSuccessor: CheckpointSuccessorExpectation | null;
      fingerprint: CheckpointFingerprint;
      replacementSessionId: string;
      successorAttempt: CheckpointSuccessorAttempt | null;
      threshold: number;
      usedTokens: number;
    }
  | {
      kind: 'successor-delivered';
      attempt: CheckpointSuccessorAttempt;
      expectedSuccessor: CheckpointSuccessorExpectation;
      fingerprint: CheckpointFingerprint;
      replacementSessionId: string;
      threshold: number;
      usedTokens: number;
    }
  | {
      kind: 'no-successor';
      expectedSuccessor: CheckpointSuccessorExpectation | null;
      fingerprint: CheckpointFingerprint;
      reason: string;
      replacementSessionId: string;
      threshold: number;
      usedTokens: number;
    }
  | {
      kind: 'failed-with-evidence';
      evidence: Readonly<Record<string, JsonPrimitive>>;
      fingerprint: CheckpointFingerprint | null;
      reason: string;
    };

export interface CheckpointTracker {
  observedRecords: readonly CompletedWorkflowRecord[];
  sessionId: string;
  stage: CheckpointStage | null;
}

export interface CheckpointContextRotationState {
  protocol: typeof CHECKPOINT_CONTEXT_ROTATION_PROTOCOL;
  trackers: Readonly<Record<string, CheckpointTracker>>;
}

export type CheckpointOpportunity =
  | { kind: 'baseline'; state: CheckpointContextRotationState }
  | {
      kind: 'clear-pending';
      fingerprint: CheckpointFingerprint;
      state: CheckpointContextRotationState;
      threshold: number;
      usedTokens: number;
    }
  | { kind: 'clear-ambiguous'; fingerprint: CheckpointFingerprint; state: CheckpointContextRotationState }
  | { kind: 'multiple-delta'; added: readonly CompletedWorkflowRecord[]; state: CheckpointContextRotationState }
  | { kind: 'newly-completed'; fingerprint: CheckpointFingerprint; state: CheckpointContextRotationState }
  | { kind: 'none'; state: CheckpointContextRotationState }
  | {
      kind: 'replacement-session';
      fingerprint: CheckpointFingerprint;
      replacementSessionId: string;
      state: CheckpointContextRotationState;
    }
  | {
      kind: 'successor-ambiguous';
      attempt: CheckpointSuccessorAttempt;
      fingerprint: CheckpointFingerprint;
      replacementSessionId: string;
      state: CheckpointContextRotationState;
    }
  | {
      kind: 'successor-pending';
      fingerprint: CheckpointFingerprint;
      replacementSessionId: string;
      state: CheckpointContextRotationState;
    };

export type BootstrapFreshnessProof = { kind: 'bound-bootstrap' } | { kind: 'just-cleared' } | { kind: 'none' };

export interface CheckpointTrackerRecord {
  observedRecords: readonly CompletedWorkflowRecord[];
  sessionId: string;
  stage: CheckpointStage | null;
}
