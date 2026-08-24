#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { RunStatusBlockedLedger } from '../lifecycle-model';
import { RUN_STATUS_PROTOCOL_V3 } from '../lifecycle-model';
import { branchForSlug } from '../run-status-protocol';
import { parseIssueState, parseSeriesState } from '../config-state-codec';
import { assert, createIssueState } from '../repository-discovery';
import { runStatusBlockedLedger } from '../run-status-boundaries';
import { createVersionedRunStatus, readRunStatus, readRunStatusByTargetRequest } from '../run-status-store';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { writeRunStatusNextStep } from '../run-status-transitions';
import { execGit } from '../run-status-blocks';
import type { FixtureRepo, FixtureRepoFactory } from '../self-test-support';
import { assertThrows, execGitText } from '../self-test-support';
import { writeDMergeIssueFixture, writeRunStatusFixture } from '../run-status-self-test-support';
import { writeDMergeSeriesFixture } from '../run-status-transition-self-tests';
import { runReconcileMergeCliFixture } from './run-status-migration-self-test';

export function runMergeReconciliationSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  runContainedMergeReconciliationSelfTest(fixture);
  runMissingBranchReconciliationSelfTest(fixture);
  runMalformedBranchReconciliationSelfTest(fixture);
  runMissingObjectReconciliationSelfTest(fixture);
  runNotContainedReconciliationSelfTest(fixture);
  runUnverifiableReconciliationSelfTests(fixture);
  runSeriesReconciliationSelfTests(fixture);
  runCandidateOverrideReconciliationSelfTests(fixture);
}

function runContainedMergeReconciliationSelfTest(fixture: FixtureRepo): void {
  const head = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  writeDMergeIssueFixture(fixture.root, 'reconcile-contained', fixture.created);
  const reconciliationBlocked: RunStatusBlockedLedger = {
    events: [
      {
        event: 'opened',
        block_id: '11111111-1111-4111-8111-111111111111',
        source_step: 'check.review',
        slot: 'a',
        recorded_at: fixture.created,
        blocking_clause: 'Merge reconciliation must preserve block history.',
        evidence: 'The issue resolved a review block before D-merge.',
        route: { kind: 'consult-round', route_target: 'implementation' }
      },
      {
        event: 'resolved',
        block_id: '11111111-1111-4111-8111-111111111111',
        slot: 'a',
        recorded_at: fixture.created,
        resolution_action: 'resume-source',
        resume_step: 'check.review'
      }
    ]
  };
  writeRunStatusFixture(
    fixture.root,
    'issues/open/reconcile-contained/run-status.yaml',
    createVersionedRunStatus('merge.execute', {}, { a: 'merge-ready', b: 'merge-ready' }, reconciliationBlocked)
  );
  execGit(fixture.root, ['branch', branchForSlug('reconcile-contained', fixture.config), head]);
  const recorded = runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-contained']);
  const containedState = parseIssueState(
    fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-contained/state.yaml'), 'utf8'),
    'issues/open/reconcile-contained/state.yaml'
  );
  const containedStatus = asPresentRunStatusRead(readRunStatus(fixture.root, 'reconcile-contained'));
  assert(
    recorded.outcome === 'recorded' &&
      containedState.merge_candidate?.status === 'recorded' &&
      containedState.merge_candidate.commit === head &&
      containedStatus.status.protocol === RUN_STATUS_PROTOCOL_V3 &&
      containedStatus.status.records['merge.landed'] === 'detected' &&
      JSON.stringify(runStatusBlockedLedger(containedStatus.status)) === JSON.stringify(reconciliationBlocked),
    'expected contained v3 D-merge target to record landed status without dropping block history'
  );
  assert(
    containedStatus.status.next_step === 'merge.execute' &&
      containedStatus.terminalSentence === 'Next step: Merge landed — finalization pending; run merge-issue.',
    'expected landed status-read to keep machine next_step and render finalization sentence'
  );
  const containedBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/reconcile-contained/run-status.yaml'),
    'utf8'
  );
  const repeated = runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-contained']);
  assert(
    repeated.outcome === 'already-recorded' &&
      fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-contained/run-status.yaml'), 'utf8') ===
        containedBytes,
    'expected repeated reconciliation to be idempotent'
  );

  writeDMergeIssueFixture(fixture.root, 'reconcile-missing-branch', fixture.created);
}

