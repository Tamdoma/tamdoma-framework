#!/usr/bin/env bun
/**
 * Gate Integration Tests
 *
 * Verifies gates.js unified gate management works correctly.
 * Tests: consumed gates (one-shot), expired gates (TTL), manual gates, legacy migration.
 *
 * How to invoke:
 *   bun .claude/hooks/tests/test-gates-integration.ts
 */

import * as path from 'path';
import {
  createGate,
  isGateActive,
  isGateExpired,
  consumeGate,
  clearGate,
  fromLegacyFormat,
  toLegacyFormat,
  GATE_TYPES,
  GATE_STATUS
} from '../infrastructure/gates';

// ANSI colors
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  dim: '\x1b[2m'
};

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`${colors.green}✓${colors.reset} ${name}`);
    passed++;
  } catch (e) {
    console.log(`${colors.red}✗${colors.reset} ${name}`);
    console.log(`  ${colors.dim}→ ${(e as Error).message}${colors.reset}`);
    failed++;
  }
}

function assertEqual(actual: any, expected: any, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

function assertTrue(value: any, message: string): void {
  if (!value) {
    throw new Error(`${message}: expected truthy, got ${value}`);
  }
}

function assertFalse(value: any, message: string): void {
  if (value) {
    throw new Error(`${message}: expected falsy, got ${value}`);
  }
}

// ============================================================================
// GATE CREATION TESTS
// ============================================================================

console.log('\nGate Creation Tests');
console.log('-------------------');

test('createGate: spawn_gate has correct structure', () => {
  const gate = createGate('spawn_gate', { skill: 'test-skill' });
  assertEqual(gate.type, 'spawn_gate', 'type');
  assertEqual(gate.status, GATE_STATUS.ACTIVE, 'status');
  assertEqual(gate.clearOn, 'consumed', 'clearOn');
  assertTrue(gate.createdAt > 0, 'createdAt');
  assertTrue(gate.expiresAt > gate.createdAt, 'expiresAt > createdAt');
  assertEqual(gate.metadata.skill, 'test-skill', 'metadata.skill');
});

test('createGate: checkpoint_gate has no TTL (manual clear)', () => {
  const gate = createGate('checkpoint_gate', { phase: 'test-phase' });
  assertEqual(gate.type, 'checkpoint_gate', 'type');
  assertEqual(gate.clearOn, 'manual', 'clearOn');
  assertEqual(gate.expiresAt, null, 'expiresAt should be null');
});

test('createGate: spawn_gate is consumed type with TTL', () => {
  const gate = createGate('spawn_gate', { skill: 'test-skill' });
  assertEqual(gate.clearOn, 'consumed', 'clearOn');
  assertTrue(gate.expiresAt !== null, 'expiresAt should be set');
});

test('createGate: unknown gate type throws', () => {
  try {
    createGate('invalid_gate' as any, {});
    throw new Error('Should have thrown');
  } catch (e) {
    assertTrue((e as Error).message.includes('Unknown gate type'), 'error message');
  }
});

// ============================================================================
// CONSUMED GATE TESTS (one-shot)
// ============================================================================

console.log('\nConsumed Gate Tests (one-shot)');
console.log('------------------------------');

test('consumeGate: spawn_gate clears after first use', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  assertTrue(isGateActive(gate), 'gate should be active');

  const consumed = consumeGate(gate);
  assertEqual(consumed.status, GATE_STATUS.CONSUMED, 'status after consume');
  assertFalse(isGateActive(consumed), 'consumed gate should not be active');
});

test('consumeGate: manual gate cannot be consumed', () => {
  const gate = createGate('checkpoint_gate', { phase: 'test' });
  try {
    consumeGate(gate);
    throw new Error('Should have thrown');
  } catch (e) {
    assertTrue((e as Error).message.includes('cannot be consumed'), 'error message');
  }
});

// ============================================================================
// EXPIRED GATE TESTS (TTL)
// ============================================================================

console.log('\nExpired Gate Tests (TTL)');
console.log('------------------------');

test('isGateExpired: fresh consumed gate is not expired', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  assertFalse(isGateExpired(gate), 'fresh gate should not be expired');
});

test('isGateExpired: gate with past expiresAt is expired', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  // Manually set expiresAt to past
  (gate as any).expiresAt = Date.now() - 1000;
  assertTrue(isGateExpired(gate), 'gate with past expiresAt should be expired');
});

