/**
 * Gate Integration Tests
 *
 * Verifies gates.js unified gate management works correctly.
 * Tests: consumed gates (one-shot), expired gates (TTL), manual gates, legacy migration.
 */

import { expect, test } from 'bun:test';
import {
  createGate,
  isGateActive,
  isGateExpired,
  consumeGate,
  clearGate,
  fromLegacyFormat,
  toLegacyFormat,
  GATE_STATUS
} from '../infrastructure/gates';

test('createGate: spawn_gate has correct structure', () => {
  const gate = createGate('spawn_gate', { skill: 'test-skill' });
  expect(gate.type, 'type').toBe('spawn_gate');
  expect(gate.status, 'status').toBe(GATE_STATUS.ACTIVE);
  expect(gate.clearOn, 'clearOn').toBe('consumed');
  expect(gate.createdAt > 0, 'createdAt').toBe(true);
  expect(gate.expiresAt! > gate.createdAt, 'expiresAt > createdAt').toBe(true);
  expect(gate.metadata.skill, 'metadata.skill').toBe('test-skill');
});

test('createGate: checkpoint_gate has no TTL (manual clear)', () => {
  const gate = createGate('checkpoint_gate', { phase: 'test-phase' });
  expect(gate.type, 'type').toBe('checkpoint_gate');
  expect(gate.clearOn, 'clearOn').toBe('manual');
  expect(gate.expiresAt, 'expiresAt should be null').toBeNull();
});

test('createGate: spawn_gate is consumed type with TTL', () => {
  const gate = createGate('spawn_gate', { skill: 'test-skill' });
  expect(gate.clearOn, 'clearOn').toBe('consumed');
  expect(gate.expiresAt !== null, 'expiresAt should be set').toBe(true);
});

test('createGate: unknown gate type throws', () => {
  expect(() => createGate('invalid_gate' as any, {})).toThrow('Unknown gate type');
});

test('consumeGate: spawn_gate clears after first use', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  expect(isGateActive(gate), 'gate should be active').toBe(true);

  const consumed = consumeGate(gate);
  expect(consumed.status, 'status after consume').toBe(GATE_STATUS.CONSUMED);
  expect(isGateActive(consumed), 'consumed gate should not be active').toBe(false);
});

test('consumeGate: manual gate cannot be consumed', () => {
  const gate = createGate('checkpoint_gate', { phase: 'test' });
  expect(() => consumeGate(gate)).toThrow('cannot be consumed');
});

test('isGateExpired: fresh consumed gate is not expired', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  expect(isGateExpired(gate), 'fresh gate should not be expired').toBe(false);
});

test('isGateExpired: gate with past expiresAt is expired', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  // Manually set expiresAt to past
  (gate as any).expiresAt = Date.now() - 1000;
  expect(isGateExpired(gate), 'gate with past expiresAt should be expired').toBe(true);
});

test('isGateActive: expired gate returns false', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  // Manually set expiresAt to past
  (gate as any).expiresAt = Date.now() - 1000;
  expect(isGateActive(gate), 'expired gate should not be active').toBe(false);
});

test('isGateExpired: gate without TTL never expires', () => {
  const gate = createGate('checkpoint_gate', { phase: 'test' });
  expect(gate.expiresAt, 'checkpoint_gate should have no TTL').toBeNull();
  expect(isGateExpired(gate), 'gate without TTL should not expire').toBe(false);
});

test('clearGate: checkpoint_gate persists until explicit clear', () => {
  const gate = createGate('checkpoint_gate', { phase: 'test' });
  expect(isGateActive(gate), 'gate should be active').toBe(true);

  const cleared = clearGate(gate, 'user approved');
  expect(cleared.status, 'status after clear').toBe(GATE_STATUS.CLEARED);
  expect(cleared.clearReason, 'clearReason').toBe('user approved');
  expect(isGateActive(cleared), 'cleared gate should not be active').toBe(false);
});

test('clearGate: pending_halt requires manual clear', () => {
  const gate = createGate('pending_halt', { skill: 'test' });
  expect(gate.clearOn, 'pending_halt clearOn').toBe('manual');
  expect(isGateActive(gate), 'gate should be active').toBe(true);

  const cleared = clearGate(gate);
  expect(cleared.status, 'status after clear').toBe(GATE_STATUS.CLEARED);
});

test('fromLegacyFormat: spawn_gate migration (awaiting proceed)', () => {
  const legacy = {
    skill: 'test-skill',
    awaitingProceed: true,
    createdAt: Date.now() - 5000,
    proceedConfirmedAt: null
  };

  const gate = fromLegacyFormat('spawn_gate', legacy);
  expect(gate!.type, 'type').toBe('spawn_gate');
  expect(gate!.status, 'status').toBe(GATE_STATUS.ACTIVE);
  expect(gate!.metadata.skill, 'metadata.skill').toBe('test-skill');
});

test('fromLegacyFormat: spawn_gate migration (proceed confirmed)', () => {
  const legacy = {
    skill: 'test-skill',
    awaitingProceed: false,
    createdAt: Date.now() - 5000,
    proceedConfirmedAt: Date.now() - 1000
  };

  const gate = fromLegacyFormat('spawn_gate', legacy);
  expect(gate!.status, 'status should be consumed').toBe(GATE_STATUS.CONSUMED);
});

test('fromLegacyFormat: null legacy returns null', () => {
  const gate = fromLegacyFormat('spawn_gate', null);
  expect(gate, 'null legacy should return null').toBeNull();
});

test('toLegacyFormat: consumed spawn_gate conversion', () => {
  const gate = createGate('spawn_gate', { skill: 'test' });
  const consumed = consumeGate(gate);
  const legacy = toLegacyFormat(consumed);

  expect(legacy.awaitingProceed, 'awaitingProceed false').toBe(false);
  expect((legacy.proceedConfirmedAt as number) > 0, 'proceedConfirmedAt set').toBe(true);
});

test('isGateActive: null gate returns false', () => {
  expect(isGateActive(null), 'null gate should not be active').toBe(false);
});

test('isGateExpired: null gate returns false', () => {
  expect(isGateExpired(null), 'null gate should not be expired').toBe(false);
});

test('consumeGate: null gate returns null', () => {
  expect(consumeGate(null), 'consuming null should return null').toBeNull();
});

test('clearGate: null gate returns null', () => {
  expect(clearGate(null), 'clearing null should return null').toBeNull();
});

test('gate with PENDING status is active', () => {
  const gate = createGate('spawn_gate', { skill: 'test' }, GATE_STATUS.PENDING);
  expect(isGateActive(gate), 'PENDING status should be considered active').toBe(true);
});
