#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { asMap, loadYamlMap } from '../run-status-protocol';
import { parseIssueState, parseSeriesState, readConfig } from '../config-state-codec';
import { resolveBootstrapIdentity } from '../bootstrap-identity';
import {
  assert,
  createIssueState,
  readIssuePhase,
  readSeriesLeafPhase,
  writeIssuePosture,
  writeSeriesLeafPosture
} from '../repository-discovery';
import { createSeriesState } from '../series-creation';
import { resolveSlug } from '../run-status-boundaries';
import { resolveIssueInspectorRole, resolveIssueMergeHold } from '../creation-gate-policy';
import { isOwnedIssueArtifactPath, resolveIssueArtifactOwnership } from '../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../self-test-support';
import { assertThrows, createFixtureRepoFactory, writeFixtureFile } from '../self-test-support';
import {
  runIssueMasterSettingsSelfTests,
  runParsingSelfTests,
  runStateSelfTests
} from '../run-status-self-test-support';
import { runFixtureLifecycleSelfTests } from '../cli/cli-self-test-contract';
import { runCliCore } from '../cli/cli-core';
import { EXECUTION_PACKET_CONTRACT_CURRENT } from '../lifecycle-model';
import { runApprovalSelfTests, runRunStatusSelfTests } from './run-status-target-self-test';
import { runAuditAndTransitionSelfTests, runRunStatusCheckpointSelfTests } from './audit-transition-self-test';
import { runArtifactRegistrySelfTests } from './artifact-registry-self-test';
import { runArtifactBudgetSelfTests } from './artifact-budget-self-test';
import { runAlignmentSelfTests } from './alignment-self-test';
import { runPrecedentBookSelfTests } from './precedent-book-self-test';
import { runCreationGateSelfTests } from './creation-gate-self-test';
import { runDecisionTableSelfTests } from './decision-table-self-test';
import { runDecisionsMergeCliSelfTest, runDecisionsMergeSelfTests } from './decisions-merge-self-test';
import { runRiskClaimsSelfTests } from './risk-claims-self-test';
import { runCheckOverlapSelfTests } from '../../check-overlap/check-overlap-self-test';
import { runExecutionPacketSelfTests } from './execution-packet-self-test';
import { runTokenLedgerSelfTests } from './token-ledger-self-test';
import { runContextPacketSelfTests } from './context-packet-self-test';
import { runContextPacketScaleSelfTests } from './context-packet-scale-self-test';
import { runVerificationIntegrationSelfTests } from './verification-integration-self-test';
import { runGroundingManifestSelfTests } from './grounding-manifest-self-test';
import { runPayloadMirrorSelfTests } from './payload-mirror-self-test';
import { runModelRoleSelfTests } from './model-role-self-test';
import { runUnifiedLaneSelfTests } from './unified-lane-self-test';
import { runContinuitySelfTests } from './continuity-self-test';
import { runPacketWorktreeSelfTests } from './packet-worktree-self-test';
import { runActivePairTargetSelfTests } from './resolver-pair-target-self-test';

export function runResolverSelfTests(fixture: FixtureRepo, createFixture: FixtureRepoFactory): void {
  runSeriesCreationSelfTests(fixture);
  const resolveFixture = createFixture();
  runResolverShapeSelfTests(resolveFixture);
  runArtifactOwnershipSelfTests(resolveFixture);
  runActivePairTargetSelfTests(resolveFixture);
  runResolverFailureSelfTests(resolveFixture, createFixture);
  runBootstrapResolverSelfTests(resolveFixture);
  runResolveCliSelfTest(resolveFixture);
}

