#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type {
  ActivePairTarget,
  IssueArtifactOwnership,
  IssuePhase,
  IssuesConfig,
  PairTarget,
  SeriesState
} from './lifecycle-model';
import { isAllowedTransition, loadYamlMap, normalizeRepoPath } from './run-status-protocol';
import { issuePostureYamlFields } from './creation-gate-policy';
import { reviewRoundsYamlField } from './issue-state-fields-codec';
import { EXECUTION_PACKET_CONTRACT_CURRENT } from './lifecycle-model';
import {
  activeIssuesRoot,
  issueDir,
  normalizeAbsolutePath,
  parseIssueState,
  parseSeriesState,
  readConfig,
  seriesDir,
  seriesStateToYamlMap,
  writeYaml
} from './config-state-codec';
import {
  artifactRootRepoPath,
  assertSeriesMatchesPhysical,
  discoverSeriesStates,
  nextReviewRounds,
  resolveControlRoot,
  resolvePhysicalArtifact,
  resolveSeriesLeafArtifactResult,
  reportSeriesInconsistencies,
  refuseSeriesInconsistency,
  validateSeriesMatchesPhysical
} from './repository-discovery';
import type { SeriesInconsistency } from './repository-discovery';
import { discoverSlugIdentityCandidates, renderSlugIdentityRefusal } from './bootstrap-identity';

export { listManagedWorktrees, resolveManagedWorktree } from './repository-discovery';
export { preflightRunStatusBlock, resolveRunStatusBlock } from './run-status-block-repository';

// Leaf root only, named so by the per-repo lanes amendment: ownership is config and leaf folders,
// never a git operation, so a consumer item resolves it in the akrogon checkout while its git work
// runs in the repo block's own checkout.
export function resolveIssueArtifactOwnership(leafRoot: string, slug: string): IssueArtifactOwnership {
  const controlRoot = resolveControlRoot(leafRoot, readConfig(leafRoot));
  const config = readConfig(controlRoot);
  // Identity, not phase: which folders a slug owns is a fact about the folders. Reading the phase to
  // answer it made ownership refuse every item whose state.yaml the reconciler owns, so the same
  // candidate discovery the phase reader starts from answers it directly.
  const candidates = discoverSlugIdentityCandidates(controlRoot, config, slug);
  if (candidates.lifecycle.length !== 1)
    throw new Error(renderSlugIdentityRefusal(controlRoot, config, candidates, candidates.lifecycle.length));
  const resolved = candidates.lifecycle[0];
  if (resolved.target === 'issue') {
    return {
      kind: 'standalone',
      slug: resolved.slug,
      artifactRoot: normalizeRepoPath(issueDir(config, resolved.slug, controlRoot)),
      sharedArtifactPaths: []
    };
  }

  const seriesRoot = normalizeRepoPath(seriesDir(config, resolved.series));
  const artifactResult = resolveSeriesLeafArtifactResult(controlRoot, config, resolved.series, resolved.leaf);
  if (artifactResult.outcome === 'inconsistent') refuseSeriesInconsistency(artifactResult);
  return {
    kind: 'series-leaf',
    slug: resolved.leaf,
    series: resolved.series,
    seriesRoot,
    artifactRoot: artifactResult.artifact.repoPath,
    sharedArtifactPaths: [`${seriesRoot}/state.yaml`, `${seriesRoot}/SERIES.md`]
  };
}

export interface PairTargetDiscoveryResult {
  targets: PairTarget[];
  inconsistencies: SeriesInconsistency[];
}

