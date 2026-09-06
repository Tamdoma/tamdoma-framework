#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { parseIssueState, parseSeriesState, readConfig, seriesStateToYamlMap, writeYaml } from '../config-state-codec';
import { assert, createIssueState, readIssuePhase, writeIssuePhase } from '../repository-discovery';
import { transitionSeriesLeaf } from '../lifecycle-repository';
import { writeRunStatusNextStep } from '../run-status-transitions';
import { execGit } from '../run-status-blocks';
import type { FixtureRepo, FixtureRepoFactory } from '../self-test-support';
import { assertThrows, auditLiveSeries, execGitText, writeFixtureFile } from '../self-test-support';
import { advanceIssueToReady } from '../run-status-self-test-support';
import { advanceSeriesLeafToReady } from '../run-status-transition-self-tests';
import { runCliCore } from '../cli/cli-core';
import { STATE_FILE_OWNER_RULE } from '../lifecycle-cli';
import { EXECUTION_PACKET_CONTRACT_CURRENT } from '../lifecycle-model';

export function runAuditAndTransitionSelfTests(createFixture: FixtureRepoFactory): void {
  runWorktreeAuditSelfTest(createFixture);
  runPacketContractIssueTransitionSelfTest(createFixture);
  runPacketContractSeriesTransitionSelfTest(createFixture);
  runIssueTransitionSelfTest(createFixture);
  runSeriesTransitionSelfTest(createFixture);
}

function runPacketContractIssueTransitionSelfTest(createFixture: FixtureRepoFactory): void {
  const issueFixture = createFixture();
  createIssueState(issueFixture.root, 'packet-contract-issue', issueFixture.created);
  writeIssuePhase(issueFixture.root, 'packet-contract-issue', 'P-synth');
  const preAcceptanceState = parseIssueState(
    fs.readFileSync(path.join(issueFixture.root, 'issues', 'open', 'packet-contract-issue', 'state.yaml'), 'utf8'),
    'issues/open/packet-contract-issue/state.yaml'
  );
  assert(
    preAcceptanceState.packet_contract === undefined,
    'expected non-acceptance transition to omit packet contract'
  );
  writeIssuePhase(issueFixture.root, 'packet-contract-issue', 'I-draft');
  writeIssuePhase(issueFixture.root, 'packet-contract-issue', 'I-synth');
  writeIssuePhase(issueFixture.root, 'packet-contract-issue', 'I-ready');
  const acceptedIssueState = parseIssueState(
    fs.readFileSync(path.join(issueFixture.root, 'issues', 'open', 'packet-contract-issue', 'state.yaml'), 'utf8'),
    'issues/open/packet-contract-issue/state.yaml'
  );
  assert(
    acceptedIssueState.packet_contract === EXECUTION_PACKET_CONTRACT_CURRENT,
    'expected standalone acceptance to stamp the current packet contract'
  );
  writeIssuePhase(issueFixture.root, 'packet-contract-issue', 'C-ready');
  const laterIssueState = parseIssueState(
    fs.readFileSync(path.join(issueFixture.root, 'issues', 'open', 'packet-contract-issue', 'state.yaml'), 'utf8'),
    'issues/open/packet-contract-issue/state.yaml'
  );
  assert(
    laterIssueState.packet_contract === EXECUTION_PACKET_CONTRACT_CURRENT,
    'expected later standalone transition to preserve the packet contract'
  );
}

