
import * as fs from 'fs';
import * as path from 'path';
import { CANONICAL_BROWSER_REPLACEMENT, type BrowserPolicyViolationKind } from '../infrastructure/browser-policy';
import { normalizeInvocation } from '../infrastructure/enforcement/normalize';
import rule from '../infrastructure/enforcement/rules/browser-path-policy';
import type { NormalizedInvocation } from '../types';
import { test, expect } from 'bun:test';

interface BlockedCommandCase {
  command: string;
  violationKind: BrowserPolicyViolationKind;
}

interface SkillCase {
  skillName: string;
  status: 'allowed' | 'blocked' | 'unrelated';
}

interface RuleCases {
  allowedCommands: Array<{ command: string }>;
  blockedCommands: BlockedCommandCase[];
  unrelatedCommands: string[];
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

test('Bash blocks every classified command family with the typed replacement halt', () => {
  for (const fixture of cases.blockedCommands) {
    const invocation = normalizeInvocation('Bash', { command: fixture.command });
    const result = rule.run(invocation, { phase: 'pre' });
    expect(!(result instanceof Promise) && result !== null, 'rule should return synchronously').toBe(true);
    expect(result.blocks.length, fixture.command).toBe(1);
    expect(result.blocks[0].code, fixture.command).toBe('browser-path-policy');
    expect(result.blocks[0].message.includes(CANONICAL_BROWSER_REPLACEMENT), fixture.command).toBe(true);
    expect(result.blocks[0].meta?.violationKind, fixture.command).toBe(fixture.violationKind);
  }
});

test('Bash allows approved and unrelated command families', () => {
  for (const command of [...cases.allowedCommands.map(fixture => fixture.command), ...cases.unrelatedCommands]) {
    const result = rule.run(normalizeInvocation('Bash', { command }), { phase: 'pre' });
    expect(!(result instanceof Promise) && result !== null, 'rule should return synchronously').toBe(true);
    expect(result.blocks.length, command).toBe(0);
  }
});

test('Skill and Agent block browser capability names while preserving carve-outs', () => {
  for (const fixture of cases.skillCases) {
    for (const invocation of [
      normalizeInvocation('Skill', { skill: fixture.skillName }),
      taskInvocation(fixture.skillName),
    ]) {
      const result = rule.run(invocation, { phase: 'pre' });
      expect(!(result instanceof Promise) && result !== null, 'rule should return synchronously').toBe(true);
      expect(result.blocks.length, `${invocation.tool}:${fixture.skillName}`).toBe(fixture.status === 'blocked' ? 1 : 0);
    }
  }
});

test('WebFetch is allowed without diagnostics', () => {
  const result = rule.run(normalizeInvocation('WebFetch', { url: 'https://example.com' }), { phase: 'pre' });
  expect(!(result instanceof Promise) && result !== null, 'rule should return synchronously').toBe(true);
  expect(result.blocks.length, 'WebFetch block count').toBe(0);
  expect(result.warnings.length, 'WebFetch warning count').toBe(0);
});

test('proven personal-browser MCP tools accumulate one warning without blocking', () => {
  const result = rule.run(normalizeInvocation('mcp__claude-in-chrome__read_page', { tabId: 1 }), { phase: 'pre' });
  expect(!(result instanceof Promise) && result !== null, 'rule should return synchronously').toBe(true);
  expect(result.blocks.length, 'MCP block count').toBe(0);
  expect(result.warnings.length, 'MCP warning count').toBe(1);
  expect(result.warnings[0].meta?.violationKind, 'MCP violation kind').toBe('personal-browser-mcp');
});

