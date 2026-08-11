#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ImplementationFootprint } from './implementation-footprint';
import {
  capabilityCluster,
  deriveDiffFootprint,
  derivePlanFootprint,
  footprintClusters,
  implementationFootprint,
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
  readImplementationFootprint,
  releaseImplementationFootprint,
  writeImplementationFootprint
} from './implementation-footprint-store';
import { assert, assertThrows } from './test-harness';
import { decideWipQueue, footprintOwnsClusters, renderWipQueueNarration } from './wip-policy';
import { renderWipBoard } from './wip-board';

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
  'issues/.scripts/merge-drain/merge-policy.ts',
  'skills/init-issues/payload/issues/.scripts/pair-orchestrator/session-lock.ts'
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
    table.paths.includes('skills/init-issues/payload/issues/.scripts/pair-orchestrator/session-lock.ts') &&
      !table.paths.includes('skills/init-issues/payload/issues/.scripts/pair-orchestrator/node-effects.ts'),
    'expected the predicted payload mirror only where the mirror actually exists'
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
  assert(
    capabilityCluster('skills/init-issues/payload/issues/.scripts/pair-orchestrator/dispatch.ts') ===
      'pair-orchestrator',
    'expected a generated payload mirror to cluster with the source it mirrors'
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

function footprintFixture(request: {
  targetKey: string;
  phase: ImplementationFootprint['phase'];
  nextStep: ImplementationFootprint['nextStep'];
  paths: readonly string[];
  separations?: readonly string[];
}): ImplementationFootprint {
  return implementationFootprint({
    targetKey: request.targetKey,
    origin: 'plan',
    planFingerprint: 'abcd1234',
    phase: request.phase,
    nextStep: request.nextStep,
    paths: request.paths,
    separations: request.separations ?? [],
    recordedAt: '2026-08-10T00:00:00.000Z'
  });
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

const OWNER = footprintFixture({
  targetKey: 'issue:alpha',
  phase: 'C-fix',
  nextStep: 'repair.execute',
  paths: ['issues/.scripts/pair-orchestrator/dispatch.ts', 'issues/.scripts/pair-orchestrator/session-lock.ts']
});

function runWipPolicySelfTests(): void {
  const overlapping = footprintFixture({
    targetKey: 'issue:beta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/pair-orchestrator/dispatch.ts']
  });
  const queued = decideWipQueue({ semanticKey: 'implementation_execute', self: overlapping, others: [OWNER] });
  assert(queued.kind === 'queue' && queued.owner === 'issue:alpha', 'expected an overlapping execute to queue');
  assert(
    queued.kind === 'queue' &&
      renderWipQueueNarration('implementation_execute', queued) ===
        'implementation queued: shared pair-orchestrator footprint is active in issue:alpha',
    'expected the narration the plan states'
  );
  assert(
    decideWipQueue({ semanticKey: 'repair_execute', self: overlapping, others: [OWNER] }).kind === 'queue' &&
      decideWipQueue({ semanticKey: 'check_review', self: overlapping, others: [OWNER] }).kind === 'queue',
    'expected repair and final review to queue on the same overlap'
  );
  (['planning_position', 'implementation_position', 'implementation_synthesize', 'fidelity_audit'] as const).forEach(
    (semanticKey) =>
      assert(
        decideWipQueue({ semanticKey, self: overlapping, others: [OWNER] }).kind === 'proceed',
        `expected ${semanticKey} to stay parallel through an overlapping footprint`
      )
  );
  const disjoint = footprintFixture({
    targetKey: 'issue:gamma',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/merge-drain/merge-policy.ts']
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: disjoint, others: [OWNER] }).kind === 'proceed',
    'expected a disjoint cluster to proceed'
  );
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: OWNER, others: [OWNER] }).kind === 'proceed',
    'expected a footprint never to queue behind itself'
  );
}

