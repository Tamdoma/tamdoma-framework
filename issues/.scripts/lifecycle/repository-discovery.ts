#!/usr/bin/env bun

import { execFileSync } from 'child_process';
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
import {
  createdFor,
  isAllowedTransition,
  loadYamlMap,
  normalizeRepoPath,
  parseIssueRootName
} from './run-status-protocol';
import type { PhysicalArtifact, WorktreePorcelainEntry } from './config-state-codec';
import {
  activeIssuesRoot,
  artifactMarkerSlug,
  comparableAbsolutePath,
  issueDir,
  markerSlugToLeaf,
  mergeCandidateYamlField,
  normalizeAbsolutePath,
  parseIssueState,
  parseSeriesRows,
  parseSeriesState,
  readConfig,
  seriesDir,
  seriesStateToYamlMap,
  writeYaml
} from './config-state-codec';

// Every consumer of a leaf artifact needs the directory that holds the phase folders, and a leaf is
// addressed as either a directory root or a flat marker file. This is the one site that decides it.
export function artifactRootRepoPath(controlRoot: string, artifactRepoPath: string): string {
  return fs.statSync(path.join(controlRoot, artifactRepoPath)).isDirectory()
    ? artifactRepoPath
    : normalizeRepoPath(path.dirname(artifactRepoPath));
}

export function collectPhysicalArtifacts(execRoot: string, relDir: string, results: PhysicalArtifact[]): void {
  const absoluteDir = path.join(execRoot, relDir);
  for (const entry of fs.readdirSync(absoluteDir, { withFileTypes: true })) {
    const repoPath = normalizeRepoPath(path.join(relDir, entry.name));
    if (entry.isDirectory() && parseIssueRootName(entry.name) !== null) {
      throw new Error(`Stray prefixed migration artifact ${repoPath}`);
    }
    const markerSlug = artifactMarkerSlug(entry.name, entry.isDirectory() ? 'directory' : 'file');
    if (markerSlug !== null) {
      results.push({ leaf: markerSlugToLeaf(markerSlug), repoPath, markerSlug });
    }
    if (entry.isDirectory() && markerSlug === null) {
      // Series-rooted recursion must not discover nested managed worktree state.
      collectPhysicalArtifacts(execRoot, repoPath, results);
    }
  }
}

export function resolvePhysicalArtifact(
  artifacts: PhysicalArtifact[],
  seriesRoot: string,
  leaf: string
): PhysicalArtifact {
  const matchingArtifacts = artifacts.filter((artifact) => artifact.leaf === leaf);
  if (matchingArtifacts.length !== 1) {
    throw new Error(
      `Expected exactly one physical artifact for ${seriesRoot}:${leaf}, got ${matchingArtifacts.length}`
    );
  }
  return matchingArtifacts[0];
}

export function resolveSeriesLeafArtifact(
  execRoot: string,
  config: IssuesConfig,
  series: string,
  leaf: string
): PhysicalArtifact {
  const seriesRoot = normalizeRepoPath(seriesDir(config, series));
  const seriesPath = path.join(execRoot, seriesRoot, 'SERIES.md');
  const rows = parseSeriesRows(fs.readFileSync(seriesPath, 'utf8'), `${seriesRoot}/SERIES.md`);
  const row = rows.find((candidate) => candidate.leaf === leaf);
  if (row === undefined) throw new Error(`Expected ${series}:${leaf} to appear in SERIES.md`);

  const repoPath = normalizeRepoPath(path.join(seriesRoot, row.artifact));
  const absolutePath = path.join(execRoot, repoPath);
  if (!fs.existsSync(absolutePath)) throw new Error(`Expected ${series}:${leaf} artifact ${repoPath}`);

  const markerSlug = artifactMarkerSlug(
    path.basename(repoPath),
    fs.statSync(absolutePath).isDirectory() ? 'directory' : 'file'
  );
  if (markerSlug === null) throw new Error(`Expected marker artifact for ${series}:${leaf}, got ${repoPath}`);
  const artifact = { leaf: markerSlugToLeaf(markerSlug), repoPath, markerSlug };
  assert(artifact.leaf === leaf, `Expected ${series}:${leaf} artifact ${repoPath}, got ${artifact.leaf}`);
  return artifact;
}

