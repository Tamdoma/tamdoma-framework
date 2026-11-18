
import * as fs from 'fs';
import * as path from 'path';
import { normalizeInvocation } from '../infrastructure/enforcement/normalize';
import rule from '../infrastructure/enforcement/rules/browser-path-policy';
import type { NormalizedInvocation } from '../types';
import { test, expect } from 'bun:test';

interface SkillCase {
  skillName: string;
  status: 'allowed' | 'blocked' | 'unrelated';
}

interface RuleCases {
  skillCases: SkillCase[];
}

const fixturePath = path.join(__dirname, 'fixtures', 'browser-policy', 'classifier-cases.json');
const cases = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as RuleCases;

function taskInvocation(skillName: string): NormalizedInvocation {
  return {
    tool: 'Agent',
    skillName,
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: {},
  };
}

console.log('\nBrowser Path Policy Rule Tests');
console.log('='.repeat(50));

test('Skill and Agent block browser capability names while preserving carve-outs', () => {
  for (const fixture of cases.skillCases) {
    for (const invocation of [
      normalizeInvocation('Skill', { skill: fixture.skillName }),
      taskInvocation(fixture.skillName),
    ]) {
      const result = rule.run(invocation, { phase: 'pre', sessionId: null });
      expect(!(result instanceof Promise) && result !== null, 'rule should return synchronously').toBe(true);
      if (result === null || result instanceof Promise) throw new Error('rule should return synchronously');
      expect(result.blocks.length, `${invocation.tool}:${fixture.skillName}`).toBe(fixture.status === 'blocked' ? 1 : 0);
    }
  }
});

test('WebFetch is allowed without diagnostics', () => {
  const result = rule.run(normalizeInvocation('WebFetch', { url: 'https://example.com' }), { phase: 'pre', sessionId: null });
  expect(!(result instanceof Promise) && result !== null, 'rule should return synchronously').toBe(true);
  if (result === null || result instanceof Promise) throw new Error('rule should return synchronously');
  expect(result.blocks.length, 'WebFetch block count').toBe(0);
  expect(result.warnings.length, 'WebFetch warning count').toBe(0);
});

