#!/usr/bin/env bun

import * as path from 'path';
import { encodeSessionRegistrySegment } from '../lifecycle/path-segment-codec';
import type { CommandExecutionError } from './command-boundaries';
import {
  asArray,
  asNumber,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  optional,
  parseJson,
  refuse,
  required
} from './command-boundaries';
import type {
  BenchCoverageDiagnosticsRecord,
  CommandDiagnosticsRecord,
  CommandFailureNarrationContext,
  CurrentDiagnosticsRunSelection,
  DecisionOutcomeDiagnosticsRecord,
  DiagnosticsRecord,
  DiagnosticsRunCandidate,
  HandoverDiagnosticsRecord,
  JsonObject,
  JsonValue,
  NarrationEvent,
  NarrationSink,
  PairInvariantDiagnosticsRecord,
  Slot
} from './driver-model';
import {
  BENCH_RESUME_POLICIES,
  DRIVER_RUN_STATUS_TOKENS,
  DIAGNOSTICS_RUN_FILE_PATTERN,
  MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS,
  NARRATION_PREFIX
} from './driver-model';
import {
  malformedBlockIdentity,
  malformedDiagnostic,
  malformedStatusMessage,
  nonCurrentStatusMessage,
  targetKey,
  truncateCodePoints
} from './lifecycle-boundary-codec';
import type { NonCurrentRunStatusRead, TargetRef } from './lifecycle-boundary-model';
import { parsePassBoundaryDiagnosticsRecord } from './pass-boundary-diagnostics';

export function refuseNonCurrentStatus(statusRead: NonCurrentRunStatusRead, target: TargetRef): never {
  if (statusRead.verdict === 'malformed') {
    const diagnostic = malformedDiagnostic(statusRead);
    refuse('run-status-malformed', malformedStatusMessage(diagnostic), {
      target: targetKey(target),
      field: diagnostic.field,
      block_id: malformedBlockIdentity(diagnostic)
    });
  }
  refuse('run-status-malformed', nonCurrentStatusMessage(statusRead), { target: targetKey(target) });
}

export function malformedBenchNotificationBody(
  details: Readonly<Record<string, string | number>>,
  diagnostic: string
): string {
  const target = truncateCodePoints(`${details.target}`, MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS);
  const blockId = truncateCodePoints(`${details.block_id}`, MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS);
  const message = truncateCodePoints(diagnostic, MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS);
  return `target=${target}; block_id=${blockId}; diagnostic=${message}`;
}

export function targetArguments(target: TargetRef): readonly string[] {
  return target.target === 'issue' ? ['issue', target.slug] : ['series', target.series, target.leaf];
}

// A display label, never a repository path: no phase folder, no marker prefix, and a series leaf's
// `<series>/<leaf>` form resolves to nothing on disk. Pane titles, narration, and the pair-label
// lookups compare against it, so it must stay byte-stable for unchanged state. Anything that has to
// be opened wants `targetRootRepoPath` instead.
export function targetLabel(target: TargetRef): string {
  return target.target === 'issue' ? target.slug : `${target.series}/${target.leaf}`;
}

// The tab-label form of a target: create-pairs labels every tab with the bare slug (its slug
// grammar rejects slashes), and `lifecycle.ts resolve` accepts exactly that bare form while
// refusing the qualified one. Any lookup that joins a target against live tab labels compares
// this, never targetLabel's qualified display form.
export function pairTabLabel(target: TargetRef): string {
  return target.target === 'issue' ? target.slug : target.leaf;
}

// The target's issue root: the directory holding its phase folders, `pair.yaml`, and its run status.
// `lifecycle.ts pair-targets` publishes the same value as `pairRoot`; both sides derive it from the
// one `artifactRootRepoPath` call in `resolveRunStatusTarget`, so the run-status file the driver has
// already resolved names the same directory without a second filesystem read.
export function targetRootRepoPath(runStatusFilePath: string): string {
  return path.posix.dirname(runStatusFilePath);
}

export interface CommandResult {
  exitStatus: number;
  stdout: string;
  stderr: string;
}

