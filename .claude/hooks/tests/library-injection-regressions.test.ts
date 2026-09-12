
import * as fs from 'fs';
import * as path from 'path';

import { test, expect } from 'bun:test';

const rule = require('../infrastructure/enforcement/rules/library-injection').default;
const { getSkillContextLoadingContract } = require('../infrastructure/skill-registry');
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
  handoffPath = `.spec/orchestrator/handoffs/library-regression-${++handoffCounter}.json`
): Record<string, unknown> {
  const handoff = {
    $schema: 'handoff-v1',
    id: `library-regression-${handoffCounter}`,
    skill: skillName,
    mode: 'direct',
    inputs: {},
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

test('dev-build-astro full target injects always plus full libraries and principles', () => {
  const contract = getSkillContextLoadingContract('dev-build-astro');
  const expectedLibraries = [...contract.always, ...contract.full].map((libraryPath: string) => ({ path: libraryPath }));

  const result = rule.run(makeInvocation('dev-build-astro'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, 'BEGIN INJECTED LIBRARIES', 'Expected injection marker');
  assertContains(prompt, '## Domain Principles', 'Expected principles section');
  assertContains(prompt, 'principles-dev.md', 'Expected dev principles file');
  expect(countOccurrences(prompt, '### Library:'), 'Expected one section per always+full library').toBe(expectedLibraries.length);

  for (const library of expectedLibraries) {
    assertContains(prompt, `### Library: ${path.basename(library.path)}`, `Expected injected section for ${library.path}`);
  }
});

test('write-content default route injects its declared libraries once', () => {
  const result = rule.run(makeInvocation('write-content', 'Execute writer'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  expect(countOccurrences(prompt, '### Library: seo-conversion-blueprint.md'), 'Expected default library only once').toBe(1);
});

test('admin skill without principles file passes cleanly', () => {
  const result = rule.run(makeInvocation('admin-activate-workspace'), { phase: 'pre' });
  assertNoBlocks(result);
  expect(result.updatedInput, 'Expected no update when nothing is injectable').toBe(null);
});

test('already injected prompt is idempotent', () => {
  const invocation = makeInvocation('write-content', '<!-- BEGIN INJECTED LIBRARIES -->\nold');
  const result = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(result);
  assertNotice(result, 'library-already-injected');
  expect(result.updatedInput, 'Expected no second injection').toBe(null);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  expect(fs.existsSync(sidecarPath), 'Idempotent prompt must not publish a sidecar').toBe(false);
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
  expect(fs.readFileSync(sidecarPath, 'utf8'), 'Expected exact carrier parity').toBe(extractMarkedBlock(prompt));
});

test('workspace handoff publishes its sidecar in the workspace lane', () => {
  const invocation = makeInvocation(
    'write-content',
    'Execute workspace skill',
    `.spec/workspaces/website/orchestrator/handoffs/library-regression-${++handoffCounter}.json`
  );
  const result = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(result);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  expect(fs.readFileSync(sidecarPath, 'utf8'), 'Expected workspace carrier parity').toBe(extractMarkedBlock(String(result.updatedInput?.prompt || '')));
});

test('retry deterministically overwrites the existing sidecar', () => {
  const invocation = makeInvocation('write-content');
  const first = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(first);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  fs.writeFileSync(sidecarPath, 'stale', 'utf8');
  const second = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(second);
  expect(fs.readFileSync(sidecarPath, 'utf8'), 'Expected deterministic overwrite').toBe(extractMarkedBlock(String(second.updatedInput?.prompt || '')));
});

test('sidecar publication failure blocks without updatedInput', () => {
  const invocation = makeInvocation('write-content');
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  fs.mkdirSync(sidecarPath);
  const result = rule.run(invocation, { phase: 'pre' });
  const block = result.blocks.find((entry: { code: string }) => entry.code === 'library-sidecar-publication-failed');
  expect(Boolean(block), 'Expected sidecar publication block').toBe(true);
  expect(result.updatedInput, 'Publication failure must not emit updatedInput').toBe(null);
  expect(block?.meta?.handoffPath, 'Expected handoff path context').toBe(invocation.handoffPath);
  expect(block?.meta?.sidecarPath, 'Expected sidecar path context').toBe(sidecarPath);
  assertContains(String(block?.meta?.filesystemError || ''), sidecarPath, 'Expected filesystem error context');
});

test('skill without injectable content publishes no sidecar', () => {
  const invocation = makeInvocation('admin-activate-workspace');
  const result = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(result);
  expect(result.updatedInput, 'Expected no prompt marker').toBe(null);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  expect(fs.existsSync(sidecarPath), 'Expected no empty sidecar').toBe(false);
});

test('sidecar staging persists when the later spawn gate refuses admission', () => {
  resetState();
  const invocation = makeInvocation('write-content');
  const injectionResult = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(injectionResult);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  const admissionResult = spawnGateRule.run(invocation, { phase: 'pre', sessionId: null });
  expect(admissionResult.blocks.some((entry: { code: string }) => entry.code === 'spawn-confirmation-required'), 'Expected later admission refusal').toBe(true);
  expect(fs.existsSync(sidecarPath), 'Expected bounded sidecar staging to persist').toBe(true);
  resetState();
});

await test('text-detected framework skill without a handoff stops before library injection', async () => {
  const invocation = normalizeInvocation('Agent', {
    prompt: 'Run write-content without a handoff',
    subagent_type: 'general-purpose'
  });
  const result = await runEnforcement(invocation, { phase: 'pre', sessionId: null });
  expect(result.blocks.some((entry: { code: string }) => entry.code === 'handoff-required'), 'Expected priority-20 handoff block').toBe(true);
  expect(result.notices.some((entry: { code: string }) => entry.code === 'library-injected'), 'Library injection must not run after the block').toBe(false);
});

