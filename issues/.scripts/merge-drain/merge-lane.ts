#!/usr/bin/env bun

import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { resolveIssueMergeHold } from '../lifecycle/creation-gate-policy';
import {
  activeIssuesRoot,
  artifactRootRepoPath,
  classifyCommitContainment,
  discoverSeriesStates,
  findSeriesLeavesByPhaseResult,
  judgeRunStatus,
  listManagedWorktrees,
  normalizeRepoPath,
  parseIssueState,
  parseSeriesState,
  parseSeriesTableRows,
  reportSeriesInconsistencies,
  type IssuePhase,
  type IssuesConfig,
  type ManagedWorktree,
  type SeriesState
} from '../lifecycle.ts';
import type {
  BranchPostcondition,
  CheckpointRevision,
  MergeEligibilityEvidence,
  MergeEligibilityRunStatus,
  MergeCurrentTargetState,
  MergeCandidateDecision,
  MergeQueueSummary,
  MergeSnapshot,
  MergeTarget,
  MergeTargetSource,
  PostconditionEvidence,
  PostconditionRunStatusEvidence,
  QueuedMergeTarget,
  SeriesTargetSource,
  StandaloneTargetSource
} from './merge-drain-model';
import {
  decideMergeEligibility,
  discoverEligibleCandidates,
  findDMergeCheckpoint,
  freezeMergeSnapshot,
  MERGE_QUEUE_HELD_EXCLUSION_LIMIT,
  mergeQueueSignature,
  parseSeriesLeafOrder,
  stableTopologicalOrder
} from './merge-drain-model';
import type { FreshEligibility } from './merge-policy';
import { parseHoldPlanEvidence } from './merge-policy';
import type { LaneBaseline, LaneRestoration, MergeAbortResult, UntrackedFingerprint } from './herdr-boundaries';
import type { DrainRequest, DrainResult, MergeDrainEffects } from './merger-selection';
import { executeDrainRequest } from './merger-selection';
import {
  abortMergeLane,
  readMergeLaneText,
  readMergeLaneUntracked,
  runMergeLaneLifecycleCommand,
  runMergeLaneStatus
} from './merge-lane-effects';

export async function drainMergeLane(request: DrainRequest, effects: MergeDrainEffects): Promise<DrainResult> {
  return (await executeDrainRequest(request, effects)).result;
}

export function gitText(root: string, args: readonly string[]): string {
  return readMergeLaneText(root, args).trim();
}

export function gitStatus(root: string, args: readonly string[]): number {
  const result = runMergeLaneStatus(root, args);
  if (result.status === null)
    throw new Error(`Git command did not return a status ${JSON.stringify({ root, args, signal: result.signal })}`);
  return result.status;
}

export function absoluteGitPath(controlRoot: string, gitPath: string): string {
  return path.isAbsolute(gitPath) ? path.resolve(gitPath) : path.resolve(controlRoot, gitPath);
}

export function mergeHeadPath(controlRoot: string): string {
  return absoluteGitPath(controlRoot, gitText(controlRoot, ['rev-parse', '--git-path', 'MERGE_HEAD']));
}

export function readMergeHead(controlRoot: string): string | null {
  const markerPath = mergeHeadPath(controlRoot);
  return fs.existsSync(markerPath) ? fs.readFileSync(markerPath, 'utf8').trim() : null;
}

export function targetExcludingPathspec(controlRoot: string, target: MergeTarget): string[] {
  const artifactDirectory = normalizeRepoPath(path.relative(controlRoot, targetArtifactDirectory(controlRoot, target)));
  return [
    '.',
    `:(exclude)${artifactDirectory}`,
    `:(exclude)${artifactDirectory}/**`,
    // The recorded seed lives beside the artifact directory and is consumed by a successful merge,
    // so it is the target's own surface and must not count as merger residue.
    ...(target.seedPath === undefined ? [] : [`:(exclude)${target.seedPath}`]),
    // Machinery run state (liveness, watchdog, driver diagnostics, session logs) mutates
    // concurrently with the drain, so it can never count as merger residue.
    ':(exclude)issues/run',
    ':(exclude)issues/run/**'
  ];
}

export function gitOutsideTargetText(controlRoot: string, target: MergeTarget, args: readonly string[]): string {
  return gitText(controlRoot, [...args, '--', ...targetExcludingPathspec(controlRoot, target)]);
}

