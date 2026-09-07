#!/usr/bin/env bun

import { isDeepStrictEqual } from 'node:util';
import * as fs from 'fs';
import * as path from 'path';
import type {
  IssuePhase,
  IssuePhaseRead,
  IssuesConfig,
  RunStatusMergeVerdict,
  RunStatusSlot,
  RunStatusToken,
  SeriesLeafPhaseRead,
  SeriesState
} from './lifecycle-model';
import type {
  PresentRunStatusRead,
  RunStatusMalformedRead,
  RunStatusRecordValue,
  RunStatusUnsupportedFutureRead,
  VersionedRunStatus,
  WorkflowRunStatusRecordKey
} from './run-status-model';
import { isAllowedTransition, normalizeRepoPath } from './run-status-protocol';
import type { ManagedWorktree, WorktreePorcelainEntry } from './config-state-codec';
import { issueStateTailYamlFields, reviewRoundsYamlField } from './issue-state-fields-codec';
import { EXECUTION_PACKET_CONTRACT_CURRENT } from './lifecycle-model';
import {
  DEFAULT_ISSUE_POSTURE,
  issuePhasePostureFields,
  issuePostureYamlFields,
  resolveIssueInspectorRole,
  resolveIssueMergeHold
} from './creation-gate-policy';
import type { IssueCreationPosture } from './creation-gate-policy';
import type { IssueMergeHold } from './lifecycle-model';
import {
  comparableAbsolutePath,
  issueDir,
  normalizeAbsolutePath,
  parseIssueState,
  parseSeriesState,
  readConfig,
  seriesDir,
  seriesStateToYamlMap,
  writeYaml
} from './config-state-codec';
import { readWorktreeList } from './repository-effects';

export { normalizeWindowsPathNamespace, pauseFlagPath } from './config-state-codec';
export {
  assertSeriesMatchesPhysical,
  collectPhysicalArtifacts,
  discoverSeriesStates,
  findSeriesLeavesByPhase,
  findSeriesLeavesByPhaseResult,
  refuseSeriesInconsistency,
  reportSeriesInconsistencies,
  requireSeriesLeafArtifact,
  resolvePhysicalArtifact,
  resolveSeriesLeafArtifactResult,
  validateSeriesMatchesPhysical
} from './series-discovery';
export type {
  ResolveSeriesLeafArtifactResult,
  SeriesInconsistency,
  SeriesInconsistencyKind,
  SeriesLeafByPhase,
  SeriesLeafDiscoveryResult,
  SeriesPhysicalValidation,
  SeriesPhysicalValidationResult
} from './series-discovery';

// Every consumer of a leaf artifact needs the directory that holds the phase folders, and a leaf is
// addressed as either a directory root or a flat marker file. This is the one site that decides it.
export function artifactRootRepoPath(controlRoot: string, artifactRepoPath: string): string {
  return fs.statSync(path.join(controlRoot, artifactRepoPath)).isDirectory()
    ? artifactRepoPath
    : normalizeRepoPath(path.dirname(artifactRepoPath));
}

export function isSeriesContainerRetirementEligible(seriesState: SeriesState): boolean {
  return Object.values(seriesState.leaves).every((leafState) => leafState.phase === 'D-merge');
}

export function assertSeriesLeafRetirementAllowed(seriesState: SeriesState, leaf: string): void {
  if (isSeriesContainerRetirementEligible(seriesState)) return;
  const nonTerminalLeaves = Object.entries(seriesState.leaves)
    .filter(([, leafState]) => leafState.phase !== 'D-merge')
    .map(([leafKey]) => leafKey);
  throw new Error(
    `Series leaf retirement blocked ${JSON.stringify({ series: seriesState.series, leaf, nonTerminalLeaves })}`
  );
}

export function writeIssuePhase(execRoot: string, slug: string, to: IssuePhase): void {
  const config = readConfig(execRoot);
  const issueRoot = normalizeRepoPath(issueDir(config, slug, execRoot));
  const stateFilePath = path.join(execRoot, issueRoot, 'state.yaml');
  const current = parseIssueState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  if (!isAllowedTransition(current.phase, to)) {
    throw new Error(
      `Illegal issue transition ${JSON.stringify({ artifactPath: issueRoot, from: current.phase, to, stateFilePath: normalizeRepoPath(path.relative(execRoot, stateFilePath)) })}`
    );
  }
  if (current.drill === true && to === 'D-merge') throw new Error(`Drill target ${slug} cannot enter D-merge`);
  const packetContract = to === 'I-ready' ? EXECUTION_PACKET_CONTRACT_CURRENT : current.packet_contract;
  const reviewRounds = nextReviewRounds(current.phase, to, current.review_rounds);
  writeYaml(stateFilePath, {
    slug: current.slug,
    phase: to,
    created: current.created,
    ...(current.seed_path === undefined ? {} : { seed_path: current.seed_path }),
    ...(current.phases === undefined ? {} : { phases: current.phases }),
    ...issuePostureYamlFields(current),
    ...issueStateTailYamlFields({ ...current, packet_contract: packetContract, review_rounds: reviewRounds })
  });
  const written = parseIssueState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  const expected = {
    ...current,
    phase: to,
    ...(packetContract === undefined ? {} : { packet_contract: packetContract }),
    ...(reviewRounds === undefined ? {} : { review_rounds: reviewRounds })
  };
  assert(isDeepStrictEqual(written, expected), `Issue state write drifted for ${slug}`);
}

