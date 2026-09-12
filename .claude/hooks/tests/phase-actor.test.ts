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
import type { ParsedPhase } from '../infrastructure/phase-actor';
import { createTempProjectRoot } from './harness/temp-project-root';
import { test, expect } from 'bun:test';

import { afterAll } from 'bun:test';
import { resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('phase-actor-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['workspaces', 'landing-pages'],
  ['extensions'],
  ['schemas']
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const {
  resolvePhaseActor,
  parseBlueprintPhases,
  parseWorkspaceStateSnapshot,
  getCurrentPhaseActor: resolveCurrentPhaseActor
} = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');

function getCurrentPhaseActor() {
  const resolution = resolveCurrentPhaseActor();
  return resolution.status === 'resolved' ? resolution.value : null;
}

// ============================================================================
// State File Helpers
// ============================================================================

const WEBSITE_WORKSPACE = 'website';
const SYNTHETIC_WORKSPACE = '__workspace-phase-actor__';
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WEBSITE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', WEBSITE_WORKSPACE, 'orchestrator', 'state.md');
const SYNTHETIC_WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', SYNTHETIC_WORKSPACE, 'orchestrator', 'state.md');

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
}

function writeFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  resetWorkspaceCache();
}

function activateWorkspace(workspace: string): void {
  writeFile(ROOT_STATE_PATH, `---
workspace: ${workspace}
---

# Root State
`);
}

function assertSiteReviewPlacement(phases: ParsedPhase[]): void {
  const siteClientReviewIndex = phases.findIndex(p => p.name === 'site-client-review');
  const analyticsExecuteIndex = phases.findIndex(p => p.name === 'analytics-apply-execute');
  const deploymentGoLiveIndex = phases.findIndex(p => p.name === 'deployment-go-live');
  expect(siteClientReviewIndex, 'site-client-review follows analytics apply').toBe(analyticsExecuteIndex + 1);
  expect(deploymentGoLiveIndex, 'site-client-review precedes go-live').toBe(siteClientReviewIndex + 1);
  expect(phases[siteClientReviewIndex].checkpoint, 'site-client-review checkpoint').toBe(true);
}

function assertLocalBusinessOpening(phases: ParsedPhase[]): void {
  expect(phases.length, 'Phase count').toBe(37);
  expect(phases[0].name, 'Phase 0 name').toBe('project-init');
  expect(phases[0].skill, 'Phase 0 skill').toBe('manual');
  expect(phases[0].checkpoint, 'Phase 0 checkpoint').toBe(false);
  expect(phases[0].actor, 'Phase 0 explicit actor').toBe('system');
}

