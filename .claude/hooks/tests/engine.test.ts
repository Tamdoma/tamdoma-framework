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
const expectedOrder = Object.keys(RULE_PRIORITIES);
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

test('rules are returned in registered priority order', () => {
  expect(rules.map(r => r.id)).toEqual(expectedOrder);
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

const SHIPPED_RULES_DIR = path.resolve(__dirname, '..', 'infrastructure', 'enforcement', 'rules');

function makeTempRulesDir(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-rules-'));
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content, 'utf8');
  }
  return dir;
}

// A temp rules dir where each registered id's file re-exports the real shipped
// rule module by absolute path, so the real rule (with its relative imports)
// is what loads. Overrides replace or drop registered files for fault cases.
function makeRegisteredRulesDir(overrides: Record<string, string | null> = {}): string {
  const files: Record<string, string> = {};
  for (const id of expectedOrder) {
    files[`${id}.ts`] = `module.exports = require(${JSON.stringify(path.join(SHIPPED_RULES_DIR, id + '.ts'))});\n`;
  }
  for (const [name, content] of Object.entries(overrides)) {
    if (content === null) {
      delete files[name];
    } else {
      files[name] = content;
    }
  }
  return makeTempRulesDir(files);
}

const RULE_INPUT = {
  tool_name: 'Skill',
  tool_input: { skill: 'admin-factory-update' },
  session_id: 'test'
};

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');

// Hook children resolve the repo root from CLAUDE_PROJECT_DIR, which sibling
// test files pin at module scope; pin it per call so these e2e runs are
// hermetic whatever file order bun picks.
function runPretoolSkill(rulesDir: string) {
  const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-e2e-spec-'));
  return runCliHook('pretool/pretool-skill.ts', RULE_INPUT, {
    env: {
      TAMDOMA_RULES_DIR: rulesDir,
      TAMDOMA_TEST_SPEC_ROOT: specRoot,
      CLAUDE_PROJECT_DIR: REPO_ROOT
    }
  });
}

test('a stray .ts file is never loaded and its top level never runs', () => {
  const marker = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'engine-marker-')), 'stray-ran');
  const rulesDir = makeRegisteredRulesDir({
    'stray.ts': `require('fs').writeFileSync(${JSON.stringify(marker)}, 'ran');\n`
  });
  const loaded = loadRules(rulesDir);
  expect(loaded.map(r => r.id)).toEqual(expectedOrder);
  expect(fs.existsSync(marker), 'stray.ts top level ran during loadRules').toBe(false);

  const result = runPretoolSkill(rulesDir);
  expect(result.exitCode, 'expected exit 0, got ' + result.exitCode + ' stderr=' + result.stderr).toBe(0);
  expect(fs.existsSync(marker), 'stray.ts top level ran during pretool-skill').toBe(false);
});

test('throws when the rules directory does not exist', () => {
  const missing = path.join(os.tmpdir(), 'engine-rules-missing-' + process.pid + '-' + Date.now());
  expect(() => loadRules(missing)).toThrow(missing);
});

test('throws naming the file and id when a registered rule file is missing', () => {
  const dir = makeRegisteredRulesDir({ 'checkpoint-gate.ts': null });
  expect(() => loadRules(dir)).toThrow(/checkpoint-gate\.ts/);
  expect(() => loadRules(dir)).toThrow(/checkpoint-gate/);
});

const FAILURE_VARIANTS: Array<{ name: string; file: Record<string, string>; patterns: RegExp[] }> = [
  {
    name: 'throws on load',
    file: { 'checkpoint-gate.ts': "throw new Error('boom-import');\n" },
    patterns: [/checkpoint-gate\.ts/, /boom-import/]
  },
  {
    name: 'exports a different id',
    file: { 'checkpoint-gate.ts': "module.exports = { id: 'different-id', appliesTo: {}, run: () => null };\n" },
    patterns: [/checkpoint-gate\.ts/, /different-id/]
  },
  {
    name: 'has no run function',
    file: { 'checkpoint-gate.ts': "module.exports = { id: 'checkpoint-gate', appliesTo: {} };\n" },
    patterns: [/checkpoint-gate\.ts/, /checkpoint-gate/]
  }
];

for (const variant of FAILURE_VARIANTS) {
  test(`throws naming the file and id when a registered rule ${variant.name}`, () => {
    const dir = makeRegisteredRulesDir(variant.file);
    for (const pattern of variant.patterns) {
      expect(() => loadRules(dir)).toThrow(pattern);
    }
    const result = runPretoolSkill(dir);
    expect(result.exitCode, 'expected exit 2, got ' + result.exitCode + ' stderr=' + result.stderr).toBe(2);
    expect(result.stderr).toContain('checkpoint-gate.ts');
  });
}

test('pretool-skill exits 2 naming the missing registered rule file on stderr', () => {
  const rulesDir = makeRegisteredRulesDir({ 'checkpoint-gate.ts': null });
  const result = runPretoolSkill(rulesDir);
  expect(result.exitCode, 'expected exit 2, got ' + result.exitCode + ' stderr=' + result.stderr).toBe(2);
  expect(result.stderr).toContain('checkpoint-gate.ts');
});

// ============================================================================
// Shipped-folder membership tests
// ============================================================================

// Basenames of .ts files in dir with no RULE_PRIORITIES entry; the check the
// shipped-folder test runs, so adding a file without registering it fails here
// in the framework, not in consumers.
function unregisteredRuleFiles(dir: string): string[] {
  const registered = new Set(expectedOrder);
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.ts'))
    .filter(f => !registered.has(f.replace(/\.ts$/, '')));
}

test('every shipped rules file is a registered rule', () => {
  const unregistered = unregisteredRuleFiles(SHIPPED_RULES_DIR);
  expect(unregistered, 'shipped .ts files with no RULE_PRIORITIES entry: ' + unregistered.join(', ')).toEqual([]);
});

test('the shipped-folder check fails on a planted rules/stray.ts in a copy', () => {
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-shipped-copy-'));
  fs.cpSync(SHIPPED_RULES_DIR, copy, { recursive: true });
  fs.writeFileSync(path.join(copy, 'stray.ts'), "module.exports = { id: 'stray', appliesTo: {}, run: () => null };\n");
  expect(unregisteredRuleFiles(copy)).toEqual(['stray.ts']);
});