function runPacketContractSeriesTransitionSelfTest(createFixture: FixtureRepoFactory): void {
  const seriesFixture = createFixture();
  advanceSeriesLeafToReady({
    root: seriesFixture.root,
    config: seriesFixture.config,
    series: 'series',
    leaf: 'folder'
  });
  const acceptedSeriesState = parseSeriesState(
    fs.readFileSync(path.join(seriesFixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  );
  assert(
    acceptedSeriesState.leaves.folder.packet_contract === EXECUTION_PACKET_CONTRACT_CURRENT,
    'expected series acceptance to stamp the current packet contract'
  );
  transitionSeriesLeaf(seriesFixture.root, seriesFixture.config, 'series', 'folder', 'C-ready');
  const laterSeriesState = parseSeriesState(
    fs.readFileSync(path.join(seriesFixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  );
  assert(
    laterSeriesState.leaves.folder.packet_contract === EXECUTION_PACKET_CONTRACT_CURRENT,
    'expected later series transition to preserve the packet contract'
  );
}

function runWorktreeAuditSelfTest(createFixture: FixtureRepoFactory): void {
  const auditWorktreeFixture = createFixture();
  execGit(auditWorktreeFixture.root, ['worktree', 'add', '-b', 'worktree-audit', 'issues/worktrees/audit', 'HEAD']);
  const auditWorktreeRoot = path.join(auditWorktreeFixture.root, 'issues', 'worktrees', 'audit');
  const auditWorktreeStatePath = path.join(auditWorktreeRoot, 'issues', 'open', 'series', 'state.yaml');
  const auditWorktreeState = parseSeriesState(
    fs.readFileSync(auditWorktreeStatePath, 'utf8'),
    'issues/open/series/state.yaml'
  );
  writeYaml(
    auditWorktreeStatePath,
    seriesStateToYamlMap({
      ...auditWorktreeState,
      leaves: {
        ...auditWorktreeState.leaves,
        sample: { ...auditWorktreeState.leaves.sample, created: '1999-01-01T00:00:00+00:00' }
      }
    })
  );
  auditLiveSeries(auditWorktreeRoot);
}

function runIssueTransitionSelfTest(createFixture: FixtureRepoFactory): void {
  const transitionFixture = createFixture();
  execGit(transitionFixture.root, [
    'worktree',
    'add',
    '-b',
    'worktree-transition',
    'issues/worktrees/transition',
    'HEAD'
  ]);
  const transitionWorktreeRoot = path.join(transitionFixture.root, 'issues', 'worktrees', 'transition');
  const transitionInitialCommit = execGitText(transitionFixture.root, ['rev-parse', 'HEAD']);
  writeFixtureFile(transitionFixture.root, 'unrelated.txt', 'unrelated\n');
  execGit(transitionFixture.root, ['add', 'unrelated.txt']);
  writeFixtureFile(transitionFixture.root, 'issues/open/sample/planning/plan.md', '# Plan\n');
  const controlStatePath = path.join(transitionFixture.root, 'issues', 'open', 'sample', 'state.yaml');
  const worktreeStatePath = path.join(transitionWorktreeRoot, 'issues', 'open', 'sample', 'state.yaml');
  const controlStateBefore = fs.readFileSync(controlStatePath);
  const worktreeStateBefore = fs.readFileSync(worktreeStatePath);
  for (const verb of [
    ['phase', 'issue', 'sample'],
    ['transition', 'issue', 'sample', 'C-ready', '--message', 'transition issue sample']
  ]) {
    let refusal = '';
    const exitCode = runCliCore(verb, transitionWorktreeRoot, (message) => {
      refusal = message;
    });
    assert(exitCode === 1, `expected ${verb[0]} issue to exit 1 inside a linked worktree, got ${exitCode}`);
    assert(
      refusal.includes(STATE_FILE_OWNER_RULE),
      `expected ${verb[0]} issue refusal to name the rule, got ${refusal}`
    );
  }
  assert(
    fs.readFileSync(controlStatePath).equals(controlStateBefore) &&
      fs.readFileSync(worktreeStatePath).equals(worktreeStateBefore),
    'expected the linked-worktree refusal to leave both state.yaml copies byte-identical'
  );
  assert(
    execGitText(transitionFixture.root, ['rev-parse', 'HEAD']) === transitionInitialCommit,
    'expected the linked-worktree refusal to add no commit'
  );
  assertControlRootIssueTransition(transitionFixture.root, transitionWorktreeRoot, transitionInitialCommit);
}

function assertControlRootIssueTransition(
  fixtureRoot: string,
  transitionWorktreeRoot: string,
  transitionInitialCommit: string
): void {
  runCliCore(
    ['transition', 'issue', 'sample', 'C-ready', '--message', 'transition issue sample'],
    fixtureRoot,
    () => undefined
  );
  const transitionIssueState = parseIssueState(
    fs.readFileSync(path.join(fixtureRoot, 'issues', 'open', 'sample', 'state.yaml'), 'utf8'),
    'issues/open/sample/state.yaml'
  );
  const transitionWorktreeIssueState = parseIssueState(
    fs.readFileSync(path.join(transitionWorktreeRoot, 'issues', 'open', 'sample', 'state.yaml'), 'utf8'),
    'issues/open/sample/state.yaml'
  );
  assert(transitionIssueState.phase === 'C-ready', 'expected transition issue to write control root');
  assert(
    transitionWorktreeIssueState.phase === 'I-ready',
    'expected transition issue to leave stale worktree copy untouched'
  );
  assert(
    JSON.stringify(readIssuePhase(transitionWorktreeRoot, 'sample')) ===
      JSON.stringify({
        target: 'issue',
        slug: 'sample',
        phase: 'C-ready',
        stateFilePath: 'issues/open/sample/state.yaml'
      }),
    'expected issue phase helper to read control-root state from worktree'
  );
  let transitionPhaseOutput = '';
  runCliCore(['phase', 'issue', 'sample'], fixtureRoot, (message) => {
    transitionPhaseOutput = message;
  });
  assert(
    transitionPhaseOutput ===
      JSON.stringify({
        target: 'issue',
        slug: 'sample',
        phase: 'C-ready',
        stateFilePath: 'issues/open/sample/state.yaml'
      }),
    'expected phase CLI to read control-root state from the main checkout'
  );
  assert(
    execGitText(fixtureRoot, ['rev-list', '--count', `${transitionInitialCommit}..HEAD`]) === '1',
    'expected transition issue to add one control-root commit'
  );
  assert(
    execGitText(fixtureRoot, ['show', '--name-only', '--format=', 'HEAD'])
      .split('\n')
      .filter((line) => line.length > 0)
      .sort()
      .join(',') === 'issues/open/sample/planning/plan.md,issues/open/sample/state.yaml',
    'expected transition issue commit to checkpoint the dirty issue artifact alongside state.yaml'
  );
  assert(
    execGitText(fixtureRoot, ['status', '--short', '--', 'unrelated.txt']) === 'A  unrelated.txt',
    'expected transition issue to leave unrelated staged changes uncommitted'
  );
  assertThrows(() => runCliCore(['phase', 'issue'], fixtureRoot), 'Usage: lifecycle.ts phase issue <slug>');
  assertThrows(
    () => runCliCore(['transition', 'issue', 'sample', 'D-merge'], fixtureRoot),
    'Usage: lifecycle.ts transition issue <slug> <to-phase> --message <message>'
  );
}

function runSeriesTransitionSelfTest(createFixture: FixtureRepoFactory): void {
  const transitionSeriesFixture = createFixture();
  execGit(transitionSeriesFixture.root, [
    'worktree',
    'add',
    '-b',
    'worktree-transition-series',
    'issues/worktrees/transition-series',
    'HEAD'
  ]);
  const transitionSeriesWorktreeRoot = path.join(
    transitionSeriesFixture.root,
    'issues',
    'worktrees',
    'transition-series'
  );
  const transitionSeriesInitialCommit = execGitText(transitionSeriesFixture.root, ['rev-parse', 'HEAD']);
  writeFixtureFile(transitionSeriesFixture.root, 'issues/open/series/01-sample/01s-sample.md', '# Sample edited\n');
  writeFixtureFile(
    transitionSeriesFixture.root,
    'issues/open/series/02-folder/02p-folder/planning/plan.md',
    '# Folder edited\n'
  );
  runCliCore(
    ['transition', 'series', 'series', 'sample', 'C-ready', '--message', 'transition series sample'],
    transitionSeriesWorktreeRoot,
    () => undefined
  );
  const transitionSeriesState = parseSeriesState(
    fs.readFileSync(path.join(transitionSeriesFixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  );
  const transitionSeriesWorktreeState = parseSeriesState(
    fs.readFileSync(path.join(transitionSeriesWorktreeRoot, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  );
  assert(transitionSeriesState.leaves.sample.phase === 'C-ready', 'expected transition series to write control root');
  assert(
    transitionSeriesWorktreeState.leaves.sample.phase === 'I-ready',
    'expected transition series to leave stale worktree copy untouched'
  );
  assert(
    execGitText(transitionSeriesFixture.root, ['rev-list', '--count', `${transitionSeriesInitialCommit}..HEAD`]) ===
      '1',
    'expected transition series to add one control-root commit'
  );
  assert(
    execGitText(transitionSeriesFixture.root, ['show', '--name-only', '--format=', 'HEAD'])
      .split('\n')
      .filter((line) => line.length > 0)
      .sort()
      .join(',') === 'issues/open/series/01-sample/01s-sample.md,issues/open/series/state.yaml',
    'expected transition series commit to checkpoint the leaf artifact and series state.yaml only'
  );
  assert(
    execGitText(transitionSeriesFixture.root, [
      'status',
      '--short',
      '--',
      'issues/open/series/02-folder/02p-folder/planning/plan.md'
    ]).length > 0,
    'expected transition series to leave the sibling leaf uncommitted'
  );
}

export function runRunStatusCheckpointSelfTests(createFixture: FixtureRepoFactory): void {
  runIssueRunStatusCheckpointSelfTest(createFixture);
  runSeriesRunStatusCheckpointSelfTests(createFixture);
}

function runIssueRunStatusCheckpointSelfTest(createFixture: FixtureRepoFactory): void {
  const issueFixture = createFixture();
  createIssueState(issueFixture.root, 'checkpoint-status', issueFixture.created);
  advanceIssueToReady(issueFixture.root, 'checkpoint-status');
  writeFixtureFile(issueFixture.root, 'issues/open/checkpoint-status/implementation/plan.md', '# Checkpoint status\n');
  writeRunStatusNextStep({
    execRoot: issueFixture.root,
    locator: { target: 'shorthand', slug: 'checkpoint-status' },
    nextStep: 'check.review'
  });
  const issueInitialCommit = execGitText(issueFixture.root, ['rev-parse', 'HEAD']);
  runCliCore(
    ['transition', 'issue', 'checkpoint-status', 'C-ready', '--message', 'checkpoint standalone run status'],
    issueFixture.root,
    () => undefined
  );
  assert(
    execGitText(issueFixture.root, ['rev-list', '--count', `${issueInitialCommit}..HEAD`]) === '1',
    'expected standalone run-status transition to add one checkpoint commit'
  );
  assert(
    execGitText(issueFixture.root, ['show', '--name-only', '--format=', 'HEAD'])
      .split('\n')
      .filter((line) => line.length > 0)
      .sort()
      .join(',') ===
      'issues/open/checkpoint-status/implementation/plan.md,issues/open/checkpoint-status/run-status.yaml,issues/open/checkpoint-status/state.yaml',
    'expected standalone transition checkpoint to capture run-status.yaml'
  );
  runIssueTransitionStrandedApprovalSelfTest(issueFixture);
}

function runIssueTransitionStrandedApprovalSelfTest(issueFixture: FixtureRepo): void {
  createIssueState(issueFixture.root, 'stranded-approval', issueFixture.created);
  writeIssuePhase(issueFixture.root, 'stranded-approval', 'P-synth');
  runCliCore(['status-write', 'stranded-approval', 'planning.approve'], issueFixture.root, () => undefined);
  assert(
    runCliCore(['status-read', 'issue', 'stranded-approval'], issueFixture.root, () => undefined) === 0,
    'expected planning.approve to be a legal successor before the phase transition'
  );
  runCliCore(
    ['transition', 'issue', 'stranded-approval', 'I-draft', '--message', 'approve stranded-approval'],
    issueFixture.root,
    () => undefined
  );
  let reconciledReadOutput = '';
  assert(
    runCliCore(['status-read', 'issue', 'stranded-approval'], issueFixture.root, (message) => {
      reconciledReadOutput = message;
    }) === 0,
    'expected the phase transition to reconcile the stranded planning.approve successor'
  );
  const reconciledRead = JSON.parse(reconciledReadOutput) as { status: { next_step: string } };
  assert(
    reconciledRead.status.next_step === 'implementation.position.a',
    'expected the reconciled run-status successor to be implementation.position.a'
  );
  assert(
    execGitText(issueFixture.root, ['show', '--name-only', '--format=', 'HEAD'])
      .split('\n')
      .filter((line) => line.length > 0)
      .sort()
      .join(',') === 'issues/open/stranded-approval/run-status.yaml,issues/open/stranded-approval/state.yaml',
    'expected the transition checkpoint to commit the reconciled run-status.yaml'
  );
}

function runSeriesRunStatusCheckpointSelfTests(createFixture: FixtureRepoFactory): void {
  const seriesFixture = createFixture();
  execGit(seriesFixture.root, [
    'worktree',
    'add',
    '-b',
    'worktree-checkpoint-status',
    'issues/worktrees/checkpoint-status',
    'HEAD'
  ]);
  const seriesWorktreeRoot = path.join(seriesFixture.root, 'issues', 'worktrees', 'checkpoint-status');
  fs.rmSync(path.join(seriesFixture.root, 'issues', 'open', 'sample'), { recursive: true });
  writeFixtureFile(
    seriesFixture.root,
    'issues/open/series/02-folder/02p-folder/implementation/plan.md',
    '# Dirty folder sibling\n'
  );
  runCliCore(['status-write', 'sample', 'check.review'], seriesWorktreeRoot, () => undefined);
  const singularInitialCommit = execGitText(seriesFixture.root, ['rev-parse', 'HEAD']);
  runCliCore(
    ['transition', 'series', 'series', 'sample', 'C-ready', '--message', 'checkpoint singular series run status'],
    seriesWorktreeRoot,
    () => undefined
  );
  assert(
    execGitText(seriesFixture.root, ['rev-list', '--count', `${singularInitialCommit}..HEAD`]) === '1',
    'expected singular series run-status transition to add one checkpoint commit'
  );
  assert(
    execGitText(seriesFixture.root, ['show', '--name-only', '--format=', 'HEAD'])
      .split('\n')
      .filter((line) => line.length > 0)
      .sort()
      .join(',') === 'issues/open/series/01-sample/run-status.yaml,issues/open/series/state.yaml',
    'expected singular series transition checkpoint to capture run-status.yaml from the artifact root'
  );
  assert(
    execGitText(seriesFixture.root, [
      'status',
      '--short',
      '--',
      'issues/open/series/02-folder/02p-folder/implementation/plan.md'
    ]).length > 0,
    'expected singular series run-status checkpoint to leave a folder sibling dirty'
  );

  runFolderSeriesCheckpointSelfTest(seriesFixture, seriesWorktreeRoot);
}

function runFolderSeriesCheckpointSelfTest(seriesFixture: FixtureRepo, seriesWorktreeRoot: string): void {
  advanceSeriesLeafToReady({
    root: seriesFixture.root,
    config: seriesFixture.config,
    series: 'series',
    leaf: 'folder'
  });
  advanceSeriesLeafToReady({
    root: seriesWorktreeRoot,
    config: readConfig(seriesWorktreeRoot),
    series: 'series',
    leaf: 'folder'
  });
  writeFixtureFile(
    seriesFixture.root,
    'issues/open/series/02-folder/02p-folder/implementation/plan.md',
    '# Series checkpoint status\n'
  );
  writeFixtureFile(seriesFixture.root, 'issues/open/series/01-sample/01s-sample.md', '# Dirty sibling\n');
  runCliCore(['status-write', 'folder', 'check.review'], seriesWorktreeRoot, () => undefined);
  const seriesInitialCommit = execGitText(seriesFixture.root, ['rev-parse', 'HEAD']);
  runCliCore(
    ['transition', 'series', 'series', 'folder', 'C-ready', '--message', 'checkpoint series run status'],
    seriesWorktreeRoot,
    () => undefined
  );
  assert(
    execGitText(seriesFixture.root, ['rev-list', '--count', `${seriesInitialCommit}..HEAD`]) === '1',
    'expected series run-status transition to add one checkpoint commit'
  );
  assert(
    execGitText(seriesFixture.root, ['show', '--name-only', '--format=', 'HEAD'])
      .split('\n')
      .filter((line) => line.length > 0)
      .sort()
      .join(',') ===
      'issues/open/series/02-folder/02p-folder/implementation/plan.md,issues/open/series/02-folder/02p-folder/run-status.yaml,issues/open/series/state.yaml',
    'expected series transition checkpoint to capture run-status.yaml'
  );
  assert(
    execGitText(seriesFixture.root, ['status', '--short', '--', 'issues/open/series/01-sample/01s-sample.md']).length >
      0,
    'expected series run-status checkpoint to leave a sibling leaf dirty'
  );
}
