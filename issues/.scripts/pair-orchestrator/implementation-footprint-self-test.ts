#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import {
  capabilityCluster,
  deriveDiffFootprint,
  derivePlanFootprint,
  footprintClusters,
  parseImplementationFootprint,
  planFootprintCandidates,
  renderImplementationFootprint
} from './implementation-footprint';
import {
  clearImplementationFootprint,
  implementationFootprintEntries,
  implementationFootprintPath,
  implementationFootprintTargetDirectory,
  listImplementationFootprints,
  observeFootprintPaths,
  readImplementationFootprint,
  reconcileImplementationFootprints,
  releaseImplementationFootprint,
  revokeImplementationFootprint,
  writeImplementationFootprint
} from './implementation-footprint-store';
import { authorizationLedgerPath } from './authorization-scope';
import type { RunStatusRecords } from '../lifecycle';
import { parseIssuesConfig } from '../lifecycle';
import { detectMergeWriteCollisions } from './merge-collision';
import { footprintDerivable } from './pair-iteration-footprint';
import type { ArtifactState } from './reducer-model';
import { parseArtifactState } from './reducer-model';
import { completeArtifactSources, statusFixture } from './self-test-fixtures';
import { assert, assertThrows } from './test-harness';
import { footprintFixture, runImplementationFootprintWipSelfTests } from './implementation-footprint-wip-self-test';
import { renderWipBoard } from './wip-board';
import { footprintOverrideActive, footprintOwnsClusters } from './wip-policy';

// The three live implementation plans carry their target surfaces under three different headings in
// three different row grammars, so the derivation is exercised against all three shapes rather than
// against one canonical one.
const TABLE_PLAN = [
  '# Plan',
  '',
  '## Concrete Target Surfaces',
  '',
  '| Surface | Intended change |',
  '| --- | --- |',
  '| `issues/.scripts/pair-orchestrator/session-lock.ts` | Owner persistence |',
  '| `issues/.scripts/pair-orchestrator/node-effects.ts` and snapshot contracts | Enumeration effect |',
  '',
  '## Non-Goals',
  '',
  '- Changing `issues/.scripts/merge-drain/merge-policy.ts`.',
  ''
].join('\n');

const BULLET_PLAN = [
  '# Plan',
  '',
  '## Concrete Target Surfaces',
  '',
  'Pair-orchestrator production surfaces:',
  '',
  '- issues/.scripts/pair-orchestrator/dispatch.ts',
  '- issues/.scripts/pair-orchestrator/session-lock.ts',
  ''
].join('\n');

const SCOPE_PLAN = [
  '# Plan',
  '',
  '## Scope',
  '',
  '### Production surfaces',
  '',
  '- `issues/.scripts/lifecycle/run-status-store.ts` - the store write.',
  '',
  '### Preservation-only surfaces',
  '',
  '- `issues/.scripts/pair-orchestrator/session-lock.ts` - unchanged.',
  ''
].join('\n');

const REPOSITORY: ReadonlySet<string> = new Set([
  'issues/.scripts/pair-orchestrator/session-lock.ts',
  'issues/.scripts/pair-orchestrator/node-effects.ts',
  'issues/.scripts/pair-orchestrator/dispatch.ts',
  'issues/.scripts/lifecycle/run-status-store.ts',
  'issues/.scripts/merge-drain/merge-policy.ts'
]);

function derive(planMarkdown: string): ReturnType<typeof derivePlanFootprint> {
  return derivePlanFootprint({
    candidates: planFootprintCandidates(planMarkdown),
    pathExists: (repoPath) => REPOSITORY.has(repoPath)
  });
}

