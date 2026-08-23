#!/usr/bin/env bun

import * as path from 'path';
import { normalizeAbsolutePath } from '../config-state-codec';
import { assert } from '../repository-discovery';
import { execGit } from '../run-status-blocks';
import { listActivePairTargets } from '../lifecycle-repository';
import type { FixtureRepo } from '../self-test-support';
import { writeFixtureFile } from '../self-test-support';
import { runCliCore } from '../cli/cli-core';

type ActivePairTarget = ReturnType<typeof listActivePairTargets>[number];

export function runActivePairTargetSelfTests(resolveFixture: FixtureRepo): void {
  writeFixtureFile(
    resolveFixture.root,
    'issues/open/resolver-standalone/pair.yaml',
    'malformed: pair record is lifecycle-opaque\n'
  );
  writeFixtureFile(
    resolveFixture.root,
    'issues/open/series/02-folder/02p-folder/pair.yaml',
    'malformed: pair record is lifecycle-opaque\n'
  );
  const pairTargets = listActivePairTargets(resolveFixture.root);
  assert(pairTargets.length === 3, `expected standalone and both series pair targets, got ${pairTargets.length}`);
  const standaloneTarget = pairTargets.find((target) => target.target === 'issue');
  const seriesTarget = pairTargets.find((target) => target.target === 'series' && target.leaf === 'folder');
  const markerTarget = pairTargets.find((target) => target.target === 'series' && target.leaf === 'marker');
  assertStandalonePairTarget(standaloneTarget, resolveFixture);
  assertSeriesPairTarget(seriesTarget, resolveFixture);
  assertMarkerPairTarget(markerTarget);
  runPairTargetCliAndWorktreeSelfTests(resolveFixture, pairTargets);
  runTerminalPairTargetSelfTest(resolveFixture);
}

function assertStandalonePairTarget(standaloneTarget: ActivePairTarget | undefined, fixture: FixtureRepo): void {
  assert(standaloneTarget?.target === 'issue', 'expected standalone active pair target');
  assert(
    [
      standaloneTarget.slug === 'resolver-standalone',
      standaloneTarget.controlRoot === normalizeAbsolutePath(fixture.root),
      standaloneTarget.pairRoot === 'issues/open/resolver-standalone',
      standaloneTarget.pairFilePath === 'issues/open/resolver-standalone/pair.yaml',
      standaloneTarget.artifactRoot === 'issues/open/resolver-standalone',
      standaloneTarget.sharedArtifactPaths.length === 0
    ].every(Boolean),
    'expected standalone active pair target ownership'
  );
}

function assertSeriesPairTarget(seriesTarget: ActivePairTarget | undefined, fixture: FixtureRepo): void {
  assert(seriesTarget?.target === 'series', 'expected series active pair target');
  assert(
    [
      seriesTarget.series === 'series',
      seriesTarget.leaf === 'folder',
      seriesTarget.controlRoot === normalizeAbsolutePath(fixture.root),
      seriesTarget.stateFilePath === 'issues/open/series/state.yaml',
      seriesTarget.pairRoot === 'issues/open/series/02-folder/02p-folder',
      seriesTarget.pairFilePath === 'issues/open/series/02-folder/02p-folder/pair.yaml',
      seriesTarget.artifactRoot === 'issues/open/series/02-folder/02p-folder',
      seriesTarget.sharedArtifactPaths.join('|') === 'issues/open/series/state.yaml|issues/open/series/SERIES.md'
    ].every(Boolean),
    'expected series active pair target ownership'
  );
}

function assertMarkerPairTarget(markerTarget: ActivePairTarget | undefined): void {
  assert(
    markerTarget?.target === 'series' &&
      markerTarget.pairRoot === 'issues/open/series/03-marker' &&
      markerTarget.pairFilePath === 'issues/open/series/03-marker/pair.yaml' &&
      markerTarget.artifactRoot === 'issues/open/series/03-marker/03p-marker.md',
    'expected marker-file pair root to be the marker parent'
  );
}

function runPairTargetCliAndWorktreeSelfTests(resolveFixture: FixtureRepo, pairTargets: ActivePairTarget[]): void {
  let pairTargetsOutput = '';
  runCliCore(['pair-targets'], resolveFixture.root, (message) => {
    pairTargetsOutput = message;
  });
  assert(pairTargetsOutput === JSON.stringify(pairTargets), 'expected pair-targets CLI JSON to match the read helper');
  execGit(resolveFixture.root, [
    'worktree',
    'add',
    '-b',
    'worktree-pair-targets',
    'issues/worktrees/pair-targets',
    'HEAD'
  ]);
  const pairTargetsWorktreeRoot = path.join(resolveFixture.root, 'issues', 'worktrees', 'pair-targets');
  assert(
    JSON.stringify(listActivePairTargets(pairTargetsWorktreeRoot)) === JSON.stringify(pairTargets),
    'expected pair-targets from a managed worktree to read the control root'
  );
}

function runTerminalPairTargetSelfTest(resolveFixture: FixtureRepo): void {
  writeFixtureFile(
    resolveFixture.root,
    'issues/open/terminal-pair/state.yaml',
    `slug: terminal-pair\nphase: D-merge\ncreated: '${resolveFixture.created}'\n`
  );
  writeFixtureFile(
    resolveFixture.root,
    'issues/open/terminal-pair/pair.yaml',
    'malformed: pair record is lifecycle-opaque\n'
  );
  assert(
    listActivePairTargets(resolveFixture.root).every(
      (target) => target.target !== 'issue' || target.slug !== 'terminal-pair'
    ),
    'expected terminal standalone pair targets to be skipped'
  );
}
