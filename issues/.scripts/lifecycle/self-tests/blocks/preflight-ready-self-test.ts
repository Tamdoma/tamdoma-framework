#!/usr/bin/env bun

// The I-ready preflight: one scripted pass over the dispatch-blocking contradiction families —
// packet contract refusals, grounding pins the repo moved out from under, and a red maintainer
// gate — run at `implementation.execute` before any implementer is dispatched. Every red finding
// opens its block in the same pass, so the whole family parks at once instead of surfacing one
// 30-60 minute execute attempt at a time.

import * as fs from 'fs';
import * as path from 'path';
import { readConfig } from '../../config-state-codec';
import { recordGroundingManifest } from '../../grounding-manifest';
import { preflightReady, preflightRunStatusBlock } from '../../lifecycle-repository';
import { assert, createIssueState } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { writeRunStatusNextStep } from '../../run-status-transitions';
import { recordGateMemoEntry, resolveGateMemo } from '../../../quality/gate-memo';
import { QualityGateHangError, formatQualityGateHangLine } from '../../../quality/quality-command';
import { maintainerGateOuterScopes } from '../../../quality/maintainer-gate';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining, writeFixtureFile } from '../../self-test-support';
import { advanceIssueToReady } from '../../run-status-self-test-support';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { readRunStatus } from '../../run-status-store';

function readyIssue(fixture: FixtureRepo, slug: string): void {
  createIssueState(fixture.root, slug, fixture.created);
  advanceIssueToReady(fixture.root, slug);
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug },
    nextStep: 'implementation.execute'
  });
}

function recordGreenMaintainerCertificate(fixture: FixtureRepo): void {
  const scopes = maintainerGateOuterScopes(readConfig(fixture.root));
  const resolution = resolveGateMemo({ repoRoot: fixture.root, check: 'maintainer', scopes });
  if (resolution === undefined) throw new Error('expected the certificate store to resolve in the fixture');
  recordGateMemoEntry({
    storePath: resolution.storePath,
    entry: {
      check: 'maintainer',
      digest: resolution.digest,
      recordedAt: '2026-01-01T00:00:00.000Z',
      durationMs: 600000
    }
  });
}

// A packet whose `#### ` sections are missing refuses in every contract generation, so the fixture
// needs no `packet_contract` stamp to reproduce the pre-dispatch refusal class.
const REFUSED_PACKET_PLAN = [
  '# Plan',
  '',
  '## Execution Packets',
  '',
  '### Packet P1 — Broken on purpose',
  '',
  'grade: contract',
  'Basis: D1',
  ''
].join('\n');

function planPath(slug: string): string {
  return `issues/open/${slug}/implementation/plan.md`;
}

const ANCHORED_PLAN = [
  '# Plan',
  '',
  '## Grounding Anchors',
  '',
  '- `lib/anchored-contract.ts` - names the invariant the plan pins',
  ''
].join('\n');

function recordDriftedPinBaseline(fixture: FixtureRepo, slug: string): void {
  writeFixtureFile(fixture.root, 'lib/anchored-contract.ts', 'export const pinned = 1;\n');
  writeFixtureFile(fixture.root, planPath(slug), ANCHORED_PLAN);
  recordGroundingManifest({
    controlRoot: fixture.root,
    targetKey: `issue:${slug}`,
    phaseFolder: 'implementation',
    planRepoPath: planPath(slug),
    now: () => '2026-01-01T00:00:00.000Z'
  });
  writeFixtureFile(fixture.root, 'lib/anchored-contract.ts', 'export const pinned = 2;\n');
}

// A gate that ran to a verdict found a red that lives in the tree. Nothing environmental clears
// that, so routing it environmental would park the lane on a wall no probe can ever take down; the
// house rule records the debt and lets the dispatch proceed instead.
function runGateRedSelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'pr-gate');
  const report = preflightReady({ execRoot: fixture.root, locator: { target: 'issue', slug: 'pr-gate' } });
  assert(report.verdict === 'blocked', 'expected a red maintainer gate to block the preflight');
  const settled = asPresentRunStatusRead(readRunStatus(fixture.root, 'pr-gate'));
  const events = runStatusBlockedLedger(settled.status)?.events ?? [];
  const opened = events[0];
  if (opened?.event !== 'opened' || opened.route.kind !== 'pre-existing-quality-failure')
    throw new Error(
      `expected a verdict-produced red to route as pre-existing-quality-failure: ${JSON.stringify(events)}`
    );
  assert(
    opened.source_step === 'implementation.execute' && opened.slot === 'b',
    'expected the gate block to stamp slot b at the implementation.execute dispatch point'
  );
  assert(
    events[1]?.event === 'resolved' && events[1].resolution_action === 'house-rule-debt',
    'expected the configured house rule to record the debt rather than park the lane'
  );
  assert(
    settled.status.next_step === 'implementation.execute',
    'expected a recorded quality debt to resume the dispatch it was found at'
  );
  recordGreenMaintainerCertificate(fixture);
}

