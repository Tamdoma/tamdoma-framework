#!/usr/bin/env bun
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
import { test, finish } from './harness/test-harness';
import { assertEqual, assertTrue } from './harness/asserts';

// ============================================================================
// Tests
// ============================================================================

console.log('\nV2 Engine Smoke Tests');
console.log('='.repeat(50));

const expectedCount = Object.keys(RULE_PRIORITIES).length;
const rules = loadRules();
const listed = listRules();

test(`loads all ${expectedCount} registered rules`, () => {
  assertEqual(rules.length, expectedCount,
    `Rule count mismatch — ${expectedCount - rules.length} rule(s) failed to load`);
});

test('every loaded rule has required fields', () => {
  for (const rule of rules) {
    assertTrue(typeof rule.id === 'string' && rule.id.length > 0,
      `Rule missing id`);
    assertTrue(rule.appliesTo && typeof rule.appliesTo === 'object',
      `Rule ${rule.id} missing appliesTo`);
    assertTrue(typeof rule.run === 'function',
      `Rule ${rule.id} missing run function`);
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
    assertTrue(prev.priority <= curr.priority,
      `Rule ${prev.id} (${prev.priority}) should come before ${curr.id} (${curr.priority})`);
  }
});

test('no duplicate rule IDs', () => {
  const ids = rules.map(r => r.id);
  const unique = new Set(ids);
  assertEqual(ids.length, unique.size, 'Duplicate rule IDs detected');
});

finish();