function runDerivationSelfTests(): void {
  const table = derive(TABLE_PLAN);
  assert(
    table.paths.includes('issues/.scripts/pair-orchestrator/session-lock.ts') &&
      table.paths.includes('issues/.scripts/pair-orchestrator/node-effects.ts'),
    'expected both table-cell surfaces, including the row that names a surface beside prose'
  );
  assert(
    table.paths.every((repoPath) => REPOSITORY.has(repoPath)),
    'expected the footprint to name declared surfaces only, with nothing predicted beside them'
  );
  assert(
    table.separations.includes('issues/.scripts/merge-drain/merge-policy.ts'),
    'expected a non-goal surface to be recorded as a declared separation'
  );
  assert(
    !table.paths.includes('issues/.scripts/merge-drain/merge-policy.ts'),
    'expected a non-goal surface to stay out of the footprint'
  );
  assert(
    derive(BULLET_PLAN).paths.includes('issues/.scripts/pair-orchestrator/dispatch.ts'),
    'expected a bare unbackticked bullet path to be derived'
  );
  const scoped = derive(SCOPE_PLAN);
  assert(
    scoped.paths.includes('issues/.scripts/lifecycle/run-status-store.ts') &&
      !scoped.paths.includes('issues/.scripts/pair-orchestrator/session-lock.ts'),
    'expected a `### Production surfaces` sub-heading to inherit `## Scope` while its preservation sibling does not'
  );
  assert(
    scoped.separations.includes('issues/.scripts/pair-orchestrator/session-lock.ts'),
    'expected a preservation-only surface to be a declared separation'
  );
  assert(
    derive('# Plan\n\n## Scope\n\n- `issues/open/other/implementation/plan.md` - not a surface.\n').paths.length === 0,
    'expected per-issue working state to be excluded from every footprint'
  );
}

function runClusterSelfTests(): void {
  assert(
    capabilityCluster('issues/.scripts/pair-orchestrator/dispatch.ts') === 'pair-orchestrator',
    'expected a shipped module directory to name its own cluster'
  );
  assert(
    capabilityCluster('issues/.scripts/lifecycle/run-status-blocks/codec.ts') === 'lifecycle.run-status-blocks',
    'expected a nested declared directory to be its own finer cluster'
  );
  assert(capabilityCluster('README.md') === 'repository-root', 'expected a root file to cluster at the root');
  assert(
    footprintClusters(['docs/operations.md', 'docs/architecture.md']).length === 1,
    'expected clusters to be deduplicated'
  );
  assert(
    deriveDiffFootprint(['issues\\run\\lifecycle\\x.json', 'docs/operations.md', '']).length === 1,
    'expected the observed footprint to normalize separators and drop untracked run state'
  );
}

function runCodecSelfTests(): void {
  const footprint = footprintFixture({
    targetKey: 'issue:alpha',
    phase: 'C-fix',
    nextStep: 'repair.execute',
    paths: ['issues/.scripts/pair-orchestrator/dispatch.ts']
  });
  const rendered = renderImplementationFootprint(footprint);
  assert(
    renderImplementationFootprint(parseImplementationFootprint(rendered, 'footprint.json')) === rendered,
    'expected a parsed footprint to re-render byte-identically'
  );
  assertThrows(
    () => parseImplementationFootprint(rendered.replace('"pair-orchestrator"', '"lifecycle"'), 'footprint.json'),
    'do not match the clusters its own paths derive'
  );
  assertThrows(
    () => parseImplementationFootprint(rendered.replace('implementation-footprint/v1', 'x/v9'), 'footprint.json'),
    'expected implementation-footprint/v1'
  );
  const legacyPayload = renderImplementationFootprint({
    ...footprint,
    paths: [
      'issues/.scripts/pair-orchestrator/dispatch.ts',
      'skills/init-issues/payload/issues/.scripts/pair-orchestrator/dispatch.ts'
    ],
    clusters: ['pair-orchestrator']
  });
  const parsedLegacy = parseImplementationFootprint(legacyPayload, 'legacy-footprint.json');
  assert(
    renderImplementationFootprint(parsedLegacy) === legacyPayload,
    'expected a v1 footprint written with payload-mirror clustering to parse and re-render byte-identically'
  );
}

