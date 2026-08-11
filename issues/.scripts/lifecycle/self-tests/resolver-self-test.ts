#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { loadYamlMap } from '../run-status-protocol';
import { normalizeAbsolutePath, parseSeriesState } from '../config-state-codec';
import {
  assert,
  createIssueState,
  createSeriesState,
  readIssuePhase,
  readSeriesLeafPhase
} from '../repository-discovery';
import { resolveSlug } from '../run-status-boundaries';
import { execGit } from '../run-status-blocks';
import {
  isOwnedIssueArtifactPath,
  listActivePairTargets,
  resolveIssueArtifactOwnership
} from '../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../self-test-support';
import { assertThrows, createFixtureRepoFactory, writeFixtureFile } from '../self-test-support';
import {
  runIssueMasterSettingsSelfTests,
  runParsingSelfTests,
  runStateSelfTests
} from '../run-status-self-test-support';
import { runFixtureLifecycleSelfTests } from '../cli/cli-self-test-contract';
import { runCliCore } from '../cli/cli-core';
import { runApprovalSelfTests, runRunStatusSelfTests } from './run-status-target-self-test';
import { runAuditAndTransitionSelfTests, runRunStatusCheckpointSelfTests } from './audit-transition-self-test';
import { runArtifactRegistrySelfTests } from './artifact-registry-self-test';
import { runArtifactBudgetSelfTests } from './artifact-budget-self-test';
import { runTokenLedgerSelfTests } from './token-ledger-self-test';
import { runContextPacketSelfTests } from './context-packet-self-test';
import { runContextPacketScaleSelfTests } from './context-packet-scale-self-test';
import { runVerificationIntegrationSelfTests } from './verification-integration-self-test';
import { runGroundingManifestSelfTests } from './grounding-manifest-self-test';
import { runModelClassSelfTests } from './model-class-self-test';
import { runUnifiedLaneSelfTests } from './unified-lane-self-test';

type ActivePairTarget = ReturnType<typeof listActivePairTargets>[number];

export function runResolverSelfTests(fixture: FixtureRepo, createFixture: FixtureRepoFactory): void {
  runSeriesCreationSelfTests(fixture);
  const resolveFixture = createFixture();
  runResolverShapeSelfTests(resolveFixture);
  runArtifactOwnershipSelfTests(resolveFixture);
  runActivePairTargetSelfTests(resolveFixture);
  runResolverFailureSelfTests(resolveFixture, createFixture);
  runResolveCliSelfTest(resolveFixture);
}

function runSeriesCreationSelfTests(fixture: FixtureRepo): void {
  createSeriesState(fixture.root, 'new-series', ['alpha', 'beta'], fixture.created);
  const createdSeries = parseSeriesState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'new-series', 'state.yaml'), 'utf8'),
    'issues/open/new-series/state.yaml'
  );
  assert(
    createdSeries.leaves.alpha.phase === 'P-draft' &&
      createdSeries.leaves.beta.created === fixture.created &&
      createdSeries.seed_path === undefined,
    'expected createSeriesState to write initial leaves'
  );
  assert(
    loadYamlMap(
      fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'new-series', 'state.yaml'), 'utf8'),
      'issues/open/new-series/state.yaml'
    ).seed_path === undefined,
    'expected createSeriesState to omit absent seed_path'
  );
  assertThrows(
    () => createSeriesState(fixture.root, 'new-series', ['alpha'], fixture.created),
    'Refusing to overwrite existing series state'
  );
  createSeriesState(fixture.root, 'seeded-series', ['alpha'], fixture.created, 'issues/open/seeded-series.md');
  const createdSeededSeries = parseSeriesState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'seeded-series', 'state.yaml'), 'utf8'),
    'issues/open/seeded-series/state.yaml'
  );
  assert(
    createdSeededSeries.seed_path === 'issues/open/seeded-series.md',
    'expected createSeriesState to write seed_path'
  );
}

