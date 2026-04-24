#!/usr/bin/env bun

const rule = require('../infrastructure/enforcement/rules/spawn-gate').default;
const {
  clearSpawnOverride,
  confirmIntentGate,
  issueIntentGate,
  resetState,
  setSpawnOverride
} = require('../infrastructure/hook-state');

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    resetState();
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    failed++;
    console.log(`  [FAIL] ${name}`);
    console.log(`    ${(e as Error).message}`);
  } finally {
    clearSpawnOverride();
    resetState();
  }
}

function assertHasBlock(result: { blocks?: Array<{ code: string }> }, code: string): void {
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

function assertNotice(result: { notices?: Array<{ code: string }> }, code: string): void {
  const notices = result.notices || [];
  if (!notices.some((notice) => notice.code === code)) {
    throw new Error(`Expected notice ${code}, got ${JSON.stringify(notices)}`);
  }
}

function makeInvocation(): Record<string, unknown> {
  return {
    tool: 'Task',
    skillName: 'write-content',
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: 'Execute write-content',
    handoffPath: '.spec/testing/handoff.json',
    handoff: {
      $schema: 'handoff-v1',
      skill: 'write-content',
      mode: 'direct',
      inputs: {},
      outputs: {
        log_path: '.spec/testing/logs/write-content.md',
        deliverable_dir: '.spec/testing/deliverables/'
      },
      user_confirmation: { proceed: true }
    },
    skillPath: '.claude/skills/write-content/SKILL.md',
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

console.log('Spawn Gate Rule Tests');
console.log('=====================\n');

test('handoff proceed true does not bypass missing user intent gate', () => {
  const result = rule.run(makeInvocation(), { phase: 'pre' });
  assertHasBlock(result, 'spawn-confirmation-required');
});

test('pending unconfirmed intent gate still blocks', () => {
  issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content' } });
  const result = rule.run(makeInvocation(), { phase: 'pre' });
  assertHasBlock(result, 'spawn-confirmation-required');
});

test('confirmed intent gate is consumed and allows spawn', () => {
  const gate = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content' } });
  confirmIntentGate({ id: gate.id });

  const result = rule.run(makeInvocation(), { phase: 'pre' });
  assertNoBlocks(result);
  assertNotice(result, 'spawn-confirmed');
});

test('spawn override is one-shot', () => {
  setSpawnOverride('NO PROCEED');

  const firstResult = rule.run(makeInvocation(), { phase: 'pre' });
  assertNoBlocks(firstResult);
  assertNotice(firstResult, 'spawn-override');

  const secondResult = rule.run(makeInvocation(), { phase: 'pre' });
  assertHasBlock(secondResult, 'spawn-confirmation-required');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