// The one increment site's rule (O1 bounce cap): a completed broad-review round is the bounce
// `C-ready -> C-fix`, and every other transition carries the count forward untouched.
export function nextReviewRounds(from: IssuePhase, to: IssuePhase, current: number | undefined): number | undefined {
  return from === 'C-ready' && to === 'C-fix' ? (current ?? 0) + 1 : current;
}

export function createIssueState(
  execRoot: string,
  slug: string,
  ...options: [created: string, seedPath?: string, posture?: IssueCreationPosture]
): void {
  const [created, seedPath, posture = DEFAULT_ISSUE_POSTURE] = options;
  const config = readConfig(execRoot);
  const stateFilePath = path.join(execRoot, issueDir(config, slug, execRoot), 'state.yaml');
  if (fs.existsSync(stateFilePath))
    throw new Error(
      `Refusing to overwrite existing issue state ${normalizeRepoPath(path.relative(execRoot, stateFilePath))}`
    );
  fs.mkdirSync(path.dirname(stateFilePath), { recursive: true });
  writeYaml(stateFilePath, {
    slug,
    phase: 'P-draft',
    created,
    ...(seedPath === undefined ? {} : { seed_path: seedPath }),
    ...issuePostureYamlFields(posture)
  });
  const written = parseIssueState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  assert(
    written.slug === slug &&
      written.phase === 'P-draft' &&
      written.created === created &&
      written.seed_path === seedPath &&
      written.inspector_2 === posture.inspector_2 &&
      written.merge_hold === posture.merge_hold,
    `Issue state write drifted for ${slug}`
  );
}

export function writeIssuePosture(execRoot: string, slug: string, posture: IssueCreationPosture): void {
  const config = readConfig(execRoot);
  const stateFilePath = path.join(execRoot, issueDir(config, slug, execRoot), 'state.yaml');
  const current = parseIssueState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  writeYaml(stateFilePath, {
    slug: current.slug,
    phase: current.phase,
    created: current.created,
    ...(current.seed_path === undefined ? {} : { seed_path: current.seed_path }),
    ...(current.phases === undefined ? {} : { phases: current.phases }),
    ...issuePostureYamlFields(posture, current.drill),
    ...issueStateTailYamlFields(current)
  });
  const written = parseIssueState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  const expected = {
    slug: current.slug,
    phase: current.phase,
    created: current.created,
    ...(current.seed_path === undefined ? {} : { seed_path: current.seed_path }),
    ...(current.phases === undefined ? {} : { phases: current.phases }),
    ...issuePostureYamlFields(posture, current.drill),
    ...issueStateTailYamlFields(current)
  };
  assert(isDeepStrictEqual(written, expected), `Issue posture write drifted for ${slug}`);
}

export function writeIssueMergeHold(execRoot: string, slug: string, mergeHold: IssueMergeHold): void {
  const config = readConfig(execRoot);
  const stateFilePath = path.join(execRoot, issueDir(config, slug, execRoot), 'state.yaml');
  const stateFileRepoPath = normalizeRepoPath(path.relative(execRoot, stateFilePath));
  const current = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
  if (resolveIssueMergeHold(current.merge_hold) === mergeHold)
    throw new Error(
      `Refusing merge-hold no-op ${JSON.stringify({ target: { target: 'issue', slug }, merge_hold: mergeHold, stateFilePath: stateFileRepoPath })}`
    );
  writeIssuePosture(execRoot, slug, {
    inspector_2: resolveIssueInspectorRole(current.inspector_2),
    merge_hold: mergeHold
  });
}

