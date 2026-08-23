#!/usr/bin/env bun

import { createHash } from 'crypto';
import {
  branchForSlug,
  parseIssueState,
  parseSeriesState,
  parseSeriesTableRows,
  type IssuePhase,
  type IssuesConfig,
  type ManagedWorktree,
  type RunStatusMergeVerdict,
  type RunStatusToken,
  type RunStatusVerdict
} from '../lifecycle.ts';
import type { IssueMergeHold } from '../lifecycle/lifecycle-model';

export type MergeTarget = StandaloneMergeTarget | SeriesMergeTarget;

export interface StandaloneMergeTarget {
  kind: 'standalone';
  identity: string;
  slug: string;
  worktreeName: string;
  worktreePath: string;
  branch: string;
  stateFilePath: string;
  artifactRoot: string;
  issueRoot: string;
  seedPath?: string;
}

export interface SeriesMergeTarget {
  kind: 'series';
  identity: string;
  slug: string;
  series: string;
  leaf: string;
  worktreeName: string;
  worktreePath: string;
  branch: string;
  stateFilePath: string;
  artifactRoot: string;
  seriesRoot: string;
  seedPath?: string;
  seriesOrder: number;
}

export type MergeTargetSource = StandaloneTargetSource | SeriesTargetSource;

export interface StandaloneTargetSource {
  kind: 'standalone';
  slug: string;
  stateFilePath: string;
  issueRoot: string;
  seedPath?: string;
}

export interface SeriesTargetSource {
  kind: 'series';
  slug: string;
  series: string;
  leaf: string;
  stateFilePath: string;
  artifactRoot: string;
  seriesRoot: string;
  seedPath?: string;
  seriesOrder: number;
}

export interface CheckpointRevision {
  commit: string;
  committedAt: string;
  currentRaw: string;
  parentRaw: string | null;
}

export interface DMergeCheckpoint {
  commit: string;
  committedAt: string;
  committedAtMs: number;
}

export interface QueuedMergeTarget {
  target: MergeTarget;
  checkpoint: DMergeCheckpoint;
}

export interface MergeSnapshot {
  releaseId: string;
  createdAt: string;
  entries: readonly QueuedMergeTarget[];
}

export function targetIdentity(
  source: Pick<StandaloneTargetSource, 'kind' | 'slug'> | Pick<SeriesTargetSource, 'kind' | 'series' | 'leaf'>
): string {
  return source.kind === 'standalone' ? `issue:${source.slug}` : `series:${source.series}:${source.leaf}`;
}

export type MergeEligibilityRunStatus =
  | { kind: 'absent' }
  | { kind: 'current'; nextStep: RunStatusToken; mergeVerdicts: Partial<Record<'a' | 'b', RunStatusMergeVerdict>> }
  | { kind: 'non-current'; verdict: Exclude<RunStatusVerdict, { verdict: 'current' }> };

export interface MergeEligibilityEvidence {
  phase: IssuePhase | null;
  mergeHold: IssueMergeHold;
  runStatus: MergeEligibilityRunStatus;
  worktree: ManagedWorktree | null;
}

export interface MergeCurrentTargetState {
  phase: IssuePhase | null;
  mergeHold: IssueMergeHold;
}

export interface MergeCandidateDecision {
  target: MergeTarget;
  decision: MergeEligibilityDecision;
}

export type MergeEligibilityDecision =
  | {
      eligible: true;
      evidence: MergeEligibilityEvidence & {
        phase: 'D-merge';
        runStatus: Extract<MergeEligibilityRunStatus, { kind: 'current' }>;
        worktree: ManagedWorktree;
      };
    }
  | {
      eligible: false;
      reason: 'phase' | 'merge-hold' | 'hold' | 'merge-verdicts' | 'next-step' | 'worktree';
      evidence: MergeEligibilityEvidence;
    };

export interface MergeQueueHeldExclusion {
  identity: string;
  reason: 'merge-hold';
}

