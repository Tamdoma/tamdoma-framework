#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { SuccessfulRunStatusMigration } from '../repository-discovery';
import { assert, createIssueState, writeIssuePhase } from '../repository-discovery';
import type { MergeReconciliationResult, StatusMigrateAllResult } from '../run-status-boundaries';
import type { VersionedRunStatus } from '../run-status-model';
import { readRunStatus, readRunStatusByTargetRequest } from '../run-status-store';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { writeRunStatusNextStep } from '../run-status-transitions';
import { parseIssueState } from '../config-state-codec';
import type { FixtureRepo, FixtureRepoFactory } from '../self-test-support';
import { assertThrowsContaining, writeFixtureFile } from '../self-test-support';
import {
  assertVersionedStatus,
  createSeriesFixture,
  migrationResultLabel,
  migrationResultPath,
  writeRunStatusFixture
} from '../run-status-self-test-support';
import { runCliCore } from '../cli/cli-core';
import { runStrandedCheckReviewSelfTests } from './run-status-check-review-migration-self-test';

export function runRunStatusMigrationSelfTests(fixture: FixtureRepo): void {
  runShorthandMigrationSelfTests(fixture);
  runQualifiedMigrationSelfTests(fixture);
  runMigrationRefusalSelfTests(fixture);
  runStrandedApprovalRepairSelfTests(fixture);
  runStrandedUnifiedSynthesizeSelfTests(fixture);
  runStrandedCheckReviewSelfTests(fixture);
}

const STRANDED_UNIFIED_RUN_STATUS =
  'protocol: completion-records/v5\nnext_step: unified.synthesize\nrecords:\n  unified.position.a: complete\n  unified.position.b: complete\n  unified.rebuttal.a: complete\n  unified.rebuttal.b: complete\n  unified.escalation.classify: not-required\n';

const HEALED_UNIFIED_RECORDS = {
  'unified.position.a': 'complete',
  'unified.position.b': 'complete',
  'unified.rebuttal.a': 'complete',
  'unified.rebuttal.b': 'complete',
  'unified.escalation.classify': 'not-required',
  'unified.synthesize': 'complete'
} as const;

function assertHealedUnifiedStatus(status: VersionedRunStatus, label: string): void {
  assert(status.protocol === 'completion-records/v5', `expected ${label} to keep the v5 protocol`);
  assert(status.next_step === 'implementation.execute', `expected ${label} to rotate to implementation.execute`);
  assert(
    JSON.stringify(Object.entries(status.records).sort()) ===
      JSON.stringify(Object.entries(HEALED_UNIFIED_RECORDS).sort()),
    `expected ${label} to complete the unified.synthesize record`
  );
}

function runStrandedUnifiedSynthesizeSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'migrate-unified-stranded', fixture.created);
  writeIssuePhase(fixture.root, 'migrate-unified-stranded', 'P-synth');
  writeIssuePhase(fixture.root, 'migrate-unified-stranded', 'I-synth');
  writeIssuePhase(fixture.root, 'migrate-unified-stranded', 'I-ready');
  writeFixtureFile(fixture.root, 'issues/open/migrate-unified-stranded/implementation/plan.md', '# Plan\n');
  writeFixtureFile(fixture.root, 'issues/open/migrate-unified-stranded/run-status.yaml', STRANDED_UNIFIED_RUN_STATUS);
  assert(
    runCliCore(['status-read', 'issue', 'migrate-unified-stranded'], fixture.root, () => undefined) === 1,
    'expected the stranded unified.synthesize status-read to fail'
  );
  let healOutput = '';
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-unified-stranded'], fixture.root, (message) => {
      healOutput = message;
    }) === 0,
    'expected the stranded unified.synthesize migration to repair'
  );
  const heal = JSON.parse(healOutput) as SuccessfulRunStatusMigration;
  assert(heal.outcome === 'migrated', 'expected the stranded unified.synthesize migration to report migrated');
  assertHealedUnifiedStatus(heal.status.status, 'the migrated stranded unified status');

  createIssueState(fixture.root, 'transition-unified-guard', fixture.created);
  writeIssuePhase(fixture.root, 'transition-unified-guard', 'P-synth');
  writeIssuePhase(fixture.root, 'transition-unified-guard', 'I-synth');
  writeFixtureFile(fixture.root, 'issues/open/transition-unified-guard/run-status.yaml', STRANDED_UNIFIED_RUN_STATUS);
  assertThrowsContaining(
    () =>
      runCliCore(
        ['transition', 'issue', 'transition-unified-guard', 'I-ready', '--message', 'strand attempt'],
        fixture.root,
        () => undefined
      ),
    ['Refusing phase transition that would strand the run status', 'unified.synthesize']
  );
  assert(
    parseIssueState(
      fs.readFileSync(path.join(fixture.root, 'issues/open/transition-unified-guard/state.yaml'), 'utf8'),
      'issues/open/transition-unified-guard/state.yaml'
    ).phase === 'I-synth',
    'expected the refused transition to leave state.yaml unchanged'
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/transition-unified-guard/run-status.yaml'), 'utf8') ===
      STRANDED_UNIFIED_RUN_STATUS,
    'expected the refused transition to leave the run status bytes unchanged'
  );

  writeFixtureFile(fixture.root, 'issues/open/transition-unified-guard/implementation/plan.md', '# Plan\n');
  assert(
    runCliCore(
      ['transition', 'issue', 'transition-unified-guard', 'I-ready', '--message', 'heal on transition'],
      fixture.root,
      () => undefined
    ) === 0,
    'expected the provable stranded transition to advance and heal'
  );
  assert(
    parseIssueState(
      fs.readFileSync(path.join(fixture.root, 'issues/open/transition-unified-guard/state.yaml'), 'utf8'),
      'issues/open/transition-unified-guard/state.yaml'
    ).phase === 'I-ready',
    'expected the healed transition to reach I-ready'
  );
  const healedRead = asPresentRunStatusRead(readRunStatus(fixture.root, 'transition-unified-guard'));
  assertHealedUnifiedStatus(healedRead.status, 'the transition-healed unified status');
}

function runStrandedApprovalRepairSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'migrate-stranded', fixture.created);
  writeIssuePhase(fixture.root, 'migrate-stranded', 'P-synth');
  writeIssuePhase(fixture.root, 'migrate-stranded', 'I-draft');
  writeFixtureFile(
    fixture.root,
    'issues/open/migrate-stranded/run-status.yaml',
    'protocol: completion-records/v2\nnext_step: planning.approve\nrecords:\n  planning.position.a: complete\n  planning.position.b: complete\n  planning.rebuttal.round1.a: complete\n  planning.rebuttal.round1.b: complete\n  planning.rebuttal.round2.classify: not-required\n  planning.synthesize: complete\n'
  );
  assert(
    runCliCore(['status-read', 'issue', 'migrate-stranded'], fixture.root, () => undefined) === 1,
    'expected stranded planning.approve status-read to fail'
  );
  let repairOutput = '';
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-stranded'], fixture.root, (message) => {
      repairOutput = message;
    }) === 0,
    'expected stranded planning.approve migration to repair'
  );
  const repair = JSON.parse(repairOutput) as SuccessfulRunStatusMigration;
  assert(repair.outcome === 'migrated', 'expected stranded planning.approve migration to report migrated');
  assertVersionedStatus(repair.status.status, 'implementation.position.a', {
    'planning.position.a': 'complete',
    'planning.position.b': 'complete',
    'planning.rebuttal.round1.a': 'complete',
    'planning.rebuttal.round1.b': 'complete',
    'planning.rebuttal.round2.classify': 'not-required',
    'planning.synthesize': 'complete'
  });
  let strandedNoopOutput = '';
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-stranded'], fixture.root, (message) => {
      strandedNoopOutput = message;
    }) === 0,
    'expected repaired stranded status migration to succeed'
  );
  assert(
    (JSON.parse(strandedNoopOutput) as SuccessfulRunStatusMigration).outcome === 'noop',
    'expected repaired stranded status migration to report noop'
  );

  createIssueState(fixture.root, 'migrate-routeback', fixture.created);
  for (const phase of ['P-synth', 'I-draft', 'I-synth', 'I-ready', 'C-ready', 'C-fix'] as const) {
    writeIssuePhase(fixture.root, 'migrate-routeback', phase);
  }
  writeFixtureFile(
    fixture.root,
    'issues/open/migrate-routeback/run-status.yaml',
    'protocol: completion-records/v2\nnext_step: merge.shared-logic-hold\nrecords:\n  implementation.execute: complete\n  repair.execute: complete\nmerge_verdicts:\n  b: merge-ready\n'
  );
  assert(
    runCliCore(['status-read', 'issue', 'migrate-routeback'], fixture.root, () => undefined) === 1,
    'expected a routed-back merge hold status-read to fail before migration'
  );
  let routeBackOutput = '';
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-routeback'], fixture.root, (message) => {
      routeBackOutput = message;
    }) === 0,
    'expected the routed-back merge hold to repair'
  );
  const routeBack = JSON.parse(routeBackOutput) as SuccessfulRunStatusMigration;
  assert(routeBack.outcome === 'migrated', 'expected the routed-back merge hold migration to report migrated');
  assertVersionedStatus(routeBack.status.status, 'repair.execute', { 'implementation.execute': 'complete' });
  assert(
    routeBack.status.status.merge_verdicts === undefined,
    'expected the routed-back merge hold repair to drop stale merge verdicts'
  );
}

function runShorthandMigrationSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'migrate-shorthand', fixture.created);
  writeRunStatusFixture(fixture.root, 'issues/open/migrate-shorthand/run-status.yaml', {
    next_step: 'planning.position.a',
    merge_verdicts: { a: 'merge-ready' }
  });
  let shorthandMigrationOutput = '';
  assert(
    runCliCore(['status-migrate', 'migrate-shorthand'], fixture.root, (message) => {
      shorthandMigrationOutput = message;
    }) === 0,
    'expected shorthand status-migrate to succeed'
  );
  const shorthandMigration = JSON.parse(shorthandMigrationOutput) as SuccessfulRunStatusMigration;
  assert(shorthandMigration.outcome === 'migrated', 'expected shorthand migration to report migrated');
  assertVersionedStatus(shorthandMigration.status.status, 'planning.position.a', {}, { a: 'merge-ready' });
  const shorthandBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/migrate-shorthand/run-status.yaml'),
    'utf8'
  );
  let shorthandNoopOutput = '';
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-shorthand'], fixture.root, (message) => {
      shorthandNoopOutput = message;
    }) === 0,
    'expected current status-migrate to be a no-op'
  );
  const shorthandNoop = JSON.parse(shorthandNoopOutput) as SuccessfulRunStatusMigration;
  assert(shorthandNoop.outcome === 'noop', 'expected current migration to report noop');
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/migrate-shorthand/run-status.yaml'), 'utf8') ===
      shorthandBytes,
    'expected a second migration to be byte-identical'
  );
}

function runQualifiedMigrationSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'migrate-issue', fixture.created);
  writeRunStatusFixture(fixture.root, 'issues/open/migrate-issue/run-status.yaml', {
    next_step: 'planning.position.a'
  });
  let issueMigrationOutput = '';
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-issue'], fixture.root, (message) => {
      issueMigrationOutput = message;
    }) === 0,
    'expected issue-qualified migration to succeed'
  );
  assert(
    (JSON.parse(issueMigrationOutput) as SuccessfulRunStatusMigration).outcome === 'migrated',
    'expected issue-qualified migration to report migrated'
  );

  createSeriesFixture({ root: fixture.root, series: 'migrate-series', leaf: 'leaf', created: fixture.created });
  writeRunStatusFixture(fixture.root, 'issues/open/migrate-series/01-leaf/01p-leaf/run-status.yaml', {
    next_step: 'planning.position.a'
  });
  let seriesMigrationOutput = '';
  assert(
    runCliCore(['status-migrate', 'series', 'migrate-series', 'leaf'], fixture.root, (message) => {
      seriesMigrationOutput = message;
    }) === 0,
    'expected series-qualified migration to succeed'
  );
  assert(
    (JSON.parse(seriesMigrationOutput) as SuccessfulRunStatusMigration).outcome === 'migrated',
    'expected series-qualified migration to report migrated'
  );
}

function runMigrationRefusalSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'migrate-future', fixture.created);
  writeFixtureFile(
    fixture.root,
    'issues/open/migrate-future/run-status.yaml',
    'protocol: completion-records/v10\nnext_step: planning.position.a\n'
  );
  const futureBytes = fs.readFileSync(path.join(fixture.root, 'issues/open/migrate-future/run-status.yaml'), 'utf8');
  let futureReadOutput = '';
  let futureMigrateOutput = '';
  assert(
    runCliCore(['status-read', 'issue', 'migrate-future'], fixture.root, (message) => {
      futureReadOutput = message;
    }) === 1,
    'expected future status-read to fail'
  );
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-future'], fixture.root, (message) => {
      futureMigrateOutput = message;
    }) === 1,
    'expected future migration to refuse'
  );
  assert(
    futureMigrateOutput === futureReadOutput,
    'expected future migration refusal to match status-read verdict output'
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/migrate-future/run-status.yaml'), 'utf8') === futureBytes,
    'expected future migration refusal to leave bytes unchanged'
  );

  createIssueState(fixture.root, 'migrate-malformed', fixture.created);
  writeFixtureFile(
    fixture.root,
    'issues/open/migrate-malformed/run-status.yaml',
    'protocol: completion-records/v1\nnext_step: planning.position.a\n'
  );
  const malformedBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/migrate-malformed/run-status.yaml'),
    'utf8'
  );
  let malformedReadOutput = '';
  let malformedMigrateOutput = '';
  assert(
    runCliCore(['status-read', 'issue', 'migrate-malformed'], fixture.root, (message) => {
      malformedReadOutput = message;
    }) === 1,
    'expected malformed status-read to fail'
  );
  assert(
    runCliCore(['status-migrate', 'issue', 'migrate-malformed'], fixture.root, (message) => {
      malformedMigrateOutput = message;
    }) === 1,
    'expected malformed migration to refuse'
  );
  assert(
    malformedMigrateOutput === malformedReadOutput,
    'expected malformed migration refusal to match status-read verdict output'
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/migrate-malformed/run-status.yaml'), 'utf8') ===
      malformedBytes,
    'expected malformed migration refusal to leave bytes unchanged'
  );
}

export function runRunStatusMigrationAllSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  prepareMigrationAllFixture(fixture);
  const firstPaths = runFirstMigrationSweepSelfTests(fixture);
  runRepeatedMigrationSweepSelfTest(fixture, firstPaths);
}

function prepareMigrationAllFixture(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'migrate-all-current', fixture.created);
  createIssueState(fixture.root, 'migrate-all-legacy', fixture.created);
  createIssueState(fixture.root, 'migrate-all-v1', fixture.created);
  createIssueState(fixture.root, 'migrate-all-future', fixture.created);
  createIssueState(fixture.root, 'migrate-all-malformed', fixture.created);
  createSeriesFixture({ root: fixture.root, series: 'migrate-all-series', leaf: 'leaf', created: fixture.created });
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'migrate-all-current' },
    nextStep: 'planning.position.a'
  });
  writeRunStatusFixture(fixture.root, 'issues/open/migrate-all-legacy/run-status.yaml', {
    next_step: 'planning.position.a',
    merge_verdicts: { a: 'merge-ready' }
  });
  writeFixtureFile(
    fixture.root,
    'issues/open/migrate-all-v1/run-status.yaml',
    'protocol: completion-records/v1\nnext_step: planning.rebuttal.round1.a\nrecords:\n  planning.position.a: complete\nmerge_verdicts:\n  a: merge-ready\n'
  );
  writeFixtureFile(
    fixture.root,
    'issues/open/migrate-all-future/run-status.yaml',
    'protocol: completion-records/v10\nnext_step: planning.position.a\nfuture: true\n'
  );
  writeFixtureFile(
    fixture.root,
    'issues/open/migrate-all-malformed/run-status.yaml',
    'protocol: completion-records/v2\nnext_step: planning.position.a\n'
  );
  writeFixtureFile(
    fixture.root,
    'issues/open/migrate-all-series/01-leaf/01p-leaf/run-status.yaml',
    'protocol: completion-records/v1\nnext_step: planning.rebuttal.round1.a\nrecords:\n  planning.position.a: complete\n'
  );
}

