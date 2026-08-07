#!/usr/bin/env bun

import * as fs from 'fs';
import * as yaml from 'js-yaml';
import type {
  IssuePhase,
  IssuesConfig,
  MergeCandidateEvidence,
  OrchestratorRebuttalRounds,
  RunStatusSlot,
  RunStatusToken
} from './lifecycle-model';
import type {
  PresentRunStatusRead,
  RunStatusMergeVerdicts,
  RunStatusRecordKey,
  RunStatusRecordValue,
  RunStatusRecords,
  VersionedRunStatus,
  WorkflowRunStatusRecordKey
} from './run-status-model';
import type { RunStatusClassificationStage, RunStatusParallelStage, YamlMap } from './run-status-protocol';
import {
  EXECUTION_RECORD_KEYS,
  RUN_STATUS_CLASSIFICATION_STAGES,
  RUN_STATUS_PARALLEL_STAGES,
  RUN_STATUS_RECORD_INVALIDATION_RULES,
  RUN_STATUS_RECORD_KEYS,
  RUN_STATUS_WORKFLOW_RECORD_KEYS,
  legalRunStatusSuccessors
} from './run-status-protocol';
import { readConfig } from './config-state-codec';
import type {
  RunStatusLocator,
  RunStatusMigrateResult,
  RunStatusNextStepWriteRequest,
  RunStatusRecordWriteRequest,
  RunStatusTarget
} from './repository-discovery';
import type { BranchCommitResult, StatusMigrateAllEntry, StatusMigrateAllResult } from './run-status-boundaries';
import { RunStatusContentError, isRunStatusStatusOnlyToken, loadRunStatusYamlMap } from './run-status-boundaries';
import { assertLegalRunStatusSuccessorForStatus, latestResolvedBlockRecovery } from './run-status-verdict';
import {
  copyRunStatusRecords,
  createProtocolPreservingRunStatus,
  createVersionedRunStatus,
  judgeRunStatus,
  presentRunStatusRead,
  refreshRunStatusTargetPhase,
  resolveManagedBranchCommit,
  resolveRunStatusTarget,
  runStatusJudgeContext,
  runStatusVerdictRead
} from './run-status-store';
import {
  discoverRunStatusMigrationTargets,
  mergeCandidateCaptureDiagnostic,
  mergeRunStatusRecord,
  mutateRunStatus,
  withRunStatusLock,
  writeRunStatusAtomic
} from './merge-status-reconciliation';

export function migrateAllRunStatuses(execRoot: string): StatusMigrateAllResult {
  return {
    results: discoverRunStatusMigrationTargets(execRoot).map((target): StatusMigrateAllEntry => ({
      target: target.resolved,
      result: migrateRunStatus(target)
    }))
  };
}

export function withoutRunStatusRecordKeys(
  records: RunStatusRecords,
  clearedKeys: readonly RunStatusRecordKey[]
): RunStatusRecords {
  const cleared = new Set<RunStatusRecordKey>(clearedKeys);
  return RUN_STATUS_RECORD_KEYS.reduce<RunStatusRecords>((nextRecords, key) => {
    const value = records[key];
    return value === undefined || cleared.has(key) ? nextRecords : { ...nextRecords, [key]: value };
  }, {});
}

export function invalidateRunStatusRecord(
  records: RunStatusRecords,
  recordKey: WorkflowRunStatusRecordKey
): { records: RunStatusRecords; clearMergeVerdicts: boolean } {
  const rule = RUN_STATUS_RECORD_INVALIDATION_RULES[recordKey];
  return {
    records: withoutRunStatusRecordKeys(records, rule.clearedKeys),
    clearMergeVerdicts: rule.clearMergeVerdicts
  };
}

export function invalidateRunStatusExecutionReviewCycle(
  invalidated: { records: RunStatusRecords; clearMergeVerdicts: boolean },
  request: RunStatusRecordSuccessorRequest
): { records: RunStatusRecords; clearMergeVerdicts: boolean } {
  if (request.recordKey === 'implementation.execute' && request.requestedNextStep === 'check.review') {
    return { records: withoutRunStatusRecordKeys(invalidated.records, ['repair.execute']), clearMergeVerdicts: true };
  }
  if (request.recordKey === 'repair.execute' && request.requestedNextStep === 'check.review') {
    return {
      records: withoutRunStatusRecordKeys(invalidated.records, ['implementation.execute']),
      clearMergeVerdicts: true
    };
  }
  return invalidated;
}

