#!/usr/bin/env bun

import type { ArtifactRecord, ArtifactRegistryDocument, ArtifactTarget } from '../lifecycle';
import type { parseWorktrees } from '../create-worktree';
export type { TargetReapResult } from '../reap-contract';

export interface ObservedAgentLocation {
  kind: 'agent-location';
  workspaceId: string;
  tabId: string;
  paneId: string;
  runtimeKind: string;
}

export interface UnreadablePairEvidence {
  kind: 'pair-evidence';
  path: string;
}

export const RUN_STORES = [
  'recovery-packets',
  'child-registry',
  'grounding-manifest',
  'implementation-footprint',
  'verification',
  'drill',
  'merge-replay',
  'merge-finalize'
] as const;

export type RunStore = (typeof RUN_STORES)[number];

// A run store holds per-target operational state, never artifact registry records, so its residue
// carries the on-disk directory segment and the entries it holds rather than an identity. Every
// store under `issues/run/` names its targets the same way, so one residue shape covers them all.
export interface RunStoreResidue {
  kind: 'run-store';
  store: RunStore;
  segment: string;
  entries: readonly string[];
}

export type ReapArtifact = ArtifactRecord | ObservedAgentLocation | UnreadablePairEvidence | RunStoreResidue;

export const REAP_CLASSES = [
  'RECORDED-AND-PROVEN',
  'RECORDED-UNPROVEN',
  'LIVE-UNRECORDED',
  'RETIRED-RECONCILED',
  'ORPHANED-AND-PROVEN',
  'UNKNOWN-UNREADABLE'
] as const;

export type ReapClass = (typeof REAP_CLASSES)[number];

export interface ReapClassificationRequest {
  recorded: boolean;
  readable: boolean;
  live: boolean;
  terminal: boolean;
}

export interface ReapCandidate {
  classification: ReapClass;
  target?: ArtifactTarget;
  artifact: ReapArtifact;
  reason: string;
  recoveryCommand?: string;
}

export type TargetedReapCandidate = ReapCandidate & { target: ArtifactTarget; artifact: ArtifactRecord };

export type RunStoreReapCandidate = ReapCandidate & {
  target: ArtifactTarget;
  artifact: RunStoreResidue;
};

export interface HerdrIdentitySnapshot {
  readable: boolean;
  tabs: Map<string, { workspaceId: string; label: string }>;
  panes: Map<string, { workspaceId: string; tabId: string }>;
  agents: Map<string, { workspaceId: string; tabId: string; paneId: string; runtimeKind: string; status: string }>;
  workingTabIds: Set<string>;
  inconclusiveTabIds: Set<string>;
}

export interface ShellCandidate {
  pid: number;
  name: string;
  cwd: string;
  worktree: string;
}

export interface ShellKillError {
  pid: number;
  error: string;
}

export interface ShellReport {
  repoRoot: string;
  worktreeRoot: string;
  liveWorktrees: string[];
  candidates: ShellCandidate[];
  killed: number[];
  killErrors: ShellKillError[];
}

export interface ReapReport {
  mode: 'report' | 'execute';
  registryState: 'present' | 'absent-or-empty' | 'no-residue' | 'unknown';
  message: string;
  candidates: ReapCandidate[];
  shellReport?: ShellReport;
  diagnosticError?: string;
}

export interface ReapExecutionEffects {
  removeWorktree(candidate: TargetedReapCandidate): void;
  deleteBranch?(candidate: TargetedReapCandidate): void;
  closeTab(candidate: TargetedReapCandidate): void;
  readHerdr(): HerdrIdentitySnapshot;
  retire(candidate: TargetedReapCandidate): void;
  clearRunStore(candidate: RunStoreReapCandidate): void;
}

export interface ReapExecutionRequest {
  controlRoot?: string;
  candidates: ReapCandidate[];
  worktrees: Set<string>;
  execute: boolean;
  effects: ReapExecutionEffects;
  beforeRetire?(): void;
}

export interface ReapRuntimeEffects {
  readHerdr(): HerdrIdentitySnapshot;
  execution: ReapExecutionEffects;
}

export interface TargetReapCallerIdentity {
  workspaceId: string;
  tabId: string;
  paneId: string;
}

export interface TargetReapEffects {
  controlRoot: string;
  readRegistry(target: ArtifactTarget): ArtifactRegistryDocument | undefined;
  readWorktrees(): ReturnType<typeof parseWorktrees>;
  readMergedBranches(): Set<string>;
  runtime: ReapRuntimeEffects;
}

export interface TargetReapRequest {
  target: ArtifactTarget;
  caller: TargetReapCallerIdentity;
  effects: TargetReapEffects;
}

export interface ReapGitEffects {
  readWorktrees(controlRoot: string): ReturnType<typeof parseWorktrees>;
  readMergedBranches(controlRoot: string): Set<string>;
}

export interface ReapRunRequest {
  controlRoot: string;
  workspaceId: string;
  execute: boolean;
  shellScript?: string;
  git: ReapGitEffects;
  runtime: ReapRuntimeEffects;
}
