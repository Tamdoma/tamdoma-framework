#!/usr/bin/env bun

import {
  BoundaryParseError,
  asArray,
  asNumber,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  optional,
  parseJson,
  required
} from './command-boundaries';
import type { JsonObject, JsonValue } from './driver-model';
import type {
  ActionAnomaly,
  ActionAnomalyKind,
  ActionTelemetryOptionalCount,
  ActionTelemetryRecord
} from './action-telemetry-model';
import { ACTION_TELEMETRY_PROTOCOL, ACTION_TELEMETRY_PROTOCOL_V1 } from './action-telemetry-model';

const ANOMALY_KINDS: readonly ActionAnomalyKind[] = [
  'repeated-full-read',
  'duplicate-child-identity',
  'unexplained-context-growth'
];

const LEGACY_MODEL_ROLES: Readonly<Record<string, string>> = {
  mechanical: 'implementer',
  standard: 'consultant',
  critical: 'judge'
};

const COMMON_RECORD_KEYS: readonly string[] = [
  'protocol',
  'targetKey',
  'actionId',
  'semanticKey',
  'slot',
  'runtime',
  'startedAt',
  'completedAt',
  'outcome',
  'outcomeReason',
  'retryCount',
  'clearCount',
  'shadowClearReason',
  'parentSessionId',
  'diffFingerprint',
  'modelCalls',
  'toolCalls',
  'childSpawnCount',
  'childFailureCount',
  'compactionCount',
  'modelClass',
  'modelClassSource',
  'resolvedModel',
  'anomalies'
];

const V1_RECORD_KEYS: readonly string[] = [...COMMON_RECORD_KEYS, 'contextTokens', 'outputTokens'];
const V2_RECORD_KEYS: readonly string[] = [
  ...COMMON_RECORD_KEYS,
  'contextTokenCount',
  'outputTokens',
  'boundModel',
  'effort',
  'dispatchContextTokens',
  'classifyVerdict',
  'classifySource',
  'anomalies'
];

function asCount(value: JsonValue, field: string): number {
  const count = asNumber(value, field);
  if (Number.isInteger(count) && count >= 0) return count;
  throw new BoundaryParseError('JSON', field, 'expected a non-negative integer');
}

function optionalCount(record: JsonObject, key: string, field: string): number | undefined {
  const value = optional(record, key);
  return value === undefined ? undefined : asCount(value, `${field}.${key}`);
}

function optionalString(record: JsonObject, key: string, field: string): string | undefined {
  const value = optional(record, key);
  return value === undefined ? undefined : asString(value, `${field}.${key}`);
}

function canonicalModelRole(value: string | undefined): string | undefined {
  return value === undefined ? undefined : (LEGACY_MODEL_ROLES[value] ?? value);
}

function optionalCounts(
  record: JsonObject,
  field: string,
  protocol: typeof ACTION_TELEMETRY_PROTOCOL | typeof ACTION_TELEMETRY_PROTOCOL_V1
): { [Key in ActionTelemetryOptionalCount]?: number } {
  const keys: readonly [string, ActionTelemetryOptionalCount][] = [
    ['modelCalls', 'modelCalls'],
    ['toolCalls', 'toolCalls'],
    ['childSpawnCount', 'childSpawnCount'],
    ['childFailureCount', 'childFailureCount'],
    ['compactionCount', 'compactionCount'],
    protocol === ACTION_TELEMETRY_PROTOCOL_V1
      ? ['contextTokens', 'contextTokenCount']
      : ['contextTokenCount', 'contextTokenCount'],
    ['outputTokens', 'outputTokens']
  ];
  return keys.reduce<{ [Key in ActionTelemetryOptionalCount]?: number }>((counts, [wireKey, key]) => {
    const value = optionalCount(record, wireKey, field);
    return value === undefined ? counts : { ...counts, [key]: value };
  }, {});
}

function parseActionAnomaly(value: JsonValue, field: string): ActionAnomaly {
  const record = asObject(value, field);
  assertExactKeys(record, ['kind', 'detail', 'count'], field);
  return {
    kind: assertOneOf(asString(required(record, 'kind', field), `${field}.kind`), ANOMALY_KINDS, `${field}.kind`),
    detail: asString(required(record, 'detail', field), `${field}.detail`),
    count: asCount(required(record, 'count', field), `${field}.count`)
  };
}

function optionalAnomalies(record: JsonObject, source: string): Partial<Pick<ActionTelemetryRecord, 'anomalies'>> {
  const value = optional(record, 'anomalies');
  return value === undefined
    ? {}
    : {
        anomalies: asArray(value, `${source}.anomalies`).map((entry, index) =>
          parseActionAnomaly(entry, `${source}.anomalies[${index}]`)
        )
      };
}

// The classify verdict and its provenance travel together: a verdict with no source cannot be told
// apart from a dispatched one, which is the whole distinction the pair exists to record.
function optionalClassification(
  record: JsonObject,
  source: string
): Partial<Pick<ActionTelemetryRecord, 'classifyVerdict' | 'classifySource'>> {
  const classifyVerdict = optionalString(record, 'classifyVerdict', source);
  const classifySource = optionalString(record, 'classifySource', source);
  return {
    ...(classifyVerdict === undefined ? {} : { classifyVerdict }),
    ...(classifySource === undefined ? {} : { classifySource })
  };
}