function runMissingBranchReconciliationSelfTest(fixture: FixtureRepo): void {
  const missingBranch = runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-missing-branch']);
  const missingBranchState = parseIssueState(
    fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-missing-branch/state.yaml'), 'utf8'),
    'issues/open/reconcile-missing-branch/state.yaml'
  );
  assert(
    missingBranch.outcome === 'unverifiable' &&
      missingBranchState.merge_candidate?.status === 'unverifiable' &&
      missingBranchState.merge_candidate.reason === 'branch-ref-missing',
    'expected missing legacy branch to become durable unverifiable evidence'
  );

  writeDMergeIssueFixture(fixture.root, 'reconcile-malformed-branch', fixture.created);
}

function runMalformedBranchReconciliationSelfTest(fixture: FixtureRepo): void {
  const malformedBranch = branchForSlug('reconcile-malformed-branch', fixture.config);
  const malformedBranchRefPath = path.join(fixture.root, '.git', 'refs', 'heads', malformedBranch);
  fs.writeFileSync(malformedBranchRefPath, 'not-a-sha\n', 'utf8');
  const malformedBranchStateBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/reconcile-malformed-branch/state.yaml'),
    'utf8'
  );
  const malformedBranchStatusBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/reconcile-malformed-branch/run-status.yaml'),
    'utf8'
  );
  const malformedBranchResult = runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-malformed-branch']);
  fs.rmSync(malformedBranchRefPath);
  assert(malformedBranchResult.outcome === 'command-error', 'expected malformed branch command error');
  assert(malformedBranchResult.stage === 'candidate-capture', 'expected candidate-capture diagnostics');
  assert(
    [
      malformedBranchResult.target === 'issue:reconcile-malformed-branch',
      malformedBranchResult.branch === malformedBranch,
      malformedBranchResult.controlRoot === fixture.root,
      malformedBranchResult.command.includes(`refs/heads/${malformedBranch}`),
      malformedBranchResult.status === 1,
      malformedBranchResult.signal === null,
      malformedBranchResult.stdout === '',
      malformedBranchResult.stderr.includes('ignoring broken ref'),
      malformedBranchResult.blockedReason === 'managed branch ref could not be resolved to a full commit',
      malformedBranchResult.remedy.includes(malformedBranch)
    ].every(Boolean),
    'expected malformed present branch to return complete candidate-capture command diagnostics'
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-malformed-branch/state.yaml'), 'utf8') ===
      malformedBranchStateBytes,
    'expected malformed branch candidate capture to leave state bytes unchanged'
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-malformed-branch/run-status.yaml'), 'utf8') ===
      malformedBranchStatusBytes,
    'expected malformed branch candidate capture to leave run-status bytes unchanged'
  );

  writeDMergeIssueFixture(fixture.root, 'reconcile-missing-object', fixture.created);
}

function runMissingObjectReconciliationSelfTest(fixture: FixtureRepo): void {
  const missingObjectBranch = branchForSlug('reconcile-missing-object', fixture.config);
  const missingObjectBranchRefPath = path.join(fixture.root, '.git', 'refs', 'heads', missingObjectBranch);
  fs.writeFileSync(missingObjectBranchRefPath, `${'1'.repeat(40)}\n`, 'utf8');
  const missingObjectStateBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/reconcile-missing-object/state.yaml'),
    'utf8'
  );
  const missingObjectStatusBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/reconcile-missing-object/run-status.yaml'),
    'utf8'
  );
  const missingObjectResult = runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-missing-object']);
  fs.rmSync(missingObjectBranchRefPath);
  assert(
    missingObjectResult.outcome === 'command-error' &&
      missingObjectResult.stage === 'candidate-capture' &&
      missingObjectResult.command.includes(`${missingObjectBranch}^{commit}`) &&
      missingObjectResult.status === 1 &&
      missingObjectResult.blockedReason === 'managed branch ref could not be resolved to a full commit',
    'expected present branch with a missing object to remain a candidate-capture command error'
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-missing-object/state.yaml'), 'utf8') ===
      missingObjectStateBytes,
    'expected missing-object candidate capture to leave state bytes unchanged'
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-missing-object/run-status.yaml'), 'utf8') ===
      missingObjectStatusBytes,
    'expected missing-object candidate capture to leave run-status bytes unchanged'
  );
}