export function assertSeriesMatchesPhysical(execRoot: string, config: IssuesConfig, seriesState: SeriesState): void {
  const seriesRoot = normalizeRepoPath(seriesDir(config, seriesState.series));
  const seriesPath = path.join(execRoot, seriesRoot, 'SERIES.md');
  const rows = parseSeriesRows(fs.readFileSync(seriesPath, 'utf8'), `${seriesRoot}/SERIES.md`);
  const rowsByLeaf = Object.fromEntries(rows.map((row) => [row.leaf, row]));
  const artifacts: PhysicalArtifact[] = [];
  collectPhysicalArtifacts(execRoot, seriesRoot, artifacts);
  const stateKeys = Object.keys(seriesState.leaves).sort((left, right) => left.localeCompare(right));
  const artifactKeys = artifacts.map((artifact) => artifact.leaf).sort((left, right) => left.localeCompare(right));
  assert(
    stateKeys.join('\n') === artifactKeys.join('\n'),
    `Series materialized leaves mismatch for ${seriesState.series}`
  );

  for (const stateKey of stateKeys) {
    const row = rowsByLeaf[stateKey];
    if (row === undefined) throw new Error(`Expected ${seriesState.series}:${stateKey} to appear in SERIES.md`);
    const artifact = resolvePhysicalArtifact(artifacts, seriesRoot, stateKey);
    const expectedRepoPath = normalizeRepoPath(path.join(seriesRoot, row.artifact));
    assert(
      artifact.repoPath === expectedRepoPath,
      `Expected ${seriesRoot}:${row.leaf} artifact ${expectedRepoPath}, got ${artifact.repoPath}`
    );
    const leafSlug = markerSlugToLeaf(artifact.markerSlug);
    const leafState = seriesState.leaves[row.leaf];
    assert(leafSlug === row.leaf, `Expected ${row.leaf} to match ${artifact.markerSlug}`);
    // Recorded created is the scaffold's wall-clock stamp, written before the checkpoint
    // commit exists; git first-add is its upper bound witness, not an equality target.
    const derivedCreated = createdFor(artifact.repoPath, execRoot);
    assert(
      Date.parse(leafState.created) <= Date.parse(derivedCreated),
      `Expected ${seriesState.series}:${row.leaf} created (${leafState.created}) to be at or before first-add (${derivedCreated}) of ${artifact.repoPath}`
    );
  }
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

export interface SeriesLeafByPhase {
  series: string;
  leaf: string;
  phase: IssuePhase;
  artifactRepoPath: string;
}

export function discoverSeriesStates(execRoot: string, config: IssuesConfig): SeriesState[] {
  const issuesRoot = path.join(execRoot, activeIssuesRoot(config));
  if (!fs.existsSync(issuesRoot)) return [];
  return (
    fs
      .readdirSync(issuesRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      // Only top-level issue roots can provide canonical live series state.
      .map((entry) => path.join(issuesRoot, entry.name, 'state.yaml'))
      .filter((statePath) => fs.existsSync(statePath))
      .filter(
        (statePath) =>
          typeof loadYamlMap(fs.readFileSync(statePath, 'utf8'), normalizeRepoPath(path.relative(execRoot, statePath)))
            .series === 'string'
      )
      .map((statePath) =>
        parseSeriesState(fs.readFileSync(statePath, 'utf8'), normalizeRepoPath(path.relative(execRoot, statePath)))
      )
  );
}

export function findSeriesLeavesByPhase(
  execRoot: string,
  config: IssuesConfig,
  phase: IssuePhase
): SeriesLeafByPhase[] {
  return discoverSeriesStates(execRoot, config)
    .flatMap((seriesState) => {
      assertSeriesMatchesPhysical(execRoot, config, seriesState);
      const seriesRoot = normalizeRepoPath(seriesDir(config, seriesState.series));
      const artifacts: PhysicalArtifact[] = [];
      collectPhysicalArtifacts(execRoot, seriesRoot, artifacts);
      return Object.entries(seriesState.leaves)
        .filter(([, leafState]) => leafState.phase === phase)
        .map(([leaf, leafState]) => ({
          series: seriesState.series,
          leaf,
          phase: leafState.phase,
          artifactRepoPath: resolvePhysicalArtifact(artifacts, seriesRoot, leaf).repoPath
        }));
    })
    .sort((left, right) => left.artifactRepoPath.localeCompare(right.artifactRepoPath));
}

export function writeIssuePhase(execRoot: string, slug: string, to: IssuePhase): void {
  const config = readConfig(execRoot);
  const issueRoot = normalizeRepoPath(issueDir(config, slug));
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
  writeYaml(stateFilePath, {
    slug: current.slug,
    phase: to,
    created: current.created,
    ...(current.seed_path === undefined ? {} : { seed_path: current.seed_path }),
    ...(current.phases === undefined ? {} : { phases: current.phases }),
    ...mergeCandidateYamlField(current.merge_candidate)
  });
  const written = parseIssueState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  assert(
    written.slug === current.slug &&
      written.phase === to &&
      written.created === current.created &&
      written.seed_path === current.seed_path &&
      JSON.stringify(written.merge_candidate) === JSON.stringify(current.merge_candidate),
    `Issue state write drifted for ${slug}`
  );
}

export function createIssueState(execRoot: string, slug: string, created: string, seedPath?: string): void {
  const config = readConfig(execRoot);
  const stateFilePath = path.join(execRoot, issueDir(config, slug), 'state.yaml');
  if (fs.existsSync(stateFilePath))
    throw new Error(
      `Refusing to overwrite existing issue state ${normalizeRepoPath(path.relative(execRoot, stateFilePath))}`
    );
  fs.mkdirSync(path.dirname(stateFilePath), { recursive: true });
  writeYaml(stateFilePath, {
    slug,
    phase: 'P-draft',
    created,
    ...(seedPath === undefined ? {} : { seed_path: seedPath })
  });
  const written = parseIssueState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  assert(
    written.slug === slug &&
      written.phase === 'P-draft' &&
      written.created === created &&
      written.seed_path === seedPath,
    `Issue state write drifted for ${slug}`
  );
}

export function createSeriesState(
  ...[execRoot, series, leaves, created, seedPath]: [string, string, string[], string, string?]
): void {
  const config = readConfig(execRoot);
  const seriesRoot = normalizeRepoPath(seriesDir(config, series));
  const stateFilePath = path.join(execRoot, seriesRoot, 'state.yaml');
  if (fs.existsSync(stateFilePath))
    throw new Error(
      `Refusing to overwrite existing series state ${normalizeRepoPath(path.relative(execRoot, stateFilePath))}`
    );
  fs.mkdirSync(path.dirname(stateFilePath), { recursive: true });
  writeYaml(
    stateFilePath,
    seriesStateToYamlMap({
      series,
      created,
      ...(seedPath === undefined ? {} : { seed_path: seedPath }),
      leaves: Object.fromEntries(leaves.map((leaf) => [leaf, { phase: 'P-draft', created }]))
    })
  );
  const written = parseSeriesState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  assert(
    written.series === series &&
      written.seed_path === seedPath &&
      Object.keys(written.leaves).join('\n') === leaves.join('\n'),
    `Series state write drifted for ${series}`
  );
}

export function readIssuePhase(execRoot: string, slug: string): IssuePhaseRead {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const controlConfig = readConfig(controlRoot);
  const stateFilePath = path.join(controlRoot, issueDir(controlConfig, slug), 'state.yaml');
  const stateFileRepoPath = normalizeRepoPath(path.relative(controlRoot, stateFilePath));
  if (!fs.existsSync(stateFilePath)) throw new Error(`Expected issue state ${stateFileRepoPath}`);
  const state = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
  return { target: 'issue', slug, phase: state.phase, stateFilePath: stateFileRepoPath };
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
  return { target: 'series', series, leaf, phase: current.phase, stateFilePath: stateFileRepoPath };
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

export type CommitContainmentResult =
  | {
      outcome: 'contained';
      command: readonly string[];
      candidate: string;
      descendant: string;
      target: string;
      controlRoot: string;
      status: number;
      signal: null;
      stdout: string;
      stderr: string;
    }
  | {
      outcome: 'not-contained';
      command: readonly string[];
      candidate: string;
      descendant: string;
      target: string;
      controlRoot: string;
      status: number;
      signal: null;
      stdout: string;
      stderr: string;
    }
  | {
      outcome: 'command-error';
      command: readonly string[];
      candidate: string;
      descendant: string;
      target: string;
      controlRoot: string;
      status: number | null;
      signal: NodeJS.Signals | null;
      stdout: string;
      stderr: string;
    };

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
  const raw = execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: execRoot, encoding: 'utf8' });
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

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