function runStoreSelfTests(root: string): void {
  const controlRoot = path.join(root, 'control');
  fs.mkdirSync(controlRoot, { recursive: true });
  const footprint = footprintFixture({
    targetKey: 'series:opt:leaf',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/lifecycle/run-status-store.ts']
  });
  const first = writeImplementationFootprint({ controlRoot, footprint });
  assert(first.outcome === 'recorded', 'expected the first write to record');
  const second = writeImplementationFootprint({
    controlRoot,
    footprint: { ...footprint, recordedAt: '2026-08-11T00:00:00.000Z' }
  });
  assert(second.outcome === 'unchanged', 'expected an unchanged derivation to keep the moment it was first taken');
  assert(
    readImplementationFootprint({ controlRoot, targetKey: footprint.targetKey })?.recordedAt === footprint.recordedAt,
    'expected the stored timestamp to survive an unchanged re-derivation'
  );
  assert(
    implementationFootprintPath(controlRoot, 'series:opt:leaf').includes(encodeURIComponent('series:opt:leaf')),
    'expected the target key to be percent-encoded into one path component'
  );
  const released = releaseImplementationFootprint({
    controlRoot,
    targetKey: footprint.targetKey,
    scope: 'standing',
    now: '2026-08-12T00:00:00.000Z'
  });
  assert(released.outcome === 'released', 'expected the operator release to be recorded');
  const carried = writeImplementationFootprint({
    controlRoot,
    footprint: { ...footprint, paths: ['docs/operations.md'], clusters: ['docs'] }
  });
  assert(carried.footprint.released === 'operator-override', 'expected a later refresh to carry the release forward');
  assert(listImplementationFootprints(controlRoot).length === 1, 'expected exactly one stored footprint');
  assert(
    implementationFootprintEntries(implementationFootprintTargetDirectory(controlRoot, footprint.targetKey)).length ===
      1,
    'expected the reap probe to report the record without parsing it'
  );
  const cleared = clearImplementationFootprint({ controlRoot, targetKey: footprint.targetKey });
  assert(cleared.outcome === 'cleared' && cleared.removed.length === 1, 'expected the target directory to be cleared');
  assert(
    clearImplementationFootprint({ controlRoot, targetKey: footprint.targetKey }).outcome === 'absent',
    'expected a second clear to report absent'
  );
}

function runReconciliationSelfTests(root: string): void {
  const controlRoot = path.join(root, 'reconciliation');
  const config = parseIssuesConfig(
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'fixture-config.yaml'
  );
  const issue = footprintFixture({
    targetKey: 'issue:live',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['docs/operations.md']
  });
  const series = footprintFixture({
    targetKey: 'series:options:leaf',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['docs/architecture.md']
  });
  fs.mkdirSync(path.join(controlRoot, 'issues', 'open', 'live'), { recursive: true });
  fs.mkdirSync(path.join(controlRoot, 'issues', 'open', 'options'), { recursive: true });
  fs.writeFileSync(path.join(controlRoot, 'issues', 'open', 'live', 'state.yaml'), 'phase: I-ready\n');
  fs.writeFileSync(path.join(controlRoot, 'issues', 'open', 'options', 'state.yaml'), 'phase: I-ready\n');
  writeImplementationFootprint({ controlRoot, footprint: issue });
  writeImplementationFootprint({ controlRoot, footprint: series });
  assert(reconcileImplementationFootprints({ controlRoot, config }).length === 0, 'expected live states to retain');

  fs.rmSync(path.join(controlRoot, 'issues', 'open', 'options', 'state.yaml'));
  const seriesSweep = reconcileImplementationFootprints({ controlRoot, config });
  assert(
    seriesSweep.length === 1 && seriesSweep[0].targetKey === series.targetKey,
    'expected shared series state absence to retire its leaf footprint'
  );
  fs.rmSync(path.join(controlRoot, 'issues', 'open', 'live', 'state.yaml'));
  const issueSweep = reconcileImplementationFootprints({ controlRoot, config });
  assert(
    issueSweep.length === 1 && issueSweep[0].targetKey === issue.targetKey,
    'expected standalone state absence to retire its footprint'
  );
  assert(
    reconcileImplementationFootprints({ controlRoot, config }).length === 0 &&
      renderWipBoard(listImplementationFootprints(controlRoot)).length === 0,
    'expected a second sweep to be a no-op and the retired rows to leave the board'
  );

  const directory = path.dirname(implementationFootprintTargetDirectory(controlRoot, issue.targetKey));
  fs.mkdirSync(path.join(directory, '%E0%A4%A'), { recursive: true });
  assertThrows(
    () => reconcileImplementationFootprints({ controlRoot, config }),
    'Cannot decode implementation footprint directory'
  );
  fs.rmSync(path.join(directory, '%E0%A4%A'), { recursive: true });
  fs.mkdirSync(path.join(directory, 'malformed'), { recursive: true });
  assertThrows(
    () => reconcileImplementationFootprints({ controlRoot, config }),
    'Cannot reconcile implementation footprint directory'
  );
  fs.rmSync(path.join(directory, 'malformed'), { recursive: true });

  const blocked = footprintFixture({
    targetKey: 'issue:blocked\u0000',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['docs/operations.md']
  });
  writeImplementationFootprint({ controlRoot, footprint: blocked });
  assertThrows(
    () => reconcileImplementationFootprints({ controlRoot, config }),
    'Cannot stat implementation footprint lifecycle state'
  );
}

