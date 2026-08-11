#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runCliCore } from '../cli/cli-core';
import { createFixtureRepo } from '../self-test-support';
import {
  TOKEN_LEDGER_HEADER,
  parseTokenLedgerAggregateDocument,
  parseTokenLedgerDocument,
  renderTokenLedgerAggregateDocument,
  renderTokenLedgerDocument,
  renderTokenLedgerRow
} from '../token-ledger-codec';
import type { TokenLedgerRow } from '../token-ledger-model';
import {
  TOKEN_LEDGER_AGGREGATE_PROTOCOL,
  rollUpTokenLedgerAggregate,
  tokenLedgerAggregateEntry,
  tokenLedgerStepTotals,
  totalTokenLedgerUsage
} from '../token-ledger-model';
import { readTokenLedgerAggregate, reportAllTokenLedgers, rollUpTokenLedger } from '../token-ledger-store';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function throws(operation: () => void, message: string): void {
  try {
    operation();
  } catch {
    return;
  }
  throw new Error(message);
}

const CLAUDE_ROW: TokenLedgerRow = {
  step: 'planning.position.a',
  slot: 'a',
  runtime: 'claude',
  model: 'claude-opus',
  contextTokens: 60,
  inputTokens: 10,
  cacheReadTokens: 30,
  cacheCreationTokens: 20,
  outputTokens: 5,
  dispatchedAt: '2026-08-07T10:00:00.000Z',
  verifiedAt: '2026-08-07T10:04:00.000Z'
};

// pi reports one aggregate token count, so every component field must stay absent rather than zero.
const PI_ROW: TokenLedgerRow = {
  step: 'planning.position.b',
  slot: 'b',
  runtime: 'pi',
  contextTokens: 100,
  dispatchedAt: '2026-08-07T10:01:00.000Z',
  verifiedAt: '2026-08-07T10:06:00.000Z'
};

function seedLedger(root: string, artifactRepoPath: string, rows: readonly TokenLedgerRow[]): void {
  fs.writeFileSync(
    path.join(root, artifactRepoPath, 'token-ledger.yaml'),
    renderTokenLedgerDocument({ protocol: 'token-ledger/v1', rows }),
    'utf8'
  );
}

function runCodecSelfTests(): void {
  const rendered = renderTokenLedgerDocument({ protocol: 'token-ledger/v1', rows: [CLAUDE_ROW, PI_ROW] });
  const parsed = parseTokenLedgerDocument(rendered, 'token-ledger.yaml');
  assert(JSON.stringify(parsed.rows) === JSON.stringify([CLAUDE_ROW, PI_ROW]), 'expected a codec round trip');
  assert(!rendered.includes('input_tokens: 0'), 'expected absent components never to be rendered as zero');
  assert(
    parsed.rows[1].inputTokens === undefined && parsed.rows[1].outputTokens === undefined,
    'expected absent optional fields to stay absent through the round trip'
  );
  // The append path writes the header once, then one rendered row per dispatch.
  assert(
    rendered === `${TOKEN_LEDGER_HEADER}${renderTokenLedgerRow(CLAUDE_ROW)}${renderTokenLedgerRow(PI_ROW)}`,
    'expected the document render to equal header plus appended rows'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('token-ledger/v1', 'token-ledger/v0'), 'token-ledger.yaml'),
    'expected protocol rejection'
  );
  throws(
    () => parseTokenLedgerDocument(`${rendered}    total_tokens: 3\n`, 'token-ledger.yaml'),
    'expected unexpected-field rejection'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('context_tokens: 60', 'context_tokens: -1'), 'token-ledger.yaml'),
    'expected negative token rejection'
  );
  throws(
    () => parseTokenLedgerDocument(rendered.replace('slot: a', 'slot: c'), 'token-ledger.yaml'),
    'expected slot rejection'
  );
}

function runTotalsSelfTests(): void {
  const totals = totalTokenLedgerUsage([CLAUDE_ROW, PI_ROW, { ...CLAUDE_ROW, contextTokens: 5, outputTokens: 1 }]);
  assert(totals.dispatches === 3 && totals.contextTokens === 165, 'expected context totals across every row');
  assert(totals.inputTokens === 20 && totals.outputTokens === 6, 'expected component totals over supplying rows only');
  assert(
    totalTokenLedgerUsage([PI_ROW]).inputTokens === undefined,
    'expected a component total to stay absent when no row supplies it'
  );
  const steps = tokenLedgerStepTotals([CLAUDE_ROW, PI_ROW, { ...CLAUDE_ROW, contextTokens: 5 }]);
  assert(steps.length === 2, 'expected one entry per semantic step key');
  assert(
    steps[0].step === 'planning.position.a' && steps[0].dispatches === 2 && steps[0].contextTokens === 65,
    'expected per-step totals to sum repeated dispatches of the same step'
  );
}

