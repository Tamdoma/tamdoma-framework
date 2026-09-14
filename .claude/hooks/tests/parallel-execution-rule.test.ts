import * as path from 'path';
import { runEnforcement, formatResult } from '../infrastructure/enforcement/engine';
import type { NormalizedInvocation, ParsedHandoff } from '../types';
import { test, expect } from 'bun:test';

const skillPath = path.resolve('.claude/skills/test-audit-technical-seo/SKILL.md');

function baseHandoff(name: string): ParsedHandoff {
  return {
    $schema: 'handoff-v1',
    id: 'par-rule-' + name,
    skill: 'test-audit-technical-seo',
    mode: 'direct',
    inputs: { scope: 'setup', handoff: { note: 'fixture' }, business_data_path: '/.spec/shared/business/' },
    verified_inputs: [],
    outputs: { log_path: '/.spec/orchestrator/' + name + '.log', deliverable_dir: '/.spec/orchestrator' }
  };
}

function invocation(overrides: Partial<NormalizedInvocation>): NormalizedInvocation {
  return {
    tool: 'Skill',
    skillName: 'test-audit-technical-seo',
    skillNameFromText: null,
    subagentType: null,
    taskPrompt: null,
    handoffPath: '/.spec/orchestrator/handoffs/f.json',
    handoff: baseHandoff('f'),
    skillPath,
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: {},
    ...overrides
  };
}

const MANDATE_MESSAGE = '[tamdoma][BLOCK][unit-execution-required] test-audit-technical-seo violates PARALLEL_EXECUTION_MANDATE_VIOLATION: unit_execution.batching skills must enter units/* or unit_execution.allowed_prep; \'phases/whole-skill-setup\' uses partition \'phases\'. Offending subroutines: phases/whole-skill-setup, phases/whole-skill-crawl, phases/whole-skill-planning, phases/whole-skill-validation. Manifest fields: parallelizable=true, unit_execution.batching.units_per_agent_per_round=3, unit_execution.allowed_prep=["prep/compute-audit-batches","prep/redirect-inventory"], unit_execution.subroutine_path=test-meta-tag-batch,test-schema-batch.';
const MANDATE_FORMAT = '[tamdoma][BLOCK][PARALLEL_EXECUTION_MANDATE_VIOLATION] ' + MANDATE_MESSAGE;
const UNKNOWN_MESSAGE = '[tamdoma][NOTICE][parallel-unknown] test-audit-technical-seo is parallelizable but spawn had no handoff.work.items; add handoff.work.items for enforcement.';
const UNKNOWN_FORMAT = '[tamdoma][WARN][parallel-recommended] ' + UNKNOWN_MESSAGE;
const OVERRIDE_MESSAGE = '[tamdoma][NOTICE][parallel-mandate-override] test-audit-technical-seo used options.parallel_override to bypass PARALLEL_EXECUTION_MANDATE_VIOLATION.';
const OVERRIDE_FORMAT = '[tamdoma][NOTICE][parallel-mandate-override] ' + OVERRIDE_MESSAGE;

function mandateBlock(skill: string): Record<string, unknown> {
  return { code: 'PARALLEL_EXECUTION_MANDATE_VIOLATION', message: MANDATE_MESSAGE, meta: { skill, path: skillPath } };
}

console.log('\nParallel Execution Rule Tests');
console.log('='.repeat(50));

test('F1 null skillName with work.items blocks with mandate', async () => {
  const handoff = baseHandoff('f1');
  handoff['work'] = { items: ['a', 'b'] };
  const result = await runEnforcement(invocation({ skillName: null, skillNameFromText: 'test-audit-technical-seo', handoffPath: '/.spec/orchestrator/handoffs/f1.json', handoff }), { phase: 'pre', sessionId: null });
  expect(formatResult(result)).toBe(MANDATE_FORMAT);
  expect({ allowed: result.allowed, blocks: result.blocks, warnings: result.warnings, notices: result.notices, updatedInput: result.updatedInput }).toEqual({ allowed: false, blocks: [mandateBlock('')], warnings: [], notices: [], updatedInput: null });
});