export function readUntrackedFingerprints(controlRoot: string, target: MergeTarget): UntrackedFingerprint[] {
  const raw = readMergeLaneUntracked(controlRoot, [
    'ls-files',
    '--others',
    '--exclude-standard',
    '-z',
    '--',
    ...targetExcludingPathspec(controlRoot, target)
  ]);
  return raw
    .toString('utf8')
    .split('\0')
    .filter((repoPath) => repoPath.length > 0)
    .sort((left, right) => left.localeCompare(right))
    .map((repoPath): UntrackedFingerprint => ({
      repoPath: normalizeRepoPath(repoPath),
      sha256: createHash('sha256')
        .update(fs.readFileSync(path.join(controlRoot, repoPath)))
        .digest('hex')
    }));
}

export function captureLaneBaseline(controlRoot: string, target: MergeTarget): LaneBaseline {
  return {
    target: target.identity,
    head: gitText(controlRoot, ['rev-parse', 'HEAD']),
    mergeHead: readMergeHead(controlRoot),
    unmergedEntries: gitText(controlRoot, ['ls-files', '-u']),
    stagedDiff: gitOutsideTargetText(controlRoot, target, ['diff', '--cached', '--binary']),
    worktreeDiff: gitOutsideTargetText(controlRoot, target, ['diff', '--binary']),
    untracked: readUntrackedFingerprints(controlRoot, target)
  };
}