export interface MergeQueueSummary {
  eligibleIdentities: readonly string[];
  eligibleCount: number;
  signature: string;
  heldExclusions: readonly MergeQueueHeldExclusion[];
}

export const MERGE_QUEUE_HELD_EXCLUSION_LIMIT = 20;

export function mergeQueueSignature(eligibleIdentities: readonly string[]): string {
  return createHash('sha256').update(JSON.stringify(eligibleIdentities), 'utf8').digest('hex');
}

export function decideMergeEligibility(evidence: MergeEligibilityEvidence): MergeEligibilityDecision {
  if (evidence.phase !== 'D-merge') return { eligible: false, reason: 'phase', evidence };
  if (evidence.mergeHold === 'yes') return { eligible: false, reason: 'merge-hold', evidence };
  if (evidence.runStatus.kind !== 'current') return { eligible: false, reason: 'merge-verdicts', evidence };
  if (evidence.runStatus.nextStep === 'merge.shared-logic-hold') return { eligible: false, reason: 'hold', evidence };
  if (evidence.runStatus.nextStep !== 'merge.park' && evidence.runStatus.nextStep !== 'merge.execute') {
    return { eligible: false, reason: 'next-step', evidence };
  }
  if (evidence.runStatus.mergeVerdicts.a !== 'merge-ready' || evidence.runStatus.mergeVerdicts.b !== 'merge-ready') {
    return { eligible: false, reason: 'merge-verdicts', evidence };
  }
  if (evidence.worktree === null) return { eligible: false, reason: 'worktree', evidence };
  return {
    eligible: true,
    evidence: {
      phase: 'D-merge',
      mergeHold: evidence.mergeHold,
      runStatus: evidence.runStatus,
      worktree: evidence.worktree
    }
  };
}

export function discoverEligibleCandidates(
  sources: readonly MergeTargetSource[],
  worktrees: readonly ManagedWorktree[],
  config: Pick<IssuesConfig, 'branch_prefix'>
): MergeTarget[] {
  const names = new Map<string, string[]>();
  for (const source of sources) {
    const identities = names.get(source.slug) ?? [];
    names.set(source.slug, [...identities, targetIdentity(source)]);
  }
  const ambiguous = [...names.entries()].filter(([, identities]) => identities.length > 1);
  if (ambiguous.length > 0) {
    throw new Error(
      `Ambiguous merge target identities ${JSON.stringify({ candidates: ambiguous.map(([name, identities]) => ({ name, identities })) })}`
    );
  }

  return sources.flatMap((source): MergeTarget[] => {
    const worktree = worktrees.find((candidate) => candidate.name === source.slug);
    if (worktree === undefined) return [];
    const expectedBranch = branchForSlug(source.slug, config);
    if (worktree.branch !== expectedBranch) {
      throw new Error(
        `Managed worktree branch mismatch ${JSON.stringify({ target: targetIdentity(source), worktree, expectedBranch })}`
      );
    }
    return source.kind === 'standalone'
      ? [
          {
            kind: 'standalone',
            identity: targetIdentity(source),
            slug: source.slug,
            worktreeName: source.slug,
            worktreePath: worktree.path,
            branch: expectedBranch,
            stateFilePath: source.stateFilePath,
            artifactRoot: source.issueRoot,
            issueRoot: source.issueRoot,
            ...(source.seedPath === undefined ? {} : { seedPath: source.seedPath })
          }
        ]
      : [
          {
            kind: 'series',
            identity: targetIdentity(source),
            slug: source.slug,
            series: source.series,
            leaf: source.leaf,
            worktreeName: source.slug,
            worktreePath: worktree.path,
            branch: expectedBranch,
            stateFilePath: source.stateFilePath,
            artifactRoot: source.artifactRoot,
            seriesRoot: source.seriesRoot,
            ...(source.seedPath === undefined ? {} : { seedPath: source.seedPath }),
            seriesOrder: source.seriesOrder
          }
        ];
  });
}

