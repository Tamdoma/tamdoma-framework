#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type {
  ActivePairTarget,
  IssueArtifactOwnership,
  IssuePhase,
  IssuesConfig,
  OpenedRunStatusBlockEvent,
  PairTarget,
  RunStatusBlockedLedger,
  ResolvedRunStatusBlockEvent,
  SeriesState
} from './lifecycle-model';
import type { JsonYamlMap, JsonYamlValue, PresentRunStatusRead, VersionedRunStatus } from './run-status-model';
import { isAllowedTransition, loadYamlMap, normalizeRepoPath } from './run-status-protocol';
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
  assert,
  assertSeriesMatchesPhysical,
  discoverSeriesStates,
  parseWorktreePorcelain,
  resolveControlRoot,
  resolveManagedRoot,
  resolveSeriesLeafArtifact
} from './repository-discovery';
import type { RunStatusTarget } from './repository-discovery';
import { assertRunStatusBlockResolution, resolveSlug, runStatusBlockedLedger } from './run-status-boundaries';
import {
  assertLegalRunStatusSuccessorForStatus,
  pendingResolvedBlockRecovery,
  reduceRunStatusBlockLedger
} from './run-status-verdict';
import { createVersionedRunStatus, resolveRunStatusTarget, runStatusJudgeContext } from './run-status-store';
import { mutateRunStatus } from './merge-status-reconciliation';
import type { ResolveRunStatusBlockInput, ResolveRunStatusBlockRequest } from './run-status-blocks';
import {
  invalidatedRecordsForResolvedBlock,
  nextRunStatusBlockTimestamp,
  parseResolveRunStatusBlockInput,
  throwRunStatusBlockCommandError
} from './run-status-blocks';

export function resolveRunStatusBlock(request: ResolveRunStatusBlockRequest): PresentRunStatusRead {
  const target = resolveRunStatusTarget(request);
  const input = parseResolveRunStatusBlockInput(target, request.params);
  return mutateRunStatus({
    target,
    requireExisting: true,
    mutate: (lockedTarget, current) => resolveRunStatusBlockMutation(lockedTarget, current, input, request.params)
  });
}

function requireOldestUnresolvedBlock(
  target: RunStatusTarget,
  current: VersionedRunStatus | undefined,
  input: ResolveRunStatusBlockInput,
  params: string
): { current: VersionedRunStatus; blocked: RunStatusBlockedLedger; opened: OpenedRunStatusBlockEvent } {
  if (current === undefined)
    throwRunStatusBlockCommandError(
      'resolve-block',
      target,
      params,
      'resolve-block.params',
      'Expected an existing run status'
    );
  if (current.next_step !== 'block.resolve') {
    throwRunStatusBlockCommandError(
      'resolve-block',
      target,
      params,
      'resolve-block.params.block_id',
      'Resolving a block requires block.resolve to be the active next_step',
      current.next_step,
      ['block.resolve']
    );
  }
  const blocked = runStatusBlockedLedger(current);
  if (blocked === undefined)
    throwRunStatusBlockCommandError(
      'resolve-block',
      target,
      params,
      'resolve-block.params.block_id',
      'Resolving a block requires a blocked event ledger'
    );
  const reduction = reduceRunStatusBlockLedger(blocked.events, (field, message, observed, allowed) =>
    throwRunStatusBlockCommandError(
      'resolve-block',
      target,
      params,
      `resolve-block.params.${field}`,
      message,
      observed,
      allowed
    )
  );
  const opened = reduction.unresolvedOpenedEvents[0];
  if (opened === undefined)
    throwRunStatusBlockCommandError(
      'resolve-block',
      target,
      params,
      'resolve-block.params.block_id',
      'Resolving a block requires an unresolved opening'
    );
  if (input.block_id !== opened.block_id)
    throwRunStatusBlockCommandError(
      'resolve-block',
      target,
      params,
      'resolve-block.params.block_id',
      'resolve-block must target the oldest unresolved block',
      input.block_id,
      [opened.block_id]
    );
  return { current, blocked, opened };
}

function resolveRunStatusBlockMutation(
  target: RunStatusTarget,
  currentStatus: VersionedRunStatus | undefined,
  input: ResolveRunStatusBlockInput,
  params: string
): VersionedRunStatus {
  const { current, blocked, opened } = requireOldestUnresolvedBlock(target, currentStatus, input, params);
  const resolved: ResolvedRunStatusBlockEvent = {
    event: 'resolved',
    block_id: input.block_id,
    slot: input.slot,
    recorded_at: nextRunStatusBlockTimestamp(),
    resolution_action: input.resolution_action,
    resume_step: input.resume_step
  };
  assertRunStatusBlockResolution(
    opened,
    resolved,
    'resolve-block.params',
    target.repoPath,
    runStatusJudgeContext(target)
  );
  const invalidated = invalidatedRecordsForResolvedBlock(current, input.resolution_action);
  const nextBlocked = { events: [...blocked.events, resolved] };
  const remaining = reduceRunStatusBlockLedger(nextBlocked.events, (field, message, observed, allowed) =>
    throwRunStatusBlockCommandError(
      'resolve-block',
      target,
      params,
      `resolve-block.params.${field}`,
      message,
      observed,
      allowed
    )
  ).unresolvedOpenedEvents;
  const candidate = createVersionedRunStatus(
    remaining.length === 0 ? input.resume_step : 'block.resolve',
    invalidated.records,
    invalidated.clearMergeVerdicts ? undefined : current.merge_verdicts,
    nextBlocked
  );
  const recovery = remaining.length === 0 ? pendingResolvedBlockRecovery(candidate) : undefined;
  const next =
    recovery === undefined || recovery.allowedNextSteps.includes(candidate.next_step)
      ? candidate
      : createVersionedRunStatus(
          recovery.allowedNextSteps[0],
          invalidated.records,
          invalidated.clearMergeVerdicts ? undefined : current.merge_verdicts,
          nextBlocked
        );
  assertLegalRunStatusSuccessorForStatus(target.phase, next, `${target.repoPath}.next_step`);
  return next;
}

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
  return {
    kind: 'series-leaf',
    slug: resolved.leaf,
    series: resolved.series,
    seriesRoot,
    artifactRoot: resolveSeriesLeafArtifact(controlRoot, config, resolved.series, resolved.leaf).repoPath,
    sharedArtifactPaths: [`${seriesRoot}/state.yaml`, `${seriesRoot}/SERIES.md`]
  };
}