test('F2 null skillPath emits zero diagnostics', async () => {
  const result = await runEnforcement(invocation({ handoffPath: '/.spec/orchestrator/handoffs/f2.json', handoff: baseHandoff('f2'), skillPath: null }), { phase: 'pre', sessionId: null });
  expect(formatResult(result)).toBe('');
  expect({ allowed: result.allowed, blocks: result.blocks, warnings: result.warnings, notices: result.notices, updatedInput: result.updatedInput }).toEqual({ allowed: true, blocks: [], warnings: [], notices: [], updatedInput: null });
});

test('F3 no work.items warns parallel-unknown', async () => {
  const result = await runEnforcement(invocation({ handoffPath: '/.spec/orchestrator/handoffs/f3.json', handoff: baseHandoff('f3') }), { phase: 'pre', sessionId: null });
  expect(formatResult(result)).toBe(UNKNOWN_FORMAT);
  expect({ allowed: result.allowed, blocks: result.blocks, warnings: result.warnings, notices: result.notices, updatedInput: result.updatedInput }).toEqual({ allowed: true, blocks: [], warnings: [{ code: 'parallel-recommended', message: UNKNOWN_MESSAGE, meta: { skill: 'test-audit-technical-seo', path: skillPath } }], notices: [], updatedInput: null });
});

test('F4 incomplete override blocks with mandate', async () => {
  const handoff = baseHandoff('f4');
  handoff['work'] = { items: ['a', 'b'] };
  handoff['options'] = { parallel_override: { reason: 'r', authorized_by: 'a', applies_to_round: '' } };
  const result = await runEnforcement(invocation({ handoffPath: '/.spec/orchestrator/handoffs/f4.json', handoff }), { phase: 'pre', sessionId: null });
  expect(formatResult(result)).toBe(MANDATE_FORMAT);
  expect({ allowed: result.allowed, blocks: result.blocks, warnings: result.warnings, notices: result.notices, updatedInput: result.updatedInput }).toEqual({ allowed: false, blocks: [mandateBlock('test-audit-technical-seo')], warnings: [], notices: [], updatedInput: null });
});

test('F5 complete override allows with notice', async () => {
  const handoff = baseHandoff('f5');
  handoff['work'] = { items: ['a', 'b'] };
  handoff['options'] = { parallel_override: { reason: 'r', authorized_by: 'a', applies_to_round: '1' } };
  const result = await runEnforcement(invocation({ handoffPath: '/.spec/orchestrator/handoffs/f5.json', handoff }), { phase: 'pre', sessionId: null });
  expect(formatResult(result)).toBe(OVERRIDE_FORMAT);
  expect({ allowed: result.allowed, blocks: result.blocks, warnings: result.warnings, notices: result.notices, updatedInput: result.updatedInput }).toEqual({ allowed: true, blocks: [], warnings: [], notices: [{ code: 'parallel-mandate-override', message: OVERRIDE_MESSAGE, meta: { skill: 'test-audit-technical-seo', blueprint: null, phase: null, applies_to_round: '1', reason: 'r', authorized_by: 'a' } }], updatedInput: null });
});

test('F6 work.items without options blocks with mandate', async () => {
  const handoff = baseHandoff('f6');
  handoff['work'] = { items: ['a', 'b'] };
  const result = await runEnforcement(invocation({ handoffPath: '/.spec/orchestrator/handoffs/f6.json', handoff }), { phase: 'pre', sessionId: null });
  expect(formatResult(result)).toBe(MANDATE_FORMAT);
  expect({ allowed: result.allowed, blocks: result.blocks, warnings: result.warnings, notices: result.notices, updatedInput: result.updatedInput }).toEqual({ allowed: false, blocks: [mandateBlock('test-audit-technical-seo')], warnings: [], notices: [], updatedInput: null });
});
