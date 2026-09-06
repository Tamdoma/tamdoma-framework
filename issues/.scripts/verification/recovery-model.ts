#!/usr/bin/env bun

import type { RunStatusToken } from '../lifecycle/lifecycle-model';

export const TASK_RECOVERY_PROTOCOL = 'task-recovery/v1' as const;

export const TASK_RECOVERY_DIRECTORY = 'issues/run/task-recovery';

// The packet's own vocabulary, deliberately coarser than `execution-policy.ts`'s `ExecutionRole`:
// a packet answers "who was holding this step" for a resuming parent, and the three answers below
// are the only ones a recovery decision distinguishes. Importing the driver's role union instead
// would point the lifecycle-independent recovery domain at the pair driver, which chunk 06 is about
// to point back at this store.
export const TASK_RECOVERY_ROLES = ['implementer', 'qa', 'reviewer'] as const;

export type TaskRecoveryRole = (typeof TASK_RECOVERY_ROLES)[number];

export const TASK_RECOVERY_STATUSES = ['working', 'interrupted', 'failed', 'completed'] as const;

export type TaskRecoveryStatus = (typeof TASK_RECOVERY_STATUSES)[number];

export const TASK_RECOVERY_FINDING_SEVERITIES = ['blocking', 'material', 'advisory'] as const;

export type TaskRecoveryFindingSeverity = (typeof TASK_RECOVERY_FINDING_SEVERITIES)[number];

export interface TaskRecoveryFinding {
  id: string;
  severity: TaskRecoveryFindingSeverity;
  surface: string;
  summary: string;
  smallestRemedy?: string;
}

export interface TaskRecoveryPacket {
  protocol: typeof TASK_RECOVERY_PROTOCOL;
  targetKey: string;
  semanticStep: RunStatusToken;
  role: TaskRecoveryRole;
  parentSessionId?: string;
  workerSessionId?: string;
  status: TaskRecoveryStatus;
  planPath: string;
  planHash: string;
  diffFingerprint: string;
  // The commit the work started from, carried forward across every refresh, and the newest commit
  // that already captured part of it. `headCommit` stays absent until a commit lands on top of the
  // base, so an interrupted run can tell committed progress from working-tree-only progress.
  baseCommit: string;
  headCommit?: string;
  changedFiles: readonly string[];
  completedChecklistIds: readonly string[];
  openChecklistIds: readonly string[];
  verificationEntryIds: readonly string[];
  findings: readonly TaskRecoveryFinding[];
  lastCompletedAction: string;
  nextExactAction: string;
  updatedAt: string;
}

export interface TaskRecoveryIdentity {
  targetKey: string;
  semanticStep: RunStatusToken;
}

// Everything the caller states. Two action strings, ids, and locators — never a design decision:
// those keep living in `implementation/plan.md` and its addendum log.
export interface TaskRecoveryNarrative {
  role: TaskRecoveryRole;
  status: TaskRecoveryStatus;
  planPath: string;
  parentSessionId?: string;
  workerSessionId?: string;
  completedChecklistIds: readonly string[];
  openChecklistIds: readonly string[];
  verificationEntryIds: readonly string[];
  findings: readonly TaskRecoveryFinding[];
  lastCompletedAction: string;
  nextExactAction: string;
}

// Everything the script observes. No caller may supply these by hand.
export interface TaskRecoveryEvidence {
  planHash: string;
  diffFingerprint: string;
  observedHead: string;
  changedFiles: readonly string[];
  updatedAt: string;
}

export interface TaskRecoveryCommits {
  baseCommit: string;
  headCommit?: string;
}

export function taskRecoveryCommits(request: {
  existingBaseCommit?: string;
  observedHead: string;
}): TaskRecoveryCommits {
  const baseCommit = request.existingBaseCommit ?? request.observedHead;
  return baseCommit === request.observedHead ? { baseCommit } : { baseCommit, headCommit: request.observedHead };
}

// A refresh is a full rewrite from the current narrative plus freshly observed evidence; the only
// thing that survives from the stored packet is the base commit, because the commit the work
// started from is not observable once commits have landed on top of it.
export function taskRecoveryPacket(request: {
  existing?: TaskRecoveryPacket;
  identity: TaskRecoveryIdentity;
  narrative: TaskRecoveryNarrative;
  evidence: TaskRecoveryEvidence;
}): TaskRecoveryPacket {
  const { narrative, evidence } = request;
  const commits = taskRecoveryCommits({
    ...(request.existing === undefined ? {} : { existingBaseCommit: request.existing.baseCommit }),
    observedHead: evidence.observedHead
  });
  return {
    protocol: TASK_RECOVERY_PROTOCOL,
    targetKey: request.identity.targetKey,
    semanticStep: request.identity.semanticStep,
    role: narrative.role,
    ...(narrative.parentSessionId === undefined ? {} : { parentSessionId: narrative.parentSessionId }),
    ...(narrative.workerSessionId === undefined ? {} : { workerSessionId: narrative.workerSessionId }),
    status: narrative.status,
    planPath: narrative.planPath,
    planHash: evidence.planHash,
    diffFingerprint: evidence.diffFingerprint,
    ...commits,
    changedFiles: evidence.changedFiles,
    completedChecklistIds: narrative.completedChecklistIds,
    openChecklistIds: narrative.openChecklistIds,
    verificationEntryIds: narrative.verificationEntryIds,
    findings: narrative.findings,
    lastCompletedAction: narrative.lastCompletedAction,
    nextExactAction: narrative.nextExactAction,
    updatedAt: evidence.updatedAt
  };
}

// `:` is legal in a target key and illegal in a Windows path component, so the directory name is
// percent-encoded exactly the way `artifactRegistryFileName` encodes the same key into a filename.
export function taskRecoveryTargetSegment(targetKey: string): string {
  if (targetKey.length === 0) throw new Error('Task recovery target key must be a non-empty string');
  return encodeURIComponent(targetKey);
}

export const TASK_RECOVERY_PACKET_EXTENSION = '.json';

export function taskRecoveryPacketFileName(semanticStep: RunStatusToken): string {
  return `${semanticStep}${TASK_RECOVERY_PACKET_EXTENSION}`;
}
