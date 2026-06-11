#!/usr/bin/env bun
/**
 * Phase Actor Tests
 *
 * Tests the phase-actor helper:
 * - resolvePhaseActor with explicit actor field
 * - resolvePhaseActor inference: manual+checkpoint:true -> user
 * - resolvePhaseActor inference: manual+checkpoint:false -> system
 * - resolvePhaseActor inference: named skill -> skill
 * - parseBlueprintPhases with real blueprint content
 * - getCurrentPhaseActor with mock state.md pointing to user phase
 * - getCurrentPhaseActor returns null when not in Blueprint mode
 */

import * as path from 'path';
import * as fs from 'fs';
import { resolvePhaseActor, parseBlueprintPhases, getCurrentPhaseActor } from '../infrastructure/phase-actor';
import type { ParsedPhase } from '../infrastructure/phase-actor';

// ============================================================================
// Test Harness
// ============================================================================

let passed = 0;
let failed = 0;
const results: Array<{ name: string; status: string; error?: string }> = [];

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    results.push({ name, status: 'PASS' });
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    results.push({ name, status: 'FAIL', error: (e as Error).message });
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertNotNull(actual: unknown, msg: string): void {
  if (actual === null || actual === undefined) {
    throw new Error(`${msg}: expected non-null value`);
  }
}

function assertNull(actual: unknown, msg: string): void {
  if (actual !== null && actual !== undefined) {
    throw new Error(`${msg}: expected null, got ${JSON.stringify(actual)}`);
  }
}

// ============================================================================
// State File Helpers
// ============================================================================

