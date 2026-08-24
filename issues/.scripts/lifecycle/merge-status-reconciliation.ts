#!/usr/bin/env bun

import { renameAtomicSync } from '../atomic-rename';
import * as fs from 'fs';
import * as path from 'path';
import type {
  MergeCandidateEvidence,
  RunStatusBlockEvent,
  RunStatusBlockRoute,
  RunStatusBlockedLedger
} from './lifecycle-model';
import type {
  PresentRunStatusRead,
  RunStatus,
  RunStatusCurrentVerdict,
  RunStatusRead,
  RunStatusRecordKey,
  RunStatusRecordValue,
  RunStatusRecords,
  RunStatusVerdict,
  VersionedRunStatus
} from './run-status-model';
import type { YamlMap } from './run-status-protocol';
import { RUN_STATUS_RECORD_KEYS, isAllowedTransition, loadYamlMap, normalizeRepoPath } from './run-status-protocol';
import {
  activeIssuesRoot,
  formatYaml,
  issueDir,
  parseIssueState,
  parseSeriesState,
  readConfig,
  seriesStateToYamlMap,
  writeYaml
} from './config-state-codec';
import type {
  CommitContainmentRequest,
  CommitContainmentResult,
  RunStatusMutationRequest,
  RunStatusTarget
} from './repository-discovery';
import { assert, discoverSeriesStates, resolveControlRoot } from './repository-discovery';
import type {
  BranchCommitResult,
  MergeCandidateCaptureDiagnostic,
  MergeCandidateClearResult,
  MergeCandidateEstablishmentResult,
  MergeReconciliationResult
} from './run-status-boundaries';
import {
  RUN_STATUS_HOOK_DIR_ENV,
  RUN_STATUS_HOOK_STAGE_ENV,
  RUN_STATUS_HOOK_TAG_ENV,
  RUN_STATUS_LOCK_RETRY_MS,
  RUN_STATUS_LOCK_TIMEOUT_MS,
  runStatusBlockedLedger,
  copyRunStatusRecords,
  isVersionedRunStatus
} from './run-status-boundaries';
import {
  createProtocolPreservingRunStatus,
  isMergeLanded,
  issueStateToYamlMap,
  judgeRunStatus,
  readExistingRunStatusTarget,
  readMergeCandidateEvidence,
  readRunStatusTarget,
  refreshRunStatusTargetPhase,
  resolveManagedBranchCommit,
  resolveRunStatusTarget,
  runStatusJudgeContext,
  runStatusTargetKey,
  runStatusVerdictRead
} from './run-status-store';
import { runCommitContainmentCommand } from './merge-status-effects';

export function establishMergeCandidateEvidence(target: RunStatusTarget): MergeCandidateEstablishmentResult {
  const current = readMergeCandidateEvidence(target);
  if (current !== undefined) return { outcome: 'evidence', evidence: current };
  if (target.phase !== 'D-merge')
    throw new Error(
      `Merge candidate evidence requires D-merge ${JSON.stringify({ target: runStatusTargetKey(target), phase: target.phase })}`
    );
  const result = resolveManagedBranchCommit(target);
  if (result.outcome === 'recorded' && result.commit !== undefined) {
    const evidence: MergeCandidateEvidence = { status: 'recorded', commit: result.commit };
    writeDMergeCandidate(target, evidence);
    return { outcome: 'evidence', evidence };
  }
  if (result.outcome === 'branch-ref-missing') {
    const evidence: MergeCandidateEvidence = { status: 'unverifiable', reason: 'branch-ref-missing' };
    writeDMergeCandidate(target, evidence);
    return { outcome: 'evidence', evidence };
  }
  return { outcome: 'command-error', diagnostic: mergeCandidateCaptureDiagnostic(target, result) };
}

export function asPresentCurrentRunStatus(target: RunStatusTarget): PresentRunStatusRead {
  const status = readRunStatusTarget(target, false);
  if ('statusState' in status && status.statusState === 'present') return status;
  throw new Error(`Merge reconciliation requires current run status ${JSON.stringify(status)}`);
}

