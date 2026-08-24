#!/usr/bin/env bun

import type { IssuePhase, RunStatusRecordKey, RunStatusRecords } from '../lifecycle';
import {
  RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS,
  RUN_STATUS_PROTOCOL,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_RECORD_VALUE_OPTIONS
} from '../lifecycle';
import {
  BoundaryParseError,
  asArray,
  asBoolean,
  asNumber,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  optional,
  parseJson,
  required
} from './command-boundaries';
import type { DriverRunStatusProtocol, JsonObject, JsonValue } from './driver-model';
import {
  BLOCK_RESOLUTION_ACTIONS,
  BLOCK_RESUME_STEPS,
  BLOCK_ROUTE_TARGETS,
  BLOCK_SOURCE_STEPS,
  DRIVER_RUN_STATUS_TOKENS
} from './driver-model';
import type {
  BlockEvent,
  BlockOpenedEvent,
  BlockResolvedEvent,
  BlockRoute,
  BlockRouteEnvironmentalProbe,
  NonCurrentRunStatusRead,
  ParsedBlockedLedger,
  ParsedRunStatus,
  StatusRead,
  TargetRef,
  VersionedParsedRunStatus,
  VersionedV2ParsedRunStatus,
  VersionedV3ParsedRunStatus
} from './lifecycle-boundary-model';
import { ISSUE_PHASES, parseMergeVerdicts } from './lifecycle-boundary-model';

export function parseRunStatusScalarRecords(value: JsonValue, field: string): RunStatusRecords {
  const record = asObject(value, field);
  assertExactKeys(record, Object.keys(RUN_STATUS_RECORD_VALUE_OPTIONS), field);
  return Object.fromEntries(
    Object.entries(record).map(([key, entry]) => [
      key,
      assertOneOf(
        asString(entry, `${field}.${key}`),
        RUN_STATUS_RECORD_VALUE_OPTIONS[key as RunStatusRecordKey],
        `${field}.${key}`
      )
    ])
  );
}

function parseBlockRouteEnvironmentalProbe(value: JsonValue, field: string): BlockRouteEnvironmentalProbe {
  const record = asObject(value, field);
  assertExactKeys(record, ['duration_seconds', 'cutoff_seconds'], field);
  return {
    duration_seconds: asNumber(required(record, 'duration_seconds', field), `${field}.duration_seconds`),
    cutoff_seconds: asNumber(required(record, 'cutoff_seconds', field), `${field}.cutoff_seconds`)
  };
}

export function parseBlockOpenedRoute(value: JsonValue, field: string): BlockRoute {
  const record = asObject(value, field);
  const kind = asString(required(record, 'kind', field), `${field}.kind`);
  if (kind === 'consult-round' || kind === 'plan-amendment') {
    assertExactKeys(record, ['kind', 'route_target'], field);
    return {
      kind,
      route_target: assertOneOf(
        asString(required(record, 'route_target', field), `${field}.route_target`),
        BLOCK_ROUTE_TARGETS,
        `${field}.route_target`
      )
    };
  }
  if (kind === 'operator-decision') {
    assertExactKeys(record, ['kind', 'necessity'], field);
    return { kind, necessity: asString(required(record, 'necessity', field), `${field}.necessity`) };
  }
  if (kind === 'pre-existing-quality-failure') {
    assertExactKeys(record, ['kind'], field);
    return { kind };
  }
  if (kind === 'environmental') {
    assertExactKeys(record, ['kind', 'wall', 'failing_check', 'probe'], field);
    const probe = optional(record, 'probe');
    return {
      kind,
      wall: asString(required(record, 'wall', field), `${field}.wall`),
      failing_check: asString(required(record, 'failing_check', field), `${field}.failing_check`),
      ...(probe === undefined ? {} : { probe: parseBlockRouteEnvironmentalProbe(probe, `${field}.probe`) })
    };
  }
  throw new BoundaryParseError('lifecycle', field, `unknown block route ${JSON.stringify(kind)}`);
}

