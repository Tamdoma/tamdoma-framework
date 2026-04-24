#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

const rule = require('../infrastructure/enforcement/rules/library-injection').default;
const { getSkillLibraries, invalidateCache } = require('../infrastructure/skill-registry');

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

function assertHasBlock(result: any, code: string): void {
  const blocks = result.blocks || [];
  if (!blocks.some((block: any) => block.code === code)) {
    throw new Error(`Expected block ${code}, got ${JSON.stringify(blocks)}`);
  }
}

function assertNoBlocks(result: any): void {
  const blocks = result.blocks || [];
  if (blocks.length > 0) {
    throw new Error(`Expected no blocks, got ${JSON.stringify(blocks)}`);
  }
}

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected "${needle}" in "${haystack}"`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

const SKILLS_ROOT = path.join(process.cwd(), '.claude', 'skills');
const TEMP_SKILLS = [
  'test-library-default-load-missing',
  'test-library-default-load-valid',
  'test-library-default-load-unreadable'
];

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function writeTempSkill(skillName: string, defaultLoad: boolean, writeLibraryFile = true): void {
  const skillDir = path.join(SKILLS_ROOT, skillName);
  const librariesDir = path.join(skillDir, 'libraries');
  fs.mkdirSync(librariesDir, { recursive: true });
  if (writeLibraryFile) {
    fs.writeFileSync(path.join(librariesDir, 'methodology.md'), '# methodology\n', 'utf8');
  }
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    `---
name: ${skillName}
version: "1.0.0"
description: "Temporary test skill"
model: opus
tools: Read
output-type: log
context: fork
allowed-tools: [Read]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
workspace: testing
libraries:
  required:
    - path: libraries/methodology.md
${defaultLoad ? '      default_load: true\n' : ''}---

# Temp Skill
`,
    'utf8'
  );
}

function cleanupTempSkills(): void {
  for (const skillName of TEMP_SKILLS) {
    fs.rmSync(path.join(SKILLS_ROOT, skillName), { recursive: true, force: true });
  }
  invalidateCache();
}

function makeInvocation(skillName: string): any {
  return {
    tool: 'Task',
    skillName,
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: 'Execute temp skill',
    handoffPath: null,
    handoff: {
      $schema: 'handoff-v1',
      skill: skillName,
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

console.log('Library Default-Load Enforcement Tests');
console.log('======================================\n');

cleanupTempSkills();
process.on('exit', cleanupTempSkills);

test('missing default_load: true blocks library injection fail-closed', () => {
  writeTempSkill('test-library-default-load-missing', false);
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-default-load-missing'), { phase: 'pre' });
  assertHasBlock(result, 'library-default-load-required');
  assertEqual(result.updatedInput, null, 'Blocked missing default_load spawn must not emit updatedInput');
});

test('default_load: true allows injection and updates the Task prompt', () => {
  writeTempSkill('test-library-default-load-valid', true);
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-default-load-valid'), { phase: 'pre' });
  assertNoBlocks(result);
  assertContains(String(result.updatedInput?.prompt || ''), 'BEGIN INJECTED LIBRARIES', 'Expected injected library marker');
  assertContains(String(result.updatedInput?.prompt || ''), 'The files below are already loaded in this fork.', 'Expected updated injection wording');
});

test('missing library file still blocks fail-closed when default_load is declared', () => {
  writeTempSkill('test-library-default-load-unreadable', true, false);
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-default-load-unreadable'), { phase: 'pre' });
  assertHasBlock(result, 'library-injection-missing');
  assertEqual(result.updatedInput, null, 'Blocked missing library spawn must not emit updatedInput');
});

test('write-content injects its existing library correctly', () => {
  const expectedLibraries = getSkillLibraries('write-content', {
    loadContent: false,
    defaultLoadOnly: true
  }) || [];

  const result = rule.run(makeInvocation('write-content'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '- 1 libraries from default_load', 'Expected single-library count note for write-content');
  for (const library of expectedLibraries) {
    const libraryName = path.basename(library.path);
    assertContains(prompt, `### Library: ${libraryName}`, `Expected injected section for ${libraryName}`);
  }
  assertContains(prompt, 'The Complete SEO + Conversion Copywriting Manual', 'Expected write-content library content to be injected');
});

test('dev-build-astro injects all 12 default_load libraries', () => {
  const expectedLibraries = getSkillLibraries('dev-build-astro', {
    loadContent: false,
    defaultLoadOnly: true
  }) || [];

  const result = rule.run(makeInvocation('dev-build-astro'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, `- ${expectedLibraries.length} libraries from default_load`, 'Expected dev-build-astro library count note');
  assertContains(prompt, 'BEGIN INJECTED LIBRARIES', 'Expected injected library marker for dev-build-astro');
  assertContains(prompt, 'principles-dev.md', 'Expected development principles to be injected');
  assertEqual(countOccurrences(prompt, '### Library:'), expectedLibraries.length, 'Expected one injected section per dev-build-astro library');
  for (const library of expectedLibraries) {
    const libraryName = path.basename(library.path);
    assertContains(prompt, `### Library: ${libraryName}`, `Expected injected section for ${libraryName}`);
  }
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
