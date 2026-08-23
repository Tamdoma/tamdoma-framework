#!/usr/bin/env bun

import { BoundaryParseError } from '../lifecycle/boundary-error';
import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import type {
  VerificationEntry,
  VerificationLedger,
  VerificationLedgerProtocol,
  VerificationQualitySelfCheck,
  VerificationRequirement,
  VerificationTier
} from './verification-model';
import {
  ADVISORY_FINDING_ID_PATTERN,
  FULL_SUITE_RERUN_REASONS,
  HIGHEST_VERIFICATION_LEDGER_VERSION,
  VERIFICATION_FRESHNESS_STATES,
  VERIFICATION_LEDGER_PROTOCOL,
  VERIFICATION_LEDGER_PROTOCOLS,
  VERIFICATION_MEMO_LEDGER_PROTOCOL,
  VERIFICATION_REQUIREMENT_SOURCES,
  VERIFICATION_STALE_REASONS,
  VERIFICATION_TIERS,
  assertVerificationCoverage,
  verificationLedgerProtocol
} from './verification-model';
import {
  FULL_GATE_REQUIREMENT_ID,
  VERIFICATION_RESET_VERB,
  assertVerificationRequirementId
} from './verification-requirements';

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
  'requirements',
  'certificates',
  'qualitySelfCheck'
];

const REQUIREMENT_KEYS: readonly string[] = ['id', 'command', 'cwd', 'tier', 'source', 'coveredPaths', 'riskCritical'];

const ENTRY_KEYS: readonly string[] = [
  'id',
  'requirementId',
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
  'coverageHash',
  'revisionFingerprint',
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

function boolean(record: JsonRecord, key: string, source: string): boolean | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') fail(`${source}.${key}`, 'expected a boolean');
  return value;
}

function parseRequirement(value: unknown, source: string): VerificationRequirement {
  const record = objectAt(value, source, REQUIREMENT_KEYS);
  const tier: VerificationTier = member(text(record, 'tier', source), VERIFICATION_TIERS, `${source}.tier`);
  const coveredPaths = strings(record, 'coveredPaths', source);
  assertVerificationCoverage({ tier, coveredPaths });
  const source_ = member(text(record, 'source', source), VERIFICATION_REQUIREMENT_SOURCES, `${source}.source`);
  // The implicit gate is code-constructed on every read, so a stored copy of it would be a second
  // expression of the one requirement no ledger may be missing.
  if (source_ === 'full-gate') fail(`${source}.source`, 'the full-gate requirement is implicit and never stored');
  const riskCritical = boolean(record, 'riskCritical', source);
  return {
    id: assertVerificationRequirementId(text(record, 'id', source)),
    command: text(record, 'command', source),
    cwd: text(record, 'cwd', source),
    tier,
    source: source_,
    coveredPaths,
    ...(riskCritical === undefined ? {} : { riskCritical })
  };
}