export function assertDMergeReconciliationTarget(target: RunStatusTarget): void {
  if (target.phase === 'D-merge') return;
  throw new Error(
    `Merge reconciliation requires D-merge ${JSON.stringify({ target: runStatusTargetKey(target), phase: target.phase, stateFilePath: target.resolved.stateFilePath })}`
  );
}

export function reconcileMergeTarget(target: RunStatusTarget): MergeReconciliationResult {
  const lockedTarget = refreshRunStatusTargetPhase(target);
  assertDMergeReconciliationTarget(lockedTarget);
  const currentStatus = asPresentCurrentRunStatus(lockedTarget);
  if (isMergeLanded(currentStatus.status))
    return { outcome: 'already-recorded', target: runStatusTargetKey(lockedTarget), status: currentStatus };
  const established = establishMergeCandidateEvidence(lockedTarget);
  if (established.outcome === 'command-error')
    return { outcome: 'command-error', stage: 'candidate-capture', ...established.diagnostic };
  const candidate = established.evidence;
  if (candidate.status === 'unverifiable')
    return { outcome: 'unverifiable', target: runStatusTargetKey(lockedTarget), candidate };
  const containment = classifyCommitContainment({
    controlRoot: lockedTarget.controlRoot,
    target: runStatusTargetKey(lockedTarget),
    candidate: candidate.commit,
    descendant: 'HEAD'
  });
  if (containment.outcome === 'contained') {
    return {
      outcome: 'recorded',
      target: runStatusTargetKey(lockedTarget),
      candidate,
      containment,
      status: writeRunStatusMergeLanded(lockedTarget)
    };
  }
  if (containment.outcome === 'not-contained')
    return { outcome: 'not-contained', target: runStatusTargetKey(lockedTarget), candidate, containment };
  return {
    outcome: 'command-error',
    stage: 'containment',
    target: runStatusTargetKey(lockedTarget),
    candidate,
    containment
  };
}

export function discoverRunStatusMigrationTargets(execRoot: string): RunStatusTarget[] {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const config = readConfig(controlRoot);
  const issuesRoot = path.join(controlRoot, activeIssuesRoot(config));
  const standaloneTargets = fs.existsSync(issuesRoot)
    ? fs.readdirSync(issuesRoot, { withFileTypes: true }).flatMap((entry): RunStatusTarget[] => {
        const statePath = path.join(issuesRoot, entry.name, 'state.yaml');
        if (!entry.isDirectory() || !fs.existsSync(statePath)) return [];
        const repoPath = normalizeRepoPath(path.relative(controlRoot, statePath));
        const raw = fs.readFileSync(statePath, 'utf8');
        const stateMap = loadYamlMap(raw, repoPath);
        if (typeof stateMap.slug !== 'string') return [];
        const target = resolveRunStatusTarget({
          execRoot: controlRoot,
          locator: { target: 'issue', slug: stateMap.slug }
        });
        return fs.existsSync(target.filePath) ? [target] : [];
      })
    : [];
  const seriesTargets = discoverSeriesStates(controlRoot, config).flatMap((seriesState): RunStatusTarget[] =>
    Object.keys(seriesState.leaves).flatMap((leaf): RunStatusTarget[] => {
      const target = resolveRunStatusTarget({
        execRoot: controlRoot,
        locator: { target: 'series', series: seriesState.series, leaf }
      });
      return fs.existsSync(target.filePath) ? [target] : [];
    })
  );
  return [...standaloneTargets, ...seriesTargets].sort((left, right) => left.repoPath.localeCompare(right.repoPath));
}

export function runStatusRecordsToYamlMap(records: RunStatusRecords): YamlMap {
  return RUN_STATUS_RECORD_KEYS.reduce<YamlMap>((recordMap, key) => {
    const value = records[key];
    return value === undefined ? recordMap : { ...recordMap, [key]: value };
  }, {});
}

