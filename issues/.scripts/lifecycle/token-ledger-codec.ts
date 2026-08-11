#!/usr/bin/env bun

import { formatYaml } from './config-state-codec';
import type { RunStatusSlot } from './lifecycle-model';
import type { YamlMap, YamlNode } from './run-status-protocol';
import { RUN_STATUS_SLOTS, asClosedString, asMap, asString, assertExactKeys, loadYamlMap } from './run-status-protocol';
import type {
  TokenLedgerAggregateDocument,
  TokenLedgerAggregateEntry,
  TokenLedgerDocument,
  TokenLedgerOptionalUsageField,
  TokenLedgerRow,
  TokenLedgerStepTotals,
  TokenLedgerTotals,
  TokenLedgerUsage
} from './token-ledger-model';
import {
  TOKEN_LEDGER_AGGREGATE_PROTOCOL,
  TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS,
  TOKEN_LEDGER_PROTOCOL
} from './token-ledger-model';

const USAGE_YAML_KEYS: Readonly<Record<TokenLedgerOptionalUsageField, string>> = {
  inputTokens: 'input_tokens',
  cacheReadTokens: 'cache_read_tokens',
  cacheCreationTokens: 'cache_creation_tokens',
  outputTokens: 'output_tokens'
};

const ROW_KEYS: readonly string[] = [
  'step',
  'slot',
  'runtime',
  'model',
  'context_tokens',
  ...Object.values(USAGE_YAML_KEYS),
  'dispatched_at',
  'verified_at'
];

const TOTALS_KEYS: readonly string[] = ['dispatches', 'context_tokens', ...Object.values(USAGE_YAML_KEYS)];

export const TOKEN_LEDGER_HEADER = `protocol: ${TOKEN_LEDGER_PROTOCOL}\nrows:\n`;

function asTokenCount(value: YamlNode, field: string): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) return value;
  throw new Error(`Expected ${field} to be a non-negative integer`);
}

function asSequence(value: YamlNode, field: string): readonly YamlNode[] {
  if (Array.isArray(value)) return value;
  throw new Error(`Expected ${field} to be a sequence`);
}

function usageToYaml(usage: TokenLedgerUsage): YamlMap {
  return TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS.reduce<YamlMap>(
    (map, field) => {
      const value = usage[field];
      return value === undefined ? map : { ...map, [USAGE_YAML_KEYS[field]]: value };
    },
    { context_tokens: usage.contextTokens }
  );
}

function parseUsage(record: YamlMap, field: string): TokenLedgerUsage {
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
    dispatched_at: row.dispatchedAt,
    verified_at: row.verifiedAt
  };
}

function parseTokenLedgerRow(value: YamlNode, field: string): TokenLedgerRow {
  const record = asMap(value, field);
  assertExactKeys(record, ROW_KEYS, field);
  return {
    step: asString(record.step, `${field}.step`),
    slot: asClosedString<RunStatusSlot>(record.slot, `${field}.slot`, RUN_STATUS_SLOTS),
    runtime: asString(record.runtime, `${field}.runtime`),
    ...(record.model === undefined ? {} : { model: asString(record.model, `${field}.model`) }),
    ...parseUsage(record, field),
    dispatchedAt: asString(record.dispatched_at, `${field}.dispatched_at`),
    verifiedAt: asString(record.verified_at, `${field}.verified_at`)
  };
}

// One block-sequence item appended under the header's `rows:` key, so a concurrent slot appends
// its own row without a read-modify-write race on the whole document.
export function renderTokenLedgerRow(row: TokenLedgerRow): string {
  const rendered = formatYaml({ rows: [rowToYaml(row)] });
  if (!rendered.startsWith('rows:\n')) throw new Error('Expected the token ledger row dump to start with rows:');
  return rendered.slice('rows:\n'.length);
}

export function parseTokenLedgerDocument(raw: string, filePath: string): TokenLedgerDocument {
  const record = loadYamlMap(raw, filePath);
  assertExactKeys(record, ['protocol', 'rows'], filePath);
  if (record.protocol !== TOKEN_LEDGER_PROTOCOL)
    throw new Error(`Expected ${filePath}.protocol to be ${TOKEN_LEDGER_PROTOCOL}`);
  return {
    protocol: TOKEN_LEDGER_PROTOCOL,
    rows: asSequence(record.rows, `${filePath}.rows`).map((row, index) =>
      parseTokenLedgerRow(row, `${filePath}.rows[${index}]`)
    )
  };
}

export function renderTokenLedgerDocument(document: TokenLedgerDocument): string {
  return `${TOKEN_LEDGER_HEADER}${document.rows.map(renderTokenLedgerRow).join('')}`;
}

function totalsToYaml(totals: TokenLedgerTotals): YamlMap {
  return { dispatches: totals.dispatches, ...usageToYaml(totals) };
}

function totalsFields(record: YamlMap, field: string): TokenLedgerTotals {
  return { dispatches: asTokenCount(record.dispatches, `${field}.dispatches`), ...parseUsage(record, field) };
}

function parseTotals(value: YamlNode, field: string): TokenLedgerTotals {
  const record = asMap(value, field);
  assertExactKeys(record, TOTALS_KEYS, field);
  return totalsFields(record, field);
}

function parseStepTotals(value: YamlNode, field: string): TokenLedgerStepTotals {
  const record = asMap(value, field);
  assertExactKeys(record, ['step', ...TOTALS_KEYS], field);
  return { step: asString(record.step, `${field}.step`), ...totalsFields(record, field) };
}

function parseAggregateEntry(value: YamlNode, field: string): TokenLedgerAggregateEntry {
  const record = asMap(value, field);
  assertExactKeys(record, ['target_key', 'completed_at', 'steps', 'totals'], field);
  return {
    targetKey: asString(record.target_key, `${field}.target_key`),
    completedAt: asString(record.completed_at, `${field}.completed_at`),
    steps: asSequence(record.steps, `${field}.steps`).map((step, index) =>
      parseStepTotals(step, `${field}.steps[${index}]`)
    ),
    totals: parseTotals(record.totals, `${field}.totals`)
  };
}

export function parseTokenLedgerAggregateDocument(raw: string, filePath: string): TokenLedgerAggregateDocument {
  const record = loadYamlMap(raw, filePath);
  assertExactKeys(record, ['protocol', 'targets'], filePath);
  if (record.protocol !== TOKEN_LEDGER_AGGREGATE_PROTOCOL)
    throw new Error(`Expected ${filePath}.protocol to be ${TOKEN_LEDGER_AGGREGATE_PROTOCOL}`);
  return {
    protocol: TOKEN_LEDGER_AGGREGATE_PROTOCOL,
    targets: asSequence(record.targets, `${filePath}.targets`).map((target, index) =>
      parseAggregateEntry(target, `${filePath}.targets[${index}]`)
    )
  };
}

export function renderTokenLedgerAggregateDocument(document: TokenLedgerAggregateDocument): string {
  return formatYaml({
    protocol: document.protocol,
    targets: document.targets.map((target) => ({
      target_key: target.targetKey,
      completed_at: target.completedAt,
      steps: target.steps.map((step) => ({ step: step.step, ...totalsToYaml(step) })),
      totals: totalsToYaml(target.totals)
    }))
  });
}
