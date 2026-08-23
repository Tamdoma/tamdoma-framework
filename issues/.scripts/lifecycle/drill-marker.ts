#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ArtifactTarget } from './artifact-registry-model';
import { activeIssuesRoot, parseIssueState, parseSeriesState, readConfig } from './config-state-codec';
import { resolveIssueMergeHold } from './creation-gate-policy';
import type { IssuesConfig } from './lifecycle-model';
import { normalizeRepoPath } from './run-status-protocol';

export class DrillTargetError extends Error {}

function statePath(controlRoot: string, target: ArtifactTarget, config: IssuesConfig): string {
  const root = path.join(controlRoot, activeIssuesRoot(config));
  return target.target === 'issue'
    ? path.join(root, target.slug, 'state.yaml')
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
  return isDrillTarget(controlRoot, target, config);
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
