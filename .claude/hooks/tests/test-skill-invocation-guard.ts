#!/usr/bin/env bun

const rule = require('../infrastructure/enforcement/rules/skill-invocation-non-canonical').default;
const { getApplicableRules } = require('../infrastructure/enforcement/engine');
const { getSkillRegistry } = require('../infrastructure/skill-registry');

interface DiagnosticEntry {
  code: string;
}

interface RuleResultLike {
  blocks?: DiagnosticEntry[];
}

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

function assertHasBlock(result: RuleResultLike, code: string): void {
  const blocks = result.blocks || [];
  if (!blocks.some((block) => block.code === code)) {
    throw new Error(`Expected block ${code}, got ${JSON.stringify(blocks)}`);
  }
}

function assertNoBlocks(result: RuleResultLike): void {
  const blocks = result.blocks || [];
  if (blocks.length > 0) {
    throw new Error(`Expected no blocks, got ${JSON.stringify(blocks)}`);
  }
}

function assertOrderedSubset(haystack: string[], expected: string[], msg: string): void {
  let cursor = -1;
  for (const item of expected) {
    const nextIndex = haystack.indexOf(item, cursor + 1);
    if (nextIndex < 0) {
      throw new Error(`${msg}: missing ${item} in ${JSON.stringify(haystack)}`);
    }
    cursor = nextIndex;
  }
}

function makeInvocation(skillName: string): Record<string, unknown> {
  return {
    tool: 'Skill',
    skillName,
    skillNameFromText: null,
    subagentType: 'skill',
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: { skill: skillName }
  };
}

console.log('Skill Invocation Guard Tests');
console.log('============================\n');

test('every registered framework skill is blocked on native Skill tool', () => {
  const registry = getSkillRegistry();
  for (const skill of registry.skills) {
    const result = rule.run(makeInvocation(skill.name), { phase: 'pre' });
    assertHasBlock(result, 'skill-invocation-non-canonical');
  }
});

test('registered skill alias is blocked through inherited alias resolution when present', () => {
  const registry = getSkillRegistry();
  const alias = Object.keys(registry.aliasMap)[0];
  if (!alias) {
    console.log('  [INFO] no aliases registered; getSkillByName() alias resolution is covered by canonical lookup');
    return;
  }

  const result = rule.run(makeInvocation(alias), { phase: 'pre' });
  assertHasBlock(result, 'skill-invocation-non-canonical');
});

test('synthetic non-framework skill passes through', () => {
  const result = rule.run(makeInvocation('not-a-framework-skill'), { phase: 'pre' });
  assertNoBlocks(result);
});

test('Skill guard runs before handoff-schema for native Skill pre-tool checks', () => {
  const ruleIds = getApplicableRules('Skill', 'pre').map((applicableRule: { id: string }) => applicableRule.id);
  assertOrderedSubset(ruleIds, ['skill-invocation-non-canonical', 'handoff-schema'], 'Expected Skill rule order');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