const WEBSITE_WORKSPACE = 'website';
const SYNTHETIC_WORKSPACE = '__workspace-phase-actor__';
const ROOT_STATE_PATH = path.join(process.cwd(), '.spec', 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = ROOT_STATE_PATH + '.phase-actor-test-backup';
const WEBSITE_STATE_PATH = path.join(process.cwd(), '.spec', 'workspaces', WEBSITE_WORKSPACE, 'orchestrator', 'state.md');
const WEBSITE_STATE_BACKUP = WEBSITE_STATE_PATH + '.phase-actor-test-backup';
const SYNTHETIC_WORKSPACE_STATE_PATH = path.join(process.cwd(), '.spec', 'workspaces', SYNTHETIC_WORKSPACE, 'orchestrator', 'state.md');
const SYNTHETIC_WORKSPACE_STATE_BACKUP = SYNTHETIC_WORKSPACE_STATE_PATH + '.phase-actor-test-backup';

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function backupFile(source: string, backup: string): void {
  if (!fs.existsSync(source)) {
    return;
  }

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

function backupState(): void {
  backupFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  backupFile(WEBSITE_STATE_PATH, WEBSITE_STATE_BACKUP);
  backupFile(SYNTHETIC_WORKSPACE_STATE_PATH, SYNTHETIC_WORKSPACE_STATE_BACKUP);
}

function restoreState(): void {
  restoreFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  restoreFile(WEBSITE_STATE_PATH, WEBSITE_STATE_BACKUP);
  restoreFile(SYNTHETIC_WORKSPACE_STATE_PATH, SYNTHETIC_WORKSPACE_STATE_BACKUP);
  fs.rmSync(path.join(process.cwd(), '.claude', 'workspaces', SYNTHETIC_WORKSPACE), { recursive: true, force: true });
  fs.rmSync(path.join(process.cwd(), '.spec', 'workspaces', SYNTHETIC_WORKSPACE), { recursive: true, force: true });
  resetWorkspaceCache();
}

function writeFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  resetWorkspaceCache();
}

function activateWorkspace(workspace: string): void {
  writeFile(ROOT_STATE_PATH, `---
mode: direct
workspace: ${workspace}
---

# Root State
`);
}

function writeWorkspaceState(workspace: string, content: string): void {
  writeFile(path.join(process.cwd(), '.spec', 'workspaces', workspace, 'orchestrator', 'state.md'), content);
}

function writeSyntheticWorkspaceBlueprint(workspace: string): void {
  writeFile(path.join(process.cwd(), '.claude', 'workspaces', workspace, 'manifest.yaml'), `name: ${workspace}
scope: named
default_artifact_root: ${workspace}/
default_planning_root: .spec/workspaces/${workspace}/
`);
  writeFile(path.join(process.cwd(), '.claude', 'workspaces', workspace, 'blueprints', 'local-business-website.md'), `---
name: local-business-website
version: "1.0.0"
workspace_package: ${workspace}
workspace_scope: named
artifact_root: ${workspace}/
planning_root: .spec/workspaces/${workspace}/
phases:
  - name: project-init
    skill: manual
    checkpoint: false
    actor: system
  - name: info-gathering
    skill: manual
    checkpoint: true
    actor: user
---

# Synthetic Workspace Blueprint
`);
}

// ============================================================================
// Tests: resolvePhaseActor
// ============================================================================

console.log('\nPhase Actor Tests');
console.log('='.repeat(50));
console.log('\nresolvePhaseActor:');

test('explicit actor: user', () => {
  const phase: ParsedPhase = { name: 'info-gathering', skill: 'manual', checkpoint: true, actor: 'user', scope: null, parallelizable: false, parallel_with: null };
  assertEqual(resolvePhaseActor(phase), 'user', 'Explicit user actor');
});

test('explicit actor: system overrides inference', () => {
  const phase: ParsedPhase = { name: 'setup', skill: 'manual', checkpoint: true, actor: 'system', scope: null, parallelizable: false, parallel_with: null };
  assertEqual(resolvePhaseActor(phase), 'system', 'Explicit system overrides inference');
});

test('explicit actor: skill', () => {
  const phase: ParsedPhase = { name: 'build', skill: 'dev-build-astro', checkpoint: false, actor: 'skill', scope: null, parallelizable: false, parallel_with: null };
  assertEqual(resolvePhaseActor(phase), 'skill', 'Explicit skill actor');
});

test('inferred: manual + checkpoint:true -> user', () => {
  const phase: ParsedPhase = { name: 'info-gathering', skill: 'manual', checkpoint: true, actor: null, scope: null, parallelizable: false, parallel_with: null };
  assertEqual(resolvePhaseActor(phase), 'user', 'Manual+checkpoint infers user');
});

test('inferred: manual + checkpoint:false -> system', () => {
  const phase: ParsedPhase = { name: 'project-init', skill: 'manual', checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null };
  assertEqual(resolvePhaseActor(phase), 'system', 'Manual+no-checkpoint infers system');
});

test('inferred: named skill -> skill', () => {
  const phase: ParsedPhase = { name: 'wireframes', skill: 'arch-create-wireframe', checkpoint: true, actor: null, scope: null, parallelizable: false, parallel_with: null };
  assertEqual(resolvePhaseActor(phase), 'skill', 'Named skill infers skill actor');
});

test('inferred: internal skill -> skill', () => {
  const phase: ParsedPhase = { name: 'validation', skill: 'internal', checkpoint: true, actor: null, scope: null, parallelizable: false, parallel_with: null };
  assertEqual(resolvePhaseActor(phase), 'skill', 'Internal skill infers skill actor');
});

// ============================================================================
// Tests: parseBlueprintPhases
// ============================================================================

console.log('\nparseBlueprintPhases:');

backupState();
activateWorkspace(WEBSITE_WORKSPACE);

test('parses local-business-website blueprint', () => {
  const phases = parseBlueprintPhases('local-business-website');
  assertNotNull(phases, 'Should parse real blueprint');
  if (!phases) throw new Error('unreachable');

  assertEqual(phases.length, 33, 'Phase count');
  assertEqual(phases[0].name, 'project-init', 'Phase 0 name');
  assertEqual(phases[0].skill, 'manual', 'Phase 0 skill');
  assertEqual(phases[0].checkpoint, false, 'Phase 0 checkpoint');
  assertEqual(phases[0].actor, 'system', 'Phase 0 explicit actor');

  assertEqual(phases[1].name, 'info-gathering', 'Phase 1 name');
  assertEqual(phases[1].skill, 'manual', 'Phase 1 skill');
  assertEqual(phases[1].checkpoint, true, 'Phase 1 checkpoint');
  assertEqual(phases[1].actor, 'user', 'Phase 1 explicit actor');

  const mockups = phases.find(p => p.name === 'mockups');
  assertNotNull(mockups, 'Mockups phase exists');
  if (!mockups) throw new Error('unreachable');
  assertEqual(mockups.subroutines?.[0], 'prep/variant-planner', 'Mockups default subroutine');

  const dataExtraction = phases.find(p => p.name === 'development-data-extraction');
  assertNotNull(dataExtraction, 'data-extraction sub-phase exists');
  if (dataExtraction) {
    assertEqual(dataExtraction.scope, 'data-extraction', 'data-extraction scope');
  }

  const componentBuild = phases.find(p => p.name === 'development-component-build');
  assertNotNull(componentBuild, 'component-build sub-phase exists');
  if (componentBuild) {
    assertEqual(componentBuild.parallel_with, 'development-data-extraction', 'component-build parallel-with');
  }

  const renderVerify = phases.find(p => p.name === 'development-render-verify');
  assertNotNull(renderVerify, 'development-render-verify phase exists');
  if (renderVerify) {
    assertEqual(renderVerify.skill, 'test-verify', 'development-render-verify skill');
  }

  const deploymentGoLive = phases.find(p => p.name === 'deployment-go-live');
  assertNotNull(deploymentGoLive, 'deployment-go-live phase exists');
  if (deploymentGoLive) {
    assertEqual(deploymentGoLive.skill, 'dev-cf-workers-deploy', 'deployment-go-live skill');
  }

  const seoAuditCall = phases.find(p => p.name === 'seo-audit-call');
  assertNotNull(seoAuditCall, 'seo-audit-call phase exists');
  if (seoAuditCall) {
    assertEqual(seoAuditCall.skill, 'manual', 'seo-audit-call skill');
    assertEqual(seoAuditCall.invokes_blueprint, 'seo/technical-seo-audit', 'seo-audit-call blueprint target');
  }
});

test('parses advertising-landing-page blueprint', () => {
  const phases = parseBlueprintPhases('advertising-landing-page');
  assertNotNull(phases, 'Should parse real blueprint');
  if (!phases) throw new Error('unreachable');

  assertEqual(phases.length, 26, 'Phase count');

  const deploymentPrep = phases.find(p => p.name === 'deployment-prep');
  assertNotNull(deploymentPrep, 'Deployment prep phase exists');
  if (!deploymentPrep) throw new Error('unreachable');
  assertEqual(deploymentPrep.skill, 'dev-cf-workers-deploy', 'Deployment prep skill');
  assertEqual(deploymentPrep.scope, 'prep', 'Deployment prep scope');

  const deploymentGoLive = phases.find(p => p.name === 'deployment-go-live');
  assertNotNull(deploymentGoLive, 'Deployment go-live phase exists');
  if (!deploymentGoLive) throw new Error('unreachable');
  assertEqual(deploymentGoLive.skill, 'dev-cf-workers-deploy', 'Deployment go-live skill');
  assertEqual(deploymentGoLive.scope, 'go_live', 'Deployment go-live scope');
});

test('returns null for non-existent blueprint', () => {
  const phases = parseBlueprintPhases('non-existent-blueprint');
  assertNull(phases, 'Should return null for missing blueprint');
});

// ============================================================================
// Tests: getCurrentPhaseActor
// ============================================================================

console.log('\ngetCurrentPhaseActor:');

test('returns user actor when in Blueprint mode on user phase', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
current_phase_index: 1
phase: info-gathering
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  assertNotNull(result, 'Should return result');
  if (!result) throw new Error('unreachable');
  assertEqual(result.actor, 'user', 'Actor should be user');
  assertEqual(result.phase, 'info-gathering', 'Phase name');
  assertEqual(result.phaseIndex, 1, 'Phase index');
  assertEqual(result.blueprint, 'local-business-website', 'Blueprint name');
});

