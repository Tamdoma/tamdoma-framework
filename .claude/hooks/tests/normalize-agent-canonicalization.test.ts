import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { resolveRepoPathField } from '../infrastructure/paths';

const { normalizeInvocation } = require('../infrastructure/enforcement/normalize');

const handoffRepoPath = '/.spec/orchestrator/handoffs/normalize-agent-canonicalization.json';
const handoffFullPath = resolveRepoPathField(handoffRepoPath);

const toolInput = {
  prompt: `Handoff ($ARGUMENTS): ${handoffRepoPath}\nIMPORTANT: Execute Step 0 first.`,
  description: 'Run framework code review',
  subagent_type: 'general-purpose',
  model: 'sonnet'
};

let agentInvocation: ReturnType<typeof normalizeInvocation>;
let legacyTaskInvocation: ReturnType<typeof normalizeInvocation>;

beforeAll(() => {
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

  agentInvocation = normalizeInvocation('Agent', toolInput);
  legacyTaskInvocation = normalizeInvocation('Task', toolInput);
});

afterAll(() => {
  if (fs.existsSync(handoffFullPath)) {
    fs.unlinkSync(handoffFullPath);
  }
});

test('Agent remains canonical Agent', () => {
  expect(agentInvocation.tool, 'Agent tool').toBe('Agent');
});

test('Agent preserves raw input object identity', () => {
  expect(agentInvocation.raw, 'Agent raw input').toBe(toolInput);
});

test('Agent populates normalized delegation fields', () => {
  expect(agentInvocation.taskPrompt, 'Agent prompt').toBe(toolInput.prompt);
  expect(agentInvocation.subagentType, 'Agent subagent type').toBe(toolInput.subagent_type);
  expect(agentInvocation.model, 'Agent model').toBe(toolInput.model);
  expect(agentInvocation.handoffPath, 'Agent handoff path').toBe(handoffRepoPath);
  expect(agentInvocation.handoff?.id, 'Agent handoff').toEqual('fixture-normalize-agent-canonicalization');
  expect(agentInvocation.skillName, 'Agent skill').toBe('test-verify');
});

test('legacy Task input is not specially handled', () => {
  expect(legacyTaskInvocation.tool, 'legacy tool remains unrecognized input data').toBe('Task');
  expect(legacyTaskInvocation.taskPrompt, 'legacy prompt').toBe(null);
  expect(legacyTaskInvocation.handoffPath, 'legacy handoff path').toBe(null);
  expect(legacyTaskInvocation.skillName, 'legacy skill').toBe(null);
});