// The prediction gate must open for either synthesis lane: the split lane records
// `implementation.synthesize`, the unified lane records only `unified.synthesize`, and both write
// the same `implementation/plan.md` the prediction derives from.
function runFootprintDerivableSelfTests(): void {
  const artifactsFor = (records: RunStatusRecords): ArtifactState =>
    parseArtifactState(completeArtifactSources(), statusFixture('implementation.execute', undefined, records));
  assert(
    footprintDerivable(
      artifactsFor({
        'unified.position.a': 'complete',
        'unified.position.b': 'complete',
        'unified.rebuttal.a': 'complete',
        'unified.rebuttal.b': 'complete',
        'unified.escalation.classify': 'not-required',
        'unified.synthesize': 'complete'
      })
    ),
    'expected a unified-lane record set to make the footprint derivable'
  );
  assert(
    footprintDerivable(artifactsFor({ 'implementation.synthesize': 'complete' })),
    'expected a split-lane implementation synthesis to keep the footprint derivable'
  );
  assert(
    !footprintDerivable(artifactsFor({ 'planning.position.a': 'complete', 'planning.position.b': 'complete' })),
    'expected an unsynthesized issue to hold no derivable footprint'
  );
}

// Incident 3's shape: a foreign lane leaves registry rows uncommitted in the shared checkout, and
// the merge candidate's write set names the same file. The intersection answers before the merger
// runs, and names who left it.
function runMergeCollisionSelfTests(): void {
  const candidate = footprintFixture({
    targetKey: 'issue:packet-lane-turn-overhead',
    phase: 'D-merge',
    nextStep: 'merge.execute',
    paths: ['docs/reference-index.md', 'issues/.scripts/pair-orchestrator/dispatch.ts']
  });
  const foreign = footprintFixture({
    targetKey: 'issue:question-blocked-pane-visibility',
    phase: 'C-ready',
    nextStep: 'check.review',
    paths: ['docs/reference-index.md']
  });
  const overlap = detectMergeWriteCollisions({
    candidateTargetKey: candidate.targetKey,
    candidatePaths: candidate.paths,
    uncommittedPaths: ['docs\\reference-index.md', 'issues/precedents.md'],
    footprints: [candidate, foreign]
  });
  assert(
    overlap.outcome === 'overlap' && overlap.collisions.length === 1,
    `expected one overlap against the candidate write set, got ${JSON.stringify(overlap)}`
  );
  assert(
    overlap.collisions[0].path === 'docs/reference-index.md' &&
      overlap.collisions[0].owningTarget === foreign.targetKey,
    'expected the overlapping path to be named and attributed to the owning issue'
  );
  const unattributed = detectMergeWriteCollisions({
    candidateTargetKey: candidate.targetKey,
    candidatePaths: candidate.paths,
    uncommittedPaths: ['docs/reference-index.md'],
    footprints: [candidate]
  });
  assert(
    unattributed.outcome === 'overlap' && unattributed.collisions[0].owningTarget === undefined,
    'expected an unattributable overlap to still stop the merge'
  );
  const clear = detectMergeWriteCollisions({
    candidateTargetKey: candidate.targetKey,
    candidatePaths: candidate.paths,
    uncommittedPaths: ['issues/precedents.md'],
    footprints: [candidate, foreign]
  });
  assert(clear.outcome === 'clear' && clear.collisions.length === 0, 'expected disjoint dirt to be left alone');
  const ownDirt = detectMergeWriteCollisions({
    candidateTargetKey: candidate.targetKey,
    candidatePaths: candidate.paths,
    uncommittedPaths: ['issues/.scripts/pair-orchestrator/dispatch.ts'],
    footprints: [candidate]
  });
  assert(
    ownDirt.outcome === 'overlap' && ownDirt.collisions[0].owningTarget === undefined,
    'expected the candidate not to be attributed as the owner of its own overlap'
  );
}