function runBootstrapResolverSelfTests(fixture: FixtureRepo): void {
  const config = readConfig(fixture.root);
  writeFixtureFile(fixture.root, 'issues/open/bootstrap-only.md', '# Seed\n');
  assert(
    JSON.stringify(resolveBootstrapIdentity(fixture.root, fixture.root, config, 'bootstrap-only')) ===
      JSON.stringify({ kind: 'seed-only', slug: 'bootstrap-only', seedPath: 'issues/open/bootstrap-only.md' }),
    'expected an unconsumed standalone seed to resolve as seed-only'
  );
  createIssueState(fixture.root, 'bootstrap-only', fixture.created, 'issues/open/bootstrap-only.md');
  const standaloneStatePath = path.join(fixture.root, 'issues', 'open', 'bootstrap-only', 'state.yaml');
  const standaloneState = parseIssueState(fs.readFileSync(standaloneStatePath, 'utf8'), 'bootstrap-only/state.yaml');
  const standaloneYaml = loadYamlMap(fs.readFileSync(standaloneStatePath, 'utf8'), 'bootstrap-only/state.yaml');
  assert(
    [
      standaloneYaml.inspector_2 === 'judge',
      standaloneYaml.merge_hold === 'no',
      resolveIssueInspectorRole(standaloneState.inspector_2) === 'judge',
      resolveIssueMergeHold(standaloneState.merge_hold) === 'no'
    ].every(Boolean),
    'expected a seeded standalone writer to persist and resolve strict posture defaults'
  );
  assertThrows(
    () => resolveBootstrapIdentity(fixture.root, fixture.root, config, 'bootstrap-only'),
    'Expected exactly one candidate for bootstrap-only, got 2'
  );
  writeFixtureFile(
    fixture.root,
    'issues/open/bootstrap-only.md',
    'Archived: imported into bootstrap-only on 2026-08-12\n'
  );
  const archived = resolveBootstrapIdentity(fixture.root, fixture.root, config, 'bootstrap-only');
  assert(archived.kind === 'lifecycle', 'expected archived coexistence to prefer lifecycle');
  assert(archived.ref.target === 'issue', 'expected archived coexistence to resolve an issue');
  assertThrows(
    () => resolveBootstrapIdentity(fixture.root, fixture.root, config, 'bootstrap-missing'),
    'Expected bootstrap-missing at issues/open/bootstrap-missing/state.yaml or as a leaf'
  );
  writeFixtureFile(fixture.root, 'issues/open/series.md', 'Archived: imported into series on 2026-08-22\n');
  assertThrows(
    () => resolveBootstrapIdentity(fixture.root, fixture.root, config, 'series'),
    'Series root series is a consult container, not a pair target'
  );
  // Regression (P22): an import pass that materialized the series but skipped the `Archived:` stamp
  // must not resurrect the consumed seed as seed-only — the series root outranks the missing stamp.
  writeFixtureFile(fixture.root, 'issues/open/series.md', '# Seed\n');
  assertThrows(
    () => resolveBootstrapIdentity(fixture.root, fixture.root, config, 'series'),
    'Series root series is a consult container, not a pair target'
  );
  runAnsweredPostureSelfTests(fixture);
  const durableFields = `packet_contract: ${EXECUTION_PACKET_CONTRACT_CURRENT}\ndepends_on:\n  - prior-issue\n`;
  fs.appendFileSync(standaloneStatePath, durableFields, 'utf8');
  writeIssuePosture(fixture.root, 'bootstrap-only', { inspector_2: 'implementer', merge_hold: 'yes' });
  const updatedStandalone = parseIssueState(fs.readFileSync(standaloneStatePath, 'utf8'), 'bootstrap-only/state.yaml');
  assert(
    [
      updatedStandalone.slug === 'bootstrap-only',
      updatedStandalone.phase === 'P-draft',
      updatedStandalone.created === fixture.created,
      updatedStandalone.seed_path === 'issues/open/bootstrap-only.md',
      updatedStandalone.packet_contract === EXECUTION_PACKET_CONTRACT_CURRENT,
      updatedStandalone.depends_on?.join(',') === 'prior-issue',
      resolveIssueInspectorRole(updatedStandalone.inspector_2) === 'implementer',
      resolveIssueMergeHold(updatedStandalone.merge_hold) === 'yes'
    ].every(Boolean),
    'expected an existing standalone posture writer to preserve state fields and round-trip answered values'
  );
}

function runAnsweredPostureSelfTests(fixture: FixtureRepo): void {
  writeFixtureFile(fixture.root, 'issues/open/bootstrap-answered.md', '# Seed\n');
  createIssueState(fixture.root, 'bootstrap-answered', fixture.created, 'issues/open/bootstrap-answered.md', {
    inspector_2: 'implementer',
    merge_hold: 'yes'
  });
  const answeredStatePath = path.join(fixture.root, 'issues', 'open', 'bootstrap-answered', 'state.yaml');
  const answeredState = parseIssueState(fs.readFileSync(answeredStatePath, 'utf8'), 'bootstrap-answered/state.yaml');
  const answeredYaml = loadYamlMap(fs.readFileSync(answeredStatePath, 'utf8'), 'bootstrap-answered/state.yaml');
  assert(
    [
      answeredYaml.inspector_2 === 'implementer',
      answeredYaml.merge_hold === 'yes',
      resolveIssueInspectorRole(answeredState.inspector_2) === 'implementer',
      resolveIssueMergeHold(answeredState.merge_hold) === 'yes'
    ].every(Boolean),
    'expected a seeded standalone writer to round-trip answered posture values'
  );
}