export function writeSeriesLeafPosture(
  execRoot: string,
  series: string,
  leaf: string,
  posture: IssueCreationPosture
): void {
  const config = readConfig(execRoot);
  const stateFilePath = path.join(execRoot, seriesDir(config, series), 'state.yaml');
  const current = parseSeriesState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  const currentLeaf = current.leaves[leaf];
  if (currentLeaf === undefined) throw new Error(`Expected ${series}:${leaf} in ${stateFilePath}`);
  const updated = {
    ...current,
    leaves: Object.fromEntries(
      Object.entries(current.leaves).map(([candidate, leafState]) => [
        candidate,
        candidate === leaf ? { ...leafState, ...issuePostureYamlFields(posture) } : leafState
      ])
    )
  };
  writeYaml(stateFilePath, seriesStateToYamlMap(updated));
  const written = parseSeriesState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  assert(
    JSON.stringify(seriesStateToYamlMap(written)) === JSON.stringify(seriesStateToYamlMap(updated)),
    `Series leaf posture write drifted for ${series}:${leaf}`
  );
}

export function writeSeriesLeafMergeHold(
  execRoot: string,
  series: string,
  leaf: string,
  mergeHold: IssueMergeHold
): void {
  const config = readConfig(execRoot);
  const stateFilePath = path.join(execRoot, seriesDir(config, series), 'state.yaml');
  const stateFileRepoPath = normalizeRepoPath(path.relative(execRoot, stateFilePath));
  const current = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
  const currentLeaf = current.leaves[leaf];
  if (currentLeaf === undefined) throw new Error(`Expected ${series}:${leaf} in ${stateFileRepoPath}`);
  if (resolveIssueMergeHold(currentLeaf.merge_hold) === mergeHold)
    throw new Error(
      `Refusing merge-hold no-op ${JSON.stringify({ target: { target: 'series', series, leaf }, merge_hold: mergeHold, stateFilePath: stateFileRepoPath })}`
    );
  writeSeriesLeafPosture(execRoot, series, leaf, {
    inspector_2: resolveIssueInspectorRole(currentLeaf.inspector_2),
    merge_hold: mergeHold
  });
}

export function readIssuePhase(execRoot: string, slug: string): IssuePhaseRead {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const controlConfig = readConfig(controlRoot);
  const stateFilePath = path.join(controlRoot, issueDir(controlConfig, slug, controlRoot), 'state.yaml');
  const stateFileRepoPath = normalizeRepoPath(path.relative(controlRoot, stateFilePath));
  if (!fs.existsSync(stateFilePath)) throw new Error(`Expected issue state ${stateFileRepoPath}`);
  const state = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
  const phase = { target: 'issue' as const, slug, phase: state.phase, stateFilePath: stateFileRepoPath };
  return { ...phase, ...issuePhasePostureFields(state), ...reviewRoundsYamlField(state) };
}

export function readSeriesLeafPhase(execRoot: string, series: string, leaf: string): SeriesLeafPhaseRead {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const controlConfig = readConfig(controlRoot);
  const stateFilePath = path.join(controlRoot, seriesDir(controlConfig, series), 'state.yaml');
  const stateFileRepoPath = normalizeRepoPath(path.relative(controlRoot, stateFilePath));
  if (!fs.existsSync(stateFilePath)) throw new Error(`Expected series state ${stateFileRepoPath}`);
  const state = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
  const current = state.leaves[leaf];
  if (current === undefined) throw new Error(`Expected ${series}:${leaf} in ${stateFileRepoPath}`);
  const posture = issuePhasePostureFields(current);
  return {
    target: 'series',
    series,
    leaf,
    phase: current.phase,
    stateFilePath: stateFileRepoPath,
    ...posture,
    ...reviewRoundsYamlField(current)
  };
}

export type SlugCandidate = { target: 'issue'; slug: string } | { target: 'series'; series: string; leaf: string };

export type RunStatusLocator =
  | { target: 'shorthand'; slug: string }
  | { target: 'issue'; slug: string }
  | { target: 'series'; series: string; leaf: string };

export interface RunStatusTargetRequest {
  execRoot: string;
  locator: RunStatusLocator;
}

export interface RunStatusMutationRequest {
  target: RunStatusTarget;
  requireExisting: boolean;
  mutate: (target: RunStatusTarget, current: VersionedRunStatus | undefined) => VersionedRunStatus;
  afterWrite?: (target: RunStatusTarget, written: VersionedRunStatus) => void;
}

export interface RunStatusNextStepWriteRequest extends RunStatusTargetRequest {
  nextStep: RunStatusToken;
}

export interface RunStatusRecordWriteRequest<Key extends WorkflowRunStatusRecordKey> extends RunStatusTargetRequest {
  recordKey: Key;
  recordValue: RunStatusRecordValue<Key>;
  nextStep: RunStatusToken;
}

export interface RunStatusMergeVerdictWriteRequest extends RunStatusTargetRequest {
  slot: RunStatusSlot;
  verdict: RunStatusMergeVerdict;
}

export interface SuccessfulRunStatusMigration {
  outcome: 'migrated' | 'noop';
  status: PresentRunStatusRead;
}

export type RunStatusMigrateResult =
  SuccessfulRunStatusMigration | RunStatusUnsupportedFutureRead | RunStatusMalformedRead;

