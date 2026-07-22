#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { test, finish } from './harness/test-harness';
import { assertDeepEqual, assertEqual } from './harness/asserts';

const libraryInjectionRule = require('../infrastructure/enforcement/rules/library-injection').default;
const spawnGateRule = require('../infrastructure/enforcement/rules/spawn-gate').default;

const REPOSITORY_ROOT = path.resolve(__dirname, '../../..');
const VOCABULARY_SCOPES = ['.claude/hooks', '.claude/schemas', '.claude/workflow', '.claude/skills'] as const;
const TEXT_EXTENSIONS = new Set(['.ts', '.js', '.cjs', '.mjs', '.md', '.yaml', '.yml', '.json', '.toml', '.txt']);
const LEGACY_TOKEN = String.fromCharCode(84, 97, 115, 107);
const LEGACY_TOKEN_PATTERN = new RegExp(`\\b${LEGACY_TOKEN}\\b`, 'g');
const ALLOWED_LEGACY_LINES: Readonly<Record<string, readonly RegExp[]>> = {
  '.claude/hooks/tests/test-agent-lane-scope-tripwires.ts': [/matcher ===/],
  '.claude/hooks/tests/test-normalize-agent-canonicalization.ts': [
    /normalizeInvocation\(/,
    /legacy .* input is not specially handled/,
    /legacy tool remains unrecognized input data/
  ],
  '.claude/skills/_shared/craftsmanship.md': [/Do Exactly Your/],
  '.claude/skills/_shared/libraries/humanizer-contract/SKILL.md': [/^## Your/],
  '.claude/skills/_shared/libraries/impeccable-design-contract/reference/cognitive-load.md': [
    /Intrinsic Load:/,
    /Multi-.* Demand/
  ],
  '.claude/skills/_shared/libraries/impeccable-design-contract/reference/heuristics-scoring.md': [/-focused organization/],
  '.claude/skills/_shared/libraries/impeccable-design-contract/reference/shape.md': [/-scoped/],
  '.claude/skills/_shared/subroutines/detection/placeholder-scanning.md': [/to complete/],
  '.claude/workflow/orchestrator/invoke-contract.md': [/^Rename history:/]
};

function collectTextFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectTextFiles(entryPath);
    return TEXT_EXTENSIONS.has(path.extname(entry.name)) ? [entryPath] : [];
  });
}

function auditLegacyVocabulary(): { violations: string[]; missingAllowlistEntries: string[] } {
  const seenAllowlistEntries = new Set<string>();
  const violations: string[] = [];
  for (const scope of VOCABULARY_SCOPES) {
    for (const filePath of collectTextFiles(path.join(REPOSITORY_ROOT, scope))) {
      const relativePath = path.relative(REPOSITORY_ROOT, filePath).replaceAll('\\', '/');
      const allowedPatterns = ALLOWED_LEGACY_LINES[relativePath] || [];
      const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
      lines.forEach((line, index) => {
        const tokenCount = Array.from(line.matchAll(LEGACY_TOKEN_PATTERN)).length;
        if (tokenCount === 0) return;
        const matchingIndexes = allowedPatterns
          .map((pattern, patternIndex) => pattern.test(line) ? patternIndex : -1)
          .filter((patternIndex) => patternIndex >= 0);
        if (tokenCount !== 1 || matchingIndexes.length !== 1) {
          violations.push(`${relativePath}:${index + 1}: ${line.trim()}`);
          return;
        }
        seenAllowlistEntries.add(`${relativePath}:${matchingIndexes[0]}`);
      });
    }
  }
  const missingAllowlistEntries = Object.entries(ALLOWED_LEGACY_LINES).flatMap(([relativePath, patterns]) =>
    patterns.flatMap((_pattern, patternIndex) =>
      seenAllowlistEntries.has(`${relativePath}:${patternIndex}`) ? [] : [`${relativePath}:${patternIndex}`]
    )
  );
  return { violations, missingAllowlistEntries };
}

console.log('Agent Lane Scope Tripwire Tests');
console.log('==============================\n');

test('library-injection remains scoped to Agent only', () => {
  assertDeepEqual(libraryInjectionRule.appliesTo.tools, ['Agent'], 'library-injection tools');
});

test('spawn-gate remains scoped to Agent only', () => {
  assertDeepEqual(spawnGateRule.appliesTo.tools, ['Agent'], 'spawn-gate tools');
});

test('settings register exactly one Agent adapter per tool-use phase and no legacy matcher', () => {
  const settings = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../settings.json'), 'utf8')) as {
    hooks: Record<'PreToolUse' | 'PostToolUse', Array<{ matcher?: string; hooks: Array<{ command: string }> }>>;
  };
  const registrations = (phase: 'PreToolUse' | 'PostToolUse') =>
    settings.hooks[phase].filter((registration) => registration.matcher === 'Agent');

  assertEqual(registrations('PreToolUse').length, 1, 'Agent PreToolUse registration count');
  assertEqual(registrations('PostToolUse').length, 1, 'Agent PostToolUse registration count');
  assertEqual(registrations('PreToolUse')[0].hooks[0].command.includes('/pretool/pretool-agent.ts'), true, 'Agent pretool path');
  assertEqual(registrations('PostToolUse')[0].hooks[0].command.includes('/posttool/posttool-agent.ts'), true, 'Agent posttool path');
  assertEqual(
    [...settings.hooks.PreToolUse, ...settings.hooks.PostToolUse].some((registration) => registration.matcher === 'Task'),
    false,
    'legacy matcher absence'
  );
});

test('repository-wide legacy spawn vocabulary is confined to the explicit allowlist', () => {
  const audit = auditLegacyVocabulary();
  assertDeepEqual(audit.violations, [], 'unexpected legacy spawn vocabulary');
  assertDeepEqual(audit.missingAllowlistEntries, [], 'stale legacy vocabulary allowlist entries');
});

finish();
