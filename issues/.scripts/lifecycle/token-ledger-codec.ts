#!/usr/bin/env bun

import { formatYaml } from './config-state-codec';
import type { RunStatusSlot } from './lifecycle-model';
import type { ModelRiskResponseKind } from './model-risk-response';
import { MODEL_RISK_RESPONSE_KINDS } from './model-risk-response';
import type { YamlMap, YamlNode } from './run-status-protocol';
import { RUN_STATUS_SLOTS, asClosedString, asMap, asString, assertExactKeys, loadYamlMap } from './run-status-protocol';
import type {
  TokenLedgerChildAttempt,
  TokenLedgerChildOutcome,
  TokenLedgerChildRow,
  TokenLedgerDispatchOutcome,
  TokenLedgerDocument,
  TokenLedgerEntry,
  TokenLedgerJudgmentChildRow,
  TokenLedgerJudgmentChildStep,
  TokenLedgerOptionalUsageField,
  TokenLedgerPacketChildRow,
  TokenLedgerProtocol,
  TokenLedgerQualityRow,
  TokenLedgerRead,
  TokenLedgerRow,
  TokenLedgerUsage
} from './token-ledger-model';
import {
  TOKEN_LEDGER_CHILD_ATTEMPTS,
  TOKEN_LEDGER_CHILD_OUTCOMES,
  TOKEN_LEDGER_DISPATCH_OUTCOMES,
  TOKEN_LEDGER_INFRASTRUCTURE_REASON_PREFIX,
  TOKEN_LEDGER_JUDGMENT_CHILD_STEPS,
  TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS,
  TOKEN_LEDGER_PROTOCOLS,
  TOKEN_LEDGER_PROTOCOL_V1,
  TOKEN_LEDGER_PROTOCOL_V2,
  TOKEN_LEDGER_PROTOCOL_V3,
  TOKEN_LEDGER_PROTOCOL_V4,
  TOKEN_LEDGER_PROTOCOL_V5,
  isTokenLedgerChildRow,
  isTokenLedgerInfrastructureReason,
  isTokenLedgerPacketChildRow,
  isTokenLedgerQualityRow
} from './token-ledger-model';

export const USAGE_YAML_KEYS: Readonly<Record<TokenLedgerOptionalUsageField, string>> = {
  inputTokens: 'input_tokens',
  cacheReadTokens: 'cache_read_tokens',
  cacheCreationTokens: 'cache_creation_tokens',
  outputTokens: 'output_tokens'
};

// The versioned dispatch-row keys are the only reason a dispatch row lifts the file's protocol, so
// they are named once here and the lift is derived from their presence rather than tracked separately.
const ROW_V3_KEYS: readonly string[] = ['risk_response', 'cost_usd'];

const ROW_V4_KEYS: readonly string[] = ['outcome'];

const ROW_KEYS: readonly string[] = [
  'step',
  'slot',
  'runtime',
  'model',
  'context_tokens',
  ...Object.values(USAGE_YAML_KEYS),
  ...ROW_V3_KEYS,
  ...ROW_V4_KEYS,
  'dispatched_at',
  'verified_at'
];

const CHILD_ROW_KEYS: readonly string[] = [
  'step',
  'packet',
  'tier',
  'model',
  'attempt',
  'outcome',
  'reason',
  'cost_usd',
  'task_bytes',
  'spawned_at',
  'settled_at'
];

const JUDGMENT_CHILD_ROW_KEYS: readonly string[] = [
  'step',
  'slot',
  'tier',
  'model',
  'attempt',
  'outcome',
  'reason',
  'cost_usd',
  'task_bytes',
  'spawned_at',
  'settled_at'
];

const QUALITY_ROW_KEYS: readonly string[] = [
  'check',
  'slot_a_findings',
  'slot_b_findings',
  'matched',
  'found',
  'estimated_remaining',
  'floor',
  'verdict',
  'recorded_at'
];

const QUALITY_ROW_CHECK = 'overlap' as const;

const QUALITY_ROW_VERDICTS = ['sufficient', 'insufficient'] as const;

// The only step a packet child row can belong to. The lane is the sole writer and it runs under
// exactly one semantic key, so a row naming any other step is a mistake, not a future feature.
const CHILD_ROW_STEP = 'implementation-execute' as const;
const CHILD_ROW_TIER = 'implementer' as const;
const JUDGMENT_CHILD_ROW_TIER = 'judge' as const;

