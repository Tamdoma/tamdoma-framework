#!/usr/bin/env bun

import { BoundaryParseError } from '../lifecycle/boundary-error';
import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import type {
  VerificationEntry,
  VerificationLedger,
  VerificationQualitySelfCheck,
  VerificationTier
} from './verification-model';
import {
  ADVISORY_FINDING_ID_PATTERN,
  FULL_SUITE_RERUN_REASONS,
  VERIFICATION_FRESHNESS_STATES,
  VERIFICATION_LEDGER_PROTOCOL,
  VERIFICATION_STALE_REASONS,
  VERIFICATION_TIERS,
  assertVerificationCoverage
} from './verification-model';

type JsonRecord = Record<string, unknown>;

const LEDGER_KEYS: readonly string[] = [
  'protocol',
  'targetKey',
  'baseCommit',
  'headCommit',
  'diffFingerprint',
  'planHash',
  'payloadHash',
  'changedFiles',
  'entries',
  'qualitySelfCheck'
];

const ENTRY_KEYS: readonly string[] = [
  'id',
  'command',
  'cwd',
  'tier',
  'purpose',
  'checklistIds',
  'coveredPaths',
  'startedAt',
  'completedAt',
  'exitCode',
  'outputDigest',
  'outputPath',
  'environmentFingerprint',
  'commandDigest',
  'rerunReason',
  'freshness',
  'staleReason'
];

const SELF_CHECK_KEYS: readonly string[] = ['standardHash', 'measuredAt', 'evidencePath', 'findingIds'];

const CHANGED_FILE_KEYS: readonly string[] = ['path', 'contentHash'];

function fail(source: string, message: string): never {
  throw new BoundaryParseError('verification-ledger', source, message);
}

function objectAt(value: unknown, source: string, allowed: readonly string[]): JsonRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(source, 'expected an object');
  const record = value as JsonRecord;
  const unexpected = Object.keys(record)
    .filter((key) => !allowed.includes(key))
    .sort();
  if (unexpected.length !== 0) fail(source, `unexpected fields ${JSON.stringify(unexpected)}`);
  return record;
}

function text(record: JsonRecord, key: string, source: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) fail(`${source}.${key}`, 'expected a non-empty string');
  return value;
}

function optional(record: JsonRecord, key: string, source: string): string | undefined {
  return record[key] === undefined ? undefined : text(record, key, source);
}

function member<Value extends string>(candidate: string, allowed: readonly Value[], source: string): Value {
  const match = allowed.find((option) => option === candidate);
  if (match === undefined) fail(source, `expected one of ${allowed.join(', ')}`);
  return match;
}

function strings(record: JsonRecord, key: string, source: string): readonly string[] {
  const value = record[key];
  if (!Array.isArray(value)) fail(`${source}.${key}`, 'expected an array of strings');
  return value.map((entry, index) => {
    if (typeof entry !== 'string' || entry.length === 0)
      fail(`${source}.${key}[${index}]`, 'expected a non-empty string');
    return entry;
  });
}

function array(record: JsonRecord, key: string, source: string): readonly unknown[] {
  const value = record[key];
  if (!Array.isArray(value)) fail(`${source}.${key}`, 'expected an array');
  return value;
}

function exitCode(record: JsonRecord, source: string): number {
  const value = record.exitCode;
  if (typeof value !== 'number' || !Number.isInteger(value)) fail(`${source}.exitCode`, 'expected an integer');
  return value;
}

function parseChangedFile(value: unknown, source: string): ChangedFileDigest {
  const record = objectAt(value, source, CHANGED_FILE_KEYS);
  return { path: text(record, 'path', source), contentHash: text(record, 'contentHash', source) };
}

// `fresh` and `stale` are not two flags: a fresh entry carrying a stale reason, or a stale entry
// carrying none, is a record no writer in this domain can produce, so the boundary refuses it rather
// than letting stale evidence read as fresh.
function parseFreshness(record: JsonRecord, source: string): Pick<VerificationEntry, 'freshness' | 'staleReason'> {
  const freshness = member(text(record, 'freshness', source), VERIFICATION_FRESHNESS_STATES, `${source}.freshness`);
  const declared = optional(record, 'staleReason', source);
  if (freshness === 'fresh') {
    if (declared !== undefined) fail(`${source}.staleReason`, 'a fresh entry states no stale reason');
    return { freshness };
  }
  if (declared === undefined) fail(`${source}.staleReason`, 'a stale entry states why it went stale');
  return { freshness, staleReason: member(declared, VERIFICATION_STALE_REASONS, `${source}.staleReason`) };
}

