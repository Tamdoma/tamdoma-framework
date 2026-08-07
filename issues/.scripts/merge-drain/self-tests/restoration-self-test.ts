#!/usr/bin/env bun

import { classifyPostcondition } from '../merge-policy';
import { laneCanContinue } from '../merger-selection';
import { compareLaneRestoration } from '../merge-lane';
import { assert, baseEvidence, fixtureStandalone } from '../repository-effects';
export function runRestorationSelfTests(): void {
  const alpha = fixtureStandalone('alpha', 1_000);

  const cleanBaseline = {
    target: 'issue:alpha',
    head: 'h',
    mergeHead: null,
    unmergedEntries: '',
    stagedDiff: 'staged',
    worktreeDiff: 'worktree',
    untracked: [{ repoPath: 'foreign.txt', sha256: '1' }]
  };

  assert(
    compareLaneRestoration(cleanBaseline, { ...cleanBaseline }).restored,
    'expected unchanged foreign dirt to be restored'
  );

  assert(
    !compareLaneRestoration(cleanBaseline, { ...cleanBaseline, stagedDiff: 'changed' }).restored,
    'expected staged foreign dirt change to fail restoration'
  );

  assert(
    !compareLaneRestoration(cleanBaseline, { ...cleanBaseline, worktreeDiff: 'changed' }).restored,
    'expected worktree foreign dirt change to fail restoration'
  );

  assert(
    !compareLaneRestoration(cleanBaseline, { ...cleanBaseline, untracked: [{ repoPath: 'foreign.txt', sha256: '2' }] })
      .restored,
    'expected untracked foreign dirt change to fail restoration'
  );

  assert(
    !compareLaneRestoration(cleanBaseline, { ...cleanBaseline, untracked: [] }).restored,
    'expected removed untracked foreign dirt to fail restoration'
  );

  assert(
    !compareLaneRestoration(cleanBaseline, {
      ...cleanBaseline,
      untracked: [...cleanBaseline.untracked, { repoPath: 'new.txt', sha256: '2' }]
    }).restored,
    'expected new untracked foreign dirt to fail restoration'
  );

  assert(
    !compareLaneRestoration(cleanBaseline, { ...cleanBaseline, head: 'advanced' }).restored,
    'expected unexpected head movement to fail restoration'
  );

  assert(
    !compareLaneRestoration(cleanBaseline, { ...cleanBaseline, mergeHead: 'merge-head' }).restored,
    'expected live merge marker to fail restoration'
  );

  assert(
    !compareLaneRestoration(cleanBaseline, { ...cleanBaseline, unmergedEntries: '100644 blob 1\tfile' }).restored,
    'expected unmerged entries to fail restoration'
  );

  const advancedCleanLane = compareLaneRestoration(cleanBaseline, { ...cleanBaseline, head: 'advanced' });

  const successfulMerge = classifyPostcondition(
    alpha.target,
    baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
  );

  const partialMerged = classifyPostcondition(
    alpha.target,
    baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: true })
  );

  assert(
    laneCanContinue(successfulMerge, advancedCleanLane),
    'expected successful clean merge to permit head advancement'
  );

  assert(
    laneCanContinue(partialMerged, advancedCleanLane),
    'expected unproven merged branch to permit clean head advancement'
  );

  assert(
    !laneCanContinue(classifyPostcondition(alpha.target, baseEvidence()), advancedCleanLane),
    'expected unexplained head advancement to stop the lane'
  );

  assert(
    !laneCanContinue(
      successfulMerge,
      compareLaneRestoration(cleanBaseline, { ...cleanBaseline, head: 'advanced', worktreeDiff: 'foreign change' })
    ),
    'expected successful merge with changed foreign dirt to stop the lane'
  );
}
