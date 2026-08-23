#!/usr/bin/env bun

import * as fs from 'fs';
import * as yaml from 'js-yaml';
import * as path from 'path';
import type {
  ActivePairTarget,
  IssuePhaseRead,
  IssueState,
  MergeCandidateEvidence,
  RunStatusBlockedLedger,
  RunStatusMergeVerdict,
  RunStatusSlot,
  RunStatusToken,
  SeriesLeafPhaseRead
} from './lifecycle-model';
import {
  RUN_STATUS_PREDECESSOR_PROTOCOL,
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_PROTOCOL_V4,
  RUN_STATUS_PROTOCOL_V5,
  RUN_STATUS_PROTOCOL_V6,
  RUN_STATUS_PROTOCOL_V7,
  RUN_STATUS_PROTOCOL_V8,
  carriesRunStatusBlockV6Vocabulary,
  carriesRunStatusBlockV7Vocabulary,
  carriesRunStatusBlockV8Vocabulary
} from './lifecycle-model';
import type {
  AbsentRunStatusRead,
  NonCurrentRunStatusRead,
  PresentRunStatusRead,
  RunStatusCurrentVerdict,
  RunStatusLegacyRead,
  RunStatusLegacyVerdict,
  RunStatusJudgeContext,
  RunStatusMalformedRead,
  RunStatusMalformedVerdict,
  RunStatusMergeVerdicts,
  RunStatusRead,
  RunStatusRecordKey,
  RunStatusRecordValue,
  RunStatusRecords,
  RunStatusVerdict,
  RunStatusUnsupportedFutureRead,
  RunStatusUnsupportedFutureVerdict,
  VersionedRunStatus,
  WorkflowRunStatusRecordKey
} from './run-status-model';
import { RUN_STATUS_RECORD_VALUE_OPTIONS, RUN_STATUS_SENTENCES } from './run-status-model';
import type { YamlMap, YamlNode } from './run-status-protocol';
import {
  RUN_STATUS_FILE_NAME,
  RUN_STATUS_MERGE_VERDICTS,
  RUN_STATUS_RECORD_KEYS,
  RUN_STATUS_SLOTS,
  RUN_STATUS_WORKFLOW_RECORD_KEYS,
  asClosedString,
  branchForSlug,
  normalizeRepoPath,
  requiresRunStatusV4,
  requiresRunStatusV5,
  requiresRunStatusV6
} from './run-status-protocol';
import { issueDir, parseIssueState, parseSeriesState, readConfig } from './config-state-codec';
import { issueStateTailYamlFields } from './issue-state-fields-codec';
import { issuePostureYamlFields } from './creation-gate-policy';
import type { RunStatusTarget, RunStatusTargetRequest } from './repository-discovery';
import {
  artifactRootRepoPath,
  refuseSeriesInconsistency,
  resolveControlRoot,
  resolveSeriesLeafArtifactResult
} from './repository-discovery';
import type { BranchCommitResult } from './run-status-boundaries';
import {
  RunStatusContentError,
  copyRunStatusBlockedLedger,
  isWorkflowRunStatusRecordKey,
  loadRunStatusYamlMap,
  resolveRunStatusPhase,
  runStatusBlockedLedger
} from './run-status-boundaries';
import {
  parseLegacyRunStatusForJudge,
  parsePredecessorRunStatusForJudge,
  parseVersionedRunStatusForJudge,
  runStatusCurrentVerdict,
  runStatusLegacyVerdict,
  runStatusMalformedVerdict,
  runStatusUnsupportedFutureVerdict
} from './run-status-verdict';
import { readBranchCommit, readBranchTip } from './run-status-effects';

import type { RunStatusProtocol } from './lifecycle-model';

export function isSupportedRunStatusProtocol(protocol: string): protocol is RunStatusProtocol {
  return (
    protocol === RUN_STATUS_PROTOCOL_V2 ||
    protocol === RUN_STATUS_PROTOCOL_V3 ||
    protocol === RUN_STATUS_PROTOCOL_V4 ||
    protocol === RUN_STATUS_PROTOCOL_V5 ||
    protocol === RUN_STATUS_PROTOCOL_V6 ||
    protocol === RUN_STATUS_PROTOCOL_V7 ||
    protocol === RUN_STATUS_PROTOCOL_V8
  );
}

