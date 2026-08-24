#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runCliCore } from '../cli/cli-core';
import { TOKEN_LEDGER_HEADER, parseTokenLedgerDocument, renderTokenLedgerDocument } from '../token-ledger-codec';
import type { TokenLedgerPacketChildRow } from '../token-ledger-model';
import {
  TOKEN_LEDGER_PROTOCOL_V1,
  TOKEN_LEDGER_PROTOCOL_V2,
  isTokenLedgerChildRow,
  tokenLedgerChildRollUp,
  tokenLedgerDispatchRows
} from '../token-ledger-model';
import {
  AGGREGATE_ROW,
  CHILD_ROW,
  CONCURRENT_ROW,
  ESCALATED_EARLY_ROW,
  ESCALATED_ROW,
  P1_RETRIED_ROW,
  P1_RETRY_ROW,
  REOPENED_ROW,
  RETRIED_ROW,
  RETRIED_ROW_TWO,
  SPLIT_ROW,
  assert,
  seedLedger,
  throws
} from './token-ledger-fixtures';
import { runTokenLedgerJudgmentChildSelfTests } from './token-ledger-judgment-self-test';
import { runTokenLedgerRevisionCodecSelfTests } from './token-ledger-revision-self-test';

function runConcurrentPacketCodecSelfTests(): void {
  const overlapping = renderTokenLedgerDocument({
    protocol: TOKEN_LEDGER_PROTOCOL_V2,
    rows: [CHILD_ROW, CONCURRENT_ROW]
  });
  assert(
    parseTokenLedgerDocument(overlapping, 'token-ledger.yaml').rows.length === 2,
    'expected concurrent packets with overlapping lifetimes to parse'
  );
  const interleaved = renderTokenLedgerDocument({
    protocol: TOKEN_LEDGER_PROTOCOL_V2,
    rows: [P1_RETRIED_ROW, CONCURRENT_ROW, P1_RETRY_ROW]
  });
  assert(
    parseTokenLedgerDocument(interleaved, 'token-ledger.yaml').rows.length === 3,
    'expected a retry chain interleaved with a concurrent packet to parse'
  );
  // Rows append at settle, so an authorized parallel plan opens packets in settle order, not id
  // order: a later-numbered packet may open first and an earlier one after it.
  const settleOrdered = renderTokenLedgerDocument({
    protocol: TOKEN_LEDGER_PROTOCOL_V2,
    rows: [CONCURRENT_ROW, CHILD_ROW]
  });
  assert(
    parseTokenLedgerDocument(settleOrdered, 'token-ledger.yaml').rows.length === 2,
    'expected packets opened in settle order rather than id order to parse'
  );
  assert(
    parseTokenLedgerDocument(
      renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V2, rows: [CONCURRENT_ROW] }),
      'l.yaml'
    ).rows.length === 1,
    'expected a ledger whose first settled packet is not P1 to parse'
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        renderTokenLedgerDocument({
          protocol: TOKEN_LEDGER_PROTOCOL_V2,
          rows: [CHILD_ROW, { ...CONCURRENT_ROW, attempt: 2 }]
        }),
        'l.yaml'
      ),
    'expected a new packet opening past attempt 1 to be rejected'
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        renderTokenLedgerDocument({
          protocol: TOKEN_LEDGER_PROTOCOL_V2,
          rows: [CHILD_ROW, CONCURRENT_ROW, P1_RETRY_ROW]
        }),
        'l.yaml'
      ),
    'expected a row appended to a closed packet to be rejected even when packets interleave'
  );
}