interface CommitContainmentBase {
  command: readonly string[];
  candidate: string;
  descendant: string;
  target: string;
  controlRoot: string;
  stdout: string;
  stderr: string;
}

export type CommitContainmentResult =
  | (CommitContainmentBase & { outcome: 'contained'; status: number; signal: null })
  | (CommitContainmentBase & { outcome: 'not-contained'; status: number; signal: null })
  | (CommitContainmentBase & {
      outcome: 'command-error';
      status: number | null;
      signal: NodeJS.Signals | null;
    });

export interface CommitContainmentRequest {
  controlRoot: string;
  target: string;
  candidate: string;
  descendant: string;
}

export interface RunStatusTarget {
  controlRoot: string;
  slug: string;
  phase: IssuePhase;
  filePath: string;
  repoPath: string;
  resolved: IssuePhaseRead | SeriesLeafPhaseRead;
}

export function parseWorktreePorcelain(execRoot: string): WorktreePorcelainEntry[] {
  const raw = readWorktreeList(execRoot);
  const entries: Array<{ path?: string; branch?: string }> = [];
  let current: { path?: string; branch?: string } = {};
  for (const line of raw.split('\n')) {
    if (line.startsWith('worktree ')) {
      current = { path: line.slice('worktree '.length).trim() };
    } else if (line.startsWith('branch ')) {
      current.branch = line.slice('branch '.length).trim();
    } else if (line === '') {
      entries.push(current);
      current = {};
    }
  }
  entries.push(current);

  return entries.filter(
    (entry): entry is WorktreePorcelainEntry => entry.path !== undefined && entry.branch !== undefined
  );
}

export function resolveControlRoot(execRoot: string, config: IssuesConfig): string {
  const managedRoot = resolveManagedRoot(execRoot, config);
  const candidates = parseWorktreePorcelain(execRoot).filter(
    (entry) => !comparableAbsolutePath(path.resolve(entry.path)).startsWith(`${comparableAbsolutePath(managedRoot)}/`)
  );
  if (candidates.length !== 1) {
    throw new Error(
      `Expected exactly one lifecycle control root ${JSON.stringify({ worktree_root: config.worktree_root, candidates })}`
    );
  }
  return path.resolve(candidates[0].path);
}

export function resolveManagedRoot(execRoot: string, config: IssuesConfig): string {
  const execPath = normalizeAbsolutePath(path.resolve(execRoot));
  const worktreeRoot = normalizeRepoPath(config.worktree_root);
  const worktreeMarker = `/${worktreeRoot}/`;
  const markerIndex = `${execPath}/`.lastIndexOf(worktreeMarker);
  if (markerIndex === -1) return normalizeAbsolutePath(path.resolve(execRoot, config.worktree_root));
  return execPath.slice(0, markerIndex + worktreeMarker.length - 1);
}

export function listManagedWorktrees(execRoot: string, config: IssuesConfig): ManagedWorktree[] {
  const managedRoot = resolveManagedRoot(execRoot, config);
  return parseWorktreePorcelain(execRoot)
    .filter((entry) =>
      comparableAbsolutePath(path.resolve(entry.path)).startsWith(`${comparableAbsolutePath(managedRoot)}/`)
    )
    .filter((entry) => entry.branch.replace('refs/heads/', '').startsWith(config.branch_prefix))
    .map((entry) => ({
      name: path.basename(normalizeAbsolutePath(entry.path)),
      path: normalizeRepoPath(path.relative(execRoot, entry.path)),
      branch: entry.branch.replace('refs/heads/', '')
    }));
}

export function resolveManagedWorktree(
  execRoot: string,
  config: IssuesConfig,
  name: string
): ManagedWorktree | undefined {
  return listManagedWorktrees(execRoot, config).find((candidate) => candidate.name === name);
}

// An environmental block is opened by an executor running in the lane's worktree, so its recorded
// failing check is a statement about that tree. Running it at the CLI exec root — which for the
// operator-run verb is the control root — makes any check that reads the lane's own unmerged work
// structurally unpassable, and because `environmental` pairs only with
// `environmental-preflight-cleared` the lane then has no route out at all. The origin root is
// therefore the lane's managed worktree whenever one exists for this target, falling back to the
// exec root for targets that own no worktree. The maintainer certificate resolves from the same
// root: the memo store is shared across a repository's worktrees, but its digest is a fact about
// the tree it was taken in, so adopting one earned at the control root would clear a lane block on
// evidence from a different tree.
export function resolveBlockReplayRoot(execRoot: string, slug: string): string {
  const config = readConfig(execRoot);
  const managed = resolveManagedWorktree(execRoot, config, slug);
  return managed === undefined ? execRoot : path.resolve(execRoot, managed.path);
}

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
