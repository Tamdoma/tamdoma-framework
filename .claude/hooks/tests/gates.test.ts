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

test('createGate: parallel_override is consumed type with TTL', () => {
  const gate = createGate('parallel_override', { mode: 'allow_sequential' });
  expect(gate.type, 'type').toBe('parallel_override');
  expect(gate.status, 'status').toBe(GATE_STATUS.ACTIVE);
  expect(gate.clearOn, 'clearOn').toBe('consumed');
  expect(gate.createdAt > 0, 'createdAt').toBe(true);
  expect(gate.expiresAt! > gate.createdAt, 'expiresAt > createdAt').toBe(true);
  expect(gate.metadata.mode, 'metadata.mode').toBe('allow_sequential');
});

test('createGate: checkpoint_gate has no TTL (manual clear)', () => {
  const gate = createGate('checkpoint_gate', { phase: 'test-phase' });
  expect(gate.type, 'type').toBe('checkpoint_gate');
  expect(gate.clearOn, 'clearOn').toBe('manual');
  expect(gate.expiresAt, 'expiresAt should be null').toBeNull();
});

test('createGate: unknown gate type throws', () => {
  expect(() => createGate('invalid_gate' as any, {})).toThrow('Unknown gate type');
});

test('consumeGate: parallel_override clears after first use', () => {
  const gate = createGate('parallel_override', { mode: 'allow_sequential' });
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
  const gate = createGate('parallel_override', { mode: 'allow_sequential' });
  expect(isGateExpired(gate), 'fresh gate should not be expired').toBe(false);
});

test('isGateExpired: gate with past expiresAt is expired', () => {
  const gate = createGate('parallel_override', { mode: 'allow_sequential' });
  // Manually set expiresAt to past
  (gate as any).expiresAt = Date.now() - 1000;
  expect(isGateExpired(gate), 'gate with past expiresAt should be expired').toBe(true);
});

test('isGateActive: expired gate returns false', () => {
  const gate = createGate('parallel_override', { mode: 'allow_sequential' });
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

test('fromLegacyFormat: null legacy returns null', () => {
  const gate = fromLegacyFormat('parallel_override', null);
  expect(gate, 'null legacy should return null').toBeNull();
});

test('toLegacyFormat: consumed parallel_override conversion', () => {
  const gate = createGate('parallel_override', { mode: 'allow_sequential' });
  const consumed = consumeGate(gate);
  const legacy = toLegacyFormat(consumed);

  expect(legacy.status, 'status should be consumed').toBe(GATE_STATUS.CONSUMED);
  expect(legacy.mode, 'metadata rides through').toBe('allow_sequential');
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
  const gate = createGate('parallel_override', { mode: 'allow_sequential' }, GATE_STATUS.PENDING);
  expect(isGateActive(gate), 'PENDING status should be considered active').toBe(true);
});
