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

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { loadRules, listRules, RULE_PRIORITIES } from '../infrastructure/enforcement/engine';
import { runCliHook } from './harness/run-hook';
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

// ============================================================================
// Fail-closed loadRules tests
// ============================================================================

function makeTempRulesDir(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-rules-'));
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content, 'utf8');
  }
  return dir;
}

const VALID_RULE = "module.exports = { id: 'pending-log-read', appliesTo: { tools: ['Skill'], phase: 'pre' }, run: () => null };\n";

test('throws when the rules directory does not exist', () => {
  const missing = path.join(os.tmpdir(), 'engine-rules-missing-' + process.pid + '-' + Date.now());
  expect(() => loadRules(missing)).toThrow(missing);
});

test('throws naming the file and cause when a rule file throws on load', () => {
  const dir = makeTempRulesDir({ 'broken-rule.ts': "throw new Error('boom-import');\n" });
  expect(() => loadRules(dir)).toThrow(/broken-rule\.ts/);
  expect(() => loadRules(dir)).toThrow(/boom-import/);
});

test('throws naming the file and id when a rule id is not registered', () => {
  const dir = makeTempRulesDir({
    'rogue.ts': "module.exports = { id: 'rogue-rule', appliesTo: {}, run: () => null };\n"
  });
  expect(() => loadRules(dir)).toThrow(/rogue\.ts/);
  expect(() => loadRules(dir)).toThrow(/rogue-rule/);
});

test('throws naming the file and id when a rule has no run function', () => {
  const dir = makeTempRulesDir({
    'no-run.ts': "module.exports = { id: 'pending-log-read', appliesTo: {} };\n"
  });
  expect(() => loadRules(dir)).toThrow(/no-run\.ts/);
  expect(() => loadRules(dir)).toThrow(/pending-log-read/);
});

test('throws naming the id when two files export the same rule id', () => {
  const dir = makeTempRulesDir({
    'first.ts': VALID_RULE,
    'second.ts': VALID_RULE
  });
  expect(() => loadRules(dir)).toThrow(/pending-log-read/);
});

test('throws naming registered ids absent from the directory', () => {
  const dir = makeTempRulesDir({ 'only-one.ts': VALID_RULE });
  expect(() => loadRules(dir)).toThrow(/checkpoint-gate/);
});

test('pretool-skill exits 2 and names the broken rule file on stderr', () => {
  const rulesDir = makeTempRulesDir({ 'broken-rule.ts': "throw new Error('boom-import');\n" });
  const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-e2e-spec-'));
  const result = runCliHook('pretool/pretool-skill.ts', {
    tool_name: 'Skill',
    tool_input: { skill: 'admin-factory-update' },
    session_id: 'test'
  }, {
    env: { TAMDOMA_RULES_DIR: rulesDir, TAMDOMA_TEST_SPEC_ROOT: specRoot }
  });
  expect(result.exitCode, 'expected exit 2, got ' + result.exitCode + ' stderr=' + result.stderr).toBe(2);
  expect(result.stderr).toContain('broken-rule.ts');
});