export function invalidateRunStatusNextStep(
  current: VersionedRunStatus | undefined,
  nextStep: RunStatusToken
): { records: RunStatusRecords; clearMergeVerdicts: boolean } {
  const records = copyRunStatusRecords(current?.records);
  const currentNextStep = current?.next_step;
  if (nextStep === 'repair.execute' && currentNextStep !== 'repair.execute') {
    return { records: withoutRunStatusRecordKeys(records, ['repair.execute']), clearMergeVerdicts: false };
  }
  if (nextStep !== 'check.review') return { records, clearMergeVerdicts: false };
  if (currentNextStep === 'implementation.execute') {
    return { records: withoutRunStatusRecordKeys(records, ['repair.execute']), clearMergeVerdicts: true };
  }
  if (currentNextStep === 'repair.execute') {
    return { records: withoutRunStatusRecordKeys(records, ['implementation.execute']), clearMergeVerdicts: true };
  }
  return { records, clearMergeVerdicts: false };
}

export const ABSENT_RUN_STATUS_TOKEN = '<absent>' as const;

export type RunStatusCurrentToken = RunStatusToken | typeof ABSENT_RUN_STATUS_TOKEN;

export function runStatusRecordSlot(recordKey: WorkflowRunStatusRecordKey): RunStatusSlot | undefined {
  return recordKey.endsWith('.a') ? 'a' : recordKey.endsWith('.b') ? 'b' : undefined;
}

export type WorkflowRunStatusRecordOwner = { kind: 'slot'; slot: RunStatusSlot } | { kind: 'unmappable' };

const FIXED_WORKFLOW_RECORD_OWNERS: Partial<Record<WorkflowRunStatusRecordKey, RunStatusSlot>> = {
  'planning.synthesize': 'a',
  'fidelity.audit': 'a',
  'planning.rebuttal.round2.classify': 'a',
  'implementation.rebuttal.round2.classify': 'b',
  'implementation.synthesize': 'b',
  'fidelity.repair': 'b',
  'implementation.execute': 'b',
  'repair.execute': 'b'
};

export function workflowRunStatusRecordOwner(recordKey: WorkflowRunStatusRecordKey): WorkflowRunStatusRecordOwner {
  const slot = runStatusRecordSlot(recordKey);
  if (slot !== undefined) return { kind: 'slot', slot };
  const fixedOwner = FIXED_WORKFLOW_RECORD_OWNERS[recordKey];
  return fixedOwner === undefined ? { kind: 'unmappable' } : { kind: 'slot', slot: fixedOwner };
}

export function findRunStatusParallelStage(recordKey: WorkflowRunStatusRecordKey): RunStatusParallelStage | undefined {
  return RUN_STATUS_PARALLEL_STAGES.find((stage) => stage.keys.includes(recordKey));
}

export function findRunStatusClassificationStage(
  recordKey: WorkflowRunStatusRecordKey
): RunStatusClassificationStage | undefined {
  return RUN_STATUS_CLASSIFICATION_STAGES.find((stage) => stage.key === recordKey);
}

export function configuredRebuttalRounds(config: IssuesConfig): OrchestratorRebuttalRounds {
  return config.orchestrator?.rebuttal_rounds ?? 1;
}

export function joinedRoundOneSuccessor(stage: RunStatusParallelStage, config: IssuesConfig): RunStatusToken {
  return configuredRebuttalRounds(config) === 1
    ? stage.joinedSuccessor
    : stage.key.startsWith('planning')
      ? 'planning.rebuttal.round2.classify'
      : 'implementation.rebuttal.round2.classify';
}

export function parallelStageJoinedSuccessor(stage: RunStatusParallelStage, config: IssuesConfig): RunStatusToken {
  return stage.key.endsWith('round1') ? joinedRoundOneSuccessor(stage, config) : stage.joinedSuccessor;
}

export interface RunStatusRecordSuccessorRequest {
  recordKey: WorkflowRunStatusRecordKey;
  recordValue: RunStatusRecordValue<WorkflowRunStatusRecordKey>;
  requestedNextStep: RunStatusToken;
  phase: IssuePhase;
  config: IssuesConfig;
}

export interface RunStatusRecordSuccessorErrorContext {
  target: string;
  phase: IssuePhase;
  current_token: RunStatusCurrentToken;
  record_key: WorkflowRunStatusRecordKey;
  record_value: RunStatusRecordValue<WorkflowRunStatusRecordKey>;
  requested_next_step: RunStatusToken;
  slot?: RunStatusSlot;
}

