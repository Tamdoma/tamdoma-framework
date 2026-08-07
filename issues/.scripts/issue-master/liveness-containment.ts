import type { JsonObject, JsonValue, TargetObservation } from './liveness-model';
import { BoundaryParseError } from './liveness-model';
import { asArray, asObject, asString, assertExactKeys, assertOneOf, required } from './liveness-policy';

export const ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY = 'issue_master_containment';
export const ISSUE_MASTER_CONTAINMENT_PROTOCOL = 'issue-master-containment/v1';

interface ContainmentRecordBase {
  target_key: string;
  target_path: string;
  diagnostic: JsonObject;
}

export type ContainmentRecord =
  | (ContainmentRecordBase & {
      kind: 'run-status';
      reason: 'degraded:status-legacy' | 'degraded:status-malformed' | 'degraded:status-unsupported-future';
      verdict: 'legacy' | 'malformed' | 'unsupported-future';
      remedy: JsonObject;
    })
  | (ContainmentRecordBase & { kind: 'artifact-read'; reason: 'degraded:artifact-unreadable' })
  | (ContainmentRecordBase & { kind: 'pair-file-parse'; reason: 'degraded:pair-file-unparseable' });

export interface IssueMasterContainmentState {
  protocol: typeof ISSUE_MASTER_CONTAINMENT_PROTOCOL;
  records: readonly ContainmentRecord[];
}

export function emptyIssueMasterContainmentState(): IssueMasterContainmentState {
  return { protocol: ISSUE_MASTER_CONTAINMENT_PROTOCOL, records: [] };
}

function parseCommon(record: JsonObject, field: string): ContainmentRecordBase {
  return {
    target_key: asString(required(record, 'target_key', field), `${field}.target_key`),
    target_path: asString(required(record, 'target_path', field), `${field}.target_path`),
    diagnostic: asObject(required(record, 'diagnostic', field), `${field}.diagnostic`)
  };
}

function parseContainmentRecord(value: JsonValue, field: string): ContainmentRecord {
  const record = asObject(value, field);
  const kind = assertOneOf(
    asString(required(record, 'kind', field), `${field}.kind`),
    ['run-status', 'artifact-read', 'pair-file-parse'] as const,
    `${field}.kind`
  );
  if (kind === 'run-status') {
    assertExactKeys(record, ['target_key', 'target_path', 'kind', 'reason', 'diagnostic', 'verdict', 'remedy'], field);
    const verdict = assertOneOf(
      asString(required(record, 'verdict', field), `${field}.verdict`),
      ['legacy', 'malformed', 'unsupported-future'] as const,
      `${field}.verdict`
    );
    const reason = `degraded:status-${verdict}` as const;
    assertOneOf(asString(required(record, 'reason', field), `${field}.reason`), [reason], `${field}.reason`);
    return {
      ...parseCommon(record, field),
      kind,
      reason,
      verdict,
      remedy: asObject(required(record, 'remedy', field), `${field}.remedy`)
    };
  }
  assertExactKeys(record, ['target_key', 'target_path', 'kind', 'reason', 'diagnostic'], field);
  const reason = asString(required(record, 'reason', field), `${field}.reason`);
  if (kind === 'artifact-read') {
    assertOneOf(reason, ['degraded:artifact-unreadable'] as const, `${field}.reason`);
    const common = parseCommon(record, field);
    assertExactKeys(common.diagnostic, ['path', 'code', 'message'], `${field}.diagnostic`);
    asString(required(common.diagnostic, 'path', `${field}.diagnostic`), `${field}.diagnostic.path`);
    assertOneOf(
      asString(required(common.diagnostic, 'code', `${field}.diagnostic`), `${field}.diagnostic.code`),
      ['EACCES', 'ENOENT', 'EPERM'] as const,
      `${field}.diagnostic.code`
    );
    asString(required(common.diagnostic, 'message', `${field}.diagnostic`), `${field}.diagnostic.message`);
    return { ...common, kind, reason: 'degraded:artifact-unreadable' };
  }
  assertOneOf(reason, ['degraded:pair-file-unparseable'] as const, `${field}.reason`);
  const common = parseCommon(record, field);
  assertExactKeys(common.diagnostic, ['path', 'message'], `${field}.diagnostic`);
  asString(required(common.diagnostic, 'path', `${field}.diagnostic`), `${field}.diagnostic.path`);
  asString(required(common.diagnostic, 'message', `${field}.diagnostic`), `${field}.diagnostic.message`);
  return { ...common, kind, reason: 'degraded:pair-file-unparseable' };
}

export function parseIssueMasterContainmentState(
  extensions: Readonly<Record<string, JsonValue>>
): IssueMasterContainmentState {
  const raw = extensions[ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY];
  if (raw === undefined) return emptyIssueMasterContainmentState();
  const field = ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'records'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_CONTAINMENT_PROTOCOL) {
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_CONTAINMENT_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  }
  return {
    protocol: ISSUE_MASTER_CONTAINMENT_PROTOCOL,
    records: asArray(required(record, 'records', field), `${field}.records`)
      .map((entry, index) => parseContainmentRecord(entry, `${field}.records[${index}]`))
      .sort((left, right) => left.target_key.localeCompare(right.target_key))
  };
}

function containmentRecord(target: TargetObservation): ContainmentRecord | null {
  const containment = target.containment;
  if (containment === null) return null;
  const common = { target_key: target.targetKey, target_path: target.targetPath };
  if (containment.kind === 'run-status') {
    return {
      ...common,
      kind: containment.kind,
      reason: `degraded:status-${containment.verdict}`,
      verdict: containment.verdict,
      remedy: containment.remedy,
      diagnostic: containment.diagnostic
    };
  }
  if (containment.kind === 'artifact-read') {
    return {
      ...common,
      kind: containment.kind,
      reason: 'degraded:artifact-unreadable',
      diagnostic: { path: containment.path, code: containment.code, message: containment.message }
    };
  }
  return {
    ...common,
    kind: containment.kind,
    reason: 'degraded:pair-file-unparseable',
    diagnostic: { path: containment.path, message: containment.message }
  };
}

export function issueMasterContainmentState(targets: readonly TargetObservation[]): IssueMasterContainmentState {
  return {
    protocol: ISSUE_MASTER_CONTAINMENT_PROTOCOL,
    records: targets
      .flatMap((target) => {
        const record = containmentRecord(target);
        return record === null ? [] : [record];
      })
      .sort((left, right) => left.target_key.localeCompare(right.target_key))
  };
}

export function writeIssueMasterContainmentState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: IssueMasterContainmentState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY]: {
      protocol: state.protocol,
      records: state.records.map((record) => ({ ...record }))
    }
  };
}
