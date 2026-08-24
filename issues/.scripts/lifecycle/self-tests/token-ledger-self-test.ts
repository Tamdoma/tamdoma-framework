#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runCliCore } from '../cli/cli-core';
import { clonedFixtureRepo } from '../self-test-support';
import {
  TOKEN_LEDGER_HEADER,
  parseTokenLedgerDocument,
  renderTokenLedgerDocument,
  renderTokenLedgerRow
} from '../token-ledger-codec';
import { parseTokenLedgerAggregateDocument, renderTokenLedgerAggregateDocument } from '../token-ledger-aggregate-codec';
import type { TokenLedgerQualityRow, TokenLedgerRow } from '../token-ledger-model';
import {
  TOKEN_LEDGER_AGGREGATE_PROTOCOL,
  TOKEN_LEDGER_PROTOCOL_V1,
  TOKEN_LEDGER_PROTOCOL_V2,
  rollUpTokenLedgerAggregate,
  tokenLedgerAggregateEntry,
  tokenLedgerDispatchRows,
  tokenLedgerLatency,
  tokenLedgerStepTotals,
  totalTokenLedgerUsage
} from '../token-ledger-model';
import {
  appendTokenLedgerQualityRow,
  readTokenLedgerAggregate,
  reportAllTokenLedgers,
  rollUpTokenLedger
} from '../token-ledger-store';
import { resolveRunStatusTarget } from '../run-status-store';
import { runTokenLedgerChildCliSelfTests, runTokenLedgerChildCodecSelfTests } from './token-ledger-child-self-test';
import { runTokenLedgerDispatchAddCliSelfTests, runTokenLedgerV3SelfTests } from './token-ledger-v3-self-test';
import { runTokenLedgerV4SelfTests } from './token-ledger-v4-self-test';
import {
  AGGREGATE_ROW,
  CHILD_ROW,
  CONCURRENT_ROW,
  SPLIT_ROW,
  assert,
  seedLedger,
  throws
} from './token-ledger-fixtures';

const QUALITY_ROW: TokenLedgerQualityRow = {
  check: 'overlap',
  slotFindings: { a: 2, b: 2 },
  matched: 1,
  found: 3,
  estimatedRemaining: 1,
  floor: 0.5,
  verdict: 'insufficient',
  recordedAt: '2026-08-07T10:07:00.000Z'
};

function runCodecSelfTests(): void {
  const rendered = renderTokenLedgerDocument({
    protocol: 'token-ledger/v1',
    rows: [SPLIT_ROW, AGGREGATE_ROW]
  });
  const parsed = tokenLedgerDispatchRows(parseTokenLedgerDocument(rendered, 'token-ledger.yaml').rows);
  assert(JSON.stringify(parsed) === JSON.stringify([SPLIT_ROW, AGGREGATE_ROW]), 'expected a codec round trip');
  assert(!rendered.includes('input_tokens: 0'), 'expected absent components never to be rendered as zero');
  assert(
    parsed[1].inputTokens === undefined && parsed[1].outputTokens === undefined,
    'expected absent optional fields to stay absent through the round trip'
  );
  // The append path writes the header once, then one rendered row per dispatch.
  assert(
    rendered === `${TOKEN_LEDGER_HEADER}${renderTokenLedgerRow(SPLIT_ROW)}${renderTokenLedgerRow(AGGREGATE_ROW)}`,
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
  const qualityRendered = renderTokenLedgerDocument({ protocol: TOKEN_LEDGER_PROTOCOL_V2, rows: [QUALITY_ROW] });
  const qualityParsed = parseTokenLedgerDocument(qualityRendered, 'token-ledger.yaml');
  assert(JSON.stringify(qualityParsed.rows[0]) === JSON.stringify(QUALITY_ROW), 'expected a v2 quality row round trip');
  throws(
    () =>
      parseTokenLedgerDocument(
        qualityRendered.replace('  - check: overlap\n', '  - check: overlap\n    unexpected: true\n'),
        'token-ledger.yaml'
      ),
    'expected exact quality-row keys to be enforced'
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        qualityRendered.replace(TOKEN_LEDGER_PROTOCOL_V2, TOKEN_LEDGER_PROTOCOL_V1),
        'ledger.yaml'
      ),
    'expected a quality row in a v1 ledger to be rejected'
  );
}

