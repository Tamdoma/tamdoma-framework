#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

const { normalizeInvocation } = require('../infrastructure/enforcement/normalize');

const handoffRepoPath = '/.spec/orchestrator/handoffs/normalize-agent-canonicalization.json';
const handoffFullPath = path.join(process.cwd(), handoffRepoPath.replace(/^\//, ''));

let passed = 0;
let failed = 0;

function writeHandoff(): void {
  fs.mkdirSync(path.dirname(handoffFullPath), { recursive: true });
  fs.writeFileSync(handoffFullPath, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'fixture-normalize-agent-canonicalization',
    skill: 'test-review-code',
    mode: 'direct',
    objective: 'Fixture handoff for Agent canonicalization tests',
    inputs: {
      review_paths: [
        '/.claude/hooks/'
      ],
      review_scope: 'full'
    },
    verified_inputs: [
      'review_paths'
    ],
    outputs: {
      log_path: '/.spec/testing/logs/test-review-code.md',
      deliverable_path: '/.spec/testing/deliverables/test-review-code.md'
    },
    user_confirmation: {
      proceed: true
    }
  }, null, 2)}\n`, 'utf8');
}

function cleanupHandoff(): void {
  if (fs.existsSync(handoffFullPath)) {
    fs.unlinkSync(handoffFullPath);
  }
}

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

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertDeepEqual(actual: unknown, expected: unknown, msg: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

console.log('Normalize Agent Canonicalization Tests');
console.log('======================================\n');

writeHandoff();

try {
  const toolInput = {
    prompt: `Handoff ($ARGUMENTS): ${handoffRepoPath}\nIMPORTANT: Execute Step 0 first.`,
    description: 'Run framework code review',
    subagent_type: 'general-purpose',
    model: 'sonnet'
  };

  const taskInvocation = normalizeInvocation('Task', toolInput);
  const agentInvocation = normalizeInvocation('Agent', toolInput);

  test('Task remains canonical Task', () => {
    assertEqual(taskInvocation.tool, 'Task', 'Task tool');
  });

  test('Agent canonicalizes to Task', () => {
    assertEqual(agentInvocation.tool, 'Task', 'Agent tool');
  });

  test('Agent preserves raw input object identity', () => {
    assertEqual(agentInvocation.raw, toolInput, 'Agent raw input');
  });

  test('Agent matches Task normalized delegation fields', () => {
    for (const key of ['taskPrompt', 'subagentType', 'model', 'handoffPath', 'handoff', 'skillName', 'skillPath']) {
      assertDeepEqual(agentInvocation[key], taskInvocation[key], key);
    }
  });
} finally {
  cleanupHandoff();
}

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