function runSeparationAndReleaseSelfTests(): void {
  const sameCluster = footprintFixture({
    targetKey: 'issue:delta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/pair-orchestrator/narration.ts'],
    separations: OWNER.paths
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: sameCluster, others: [OWNER] }).kind === 'proceed',
    'expected a plan that names every held surface as out of scope to prove separation'
  );
  const partial = footprintFixture({
    targetKey: 'issue:epsilon',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/pair-orchestrator/narration.ts'],
    separations: [OWNER.paths[0]]
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: partial, others: [OWNER] }).kind === 'queue',
    'expected a partial separation claim to queue'
  );
  const contested = footprintFixture({
    targetKey: 'issue:zeta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: OWNER.paths,
    separations: OWNER.paths
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: contested, others: [OWNER] }).kind === 'queue',
    'expected a shared file never to be separable by a declaration'
  );
  const waiting = footprintFixture({
    targetKey: 'issue:beta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: OWNER.paths
  });
  (
    [
      { ...OWNER, phase: 'D-merge' as const },
      { ...OWNER, phase: 'P-draft' as const },
      { ...OWNER, nextStep: 'park.hold' as const },
      { ...OWNER, released: 'operator-override' as const }
    ] as const
  ).forEach((owner) => {
    assert(!footprintOwnsClusters(owner), `expected ${owner.phase}/${owner.nextStep} to hold no cluster`);
    assert(
      decideWipQueue({ semanticKey: 'implementation_execute', self: waiting, others: [owner] }).kind === 'proceed',
      'expected a released owner to unblock the queue'
    );
  });
  assert(footprintOwnsClusters(OWNER), 'expected an executing target to own its clusters');
}

// The guard locks what a footprint names and nothing else: an empty footprint blocks nobody, and no
// cluster stands for the repository.
function runNoRepositoryLockSelfTest(): void {
  const empty = footprintFixture({
    targetKey: 'issue:eta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: []
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: empty, others: [OWNER] }).kind === 'proceed',
    'expected a target with no footprint to proceed'
  );
  const wide = footprintFixture({
    targetKey: 'issue:theta',
    phase: 'C-fix',
    nextStep: 'repair.execute',
    paths: ['docs/operations.md', 'README.md', 'issues/.scripts/lifecycle/run-status-store.ts']
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: empty, others: [wide] }).kind === 'proceed' &&
      wide.clusters.length === 3 &&
      !wide.clusters.includes(''),
    'expected a broad footprint to name only the clusters its own paths derive'
  );
}

// The board renders the same decision the driver makes, so it is asserted against the same fixtures.
// Two holders of one surface each report the other: neither may dispatch while the other holds, and
// whichever moves first is the one that waits. A parked target holds nothing, so it queues behind
// the holder and no row queues behind it.
function runWipBoardSelfTests(): void {
  const parked = footprintFixture({
    targetKey: 'issue:gamma',
    phase: 'I-ready',
    nextStep: 'park.hold',
    paths: ['issues/.scripts/pair-orchestrator/dispatch.ts']
  });
  const rows = renderWipBoard([parked, OWNER]);
  assert(
    rows.length === 2 && rows[0].targetKey === 'issue:alpha' && rows[1].targetKey === 'issue:gamma',
    'expected board rows ordered by target key'
  );
  assert(
    rows[0].owns && rows[0].queued.length === 0,
    'expected the sole holder to own its clusters and queue behind nobody'
  );
  assert(
    !rows[1].owns &&
      rows[1].queued.length === 3 &&
      rows[1].queued.every(
        (row) => row.owner === 'issue:alpha' && row.paths.includes('issues/.scripts/pair-orchestrator/dispatch.ts')
      ) &&
      rows[1].queued.map((row) => row.semanticKey).join(',') === 'implementation_execute,repair_execute,check_review',
    'expected the parked row to hold nothing and still name the holder on every guarded key'
  );
  const contending = renderWipBoard([
    OWNER,
    footprintFixture({
      targetKey: 'issue:beta',
      phase: 'I-ready',
      nextStep: 'implementation.execute',
      paths: ['issues/.scripts/pair-orchestrator/dispatch.ts']
    })
  ]);
  assert(
    contending.every((row) => row.owns && row.queued.length === 3) &&
      contending[0].queued[0].owner === 'issue:beta' &&
      contending[1].queued[0].owner === 'issue:alpha',
    'expected two holders of one surface to report each other rather than one of them silently winning'
  );
  assert(renderWipBoard([]).length === 0, 'expected an empty store to render no rows');
}

export function runImplementationFootprintSelfTests(root: string): void {
  runDerivationSelfTests();
  runClusterSelfTests();
  runCodecSelfTests();
  runStoreSelfTests(root);
  runWipPolicySelfTests();
  runWipBoardSelfTests();
  runSeparationAndReleaseSelfTests();
  runNoRepositoryLockSelfTest();
}
