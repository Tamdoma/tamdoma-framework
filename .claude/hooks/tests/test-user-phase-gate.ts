#!/usr/bin/env bun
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
import * as os from 'os';
import { test, finish } from './harness/test-harness';
import { assertEqual, assertTrue, assertNull } from './harness/asserts';
import { resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'user-phase-gate-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;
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
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }
  fs.rmSync(tempRoot, { recursive: true });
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

test('detects user phase and would block Task/Skill', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 1
phase: info-gathering
---
`);
  const phaseInfo = getCurrentPhaseActor();
  assertTrue(phaseInfo !== null, 'Should detect phase');
  assertEqual(phaseInfo!.actor, 'user', 'Actor should be user');
  assertEqual(phaseInfo!.phase, 'info-gathering', 'Phase name');
  assertTrue(phaseInfo!.actor === 'user', 'Would trigger block');
});

test('detects system phase and would allow Task/Skill', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 0
phase: project-init
---
`);
  const phaseInfo = getCurrentPhaseActor();
  assertTrue(phaseInfo !== null, 'Should detect phase');
  assertEqual(phaseInfo!.actor, 'system', 'Actor should be system');
  assertTrue(phaseInfo!.actor !== 'user', 'Would not trigger block');
});

test('detects skill phase and would allow Task/Skill', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 2
phase: information-architecture
---
`);
  const phaseInfo = getCurrentPhaseActor();
  assertTrue(phaseInfo !== null, 'Should detect phase');
  assertEqual(phaseInfo!.actor, 'skill', 'Actor should be skill');
  assertTrue(phaseInfo!.actor !== 'user', 'Would not trigger block');
});

test('returns null when not in Blueprint mode and would allow', () => {
  writeWorkspaceState(`---
mode: single
blueprint: local-business-website
current_phase_index: 1
---
`);
  const phaseInfo = getCurrentPhaseActor();
  assertNull(phaseInfo, 'Should return null');
});

test('returns null when workspace state.md is missing and would allow', () => {
  removeState();
  const phaseInfo = getCurrentPhaseActor();
  assertNull(phaseInfo, 'Should return null');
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
  assertEqual(resolution.status, 'invalid-selection', 'Broken selection must remain distinguishable');
});

test('detects skill phase in advertising-landing-page deployment prep', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: advertising-landing-page
current_phase_index: 23
phase: deployment-prep
---
`);
  const phaseInfo = getCurrentPhaseActor();
  assertTrue(phaseInfo !== null, 'Should detect phase');
  assertEqual(phaseInfo!.actor, 'skill', 'Deployment prep actor should be skill');
  assertEqual(phaseInfo!.phase, 'deployment-prep', 'Phase name');
  assertEqual(phaseInfo!.blueprint, 'advertising-landing-page', 'Blueprint name');
});

test('rule registered at priority 13 in engine', () => {
  const enginePath = path.resolve(__dirname, '../infrastructure/enforcement/engine.ts');
  const engineContent = fs.readFileSync(enginePath, 'utf8');
  assertTrue(engineContent.includes("'user-phase-gate': 13"), 'Rule should be at priority 13');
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
  assertEqual(result.allowed, false, 'Should block');
  assertEqual(result.type, 'user-phase-write', 'Block type');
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
  assertEqual(result.allowed, true, 'Should allow during system phase');
});

test('allows /.spec/shared/business/ write when not in Blueprint mode', () => {
  writeWorkspaceState(`---
mode: single
---
`);
  const result = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/goals/conversion.md' });
  assertEqual(result.allowed, true, 'Should allow when not in Blueprint mode');
});

test('allows /.spec/shared/business/ write when workspace state.md is missing', () => {
  removeState();
  const result = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' });
  assertEqual(result.allowed, true, 'Should allow when state missing');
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
  assertEqual(result.allowed, false, 'Should block invalid composition');
  assertEqual(result.type, 'extension-selection-invalid', 'Should use invalid-selection block type');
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
  assertEqual(result.allowed, false, 'Should block deliverables');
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
  assertEqual(result.allowed, true, 'Should allow orchestrator paths');
});

cleanupFixture();

finish();
