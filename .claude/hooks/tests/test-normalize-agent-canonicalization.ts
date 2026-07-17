#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { resolveRepoPathField } from '../infrastructure/paths';

import { test, finish } from './harness/test-harness';
import { assertEqual, assertDeepEqual } from './harness/asserts';

const { normalizeInvocation } = require('../infrastructure/enforcement/normalize');

const handoffRepoPath = '/.spec/orchestrator/handoffs/normalize-agent-canonicalization.json';
const handoffFullPath = resolveRepoPathField(handoffRepoPath);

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

finish();
