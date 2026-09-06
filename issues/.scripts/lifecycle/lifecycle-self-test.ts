#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { parseIssueState, parseSeriesState } from './config-state-codec';
import { isDrillTargetIfPresent, isMergeHeldTarget } from './drill-marker';
import { execGit } from './run-status-blocks';
import { assert, createIssueState } from './repository-discovery';
import { runCliCore, runSelfTest as runExistingSelfTest } from './self-tests/run-lifecycle-self-tests';
import {
  assertThrows,
  clonedFixtureRepo,
  createFixtureRepoFactory,
  execGitText,
  runFixtureCleanupSelfTests,
  writeFixtureFile
} from './self-tests/fixture-repository';

export {
  runApprovalSelfTests,
  runArtifactBudgetSelfTests,
  runAuditAndTransitionSelfTests,
  runCliCore,
  runMergeReconciliationSelfTests,
  runReconcileMergeCliFixture,
  runResolverSelfTests,
  runRunStatusCheckpointSelfTests,
  runRunStatusMigrationAllSelfTests,
  runRunStatusMigrationSelfTests,
  runRunStatusQualifiedTargetSelfTests,
  runRunStatusRecordCliSelfTests,
  runRunStatusSelfTests,
  runRunStatusSeriesCollisionSelfTests,
  runRunStatusValidationSelfTests,
  runRunStatusVerdictSelfTests,
  runRunStatusWorktreeCliSelfTests,
  runTokenLedgerSelfTests
} from './self-tests/run-lifecycle-self-tests';

function mergeHoldCommitFiles(root: string): string[] {
  return execGitText(root, ['show', '--name-only', '--format=', 'HEAD'])
    .split('\n')
    .filter((entry) => entry.length > 0)
    .sort();
}

interface MergeHoldFixture {
  root: string;
  worktreeRoot: string;
  issueStatePath: string;
  worktreeIssueStatePath: string;
  seriesStatePath: string;
}

function createMergeHoldFixture(): MergeHoldFixture {
  const fixture = createFixtureRepoFactory()();
  createIssueState(fixture.root, 'merge-hold-issue', fixture.created);
  execGit(fixture.root, ['add', '.']);
  execGit(fixture.root, ['commit', '-m', 'add merge hold issue']);
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-merge-hold', 'issues/worktrees/merge-hold', 'HEAD']);
  const worktreeRoot = path.join(fixture.root, 'issues', 'worktrees', 'merge-hold');
  return {
    root: fixture.root,
    worktreeRoot,
    issueStatePath: path.join(fixture.root, 'issues', 'open', 'sample', 'state.yaml'),
    worktreeIssueStatePath: path.join(worktreeRoot, 'issues', 'open', 'sample', 'state.yaml'),
    seriesStatePath: path.join(fixture.root, 'issues', 'open', 'series', 'state.yaml')
  };
}

function runIssueMergeHoldSelfTests(fixture: MergeHoldFixture): void {
  const { worktreeRoot, issueStatePath, worktreeIssueStatePath } = fixture;

  assert(!isMergeHeldTarget(fixture.root, { target: 'issue', slug: 'sample' }), 'expected absent issue hold to be no');
  assert(
    !isMergeHeldTarget(fixture.root, { target: 'series', series: 'series', leaf: 'sample' }),
    'expected absent series hold to be no'
  );

  writeFixtureFile(fixture.root, 'issues/open/sample/implementation/plan.md', '# Unrelated plan\n');
  writeFixtureFile(fixture.root, 'issues/open/sample/run-status.yaml', 'unrelated run status\n');
  execGit(fixture.root, ['add', 'issues/open/sample/implementation/plan.md', 'issues/open/sample/run-status.yaml']);

  runCliCore(['merge-hold', 'issue', 'sample', 'yes', '--message', 'stage issue hold'], worktreeRoot, () => undefined);
  const issueState = parseIssueState(fs.readFileSync(issueStatePath, 'utf8'), 'issues/open/sample/state.yaml');
  const worktreeIssueState = parseIssueState(
    fs.readFileSync(worktreeIssueStatePath, 'utf8'),
    'issues/open/sample/state.yaml'
  );
  assert(issueState.merge_hold === 'yes', 'expected issue hold to persist in control root');
  assert(issueState.inspector_2 === 'judge', 'expected issue writer to preserve inspector posture');
  assert(worktreeIssueState.merge_hold === undefined, 'expected worktree state to remain unchanged');
  assert(
    execGitText(fixture.root, ['show', '--format=%s', '--no-patch', 'HEAD']) === 'stage issue hold',
    'expected issue reason to be commit message'
  );
  assert(
    JSON.stringify(mergeHoldCommitFiles(fixture.root)) === JSON.stringify(['issues/open/sample/state.yaml']),
    'expected issue checkpoint to contain only state.yaml'
  );
  assert(
    isMergeHeldTarget(fixture.root, { target: 'issue', slug: 'sample' }),
    'expected explicit issue hold to be yes'
  );

  const issueNoopHead = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  assertThrows(
    () => runCliCore(['merge-hold', 'issue', 'sample', 'yes', '--message', 'repeat issue hold'], worktreeRoot),
    'Refusing merge-hold no-op'
  );
  assert(
    execGitText(fixture.root, ['rev-parse', 'HEAD']) === issueNoopHead,
    'expected issue no-op to avoid checkpoint'
  );

  runCliCore(
    ['merge-hold', 'merge-hold-issue', 'yes', '--message', 'stage shorthand hold'],
    worktreeRoot,
    () => undefined
  );
  runCliCore(
    ['merge-hold', 'merge-hold-issue', 'no', '--message', 'clear shorthand hold'],
    worktreeRoot,
    () => undefined
  );
  assert(
    parseIssueState(
      fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'merge-hold-issue', 'state.yaml'), 'utf8'),
      'issues/open/merge-hold-issue/state.yaml'
    ).merge_hold === 'no',
    'expected shorthand issue target to clear the hold'
  );
}

