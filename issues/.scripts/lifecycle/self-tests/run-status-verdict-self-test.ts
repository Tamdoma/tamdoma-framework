#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { RUN_STATUS_SENTENCES } from '../run-status-model';
import { branchForSlug } from '../run-status-protocol';
import { parseIssueState, parseSeriesState } from '../config-state-codec';
import {
  assert,
  createIssueState,
  readIssuePhase,
  readSeriesLeafPhase,
  writeIssuePhase
} from '../repository-discovery';
import { readRunStatus, readRunStatusByTargetRequest } from '../run-status-store';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { writeRunStatusNextStep, writeRunStatusRecord } from '../run-status-transitions';
import { commitCheckpoint, execGit, writeRunStatusMergeVerdict } from '../run-status-blocks';
import { transitionSeriesLeaf } from '../lifecycle-repository';
import type { FixtureRepo } from '../self-test-support';
import { assertThrows, assertThrowsContaining, execGitText, writeFixtureFile } from '../self-test-support';
import { advanceIssueToReady, assertVersionedStatus, createSeriesFixture } from '../run-status-self-test-support';
import { advanceSeriesLeafToReady } from '../run-status-transition-self-tests';
import { runCliCore } from '../cli/cli-core';

export function runRunStatusVerdictSelfTests(fixture: FixtureRepo): void {
  runVerdictCycleSelfTests(fixture);
  runStatusOnlyVerdictSelfTest(fixture);
  runStandaloneDualReadySelfTests(fixture);
  runSeriesDualReadySelfTests(fixture);
  runMissingCandidateSelfTest(fixture);
  runMalformedCandidateSelfTest(fixture);
  runFrozenCheckpointSelfTest(fixture);
}

function runVerdictCycleSelfTests(fixture: FixtureRepo): void {
  writeFixtureFile(
    fixture.root,
    'issues/open/verdict/state.yaml',
    `slug: verdict\nphase: I-ready\ncreated: '${fixture.created}'\n`
  );
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'shorthand', slug: 'verdict' },
    nextStep: 'check.review'
  });
  writeIssuePhase(fixture.root, 'verdict', 'C-ready');
  writeRunStatusMergeVerdict({
    execRoot: fixture.root,
    locator: { target: 'shorthand', slug: 'verdict' },
    slot: 'a',
    verdict: 'merge-ready'
  });
  const partialCycle = asPresentRunStatusRead(readRunStatus(fixture.root, 'verdict'));
  assertVersionedStatus(partialCycle.status, 'check.review', {}, { a: 'merge-ready' });
  let verdictOutput = '';
  runCliCore(['status-verdict', 'verdict', 'b', 'not-yet-merge-ready'], fixture.root, (message) => {
    verdictOutput = message;
  });
  const verdictStatus = asPresentRunStatusRead(readRunStatus(fixture.root, 'verdict'));
  assertVersionedStatus(verdictStatus.status, 'repair.execute', {}, { a: 'merge-ready', b: 'not-yet-merge-ready' });
  assert(
    verdictOutput === JSON.stringify(verdictStatus),
    'expected status-verdict CLI to emit structured JSON with the mapped sentence'
  );
  assertThrows(
    () =>
      writeRunStatusMergeVerdict({
        execRoot: fixture.root,
        locator: { target: 'shorthand', slug: 'verdict' },
        slot: 'a',
        verdict: 'merge-ready'
      }),
    '"current_token":"repair.execute"'
  );
  // A settled split cycle must not be re-opened by a raw next-step write:
  // discarding the routed repair and its settled verdicts would let the driver
  // dispatch a redo review against the unrepaired tree. Review re-opens only
  // through the repair completion record below.
  assertThrows(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'shorthand', slug: 'verdict' },
        nextStep: 'check.review'
      }),
    'Run-status stage requires status-record'
  );
  const guardedCycle = asPresentRunStatusRead(readRunStatus(fixture.root, 'verdict'));
  assertVersionedStatus(guardedCycle.status, 'repair.execute', {}, { a: 'merge-ready', b: 'not-yet-merge-ready' });
  writeRunStatusRecord({
    execRoot: fixture.root,
    locator: { target: 'shorthand', slug: 'verdict' },
    recordKey: 'repair.execute',
    recordValue: 'complete',
    nextStep: 'check.review'
  });
  const freshCycle = asPresentRunStatusRead(readRunStatus(fixture.root, 'verdict'));
  assertVersionedStatus(freshCycle.status, 'check.review', { 'repair.execute': 'complete' });
  writeRunStatusMergeVerdict({
    execRoot: fixture.root,
    locator: { target: 'shorthand', slug: 'verdict' },
    slot: 'a',
    verdict: 'merge-ready'
  });
  runCliCore(['status-verdict', 'verdict', 'b', 'not-yet-merge-ready'], fixture.root, () => undefined);
  const secondSplit = asPresentRunStatusRead(readRunStatus(fixture.root, 'verdict'));
  assertVersionedStatus(secondSplit.status, 'repair.execute', {}, { a: 'merge-ready', b: 'not-yet-merge-ready' });
}

