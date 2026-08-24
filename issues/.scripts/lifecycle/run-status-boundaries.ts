#!/usr/bin/env bun

import * as yaml from 'js-yaml';
import type {
  IssuePhaseRead,
  OpenedRunStatusBlockEvent,
  ResolvedRunStatusBlockEvent,
  RunStatusBlockEvent,
  RunStatusBlockResolutionAction,
  RunStatusBlockResumeStep,
  RunStatusBlockRoute,
  RunStatusBlockRouteTarget,
  RunStatusBlockSourceStep,
  RunStatusBlockedLedger,
  RunStatusMergeVerdict,
  RunStatusToken,
  SeriesLeafPhaseRead
} from './lifecycle-model';
import {
  RUN_STATUS_BLOCK_RESOLUTION_ACTIONS,
  RUN_STATUS_BLOCK_ROUTE_TARGETS,
  RUN_STATUS_BLOCK_SOURCE_STEPS,
  RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS,
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_PROTOCOL_V4,
  RUN_STATUS_PROTOCOL_V5,
  RUN_STATUS_PROTOCOL_V6,
  RUN_STATUS_PROTOCOL_V7,
  RUN_STATUS_PROTOCOL_V8,
  RUN_STATUS_PROTOCOL_V9,
  RUN_STATUS_STATUS_ONLY_TOKENS,
  RUN_STATUS_TOKENS
} from './lifecycle-model';
import type {
  JsonYamlValue,
  RunStatus,
  RunStatusDiagnosticBase,
  RunStatusJudgeContext,
  RunStatusMalformedDiagnostic,
  RunStatusMergeVerdicts,
  RunStatusRecordKey,
  RunStatusRecordValue,
  RunStatusRecords,
  RunStatusStatusOnlyToken,
  UnsupportedRunStatus,
  BlockedCarryingRunStatus,
  VersionedRunStatus,
  WorkflowRunStatusRecordKey
} from './run-status-model';
import { RUN_STATUS_RECORD_VALUE_OPTIONS } from './run-status-model';
import type { YamlMap, YamlNode } from './run-status-protocol';
import {
  RUN_STATUS_MERGE_VERDICTS,
  RUN_STATUS_RECORD_KEYS,
  RUN_STATUS_WORKFLOW_RECORD_KEYS,
  YamlContentError,
  asClosedString,
  asMap,
  asString,
  assertExactKeys
} from './run-status-protocol';
import { readConfig } from './config-state-codec';
import {
  discoverSlugIdentityCandidates,
  renderSlugIdentityRefusal,
  resolveLifecycleCandidate
} from './bootstrap-identity';
import type { RunStatusLocator } from './repository-discovery';
import { readIssuePhase, readSeriesLeafPhase, resolveControlRoot } from './repository-discovery';

export type {
  BranchCommitResult,
  MergeCandidateCaptureDiagnostic,
  MergeCandidateClearResult,
  MergeCandidateEstablishmentResult,
  MergeReconciliationResult,
  StatusMigrateAllEntry,
  StatusMigrateAllResult
} from './run-status-repository-contract';
export {
  RUN_STATUS_HOOK_DIR_ENV,
  RUN_STATUS_HOOK_STAGE_ENV,
  RUN_STATUS_HOOK_TAG_ENV,
  RUN_STATUS_LOCK_RETRY_MS,
  RUN_STATUS_LOCK_TIMEOUT_MS
} from './run-status-repository-contract';

export function resolveSlug(execRoot: string, slug: string): IssuePhaseRead | SeriesLeafPhaseRead {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const controlConfig = readConfig(controlRoot);
  const candidates = discoverSlugIdentityCandidates(controlRoot, controlConfig, slug);
  if (candidates.lifecycle.length !== 1)
    throw new Error(renderSlugIdentityRefusal(controlRoot, controlConfig, candidates, candidates.lifecycle.length));
  return resolveLifecycleCandidate(execRoot, candidates);
}

export function resolveRunStatusPhase(
  execRoot: string,
  locator: RunStatusLocator
): IssuePhaseRead | SeriesLeafPhaseRead {
  if (locator.target === 'shorthand') return resolveSlug(execRoot, locator.slug);
  return locator.target === 'issue'
    ? readIssuePhase(execRoot, locator.slug)
    : readSeriesLeafPhase(execRoot, locator.series, locator.leaf);
}