export function runStatusBlockRouteToYamlMap(route: RunStatusBlockRoute): YamlMap {
  if (route.kind === 'operator-decision') return { kind: route.kind, necessity: route.necessity };
  if (route.kind === 'pre-existing-quality-failure') return { kind: route.kind };
  if (route.kind === 'environmental') {
    return {
      kind: route.kind,
      wall: route.wall,
      failing_check: route.failing_check,
      ...(route.probe === undefined
        ? {}
        : { probe: { duration_seconds: route.probe.duration_seconds, cutoff_seconds: route.probe.cutoff_seconds } })
    };
  }
  return { kind: route.kind, route_target: route.route_target };
}

export function runStatusBlockEventToYamlMap(event: RunStatusBlockEvent): YamlMap {
  return event.event === 'opened'
    ? {
        event: 'opened',
        block_id: event.block_id,
        source_step: event.source_step,
        slot: event.slot,
        recorded_at: event.recorded_at,
        blocking_clause: event.blocking_clause,
        evidence: event.evidence,
        route: runStatusBlockRouteToYamlMap(event.route)
      }
    : {
        event: 'resolved',
        block_id: event.block_id,
        slot: event.slot,
        recorded_at: event.recorded_at,
        resolution_action: event.resolution_action,
        resume_step: event.resume_step
      };
}

export function runStatusBlockedLedgerToYamlMap(blocked: RunStatusBlockedLedger): YamlMap {
  return { events: blocked.events.map(runStatusBlockEventToYamlMap) };
}

function versionedRunStatusRecordsToYamlMap(status: VersionedRunStatus): YamlMap {
  const blocked = runStatusBlockedLedger(status);
  return blocked === undefined
    ? runStatusRecordsToYamlMap(status.records)
    : { ...runStatusRecordsToYamlMap(status.records), blocked: runStatusBlockedLedgerToYamlMap(blocked) };
}

export function runStatusToYamlMap(status: RunStatus): YamlMap {
  if (!isVersionedRunStatus(status)) {
    return {
      next_step: status.next_step,
      ...(status.merge_verdicts === undefined
        ? {}
        : {
            merge_verdicts: {
              ...(status.merge_verdicts.a === undefined ? {} : { a: status.merge_verdicts.a }),
              ...(status.merge_verdicts.b === undefined ? {} : { b: status.merge_verdicts.b })
            }
          })
    };
  }
  return {
    protocol: status.protocol,
    next_step: status.next_step,
    records: versionedRunStatusRecordsToYamlMap(status),
    ...(status.merge_verdicts === undefined
      ? {}
      : {
          merge_verdicts: {
            ...(status.merge_verdicts.a === undefined ? {} : { a: status.merge_verdicts.a }),
            ...(status.merge_verdicts.b === undefined ? {} : { b: status.merge_verdicts.b })
          }
        })
  };
}

export function writeRunStatusAtomic(filePath: string, status: RunStatus): void {
  writeFileAtomic(filePath, formatYaml(runStatusToYamlMap(status)));
}

export function writeFileAtomic(filePath: string, contents: string): void {
  const temporaryPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temporaryPath, contents, 'utf8');
  renameAtomicSync(temporaryPath, filePath);
}

export function sleepMs(milliseconds: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
}

export function pauseForRunStatusHook(stage: string): void {
  if (process.env[RUN_STATUS_HOOK_STAGE_ENV] !== stage) return;
  const hookDir = process.env[RUN_STATUS_HOOK_DIR_ENV];
  const hookTag = process.env[RUN_STATUS_HOOK_TAG_ENV];
  if (hookDir === undefined || hookTag === undefined) return;
  const readyPath = path.join(hookDir, `${hookTag}.ready`);
  const releasePath = path.join(hookDir, `${hookTag}.release`);
  fs.writeFileSync(readyPath, stage, 'utf8');
  while (!fs.existsSync(releasePath)) sleepMs(RUN_STATUS_LOCK_RETRY_MS);
}

export function withRunStatusLock<T>(target: RunStatusTarget, callback: () => T): T {
  return withFileLock({ filePath: target.filePath, displayPath: target.repoPath, purpose: 'run-status' }, callback);
}