const PACKET_ID_PATTERN = /^P[1-9][0-9]*$/;

const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

export function tokenLedgerHeader(protocol: TokenLedgerProtocol): string {
  return `protocol: ${protocol}\nrows:\n`;
}

// The header the dispatch append writes: the lowest version that expresses what it records.
export const TOKEN_LEDGER_HEADER = tokenLedgerHeader(TOKEN_LEDGER_PROTOCOL_V1);

// The parseable form of "no rows yet". The header alone is not one: `rows:` with nothing under it is
// a null value, and a reader that accepted it could not tell an empty ledger from a truncated one.
export const TOKEN_LEDGER_EMPTY_DOCUMENT = `protocol: ${TOKEN_LEDGER_PROTOCOL_V1}\nrows: []\n`;

export function asTokenCount(value: YamlNode, field: string): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) return value;
  throw new Error(`Expected ${field} to be a non-negative integer`);
}

export function asSequence(value: YamlNode, field: string): readonly YamlNode[] {
  if (Array.isArray(value)) return value;
  throw new Error(`Expected ${field} to be a sequence`);
}

export function usageToYaml(usage: TokenLedgerUsage): YamlMap {
  return TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS.reduce<YamlMap>(
    (map, field) => {
      const value = usage[field];
      return value === undefined ? map : { ...map, [USAGE_YAML_KEYS[field]]: value };
    },
    { context_tokens: usage.contextTokens }
  );
}

export function parseUsage(record: YamlMap, field: string): TokenLedgerUsage {
  return TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS.reduce<TokenLedgerUsage>(
    (usage, name) => {
      const value = record[USAGE_YAML_KEYS[name]];
      return value === undefined
        ? usage
        : { ...usage, [name]: asTokenCount(value, `${field}.${USAGE_YAML_KEYS[name]}`) };
    },
    { contextTokens: asTokenCount(record.context_tokens, `${field}.context_tokens`) }
  );
}

function rowToYaml(row: TokenLedgerRow): YamlMap {
  return {
    step: row.step,
    slot: row.slot,
    runtime: row.runtime,
    ...(row.model === undefined ? {} : { model: row.model }),
    ...usageToYaml(row),
    ...(row.riskResponse === undefined ? {} : { risk_response: row.riskResponse }),
    ...(row.costUsd === undefined ? {} : { cost_usd: row.costUsd }),
    ...(row.outcome === undefined ? {} : { outcome: row.outcome }),
    dispatched_at: row.dispatchedAt,
    verified_at: row.verifiedAt
  };
}

function childRowToYaml(row: TokenLedgerChildRow): YamlMap {
  return {
    step: row.step,
    ...(isTokenLedgerPacketChildRow(row) ? { packet: row.packet } : { slot: row.slot }),
    tier: row.tier,
    model: row.model,
    attempt: row.attempt,
    outcome: row.outcome,
    ...(row.reason === undefined ? {} : { reason: row.reason }),
    cost_usd: row.costUsd,
    task_bytes: row.taskBytes,
    spawned_at: row.spawnedAt,
    settled_at: row.settledAt
  };
}

function qualityRowToYaml(row: TokenLedgerQualityRow): YamlMap {
  return {
    check: row.check,
    slot_a_findings: row.slotFindings.a,
    slot_b_findings: row.slotFindings.b,
    matched: row.matched,
    found: row.found,
    estimated_remaining: row.estimatedRemaining,
    floor: row.floor,
    verdict: row.verdict,
    recorded_at: row.recordedAt
  };
}

