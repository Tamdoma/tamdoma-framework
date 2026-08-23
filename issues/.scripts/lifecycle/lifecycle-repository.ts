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
import type { JsonYamlMap, JsonYamlValue } from './run-status-model';
import { isAllowedTransition, loadYamlMap, normalizeRepoPath } from './run-status-protocol';
import { issuePostureYamlFields } from './creation-gate-policy';
import { reviewRoundsYamlField } from './issue-state-fields-codec';
import { EXECUTION_PACKET_CONTRACT_CURRENT } from './lifecycle-model';
import type { ManagedWorktree } from './config-state-codec';
import {
  activeIssuesRoot,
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
import {
  artifactRootRepoPath,
  assertSeriesMatchesPhysical,
  discoverSeriesStates,
  nextReviewRounds,
  parseWorktreePorcelain,
  resolveControlRoot,
  resolveManagedRoot,
  resolvePhysicalArtifact,
  resolveSeriesLeafArtifactResult,
  reportSeriesInconsistencies,
  refuseSeriesInconsistency,
  validateSeriesMatchesPhysical
} from './repository-discovery';
import type { SeriesInconsistency } from './repository-discovery';
import { resolveSlug } from './run-status-boundaries';

export { preflightRunStatusBlock, resolveRunStatusBlock } from './run-status-block-repository';

export function resolveIssueArtifactOwnership(execRoot: string, slug: string): IssueArtifactOwnership {
  const resolved = resolveSlug(execRoot, slug);
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const config = readConfig(controlRoot);
  if (resolved.target === 'issue') {
    return {
      kind: 'standalone',
      slug: resolved.slug,
      artifactRoot: normalizeRepoPath(issueDir(config, resolved.slug)),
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
          const artifactRoot = normalizeRepoPath(issueDir(config, entry.name));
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

export const ISSUE_MASTER_SCRIPTS_DIR = '${CLAUDE_PROJECT_DIR}/issues/.scripts';

export const ISSUE_MASTER_HOOK_TIMEOUT_SECONDS = 120;

export const ISSUE_MASTER_HOOK_EVENTS = ['SessionStart', 'Stop'] as const;

export type IssueMasterHookEvent = (typeof ISSUE_MASTER_HOOK_EVENTS)[number];

export const ISSUE_MASTER_SETTINGS_ENTRIES: Record<'statusLine' | IssueMasterHookEvent, JsonYamlMap> = {
  statusLine: {
    type: 'command',
    command: `bun "${ISSUE_MASTER_SCRIPTS_DIR}/issue-master-context-statusline.ts"`
  },
  SessionStart: {
    matcher: '',
    hooks: [
      {
        type: 'command',
        command: 'bun',
        args: [`${ISSUE_MASTER_SCRIPTS_DIR}/issue-master-session-start.ts`],
        timeout: ISSUE_MASTER_HOOK_TIMEOUT_SECONDS
      }
    ]
  },
  Stop: {
    matcher: '',
    hooks: [
      {
        type: 'command',
        command: 'bun',
        args: [`${ISSUE_MASTER_SCRIPTS_DIR}/issue-master-stop-hook.ts`],
        timeout: ISSUE_MASTER_HOOK_TIMEOUT_SECONDS
      }
    ]
  }
};

export interface IssueMasterSettingsStamp {
  readonly status: 'created' | 'updated' | 'unchanged';
  readonly added: readonly string[];
}

export interface IssueMasterSettingsPlan {
  readonly settings: JsonYamlMap;
  readonly added: readonly string[];
}

export interface IssueMasterEntryCheck {
  readonly settingsPath: string;
  readonly entryKey: string;
  readonly expected: JsonYamlValue;
  readonly actual: JsonYamlValue;
}

export class IssueMasterSettingsError extends Error {}

export function isJsonYamlMap(value: JsonYamlValue): value is JsonYamlMap {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function jsonArraysEqual(left: JsonYamlValue[], right: JsonYamlValue[]): boolean {
  return left.length === right.length && left.every((item, index) => jsonValuesEqual(item, right[index]));
}

export function jsonMapsEqual(left: JsonYamlMap, right: JsonYamlMap): boolean {
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => key in right && jsonValuesEqual(left[key], right[key]))
  );
}

export function jsonValuesEqual(left: JsonYamlValue, right: JsonYamlValue): boolean {
  if (Array.isArray(left) || Array.isArray(right))
    return Array.isArray(left) && Array.isArray(right) && jsonArraysEqual(left, right);
  if (isJsonYamlMap(left) || isJsonYamlMap(right))
    return isJsonYamlMap(left) && isJsonYamlMap(right) && jsonMapsEqual(left, right);
  return left === right;
}

export function issueMasterSettingsPath(repoRoot: string): string {
  return path.join(repoRoot, '.claude', 'settings.json');
}

export function assertIssueMasterEntryMatches(check: IssueMasterEntryCheck): void {
  if (jsonValuesEqual(check.expected, check.actual)) return;
  throw new IssueMasterSettingsError(
    `Refusing to overwrite a divergent issue-master settings entry ${JSON.stringify({
      file: normalizeAbsolutePath(check.settingsPath),
      entry: check.entryKey,
      expected: check.expected,
      actual: check.actual
    })}`
  );
}

export function parseIssueMasterSettings(raw: string, settingsPath: string): JsonYamlMap {
  const parsed = ((): JsonYamlValue => {
    try {
      return JSON.parse(raw) as JsonYamlValue;
    } catch (error) {
      throw new IssueMasterSettingsError(
        `Unable to parse ${normalizeAbsolutePath(settingsPath)}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  })();
  if (!isJsonYamlMap(parsed))
    throw new IssueMasterSettingsError(`Expected a JSON object in ${normalizeAbsolutePath(settingsPath)}`);
  return parsed;
}

export function readIssueMasterSettings(settingsPath: string): JsonYamlMap | null {
  if (!fs.existsSync(settingsPath)) return null;
  return parseIssueMasterSettings(fs.readFileSync(settingsPath, 'utf8'), settingsPath);
}