function optionalTelemetryFields(
  record: JsonObject,
  source: string,
  protocol: typeof ACTION_TELEMETRY_PROTOCOL | typeof ACTION_TELEMETRY_PROTOCOL_V1
): Partial<
  Pick<
    ActionTelemetryRecord,
    | 'shadowClearReason'
    | 'parentSessionId'
    | 'diffFingerprint'
    | 'modelClass'
    | 'modelClassSource'
    | 'resolvedModel'
    | 'boundModel'
    | 'effort'
    | 'dispatchContextTokens'
    | 'classifyVerdict'
    | 'classifySource'
    | 'anomalies'
  >
> {
  const shadowClearReason = optionalString(record, 'shadowClearReason', source);
  const parentSessionId = optionalString(record, 'parentSessionId', source);
  const diffFingerprint = optionalString(record, 'diffFingerprint', source);
  const modelClass = canonicalModelRole(optionalString(record, 'modelClass', source));
  const modelClassSource = optionalString(record, 'modelClassSource', source);
  const resolvedModel = optionalString(record, 'resolvedModel', source);
  const boundModel = optionalString(record, 'boundModel', source);
  const effort = optionalString(record, 'effort', source);
  const dispatchContextTokens = optionalCount(record, 'dispatchContextTokens', source);
  return {
    ...optionalClassification(record, source),
    ...(shadowClearReason === undefined ? {} : { shadowClearReason }),
    ...(parentSessionId === undefined ? {} : { parentSessionId }),
    ...optionalCounts(record, source, protocol),
    ...(diffFingerprint === undefined ? {} : { diffFingerprint }),
    ...(modelClass === undefined ? {} : { modelClass }),
    ...(modelClassSource === undefined ? {} : { modelClassSource }),
    ...(resolvedModel === undefined ? {} : { resolvedModel }),
    ...(boundModel === undefined ? {} : { boundModel }),
    ...(effort === undefined ? {} : { effort }),
    ...(dispatchContextTokens === undefined ? {} : { dispatchContextTokens }),
    ...optionalAnomalies(record, source)
  };
}

export function parseActionTelemetryRecord(raw: string, source: string): ActionTelemetryRecord {
  const record = asObject(parseJson(raw, source), source);
  const protocol = asString(required(record, 'protocol', source), `${source}.protocol`);
  if (protocol !== ACTION_TELEMETRY_PROTOCOL && protocol !== ACTION_TELEMETRY_PROTOCOL_V1)
    throw new BoundaryParseError(
      'JSON',
      `${source}.protocol`,
      `expected ${ACTION_TELEMETRY_PROTOCOL_V1} or ${ACTION_TELEMETRY_PROTOCOL}`
    );
  assertExactKeys(record, protocol === ACTION_TELEMETRY_PROTOCOL_V1 ? V1_RECORD_KEYS : V2_RECORD_KEYS, source);
  const optionalFields = optionalTelemetryFields(record, source, protocol);
  return {
    protocol,
    targetKey: asString(required(record, 'targetKey', source), `${source}.targetKey`),
    actionId: asString(required(record, 'actionId', source), `${source}.actionId`),
    semanticKey: asString(required(record, 'semanticKey', source), `${source}.semanticKey`),
    slot: assertOneOf(
      asString(required(record, 'slot', source), `${source}.slot`),
      ['a', 'b'] as const,
      `${source}.slot`
    ),
    runtime: asString(required(record, 'runtime', source), `${source}.runtime`),
    startedAt: asString(required(record, 'startedAt', source), `${source}.startedAt`),
    completedAt: asString(required(record, 'completedAt', source), `${source}.completedAt`),
    outcome: assertOneOf(
      asString(required(record, 'outcome', source), `${source}.outcome`),
      ['success', 'stop'] as const,
      `${source}.outcome`
    ),
    outcomeReason: asString(required(record, 'outcomeReason', source), `${source}.outcomeReason`),
    retryCount: asCount(required(record, 'retryCount', source), `${source}.retryCount`),
    clearCount: asCount(required(record, 'clearCount', source), `${source}.clearCount`),
    ...optionalFields
  };
}

// One record per line, keys emitted in a fixed order. Legacy class values are rendered in their
// canonical role spelling after the reader maps them.
export function renderActionTelemetryRecord(record: ActionTelemetryRecord): string {
  const ordered = V2_RECORD_KEYS.flatMap((key): readonly (readonly [string, JsonValue])[] => {
    const value = record[key as keyof ActionTelemetryRecord];
    if (value === undefined) return [];
    return key === 'anomalies'
      ? [[key, (value as readonly ActionAnomaly[]).map((anomaly) => ({ ...anomaly }))]]
      : [[key, value as JsonValue]];
  });
  return `${JSON.stringify(Object.fromEntries(ordered))}\n`;
}

export function parseActionTelemetryLines(raw: string, source: string): readonly ActionTelemetryRecord[] {
  return raw
    .split(/\r?\n/)
    .map((line, index) => ({ line, source: `${source}:${index + 1}` }))
    .filter((entry) => entry.line.trim().length > 0)
    .map((entry) => parseActionTelemetryRecord(entry.line, entry.source));
}