function runAggregateCodecSelfTests(): void {
  const document = rollUpTokenLedgerAggregate(
    { protocol: TOKEN_LEDGER_AGGREGATE_PROTOCOL, targets: [] },
    tokenLedgerAggregateEntry('issue:sample', [CLAUDE_ROW, PI_ROW])
  );
  assert(document.targets[0].completedAt === PI_ROW.verifiedAt, 'expected the latest verified row to date the entry');
  const rendered = renderTokenLedgerAggregateDocument(document);
  assert(
    JSON.stringify(parseTokenLedgerAggregateDocument(rendered, 'token-ledger.yaml')) === JSON.stringify(document),
    'expected an aggregate codec round trip'
  );
  const replaced = rollUpTokenLedgerAggregate(document, tokenLedgerAggregateEntry('issue:sample', [CLAUDE_ROW]));
  assert(replaced.targets.length === 1, 'expected a repeated roll-up to replace rather than append its entry');
  assert(replaced.targets[0].totals.contextTokens === 60, 'expected the replacement entry to carry the fresh totals');
}

function runRollUpSelfTests(root: string): void {
  seedLedger(root, path.join('issues', 'open', 'sample'), [CLAUDE_ROW, PI_ROW]);
  const first = rollUpTokenLedger({ execRoot: root, locator: { target: 'issue', slug: 'sample' } });
  assert(first.outcome === 'rolled-up' && first.targetKey === 'issue:sample', 'expected the issue ledger to roll up');
  const aggregatePath = path.join(root, 'issues', 'token-ledger.yaml');
  const afterFirst = fs.readFileSync(aggregatePath, 'utf8');
  rollUpTokenLedger({ execRoot: root, locator: { target: 'issue', slug: 'sample' } });
  assert(fs.readFileSync(aggregatePath, 'utf8') === afterFirst, 'expected a repeated roll-up to be byte identical');
  assert(
    readTokenLedgerAggregate(root).targets.length === 1 &&
      readTokenLedgerAggregate(root).targets[0].totals.contextTokens === 160,
    'expected no double counting across repeated roll-ups'
  );
  fs.rmSync(path.join(root, 'issues', 'open', 'sample', 'token-ledger.yaml'));
  const afterCleanup = rollUpTokenLedger({ execRoot: root, locator: { target: 'issue', slug: 'sample' } });
  assert(afterCleanup.outcome === 'absent', 'expected a consumed ledger to roll up as absent');
  assert(
    readTokenLedgerAggregate(root).targets.length === 1,
    'expected a post-cleanup roll-up rerun to preserve the durable entry'
  );
}

function runReportSelfTests(root: string): void {
  const logs: string[] = [];
  const log = (message: string): void => {
    logs.push(message);
  };
  seedLedger(root, path.join('issues', 'open', 'sample'), [CLAUDE_ROW, PI_ROW]);
  seedLedger(root, path.join('issues', 'open', 'series', '01-sample'), [CLAUDE_ROW]);
  assert(runCliCore(['token-report', 'issue', 'sample'], root, log) === 0, 'expected a per-issue token report');
  assert(
    logs[0].includes('"targetKey":"issue:sample"') &&
      logs[0].includes('"step":"planning.position.a"') &&
      logs[0].includes('"contextTokens":160'),
    `expected per-step rows and totals in ${logs[0]}`
  );
  assert(runCliCore(['token-report', '--all'], root, log) === 0, 'expected an --all report');
  const all = reportAllTokenLedgers(root);
  assert(
    all.targets.some((target) => target.targetKey === 'issue:sample') &&
      all.targets.some((target) => target.targetKey === 'series:series:sample'),
    `expected --all to aggregate the durable file plus open ledgers: ${JSON.stringify(all.targets)}`
  );
  assert(all.totals.contextTokens === 220, 'expected --all totals to sum rolled-up and open targets exactly once');
  assert(all.totals.dispatches === 3, 'expected --all totals to sum dispatches across targets, not count targets');
  throws(() => runCliCore(['token-report'], root, log), 'expected usage rejection without a target');
  throws(() => runCliCore(['token-rollup', '--all'], root, log), 'expected roll-up to reject --all');
}

function runEmptyRepositorySelfTests(): void {
  const { root } = createFixtureRepo();
  try {
    const logs: string[] = [];
    assert(
      runCliCore(['token-report', '--all'], root, (message) => logs.push(message)) === 0,
      'expected an empty report to exit 0'
    );
    assert(logs[0].includes('"targets":[]'), `expected an empty report in ${logs[0]}`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

export function runTokenLedgerSelfTests(): void {
  runCodecSelfTests();
  runTotalsSelfTests();
  runAggregateCodecSelfTests();
  const { root } = createFixtureRepo();
  try {
    runRollUpSelfTests(root);
    runReportSelfTests(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  runEmptyRepositorySelfTests();
}