function runFirstMigrationSweepSelfTests(fixture: FixtureRepo): string[] {
  let firstOutput = '';
  assert(
    runCliCore(['status-migrate-all'], fixture.root, (message) => {
      firstOutput = message;
    }) === 0,
    'expected status-migrate-all to succeed'
  );
  const firstSweep = JSON.parse(firstOutput) as StatusMigrateAllResult;
  const firstPaths = firstSweep.results.map((entry) => migrationResultPath(entry.result));
  assert(
    firstPaths.join('|') === [...firstPaths].sort((left, right) => left.localeCompare(right)).join('|'),
    `expected stable migration order, got ${firstPaths.join('|')}`
  );
  const firstByPath = new Map(
    firstSweep.results.map((entry) => [migrationResultPath(entry.result), migrationResultLabel(entry.result)])
  );
  assert(
    firstByPath.get('issues/open/migrate-all-current/run-status.yaml') === 'noop',
    'expected current status to be a migration no-op'
  );
  assert(
    firstByPath.get('issues/open/migrate-all-legacy/run-status.yaml') === 'migrated',
    'expected protocol-absent status to migrate'
  );
  assert(
    firstByPath.get('issues/open/migrate-all-v1/run-status.yaml') === 'migrated',
    'expected v1 predecessor status to migrate'
  );
  assert(
    firstByPath.get('issues/open/migrate-all-series/01-leaf/01p-leaf/run-status.yaml') === 'migrated',
    'expected series v1 predecessor status to migrate'
  );
  assert(
    firstByPath.get('issues/open/migrate-all-future/run-status.yaml') === 'unsupported-future',
    'expected unsupported future status to be isolated'
  );
  assert(
    firstByPath.get('issues/open/migrate-all-malformed/run-status.yaml') === 'malformed',
    'expected malformed status to be isolated'
  );
  assertVersionedStatus(
    asPresentRunStatusRead(readRunStatus(fixture.root, 'migrate-all-v1')).status,
    'planning.rebuttal.round1.a',
    { 'planning.position.a': 'complete' },
    { a: 'merge-ready' }
  );
  assertVersionedStatus(
    asPresentRunStatusRead(
      readRunStatusByTargetRequest(
        { execRoot: fixture.root, locator: { target: 'series', series: 'migrate-all-series', leaf: 'leaf' } },
        true
      )
    ).status,
    'planning.rebuttal.round1.a',
    { 'planning.position.a': 'complete' }
  );

  return firstPaths;
}

function runRepeatedMigrationSweepSelfTest(fixture: FixtureRepo, firstPaths: string[]): void {
  let secondOutput = '';
  assert(
    runCliCore(['status-migrate-all'], fixture.root, (message) => {
      secondOutput = message;
    }) === 0,
    'expected repeated status-migrate-all to succeed'
  );
  const secondSweep = JSON.parse(secondOutput) as StatusMigrateAllResult;
  const secondPaths = secondSweep.results.map((entry) => migrationResultPath(entry.result));
  assert(
    secondPaths.join('|') === firstPaths.join('|'),
    'expected repeated migration sweep to keep the same target order'
  );
  assert(
    secondSweep.results.every((entry) => migrationResultLabel(entry.result) !== 'migrated'),
    'expected no remaining migratable run-status files after the first sweep'
  );
}

export function runReconcileMergeCliFixture(root: string, args: string[]): MergeReconciliationResult {
  let output = '';
  assert(
    runCliCore(['reconcile-merge', ...args], root, (message) => {
      output = message;
    }) === 0,
    'expected reconcile-merge CLI to succeed'
  );
  return JSON.parse(output) as MergeReconciliationResult;
}