export function parseBlockEvent(value: JsonValue, field: string): BlockEvent {
  const record = asObject(value, field);
  const event = asString(required(record, 'event', field), `${field}.event`);
  if (event === 'opened') {
    assertExactKeys(
      record,
      ['event', 'block_id', 'source_step', 'slot', 'recorded_at', 'blocking_clause', 'evidence', 'route'],
      field
    );
    return {
      event,
      block_id: asString(required(record, 'block_id', field), `${field}.block_id`),
      source_step: assertOneOf(
        asString(required(record, 'source_step', field), `${field}.source_step`),
        BLOCK_SOURCE_STEPS,
        `${field}.source_step`
      ),
      slot: assertOneOf(
        asString(required(record, 'slot', field), `${field}.slot`),
        ['a', 'b'] as const,
        `${field}.slot`
      ),
      recorded_at: asString(required(record, 'recorded_at', field), `${field}.recorded_at`),
      blocking_clause: asString(required(record, 'blocking_clause', field), `${field}.blocking_clause`),
      evidence: asString(required(record, 'evidence', field), `${field}.evidence`),
      route: parseBlockOpenedRoute(required(record, 'route', field), `${field}.route`)
    };
  }
  if (event === 'resolved') {
    assertExactKeys(record, ['event', 'block_id', 'slot', 'recorded_at', 'resolution_action', 'resume_step'], field);
    return {
      event,
      block_id: asString(required(record, 'block_id', field), `${field}.block_id`),
      slot: assertOneOf(
        asString(required(record, 'slot', field), `${field}.slot`),
        ['a', 'b'] as const,
        `${field}.slot`
      ),
      recorded_at: asString(required(record, 'recorded_at', field), `${field}.recorded_at`),
      resolution_action: assertOneOf(
        asString(required(record, 'resolution_action', field), `${field}.resolution_action`),
        BLOCK_RESOLUTION_ACTIONS,
        `${field}.resolution_action`
      ),
      resume_step: assertOneOf(
        asString(required(record, 'resume_step', field), `${field}.resume_step`),
        BLOCK_RESUME_STEPS,
        `${field}.resume_step`
      )
    };
  }
  throw new BoundaryParseError('lifecycle', field, `unknown block event ${JSON.stringify(event)}`);
}

export function parseBlockedLedger(value: JsonValue, field: string): ParsedBlockedLedger {
  const record = asObject(value, field);
  assertExactKeys(record, ['events'], field);
  const events = asArray(required(record, 'events', field), `${field}.events`).map((entry, index) =>
    parseBlockEvent(entry, `${field}.events[${index}]`)
  );
  const openedIndices = new Map<string, number>();
  const unresolvedEntries: (BlockOpenedEvent | null)[] = [];
  const resolutions = new Map<string, BlockResolvedEvent>();
  for (const event of events) {
    if (event.event === 'opened') {
      openedIndices.set(event.block_id, unresolvedEntries.length);
      unresolvedEntries.push(event);
      continue;
    }
    resolutions.set(event.block_id, event);
    const openedIndex = openedIndices.get(event.block_id);
    if (openedIndex !== undefined) unresolvedEntries[openedIndex] = null;
  }
  return {
    events,
    unresolved: unresolvedEntries.filter((entry): entry is BlockOpenedEvent => entry !== null),
    resolutions
  };
}

export function parseRunStatusRecords(value: JsonValue, field: string): Pick<VersionedV2ParsedRunStatus, 'records'> {
  return { records: parseRunStatusScalarRecords(value, field) };
}

export function parseBlockedRunStatusRecords(
  value: JsonValue,
  field: string
): Pick<VersionedV3ParsedRunStatus, 'blocked' | 'records'> {
  const record = asObject(value, field);
  assertExactKeys(record, [...Object.keys(RUN_STATUS_RECORD_VALUE_OPTIONS), 'blocked'], field);
  const scalarRecord = Object.fromEntries(Object.entries(record).filter(([key]) => key !== 'blocked'));
  return {
    records: parseRunStatusScalarRecords(scalarRecord, field),
    blocked: parseBlockedLedger(required(record, 'blocked', field), `${field}.blocked`)
  };
}

// v3 always carries the ledger and v2 never can; v4 and v5 carry it only when the target actually
// blocked, so for those two the records themselves decide which shape the status parses into.
function recordsCarryBlockedLedger(records: JsonValue): boolean {
  return typeof records === 'object' && records !== null && !Array.isArray(records) && 'blocked' in records;
}

export function parseStatusReadCommon(
  record: JsonObject,
  source: string
): { slug: string; phase: IssuePhase; runStatusFilePath: string } {
  return {
    slug: asString(required(record, 'slug', source), `${source}.slug`),
    phase: assertOneOf(asString(required(record, 'phase', source), `${source}.phase`), ISSUE_PHASES, `${source}.phase`),
    runStatusFilePath: asString(required(record, 'runStatusFilePath', source), `${source}.runStatusFilePath`)
  };
}

