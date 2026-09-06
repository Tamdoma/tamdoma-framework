#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { clonedFixtureRepo, writeFixtureFile } from '../self-test-support';
import { assertThrows } from './fixture-repository';
import {
  GROUNDING_MANIFEST_PROTOCOL,
  clearGroundingManifests,
  groundingManifestPath,
  groundingManifestPhases,
  groundingManifestReopens,
  groundingManifestTargetDirectory,
  parseGroundingManifest,
  readGroundingManifest,
  recordGroundingManifest,
  renderGroundingManifest
} from '../grounding-manifest';
import {
  GROUNDING_INDEX_ROOT_SCOPE,
  parseDocCodeTensions,
  parseGroundingAnchorRows,
  sliceGroundingIndex
} from '../grounding-scan';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function throws(operation: () => void, message: string): void {
  try {
    operation();
  } catch {
    return;
  }
  throw new Error(message);
}

const INDEXED_SCOPES: readonly string[] = ['docs/', 'issues/.scripts/', 'issues/.scripts/lifecycle/', 'skills/'];

// Deliberately column-padded the way a prettier-formatted index is, so the slicer's collapse is
// measured against the shape it actually meets.
const INDEX_FIXTURE = [
  '# Repository Reference Index',
  '',
  `## ${GROUNDING_INDEX_ROOT_SCOPE}`,
  '',
  '| Path                 | Responsibility        | Consult when      |',
  '| -------------------- | --------------------- | ----------------- |',
  '| `issues/config.yaml` | Configured lifecycle. | Resolving config. |',
  '',
  '## docs/',
  '',
  '| Path                   | Responsibility | Consult when |',
  '| ---------------------- | -------------- | ------------ |',
  '| `docs/architecture.md` | Vocabulary.    | Naming.      |',
  '',
  '## issues/.scripts/',
  '',
  '| Path                          | Responsibility | Consult when |',
  '| ----------------------------- | -------------- | ------------ |',
  '| `issues/.scripts/lifecycle.ts` | Lifecycle CLI. | Transitions. |',
  '| `issues/.scripts/verification.ts` | Verification ledger. | Verifying. |',
  '',
  '## issues/.scripts/lifecycle/',
  '',
  '| Path                                        | Responsibility  | Consult when |',
  '| ------------------------------------------- | --------------- | ------------ |',
  '| `issues/.scripts/lifecycle/grounding-scan.ts` | Index slicing. | Slicing.     |',
  '',
  '## skills/',
  '',
  '| Path                | Responsibility | Consult when |',
  '| ------------------- | -------------- | ------------ |',
  '| `skills/init-issues/` | Initialization. | Stamping.  |',
  ''
].join('\n');

const PLAN_FIXTURE = [
  '# Brief',
  '',
  '## Grounding Anchors',
  '',
  '- `docs/architecture.md` - vocabulary source',
  '- `issues/.scripts/lifecycle.ts` - transition authority',
  'not a row',
  '',
  '## Doc/Code Tensions',
  '',
  '- `docs/architecture.md` claims a verb the CLI does not carry.',
  '',
  '## Decision',
  '',
  'D1 do the thing.',
  ''
].join('\n');

function runScanSelfTests(): void {
  const anchors = parseGroundingAnchorRows(PLAN_FIXTURE);
  assert(
    JSON.stringify(anchors) ===
      JSON.stringify([
        { path: 'docs/architecture.md', locator: 'vocabulary source' },
        { path: 'issues/.scripts/lifecycle.ts', locator: 'transition authority' }
      ]),
    `unexpected anchor rows ${JSON.stringify(anchors)}`
  );
  assert(
    JSON.stringify(parseDocCodeTensions(PLAN_FIXTURE)) ===
      JSON.stringify(['- `docs/architecture.md` claims a verb the CLI does not carry.']),
    'expected the tension rows to be carried verbatim'
  );
  assert(parseGroundingAnchorRows('# Brief\n').length === 0, 'expected a plan without anchors to yield none');
  // Regression: an anchor row separating path from reason with an em dash was dropped, so a plan
  // whose rows all did that yielded a manifest that reported grounding while carrying no anchors.
  assertThrows(
    () => parseGroundingAnchorRows('## Grounding Anchors\n\n- issues/.scripts/lifecycle.ts — transition authority\n'),
    'Expected a grounding anchor row shaped'
  );
  assert(
    parseGroundingAnchorRows(
      '## Grounding Anchors\n\n- External method sources: *Software Engineering at Google* ch. 11-12\n'
    ).length === 0,
    'expected a prose row that names no path to stay ignored rather than refused'
  );
}

