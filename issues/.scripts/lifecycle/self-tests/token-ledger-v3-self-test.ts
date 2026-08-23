#!/usr/bin/env bun

// The v3 dispatch-row lift: the two additive fields, the version marker they imply, and the two
// answers a reader may give about a version it does not know. Every earlier file must still parse
// exactly as it did, which is the whole reason the marker is derived from the row rather than counted.

import { parseTokenLedgerDocument, readTokenLedgerDocument, renderTokenLedgerDocument } from '../token-ledger-codec';
import type { TokenLedgerRow } from '../token-ledger-model';
import {
  TOKEN_LEDGER_BUDGET_REASON_PREFIX,
  TOKEN_LEDGER_PROTOCOL_V1,
  TOKEN_LEDGER_PROTOCOL_V3,
  isTokenLedgerBudgetReason,
  isTokenLedgerInfrastructureReason,
  tokenLedgerDispatchRows,
  tokenLedgerProtocolFor
} from '../token-ledger-model';
import { runCliCore } from '../cli/cli-core';
import { AGGREGATE_ROW, SPLIT_ROW, assert, throws } from './token-ledger-fixtures';

const V3_ROW: TokenLedgerRow = { ...SPLIT_ROW, riskResponse: 'escalate-effort', costUsd: 1.25 };

export function runTokenLedgerV3SelfTests(): void {
  runProtocolDerivationSelfTests();
  runRowRoundTripSelfTests();
  runBackwardReadSelfTests();
  runBudgetReasonSelfTests();
}

// The hand-delivered pass: a seed import the driver refused to dispatch, or a pre-authorized hand
// dispatch around a deadlock. It lands through the same verb and the same row rules, so the ledger
// prices every pass rather than only the ones the driver could run.
export function runTokenLedgerDispatchAddCliSelfTests(root: string): void {
  const logs: string[] = [];
  const log = (message: string): void => {
    logs.push(message);
  };
  const row = {
    step: 'seed-import-a',
    slot: 'a',
    runtime: 'claude',
    model: 'hand-delivered-model',
    context_tokens: 4200,
    cost_usd: 0.75,
    dispatched_at: '2026-08-19T09:00:00.000Z',
    verified_at: '2026-08-19T09:06:00.000Z'
  };
  assert(
    runCliCore(['ledger-dispatch-add', 'issue', 'sample', JSON.stringify(row)], root, log) === 0,
    'expected a hand-delivered pass to be ledgered through the verb'
  );
  assert(
    runCliCore(['token-report', 'issue', 'sample'], root, log) === 0 && logs[logs.length - 1].includes('seed-import-a'),
    `expected the hand-delivered pass to reach the report, got ${logs[logs.length - 1]}`
  );
  throws(
    () => runCliCore(['ledger-dispatch-add', 'issue', 'sample', JSON.stringify({ ...row, slot: 'c' })], root, log),
    'expected a row outside the slot vocabulary to be refused, not appended'
  );
  throws(
    () => runCliCore(['ledger-dispatch-add', 'issue', 'sample', JSON.stringify({ ...row, cost_usd: -1 })], root, log),
    'expected a negative dollar figure to be refused'
  );
}

// A file's version is what its rows require. Nothing counts it up, so a writer that knows only about
// older shapes cannot demote a file that already records a newer one.
function runProtocolDerivationSelfTests(): void {
  assert(
    tokenLedgerProtocolFor([SPLIT_ROW, AGGREGATE_ROW]) === TOKEN_LEDGER_PROTOCOL_V1,
    'expected plain dispatch rows to stay at v1'
  );
  assert(
    tokenLedgerProtocolFor([SPLIT_ROW, V3_ROW]) === TOKEN_LEDGER_PROTOCOL_V3,
    'expected one v3 field anywhere in the file to lift the whole file'
  );
  assert(
    tokenLedgerProtocolFor([{ ...SPLIT_ROW, costUsd: 0 }]) === TOKEN_LEDGER_PROTOCOL_V3,
    'expected a measured zero dollar delta to lift the file, because zero is a measurement'
  );
}

function runRowRoundTripSelfTests(): void {
  const rendered = renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V3, rows: [SPLIT_ROW, V3_ROW] });
  const parsed = tokenLedgerDispatchRows(parseTokenLedgerDocument(rendered, 'token-ledger.yaml').rows);
  assert(
    parsed.length === 2 &&
      parsed[1].riskResponse === 'escalate-effort' &&
      parsed[1].costUsd === 1.25 &&
      parsed[1].contextTokens === V3_ROW.contextTokens &&
      parsed[1].model === V3_ROW.model,
    'expected a v3 codec round trip'
  );
  assert(
    parsed[0].riskResponse === undefined && parsed[0].costUsd === undefined,
    'expected absent v3 fields to stay absent rather than default'
  );
  const v1 = renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V1, rows: [SPLIT_ROW] });
  throws(
    () => parseTokenLedgerDocument(v1.replace('slot: a', 'slot: a\n    risk_response: promote'), 'v1.yaml'),
    'expected a v3 field under a v1 header to be refused'
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V3, rows: [SPLIT_ROW] }).replace(
          'slot: a',
          'slot: a\n    risk_response: rethink'
        ),
        'unknown-response.yaml'
      ),
    'expected an unknown risk response to be refused rather than carried'
  );
}

// The two remedies a reader must keep apart: redeploy this reader, or repair the store.
function runBackwardReadSelfTests(): void {
  const v1 = renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V1, rows: [SPLIT_ROW, AGGREGATE_ROW] });
  const read = readTokenLedgerDocument(v1, 'v1.yaml');
  assert(
    read.verdict === 'current' && read.document.rows.length === 2,
    'expected every v1 file written before this change to still parse'
  );
  const future = readTokenLedgerDocument(v1.replace('token-ledger/v1', 'token-ledger/v9'), 'v9.yaml');
  assert(
    future.verdict === 'unsupported-future' && future.protocol === 'token-ledger/v9',
    'expected a newer protocol to read as unsupported-future, not malformed'
  );
  throws(
    () => readTokenLedgerDocument(v1.replace('token-ledger/v1', 'ledger/v1'), 'other.yaml'),
    'expected a marker that is not this store at all to stay a hard parse error'
  );
  throws(
    () => parseTokenLedgerDocument(v1.replace('token-ledger/v1', 'token-ledger/v9'), 'v9.yaml'),
    'expected the throwing reader to name the redeploy remedy for a future file'
  );
}

// The third failure classification. It is a `retried` outcome, not an early escalation: the child
// reached the model and did work, so the ladder continues at a different packet size.
function runBudgetReasonSelfTests(): void {
  assert(
    isTokenLedgerBudgetReason(`${TOKEN_LEDGER_BUDGET_REASON_PREFIX}turns 240/240 on a 68-file packet`),
    'expected the budget prefix to classify a budget exhaustion'
  );
  assert(
    !isTokenLedgerBudgetReason('acceptance command failed') &&
      !isTokenLedgerInfrastructureReason(`${TOKEN_LEDGER_BUDGET_REASON_PREFIX}turns 60/60`),
    'expected the three classifications to stay disjoint'
  );
}
