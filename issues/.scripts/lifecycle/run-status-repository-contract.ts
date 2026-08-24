#!/usr/bin/env bun

import type { IssuePhaseRead, MergeCandidateEvidence, SeriesLeafPhaseRead } from './lifecycle-model';
import type { PresentRunStatusRead } from './run-status-model';
import type { CommitContainmentResult, RunStatusMigrateResult } from './repository-discovery';

export type MergeReconciliationResult =
  | {
      outcome: 'recorded';
      target: string;
      candidate: MergeCandidateEvidence;
      containment: Extract<CommitContainmentResult, { outcome: 'contained' }>;
      status: PresentRunStatusRead;
    }
  | { outcome: 'already-recorded'; target: string; status: PresentRunStatusRead }
  | {
      outcome: 'not-contained';
      target: string;
      candidate: MergeCandidateEvidence;
      containment: Extract<CommitContainmentResult, { outcome: 'not-contained' }>;
    }
  | { outcome: 'unverifiable'; target: string; candidate: MergeCandidateEvidence }
  | ({ outcome: 'command-error'; stage: 'candidate-capture' } & MergeCandidateCaptureDiagnostic)
  | {
      outcome: 'command-error';
      stage: 'containment';
      target: string;
      candidate: MergeCandidateEvidence;
      containment: Extract<CommitContainmentResult, { outcome: 'command-error' }>;
    };

// Clearing only removes a stale recorded candidate so the normal branch-ref capture can run again.
// It never names a commit, so the merge proof stays exactly what it was: a candidate read from the
// managed branch ref plus an ancestry check against HEAD.
export type MergeCandidateClearResult =
  | { outcome: 'cleared'; target: string; cleared: MergeCandidateEvidence }
  | { outcome: 'refused'; reason: 'already-landed' | 'no-candidate-recorded'; target: string }
  | {
      outcome: 'refused';
      reason: 'candidate-not-stale';
      target: string;
      candidate: MergeCandidateEvidence;
      containment: CommitContainmentResult;
    };

export interface BranchCommitResult {
  outcome: 'recorded' | 'branch-ref-missing' | 'command-error';
  branch: string;
  command: readonly string[];
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
  commit?: string;
}

export interface MergeCandidateCaptureDiagnostic {
  target: string;
  branch: string;
  controlRoot: string;
  command: readonly string[];
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
  blockedReason: string;
  remedy: string;
}

export type MergeCandidateEstablishmentResult =
  | { outcome: 'evidence'; evidence: MergeCandidateEvidence }
  | { outcome: 'command-error'; diagnostic: MergeCandidateCaptureDiagnostic };

export interface StatusMigrateAllEntry {
  target: IssuePhaseRead | SeriesLeafPhaseRead;
  result: RunStatusMigrateResult;
}

export interface StatusMigrateAllResult {
  results: StatusMigrateAllEntry[];
}

export const RUN_STATUS_LOCK_TIMEOUT_MS = 5_000;

export const RUN_STATUS_LOCK_RETRY_MS = 25;

export const RUN_STATUS_HOOK_DIR_ENV = 'LIFECYCLE_RUN_STATUS_HOOK_DIR';

export const RUN_STATUS_HOOK_TAG_ENV = 'LIFECYCLE_RUN_STATUS_HOOK_TAG';

export const RUN_STATUS_HOOK_STAGE_ENV = 'LIFECYCLE_RUN_STATUS_HOOK_STAGE';
