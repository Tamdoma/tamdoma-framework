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
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { rootSpecDir } from '../infrastructure/paths';
import { resetHookState } from './harness/index';

// Setup: Point to test state file to avoid affecting real state
const STATE_PATH = path.join(rootSpecDir(), 'orchestrator', '.hook-state.json');
const BACKUP_PATH = STATE_PATH + '.test-backup';

// Restore state after tests
function restoreState(): void {
  if (fs.existsSync(BACKUP_PATH)) {
    fs.copyFileSync(BACKUP_PATH, STATE_PATH);
    fs.unlinkSync(BACKUP_PATH);
  } else if (fs.existsSync(STATE_PATH)) {
    fs.unlinkSync(STATE_PATH);
  }
}

// hook-state is unconverted, keep as dynamic require with cache clearing
let hookState: typeof import('../infrastructure/hook-state');
function loadModule(): void {
  delete require.cache[require.resolve('../infrastructure/hook-state')];
  hookState = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
}

beforeAll(() => {
  if (fs.existsSync(STATE_PATH)) {
    fs.copyFileSync(STATE_PATH, BACKUP_PATH);
  }
});

beforeEach(() => {
  resetHookState();
  loadModule();
});

afterAll(() => {
  restoreState();
});

test('setCheckpointGate creates gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should exist').not.toBeNull();
  expect(gate!.blueprint, 'Blueprint').toBe('local-business-website');
  expect(gate!.phase, 'Phase').toBe('wireframes');
  expect(gate!.phaseIndex, 'Phase index').toBe(4);
  expect(gate!.skill, 'Skill').toBe('arch-create-wireframe');
  expect(gate!.status, 'Initial status').toBe('awaiting_user');
  expect(gate!.createdAt, 'createdAt should be set').not.toBeNull();
  expect(gate!.resolvedAt, 'resolvedAt should be null initially').toBeNull();
});

test('getCheckpointGate returns null when no gate', () => {
  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should be null when not set').toBeNull();
});

test('resolveCheckpointGate approve clears gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.resolveCheckpointGate({ action: 'approve' });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should be cleared after approve').toBeNull();
});

test('resolveCheckpointGate review keeps gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.resolveCheckpointGate({ action: 'review' });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should still exist').not.toBeNull();
  expect(gate!.status, 'Status should be reviewing').toBe('reviewing');
  expect(gate!.resolvedAt, 'resolvedAt should be set').not.toBeNull();
});

test('resolveCheckpointGate changes keeps gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.resolveCheckpointGate({ action: 'changes' });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should still exist').not.toBeNull();
  expect(gate!.status, 'Status should be changes_requested').toBe('changes_requested');
});

test('resolveCheckpointGate stop keeps gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.resolveCheckpointGate({ action: 'stop' });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should still exist').not.toBeNull();
  expect(gate!.status, 'Status should be stopped').toBe('stopped');
});

test('clearCheckpointGate removes gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.clearCheckpointGate();

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should be cleared').toBeNull();
});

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
  expect(gate, 'Gate should persist across module reload').not.toBeNull();
  expect(gate!.phase, 'Phase should persist').toBe('wireframes');
});

test('resolveCheckpointGate returns null when no gate', () => {
  const result = hookState.resolveCheckpointGate({ action: 'approve' });
  expect(result.status, 'Should resolve with no gate').toBe('resolved');
  expect(result.gate, 'Should return null gate').toBeNull();
});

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
  expect(gate, 'New gate should exist').not.toBeNull();
  expect(gate!.phase, 'New phase').toBe('content-writing');
  expect(gate!.status, 'New gate should be awaiting_user').toBe('awaiting_user');
});

test('Duplicate-skill: scope field preserved in gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'seo-validation',
    phaseIndex: 9,
    skill: 'test-audit-technical-seo',
    scope: 'validation'
  });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should exist').not.toBeNull();
  expect(gate!.skill, 'Skill').toBe('test-audit-technical-seo');
  expect(gate!.scope, 'Scope should be preserved').toBe('validation');
  expect(gate!.phase, 'Phase should be seo-validation not seo-planning').toBe('seo-validation');
});

test('Override field null by default', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should exist').not.toBeNull();
  expect(gate!.override, 'Override should be null by default').toBeNull();
});

test('setCheckpointOverride sets override', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.setCheckpointOverride('skip');

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should exist').not.toBeNull();
  expect(gate!.override, 'Override should be skip').toBe('skip');
  expect(gate!.overrideAt, 'overrideAt should be set').not.toBeNull();
});

test('Override requires hook-state entry (anti-spoofing)', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  // Gate has no override set - should still be blocking
  const gate = hookState.getCheckpointGate();
  expect(gate!.override, 'Override should be null').toBeNull();
  expect(gate!.status, 'Status should still be awaiting_user').toBe('awaiting_user');
  // PreTool would check: hasValidOverride = gate.override === 'skip' && gate.overrideAt
  const hasValidOverride = gate!.override === 'skip' && gate!.overrideAt;
  expect(hasValidOverride, 'hasValidOverride should be false without UserPromptSubmit setting it').toBe(false);
});

test('Stop semantics: status is stopped after D', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.resolveCheckpointGate({ action: 'stop' });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should still exist').not.toBeNull();
  expect(gate!.status, 'Status should be stopped').toBe('stopped');
  // PreTool would block ALL spawns when status === 'stopped'
});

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
  expect(gate!.status, 'Should be stopped').toBe('stopped');

  // Resume
  const result = hookState.resumeCheckpoint();
  expect(result, 'Resume should return result').not.toBeNull();
  expect(result!.resumed, 'resumed should be true').toBe(true);

  // Gate should be cleared
  gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should be cleared after resume').toBeNull();
});

test('Resume does nothing if not stopped', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  // Not stopped - still awaiting_user
  const result = hookState.resumeCheckpoint();
  expect(result, 'Resume should return null if not stopped').toBeNull();

  // Gate should still exist
  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should still exist').not.toBeNull();
  expect(gate!.status, 'Status should still be awaiting_user').toBe('awaiting_user');
});
