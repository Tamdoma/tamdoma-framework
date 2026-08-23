#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { IssuePhase, IssuesConfig, SeriesState } from './lifecycle-model';
import { firstAddTimestamp } from './first-add-timestamp';
import { loadYamlMap, normalizeRepoPath, parseIssueRootName } from './run-status-protocol';
import type { PhysicalArtifact, SeriesRow } from './config-state-codec';
import {
  activeIssuesRoot,
  artifactMarkerSlug,
  markerSlugToLeaf,
  parseSeriesRows,
  parseSeriesState,
  seriesDir
} from './config-state-codec';

export type SeriesInconsistencyKind =
  | 'missing-index'
  | 'malformed-index'
  | 'missing-declared-artifact'
  | 'key-mismatch'
  | 'stray-prefixed-artifact'
  | 'marker-mismatch'
  | 'created-time-mismatch'
  | 'artifact-uniqueness';

export interface SeriesInconsistency {
  outcome: 'inconsistent';
  series: string;
  seriesRoot: string;
  reason: 'degraded:series-inconsistent';
  kind: SeriesInconsistencyKind;
  message: string;
}

export class SeriesInconsistencyError extends Error {
  readonly inconsistency: SeriesInconsistency;

  constructor(inconsistencyResult: SeriesInconsistency) {
    super(`${inconsistencyResult.reason} ${inconsistencyResult.seriesRoot}: ${inconsistencyResult.message}`);
    this.name = 'SeriesInconsistencyError';
    this.inconsistency = inconsistencyResult;
  }
}

export function refuseSeriesInconsistency(result: SeriesInconsistency): never {
  throw new SeriesInconsistencyError(result);
}

export function reportSeriesInconsistencies(operation: string, results: readonly SeriesInconsistency[]): void {
  for (const inconsistencyResult of results)
    console.warn(
      JSON.stringify({
        operation,
        outcome: 'refused',
        reason: inconsistencyResult.reason,
        series: inconsistencyResult.series,
        seriesRoot: inconsistencyResult.seriesRoot,
        kind: inconsistencyResult.kind,
        message: inconsistencyResult.message
      })
    );
}

interface PhysicalArtifactCollection {
  artifacts: PhysicalArtifact[];
  inconsistency?: SeriesInconsistency;
}

function inconsistency(
  series: string,
  seriesRoot: string,
  kind: SeriesInconsistencyKind,
  message: string
): SeriesInconsistency {
  return { outcome: 'inconsistent', series, seriesRoot, reason: 'degraded:series-inconsistent', kind, message };
}

function collectPhysicalArtifactsResult(
  execRoot: string,
  relDir: string,
  series: string,
  seriesRoot: string
): PhysicalArtifactCollection {
  const absoluteDir = path.join(execRoot, relDir);
  const artifacts: PhysicalArtifact[] = [];
  for (const entry of fs.readdirSync(absoluteDir, { withFileTypes: true })) {
    const repoPath = normalizeRepoPath(path.join(relDir, entry.name));
    if (entry.isDirectory() && parseIssueRootName(entry.name) !== null) {
      return {
        artifacts,
        inconsistency: inconsistency(
          series,
          seriesRoot,
          'stray-prefixed-artifact',
          `Stray prefixed migration artifact ${repoPath}`
        )
      };
    }
    const markerSlug = artifactMarkerSlug(entry.name, entry.isDirectory() ? 'directory' : 'file');
    if (markerSlug !== null) {
      artifacts.push({ leaf: markerSlugToLeaf(markerSlug), repoPath, markerSlug });
    }
    if (entry.isDirectory() && markerSlug === null) {
      // Series-rooted recursion must not discover nested managed worktree state.
      const nested = collectPhysicalArtifactsResult(execRoot, repoPath, series, seriesRoot);
      artifacts.push(...nested.artifacts);
      if (nested.inconsistency !== undefined) return { artifacts, inconsistency: nested.inconsistency };
    }
  }
  return { artifacts };
}

export function collectPhysicalArtifacts(execRoot: string, relDir: string, results: PhysicalArtifact[]): void {
  const collected = collectPhysicalArtifactsResult(execRoot, relDir, '', relDir);
  results.push(...collected.artifacts);
  if (collected.inconsistency !== undefined) throw new Error(collected.inconsistency.message);
}

