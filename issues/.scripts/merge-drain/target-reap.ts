#!/usr/bin/env bun

import * as path from 'path';
import type { ArtifactTarget } from '../lifecycle';
import { TARGET_REAP_RETAINED_REASONS, type TargetReapResult } from '../reap-contract';
import type { MergeTarget } from './merge-drain-model';
import type { HerdrAgent, MergeDrainNarrationEvent } from './herdr-boundaries';
import { jsonObject, jsonString, parseJson } from './merge-policy';
import { runTargetReapProcess } from './target-reap-effects';

type DrainTargetReapResult = TargetReapResult;
type DrainTargetReapReason = Extract<DrainTargetReapResult, { outcome: 'retained' }>['reason'];

function artifactTargetForMerge(target: MergeTarget): ArtifactTarget {
  return target.kind === 'standalone'
    ? { target: 'issue', slug: target.slug }
    : { target: 'series', series: target.series, leaf: target.leaf };
}

function targetReapReason(value: string): DrainTargetReapReason | undefined {
  return (TARGET_REAP_RETAINED_REASONS as readonly string[]).includes(value)
    ? (value as DrainTargetReapReason)
    : undefined;
}

function parseTargetReapOutput(raw: string, target: ArtifactTarget): DrainTargetReapResult {
  const value = jsonObject(parseJson(raw, 'target reap output'), 'target reap output');
  const outcome = jsonString(value.outcome, 'target reap output.outcome');
  if (JSON.stringify(value.target) !== JSON.stringify(target))
    throw new Error(
      `Target reap returned a mismatched target ${JSON.stringify({ expected: target, actual: value.target })}`
    );
  if (outcome === 'closed') return { outcome, target };
  const reasonValue = jsonString(value.reason, 'target reap output.reason');
  const reason = targetReapReason(reasonValue);
  if (outcome !== 'retained' || reason === undefined)
    throw new Error(`Target reap returned an invalid result ${JSON.stringify(value)}`);
  return { outcome, target, reason };
}

export function runTargetReapCommand(
  controlRoot: string,
  target: MergeTarget,
  caller: HerdrAgent
): DrainTargetReapResult {
  const artifactTarget = artifactTargetForMerge(target);
  const targetArgs =
    artifactTarget.target === 'issue'
      ? ['issue', artifactTarget.slug]
      : ['series', artifactTarget.series, artifactTarget.leaf];
  const command = [path.join(controlRoot, 'issues', '.scripts', 'reap.ts'), '--target', ...targetArgs, '--execute'];
  const result = runTargetReapProcess(process.execPath, command, controlRoot, {
    ...process.env,
    HERDR_WORKSPACE_ID: caller.workspaceId,
    HERDR_TAB_ID: caller.tabId,
    HERDR_PANE_ID: caller.paneId
  });
  if (result.error !== undefined || result.status !== 0)
    throw new Error(
      `Target reap command failed ${JSON.stringify({ command: [process.execPath, ...command], target: target.identity, status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr, error: result.error?.message })}`
    );
  return parseTargetReapOutput(result.stdout, artifactTarget);
}

export interface TargetReapDrainEffects {
  reapTarget(
    target: MergeTarget,
    caller: HerdrAgent
  ): Extract<MergeDrainNarrationEvent, { event: 'target-reap' }>['result'];
  narrate(event: MergeDrainNarrationEvent): void;
}

export function reapMergedTarget(target: MergeTarget, merger: HerdrAgent, effects: TargetReapDrainEffects): void {
  effects.narrate({ event: 'target-reap', target: target.identity, result: effects.reapTarget(target, merger) });
}