function runSliceSelfTests(): void {
  const unslicedWithoutPaths = sliceGroundingIndex({
    markdown: INDEX_FIXTURE,
    indexedScopes: INDEXED_SCOPES,
    touchedPaths: []
  });
  assert(
    unslicedWithoutPaths.sections.length === 0 && unslicedWithoutPaths.scopes.length === 0,
    'expected no observed path to leave the index unsliced'
  );

  const unsectioned = sliceGroundingIndex({
    markdown: '# Repository Reference Index\n\n| Path | Responsibility |\n| --- | --- |\n| `a` | b |\n',
    indexedScopes: INDEXED_SCOPES,
    touchedPaths: ['docs/architecture.md']
  });
  assert(unsectioned.sections.length === 0, 'expected an index without scope sections to be left whole');

  const sliced = sliceGroundingIndex({
    markdown: INDEX_FIXTURE,
    indexedScopes: INDEXED_SCOPES,
    touchedPaths: ['docs/architecture.md', 'issues/.scripts/lifecycle.ts']
  });
  assert(
    JSON.stringify(sliced.scopes) === JSON.stringify([GROUNDING_INDEX_ROOT_SCOPE, 'docs/', 'issues/.scripts/']),
    `unexpected selected scopes ${JSON.stringify(sliced.scopes)}`
  );
  const rendered = sliced.sections.map((section) => section.body).join('\n');
  assert(!rendered.includes('skills/init-issues/'), 'expected an untouched scope to be excluded');
  assert(rendered.includes('| `docs/architecture.md` | Vocabulary. | Naming. |'), `unexpected slice body ${rendered}`);
  assert(!rendered.includes('  '), 'expected the sliced rows to carry no column padding');
  assert(
    Buffer.byteLength(rendered, 'utf8') < Buffer.byteLength(INDEX_FIXTURE, 'utf8'),
    'expected a slice to be smaller than the whole index'
  );
  assert(
    !rendered.includes('grounding-scan.ts'),
    'expected a root file to select its own scope rather than a nested sub-scope'
  );
  // Row-level matching inside a selected scope: only the rows the observed paths name are carried.
  assert(
    !rendered.includes('`issues/.scripts/verification.ts`'),
    `expected an unmatched row inside a selected scope to be excluded, observed ${rendered}`
  );
  assert(
    rendered.includes('| Path | Responsibility | Consult when |'),
    'expected the table header to survive row filtering'
  );

  // A scope whose rows say nothing about the observed path carries no unrelated authority row.
  const unlisted = sliceGroundingIndex({
    markdown: INDEX_FIXTURE,
    indexedScopes: INDEXED_SCOPES,
    touchedPaths: ['issues/.scripts/brand-new-module.ts']
  });
  const renderedUnlisted = unlisted.sections.map((section) => section.body).join('\n');
  assert(
    !renderedUnlisted.includes('`issues/.scripts/lifecycle.ts`') &&
      !renderedUnlisted.includes('`issues/.scripts/verification.ts`'),
    `expected a scope with no matching row to carry no unrelated rows, observed ${renderedUnlisted}`
  );

  runNestedScopeSelfTests();
}

