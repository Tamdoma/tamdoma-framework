#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { normalizeNewlines } from '../infrastructure/frontmatter-utils';
import { test, finish } from './harness/test-harness';
import { assertEqual } from './harness/asserts';

const rule = require('../infrastructure/enforcement/rules/library-injection').default;
const { getSkillLibraries, invalidateCache } = require('../infrastructure/skill-registry');
const { resolveRepoPath } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');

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

function assertNotContains(haystack: string, needle: string, msg: string): void {
  if (haystack.includes(needle)) {
    throw new Error(`${msg}: did not expect "${needle}" in prompt`);
  }
}

const SKILLS_ROOT = path.join(process.cwd(), '.claude', 'skills');
const TEMP_SKILLS = [
  'test-library-default-load-missing',
  'test-library-default-load-valid',
  'test-library-default-load-unreadable',
  'test-library-mode-missing',
  'test-library-conditional'
];

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function writeTempSkill(skillName: string, frontmatterTail: string, writeLibraryFile = true): void {
  const skillDir = path.join(SKILLS_ROOT, skillName);
  const librariesDir = path.join(skillDir, 'libraries');
  const subroutinesDir = path.join(skillDir, 'subroutines', 'units');
  fs.mkdirSync(librariesDir, { recursive: true });
  fs.mkdirSync(subroutinesDir, { recursive: true });
  if (writeLibraryFile) {
    fs.writeFileSync(path.join(librariesDir, 'methodology.md'), '# methodology\n', 'utf8');
    fs.writeFileSync(path.join(librariesDir, 'target.md'), '# target\n', 'utf8');
    fs.writeFileSync(path.join(librariesDir, 'force.md'), '# force\n', 'utf8');
  }
  fs.writeFileSync(path.join(subroutinesDir, 'one.md'), '# one\n', 'utf8');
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
${frontmatterTail}---

# Temp Skill
`,
    'utf8'
  );
}

function legacyFrontmatter(defaultLoad: boolean): string {
  return `libraries:
  required:
    - path: libraries/methodology.md
${defaultLoad ? '      default_load: true\n' : ''}context_loading:
  mode: legacy_full
`;
}

function conditionalFrontmatter(full = true): string {
  return `libraries:
  required:
    - path: libraries/methodology.md
    - path: libraries/target.md
context_loading:
  mode: conditional
  always:
    libraries:
      - libraries/methodology.md
  targets:
${full ? '    full:\n      libraries: []\n' : ''}    subroutines:
      units/one:
        libraries:
          - libraries/target.md
`;
}

function cleanupTempSkills(): void {
  for (const skillName of TEMP_SKILLS) {
    fs.rmSync(path.join(SKILLS_ROOT, skillName), { recursive: true, force: true });
  }
  invalidateCache();
}

let handoffCounter = 0;

function makeInvocation(
  skillName: string,
  overrides: Record<string, unknown> = {},
  handoffPath = `.spec/orchestrator/handoffs/library-injection-${++handoffCounter}.json`
): any {
  const handoff = {
    $schema: 'handoff-v1',
    skill: skillName,
    outputs: {
      log_path: '.spec/testing/logs/temp.md',
      deliverable_dir: '.spec/testing/deliverables/'
    },
    user_confirmation: { proceed: true },
    ...overrides
  };
  const resolvedHandoffPath = resolveRepoPath(handoffPath)!;
  fs.mkdirSync(path.dirname(resolvedHandoffPath), { recursive: true });
  fs.writeFileSync(resolvedHandoffPath, JSON.stringify(handoff), 'utf8');

  return {
    tool: 'Agent',
    skillName,
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: 'Execute temp skill',
    handoffPath,
    handoff,
    skillPath: `.claude/skills/${skillName}/SKILL.md`,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

function withPrinciplesReadFailure(fn: () => void): void {
  const principlesPath = path.join(SKILLS_ROOT, '_principles', 'principles-test.md');
  const backupPath = path.join(SKILLS_ROOT, '_principles', 'principles-test.md.bak-library-injection-test');
  fs.renameSync(principlesPath, backupPath);
  fs.mkdirSync(principlesPath);

  try {
    fn();
  } finally {
    fs.rmdirSync(principlesPath);
    fs.renameSync(backupPath, principlesPath);
  }
}

console.log('Library Injection Tests');
console.log('=======================\n');

cleanupTempSkills();
process.on('exit', cleanupTempSkills);

test('missing default_load: true blocks legacy library injection fail-closed', () => {
  writeTempSkill('test-library-default-load-missing', legacyFrontmatter(false));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-default-load-missing'), { phase: 'pre' });
  assertHasBlock(result, 'library-default-load-required');
  assertEqual(result.updatedInput, null, 'Blocked missing default_load spawn must not emit updatedInput');
});

test('default_load: true allows legacy injection and updates the Agent prompt', () => {
  writeTempSkill('test-library-default-load-valid', legacyFrontmatter(true));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-default-load-valid'), { phase: 'pre' });
  assertNoBlocks(result);
  assertContains(String(result.updatedInput?.prompt || ''), 'BEGIN INJECTED LIBRARIES', 'Expected injected library marker');
  assertContains(String(result.updatedInput?.prompt || ''), 'The files below are already loaded in this fork.', 'Expected updated injection wording');
});

test('legacy_full injection accepts carried subroutines and loads the full default kit', () => {
  writeTempSkill('test-library-default-load-valid', legacyFrontmatter(true));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-default-load-valid', { subroutines: ['units/one'] }), { phase: 'pre' });
  assertNoBlocks(result);
  assertEqual(result.notices.some((notice: { code: string }) => notice.code === 'library-injected'), true, 'Expected library-injected notice');

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '<!-- BEGIN INJECTED LIBRARIES -->', 'Expected injection start marker');
  assertContains(prompt, '<!-- END INJECTED LIBRARIES -->', 'Expected injection end marker');
  assertContains(prompt, '### Library: methodology.md', 'Expected default-load library content');
  assertEqual(countOccurrences(prompt, '### Library:'), 1, 'Expected exactly one injected library section');
});

test('missing library file still blocks fail-closed when legacy default_load is declared', () => {
  writeTempSkill('test-library-default-load-unreadable', legacyFrontmatter(true), false);
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-default-load-unreadable'), { phase: 'pre' });
  assertHasBlock(result, 'library-injection-missing');
  assertEqual(result.updatedInput, null, 'Blocked missing library spawn must not emit updatedInput');
});

test('library-bearing skill without context_loading.mode blocks', () => {
  writeTempSkill('test-library-mode-missing', `libraries:
  required:
    - path: libraries/methodology.md
      default_load: true
`);
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-mode-missing'), { phase: 'pre' });
  assertHasBlock(result, 'library-mode-missing');
});

test('write-content legacy injection remains byte-equivalent', () => {
  const expectedPrompt = normalizeNewlines(fs.readFileSync(path.join(process.cwd(), '.claude', 'hooks', 'tests', 'fixtures', 'legacy-full-snapshots', 'write-content.txt'), 'utf8'));
  const result = rule.run(makeInvocation('write-content'), { phase: 'pre' });
  assertNoBlocks(result);
  assertEqual(normalizeNewlines(String(result.updatedInput?.prompt || '')), expectedPrompt, 'Expected write-content prompt snapshot equality');
});

test('dev-build-astro legacy injection remains byte-equivalent', () => {
  const expectedLibraries = getSkillLibraries('dev-build-astro', {
    loadContent: false,
    defaultLoadOnly: true
  }) || [];
  const expectedPrompt = normalizeNewlines(fs.readFileSync(path.join(process.cwd(), '.claude', 'hooks', 'tests', 'fixtures', 'legacy-full-snapshots', 'dev-build-astro.txt'), 'utf8'));

  const result = rule.run(makeInvocation('dev-build-astro'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertEqual(normalizeNewlines(prompt), expectedPrompt, 'Expected dev-build-astro prompt snapshot equality');
  assertEqual(countOccurrences(prompt, '### Library:'), expectedLibraries.length, 'Expected one injected section per dev-build-astro library');
});

test('conditional full target loads always set and explicit empty full target', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(true));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: methodology.md', 'Expected always library');
  assertNotContains(prompt, '### Library: target.md', 'Expected empty full target to load no target library');
});

test('conditional plural subroutine target loads always plus target set', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(true));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional', { subroutines: ['units/one'] }), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: methodology.md', 'Expected always library');
  assertContains(prompt, '### Library: target.md', 'Expected target library');
});

test('conditional plural subroutine target loads target set', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(true));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional', { subroutines: ['units/one'] }), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: methodology.md', 'Expected always library');
  assertContains(prompt, '### Library: target.md', 'Expected plural target library');
});

test('conditional unknown subroutine target blocks before force_load', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(true));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional', {
    subroutines: ['units/missing'],
    libraries: { force_load: ['libraries/force.md'] }
  }), { phase: 'pre' });
  assertHasBlock(result, 'library-target-uncovered');
});

test('conditional missing full target blocks even when always exists', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(false));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional'), { phase: 'pre' });
  assertHasBlock(result, 'library-target-uncovered');
});

test('force_load remains additive after conditional target coverage succeeds', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(true));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional', {
    subroutines: ['units/one'],
    libraries: { force_load: ['libraries/force.md'] }
  }), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: methodology.md', 'Expected always library');
  assertContains(prompt, '### Library: target.md', 'Expected target library');
  assertContains(prompt, '### Library: force.md (force_load)', 'Expected force_load library');
});

test('meta-update-skill-subroutines conditional full target loads always plus schema', () => {
  const result = rule.run(makeInvocation('meta-update-skill-subroutines'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: dispatcher-contract.md', 'Expected always dispatcher contract');
  assertContains(prompt, '### Library: subroutine-spec-schema.md', 'Expected full target schema');
});

test('meta-update-skill-subroutines conditional plural subroutine target narrows libraries', () => {
  const result = rule.run(makeInvocation('meta-update-skill-subroutines', { subroutines: ['updater/skill-table'] }), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: dispatcher-contract.md', 'Expected always dispatcher contract');
  assertNotContains(prompt, '### Library: subroutine-spec-schema.md', 'Expected updater target to skip schema library');
});

test('meta-update-skill-subroutines unknown conditional target blocks', () => {
  const result = rule.run(makeInvocation('meta-update-skill-subroutines', { subroutines: ['updater/missing'] }), { phase: 'pre' });
  assertHasBlock(result, 'library-target-uncovered');
});

test('principles read failure remains blocking in legacy mode', () => {
  writeTempSkill('test-library-default-load-valid', legacyFrontmatter(true));
  invalidateCache();

  withPrinciplesReadFailure(() => {
    const result = rule.run(makeInvocation('test-library-default-load-valid'), { phase: 'pre' });
    assertHasBlock(result, 'principles-injection-read-error');
  });
});

test('principles read failure remains blocking in conditional mode', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(true));
  invalidateCache();

  withPrinciplesReadFailure(() => {
    const result = rule.run(makeInvocation('test-library-conditional'), { phase: 'pre' });
    assertHasBlock(result, 'principles-injection-read-error');
  });
});

finish();