function resolvePhysicalArtifactResult(
  artifacts: PhysicalArtifact[],
  seriesRoot: string,
  leaf: string
): PhysicalArtifact | { outcome: 'inconsistent'; kind: SeriesInconsistencyKind; message: string } {
  const matchingArtifacts = artifacts.filter((artifact) => artifact.leaf === leaf);
  if (matchingArtifacts.length !== 1) {
    return {
      outcome: 'inconsistent',
      kind: 'artifact-uniqueness',
      message: `Expected exactly one physical artifact for ${seriesRoot}:${leaf}, got ${matchingArtifacts.length}`
    };
  }
  return matchingArtifacts[0];
}

export function resolvePhysicalArtifact(
  artifacts: PhysicalArtifact[],
  seriesRoot: string,
  leaf: string
): PhysicalArtifact {
  const result = resolvePhysicalArtifactResult(artifacts, seriesRoot, leaf);
  if ('outcome' in result) throw new Error(result.message);
  return result;
}

interface SeriesRowsResult {
  rows: ReturnType<typeof parseSeriesRows>;
  inconsistency?: SeriesInconsistency;
}

function readSeriesRowsResult(execRoot: string, series: string, seriesRoot: string): SeriesRowsResult {
  const seriesPath = path.join(execRoot, seriesRoot, 'SERIES.md');
  const filePath = `${seriesRoot}/SERIES.md`;
  if (!fs.existsSync(seriesPath)) {
    return {
      rows: [],
      inconsistency: inconsistency(series, seriesRoot, 'missing-index', `Expected series index ${filePath}`)
    };
  }
  const markdown = fs.readFileSync(seriesPath, 'utf8');
  try {
    return { rows: parseSeriesRows(markdown, filePath) };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { rows: [], inconsistency: inconsistency(series, seriesRoot, 'malformed-index', error.message) };
  }
}

export interface SeriesPhysicalValidation {
  outcome: 'consistent';
  seriesRoot: string;
  seriesState: SeriesState;
  artifacts: PhysicalArtifact[];
}

export type SeriesPhysicalValidationResult = SeriesPhysicalValidation | SeriesInconsistency;

interface SeriesLeafValidationRequest {
  execRoot: string;
  series: string;
  seriesRoot: string;
  row: SeriesRow;
  leafState: SeriesState['leaves'][string];
  artifacts: PhysicalArtifact[];
}

function validateSeriesLeaf(request: SeriesLeafValidationRequest): SeriesInconsistency | undefined {
  const { execRoot, series, seriesRoot, row, leafState, artifacts } = request;
  const artifactResult = resolvePhysicalArtifactResult(artifacts, seriesRoot, row.leaf);
  if ('outcome' in artifactResult)
    return inconsistency(series, seriesRoot, artifactResult.kind, artifactResult.message);
  const expectedRepoPath = normalizeRepoPath(path.join(seriesRoot, row.artifact));
  if (artifactResult.repoPath !== expectedRepoPath)
    return inconsistency(
      series,
      seriesRoot,
      'missing-declared-artifact',
      'Expected ' + seriesRoot + ':' + row.leaf + ' artifact ' + expectedRepoPath + ', got ' + artifactResult.repoPath
    );
  if (markerSlugToLeaf(artifactResult.markerSlug) !== row.leaf)
    return inconsistency(
      series,
      seriesRoot,
      'marker-mismatch',
      'Expected ' + row.leaf + ' to match ' + artifactResult.markerSlug
    );
  const derivedCreated = firstAddTimestamp(artifactResult.repoPath, execRoot);
  if (derivedCreated === undefined)
    return inconsistency(
      series,
      seriesRoot,
      'created-time-mismatch',
      'Expected ' + series + ':' + row.leaf + ' artifact ' + artifactResult.repoPath + ' to have a committed first-add'
    );
  // A bare-date created is compared against the first-add's author-local calendar date: the stamp
  // and the commit come from the same clock, and parsing the date as midnight UTC would fail any
  // same-day commit made after 00:00 in a timezone ahead of UTC.
  const comparableCreated = /^\d{4}-\d{2}-\d{2}$/.test(leafState.created)
    ? derivedCreated.slice(0, 10)
    : derivedCreated;
  if (Date.parse(leafState.created) > Date.parse(comparableCreated))
    return inconsistency(
      series,
      seriesRoot,
      'created-time-mismatch',
      'Expected ' +
        series +
        ':' +
        row.leaf +
        ' created (' +
        leafState.created +
        ') to be at or before first-add (' +
        derivedCreated +
        ') of ' +
        artifactResult.repoPath
    );
  return undefined;
}