// `estimated_remaining` is nullable on purpose: two finding sets that share nothing bound no
// population, and writing `0` there would record the opposite of what the estimator concluded.
function parseTokenLedgerQualityRow(record: YamlMap, field: string): TokenLedgerQualityRow {
  assertExactKeys(record, QUALITY_ROW_KEYS, field);
  const check = asString(record.check, `${field}.check`);
  if (check !== QUALITY_ROW_CHECK) throw new Error(`Expected ${field}.check to be ${QUALITY_ROW_CHECK}`);
  const floor = record.floor;
  if (typeof floor !== 'number' || !Number.isFinite(floor) || floor < 0 || floor > 1)
    throw new Error(`Expected ${field}.floor to be a number between 0 and 1`);
  return {
    check,
    slotFindings: {
      a: asTokenCount(record.slot_a_findings, `${field}.slot_a_findings`),
      b: asTokenCount(record.slot_b_findings, `${field}.slot_b_findings`)
    },
    matched: asTokenCount(record.matched, `${field}.matched`),
    found: asTokenCount(record.found, `${field}.found`),
    estimatedRemaining:
      record.estimated_remaining === null || record.estimated_remaining === undefined
        ? null
        : asTokenCount(record.estimated_remaining, `${field}.estimated_remaining`),
    floor,
    verdict: asClosedString<TokenLedgerQualityRow['verdict']>(record.verdict, `${field}.verdict`, QUALITY_ROW_VERDICTS),
    recordedAt: asMatching(record.recorded_at, `${field}.recorded_at`, TIMESTAMP_PATTERN, 'an ISO-8601 UTC instant')
  };
}

function asAttempt(value: YamlNode, field: string): TokenLedgerChildAttempt {
  if (typeof value === 'number' && TOKEN_LEDGER_CHILD_ATTEMPTS.includes(value as TokenLedgerChildAttempt))
    return value as TokenLedgerChildAttempt;
  throw new Error(`Expected ${field} to be one of ${TOKEN_LEDGER_CHILD_ATTEMPTS.join(', ')}`);
}

function asCostUsd(value: YamlNode, field: string): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  throw new Error(`Expected ${field} to be a non-negative number`);
}

function asMatching(value: YamlNode, field: string, pattern: RegExp, expectation: string): string {
  const text = asString(value, field);
  if (pattern.test(text)) return text;
  throw new Error(`Expected ${field} to be ${expectation}`);
}

function asNonEmptyString(value: YamlNode, field: string): string {
  const text = asString(value, field);
  if (text.length > 0) return text;
  throw new Error(`Expected ${field} to be non-empty`);
}

function parseChildTimestamps(record: YamlMap, field: string): { spawnedAt: string; settledAt: string } {
  const spawnedAt = asMatching(record.spawned_at, `${field}.spawned_at`, TIMESTAMP_PATTERN, 'an ISO-8601 UTC instant');
  const settledAt = asMatching(record.settled_at, `${field}.settled_at`, TIMESTAMP_PATTERN, 'an ISO-8601 UTC instant');
  const spawnedInstant = Date.parse(spawnedAt);
  const settledInstant = Date.parse(settledAt);
  if (!Number.isFinite(spawnedInstant) || !Number.isFinite(settledInstant))
    throw new Error(`Expected ${field}.spawned_at and ${field}.settled_at to be valid UTC instants`);
  if (settledInstant < spawnedInstant)
    throw new Error(`Expected ${field}.settled_at to be at or after ${field}.spawned_at`);
  return { spawnedAt, settledAt };
}

// `accepted` closes any attempt and `retried` is only a funded one. `escalated` closes the ladder at
// attempt 3, or at any earlier attempt when the reason classifies the death as infrastructure —
// there is no re-roll to buy when the child never reached the model.
function assertChildOutcome(
  outcome: TokenLedgerChildOutcome,
  attempt: TokenLedgerChildAttempt,
  reason: string | undefined,
  field: string
): void {
  if (outcome === 'accepted') return;
  if (outcome === 'retried') {
    if (attempt === 3) throw new Error(`Expected ${field}.attempt to match the retry ladder`);
    return;
  }
  if (attempt !== 3 && !isTokenLedgerInfrastructureReason(reason))
    throw new Error(
      `Expected ${field}.reason to start with "${TOKEN_LEDGER_INFRASTRUCTURE_REASON_PREFIX}" to escalate before attempt 3`
    );
}