// Nested scopes resolve by longest prefix in both directions: a file under the finer scope selects
// only the finer section, and a file the finer scope does not claim selects only the coarser one.
function runNestedScopeSelfTests(): void {
  const nested = sliceGroundingIndex({
    markdown: INDEX_FIXTURE,
    indexedScopes: INDEXED_SCOPES,
    touchedPaths: ['issues/.scripts/lifecycle/grounding-scan.ts']
  });
  assert(
    JSON.stringify(nested.scopes) === JSON.stringify([GROUNDING_INDEX_ROOT_SCOPE, 'issues/.scripts/lifecycle/']),
    `unexpected nested scopes ${JSON.stringify(nested.scopes)}`
  );
  const renderedNested = nested.sections.map((section) => section.body).join('\n');
  assert(
    renderedNested.includes('| `issues/.scripts/lifecycle/grounding-scan.ts` | Index slicing. | Slicing. |'),
    `unexpected nested slice body ${renderedNested}`
  );
  assert(
    !renderedNested.includes('| `issues/.scripts/lifecycle.ts` |'),
    'expected the coarser scope section to be excluded when only a nested path is observed'
  );

  // The upgrade hazard for a repository stamped before the finer scopes existed: config names a
  // scope the index does not yet section, which must degrade to a whole read rather than a slice
  // that silently drops the unsectioned rows.
  const halfUpgraded = sliceGroundingIndex({
    markdown: INDEX_FIXTURE,
    indexedScopes: [...INDEXED_SCOPES, 'issues/.scripts/verification/'],
    touchedPaths: ['issues/.scripts/lifecycle/grounding-scan.ts']
  });
  assert(halfUpgraded.sections.length === 0, 'expected a scope without an index section to leave the index whole');

  const reversed = sliceGroundingIndex({
    markdown: INDEX_FIXTURE,
    indexedScopes: [...INDEXED_SCOPES].reverse(),
    touchedPaths: ['issues/.scripts/lifecycle/grounding-scan.ts']
  });
  assert(
    JSON.stringify(reversed.scopes) === JSON.stringify(nested.scopes),
    'expected scope selection to be independent of the configured scope order'
  );
}

const TARGET_KEY = 'issue:sample';

function manifestRequest(root: string): Parameters<typeof recordGroundingManifest>[0] {
  return {
    controlRoot: root,
    targetKey: TARGET_KEY,
    phaseFolder: 'planning',
    planRepoPath: 'issues/open/sample/planning/plan.md',
    now: () => '2026-08-09T00:00:00.000Z'
  };
}

function runRecordSelfTests(root: string): void {
  const configPath = path.join(root, 'issues', 'config.yaml');
  const configured = fs
    .readFileSync(configPath, 'utf8')
    .replace(
      '    - .claude/docs/project-overview.md',
      ['    - .claude/docs/project-overview.md', '    - issues/precedents.md'].join(String.fromCharCode(10))
    );
  writeFixtureFile(root, 'issues/config.yaml', configured);
  writeFixtureFile(
    root,
    'issues/precedents.md',
    ['# Precedent Book', '', '## Entries', ''].join(String.fromCharCode(10))
  );
  fs.rmSync(path.join(root, 'issues', 'precedents.md'));
  assert(
    !fs.existsSync(path.join(root, 'issues', 'precedents.md')),
    'expected the configured precedent fixture to be absent'
  );
  writeFixtureFile(root, 'issues/open/sample/planning/plan.md', PLAN_FIXTURE);
  writeFixtureFile(root, 'docs/architecture.md', 'vocabulary\n');
  const recorded = recordGroundingManifest(manifestRequest(root));
  assert(recorded.outcome === 'recorded', `expected a first record, observed ${recorded.outcome}`);
  assert(recorded.manifest.protocol === GROUNDING_MANIFEST_PROTOCOL, 'expected the manifest protocol');
  assert(recorded.manifest.anchors.length === 2, 'expected both plan anchors to be recorded');
  assert(
    recorded.manifest.anchors[0].hash.startsWith('sha256:'),
    'expected an existing anchor surface to carry a content hash'
  );
  assert(
    recorded.manifest.anchors[1].hash === 'absent',
    'expected an anchor whose surface is missing from the fixture to be recorded absent'
  );
  assert(recorded.manifest.tensions.length === 1, 'expected the plan tension row to be carried');
  const absentPrecedent = recorded.manifest.groundingDocs.find((source) => source.path === 'issues/precedents.md');
  assert(absentPrecedent?.hash === 'absent', 'expected an omitted configured precedent to be represented as absent');

  const rerun = recordGroundingManifest({ ...manifestRequest(root), now: () => '2027-01-01T00:00:00.000Z' });
  assert(rerun.outcome === 'unchanged', 'expected an unchanged source to keep the stored record');
  assert(rerun.manifest.recordedAt === '2026-08-09T00:00:00.000Z', 'expected the original moment to survive a re-run');

  writeFixtureFile(root, 'docs/architecture.md', 'vocabulary, revised\n');
  const refreshed = recordGroundingManifest({ ...manifestRequest(root), now: () => '2027-01-01T00:00:00.000Z' });
  assert(refreshed.outcome === 'recorded', 'expected a moved anchor to rewrite the manifest');
}