function runStatusOnlyVerdictSelfTest(fixture: FixtureRepo): void {
  writeFixtureFile(
    fixture.root,
    'issues/open/verdict-status-only/state.yaml',
    `slug: verdict-status-only\nphase: C-ready\ncreated: '${fixture.created}'\n`
  );
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'verdict-status-only' },
    nextStep: 'operator.answers.wait'
  });
  assertThrows(
    () =>
      writeRunStatusMergeVerdict({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'verdict-status-only' },
        slot: 'a',
        verdict: 'merge-ready'
      }),
    '"current_token":"operator.answers.wait"'
  );
}

function runStandaloneDualReadySelfTests(fixture: FixtureRepo): void {
  writeFixtureFile(
    fixture.root,
    'issues/open/dual-ready/state.yaml',
    `slug: dual-ready\nphase: I-ready\ncreated: '${fixture.created}'\n`
  );
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'shorthand', slug: 'dual-ready' },
    nextStep: 'check.review'
  });
  writeIssuePhase(fixture.root, 'dual-ready', 'C-ready');
  commitCheckpoint(fixture.root, ['issues/open/dual-ready'], 'prepare standalone dual-ready fixture');
  const standaloneCheckpointBase = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  execGit(fixture.root, ['branch', 'worktree-dual-ready', 'HEAD']);
  writeRunStatusMergeVerdict({
    execRoot: fixture.root,
    locator: { target: 'shorthand', slug: 'dual-ready' },
    slot: 'a',
    verdict: 'merge-ready'
  });
  const singleReady = asPresentRunStatusRead(readRunStatus(fixture.root, 'dual-ready'));
  assert(singleReady.phase === 'C-ready', 'expected a single merge-ready verdict to leave the phase unchanged');
  assertVersionedStatus(singleReady.status, 'check.review', {}, { a: 'merge-ready' });
  let dualOutput = '';
  runCliCore(['status-verdict', 'dual-ready', 'b', 'merge-ready'], fixture.root, (message) => {
    dualOutput = message;
  });
  const dualStatus = asPresentRunStatusRead(readRunStatus(fixture.root, 'dual-ready'));
  assert(
    dualStatus.phase === 'D-merge' && dualStatus.terminalSentence === RUN_STATUS_SENTENCES['merge.park'],
    'expected the completing merge-ready verdict to advance the issue to D-merge parked (merge.park)'
  );
  assertVersionedStatus(dualStatus.status, 'merge.park', {}, { a: 'merge-ready', b: 'merge-ready' });
  assert(
    dualOutput === JSON.stringify(dualStatus),
    'expected the completing status-verdict CLI output to carry the advanced phase'
  );
  assert(
    execGitText(fixture.root, ['rev-list', '--first-parent', '--count', `${standaloneCheckpointBase}..HEAD`]) === '1',
    'expected one standalone dual-ready checkpoint commit'
  );
  assert(
    parseIssueState(
      execGitText(fixture.root, ['show', `${standaloneCheckpointBase}:issues/open/dual-ready/state.yaml`]),
      'issues/open/dual-ready/state.yaml'
    ).phase === 'C-ready',
    'expected standalone checkpoint parent to be non-D-merge'
  );
  const dualReadyHeadState = parseIssueState(
    execGitText(fixture.root, ['show', 'HEAD:issues/open/dual-ready/state.yaml']),
    'issues/open/dual-ready/state.yaml'
  );
  assert(
    dualReadyHeadState.phase === 'D-merge' &&
      dualReadyHeadState.merge_candidate?.status === 'recorded' &&
      dualReadyHeadState.merge_candidate.commit === standaloneCheckpointBase,
    'expected standalone checkpoint head to be D-merge with recorded candidate'
  );
  assertThrows(
    () =>
      writeRunStatusMergeVerdict({
        execRoot: fixture.root,
        locator: { target: 'shorthand', slug: 'dual-ready' },
        slot: 'a',
        verdict: 'merge-ready'
      }),
    'Illegal run-status merge verdict'
  );
}

