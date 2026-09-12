#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { test, finish } from './harness/test-harness';
import { createTempProjectRoot } from './harness/temp-project-root';
import { assertEqual } from './harness/asserts';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('skill-invocation-guard-');
const tempRoot = project.root;
for (const subtree of [['skills'], ['schemas'], ['workflow'], ['workspaces'], ['extensions']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { getApplicableRules, runEnforcement } = require('../infrastructure/enforcement/engine') as typeof import('../infrastructure/enforcement/engine');
const pathsModule = require('../infrastructure/paths') as { resetWorkspaceCache: () => void };

interface DiagnosticEntry {
  code: string;
}

interface EnforcementResultLike {
  allowed: boolean;
  blocks?: DiagnosticEntry[];
}

function assertHasBlock(result: EnforcementResultLike, code: string): void {
  const blocks = result.blocks || [];
  if (!blocks.some((block) => block.code === code)) {
    throw new Error(`Expected block ${code}, got ${JSON.stringify(blocks)}`);
  }
}

function makeInvocation(overrides: Record<string, unknown>): Record<string, unknown> {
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
    raw: { skill: 'test-verify' },
    ...overrides
  };
}

function writeValidHandoff(handoffPath: string): Record<string, unknown> {
  const fullPath = path.join(tempRoot, handoffPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  const handoff = {
    $schema: 'handoff-v1',
    id: 'skill-invocation-guard',
    skill: 'test-verify',
    mode: 'direct',
    inputs: { phase_handoff_path: handoffPath },
    verified_inputs: ['phase_handoff_path'],
    outputs: { log_path: '.spec/orchestrator/logs/test-verify.md' },
    user_confirmation: { proceed: true }
  };
  fs.writeFileSync(fullPath, JSON.stringify(handoff, null, 2), 'utf8');
  return handoff;
}

console.log('Skill Invocation Guard Tests');
console.log('============================\n');

test('skill-invocation-non-canonical is absent from the rules directory and engine registry', () => {
  const rulesDir = path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'enforcement', 'rules');
  const ruleFiles = fs.readdirSync(rulesDir).filter((entry) => entry.endsWith('.ts'));
  assertEqual(ruleFiles.includes('skill-invocation-non-canonical.ts'), false, 'skill-invocation-non-canonical rule file must be deleted');
  const ruleIds = getApplicableRules('Skill', 'pre').map((applicableRule: { id: string }) => applicableRule.id);
  assertEqual(ruleIds.includes('skill-invocation-non-canonical'), false, 'skill-invocation-non-canonical must not be registered');
});

await test('Skill invocation without a handoff path blocks with handoff-missing', async () => {
  const result = await runEnforcement(makeInvocation({}), { phase: 'pre', sessionId: null });
  assertEqual(result.allowed, false, 'Expected Skill invocation without handoff to be blocked');
  assertHasBlock(result, 'handoff-missing');
});

await test('Skill invocation with an unreadable handoff path blocks with handoff-invalid', async () => {
  const result = await runEnforcement(
    makeInvocation({ handoffPath: '.spec/orchestrator/handoffs/nonexistent.json' }),
    { phase: 'pre', sessionId: null }
  );
  assertEqual(result.allowed, false, 'Expected Skill invocation with unreadable handoff to be blocked');
  assertHasBlock(result, 'handoff-invalid');
});

await test('Skill invocation with a valid test-verify handoff is allowed', async () => {
  const handoffPath = '.spec/orchestrator/handoffs/test-verify.json';
  const handoff = writeValidHandoff(handoffPath);
  const result = await runEnforcement(
    makeInvocation({ handoffPath, handoff }),
    { phase: 'pre', sessionId: null }
  );
  assertEqual(result.allowed, true, `Expected valid handoff to be allowed: ${JSON.stringify(result.blocks)}`);
});

pathsModule.resetWorkspaceCache();
project.cleanup();
finish();