export function runTokenLedgerChildCodecSelfTests(): void {
  runTokenLedgerRevisionCodecSelfTests();
  const rendered = renderTokenLedgerDocument({
    protocol: TOKEN_LEDGER_PROTOCOL_V2,
    rows: [SPLIT_ROW, CHILD_ROW, RETRIED_ROW, RETRIED_ROW_TWO, ESCALATED_ROW]
  });
  const parsed = parseTokenLedgerDocument(rendered, 'token-ledger.yaml');
  assert(
    JSON.stringify(parsed.rows[1]) === JSON.stringify(CHILD_ROW),
    `expected a child-row round trip, got ${JSON.stringify(parsed.rows[1])}`
  );
  assert(
    JSON.stringify(tokenLedgerDispatchRows(parsed.rows)) === JSON.stringify([SPLIT_ROW]),
    'expected child rows to stay out of the dispatch totals'
  );
  const rollUp = tokenLedgerChildRollUp(parsed.rows);
  assert(
    rollUp.children === 4 && rollUp.escalations === 1 && Math.abs(rollUp.costUsd - 0.4312) < 1e-9,
    `expected a child roll-up over the child rows alone, got ${JSON.stringify(rollUp)}`
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('outcome: accepted', 'outcome: retired'), 'token-ledger.yaml'),
    'expected an unknown child outcome to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('cost_usd: 0.0412', 'cost_usd: -1'), 'token-ledger.yaml'),
    'expected a negative cost to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('packet: P1', 'packet_id: P1'), 'token-ledger.yaml'),
    'expected an unknown child field to be rejected'
  );
  runChildRowValidationSelfTests(rendered);
  runFastEscalationCodecSelfTests();
  runConcurrentPacketCodecSelfTests();
  // v1 never carried child rows, so one appearing there is a broken file, not a newer one.
  throws(
    () => parseTokenLedgerDocument(rendered.replace(TOKEN_LEDGER_PROTOCOL_V2, TOKEN_LEDGER_PROTOCOL_V1), 'ledger.yaml'),
    'expected a child row in a v1 ledger to be rejected'
  );
  // Old ledgers keep parsing byte for byte: v1 is still what the dispatch append writes.
  const legacy = renderTokenLedgerDocument({
    protocol: TOKEN_LEDGER_PROTOCOL_V1,
    rows: [SPLIT_ROW, AGGREGATE_ROW]
  });
  assert(legacy.startsWith(TOKEN_LEDGER_HEADER), 'expected a v1 document to render the shipped header');
  assert(
    parseTokenLedgerDocument(legacy, 'token-ledger.yaml').rows.length === 2,
    'expected a child-free ledger to stay v1 and remain readable'
  );
}

// The row's own rules, enforced where the lane writes rather than trusted from it.
function runChildRowValidationSelfTests(rendered: string): void {
  throws(
    () => parseTokenLedgerDocument(rendered.replace('step: implementation-execute', 'step: check-review'), 'l.yaml'),
    'expected a child row naming another step to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('packet: P1', 'packet: first'), 'l.yaml'),
    'expected a packet id outside P<n> to be rejected'
  );
  throws(
    () =>
      parseTokenLedgerDocument(rendered.replace("spawned_at: '2026-08-14T09:00:00.000Z'", 'spawned_at: today'), 'l'),
    'expected a non-timestamp spawned_at to be rejected'
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        rendered.replace("settled_at: '2026-08-14T09:06:00.000Z'", "settled_at: '2026-08-14T08:00:00.000Z'"),
        'l'
      ),
    'expected a settled_at before its spawned_at to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('attempt: 1', 'attempt: 0'), 'l.yaml'),
    'expected an attempt below 1 to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('outcome: retried', 'outcome: accepted'), 'l.yaml'),
    'expected an accepted row to reject a failure reason'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('reason: acceptance failed on attempt 1\n', ''), 'l.yaml'),
    'expected a non-accepted row without a reason to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('tier: implementer', 'tier: consultant'), 'l.yaml'),
    'expected a non-implementer child tier to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('model: implementer-binding', 'model: '), 'l.yaml'),
    'expected an empty child model to be rejected'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('outcome: retried', 'outcome: escalated'), 'l.yaml'),
    'expected escalation before attempt 3 without the infrastructure classification to be rejected'
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        rendered.replace("spawned_at: '2026-08-14T09:12:00.000Z'", "spawned_at: '2026-08-14T09:10:30.000Z'"),
        'l'
      ),
    'expected retry timestamps to be ordered by parsed instants'
  );
}

