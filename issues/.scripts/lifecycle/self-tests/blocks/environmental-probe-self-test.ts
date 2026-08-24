#!/usr/bin/env bun

// The open-time guard on environmental claims. `environmental` means the recorded check COULD NOT
// PRODUCE A VERDICT, not that the verdict was inconvenient, so the check is run once at the block's
// origin root before the block is written: a check that terminates has answered, and the route is
// refused with the corrective that fits which way it answered.

import * as fs from 'fs';
import { createIssueState } from '../../repository-discovery';
import { assert } from '../../repository-discovery';
import { openRunStatusBlock } from '../../run-status-blocks';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { judgeRunStatus } from '../../run-status-store';
import { writeRunStatusNextStep } from '../../run-status-transitions';
import type { PresentRunStatusRead } from '../../run-status-model';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining } from '../../self-test-support';
import { advanceIssueToReady } from '../../run-status-self-test-support';
import {
  ENVIRONMENTAL_PROBE_CUTOFF_VARIABLE,
  environmentalProbeCutoffSeconds,
  environmentalProbeObservationPath,
  parseEnvironmentalProbeReading
} from '../../run-status-blocks/environmental-probe';

const PROBE_CUTOFF_SECONDS = '1';

// Hangs until the cutoff kills it, which is what an unanswerable check looks like.
const UNANSWERABLE_CHECK = 'sleep 30';

const WALL = 'the host holds a lock no plan text can release';

function readyIssue(fixture: FixtureRepo, slug: string): void {
  createIssueState(fixture.root, slug, fixture.created);
  advanceIssueToReady(fixture.root, slug);
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug },
    nextStep: 'implementation.execute'
  });
}

function openProbedBlock(fixture: FixtureRepo, slug: string, failingCheck: string): PresentRunStatusRead {
  return asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'The pass is walled by state no plan text can change.',
        evidence: WALL,
        route: { kind: 'environmental', wall: WALL, failing_check: failingCheck }
      })
    })
  );
}

function observations(fixture: FixtureRepo): Record<string, unknown>[] {
  const filePath = environmentalProbeObservationPath(fixture.root);
  if (!fs.existsSync(filePath)) return [];
  return fs
    .readFileSync(filePath, 'utf8')
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

// A check that never answers is admissible, and the route it opens states the measurement instead
// of the claim: the duration it ran and the cutoff it ran against, both as numbers.
function runProbeAdmitsUnansweredCheckSelfTest(fixture: FixtureRepo): void {
  const slug = 'probe-unanswered';
  readyIssue(fixture, slug);
  const opened = openProbedBlock(fixture, slug, UNANSWERABLE_CHECK);
  assert(opened.status.next_step === 'block.resolve', 'expected an unanswered check to park the lane as before');
  const event = runStatusBlockedLedger(opened.status)?.events[0];
  assert(
    event?.event === 'opened' &&
      event.route.kind === 'environmental' &&
      event.route.probe?.cutoff_seconds === Number(PROBE_CUTOFF_SECONDS) &&
      typeof event.route.probe.duration_seconds === 'number',
    `expected the opened route to carry a measured probe, got ${JSON.stringify(event)}`
  );
  const raw = fs.readFileSync(`${fixture.root}/${opened.runStatusFilePath}`, 'utf8');
  assert(
    judgeRunStatus(raw, opened.runStatusFilePath, {
      phase: 'I-ready',
      stateFilePath: `issues/open/${slug}/state.yaml`
    }).verdict === 'current',
    'expected a route carrying a probe to read back as current'
  );
  const admitted = observations(fixture).filter((line) => line.target === opened.runStatusFilePath);
  assert(
    admitted.length === 1 && admitted[0].outcome === 'unterminated' && admitted[0].admitted === true,
    `expected one admitted observation for the parked block, got ${JSON.stringify(admitted)}`
  );
}

// A check that exits nonzero has produced a verdict, so the wall is reproducible rather than
// environmental, and the refusal names the two routes that can carry it.
function runProbeRefusesReproducibleCheckSelfTest(fixture: FixtureRepo): void {
  const slug = 'probe-reproducible';
  readyIssue(fixture, slug);
  // The corrective must survive the notification clip, which is why the refusal message is terse.
  assertThrowsContaining(
    () => openProbedBlock(fixture, slug, 'exit 1'),
    ['terminated with a verdict', 'pre-existing-quality-failure', 'plan-amendment']
  );
  assert(
    runStatusBlockedLedger(
      asPresentRunStatusRead(
        openRunStatusBlock({
          execRoot: fixture.root,
          locator: { target: 'issue', slug },
          routeEvidence: { kind: 'measured', probe: { duration_seconds: 1, cutoff_seconds: 600 } },
          params: JSON.stringify({
            source_step: 'implementation.execute',
            slot: 'b',
            blocking_clause: 'The pass is walled by state no plan text can change.',
            evidence: WALL,
            route: { kind: 'environmental', wall: WALL, failing_check: 'exit 1' }
          })
        })
      ).status
    )?.events.length === 1,
    'expected the refused open to have written nothing, leaving the ledger free for the measured open'
  );
}

// An exit-0 probe against an executor that genuinely observed a failure is a flake finding. The
// block is still refused, but the observation is recorded first: swallowing it would trade a
// visible misclassification for an invisible flake class.
function runProbeRecordsFlakeBeforeRefusingSelfTest(fixture: FixtureRepo): void {
  const slug = 'probe-flake';
  readyIssue(fixture, slug);
  const before = observations(fixture).length;
  assertThrowsContaining(() => openProbedBlock(fixture, slug, 'exit 0'), ['now exits 0 at its origin root']);
  const recorded = observations(fixture).slice(before);
  assert(
    recorded.length === 1 &&
      recorded[0].outcome === 'passed' &&
      recorded[0].admitted === false &&
      recorded[0].failing_check === 'exit 0',
    `expected the refused flake to be recorded before the refusal, got ${JSON.stringify(recorded)}`
  );
}

function runProbeReadingSelfTests(): void {
  const reading = parseEnvironmentalProbeReading(
    '{"outcome":"failed","exitStatus":1,"durationSeconds":0.5,"cutoffSeconds":600}\n'
  );
  assert(reading.outcome === 'failed' && reading.exitStatus === 1, 'expected a printed reading to parse');
  assertThrowsContaining(() => parseEnvironmentalProbeReading('{"outcome":"maybe"}'), ['unreadable reading']);
  assert(environmentalProbeCutoffSeconds() === Number(PROBE_CUTOFF_SECONDS), 'expected the fixture cutoff override');
}

export function runEnvironmentalProbeSelfTests(createFixture: FixtureRepoFactory): void {
  const previousCutoff = process.env[ENVIRONMENTAL_PROBE_CUTOFF_VARIABLE];
  process.env[ENVIRONMENTAL_PROBE_CUTOFF_VARIABLE] = PROBE_CUTOFF_SECONDS;
  try {
    const fixture = createFixture();
    runProbeReadingSelfTests();
    runProbeAdmitsUnansweredCheckSelfTest(fixture);
    runProbeRefusesReproducibleCheckSelfTest(fixture);
    runProbeRecordsFlakeBeforeRefusingSelfTest(fixture);
  } finally {
    if (previousCutoff === undefined) delete process.env[ENVIRONMENTAL_PROBE_CUTOFF_VARIABLE];
    else process.env[ENVIRONMENTAL_PROBE_CUTOFF_VARIABLE] = previousCutoff;
  }
}
