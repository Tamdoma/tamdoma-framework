#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runCliCore } from '../cli/cli-core';
import { parseTokenLedgerDocument, renderTokenLedgerDocument } from '../token-ledger-codec';
import type { TokenLedgerJudgmentChildRow } from '../token-ledger-model';
import {
  TOKEN_LEDGER_PROTOCOL_V4,
  TOKEN_LEDGER_PROTOCOL_V5,
  isTokenLedgerJudgmentChildRow,
  tokenLedgerChildRollUp,
  tokenLedgerDispatchRows,
  tokenLedgerProtocolFor
} from '../token-ledger-model';
import { SPLIT_ROW, assert, seedLedger, throws } from './token-ledger-fixtures';

// The model is a role-named fixture value, not a vendor/model binding.
const JUDGMENT_ROW: TokenLedgerJudgmentChildRow = {
  step: 'check-review',
  slot: 'a',
  tier: 'judge',
  model: 'judge-binding',
  attempt: 1,
  outcome: 'accepted',
  costUsd: 0.31,
  taskBytes: 40960,
  spawnedAt: '2026-08-20T09:00:00.000Z',
  settledAt: '2026-08-20T09:08:00.000Z'
};

const SYNTHESIS_ROW: TokenLedgerJudgmentChildRow = {
  ...JUDGMENT_ROW,
  step: 'implementation-synthesize',
  slot: 'b',
  costUsd: 0.22,
  spawnedAt: '2026-08-20T09:10:00.000Z',
  settledAt: '2026-08-20T09:16:00.000Z'
};

function judgmentRowParams(row: TokenLedgerJudgmentChildRow): string {
  return JSON.stringify({
    step: row.step,
    slot: row.slot,
    tier: row.tier,
    model: row.model,
    attempt: row.attempt,
    outcome: row.outcome,
    ...(row.reason === undefined ? {} : { reason: row.reason }),
    cost_usd: row.costUsd,
    task_bytes: row.taskBytes,
    spawned_at: row.spawnedAt,
    settled_at: row.settledAt
  });
}

function runJudgmentCodecSelfTests(): void {
  const rows = [SPLIT_ROW, JUDGMENT_ROW, SYNTHESIS_ROW];
  assert(
    tokenLedgerProtocolFor(rows) === TOKEN_LEDGER_PROTOCOL_V5,
    'expected a judgment child row to lift the ledger protocol to v5'
  );
  const rendered = renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V5, rows });
  const parsed = parseTokenLedgerDocument(rendered, 'token-ledger.yaml');
  assert(
    JSON.stringify(parsed.rows[1]) === JSON.stringify(JUDGMENT_ROW) &&
      JSON.stringify(parsed.rows[2]) === JSON.stringify(SYNTHESIS_ROW),
    `expected a judgment-row round trip, got ${JSON.stringify(parsed.rows.slice(1))}`
  );
  assert(
    JSON.stringify(tokenLedgerDispatchRows(parsed.rows)) === JSON.stringify([SPLIT_ROW]),
    'expected judgment rows to stay out of the dispatch totals'
  );
  const rollUp = tokenLedgerChildRollUp(parsed.rows);
  assert(
    rollUp.children === 2 && rollUp.escalations === 0 && Math.abs(rollUp.costUsd - 0.53) < 1e-9,
    `expected judgment children in the child roll-up, got ${JSON.stringify(rollUp)}`
  );
  assert(
    parsed.rows.filter(isTokenLedgerJudgmentChildRow).length === 2,
    'expected the judgment guard to identify exactly the judgment rows'
  );
  // The marker is versioned: a v4 header cannot vouch for a row shape it predates.
  throws(
    () => parseTokenLedgerDocument(rendered.replace(TOKEN_LEDGER_PROTOCOL_V5, TOKEN_LEDGER_PROTOCOL_V4), 'ledger.yaml'),
    'expected a judgment row in a v4 ledger to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('step: check-review', 'step: unified-align'), 'l.yaml'),
    'expected a judgment row naming a non-judgment step to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('tier: judge', 'tier: supervisor'), 'l.yaml'),
    'expected a non-judge judgment child tier to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('slot: a', 'slot: c'), 'l.yaml'),
    'expected a judgment row naming an unknown slot to be rejected'
  );
}

// The judgment lane has no packet ladder: its steps legitimately recur across review cycles, so the
// append enforces only the row's own grammar and never a cross-row sequence, and it must not
// disturb the packet lane's ladder either.
function runJudgmentCliSelfTests(root: string): void {
  const logs: string[] = [];
  const log = (message: string): void => {
    logs.push(message);
  };
  const ledgerPath = path.join(root, 'issues', 'open', 'sample', 'token-ledger.yaml');
  seedLedger(root, path.join('issues', 'open', 'sample'), [SPLIT_ROW]);
  assert(
    runCliCore(['ledger-child-add', 'issue', 'sample', judgmentRowParams(JUDGMENT_ROW)], root, log) === 0,
    'expected a judgment child row write'
  );
  assert(
    logs[0].includes('"step":"check-review"') && logs[0].includes('"slot":"a"'),
    `expected the write result to name the judgment step and slot in ${logs[0]}`
  );
  assert(
    fs.readFileSync(ledgerPath, 'utf8').startsWith(`protocol: ${TOKEN_LEDGER_PROTOCOL_V5}`),
    'expected the first judgment row to lift the file to v5'
  );
  assert(
    runCliCore(
      ['ledger-child-add', 'issue', 'sample', judgmentRowParams({ ...JUDGMENT_ROW, slot: 'b', costUsd: 0.28 })],
      root,
      log
    ) === 0,
    'expected the peer seat of the same review cycle to record its own judgment child'
  );
  assert(
    runCliCore(
      [
        'ledger-child-add',
        'issue',
        'sample',
        JSON.stringify({
          step: 'implementation-execute',
          packet: 'P1',
          tier: 'implementer',
          model: 'implementer-binding',
          attempt: 1,
          outcome: 'accepted',
          cost_usd: 0.05,
          task_bytes: 2048,
          spawned_at: '2026-08-20T09:20:00.000Z',
          settled_at: '2026-08-20T09:25:00.000Z'
        })
      ],
      root,
      log
    ) === 0,
    'expected the packet ladder to open at P1 regardless of recorded judgment rows'
  );
  throws(
    () =>
      runCliCore(
        [
          'ledger-child-add',
          'issue',
          'sample',
          judgmentRowParams({
            ...JUDGMENT_ROW,
            outcome: 'escalated',
            reason: 'child produced a malformed review body'
          })
        ],
        root,
        log
      ),
    'expected a judgment escalation before attempt 3 without the infrastructure classification to be refused'
  );
  throws(
    () =>
      runCliCore(
        ['ledger-child-add', 'issue', 'sample', judgmentRowParams(JUDGMENT_ROW).replace('"slot":"a"', '"packet":"P2"')],
        root,
        log
      ),
    'expected a judgment step under a packet key to be refused'
  );
}

export function runTokenLedgerJudgmentChildSelfTests(root: string): void {
  runJudgmentCodecSelfTests();
  runJudgmentCliSelfTests(root);
}
