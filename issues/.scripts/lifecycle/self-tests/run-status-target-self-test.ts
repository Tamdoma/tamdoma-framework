#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ActivePairTarget } from '../lifecycle-model';
import { RUN_STATUS_PROTOCOL } from '../lifecycle-model';
import type { PresentRunStatusRead } from '../run-status-model';
import { RUN_STATUS_SENTENCES } from '../run-status-model';
import { normalizeAbsolutePath, parseSeriesState, readConfig } from '../config-state-codec';
import { assert, createIssueState, resolveControlRoot, writeIssuePhase } from '../repository-discovery';
import { readActivePairTargetRunStatus, readRunStatusByTargetRequest } from '../run-status-store';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { execGit } from '../run-status-blocks';
import {
  advanceSeriesLeafForApprovalRoot,
  resolveManagedWorktree,
  transitionSeriesLeaf
} from '../lifecycle-repository';
import type { FixtureRepoFactory } from '../self-test-support';
import { addUntrackedSeriesSibling, assertThrows, execGitText } from '../self-test-support';
import {
  createSeriesFixture,
  runCommitContainmentSelfTests,
  runRunStatusPathSelfTests,
  runRunStatusSentenceSelfTests
} from '../run-status-self-test-support';

function currentStatusState(status: ReturnType<typeof readActivePairTargetRunStatus>): 'absent' | 'present' {
  if (!('statusState' in status)) throw new Error(`Expected current run status for ${status.slug}`);
  return status.statusState;
}
import {
  STATUS_RECORD_USAGE,
  advanceSeriesLeafToReady,
  runRunStatusInvalidationSelfTests,
  runRunStatusRefreshRetrySelfTests
} from '../run-status-transition-self-tests';
import { runRunStatusConcurrencySelfTests } from '../run-status-concurrency-self-test';
import { runRunStatusBlockSelfTests } from '../run-status-block-self-tests';
import { STATUS_MIGRATE_USAGE } from '../lifecycle-cli';
import { runRunStatusCliSubprocessSelfTests } from '../cli/cli-self-test-contract';
import { runCliCore } from '../cli/cli-core';
import { runRunStatusValidationSelfTests } from './run-status-validation-self-test';
import { runRunStatusMigrationAllSelfTests, runRunStatusMigrationSelfTests } from './run-status-migration-self-test';
import { runMergeReconciliationSelfTests } from './merge-reconciliation-self-test';
import { runRunStatusRecordCliSelfTests } from './run-status-record-cli-self-test';
import { runRunStatusVerdictSelfTests } from './run-status-verdict-self-test';

export function runRunStatusWorktreeCliSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-status', 'issues/worktrees/status', 'HEAD']);
  const worktreeRoot = path.join(fixture.root, 'issues', 'worktrees', 'status');
  createIssueState(fixture.root, 'absent-status', fixture.created);
  let absentOutput = '';
  runCliCore(['status-read', 'issue', 'absent-status'], worktreeRoot, (message) => {
    absentOutput = message;
  });
  assert(
    absentOutput ===
      JSON.stringify({
        slug: 'absent-status',
        phase: 'P-draft',
        runStatusFilePath: 'issues/open/absent-status/run-status.yaml',
        statusState: 'absent',
        status: null,
        terminalSentence: null
      }),
    'expected status-read CLI to emit a structured absent result'
  );
  let writeOutput = '';
  runCliCore(['status-write', 'folder', 'planning.position.a'], worktreeRoot, (message) => {
    writeOutput = message;
  });
  const controlStatusRepoPath = 'issues/open/series/02-folder/02p-folder/run-status.yaml';
  assert(
    writeOutput ===
      JSON.stringify({
        slug: 'folder',
        phase: 'P-draft',
        runStatusFilePath: controlStatusRepoPath,
        statusState: 'present',
        status: { protocol: RUN_STATUS_PROTOCOL, next_step: 'planning.position.a', records: {} },
        terminalSentence: RUN_STATUS_SENTENCES['planning.position.a']
      }),
    'expected status-write CLI to emit structured JSON'
  );
  assert(
    fs.existsSync(path.join(fixture.root, controlStatusRepoPath)),
    'expected worktree status write to land in the control root'
  );
  assert(
    !fs.existsSync(path.join(worktreeRoot, controlStatusRepoPath)),
    'expected worktree status write to leave the worktree copy untouched'
  );
  let readOutput = '';
  runCliCore(['status-read', 'folder'], worktreeRoot, (message) => {
    readOutput = message;
  });
  assert(readOutput === writeOutput, 'expected status-read CLI to emit the current structured JSON');
}

export function runRunStatusQualifiedTargetSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  createIssueState(fixture.root, 'folder', fixture.created);
  createSeriesFixture({ root: fixture.root, series: 'second-series', leaf: 'folder', created: fixture.created });
  const issueTarget = {
    target: 'issue',
    slug: 'sample',
    phase: 'P-draft',
    stateFilePath: 'issues/open/sample/state.yaml',
    controlRoot: fixture.root,
    pairRoot: 'issues/open/sample',
    pairFilePath: 'issues/open/sample/pair.yaml',
    artifactRoot: 'issues/open/sample',
    sharedArtifactPaths: []
  } satisfies ActivePairTarget;
  const seriesTarget = {
    target: 'series',
    series: 'series',
    leaf: 'sample',
    phase: 'P-draft',
    stateFilePath: 'issues/open/series/state.yaml',
    controlRoot: fixture.root,
    pairRoot: 'issues/open/series/01-sample',
    pairFilePath: 'issues/open/series/01-sample/pair.yaml',
    artifactRoot: 'issues/open/series/01-sample',
    sharedArtifactPaths: ['issues/open/series/state.yaml', 'issues/open/series/SERIES.md']
  } satisfies ActivePairTarget;
  assert(
    currentStatusState(readActivePairTargetRunStatus(fixture.root, issueTarget)) === 'absent',
    'expected active issue target run status reads to allow an absent record'
  );
  assert(
    currentStatusState(readActivePairTargetRunStatus(fixture.root, seriesTarget)) === 'absent',
    'expected active series target run status reads to allow an absent record'
  );
  assertThrows(() => runCliCore(['status-read', 'sample'], fixture.root), 'Expected exactly one candidate for sample');
  assertThrows(
    () => runCliCore(['status-write', 'folder', 'planning.position.a'], fixture.root),
    'Expected exactly one candidate for folder'
  );
  let issueRead = '';
  let seriesRead = '';
  runCliCore(['status-read', 'issue', 'sample'], fixture.root, (message) => {
    issueRead = message;
  });
  runCliCore(['status-read', 'series', 'series', 'sample'], fixture.root, (message) => {
    seriesRead = message;
  });
  assert(
    (JSON.parse(issueRead) as PresentRunStatusRead).runStatusFilePath === 'issues/open/sample/run-status.yaml' &&
      (JSON.parse(seriesRead) as PresentRunStatusRead).runStatusFilePath ===
        'issues/open/series/01-sample/run-status.yaml',
    'expected qualified status-read forms for issue and series targets'
  );
  runCliCore(
    ['status-write', 'series', 'second-series', 'folder', 'planning.position.a'],
    fixture.root,
    () => undefined
  );
  assert(
    fs.existsSync(path.join(fixture.root, 'issues/open/second-series/01-folder/01p-folder/run-status.yaml')),
    'expected qualified series status-write to resolve a collided leaf'
  );
  runCliCore(['status-write', 'issue', 'sample', 'check.review'], fixture.root, () => undefined);
  runCliCore(['status-write', 'series', 'series', 'sample', 'check.review'], fixture.root, () => undefined);
  assert(
    currentStatusState(readActivePairTargetRunStatus(fixture.root, issueTarget)) === 'present',
    'expected active issue target run status reads to resolve a qualified record'
  );
  assert(
    currentStatusState(readActivePairTargetRunStatus(fixture.root, seriesTarget)) === 'present',
    'expected active series target run status reads to resolve a qualified record'
  );
  runQualifiedVerdictTargetSelfTests(fixture);
}

function runQualifiedVerdictTargetSelfTests(fixture: ReturnType<FixtureRepoFactory>): void {
  writeIssuePhase(fixture.root, 'sample', 'C-ready');
  transitionSeriesLeaf(fixture.root, fixture.config, 'series', 'sample', 'C-ready');
  assertThrows(
    () => runCliCore(['status-verdict', 'sample', 'a', 'merge-ready'], fixture.root),
    'Expected exactly one candidate for sample'
  );
  runCliCore(['status-verdict', 'issue', 'sample', 'a', 'merge-ready'], fixture.root, () => undefined);
  runCliCore(
    ['status-verdict', 'series', 'series', 'sample', 'b', 'not-yet-merge-ready'],
    fixture.root,
    () => undefined
  );
  assert(
    asPresentRunStatusRead(
      readRunStatusByTargetRequest({ execRoot: fixture.root, locator: { target: 'issue', slug: 'sample' } }, true)
    ).statusState === 'present',
    'expected qualified issue verdict target to remain readable'
  );
}

export function runRunStatusSeriesCollisionSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  createSeriesFixture({ root: fixture.root, series: 'second-series', leaf: 'folder', created: fixture.created });
  execGit(fixture.root, ['add', '.']);
  execGit(fixture.root, ['commit', '-m', 'add colliding series fixture'], {
    ...process.env,
    GIT_AUTHOR_DATE: fixture.created,
    GIT_COMMITTER_DATE: fixture.created
  });
  runCliCore(['status-write', 'series', 'series', 'folder', 'planning.position.a'], fixture.root, () => undefined);
  runCliCore(
    ['status-write', 'series', 'second-series', 'folder', 'planning.position.b'],
    fixture.root,
    () => undefined
  );
  assertThrows(() => runCliCore(['status-read', 'folder'], fixture.root), 'Expected exactly one candidate for folder');
  fs.rmSync(path.join(fixture.root, 'issues/open/series/02-folder/02p-folder/run-status.yaml'));
  fs.rmSync(path.join(fixture.root, 'issues/open/second-series/01-folder/01p-folder/run-status.yaml'));
  advanceSeriesLeafToReady({ root: fixture.root, config: fixture.config, series: 'series', leaf: 'folder' });
  advanceSeriesLeafToReady({ root: fixture.root, config: fixture.config, series: 'second-series', leaf: 'folder' });
  runCliCore(['status-write', 'series', 'series', 'folder', 'check.review'], fixture.root, () => undefined);
  runCliCore(['status-write', 'series', 'second-series', 'folder', 'check.review'], fixture.root, () => undefined);
  transitionSeriesLeaf(fixture.root, fixture.config, 'series', 'folder', 'C-ready');
  transitionSeriesLeaf(fixture.root, fixture.config, 'second-series', 'folder', 'C-ready');
  assertThrows(
    () => runCliCore(['status-verdict', 'folder', 'a', 'merge-ready'], fixture.root),
    'Expected exactly one candidate for folder'
  );
  runCliCore(['status-verdict', 'series', 'series', 'folder', 'a', 'merge-ready'], fixture.root, () => undefined);
  runCliCore(
    ['status-verdict', 'series', 'second-series', 'folder', 'b', 'not-yet-merge-ready'],
    fixture.root,
    () => undefined
  );
}

export function runRunStatusSelfTests(createFixture: FixtureRepoFactory): void {
  const recordFixture = createFixture();
  runRunStatusSentenceSelfTests();
  runRunStatusPathSelfTests(recordFixture);
  runRunStatusValidationSelfTests(recordFixture);
  runRunStatusMigrationSelfTests(recordFixture);
  runRunStatusMigrationAllSelfTests(createFixture);
  runCommitContainmentSelfTests(createFixture);
  runMergeReconciliationSelfTests(createFixture);
  runRunStatusRecordCliSelfTests(recordFixture);
  runRunStatusRefreshRetrySelfTests(recordFixture);
  runRunStatusInvalidationSelfTests(recordFixture);
  runRunStatusVerdictSelfTests(recordFixture);
  runRunStatusWorktreeCliSelfTests(createFixture);
  runRunStatusQualifiedTargetSelfTests(createFixture);
  runRunStatusSeriesCollisionSelfTests(createFixture);
  runRunStatusConcurrencySelfTests(recordFixture);
  runRunStatusBlockSelfTests(createFixture);
  runRunStatusCliSubprocessSelfTests(recordFixture);
  assertThrows(
    () => runCliCore(['status-read'], recordFixture.root),
    'Usage: lifecycle.ts status-read <slug> OR lifecycle.ts status-read issue <slug> OR lifecycle.ts status-read series <series> <leaf>'
  );
  assertThrows(() => runCliCore(['status-migrate'], recordFixture.root), STATUS_MIGRATE_USAGE);
  assertThrows(
    () => runCliCore(['status-write', 'folder', 'merge.execute'], recordFixture.root),
    'Illegal run-status successor'
  );
  assertThrows(
    () => runCliCore(['status-record', 'folder', 'planning.position.a', 'complete'], recordFixture.root),
    STATUS_RECORD_USAGE
  );
  assertThrows(
    () => runCliCore(['status-verdict', 'folder', 'c', 'merge-ready'], recordFixture.root),
    'Usage: lifecycle.ts status-verdict <slug> <a|b> <merge-ready|not-yet-merge-ready> OR lifecycle.ts status-verdict issue <slug> <a|b> <merge-ready|not-yet-merge-ready> OR lifecycle.ts status-verdict series <series> <leaf> <a|b> <merge-ready|not-yet-merge-ready>'
  );
}

export function runApprovalSelfTests(createFixture: FixtureRepoFactory): void {
  runRootApprovalSelfTests(createFixture);
  runManagedWorktreeApprovalSelfTests(createFixture);
}