function runResolverShapeSelfTests(resolveFixture: FixtureRepo): void {
  assert(
    JSON.stringify(resolveSlug(resolveFixture.root, 'folder')) ===
      JSON.stringify(readSeriesLeafPhase(resolveFixture.root, 'series', 'folder')),
    'expected resolve to match explicit series leaf read'
  );
  assert(
    JSON.stringify(resolveSlug(resolveFixture.root, 'folder')) ===
      JSON.stringify({
        target: 'series',
        series: 'series',
        leaf: 'folder',
        phase: 'P-draft',
        stateFilePath: 'issues/open/series/state.yaml'
      }),
    'expected resolve series leaf read shape'
  );
  assert(
    JSON.stringify(resolveSlug(resolveFixture.root, '02p-folder')) ===
      JSON.stringify(resolveSlug(resolveFixture.root, 'folder')),
    'expected marker-form resolve to match plain-form resolve'
  );
  createIssueState(resolveFixture.root, 'resolver-standalone', resolveFixture.created);
}

function runArtifactOwnershipSelfTests(resolveFixture: FixtureRepo): void {
  const standaloneOwnership = resolveIssueArtifactOwnership(resolveFixture.root, 'resolver-standalone');
  assert(
    standaloneOwnership.kind === 'standalone' &&
      standaloneOwnership.artifactRoot === 'issues/open/resolver-standalone' &&
      standaloneOwnership.sharedArtifactPaths.length === 0,
    'expected standalone issue artifact ownership'
  );
  assert(
    isOwnedIssueArtifactPath(standaloneOwnership, 'issues\\open\\resolver-standalone\\implementation\\plan.md'),
    'expected normalized standalone descendant ownership'
  );
  assert(
    !isOwnedIssueArtifactPath(standaloneOwnership, 'issues/open/resolver-standalone-extra/state.yaml'),
    'expected standalone prefix collision rejection'
  );
  const leafOwnership = resolveIssueArtifactOwnership(resolveFixture.root, 'folder');
  assert(
    leafOwnership.kind === 'series-leaf' &&
      leafOwnership.seriesRoot === 'issues/open/series' &&
      leafOwnership.artifactRoot === 'issues/open/series/02-folder/02p-folder',
    'expected series leaf artifact ownership'
  );
  assert(
    leafOwnership.sharedArtifactPaths.join('|') === 'issues/open/series/state.yaml|issues/open/series/SERIES.md',
    'expected exact series shared artifact ownership'
  );
  assert(
    isOwnedIssueArtifactPath(leafOwnership, 'issues/open/series/02-folder/02p-folder/implementation/plan.md'),
    'expected series leaf descendant ownership'
  );
  assert(
    isOwnedIssueArtifactPath(leafOwnership, 'issues/open/series/state.yaml') &&
      isOwnedIssueArtifactPath(leafOwnership, 'issues/open/series/SERIES.md'),
    'expected exact shared file ownership'
  );
  assert(
    !isOwnedIssueArtifactPath(leafOwnership, 'issues/open/series/01-sample/01s-sample.md'),
    'expected sibling leaf rejection'
  );
  assert(
    !isOwnedIssueArtifactPath(leafOwnership, 'issues/open/series/02-folder/02p-folder-extra/state.yaml'),
    'expected series leaf prefix collision rejection'
  );
  assert(
    JSON.stringify(resolveIssueArtifactOwnership(resolveFixture.root, '02p-folder')) === JSON.stringify(leafOwnership),
    'expected marker-form ownership to match plain-form ownership'
  );
  const markerOwnership = resolveIssueArtifactOwnership(resolveFixture.root, 'marker');
  assert(
    markerOwnership.kind === 'series-leaf' &&
      markerOwnership.artifactRoot === 'issues/open/series/03-marker/03p-marker.md',
    'expected marker-file series leaf artifact ownership'
  );
}

