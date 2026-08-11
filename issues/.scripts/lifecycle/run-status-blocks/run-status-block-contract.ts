#!/usr/bin/env bun

import { execFileSync } from 'child_process';
import * as path from 'path';
import type {
  MergeCandidateEvidence,
  RunStatusBlockResolutionAction,
  RunStatusBlockResumeStep,
  RunStatusBlockRoute,
  RunStatusBlockSourceStep,
  RunStatusSlot
} from '../lifecycle-model';
import {
  RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS,
  RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS
} from '../lifecycle-model';
import type { JsonYamlValue, PresentRunStatusRead, RunStatusMergeVerdicts } from '../run-status-model';
import type { YamlMap, YamlNode } from '../run-status-protocol';
import { YamlContentError, asClosedString, asMap, asString, normalizeRepoPath } from '../run-status-protocol';
import { issueDir, readConfig, seriesDir } from '../config-state-codec';
import type {
  RunStatusMergeVerdictWriteRequest,
  RunStatusTarget,
  RunStatusTargetRequest
} from '../repository-discovery';
import { artifactRootRepoPath, resolveSeriesLeafArtifact } from '../repository-discovery';
import { isUuid } from '../run-status-boundaries';
import { createProtocolPreservingRunStatus, resolveRunStatusTarget, runStatusTargetKey } from '../run-status-store';
import { mutateRunStatus, pauseForRunStatusHook, writeDMergeCandidate } from '../merge-status-reconciliation';
import { captureRecordedMergeCandidate, invalidateRunStatusNextStep, isDualMergeReady } from '../run-status-transitions';

export function advanceDualMergeReadyPhase(target: RunStatusTarget, evidence: MergeCandidateEvidence): boolean {
  pauseForRunStatusHook('before-phase-advance');
  return writeDMergeCandidate(target, evidence);
}

export function commitDualMergeReadyCheckpoint(target: RunStatusTarget): void {
  const config = readConfig(target.controlRoot);
  if (target.resolved.target === 'issue') {
    commitCheckpoint(
      target.controlRoot,
      [normalizeRepoPath(issueDir(config, target.resolved.slug))],
      `chore(${target.resolved.slug}): checkpoint dual merge-ready transition`
    );
    return;
  }
  const seriesStateRepoPath = normalizeRepoPath(path.join(seriesDir(config, target.resolved.series), 'state.yaml'));
  const leafArtifactRepoPath = resolveSeriesLeafArtifact(
    target.controlRoot,
    config,
    target.resolved.series,
    target.resolved.leaf
  ).repoPath;
  commitCheckpoint(
    target.controlRoot,
    [artifactRootRepoPath(target.controlRoot, leafArtifactRepoPath), seriesStateRepoPath],
    `chore(${target.resolved.leaf}): checkpoint dual merge-ready transition`
  );
}

export function writeRunStatusMergeVerdict(request: RunStatusMergeVerdictWriteRequest): PresentRunStatusRead {
  const target = resolveRunStatusTarget(request);
  let capturedMergeCandidate: MergeCandidateEvidence | undefined;
  return mutateRunStatus({
    target,
    requireExisting: true,
    mutate: (lockedTarget, current) => {
      if (current === undefined) throw new Error(`Expected run status ${lockedTarget.repoPath}`);
      if (lockedTarget.phase !== 'C-ready' && lockedTarget.phase !== 'C-fix') {
        throw new Error(
          `Illegal run-status merge verdict ${JSON.stringify({ target: lockedTarget.repoPath, phase: lockedTarget.phase, current_token: current.next_step, slot: request.slot, verdict: request.verdict })}`
        );
      }
      if (current.next_step !== 'check.review') {
        throw new Error(
          `Illegal run-status merge verdict ${JSON.stringify({ target: lockedTarget.repoPath, phase: lockedTarget.phase, current_token: current.next_step, slot: request.slot, verdict: request.verdict, required_current_token: 'check.review' })}`
        );
      }
      const mergeVerdicts: RunStatusMergeVerdicts = { ...current.merge_verdicts, [request.slot]: request.verdict };
      capturedMergeCandidate = isDualMergeReady(mergeVerdicts)
        ? captureRecordedMergeCandidate(lockedTarget)
        : undefined;
      if (isDualMergeReady(mergeVerdicts))
        return createProtocolPreservingRunStatus(current, 'merge.park', current.records, mergeVerdicts);
      // A settled check cycle with any not-yet-merge-ready verdict routes to
      // repair; leaving next_step at check.review strands the driver on a
      // stale stage with no dispatchable action.
      return mergeVerdicts.a !== undefined && mergeVerdicts.b !== undefined
        ? createProtocolPreservingRunStatus(
            current,
            'repair.execute',
            invalidateRunStatusNextStep(current, 'repair.execute').records,
            mergeVerdicts
          )
        : createProtocolPreservingRunStatus(current, current.next_step, current.records, mergeVerdicts);
    },
    afterWrite: (lockedTarget, written) => {
      const mergeVerdicts = written.merge_verdicts;
      if (mergeVerdicts === undefined || !isDualMergeReady(mergeVerdicts)) return;
      if (capturedMergeCandidate === undefined)
        throw new Error(`Expected captured merge candidate for ${runStatusTargetKey(lockedTarget)}`);
      if (advanceDualMergeReadyPhase(lockedTarget, capturedMergeCandidate))
        commitDualMergeReadyCheckpoint(lockedTarget);
    }
  });
}