export function untrackedFingerprintsMatch(
  left: readonly UntrackedFingerprint[],
  right: readonly UntrackedFingerprint[]
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function compareLaneRestoration(baseline: LaneBaseline, current: LaneBaseline): LaneRestoration {
  const headMatches = current.head === baseline.head;
  const noMergeHead = current.mergeHead === null;
  const noUnmergedEntries = current.unmergedEntries.length === 0;
  const stagedDiffMatches = current.stagedDiff === baseline.stagedDiff;
  const worktreeDiffMatches = current.worktreeDiff === baseline.worktreeDiff;
  const untrackedMatches = untrackedFingerprintsMatch(current.untracked, baseline.untracked);
  return {
    restored:
      headMatches && noMergeHead && noUnmergedEntries && stagedDiffMatches && worktreeDiffMatches && untrackedMatches,
    headMatches,
    noMergeHead,
    noUnmergedEntries,
    stagedDiffMatches,
    worktreeDiffMatches,
    untrackedMatches,
    current
  };
}

export function abortRepositoryMerge(controlRoot: string): MergeAbortResult {
  const result = abortMergeLane(controlRoot);
  return {
    status: result.status === null ? 'signal' : result.status,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim()
  };
}

export function commonGitDirectory(controlRoot: string): string {
  return absoluteGitPath(controlRoot, gitText(controlRoot, ['rev-parse', '--git-common-dir']));
}

export function readGitBlob(controlRoot: string, commit: string, repoPath: string): string | null {
  const matchingPaths = gitText(controlRoot, ['ls-tree', '-r', '--name-only', commit, '--', repoPath]);
  if (matchingPaths.length === 0) return null;
  if (matchingPaths !== repoPath)
    throw new Error(
      `Expected one exact state-history blob ${JSON.stringify({ controlRoot, commit, repoPath, matchingPaths })}`
    );
  return gitText(controlRoot, ['show', `${commit}:${repoPath}`]);
}

export function readFirstParentCheckpointHistory(controlRoot: string, target: MergeTarget): CheckpointRevision[] {
  const raw = gitText(controlRoot, ['log', '--first-parent', '--format=%H%x09%cI%x09%P', '--', target.stateFilePath]);
  if (raw.length === 0) return [];
  const lines = raw.split(/\r?\n/).map((line) => {
    const [commit, committedAt, parents = ''] = line.split('\t');
    const parent = parents.split(' ').filter((value) => value.length > 0)[0];
    return { commit, committedAt, parent, currentRaw: readGitBlob(controlRoot, commit, target.stateFilePath) };
  });
  // The log is newest-first. The first commit lacking the blob is a prior-round deletion (slug
  // reuse): it and everything older belong to a closed round, not the current round's checkpoints.
  const boundary = lines.findIndex((line) => line.currentRaw === null);
  return (boundary === -1 ? lines : lines.slice(0, boundary)).map(
    ({ commit, committedAt, parent, currentRaw }): CheckpointRevision => ({
      commit,
      committedAt,
      currentRaw: currentRaw as string,
      parentRaw: parent === undefined ? null : readGitBlob(controlRoot, parent, target.stateFilePath)
    })
  );
}

export function seriesStateByName(states: readonly SeriesState[], series: string): SeriesState {
  const matches = states.filter((state) => state.series === series);
  if (matches.length !== 1) throw new Error(`Expected one series state for ${series}, got ${matches.length}`);
  return matches[0];
}

export function discoverTargetSources(controlRoot: string, config: IssuesConfig): MergeTargetSource[] {
  const openRoot = path.join(controlRoot, activeIssuesRoot(config));
  if (!fs.existsSync(openRoot)) return [];
  const seriesStates = discoverSeriesStates(controlRoot, config);
  const seriesNames = new Set(seriesStates.map((state) => state.series));
  const standaloneSources = fs
    .readdirSync(openRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !seriesNames.has(entry.name))
    .map((entry) => path.join(openRoot, entry.name, 'state.yaml'))
    .filter((statePath) => fs.existsSync(statePath))
    .map((statePath): StandaloneTargetSource | null => {
      const stateFilePath = normalizeRepoPath(path.relative(controlRoot, statePath));
      const state = parseIssueState(fs.readFileSync(statePath, 'utf8'), stateFilePath);
      if (state.phase !== 'D-merge' || state.drill === true) return null;
      const issueRoot = normalizeRepoPath(path.dirname(stateFilePath));
      return {
        kind: 'standalone',
        slug: state.slug,
        stateFilePath,
        issueRoot,
        ...(state.seed_path === undefined ? {} : { seedPath: normalizeRepoPath(state.seed_path) })
      };
    })
    .filter((source): source is StandaloneTargetSource => source !== null);

  const seriesLeaves = findSeriesLeavesByPhaseResult(controlRoot, config, 'D-merge');
  reportSeriesInconsistencies('merge-drain', seriesLeaves.inconsistencies);
  const seriesSources = seriesLeaves.leaves
    .filter((leaf) => leaf.drill !== true)
    .map((leaf): SeriesTargetSource => {
      const state = seriesStateByName(seriesStates, leaf.series);
      const seriesRoot = normalizeRepoPath(path.join(activeIssuesRoot(config), leaf.series));
      const seriesFilePath = `${seriesRoot}/SERIES.md`;
      const order = parseSeriesLeafOrder(
        fs.readFileSync(path.join(controlRoot, seriesFilePath), 'utf8'),
        seriesFilePath
      ).get(leaf.leaf);
      if (order === undefined) throw new Error(`Expected ${leaf.series}:${leaf.leaf} in ${seriesFilePath}`);
      return {
        kind: 'series',
        slug: leaf.leaf,
        series: leaf.series,
        leaf: leaf.leaf,
        stateFilePath: `${seriesRoot}/state.yaml`,
        artifactRoot: leaf.artifactRepoPath,
        seriesRoot,
        ...(state.seed_path === undefined ? {} : { seedPath: normalizeRepoPath(state.seed_path) }),
        seriesOrder: order
      };
    });
  return [...standaloneSources, ...seriesSources];
}

export function discoverMergeCandidateDecisions(controlRoot: string, config: IssuesConfig): MergeCandidateDecision[] {
  return discoverEligibleCandidates(
    discoverTargetSources(controlRoot, config),
    listManagedWorktrees(controlRoot, config),
    config
  ).map((target) => ({
    target,
    decision: decideMergeEligibility(
      readMergeEligibilityEvidence(controlRoot, target, {
        name: target.worktreeName,
        path: target.worktreePath,
        branch: target.branch
      })
    )
  }));
}

export function discoverEligibleMergeTargets(controlRoot: string, config: IssuesConfig): MergeTarget[] {
  return discoverMergeCandidateDecisions(controlRoot, config)
    .filter(({ decision }) => decision.eligible)
    .map(({ target }) => target);
}

export function discoverMergeQueueSummary(controlRoot: string, config: IssuesConfig): MergeQueueSummary {
  const decisions = discoverMergeCandidateDecisions(controlRoot, config);
  const eligibleIdentities = decisions
    .filter(({ decision }) => decision.eligible)
    .map(({ target }) => target.identity)
    .sort((left, right) => left.localeCompare(right));
  const heldExclusions = decisions
    .filter(({ decision }) => !decision.eligible && decision.reason === 'merge-hold')
    .map(({ target }): MergeQueueSummary['heldExclusions'][number] => ({
      identity: target.identity,
      reason: 'merge-hold'
    }))
    .sort((left, right) => left.identity.localeCompare(right.identity))
    .slice(0, MERGE_QUEUE_HELD_EXCLUSION_LIMIT);
  return {
    eligibleIdentities,
    eligibleCount: eligibleIdentities.length,
    signature: mergeQueueSignature(eligibleIdentities),
    heldExclusions
  };
}

export function discoverOrderedSnapshot(
  controlRoot: string,
  config: IssuesConfig,
  releaseId: string,
  createdAt: string
): MergeSnapshot {
  const targets = discoverEligibleMergeTargets(controlRoot, config);
  const queued = targets.map((target): QueuedMergeTarget => ({
    target,
    checkpoint: findDMergeCheckpoint(target, readFirstParentCheckpointHistory(controlRoot, target))
  }));
  return freezeMergeSnapshot(stableTopologicalOrder(queued), releaseId, createdAt);
}

export function readFreshEligibility(controlRoot: string, config: IssuesConfig, target: MergeTarget): FreshEligibility {
  const worktree =
    listManagedWorktrees(controlRoot, config).find((candidate) => candidate.name === target.worktreeName) ?? null;
  return readMergeEligibilityEvidence(controlRoot, target, worktree);
}

export function releaseParkedTarget(controlRoot: string, config: IssuesConfig, target: MergeTarget): void {
  const fresh = readFreshEligibility(controlRoot, config, target);
  if (fresh.runStatus.kind !== 'current' || fresh.runStatus.nextStep !== 'merge.park') return;
  const targetArguments =
    target.kind === 'standalone' ? ['issue', target.slug] : ['series', target.series, target.leaf];
  runMergeLaneLifecycleCommand(controlRoot, ['status-write', ...targetArguments, 'merge.execute']);
}

export function branchPostcondition(controlRoot: string, branch: string): BranchPostcondition {
  const ref = `refs/heads/${branch}`;
  const exists = gitStatus(controlRoot, ['show-ref', '--verify', '--quiet', ref]);
  if (exists === 1) return 'absent';
  if (exists !== 0)
    throw new Error(`Unable to resolve merge target branch ${JSON.stringify({ controlRoot, branch, status: exists })}`);
  const containment = classifyCommitContainment({
    controlRoot,
    target: `merge-drain:${branch}`,
    candidate: ref,
    descendant: 'HEAD'
  });
  if (containment.outcome === 'contained') return 'merged';
  if (containment.outcome === 'not-contained') return 'unmerged';
  throw new Error(`Unable to inspect merge target ancestry ${JSON.stringify(containment)}`);
}

export function targetPlanPath(controlRoot: string, target: MergeTarget): string {
  return path.join(targetArtifactDirectory(controlRoot, target), 'implementation', 'plan.md');
}

export function countSeriesRows(markdown: string, leaf: string): number {
  return parseSeriesTableRows(markdown).filter((row) => row.cells.length === 4 && row.cells[2] === leaf).length;
}

export function readCurrentTargetState(controlRoot: string, target: MergeTarget): MergeCurrentTargetState {
  const statePath = path.join(controlRoot, target.stateFilePath);
  if (!fs.existsSync(statePath)) return { phase: null, mergeHold: 'no' };
  if (target.kind === 'standalone') {
    const state = parseIssueState(fs.readFileSync(statePath, 'utf8'), target.stateFilePath);
    return { phase: state.phase, mergeHold: resolveIssueMergeHold(state.merge_hold) };
  }
  const state = parseSeriesState(fs.readFileSync(statePath, 'utf8'), target.stateFilePath);
  return {
    phase: state.leaves[target.leaf]?.phase ?? null,
    mergeHold: resolveIssueMergeHold(state.leaves[target.leaf]?.merge_hold)
  };
}

export function targetArtifactDirectory(controlRoot: string, target: MergeTarget): string {
  // A merged target's artifact root is already gone when the postcondition reads it, and an absent
  // path has no file-versus-directory answer to give.
  const artifactPath = path.join(controlRoot, target.artifactRoot);
  return fs.existsSync(artifactPath)
    ? path.join(controlRoot, artifactRootRepoPath(controlRoot, target.artifactRoot))
    : artifactPath;
}

export function targetRunStatusPath(controlRoot: string, target: MergeTarget): string {
  return path.join(targetArtifactDirectory(controlRoot, target), 'run-status.yaml');
}

export function readMergeEligibilityRunStatus(
  controlRoot: string,
  target: MergeTarget,
  phase: IssuePhase | null
): MergeEligibilityRunStatus {
  const statusPath = targetRunStatusPath(controlRoot, target);
  if (!fs.existsSync(statusPath) || phase === null) return { kind: 'absent' };
  const verdict = judgeRunStatus(
    fs.readFileSync(statusPath, 'utf8'),
    normalizeRepoPath(path.relative(controlRoot, statusPath)),
    { phase, stateFilePath: target.stateFilePath }
  );
  return verdict.verdict === 'current'
    ? {
        kind: 'current',
        nextStep: verdict.status.next_step,
        mergeVerdicts: verdict.status.merge_verdicts ?? {}
      }
    : { kind: 'non-current', verdict };
}

export function readMergeEligibilityEvidence(
  controlRoot: string,
  target: MergeTarget,
  worktree: ManagedWorktree | null
): MergeEligibilityEvidence {
  const current = readCurrentTargetState(controlRoot, target);
  return {
    phase: current.phase,
    mergeHold: current.mergeHold,
    runStatus: readMergeEligibilityRunStatus(controlRoot, target, current.phase),
    worktree
  };
}

export function readTargetRunStatus(
  controlRoot: string,
  target: MergeTarget,
  phase: IssuePhase | null
): PostconditionRunStatusEvidence {
  const statusPath = targetRunStatusPath(controlRoot, target);
  if (!fs.existsSync(statusPath)) return { kind: 'absent' };
  if (phase === null) {
    throw new Error(
      `Expected authoritative phase before judging run status ${JSON.stringify({ target: target.identity, stateFilePath: target.stateFilePath, runStatusFilePath: normalizeRepoPath(path.relative(controlRoot, statusPath)) })}`
    );
  }
  const evidence = readMergeEligibilityRunStatus(controlRoot, target, phase);
  return evidence.kind === 'current'
    ? { kind: 'current', nextStep: evidence.nextStep }
    : evidence.kind === 'absent'
      ? { kind: 'absent' }
      : { kind: 'non-current', verdict: evidence.verdict };
}

export function readPostconditionEvidence(
  controlRoot: string,
  config: IssuesConfig,
  target: MergeTarget
): PostconditionEvidence {
  const fresh = readFreshEligibility(controlRoot, config, target);
  const planPath = targetPlanPath(controlRoot, target);
  const planEvidence = parseHoldPlanEvidence(fs.existsSync(planPath) ? fs.readFileSync(planPath, 'utf8') : null);
  const seriesMarkdownPath = target.kind === 'series' ? path.join(controlRoot, target.seriesRoot, 'SERIES.md') : null;
  return {
    currentPhase: fresh.phase,
    mergeHeadPresent: fs.existsSync(mergeHeadPath(controlRoot)),
    worktreePresent: fresh.worktree !== null,
    branch: branchPostcondition(controlRoot, target.branch),
    issueRootPresent: target.kind === 'standalone' && fs.existsSync(path.join(controlRoot, target.issueRoot)),
    recordedSeedPresent: target.seedPath !== undefined && fs.existsSync(path.join(controlRoot, target.seedPath)),
    seriesRootPresent: target.kind === 'series' && fs.existsSync(path.join(controlRoot, target.seriesRoot)),
    leafArtifactPresent: target.kind === 'series' && fs.existsSync(path.join(controlRoot, target.artifactRoot)),
    seriesRowCount:
      seriesMarkdownPath !== null && fs.existsSync(seriesMarkdownPath)
        ? countSeriesRows(fs.readFileSync(seriesMarkdownPath, 'utf8'), target.kind === 'series' ? target.leaf : '')
        : 0,
    runStatus: readTargetRunStatus(controlRoot, target, fresh.phase),
    ...planEvidence
  };
}