function runActivePairTargetSelfTests(resolveFixture: FixtureRepo): void {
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

function runResolverFailureSelfTests(resolveFixture: FixtureRepo, createFixture: FixtureRepoFactory): void {
  assert(
    JSON.stringify(resolveSlug(resolveFixture.root, 'resolver-standalone')) ===
      JSON.stringify(readIssuePhase(resolveFixture.root, 'resolver-standalone')),
    'expected resolve to match explicit issue read'
  );
  assertThrows(() => resolveSlug(resolveFixture.root, 'sample'), 'phase issue sample');
  assertThrows(() => resolveSlug(resolveFixture.root, 'sample'), 'phase series series sample');
  writeFixtureFile(
    resolveFixture.root,
    'issues/open/second-series/state.yaml',
    `series: second-series\ncreated: '${resolveFixture.created}'\nleaves:\n  folder: { phase: P-draft, created: '${resolveFixture.created}' }\n`
  );
  assertThrows(() => resolveSlug(resolveFixture.root, 'folder'), 'got 2');
  assertThrows(() => resolveSlug(resolveFixture.root, 'folder'), 'phase series series folder');
  assertThrows(() => resolveSlug(resolveFixture.root, 'folder'), 'phase series second-series folder');
  assertThrows(() => resolveIssueArtifactOwnership(resolveFixture.root, 'folder'), 'got 2');
  assertThrows(
    () => resolveSlug(resolveFixture.root, 'missing-slug'),
    'Expected missing-slug at issues/open/missing-slug/state.yaml or as a leaf in a series state under issues/open'
  );
  assertThrows(
    () => resolveSlug(resolveFixture.root, '01s-missing-slug'),
    'Expected missing-slug (input 01s-missing-slug) at issues/open/missing-slug/state.yaml'
  );
  assertThrows(() => runCliCore(['resolve'], resolveFixture.root), 'Usage: lifecycle.ts resolve <slug>');
  assertThrows(() => runCliCore(['resolve', 'a', 'b'], resolveFixture.root), 'Usage: lifecycle.ts resolve <slug>');
  assertThrows(
    () => readIssuePhase(resolveFixture.root, 'never-created'),
    'Expected issue state issues/open/never-created/state.yaml'
  );
  assertThrows(
    () => readSeriesLeafPhase(resolveFixture.root, 'never-series', 'leaf'),
    'Expected series state issues/open/never-series/state.yaml'
  );
  const malformedSeriesFixture = createFixture();
  writeFixtureFile(
    malformedSeriesFixture.root,
    'issues/open/series/SERIES.md',
    '# series\n\n| Order | Mode | Leaf | File |\n|---|---|---|---|\n| 02 | p | folder | missing-backticks |\n'
  );
  assertThrows(
    () => resolveIssueArtifactOwnership(malformedSeriesFixture.root, 'folder'),
    'Expected artifact path in issues/open/series/SERIES.md'
  );
}

function runResolveCliSelfTest(resolveFixture: FixtureRepo): void {
  let resolveCliOutput = '';
  runCliCore(['resolve', 'resolver-standalone'], resolveFixture.root, (message) => {
    resolveCliOutput = message;
  });
  assert(
    resolveCliOutput ===
      JSON.stringify({
        target: 'issue',
        slug: 'resolver-standalone',
        phase: 'P-draft',
        stateFilePath: 'issues/open/resolver-standalone/state.yaml'
      }),
    'expected resolve CLI to emit the issue phase read JSON'
  );
}

export function runSelfTest(): void {
  runArtifactRegistrySelfTests();
  runTokenLedgerSelfTests();
  runArtifactBudgetSelfTests();
  runContextPacketSelfTests();
  runContextPacketScaleSelfTests();
  runVerificationIntegrationSelfTests();
  runGroundingManifestSelfTests();
  runModelClassSelfTests();
  const createFixture = createFixtureRepoFactory();
  runParsingSelfTests();
  runStateSelfTests();
  runIssueMasterSettingsSelfTests();
  runRunStatusSelfTests(createFixture);
  runUnifiedLaneSelfTests(createFixture());
  const fixture = runFixtureLifecycleSelfTests(createFixture);
  runApprovalSelfTests(createFixture);
  runAuditAndTransitionSelfTests(createFixture);
  runRunStatusCheckpointSelfTests(createFixture);
  runResolverSelfTests(fixture, createFixture);
  console.log('issues lifecycle: self-test ok');
}
