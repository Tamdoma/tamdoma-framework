#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

const parallelRule = require('../infrastructure/enforcement/rules/parallel-execution').default;
const { normalizeInvocation } = require('../infrastructure/enforcement/normalize');
const {
  PARALLEL_EXECUTION_MANDATE_CODE,
  validateParallelExecution
} = require('../validation/validate-parallel-execution');

let passed = 0;
let failed = 0;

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

function assertHasBlockCode(result: { blocks?: Array<{ code: string }> }, code: string): void {
  const blocks = result.blocks || [];
  if (!blocks.some((block) => block.code === code)) {
    throw new Error(`Expected block ${code}, got ${JSON.stringify(blocks)}`);
  }
}

function assertNoBlocks(result: { blocks?: Array<{ code: string }> }): void {
  const blocks = result.blocks || [];
  if (blocks.length > 0) {
    throw new Error(`Expected no blocks, got ${JSON.stringify(blocks)}`);
  }
}

function assertNoNotices(result: { notices?: Array<{ code: string }> }): void {
  const notices = result.notices || [];
  if (notices.length > 0) {
    throw new Error(`Expected no notices, got ${JSON.stringify(notices)}`);
  }
}

function assertNoticeMeta(result: { notices?: Array<{ code: string; meta?: Record<string, unknown> }> }): void {
  const notice = (result.notices || []).find((entry) => entry.code === 'parallel-mandate-override');
  if (!notice) {
    throw new Error(`Expected parallel-mandate-override notice, got ${JSON.stringify(result.notices || [])}`);
  }

  const expected = {
    skill: 'design-create-components',
    blueprint: 'local-business-website',
    phase: 'design-components',
    applies_to_round: '2026-05-24-test-round',
    reason: 'Fixture needs one collapsed compatibility run.',
    authorized_by: 'implementation-test'
  };

  for (const [key, value] of Object.entries(expected)) {
    assertEqual(notice.meta?.[key], value, `notice.meta.${key}`);
  }
}

function designHandoff(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    '$schema': 'handoff-v1',
    skill: 'design-create-components',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'design-components',
    subroutines: ['phases/whole-skill-default'],
    inputs: {},
    ...overrides
  };
}

function makeInvocation(
  tool: 'Task' | 'Skill',
  skillName: string,
  skillPath: string,
  handoff: Record<string, unknown> | null
): Record<string, unknown> {
  return {
    tool,
    skillName,
    skillNameFromText: null,
    subagentType: tool === 'Task' ? 'general-purpose' : 'skill',
    taskPrompt: tool === 'Task' ? `Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/${skillName}.json` : null,
    handoffPath: null,
    handoff,
    skillPath,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

function runParallelRule(invocation: Record<string, unknown>) {
  return parallelRule.run(invocation, { phase: 'pre' });
}

function validateDesign(subroutines: string[], inputs: Record<string, unknown> = {}) {
  return validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/design-create-components/SKILL.md',
    skillName: 'design-create-components',
    workItems: ['homepage', 'about'],
    handoffSubroutines: subroutines,
    handoffInputs: inputs,
    blueprint: 'local-business-website',
    phase: 'design-components'
  });
}

console.log('\nParallel Execution Mandate Tests');
console.log('==================================================\n');

test('(a) Task monolithic handoff to design-create-components is refused with mandate code', () => {
  const result = runParallelRule(makeInvocation(
    'Task',
    'design-create-components',
    './.claude/skills/design-create-components/SKILL.md',
    designHandoff()
  ));
  assertHasBlockCode(result, PARALLEL_EXECUTION_MANDATE_CODE);
});

test('(b) allowed prep then batch handoffs are accepted by pure validator', () => {
  const prep = validateDesign(['prep/compute-batch-assignments']);
  assertEqual(prep.allowed, true, 'prep should be accepted');

  const batch = validateDesign(['batch/shape-extraction-batch'], {
    batch_id: 1,
    manifest_path: '/.spec/design/components/manifest.yaml',
    batch_assignments_path: '/.spec/design/components/_batch-assignments.yaml'
  });
  assertEqual(batch.allowed, true, 'batch should be accepted');
});

test('(c) valid handoff-level parallel override accepts and preserves notice meta', () => {
  const result = runParallelRule(makeInvocation(
    'Task',
    'design-create-components',
    './.claude/skills/design-create-components/SKILL.md',
    designHandoff({
      options: {
        parallel_override: {
          reason: 'Fixture needs one collapsed compatibility run.',
          authorized_by: 'implementation-test',
          applies_to_round: '2026-05-24-test-round'
        }
      }
    })
  ));
  assertNoBlocks(result);
  assertNoticeMeta(result);
});