export function judgeRunStatus(
  raw: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusVerdict {
  try {
    const record = loadRunStatusYamlMap(raw, runStatusFilePath, context);
    const protocol = record.protocol;
    if (protocol === RUN_STATUS_PREDECESSOR_PROTOCOL) {
      return runStatusLegacyVerdict(
        runStatusFilePath,
        context,
        parsePredecessorRunStatusForJudge(record, runStatusFilePath, context),
        RUN_STATUS_PREDECESSOR_PROTOCOL
      );
    }
    if (typeof protocol === 'string' && !isSupportedRunStatusProtocol(protocol)) {
      return runStatusUnsupportedFutureVerdict(runStatusFilePath, context, protocol, record);
    }
    if (protocol !== undefined || record.records !== undefined) {
      return runStatusCurrentVerdict(
        runStatusFilePath,
        context,
        parseVersionedRunStatusForJudge(record, runStatusFilePath, context)
      );
    }
    return runStatusLegacyVerdict(
      runStatusFilePath,
      context,
      parseLegacyRunStatusForJudge(record, runStatusFilePath, context),
      'legacy'
    );
  } catch (error) {
    if (error instanceof yaml.YAMLException) {
      return runStatusMalformedVerdict(runStatusFilePath, context, {
        field: runStatusFilePath,
        message: error.message
      });
    }
    if (error instanceof RunStatusContentError) {
      return runStatusMalformedVerdict(runStatusFilePath, context, error.diagnostic);
    }
    throw error;
  }
}

export function asRunStatusRecordKey(value: string, field: string): WorkflowRunStatusRecordKey {
  if (isWorkflowRunStatusRecordKey(value)) return value;
  throw new Error(`Expected ${field} to be one of ${RUN_STATUS_WORKFLOW_RECORD_KEYS.join(', ')}`);
}

export function asRunStatusSlot(value: string, field: string): RunStatusSlot {
  if ((RUN_STATUS_SLOTS as readonly string[]).includes(value)) return value as RunStatusSlot;
  throw new Error(`Expected ${field} to be one of ${RUN_STATUS_SLOTS.join(', ')}`);
}

export function asRunStatusMergeVerdict(value: YamlNode, field: string): RunStatusMergeVerdict {
  return asClosedString(value, field, RUN_STATUS_MERGE_VERDICTS);
}

export function asRunStatusRecordValue<Key extends RunStatusRecordKey>(
  key: Key,
  value: YamlNode,
  field: string
): RunStatusRecordValue<Key> {
  return asClosedString(value, field, RUN_STATUS_RECORD_VALUE_OPTIONS[key]);
}

export function runStatusTerminalSentence(token: RunStatusToken): string {
  return RUN_STATUS_SENTENCES[token];
}

export function isMergeLanded(status: VersionedRunStatus): boolean {
  return status.records['merge.landed'] === 'detected';
}

export function runStatusReadTerminalSentence(status: VersionedRunStatus): string {
  return status.next_step === 'merge.execute' && isMergeLanded(status)
    ? 'Next step: Merge landed — finalization pending; run merge-issue.'
    : runStatusTerminalSentence(status.next_step);
}

export function copyRunStatusRecords(records: RunStatusRecords | undefined): RunStatusRecords {
  return RUN_STATUS_RECORD_KEYS.reduce<RunStatusRecords>((nextRecords, key) => {
    const value = records?.[key];
    return value === undefined ? nextRecords : { ...nextRecords, [key]: value };
  }, {});
}

export function copyRunStatusMergeVerdicts(
  mergeVerdicts: RunStatusMergeVerdicts | undefined
): RunStatusMergeVerdicts | undefined {
  return mergeVerdicts === undefined
    ? undefined
    : {
        ...(mergeVerdicts.a === undefined ? {} : { a: mergeVerdicts.a }),
        ...(mergeVerdicts.b === undefined ? {} : { b: mergeVerdicts.b })
      };
}

// The written protocol is the lowest version that can express the status: v8 once a mechanical-
// amendment blocked-ledger word is present, v7 once an environmental blocked-ledger word is, v6 once
// an alignment key or a W4 house-rule blocked-ledger word is, v5 once a unified-lane key is, v4 once
// a v4-only record key is, v3 for a blocked ledger without any of them, v2 otherwise. A target
// therefore only ever moves up a version when it records something the older vocabulary has no word
// for, and a split-lane target never reaches v5 at all.
function versionedRunStatusRecords(
  records: RunStatusRecords,
  blocked: RunStatusBlockedLedger | undefined
): RunStatusRecords & { blocked?: RunStatusBlockedLedger } {
  return blocked === undefined ? records : { ...records, blocked: copyRunStatusBlockedLedger(blocked) };
}

export function createVersionedRunStatus(
  nextStep: RunStatusToken,
  records: RunStatusRecords,
  mergeVerdicts: RunStatusMergeVerdicts | undefined,
  blocked?: RunStatusBlockedLedger
): VersionedRunStatus {
  const copiedRecords = copyRunStatusRecords(records);
  const verdicts = mergeVerdicts === undefined ? {} : { merge_verdicts: copyRunStatusMergeVerdicts(mergeVerdicts) };
  const carried = versionedRunStatusRecords(copiedRecords, blocked);
  if (carriesRunStatusBlockV8Vocabulary(blocked)) {
    return { protocol: RUN_STATUS_PROTOCOL_V8, next_step: nextStep, records: carried, ...verdicts };
  }
  if (carriesRunStatusBlockV7Vocabulary(blocked)) {
    return { protocol: RUN_STATUS_PROTOCOL_V7, next_step: nextStep, records: carried, ...verdicts };
  }
  if (requiresRunStatusV6(copiedRecords) || carriesRunStatusBlockV6Vocabulary(blocked)) {
    return { protocol: RUN_STATUS_PROTOCOL_V6, next_step: nextStep, records: carried, ...verdicts };
  }
  if (requiresRunStatusV5(copiedRecords)) {
    return { protocol: RUN_STATUS_PROTOCOL_V5, next_step: nextStep, records: carried, ...verdicts };
  }
  if (requiresRunStatusV4(copiedRecords)) {
    return { protocol: RUN_STATUS_PROTOCOL_V4, next_step: nextStep, records: carried, ...verdicts };
  }
  return blocked === undefined
    ? { protocol: RUN_STATUS_PROTOCOL_V2, next_step: nextStep, records: copiedRecords, ...verdicts }
    : {
        protocol: RUN_STATUS_PROTOCOL_V3,
        next_step: nextStep,
        records: { ...copiedRecords, blocked: copyRunStatusBlockedLedger(blocked) },
        ...verdicts
      };
}

export function createProtocolPreservingRunStatus(
  current: VersionedRunStatus | undefined,
  nextStep: RunStatusToken,
  records: RunStatusRecords,
  mergeVerdicts: RunStatusMergeVerdicts | undefined
): VersionedRunStatus {
  return createVersionedRunStatus(nextStep, records, mergeVerdicts, runStatusBlockedLedger(current));
}

export function absentRunStatusRead(target: RunStatusTarget): AbsentRunStatusRead {
  return {
    slug: target.slug,
    phase: target.phase,
    runStatusFilePath: target.repoPath,
    statusState: 'absent',
    status: null,
    terminalSentence: null
  };
}

export function presentRunStatusRead(target: RunStatusTarget, status: VersionedRunStatus): PresentRunStatusRead {
  return {
    slug: target.slug,
    phase: target.phase,
    runStatusFilePath: target.repoPath,
    statusState: 'present',
    status,
    terminalSentence: runStatusReadTerminalSentence(status)
  };
}

export function resolveRunStatusArtifactRoot(execRoot: string, resolved: IssuePhaseRead | SeriesLeafPhaseRead): string {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const config = readConfig(controlRoot);
  return resolved.target === 'issue'
    ? normalizeRepoPath(issueDir(config, resolved.slug))
    : (() => {
        const result = resolveSeriesLeafArtifactResult(controlRoot, config, resolved.series, resolved.leaf);
        if (result.outcome === 'inconsistent') refuseSeriesInconsistency(result);
        return result.artifact.repoPath;
      })();
}

export function resolveRunStatusTarget(request: RunStatusTargetRequest): RunStatusTarget {
  const resolved = resolveRunStatusPhase(request.execRoot, request.locator);
  const controlRoot = resolveControlRoot(request.execRoot, readConfig(request.execRoot));
  const artifactRoot = artifactRootRepoPath(controlRoot, resolveRunStatusArtifactRoot(request.execRoot, resolved));
  const repoPath = normalizeRepoPath(path.join(artifactRoot, RUN_STATUS_FILE_NAME));
  return {
    controlRoot,
    slug: resolved.target === 'issue' ? resolved.slug : resolved.leaf,
    phase: resolved.phase,
    filePath: path.join(controlRoot, repoPath),
    repoPath,
    resolved
  };
}

export function refreshRunStatusTargetPhase(target: RunStatusTarget): RunStatusTarget {
  const stateFilePath = path.join(target.controlRoot, target.resolved.stateFilePath);
  const resolved =
    target.resolved.target === 'issue'
      ? {
          ...target.resolved,
          phase: parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath).phase
        }
      : (() => {
          const state = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
          const current = state.leaves[target.resolved.leaf];
          if (current === undefined)
            throw new Error(
              `Expected ${target.resolved.series}:${target.resolved.leaf} in ${target.resolved.stateFilePath}`
            );
          return { ...target.resolved, phase: current.phase };
        })();
  return {
    ...target,
    phase: resolved.phase,
    resolved
  };
}

