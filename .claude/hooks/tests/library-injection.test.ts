
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const project = createTempProjectRoot('library-injection-');
const tempRoot = project.root;
for (const subtree of ['skills', 'schemas']) {
  fs.cpSync(
    path.join(__dirname, '..', '..', '..', '.claude', subtree),
    path.join(tempRoot, '.claude', subtree),
    { recursive: true }
  );
}

const rule = require('../infrastructure/enforcement/rules/library-injection').default;
const { invalidateCache, getSkillContextLoadingContract } = require('../infrastructure/skill-registry');
const { normalizeInvocation, runEnforcement } = require('../infrastructure/enforcement') as typeof import('../infrastructure/enforcement');
const spawnGateRule = require('../infrastructure/enforcement/rules/spawn-gate').default;
const { resetState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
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

const SKILLS_ROOT = path.join(tempRoot, '.claude', 'skills');
const TEMP_SKILLS = [
  'test-library-legacy-mode',
  'test-library-unreadable',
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
argument-hint: "[handoff-json-path]"
workspace: testing
${frontmatterTail}---

# Temp Skill
`,
    'utf8'
  );
}

function conditionalFrontmatter(full = true, route = false): string {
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
${route ? 'routes:\n  default:\n    - units/one\n' : ''}`;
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

afterAll(() => {
  cleanupTempSkills();
  project.cleanup();
});

test('legacy_full mode is no longer accepted and blocks as mode-missing', () => {
  writeTempSkill('test-library-legacy-mode', `libraries:
  required:
    - path: libraries/methodology.md
context_loading:
  mode: legacy_full
`);
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-legacy-mode'), { phase: 'pre' });
  assertHasBlock(result, 'library-mode-missing');
  expect(result.updatedInput, 'Blocked legacy-mode spawn must not emit updatedInput').toBe(null);
});

test('missing library file blocks fail-closed in conditional mode', () => {
  writeTempSkill('test-library-unreadable', conditionalFrontmatter(true), false);
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-unreadable'), { phase: 'pre' });
  assertHasBlock(result, 'library-injection-missing');
  expect(result.updatedInput, 'Blocked missing library spawn must not emit updatedInput').toBe(null);
});

test('library-bearing skill without context_loading.mode blocks', () => {
  writeTempSkill('test-library-mode-missing', `libraries:
  required:
    - path: libraries/methodology.md
`);
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-mode-missing'), { phase: 'pre' });
  assertHasBlock(result, 'library-mode-missing');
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

test('conditional route-resolved subroutine target loads always plus target set', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(true, true));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: methodology.md', 'Expected always library');
  assertContains(prompt, '### Library: target.md', 'Expected target library');
});

test('conditional uncovered route target blocks', () => {
  writeTempSkill('test-library-conditional', `libraries:
  required:
    - path: libraries/methodology.md
context_loading:
  mode: conditional
  always:
    libraries:
      - libraries/methodology.md
  targets:
    full:
      libraries: []
    subroutines:
      units/one:
        libraries:
          - libraries/target.md
routes:
  default:
    - units/missing
`);
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional'), { phase: 'pre' });
  assertHasBlock(result, 'library-target-uncovered');
});

test('conditional missing full target blocks even when always exists', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(false));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional'), { phase: 'pre' });
  assertHasBlock(result, 'library-target-uncovered');
});

test('carried libraries field is ignored by conditional target coverage', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(true, true));
  invalidateCache();

  const result = rule.run(makeInvocation('test-library-conditional', {
    libraries: { force_load: ['libraries/force.md'] }
  }), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: methodology.md', 'Expected always library');
  assertContains(prompt, '### Library: target.md', 'Expected target library');
  assertNotContains(prompt, '### Library: force.md', 'Removed force_load must not inject');
});