function runQualityRowStoreSelfTests(root: string): void {
  const artifactRepoPath = path.join('issues', 'open', 'sample'),
    locator = { target: 'issue' as const, slug: 'sample' };
  const ledgerPath = path.join(root, artifactRepoPath, 'token-ledger.yaml');
  seedLedger(root, artifactRepoPath, [SPLIT_ROW]);
  const target = resolveRunStatusTarget({ execRoot: root, locator });
  appendTokenLedgerQualityRow({ target, row: QUALITY_ROW });
  const afterFirst = parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml');
  assert(
    afterFirst.protocol === TOKEN_LEDGER_PROTOCOL_V2 &&
      afterFirst.rows.length === 2 &&
      JSON.stringify(afterFirst.rows[1]) === JSON.stringify(QUALITY_ROW),
    'expected a locked quality append to upgrade v1 and retain the dispatch row'
  );
  const secondQuality = { ...QUALITY_ROW, recordedAt: '2026-08-07T10:08:00.000Z' };
  appendTokenLedgerQualityRow({ target, row: secondQuality });
  const afterSecond = parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml');
  assert(
    afterSecond.rows.filter((row): row is TokenLedgerQualityRow => 'check' in row).length === 2 &&
      JSON.stringify(afterSecond.rows[1]) === JSON.stringify(QUALITY_ROW) &&
      JSON.stringify(afterSecond.rows[2]) === JSON.stringify(secondQuality),
    'expected the second quality append to reread the first row rather than overwrite it'
  );
}

function runTotalsSelfTests(): void {
  const totals = totalTokenLedgerUsage([SPLIT_ROW, AGGREGATE_ROW, { ...SPLIT_ROW, contextTokens: 5, outputTokens: 1 }]);
  assert(totals.dispatches === 3 && totals.contextTokens === 165, 'expected context totals across every row');
  assert(totals.inputTokens === 20 && totals.outputTokens === 6, 'expected component totals over supplying rows only');
  assert(
    totalTokenLedgerUsage([AGGREGATE_ROW]).inputTokens === undefined,
    'expected a component total to stay absent when no row supplies it'
  );
  const steps = tokenLedgerStepTotals([SPLIT_ROW, AGGREGATE_ROW, { ...SPLIT_ROW, contextTokens: 5 }]);
  assert(steps.length === 2, 'expected one entry per semantic step key');
  assert(
    steps[0].step === 'planning.position.a' && steps[0].dispatches === 2 && steps[0].contextTokens === 65,
    'expected per-step totals to sum repeated dispatches of the same step'
  );
}

function runAggregateCodecSelfTests(): void {
  const document = rollUpTokenLedgerAggregate(
    { protocol: TOKEN_LEDGER_AGGREGATE_PROTOCOL, targets: [] },
    tokenLedgerAggregateEntry('issue:sample', [SPLIT_ROW, AGGREGATE_ROW])
  );
  assert(
    document.targets[0].completedAt === AGGREGATE_ROW.verifiedAt,
    'expected the latest verified row to date the entry'
  );
  const rendered = renderTokenLedgerAggregateDocument(document);
  assert(
    JSON.stringify(parseTokenLedgerAggregateDocument(rendered, 'token-ledger.yaml')) === JSON.stringify(document),
    'expected an aggregate codec round trip'
  );
  const replaced = rollUpTokenLedgerAggregate(document, tokenLedgerAggregateEntry('issue:sample', [SPLIT_ROW]));
  assert(replaced.targets.length === 1, 'expected a repeated roll-up to replace rather than append its entry');
  assert(replaced.targets[0].totals.contextTokens === 60, 'expected the replacement entry to carry the fresh totals');
}

