#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { SuccessfulRunStatusMigration } from '../repository-discovery';
import { assert, createIssueState, writeIssuePhase } from '../repository-discovery';
import type { VersionedRunStatus } from '../run-status-model';
import { readRunStatus } from '../run-status-store';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { parseIssueState } from '../config-state-codec';
import type { FixtureRepo } from '../self-test-support';
import { assertThrowsContaining, writeFixtureFile } from '../self-test-support';
import { runCliCore } from '../cli/cli-core';

const STRANDED_CHECK_REVIEW_RUN_STATUS =
  'protocol: completion-records/v2\nnext_step: check.review\nrecords:\n  implementation.execute: complete\nmerge_verdicts:\n  a: merge-ready\n  b: merge-ready\n';

const STRANDED_CHECK_REVIEW_RECORDS = { 'implementation.execute': 'complete' } as const;
const DUAL_MERGE_READY_VERDICTS = { a: 'merge-ready', b: 'merge-ready' } as const;
const CHECK_REVIEW_REFUSAL_CASES = [
  [
    'absent',
    'protocol: completion-records/v2\nnext_step: check.review\nrecords:\n  implementation.execute: complete\n'
  ],
  [
    'one-sided',
    'protocol: completion-records/v2\nnext_step: check.review\nrecords:\n  implementation.execute: complete\nmerge_verdicts:\n  a: merge-ready\n'
  ],
  [
    'not-ready',
    'protocol: completion-records/v2\nnext_step: check.review\nrecords:\n  implementation.execute: complete\nmerge_verdicts:\n  a: merge-ready\n  b: not-yet-merge-ready\n'
  ]
] as const;

function createCheckReviewFixtureAtCReady(fixture: FixtureRepo, slug: string): void {
  createIssueState(fixture.root, slug, fixture.created);
  for (const nextPhase of ['P-synth', 'I-draft', 'I-synth', 'I-ready', 'C-ready'] as const) {
    writeIssuePhase(fixture.root, slug, nextPhase);
  }
}

function createCheckReviewFixtureAtDMerge(fixture: FixtureRepo, slug: string): void {
  createCheckReviewFixtureAtCReady(fixture, slug);
  writeIssuePhase(fixture.root, slug, 'D-merge');
}

function assertStrandedCheckReviewPreserved(status: VersionedRunStatus, label: string): void {
  assert(status.protocol === 'completion-records/v2', `expected ${label} to keep the v2 protocol`);
  assert(status.next_step === 'merge.park', `expected ${label} to rotate to merge.park`);
  assert(
    JSON.stringify(status.records) === JSON.stringify(STRANDED_CHECK_REVIEW_RECORDS),
    `expected ${label} to preserve records`
  );
  assert(
    JSON.stringify(status.merge_verdicts) === JSON.stringify(DUAL_MERGE_READY_VERDICTS),
    `expected ${label} to preserve merge verdicts`
  );
}

export function runStrandedCheckReviewSelfTests(fixture: FixtureRepo): void {
  runStrandedCheckReviewHealSelfTest(fixture);
  runStrandedCheckReviewRefusalSelfTests(fixture);
  runStrandedCheckReviewTransitionSelfTests(fixture);
}

function runStrandedCheckReviewHealSelfTest(fixture: FixtureRepo): void {
  createCheckReviewFixtureAtDMerge(fixture, 'migrate-check-review-stranded');
  const strandedPath = path.join(fixture.root, 'issues/open/migrate-check-review-stranded/run-status.yaml');
  writeFixtureFile(
    fixture.root,
    'issues/open/migrate-check-review-stranded/run-status.yaml',
    STRANDED_CHECK_REVIEW_RUN_STATUS
  );
  assert(
    runCliCore(['status-read', 'issue', 'migrate-check-review-stranded'], fixture.root, () => undefined) === 1,
    'expected the stranded check.review status-read to fail'
  );
  let healOutput = '';
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-check-review-stranded'], fixture.root, (message) => {
      healOutput = message;
    }) === 0,
    'expected the stranded check.review migration to repair'
  );
  const heal = JSON.parse(healOutput) as SuccessfulRunStatusMigration;
  assert(heal.outcome === 'migrated', 'expected the stranded check.review migration to report migrated');
  assertStrandedCheckReviewPreserved(heal.status.status, 'the migrated stranded check.review status');
  const healedBytes = fs.readFileSync(strandedPath, 'utf8');
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-check-review-stranded'], fixture.root, () => undefined) === 0,
    'expected the repaired check.review migration to succeed'
  );
  assert(fs.readFileSync(strandedPath, 'utf8') === healedBytes, 'expected the second migration to preserve bytes');
}

