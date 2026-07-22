#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

import { test, finish } from './harness/test-harness';
import { assertEqual } from './harness/asserts';

const rule = require('../infrastructure/enforcement/rules/library-injection').default;
const { getSkillLibraries } = require('../infrastructure/skill-registry');
const { resolveRepoPath } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
const { normalizeInvocation, runEnforcement } = require('../infrastructure/enforcement') as typeof import('../infrastructure/enforcement');
const spawnGateRule = require('../infrastructure/enforcement/rules/spawn-gate').default;
const { resetState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected ${JSON.stringify(needle)}`);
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

let handoffCounter = 0;

function makeInvocation(
  skillName: string,
  taskPrompt = 'Execute skill',
  forceLoad: string[] = [],
  handoffPath = `.spec/orchestrator/handoffs/library-regression-${++handoffCounter}.json`
): Record<string, unknown> {
  const handoff = {
    $schema: 'handoff-v1',
    id: `library-regression-${handoffCounter}`,
    skill: skillName,
    mode: 'direct',
    inputs: {},
    libraries: {
      force_load: forceLoad
    },
    outputs: {
      log_path: '.spec/testing/logs/temp.md',
      deliverable_dir: '.spec/testing/deliverables/'
    },
    user_confirmation: { proceed: true }
  };
  const resolvedHandoffPath = resolveRepoPath(handoffPath)!;
  fs.mkdirSync(path.dirname(resolvedHandoffPath), { recursive: true });
  fs.writeFileSync(resolvedHandoffPath, JSON.stringify(handoff), 'utf8');

  return {
    tool: 'Agent',
    skillName,
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt,
    handoffPath,
    handoff,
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
  assertContains(prompt, '- 3 libraries from default_load', 'Expected deduped default-load count');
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
  const invocation = makeInvocation('write-content', '<!-- BEGIN INJECTED LIBRARIES -->\nold');
  const result = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(result);
  assertNotice(result, 'library-already-injected');
  assertEqual(result.updatedInput, null, 'Expected no second injection');
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  assertEqual(fs.existsSync(sidecarPath), false, 'Idempotent prompt must not publish a sidecar');
});

function extractMarkedBlock(prompt: string): string {
  const start = prompt.indexOf('\n<!-- BEGIN INJECTED LIBRARIES -->');
  const endMarker = '<!-- END INJECTED LIBRARIES -->';
  const end = prompt.indexOf(endMarker, start) + endMarker.length;
  return prompt.slice(start, end + 1);
}

test('root sidecar is byte-identical to the marked prompt block', () => {
  const invocation = makeInvocation('write-content');
  const result = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(result);
  const prompt = String(result.updatedInput?.prompt || '');
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  assertEqual(fs.readFileSync(sidecarPath, 'utf8'), extractMarkedBlock(prompt), 'Expected exact carrier parity');
});

test('workspace handoff publishes its sidecar in the workspace lane', () => {
  const invocation = makeInvocation(
    'write-content',
    'Execute workspace skill',
    [],
    `.spec/workspaces/website/orchestrator/handoffs/library-regression-${++handoffCounter}.json`
  );
  const result = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(result);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  assertEqual(fs.readFileSync(sidecarPath, 'utf8'), extractMarkedBlock(String(result.updatedInput?.prompt || '')), 'Expected workspace carrier parity');
});

test('retry deterministically overwrites the existing sidecar', () => {
  const invocation = makeInvocation('write-content');
  const first = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(first);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  fs.writeFileSync(sidecarPath, 'stale', 'utf8');
  const second = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(second);
  assertEqual(fs.readFileSync(sidecarPath, 'utf8'), extractMarkedBlock(String(second.updatedInput?.prompt || '')), 'Expected deterministic overwrite');
});

test('sidecar publication failure blocks without updatedInput', () => {
  const invocation = makeInvocation('write-content');
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  fs.mkdirSync(sidecarPath);
  const result = rule.run(invocation, { phase: 'pre' });
  const block = result.blocks.find((entry: { code: string }) => entry.code === 'library-sidecar-publication-failed');
  assertEqual(Boolean(block), true, 'Expected sidecar publication block');
  assertEqual(result.updatedInput, null, 'Publication failure must not emit updatedInput');
  assertEqual(block?.meta?.handoffPath, invocation.handoffPath, 'Expected handoff path context');
  assertEqual(block?.meta?.sidecarPath, sidecarPath, 'Expected sidecar path context');
  assertContains(String(block?.meta?.filesystemError || ''), sidecarPath, 'Expected filesystem error context');
});

test('skill without injectable content publishes no sidecar', () => {
  const invocation = makeInvocation('admin-activate-workspace');
  const result = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(result);
  assertEqual(result.updatedInput, null, 'Expected no prompt marker');
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  assertEqual(fs.existsSync(sidecarPath), false, 'Expected no empty sidecar');
});

test('sidecar staging persists when the later spawn gate refuses admission', () => {
  resetState();
  const invocation = makeInvocation('write-content');
  const injectionResult = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(injectionResult);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  const admissionResult = spawnGateRule.run(invocation, { phase: 'pre', sessionId: null });
  assertEqual(admissionResult.blocks.some((entry: { code: string }) => entry.code === 'spawn-confirmation-required'), true, 'Expected later admission refusal');
  assertEqual(fs.existsSync(sidecarPath), true, 'Expected bounded sidecar staging to persist');
  resetState();
});

await test('text-detected framework skill without a handoff stops before library injection', async () => {
  const invocation = normalizeInvocation('Agent', {
    prompt: 'Run write-content without a handoff',
    subagent_type: 'general-purpose'
  });
  const result = await runEnforcement(invocation, { phase: 'pre', sessionId: null });
  assertEqual(result.blocks.some((entry: { code: string }) => entry.code === 'handoff-required'), true, 'Expected priority-20 handoff block');
  assertEqual(result.notices.some((entry: { code: string }) => entry.code === 'library-injected'), false, 'Library injection must not run after the block');
});

finish();