export function runStatusJudgeContext(target: RunStatusTarget): RunStatusJudgeContext {
  return {
    phase: target.phase,
    stateFilePath: target.resolved.stateFilePath
  };
}

export function runStatusMigrateCommand(target: RunStatusTarget): string {
  return target.resolved.target === 'issue'
    ? `status-migrate issue ${target.resolved.slug}`
    : `status-migrate series ${target.resolved.series} ${target.resolved.leaf}`;
}

export function runStatusVerdictRead(target: RunStatusTarget, verdict: RunStatusLegacyVerdict): RunStatusLegacyRead;
export function runStatusVerdictRead(
  target: RunStatusTarget,
  verdict: RunStatusUnsupportedFutureVerdict
): RunStatusUnsupportedFutureRead;
export function runStatusVerdictRead(
  target: RunStatusTarget,
  verdict: RunStatusMalformedVerdict
): RunStatusMalformedRead;
export function runStatusVerdictRead(
  target: RunStatusTarget,
  verdict: Exclude<RunStatusVerdict, RunStatusCurrentVerdict>
): NonCurrentRunStatusRead;
export function runStatusVerdictRead(
  target: RunStatusTarget,
  verdict: Exclude<RunStatusVerdict, RunStatusCurrentVerdict>
): NonCurrentRunStatusRead {
  if (verdict.verdict === 'legacy') {
    return {
      slug: target.slug,
      phase: target.phase,
      runStatusFilePath: target.repoPath,
      verdict: 'legacy',
      drivable: false,
      remedy: { ...verdict.remedy, command: runStatusMigrateCommand(target) },
      diagnostic: verdict.diagnostic,
      status: verdict.status
    };
  }
  if (verdict.verdict === 'unsupported-future') {
    return {
      slug: target.slug,
      phase: target.phase,
      runStatusFilePath: target.repoPath,
      verdict: 'unsupported-future',
      drivable: false,
      remedy: verdict.remedy,
      diagnostic: verdict.diagnostic,
      status: verdict.status
    };
  }
  return {
    slug: target.slug,
    phase: target.phase,
    runStatusFilePath: target.repoPath,
    verdict: 'malformed',
    drivable: false,
    remedy: verdict.remedy,
    diagnostic: verdict.diagnostic
  };
}

