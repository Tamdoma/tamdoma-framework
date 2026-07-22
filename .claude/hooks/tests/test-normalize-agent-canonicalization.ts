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
    skill: 'test-verify',
    mode: 'direct',
    objective: 'Fixture handoff for Agent canonicalization tests',
    inputs: {
      phase_handoff_path: handoffRepoPath
    },
    verified_inputs: [
      'phase_handoff_path'
    ],
    outputs: {
      log_path: '/.spec/testing/logs/test-verify.md',
      deliverable_path: '/.spec/testing/deliverables/test-verify.md'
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

  const agentInvocation = normalizeInvocation('Agent', toolInput);
  const legacyTaskInvocation = normalizeInvocation('Task', toolInput);

  test('Agent remains canonical Agent', () => {
    assertEqual(agentInvocation.tool, 'Agent', 'Agent tool');
  });

  test('Agent preserves raw input object identity', () => {
    assertEqual(agentInvocation.raw, toolInput, 'Agent raw input');
  });

  test('Agent populates normalized delegation fields', () => {
    assertEqual(agentInvocation.taskPrompt, toolInput.prompt, 'Agent prompt');
    assertEqual(agentInvocation.subagentType, toolInput.subagent_type, 'Agent subagent type');
    assertEqual(agentInvocation.model, toolInput.model, 'Agent model');
    assertEqual(agentInvocation.handoffPath, handoffRepoPath, 'Agent handoff path');
    assertDeepEqual(agentInvocation.handoff?.id, 'fixture-normalize-agent-canonicalization', 'Agent handoff');
    assertEqual(agentInvocation.skillName, 'test-verify', 'Agent skill');
  });

  test('legacy Task input is not specially handled', () => {
    assertEqual(legacyTaskInvocation.tool, 'Task', 'legacy tool remains unrecognized input data');
    assertEqual(legacyTaskInvocation.taskPrompt, null, 'legacy prompt');
    assertEqual(legacyTaskInvocation.handoffPath, null, 'legacy handoff path');
    assertEqual(legacyTaskInvocation.skillName, null, 'legacy skill');
  });
} finally {
  cleanupHandoff();
}

finish();
