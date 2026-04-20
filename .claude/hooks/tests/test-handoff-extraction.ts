#!/usr/bin/env bun

const { extractHandoffPathFromText } = require('../infrastructure/handoff');

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failed++;
    console.log(`  ✗ ${name}`);
    console.log(`    Error: ${(error as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

console.log('Handoff Path Extraction Tests');
console.log('=============================');
console.log('');

test('matches root handoff paths', () => {
  const input = 'Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json';
  assertEqual(
    extractHandoffPathFromText(input),
    '/.spec/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json',
    'Root handoff path should be returned verbatim'
  );
});

test('matches workspace handoff paths', () => {
  const input = 'Verify: /.spec/workspaces/website/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json';
  assertEqual(
    extractHandoffPathFromText(input),
    '/.spec/workspaces/website/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json',
    'Workspace handoff path should be returned verbatim'
  );
});

test('normalizes Windows path separators', () => {
  const input = 'Handoff ($ARGUMENTS): \\.spec\\workspaces\\website\\orchestrator\\handoffs\\2026-03-18T10-00-00Z__skill.json';
  assertEqual(
    extractHandoffPathFromText(input),
    '/.spec/workspaces/website/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json',
    'Windows separators should normalize to forward slashes'
  );
});

test('returns null for non-handoff text', () => {
  assertEqual(
    extractHandoffPathFromText('No handoff path is present here'),
    null,
    'Non-handoff text should not match'
  );
});

test('returns null for null input', () => {
  assertEqual(extractHandoffPathFromText(null), null, 'Null input should return null');
});

test('returns null for empty input', () => {
  assertEqual(extractHandoffPathFromText(''), null, 'Empty input should return null');
});

console.log('');
console.log(`Results: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
