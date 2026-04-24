#!/usr/bin/env bun

import * as path from 'path';

const rule = require('../infrastructure/enforcement/rules/library-injection').default;
const { getSkillLibraries } = require('../infrastructure/skill-registry');

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    failed++;
    console.log(`  [FAIL] ${name}`);
    console.log(`    ${(e as Error).message}`);
  }
}

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected ${JSON.stringify(needle)}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertNoBlocks(result: { blocks?: Array<{ code: string }> }): void {
  const blocks = result.blocks || [];
  if (blocks.length > 0) {
    throw new Error(`Expected no blocks, got ${JSON.stringify(blocks)}`);
  }
}

function assertNotice(result: { notices?: Array<{ code: string }> }, code: string): void {
  const notices = result.notices || [];
  if (!notices.some((notice) => notice.code === code)) {
    throw new Error(`Expected notice ${code}, got ${JSON.stringify(notices)}`);
  }
}

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function makeInvocation(skillName: string, taskPrompt = 'Execute skill', forceLoad: string[] = []): Record<string, unknown> {
  return {
    tool: 'Task',
    skillName,
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt,
    handoffPath: null,
    handoff: {
      $schema: 'handoff-v1',
      skill: skillName,
      inputs: {},
      libraries: {
        force_load: forceLoad
      },
      outputs: {
        log_path: '.spec/testing/logs/temp.md',
        deliverable_dir: '.spec/testing/deliverables/'
      },
      user_confirmation: { proceed: true }
    },
    skillPath: `.claude/skills/${skillName}/SKILL.md`,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

console.log('Library Injection Regression Tests');
console.log('==================================\n');

test('dev-build-astro injects default-load libraries and principles', () => {
  const expectedLibraries = getSkillLibraries('dev-build-astro', {
    loadContent: false,
    defaultLoadOnly: true
  }) || [];

  const result = rule.run(makeInvocation('dev-build-astro'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, 'BEGIN INJECTED LIBRARIES', 'Expected injection marker');
  assertContains(prompt, '## Domain Principles', 'Expected principles section');
  assertContains(prompt, 'principles-dev.md', 'Expected dev principles file');
  assertEqual(countOccurrences(prompt, '### Library:'), expectedLibraries.length, 'Expected one default-load section per library');

  for (const library of expectedLibraries) {
    assertContains(prompt, `### Library: ${path.basename(library.path)}`, `Expected injected section for ${library.path}`);
  }
});

test('force_load libraries are merged, deduped, and tagged', () => {
  const result = rule.run(makeInvocation('write-content', 'Execute writer', [
    'libraries/seo-conversion-blueprint.md',
    'kit/quickref.md'
  ]), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '- 1 libraries from default_load', 'Expected deduped default-load count');
  assertContains(prompt, '- 1 libraries from force_load', 'Expected force-load count');
  assertEqual(countOccurrences(prompt, '### Library: seo-conversion-blueprint.md'), 1, 'Expected default library only once');
  assertContains(prompt, '### Library: quickref.md (force_load)', 'Expected tagged force-load library');
});

test('admin skill without principles file passes cleanly', () => {
  const result = rule.run(makeInvocation('admin-activate-workspace'), { phase: 'pre' });
  assertNoBlocks(result);
  assertEqual(result.updatedInput, null, 'Expected no update when nothing is injectable');
});

test('already injected prompt is idempotent', () => {
  const result = rule.run(makeInvocation('write-content', '<!-- BEGIN INJECTED LIBRARIES -->\nold'), { phase: 'pre' });
  assertNoBlocks(result);
  assertNotice(result, 'library-already-injected');
  assertEqual(result.updatedInput, null, 'Expected no second injection');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