test('isGateActive: expired gate returns false', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  // Manually set expiresAt to past
  (gate as any).expiresAt = Date.now() - 1000;
  assertFalse(isGateActive(gate), 'expired gate should not be active');
});

test('isGateExpired: gate without TTL never expires', () => {
  const gate = createGate('checkpoint_gate', { phase: 'test' });
  assertEqual(gate.expiresAt, null, 'checkpoint_gate should have no TTL');
  assertFalse(isGateExpired(gate), 'gate without TTL should not expire');
});

// ============================================================================
// MANUAL GATE TESTS
// ============================================================================

console.log('\nManual Gate Tests');
console.log('-----------------');

test('clearGate: checkpoint_gate persists until explicit clear', () => {
  const gate = createGate('checkpoint_gate', { phase: 'test' });
  assertTrue(isGateActive(gate), 'gate should be active');

  const cleared = clearGate(gate, 'user approved');
  assertEqual(cleared.status, GATE_STATUS.CLEARED, 'status after clear');
  assertEqual(cleared.clearReason, 'user approved', 'clearReason');
  assertFalse(isGateActive(cleared), 'cleared gate should not be active');
});

test('clearGate: pending_halt requires manual clear', () => {
  const gate = createGate('pending_halt', { skill: 'test' });
  assertEqual(gate.clearOn, 'manual', 'pending_halt clearOn');
  assertTrue(isGateActive(gate), 'gate should be active');

  const cleared = clearGate(gate);
  assertEqual(cleared.status, GATE_STATUS.CLEARED, 'status after clear');
});

// ============================================================================
// LEGACY FORMAT MIGRATION TESTS
// ============================================================================

console.log('\nLegacy Format Migration Tests');
console.log('-----------------------------');

test('fromLegacyFormat: spawn_gate migration (awaiting proceed)', () => {
  const legacy = {
    skill: 'test-skill',
    awaitingProceed: true,
    createdAt: Date.now() - 5000,
    proceedConfirmedAt: null
  };

  const gate = fromLegacyFormat('spawn_gate', legacy);
  assertEqual(gate.type, 'spawn_gate', 'type');
  assertEqual(gate.status, GATE_STATUS.ACTIVE, 'status');
  assertEqual(gate.metadata.skill, 'test-skill', 'metadata.skill');
});

test('fromLegacyFormat: spawn_gate migration (proceed confirmed)', () => {
  const legacy = {
    skill: 'test-skill',
    awaitingProceed: false,
    createdAt: Date.now() - 5000,
    proceedConfirmedAt: Date.now() - 1000
  };

  const gate = fromLegacyFormat('spawn_gate', legacy);
  assertEqual(gate.status, GATE_STATUS.CONSUMED, 'status should be consumed');
});

test('fromLegacyFormat: null legacy returns null', () => {
  const gate = fromLegacyFormat('spawn_gate', null);
  assertEqual(gate, null, 'null legacy should return null');
});

test('toLegacyFormat: consumed spawn_gate conversion', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  const consumed = consumeGate(gate);
  const legacy = toLegacyFormat(consumed);

  assertEqual(legacy.awaitingProceed, false, 'awaitingProceed false');
  assertTrue((legacy.proceedConfirmedAt as number) > 0, 'proceedConfirmedAt set');
});

// ============================================================================
// EDGE CASES
// ============================================================================

console.log('\nEdge Case Tests');
console.log('---------------');

test('isGateActive: null gate returns false', () => {
  assertFalse(isGateActive(null), 'null gate should not be active');
});

test('isGateExpired: null gate returns false', () => {
  assertFalse(isGateExpired(null), 'null gate should not be expired');
});

test('consumeGate: null gate returns null', () => {
  assertEqual(consumeGate(null), null, 'consuming null should return null');
});

test('clearGate: null gate returns null', () => {
  assertEqual(clearGate(null), null, 'clearing null should return null');
});

test('gate with PENDING status is active', () => {
  const gate = createGate('spawn_gate', { skill: 'test' }, GATE_STATUS.PENDING);
  assertTrue(isGateActive(gate), 'PENDING status should be considered active');
});

// ============================================================================
// SUMMARY
// ============================================================================

console.log('\n' + '='.repeat(40));
const statusColor = failed === 0 ? colors.green : colors.red;
console.log(`${statusColor}Tests: ${passed} passed, ${failed} failed${colors.reset}`);
process.exit(failed > 0 ? 1 : 0);