function writeSeriesLeafScaffold(root: string, series: string, rows: { order: string; leaf: string }[]): void {
  writeFixtureFile(
    root,
    `issues/open/${series}/SERIES.md`,
    [
      `# ${series} - Series Index`,
      '',
      '| Order | Mode | Leaf   | File                         |',
      '|-------|------|--------|------------------------------|',
      ...rows.map(
        (row) => `| ${row.order}    | p    | ${row.leaf} | \`${row.order}-${row.leaf}/${row.order}p-${row.leaf}/\` |`
      ),
      ''
    ].join('\n')
  );
  for (const row of rows) {
    writeFixtureFile(
      root,
      `issues/open/${series}/${row.order}-${row.leaf}/${row.order}p-${row.leaf}/planning/plan.md`,
      `# ${row.leaf}\n`
    );
  }
}

function assertLeafOpeningRunStatus(root: string, series: string, order: string, leaf: string): void {
  const runStatusPath = path.join(
    root,
    'issues',
    'open',
    series,
    `${order}-${leaf}`,
    `${order}p-${leaf}`,
    'run-status.yaml'
  );
  assert(fs.existsSync(runStatusPath), `expected createSeriesState to write ${series}:${leaf} opening run-status`);
  assert(
    loadYamlMap(fs.readFileSync(runStatusPath, 'utf8'), `${series}/${leaf}/run-status.yaml`).next_step ===
      'unified.position.a',
    `expected ${series}:${leaf} opening run-status next_step unified.position.a`
  );
}

function runSeriesCreationSelfTests(fixture: FixtureRepo): void {
  writeSeriesLeafScaffold(fixture.root, 'new-series', [
    { order: '01', leaf: 'alpha' },
    { order: '02', leaf: 'beta' }
  ]);
  createSeriesState(fixture.root, 'new-series', ['alpha', 'beta'], fixture.created);
  assertLeafOpeningRunStatus(fixture.root, 'new-series', '01', 'alpha');
  assertLeafOpeningRunStatus(fixture.root, 'new-series', '02', 'beta');
  const createdSeries = parseSeriesState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'new-series', 'state.yaml'), 'utf8'),
    'issues/open/new-series/state.yaml'
  );
  const newSeriesStatePath = path.join(fixture.root, 'issues', 'open', 'new-series', 'state.yaml');
  const newSeriesYaml = loadYamlMap(fs.readFileSync(newSeriesStatePath, 'utf8'), 'new-series/state.yaml');
  const newSeriesLeaves = asMap(newSeriesYaml.leaves, 'new-series.leaves');
  const newAlpha = asMap(newSeriesLeaves.alpha, 'new-series.leaves.alpha');
  const newBeta = asMap(newSeriesLeaves.beta, 'new-series.leaves.beta');
  assert(
    [
      createdSeries.leaves.alpha.phase === 'P-draft',
      createdSeries.leaves.beta.created === fixture.created,
      createdSeries.seed_path === undefined,
      newAlpha.inspector_2 === 'judge',
      newAlpha.merge_hold === 'no',
      newBeta.inspector_2 === 'judge',
      newBeta.merge_hold === 'no',
      Object.values(createdSeries.leaves).every((leafState) =>
        [
          resolveIssueInspectorRole(leafState.inspector_2) === 'judge',
          resolveIssueMergeHold(leafState.merge_hold) === 'no'
        ].every(Boolean)
      )
    ].every(Boolean),
    'expected createSeriesState to persist and resolve strict posture defaults for every leaf'
  );
  writeSeriesLeafPosture(fixture.root, 'new-series', 'alpha', { inspector_2: 'implementer', merge_hold: 'yes' });
  const afterAlpha = parseSeriesState(fs.readFileSync(newSeriesStatePath, 'utf8'), 'issues/open/new-series/state.yaml');
  assert(
    [
      afterAlpha.leaves.alpha.inspector_2 === 'implementer',
      afterAlpha.leaves.alpha.merge_hold === 'yes',
      afterAlpha.leaves.beta.inspector_2 === 'judge',
      afterAlpha.leaves.beta.merge_hold === 'no',
      afterAlpha.leaves.alpha.created === fixture.created,
      afterAlpha.leaves.beta.created === fixture.created
    ].every(Boolean),
    'expected a series leaf posture writer to preserve an untouched sibling'
  );
  writeSeriesLeafPosture(fixture.root, 'new-series', 'beta', { inspector_2: 'judge', merge_hold: 'no' });
  const updatedSeries = parseSeriesState(
    fs.readFileSync(newSeriesStatePath, 'utf8'),
    'issues/open/new-series/state.yaml'
  );
  assert(
    [
      updatedSeries.leaves.alpha.inspector_2 === 'implementer',
      updatedSeries.leaves.alpha.merge_hold === 'yes',
      updatedSeries.leaves.beta.inspector_2 === 'judge',
      updatedSeries.leaves.beta.merge_hold === 'no',
      updatedSeries.leaves.alpha.phase === 'P-draft',
      updatedSeries.leaves.beta.phase === 'P-draft'
    ].every(Boolean),
    'expected independent series leaf posture updates to round-trip without sibling drift'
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
  runSeededSeriesCreationSelfTests(fixture);
}