// The grammar both child shapes share: the ladder fields and their cross-field rules, enforced at
// the boundary because a ledger is measurement, and a row with an unordered pair of timestamps is a
// measurement error stored as data.
function parseChildRowBase(
  record: YamlMap,
  field: string
): Omit<TokenLedgerPacketChildRow, 'step' | 'packet' | 'tier'> {
  const model = asNonEmptyString(record.model, `${field}.model`);
  const outcome = asClosedString<TokenLedgerChildOutcome>(
    record.outcome,
    `${field}.outcome`,
    TOKEN_LEDGER_CHILD_OUTCOMES
  );
  const reason = record.reason === undefined ? undefined : asNonEmptyString(record.reason, `${field}.reason`);
  if ((outcome === 'accepted') !== (reason === undefined))
    throw new Error(`Expected ${field}.reason to be present exactly when ${field}.outcome is not accepted`);
  const { spawnedAt, settledAt } = parseChildTimestamps(record, field);
  const attempt = asAttempt(record.attempt, `${field}.attempt`);
  assertChildOutcome(outcome, attempt, reason, field);
  return {
    model,
    attempt,
    outcome,
    ...(reason === undefined ? {} : { reason }),
    costUsd: asCostUsd(record.cost_usd, `${field}.cost_usd`),
    taskBytes: asTokenCount(record.task_bytes, `${field}.task_bytes`),
    spawnedAt,
    settledAt
  };
}

function parseTokenLedgerPacketChildRow(record: YamlMap, field: string): TokenLedgerPacketChildRow {
  assertExactKeys(record, CHILD_ROW_KEYS, field);
  const step = asString(record.step, `${field}.step`);
  if (step !== CHILD_ROW_STEP) throw new Error(`Expected ${field}.step to be ${CHILD_ROW_STEP}`);
  const tier = asString(record.tier, `${field}.tier`);
  if (tier !== CHILD_ROW_TIER) throw new Error(`Expected ${field}.tier to be ${CHILD_ROW_TIER}`);
  const packet = asMatching(
    record.packet,
    `${field}.packet`,
    PACKET_ID_PATTERN,
    'a packet id of the form P<n>'
  ) as TokenLedgerPacketChildRow['packet'];
  return { step, packet, tier, ...parseChildRowBase(record, field) };
}

function parseTokenLedgerJudgmentChildRow(record: YamlMap, field: string): TokenLedgerJudgmentChildRow {
  assertExactKeys(record, JUDGMENT_CHILD_ROW_KEYS, field);
  const tier = asString(record.tier, `${field}.tier`);
  if (tier !== JUDGMENT_CHILD_ROW_TIER) throw new Error(`Expected ${field}.tier to be ${JUDGMENT_CHILD_ROW_TIER}`);
  return {
    step: asClosedString<TokenLedgerJudgmentChildStep>(record.step, `${field}.step`, TOKEN_LEDGER_JUDGMENT_CHILD_STEPS),
    slot: asClosedString<TokenLedgerJudgmentChildRow['slot']>(record.slot, `${field}.slot`, RUN_STATUS_SLOTS),
    tier,
    ...parseChildRowBase(record, field)
  };
}

// The lane hands the row in as one JSON object, validated by exactly the rules the file's own rows
// are validated by — the CLI is the only writer, so there is one shape per lane and one place each
// is checked. The keys decide the lane: a packet id names the W7 packet lane, a slot names a
// bounded judgment child.
export function parseTokenLedgerChildRowParams(params: string, label: string): TokenLedgerChildRow {
  const record = loadYamlMap(params, label);
  return record.packet === undefined
    ? parseTokenLedgerJudgmentChildRow(record, label)
    : parseTokenLedgerPacketChildRow(record, label);
}

// A hand-delivered pass enters through the CLI, so its row is validated by exactly the rules the
// file's own rows are validated by — one shape, one place it is checked, whoever wrote it.
export function parseTokenLedgerDispatchRowParams(params: string, label: string): TokenLedgerRow {
  return parseTokenLedgerRow(loadYamlMap(params, label), label, TOKEN_LEDGER_PROTOCOL_V4);
}

// An infrastructure escalation closed a ladder whose child never reached the model. Once the
// environmental cause is repaired (the block resolves), the packet legally reopens — with a fresh
// ladder at attempt 1, because the closed chain bought no re-roll to continue. Semantic
// escalations and accepted packets stay closed.
function reopensAfterInfrastructure(row: TokenLedgerPacketChildRow, previous: TokenLedgerPacketChildRow): boolean {
  return previous.outcome === 'escalated' && isTokenLedgerInfrastructureReason(previous.reason) && row.attempt === 1;
}