export function readExistingRunStatusTarget(target: RunStatusTarget): RunStatusRead {
  const verdict = judgeRunStatus(
    fs.readFileSync(target.filePath, 'utf8'),
    target.repoPath,
    runStatusJudgeContext(target)
  );
  return verdict.verdict === 'current'
    ? presentRunStatusRead(target, verdict.status)
    : runStatusVerdictRead(target, verdict);
}

export function readRunStatusTarget(target: RunStatusTarget, allowAbsent: boolean): RunStatusRead {
  if (!fs.existsSync(target.filePath)) {
    if (allowAbsent) return absentRunStatusRead(target);
    throw new Error(`Expected run status ${target.repoPath}`);
  }
  return readExistingRunStatusTarget(target);
}

export function readRunStatusByTargetRequest(request: RunStatusTargetRequest, allowAbsent: boolean): RunStatusRead {
  return readRunStatusTarget(resolveRunStatusTarget(request), allowAbsent);
}

export function readActivePairTargetRunStatus(execRoot: string, target: ActivePairTarget): RunStatusRead {
  return readRunStatusByTargetRequest(
    {
      execRoot,
      locator:
        target.target === 'issue'
          ? { target: 'issue', slug: target.slug }
          : { target: 'series', series: target.series, leaf: target.leaf }
    },
    true
  );
}