function writeWorkspaceState(workspace: string, content: string): void {
  writeFile(path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', 'state.md'), content);
}

function writeSyntheticWorkspaceBlueprint(workspace: string): void {
  writeFile(path.join(tempRoot, '.claude', 'workspaces', workspace, 'manifest.yaml'), `name: ${workspace}
scope: named
default_artifact_root: ${workspace}/
default_planning_root: .spec/workspaces/${workspace}/
`);
  writeFile(path.join(tempRoot, '.claude', 'workspaces', workspace, 'blueprints', 'local-business-website.md'), `---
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
  expect(resolvePhaseActor(phase), 'Explicit user actor').toBe('user');
});

test('explicit actor: system overrides inference', () => {
  const phase: ParsedPhase = { name: 'setup', skill: 'manual', checkpoint: true, actor: 'system', scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Explicit system overrides inference').toBe('system');
});

test('explicit actor: skill', () => {
  const phase: ParsedPhase = { name: 'build', skill: 'dev-build-astro', checkpoint: false, actor: 'skill', scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Explicit skill actor').toBe('skill');
});

test('inferred: manual + checkpoint:true -> user', () => {
  const phase: ParsedPhase = { name: 'info-gathering', skill: 'manual', checkpoint: true, actor: null, scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Manual+checkpoint infers user').toBe('user');
});

test('inferred: manual + checkpoint:false -> system', () => {
  const phase: ParsedPhase = { name: 'project-init', skill: 'manual', checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Manual+no-checkpoint infers system').toBe('system');
});

test('inferred: named skill -> skill', () => {
  const phase: ParsedPhase = { name: 'wireframes', skill: 'arch-create-wireframe', checkpoint: true, actor: null, scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Named skill infers skill actor').toBe('skill');
});

test('inferred: internal skill -> skill', () => {
  const phase: ParsedPhase = { name: 'validation', skill: 'internal', checkpoint: true, actor: null, scope: null, parallelizable: false, parallel_with: null };
  expect(resolvePhaseActor(phase), 'Internal skill infers skill actor').toBe('skill');
});

test('workspace workflow posture parses only the closed schema vocabulary', () => {
  const accepted = [
    'not_started',
    'initializing',
    'ready',
    'phase_active',
    'phase_review',
    'blocked',
    'failed',
    'completed',
    'awaiting_operator_resume'
  ];
  for (const workflowState of accepted) {
    const snapshot = parseWorkspaceStateSnapshot(`---\nmode: blueprint\nworkflow_state: ${workflowState}\n---`, 'state.md');
    expect(snapshot?.workflowState, `Accepted workflow posture ${workflowState}`).toBe(workflowState);
  }
  expect(parseWorkspaceStateSnapshot('---\nmode: blueprint\nworkflow_state: future_state\n---', 'state.md')?.workflowState ?? null, 'Unknown workflow posture').toBeNull();
  expect(parseWorkspaceStateSnapshot('---\nmode: blueprint\n---', 'state.md')?.workflowState ?? null, 'Missing workflow posture').toBeNull();
});

// ============================================================================
// Tests: parseBlueprintPhases
// ============================================================================

console.log('\nparseBlueprintPhases:');

test('parses local-business-website blueprint', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  const phases = parseBlueprintPhases('local-business-website');
  expect(phases, 'Should parse real blueprint').not.toBeNull();
  if (!phases) throw new Error('unreachable');

  assertLocalBusinessOpening(phases);

  expect(phases[1].name, 'Phase 1 name').toBe('info-gathering');
  expect(phases[1].skill, 'Phase 1 skill').toBe('manual');
  expect(phases[1].checkpoint, 'Phase 1 checkpoint').toBe(true);
  expect(phases[1].actor, 'Phase 1 explicit actor').toBe('user');

  const mockups = phases.find(p => p.name === 'mockups');
  expect(mockups, 'Mockups phase exists').not.toBeNull();
  if (!mockups) throw new Error('unreachable');
  expect(mockups.route, 'Mockups phase carries no route until blueprint conversion').toBe(undefined);

  const dataExtraction = phases.find(p => p.name === 'development-data-extraction');
  expect(dataExtraction, 'data-extraction sub-phase exists').not.toBeNull();
  if (dataExtraction) {
    expect(dataExtraction.scope, 'data-extraction scope').toBe('data-extraction');
  }

  const componentBuild = phases.find(p => p.name === 'development-component-build');
  expect(componentBuild, 'component-build sub-phase exists').not.toBeNull();
  if (componentBuild) {
    expect(componentBuild.parallel_with, 'component-build parallel-with').toBe('development-data-extraction');
  }

  const renderVerify = phases.find(p => p.name === 'development-render-verify');
  expect(renderVerify, 'development-render-verify phase exists').not.toBeNull();
  if (renderVerify) {
    expect(renderVerify.skill, 'development-render-verify skill').toBe('test-verify');
  }

  const deploymentGoLive = phases.find(p => p.name === 'deployment-go-live');
  expect(deploymentGoLive, 'deployment-go-live phase exists').not.toBeNull();
  if (deploymentGoLive) {
    expect(deploymentGoLive.skill, 'deployment-go-live skill').toBe('dev-cf-workers-deploy');
  }

  assertSiteReviewPlacement(phases);

  const seoAuditCall = phases.find(p => p.name === 'seo-audit-call');
  expect(seoAuditCall, 'seo-audit-call phase exists').not.toBeNull();
  if (seoAuditCall) {
    expect(seoAuditCall.skill, 'seo-audit-call skill').toBe('manual');
    expect(seoAuditCall.invokes_blueprint, 'seo-audit-call blueprint target').toBe('seo/technical-seo-audit');
  }
});

test('parses advertising-landing-page blueprint', () => {
  const phases = parseBlueprintPhases('advertising-landing-page');
  expect(phases, 'Should parse real blueprint').not.toBeNull();
  if (!phases) throw new Error('unreachable');

  expect(phases.length, 'Phase count').toBe(28);

  const deploymentPrep = phases.find(p => p.name === 'deployment-prep');
  expect(deploymentPrep, 'Deployment prep phase exists').not.toBeNull();
  if (!deploymentPrep) throw new Error('unreachable');
  expect(deploymentPrep.skill, 'Deployment prep skill').toBe('dev-cf-workers-deploy');
  expect(deploymentPrep.scope, 'Deployment prep scope').toBe('prep');

  const deploymentGoLive = phases.find(p => p.name === 'deployment-go-live');
  expect(deploymentGoLive, 'Deployment go-live phase exists').not.toBeNull();
  if (!deploymentGoLive) throw new Error('unreachable');
  expect(deploymentGoLive.skill, 'Deployment go-live skill').toBe('dev-cf-workers-deploy');
  expect(deploymentGoLive.scope, 'Deployment go-live scope').toBe('go_live');
});

test('returns null for non-existent blueprint', () => {
  const phases = parseBlueprintPhases('non-existent-blueprint');
  expect(phases, 'Should return null for missing blueprint').toBeNull();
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
  expect(result, 'Should return result').not.toBeNull();
  if (!result) throw new Error('unreachable');
  expect(result.actor, 'Actor should be user').toBe('user');
  expect(result.phase, 'Phase name').toBe('info-gathering');
  expect(result.phaseIndex, 'Phase index').toBe(1);
  expect(result.blueprint, 'Blueprint name').toBe('local-business-website');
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
  expect(result, 'Should return result from workspace state').not.toBeNull();
  if (!result) throw new Error('unreachable');
  expect(result.actor, 'Actor should come from workspace execution state').toBe('user');
  expect(result.phase, 'Workspace phase name').toBe('info-gathering');
  expect(result.blueprint, 'Workspace blueprint name').toBe('local-business-website');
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
  expect(result, 'Should return result').not.toBeNull();
  if (!result) throw new Error('unreachable');
  expect(result.actor, 'Actor should be system').toBe('system');
  expect(result.phase, 'Phase name').toBe('project-init');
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
  expect(result, 'Should return result').not.toBeNull();
  if (!result) throw new Error('unreachable');
  expect(result.actor, 'Actor should be skill').toBe('skill');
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
  expect(result, 'Should return null when not in Blueprint mode').toBeNull();
});

test('returns null when state.md missing', () => {
  activateWorkspace(WEBSITE_WORKSPACE);
  fs.rmSync(WEBSITE_STATE_PATH, { force: true });
  resetWorkspaceCache();
  const result = getCurrentPhaseActor();
  expect(result, 'Should return null when state.md missing').toBeNull();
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
  expect(result, 'Should return null when index missing').toBeNull();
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
  expect(result, 'Should return null when blueprint missing').toBeNull();
});

// ============================================================================
// Cleanup & Summary
// ============================================================================

afterAll(() => {
  cleanupFixture();
});