function runNotContainedReconciliationSelfTest(fixture: FixtureRepo): void {
  const tree = execGitText(fixture.root, ['write-tree']);
  const orphan = execGitText(fixture.root, ['commit-tree', tree, '-m', 'orphan candidate']);
  writeDMergeIssueFixture(fixture.root, 'reconcile-not-contained', fixture.created, {
    status: 'recorded',
    commit: orphan
  });
  const notContainedBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/reconcile-not-contained/run-status.yaml'),
    'utf8'
  );
  const notContained = runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-not-contained']);
  assert(
    notContained.outcome === 'not-contained' &&
      fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-not-contained/run-status.yaml'), 'utf8') ===
        notContainedBytes,
    'expected uncontained candidate to leave run status unchanged'
  );

  writeDMergeIssueFixture(fixture.root, 'reconcile-command-error', fixture.created, {
    status: 'recorded',
    commit: '0'.repeat(40)
  });
}

function runUnverifiableReconciliationSelfTests(fixture: FixtureRepo): void {
  const head = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  const commandErrorBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/reconcile-command-error/run-status.yaml'),
    'utf8'
  );
  const commandError = runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-command-error']);
  assert(
    commandError.outcome === 'command-error' &&
      commandError.stage === 'containment' &&
      fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-command-error/run-status.yaml'), 'utf8') ===
        commandErrorBytes,
    'expected containment command error to leave run status unchanged'
  );

  writeDMergeIssueFixture(fixture.root, 'reconcile-unverifiable', fixture.created, {
    status: 'unverifiable',
    reason: 'branch-ref-missing'
  });
  const unverifiable = runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-unverifiable']);
  assert(unverifiable.outcome === 'unverifiable', 'expected durable unverifiable evidence to skip containment');

  writeDMergeIssueFixture(fixture.root, 'reconcile-deleted-branch', fixture.created, {
    status: 'recorded',
    commit: head
  });
  const deletedBranch = runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-deleted-branch']);
  assert(
    deletedBranch.outcome === 'recorded' &&
      asPresentRunStatusRead(readRunStatus(fixture.root, 'reconcile-deleted-branch')).status.records['merge.landed'] ===
        'detected',
    'expected deleted branch after capture not to block containment against the recorded commit'
  );
}

function runSeriesReconciliationSelfTests(fixture: FixtureRepo): void {
  const head = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  writeDMergeSeriesFixture(fixture.root, 'reconcile-series', 'leaf', fixture.created, {
    status: 'recorded',
    commit: head
  });
  const series = runReconcileMergeCliFixture(fixture.root, ['series', 'reconcile-series', 'leaf']);
  const seriesStatus = asPresentRunStatusRead(
    readRunStatusByTargetRequest(
      { execRoot: fixture.root, locator: { target: 'series', series: 'reconcile-series', leaf: 'leaf' } },
      true
    )
  );
  assert(
    series.outcome === 'recorded' && seriesStatus.status.records['merge.landed'] === 'detected',
    'expected series leaf reconciliation to record landed status'
  );

  createIssueState(fixture.root, 'reconcile-wrong-phase', fixture.created);
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'reconcile-wrong-phase' },
    nextStep: 'planning.position.a'
  });
  assertThrows(
    () => runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-wrong-phase']),
    'Merge reconciliation requires D-merge'
  );
}

// The override is the recovery verb for a leaf whose recorded candidate was rewritten by the merge's
// own rebase. It replaces the evidence `establishMergeCandidateEvidence` short-circuits on, so these
// cases pin both halves of that trade: it must correct the stale record once the commit it names is
// proven in HEAD, and it must refuse exactly as hard as the ordinary path when the commit is not.
function runCandidateOverrideReconciliationSelfTests(fixture: FixtureRepo): void {
  const head = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  const tree = execGitText(fixture.root, ['write-tree']);
  const stale = execGitText(fixture.root, ['commit-tree', tree, '-m', 'pre-rebase candidate']);
  runOverrideCorrectsStaleSeriesCandidateSelfTest(fixture, head, stale);
  runOverrideStillProvesContainmentSelfTest(fixture, tree, stale);
  runOverrideRejectsUnusableCommitSelfTests(fixture);
}

