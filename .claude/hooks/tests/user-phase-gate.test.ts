/**
 * User Phase Gate Tests
 *
 * Tests the user-phase-gate enforcement rule logic and
 * validate-orchestrator-work /.spec/shared/business/ blocking:
 * - Blocks during user phase (via getCurrentPhaseActor)
 * - Allows during system phase
 * - Allows during skill phase
 * - Allows when not in Blueprint mode
 * - Allows when state.md missing
 * - Write to /.spec/shared/business/ blocked during user phase
 * - Write to /.spec/shared/business/ allowed during system phase
 */

import * as path from 'path';
import * as fs from 'fs';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('user-phase-gate-');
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

const { getCurrentPhaseActor: resolveCurrentPhaseActor } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { validateOrchestratorWork } = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');

function getCurrentPhaseActor() {
  const resolution = resolveCurrentPhaseActor();
  return resolution.status === 'resolved' ? resolution.value : null;
}

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), `---
mode: blueprint
---
`, 'utf8');
  fs.writeFileSync(ROOT_STATE_PATH, `---
workspace: website
---
`, 'utf8');
  resetWorkspaceCache();
}

function writeWorkspaceState(content: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function removeState(): void {
  if (fs.existsSync(WORKSPACE_STATE_PATH)) {
    fs.unlinkSync(WORKSPACE_STATE_PATH);
  }
  resetWorkspaceCache();
}

console.log('\nUser Phase Gate Tests');
console.log('='.repeat(50));

activateWebsiteWorkspace();

console.log('\nRule Logic (via getCurrentPhaseActor):');

test('detects user phase and would block Agent/Skill', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 1
phase: info-gathering
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo !== null, 'Should detect phase').toBe(true);
  expect(phaseInfo!.actor, 'Actor should be user').toBe('user');
  expect(phaseInfo!.phase, 'Phase name').toBe('info-gathering');
  expect(phaseInfo!.actor === 'user', 'Would trigger block').toBe(true);
});

test('detects system phase and would allow Agent/Skill', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 0
phase: project-init
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo !== null, 'Should detect phase').toBe(true);
  expect(phaseInfo!.actor, 'Actor should be system').toBe('system');
  expect(phaseInfo!.actor !== 'user', 'Would not trigger block').toBe(true);
});

test('detects skill phase and would allow Agent/Skill', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 2
phase: information-architecture
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo !== null, 'Should detect phase').toBe(true);
  expect(phaseInfo!.actor, 'Actor should be skill').toBe('skill');
  expect(phaseInfo!.actor !== 'user', 'Would not trigger block').toBe(true);
});

test('returns null when not in Blueprint mode and would allow', () => {
  writeWorkspaceState(`---
mode: single
blueprint: local-business-website
current_phase_index: 1
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo, 'Should return null').toBeNull();
});

test('returns null when workspace state.md is missing and would allow', () => {
  removeState();
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo, 'Should return null').toBeNull();
});

test('returns invalid-selection instead of null for a broken selected extension', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 0
phase: project-init
selected_extension_ids: [not-offered]
---
`);
  const resolution = resolveCurrentPhaseActor();
  expect(resolution.status, 'Broken selection must remain distinguishable').toBe('invalid-selection');
});

test('detects skill phase in advertising-landing-page deployment prep', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: advertising-landing-page
current_phase_index: 28
phase: deployment-prep
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo !== null, 'Should detect phase').toBe(true);
  expect(phaseInfo!.actor, 'Deployment prep actor should be skill').toBe('skill');
  expect(phaseInfo!.phase, 'Phase name').toBe('deployment-prep');
  expect(phaseInfo!.blueprint, 'Blueprint name').toBe('advertising-landing-page');
});

test('rule registered at priority 13 in engine', () => {
  const enginePath = path.resolve(__dirname, '../infrastructure/enforcement/engine.ts');
  const engineContent = fs.readFileSync(enginePath, 'utf8');
  expect(engineContent.includes("'user-phase-gate': 13"), 'Rule should be at priority 13').toBe(true);
});

console.log('\nOrchestrator Work Validation:');

test('blocks /.spec/shared/business/ write during user phase', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 1
phase: info-gathering
---
`);
  const result = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/business/info.md' });
  expect(result.allowed, 'Should block').toBe(false);
  expect(result.type, 'Block type').toBe('user-phase-write');
});

test('allows /.spec/shared/business/ write during system phase', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 0
phase: project-init
---
`);
  const result = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/business/info.md' });
  expect(result.allowed, 'Should allow during system phase').toBe(true);
});

test('allows /.spec/shared/business/ write when not in Blueprint mode', () => {
  writeWorkspaceState(`---
mode: single
---
`);
  const result = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/goals/conversion.md' });
  expect(result.allowed, 'Should allow when not in Blueprint mode').toBe(true);
});

test('allows /.spec/shared/business/ write when workspace state.md is missing', () => {
  removeState();
  const result = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' });
  expect(result.allowed, 'Should allow when state missing').toBe(true);
});

test('blocks /.spec/shared/business/ write when extension selection is invalid', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 0
phase: project-init
selected_extension_ids: [not-offered]
---
`);
  const result = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' });
  expect(result.allowed, 'Should block invalid composition').toBe(false);
  expect(result.type, 'Should use invalid-selection block type').toBe('extension-selection-invalid');
});

test('still blocks deliverables path during user phase', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 1
phase: info-gathering
---
`);
  const result = validateOrchestratorWork('Write', { file_path: '.spec/architecture/deliverables/ia/test.md' });
  expect(result.allowed, 'Should block deliverables').toBe(false);
});

test('still allows orchestrator paths during user phase', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 1
phase: info-gathering
---
`);
  const result = validateOrchestratorWork('Write', { file_path: '.spec/orchestrator/state.md' });
  expect(result.allowed, 'Should allow orchestrator paths').toBe(true);
});

afterAll(() => {
  cleanupFixture();
});