function runRollUpSelfTests(root: string): void {
  seedLedger(root, path.join('issues', 'open', 'sample'), [SPLIT_ROW, AGGREGATE_ROW]);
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
  seedLedger(root, path.join('issues', 'open', 'sample'), [SPLIT_ROW, AGGREGATE_ROW, QUALITY_ROW]);
  seedLedger(root, path.join('issues', 'open', 'series', '01-sample'), [SPLIT_ROW]);
  assert(runCliCore(['token-report', 'issue', 'sample'], root, log) === 0, 'expected a per-issue token report');
  assert(
    logs[0].includes('"targetKey":"issue:sample"') &&
      logs[0].includes('"step":"planning.position.a"') &&
      logs[0].includes('"contextTokens":160') &&
      logs[0].includes('"quality":[{"check":"overlap"'),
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

// A5: where a target's wall clock went. The reading has to survive the two shapes a real ledger
// carries — rows appended in settle rather than dispatch order, and passes whose lifetimes overlap.
function runLatencySelfTests(): void {
  const overlapping = tokenLedgerLatency([SPLIT_ROW, AGGREGATE_ROW]);
  assert(overlapping !== undefined, 'expected a ledger with intervals to report latency');
  assert(
    overlapping.wallClockSeconds === 360 && overlapping.workingSeconds === 360 && overlapping.idleSeconds === 0,
    `expected overlapping passes to leave no idle time: ${JSON.stringify(overlapping)}`
  );
  assert(overlapping.gaps.length === 0, 'expected overlapping passes to open no gap');

  // Two concurrent packet children are one working stretch, not two. Summing row durations would
  // report 780s of work inside a 480s span, which is the reading A5 exists to avoid.
  const concurrent = tokenLedgerLatency([CHILD_ROW, CONCURRENT_ROW]);
  assert(
    concurrent !== undefined && concurrent.workingSeconds === 480 && concurrent.wallClockSeconds === 480,
    `expected concurrent children to be counted once: ${JSON.stringify(concurrent)}`
  );

  // A quality row records a check result at an instant, not a worked span, so it can neither open a
  // gap nor stand in for a measurement the ledger never took.
  assert(
    tokenLedgerLatency([QUALITY_ROW]) === undefined && tokenLedgerLatency([]) === undefined,
    'expected a ledger with no measured interval to report no latency'
  );
}

// The dispatch-latency shape: the later pass is appended first, so a reading that trusted row
// order would name the wrong pair and miss the gap entirely.
function runLatencyDispatchGapSelfTests(): void {
  const late: TokenLedgerRow = {
    ...AGGREGATE_ROW,
    step: 'implementation.position.b',
    dispatchedAt: '2026-08-07T10:10:00.000Z',
    verifiedAt: '2026-08-07T10:12:00.000Z'
  };
  const idle = tokenLedgerLatency([late, SPLIT_ROW, QUALITY_ROW]);
  assert(idle !== undefined, 'expected an out-of-order ledger to report latency');
  assert(
    idle.startedAt === '2026-08-07T10:00:00.000Z' && idle.endedAt === '2026-08-07T10:12:00.000Z',
    `expected the span to bound every interval regardless of append order: ${JSON.stringify(idle)}`
  );
  assert(
    idle.wallClockSeconds === 720 && idle.workingSeconds === 360 && idle.idleSeconds === 360,
    `expected the dispatch gap to be attributed as idle: ${JSON.stringify(idle)}`
  );
  assert(
    idle.gaps.length === 1 &&
      idle.gaps[0].after === 'planning.position.a' &&
      idle.gaps[0].before === 'implementation.position.b' &&
      idle.gaps[0].seconds === 360,
    `expected the gap to name the passes on either side of it: ${JSON.stringify(idle.gaps)}`
  );
  assert(
    idle.gaps.reduce((sum, gap) => sum + gap.seconds, 0) === idle.idleSeconds,
    'expected the gaps to account for the whole idle total'
  );
}

function runLatencyCodecSelfTests(): void {
  const rendered = renderTokenLedgerDocument({ protocol: 'token-ledger/v1', rows: [SPLIT_ROW] });
  assert(
    tokenLedgerDispatchRows(parseTokenLedgerDocument(rendered, 'l.yaml').rows)[0].dispatchedAt ===
      SPLIT_ROW.dispatchedAt,
    'expected a well-formed dispatch row to keep parsing'
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        rendered.replace("dispatched_at: '2026-08-07T10:00:00.000Z'", 'dispatched_at: today'),
        'l.yaml'
      ),
    'expected a non-timestamp dispatched_at to be rejected'
  );
  // Two digits of month satisfy the pattern and still parse to NaN, which is the instant a latency
  // reading would otherwise price as a silent NaN duration rather than refusing.
  throws(
    () =>
      parseTokenLedgerDocument(
        rendered.replace("dispatched_at: '2026-08-07T10:00:00.000Z'", "dispatched_at: '2026-13-07T10:00:00.000Z'"),
        'l.yaml'
      ),
    'expected an out-of-range dispatched_at month to be rejected'
  );
  throws(
    () =>
      parseTokenLedgerDocument(
        rendered.replace("verified_at: '2026-08-07T10:04:00.000Z'", "verified_at: '2026-08-07T09:59:00.000Z'"),
        'l.yaml'
      ),
    'expected a verified_at before its dispatched_at to be rejected'
  );
}

function runEmptyRepositorySelfTests(): void {
  const { root } = clonedFixtureRepo();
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
  runTokenLedgerV3SelfTests();
  runTokenLedgerV4SelfTests();
  runTokenLedgerChildCodecSelfTests();
  runTotalsSelfTests();
  runAggregateCodecSelfTests();
  runLatencySelfTests();
  runLatencyDispatchGapSelfTests();
  runLatencyCodecSelfTests();
  const { root } = clonedFixtureRepo();
  try {
    [runRollUpSelfTests, runQualityRowStoreSelfTests].forEach((test) => test(root));
    runReportSelfTests(root);
    runTokenLedgerChildCliSelfTests(root);
    runTokenLedgerDispatchAddCliSelfTests(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  runEmptyRepositorySelfTests();
}