function assertRetrySuccessor(
  row: TokenLedgerPacketChildRow,
  previous: TokenLedgerPacketChildRow,
  index: number,
  field: string
): void {
  if (previous.outcome !== 'retried' && !reopensAfterInfrastructure(row, previous))
    throw new Error(`Expected ${field}[${index}] not to append after a closed packet`);
  if (previous.outcome === 'retried' && row.attempt !== previous.attempt + 1)
    throw new Error(`Expected ${field}[${index}].attempt to be the next retry attempt`);
  if (Date.parse(row.spawnedAt) < Date.parse(previous.settledAt))
    throw new Error(`Expected ${field}[${index}].spawned_at to be at or after the previous attempt's settled_at`);
}

// The packet ladder is per packet, not per file: packets run concurrently under a parallel plan, so
// rows of different packets interleave and carry overlapping lifetimes. What stays total is the
// numbering — each packet opens as the next id after the highest already opened — and what stays
// serial is a packet's own retry chain, whose attempts cannot overlap by construction. Judgment
// child rows carry no order at all: their steps legitimately recur across review cycles, so their
// grammar is enforced per row and never as a sequence.
export function assertTokenLedgerChildSequence(entries: readonly TokenLedgerEntry[], field: string): void {
  const chains = new Map<string, TokenLedgerPacketChildRow>();
  entries.filter(isTokenLedgerPacketChildRow).forEach((row, index) => {
    const previous = chains.get(row.packet);
    if (previous !== undefined) assertRetrySuccessor(row, previous, index, field);
    else if (BigInt(row.packet.slice(1)) !== BigInt(chains.size) + 1n)
      throw new Error(`Expected ${field}[${index}].packet to open the next packet, P${chains.size + 1}`);
    else if (row.attempt !== 1) throw new Error(`Expected ${field}[${index}].attempt to be 1 for a new packet`);
    chains.set(row.packet, row);
  });
}

// A versioned key is legal from the protocol that introduced it onward: a v4 file freely carries v3
// keys, but a header below a key's own version cannot vouch for rows it predates.
const VERSIONED_ROW_KEYS: readonly (readonly [readonly string[], TokenLedgerProtocol])[] = [
  [ROW_V3_KEYS, TOKEN_LEDGER_PROTOCOL_V3],
  [ROW_V4_KEYS, TOKEN_LEDGER_PROTOCOL_V4]
];

function assertRowKeyProtocol(record: YamlMap, protocol: TokenLedgerProtocol, field: string): void {
  VERSIONED_ROW_KEYS.forEach(([keys, introduced]) => {
    const key = keys.find((candidate) => record[candidate] !== undefined);
    if (key !== undefined && TOKEN_LEDGER_PROTOCOLS.indexOf(protocol) < TOKEN_LEDGER_PROTOCOLS.indexOf(introduced))
      throw new Error(`Expected ${field}.${key} to appear only in a ${introduced} or later ledger`);
  });
}

function parseTokenLedgerRow(value: YamlNode, field: string, protocol: TokenLedgerProtocol): TokenLedgerRow {
  const record = asMap(value, field);
  assertExactKeys(record, ROW_KEYS, field);
  assertRowKeyProtocol(record, protocol, field);
  return {
    step: asString(record.step, `${field}.step`),
    slot: asClosedString<RunStatusSlot>(record.slot, `${field}.slot`, RUN_STATUS_SLOTS),
    runtime: asString(record.runtime, `${field}.runtime`),
    ...(record.model === undefined ? {} : { model: asString(record.model, `${field}.model`) }),
    ...parseUsage(record, field),
    ...(record.risk_response === undefined
      ? {}
      : {
          riskResponse: asClosedString<ModelRiskResponseKind>(
            record.risk_response,
            `${field}.risk_response`,
            MODEL_RISK_RESPONSE_KINDS
          )
        }),
    ...(record.cost_usd === undefined ? {} : { costUsd: asCostUsd(record.cost_usd, `${field}.cost_usd`) }),
    ...(record.outcome === undefined
      ? {}
      : {
          outcome: asClosedString<TokenLedgerDispatchOutcome>(
            record.outcome,
            `${field}.outcome`,
            TOKEN_LEDGER_DISPATCH_OUTCOMES
          )
        }),
    dispatchedAt: asString(record.dispatched_at, `${field}.dispatched_at`),
    verifiedAt: asString(record.verified_at, `${field}.verified_at`)
  };
}