// A file written before fast escalation existed: the full funded ladder closing on an attempt-3
// escalation whose reason carries no classification. It must still parse byte for byte.
const HISTORICAL_LADDER_LEDGER = `protocol: token-ledger/v2
rows:
  - step: implementation-execute
    packet: P1
    tier: implementer
    model: implementer-binding
    attempt: 1
    outcome: retried
    reason: acceptance failed on attempt 1
    cost_usd: 0.12
    task_bytes: 2048
    spawned_at: '2026-08-14T09:10:00.000Z'
    settled_at: '2026-08-14T09:11:00.000Z'
  - step: implementation-execute
    packet: P1
    tier: implementer
    model: implementer-binding
    attempt: 2
    outcome: retried
    reason: acceptance failed on attempt 2
    cost_usd: 0.13
    task_bytes: 2048
    spawned_at: '2026-08-14T09:12:00.000Z'
    settled_at: '2026-08-14T09:13:00.000Z'
  - step: implementation-execute
    packet: P1
    tier: implementer
    model: implementer-binding
    attempt: 3
    outcome: escalated
    reason: acceptance failed on both retries; supervisor takeover follows
    cost_usd: 0.14
    task_bytes: 2048
    spawned_at: '2026-08-14T09:14:00.000Z'
    settled_at: '2026-08-14T09:15:00.000Z'
`;

function runFastEscalationCodecSelfTests(): void {
  const rendered = renderTokenLedgerDocument({
    protocol: TOKEN_LEDGER_PROTOCOL_V2,
    rows: [CHILD_ROW, RETRIED_ROW, RETRIED_ROW_TWO, ESCALATED_ROW, ESCALATED_EARLY_ROW]
  });
  const parsed = parseTokenLedgerDocument(rendered, 'token-ledger.yaml');
  assert(
    JSON.stringify(parsed.rows[4]) === JSON.stringify(ESCALATED_EARLY_ROW),
    `expected an attempt-1 infrastructure escalation to round trip, got ${JSON.stringify(parsed.rows[4])}`
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        rendered.replace(`reason: '${ESCALATED_EARLY_ROW.reason}'`, 'reason: child produced a wrong diff'),
        'token-ledger.yaml'
      ),
    'expected an attempt-1 escalation without the infrastructure prefix to be rejected'
  );
  // The ladder is unchanged for semantic failures: a retry still cannot be recorded at attempt 3.
  throws(
    () =>
      parseTokenLedgerDocument(
        rendered.replace('attempt: 3\n    outcome: escalated', 'attempt: 3\n    outcome: retried'),
        'l.yaml'
      ),
    'expected a retried row at attempt 3 to be rejected'
  );
  const historical = parseTokenLedgerDocument(HISTORICAL_LADDER_LEDGER, 'token-ledger.yaml');
  assert(
    historical.rows.length === 3 && historical.rows.every(isTokenLedgerChildRow),
    'expected the historical attempt-3 escalation ladder to keep parsing'
  );
  runInfrastructureReopenSelfTests();
}

// An infrastructure-escalated packet reopens with a fresh ladder once its environmental cause is
// repaired; an accepted packet and a semantic escalation stay closed.
function runInfrastructureReopenSelfTests(): void {
  const baseRows = [CHILD_ROW, RETRIED_ROW, RETRIED_ROW_TWO, ESCALATED_ROW, ESCALATED_EARLY_ROW];
  const render = (rows: readonly TokenLedgerPacketChildRow[]): string =>
    renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V2, rows: [...baseRows, ...rows] });
  assert(
    parseTokenLedgerDocument(render([REOPENED_ROW]), 'token-ledger.yaml').rows.length === 6,
    'expected an infrastructure-escalated packet to reopen at attempt 1 after recovery'
  );
  throws(
    () => parseTokenLedgerDocument(render([{ ...REOPENED_ROW, attempt: 2 }]), 'token-ledger.yaml'),
    'expected a reopen to restart the ladder at attempt 1, not continue the closed chain'
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        render([
          REOPENED_ROW,
          { ...REOPENED_ROW, spawnedAt: '2026-08-14T09:30:00.000Z', settledAt: '2026-08-14T09:31:00.000Z' }
        ]),
        'token-ledger.yaml'
      ),
    'expected an accepted reopen to close the packet again'
  );
  throws(
    () => parseTokenLedgerDocument(render([{ ...REOPENED_ROW, packet: ESCALATED_ROW.packet }]), 'token-ledger.yaml'),
    'expected a semantically escalated packet to stay closed'
  );
}

