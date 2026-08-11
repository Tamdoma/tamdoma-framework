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
  readImplementationFootprint,
  releaseImplementationFootprint,
  writeImplementationFootprint
} from './implementation-footprint-store';
import type { RunStatusRecords } from '../lifecycle';
import { footprintDerivable } from './pair-iteration-footprint';
import type { ArtifactState } from './reducer-model';
import { parseArtifactState } from './reducer-model';
import { completeArtifactSources, statusFixture } from './self-test-fixtures';
import { assert, assertThrows } from './test-harness';
import { footprintFixture, runImplementationFootprintWipSelfTests } from './implementation-footprint-wip-self-test';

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

export function runImplementationFootprintSelfTests(root: string): void {
  runFootprintDerivableSelfTests();
  runDerivationSelfTests();
  runClusterSelfTests();
  runCodecSelfTests();
  runStoreSelfTests(root);
  runImplementationFootprintWipSelfTests();
}