// The other half of the same nonzero: killed by its own ceiling, no verdict produced. A harness
// ceiling-kill is not the tree's answer, so this one stays environmental — and stays clearable by
// the existing preflight-block certificate adoption.
function runGateCeilingKillSelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'pr-ceiling');
  const scriptsDir = readConfig(fixture.root).scripts_dir;
  const hangLine = formatQualityGateHangLine(
    new QualityGateHangError({
      label: 'maintainer:quality',
      operation: 'bun',
      args: ['run', 'quality'],
      cwd: '.',
      timeoutMs: 1_800_000
    })
  );
  writeFixtureFile(
    fixture.root,
    `${scriptsDir}/hang-gate.ts`,
    `console.log(${JSON.stringify(hangLine)});\nprocess.exit(1);\n`
  );
  writeFixtureFile(
    fixture.root,
    `${scriptsDir}/package.json`,
    `${JSON.stringify({ scripts: { 'quality:maintainer': 'bun hang-gate.ts' } }, null, 2)}\n`
  );
  const report = preflightReady({ execRoot: fixture.root, locator: { target: 'issue', slug: 'pr-ceiling' } });
  assert(report.verdict === 'blocked', 'expected a ceiling-killed maintainer gate to block the preflight');
  const parked = asPresentRunStatusRead(readRunStatus(fixture.root, 'pr-ceiling'));
  assert(parked.status.next_step === 'block.resolve', 'expected a ceiling-killed gate to park at block.resolve');
  const opened = (runStatusBlockedLedger(parked.status)?.events ?? [])[0];
  if (opened?.event !== 'opened' || opened.route.kind !== 'environmental')
    throw new Error('expected a ceiling-killed gate to route as environmental');
  assert(
    /^cd \S+ && bun --no-install run quality:maintainer$/.test(opened.route.failing_check),
    'expected the recorded failing check to be the exact adoptable maintainer invocation'
  );
  // The measurement the skipped probe would have taken, recorded as numbers so the admission can be
  // audited rather than taken on the prose of the clause.
  assert(
    opened.route.probe?.cutoff_seconds === 1800 && Number.isFinite(opened.route.probe.duration_seconds),
    `expected the measured ceiling and duration to be recorded as numbers: ${JSON.stringify(opened.route.probe)}`
  );
  recordGreenMaintainerCertificate(fixture);
  const cleared = preflightRunStatusBlock({ execRoot: fixture.root, locator: { target: 'issue', slug: 'pr-ceiling' } });
  assert(
    cleared.status.next_step === 'implementation.execute',
    'expected preflight-block to clear the ceiling-killed block by certificate adoption'
  );
}

// All-green: a legacy plan without packets, no pin baseline, and a green certificate answer clear
// and write nothing.
function runClearSelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'pr-clear');
  const statusPath = path.join(fixture.root, 'issues/open/pr-clear/run-status.yaml');
  const before = fs.readFileSync(statusPath, 'utf8');
  const report = preflightReady({ execRoot: fixture.root, locator: { target: 'issue', slug: 'pr-clear' } });
  assert(report.verdict === 'clear', 'expected an all-green preflight to answer clear');
  assert(report.opened_blocks === 0, 'expected a clear preflight to open no blocks');
  assert(report.targetKey === 'issue:pr-clear', 'expected the report to name its target');
  assert(
    fs.readFileSync(statusPath, 'utf8') === before,
    'expected a clear preflight to leave the run status unchanged'
  );
}

