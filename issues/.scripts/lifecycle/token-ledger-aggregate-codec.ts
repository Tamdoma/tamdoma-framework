#!/usr/bin/env bun

// The roll-up document's own codec, split from `token-ledger-codec.ts`: the aggregate is a derived
// store with its own protocol marker, and nothing in the per-target ledger codec depends on it.

import { formatYaml } from './config-state-codec';
import type { YamlMap, YamlNode } from './run-status-protocol';
import { asMap, asString, assertExactKeys, loadYamlMap } from './run-status-protocol';
import type {
  TokenLedgerAggregateDocument,
  TokenLedgerAggregateEntry,
  TokenLedgerStepTotals,
  TokenLedgerTotals
} from './token-ledger-model';
import { TOKEN_LEDGER_AGGREGATE_PROTOCOL } from './token-ledger-model';
import { USAGE_YAML_KEYS, asSequence, asTokenCount, parseUsage, usageToYaml } from './token-ledger-codec';

const TOTALS_KEYS: readonly string[] = ['dispatches', 'context_tokens', ...Object.values(USAGE_YAML_KEYS)];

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
