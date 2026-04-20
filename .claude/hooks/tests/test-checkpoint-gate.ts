#!/usr/bin/env bun
/**
 * Checkpoint Gate Tests
 *
 * Tests the checkpoint gate enforcement mechanism:
 * - setCheckpointGate creates gate
 * - getCheckpointGate retrieves gate
 * - resolveCheckpointGate updates status
 * - clearCheckpointGate removes gate
 * - Gate persists (no TTL)
 */

import * as path from 'path';
import * as fs from 'fs';

// Setup: Point to test state file to avoid affecting real state
const STATE_DIR = path.join(process.cwd(), '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const BACKUP_PATH = STATE_PATH + '.test-backup';

// Backup existing state before tests
function backupState(): void {
  if (fs.existsSync(STATE_PATH)) {
    fs.copyFileSync(STATE_PATH, BACKUP_PATH);
  }
}

// Restore state after tests
function restoreState(): void {
  if (fs.existsSync(BACKUP_PATH)) {
    fs.copyFileSync(BACKUP_PATH, STATE_PATH);
    fs.unlinkSync(BACKUP_PATH);
  } else if (fs.existsSync(STATE_PATH)) {
    fs.unlinkSync(STATE_PATH);
  }
}

// Clear state for clean test
function clearState(): void {
  if (fs.existsSync(STATE_PATH)) {
    fs.unlinkSync(STATE_PATH);
  }
  // Also clear lock file if exists
  const lockPath = STATE_PATH + '.lock';
  if (fs.existsSync(lockPath)) {
    fs.unlinkSync(lockPath);
  }
}

// Import after setup — hook-state is unconverted, keep as dynamic require with cache clearing
let hookState: any;
function loadModule(): void {
  // Clear require cache to get fresh module
  delete require.cache[require.resolve('../infrastructure/hook-state')];
  hookState = require('../infrastructure/hook-state');
}

// Test results
let passed = 0;
let failed = 0;
const results: Array<{ name: string; status: string; error?: string }> = [];

function test(name: string, fn: () => void): void {
  try {
    clearState();
    loadModule();
    fn();
    passed++;
    results.push({ name, status: 'PASS' });
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    results.push({ name, status: 'FAIL', error: (e as Error).message });
    console.log(`  ✗ ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: any, expected: any, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertNotNull(actual: any, msg: string): void {
  if (actual === null || actual === undefined) {
    throw new Error(`${msg}: expected non-null value`);
  }
}

function assertNull(actual: any, msg: string): void {
  if (actual !== null) {
    throw new Error(`${msg}: expected null, got ${JSON.stringify(actual)}`);
  }
}

function assertTrue(actual: any, msg: string): void {
  if (!actual) {
    throw new Error(`${msg}: expected truthy value`);
  }
}

// ============================================================================
// Tests
// ============================================================================

console.log('\nCheckpoint Gate Tests\n');

backupState();

try {
  // Test 1: setCheckpointGate creates gate with correct structure
  test('setCheckpointGate creates gate', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should exist');
    assertEqual(gate.blueprint, 'local-business-website', 'Blueprint');
    assertEqual(gate.phase, 'wireframes', 'Phase');
    assertEqual(gate.phaseIndex, 4, 'Phase index');
    assertEqual(gate.skill, 'arch-create-wireframe', 'Skill');
    assertEqual(gate.status, 'awaiting_user', 'Initial status');
    assertNotNull(gate.createdAt, 'createdAt should be set');
    assertNull(gate.resolvedAt, 'resolvedAt should be null initially');
  });

  // Test 2: getCheckpointGate returns null when no gate
  test('getCheckpointGate returns null when no gate', () => {
    const gate = hookState.getCheckpointGate();
    assertNull(gate, 'Gate should be null when not set');
  });

  // Test 3: resolveCheckpointGate with 'approve' clears gate
  test('resolveCheckpointGate approve clears gate', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    hookState.resolveCheckpointGate({ action: 'approve' });

    const gate = hookState.getCheckpointGate();
    assertNull(gate, 'Gate should be cleared after approve');
  });

  // Test 4: resolveCheckpointGate with 'review' keeps gate active
  test('resolveCheckpointGate review keeps gate', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    hookState.resolveCheckpointGate({ action: 'review' });

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should still exist');
    assertEqual(gate.status, 'reviewing', 'Status should be reviewing');
    assertNotNull(gate.resolvedAt, 'resolvedAt should be set');
  });

  // Test 5: resolveCheckpointGate with 'changes' keeps gate active
  test('resolveCheckpointGate changes keeps gate', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    hookState.resolveCheckpointGate({ action: 'changes' });

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should still exist');
    assertEqual(gate.status, 'changes_requested', 'Status should be changes_requested');
  });

  // Test 6: resolveCheckpointGate with 'stop' keeps gate active
  test('resolveCheckpointGate stop keeps gate', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    hookState.resolveCheckpointGate({ action: 'stop' });

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should still exist');
    assertEqual(gate.status, 'stopped', 'Status should be stopped');
  });

  // Test 7: clearCheckpointGate removes gate
  test('clearCheckpointGate removes gate', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    hookState.clearCheckpointGate();

    const gate = hookState.getCheckpointGate();
    assertNull(gate, 'Gate should be cleared');
  });

  // Test 8: Gate persists (no TTL expiry)
  test('Gate persists without TTL', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    // Reload module to simulate session restart
    loadModule();

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should persist across module reload');
    assertEqual(gate.phase, 'wireframes', 'Phase should persist');
  });

  // Test 9: resolveCheckpointGate returns null when no gate
  test('resolveCheckpointGate returns null when no gate', () => {
    const result = hookState.resolveCheckpointGate({ action: 'approve' });
    assertNull(result, 'Should return null when no gate');
  });

  // Test 10: Gate can be re-set after approval
  test('Gate can be re-set after approval', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    hookState.resolveCheckpointGate({ action: 'approve' });

    // Set new gate for next phase
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'content-writing',
      phaseIndex: 5,
      skill: 'write-content'
    });

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'New gate should exist');
    assertEqual(gate.phase, 'content-writing', 'New phase');
    assertEqual(gate.status, 'awaiting_user', 'New gate should be awaiting_user');
  });

  // ============================================================================
  // CONSULTANT REQUIRED TESTS (Addendum fixes)
  // ============================================================================

  // Test 11: Duplicate-skill support - scope field preserved
  test('Duplicate-skill: scope field preserved in gate', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'seo-validation',
      phaseIndex: 9,
      skill: 'test-audit-technical-seo',
      scope: 'validation'
    });

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should exist');
    assertEqual(gate.skill, 'test-audit-technical-seo', 'Skill');
    assertEqual(gate.scope, 'validation', 'Scope should be preserved');
    assertEqual(gate.phase, 'seo-validation', 'Phase should be seo-validation not seo-planning');
  });

  // Test 12: Override field exists and is null by default
  test('Override field null by default', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should exist');
    assertEqual(gate.override, null, 'Override should be null by default');
  });

  // Test 13: setCheckpointOverride sets override in hook-state
  test('setCheckpointOverride sets override', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    hookState.setCheckpointOverride('skip');

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should exist');
    assertEqual(gate.override, 'skip', 'Override should be skip');
    assertNotNull(gate.overrideAt, 'overrideAt should be set');
  });

  // Test 14: Override still blocks if not in hook-state (anti-spoofing)
  test('Override requires hook-state entry (anti-spoofing)', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    // Gate has no override set - should still be blocking
    const gate = hookState.getCheckpointGate();
    assertEqual(gate.override, null, 'Override should be null');
    assertEqual(gate.status, 'awaiting_user', 'Status should still be awaiting_user');
    // PreTool would check: hasValidOverride = gate.override === 'skip' && gate.overrideAt
    // This would be false, so spawn would be blocked
    const hasValidOverride = gate.override === 'skip' && gate.overrideAt;
    assertEqual(hasValidOverride, false, 'hasValidOverride should be false without UserPromptSubmit setting it');
  });

  // Test 15: Stop semantics - status is stopped
  test('Stop semantics: status is stopped after D', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    hookState.resolveCheckpointGate({ action: 'stop' });

    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should still exist');
    assertEqual(gate.status, 'stopped', 'Status should be stopped');
    // PreTool would block ALL spawns when status === 'stopped'
  });

  // Test 16: Resume clears stopped gate
  test('Resume clears stopped gate', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    hookState.resolveCheckpointGate({ action: 'stop' });

    // Verify stopped
    let gate = hookState.getCheckpointGate();
    assertEqual(gate.status, 'stopped', 'Should be stopped');

    // Resume
    const result = hookState.resumeCheckpoint();
    assertNotNull(result, 'Resume should return result');
    assertTrue(result.resumed, 'resumed should be true');

    // Gate should be cleared
    gate = hookState.getCheckpointGate();
    assertNull(gate, 'Gate should be cleared after resume');
  });

  // Test 17: Resume does nothing if not stopped
  test('Resume does nothing if not stopped', () => {
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'wireframes',
      phaseIndex: 4,
      skill: 'arch-create-wireframe'
    });

    // Not stopped - still awaiting_user
    const result = hookState.resumeCheckpoint();
    assertNull(result, 'Resume should return null if not stopped');

    // Gate should still exist
    const gate = hookState.getCheckpointGate();
    assertNotNull(gate, 'Gate should still exist');
    assertEqual(gate.status, 'awaiting_user', 'Status should still be awaiting_user');
  });

} finally {
  restoreState();
}

// Summary
console.log(`\nResults: ${passed} passed, ${failed} failed\n`);

if (failed > 0) {
  process.exit(1);
}