test('meta-update-skill-subroutines conditional full target loads always plus schema', () => {
  const result = rule.run(makeInvocation('meta-update-skill-subroutines'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: dispatcher-contract.md', 'Expected always dispatcher contract');
  assertContains(prompt, '### Library: subroutine-spec-schema.md', 'Expected full target schema');
});

test('meta-update-skill-subroutines default route resolves the union of covered target libraries', () => {
  const result = rule.run(makeInvocation('meta-update-skill-subroutines'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  assertContains(prompt, '### Library: dispatcher-contract.md', 'Expected always dispatcher contract');
  assertContains(prompt, '### Library: subroutine-spec-schema.md', 'Expected schema library from covered route entries');
});

test('principles read failure remains blocking in conditional mode', () => {
  writeTempSkill('test-library-conditional', conditionalFrontmatter(true));
  invalidateCache();

  withPrinciplesReadFailure(() => {
    const result = rule.run(makeInvocation('test-library-conditional'), { phase: 'pre' });
    assertHasBlock(result, 'principles-injection-read-error');
  });
});

// ============================================================================
// Regression Tests (folded from library-injection-regressions.test.ts)
// ============================================================================

function assertNotice(result: { notices?: Array<{ code: string }> }, code: string): void {
  const notices = result.notices || [];
  if (!notices.some((notice) => notice.code === code)) {
    throw new Error(`Expected notice ${code}, got ${JSON.stringify(notices)}`);
  }
}

function makeRegressionInvocation(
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

test('dev-build-astro full target injects always plus full libraries and principles', () => {
  const contract = getSkillContextLoadingContract('dev-build-astro');
  const expectedLibraries = [...contract.always, ...contract.full].map((libraryPath: string) => ({ path: libraryPath }));

  const result = rule.run(makeRegressionInvocation('dev-build-astro'), { phase: 'pre' });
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
  const result = rule.run(makeRegressionInvocation('write-content', 'Execute writer'), { phase: 'pre' });
  assertNoBlocks(result);

  const prompt = String(result.updatedInput?.prompt || '');
  expect(countOccurrences(prompt, '### Library: seo-conversion-blueprint.md'), 'Expected default library only once').toBe(1);
});

test('admin skill without principles file passes cleanly', () => {
  const result = rule.run(makeRegressionInvocation('admin-activate-workspace'), { phase: 'pre' });
  assertNoBlocks(result);
  expect(result.updatedInput, 'Expected no update when nothing is injectable').toBe(null);
});

test('already injected prompt is idempotent', () => {
  const invocation = makeRegressionInvocation('write-content', '<!-- BEGIN INJECTED LIBRARIES -->\nold');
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
  const invocation = makeRegressionInvocation('write-content');
  const result = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(result);
  const prompt = String(result.updatedInput?.prompt || '');
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  expect(fs.readFileSync(sidecarPath, 'utf8'), 'Expected exact carrier parity').toBe(extractMarkedBlock(prompt));
});

test('workspace handoff publishes its sidecar in the workspace lane', () => {
  const invocation = makeRegressionInvocation(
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
  const invocation = makeRegressionInvocation('write-content');
  const first = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(first);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  fs.writeFileSync(sidecarPath, 'stale', 'utf8');
  const second = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(second);
  expect(fs.readFileSync(sidecarPath, 'utf8'), 'Expected deterministic overwrite').toBe(extractMarkedBlock(String(second.updatedInput?.prompt || '')));
});

test('sidecar publication failure blocks without updatedInput', () => {
  const invocation = makeRegressionInvocation('write-content');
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
  const invocation = makeRegressionInvocation('admin-activate-workspace');
  const result = rule.run(invocation, { phase: 'pre' });
  assertNoBlocks(result);
  expect(result.updatedInput, 'Expected no prompt marker').toBe(null);
  const sidecarPath = resolveRepoPath(String(invocation.handoffPath))!.replace(/\.json$/i, '.libraries.md');
  expect(fs.existsSync(sidecarPath), 'Expected no empty sidecar').toBe(false);
});

test('sidecar staging persists when the later spawn gate refuses admission', () => {
  resetState();
  const invocation = makeRegressionInvocation('write-content');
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

