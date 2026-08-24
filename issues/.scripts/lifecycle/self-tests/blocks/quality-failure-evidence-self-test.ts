#!/usr/bin/env bun

// A `pre-existing-quality-failure` block states that a gate was already red. The pass writes
// `blocking_clause` and `evidence` itself, so it can name a plausible file rather than the one the
// command printed. Citing the run makes the block carry that run's own output instead.

import * as fs from 'fs';
import { createIssueState } from '../../repository-discovery';
import { assert } from '../../repository-discovery';
import { openRunStatusBlock } from '../../run-status-blocks';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import type { PresentRunStatusRead } from '../../run-status-model';
import { writeRunStatusNextStep } from '../../run-status-transitions';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining, writeFixtureFile } from '../../self-test-support';
import { advanceIssueToReady } from '../../run-status-self-test-support';
import { renderVerificationLedger } from '../../../verification/verification-codec';
import type { VerificationLedger } from '../../../verification/verification-model';

const LANE_PROSE = 'The gate reports a docs/overview.md formatting failure.';

const RED_COMMAND = 'cd issues/.scripts && bun run quality:maintainer';

// What the run actually printed, and nothing the lane's prose mentions.
const RED_OUTPUT = 'error: Module not found "herdr/plugin.ts"\nmaintainer chain exited 1';

function ledgerFor(slug: string): VerificationLedger {
  const entry = {
    cwd: 'issues/.scripts',
    tier: 'focused' as const,
    purpose: 'maintainer chain',
    checklistIds: ['C1'],
    coveredPaths: ['issues/.scripts/'],
    startedAt: '2026-08-24T08:20:00.000Z',
    completedAt: '2026-08-24T08:27:00.000Z',
    outputDigest: 'sha256:0',
    freshness: 'fresh' as const
  };
  return {
    protocol: 'verification-ledger/v2',
    targetKey: `issue:${slug}`,
    baseCommit: '0'.repeat(40),
    diffFingerprint: 'sha256:diff',
    planHash: 'sha256:plan',
    changedFiles: [],
    requirements: [],
    certificates: [
      {
        ...entry,
        id: 'V-09',
        command: RED_COMMAND,
        exitCode: 1,
        outputPath: `issues/run/verification/issue%3A${slug}/V-09.log`
      },
      { ...entry, id: 'V-10', command: 'bun test ./tests', exitCode: 0 }
    ]
  };
}

function readyIssueWithLedger(fixture: FixtureRepo, slug: string): void {
  createIssueState(fixture.root, slug, fixture.created);
  advanceIssueToReady(fixture.root, slug);
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug },
    nextStep: 'implementation.execute'
  });
  writeFixtureFile(
    fixture.root,
    `issues/run/verification/issue%3A${slug}/ledger.json`,
    renderVerificationLedger(ledgerFor(slug))
  );
  writeFixtureFile(fixture.root, `issues/run/verification/issue%3A${slug}/V-09.log`, RED_OUTPUT);
}

function openQualityBlock(fixture: FixtureRepo, slug: string, entryId: string | undefined): PresentRunStatusRead {
  return openRunStatusBlock({
    execRoot: fixture.root,
    locator: { target: 'issue', slug },
    params: JSON.stringify({
      source_step: 'implementation.execute',
      slot: 'b',
      blocking_clause: 'A quality gate was already red outside this diff.',
      evidence: LANE_PROSE,
      route: { kind: 'pre-existing-quality-failure' },
      ...(entryId === undefined ? {} : { verification_entry: entryId })
    })
  });
}

function openedEvidence(opened: PresentRunStatusRead, slug: string): string {
  const event = runStatusBlockedLedger(opened.status)?.events[0];
  assert(event?.event === 'opened', `expected an opened event for ${slug}, got ${JSON.stringify(event)}`);
  return event.event === 'opened' ? event.evidence : '';
}

// The cited run's own output replaces the pass's summary of it. This is the d78a899b shape: the
// prose named a file the command never mentioned.
function runCitedRedRunReplacesProseSelfTest(fixture: FixtureRepo): void {
  const slug = 'quality-cited-red';
  readyIssueWithLedger(fixture, slug);
  const evidence = openedEvidence(openQualityBlock(fixture, slug, 'V-09'), slug);
  assert(
    evidence.includes('V-09 exited 1') && evidence.includes(RED_COMMAND) && evidence.includes('Module not found'),
    `expected the cited run's own output to be recorded, got ${JSON.stringify(evidence)}`
  );
  assert(
    !evidence.includes('docs/overview.md'),
    `expected the pass's prose cause to be replaced, got ${JSON.stringify(evidence)}`
  );
}

// A pass that cites a run which exited 0 has misread the run it is standing on.
function runCitedGreenRunRefusesSelfTest(fixture: FixtureRepo): void {
  const slug = 'quality-cited-green';
  readyIssueWithLedger(fixture, slug);
  assertThrowsContaining(
    () => openQualityBlock(fixture, slug, 'V-10'),
    ['V-10 exited 0', 'cite the run that went red']
  );
}

function runCitedAbsentRunRefusesSelfTest(fixture: FixtureRepo): void {
  const slug = 'quality-cited-absent';
  readyIssueWithLedger(fixture, slug);
  assertThrowsContaining(() => openQualityBlock(fixture, slug, 'V-99'), ['V-99 is not in this target']);
}

// Lanes are writing this surface live, so an uncited block still opens. What it must not do is read
// as confirmed: the notice says no recorded run stands behind the cause.
function runUncitedBlockOpensMarkedSelfTest(fixture: FixtureRepo): void {
  const slug = 'quality-uncited';
  readyIssueWithLedger(fixture, slug);
  const evidence = openedEvidence(openQualityBlock(fixture, slug, undefined), slug);
  assert(
    evidence.includes('UNVERIFIED') && evidence.includes(LANE_PROSE),
    `expected an uncited block to open carrying its prose and the notice, got ${JSON.stringify(evidence)}`
  );
}

// Only this route stands on a recorded run, so a citation anywhere else is a pass claiming evidence
// its route does not carry.
function runCitationOnOtherRouteRefusesSelfTest(fixture: FixtureRepo): void {
  const slug = 'quality-wrong-route';
  readyIssueWithLedger(fixture, slug);
  assertThrowsContaining(
    () =>
      openRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug },
        params: JSON.stringify({
          source_step: 'implementation.execute',
          slot: 'b',
          blocking_clause: 'A quality gate was already red outside this diff.',
          evidence: LANE_PROSE,
          route: { kind: 'consult-round', route_target: 'implementation' },
          verification_entry: 'V-09'
        })
      }),
    ['only a pre-existing-quality-failure route stands on a recorded run']
  );
}

export function runQualityFailureEvidenceSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  runCitedRedRunReplacesProseSelfTest(fixture);
  runCitedGreenRunRefusesSelfTest(fixture);
  runCitedAbsentRunRefusesSelfTest(fixture);
  runUncitedBlockOpensMarkedSelfTest(fixture);
  runCitationOnOtherRouteRefusesSelfTest(fixture);
  assert(fs.existsSync(fixture.root), 'expected the fixture to survive the suite');
}