function validateSeriesMatchesPhysicalCore(
  execRoot: string,
  config: IssuesConfig,
  seriesState: SeriesState
): SeriesPhysicalValidationResult {
  const seriesRoot = normalizeRepoPath(seriesDir(config, seriesState.series));
  const rowsResult = readSeriesRowsResult(execRoot, seriesState.series, seriesRoot);
  if (rowsResult.inconsistency !== undefined) return rowsResult.inconsistency;
  const rows = rowsResult.rows;
  const rowsByLeaf = Object.fromEntries(rows.map((row) => [row.leaf, row]));
  const collected = collectPhysicalArtifactsResult(execRoot, seriesRoot, seriesState.series, seriesRoot);
  if (collected.inconsistency !== undefined) return collected.inconsistency;
  const artifacts = collected.artifacts;
  const stateKeys = Object.keys(seriesState.leaves).sort((left, right) => left.localeCompare(right));
  const artifactKeys = artifacts.map((artifact) => artifact.leaf).sort((left, right) => left.localeCompare(right));
  if (stateKeys.join('\n') !== artifactKeys.join('\n')) {
    const missingDeclaredArtifact = rows.find(
      (row) =>
        seriesState.leaves[row.leaf] !== undefined && !fs.existsSync(path.join(execRoot, seriesRoot, row.artifact))
    );
    return inconsistency(
      seriesState.series,
      seriesRoot,
      missingDeclaredArtifact === undefined ? 'key-mismatch' : 'missing-declared-artifact',
      `Series materialized leaves mismatch for ${seriesState.series}`
    );
  }

  for (const stateKey of stateKeys) {
    const row = rowsByLeaf[stateKey];
    if (row === undefined)
      return inconsistency(
        seriesState.series,
        seriesRoot,
        'key-mismatch',
        'Expected ' + seriesState.series + ':' + stateKey + ' to appear in SERIES.md'
      );
    const leafInconsistency = validateSeriesLeaf({
      execRoot,
      series: seriesState.series,
      seriesRoot,
      row,
      leafState: seriesState.leaves[row.leaf],
      artifacts
    });
    if (leafInconsistency !== undefined) return leafInconsistency;
  }
  return { outcome: 'consistent', seriesRoot, seriesState, artifacts };
}

export function validateSeriesMatchesPhysical(
  execRoot: string,
  config: IssuesConfig,
  seriesState: SeriesState
): SeriesPhysicalValidationResult {
  return validateSeriesMatchesPhysicalCore(execRoot, config, seriesState);
}

function throwSeriesInconsistency(execRoot: string, result: SeriesInconsistency): never {
  if (result.kind === 'missing-index') {
    fs.readFileSync(path.join(execRoot, result.seriesRoot, 'SERIES.md'), 'utf8');
  }
  throw new Error(result.message);
}

export function assertSeriesMatchesPhysical(execRoot: string, config: IssuesConfig, seriesState: SeriesState): void {
  const result = validateSeriesMatchesPhysicalCore(execRoot, config, seriesState);
  if (result.outcome === 'inconsistent') throwSeriesInconsistency(execRoot, result);
}

export type ResolveSeriesLeafArtifactResult =
  { outcome: 'resolved'; seriesRoot: string; artifact: PhysicalArtifact } | SeriesInconsistency;