export function pairRootForArtifact(controlRoot: string, artifactRoot: string): string {
  return fs.statSync(path.join(controlRoot, artifactRoot)).isDirectory()
    ? artifactRoot
    : normalizeRepoPath(path.dirname(artifactRoot));
}

export function listPairTargets(execRoot: string): PairTarget[] {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const config = readConfig(controlRoot);
  const normalizedControlRoot = normalizeAbsolutePath(controlRoot);
  const issuesRoot = path.join(controlRoot, activeIssuesRoot(config));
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
          const pairRoot = pairRootForArtifact(controlRoot, artifactRoot);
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
    assertSeriesMatchesPhysical(controlRoot, config, seriesState);
    const seriesRoot = normalizeRepoPath(seriesDir(config, seriesState.series));
    return Object.entries(seriesState.leaves).flatMap(([leaf, leafState]): PairTarget[] => {
      const artifactRoot = resolveSeriesLeafArtifact(controlRoot, config, seriesState.series, leaf).repoPath;
      const pairRoot = pairRootForArtifact(controlRoot, artifactRoot);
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

  return [...standalone, ...series].sort((left, right) => left.pairFilePath.localeCompare(right.pairFilePath));
}

export function listActivePairTargets(execRoot: string): ActivePairTarget[] {
  return listPairTargets(execRoot).filter((target) => target.phase !== 'D-merge');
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
  if (!isAllowedTransition(current.phase, to)) {
    throw new Error(
      `Illegal series transition ${JSON.stringify({ series, leaf, from: current.phase, to, stateFilePath: stateFileRepoPath })}`
    );
  }

  const nextState: SeriesState = {
    series: seriesState.series,
    created: seriesState.created,
    ...(seriesState.seed_path === undefined ? {} : { seed_path: seriesState.seed_path }),
    leaves: {
      ...seriesState.leaves,
      [leaf]: {
        phase: to,
        created: current.created,
        ...(current.merge_candidate === undefined ? {} : { merge_candidate: current.merge_candidate })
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

export function advanceSeriesLeafForApprovalRoot(
  ...[execRoot, config, series, leaf, to]: [string, IssuesConfig, string, string, IssuePhase]
): void {
  const seriesRoot = normalizeRepoPath(seriesDir(config, series));
  const stateFilePath = path.join(execRoot, seriesRoot, 'state.yaml');
  const stateFileRepoPath = normalizeRepoPath(path.relative(execRoot, stateFilePath));
  const seriesState = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
  const current = seriesState.leaves[leaf];
  if (current === undefined) throw new Error(`Expected ${series}:${leaf} in ${stateFileRepoPath}`);
  resolveSeriesLeafArtifact(execRoot, config, series, leaf);
  const legalApproval = to === 'D-merge' && (current.phase === to || isAllowedTransition(current.phase, to));
  if (!legalApproval) {
    throw new Error(
      `Illegal series transition ${JSON.stringify({ series, leaf, from: current.phase, to, stateFilePath: stateFileRepoPath })}`
    );
  }
  if (current.phase === to) return;

  const nextState: SeriesState = {
    series: seriesState.series,
    created: seriesState.created,
    ...(seriesState.seed_path === undefined ? {} : { seed_path: seriesState.seed_path }),
    leaves: {
      ...seriesState.leaves,
      [leaf]: {
        phase: to,
        created: current.created,
        ...(current.merge_candidate === undefined ? {} : { merge_candidate: current.merge_candidate })
      }
    }
  };
  writeYaml(stateFilePath, seriesStateToYamlMap(nextState));
  const written = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
  const preserved = [
    written.seed_path === seriesState.seed_path,
    written.leaves[leaf].phase === to,
    written.leaves[leaf].created === current.created,
    JSON.stringify(written.leaves[leaf].merge_candidate) === JSON.stringify(current.merge_candidate)
  ].every(Boolean);
  assert(preserved, `Series approval write drifted for ${series}:${leaf}`);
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

export function advanceSeriesLeafForApproval(
  ...[execRoot, config, series, leaf, to]: [string, IssuesConfig, string, string, IssuePhase]
): void {
  const controlRoot = resolveControlRoot(execRoot, config);
  advanceSeriesLeafForApprovalRoot(controlRoot, readConfig(controlRoot), series, leaf, to);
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
