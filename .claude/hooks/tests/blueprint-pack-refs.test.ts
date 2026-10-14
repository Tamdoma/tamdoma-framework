/**
 * Blueprint Pack-Reference Resolution Test
 *
 * Doubles as the framework:verify check "every browser_packs entry in
 * every blueprint resolves to a registered pack":
 * - Unit-level: exercises the resolution logic against synthetic
 *   blueprints (unknown pack id rejected; kebab-case pattern enforced;
 *   known pack id accepted).
 * - Production-level: enumerates every blueprint via
 *   listAvailableBlueprints(), walks each phase's browser_packs, and
 *   fails with an actionable error (blueprint name, phase name, pack id)
 *   when any reference does not resolve.
 *
 * Pack-id pattern enforcement is delivered here (not in the blueprint
 * schema) because validate-yaml-frontmatter.ts does not recurse into
 * nested items:. This check is the load-bearing gate.
 */

import * as path from 'path';
import * as fs from 'fs';
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('blueprint-pack-refs-');
const tempRoot = project.root;
for (const subtree of [['workspaces'], ['browser-packs'], ['extensions'], ['schemas']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { listAvailableBlueprints } = require('../infrastructure/blueprint-resolution') as typeof import('../infrastructure/blueprint-resolution');
const { parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { getPack, invalidateCache, listPackDirectories, validatePack } = require('../infrastructure/pack-registry') as typeof import('../infrastructure/pack-registry');

const PACK_ID_PATTERN = /^[a-z][a-z0-9-]*$/;

interface PackRefError {
  blueprint: string;
  phase: string;
  pack_id: string;
  reason: 'bad_pattern' | 'not_registered' | 'parse_failed';
}

function collectPackRefErrors(): PackRefError[] {
  const errors: PackRefError[] = [];
  const blueprints = listAvailableBlueprints();

  for (const blueprint of blueprints) {
    // Use qualified_name (package/blueprint) so resolution doesn't depend
    // on which workspace is currently active.
    const phases = parseBlueprintPhases(blueprint.qualified_name);
    if (!phases) {
      errors.push({
        blueprint: blueprint.qualified_name,
        phase: '<parse>',
        pack_id: '<n/a>',
        reason: 'parse_failed',
      });
      continue;
    }
    for (const phase of phases) {
      if (!phase.browser_packs) continue;
      for (const packId of phase.browser_packs) {
        if (!PACK_ID_PATTERN.test(packId)) {
          errors.push({ blueprint: blueprint.qualified_name, phase: phase.name, pack_id: packId, reason: 'bad_pattern' });
          continue;
        }
        if (!getPack(packId)) {
          errors.push({ blueprint: blueprint.qualified_name, phase: phase.name, pack_id: packId, reason: 'not_registered' });
        }
      }
    }
  }

  return errors;
}

console.log('\nBlueprint Pack-Reference Resolution Tests');
console.log('='.repeat(50));

// ============================================================================
// Unit-level: resolution logic against synthetic blueprints
// ============================================================================

const SYNTHETIC_WORKSPACE = '__workspace-pack-refs-test__';
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_PACKAGE_DIR = path.join(tempRoot, '.claude', 'workspaces', SYNTHETIC_WORKSPACE);
const WORKSPACE_SPEC_DIR = path.join(tempRoot, '.spec', 'workspaces', SYNTHETIC_WORKSPACE);

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function writeFile(p: string, content: string): void {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content, 'utf8');
  resetWorkspaceCache();
}

function setupFixtureBlueprint(body: string): void {
  writeFile(ROOT_STATE_PATH, `---
workspace: ${SYNTHETIC_WORKSPACE}
---

# Root State
`);
  writeFile(
    path.join(WORKSPACE_PACKAGE_DIR, 'manifest.yaml'),
    `name: ${SYNTHETIC_WORKSPACE}
scope: named
default_artifact_root: ${SYNTHETIC_WORKSPACE}/
default_planning_root: .spec/workspaces/${SYNTHETIC_WORKSPACE}/
`
  );
  writeFile(path.join(WORKSPACE_PACKAGE_DIR, 'blueprints', 'fixture.md'), body);
}

function teardownFixtureBlueprint(): void {
  fs.rmSync(WORKSPACE_PACKAGE_DIR, { recursive: true, force: true });
  fs.rmSync(WORKSPACE_SPEC_DIR, { recursive: true, force: true });
  resetWorkspaceCache();
}

function cleanupFixture(): void {
  project.cleanup();
}

console.log('\nunit:');

const FIXTURE_QUALIFIED = `${SYNTHETIC_WORKSPACE}/fixture`;

test('unknown pack id is flagged', () => {
  setupFixtureBlueprint(`---
name: fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: inspect
    skill: test-audit-design-impeccable
    checkpoint: false
    browser_packs:
      - __definitely-not-registered-pack__
---

# Fixture
`);

  try {
    const errors = collectPackRefErrors();
    const hit = errors.find(
      e => e.blueprint === FIXTURE_QUALIFIED && e.phase === 'inspect' && e.pack_id === '__definitely-not-registered-pack__'
    );
    expect(hit !== undefined, `expected not_registered or bad_pattern error for synthetic id; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownFixtureBlueprint();
  }
});

test('bad-pattern pack id is flagged with bad_pattern reason', () => {
  setupFixtureBlueprint(`---
name: fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: inspect
    skill: test-audit-design-impeccable
    checkpoint: false
    browser_packs:
      - "Bad_Pack_ID"
---

# Fixture
`);

  try {
    const errors = collectPackRefErrors();
    const hit = errors.find(
      e => e.blueprint === FIXTURE_QUALIFIED && e.pack_id === 'Bad_Pack_ID' && e.reason === 'bad_pattern'
    );
    expect(hit !== undefined, `expected bad_pattern error; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownFixtureBlueprint();
  }
});

const FIXTURE_PACK_ID = 'fixture-blueprint-ref-pack';
const FIXTURE_PACK_DIR = path.join(tempRoot, '.claude', 'browser-packs', FIXTURE_PACK_ID);

function setupFixturePack(): void {
  fs.mkdirSync(FIXTURE_PACK_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(FIXTURE_PACK_DIR, 'pack.yaml'),
    `id: ${FIXTURE_PACK_ID}
version: "1.0.0"
description: Test-only fixture pack for blueprint-reference round-trip verification.
inputs: []
ops:
  - op: snapshot
outputs: []
`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(FIXTURE_PACK_DIR, 'pack.md'),
    `# Fixture Blueprint-Ref Pack\n\nTest-only fixture. Not a production pack.\n`,
    'utf8'
  );
  invalidateCache();
}

function teardownFixturePack(): void {
  fs.rmSync(FIXTURE_PACK_DIR, { recursive: true, force: true });
  invalidateCache();
}

test('positive: blueprint browser_packs reference to on-disk fixture pack resolves cleanly', () => {
  teardownFixturePack();
  setupFixturePack();
  setupFixtureBlueprint(`---
name: fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: inspect
    skill: test-audit-design-impeccable
    checkpoint: false
    browser_packs:
      - ${FIXTURE_PACK_ID}
---

# Fixture
`);

  try {
    const errors = collectPackRefErrors();
    const hits = errors.filter(e => e.blueprint === FIXTURE_QUALIFIED);
    expect(hits.length === 0, `expected zero errors for fixture blueprint referencing registered fixture pack; got: ${JSON.stringify(hits)}`).toBe(true);
  } finally {
    teardownFixtureBlueprint();
    teardownFixturePack();
  }
});

test('blueprint without browser_packs produces no errors for that blueprint', () => {
  setupFixtureBlueprint(`---
name: fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: init
    skill: manual
    checkpoint: false
    actor: system
---

# Fixture
`);

  try {
    const errors = collectPackRefErrors();
    const hits = errors.filter(e => e.blueprint === FIXTURE_QUALIFIED);
    expect(hits.length === 0, `expected no errors for this blueprint; got: ${JSON.stringify(hits)}`).toBe(true);
  } finally {
    teardownFixtureBlueprint();
  }
});

// ============================================================================
// Fixture round-trip: on-disk pack discovery + lookup + validation
// ============================================================================

const ROUND_TRIP_PACK_ID = 'fixture-round-trip-pack';
const ROUND_TRIP_PACK_DIR = path.join(tempRoot, '.claude', 'browser-packs', ROUND_TRIP_PACK_ID);
const ROUND_TRIP_PACK_YAML = `id: ${ROUND_TRIP_PACK_ID}
version: "1.0.0"
description: Test-only fixture pack for framework round-trip verification.
inputs:
  - name: target_url
    type: string
    required: true
    description: URL to navigate to before snapshotting.
ops:
  - op: navigate
    with:
      url: target_url
  - op: snapshot
outputs:
  - name: page_snapshot
    format: json
    description: Captured DOM snapshot from the target URL.
`;
const ROUND_TRIP_PACK_MD = `# Fixture Round-Trip Pack\n\nTest-only fixture used by framework verification. Not a production pack.\n`;

function setupRoundTripPack(): void {
  fs.mkdirSync(ROUND_TRIP_PACK_DIR, { recursive: true });
  fs.writeFileSync(path.join(ROUND_TRIP_PACK_DIR, 'pack.yaml'), ROUND_TRIP_PACK_YAML, 'utf8');
  fs.writeFileSync(path.join(ROUND_TRIP_PACK_DIR, 'pack.md'), ROUND_TRIP_PACK_MD, 'utf8');
  invalidateCache();
}

beforeAll(setupRoundTripPack);

test('fixture pack is discovered via listPackDirectories()', () => {
    const entries = listPackDirectories();
    const found = entries.find(e => e.id === ROUND_TRIP_PACK_ID);
    expect(found !== undefined, 'expected fixture pack in listPackDirectories output').toBe(true);
    expect(found!.manifestExists, 'expected pack.yaml to be present').toBe(true);
    expect(found!.docExists, 'expected pack.md to be present').toBe(true);
  });

  test('fixture pack validates via validatePack()', () => {
    const result = validatePack(ROUND_TRIP_PACK_ID);
    if (!result.valid) {
      const detail = result.errors.map(e => `\n      - ${e.field}: ${e.message}`).join('');
      throw new Error(`expected fixture to validate:${detail}`);
    }
  });

  test('fixture pack is retrievable via getPack()', () => {
    const info = getPack(ROUND_TRIP_PACK_ID);
    expect(info !== undefined, 'expected getPack() to return fixture pack info').toBe(true);
    expect(info!.id === ROUND_TRIP_PACK_ID, `id mismatch; got ${info!.id}`).toBe(true);
    expect(info!.version === '1.0.0', `version mismatch; got ${info!.version}`).toBe(true);
    expect(info!.status === 'candidate', `expected default candidate status; got ${info!.status}`).toBe(true);
    expect(info!.manifest.ops.length === 2, `expected 2 ops; got ${info!.manifest.ops.length}`).toBe(true);
    expect(info!.manifest.outputs.length === 1, `expected 1 output; got ${info!.manifest.outputs.length}`).toBe(true);
    expect(info!.manifest.outputs[0].format === 'json', `expected json format; got ${info!.manifest.outputs[0].format}`).toBe(true);
  });

// ============================================================================
// Production-level: every real blueprint resolves cleanly
// ============================================================================

console.log('\nreal blueprints:');

const packsPresent = listPackDirectories().length;
const blueprints = listAvailableBlueprints();
console.log(`  (${blueprints.length} blueprints, ${packsPresent} packs registered)`);

test('every production blueprint browser_packs reference resolves', () => {
  const errors = collectPackRefErrors();
  if (errors.length === 0) return;
  const detail = errors
    .map(e => `\n      - blueprint "${e.blueprint}" phase "${e.phase}": pack_id "${e.pack_id}" (${e.reason})`)
    .join('');
  throw new Error(`unresolved pack references:${detail}`);
});

afterAll(cleanupFixture);