function runOverrideCorrectsStaleSeriesCandidateSelfTest(fixture: FixtureRepo, head: string, stale: string): void {
  writeDMergeSeriesFixture(fixture.root, 'reconcile-override-series', 'leaf', fixture.created, {
    status: 'recorded',
    commit: stale
  });
  const stranded = runReconcileMergeCliFixture(fixture.root, ['series', 'reconcile-override-series', 'leaf']);
  assert(
    stranded.outcome === 'not-contained',
    'expected the rewritten pre-rebase candidate to strand the leaf before the override runs'
  );
  const overridden = runReconcileMergeCliFixture(fixture.root, [
    'series',
    'reconcile-override-series',
    'leaf',
    '--candidate',
    head
  ]);
  const overriddenState = parseSeriesState(
    fs.readFileSync(path.join(fixture.root, 'issues/open/reconcile-override-series/state.yaml'), 'utf8'),
    'issues/open/reconcile-override-series/state.yaml'
  );
  const overriddenCandidate = overriddenState.leaves.leaf.merge_candidate;
  const overriddenStatus = asPresentRunStatusRead(
    readRunStatusByTargetRequest(
      { execRoot: fixture.root, locator: { target: 'series', series: 'reconcile-override-series', leaf: 'leaf' } },
      true
    )
  );
  assert(
    overridden.outcome === 'recorded' &&
      overriddenCandidate?.status === 'recorded' &&
      overriddenCandidate.commit === head &&
      overriddenStatus.status.records['merge.landed'] === 'detected',
    'expected the override to record landed status and rewrite the stale series candidate to the merged commit'
  );
}

function runOverrideStillProvesContainmentSelfTest(fixture: FixtureRepo, tree: string, stale: string): void {
  const uncontained = execGitText(fixture.root, ['commit-tree', tree, '-m', 'uncontained override']);
  writeDMergeIssueFixture(fixture.root, 'reconcile-override-uncontained', fixture.created, {
    status: 'recorded',
    commit: stale
  });
  const statePath = path.join(fixture.root, 'issues/open/reconcile-override-uncontained/state.yaml');
  const statusPath = path.join(fixture.root, 'issues/open/reconcile-override-uncontained/run-status.yaml');
  const stateBytes = fs.readFileSync(statePath, 'utf8');
  const statusBytes = fs.readFileSync(statusPath, 'utf8');
  const refused = runReconcileMergeCliFixture(fixture.root, [
    'issue',
    'reconcile-override-uncontained',
    '--candidate',
    uncontained
  ]);
  assert(
    refused.outcome === 'not-contained' &&
      fs.readFileSync(statePath, 'utf8') === stateBytes &&
      fs.readFileSync(statusPath, 'utf8') === statusBytes,
    'expected an override naming an uncontained commit to refuse without touching state or run status'
  );
}

// The abbreviation case is the one that cost two sessions: `--candidate 2e3f070e` reads as a missing
// feature rather than a rejected argument, so the usage text has to be what an operator sees.
function runOverrideRejectsUnusableCommitSelfTests(fixture: FixtureRepo): void {
  const head = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  writeDMergeIssueFixture(fixture.root, 'reconcile-override-usage', fixture.created, {
    status: 'recorded',
    commit: head
  });
  assertThrows(
    () =>
      runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-override-usage', '--candidate', head.slice(0, 8)]),
    '--candidate <full-commit>'
  );
  assertThrows(
    () =>
      runReconcileMergeCliFixture(fixture.root, [
        'issue',
        'reconcile-override-usage',
        '--candidate',
        head.toUpperCase()
      ]),
    '--candidate <full-commit>'
  );
  assertThrows(
    () => runReconcileMergeCliFixture(fixture.root, ['issue', 'reconcile-override-usage', '--commit', head]),
    '--candidate <full-commit>'
  );
}
