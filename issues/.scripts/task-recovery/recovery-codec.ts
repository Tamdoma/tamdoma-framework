#!/usr/bin/env bun

import { BoundaryParseError } from '../lifecycle/boundary-error';
import { RUN_STATUS_TOKENS, type RunStatusToken } from '../lifecycle/lifecycle-model';
import {
  TASK_RECOVERY_FINDING_SEVERITIES,
  TASK_RECOVERY_PROTOCOL,
  TASK_RECOVERY_ROLES,
  TASK_RECOVERY_STATUSES,
  type TaskRecoveryFinding,
  type TaskRecoveryPacket
} from './recovery-model';

type JsonRecord = Record<string, unknown>;

const PACKET_KEYS: readonly string[] = [
  'protocol',
  'targetKey',
  'semanticStep',
  'role',
  'parentSessionId',
  'workerSessionId',
  'status',
  'planPath',
  'planHash',
  'diffFingerprint',
  'baseCommit',
  'headCommit',
  'changedFiles',
  'completedChecklistIds',
  'openChecklistIds',
  'verificationEntryIds',
  'findings',
  'lastCompletedAction',
  'nextExactAction',
  'updatedAt'
];

const FINDING_KEYS: readonly string[] = ['id', 'severity', 'surface', 'summary', 'smallestRemedy'];

function fail(source: string, message: string): never {
  throw new BoundaryParseError('task-recovery', source, message);
}

function asRecord(value: unknown, source: string): JsonRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(source, 'expected an object');
  return value as JsonRecord;
}

function assertExactKeys(record: JsonRecord, allowed: readonly string[], source: string): void {
  const unexpected = Object.keys(record).filter((key) => !allowed.includes(key));
  if (unexpected.length !== 0) fail(source, `unexpected fields ${JSON.stringify(unexpected.sort())}`);
}

function requiredText(record: JsonRecord, key: string, source: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) fail(`${source}.${key}`, 'expected a non-empty string');
  return value;
}

function optionalText(record: JsonRecord, key: string, source: string): string | undefined {
  return record[key] === undefined ? undefined : requiredText(record, key, source);
}

function oneOf<Value extends string>(candidate: string, allowed: readonly Value[], source: string): Value {
  const match = allowed.find((option) => option === candidate);
  if (match === undefined) fail(source, `expected one of ${allowed.join(', ')}`);
  return match;
}

function textList(record: JsonRecord, key: string, source: string): readonly string[] {
  const value = record[key];
  if (!Array.isArray(value)) fail(`${source}.${key}`, 'expected an array of strings');
  return (value as unknown[]).map((entry, index) => {
    if (typeof entry !== 'string' || entry.length === 0)
      fail(`${source}.${key}[${index}]`, 'expected a non-empty string');
    return entry;
  });
}

function parseFinding(value: unknown, source: string): TaskRecoveryFinding {
  const record = asRecord(value, source);
  assertExactKeys(record, FINDING_KEYS, source);
  const smallestRemedy = optionalText(record, 'smallestRemedy', source);
  return {
    id: requiredText(record, 'id', source),
    severity: oneOf(requiredText(record, 'severity', source), TASK_RECOVERY_FINDING_SEVERITIES, `${source}.severity`),
    surface: requiredText(record, 'surface', source),
    summary: requiredText(record, 'summary', source),
    ...(smallestRemedy === undefined ? {} : { smallestRemedy })
  };
}

function parseFindings(record: JsonRecord, source: string): readonly TaskRecoveryFinding[] {
  const value = record.findings;
  if (!Array.isArray(value)) fail(`${source}.findings`, 'expected an array of findings');
  const findings = (value as unknown[]).map((entry, index) => parseFinding(entry, `${source}.findings[${index}]`));
  const ids = findings.map((finding) => finding.id);
  if (new Set(ids).size !== ids.length) fail(`${source}.findings`, 'contains duplicate finding ids');
  return findings;
}

export function parseTaskRecoveryFindings(raw: string, source: string): readonly TaskRecoveryFinding[] {
  return parseFindings({ findings: JSON.parse(raw) as unknown }, source);
}

function parseSemanticStep(record: JsonRecord, source: string): RunStatusToken {
  return oneOf(requiredText(record, 'semanticStep', source), RUN_STATUS_TOKENS, `${source}.semanticStep`);
}

export function parseTaskRecoveryPacket(raw: string, source: string): TaskRecoveryPacket {
  const record = asRecord(JSON.parse(raw) as unknown, source);
  assertExactKeys(record, PACKET_KEYS, source);
  if (record.protocol !== TASK_RECOVERY_PROTOCOL) fail(`${source}.protocol`, `expected ${TASK_RECOVERY_PROTOCOL}`);
  const parentSessionId = optionalText(record, 'parentSessionId', source);
  const workerSessionId = optionalText(record, 'workerSessionId', source);
  const headCommit = optionalText(record, 'headCommit', source);
  return {
    protocol: TASK_RECOVERY_PROTOCOL,
    targetKey: requiredText(record, 'targetKey', source),
    semanticStep: parseSemanticStep(record, source),
    role: oneOf(requiredText(record, 'role', source), TASK_RECOVERY_ROLES, `${source}.role`),
    ...(parentSessionId === undefined ? {} : { parentSessionId }),
    ...(workerSessionId === undefined ? {} : { workerSessionId }),
    status: oneOf(requiredText(record, 'status', source), TASK_RECOVERY_STATUSES, `${source}.status`),
    planPath: requiredText(record, 'planPath', source),
    planHash: requiredText(record, 'planHash', source),
    diffFingerprint: requiredText(record, 'diffFingerprint', source),
    baseCommit: requiredText(record, 'baseCommit', source),
    ...(headCommit === undefined ? {} : { headCommit }),
    changedFiles: textList(record, 'changedFiles', source),
    completedChecklistIds: textList(record, 'completedChecklistIds', source),
    openChecklistIds: textList(record, 'openChecklistIds', source),
    verificationEntryIds: textList(record, 'verificationEntryIds', source),
    findings: parseFindings(record, source),
    lastCompletedAction: requiredText(record, 'lastCompletedAction', source),
    nextExactAction: requiredText(record, 'nextExactAction', source),
    updatedAt: requiredText(record, 'updatedAt', source)
  };
}

function findingToJson(finding: TaskRecoveryFinding): JsonRecord {
  return FINDING_KEYS.reduce<JsonRecord>((json, key) => {
    const value = finding[key as keyof TaskRecoveryFinding];
    return value === undefined ? json : { ...json, [key]: value };
  }, {});
}

// Keys emitted in declaration order so a re-render of a parsed packet is byte-identical to the file
// it came from, and a refresh that changed nothing produces no diff.
export function renderTaskRecoveryPacket(packet: TaskRecoveryPacket): string {
  const ordered = PACKET_KEYS.reduce<JsonRecord>((json, key) => {
    const value = packet[key as keyof TaskRecoveryPacket];
    if (value === undefined) return json;
    return key === 'findings'
      ? { ...json, findings: (value as readonly TaskRecoveryFinding[]).map(findingToJson) }
      : { ...json, [key]: value };
  }, {});
  return `${JSON.stringify(ordered, null, 2)}\n`;
}