function overrideScopeFixture(
  root: string,
  name: string
): { controlRoot: string; footprint: ReturnType<typeof footprintFixture> } {
  const controlRoot = path.join(root, name);
  fs.mkdirSync(controlRoot, { recursive: true });
  const footprint = footprintFixture({
    targetKey: `issue:${name}`,
    phase: 'C-fix',
    nextStep: 'repair.execute',
    paths: ['issues/.scripts/lifecycle/run-status-store.ts']
  });
  writeImplementationFootprint({ controlRoot, footprint });
  return { controlRoot, footprint };
}

function authorizationLedger(controlRoot: string): string {
  return fs.readFileSync(authorizationLedgerPath(controlRoot), 'utf8');
}

function runOnceOverrideScopeSelfTest(root: string): void {
  const { controlRoot, footprint } = overrideScopeFixture(root, 'once-override');
  const once = releaseImplementationFootprint({
    controlRoot,
    targetKey: footprint.targetKey,
    scope: 'once',
    now: '2026-08-19T00:00:00.000Z'
  });
  assert(
    once.outcome === 'released' && once.footprint.releaseScope === 'once',
    'expected the granted scope to be recorded on the footprint'
  );
  assert(
    once.outcome === 'released' && !footprintOwnsClusters(once.footprint),
    'expected an unspent once override to hold nothing'
  );
  const refreshed = writeImplementationFootprint({
    controlRoot,
    footprint: { ...footprint, recordedAt: '2026-08-19T01:00:00.000Z' }
  });
  assert(
    refreshed.footprint.released === undefined && footprintOwnsClusters(refreshed.footprint),
    'expected a once override to be spent by the refresh that restates the write set'
  );
  assert(
    authorizationLedger(controlRoot).includes('"event":"consumed"'),
    'expected the footprint refresh to record which once grant it consumed'
  );
}

function runPhaseOverrideScopeSelfTest(root: string): void {
  const { controlRoot, footprint } = overrideScopeFixture(root, 'phase-override');
  const phased = releaseImplementationFootprint({
    controlRoot,
    targetKey: footprint.targetKey,
    scope: 'phase',
    now: '2026-08-19T02:00:00.000Z'
  });
  assert(
    phased.outcome === 'released' &&
      phased.footprint.releasePhase === 'C-fix' &&
      !footprintOwnsClusters(phased.footprint),
    'expected a phase override to record its phase and hold inside it'
  );
  assert(
    phased.outcome === 'released' &&
      footprintOwnsClusters({ ...phased.footprint, phase: 'C-ready' }) &&
      !footprintOverrideActive({ ...phased.footprint, phase: 'C-ready' }),
    'expected a phase override to expire when the footprint leaves the phase it was granted against'
  );
  const afterPhase = writeImplementationFootprint({
    controlRoot,
    footprint: { ...footprint, phase: 'C-ready', recordedAt: '2026-08-19T03:00:00.000Z' }
  });
  assert(
    afterPhase.footprint.released === undefined && footprintOwnsClusters(afterPhase.footprint),
    'expected the expired phase override to be removed from the stored footprint'
  );
  assert(authorizationLedger(controlRoot).includes('"event":"expired"'), 'expected a recorded phase expiry');
}

function runStandingOverrideScopeSelfTest(root: string): void {
  const { controlRoot, footprint } = overrideScopeFixture(root, 'standing-override');
  const standing = releaseImplementationFootprint({
    controlRoot,
    targetKey: footprint.targetKey,
    scope: 'standing',
    now: '2026-08-19T04:00:00.000Z'
  });
  assert(standing.outcome === 'released', 'expected a standing override to be granted');
  const revoked = revokeImplementationFootprint({
    controlRoot,
    targetKey: footprint.targetKey,
    now: '2026-08-19T05:00:00.000Z'
  });
  assert(
    revoked.outcome === 'revoked' && footprintOwnsClusters(revoked.footprint),
    'expected a standing override to hold until the revoke verb removes it'
  );
  assert(
    authorizationLedger(controlRoot).includes('"event":"revoked"'),
    'expected the revoke verb to record the standing override revocation'
  );
}

