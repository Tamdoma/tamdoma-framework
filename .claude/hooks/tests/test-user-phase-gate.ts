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
import { getCurrentPhaseActor } from '../infrastructure/phase-actor';
import { validateOrchestratorWork } from '../validation/validate-orchestrator-work';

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

function assertTrue(actual: unknown, msg: string): void {
  if (!actual) {
    throw new Error(`${msg}: expected truthy value`);
  }
}

function assertNull(actual: unknown, msg: string): void {
  if (actual !== null && actual !== undefined) {
    throw new Error(`${msg}: expected null, got ${JSON.stringify(actual)}`);
  }
}

const ROOT_STATE_PATH = path.join(process.cwd(), '.spec', 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = ROOT_STATE_PATH + '.upg-test-backup';
const WORKSPACE_STATE_PATH = path.join(process.cwd(), '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
const WORKSPACE_STATE_BACKUP = WORKSPACE_STATE_PATH + '.upg-test-backup';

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
  backupFile(WORKSPACE_STATE_PATH, WORKSPACE_STATE_BACKUP);
}

function restoreState(): void {
  restoreFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  restoreFile(WORKSPACE_STATE_PATH, WORKSPACE_STATE_BACKUP);
  resetWorkspaceCache();
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, `---
mode: direct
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

backupState();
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

test('detects skill phase in advertising-landing-page deployment prep', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: advertising-landing-page
current_phase_index: 21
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

restoreState();

console.log('\n' + '='.repeat(50));
console.log(`User Phase Gate Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