export function asRunStatusToken(value: YamlNode, field: string): RunStatusToken {
  return asClosedString(value, field, RUN_STATUS_TOKENS);
}

export function isWorkflowRunStatusRecordKey(value: string): value is WorkflowRunStatusRecordKey {
  return (RUN_STATUS_WORKFLOW_RECORD_KEYS as readonly string[]).includes(value);
}

export function isRunStatusStatusOnlyToken(value: RunStatusToken): value is RunStatusStatusOnlyToken {
  return (RUN_STATUS_STATUS_ONLY_TOKENS as readonly string[]).includes(value);
}

export function isVersionedRunStatus(status: RunStatus | UnsupportedRunStatus): status is VersionedRunStatus {
  return (
    'protocol' in status &&
    (status.protocol === RUN_STATUS_PROTOCOL_V2 ||
      status.protocol === RUN_STATUS_PROTOCOL_V3 ||
      status.protocol === RUN_STATUS_PROTOCOL_V4 ||
      status.protocol === RUN_STATUS_PROTOCOL_V5 ||
      status.protocol === RUN_STATUS_PROTOCOL_V6 ||
      status.protocol === RUN_STATUS_PROTOCOL_V7 ||
      status.protocol === RUN_STATUS_PROTOCOL_V8 ||
      status.protocol === RUN_STATUS_PROTOCOL_V9)
  );
}

export class RunStatusContentError extends Error {
  readonly diagnostic: RunStatusMalformedDiagnostic;

  constructor(diagnostic: RunStatusMalformedDiagnostic) {
    super(diagnostic.message);
    this.diagnostic = diagnostic;
  }
}