function runReadAndDriftSelfTests(root: string): void {
  const stored = readGroundingManifest({ controlRoot: root, targetKey: TARGET_KEY, phaseFolder: 'planning' });
  assert(stored !== undefined, 'expected the recorded manifest to read back');
  assert(
    renderGroundingManifest(parseGroundingManifest(renderGroundingManifest(stored), 'fixture')) ===
      renderGroundingManifest(stored),
    'expected the manifest codec to round trip byte-identically'
  );
  assert(groundingManifestReopens(undefined, stored.anchors).length === 0, 'expected no baseline to claim nothing');
  assert(groundingManifestReopens(stored, stored.anchors).length === 0, 'expected an unmoved baseline to reopen none');
  const moved = groundingManifestReopens(stored, [
    { path: stored.anchors[0].path, locator: stored.anchors[0].locator, hash: 'sha256:changed' },
    { path: 'docs/new-surface.md', locator: 'newly asserted', hash: 'sha256:new' }
  ]);
  assert(
    JSON.stringify(moved) === JSON.stringify([stored.anchors[0].path, 'docs/new-surface.md']),
    `expected moved and new anchors to be reopened, observed ${JSON.stringify(moved)}`
  );

  throws(
    () => parseGroundingManifest(JSON.stringify({ ...stored, extra: 'field' }), 'fixture'),
    'expected an unexpected manifest field to be refused'
  );
  throws(
    () => parseGroundingManifest(JSON.stringify({ ...stored, protocol: 'grounding-manifest/v2' }), 'fixture'),
    'expected an unknown manifest protocol to be refused'
  );
  throws(
    () => parseGroundingManifest(JSON.stringify({ ...stored, phaseFolder: 'review' }), 'fixture'),
    'expected an unknown phase folder to be refused'
  );
}

function runClearSelfTests(root: string): void {
  const directory = groundingManifestTargetDirectory(root, TARGET_KEY);
  assert(
    JSON.stringify(groundingManifestPhases(directory)) === JSON.stringify(['planning']),
    'expected the stored phase to be listed'
  );
  assert(
    fs.existsSync(groundingManifestPath({ controlRoot: root, targetKey: TARGET_KEY, phaseFolder: 'planning' })),
    'expected the manifest file to exist before the clear'
  );
  recordGroundingManifest({ ...manifestRequest(root), targetKey: 'issue:sibling' });
  const cleared = clearGroundingManifests({ controlRoot: root, targetKey: TARGET_KEY });
  assert(cleared.outcome === 'cleared', 'expected a stored manifest to clear');
  assert(JSON.stringify(cleared.removed) === JSON.stringify(['planning']), 'expected the cleared phase to be reported');
  assert(
    fs.existsSync(groundingManifestTargetDirectory(root, 'issue:sibling')),
    'expected a clear to leave a sibling target untouched'
  );
  assert(
    clearGroundingManifests({ controlRoot: root, targetKey: TARGET_KEY }).outcome === 'absent',
    'expected a second clear to report absent'
  );
}

export function runGroundingManifestSelfTests(): void {
  runScanSelfTests();
  runSliceSelfTests();
  const { root } = clonedFixtureRepo();
  try {
    runRecordSelfTests(root);
    runReadAndDriftSelfTests(root);
    runClearSelfTests(root);
  } finally {
    fs.rmSync(path.join(root), { recursive: true, force: true });
  }
}