function parseEntry(value: unknown, source: string): VerificationEntry {
  const record = objectAt(value, source, ENTRY_KEYS);
  const tier: VerificationTier = member(text(record, 'tier', source), VERIFICATION_TIERS, `${source}.tier`);
  const coveredPaths = strings(record, 'coveredPaths', source);
  assertVerificationCoverage({ tier, coveredPaths });
  const rerunReason = optional(record, 'rerunReason', source);
  return {
    id: text(record, 'id', source),
    command: text(record, 'command', source),
    cwd: text(record, 'cwd', source),
    tier,
    purpose: text(record, 'purpose', source),
    checklistIds: strings(record, 'checklistIds', source),
    coveredPaths,
    startedAt: text(record, 'startedAt', source),
    completedAt: text(record, 'completedAt', source),
    exitCode: exitCode(record, source),
    outputDigest: text(record, 'outputDigest', source),
    ...optionalField(record, 'outputPath', source),
    ...optionalField(record, 'environmentFingerprint', source),
    ...optionalField(record, 'commandDigest', source),
    ...(rerunReason === undefined
      ? {}
      : { rerunReason: member(rerunReason, FULL_SUITE_RERUN_REASONS, `${source}.rerunReason`) }),
    ...parseFreshness(record, source)
  };
}

function optionalField(record: JsonRecord, key: string, source: string): JsonRecord {
  const value = optional(record, key, source);
  return value === undefined ? {} : { [key]: value };
}

function parseQualitySelfCheck(value: unknown, source: string): VerificationQualitySelfCheck {
  const record = objectAt(value, source, SELF_CHECK_KEYS);
  const findingIds = strings(record, 'findingIds', source);
  const malformed = findingIds.filter((id) => !ADVISORY_FINDING_ID_PATTERN.test(id));
  if (malformed.length !== 0)
    fail(`${source}.findingIds`, `expected AQ-<DIMENSION>-<NN> ids, got ${JSON.stringify(malformed)}`);
  return {
    standardHash: text(record, 'standardHash', source),
    measuredAt: text(record, 'measuredAt', source),
    evidencePath: text(record, 'evidencePath', source),
    findingIds
  };
}

export function parseVerificationLedger(raw: string, source: string): VerificationLedger {
  const record = objectAt(JSON.parse(raw) as unknown, source, LEDGER_KEYS);
  if (record.protocol !== VERIFICATION_LEDGER_PROTOCOL)
    fail(`${source}.protocol`, `expected ${VERIFICATION_LEDGER_PROTOCOL}`);
  const entries = array(record, 'entries', source).map((entry, index) =>
    parseEntry(entry, `${source}.entries[${index}]`)
  );
  const ids = entries.map((entry) => entry.id);
  if (new Set(ids).size !== ids.length) fail(`${source}.entries`, 'contains duplicate entry ids');
  return {
    protocol: VERIFICATION_LEDGER_PROTOCOL,
    targetKey: text(record, 'targetKey', source),
    baseCommit: text(record, 'baseCommit', source),
    ...optionalField(record, 'headCommit', source),
    diffFingerprint: text(record, 'diffFingerprint', source),
    planHash: text(record, 'planHash', source),
    ...optionalField(record, 'payloadHash', source),
    changedFiles: array(record, 'changedFiles', source).map((file, index) =>
      parseChangedFile(file, `${source}.changedFiles[${index}]`)
    ),
    entries,
    ...(record.qualitySelfCheck === undefined
      ? {}
      : { qualitySelfCheck: parseQualitySelfCheck(record.qualitySelfCheck, `${source}.qualitySelfCheck`) })
  };
}

// One projection for every level: the declared key order, with absent optional fields omitted rather
// than emitted as null.
function ordered(keys: readonly string[], source: JsonRecord): JsonRecord {
  return keys.reduce<JsonRecord>(
    (json, key) => (source[key] === undefined ? json : { ...json, [key]: source[key] }),
    {}
  );
}

function entryJson(entry: VerificationEntry): JsonRecord {
  return ordered(ENTRY_KEYS, { ...entry });
}

// Keys emitted in declaration order so a re-render of a parsed ledger is byte-identical to the file
// it came from, and a revision that invalidated nothing produces no diff.
export function renderVerificationLedger(ledger: VerificationLedger): string {
  const json = ordered(LEDGER_KEYS, {
    ...ledger,
    changedFiles: ledger.changedFiles.map((file) => ordered(CHANGED_FILE_KEYS, { ...file })),
    entries: ledger.entries.map(entryJson),
    ...(ledger.qualitySelfCheck === undefined
      ? {}
      : { qualitySelfCheck: ordered(SELF_CHECK_KEYS, { ...ledger.qualitySelfCheck }) })
  });
  return `${JSON.stringify(json, null, 2)}\n`;
}
