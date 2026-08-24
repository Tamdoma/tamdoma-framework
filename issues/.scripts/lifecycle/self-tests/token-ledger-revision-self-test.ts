#!/usr/bin/env bun

import {
  parseTokenLedgerChildRowParams,
  parseTokenLedgerDocument,
  renderTokenLedgerDocument
} from '../token-ledger-codec';
import type { TokenLedgerPacketChildRow } from '../token-ledger-model';
import { TOKEN_LEDGER_PROTOCOL_V5, TOKEN_LEDGER_PROTOCOL_V6, tokenLedgerProtocolFor } from '../token-ledger-model';
import { CHILD_ROW, P1_RETRIED_ROW, assert, throws } from './token-ledger-fixtures';

// The amended plan's P1: the same positional id re-cut by the next plan generation, so its ladder
// reopens at attempt 1 after the first generation's accepted row.
const AMENDED_ROW: TokenLedgerPacketChildRow = {
  step: 'implementation-execute',
  packet: 'P1',
  tier: 'implementer',
  revision: 2,
  model: 'implementer-binding',
  attempt: 1,
  outcome: 'accepted',
  costUsd: 0.05,
  taskBytes: 4096,
  spawnedAt: '2026-08-14T10:00:00.000Z',
  settledAt: '2026-08-14T10:05:00.000Z'
};

function renderRows(rows: readonly TokenLedgerPacketChildRow[]): string {
  return renderTokenLedgerDocument({ protocol: tokenLedgerProtocolFor(rows), rows });
}

function parses(rows: readonly TokenLedgerPacketChildRow[]): void {
  parseTokenLedgerDocument(renderRows(rows), 'l.yaml');
}

export function runTokenLedgerRevisionCodecSelfTests(): void {
  const reopened = parseTokenLedgerDocument(renderRows([CHILD_ROW, AMENDED_ROW]), 'l.yaml');
  assert(
    reopened.protocol === TOKEN_LEDGER_PROTOCOL_V6 && JSON.stringify(reopened.rows[1]) === JSON.stringify(AMENDED_ROW),
    `expected an amended revision to reopen a closed packet and lift the file to v6, got ${JSON.stringify(reopened)}`
  );
  parses([P1_RETRIED_ROW, AMENDED_ROW]);
  parses([
    AMENDED_ROW,
    { ...AMENDED_ROW, revision: 4, spawnedAt: '2026-08-14T10:06:00.000Z', settledAt: '2026-08-14T10:09:00.000Z' }
  ]);
  const cliRow = parseTokenLedgerChildRowParams(
    JSON.stringify({
      step: 'implementation-execute',
      packet: 'P1',
      revision: 2,
      tier: 'implementer',
      model: 'implementer-binding',
      attempt: 1,
      outcome: 'accepted',
      cost_usd: 0.05,
      task_bytes: 4096,
      spawned_at: '2026-08-14T10:00:00.000Z',
      settled_at: '2026-08-14T10:05:00.000Z'
    }),
    'ledger-child-add.params'
  );
  assert(
    JSON.stringify(cliRow) === JSON.stringify(AMENDED_ROW),
    `expected the CLI params path to accept a revision row, got ${JSON.stringify(cliRow)}`
  );
  throws(
    () =>
      parses([
        CHILD_ROW,
        AMENDED_ROW,
        { ...AMENDED_ROW, spawnedAt: '2026-08-14T10:06:00.000Z', settledAt: '2026-08-14T10:09:00.000Z' }
      ]),
    'expected a same-revision append after a closed amended ladder to be rejected'
  );
  throws(
    () =>
      parses([
        CHILD_ROW,
        AMENDED_ROW,
        { ...CHILD_ROW, spawnedAt: '2026-08-14T10:06:00.000Z', settledAt: '2026-08-14T10:09:00.000Z' }
      ]),
    'expected a revision regression to be rejected'
  );
  throws(
    () => parses([CHILD_ROW, { ...AMENDED_ROW, attempt: 2 }]),
    'expected an amended revision opening past attempt 1 to be rejected'
  );
  throws(
    () => parses([CHILD_ROW, { ...AMENDED_ROW, spawnedAt: '2026-08-14T09:03:00.000Z' }]),
    'expected an amended revision spawned before the superseded settle to be rejected'
  );
  throws(() => parses([{ ...CHILD_ROW, revision: 1 }]), 'expected an explicit revision 1 to be rejected');
  throws(
    () =>
      parseTokenLedgerDocument(
        renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V5, rows: [AMENDED_ROW] }),
        'l.yaml'
      ),
    'expected a revision key under a pre-v6 header to be rejected'
  );
}
