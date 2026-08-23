#!/usr/bin/env bun

import { runExecFileSync } from '../../child-process';
import type { IssuesConfig } from '../../lifecycle';
import type { IssueMergeHold } from '../../lifecycle/lifecycle-model';
import * as fs from 'fs';
import * as path from 'path';
import { decideMergeEligibility, MERGE_QUEUE_HELD_EXCLUSION_LIMIT, mergeQueueSignature } from '../merge-drain-model';
import { discoverMergeQueueSummary, discoverOrderedSnapshot } from '../merge-lane';
import type { MergeEligibilityRunStatus, MergeQueueSummary } from '../merge-drain-model';
import { assert } from '../repository-effects';

type CurrentEligibilityRunStatus = Extract<MergeEligibilityRunStatus, { kind: 'current' }>;

function currentRunStatus(
  nextStep: CurrentEligibilityRunStatus['nextStep'],
  mergeVerdicts: CurrentEligibilityRunStatus['mergeVerdicts']
): MergeEligibilityRunStatus {
  return { kind: 'current', nextStep, mergeVerdicts };
}

function ineligibleReason(
  evidence: Parameters<typeof decideMergeEligibility>[0]
): Exclude<ReturnType<typeof decideMergeEligibility>, { eligible: true }>['reason'] {
  const decision = decideMergeEligibility(evidence);
  assert(!decision.eligible, 'expected ineligible merge decision');
  return decision.reason;
}