export function runStatusRecordSuccessorErrorContext(
  target: RunStatusTarget,
  current: VersionedRunStatus | undefined,
  request: RunStatusRecordSuccessorRequest
): RunStatusRecordSuccessorErrorContext {
  const slot = runStatusRecordSlot(request.recordKey);
  return {
    target: target.repoPath,
    phase: request.phase,
    current_token: current?.next_step ?? ABSENT_RUN_STATUS_TOKEN,
    record_key: request.recordKey,
    record_value: request.recordValue,
    requested_next_step: request.requestedNextStep,
    ...(slot === undefined ? {} : { slot })
  };
}

export function throwIllegalRunStatusRecordSuccessor(
  context: RunStatusRecordSuccessorErrorContext,
  details: Record<string, RunStatusToken | readonly RunStatusToken[]>
): never {
  throw new Error(`Illegal run-status record successor ${JSON.stringify({ ...context, ...details })}`);
}

export function assertParallelStageSuccessor(
  stage: RunStatusParallelStage,
  context: RunStatusRecordSuccessorErrorContext,
  request: RunStatusRecordSuccessorRequest
): void {
  const allowed = [...stage.keys, parallelStageJoinedSuccessor(stage, request.config)] as RunStatusToken[];
  if (allowed.includes(request.requestedNextStep)) return;
  throwIllegalRunStatusRecordSuccessor(context, { allowed_next_steps: allowed });
}

export function assertLegalRunStatusRecordSuccessor(context: RunStatusRecordSuccessorErrorContext): void {
  if (legalRunStatusSuccessors[context.phase].includes(context.requested_next_step)) return;
  throwIllegalRunStatusRecordSuccessor(context, { allowed_next_steps: legalRunStatusSuccessors[context.phase] });
}

export function serialRunStatusRecordSuccessors(
  current: VersionedRunStatus | undefined,
  records: RunStatusRecords,
  request: RunStatusRecordSuccessorRequest
): readonly RunStatusToken[] | undefined {
  if (request.recordKey === 'planning.synthesize')
    return [
      request.phase === 'P-draft' || request.phase === 'P-synth' ? 'planning.approve' : 'implementation.position.a'
    ];
  if (request.recordKey === 'implementation.synthesize') return ['fidelity.audit'];
  if (request.recordKey === 'fidelity.audit') return fidelityAuditSuccessors(current, records, request);
  if (request.recordKey === 'fidelity.repair') return ['implementation.synthesize'];
  if (request.recordKey === 'implementation.execute') return executionSuccessor(request, 'implementation.execute');
  if (request.recordKey === 'repair.execute') return executionSuccessor(request, 'repair.execute');
  return undefined;
}

function executionSuccessor(
  request: RunStatusRecordSuccessorRequest,
  retryStep: 'implementation.execute' | 'repair.execute'
): readonly RunStatusToken[] {
  return [request.recordValue === 'complete' ? 'check.review' : retryStep];
}

function fidelityAuditSuccessors(
  current: VersionedRunStatus | undefined,
  records: RunStatusRecords,
  request: RunStatusRecordSuccessorRequest
): readonly RunStatusToken[] {
  if (request.recordValue !== 'faithful') return ['fidelity.repair', 'fidelity.operator-direction'];
  const recovery =
    current === undefined
      ? undefined
      : latestResolvedBlockRecovery(
          createProtocolPreservingRunStatus(current, current.next_step, records, current.merge_verdicts)
        );
  if (recovery !== undefined) return [recovery.opened.source_step];
  return [
    request.config.orchestrator?.gates?.implementation_synth === 'auto'
      ? 'implementation.execute'
      : 'implementation.approve'
  ];
}