function runSeriesDualReadySelfTests(fixture: FixtureRepo): void {
  createSeriesFixture({ root: fixture.root, series: 'dual-series', leaf: 'ready', created: fixture.created });
  execGit(fixture.root, ['add', '.']);
  execGit(fixture.root, ['commit', '-m', 'add dual-series fixture'], {
    ...process.env,
    GIT_AUTHOR_DATE: fixture.created,
    GIT_COMMITTER_DATE: fixture.created
  });
  advanceSeriesLeafToReady({ root: fixture.root, config: fixture.config, series: 'dual-series', leaf: 'ready' });
  runCliCore(['status-write', 'series', 'dual-series', 'ready', 'check.review'], fixture.root, () => undefined);
  transitionSeriesLeaf(fixture.root, fixture.config, 'dual-series', 'ready', 'C-ready');
  commitCheckpoint(
    fixture.root,
    ['issues/open/dual-series/01-ready/01p-ready', 'issues/open/dual-series/state.yaml'],
    'prepare series dual-ready fixture'
  );
  const seriesCheckpointBase = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  execGit(fixture.root, ['branch', 'worktree-ready', 'HEAD']);
  runCliCore(['status-verdict', 'series', 'dual-series', 'ready', 'b', 'merge-ready'], fixture.root, () => undefined);
  runCliCore(['status-verdict', 'series', 'dual-series', 'ready', 'a', 'merge-ready'], fixture.root, () => undefined);
  assert(
    readSeriesLeafPhase(fixture.root, 'dual-series', 'ready').phase === 'D-merge',
    'expected the completing series verdict to advance the leaf to D-merge'
  );
  const seriesDual = asPresentRunStatusRead(
    readRunStatusByTargetRequest(
      { execRoot: fixture.root, locator: { target: 'series', series: 'dual-series', leaf: 'ready' } },
      false
    )
  );
  assertVersionedStatus(seriesDual.status, 'merge.park', {}, { a: 'merge-ready', b: 'merge-ready' });
  assert(
    execGitText(fixture.root, ['rev-list', '--first-parent', '--count', `${seriesCheckpointBase}..HEAD`]) === '1',
    'expected one series dual-ready checkpoint commit'
  );
  assert(
    parseSeriesState(
      execGitText(fixture.root, ['show', `${seriesCheckpointBase}:issues/open/dual-series/state.yaml`]),
      'issues/open/dual-series/state.yaml'
    ).leaves.ready.phase === 'C-ready',
    'expected series checkpoint parent to be non-D-merge'
  );
  const dualSeriesHeadState = parseSeriesState(
    execGitText(fixture.root, ['show', 'HEAD:issues/open/dual-series/state.yaml']),
    'issues/open/dual-series/state.yaml'
  );
  assert(
    dualSeriesHeadState.leaves.ready.phase === 'D-merge' &&
      dualSeriesHeadState.leaves.ready.merge_candidate?.status === 'recorded' &&
      dualSeriesHeadState.leaves.ready.merge_candidate.commit === seriesCheckpointBase,
    'expected series checkpoint head to be D-merge with recorded candidate'
  );
}

function runMissingCandidateSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'missing-candidate', fixture.created);
  advanceIssueToReady(fixture.root, 'missing-candidate');
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'missing-candidate' },
    nextStep: 'check.review'
  });
  writeIssuePhase(fixture.root, 'missing-candidate', 'C-ready');
  writeRunStatusMergeVerdict({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'missing-candidate' },
    slot: 'a',
    verdict: 'merge-ready'
  });
  const missingCandidateStateBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/missing-candidate/state.yaml'),
    'utf8'
  );
  const missingCandidateStatusBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/missing-candidate/run-status.yaml'),
    'utf8'
  );
  assertThrowsContaining(
    () =>
      writeRunStatusMergeVerdict({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'missing-candidate' },
        slot: 'b',
        verdict: 'merge-ready'
      }),
    [
      'Unable to capture merge candidate',
      'managed branch ref is missing',
      branchForSlug('missing-candidate', fixture.config)
    ]
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/missing-candidate/state.yaml'), 'utf8') ===
      missingCandidateStateBytes,
    'expected failed candidate capture to leave state bytes unchanged'
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/missing-candidate/run-status.yaml'), 'utf8') ===
      missingCandidateStatusBytes,
    'expected failed candidate capture to leave run-status bytes unchanged'
  );
}

function runMalformedCandidateSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'malformed-candidate', fixture.created);
  advanceIssueToReady(fixture.root, 'malformed-candidate');
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'malformed-candidate' },
    nextStep: 'check.review'
  });
  writeIssuePhase(fixture.root, 'malformed-candidate', 'C-ready');
  writeRunStatusMergeVerdict({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'malformed-candidate' },
    slot: 'a',
    verdict: 'merge-ready'
  });
  const malformedCandidateBranch = branchForSlug('malformed-candidate', fixture.config);
  const malformedCandidateRefPath = path.join(fixture.root, '.git', 'refs', 'heads', malformedCandidateBranch);
  fs.writeFileSync(malformedCandidateRefPath, 'not-a-sha\n', 'utf8');
  const malformedCandidateStateBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/malformed-candidate/state.yaml'),
    'utf8'
  );
  const malformedCandidateStatusBytes = fs.readFileSync(
    path.join(fixture.root, 'issues/open/malformed-candidate/run-status.yaml'),
    'utf8'
  );
  assertThrowsContaining(
    () =>
      writeRunStatusMergeVerdict({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'malformed-candidate' },
        slot: 'b',
        verdict: 'merge-ready'
      }),
    [
      'Unable to capture merge candidate',
      'refs/heads',
      malformedCandidateBranch,
      'ignoring broken ref',
      'managed branch ref could not be resolved to a full commit',
      'rerun review'
    ]
  );
  fs.rmSync(malformedCandidateRefPath);
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/malformed-candidate/state.yaml'), 'utf8') ===
      malformedCandidateStateBytes,
    'expected malformed dual-ready candidate capture to leave state bytes unchanged'
  );
  assert(
    fs.readFileSync(path.join(fixture.root, 'issues/open/malformed-candidate/run-status.yaml'), 'utf8') ===
      malformedCandidateStatusBytes,
    'expected malformed dual-ready candidate capture to leave run-status bytes unchanged'
  );
}

function runFrozenCheckpointSelfTest(freezeFixture: FixtureRepo): void {
  writeFixtureFile(
    freezeFixture.root,
    'issues/open/freeze-ready/state.yaml',
    `slug: freeze-ready\nphase: I-ready\ncreated: '${freezeFixture.created}'\n`
  );
  writeRunStatusNextStep({
    execRoot: freezeFixture.root,
    locator: { target: 'issue', slug: 'freeze-ready' },
    nextStep: 'check.review'
  });
  writeIssuePhase(freezeFixture.root, 'freeze-ready', 'C-ready');
  commitCheckpoint(freezeFixture.root, ['issues/open/freeze-ready'], 'prepare frozen dual-ready fixture');
  execGit(freezeFixture.root, ['branch', 'worktree-freeze-ready', 'HEAD']);
  writeRunStatusMergeVerdict({
    execRoot: freezeFixture.root,
    locator: { target: 'issue', slug: 'freeze-ready' },
    slot: 'a',
    verdict: 'merge-ready'
  });
  const freezeHead = execGitText(freezeFixture.root, ['rev-parse', 'HEAD']);
  fs.writeFileSync(path.join(freezeFixture.root, '.git', 'MERGE_HEAD'), `${freezeHead}\n`, 'utf8');
  assertThrows(
    () =>
      writeRunStatusMergeVerdict({
        execRoot: freezeFixture.root,
        locator: { target: 'issue', slug: 'freeze-ready' },
        slot: 'b',
        verdict: 'merge-ready'
      }),
    'Command failed'
  );
  assert(
    readIssuePhase(freezeFixture.root, 'freeze-ready').phase === 'D-merge',
    'expected frozen checkpoint failure to leave the D-merge phase write intact'
  );
  assert(
    execGitText(freezeFixture.root, ['rev-parse', 'HEAD']) === freezeHead,
    'expected frozen checkpoint failure to create no commit'
  );
  fs.rmSync(path.join(freezeFixture.root, '.git', 'MERGE_HEAD'));
}
