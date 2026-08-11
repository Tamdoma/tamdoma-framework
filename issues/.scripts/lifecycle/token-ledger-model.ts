#!/usr/bin/env bun

import type { RunStatusSlot } from './lifecycle-model';

export const TOKEN_LEDGER_PROTOCOL = 'token-ledger/v1' as const;

export const TOKEN_LEDGER_AGGREGATE_PROTOCOL = 'token-ledger-aggregate/v1' as const;

export const TOKEN_LEDGER_FILE_NAME = 'token-ledger.yaml';

// The runtime adapter always reports the context measure the driver already uses for its ceiling
// policy (claude: input + cache-read + cache-creation; pi: totalTokens). The component split is
// adapter-specific and stays absent rather than zero when the adapter cannot supply it.
export interface TokenLedgerUsage {
  contextTokens: number;
  inputTokens?: number;
  cacheReadTokens?: number;
  cacheCreationTokens?: number;
  outputTokens?: number;
}

export interface TokenLedgerRow extends TokenLedgerUsage {
  step: string;
  slot: RunStatusSlot;
  runtime: string;
  model?: string;
  dispatchedAt: string;
  verifiedAt: string;
}

export interface TokenLedgerDocument {
  protocol: typeof TOKEN_LEDGER_PROTOCOL;
  rows: readonly TokenLedgerRow[];
}

export interface TokenLedgerTotals extends TokenLedgerUsage {
  dispatches: number;
}

export interface TokenLedgerStepTotals extends TokenLedgerTotals {
  step: string;
}

export interface TokenLedgerAggregateEntry {
  targetKey: string;
  completedAt: string;
  steps: readonly TokenLedgerStepTotals[];
  totals: TokenLedgerTotals;
}

export interface TokenLedgerAggregateDocument {
  protocol: typeof TOKEN_LEDGER_AGGREGATE_PROTOCOL;
  targets: readonly TokenLedgerAggregateEntry[];
}

export const TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS = [
  'inputTokens',
  'cacheReadTokens',
  'cacheCreationTokens',
  'outputTokens'
] as const;

export type TokenLedgerOptionalUsageField = (typeof TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS)[number];

export function totalTokenLedgerUsage(usages: readonly TokenLedgerUsage[]): TokenLedgerTotals {
  return TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS.reduce<TokenLedgerTotals>(
    (totals, field) => {
      const present = usages.map((usage) => usage[field]).filter((value): value is number => value !== undefined);
      return present.length === 0 ? totals : { ...totals, [field]: present.reduce((sum, value) => sum + value, 0) };
    },
    {
      dispatches: usages.length,
      contextTokens: usages.reduce((sum, usage) => sum + usage.contextTokens, 0)
    }
  );
}

export function tokenLedgerStepTotals(rows: readonly TokenLedgerRow[]): readonly TokenLedgerStepTotals[] {
  return [...new Set(rows.map((row) => row.step))].map((step) => ({
    step,
    ...totalTokenLedgerUsage(rows.filter((row) => row.step === step))
  }));
}

export function tokenLedgerAggregateEntry(
  targetKey: string,
  rows: readonly [TokenLedgerRow, ...TokenLedgerRow[]]
): TokenLedgerAggregateEntry {
  const verifiedAt = rows.map((row) => row.verifiedAt).sort();
  return {
    targetKey,
    // Derived from the ledger itself so a repeated roll-up produces byte-identical content.
    completedAt: verifiedAt[verifiedAt.length - 1],
    steps: tokenLedgerStepTotals(rows),
    totals: totalTokenLedgerUsage(rows)
  };
}

export function rollUpTokenLedgerAggregate(
  document: TokenLedgerAggregateDocument,
  entry: TokenLedgerAggregateEntry
): TokenLedgerAggregateDocument {
  return {
    protocol: TOKEN_LEDGER_AGGREGATE_PROTOCOL,
    targets: [...document.targets.filter((target) => target.targetKey !== entry.targetKey), entry].sort((left, right) =>
      left.targetKey.localeCompare(right.targetKey)
    )
  };
}
