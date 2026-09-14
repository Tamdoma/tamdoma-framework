/**
 * Gate Tests
 *
 * Covers surviving gate surface: isGateActive, fromLegacyFormat, TTL constants.
 * Gates are built as literals.
 */

import { expect, test } from 'bun:test';
import {
  isGateActive,
  fromLegacyFormat,
  GATE_STATUS,
  type Gate
} from '../infrastructure/gates';
import {
  PENDING_HALT_TTL_MS,
  PARALLEL_OVERRIDE_TTL_MS
} from '../infrastructure/hook-state-gates';

test('isGateActive: active gate returns true', () => {
  const gate: Gate = {
    type: 'parallel_override',
    status: GATE_STATUS.ACTIVE,
    clearOn: 'consumed',
    createdAt: Date.now(),
    expiresAt: Date.now() + 60000,
    metadata: {}
  };
  expect(isGateActive(gate), 'active gate should be active').toBe(true);
});

test('isGateActive: expired gate returns false', () => {
  const gate: Gate = {
    type: 'parallel_override',
    status: GATE_STATUS.ACTIVE,
    clearOn: 'consumed',
    createdAt: Date.now() - 60000,
    expiresAt: Date.now() - 1000,
    metadata: {}
  };
  expect(isGateActive(gate), 'expired gate should not be active').toBe(false);
});

test('isGateActive: consumed gate returns false', () => {
  const gate: Gate = {
    type: 'parallel_override',
    status: GATE_STATUS.CONSUMED,
    clearOn: 'consumed',
    createdAt: Date.now(),
    expiresAt: Date.now() + 60000,
    metadata: {}
  };
  expect(isGateActive(gate), 'consumed gate should not be active').toBe(false);
});

test('isGateActive: null gate returns false', () => {
  expect(isGateActive(null), 'null gate should not be active').toBe(false);
});

test('isGateActive: pending gate returns true', () => {
  const gate: Gate = {
    type: 'parallel_override',
    status: GATE_STATUS.PENDING,
    clearOn: 'consumed',
    createdAt: Date.now(),
    expiresAt: Date.now() + 60000,
    metadata: {}
  };
  expect(isGateActive(gate), 'PENDING status should be considered active').toBe(true);
});

test('fromLegacyFormat: null legacy returns null', () => {
  const gate = fromLegacyFormat('parallel_override', null);
  expect(gate, 'null legacy should return null').toBeNull();
});

test('TTL constants resolve to expected values', () => {
  expect(PENDING_HALT_TTL_MS, 'pending halt TTL').toBe(1800000);
  expect(PARALLEL_OVERRIDE_TTL_MS, 'parallel override TTL').toBe(300000);
});