export function runEligibilitySelfTests(): void {
  const eligibleDecision = decideMergeEligibility({
    phase: 'D-merge',
    mergeHold: 'no',
    runStatus: { kind: 'current', nextStep: 'merge.execute', mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' } },
    worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
  });

  assert(eligibleDecision.eligible, 'expected dual merge-ready D-merge worktree to be eligible');

  const parkedDecision = decideMergeEligibility({
    phase: 'D-merge',
    mergeHold: 'no',
    runStatus: { kind: 'current', nextStep: 'merge.park', mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' } },
    worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
  });

  assert(parkedDecision.eligible, 'expected a parked dual merge-ready D-merge worktree to be queue-eligible');

  runIneligibleReasonSelfTests();

  const queueSummary: MergeQueueSummary = {
    eligibleIdentities: ['issue:alpha', 'series:suite:leaf'],
    eligibleCount: 2,
    signature: mergeQueueSignature(['issue:alpha', 'series:suite:leaf']),
    heldExclusions: [{ identity: 'issue:held', reason: 'merge-hold' as const }]
  };
  assert(
    queueSummary.signature === mergeQueueSignature(['issue:alpha', 'series:suite:leaf']),
    'expected deterministic merge queue signature'
  );
}

function runIneligibleReasonSelfTests(): void {
  assert(
    ineligibleReason({
      phase: 'D-merge',
      mergeHold: 'no',
      runStatus: currentRunStatus('operator.answers.wait', { a: 'merge-ready', b: 'merge-ready' }),
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'next-step',
    'expected a non-park non-execute next step to be ineligible'
  );

  assert(
    ineligibleReason({
      phase: 'C-ready',
      mergeHold: 'yes',
      runStatus: { kind: 'current', nextStep: 'merge.execute', mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' } },
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'phase',
    'expected exact D-merge requirement'
  );

  assert(
    ineligibleReason({
      phase: 'D-merge',
      mergeHold: 'yes',
      runStatus: currentRunStatus('merge.shared-logic-hold', { a: 'merge-ready', b: 'merge-ready' }),
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'merge-hold',
    'expected merge_hold to take precedence over later eligibility checks'
  );

  assert(
    ineligibleReason({
      phase: 'D-merge',
      mergeHold: 'no',
      runStatus: currentRunStatus('merge.shared-logic-hold', { a: 'merge-ready', b: 'merge-ready' }),
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'hold',
    'expected hold to exclude release eligibility'
  );

  assert(
    ineligibleReason({
      phase: 'D-merge',
      mergeHold: 'no',
      runStatus: currentRunStatus('merge.execute', { a: 'merge-ready', b: 'not-yet-merge-ready' }),
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'merge-verdicts',
    'expected both merge verdicts to be merge-ready'
  );

  assert(
    ineligibleReason({
      phase: 'D-merge',
      mergeHold: 'no',
      runStatus: { kind: 'absent' },
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'merge-verdicts',
    'expected absent run-status evidence to be ineligible'
  );

  assert(
    ineligibleReason({
      phase: 'D-merge',
      mergeHold: 'no',
      runStatus: { kind: 'current', nextStep: 'merge.execute', mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' } },
      worktree: null
    }) === 'worktree',
    'expected live worktree requirement'
  );
}

function writeFixtureFile(root: string, repoPath: string, content: string): void {
  const filePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function queueFixtureConfig(): IssuesConfig {
  return {
    issues_root: 'issues',
    scripts_dir: 'issues/.scripts',
    worktree_root: 'issues/worktrees',
    branch_prefix: 'worktree-',
    grounding: 'none'
  };
}

function standaloneState(slug: string, phase: 'C-ready' | 'D-merge', mergeHold: IssueMergeHold): string {
  return `slug: ${slug}\nphase: ${phase}\ncreated: '2026-01-01T00:00:00Z'\nmerge_hold: ${mergeHold}\n`;
}

function seriesState(phase: 'C-ready' | 'D-merge', mergeHold: IssueMergeHold): string {
  return `series: suite\ncreated: '2026-01-01T00:00:00Z'\nleaves:\n  series-held: { phase: ${phase}, created: '2026-01-01T00:00:00Z', merge_hold: ${mergeHold} }\n  b-clear: { phase: ${phase}, created: '2026-01-01T00:00:00Z', merge_hold: no }\n`;
}

const QUEUE_RUN_STATUS =
  'protocol: completion-records/v6\nnext_step: merge.execute\nrecords: {}\nmerge_verdicts:\n  a: merge-ready\n  b: merge-ready\n';

function commitQueueFixture(root: string, message: string): void {
  runExecFileSync('git', ['-C', root, 'add', '.']);
  runExecFileSync('git', ['-C', root, 'commit', '-m', message], { stdio: 'ignore' });
}

function writeQueueFixtureStates(root: string, heldStandaloneNames: readonly string[]): void {
  const allStandaloneNames = [...heldStandaloneNames, 'a-clear'];
  allStandaloneNames.forEach((slug) => {
    writeFixtureFile(root, `issues/open/${slug}/state.yaml`, standaloneState(slug, 'C-ready', 'no'));
  });
  writeFixtureFile(root, 'issues/open/suite/state.yaml', seriesState('C-ready', 'no'));
  writeFixtureFile(
    root,
    'issues/open/suite/SERIES.md',
    '# suite\n\n| Order | Mode | Leaf | File |\n|---|---|---|---|\n| 01 | p | series-held | `01-series-held/01p-series-held/` |\n| 02 | p | b-clear | `02-b-clear/02p-b-clear/` |\n'
  );
  writeFixtureFile(root, 'issues/open/suite/01-series-held/01p-series-held/marker.md', 'held\n');
  writeFixtureFile(root, 'issues/open/suite/02-b-clear/02p-b-clear/marker.md', 'clear\n');
  commitQueueFixture(root, 'queue pre-merge states');

  heldStandaloneNames.forEach((slug) => {
    writeFixtureFile(root, `issues/open/${slug}/state.yaml`, standaloneState(slug, 'D-merge', 'yes'));
    writeFixtureFile(root, `issues/open/${slug}/run-status.yaml`, QUEUE_RUN_STATUS);
  });
  writeFixtureFile(root, 'issues/open/a-clear/state.yaml', standaloneState('a-clear', 'D-merge', 'no'));
  writeFixtureFile(root, 'issues/open/a-clear/run-status.yaml', QUEUE_RUN_STATUS);
  writeFixtureFile(root, 'issues/open/suite/state.yaml', seriesState('D-merge', 'yes'));
  writeFixtureFile(root, 'issues/open/suite/01-series-held/01p-series-held/run-status.yaml', QUEUE_RUN_STATUS);
  writeFixtureFile(root, 'issues/open/suite/02-b-clear/02p-b-clear/run-status.yaml', QUEUE_RUN_STATUS);
  commitQueueFixture(root, 'queue D-merge states');
}

function createQueueFixtureRepository(root: string, heldStandaloneNames: readonly string[]): void {
  runExecFileSync('git', ['init', '-b', 'main', root], { stdio: 'ignore' });
  runExecFileSync('git', ['-C', root, 'config', 'user.email', 'fixture@example.com']);
  runExecFileSync('git', ['-C', root, 'config', 'user.name', 'Fixture']);
  writeQueueFixtureStates(root, heldStandaloneNames);
}

function createQueueFixtureWorktrees(root: string, heldStandaloneNames: readonly string[]): void {
  fs.mkdirSync(path.join(root, 'issues/worktrees'), { recursive: true });
  [...heldStandaloneNames, 'a-clear', 'series-held', 'b-clear'].forEach((slug) => {
    runExecFileSync(
      'git',
      ['-C', root, 'worktree', 'add', '-b', `worktree-${slug}`, path.join(root, 'issues/worktrees', slug), 'HEAD'],
      { stdio: 'ignore' }
    );
  });
}

function assertQueueSummary(summary: MergeQueueSummary, expectedEligible: readonly string[]): void {
  assert(
    JSON.stringify(summary.eligibleIdentities) === JSON.stringify(expectedEligible),
    'expected held targets out of queue eligibility'
  );
  assert(summary.eligibleCount === expectedEligible.length, 'expected held targets not to change eligible count');
  assert(
    summary.signature === mergeQueueSignature(expectedEligible),
    'expected held targets not to change queue signature'
  );
  assert(summary.heldExclusions.length === MERGE_QUEUE_HELD_EXCLUSION_LIMIT, 'expected held exclusions to be bounded');
  assert(
    summary.heldExclusions.every((entry) => entry.reason === 'merge-hold'),
    'expected held exclusion reason'
  );
  assert(
    summary.heldExclusions.every(
      (entry, index, entries) => index === 0 || entries[index - 1].identity.localeCompare(entry.identity) < 0
    ),
    'expected held exclusions sorted by identity'
  );
}

function runQueueDiscoverySelfTest(root: string): void {
  const heldStandaloneNames = Array.from(
    { length: MERGE_QUEUE_HELD_EXCLUSION_LIMIT + 2 },
    (_, index) => `held-${String(index).padStart(2, '0')}`
  );
  const config = queueFixtureConfig();
  createQueueFixtureRepository(root, heldStandaloneNames);
  createQueueFixtureWorktrees(root, heldStandaloneNames);
  const expectedEligible = ['issue:a-clear', 'series:suite:b-clear'];
  const summary = discoverMergeQueueSummary(root, config);
  assertQueueSummary(summary, expectedEligible);
  const snapshot = discoverOrderedSnapshot(root, config, 'release', '2026-01-02T00:00:00Z');
  assert(
    JSON.stringify(snapshot.entries.map((entry) => entry.target.identity)) === JSON.stringify(expectedEligible),
    'expected held targets absent from ordered snapshots'
  );

  writeFixtureFile(root, 'issues/open/held-00/state.yaml', standaloneState('held-00', 'D-merge', 'no'));
  writeFixtureFile(root, 'issues/open/suite/state.yaml', seriesState('D-merge', 'no'));
  const restoredSummary = discoverMergeQueueSummary(root, config);
  const restoredEligible = ['issue:a-clear', 'issue:held-00', 'series:suite:b-clear', 'series:suite:series-held'];
  assert(
    JSON.stringify(restoredSummary.eligibleIdentities) === JSON.stringify(restoredEligible),
    'expected clearing merge_hold to restore queue eligibility'
  );
  assert(restoredSummary.signature === mergeQueueSignature(restoredEligible), 'expected clear-and-restore signature');
  const restoredSnapshot = discoverOrderedSnapshot(root, config, 'restored-release', '2026-01-02T00:00:00Z');
  assert(
    JSON.stringify(restoredSnapshot.entries.map((entry) => entry.target.identity)) ===
      JSON.stringify(['issue:a-clear', 'issue:held-00', 'series:suite:series-held', 'series:suite:b-clear']),
    'expected clearing merge_hold to preserve ordered snapshot rules'
  );
}

export function runEligibilityRepositorySelfTest(root: string): void {
  fs.mkdirSync(root, { recursive: true });
  try {
    runQueueDiscoverySelfTest(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