// A plan the packet codec refuses parks as a plan-amendment block before any implementer burns an
// execute attempt discovering the same refusal.
function runPacketContractRedSelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'pr-packet');
  writeFixtureFile(fixture.root, planPath('pr-packet'), REFUSED_PACKET_PLAN);
  const report = preflightReady({ execRoot: fixture.root, locator: { target: 'issue', slug: 'pr-packet' } });
  assert(report.verdict === 'blocked', 'expected a refused packet contract to block the preflight');
  const parked = asPresentRunStatusRead(readRunStatus(fixture.root, 'pr-packet'));
  const opened = (runStatusBlockedLedger(parked.status)?.events ?? [])[0];
  assert(
    opened?.event === 'opened' &&
      opened.route.kind === 'plan-amendment' &&
      opened.route.route_target === 'implementation' &&
      opened.blocking_clause.includes('P1'),
    'expected the packet refusal to open a plan-amendment block naming the packet'
  );
}

// A recorded grounding pin whose live file moved parks as a plan-amendment block: the repo moved
// under the plan, which is the contradiction the execute attempt would otherwise hit mid-flight.
function runPlanPinRedSelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'pr-pins');
  recordDriftedPinBaseline(fixture, 'pr-pins');
  const report = preflightReady({ execRoot: fixture.root, locator: { target: 'issue', slug: 'pr-pins' } });
  assert(report.verdict === 'blocked', 'expected a drifted grounding pin to block the preflight');
  const parked = asPresentRunStatusRead(readRunStatus(fixture.root, 'pr-pins'));
  const opened = (runStatusBlockedLedger(parked.status)?.events ?? [])[0];
  assert(
    opened?.event === 'opened' &&
      opened.route.kind === 'plan-amendment' &&
      opened.route.route_target === 'implementation' &&
      opened.blocking_clause.includes('lib/anchored-contract.ts'),
    'expected the drifted pin to open a plan-amendment block naming the moved path'
  );
}

// The whole contradiction family lands in one pass: packet refusal, drifted pin, and red gate open
// three blocks oldest-first in check order, and a second preflight against the parked lane refuses.
function runWholeFamilySelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'pr-family');
  writeFixtureFile(fixture.root, planPath('pr-family'), `${REFUSED_PACKET_PLAN}\n${ANCHORED_PLAN}`);
  recordGroundingManifest({
    controlRoot: fixture.root,
    targetKey: 'issue:pr-family',
    phaseFolder: 'implementation',
    planRepoPath: planPath('pr-family'),
    now: () => '2026-01-01T00:00:00.000Z'
  });
  writeFixtureFile(fixture.root, 'lib/anchored-contract.ts', 'export const pinned = 3;\n');
  writeFixtureFile(fixture.root, 'issues/.scripts/preflight-family-marker.ts', 'export const marker = 1;\n');
  const report = preflightReady({ execRoot: fixture.root, locator: { target: 'issue', slug: 'pr-family' } });
  assert(report.verdict === 'blocked', 'expected the family fixture to block the preflight');
  assert(report.opened_blocks === 3, 'expected the whole contradiction family to open in one pass');
  const parked = asPresentRunStatusRead(readRunStatus(fixture.root, 'pr-family'));
  const kinds = (runStatusBlockedLedger(parked.status)?.events ?? []).map((event) =>
    event.event === 'opened' ? event.route.kind : event.event
  );
  assert(
    kinds.join('|') === 'plan-amendment|plan-amendment|pre-existing-quality-failure|resolved',
    `expected the family to park oldest-first in check order: ${kinds.join('|')}`
  );
  assertThrowsContaining(
    () => preflightReady({ execRoot: fixture.root, locator: { target: 'issue', slug: 'pr-family' } }),
    ['implementation.execute']
  );
}

function runPreflightReadyBody(fixture: FixtureRepo): void {
  runGateRedSelfTest(fixture);
  runClearSelfTest(fixture);
  runPacketContractRedSelfTest(fixture);
  runPlanPinRedSelfTest(fixture);
  runWholeFamilySelfTest(fixture);
  // Last: this case replaces the fixture's maintainer script, so every case that needs the real one
  // has to have run already.
  runGateCeilingKillSelfTest(fixture);
}

export function runPreflightReadySelfTests(createFixture: FixtureRepoFactory): void {
  // An ambient QUALITY_GATE_MEMO=off would disable the certificate store the green paths rely on;
  // the suite runs with the switch cleared and restores it afterwards.
  const previous = process.env.QUALITY_GATE_MEMO;
  delete process.env.QUALITY_GATE_MEMO;
  try {
    runPreflightReadyBody(createFixture());
  } finally {
    if (previous !== undefined) process.env.QUALITY_GATE_MEMO = previous;
  }
}