function runSeededSeriesCreationSelfTests(fixture: FixtureRepo): void {
  writeSeriesLeafScaffold(fixture.root, 'seeded-series', [{ order: '01', leaf: 'alpha' }]);
  createSeriesState(fixture.root, 'seeded-series', ['alpha'], fixture.created, 'issues/open/seeded-series.md');
  assertLeafOpeningRunStatus(fixture.root, 'seeded-series', '01', 'alpha');
  const createdSeededSeries = parseSeriesState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'seeded-series', 'state.yaml'), 'utf8'),
    'issues/open/seeded-series/state.yaml'
  );
  const seededSeriesStatePath = path.join(fixture.root, 'issues', 'open', 'seeded-series', 'state.yaml');
  const seededSeriesYaml = loadYamlMap(fs.readFileSync(seededSeriesStatePath, 'utf8'), 'seeded-series/state.yaml');
  const seededSeriesLeaves = asMap(seededSeriesYaml.leaves, 'seeded-series.leaves');
  const seededAlpha = asMap(seededSeriesLeaves.alpha, 'seeded-series.leaves.alpha');
  assert(
    [
      createdSeededSeries.seed_path === 'issues/open/seeded-series.md',
      seededAlpha.inspector_2 === 'judge',
      seededAlpha.merge_hold === 'no',
      createdSeededSeries.leaves.alpha.inspector_2 === 'judge',
      createdSeededSeries.leaves.alpha.merge_hold === 'no'
    ].every(Boolean),
    'expected createSeriesState to keep strict defaults with a seed path'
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
        stateFilePath: 'issues/open/resolver-standalone/state.yaml',
        inspector_2: 'judge'
      }),
    'expected resolve CLI to emit the issue phase read JSON'
  );
}

export function runSelfTest(): void {
  runArtifactRegistrySelfTests();
  runTokenLedgerSelfTests();
  runArtifactBudgetSelfTests();
  runDecisionTableSelfTests();
  runAlignmentSelfTests();
  runPrecedentBookSelfTests();
  runDecisionsMergeSelfTests();
  runRiskClaimsSelfTests();
  runCheckOverlapSelfTests();
  runExecutionPacketSelfTests();
  runContextPacketSelfTests();
  runContextPacketScaleSelfTests();
  runVerificationIntegrationSelfTests();
  runGroundingManifestSelfTests();
  runPayloadMirrorSelfTests();
  runModelRoleSelfTests();
  runContinuitySelfTests();
  runPacketWorktreeSelfTests();
  const createFixture = createFixtureRepoFactory();
  runParsingSelfTests();
  runStateSelfTests();
  runIssueMasterSettingsSelfTests();
  runRunStatusSelfTests(createFixture);
  runUnifiedLaneSelfTests(createFixture());
  runCreationGateSelfTests(createFixture);
  const fixture = runFixtureLifecycleSelfTests(createFixture);
  runApprovalSelfTests(createFixture);
  runAuditAndTransitionSelfTests(createFixture);
  runRunStatusCheckpointSelfTests(createFixture);
  runResolverSelfTests(fixture, createFixture);
  runDecisionsMergeCliSelfTest(createFixture());
  console.log('issues lifecycle: self-test ok');
}
