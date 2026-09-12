/**
 * V2 Engine Smoke Test
 *
 * Verifies that the v2 enforcement engine can load ALL registered rules
 * at runtime. This catches CJS/ESM interop failures that unit tests miss.
 *
 * What it tests:
 * - All rules in RULE_PRIORITIES can be loaded via require()
 * - Each loaded rule has required fields (id, appliesTo, run)
 * - Rule count matches RULE_PRIORITIES count (no silently skipped rules)
 * - Rules are sorted by priority
 */

import { loadRules, listRules, RULE_PRIORITIES } from '../infrastructure/enforcement/engine';
import { test, expect } from 'bun:test';

// ============================================================================
// Tests
// ============================================================================

console.log('\nV2 Engine Smoke Tests');
console.log('='.repeat(50));

const expectedCount = Object.keys(RULE_PRIORITIES).length;
const rules = loadRules();
const listed = listRules();

test(`loads all ${expectedCount} registered rules`, () => {
  expect(rules.length, `Rule count mismatch — ${expectedCount - rules.length} rule(s) failed to load`).toBe(expectedCount);
});

test('every loaded rule has required fields', () => {
  for (const rule of rules) {
    expect(typeof rule.id === 'string' && rule.id.length > 0, `Rule missing id`).toBe(true);
    expect(rule.appliesTo && typeof rule.appliesTo === 'object', `Rule ${rule.id} missing appliesTo`).toBe(true);
    expect(typeof rule.run === 'function', `Rule ${rule.id} missing run function`).toBe(true);
  }
});

test('all RULE_PRIORITIES entries are present in loaded rules', () => {
  const loadedIds = new Set(rules.map(r => r.id));
  const missing = Object.keys(RULE_PRIORITIES).filter(id => !loadedIds.has(id));
  if (missing.length > 0) {
    throw new Error(`Missing rules: ${missing.join(', ')}`);
  }
});

test('rules are sorted by priority (ascending)', () => {
  for (let i = 1; i < listed.length; i++) {
    const prev = listed[i - 1];
    const curr = listed[i];
    expect(prev.priority <= curr.priority, `Rule ${prev.id} (${prev.priority}) should come before ${curr.id} (${curr.priority})`).toBe(true);
  }
});

test('no duplicate rule IDs', () => {
  const ids = rules.map(r => r.id);
  const unique = new Set(ids);
  expect(ids.length, 'Duplicate rule IDs detected').toBe(unique.size);
});