function runRootApprovalSelfTests(createFixture: FixtureRepoFactory): void {
  const rootApprovalFixture = createFixture();
  transitionSeriesLeaf(rootApprovalFixture.root, rootApprovalFixture.config, 'series', 'sample', 'C-ready');
  addUntrackedSeriesSibling(rootApprovalFixture.root, rootApprovalFixture.created);
  advanceSeriesLeafForApprovalRoot(rootApprovalFixture.root, rootApprovalFixture.config, 'series', 'sample', 'D-merge');
  advanceSeriesLeafForApprovalRoot(rootApprovalFixture.root, rootApprovalFixture.config, 'series', 'sample', 'D-merge');
  const rootApprovalStatePath = path.join(rootApprovalFixture.root, 'issues', 'open', 'series', 'state.yaml');
  const approvalWritten = parseSeriesState(
    fs.readFileSync(rootApprovalStatePath, 'utf8'),
    'issues/open/series/state.yaml'
  );
  assert(approvalWritten.leaves.sample.phase === 'D-merge', 'expected approved advance to write D-merge');
  assertThrows(
    () =>
      advanceSeriesLeafForApprovalRoot(
        rootApprovalFixture.root,
        rootApprovalFixture.config,
        'series',
        'folder',
        'D-merge'
      ),
    'Illegal series transition'
  );
  assertThrows(
    () =>
      advanceSeriesLeafForApprovalRoot(
        rootApprovalFixture.root,
        rootApprovalFixture.config,
        'series',
        'sample',
        'C-ready'
      ),
    'Illegal series transition'
  );
}

function runManagedWorktreeApprovalSelfTests(createFixture: FixtureRepoFactory): void {
  const publicApprovalFixture = createFixture();
  execGit(publicApprovalFixture.root, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD']);
  assert(
    normalizeAbsolutePath(resolveControlRoot(publicApprovalFixture.root, publicApprovalFixture.config)) ===
      normalizeAbsolutePath(publicApprovalFixture.root),
    'expected control root to resolve from primary checkout'
  );
  const publicApprovalWorktree = resolveManagedWorktree(
    publicApprovalFixture.root,
    publicApprovalFixture.config,
    'sample'
  );
  if (publicApprovalWorktree === undefined) throw new Error('expected managed worktree resolution');
  assert(publicApprovalWorktree.branch === 'worktree-sample', 'expected managed worktree branch');
  const publicApprovalWorktreeRoot = path.join(publicApprovalFixture.root, publicApprovalWorktree.path);
  assert(
    normalizeAbsolutePath(resolveControlRoot(publicApprovalWorktreeRoot, readConfig(publicApprovalWorktreeRoot))) ===
      normalizeAbsolutePath(publicApprovalFixture.root),
    'expected control root to resolve from managed worktree'
  );
  transitionSeriesLeaf(publicApprovalFixture.root, publicApprovalFixture.config, 'series', 'sample', 'C-ready');
  transitionSeriesLeaf(
    publicApprovalWorktreeRoot,
    readConfig(publicApprovalWorktreeRoot),
    'series',
    'sample',
    'C-ready'
  );
  addUntrackedSeriesSibling(publicApprovalFixture.root, publicApprovalFixture.created);
  addUntrackedSeriesSibling(publicApprovalWorktreeRoot, publicApprovalFixture.created);
  const publicApprovalInitialCommit = execGitText(publicApprovalFixture.root, ['rev-parse', 'HEAD']);
  runCliCore(['advance', 'series', 'sample', 'D-merge'], publicApprovalFixture.root, () => undefined);
  runCliCore(['advance', 'series', 'sample', 'D-merge'], publicApprovalFixture.root, () => undefined);
  assert(
    execGitText(publicApprovalFixture.root, ['rev-list', '--count', `${publicApprovalInitialCommit}..HEAD`]) === '0',
    'expected advance to remain write-only'
  );
  const publicMainState = parseSeriesState(
    fs.readFileSync(path.join(publicApprovalFixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  );
  const publicWorktreeState = parseSeriesState(
    fs.readFileSync(path.join(publicApprovalWorktreeRoot, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  );
  assert(publicMainState.leaves.sample.phase === 'D-merge', 'expected public approved advance to write main root');
  assert(
    publicWorktreeState.leaves.sample.phase === 'C-ready',
    'expected single-ledger advance to leave the worktree copy untouched'
  );
  assertThrows(
    () => runCliCore(['advance', 'series', 'folder', 'D-merge'], publicApprovalFixture.root),
    'Illegal series transition'
  );
  assert(
    execGitText(publicApprovalFixture.root, ['status', '--short', '--', 'issues/open/series/02-folder/02p-folder'])
      .length === 0,
    'expected illegal approval target not to write folder artifact'
  );
}
