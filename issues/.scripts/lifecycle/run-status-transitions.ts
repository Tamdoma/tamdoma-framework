#!/usr/bin/env bun

import type {
  IssuePhase,
  IssuesConfig,
  IssuesOrchestrator,
  MergeCandidateEvidence,
  IssuePhaseDepth,
  OrchestratorImplementationRebuttalGate,
  OrchestratorPhaseDepth,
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
import type { RunStatusClassificationStage, RunStatusParallelStage } from './run-status-protocol';
import {
  EXECUTION_RECORD_KEYS,
  RUN_STATUS_ALIGNMENT_SUCCESSORS,
  RUN_STATUS_CLASSIFICATION_STAGES,
  RUN_STATUS_PARALLEL_STAGES,
  RUN_STATUS_RECORD_INVALIDATION_RULES,
  RUN_STATUS_RECORD_KEYS,
  RUN_STATUS_WORKFLOW_RECORD_KEYS,
  isRunStatusAlignmentRecordKey,
  legalRunStatusSuccessors,
  requiresRunStatusV5,
  runStatusAlignmentSuccessor
} from './run-status-protocol';
import { readConfig } from './config-state-codec';
import type {
  RunStatusNextStepWriteRequest,
  RunStatusRecordWriteRequest,
  RunStatusTarget
} from './repository-discovery';
import type { BranchCommitResult } from './run-status-boundaries';
import { isRunStatusStatusOnlyToken } from './run-status-boundaries';
import { assertLegalRunStatusSuccessorForStatus, latestResolvedBlockRecovery } from './run-status-verdict';
import {
  copyRunStatusRecords,
  createProtocolPreservingRunStatus,
  resolveManagedBranchCommit,
  resolveRunStatusTarget
} from './run-status-store';
import { mergeCandidateCaptureDiagnostic, mergeRunStatusRecord, mutateRunStatus } from './merge-status-reconciliation';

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
  // The unified lane's classification and synthesis stay with slot A, because escalation hands the
  // debate to `planning.synthesize`, which slot A already owns: one slot synthesizes either way.
  'unified.escalation.classify': 'a',
  // The matcher runs on the synthesizing slot's pane for each lane, so its verdict lands where the
  // step that reads it next already sits.
  'unified.align': 'a',
  'planning.align': 'a',
  'unified.synthesize': 'a',
  'planning.synthesize': 'a',
  'fidelity.audit': 'a',
  'planning.rebuttal.round2.classify': 'a',
  'implementation.rebuttal.round1.classify': 'b',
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

export function configuredPhaseDepth(config: IssuesConfig): OrchestratorPhaseDepth {
  return config.orchestrator?.phases ?? 'auto';
}

// Which lane a target opens in. A per-issue posture wins outright — an operator who fixed it at
// create or import has already made the choice. Otherwise the configured default decides, and `auto`
// opens unified, because `auto` is unified-with-escalation rather than a third lane.
export function resolveIssuePhaseDepth(config: IssuesConfig, posture: IssuePhaseDepth | undefined): IssuePhaseDepth {
  if (posture !== undefined) return posture;
  return configuredPhaseDepth(config) === 'split' ? 'split' : 'unified';
}

// The first run-status token a newly created or imported target writes.
export function openingRunStatusToken(depth: IssuePhaseDepth): RunStatusToken {
  return depth === 'unified' ? 'unified.position.a' : 'planning.position.a';
}

// Which lane a target is actually on, read from what it has already recorded rather than from the
// configuration it opened under — a repository default may have moved since. An escalated debate is
// split-lane work from the gate onwards even though its unified records stay on disk, so escalation
// decides the answer wherever it is recorded.
export function recordedIssuePhaseDepth(records: RunStatusRecords): IssuePhaseDepth {
  if (records['unified.align'] === 'split') return 'split';
  if (records['unified.escalation.classify'] === 'required') return 'split';
  return requiresRunStatusV5(records) ? 'unified' : 'split';
}

// An escalated issue rejoins the split lane at the point its debate has already reached: the
// unified positions plus their one rebuttal round are a planning phase that has finished round one,
// so the successor is exactly what a joined planning round one gets under the configured rounds.
export function classificationStageRequiredSuccessor(
  stage: RunStatusClassificationStage,
  config: IssuesConfig
): RunStatusToken {
  if (stage.key !== 'unified.escalation.classify') return stage.requiredSuccessor;
  return configuredRebuttalRounds(config) === 1 ? 'planning.synthesize' : 'planning.rebuttal.round2.classify';
}

export function configuredImplementationRebuttalGate(
  orchestrator: IssuesOrchestrator | undefined
): OrchestratorImplementationRebuttalGate {
  return orchestrator?.gates?.implementation_rebuttal ?? 'always';
}

export function parallelStageJoinedSuccessor(stage: RunStatusParallelStage, config: IssuesConfig): RunStatusToken {
  if (stage.key === 'implementation.position' && configuredImplementationRebuttalGate(config.orchestrator) === 'auto') {
    return 'implementation.rebuttal.round1.classify';
  }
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
  if (request.recordKey === 'planning.synthesize') return planningSynthesizeSuccessors(request);
  // The unified lane has no plan-to-plan join and, from W3, no approval standing after its judge: the
  // combined brief is ruled on and packet-cut in one pass, and the ruling is auditable after the fact.
  if (request.recordKey === 'unified.synthesize') return ['implementation.execute'];
  // The fidelity audit is retired (W3): with agreed content script-merged and a judge reading both
  // positions whole, there is no second authoring step for plan-to-plan drift to occur in, so the
  // split lane's synthesis lands where the unified one does and inherits the block-recovery return
  // the audit used to carry. The audit's own successors stay derivable for statuses that record it.
  if (request.recordKey === 'implementation.synthesize')
    return [blockRecoverySourceStep(current, records) ?? implementationSynthGateSuccessor(request)];
  if (request.recordKey === 'fidelity.audit') return fidelityAuditSuccessors(current, records, request);
  if (request.recordKey === 'fidelity.repair') return ['implementation.synthesize'];
  if (request.recordKey === 'implementation.execute') return executionSuccessor(request, 'implementation.execute');
  if (request.recordKey === 'repair.execute') return executionSuccessor(request, 'repair.execute');
  return undefined;
}

// The planning approval gate is opt-in from W3 onward: `planning_synth` defaults to `auto`, where the
// judge's ruling is audited after rather than approved before, so the synthesis names the first
// implementation position outright. An explicit `operator` is the per-issue opt-back-in.
function planningSynthesizeSuccessors(request: RunStatusRecordSuccessorRequest): readonly RunStatusToken[] {
  // `P-draft` admits no implementation token at all, so a synthesis recorded before draft exit names
  // the gate whatever the setting: the phase, not the gate, is what forbids the successor there.
  const gated =
    request.phase === 'P-draft' ||
    (request.phase === 'P-synth' && request.config.orchestrator?.gates?.planning_synth === 'operator');
  return [gated ? 'planning.approve' : 'implementation.position.a'];
}

// A resolved plan amendment returns to the step the block was opened from; the synthesis it resumed
// through is the amendment, not a new decision. Both amendment actions now resume at the synthesis
// (`runStatusBlockResumeStepForAction`), so this is where the return is derived.
function blockRecoverySourceStep(
  current: VersionedRunStatus | undefined,
  records: RunStatusRecords
): RunStatusToken | undefined {
  if (current === undefined) return undefined;
  return latestResolvedBlockRecovery(
    createProtocolPreservingRunStatus(current, current.next_step, records, current.merge_verdicts)
  )?.opened.source_step;
}

function implementationSynthGateSuccessor(request: RunStatusRecordSuccessorRequest): RunStatusToken {
  return request.config.orchestrator?.gates?.implementation_synth === 'auto'
    ? 'implementation.execute'
    : 'implementation.approve';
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
  const recovery = blockRecoverySourceStep(current, records);
  return [recovery ?? implementationSynthGateSuccessor(request)];
}

// The matcher's verdict names exactly one successor, so a request for any other is refused with the
// whole legal set rather than reconciled.
function alignmentRecordSuccessor(
  context: RunStatusRecordSuccessorErrorContext,
  request: RunStatusRecordSuccessorRequest
): RunStatusToken | undefined {
  if (!isRunStatusAlignmentRecordKey(request.recordKey)) return undefined;
  const canonicalNextStep = runStatusAlignmentSuccessor(request.recordKey, request.recordValue);
  if (canonicalNextStep === undefined || request.requestedNextStep !== canonicalNextStep) {
    throwIllegalRunStatusRecordSuccessor(context, {
      allowed_next_steps: Object.values(RUN_STATUS_ALIGNMENT_SUCCESSORS[request.recordKey])
    });
  }
  return canonicalNextStep;
}

// A parallel stage holds its own token until both slots have recorded, then names the joined step.
function parallelRecordSuccessor(
  ...[stage, context, records, request]: [
    RunStatusParallelStage,
    RunStatusRecordSuccessorErrorContext,
    RunStatusRecords,
    RunStatusRecordSuccessorRequest
  ]
): RunStatusToken {
  assertParallelStageSuccessor(stage, context, request);
  const [firstKey, secondKey] = stage.keys;
  const firstValue = records[firstKey];
  const secondValue = records[secondKey];
  if (firstValue !== undefined && secondValue !== undefined) return parallelStageJoinedSuccessor(stage, request.config);
  return firstValue === undefined ? firstKey : secondKey;
}

function classificationRecordSuccessor(
  ...[stage, context, request]: [
    RunStatusClassificationStage,
    RunStatusRecordSuccessorErrorContext,
    RunStatusRecordSuccessorRequest
  ]
): RunStatusToken {
  const canonicalNextStep =
    request.recordValue === 'required'
      ? classificationStageRequiredSuccessor(stage, request.config)
      : stage.notRequiredSuccessor;
  if (request.requestedNextStep !== canonicalNextStep) {
    throwIllegalRunStatusRecordSuccessor(context, { canonical_next_step: canonicalNextStep });
  }
  return canonicalNextStep;
}

export function canonicalRunStatusRecordSuccessor(
  target: RunStatusTarget,
  current: VersionedRunStatus | undefined,
  records: RunStatusRecords,
  request: RunStatusRecordSuccessorRequest
): RunStatusToken {
  const context = runStatusRecordSuccessorErrorContext(target, current, request);
  const parallelStage = findRunStatusParallelStage(request.recordKey);
  if (parallelStage !== undefined) return parallelRecordSuccessor(parallelStage, context, records, request);
  const alignmentNextStep = alignmentRecordSuccessor(context, request);
  if (alignmentNextStep !== undefined) return alignmentNextStep;
  const classificationStage = findRunStatusClassificationStage(request.recordKey);
  if (classificationStage !== undefined) return classificationRecordSuccessor(classificationStage, context, request);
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
