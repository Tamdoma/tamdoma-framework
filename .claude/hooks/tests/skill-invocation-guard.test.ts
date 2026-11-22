import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';
import type { NormalizedInvocation, ParsedHandoff } from '../types';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('skill-invocation-guard-');
const tempRoot = project.root;
copySkillDefinitions(sourceRoot, tempRoot);
for (const subtree of [['schemas'], ['workflow'], ['workspaces'], ['extensions']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { getApplicableRules, runEnforcement } = require('../infrastructure/enforcement/engine') as typeof import('../infrastructure/enforcement/engine');
const pathsModule = require('../infrastructure/paths') as { resetWorkspaceCache: () => void };
const { invalidateCache } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');

interface DiagnosticEntry {
  code: string;
  message?: string;
}

interface EnforcementResultLike {
  allowed: boolean;
  blocks?: DiagnosticEntry[];
}

function assertHasBlock(result: EnforcementResultLike, code: string): void {
  const blocks = result.blocks || [];
  expect(
    blocks.some((block) => block.code === code),
    `Expected block ${code}, got ${JSON.stringify(blocks)}`
  ).toBe(true);
}

function makeInvocation(overrides: Partial<NormalizedInvocation>): NormalizedInvocation {
  return {
    tool: 'Skill',
    skillName: 'test-verify',
    skillNameFromText: null,
    subagentType: 'skill',
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: { skill: 'test-verify' },
    ...overrides
  };
}

function writeValidHandoff(handoffPath: string): ParsedHandoff {
  const fullPath = path.join(tempRoot, handoffPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  const handoff = {
    $schema: 'handoff-v1',
    id: 'skill-invocation-guard',
    skill: 'test-verify',
    mode: 'direct',
    route: 'default',
    inputs: { phase_handoff_path: handoffPath, previous_phase_handoff_path: handoffPath },
    verified_inputs: ['phase_handoff_path', 'previous_phase_handoff_path'],
    outputs: { log_path: '/.spec/testing/logs/test-verify/2026-11-12-test-verify.md' },
    user_confirmation: { proceed: true }
  };
  fs.writeFileSync(fullPath, JSON.stringify(handoff, null, 2), 'utf8');
  return handoff;
}

afterAll(() => {
  pathsModule.resetWorkspaceCache();
  project.cleanup();
});

test('skill-invocation-non-canonical is absent from the rules directory and engine registry', () => {
  const rulesDir = path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'enforcement', 'rules');
  const ruleFiles = fs.readdirSync(rulesDir).filter((entry) => entry.endsWith('.ts'));
  expect(ruleFiles.includes('skill-invocation-non-canonical.ts'), 'skill-invocation-non-canonical rule file must be deleted').toBe(false);
  const ruleIds = getApplicableRules('Skill', 'pre').map((applicableRule: { id: string }) => applicableRule.id);
  expect(ruleIds.includes('skill-invocation-non-canonical'), 'skill-invocation-non-canonical must not be registered').toBe(false);
});

test('Skill invocation without a handoff path blocks with handoff-missing', async () => {
  const result = await runEnforcement(makeInvocation({}), { phase: 'pre', sessionId: null });
  expect(result.allowed, 'Expected Skill invocation without handoff to be blocked').toBe(false);
  assertHasBlock(result, 'handoff-missing');
});

test('Skill invocation with an unreadable handoff path blocks with handoff-invalid', async () => {
  const result = await runEnforcement(
    makeInvocation({ handoffPath: '.spec/orchestrator/handoffs/nonexistent.json' }),
    { phase: 'pre', sessionId: null }
  );
  expect(result.allowed, 'Expected Skill invocation with unreadable handoff to be blocked').toBe(false);
  assertHasBlock(result, 'handoff-invalid');
});

test('Skill invocation with a valid test-verify handoff is allowed', async () => {
  const handoffPath = '.spec/orchestrator/handoffs/test-verify.json';
  const handoff = writeValidHandoff(handoffPath);
  const result = await runEnforcement(
    makeInvocation({ handoffPath, handoff }),
    { phase: 'pre', sessionId: null }
  );
  expect(result.allowed, `Expected valid handoff to be allowed: ${JSON.stringify(result.blocks)}`).toBe(true);
});

test('Positional skill invocation without args is allowed', async () => {
  const result = await runEnforcement(
    makeInvocation({ skillName: 'admin-project-init', raw: { skill: 'admin-project-init' } }),
    { phase: 'pre', sessionId: null }
  );
  expect(result.allowed, `Expected positional skill without args to be allowed: ${JSON.stringify(result.blocks)}`).toBe(true);
});

test('Skill with missing or invalid argument-kind blocks with argument-kind-invalid', async () => {
  const missingDir = path.join(tempRoot, '.claude', 'skills', 'test-kind-missing');
  fs.mkdirSync(missingDir, { recursive: true });
  fs.writeFileSync(path.join(missingDir, 'SKILL.md'), `---\nname: test-kind-missing\ndescription: Fixture missing kind.\n---\n\n# Fixture\n`, 'utf8');
  const dir = path.join(tempRoot, '.claude', 'skills', 'test-kind-invalid');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), `---\nname: test-kind-invalid\ndescription: Fixture invalid kind.\nargument-kind: bogus\n---\n\n# Fixture\n`, 'utf8');
  invalidateCache();
  const missingResult = await runEnforcement(
    makeInvocation({ skillName: 'test-kind-missing', raw: { skill: 'test-kind-missing' } }),
    { phase: 'pre', sessionId: null }
  );
  expect(missingResult.allowed, 'Expected missing argument-kind to be blocked').toBe(false);
  assertHasBlock(missingResult, 'argument-kind-invalid');
  const missingBlock = (missingResult.blocks || []).find((block) => block.code === 'argument-kind-invalid');
  expect(missingBlock?.message, 'Expected refusal to name the skill').toContain('test-kind-missing');
  const result = await runEnforcement(
    makeInvocation({ skillName: 'test-kind-invalid', raw: { skill: 'test-kind-invalid' } }),
    { phase: 'pre', sessionId: null }
  );
  expect(result.allowed, 'Expected invalid argument-kind to be blocked').toBe(false);
  assertHasBlock(result, 'argument-kind-invalid');
});