export interface FileLockRequest {
  filePath: string;
  displayPath: string;
  purpose?:
    | 'run-status'
    | 'artifact-registry'
    | 'token-ledger-aggregate'
    | 'token-ledger-child'
    | 'token-ledger-quality'
    | 'token-ledger-dispatch'
    | 'task-recovery'
    | 'verification'
    | 'implementation-footprint'
    | 'reference-index-rows'
    | 'merge-finalize'
    | 'continuity';
}

export function withFileLock<T>(request: FileLockRequest, callback: () => T): T {
  const lockPath = `${request.filePath}.lock`;
  const startedAt = Date.now();
  while (true) {
    try {
      fs.mkdirSync(lockPath);
      break;
    } catch (error) {
      const lockError = error as NodeJS.ErrnoException;
      if (lockError.code !== 'EEXIST') throw error;
      if (Date.now() - startedAt >= RUN_STATUS_LOCK_TIMEOUT_MS) {
        throw new Error(
          `Timed out acquiring ${request.purpose ?? 'file'} lock ${JSON.stringify({ repoPath: request.displayPath, lockPath: normalizeRepoPath(lockPath), waitMs: Date.now() - startedAt })}`,
          { cause: error }
        );
      }
      sleepMs(RUN_STATUS_LOCK_RETRY_MS);
    }
  }
  try {
    return callback();
  } finally {
    fs.rmdirSync(lockPath);
  }
}

export function throwRunStatusMutationFloorError(
  target: RunStatusTarget,
  verdict: Exclude<RunStatusVerdict, RunStatusCurrentVerdict>
): never {
  throw new Error(
    `Run-status mutation requires current run status ${JSON.stringify(runStatusVerdictRead(target, verdict))}`
  );
}

export function readExistingWritableRunStatusTarget(target: RunStatusTarget): VersionedRunStatus {
  const verdict = judgeRunStatus(
    fs.readFileSync(target.filePath, 'utf8'),
    target.repoPath,
    runStatusJudgeContext(target)
  );
  if (verdict.verdict === 'current') return verdict.status;
  throwRunStatusMutationFloorError(target, verdict);
}

export function mergeRunStatusRecord<Key extends RunStatusRecordKey>(
  records: RunStatusRecords,
  recordKey: Key,
  recordValue: RunStatusRecordValue<Key>
): RunStatusRecords {
  const nextRecords = copyRunStatusRecords(records);
  nextRecords[recordKey] = recordValue as RunStatusRecords[Key];
  return copyRunStatusRecords(nextRecords);
}

export function mutateRunStatus(request: RunStatusMutationRequest): PresentRunStatusRead {
  return withRunStatusLock(request.target, () => {
    const lockedTarget = refreshRunStatusTargetPhase(request.target);
    const current = fs.existsSync(lockedTarget.filePath)
      ? readExistingWritableRunStatusTarget(lockedTarget)
      : undefined;
    if (request.requireExisting && current === undefined) {
      throw new Error(`Expected run status ${lockedTarget.repoPath}`);
    }
    pauseForRunStatusHook('after-read');
    const written = request.mutate(lockedTarget, current);
    writeRunStatusAtomic(lockedTarget.filePath, written);
    request.afterWrite?.(lockedTarget, written);
    return asPresentRunStatusRead(readExistingRunStatusTarget(refreshRunStatusTargetPhase(lockedTarget)));
  });
}

export function writeRunStatusMergeLanded(target: RunStatusTarget): PresentRunStatusRead {
  return mutateRunStatus({
    target,
    requireExisting: true,
    mutate: (lockedTarget, current) => {
      if (current === undefined) throw new Error(`Expected run status ${lockedTarget.repoPath}`);
      if (lockedTarget.phase !== 'D-merge' || current.next_step !== 'merge.execute') {
        throw new Error(
          `Illegal run-status merge landed record ${JSON.stringify({ target: lockedTarget.repoPath, phase: lockedTarget.phase, current_token: current.next_step })}`
        );
      }
      if (isMergeLanded(current)) return current;
      return createProtocolPreservingRunStatus(
        current,
        current.next_step,
        mergeRunStatusRecord(current.records, 'merge.landed', 'detected'),
        current.merge_verdicts
      );
    }
  });
}