function runStrandedCheckReviewRefusalSelfTests(fixture: FixtureRepo): void {
  for (const [label, raw] of CHECK_REVIEW_REFUSAL_CASES) {
    const slug = `migrate-check-review-${label}`;
    createCheckReviewFixtureAtDMerge(fixture, slug);
    const statusPath = path.join(fixture.root, `issues/open/${slug}/run-status.yaml`);
    writeFixtureFile(fixture.root, `issues/open/${slug}/run-status.yaml`, raw);
    assert(
      runCliCore(['status-read', 'issue', slug], fixture.root, () => undefined) === 1,
      `expected the ${label} check.review status-read to fail`
    );
    runCliCore(['status-migrate', 'issue', slug], fixture.root, () => undefined);
    assert(fs.readFileSync(statusPath, 'utf8') === raw, `expected the ${label} migration to preserve bytes`);
  }
}

function runStrandedCheckReviewTransitionSelfTests(fixture: FixtureRepo): void {
  createCheckReviewFixtureAtCReady(fixture, 'transition-check-review-refused');
  const refusedPath = path.join(fixture.root, 'issues/open/transition-check-review-refused/run-status.yaml');
  const oneSided = CHECK_REVIEW_REFUSAL_CASES[1][1];
  writeFixtureFile(fixture.root, 'issues/open/transition-check-review-refused/run-status.yaml', oneSided);
  assertThrowsContaining(
    () =>
      runCliCore(
        ['transition', 'issue', 'transition-check-review-refused', 'D-merge', '--message', 'strand attempt'],
        fixture.root,
        () => undefined
      ),
    ['Refusing phase transition that would strand the run status', 'check.review']
  );
  assert(
    parseIssueState(
      fs.readFileSync(path.join(fixture.root, 'issues/open/transition-check-review-refused/state.yaml'), 'utf8'),
      'issues/open/transition-check-review-refused/state.yaml'
    ).phase === 'C-ready',
    'expected the refused check.review transition to leave state.yaml unchanged'
  );
  assert(fs.readFileSync(refusedPath, 'utf8') === oneSided, 'expected the refused transition to preserve bytes');

  createCheckReviewFixtureAtCReady(fixture, 'transition-check-review-healed');
  writeFixtureFile(
    fixture.root,
    'issues/open/transition-check-review-healed/run-status.yaml',
    STRANDED_CHECK_REVIEW_RUN_STATUS
  );
  assert(
    runCliCore(
      ['transition', 'issue', 'transition-check-review-healed', 'D-merge', '--message', 'heal on transition'],
      fixture.root,
      () => undefined
    ) === 0,
    'expected the dual-ready check.review transition to advance and heal'
  );
  assert(
    parseIssueState(
      fs.readFileSync(path.join(fixture.root, 'issues/open/transition-check-review-healed/state.yaml'), 'utf8'),
      'issues/open/transition-check-review-healed/state.yaml'
    ).phase === 'D-merge',
    'expected the healed check.review transition to reach D-merge'
  );
  const transitionHealed = asPresentRunStatusRead(readRunStatus(fixture.root, 'transition-check-review-healed'));
  assertStrandedCheckReviewPreserved(transitionHealed.status, 'the transition-healed check.review status');
}
