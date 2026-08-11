#!/usr/bin/env bun

import * as fs from 'fs';
import * as yaml from 'js-yaml';
import * as path from 'path';
import type {
  IssuePhaseRead,
  MergeCandidateEvidence,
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
  RUN_STATUS_STATUS_ONLY_TOKENS,
  RUN_STATUS_TOKENS
} from './lifecycle-model';
import type {
  JsonYamlValue,
  PresentRunStatusRead,
  RunStatus,
  RunStatusDiagnosticBase,
  RunStatusJudgeContext,
  RunStatusMalformedDiagnostic,
  RunStatusRecordKey,
  RunStatusRecordValue,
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
  RUN_STATUS_WORKFLOW_RECORD_KEYS,
  YamlContentError,
  asClosedString,
  asMap,
  asString,
  assertExactKeys,
  normalizeRepoPath
} from './run-status-protocol';
import { activeIssuesRoot, isMarkerSlug, issueDir, markerSlugToLeaf, readConfig } from './config-state-codec';
import type {
  CommitContainmentResult,
  RunStatusLocator,
  RunStatusMigrateResult,
  SlugCandidate
} from './repository-discovery';
import { discoverSeriesStates, readIssuePhase, readSeriesLeafPhase, resolveControlRoot } from './repository-discovery';

export type MergeReconciliationResult =
  | {
      outcome: 'recorded';
      target: string;
      candidate: MergeCandidateEvidence;
      containment: Extract<CommitContainmentResult, { outcome: 'contained' }>;
      status: PresentRunStatusRead;
    }
  | { outcome: 'already-recorded'; target: string; status: PresentRunStatusRead }
  | {
      outcome: 'not-contained';
      target: string;
      candidate: MergeCandidateEvidence;
      containment: Extract<CommitContainmentResult, { outcome: 'not-contained' }>;
    }
  | { outcome: 'unverifiable'; target: string; candidate: MergeCandidateEvidence }
  | ({ outcome: 'command-error'; stage: 'candidate-capture' } & MergeCandidateCaptureDiagnostic)
  | {
      outcome: 'command-error';
      stage: 'containment';
      target: string;
      candidate: MergeCandidateEvidence;
      containment: Extract<CommitContainmentResult, { outcome: 'command-error' }>;
    };

export interface BranchCommitResult {
  outcome: 'recorded' | 'branch-ref-missing' | 'command-error';
  branch: string;
  command: readonly string[];
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
  commit?: string;
}

export interface MergeCandidateCaptureDiagnostic {
  target: string;
  branch: string;
  controlRoot: string;
  command: readonly string[];
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
  blockedReason: string;
  remedy: string;
}

export type MergeCandidateEstablishmentResult =
  | { outcome: 'evidence'; evidence: MergeCandidateEvidence }
  | { outcome: 'command-error'; diagnostic: MergeCandidateCaptureDiagnostic };

export interface StatusMigrateAllEntry {
  target: IssuePhaseRead | SeriesLeafPhaseRead;
  result: RunStatusMigrateResult;
}

export interface StatusMigrateAllResult {
  results: StatusMigrateAllEntry[];
}

export const RUN_STATUS_LOCK_TIMEOUT_MS = 5_000;

export const RUN_STATUS_LOCK_RETRY_MS = 25;

export const RUN_STATUS_HOOK_DIR_ENV = 'LIFECYCLE_RUN_STATUS_HOOK_DIR';

export const RUN_STATUS_HOOK_TAG_ENV = 'LIFECYCLE_RUN_STATUS_HOOK_TAG';

export const RUN_STATUS_HOOK_STAGE_ENV = 'LIFECYCLE_RUN_STATUS_HOOK_STAGE';

export function resolveSlug(execRoot: string, slug: string): IssuePhaseRead | SeriesLeafPhaseRead {
  const inputSlug = slug;
  const lookupSlug = isMarkerSlug(inputSlug) ? markerSlugToLeaf(inputSlug) : inputSlug;
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const controlConfig = readConfig(controlRoot);
  const standaloneStatePath = path.join(controlRoot, issueDir(controlConfig, lookupSlug), 'state.yaml');
  const candidates: SlugCandidate[] = [
    ...(fs.existsSync(standaloneStatePath) ? [{ target: 'issue', slug: lookupSlug } as const] : []),
    ...discoverSeriesStates(controlRoot, controlConfig)
      .filter((seriesState) => seriesState.leaves[lookupSlug] !== undefined)
      .map((seriesState) => ({ target: 'series', series: seriesState.series, leaf: lookupSlug }) as const)
  ];
  const inputNote = inputSlug === lookupSlug ? '' : ` (input ${inputSlug})`;
  if (candidates.length === 0) {
    throw new Error(
      `Expected ${lookupSlug}${inputNote} at ${normalizeRepoPath(path.relative(controlRoot, standaloneStatePath))} or as a leaf in a series state under ${normalizeRepoPath(activeIssuesRoot(controlConfig))}`
    );
  }
  if (candidates.length > 1) {
    const retryCommands = candidates
      .map((candidate) =>
        candidate.target === 'issue'
          ? `phase issue ${candidate.slug}`
          : `phase series ${candidate.series} ${candidate.leaf}`
      )
      .join(', ');
    throw new Error(
      `Expected exactly one candidate for ${lookupSlug}${inputNote}, got ${candidates.length}; retry with ${retryCommands}`
    );
  }
  const candidate = candidates[0];
  return candidate.target === 'issue'
    ? readIssuePhase(execRoot, candidate.slug)
    : readSeriesLeafPhase(execRoot, candidate.series, candidate.leaf);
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
      status.protocol === RUN_STATUS_PROTOCOL_V5)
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
  return route.kind === 'operator-decision'
    ? { kind: route.kind, necessity: route.necessity }
    : { kind: route.kind, route_target: route.route_target };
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

export interface RunStatusBlockLedgerReduction {
  openedById: Map<string, OpenedRunStatusBlockEvent>;
  unresolvedOpenedEvents: OpenedRunStatusBlockEvent[];
  latestAmendmentRecovery?: {
    opened: OpenedRunStatusBlockEvent;
    resolved: ResolvedRunStatusBlockEvent;
  };
}

export function runStatusBlockResumeStepForAction(
  opened: OpenedRunStatusBlockEvent,
  resolutionAction: RunStatusBlockResolutionAction
): RunStatusBlockResumeStep {
  if (resolutionAction === 'resume-source') return opened.source_step;
  return resolutionAction === 'implementation-plan-amended' ? 'fidelity.audit' : 'implementation.synthesize';
}

export function assertRunStatusBlockResolution(
  ...[opened, resolved, field, runStatusFilePath, context]: [
    OpenedRunStatusBlockEvent,
    ResolvedRunStatusBlockEvent,
    string,
    string,
    RunStatusJudgeContext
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
  const expectedResumeStep = runStatusBlockResumeStepForAction(opened, resolved.resolution_action);
  if (resolved.resume_step !== expectedResumeStep) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${field}.resume_step`,
      `Expected ${field}.resume_step to match the recovery successor matrix`,
      resolved.resume_step,
      [expectedResumeStep]
    );
  }
}