test('(d) invalid handoff-level parallel override still refuses with mandate code', () => {
  const result = runParallelRule(makeInvocation(
    'Task',
    'design-create-components',
    './.claude/skills/design-create-components/SKILL.md',
    designHandoff({
      options: {
        parallel_override: {
          reason: 'Missing authorization field.',
          applies_to_round: '2026-05-24-test-round'
        }
      }
    })
  ));
  assertHasBlockCode(result, PARALLEL_EXECUTION_MANDATE_CODE);
  assertNoNotices(result);
});

test('(e) non-parallelizable arch-create-ia monolithic handoff is accepted by pure validator', () => {
  const result = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/arch-create-ia/SKILL.md',
    skillName: 'arch-create-ia',
    handoffSubroutines: ['phases/whole-skill-default'],
    handoffInputs: {}
  });
  assertEqual(result.allowed, true, 'arch-create-ia should be accepted');
});

test('(f) Direct-mode Skill handoff without work.items is refused by shared helper path', () => {
  const result = runParallelRule(makeInvocation(
    'Skill',
    'design-create-components',
    './.claude/skills/design-create-components/SKILL.md',
    designHandoff({ mode: 'direct', blueprint: null, phase: null })
  ));
  assertEqual((result.blocks || []).length, 1, 'should emit one block');
  assertHasBlockCode(result, PARALLEL_EXECUTION_MANDATE_CODE);
});

test('(g) Direct-mode Skill handoff with work.items is refused once by same helper path', () => {
  const result = runParallelRule(makeInvocation(
    'Skill',
    'design-create-components',
    './.claude/skills/design-create-components/SKILL.md',
    designHandoff({
      mode: 'direct',
      blueprint: null,
      phase: null,
      work: { items: ['homepage', 'about', 'services'] }
    })
  ));
  assertEqual((result.blocks || []).length, 1, 'should emit exactly one block');
  assertHasBlockCode(result, PARALLEL_EXECUTION_MANDATE_CODE);
});

test('(h) Direct-mode Skill invocation for non-parallelizable arch-create-ia is accepted by parallel rule', () => {
  const result = runParallelRule(makeInvocation(
    'Skill',
    'arch-create-ia',
    './.claude/skills/arch-create-ia/SKILL.md',
    {
      '$schema': 'handoff-v1',
      skill: 'arch-create-ia',
      mode: 'direct',
      subroutines: ['phases/whole-skill-default'],
      inputs: {}
    }
  ));
  assertNoBlocks(result);
});

test('(i) Agent spawn canonicalizes to Task and receives the same mandate refusal', () => {
  const handoffRepoPath = '/.spec/orchestrator/handoffs/parallel-execution-mandate-agent.json';
  const handoffFullPath = path.join(process.cwd(), handoffRepoPath.replace(/^\//, ''));
  fs.mkdirSync(path.dirname(handoffFullPath), { recursive: true });
  fs.writeFileSync(handoffFullPath, `${JSON.stringify(designHandoff(), null, 2)}\n`, 'utf8');

  try {
    const invocation = normalizeInvocation('Agent', {
      prompt: `Handoff ($ARGUMENTS): ${handoffRepoPath}`,
      subagent_type: 'general-purpose'
    });
    assertEqual(invocation.tool, 'Task', 'Agent canonical tool');
    const result = runParallelRule(invocation);
    assertHasBlockCode(result, PARALLEL_EXECUTION_MANDATE_CODE);
  } finally {
    fs.rmSync(handoffFullPath, { force: true });
  }
});

test('(j) parallel_mode: internal rejects whole-skill fallback by pure validator', () => {
  const result = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/dev-build-astro/SKILL.md',
    skillName: 'dev-build-astro',
    workItems: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'],
    handoffSubroutines: ['phases/whole-skill-default'],
    handoffInputs: {}
  });
  assertEqual(result.allowed, false, 'dev-build-astro whole-skill fallback should be refused');
  assertEqual(result.code, PARALLEL_EXECUTION_MANDATE_CODE, 'dev-build-astro mandate code');
});

test('(k) unit-based batching rejects unlisted prep by pure validator', () => {
  const result = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/write-content/SKILL.md',
    skillName: 'write-content',
    workItems: ['homepage', 'about'],
    handoffSubroutines: ['prep/not-real'],
    handoffInputs: {}
  });
  assertEqual(result.allowed, false, 'write-content unlisted prep should be refused');
  assertEqual(result.code, PARALLEL_EXECUTION_MANDATE_CODE, 'write-content mandate code');
});

console.log('\n==================================================');
console.log(`Parallel Execution Mandate Tests: ${passed} passed, ${failed} failed\n`);

if (failed > 0) {
  process.exit(1);
}