// The override's three scopes at the two points that read them: whether a refresh carries the
// override forward, and whether the WIP guard still honours it.
function runOverrideScopeSelfTests(root: string): void {
  runOnceOverrideScopeSelfTest(root);
  runPhaseOverrideScopeSelfTest(root);
  runStandingOverrideScopeSelfTest(root);
  const { footprint } = overrideScopeFixture(root, 'legacy-override');
  assert(
    !footprintOwnsClusters({ ...footprint, released: 'operator-override' }),
    'expected an override recorded before the scope vocabulary to keep holding as a standing grant'
  );
}

function runFixtureGit(cwd: string, args: readonly string[]): void {
  const result = Bun.spawnSync({
    cmd: [
      'git',
      '-c',
      'user.email=fixture@example.com',
      '-c',
      'user.name=Fixture',
      '-c',
      'commit.gpgsign=false',
      ...args
    ],
    cwd,
    windowsHide: true
  });
  assert(result.exitCode === 0, `expected git ${args.join(' ')} to succeed, got ${String(result.stderr)}`);
}

// Every other footprint case in this suite hands `paths` in by hand and never touches git, so the
// one reader that decides whether two lanes collide had no test at all — and it was wrong. The write
// set came from a HEAD-relative diff, which names only what is still UNCOMMITTED, so a lane that
// committed its work dropped those files out of its own footprint and stopped contesting them while
// still owning every one of them at merge. Two live lanes reached committed, conflicting edits of
// `issue-master/session-registry-model.ts` that way with neither queued behind the other.
function runObservedFootprintPathsSelfTests(root: string): void {
  const controlRoot = path.join(root, 'observed-paths');
  const worktreePath = path.join(root, 'observed-paths-lane');
  fs.mkdirSync(controlRoot, { recursive: true });
  runFixtureGit(controlRoot, ['init']);
  fs.writeFileSync(path.join(controlRoot, 'base.txt'), 'base\n', 'utf8');
  runFixtureGit(controlRoot, ['add', '--all']);
  runFixtureGit(controlRoot, ['commit', '-m', 'base']);
  runFixtureGit(controlRoot, ['worktree', 'add', '-b', 'lane', worktreePath, 'HEAD']);
  // The half the HEAD-relative reader dropped: work this lane has already committed to its branch.
  fs.mkdirSync(path.join(worktreePath, 'issues', '.scripts'), { recursive: true });
  fs.writeFileSync(path.join(worktreePath, 'issues', '.scripts', 'committed.ts'), 'export const a = 1;\n', 'utf8');
  runFixtureGit(worktreePath, ['add', '--all']);
  runFixtureGit(worktreePath, ['commit', '-m', 'lane work']);
  // The two halves it kept: a tracked file edited without committing, and an untracked new file.
  fs.writeFileSync(path.join(worktreePath, 'base.txt'), 'edited\n', 'utf8');
  fs.writeFileSync(path.join(worktreePath, 'issues', '.scripts', 'untracked.ts'), 'export const b = 2;\n', 'utf8');
  // Driver-written run state is not lane work, and the untracked file above is the proof this
  // fixture would have reported it: both are untracked, only one belongs in a write set.
  fs.mkdirSync(path.join(worktreePath, 'issues', 'run'), { recursive: true });
  fs.writeFileSync(path.join(worktreePath, 'issues', 'run', 'journal.jsonl'), '{}\n', 'utf8');
  const observed = observeFootprintPaths({ controlRoot, worktreePath });
  assert(
    !observed.includes('issues/run/journal.jsonl'),
    `expected driver-written run state to stay out of the write set, got ${observed.join('|')}`
  );
  assert(
    JSON.stringify(observed) ===
      JSON.stringify(['base.txt', 'issues/.scripts/committed.ts', 'issues/.scripts/untracked.ts']),
    `expected the write set to name committed, modified and untracked lane work alike, got ${observed.join('|')}`
  );
}

export function runImplementationFootprintSelfTests(root: string): void {
  runMergeCollisionSelfTests();
  runOverrideScopeSelfTests(root);
  runFootprintDerivableSelfTests();
  runDerivationSelfTests();
  runClusterSelfTests();
  runCodecSelfTests();
  runStoreSelfTests(root);
  runObservedFootprintPathsSelfTests(root);
  runReconciliationSelfTests(root);
  runImplementationFootprintWipSelfTests();
}