// One block-sequence item appended under the header's `rows:` key, so a concurrent slot appends
// its own row without a read-modify-write race on the whole document.
export function renderTokenLedgerRow(row: TokenLedgerEntry): string {
  const rendered = formatYaml({ rows: [entryToYaml(row)] });
  if (!rendered.startsWith('rows:\n')) throw new Error('Expected the token ledger row dump to start with rows:');
  return rendered.slice('rows:\n'.length);
}

function entryToYaml(row: TokenLedgerEntry): YamlMap {
  if (isTokenLedgerChildRow(row)) return childRowToYaml(row);
  return isTokenLedgerQualityRow(row) ? qualityRowToYaml(row) : rowToYaml(row);
}

// The row shapes are told apart by a marker key, and each marker is legal only from the protocol
// that introduced it — a v1 file carrying `packet` is malformed, and so is a v4 file carrying a
// judgment child's `tier`-without-`packet`, which is exactly what a version marker has to mean to
// be worth having.
function parseTokenLedgerEntry(value: YamlNode, field: string, protocol: TokenLedgerProtocol): TokenLedgerEntry {
  const record = asMap(value, field);
  if (record.packet !== undefined) {
    assertEntryProtocol(protocol, TOKEN_LEDGER_PROTOCOL_V2, `${field}.packet`);
    return parseTokenLedgerPacketChildRow(record, field);
  }
  if (record.check !== undefined) {
    assertEntryProtocol(protocol, TOKEN_LEDGER_PROTOCOL_V2, `${field}.check`);
    return parseTokenLedgerQualityRow(record, field);
  }
  if (record.tier !== undefined) {
    assertEntryProtocol(protocol, TOKEN_LEDGER_PROTOCOL_V5, `${field}.tier`);
    return parseTokenLedgerJudgmentChildRow(record, field);
  }
  return parseTokenLedgerRow(record, field, protocol);
}

function assertEntryProtocol(protocol: TokenLedgerProtocol, introduced: TokenLedgerProtocol, field: string): void {
  if (TOKEN_LEDGER_PROTOCOLS.indexOf(protocol) < TOKEN_LEDGER_PROTOCOLS.indexOf(introduced))
    throw new Error(`Expected ${field} to appear only in a ${introduced} or later ledger`);
}

const PROTOCOL_PATTERN = /^token-ledger\/v([1-9][0-9]*)$/;

// A version this reader does not know is a stale reader, not a corrupt store, and only the shape of
// the marker tells those apart: `token-ledger/v9` is a future file to redeploy against, anything else
// is malformed. Every other read fault still throws, so the two remedies never share an answer.
export function readTokenLedgerDocument(raw: string, filePath: string): TokenLedgerRead {
  const record = loadYamlMap(raw, filePath);
  assertExactKeys(record, ['protocol', 'rows'], filePath);
  const marker = record.protocol;
  const protocol = TOKEN_LEDGER_PROTOCOLS.find((candidate) => candidate === marker);
  if (protocol === undefined) {
    if (typeof marker === 'string' && PROTOCOL_PATTERN.test(marker))
      return { verdict: 'unsupported-future', protocol: marker };
    throw new Error(`Expected ${filePath}.protocol to be one of ${TOKEN_LEDGER_PROTOCOLS.join(', ')}`);
  }
  const rows = asSequence(record.rows, `${filePath}.rows`).map((row, index) =>
    parseTokenLedgerEntry(row, `${filePath}.rows[${index}]`, protocol)
  );
  if (protocol !== TOKEN_LEDGER_PROTOCOL_V1) assertTokenLedgerChildSequence(rows, `${filePath}.rows`);
  return { verdict: 'current', document: { protocol, rows } };
}

export function parseTokenLedgerDocument(raw: string, filePath: string): TokenLedgerDocument {
  const read = readTokenLedgerDocument(raw, filePath);
  if (read.verdict === 'unsupported-future') {
    throw new Error(
      `Expected ${filePath}.protocol to be one of ${TOKEN_LEDGER_PROTOCOLS.join(', ')}; got ${read.protocol}, so redeploy this reader rather than treating the store as malformed`
    );
  }
  return read.document;
}

export function renderTokenLedgerDocument(document: TokenLedgerDocument): string {
  return `${tokenLedgerHeader(document.protocol)}${document.rows.map(renderTokenLedgerRow).join('')}`;
}