export function parseSeriesLeafOrder(markdown: string, filePath: string): Map<string, number> {
  const orderedLeaves: string[] = [];
  for (const { line, cells } of parseSeriesTableRows(markdown)) {
    if (cells.length !== 4) continue;
    const leaf = cells[2];
    if (leaf.length === 0) throw new Error(`Expected leaf name in ${filePath}: ${line}`);
    if (orderedLeaves.includes(leaf)) throw new Error(`Expected one SERIES.md row for ${leaf} in ${filePath}`);
    orderedLeaves.push(leaf);
  }
  return new Map(orderedLeaves.map((leaf, index) => [leaf, index]));
}

export function phaseFromRevision(target: MergeTarget, raw: string): IssuePhase | null {
  if (target.kind === 'standalone') {
    const state = parseIssueState(raw, target.stateFilePath);
    if (state.slug !== target.slug)
      throw new Error(
        `Checkpoint state target mismatch ${JSON.stringify({ target: target.identity, stateSlug: state.slug, stateFilePath: target.stateFilePath })}`
      );
    return state.phase;
  }
  const state = parseSeriesState(raw, target.stateFilePath);
  if (state.series !== target.series)
    throw new Error(
      `Checkpoint state target mismatch ${JSON.stringify({ target: target.identity, stateSeries: state.series, stateFilePath: target.stateFilePath })}`
    );
  return state.leaves[target.leaf]?.phase ?? null;
}

export function findDMergeCheckpoint(target: MergeTarget, revisions: readonly CheckpointRevision[]): DMergeCheckpoint {
  const flips = revisions.flatMap((revision): DMergeCheckpoint[] => {
    if (revision.parentRaw === null) return [];
    const current = phaseFromRevision(target, revision.currentRaw);
    const parent = phaseFromRevision(target, revision.parentRaw);
    if (current !== 'D-merge' || parent === null || parent === 'D-merge') return [];
    const committedAtMs = Date.parse(revision.committedAt);
    if (!Number.isFinite(committedAtMs)) {
      throw new Error(
        `Invalid checkpoint committer timestamp ${JSON.stringify({ target: target.identity, commit: revision.commit, committedAt: revision.committedAt })}`
      );
    }
    return [{ commit: revision.commit, committedAt: revision.committedAt, committedAtMs }];
  });
  if (flips.length === 0) {
    throw new Error(
      `Expected a D-merge checkpoint ${JSON.stringify({ target: target.identity, stateHistoryPath: target.stateFilePath })}`
    );
  }
  // Revisions arrive newest-first; a target that regressed out of D-merge and
  // returned has multiple flips, and the newest one anchors the current stint's
  // FIFO position.
  return flips[0];
}

export function checkpointOrder(left: QueuedMergeTarget, right: QueuedMergeTarget): number {
  return (
    left.checkpoint.committedAtMs - right.checkpoint.committedAtMs ||
    left.target.identity.localeCompare(right.target.identity)
  );
}

type QueuedSeriesTarget = QueuedMergeTarget & { target: SeriesMergeTarget };

function isQueuedSeriesTarget(entry: QueuedMergeTarget): entry is QueuedSeriesTarget {
  return entry.target.kind === 'series';
}

function requiredMapValue<Key, Value>(values: ReadonlyMap<Key, Value>, key: Key, label: string): Value {
  const value = values.get(key);
  if (value === undefined) throw new Error(`Missing ${label} for ${String(key)}`);
  return value;
}

function seriesPrecedence(entries: readonly QueuedMergeTarget[]): Map<string, readonly QueuedSeriesTarget[]> {
  const groups = new Map<string, QueuedSeriesTarget[]>();
  for (const entry of entries.filter(isQueuedSeriesTarget)) {
    groups.set(entry.target.series, [...(groups.get(entry.target.series) ?? []), entry]);
  }
  return new Map(
    [...groups].map(([series, group]) => [
      series,
      [...group].sort(
        (left, right) =>
          left.target.seriesOrder - right.target.seriesOrder ||
          left.target.identity.localeCompare(right.target.identity)
      )
    ])
  );
}

