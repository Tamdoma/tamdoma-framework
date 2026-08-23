#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { renderTokenLedgerDocument } from '../token-ledger-codec';
import type { TokenLedgerEntry, TokenLedgerPacketChildRow, TokenLedgerRow } from '../token-ledger-model';
import { tokenLedgerProtocolFor } from '../token-ledger-model';

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function throws(operation: () => void, message: string): void {
  try {
    operation();
  } catch {
    return;
  }
  throw new Error(message);
}

export const SPLIT_ROW: TokenLedgerRow = {
  step: 'planning.position.a',
  slot: 'a',
  runtime: 'runtime-a',
  model: 'model-binding',
  contextTokens: 60,
  inputTokens: 10,
  cacheReadTokens: 30,
  cacheCreationTokens: 20,
  outputTokens: 5,
  dispatchedAt: '2026-08-07T10:00:00.000Z',
  verifiedAt: '2026-08-07T10:04:00.000Z'
};

// An aggregate-only runtime leaves every component field absent rather than recording zeroes.
export const AGGREGATE_ROW: TokenLedgerRow = {
  step: 'planning.position.b',
  slot: 'b',
  runtime: 'runtime-b',
  contextTokens: 100,
  dispatchedAt: '2026-08-07T10:01:00.000Z',
  verifiedAt: '2026-08-07T10:06:00.000Z'
};

export function seedLedger(root: string, artifactRepoPath: string, rows: readonly TokenLedgerEntry[]): void {
  fs.writeFileSync(
    path.join(root, artifactRepoPath, 'token-ledger.yaml'),
    renderTokenLedgerDocument({ protocol: tokenLedgerProtocolFor(rows), rows }),
    'utf8'
  );
}

// The model is a role-named fixture value, not a vendor/model binding.
export const CHILD_ROW: TokenLedgerPacketChildRow = {
  step: 'implementation-execute',
  packet: 'P1',
  tier: 'implementer',
  model: 'implementer-binding',
  attempt: 1,
  outcome: 'accepted',
  costUsd: 0.0412,
  taskBytes: 2048,
  spawnedAt: '2026-08-14T09:00:00.000Z',
  settledAt: '2026-08-14T09:06:00.000Z'
};

export const RETRIED_ROW: TokenLedgerPacketChildRow = {
  step: 'implementation-execute',
  packet: 'P2',
  tier: 'implementer',
  model: 'implementer-binding',
  attempt: 1,
  outcome: 'retried',
  reason: 'acceptance failed on attempt 1',
  costUsd: 0.12,
  taskBytes: 2048,
  spawnedAt: '2026-08-14T09:10:00.000Z',
  settledAt: '2026-08-14T09:11:00.000Z'
};

export const RETRIED_ROW_TWO: TokenLedgerPacketChildRow = {
  ...RETRIED_ROW,
  attempt: 2,
  reason: 'acceptance failed on attempt 2',
  costUsd: 0.13,
  spawnedAt: '2026-08-14T09:12:00.000Z',
  settledAt: '2026-08-14T09:13:00.000Z'
};

export const ESCALATED_ROW: TokenLedgerPacketChildRow = {
  ...RETRIED_ROW,
  attempt: 3,
  outcome: 'escalated',
  reason: 'acceptance failed on both retries; supervisor takeover follows',
  costUsd: 0.14,
  spawnedAt: '2026-08-14T09:14:00.000Z',
  settledAt: '2026-08-14T09:15:00.000Z'
};

// The fast-escalation row: a child that died of infrastructure at attempt 1 ends the packet there,
// because a fresh child on identical input re-rolls nothing.
export const ESCALATED_EARLY_ROW: TokenLedgerPacketChildRow = {
  step: 'implementation-execute',
  packet: 'P3',
  tier: 'implementer',
  model: 'implementer-binding',
  attempt: 1,
  outcome: 'escalated',
  reason: 'infrastructure: child produced no diff; model stopped with a sampling infrastructure error',
  costUsd: 0.01,
  taskBytes: 2048,
  spawnedAt: '2026-08-14T09:16:00.000Z',
  settledAt: '2026-08-14T09:16:01.000Z'
};

// The recovery shape: the environmental cause behind an infrastructure escalation was repaired, so
// the packet reopens with a fresh ladder at attempt 1.
export const REOPENED_ROW: TokenLedgerPacketChildRow = {
  step: 'implementation-execute',
  packet: 'P3',
  tier: 'implementer',
  model: 'implementer-binding',
  attempt: 1,
  outcome: 'accepted',
  costUsd: 0.196,
  taskBytes: 2048,
  spawnedAt: '2026-08-14T09:20:00.000Z',
  settledAt: '2026-08-14T09:25:00.000Z'
};

// The parallel-plan shape: a packet whose lifetime overlaps the previous packet's, exactly what a
// serial cross-row time assertion can never admit in either append order.
export const CONCURRENT_ROW: TokenLedgerPacketChildRow = {
  ...CHILD_ROW,
  packet: 'P2',
  costUsd: 0.05,
  spawnedAt: '2026-08-14T09:01:00.000Z',
  settledAt: '2026-08-14T09:08:00.000Z'
};

export const P1_RETRIED_ROW: TokenLedgerPacketChildRow = {
  ...CHILD_ROW,
  outcome: 'retried',
  reason: 'acceptance failed on attempt 1',
  settledAt: '2026-08-14T09:02:00.000Z'
};

export const P1_RETRY_ROW: TokenLedgerPacketChildRow = {
  ...CHILD_ROW,
  attempt: 2,
  spawnedAt: '2026-08-14T09:02:30.000Z',
  settledAt: '2026-08-14T09:07:00.000Z'
};