export function canonicalRunStatusRecordSuccessor(
  target: RunStatusTarget,
  current: VersionedRunStatus | undefined,
  records: RunStatusRecords,
  request: RunStatusRecordSuccessorRequest
): RunStatusToken {
  const context = runStatusRecordSuccessorErrorContext(target, current, request);
  const parallelStage = findRunStatusParallelStage(request.recordKey);
  if (parallelStage !== undefined) {
    assertParallelStageSuccessor(parallelStage, context, request);
    const [firstKey, secondKey] = parallelStage.keys;
    const firstValue = records[firstKey];
    const secondValue = records[secondKey];
    const canonicalNextStep =
      firstValue !== undefined && secondValue !== undefined
        ? parallelStageJoinedSuccessor(parallelStage, request.config)
        : firstValue === undefined
          ? (firstKey as RunStatusToken)
          : (secondKey as RunStatusToken);
    return canonicalNextStep;
  }
  const classificationStage = findRunStatusClassificationStage(request.recordKey);
  if (classificationStage !== undefined) {
    const canonicalNextStep =
      request.recordValue === 'required'
        ? classificationStage.requiredSuccessor
        : classificationStage.notRequiredSuccessor;
    if (request.requestedNextStep !== canonicalNextStep) {
      throwIllegalRunStatusRecordSuccessor(context, { canonical_next_step: canonicalNextStep });
    }
    return canonicalNextStep;
  }
  const serialSuccessors = serialRunStatusRecordSuccessors(current, records, request);
  if (serialSuccessors !== undefined && !serialSuccessors.includes(request.requestedNextStep)) {
    throwIllegalRunStatusRecordSuccessor(context, { allowed_next_steps: serialSuccessors });
  }
  assertLegalRunStatusRecordSuccessor(context);
  return request.requestedNextStep;
}

export function assertWritableStatusWrite(
  target: RunStatusTarget,
  current: VersionedRunStatus | undefined,
  nextStep: RunStatusToken
): void {
  assertLegalRunStatusSuccessorForStatus(
    target.phase,
    createProtocolPreservingRunStatus(
      current,
      nextStep,
      copyRunStatusRecords(current?.records),
      current?.merge_verdicts
    ),
    `${target.repoPath}.next_step`
  );
  if (
    current === undefined ||
    isRunStatusStatusOnlyToken(current.next_step) ||
    isRunStatusStatusOnlyToken(nextStep) ||
    current.next_step === 'check.review'
  )
    return;
  throw new Error(
    `Run-status stage requires status-record ${JSON.stringify({ target: target.repoPath, phase: target.phase, current_token: current.next_step, requested_next_step: nextStep })}`
  );
}

export function classifyRunStatusRecordWrite(
  target: RunStatusTarget,
  current: VersionedRunStatus | undefined,
  request: RunStatusRecordSuccessorRequest
): 'active' | 'retry' {
  assertLegalRunStatusSuccessorForStatus(
    target.phase,
    createProtocolPreservingRunStatus(
      current,
      request.recordKey,
      copyRunStatusRecords(current?.records),
      current?.merge_verdicts
    ),
    `${target.repoPath}.records.${request.recordKey}`
  );
  canonicalRunStatusRecordSuccessor(
    target,
    current,
    mergeRunStatusRecord(copyRunStatusRecords(current?.records), request.recordKey, request.recordValue),
    request
  );
  if (current === undefined || current.next_step === request.recordKey) return 'active';
  const parallelStage = findRunStatusParallelStage(request.recordKey);
  if (
    parallelStage !== undefined &&
    parallelStage.keys.includes(current.next_step as WorkflowRunStatusRecordKey) &&
    current.records[request.recordKey] === undefined
  )
    return 'active';
  if (current.records[request.recordKey] === request.recordValue) return 'retry';
  throw new Error(
    `Illegal run-status record write ${JSON.stringify({ target: target.repoPath, phase: target.phase, current_token: current.next_step, record_key: request.recordKey, record_value: request.recordValue, requested_next_step: request.requestedNextStep, slot: runStatusRecordSlot(request.recordKey) })}`
  );
}

export function migrateRunStatus(target: RunStatusTarget): RunStatusMigrateResult {
  return withRunStatusLock<RunStatusMigrateResult>(target, () => {
    const lockedTarget = refreshRunStatusTargetPhase(target);
    if (!fs.existsSync(lockedTarget.filePath)) {
      throw new Error(`Expected run status ${lockedTarget.repoPath}`);
    }
    const raw = fs.readFileSync(lockedTarget.filePath, 'utf8');
    const verdict = judgeRunStatus(raw, lockedTarget.repoPath, runStatusJudgeContext(lockedTarget));
    if (verdict.verdict === 'current') {
      return { outcome: 'noop', status: presentRunStatusRead(lockedTarget, verdict.status) };
    }
    if (verdict.verdict === 'legacy') {
      return finalizeRunStatusMigration(
        lockedTarget,
        createVersionedRunStatus(
          verdict.status.next_step,
          'records' in verdict.status ? verdict.status.records : {},
          verdict.status.merge_verdicts
        )
      );
    }
    if (verdict.verdict === 'unsupported-future') return runStatusVerdictRead(lockedTarget, verdict);
    if (verdict.verdict === 'malformed') {
      const repaired =
        repairStrandedApprovalRunStatus(lockedTarget, raw) ?? repairMergeHoldRouteBackRunStatus(lockedTarget, raw);
      return repaired === undefined
        ? runStatusVerdictRead(lockedTarget, verdict)
        : finalizeRunStatusMigration(lockedTarget, repaired);
    }
    const exhaustive: never = verdict;
    return exhaustive;
  });
}