export function mergeCandidateCaptureDiagnostic(
  target: RunStatusTarget,
  result: BranchCommitResult
): MergeCandidateCaptureDiagnostic {
  return {
    target: runStatusTargetKey(target),
    branch: result.branch,
    controlRoot: target.controlRoot,
    command: result.command,
    status: result.status,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr,
    blockedReason:
      result.outcome === 'branch-ref-missing'
        ? 'managed branch ref is missing'
        : 'managed branch ref could not be resolved to a full commit',
    remedy: `restore ${result.branch} to the intended managed ref and rerun review`
  };
}

export function writeIssueDMergeCandidate(target: RunStatusTarget, evidence: MergeCandidateEvidence): boolean {
  if (target.resolved.target !== 'issue') throw new Error(`Expected issue target ${runStatusTargetKey(target)}`);
  if (target.resolved.drill === true)
    throw new Error(`Drill target ${runStatusTargetKey(target)} cannot enter D-merge`);
  const stateFilePath = path.join(target.controlRoot, target.resolved.stateFilePath);
  const current = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
  if (current.phase === 'D-merge' && JSON.stringify(current.merge_candidate) === JSON.stringify(evidence)) return false;
  if (current.phase !== 'D-merge' && !isAllowedTransition(current.phase, 'D-merge')) {
    throw new Error(
      `Illegal issue transition ${JSON.stringify({ artifactPath: issueDir(readConfig(target.controlRoot), target.resolved.slug), from: current.phase, to: 'D-merge', stateFilePath: target.resolved.stateFilePath })}`
    );
  }
  writeYaml(stateFilePath, issueStateToYamlMap({ ...current, phase: 'D-merge', merge_candidate: evidence }));
  const written = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
  assert(
    written.phase === 'D-merge' && JSON.stringify(written.merge_candidate) === JSON.stringify(evidence),
    `Issue merge candidate write drifted for ${target.resolved.slug}`
  );
  return true;
}

export function writeSeriesLeafDMergeCandidate(target: RunStatusTarget, evidence: MergeCandidateEvidence): boolean {
  if (target.resolved.target !== 'series') throw new Error(`Expected series target ${runStatusTargetKey(target)}`);
  if (target.resolved.drill === true)
    throw new Error(`Drill target ${runStatusTargetKey(target)} cannot enter D-merge`);
  const stateFilePath = path.join(target.controlRoot, target.resolved.stateFilePath);
  const seriesState = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
  const current = seriesState.leaves[target.resolved.leaf];
  if (current === undefined)
    throw new Error(`Expected ${target.resolved.series}:${target.resolved.leaf} in ${target.resolved.stateFilePath}`);
  if (current.phase === 'D-merge' && JSON.stringify(current.merge_candidate) === JSON.stringify(evidence)) return false;
  if (current.phase !== 'D-merge' && !isAllowedTransition(current.phase, 'D-merge')) {
    throw new Error(
      `Illegal series transition ${JSON.stringify({ series: target.resolved.series, leaf: target.resolved.leaf, from: current.phase, to: 'D-merge', stateFilePath: target.resolved.stateFilePath })}`
    );
  }
  writeYaml(
    stateFilePath,
    seriesStateToYamlMap({
      ...seriesState,
      leaves: {
        ...seriesState.leaves,
        [target.resolved.leaf]: { ...current, phase: 'D-merge', merge_candidate: evidence }
      }
    })
  );
  const written = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
  assert(
    written.leaves[target.resolved.leaf].phase === 'D-merge' &&
      JSON.stringify(written.leaves[target.resolved.leaf].merge_candidate) === JSON.stringify(evidence),
    `Series merge candidate write drifted for ${target.resolved.series}:${target.resolved.leaf}`
  );
  return true;
}

export function writeDMergeCandidate(target: RunStatusTarget, evidence: MergeCandidateEvidence): boolean {
  return target.resolved.target === 'issue'
    ? writeIssueDMergeCandidate(target, evidence)
    : writeSeriesLeafDMergeCandidate(target, evidence);
}