function parseEntry(value: unknown, source: string): VerificationEntry {
  const record = objectAt(value, source, ENTRY_KEYS);
  const tier: VerificationTier = member(text(record, 'tier', source), VERIFICATION_TIERS, `${source}.tier`);
  const coveredPaths = strings(record, 'coveredPaths', source);
  assertVerificationCoverage({ tier, coveredPaths });
  const rerunReason = optional(record, 'rerunReason', source);
  const requirementId = optional(record, 'requirementId', source);
  return {
    id: text(record, 'id', source),
    ...(requirementId === undefined ? {} : { requirementId: assertVerificationRequirementId(requirementId) }),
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
    ...optionalField(record, 'coverageHash', source),
    ...optionalField(record, 'revisionFingerprint', source),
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

const LEDGER_VERSION_PATTERN = /^verification-ledger\/v(\d+)$/;

// The protocol is answered before the shape, and the two refusals it can produce are different
// events. A file written by a payload newer than this reader is not a broken file — the reader is
// stale, and `unsupported-future` says redeploy where `malformed` would say halt, the store is
// corrupt. Anything else is a store this vocabulary cannot read at all, and the only verb that
// accepts one is named in the refusal.
function assertLedgerProtocol(declared: unknown, source: string): VerificationLedgerProtocol {
  const known = VERIFICATION_LEDGER_PROTOCOLS.find((protocol) => protocol === declared);
  if (known !== undefined) return known;
  const version = typeof declared === 'string' ? LEDGER_VERSION_PATTERN.exec(declared) : null;
  if (version !== null && Number(version[1]) > HIGHEST_VERIFICATION_LEDGER_VERSION)
    fail(
      `${source}.protocol`,
      `unsupported-future ${JSON.stringify(declared)}; this reader knows up to ${VERIFICATION_MEMO_LEDGER_PROTOCOL}, so redeploy it rather than treating the store as malformed`
    );
  return fail(
    `${source}.protocol`,
    `expected one of ${VERIFICATION_LEDGER_PROTOCOLS.join(', ')}; archive and restart this store with \`${VERIFICATION_RESET_VERB} <target>\``
  );
}

// What a certificate list must be true of before the ledger it belongs to is one: unique ids, the
// full-gate tier correspondence in both directions, no citation of a requirement nobody registered,
// and no key from a vocabulary the file's own protocol does not claim. The last is malformed by
// design — the protocol field is the single place a reader learns which vocabulary applies, so a key
// smuggled in under an older label is exactly the case that must not be silently accepted.
function assertCertificateInvariants(request: {
  certificates: readonly VerificationEntry[];
  requirementIds: readonly string[];
  declared: VerificationLedgerProtocol;
  source: string;
}): void {
  const { certificates, source } = request;
  const ids = certificates.map((certificate) => certificate.id);
  if (new Set(ids).size !== ids.length) fail(`${source}.certificates`, 'contains duplicate certificate ids');
  const invalidFullGate = certificates.some(
    (certificate) =>
      (certificate.tier === 'full' && certificate.requirementId !== FULL_GATE_REQUIREMENT_ID) ||
      (certificate.tier !== 'full' && certificate.requirementId === FULL_GATE_REQUIREMENT_ID)
  );
  if (invalidFullGate)
    fail(
      `${source}.certificates`,
      `full-tier certificates must answer ${FULL_GATE_REQUIREMENT_ID}, and only full-tier certificates may answer it`
    );
  const dangling = certificates
    .map((certificate) => certificate.requirementId)
    .filter(
      (id): id is string => id !== undefined && id !== FULL_GATE_REQUIREMENT_ID && !request.requirementIds.includes(id)
    );
  if (dangling.length !== 0)
    fail(`${source}.certificates`, `cites unregistered requirement ids ${JSON.stringify([...new Set(dangling)])}`);
  const memoKeyed = certificates.some(
    (certificate) => certificate.coverageHash !== undefined || certificate.revisionFingerprint !== undefined
  );
  if (request.declared === VERIFICATION_LEDGER_PROTOCOL && memoKeyed)
    fail(
      `${source}.certificates`,
      `coverageHash and revisionFingerprint are ${VERIFICATION_MEMO_LEDGER_PROTOCOL} keys and cannot appear under ${VERIFICATION_LEDGER_PROTOCOL}`
    );
}

export function parseVerificationLedger(raw: string, source: string): VerificationLedger {
  const parsed = JSON.parse(raw) as unknown;
  // The protocol is answered before the shape is: a store written under another protocol carries
  // other keys by definition, and reporting it as malformed would hide the one thing a reader can
  // act on. It is refused rather than migrated — roughly nine in ten of a live v1 store's entries
  // were stale by the time this boundary changed, so restarting costs one gate and migrating would
  // carry the obligation explosion forward.
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) fail(source, 'expected an object');
  const declared = assertLedgerProtocol((parsed as JsonRecord).protocol, source);
  const record = objectAt(parsed, source, LEDGER_KEYS);
  const requirements = array(record, 'requirements', source).map((requirement, index) =>
    parseRequirement(requirement, `${source}.requirements[${index}]`)
  );
  const requirementIds = requirements.map((requirement) => requirement.id);
  if (new Set(requirementIds).size !== requirementIds.length)
    fail(`${source}.requirements`, 'contains duplicate requirement ids');
  const certificates = array(record, 'certificates', source).map((entry, index) =>
    parseEntry(entry, `${source}.certificates[${index}]`)
  );
  assertCertificateInvariants({ certificates, requirementIds, declared, source });
  return {
    protocol: verificationLedgerProtocol({ certificates }),
    targetKey: text(record, 'targetKey', source),
    baseCommit: text(record, 'baseCommit', source),
    ...optionalField(record, 'headCommit', source),
    diffFingerprint: text(record, 'diffFingerprint', source),
    planHash: text(record, 'planHash', source),
    ...optionalField(record, 'payloadHash', source),
    changedFiles: array(record, 'changedFiles', source).map((file, index) =>
      parseChangedFile(file, `${source}.changedFiles[${index}]`)
    ),
    requirements,
    certificates,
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
    protocol: verificationLedgerProtocol(ledger),
    changedFiles: ledger.changedFiles.map((file) => ordered(CHANGED_FILE_KEYS, { ...file })),
    requirements: ledger.requirements.map((requirement) => ordered(REQUIREMENT_KEYS, { ...requirement })),
    certificates: ledger.certificates.map(entryJson),
    ...(ledger.qualitySelfCheck === undefined
      ? {}
      : { qualitySelfCheck: ordered(SELF_CHECK_KEYS, { ...ledger.qualitySelfCheck }) })
  });
  return `${JSON.stringify(json, null, 2)}\n`;
}
