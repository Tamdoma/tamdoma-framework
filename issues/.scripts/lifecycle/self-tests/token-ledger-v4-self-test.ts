#!/usr/bin/env bun

// The v4 dispatch-row lift: the outcome marker that prices settled-but-unverified passes, the
// version it implies, and the guarantee that every earlier file still parses exactly as it did.

import { parseTokenLedgerDocument, renderTokenLedgerDocument } from '../token-ledger-codec';
import type { TokenLedgerRow } from '../token-ledger-model';
import {
  TOKEN_LEDGER_PROTOCOL_V1,
  TOKEN_LEDGER_PROTOCOL_V4,
  tokenLedgerDispatchRows,
  tokenLedgerProtocolFor
} from '../token-ledger-model';
import { AGGREGATE_ROW, SPLIT_ROW, assert, throws } from './token-ledger-fixtures';

const BLOCKED_ROW: TokenLedgerRow = { ...SPLIT_ROW, costUsd: 2.5, outcome: 'blocked' };

export function runTokenLedgerV4SelfTests(): void {
  assert(
    tokenLedgerProtocolFor([SPLIT_ROW, BLOCKED_ROW]) === TOKEN_LEDGER_PROTOCOL_V4,
    'expected one marked row anywhere in the file to lift the whole file to v4'
  );
  const rendered = renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V4, rows: [SPLIT_ROW, BLOCKED_ROW] });
  const parsed = tokenLedgerDispatchRows(parseTokenLedgerDocument(rendered, 'token-ledger.yaml').rows);
  assert(
    parsed.length === 2 && parsed[1].outcome === 'blocked' && parsed[1].costUsd === 2.5,
    'expected a v4 codec round trip carrying the v3 cost beside the v4 marker'
  );
  assert(parsed[0].outcome === undefined, 'expected an unmarked row to stay verified by absence');
  const v1 = renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V1, rows: [SPLIT_ROW, AGGREGATE_ROW] });
  assert(
    parseTokenLedgerDocument(v1, 'v1.yaml').rows.length === 2,
    'expected every file written before the marker to still parse'
  );
  throws(
    () => parseTokenLedgerDocument(v1.replace('slot: a', 'slot: a\n    outcome: blocked'), 'v1.yaml'),
    'expected a marked row under a pre-v4 header to be refused'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('outcome: blocked', 'outcome: verified'), 'unknown-outcome.yaml'),
    'expected an outcome outside the vocabulary to be refused rather than carried'
  );
}