export function readRunStatus(execRoot: string, slug: string): RunStatusRead {
  return readRunStatusByTargetRequest({ execRoot, locator: { target: 'shorthand', slug } }, true);
}

export function readMergeCandidateEvidence(target: RunStatusTarget): MergeCandidateEvidence | undefined {
  const stateFilePath = path.join(target.controlRoot, target.resolved.stateFilePath);
  if (target.resolved.target === 'issue') {
    return parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath).merge_candidate;
  }
  const state = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
  const current = state.leaves[target.resolved.leaf];
  if (current === undefined)
    throw new Error(`Expected ${target.resolved.series}:${target.resolved.leaf} in ${target.resolved.stateFilePath}`);
  return current.merge_candidate;
}

export function runStatusTargetKey(target: RunStatusTarget): string {
  return target.resolved.target === 'issue'
    ? `issue:${target.resolved.slug}`
    : `series:${target.resolved.series}:${target.resolved.leaf}`;
}

export function runStatusTargetBranch(target: RunStatusTarget): string {
  return branchForSlug(
    target.resolved.target === 'issue' ? target.resolved.slug : target.resolved.leaf,
    readConfig(target.controlRoot)
  );
}

export function branchCommitCommand(controlRoot: string, branch: string): readonly string[] {
  return ['git', '-C', controlRoot, 'rev-parse', '--verify', '--quiet', `${branch}^{commit}`];
}

export function branchRefCommand(controlRoot: string, branch: string): readonly string[] {
  return ['git', '-C', controlRoot, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`];
}

export function resolveManagedBranchCommit(target: RunStatusTarget): BranchCommitResult {
  const branch = runStatusTargetBranch(target);
  const refCommand = branchRefCommand(target.controlRoot, branch);
  const refResult = readBranchTip(refCommand);
  const refStdout = refResult.stdout.trim();
  if (refResult.status === 1 && refStdout.length === 0 && refResult.stderr.trim().length === 0) {
    return {
      outcome: 'branch-ref-missing',
      branch,
      command: refCommand,
      status: refResult.status,
      signal: refResult.signal,
      stdout: refResult.stdout,
      stderr: refResult.stderr
    };
  }
  if (refResult.status !== 0 || !/^[0-9a-f]{40}$/i.test(refStdout)) {
    return {
      outcome: 'command-error',
      branch,
      command: refCommand,
      status: refResult.status,
      signal: refResult.signal,
      stdout: refResult.stdout,
      stderr: refResult.stderr
    };
  }
  const command = branchCommitCommand(target.controlRoot, branch);
  const result = readBranchCommit(command);
  const stdout = result.stdout.trim();
  if (result.status === 0 && /^[0-9a-f]{40}$/i.test(stdout)) {
    return {
      outcome: 'recorded',
      branch,
      command,
      status: 0,
      signal: null,
      stdout,
      stderr: result.stderr,
      commit: stdout.toLowerCase()
    };
  }
  return {
    outcome: 'command-error',
    branch,
    command,
    status: result.status,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr
  };
}

export function issueStateToYamlMap(state: IssueState): YamlMap {
  return {
    slug: state.slug,
    phase: state.phase,
    created: state.created,
    ...(state.seed_path === undefined ? {} : { seed_path: state.seed_path }),
    ...(state.phases === undefined ? {} : { phases: state.phases }),
    ...issuePostureYamlFields(state),
    ...issueStateTailYamlFields(state)
  };
}