function finalizeRunStatusMigration(lockedTarget: RunStatusTarget, status: VersionedRunStatus): RunStatusMigrateResult {
  writeRunStatusAtomic(lockedTarget.filePath, status);
  const refreshedTarget = refreshRunStatusTargetPhase(lockedTarget);
  const migratedVerdict = judgeRunStatus(
    fs.readFileSync(refreshedTarget.filePath, 'utf8'),
    refreshedTarget.repoPath,
    runStatusJudgeContext(refreshedTarget)
  );
  if (migratedVerdict.verdict !== 'current') {
    throw new Error(
      `Expected migrated run status to be current ${JSON.stringify({ target: refreshedTarget.repoPath, verdict: migratedVerdict.verdict })}`
    );
  }
  return { outcome: 'migrated', status: presentRunStatusRead(refreshedTarget, migratedVerdict.status) };
}

export const STRANDED_APPROVAL_SUCCESSORS: Partial<Record<RunStatusToken, RunStatusToken>> = {
  'planning.approve': 'implementation.position.a',
  'implementation.approve': 'implementation.execute',
  'merge.approve': 'merge.park'
};

export function repairStrandedApprovalRunStatus(
  target: RunStatusTarget,
  raw: string
): VersionedRunStatus | undefined {
  const record = loadRunStatusMapForRepair(target, raw);
  const strandedToken = record?.next_step;
  if (typeof strandedToken !== 'string') return undefined;
  const successor = STRANDED_APPROVAL_SUCCESSORS[strandedToken as RunStatusToken];
  if (successor === undefined || record === undefined) return undefined;
  const candidateRaw = yaml.dump({ ...record, next_step: successor });
  const candidateVerdict = judgeRunStatus(candidateRaw, target.repoPath, runStatusJudgeContext(target));
  return candidateVerdict.verdict === 'current' ? candidateVerdict.status : undefined;
}

// A D-merge -> C-fix route-back strands the merge-hold token in a phase where
// it is illegal; the repair resumes at repair.execute, drops the now-stale
// merge verdicts so re-arrival at D-merge requires a fresh dual verdict, and
// drops the pre-route-back repair.execute completion record — retaining it
// makes the pending repair read as already substantive, so the driver benches
// the target instead of dispatching the repair it was routed back for.
export function repairMergeHoldRouteBackRunStatus(
  target: RunStatusTarget,
  raw: string
): VersionedRunStatus | undefined {
  if (target.phase !== 'C-fix') return undefined;
  const record = loadRunStatusMapForRepair(target, raw);
  if (record?.next_step !== 'merge.shared-logic-hold') return undefined;
  const { merge_verdicts: staleVerdicts, ...retained } = record;
  const records =
    typeof retained.records === 'object' && retained.records !== null && !Array.isArray(retained.records)
      ? Object.fromEntries(Object.entries(retained.records).filter(([key]) => key !== 'repair.execute'))
      : retained.records;
  const candidateRaw = yaml.dump({ ...retained, records, next_step: 'repair.execute' });
  const candidateVerdict = judgeRunStatus(candidateRaw, target.repoPath, runStatusJudgeContext(target));
  return candidateVerdict.verdict === 'current' ? candidateVerdict.status : undefined;
}

function loadRunStatusMapForRepair(target: RunStatusTarget, raw: string): YamlMap | undefined {
  try {
    return loadRunStatusYamlMap(raw, target.repoPath, runStatusJudgeContext(target));
  } catch (error) {
    if (error instanceof yaml.YAMLException || error instanceof RunStatusContentError) return undefined;
    throw error;
  }
}

export function reconcileRunStatusAfterPhaseTransition(execRoot: string, locator: RunStatusLocator): void {
  const target = resolveRunStatusTarget({ execRoot, locator });
  if (!fs.existsSync(target.filePath)) return;
  migrateRunStatus(target);
}