export function resolveSeriesLeafArtifactResult(
  execRoot: string,
  config: IssuesConfig,
  series: string,
  leaf: string
): ResolveSeriesLeafArtifactResult {
  const seriesRoot = normalizeRepoPath(seriesDir(config, series));
  const rowsResult = readSeriesRowsResult(execRoot, series, seriesRoot);
  if (rowsResult.inconsistency !== undefined) return rowsResult.inconsistency;
  const rows = rowsResult.rows;
  const row = rows.find((candidate) => candidate.leaf === leaf);
  if (row === undefined)
    return inconsistency(series, seriesRoot, 'key-mismatch', `Expected ${series}:${leaf} to appear in SERIES.md`);

  const repoPath = normalizeRepoPath(path.join(seriesRoot, row.artifact));
  const absolutePath = path.join(execRoot, repoPath);
  if (!fs.existsSync(absolutePath))
    return inconsistency(
      series,
      seriesRoot,
      'missing-declared-artifact',
      `Expected ${series}:${leaf} artifact ${repoPath}`
    );

  const markerSlug = artifactMarkerSlug(
    path.basename(repoPath),
    fs.statSync(absolutePath).isDirectory() ? 'directory' : 'file'
  );
  if (markerSlug === null)
    return inconsistency(
      series,
      seriesRoot,
      'marker-mismatch',
      `Expected marker artifact for ${series}:${leaf}, got ${repoPath}`
    );
  const artifact = { leaf: markerSlugToLeaf(markerSlug), repoPath, markerSlug };
  if (artifact.leaf !== leaf)
    return inconsistency(
      series,
      seriesRoot,
      'marker-mismatch',
      `Expected ${series}:${leaf} artifact ${repoPath}, got ${artifact.leaf}`
    );
  return { outcome: 'resolved', seriesRoot, artifact };
}

export function requireSeriesLeafArtifact(
  execRoot: string,
  config: IssuesConfig,
  series: string,
  leaf: string
): PhysicalArtifact {
  const result = resolveSeriesLeafArtifactResult(execRoot, config, series, leaf);
  if (result.outcome === 'inconsistent') refuseSeriesInconsistency(result);
  return result.artifact;
}

export interface SeriesLeafByPhase {
  series: string;
  leaf: string;
  phase: IssuePhase;
  artifactRepoPath: string;
  drill?: true;
}

export interface SeriesLeafDiscoveryResult {
  leaves: SeriesLeafByPhase[];
  inconsistencies: SeriesInconsistency[];
}

export function discoverSeriesStates(execRoot: string, config: IssuesConfig): SeriesState[] {
  const issuesRoot = path.join(execRoot, activeIssuesRoot(config));
  if (!fs.existsSync(issuesRoot)) return [];
  return fs
    .readdirSync(issuesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(issuesRoot, entry.name, 'state.yaml'))
    .filter((statePath) => fs.existsSync(statePath))
    .filter(
      (statePath) =>
        typeof loadYamlMap(fs.readFileSync(statePath, 'utf8'), normalizeRepoPath(path.relative(execRoot, statePath)))
          .series === 'string'
    )
    .map((statePath) =>
      parseSeriesState(fs.readFileSync(statePath, 'utf8'), normalizeRepoPath(path.relative(execRoot, statePath)))
    );
}

export function findSeriesLeavesByPhaseResult(
  execRoot: string,
  config: IssuesConfig,
  phase: IssuePhase
): SeriesLeafDiscoveryResult {
  const leaves: SeriesLeafByPhase[] = [];
  const inconsistencies: SeriesInconsistency[] = [];
  for (const seriesState of discoverSeriesStates(execRoot, config)) {
    const validation = validateSeriesMatchesPhysicalCore(execRoot, config, seriesState);
    if (validation.outcome === 'inconsistent') {
      inconsistencies.push(validation);
      continue;
    }
    for (const [leaf, leafState] of Object.entries(seriesState.leaves)) {
      if (leafState.phase !== phase) continue;
      leaves.push({
        series: seriesState.series,
        leaf,
        phase: leafState.phase,
        artifactRepoPath: resolvePhysicalArtifact(validation.artifacts, validation.seriesRoot, leaf).repoPath,
        ...(leafState.drill === undefined ? {} : { drill: leafState.drill })
      });
    }
  }
  return {
    leaves: leaves.sort((left, right) => left.artifactRepoPath.localeCompare(right.artifactRepoPath)),
    inconsistencies
  };
}

export function findSeriesLeavesByPhase(
  execRoot: string,
  config: IssuesConfig,
  phase: IssuePhase
): SeriesLeafByPhase[] {
  const result = findSeriesLeavesByPhaseResult(execRoot, config, phase);
  const firstInconsistency = result.inconsistencies[0];
  if (firstInconsistency !== undefined) throwSeriesInconsistency(execRoot, firstInconsistency);
  return result.leaves;
}
