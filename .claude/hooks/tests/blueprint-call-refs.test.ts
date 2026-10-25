/**
 * Blueprint Call-Reference Resolution Test
 *
 * Doubles as the framework:verify check for blueprint phases carrying
 * invokes_blueprint:
 * - Unit-level: exercises parser carry-through and invalid reference shapes
 *   against synthetic blueprints.
 * - Production-level: enumerates every blueprint via listAvailableBlueprints()
 *   and fails when any call target is unresolved, nested, parallel-mixed, or
 *   not manual-shaped.
 */

import * as path from 'path';
import * as fs from 'fs';
import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('blueprint-call-refs-');
const tempRoot = project.root;
for (const subtree of [['workspaces'], ['extensions'], ['schemas']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { listAvailableBlueprints, resolveBlueprint } = require('../infrastructure/blueprint-resolution') as typeof import('../infrastructure/blueprint-resolution');
const { parseAllSelectablePhases, parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

const BLUEPRINT_CALL_PATTERN = /^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/;

interface BlueprintCallRefError {
  blueprint: string;
  phase: string;
  invokes_blueprint: string;
  reason: 'bad_pattern' | 'not_found' | 'parse_failed' | 'nested_call' | 'parallel_mix' | 'non_manual' | 'same_package';
}

function collectBlueprintCallRefErrors(): BlueprintCallRefError[] {
  const errors: BlueprintCallRefError[] = [];
  const blueprints = listAvailableBlueprints();

  for (const blueprint of blueprints) {
    const resolution = parseAllSelectablePhases(blueprint.qualified_name);
    if (resolution.status !== 'resolved') {
      errors.push({
        blueprint: blueprint.qualified_name,
        phase: '<parse>',
        invokes_blueprint: '<n/a>',
        reason: 'parse_failed',
      });
      continue;
    }
    const phases = resolution.phases;

    for (const phase of phases) {
      if (!phase.invokes_blueprint) continue;

      if (!BLUEPRINT_CALL_PATTERN.test(phase.invokes_blueprint)) {
        errors.push({ blueprint: blueprint.qualified_name, phase: phase.name, invokes_blueprint: phase.invokes_blueprint, reason: 'bad_pattern' });
      }

      if (phase.parallelizable || phase.parallel_with) {
        errors.push({ blueprint: blueprint.qualified_name, phase: phase.name, invokes_blueprint: phase.invokes_blueprint, reason: 'parallel_mix' });
      }

      if (phase.skill !== 'manual') {
        errors.push({ blueprint: blueprint.qualified_name, phase: phase.name, invokes_blueprint: phase.invokes_blueprint, reason: 'non_manual' });
      }

      const target = resolveBlueprint(phase.invokes_blueprint);
      if (!target) {
        errors.push({ blueprint: blueprint.qualified_name, phase: phase.name, invokes_blueprint: phase.invokes_blueprint, reason: 'not_found' });
        continue;
      }

      if (target.workspace_package === blueprint.workspace_package) {
        errors.push({ blueprint: blueprint.qualified_name, phase: phase.name, invokes_blueprint: phase.invokes_blueprint, reason: 'same_package' });
      }

      const targetPhases = parseBlueprintPhases(target.qualified_name);
      if (!targetPhases) {
        errors.push({ blueprint: target.qualified_name, phase: '<parse>', invokes_blueprint: '<n/a>', reason: 'parse_failed' });
        continue;
      }

      if (targetPhases.some((targetPhase) => targetPhase.invokes_blueprint)) {
        errors.push({ blueprint: blueprint.qualified_name, phase: phase.name, invokes_blueprint: phase.invokes_blueprint, reason: 'nested_call' });
      }
    }
  }

  return errors;
}

console.log('\nBlueprint Call-Reference Resolution Tests');
console.log('='.repeat(50));

const SYNTHETIC_WORKSPACE = 'workspace-blueprint-call-refs';
const SYNTHETIC_EXTENSION_ID = 'fixture-same-package-call';
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_PACKAGE_DIR = path.join(tempRoot, '.claude', 'workspaces', SYNTHETIC_WORKSPACE);
const WORKSPACE_SPEC_DIR = path.join(tempRoot, '.spec', 'workspaces', SYNTHETIC_WORKSPACE);
const SYNTHETIC_EXTENSION_DIR = path.join(tempRoot, '.claude', 'extensions', SYNTHETIC_EXTENSION_ID);
const FIXTURE_QUALIFIED = `${SYNTHETIC_WORKSPACE}/fixture`;

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function writeFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  resetWorkspaceCache();
}

function setupSyntheticWorkspace(blueprints: Record<string, string>): void {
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

  for (const [name, body] of Object.entries(blueprints)) {
    writeFile(path.join(WORKSPACE_PACKAGE_DIR, 'blueprints', `${name}.md`), body);
  }
}

function teardownSyntheticWorkspace(): void {
  fs.rmSync(WORKSPACE_PACKAGE_DIR, { recursive: true, force: true });
  fs.rmSync(WORKSPACE_SPEC_DIR, { recursive: true, force: true });
  fs.rmSync(SYNTHETIC_EXTENSION_DIR, { recursive: true, force: true });
  resetWorkspaceCache();
}

function writeSyntheticExtension(phaseBlock: string): void {
  writeFile(path.join(SYNTHETIC_EXTENSION_DIR, 'extension.yaml'), `id: ${SYNTHETIC_EXTENSION_ID}
version: "1.0.0"
description: Synthetic extension exercising call-reference checks on inserted phases.
activation_mode: insert-or-skip
nesting: forbidden
phases:
${phaseBlock}
contributions: []
`);
  writeFile(path.join(SYNTHETIC_EXTENSION_DIR, 'extension.md'), `# ${SYNTHETIC_EXTENSION_ID}\n\nSynthetic extension fixture.\n`);
}

function cleanupFixture(): void {
  project.cleanup();
}

function fixtureBlueprint(phaseBlock: string): string {
  return `---
name: fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
${phaseBlock}
---

# Fixture
`;
}

function calleeBlueprint(phaseBlock: string): string {
  return `---
name: callee
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
${phaseBlock}
---

# Callee
`;
}

console.log('\nunit:');

test('phase with invokes_blueprint carries field into ParsedPhase', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: call-audit
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: seo/technical-seo-audit
  - name: plain
    skill: manual
    checkpoint: false
    actor: system`),
  });

  try {
    const phases = parseBlueprintPhases(FIXTURE_QUALIFIED);
    expect(phases, 'Should parse fixture blueprint').not.toBeNull();
    if (!phases) throw new Error('unreachable');

    assertEqual(phases.length, 2, 'Phase count');
    assertEqual(phases[0].invokes_blueprint, 'seo/technical-seo-audit', 'invokes_blueprint carries through');
    assertEqual(phases[1].invokes_blueprint, undefined, 'invokes_blueprint is undefined when absent');
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('phase without invokes_blueprint preserves existing field carry', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: legacy
    skill: manual
    checkpoint: true
    actor: user
    scope: review
    parallelizable: true
    route: browser-pack
    browser_packs:
      - homepage-audit`),
  });

  try {
    const phases = parseBlueprintPhases(FIXTURE_QUALIFIED);
    expect(phases, 'Should parse fixture blueprint').not.toBeNull();
    if (!phases) throw new Error('unreachable');

    const phase = phases[0];
    assertEqual(phase.name, 'legacy', 'name carried');
    assertEqual(phase.skill, 'manual', 'skill carried');
    assertEqual(phase.checkpoint, true, 'checkpoint carried');
    assertEqual(phase.actor, 'user', 'actor carried');
    assertEqual(phase.scope, 'review', 'scope carried');
    assertEqual(phase.parallelizable, true, 'parallelizable carried');
    assertEqual(phase.route, 'browser-pack', 'route carried');
    assertEqual(phase.browser_packs, ['homepage-audit'], 'browser_packs carried');
    assertEqual(phase.invokes_blueprint, undefined, 'invokes_blueprint is undefined when absent');
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('non-string invokes_blueprint is ignored by parser carry-through', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: defensive
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: 42`),
  });

  try {
    const phases = parseBlueprintPhases(FIXTURE_QUALIFIED);
    expect(phases, 'Should parse fixture blueprint').not.toBeNull();
    if (!phases) throw new Error('unreachable');
    assertEqual(phases[0].invokes_blueprint, undefined, 'Non-string invokes_blueprint is ignored');
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('bad-pattern blueprint call is flagged', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: bad-call
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: "Seo/Bad_Target"`),
  });

  try {
    const errors = collectBlueprintCallRefErrors();
    const hit = errors.find(e => e.blueprint === FIXTURE_QUALIFIED && e.reason === 'bad_pattern');
    expect(hit !== undefined, `expected bad_pattern error; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('unresolved blueprint call target is flagged', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: missing-call
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: seo/not-a-real-blueprint`),
  });

  try {
    const errors = collectBlueprintCallRefErrors();
    const hit = errors.find(e => e.blueprint === FIXTURE_QUALIFIED && e.reason === 'not_found');
    expect(hit !== undefined, `expected not_found error; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('target blueprint containing its own call is flagged as nested', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: call-callee
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: ${SYNTHETIC_WORKSPACE}/callee`),
    callee: calleeBlueprint(`  - name: nested-call
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: seo/technical-seo-audit`),
  });

  try {
    const errors = collectBlueprintCallRefErrors();
    const hit = errors.find(e => e.blueprint === FIXTURE_QUALIFIED && e.reason === 'nested_call');
    expect(hit !== undefined, `expected nested_call error; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('parallelizable call phase is flagged', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: parallel-call
    skill: manual
    checkpoint: false
    actor: system
    parallelizable: true
    invokes_blueprint: seo/technical-seo-audit`),
  });

  try {
    const errors = collectBlueprintCallRefErrors();
    const hit = errors.find(e => e.blueprint === FIXTURE_QUALIFIED && e.reason === 'parallel_mix');
    expect(hit !== undefined, `expected parallel_mix error; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('parallel-with call phase is flagged', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: sibling
    skill: manual
    checkpoint: false
    actor: system
  - name: linked-call
    skill: manual
    checkpoint: false
    actor: system
    parallel-with: sibling
    invokes_blueprint: seo/technical-seo-audit`),
  });

  try {
    const errors = collectBlueprintCallRefErrors();
    const hit = errors.find(e => e.blueprint === FIXTURE_QUALIFIED && e.phase === 'linked-call' && e.reason === 'parallel_mix');
    expect(hit !== undefined, `expected parallel_mix error; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('non-manual call phase is flagged', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: skill-call
    skill: test-verify
    checkpoint: false
    invokes_blueprint: seo/technical-seo-audit`),
  });

  try {
    const errors = collectBlueprintCallRefErrors();
    const hit = errors.find(e => e.blueprint === FIXTURE_QUALIFIED && e.reason === 'non_manual');
    expect(hit !== undefined, `expected non_manual error; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('same-package blueprint call is flagged', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: local-call
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: ${SYNTHETIC_WORKSPACE}/callee`),
    callee: calleeBlueprint(`  - name: work
    skill: test-verify
    checkpoint: false`),
  });

  try {
    const errors = collectBlueprintCallRefErrors();
    const hit = errors.find(e => e.blueprint === FIXTURE_QUALIFIED && e.phase === 'local-call' && e.reason === 'same_package');
    expect(hit !== undefined, `expected same_package error; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('same-package call inserted by an offered extension is flagged against the offering blueprint', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: setup
    skill: manual
    checkpoint: false
    actor: system
extension_points:
  - after_phase: setup
    extension_ids:
      - ${SYNTHETIC_EXTENSION_ID}`),
    callee: calleeBlueprint(`  - name: work
    skill: test-verify
    checkpoint: false`),
  });
  // checkpoint: true keeps this extension-valid manual phase inserted so the
  // same_package refusal reaches the composed extension phase.
  writeSyntheticExtension(`  - name: ext-local-call
    skill: manual
    checkpoint: true
    actor: system
    invokes_blueprint: ${SYNTHETIC_WORKSPACE}/callee`);

  try {
    const errors = collectBlueprintCallRefErrors();
    const hit = errors.find(e => e.blueprint === FIXTURE_QUALIFIED && e.phase === 'ext-local-call' && e.reason === 'same_package');
    expect(hit !== undefined, `expected same_package error for inserted extension phase; got: ${JSON.stringify(errors)}`).toBe(true);
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('positive: manual blueprint call to existing target resolves cleanly', () => {
  setupSyntheticWorkspace({
    fixture: fixtureBlueprint(`  - name: valid-call
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: seo/technical-seo-audit`),
  });

  try {
    const errors = collectBlueprintCallRefErrors();
    const hits = errors.filter(e => e.blueprint === FIXTURE_QUALIFIED);
    expect(hits.length === 0, `expected zero fixture errors; got: ${JSON.stringify(hits)}`).toBe(true);
  } finally {
    teardownSyntheticWorkspace();
  }
});

console.log('\nreal blueprints:');

const blueprints = listAvailableBlueprints();
console.log(`  (${blueprints.length} blueprints)`);

test('every production blueprint call reference resolves and stays one-level/manual', () => {
  const errors = collectBlueprintCallRefErrors();
  if (errors.length === 0) return;
  const detail = errors
    .map(e => `\n      - blueprint "${e.blueprint}" phase "${e.phase}": invokes_blueprint "${e.invokes_blueprint}" (${e.reason})`)
    .join('');
  throw new Error(`invalid blueprint call references:${detail}`);
});

afterAll(cleanupFixture);