// Guards status-writes from routing next_step back onto a step whose
// completion record already routes elsewhere. Without this, any backward
// transition can be laundered through a status-only token (write
// operator.answers.wait, then write the regressed step), leaving next_step
// pointing at completed work and the driver dispatching redo turns.
// Execution records holding 'incomplete' canonically resume at their own
// step, so those stay writable; route-backs that drop the record via
// invalidation stay writable because the check runs on post-invalidation
// records.
export function assertRunStatusNextStepNotRecorded(
  target: RunStatusTarget,
  current: VersionedRunStatus | undefined,
  nextStep: RunStatusToken,
  records: RunStatusRecords
): void {
  if (!(RUN_STATUS_WORKFLOW_RECORD_KEYS as readonly RunStatusToken[]).includes(nextStep)) return;
  const recordKey = nextStep as WorkflowRunStatusRecordKey;
  const recorded = records[recordKey];
  if (recorded === undefined) return;
  if ((EXECUTION_RECORD_KEYS as readonly WorkflowRunStatusRecordKey[]).includes(recordKey) && recorded === 'incomplete')
    return;
  throw new Error(
    `Run-status next-step already recorded ${JSON.stringify({
      target: target.repoPath,
      phase: target.phase,
      current_token: current?.next_step ?? ABSENT_RUN_STATUS_TOKEN,
      requested_next_step: nextStep,
      recorded_value: recorded
    })}`
  );
}

export function writeRunStatusNextStep(request: RunStatusNextStepWriteRequest): PresentRunStatusRead {
  const target = resolveRunStatusTarget(request);
  return mutateRunStatus({
    target,
    requireExisting: false,
    mutate: (lockedTarget, current) => {
      assertWritableStatusWrite(lockedTarget, current, request.nextStep);
      const invalidated = invalidateRunStatusNextStep(current, request.nextStep);
      assertRunStatusNextStepNotRecorded(lockedTarget, current, request.nextStep, invalidated.records);
      return createProtocolPreservingRunStatus(
        current,
        request.nextStep,
        invalidated.records,
        invalidated.clearMergeVerdicts ? undefined : current?.merge_verdicts
      );
    }
  });
}

export function writeRunStatusRecord<Key extends WorkflowRunStatusRecordKey>(
  request: RunStatusRecordWriteRequest<Key>
): PresentRunStatusRead {
  const target = resolveRunStatusTarget(request);
  const config = readConfig(target.controlRoot);
  return mutateRunStatus({
    target,
    requireExisting: false,
    mutate: (lockedTarget, current) => {
      const successorRequest: RunStatusRecordSuccessorRequest = {
        recordKey: request.recordKey,
        recordValue: request.recordValue,
        requestedNextStep: request.nextStep,
        phase: lockedTarget.phase,
        config
      };
      const writeClass = classifyRunStatusRecordWrite(lockedTarget, current, successorRequest);
      if (writeClass === 'retry' && current !== undefined) return current;
      const invalidated = invalidateRunStatusRecord(copyRunStatusRecords(current?.records), request.recordKey);
      const records = mergeRunStatusRecord(invalidated.records, request.recordKey, request.recordValue);
      const nextStep = canonicalRunStatusRecordSuccessor(lockedTarget, current, records, successorRequest);
      const transitionInvalidated = invalidateRunStatusExecutionReviewCycle(
        { records, clearMergeVerdicts: invalidated.clearMergeVerdicts },
        successorRequest
      );
      return createProtocolPreservingRunStatus(
        current,
        nextStep,
        transitionInvalidated.records,
        transitionInvalidated.clearMergeVerdicts ? undefined : current?.merge_verdicts
      );
    }
  });
}

export function isDualMergeReady(verdicts: RunStatusMergeVerdicts): boolean {
  return verdicts.a === 'merge-ready' && verdicts.b === 'merge-ready';
}

export function mergeCandidateCaptureError(target: RunStatusTarget, result: BranchCommitResult): Error {
  return new Error(
    `Unable to capture merge candidate ${JSON.stringify(mergeCandidateCaptureDiagnostic(target, result))}`
  );
}

export function captureRecordedMergeCandidate(target: RunStatusTarget): MergeCandidateEvidence {
  const result = resolveManagedBranchCommit(target);
  if (result.outcome === 'recorded' && result.commit !== undefined)
    return { status: 'recorded', commit: result.commit };
  throw mergeCandidateCaptureError(target, result);
}
