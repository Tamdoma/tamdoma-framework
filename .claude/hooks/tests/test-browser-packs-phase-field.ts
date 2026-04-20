#!/usr/bin/env bun
/**
 * Browser Packs Phase Field Tests
 *
 * Tests that the `browser_packs:` item field on blueprint phases:
 * - Survives parsing via parseBlueprintPhases into ParsedPhase.browser_packs
 * - Stays undefined when the phase omits the field (backwards-compat)
 * - Filters non-string entries (defensive parsing)
 */

import * as path from 'path';
import * as fs from 'fs';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertNotNull(actual: unknown, msg: string): void {
  if (actual === null || actual === undefined) {
    throw new Error(`${msg}: expected non-null value`);
  }
}

// ============================================================================
// Fixture workspace machinery (mirrors test-phase-actor.ts patterns)
// ============================================================================

const SYNTHETIC_WORKSPACE = '__workspace-browser-packs-field__';
const ROOT_STATE_PATH = path.join(process.cwd(), '.spec', 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = ROOT_STATE_PATH + '.browser-packs-test-backup';
const WORKSPACE_PACKAGE_DIR = path.join(process.cwd(), '.claude', 'workspaces', SYNTHETIC_WORKSPACE);
const WORKSPACE_SPEC_DIR = path.join(process.cwd(), '.spec', 'workspaces', SYNTHETIC_WORKSPACE);

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function backupFile(source: string, backup: string): void {
  if (!fs.existsSync(source)) return;
  fs.mkdirSync(path.dirname(backup), { recursive: true });
  fs.copyFileSync(source, backup);
}

function restoreFile(source: string, backup: string): void {
  if (fs.existsSync(backup)) {
    fs.mkdirSync(path.dirname(source), { recursive: true });
    fs.copyFileSync(backup, source);
    fs.unlinkSync(backup);
    return;
  }
  if (fs.existsSync(source)) {
    fs.rmSync(source, { force: true });
  }
}

function writeFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  resetWorkspaceCache();
}

function setupSyntheticWorkspace(blueprintBody: string): void {
  backupFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  writeFile(ROOT_STATE_PATH, `---
mode: direct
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
  writeFile(
    path.join(WORKSPACE_PACKAGE_DIR, 'blueprints', 'browser-packs-fixture.md'),
    blueprintBody
  );
}

function teardownSyntheticWorkspace(): void {
  restoreFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  fs.rmSync(WORKSPACE_PACKAGE_DIR, { recursive: true, force: true });
  fs.rmSync(WORKSPACE_SPEC_DIR, { recursive: true, force: true });
  resetWorkspaceCache();
}

// ============================================================================
// Tests
// ============================================================================

console.log('\nBrowser Packs Phase Field Tests');
console.log('='.repeat(50));

test('phase with browser_packs: carries field into ParsedPhase', () => {
  setupSyntheticWorkspace(`---
name: browser-packs-fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: inspect
    skill: dev-browser
    checkpoint: false
    browser_packs:
      - homepage-audit
      - ads-landing-audit
  - name: plain
    skill: manual
    checkpoint: false
    actor: system
---

# Browser Packs Fixture
`);

  try {
    const phases = parseBlueprintPhases('browser-packs-fixture');
    assertNotNull(phases, 'Should parse fixture blueprint');
    if (!phases) throw new Error('unreachable');

    assertEqual(phases.length, 2, 'Phase count');
    assertEqual(phases[0].name, 'inspect', 'Phase 0 name');
    assertEqual(phases[0].browser_packs, ['homepage-audit', 'ads-landing-audit'], 'Phase 0 browser_packs carries through');
    assertEqual(phases[1].browser_packs, undefined, 'Phase 1 browser_packs is undefined when absent');
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('phase without browser_packs preserves existing field carry', () => {
  setupSyntheticWorkspace(`---
name: browser-packs-fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: legacy
    skill: dev-browser
    checkpoint: true
    actor: skill
    scope: sub-one
    parallelizable: true
    subroutines:
      - invoke/browser-pack
---

# Browser Packs Fixture
`);

  try {
    const phases = parseBlueprintPhases('browser-packs-fixture');
    assertNotNull(phases, 'Should parse fixture blueprint');
    if (!phases) throw new Error('unreachable');

    assertEqual(phases.length, 1, 'Phase count');
    const phase = phases[0];
    assertEqual(phase.name, 'legacy', 'name carried');
    assertEqual(phase.skill, 'dev-browser', 'skill carried');
    assertEqual(phase.checkpoint, true, 'checkpoint carried');
    assertEqual(phase.actor, 'skill', 'actor carried');
    assertEqual(phase.scope, 'sub-one', 'scope carried');
    assertEqual(phase.parallelizable, true, 'parallelizable carried');
    assertEqual(phase.subroutines, ['invoke/browser-pack'], 'subroutines carried');
    assertEqual(phase.browser_packs, undefined, 'browser_packs is undefined when absent');
  } finally {
    teardownSyntheticWorkspace();
  }
});

test('non-string entries in browser_packs are filtered', () => {
  setupSyntheticWorkspace(`---
name: browser-packs-fixture
version: "1.0.0"
type: blueprint
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
phases:
  - name: defensive
    skill: dev-browser
    checkpoint: false
    browser_packs:
      - valid-pack
      - 42
      - null
      - another-valid
---

# Browser Packs Fixture
`);

  try {
    const phases = parseBlueprintPhases('browser-packs-fixture');
    assertNotNull(phases, 'Should parse fixture blueprint');
    if (!phases) throw new Error('unreachable');
    assertEqual(phases[0].browser_packs, ['valid-pack', 'another-valid'], 'Non-string entries filtered');
  } finally {
    teardownSyntheticWorkspace();
  }
});

// ============================================================================
// Summary
// ============================================================================

console.log('\n' + '='.repeat(50));
console.log(`Browser Packs Phase Field Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