export function runStatusDiagnosticBase(
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusDiagnosticBase {
  return {
    runStatusFilePath,
    stateFilePath: context.stateFilePath,
    phase: context.phase
  };
}

export function throwRunStatusContentError(
  ...[runStatusFilePath, context, field, message, observed, allowed]: [
    runStatusFilePath: string,
    context: RunStatusJudgeContext,
    field: string,
    message: string,
    observed?: JsonYamlValue,
    allowed?: readonly string[]
  ]
): never {
  throw new RunStatusContentError({
    ...runStatusDiagnosticBase(runStatusFilePath, context),
    field,
    message,
    ...(observed === undefined ? {} : { observed }),
    ...(allowed === undefined ? {} : { allowed })
  });
}

export function adaptRunStatusContent<T>(
  runStatusFilePath: string,
  context: RunStatusJudgeContext,
  operation: () => T
): T {
  try {
    return operation();
  } catch (error) {
    if (error instanceof YamlContentError) {
      return throwRunStatusContentError(
        runStatusFilePath,
        context,
        error.field,
        error.message,
        error.observed,
        error.allowed
      );
    }
    throw error;
  }
}

export function runStatusAsMap(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): YamlMap {
  return adaptRunStatusContent(runStatusFilePath, context, () => asMap(value, field));
}

export function loadRunStatusYamlMap(raw: string, runStatusFilePath: string, context: RunStatusJudgeContext): YamlMap {
  return runStatusAsMap(yaml.load(raw, { maxAliases: 0 }) as YamlNode, runStatusFilePath, runStatusFilePath, context);
}

export function assertRunStatusExactKeys(
  ...[record, allowedKeys, field, runStatusFilePath, context]: [
    YamlMap,
    readonly string[],
    string,
    string,
    RunStatusJudgeContext
  ]
): void {
  adaptRunStatusContent(runStatusFilePath, context, () => assertExactKeys(record, allowedKeys, field));
}

export function runStatusString(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): string {
  return adaptRunStatusContent(runStatusFilePath, context, () => asString(value, field));
}

export function runStatusClosedString<T extends string>(
  ...[value, field, allowedValues, runStatusFilePath, context]: [
    YamlNode,
    string,
    readonly T[],
    string,
    RunStatusJudgeContext
  ]
): T {
  return adaptRunStatusContent(runStatusFilePath, context, () => asClosedString(value, field, allowedValues));
}

export function runStatusToken(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusToken {
  return runStatusClosedString(value, field, RUN_STATUS_TOKENS, runStatusFilePath, context);
}

export function runStatusMergeVerdict(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusMergeVerdict {
  return runStatusClosedString(value, field, RUN_STATUS_MERGE_VERDICTS, runStatusFilePath, context);
}

export function runStatusRecordValue<Key extends RunStatusRecordKey>(
  ...[key, value, field, runStatusFilePath, context]: [Key, YamlNode, string, string, RunStatusJudgeContext]
): RunStatusRecordValue<Key> {
  return runStatusClosedString(value, field, RUN_STATUS_RECORD_VALUE_OPTIONS[key], runStatusFilePath, context);
}

export function runStatusBlockText(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): string {
  const text = runStatusString(value, field, runStatusFilePath, context);
  if (text.trim().length === 0) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      field,
      `Expected ${field} to be non-empty after trimming`,
      text
    );
  }
  if ([...text].length > RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      field,
      `Expected ${field} to contain at most ${RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS} Unicode code points`,
      text
    );
  }
  return text;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function isRfc3339Timestamp(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

export function runStatusBlockId(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): string {
  const blockId = runStatusString(value, field, runStatusFilePath, context);
  if (!isUuid(blockId)) {
    throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to be a UUID`, blockId);
  }
  return blockId;
}

export function runStatusBlockTimestamp(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): string {
  const recordedAt = runStatusString(value, field, runStatusFilePath, context);
  if (!isRfc3339Timestamp(recordedAt)) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      field,
      `Expected ${field} to be an RFC3339 timestamp`,
      recordedAt
    );
  }
  return recordedAt;
}

export function runStatusBlockClosedString<T extends string>(
  ...[value, field, allowedValues, runStatusFilePath, context]: [
    YamlNode,
    string,
    readonly T[],
    string,
    RunStatusJudgeContext
  ]
): T {
  return runStatusClosedString(value, field, allowedValues, runStatusFilePath, context);
}

export function runStatusBlockSourceStep(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusBlockSourceStep {
  return runStatusBlockClosedString(value, field, RUN_STATUS_BLOCK_SOURCE_STEPS, runStatusFilePath, context);
}

export function runStatusBlockRouteTarget(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusBlockRouteTarget {
  return runStatusBlockClosedString(value, field, RUN_STATUS_BLOCK_ROUTE_TARGETS, runStatusFilePath, context);
}

export function runStatusBlockResolutionAction(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusBlockResolutionAction {
  return runStatusBlockClosedString(value, field, RUN_STATUS_BLOCK_RESOLUTION_ACTIONS, runStatusFilePath, context);
}

// v3 requires the blocked ledger and v4/v5 permit it; only v2 cannot express one at all.
export function carriesRunStatusBlockedLedger(status: VersionedRunStatus): status is BlockedCarryingRunStatus {
  return status.protocol !== RUN_STATUS_PROTOCOL_V2;
}

export function copyRunStatusBlockRoute(route: RunStatusBlockRoute): RunStatusBlockRoute {
  if (route.kind === 'operator-decision') return { kind: route.kind, necessity: route.necessity };
  if (route.kind === 'pre-existing-quality-failure') return { kind: route.kind };
  if (route.kind === 'environmental') {
    return {
      kind: route.kind,
      wall: route.wall,
      failing_check: route.failing_check,
      ...(route.probe === undefined ? {} : { probe: { ...route.probe } })
    };
  }
  return { kind: route.kind, route_target: route.route_target };
}

export function copyRunStatusBlockEvent(event: RunStatusBlockEvent): RunStatusBlockEvent {
  return event.event === 'opened'
    ? {
        event: 'opened',
        block_id: event.block_id,
        source_step: event.source_step,
        slot: event.slot,
        recorded_at: event.recorded_at,
        blocking_clause: event.blocking_clause,
        evidence: event.evidence,
        route: copyRunStatusBlockRoute(event.route)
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

export function copyRunStatusBlockedLedger(blocked: RunStatusBlockedLedger): RunStatusBlockedLedger;
export function copyRunStatusBlockedLedger(blocked: undefined): undefined;
export function copyRunStatusBlockedLedger(
  blocked: RunStatusBlockedLedger | undefined
): RunStatusBlockedLedger | undefined;
export function copyRunStatusBlockedLedger(
  blocked: RunStatusBlockedLedger | undefined
): RunStatusBlockedLedger | undefined {
  return blocked === undefined ? undefined : { events: blocked.events.map(copyRunStatusBlockEvent) };
}

export function runStatusBlockedLedger(status: VersionedRunStatus | undefined): RunStatusBlockedLedger | undefined {
  return status === undefined || !carriesRunStatusBlockedLedger(status)
    ? undefined
    : copyRunStatusBlockedLedger(status.records.blocked);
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

export interface RunStatusBlockLedgerReduction {
  openedById: Map<string, OpenedRunStatusBlockEvent>;
  unresolvedOpenedEvents: OpenedRunStatusBlockEvent[];
  latestAmendmentRecovery?: {
    opened: OpenedRunStatusBlockEvent;
    resolved: ResolvedRunStatusBlockEvent;
  };
}

// 'record' validates a resolution being written now; 'replay' re-validates events already in a
// ledger, where retired vocabulary recorded under an earlier matrix must keep parsing.
export type RunStatusBlockResolutionValidationMode = 'record' | 'replay';

// The resolution actions that close a block where it opened: the pass resumes at the source step,
// no record is invalidated, and no recovery fence is held.
export const RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS = [
  'resume-source',
  'house-rule-debt',
  'environmental-preflight-cleared',
  'prior-packet-fence-exempted'
] as const satisfies readonly RunStatusBlockResolutionAction[];

export function runStatusBlockResumeStepsForAction(
  opened: OpenedRunStatusBlockEvent,
  resolutionAction: RunStatusBlockResolutionAction,
  mode: RunStatusBlockResolutionValidationMode
): readonly RunStatusBlockResumeStep[] {
  // The amendments resume at the implementation synthesis. The substantive ones also invalidate its
  // record (`invalidatedRecordsForResolvedBlock`); the mechanical one keeps it, so the driver derives
  // the completion without a model turn. The amended-implementation-plan case used to
  // resume at `fidelity.audit`; that audit is retired (W3), and its token stays in the recovery-step
  // vocabulary so ledgers that already record it keep parsing — accepted on replay, refused on record.
  // A house rule that records debt proceeds: the block closes where it opened, exactly as if the
  // source step had never stopped (W4). A cleared environmental preflight likewise resumes at the
  // source step — the wall is gone, so the pass re-runs as if it had never hit it. A fence exemption
  // resumes at the source step too: the gate-mandated prior-packet repair is now in scope, so the
  // fenced pass re-runs with the exemption in force.
  if ((RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS as readonly string[]).includes(resolutionAction)) {
    return [opened.source_step];
  }
  if (resolutionAction === 'implementation-plan-amended' && mode === 'replay') {
    return ['implementation.synthesize', 'fidelity.audit'];
  }
  return ['implementation.synthesize'];
}

export function assertRunStatusBlockResolution(
  ...[opened, resolved, field, runStatusFilePath, context, mode]: [
    OpenedRunStatusBlockEvent,
    ResolvedRunStatusBlockEvent,
    string,
    string,
    RunStatusJudgeContext,
    RunStatusBlockResolutionValidationMode
  ]
): void {
  if (resolved.slot !== opened.slot) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${field}.slot`,
      `Expected ${field}.slot to match the opening slot`,
      resolved.slot,
      [opened.slot]
    );
  }
  // The preflight action and the environmental kind are paired both ways: an environmental block
  // only ever closes through the scripted preflight, and nothing else may claim its action. Enforced
  // on record only — replay keeps parsing whatever an earlier matrix accepted.
  if (
    mode === 'record' &&
    opened.route.kind === 'environmental' &&
    resolved.resolution_action !== 'environmental-preflight-cleared'
  ) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${field}.resolution_action`,
      `Expected ${field}.resolution_action to close an environmental block through the preflight verb`,
      resolved.resolution_action,
      ['environmental-preflight-cleared']
    );
  }
  if (
    mode === 'record' &&
    opened.route.kind !== 'environmental' &&
    resolved.resolution_action === 'environmental-preflight-cleared'
  ) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${field}.resolution_action`,
      `Expected ${field}.resolution_action to reserve environmental-preflight-cleared for environmental blocks`,
      resolved.resolution_action,
      RUN_STATUS_BLOCK_RESOLUTION_ACTIONS.filter((action) => action !== 'environmental-preflight-cleared')
    );
  }
  const expectedResumeSteps = runStatusBlockResumeStepsForAction(opened, resolved.resolution_action, mode);
  if (!expectedResumeSteps.includes(resolved.resume_step)) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${field}.resume_step`,
      `Expected ${field}.resume_step to match the recovery successor matrix`,
      resolved.resume_step,
      expectedResumeSteps
    );
  }
}