export function stableTopologicalOrder(entries: readonly QueuedMergeTarget[]): QueuedMergeTarget[] {
  const byIdentity = new Map(entries.map((entry) => [entry.target.identity, entry]));
  if (byIdentity.size !== entries.length) throw new Error('Expected unique merge queue target identities');
  const outgoing = new Map(entries.map((entry) => [entry.target.identity, new Set<string>()]));
  const indegree = new Map(entries.map((entry) => [entry.target.identity, 0]));
  for (const ordered of seriesPrecedence(entries).values()) {
    for (let index = 0; index + 1 < ordered.length; index += 1) {
      const from = ordered[index].target.identity;
      const to = ordered[index + 1].target.identity;
      requiredMapValue(outgoing, from, 'outgoing merge edge set').add(to);
      indegree.set(to, requiredMapValue(indegree, to, 'merge indegree') + 1);
    }
  }

  const ready = entries.filter((entry) => indegree.get(entry.target.identity) === 0).sort(checkpointOrder);
  const result: QueuedMergeTarget[] = [];
  while (ready[0] !== undefined) {
    const entry = ready[0];
    ready.splice(0, 1);
    result.push(entry);
    for (const targetIdentity of requiredMapValue(outgoing, entry.target.identity, 'outgoing merge edge set')) {
      const nextIndegree = requiredMapValue(indegree, targetIdentity, 'merge indegree') - 1;
      indegree.set(targetIdentity, nextIndegree);
      if (nextIndegree === 0) {
        ready.push(requiredMapValue(byIdentity, targetIdentity, 'queued merge target'));
        ready.sort(checkpointOrder);
      }
    }
  }
  if (result.length !== entries.length) throw new Error('Merge queue contains a series-order cycle');
  return result;
}

export function freezeMergeSnapshot(
  entries: readonly QueuedMergeTarget[],
  releaseId: string,
  createdAt: string
): MergeSnapshot {
  const frozenEntries = entries.map((entry) =>
    Object.freeze({
      target: Object.freeze({ ...entry.target }),
      checkpoint: Object.freeze({ ...entry.checkpoint })
    })
  );
  return Object.freeze({ releaseId, createdAt, entries: Object.freeze(frozenEntries) });
}

export type BranchPostcondition = 'absent' | 'merged' | 'unmerged';

export type PostconditionRunStatusEvidence =
  | { kind: 'absent' }
  | { kind: 'current'; nextStep: RunStatusToken }
  | { kind: 'non-current'; verdict: Exclude<RunStatusVerdict, { verdict: 'current' }> };

export interface PostconditionEvidence {
  currentPhase: IssuePhase | null;
  mergeHeadPresent: boolean;
  worktreePresent: boolean;
  branch: BranchPostcondition;
  issueRootPresent: boolean;
  recordedSeedPresent: boolean;
  seriesRootPresent: boolean;
  leafArtifactPresent: boolean;
  seriesRowCount: number;
  runStatus: PostconditionRunStatusEvidence;
  planHasBlockedStatus: boolean;
  planHasBlockedBy: boolean;
  planHasUnblocksWhen: boolean;
  planHasWrittenProposal: boolean;
  proposalBasis: HoldProposalBasisEvidence;
}

export type PostconditionClassification =
  | { outcome: 'success'; shape: 'standalone' | 'series-retained' | 'series-retired'; evidence: PostconditionEvidence }
  | { outcome: 'hold'; shape: 'shared-logic'; evidence: PostconditionEvidence }
  | { outcome: 'unproven'; shape: 'partial'; evidence: PostconditionEvidence };

export interface HoldPlanEvidence {
  planHasBlockedStatus: boolean;
  planHasBlockedBy: boolean;
  planHasUnblocksWhen: boolean;
  planHasWrittenProposal: boolean;
  proposalBasis: HoldProposalBasisEvidence;
}

export type HoldProposalBasisEvidence =
  { kind: 'valid'; main: string } | { kind: 'invalid'; markers: readonly string[] };

export const PROPOSAL_BASIS_PATTERN = /^Proposal basis main:\s*([0-9a-f]{40})\s*$/;