function runSeriesMergeHoldSelfTests(fixture: MergeHoldFixture): void {
  const { worktreeRoot, seriesStatePath } = fixture;
  writeFixtureFile(fixture.root, 'issues/open/series/01-sample/01s-sample.md', '# Sample edited\n');
  runCliCore(
    ['merge-hold', 'series', 'series', 'sample', 'yes', '--message', 'stage series hold'],
    worktreeRoot,
    () => undefined
  );
  const seriesState = parseSeriesState(fs.readFileSync(seriesStatePath, 'utf8'), 'issues/open/series/state.yaml');
  assert(seriesState.leaves.sample.merge_hold === 'yes', 'expected series hold to persist');
  assert(seriesState.leaves.sample.inspector_2 === 'judge', 'expected series writer to preserve inspector posture');
  assert(
    execGitText(fixture.root, ['show', '--format=%s', '--no-patch', 'HEAD']) === 'stage series hold',
    'expected series reason to be commit message'
  );
  assert(
    JSON.stringify(mergeHoldCommitFiles(fixture.root)) ===
      JSON.stringify(['issues/open/series/01-sample/01s-sample.md', 'issues/open/series/state.yaml']),
    'expected series checkpoint to contain only the leaf artifact and series state'
  );
  assert(
    isMergeHeldTarget(fixture.root, { target: 'series', series: 'series', leaf: 'sample' }),
    'expected explicit series hold to be yes'
  );
  const seriesNoopHead = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  assertThrows(
    () =>
      runCliCore(['merge-hold', 'series', 'series', 'sample', 'yes', '--message', 'repeat series hold'], worktreeRoot),
    'Refusing merge-hold no-op'
  );
  assert(
    execGitText(fixture.root, ['rev-parse', 'HEAD']) === seriesNoopHead,
    'expected series no-op to avoid checkpoint'
  );
  runCliCore(
    ['merge-hold', 'series', 'series', 'sample', 'no', '--message', 'clear series hold'],
    worktreeRoot,
    () => undefined
  );
  assert(
    parseSeriesState(fs.readFileSync(seriesStatePath, 'utf8'), 'issues/open/series/state.yaml').leaves.sample
      .merge_hold === 'no',
    'expected series hold to clear'
  );
  assert(
    JSON.stringify(execGitText(fixture.root, ['diff', '--cached', '--name-only']).split('\n').sort()) ===
      JSON.stringify(['issues/open/sample/implementation/plan.md', 'issues/open/sample/run-status.yaml']),
    'expected unrelated files to remain staged'
  );

  assertThrows(
    () => runCliCore(['merge-hold', 'issue', 'sample', 'maybe', '--message', 'invalid'], worktreeRoot),
    'Expected merge-hold.value to be one of yes, no'
  );
  for (const args of [
    ['merge-hold', 'sample', 'yes'],
    ['merge-hold', 'issue', 'sample', 'yes'],
    ['merge-hold', 'series', 'series', 'sample', 'yes']
  ])
    assertThrows(() => runCliCore(args, worktreeRoot), 'Usage: lifecycle.ts merge-hold');
}

function runMergeHoldSelfTests(): void {
  const fixture = createMergeHoldFixture();
  runIssueMergeHoldSelfTests(fixture);
  runSeriesMergeHoldSelfTests(fixture);
}

function runDrillTargetFormSelfTests(): void {
  const fixture = clonedFixtureRepo();
  assert(
    !isDrillTargetIfPresent(fixture.root, { target: 'issue', slug: 'series' }),
    'expected issue target over a series-form state to read as absent'
  );
  assert(
    !isDrillTargetIfPresent(fixture.root, { target: 'series', series: 'sample', leaf: 'sample' }),
    'expected series target over an issue-form state to read as absent'
  );
  assert(
    !isDrillTargetIfPresent(fixture.root, { target: 'series', series: 'series', leaf: 'retired' }),
    'expected series target with a dropped leaf to read as absent'
  );
  writeFixtureFile(
    fixture.root,
    'issues/open/drilled/state.yaml',
    `slug: drilled\nphase: I-ready\ncreated: '${fixture.created}'\ndrill: true\n`
  );
  assert(
    isDrillTargetIfPresent(fixture.root, { target: 'issue', slug: 'drilled' }),
    'expected matching-form issue drill marker to read as drill'
  );
  writeFixtureFile(
    fixture.root,
    'issues/open/drill-series/state.yaml',
    `series: drill-series\ncreated: '${fixture.created}'\nleaves:\n  leafy: { phase: I-ready, created: '${fixture.created}', drill: true }\n`
  );
  assert(
    isDrillTargetIfPresent(fixture.root, { target: 'series', series: 'drill-series', leaf: 'leafy' }),
    'expected matching-form series drill marker to read as drill'
  );
}

export function runSelfTest(): void {
  runMergeHoldSelfTests();
  runDrillTargetFormSelfTests();
  runFixtureCleanupSelfTests();
  runExistingSelfTest();
}