export function clearIssueDMergeCandidate(target: RunStatusTarget): void {
  if (target.resolved.target !== 'issue') throw new Error(`Expected issue target ${runStatusTargetKey(target)}`);
  const stateFilePath = path.join(target.controlRoot, target.resolved.stateFilePath);
  const current = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
  writeYaml(stateFilePath, issueStateToYamlMap({ ...current, merge_candidate: undefined }));
  const written = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
  assert(
    written.phase === current.phase && written.merge_candidate === undefined,
    `Issue merge candidate clear drifted for ${target.resolved.slug}`
  );
}

export function clearSeriesLeafDMergeCandidate(target: RunStatusTarget): void {
  if (target.resolved.target !== 'series') throw new Error(`Expected series target ${runStatusTargetKey(target)}`);
  const stateFilePath = path.join(target.controlRoot, target.resolved.stateFilePath);
  const seriesState = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
  const current = seriesState.leaves[target.resolved.leaf];
  if (current === undefined)
    throw new Error(`Expected ${target.resolved.series}:${target.resolved.leaf} in ${target.resolved.stateFilePath}`);
  writeYaml(
    stateFilePath,
    seriesStateToYamlMap({
      ...seriesState,
      leaves: { ...seriesState.leaves, [target.resolved.leaf]: { ...current, merge_candidate: undefined } }
    })
  );
  const written = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), target.resolved.stateFilePath);
  assert(
    written.leaves[target.resolved.leaf].phase === current.phase &&
      written.leaves[target.resolved.leaf].merge_candidate === undefined,
    `Series merge candidate clear drifted for ${target.resolved.series}:${target.resolved.leaf}`
  );
}

// Only a candidate that provably cannot be the landing is clearable: an unverifiable one, or a recorded
// commit that is not an ancestor of HEAD. A contained candidate is refused, because reconcile-merge can
// already record it, and clearing it would discard live merge evidence.
export function clearStaleMergeCandidate(target: RunStatusTarget): MergeCandidateClearResult {
  const lockedTarget = refreshRunStatusTargetPhase(target);
  assertDMergeReconciliationTarget(lockedTarget);
  const currentStatus = asPresentCurrentRunStatus(lockedTarget);
  const targetKey = runStatusTargetKey(lockedTarget);
  if (isMergeLanded(currentStatus.status)) return { outcome: 'refused', reason: 'already-landed', target: targetKey };
  const candidate = readMergeCandidateEvidence(lockedTarget);
  if (candidate === undefined) return { outcome: 'refused', reason: 'no-candidate-recorded', target: targetKey };
  if (candidate.status === 'recorded') {
    const containment = classifyCommitContainment({
      controlRoot: lockedTarget.controlRoot,
      target: targetKey,
      candidate: candidate.commit,
      descendant: 'HEAD'
    });
    if (containment.outcome !== 'not-contained')
      return { outcome: 'refused', reason: 'candidate-not-stale', target: targetKey, candidate, containment };
  }
  if (lockedTarget.resolved.target === 'issue') clearIssueDMergeCandidate(lockedTarget);
  else clearSeriesLeafDMergeCandidate(lockedTarget);
  return { outcome: 'cleared', target: targetKey, cleared: candidate };
}

export function classifyCommitContainment(request: CommitContainmentRequest): CommitContainmentResult {
  const command = [
    'git',
    '-C',
    request.controlRoot,
    'merge-base',
    '--is-ancestor',
    request.candidate,
    request.descendant
  ] as const;
  const result = runCommitContainmentCommand(command);
  const base = {
    command,
    candidate: request.candidate,
    descendant: request.descendant,
    target: request.target,
    controlRoot: request.controlRoot,
    status: result.status,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr
  };
  if (result.status === 0) return { ...base, outcome: 'contained', status: 0, signal: null };
  if (result.status === 1) return { ...base, outcome: 'not-contained', status: 1, signal: null };
  return { ...base, outcome: 'command-error' };
}

export function asPresentRunStatusRead(status: RunStatusRead): PresentRunStatusRead {
  if (!('statusState' in status) || status.statusState !== 'present')
    throw new Error(`Expected present run status for ${status.slug}`);
  return status;
}