test('reads workspace-scoped execution state when root sentinel activates a synthetic workspace', () => {
  activateWorkspace(SYNTHETIC_WORKSPACE);
  writeSyntheticWorkspaceBlueprint(SYNTHETIC_WORKSPACE);
  writeWorkspaceState(SYNTHETIC_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
current_phase_index: 1
phase: info-gathering
---

# Workspace State
`);

  const result = getCurrentPhaseActor();
  assertNotNull(result, 'Should return result from workspace state');
  if (!result) throw new Error('unreachable');
  assertEqual(result.actor, 'user', 'Actor should come from workspace execution state');
  assertEqual(result.phase, 'info-gathering', 'Workspace phase name');
  assertEqual(result.blueprint, 'local-business-website', 'Workspace blueprint name');
});

test('returns system actor for project-init phase', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
current_phase_index: 0
phase: project-init
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  assertNotNull(result, 'Should return result');
  if (!result) throw new Error('unreachable');
  assertEqual(result.actor, 'system', 'Actor should be system');
  assertEqual(result.phase, 'project-init', 'Phase name');
});

test('returns skill actor for named skill phase', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
current_phase_index: 2
phase: information-architecture
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  assertNotNull(result, 'Should return result');
  if (!result) throw new Error('unreachable');
  assertEqual(result.actor, 'skill', 'Actor should be skill');
});

test('returns null when not in Blueprint mode', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: single
blueprint: local-business-website
current_phase_index: 1
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  assertNull(result, 'Should return null when not in Blueprint mode');
});

test('returns null when state.md missing', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  fs.rmSync(WEBSITE_STATE_PATH, { force: true });
  resetWorkspaceCache();
  const result = getCurrentPhaseActor();
  assertNull(result, 'Should return null when state.md missing');
});

test('returns null when current_phase_index missing', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
blueprint: local-business-website
phase: info-gathering
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  assertNull(result, 'Should return null when index missing');
});

test('returns null when blueprint field missing', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  writeWorkspaceState(WEBSITE_WORKSPACE, `---
mode: blueprint
current_phase_index: 1
---

# Workspace State
`);
  const result = getCurrentPhaseActor();
  assertNull(result, 'Should return null when blueprint missing');
});

// ============================================================================
// Cleanup & Summary
// ============================================================================

restoreState();

console.log('\n' + '='.repeat(50));
console.log(`Phase Actor Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
