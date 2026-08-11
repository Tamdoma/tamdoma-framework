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
import { ACTION_TELEMETRY_OPTIONAL_COUNTS, ACTION_TELEMETRY_PROTOCOL } from './action-telemetry-model';

const ANOMALY_KINDS: readonly ActionAnomalyKind[] = [
  'repeated-full-read',
  'duplicate-child-identity',
  'unexplained-context-growth'
];

const RECORD_KEYS: readonly string[] = [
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
  'modelClass',
  'modelClassSource',
  'resolvedModel',
  'anomalies',
  ...ACTION_TELEMETRY_OPTIONAL_COUNTS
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

function optionalCounts(record: JsonObject, field: string): { [Key in ActionTelemetryOptionalCount]?: number } {
  return ACTION_TELEMETRY_OPTIONAL_COUNTS.reduce<{ [Key in ActionTelemetryOptionalCount]?: number }>((counts, key) => {
    const value = optionalCount(record, key, field);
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

export function parseActionTelemetryRecord(raw: string, source: string): ActionTelemetryRecord {
  const record = asObject(parseJson(raw, source), source);
  assertExactKeys(record, RECORD_KEYS, source);
  const protocol = asString(required(record, 'protocol', source), `${source}.protocol`);
  if (protocol !== ACTION_TELEMETRY_PROTOCOL)
    throw new BoundaryParseError('JSON', `${source}.protocol`, `expected ${ACTION_TELEMETRY_PROTOCOL}`);
  const anomalies = optional(record, 'anomalies');
  const shadowClearReason = optionalString(record, 'shadowClearReason', source);
  const parentSessionId = optionalString(record, 'parentSessionId', source);
  const diffFingerprint = optionalString(record, 'diffFingerprint', source);
  const modelClass = optionalString(record, 'modelClass', source);
  const modelClassSource = optionalString(record, 'modelClassSource', source);
  const resolvedModel = optionalString(record, 'resolvedModel', source);
  return {
    protocol: ACTION_TELEMETRY_PROTOCOL,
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
    ...(shadowClearReason === undefined ? {} : { shadowClearReason }),
    ...(parentSessionId === undefined ? {} : { parentSessionId }),
    ...optionalCounts(record, source),
    ...(diffFingerprint === undefined ? {} : { diffFingerprint }),
    ...(modelClass === undefined ? {} : { modelClass }),
    ...(modelClassSource === undefined ? {} : { modelClassSource }),
    ...(resolvedModel === undefined ? {} : { resolvedModel }),
    ...(anomalies === undefined
      ? {}
      : {
          anomalies: asArray(anomalies, `${source}.anomalies`).map((entry, index) =>
            parseActionAnomaly(entry, `${source}.anomalies[${index}]`)
          )
        })
  };
}

// One record per line, keys emitted in a fixed order so a re-render of a parsed record is
// byte-identical to the line it came from.
export function renderActionTelemetryRecord(record: ActionTelemetryRecord): string {
  const ordered = RECORD_KEYS.flatMap((key): readonly (readonly [string, JsonValue])[] => {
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
