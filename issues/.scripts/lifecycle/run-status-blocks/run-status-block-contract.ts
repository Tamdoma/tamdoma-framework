#!/usr/bin/env bun

import * as path from 'path';
import type {
  MergeCandidateEvidence,
  RunStatusBlockEnvironmentalProbe,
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
import type {
  JsonYamlValue,
  PresentRunStatusRead,
  RunStatusMergeVerdicts,
  VersionedRunStatus
} from '../run-status-model';
import type { YamlMap, YamlNode } from '../run-status-protocol';
import { YamlContentError, asClosedString, asMap, asString, normalizeRepoPath } from '../run-status-protocol';
import { issueDir, readConfig, seriesDir } from '../config-state-codec';
import type {
  RunStatusMergeVerdictWriteRequest,
  RunStatusTarget,
  RunStatusTargetRequest
} from '../repository-discovery';
import {
  artifactRootRepoPath,
  refuseSeriesInconsistency,
  resolveSeriesLeafArtifactResult
} from '../repository-discovery';
import { isUuid } from '../run-status-boundaries';
import { createProtocolPreservingRunStatus, resolveRunStatusTarget, runStatusTargetKey } from '../run-status-store';
import { mutateRunStatus, pauseForRunStatusHook, writeDMergeCandidate } from '../merge-status-reconciliation';
import {
  captureRecordedMergeCandidate,
  invalidateRunStatusNextStep,
  isDualMergeReady,
  withoutRunStatusRecordKeys
} from '../run-status-transitions';
import type { CheckOverlapEstimate } from '../../check-overlap/check-overlap';
import { checkOverlapQualityRow, estimateTargetCheckOverlap } from '../check-overlap-gate';
import { appendTokenLedgerQualityRow } from '../token-ledger-store';
import { runCheckpointCommand } from '../run-status-effects';

export function advanceDualMergeReadyPhase(target: RunStatusTarget, evidence: MergeCandidateEvidence): boolean {
  pauseForRunStatusHook('before-phase-advance');
  return writeDMergeCandidate(target, evidence);
}

function checkpointTargetPaths(target: RunStatusTarget): string[] {
  const config = readConfig(target.controlRoot);
  if (target.resolved.target === 'issue') {
    return [normalizeRepoPath(issueDir(config, target.resolved.slug, target.controlRoot))];
  }
  const seriesStateRepoPath = normalizeRepoPath(path.join(seriesDir(config, target.resolved.series), 'state.yaml'));
  const artifactResult = resolveSeriesLeafArtifactResult(
    target.controlRoot,
    config,
    target.resolved.series,
    target.resolved.leaf
  );
  if (artifactResult.outcome === 'inconsistent') refuseSeriesInconsistency(artifactResult);
  const leafArtifactRepoPath = artifactResult.artifact.repoPath;
  return [artifactRootRepoPath(target.controlRoot, leafArtifactRepoPath), seriesStateRepoPath];
}

function commitTargetCheckpoint(target: RunStatusTarget, message: string): void {
  commitCheckpoint(target.controlRoot, checkpointTargetPaths(target), message);
}

export function commitDualMergeReadyCheckpoint(target: RunStatusTarget): void {
  const label = target.resolved.target === 'issue' ? target.resolved.slug : target.resolved.leaf;
  commitTargetCheckpoint(target, `chore(${label}): checkpoint dual merge-ready transition`);
}

// Where a cycle goes once this verdict is written (U2). Two merge-ready verdicts release regardless
// of how far the two inspectors' findings overlapped: the union of what they found already flows
// through the checklist into `repair.execute`, and that repair→recheck cycle is the verify pass on
// the pooled findings. Any not-yet-merge-ready verdict routes to repair — leaving `next_step` at
// `check.review` would strand the driver on a stale stage with no dispatchable action. A settled
// cycle also drops a historical `check.overlap` advisory: nothing writes new ones.
function settledVerdictStatus(current: VersionedRunStatus, mergeVerdicts: RunStatusMergeVerdicts): VersionedRunStatus {
  if (mergeVerdicts.a === undefined || mergeVerdicts.b === undefined)
    return createProtocolPreservingRunStatus(current, current.next_step, current.records, mergeVerdicts);
  if (isDualMergeReady(mergeVerdicts))
    return createProtocolPreservingRunStatus(
      current,
      'merge.park',
      withoutRunStatusRecordKeys(current.records, ['check.overlap']),
      mergeVerdicts
    );
  return createProtocolPreservingRunStatus(
    current,
    'repair.execute',
    withoutRunStatusRecordKeys(invalidateRunStatusNextStep(current, 'repair.execute').records, ['check.overlap']),
    mergeVerdicts
  );
}

// A verdict is writable only inside a live check cycle: the phase must be one of the two review
// phases and the run status must still name the review step, or the write is against a cycle that
// already settled.
function assertVerdictWritable(
  lockedTarget: RunStatusTarget,
  current: VersionedRunStatus,
  request: RunStatusMergeVerdictWriteRequest
): void {
  const observed = {
    target: lockedTarget.repoPath,
    phase: lockedTarget.phase,
    current_token: current.next_step,
    slot: request.slot,
    verdict: request.verdict
  };
  if (lockedTarget.phase !== 'C-ready' && lockedTarget.phase !== 'C-fix')
    throw new Error(`Illegal run-status merge verdict ${JSON.stringify(observed)}`);
  if (current.next_step !== 'check.review')
    throw new Error(
      `Illegal run-status merge verdict ${JSON.stringify({ ...observed, required_current_token: 'check.review' })}`
    );
}

function settledDrillVerdictStatus(
  current: VersionedRunStatus,
  mergeVerdicts: RunStatusMergeVerdicts
): VersionedRunStatus {
  return createProtocolPreservingRunStatus(current, 'check.review', current.records, mergeVerdicts);
}

function settleDualMergeReadyCheckpoint(
  target: RunStatusTarget,
  written: VersionedRunStatus,
  capturedMergeCandidate: MergeCandidateEvidence | undefined
): void {
  const mergeVerdicts = written.merge_verdicts;
  if (mergeVerdicts === undefined || !isDualMergeReady(mergeVerdicts) || written.next_step !== 'merge.park') return;
  if (capturedMergeCandidate === undefined)
    throw new Error(`Expected captured merge candidate for ${runStatusTargetKey(target)}`);
  if (advanceDualMergeReadyPhase(target, capturedMergeCandidate)) commitDualMergeReadyCheckpoint(target);
}

export function writeRunStatusMergeVerdict(request: RunStatusMergeVerdictWriteRequest): PresentRunStatusRead {
  const target = resolveRunStatusTarget(request);
  let capturedMergeCandidate: MergeCandidateEvidence | undefined;
  let recordedOverlap: CheckOverlapEstimate | undefined;
  return mutateRunStatus({
    target,
    requireExisting: true,
    mutate: (lockedTarget, current) => {
      if (current === undefined) throw new Error(`Expected run status ${lockedTarget.repoPath}`);
      assertVerdictWritable(lockedTarget, current, request);
      const mergeVerdicts: RunStatusMergeVerdicts = { ...current.merge_verdicts, [request.slot]: request.verdict };
      if (lockedTarget.resolved.drill === true) return settledDrillVerdictStatus(current, mergeVerdicts);
      const bothVerdictsPresent = mergeVerdicts.a !== undefined && mergeVerdicts.b !== undefined;
      recordedOverlap = bothVerdictsPresent ? estimateTargetCheckOverlap(lockedTarget) : undefined;
      capturedMergeCandidate = isDualMergeReady(mergeVerdicts)
        ? captureRecordedMergeCandidate(lockedTarget)
        : undefined;
      return settledVerdictStatus(current, mergeVerdicts);
    },
    afterWrite: (lockedTarget, written) => {
      if (lockedTarget.resolved.drill === true) return;
      // The quality row is the estimate's durable measurement, beside the dispatch context-token
      // measurements it is read against. Exactly one row per settled cycle, never one per pass: the
      // metric survives as a trend signal now that nothing routes on it.
      if (recordedOverlap !== undefined)
        appendTokenLedgerQualityRow({
          target: lockedTarget,
          row: checkOverlapQualityRow(recordedOverlap, new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'))
        });
      settleDualMergeReadyCheckpoint(lockedTarget, written, capturedMergeCandidate);
    }
  });
}

export interface OpenRunStatusBlockRequest extends RunStatusTargetRequest {
  params: string;
  // Present only for in-process machinery that has already run the recorded `failing_check` itself
  // and would otherwise pay for the identical run twice. Absent — every executor-authored claim —
  // means the environmental route is probed at open time before the block is written. Skipping the
  // probe does not skip the evidence: the caller hands over the same two numbers the probe would
  // have recorded, so a measured route is as auditable as a probed one.
  routeEvidence?: { kind: 'measured'; probe: RunStatusBlockEnvironmentalProbe };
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
  // The verification entry a `pre-existing-quality-failure` pass is standing on. Consumed at open
  // time to write that run's own output into `evidence`, and deliberately never written to the
  // ledger: the derived evidence quotes the entry, so recording the citation twice would widen a
  // record that crosses the driver's codec to say nothing new.
  verification_entry?: string;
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
    command: 'open-block' | 'resolve-block' | 'preflight-block',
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
  command: 'open-block' | 'resolve-block' | 'preflight-block',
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
    'open-block' | 'resolve-block' | 'preflight-block',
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
    'open-block' | 'resolve-block' | 'preflight-block',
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
    'open-block' | 'resolve-block' | 'preflight-block',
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
    'open-block' | 'resolve-block' | 'preflight-block',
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
  runCheckpointCommand(root, args, env);
}

export function commitCheckpoint(controlRoot: string, repoPaths: string[], message: string): void {
  const literalPaths = repoPaths.map((repoPath) => `:(literal)${repoPath}`);
  execGit(controlRoot, ['add', '--', ...literalPaths]);
  execGit(controlRoot, ['commit', '-m', message, '--', ...literalPaths]);
}
