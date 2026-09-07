#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ArtifactTarget } from './artifact-registry-model';
import { activeIssuesRoot, issueDir, parseIssueState, parseSeriesState, readConfig } from './config-state-codec';
import { resolveIssueMergeHold } from './creation-gate-policy';
import type { IssuesConfig } from './lifecycle-model';
import { loadYamlMap, normalizeRepoPath } from './run-status-protocol';

export class DrillTargetError extends Error {}

function statePath(controlRoot: string, target: ArtifactTarget, config: IssuesConfig): string {
  const root = path.join(controlRoot, activeIssuesRoot(config));
  return target.target === 'issue'
    ? path.join(controlRoot, issueDir(config, target.slug, controlRoot), 'state.yaml')
    : path.join(root, target.series, 'state.yaml');
}

export function isDrillTarget(
  controlRoot: string,
  target: ArtifactTarget,
  config: IssuesConfig = readConfig(controlRoot)
): boolean {
  const filePath = statePath(controlRoot, target, config);
  const repoPath = normalizeRepoPath(path.relative(controlRoot, filePath));
  const raw = fs.readFileSync(filePath, 'utf8');
  if (target.target === 'issue') return parseIssueState(raw, repoPath).drill === true;
  const leaf = parseSeriesState(raw, repoPath).leaves[target.leaf];
  if (leaf === undefined) throw new Error(`Expected ${target.series}:${target.leaf} in ${repoPath}`);
  return leaf.drill === true;
}

export function isDrillTargetIfPresent(
  controlRoot: string,
  target: ArtifactTarget,
  config: IssuesConfig = readConfig(controlRoot)
): boolean {
  const filePath = statePath(controlRoot, target, config);
  if (!fs.existsSync(filePath)) return false;
  // A recorded registry target can outlive an issue-to-series conversion of its state file, so a
  // state form that no longer matches the target form, or a leaf the series no longer carries,
  // counts as absent rather than surfacing as a parse failure of the other form.
  const repoPath = normalizeRepoPath(path.relative(controlRoot, filePath));
  const raw = fs.readFileSync(filePath, 'utf8');
  const seriesForm = typeof loadYamlMap(raw, repoPath).series === 'string';
  if (target.target === 'issue') return !seriesForm && parseIssueState(raw, repoPath).drill === true;
  if (!seriesForm) return false;
  return parseSeriesState(raw, repoPath).leaves[target.leaf]?.drill === true;
}

export function isMergeHeldTarget(
  controlRoot: string,
  target: ArtifactTarget,
  config: IssuesConfig = readConfig(controlRoot)
): boolean {
  const filePath = statePath(controlRoot, target, config);
  const repoPath = normalizeRepoPath(path.relative(controlRoot, filePath));
  const raw = fs.readFileSync(filePath, 'utf8');
  if (target.target === 'issue') return resolveIssueMergeHold(parseIssueState(raw, repoPath).merge_hold) === 'yes';
  const leaf = parseSeriesState(raw, repoPath).leaves[target.leaf];
  if (leaf === undefined) throw new Error(`Expected ${target.series}:${target.leaf} in ${repoPath}`);
  return resolveIssueMergeHold(leaf.merge_hold) === 'yes';
}

export function assertNotDrillTarget(controlRoot: string, target: ArtifactTarget, operation: string): void {
  if (isDrillTarget(controlRoot, target)) {
    throw new DrillTargetError(`${operation} excludes drill target ${JSON.stringify(target)}`);
  }
}