export function normalizeNarrationReason(reason: string): string {
  const controlCharacters = new RegExp(
    `[${String.fromCharCode(0)}-${String.fromCharCode(31)}${String.fromCharCode(127)}]+`,
    'g'
  );
  return reason
    .replace(/[\r\n\t]+/g, ' ')
    .replace(controlCharacters, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function renderNarration(event: NarrationEvent): string {
  return `${NARRATION_PREFIX} ${event.kind} ${event.target} - ${normalizeNarrationReason(event.reason)}`;
}

export function emitNarration(sink: NarrationSink, event: NarrationEvent): void {
  const rendered = renderNarration(event);
  if (event.channel === 'log') sink.log(rendered);
  else sink.warn(rendered);
}

export function commandBaseName(command: string): string {
  return path.basename(command).replace(/\.exe$/i, '');
}

export function commandFailureDetail(error: CommandExecutionError): string {
  const base = commandBaseName(error.request.command);
  if (error.failureClass === 'spawn') return `could not start ${base}`;
  if (error.failureClass === 'timeout') return `timed out waiting for ${base}`;
  if (error.failureClass === 'malformed-output') return `${base} returned malformed output`;
  if (error.failureClass === 'agent-not-working')
    return `${base} delivered the prompt without observing a working agent`;
  return error.exitStatus === null
    ? `${base} exited without a status`
    : `${base} exited with status ${error.exitStatus}`;
}

export function summarizeCommandFailure(error: CommandExecutionError, context: CommandFailureNarrationContext): string {
  return `${context.subject} ${commandFailureDetail(error)}; ${context.disposition}`;
}

export function diagnosticsReferenceLabel(firstReference: string, latestReference: string): string {
  if (firstReference === 'unavailable' || latestReference === 'unavailable') return 'unavailable';
  return firstReference === latestReference ? firstReference : `${firstReference}-${latestReference}`;
}

export function renderFailureNarrationReason(
  summary: string,
  count: number,
  firstReference: string,
  latestReference: string
): string {
  const diagnostics = `diag=${diagnosticsReferenceLabel(firstReference, latestReference)}`;
  return count === 1 ? `${summary} ${diagnostics}` : `${summary} (${count} identical failures ${diagnostics})`;
}

export function diagnosticsRunDirectory(execRoot: string, workspaceId: string): string {
  return path.join(execRoot, 'issues', 'run', 'pair-orchestrator', encodeSessionRegistrySegment(workspaceId));
}

export function diagnosticsRunFileName(runId: string): string {
  return `${runId}.jsonl`;
}

export function diagnosticsRunIdFromNow(now: Date, pid: number): string {
  const iso = now.toISOString();
  const timestamp = iso.replace(/[-:]/g, '').replace(/\.(\d{3})Z$/, '$1Z');
  return `${timestamp}-${String(pid).padStart(10, '0')}`;
}

export function asNullableSlot(value: JsonValue, field: string): Slot | null {
  return value === null ? null : assertOneOf(asString(value, field), ['a', 'b'] as const, field);
}

export function parseCommandDiagnosticsRecord(value: JsonObject, source: string): CommandDiagnosticsRecord {
  assertExactKeys(
    value,
    [
      'reference',
      'timestamp',
      'narrationKind',
      'pair',
      'slot',
      'action',
      'argv',
      'cwd',
      'timeoutMs',
      'failureClass',
      'exitStatus',
      'stdout',
      'stderr'
    ],
    source
  );
  const exitStatusValue = required(value, 'exitStatus', source);
  return {
    reference: asString(required(value, 'reference', source), `${source}.reference`),
    timestamp: asString(required(value, 'timestamp', source), `${source}.timestamp`),
    narrationKind: assertOneOf(
      asString(required(value, 'narrationKind', source), `${source}.narrationKind`),
      ['driver', 'dispatch', 'settle', 'retry', 'bench', 'resume', 'gate', 'state', 'telemetry'] as const,
      `${source}.narrationKind`
    ),
    pair: asString(required(value, 'pair', source), `${source}.pair`),
    slot: asNullableSlot(required(value, 'slot', source), `${source}.slot`),
    action: asString(required(value, 'action', source), `${source}.action`),
    argv: asArray(required(value, 'argv', source), `${source}.argv`).map((entry, index) =>
      asString(entry, `${source}.argv[${index}]`)
    ),
    cwd: asString(required(value, 'cwd', source), `${source}.cwd`),
    timeoutMs: asNumber(required(value, 'timeoutMs', source), `${source}.timeoutMs`),
    failureClass: assertOneOf(
      asString(required(value, 'failureClass', source), `${source}.failureClass`),
      ['spawn', 'timeout', 'nonzero-exit', 'malformed-output', 'agent-not-working'] as const,
      `${source}.failureClass`
    ),
    exitStatus: exitStatusValue === null ? null : asNumber(exitStatusValue, `${source}.exitStatus`),
    stdout: asString(required(value, 'stdout', source), `${source}.stdout`),
    stderr: asString(required(value, 'stderr', source), `${source}.stderr`)
  };
}

export function parsePairInvariantDiagnosticsRecord(value: JsonObject, source: string): PairInvariantDiagnosticsRecord {
  assertExactKeys(
    value,
    [
      'reference',
      'kind',
      'timestamp',
      'narrationKind',
      'pair',
      'tabId',
      'target',
      'boundary',
      'errorName',
      'errorMessage',
      'errorStack'
    ],
    source
  );
  const errorStackValue = required(value, 'errorStack', source);
  return {
    reference: asString(required(value, 'reference', source), `${source}.reference`),
    kind: assertOneOf(
      asString(required(value, 'kind', source), `${source}.kind`),
      ['pair-invariant'] as const,
      `${source}.kind`
    ),
    timestamp: asString(required(value, 'timestamp', source), `${source}.timestamp`),
    narrationKind: assertOneOf(
      asString(required(value, 'narrationKind', source), `${source}.narrationKind`),
      ['bench'] as const,
      `${source}.narrationKind`
    ),
    pair: asString(required(value, 'pair', source), `${source}.pair`),
    tabId: asString(required(value, 'tabId', source), `${source}.tabId`),
    target: asString(required(value, 'target', source), `${source}.target`),
    boundary: assertOneOf(
      asString(required(value, 'boundary', source), `${source}.boundary`),
      [
        'runDeclaredPairIteration',
        'runAutomaticAdoption',
        'schedulePairReconciliations',
        'runWatchHostWithConnector'
      ] as const,
      `${source}.boundary`
    ),
    errorName: asString(required(value, 'errorName', source), `${source}.errorName`),
    errorMessage: asString(required(value, 'errorMessage', source), `${source}.errorMessage`),
    errorStack: errorStackValue === null ? null : asString(errorStackValue, `${source}.errorStack`)
  };
}

export function parseBenchCoverageDiagnosticsRecord(
  value: JsonObject,
  source: string,
  kind: 'bench' | 'resume'
): BenchCoverageDiagnosticsRecord {
  assertExactKeys(
    value,
    ['reference', 'kind', 'timestamp', 'pair', 'tabId', 'target', 'benchStateKeyFingerprint', 'resumePolicy'],
    source
  );
  return {
    reference: asString(required(value, 'reference', source), `${source}.reference`),
    kind,
    timestamp: asString(required(value, 'timestamp', source), `${source}.timestamp`),
    pair: asString(required(value, 'pair', source), `${source}.pair`),
    tabId: asString(required(value, 'tabId', source), `${source}.tabId`),
    target: asString(required(value, 'target', source), `${source}.target`),
    benchStateKeyFingerprint: asString(
      required(value, 'benchStateKeyFingerprint', source),
      `${source}.benchStateKeyFingerprint`
    ),
    resumePolicy: assertOneOf(
      asString(required(value, 'resumePolicy', source), `${source}.resumePolicy`),
      BENCH_RESUME_POLICIES,
      `${source}.resumePolicy`
    )
  };
}

export function parseHandoverDiagnosticsRecord(value: JsonObject, source: string): HandoverDiagnosticsRecord {
  assertExactKeys(
    value,
    [
      'reference',
      'kind',
      'timestamp',
      'lane',
      'workspaceId',
      'paneId',
      'contenderSessionId',
      'contenderPid',
      'contenderStartedAt',
      'incumbentPid',
      'incumbentStartedAt',
      'requestAgeMs',
      'classification',
      'latestValidation'
    ],
    source
  );
  return {
    reference: asString(required(value, 'reference', source), `${source}.reference`),
    kind: assertOneOf(
      asString(required(value, 'kind', source), `${source}.kind`),
      ['handover-waiting', 'handover-acknowledged', 'handover-stalled'] as const,
      `${source}.kind`
    ),
    timestamp: asString(required(value, 'timestamp', source), `${source}.timestamp`),
    lane: assertOneOf(asString(required(value, 'lane', source), `${source}.lane`), ['pair'] as const, `${source}.lane`),
    workspaceId: asString(required(value, 'workspaceId', source), `${source}.workspaceId`),
    paneId: asString(required(value, 'paneId', source), `${source}.paneId`),
    contenderSessionId: asString(required(value, 'contenderSessionId', source), `${source}.contenderSessionId`),
    contenderPid: asNumber(required(value, 'contenderPid', source), `${source}.contenderPid`),
    contenderStartedAt: asString(required(value, 'contenderStartedAt', source), `${source}.contenderStartedAt`),
    incumbentPid: asNumber(required(value, 'incumbentPid', source), `${source}.incumbentPid`),
    incumbentStartedAt: asString(required(value, 'incumbentStartedAt', source), `${source}.incumbentStartedAt`),
    requestAgeMs: asNumber(required(value, 'requestAgeMs', source), `${source}.requestAgeMs`),
    classification: assertOneOf(
      asString(required(value, 'classification', source), `${source}.classification`),
      ['unacknowledged', 'acknowledged-draining'] as const,
      `${source}.classification`
    ),
    latestValidation: assertOneOf(
      asString(required(value, 'latestValidation', source), `${source}.latestValidation`),
      ['live-current', 'request-consumed'] as const,
      `${source}.latestValidation`
    )
  };
}

export function parseDecisionOutcomeDiagnosticsRecord(
  value: JsonObject,
  source: string
): DecisionOutcomeDiagnosticsRecord {
  const outcome = assertOneOf(
    asString(required(value, 'outcome', source), `${source}.outcome`),
    ['dispatch-started', 'suppressed'] as const,
    `${source}.outcome`
  );
  const commonKeys = [
    'reference',
    'kind',
    'timestamp',
    'pair',
    'tabId',
    'target',
    'phase',
    'nextStep',
    'exitClass',
    'outcome',
    'repeatCount'
  ] as const;
  assertExactKeys(
    value,
    outcome === 'dispatch-started'
      ? [...commonKeys, 'actionId', 'slot', 'semanticKey', 'startEvidence']
      : [...commonKeys, 'reason', 'classification', 'reducerDecisionKind'],
    source
  );
  const common = {
    reference: asString(required(value, 'reference', source), `${source}.reference`),
    kind: 'decision-outcome' as const,
    timestamp: asString(required(value, 'timestamp', source), `${source}.timestamp`),
    pair: asString(required(value, 'pair', source), `${source}.pair`),
    tabId: asString(required(value, 'tabId', source), `${source}.tabId`),
    target: asString(required(value, 'target', source), `${source}.target`),
    phase: asString(required(value, 'phase', source), `${source}.phase`),
    nextStep: assertOneOf(
      asString(required(value, 'nextStep', source), `${source}.nextStep`),
      DRIVER_RUN_STATUS_TOKENS,
      `${source}.nextStep`
    ),
    exitClass: asString(required(value, 'exitClass', source), `${source}.exitClass`),
    repeatCount: asNumber(required(value, 'repeatCount', source), `${source}.repeatCount`)
  };
  return outcome === 'dispatch-started'
    ? {
        ...common,
        outcome,
        actionId: asString(required(value, 'actionId', source), `${source}.actionId`),
        slot: assertOneOf(
          asString(required(value, 'slot', source), `${source}.slot`),
          ['a', 'b'] as const,
          `${source}.slot`
        ),
        semanticKey: asString(required(value, 'semanticKey', source), `${source}.semanticKey`),
        startEvidence: assertOneOf(
          asString(required(value, 'startEvidence', source), `${source}.startEvidence`),
          ['observed-start', 'durable-progress'] as const,
          `${source}.startEvidence`
        )
      }
    : {
        ...common,
        outcome,
        reason: asString(required(value, 'reason', source), `${source}.reason`),
        classification: asString(required(value, 'classification', source), `${source}.classification`),
        ...(optional(value, 'reducerDecisionKind') === undefined
          ? {}
          : {
              reducerDecisionKind: asString(
                required(value, 'reducerDecisionKind', source),
                `${source}.reducerDecisionKind`
              )
            })
      };
}

export function parseDiagnosticsRecord(raw: string, source: string): DiagnosticsRecord {
  const value = asObject(parseJson(raw, source), source);
  const kind = optional(value, 'kind');
  if (kind === undefined) return parseCommandDiagnosticsRecord(value, source);
  const parsedKind = assertOneOf(
    asString(kind, `${source}.kind`),
    [
      'pair-invariant',
      'bench',
      'resume',
      'handover-waiting',
      'handover-acknowledged',
      'handover-stalled',
      'decision-outcome',
      'pass-boundary'
    ] as const,
    `${source}.kind`
  );
  if (parsedKind === 'pair-invariant') return parsePairInvariantDiagnosticsRecord(value, source);
  if (parsedKind === 'decision-outcome') return parseDecisionOutcomeDiagnosticsRecord(value, source);
  if (parsedKind === 'pass-boundary') return parsePassBoundaryDiagnosticsRecord(value, source);
  return parsedKind === 'bench' || parsedKind === 'resume'
    ? parseBenchCoverageDiagnosticsRecord(value, source, parsedKind)
    : parseHandoverDiagnosticsRecord(value, source);
}

export function diagnosticsRunPidFromFilePath(filePath: string): number | null {
  const match = /-(\d{10})\.jsonl$/.exec(path.basename(filePath));
  return match === null ? null : Number.parseInt(match[1], 10);
}

export function diagnosticsRunIdFromFilePath(filePath: string): string | null {
  const base = path.basename(filePath);
  return DIAGNOSTICS_RUN_FILE_PATTERN.test(base) ? base.slice(0, -'.jsonl'.length) : null;
}

export function diagnosticsRunStartedAtMs(runId: string): number {
  const value = runId.slice(0, -11);
  return Date.parse(
    `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T${value.slice(9, 11)}:${value.slice(11, 13)}:${value.slice(13, 15)}.${value.slice(15, 18)}Z`
  );
}

export function diagnosticsRunCandidateFromFilePath(filePath: string): DiagnosticsRunCandidate | null {
  const pid = diagnosticsRunPidFromFilePath(filePath);
  const runId = diagnosticsRunIdFromFilePath(filePath);
  return pid === null || runId === null
    ? null
    : { pid, runId, filePath, startedAtMs: diagnosticsRunStartedAtMs(runId) };
}

export function selectCurrentDiagnosticsRunFile(
  pid: number,
  processStartedAt: string | undefined,
  diagnosticsPaths: readonly string[]
): CurrentDiagnosticsRunSelection {
  const diagnosticsRuns = diagnosticsPaths.flatMap((filePath) => {
    const candidate = diagnosticsRunCandidateFromFilePath(filePath);
    return candidate === null ? [] : [candidate];
  });
  const matchingRuns = diagnosticsRuns.filter((entry) => entry.pid === pid);
  if (matchingRuns.length === 0) {
    return {
      kind: 'degraded',
      reason: diagnosticsRuns.length === 0 ? 'diagnostics-run-missing' : 'diagnostics-run-pid-mismatch'
    };
  }
  const processStartedAtMs = processStartedAt === undefined ? Number.NaN : Date.parse(processStartedAt);
  if (!Number.isFinite(processStartedAtMs)) return { kind: 'degraded', reason: 'diagnostics-run-start-mismatch' };
  const currentRuns = matchingRuns.filter((entry) => entry.startedAtMs >= processStartedAtMs);
  if (currentRuns.length === 0) return { kind: 'degraded', reason: 'diagnostics-run-missing' };
  if (currentRuns.length !== 1) return { kind: 'degraded', reason: 'diagnostics-run-duplicate' };
  return {
    kind: 'matched',
    match: {
      pid,
      runId: currentRuns[0].runId,
      filePath: currentRuns[0].filePath
    }
  };
}