export function listPairTargetsResult(execRoot: string): PairTargetDiscoveryResult {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const config = readConfig(controlRoot);
  const normalizedControlRoot = normalizeAbsolutePath(controlRoot);
  const issuesRoot = path.join(controlRoot, activeIssuesRoot(config));
  const inconsistencies: SeriesInconsistency[] = [];
  const standalone = !fs.existsSync(issuesRoot)
    ? []
    : fs
        .readdirSync(issuesRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .flatMap((entry): PairTarget[] => {
          const stateFilePath = path.join(issuesRoot, entry.name, 'state.yaml');
          if (!fs.existsSync(stateFilePath)) return [];
          const repoStatePath = normalizeRepoPath(path.relative(controlRoot, stateFilePath));
          const record = loadYamlMap(fs.readFileSync(stateFilePath, 'utf8'), repoStatePath);
          if (typeof record.slug !== 'string') return [];
          const phase = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), repoStatePath).phase;
          const artifactRoot = normalizeRepoPath(issueDir(config, entry.name, controlRoot));
          const pairRoot = artifactRootRepoPath(controlRoot, artifactRoot);
          const pairFilePath = `${pairRoot}/pair.yaml`;
          return fs.existsSync(path.join(controlRoot, pairFilePath))
            ? [
                {
                  target: 'issue',
                  slug: entry.name,
                  phase,
                  stateFilePath: repoStatePath,
                  controlRoot: normalizedControlRoot,
                  pairRoot,
                  pairFilePath,
                  artifactRoot,
                  sharedArtifactPaths: []
                }
              ]
            : [];
        });

  const series = discoverSeriesStates(controlRoot, config).flatMap((seriesState): PairTarget[] => {
    const validation = validateSeriesMatchesPhysical(controlRoot, config, seriesState);
    if (validation.outcome === 'inconsistent') {
      inconsistencies.push(validation);
      return [];
    }
    const seriesRoot = normalizeRepoPath(seriesDir(config, seriesState.series));
    return Object.entries(seriesState.leaves).flatMap(([leaf, leafState]): PairTarget[] => {
      const artifactRoot = resolvePhysicalArtifact(validation.artifacts, validation.seriesRoot, leaf).repoPath;
      const pairRoot = artifactRootRepoPath(controlRoot, artifactRoot);
      const pairFilePath = `${pairRoot}/pair.yaml`;
      return fs.existsSync(path.join(controlRoot, pairFilePath))
        ? [
            {
              target: 'series',
              series: seriesState.series,
              leaf,
              phase: leafState.phase,
              stateFilePath: `${seriesRoot}/state.yaml`,
              controlRoot: normalizedControlRoot,
              pairRoot,
              pairFilePath,
              artifactRoot,
              sharedArtifactPaths: [`${seriesRoot}/state.yaml`, `${seriesRoot}/SERIES.md`]
            }
          ]
        : [];
    });
  });

  return {
    targets: [...standalone, ...series].sort((left, right) => left.pairFilePath.localeCompare(right.pairFilePath)),
    inconsistencies
  };
}

export function listPairTargets(execRoot: string): PairTarget[] {
  const result = listPairTargetsResult(execRoot);
  const inconsistencyResult = result.inconsistencies[0];
  if (inconsistencyResult !== undefined) refuseSeriesInconsistency(inconsistencyResult);
  return result.targets;
}

export function listActivePairTargets(execRoot: string, operation = 'lifecycle-discovery'): ActivePairTarget[] {
  const result = listPairTargetsResult(execRoot);
  reportSeriesInconsistencies(operation, result.inconsistencies);
  return result.targets.filter((target) => target.phase !== 'D-merge');
}

export function isOwnedIssueArtifactPath(ownership: IssueArtifactOwnership, repoPath: string): boolean {
  const normalizedPath = normalizeRepoPath(repoPath);
  return (
    normalizedPath === ownership.artifactRoot ||
    normalizedPath.startsWith(`${ownership.artifactRoot}/`) ||
    ownership.sharedArtifactPaths.some((sharedPath) => sharedPath === normalizedPath)
  );
}

export function transitionSeriesLeaf(
  ...[execRoot, config, series, leaf, to]: [string, IssuesConfig, string, string, IssuePhase]
): void {
  const seriesRoot = normalizeRepoPath(seriesDir(config, series));
  const stateFilePath = path.join(execRoot, seriesRoot, 'state.yaml');
  const stateFileRepoPath = normalizeRepoPath(path.relative(execRoot, stateFilePath));
  const seriesState = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
  const current = seriesState.leaves[leaf];
  if (current === undefined) throw new Error(`Expected ${series}:${leaf} in ${stateFileRepoPath}`);
  if (current.drill === true && to === 'D-merge')
    throw new Error(`Drill target ${series}:${leaf} cannot enter D-merge`);
  if (!isAllowedTransition(current.phase, to)) {
    throw new Error(
      `Illegal series transition ${JSON.stringify({ series, leaf, from: current.phase, to, stateFilePath: stateFileRepoPath })}`
    );
  }
  const packetContract = to === 'I-ready' ? EXECUTION_PACKET_CONTRACT_CURRENT : current.packet_contract;

  const nextState: SeriesState = {
    series: seriesState.series,
    created: seriesState.created,
    ...(seriesState.seed_path === undefined ? {} : { seed_path: seriesState.seed_path }),
    leaves: {
      ...seriesState.leaves,
      [leaf]: {
        phase: to,
        created: current.created,
        ...(packetContract === undefined ? {} : { packet_contract: packetContract }),
        ...(current.phases === undefined ? {} : { phases: current.phases }),
        // The creation-time posture survives every phase move: W5 staffs the check from it, so a
        // transition that dropped it would silently revert the issue to the strict default.
        ...issuePostureYamlFields(current),
        ...(current.merge_candidate === undefined ? {} : { merge_candidate: current.merge_candidate }),
        ...reviewRoundsYamlField({ review_rounds: nextReviewRounds(current.phase, to, current.review_rounds) })
      }
    }
  };
  writeYaml(stateFilePath, seriesStateToYamlMap(nextState));
  assertSeriesMatchesPhysical(
    execRoot,
    config,
    parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath)
  );
}