function childRowParams(row: TokenLedgerPacketChildRow): string {
  return JSON.stringify({
    step: row.step,
    packet: row.packet,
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

// The locked append's ordering rules read the packet as closed by an attempt-1 escalation exactly as
// they read it closed by an accepted or attempt-3 row: nothing follows it, and the next packet opens.
function runFastEscalationCliSelfTests(root: string, log: (message: string) => void, logs: string[]): void {
  assert(
    runCliCore(['ledger-child-add', 'issue', 'sample', childRowParams(ESCALATED_EARLY_ROW)], root, log) === 0,
    'expected an attempt-1 infrastructure escalation to be recorded'
  );
  throws(
    () =>
      runCliCore(
        [
          'ledger-child-add',
          'issue',
          'sample',
          childRowParams({
            ...ESCALATED_EARLY_ROW,
            attempt: 2,
            outcome: 'retried',
            reason: 'acceptance failed on attempt 2',
            spawnedAt: '2026-08-14T09:16:30.000Z',
            settledAt: '2026-08-14T09:16:40.000Z'
          })
        ],
        root,
        log
      ),
    'expected a row after an attempt-1 escalation to be refused'
  );
  assert(runCliCore(['token-report', 'issue', 'sample'], root, log) === 0, 'expected the fast-escalation report');
  assert(
    logs[logs.length - 1].includes('"children":5') && logs[logs.length - 1].includes('"escalations":2'),
    `expected the fast escalation in the child rollup, got ${logs[logs.length - 1]}`
  );
  throws(
    () =>
      runCliCore(
        [
          'ledger-child-add',
          'issue',
          'sample',
          childRowParams({
            ...ESCALATED_EARLY_ROW,
            packet: 'P4',
            reason: 'child produced an out-of-scope diff',
            spawnedAt: '2026-08-14T09:17:00.000Z',
            settledAt: '2026-08-14T09:17:10.000Z'
          })
        ],
        root,
        log
      ),
    'expected an attempt-1 escalation without the infrastructure classification to be refused'
  );
  assert(
    runCliCore(
      [
        'ledger-child-add',
        'issue',
        'sample',
        childRowParams({
          ...CHILD_ROW,
          packet: 'P4',
          spawnedAt: '2026-08-14T09:18:00.000Z',
          settledAt: '2026-08-14T09:19:00.000Z'
        })
      ],
      root,
      log
    ) === 0,
    'expected the packet after a fast escalation to open at attempt 1'
  );
}

// The parallel-plan shape at the CLI boundary: the next packet spawns before the previous packet
// settled, and the locked append records it with its true timestamps. Settle order also decides
// which packet's row lands first, so a later-numbered packet may open while an earlier one is
// still in flight.
function runConcurrentPacketCliSelfTest(root: string, log: (message: string) => void): void {
  assert(
    runCliCore(
      [
        'ledger-child-add',
        'issue',
        'sample',
        childRowParams({
          ...CHILD_ROW,
          packet: 'P5',
          spawnedAt: '2026-08-14T09:18:30.000Z',
          settledAt: '2026-08-14T09:20:00.000Z'
        })
      ],
      root,
      log
    ) === 0,
    'expected a concurrent packet overlapping the previous lifetime to be recorded'
  );
  assert(
    runCliCore(
      [
        'ledger-child-add',
        'issue',
        'sample',
        childRowParams({
          ...CHILD_ROW,
          packet: 'P7',
          spawnedAt: '2026-08-14T09:20:30.000Z',
          settledAt: '2026-08-14T09:21:00.000Z'
        })
      ],
      root,
      log
    ) === 0,
    'expected a later-numbered packet to open while an earlier one is still in flight'
  );
  throws(
    () =>
      runCliCore(
        [
          'ledger-child-add',
          'issue',
          'sample',
          childRowParams({
            ...CHILD_ROW,
            packet: 'P6',
            attempt: 2,
            spawnedAt: '2026-08-14T09:21:30.000Z',
            settledAt: '2026-08-14T09:22:00.000Z'
          })
        ],
        root,
        log
      ),
    'expected a new packet opening past attempt 1 to be refused'
  );
}

export function runTokenLedgerChildCliSelfTests(root: string): void {
  const logs: string[] = [];
  const log = (message: string): void => {
    logs.push(message);
  };
  const ledgerPath = path.join(root, 'issues', 'open', 'sample', 'token-ledger.yaml');
  seedLedger(root, path.join('issues', 'open', 'sample'), [SPLIT_ROW]);
  const before = fs.readFileSync(ledgerPath, 'utf8');
  assert(
    runCliCore(['ledger-child-add', 'issue', 'sample', childRowParams(CHILD_ROW)], root, log) === 0,
    'expected a child row write'
  );
  assert(logs[0].includes('"packet":"P1"'), `expected the write result to name the packet in ${logs[0]}`);
  const after = fs.readFileSync(ledgerPath, 'utf8');
  assert(
    after.startsWith(`protocol: ${TOKEN_LEDGER_PROTOCOL_V2}`) &&
      after.includes(before.slice(TOKEN_LEDGER_HEADER.length)),
    `expected the first child row to lift the protocol and keep the dispatch rows, got ${after}`
  );
  assert(runCliCore(['token-report', 'issue', 'sample'], root, log) === 0, 'expected a per-issue token report');
  assert(
    logs[1].includes('"children":{"children":1,"costUsd":0.0412,"escalations":0}') &&
      logs[1].includes('"contextTokens":60'),
    `expected the child rollup beside the dispatch totals in ${logs[1]}`
  );
  throws(
    () => runCliCore(['ledger-child-add', 'issue', 'sample', '{"packet":"P2"}'], root, log),
    'expected an incomplete child row to be refused'
  );
  assert(
    runCliCore(['ledger-child-add', 'issue', 'sample', childRowParams(RETRIED_ROW)], root, log) === 0,
    'expected the first failed attempt to be recorded'
  );
  assert(
    runCliCore(['ledger-child-add', 'issue', 'sample', childRowParams(RETRIED_ROW_TWO)], root, log) === 0,
    'expected the second failed attempt to be recorded'
  );
  assert(
    runCliCore(['ledger-child-add', 'issue', 'sample', childRowParams(ESCALATED_ROW)], root, log) === 0,
    'expected the third child attempt to record escalation'
  );
  assert(runCliCore(['token-report', 'issue', 'sample'], root, log) === 0, 'expected the escalated child report');
  assert(
    logs[logs.length - 1].includes('"children":{"children":4,"costUsd":0.4312,"escalations":1}'),
    `expected the three-attempt sequence in the child rollup, got ${logs[logs.length - 1]}`
  );
  throws(
    () => runCliCore(['ledger-child-add', 'issue', 'sample', childRowParams(ESCALATED_ROW)], root, log),
    'expected a row after escalation to be refused'
  );
  throws(
    () =>
      runCliCore(
        [
          'ledger-child-add',
          'issue',
          'sample',
          childRowParams({ ...CHILD_ROW, packet: 'P3' }).replace('"attempt":1', '"attempt":99')
        ],
        root,
        log
      ),
    'expected attempt 99 to be refused'
  );
  runFastEscalationCliSelfTests(root, log, logs);
  runConcurrentPacketCliSelfTest(root, log);
  // The pre-lane ledger shape still reports, and reports zero children.
  seedLedger(root, path.join('issues', 'open', 'sample'), [SPLIT_ROW, AGGREGATE_ROW]);
  assert(runCliCore(['token-report', 'issue', 'sample'], root, log) === 0, 'expected an old ledger to report');
  assert(
    logs[logs.length - 1].includes('"children":{"children":0,"costUsd":0,"escalations":0}'),
    `expected a child-free ledger to report an empty rollup in ${logs[logs.length - 1]}`
  );
  runTokenLedgerJudgmentChildSelfTests(root);
}
