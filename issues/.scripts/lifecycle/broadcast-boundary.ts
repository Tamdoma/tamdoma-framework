#!/usr/bin/env bun

import { runSpawnSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import { artifactTargetKey, parseArtifactTargetKey, type ArtifactTarget } from './artifact-registry-model';
import { issueDir, parseIssueState, parseSeriesState, readConfig, seriesDir } from './config-state-codec';
import type { IssuesConfig } from './lifecycle-model';

export class BroadcastTargetError extends Error {}

function validComponent(value: string): boolean {
  return value.length > 0 && value !== '.' && value !== '..' && !value.includes('/') && !value.includes('\\');
}

function targetComponents(target: ArtifactTarget): readonly string[] {
  return target.target === 'issue' ? [target.slug] : [target.series, target.leaf];
}

export function parseLifecycleBroadcastTarget(token: string | undefined): ArtifactTarget {
  if (typeof token !== 'string' || token.length === 0) throw new BroadcastTargetError('Broadcast target is required');
  const parsed = parseArtifactTargetKey(token);
  if (
    parsed === undefined ||
    artifactTargetKey(parsed) !== token ||
    targetComponents(parsed).some((value) => !validComponent(value))
  )
    throw new BroadcastTargetError(`Malformed broadcast target ${JSON.stringify(token)}`);
  return parsed;
}

function committedStateContent(execRoot: string, filePath: string): string | undefined {
  const repoPath = path.relative(execRoot, filePath).split(path.sep).join('/');
  const log = runSpawnSync('git', ['-C', execRoot, 'log', '-1', '--format=%H', '--diff-filter=d', '--', repoPath], {
    encoding: 'utf8',
    windowsHide: true
  });
  const commitId = log.status === 0 ? log.stdout.trim() : '';
  if (!/^[0-9a-f]{40}$/.test(commitId)) return undefined;
  const show = runSpawnSync('git', ['-C', execRoot, 'show', `${commitId}:${repoPath}`], {
    encoding: 'utf8',
    windowsHide: true
  });
  return show.status === 0 ? show.stdout : undefined;
}

// A merged target's issue root is deleted by merge finalize before the post-merge broadcast runs, so the
// drill marker falls back to the last committed state.yaml when the working-tree copy is gone.
function stateContent(execRoot: string, filePath: string): string {
  if (fs.existsSync(filePath)) return fs.readFileSync(filePath, 'utf8');
  const committed = committedStateContent(execRoot, filePath);
  if (committed === undefined) throw new BroadcastTargetError(`Broadcast target state is missing ${filePath}`);
  return committed;
}

function issueDrillMarker(
  execRoot: string,
  config: IssuesConfig,
  target: Extract<ArtifactTarget, { target: 'issue' }>
): boolean {
  const filePath = path.join(execRoot, issueDir(config, target.slug, execRoot), 'state.yaml');
  const state = parseIssueState(stateContent(execRoot, filePath), filePath);
  if (state.slug !== target.slug)
    throw new BroadcastTargetError(`Broadcast target state identity mismatch ${filePath}`);
  return state.drill === true;
}

function seriesDrillMarker(
  execRoot: string,
  config: IssuesConfig,
  target: Extract<ArtifactTarget, { target: 'series' }>
): boolean {
  const filePath = path.join(execRoot, seriesDir(config, target.series), 'state.yaml');
  const state = parseSeriesState(stateContent(execRoot, filePath), filePath);
  if (state.series !== target.series)
    throw new BroadcastTargetError(`Broadcast target state identity mismatch ${filePath}`);
  const leaf = state.leaves[target.leaf];
  if (leaf === undefined) throw new BroadcastTargetError(`Broadcast target leaf is missing ${filePath}`);
  return leaf.drill === true;
}

export function assertLifecycleBroadcastTargetAllowed(execRoot: string, token: string | undefined): ArtifactTarget {
  const target = parseLifecycleBroadcastTarget(token);
  const config = readConfig(execRoot);
  const drill =
    target.target === 'issue'
      ? issueDrillMarker(execRoot, config, target)
      : seriesDrillMarker(execRoot, config, target);
  if (drill) throw new BroadcastTargetError(`Broadcast refuses typed drill target ${JSON.stringify(target)}`);
  return target;
}