export interface OpenRunStatusBlockRequest extends RunStatusTargetRequest {
  params: string;
}

export interface ResolveRunStatusBlockRequest extends RunStatusTargetRequest {
  params: string;
}

export interface OpenRunStatusBlockInput {
  source_step: RunStatusBlockSourceStep;
  slot: RunStatusSlot;
  blocking_clause: string;
  evidence: string;
  route: RunStatusBlockRoute;
}

export interface ResolveRunStatusBlockInput {
  block_id: string;
  slot: RunStatusSlot;
  resolution_action: RunStatusBlockResolutionAction;
  resume_step: RunStatusBlockResumeStep;
}

export function clipRunStatusDiagnosticText(value: string): string {
  const codePoints = [...value];
  return codePoints.length <= RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS
    ? value
    : codePoints.slice(0, RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS).join('');
}

export function throwRunStatusBlockCommandError(
  ...[command, target, params, field, message, observed, allowed]: [
    command: 'open-block' | 'resolve-block',
    target: RunStatusTarget,
    params: string,
    field: string,
    message: string,
    observed?: JsonYamlValue,
    allowed?: readonly string[]
  ]
): never {
  const details = JSON.stringify({
    target: target.repoPath,
    field,
    message,
    ...(observed === undefined ? {} : { observed }),
    ...(allowed === undefined ? {} : { allowed }),
    params
  });
  throw new Error(clipRunStatusDiagnosticText(`${command} failed ${details}`));
}

export function parseRunStatusBlockCommandMap(
  command: 'open-block' | 'resolve-block',
  target: RunStatusTarget,
  params: string
): YamlMap {
  try {
    return asMap(JSON.parse(params) as YamlNode, `${command}.params`);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return throwRunStatusBlockCommandError(command, target, params, `${command}.params`, error.message);
    }
    if (error instanceof YamlContentError) {
      return throwRunStatusBlockCommandError(
        command,
        target,
        params,
        error.field,
        error.message,
        error.observed,
        error.allowed
      );
    }
    throw error;
  }
}

export function blockCommandText(
  ...[command, target, params, value, field]: [
    'open-block' | 'resolve-block',
    RunStatusTarget,
    string,
    YamlNode,
    string
  ]
): string {
  try {
    const text = asString(value, field);
    if (text.trim().length === 0) {
      throw new YamlContentError(`Expected ${field} to be non-empty after trimming`, field, text);
    }
    if ([...text].length > RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS) {
      throw new YamlContentError(
        `Expected ${field} to contain at most ${RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS} Unicode code points`,
        field,
        text
      );
    }
    return text;
  } catch (error) {
    if (error instanceof YamlContentError) {
      return throwRunStatusBlockCommandError(
        command,
        target,
        params,
        error.field,
        error.message,
        error.observed,
        error.allowed
      );
    }
    throw error;
  }
}

export function blockCommandString(
  ...[command, target, params, value, field]: [
    'open-block' | 'resolve-block',
    RunStatusTarget,
    string,
    YamlNode,
    string
  ]
): string {
  try {
    return asString(value, field);
  } catch (error) {
    if (error instanceof YamlContentError) {
      return throwRunStatusBlockCommandError(
        command,
        target,
        params,
        error.field,
        error.message,
        error.observed,
        error.allowed
      );
    }
    throw error;
  }
}

export function blockCommandClosedString<T extends string>(
  ...[command, target, params, value, field, allowedValues]: [
    'open-block' | 'resolve-block',
    RunStatusTarget,
    string,
    YamlNode,
    string,
    readonly T[]
  ]
): T {
  try {
    return asClosedString(value, field, allowedValues);
  } catch (error) {
    if (error instanceof YamlContentError) {
      return throwRunStatusBlockCommandError(
        command,
        target,
        params,
        error.field,
        error.message,
        error.observed,
        error.allowed
      );
    }
    throw error;
  }
}

export function blockCommandBlockId(
  ...[command, target, params, value, field]: [
    'open-block' | 'resolve-block',
    RunStatusTarget,
    string,
    YamlNode,
    string
  ]
): string {
  const blockId = blockCommandString(command, target, params, value, field);
  if (!isUuid(blockId)) {
    throwRunStatusBlockCommandError(command, target, params, field, `Expected ${field} to be a UUID`, blockId);
  }
  return blockId;
}

export function execGit(root: string, args: string[], env: NodeJS.ProcessEnv = process.env): void {
  execFileSync('git', ['-C', root, ...args], { stdio: 'ignore', env });
}

export function commitCheckpoint(controlRoot: string, repoPaths: string[], message: string): void {
  execGit(controlRoot, ['add', '--', ...repoPaths]);
  execGit(controlRoot, ['commit', '-m', message, '--', ...repoPaths]);
}