export function parseCurrentStatusRead(record: JsonObject, source: string): StatusRead {
  assertExactKeys(record, ['slug', 'phase', 'runStatusFilePath', 'statusState', 'status', 'terminalSentence'], source);
  const common = {
    ...parseStatusReadCommon(record, source),
    statusState: asString(required(record, 'statusState', source), `${source}.statusState`)
  };
  if (common.statusState === 'absent') {
    if (required(record, 'status', source) !== null || required(record, 'terminalSentence', source) !== null) {
      throw new BoundaryParseError('lifecycle', source, 'absent status must carry null status and terminalSentence');
    }
    return { ...common, statusState: 'absent', status: null, terminalSentence: null };
  }
  if (common.statusState !== 'present')
    throw new BoundaryParseError('lifecycle', source, `unknown statusState ${common.statusState}`);
  const statusRecord = asObject(required(record, 'status', source), `${source}.status`);
  assertExactKeys(statusRecord, ['next_step', 'protocol', 'records', 'merge_verdicts'], `${source}.status`);
  const nextStep = assertOneOf(
    asString(required(statusRecord, 'next_step', `${source}.status`), `${source}.status.next_step`),
    DRIVER_RUN_STATUS_TOKENS,
    `${source}.status.next_step`
  );
  const mergeVerdicts = optional(statusRecord, 'merge_verdicts');
  const commonStatus = {
    next_step: nextStep,
    ...(mergeVerdicts === undefined
      ? {}
      : { merge_verdicts: parseMergeVerdicts(mergeVerdicts, `${source}.status.merge_verdicts`) })
  };
  const protocol = optional(statusRecord, 'protocol');
  const records = optional(statusRecord, 'records');
  if (protocol === undefined || records === undefined) {
    throw new BoundaryParseError(
      'lifecycle',
      `${source}.status`,
      'protocol and records must be present for current status'
    );
  }
  return {
    ...common,
    statusState: 'present',
    status: parseVersionedStatusRecord(protocol, records, commonStatus, `${source}.status`),
    terminalSentence: asString(required(record, 'terminalSentence', source), `${source}.terminalSentence`)
  };
}

function parseVersionedStatusRecord(
  ...[protocol, records, commonStatus, source]: [
    JsonValue,
    JsonValue,
    Pick<ParsedRunStatus, 'next_step' | 'merge_verdicts'>,
    string
  ]
): ParsedRunStatus {
  // The lifecycle CLI is the currency gatekeeper: a status it prints as present is supported, so
  // this consumer accepts any completion-records version rather than re-pinning a copy of the CLI's
  // list that goes stale on every protocol bump. Genuinely future protocols never reach here — the
  // CLI reports them as non-current `unsupported-future` reads.
  const protocolString = asString(protocol, `${source}.protocol`);
  const versionMatch = /^completion-records\/v(\d+)$/.exec(protocolString);
  if (versionMatch === null || Number(versionMatch[1]) < 2) {
    throw new BoundaryParseError(
      'lifecycle',
      `${source}.protocol`,
      `expected ${RUN_STATUS_PROTOCOL} or a later completion-records version, got ${JSON.stringify(protocolString)}`
    );
  }
  const observedProtocol = protocolString as DriverRunStatusProtocol;
  if (observedProtocol === RUN_STATUS_PROTOCOL) {
    return {
      kind: 'versioned-v2',
      protocol: observedProtocol,
      ...parseRunStatusRecords(records, `${source}.records`),
      ...commonStatus
    };
  }
  return observedProtocol === RUN_STATUS_PROTOCOL_V3 || recordsCarryBlockedLedger(records)
    ? {
        kind: 'versioned-v3',
        protocol: observedProtocol,
        ...parseBlockedRunStatusRecords(records, `${source}.records`),
        ...commonStatus
      }
    : {
        kind: 'versioned-v2',
        protocol: observedProtocol,
        ...parseRunStatusRecords(records, `${source}.records`),
        ...commonStatus
      };
}

export interface LifecycleDiagnosticBase {
  runStatusFilePath: string;
  stateFilePath: string;
  phase: IssuePhase;
}

export interface LifecycleMalformedDiagnostic extends LifecycleDiagnosticBase {
  field: string;
  message: string;
  observed?: JsonValue;
  allowed?: readonly string[];
}

