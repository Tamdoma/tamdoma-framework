#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ActivePairTarget } from '../lifecycle-model';
import { RUN_STATUS_PROTOCOL, RUN_STATUS_PROTOCOL_V6 } from '../lifecycle-model';
import { parseSlotFindings } from '../../check-overlap/check-overlap';
import type { PresentRunStatusRead } from '../run-status-model';
import { RUN_STATUS_SENTENCES } from '../run-status-model';
import { parseIssueState, parseSeriesState } from '../config-state-codec';
import { parseTokenLedgerDocument } from '../token-ledger-codec';
import { isTokenLedgerQualityRow, type TokenLedgerQualityRow } from '../token-ledger-model';
import { assert, createIssueState, readSeriesLeafPhase, writeIssuePhase } from '../repository-discovery';
import type { RunStatusLocator } from '../repository-discovery';
import { readActivePairTargetRunStatus, readRunStatus, readRunStatusByTargetRequest } from '../run-status-store';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { commitCheckpoint, execGit, writeRunStatusMergeVerdict } from '../run-status-blocks';
import { transitionSeriesLeaf } from '../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../self-test-support';
import { assertThrows, execGitText, writeFixtureFile } from '../self-test-support';
import {
  assertVersionedStatus,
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
import { writeRunStatusNextStep, writeRunStatusRecord } from '../run-status-transitions';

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

const DISJOINT_REVIEW_PLAN = `# Implementation Plan

## Review Addendum

### Review - A

#### Fix Checklist
- [x] \`src/one.ts\` mishandles the empty case

### Review - B

#### Fix Checklist
- [x] \`src/two.ts\` leaks the handle
- [x] \`src/three.ts\` skips cleanup
- [x] \`src/four.ts\` writes stale state
`;

function writeMergeReadyVerdicts(fixture: FixtureRepo, locator: RunStatusLocator): void {
  for (const slot of ['a', 'b'] as const)
    writeRunStatusMergeVerdict({ execRoot: fixture.root, locator, slot, verdict: 'merge-ready' });
}

function readOverlapQualityRows(fixture: FixtureRepo, targetPath: string): TokenLedgerQualityRow[] {
  return parseTokenLedgerDocument(
    fs.readFileSync(path.join(fixture.root, targetPath, 'token-ledger.yaml'), 'utf8'),
    'token-ledger.yaml'
  ).rows.filter(isTokenLedgerQualityRow);
}

interface TargetCheckpointExpectation {
  base: string;
  requiredPaths: readonly string[];
  isTargetPath: (repoPath: string) => boolean;
  description: string;
}

function assertTargetCheckpoint(fixture: FixtureRepo, expectation: TargetCheckpointExpectation): void {
  assert(
    execGitText(fixture.root, ['rev-list', '--first-parent', '--count', `${expectation.base}..HEAD`]) === '1',
    `expected exactly one ${expectation.description} checkpoint commit`
  );
  const changedPaths = execGitText(fixture.root, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD']).split(
    '\n'
  );
  assert(
    expectation.requiredPaths.every((requiredPath) => changedPaths.includes(requiredPath)),
    `expected ${expectation.description} checkpoint paths ${JSON.stringify(expectation.requiredPaths)}, got ${JSON.stringify(
      changedPaths
    )}`
  );
  assert(
    changedPaths.every(expectation.isTargetPath),
    `expected ${expectation.description} checkpoint to exclude unrelated paths, got ${JSON.stringify(changedPaths)}`
  );
}

function completeOverlapRepair(fixture: FixtureRepo, slug: string): void {
  writeRunStatusRecord({
    execRoot: fixture.root,
    locator: { target: 'shorthand', slug },
    recordKey: 'repair.execute',
    recordValue: 'complete',
    nextStep: 'check.review'
  });
}

function prepareStandaloneOverlap(fixture: FixtureRepo, slug: string): void {
  writeFixtureFile(
    fixture.root,
    `issues/open/${slug}/state.yaml`,
    `slug: ${slug}\nphase: I-ready\ncreated: '${fixture.created}'\ninspector_2: implementer\nmerge_hold: yes\n`
  );
  writeFixtureFile(fixture.root, `issues/open/${slug}/implementation/plan.md`, DISJOINT_REVIEW_PLAN);
  writeRunStatusNextStep({ execRoot: fixture.root, locator: { target: 'shorthand', slug }, nextStep: 'check.review' });
  writeIssuePhase(fixture.root, slug, 'C-ready');
  commitCheckpoint(fixture.root, [`issues/open/${slug}`], 'prepare overlap-route fixture');
  execGit(fixture.root, ['branch', `worktree-${slug}`, 'HEAD']);
}

function assertStandalonePosture(fixture: FixtureRepo, slug: string): void {
  const state = parseIssueState(fs.readFileSync(path.join(fixture.root, 'issues/open', slug, 'state.yaml'), 'utf8'));
  assert(state.inspector_2 === 'implementer', 'expected standalone overlap routing to preserve inspector posture');
  assert(state.merge_hold === 'yes', 'expected standalone overlap routing to preserve merge hold');
}

// U2: a settled dual merge-ready cycle releases whatever the estimator measured. The two inspectors'
// findings here are wholly disjoint — the worst reading the estimator has — and the cycle still
// advances, recording the measurement as one advisory quality row instead of routing to repair.
function runDisjointOverlapReleaseSelfTest(fixture: FixtureRepo): void {
  const slug = 'overlap-release';
  const locator = { target: 'shorthand' as const, slug };
  prepareStandaloneOverlap(fixture, slug);
  const releaseBase = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  writeMergeReadyVerdicts(fixture, locator);
  const released = asPresentRunStatusRead(readRunStatus(fixture.root, slug));
  assert(
    released.phase === 'D-merge' && released.status.next_step === 'merge.park',
    'expected a disjoint settled cycle to advance rather than route to repair'
  );
  assertVersionedStatus(released.status, 'merge.park', {}, { a: 'merge-ready', b: 'merge-ready' });
  assertStandalonePosture(fixture, slug);
  const quality = readOverlapQualityRows(fixture, `issues/open/${slug}`);
  assert(
    quality.length === 1 &&
      quality[0].verdict === 'insufficient' &&
      quality[0].slotFindings.a === 1 &&
      quality[0].slotFindings.b === 3 &&
      quality[0].matched === 0 &&
      quality[0].found === 4 &&
      quality[0].estimatedRemaining === null,
    `expected exactly one advisory overlap quality row, got ${JSON.stringify(quality)}`
  );
  assertTargetCheckpoint(fixture, {
    base: releaseBase,
    requiredPaths: [
      `issues/open/${slug}/state.yaml`,
      `issues/open/${slug}/run-status.yaml`,
      `issues/open/${slug}/token-ledger.yaml`
    ],
    isTargetPath: (repoPath) => repoPath.startsWith(`issues/open/${slug}/`),
    description: 'disjoint-overlap release'
  });
}

// The verify pass on pooled findings: an open finding still routes the cycle to `repair.execute`
// carrying the union of both slots' Fix Checklists, and the repair-completion record clears both
// merge verdicts so the targeted recheck re-opens. Nothing about the estimator's reading changes
// either half of that.
function runUnionRepairRecheckSelfTest(fixture: FixtureRepo): void {
  const slug = 'overlap-union';
  const locator = { target: 'shorthand' as const, slug };
  prepareStandaloneOverlap(fixture, slug);
  writeRunStatusMergeVerdict({ execRoot: fixture.root, locator, slot: 'a', verdict: 'merge-ready' });
  writeRunStatusMergeVerdict({ execRoot: fixture.root, locator, slot: 'b', verdict: 'not-yet-merge-ready' });
  const routed = asPresentRunStatusRead(readRunStatus(fixture.root, slug));
  assert(
    routed.phase === 'C-ready' && routed.status.next_step === 'repair.execute',
    'expected an open finding to route the settled cycle to repair'
  );
  assertVersionedStatus(routed.status, 'repair.execute', {}, { a: 'merge-ready', b: 'not-yet-merge-ready' });
  const plan = fs.readFileSync(path.join(fixture.root, 'issues/open', slug, 'implementation/plan.md'), 'utf8');
  const union = [...parseSlotFindings(plan, 'a'), ...parseSlotFindings(plan, 'b')];
  const quality = readOverlapQualityRows(fixture, `issues/open/${slug}`);
  assert(
    quality.length === 1 && quality[0].found === union.length && union.length === 4,
    `expected the repair-bound cycle to carry both slots' findings, got ${JSON.stringify(quality)}`
  );
  completeOverlapRepair(fixture, slug);
  const recheck = asPresentRunStatusRead(readRunStatus(fixture.root, slug));
  assertVersionedStatus(recheck.status, 'check.review', { 'repair.execute': 'complete' });
  assert(
    recheck.phase === 'C-ready' && recheck.status.merge_verdicts === undefined,
    'expected the repair-completion record to clear both merge verdicts and re-open the recheck'
  );
}

// Files written before U2 carry `check.overlap: insufficient`. Nothing writes it any more, and the
// codec must still read one rather than answer malformed.
function runHistoricalOverlapRecordSelfTest(fixture: FixtureRepo): void {
  const slug = 'overlap-historical';
  writeFixtureFile(
    fixture.root,
    `issues/open/${slug}/state.yaml`,
    `slug: ${slug}\nphase: C-fix\ncreated: '${fixture.created}'\n`
  );
  writeFixtureFile(
    fixture.root,
    `issues/open/${slug}/run-status.yaml`,
    `protocol: ${RUN_STATUS_PROTOCOL_V6}\nnext_step: repair.execute\nrecords:\n  check.overlap: insufficient\n`
  );
  const historical = asPresentRunStatusRead(readRunStatus(fixture.root, slug));
  assert(
    historical.status.records['check.overlap'] === 'insufficient',
    'expected a pre-U2 run status carrying the retired overlap record to keep parsing'
  );
}

function prepareSeriesOverlap(fixture: FixtureRepo, series: string, leaf: string): void {
  createSeriesFixture({ root: fixture.root, series, leaf, created: fixture.created });
  writeFixtureFile(
    fixture.root,
    `issues/open/${series}/state.yaml`,
    `series: ${series}\ncreated: '${fixture.created}'\nleaves:\n  ${leaf}: { phase: P-draft, created: '${fixture.created}', inspector_2: judge, merge_hold: no }\n`
  );
  writeFixtureFile(
    fixture.root,
    `issues/open/${series}/01-${leaf}/01p-${leaf}/implementation/plan.md`,
    DISJOINT_REVIEW_PLAN
  );
  execGit(fixture.root, ['add', '.']);
  execGit(fixture.root, ['commit', '-m', 'add overlap series fixture'], {
    ...process.env,
    GIT_AUTHOR_DATE: fixture.created,
    GIT_COMMITTER_DATE: fixture.created
  });
  advanceSeriesLeafToReady({ root: fixture.root, config: fixture.config, series, leaf });
  runCliCore(['status-write', 'series', series, leaf, 'check.review'], fixture.root, () => undefined);
  transitionSeriesLeaf(fixture.root, fixture.config, series, leaf, 'C-ready');
  execGit(fixture.root, ['branch', `worktree-${leaf}`, 'HEAD']);
}

function runSeriesOverlapSelfTest(fixture: FixtureRepo): void {
  const series = 'overlap-series';
  const leaf = 'route';
  prepareSeriesOverlap(fixture, series, leaf);
  const releaseBase = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  writeMergeReadyVerdicts(fixture, { target: 'series', series, leaf });
  assert(
    readSeriesLeafPhase(fixture.root, series, leaf).phase === 'D-merge',
    'expected a disjoint series cycle to advance rather than route to repair'
  );
  const status = asPresentRunStatusRead(
    readRunStatusByTargetRequest({ execRoot: fixture.root, locator: { target: 'series', series, leaf } }, false)
  );
  assertVersionedStatus(status.status, 'merge.park', {}, { a: 'merge-ready', b: 'merge-ready' });
  const state = parseSeriesState(fs.readFileSync(path.join(fixture.root, 'issues/open', series, 'state.yaml'), 'utf8'));
  assert(state.leaves[leaf].inspector_2 === 'judge', 'expected series overlap release to preserve inspector posture');
  assert(state.leaves[leaf].merge_hold === 'no', 'expected series overlap release to preserve merge hold');
  assert(
    readOverlapQualityRows(fixture, `issues/open/${series}/01-${leaf}/01p-${leaf}`).length === 1,
    'expected the series overlap cycle to append one quality row'
  );
  assertTargetCheckpoint(fixture, {
    base: releaseBase,
    requiredPaths: [
      `issues/open/${series}/state.yaml`,
      `issues/open/${series}/01-${leaf}/01p-${leaf}/run-status.yaml`,
      `issues/open/${series}/01-${leaf}/01p-${leaf}/token-ledger.yaml`
    ],
    isTargetPath: (repoPath) =>
      repoPath === `issues/open/${series}/state.yaml` ||
      repoPath.startsWith(`issues/open/${series}/01-${leaf}/01p-${leaf}/`),
    description: 'series disjoint-overlap release'
  });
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
  runDisjointOverlapReleaseSelfTest(recordFixture);
  runUnionRepairRecheckSelfTest(recordFixture);
  runHistoricalOverlapRecordSelfTest(recordFixture);
  runSeriesOverlapSelfTest(createFixture());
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
  const fixture = createFixture();
  const before = readSeriesLeafPhase(fixture.root, 'series', 'sample').phase;
  assertThrows(
    () => runCliCore(['advance', 'series', 'sample', 'D-merge'], fixture.root),
    'release requires both merge-ready status verdicts'
  );
  assert(
    readSeriesLeafPhase(fixture.root, 'series', 'sample').phase === before,
    'expected the retired approval command to leave lifecycle state unchanged'
  );
}