export function parseNonCurrentStatusRead(record: JsonObject, source: string): NonCurrentRunStatusRead {
  const verdict = assertOneOf(
    asString(required(record, 'verdict', source), `${source}.verdict`),
    ['legacy', 'unsupported-future', 'malformed'] as const,
    `${source}.verdict`
  );
  assertExactKeys(
    record,
    [
      'slug',
      'phase',
      'runStatusFilePath',
      'verdict',
      'drivable',
      'remedy',
      'diagnostic',
      ...(verdict === 'malformed' ? [] : ['status'])
    ],
    source
  );
  if (asBoolean(required(record, 'drivable', source), `${source}.drivable`)) {
    throw new BoundaryParseError('lifecycle', source, 'non-current status must not be drivable');
  }
  return {
    ...parseStatusReadCommon(record, source),
    verdict,
    drivable: false,
    remedy: asObject(required(record, 'remedy', source), `${source}.remedy`),
    diagnostic: asObject(required(record, 'diagnostic', source), `${source}.diagnostic`),
    ...(verdict === 'malformed' ? {} : { status: required(record, 'status', source) })
  };
}

export function parseLifecycleStatusJson(raw: string, source = 'lifecycle status-read'): StatusRead {
  const record = asObject(parseJson(raw, source), source);
  return optional(record, 'statusState') === undefined
    ? parseNonCurrentStatusRead(record, source)
    : parseCurrentStatusRead(record, source);
}

export type PresentStatusRead = Extract<StatusRead, { statusState: 'present' }>;

export type PresentVersionedStatusRead = Omit<PresentStatusRead, 'status'> & { status: VersionedParsedRunStatus };

export function isNonCurrentStatusRead(statusRead: StatusRead): statusRead is NonCurrentRunStatusRead {
  return !('statusState' in statusRead);
}

export function nonCurrentStatusMessage(statusRead: NonCurrentRunStatusRead): string {
  return `Run status is ${statusRead.verdict}: ${JSON.stringify({
    runStatusFilePath: statusRead.runStatusFilePath,
    remedy: statusRead.remedy,
    diagnostic: statusRead.diagnostic,
    status: statusRead.status
  })}`;
}

export function malformedDiagnostic(statusRead: NonCurrentRunStatusRead): LifecycleMalformedDiagnostic {
  const field = 'lifecycle status-read.diagnostic';
  const diagnostic = statusRead.diagnostic;
  assertExactKeys(
    diagnostic,
    ['runStatusFilePath', 'stateFilePath', 'phase', 'field', 'message', 'observed', 'allowed'],
    field
  );
  return {
    runStatusFilePath: asString(required(diagnostic, 'runStatusFilePath', field), `${field}.runStatusFilePath`),
    stateFilePath: asString(required(diagnostic, 'stateFilePath', field), `${field}.stateFilePath`),
    phase: assertOneOf(
      asString(required(diagnostic, 'phase', field), `${field}.phase`),
      ISSUE_PHASES,
      `${field}.phase`
    ),
    field: asString(required(diagnostic, 'field', field), `${field}.field`),
    message: asString(required(diagnostic, 'message', field), `${field}.message`),
    ...(optional(diagnostic, 'observed') === undefined ? {} : { observed: required(diagnostic, 'observed', field) }),
    ...(optional(diagnostic, 'allowed') === undefined
      ? {}
      : {
          allowed: asArray(required(diagnostic, 'allowed', field), `${field}.allowed`).map((entry, index) =>
            asString(entry, `${field}.allowed[${index}]`)
          )
        })
  };
}

export function truncateCodePoints(value: string, limit: number): string {
  const codePoints = Array.from(value);
  return codePoints.length <= limit ? value : `${codePoints.slice(0, limit - 1).join('')}…`;
}

export function malformedBlockIdentity(diagnostic: LifecycleMalformedDiagnostic): string {
  if (
    diagnostic.field.endsWith('.block_id') &&
    typeof diagnostic.observed === 'string' &&
    diagnostic.observed.length > 0
  ) {
    return diagnostic.observed;
  }
  return 'malformed-block';
}

export function malformedStatusMessage(diagnostic: LifecycleMalformedDiagnostic): string {
  return truncateCodePoints(`${diagnostic.field}: ${diagnostic.message}`, BLOCK_NOTIFICATION_MAX_CODEPOINTS);
}

export function targetKey(target: TargetRef): string {
  return target.target === 'issue' ? `issue:${target.slug}` : `series:${target.series}:${target.leaf}`;
}
