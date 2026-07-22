#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { CANONICAL_BROWSER_REPLACEMENT, type BrowserPolicyViolationKind } from '../infrastructure/browser-policy';
import { normalizeInvocation } from '../infrastructure/enforcement/normalize';
import rule from '../infrastructure/enforcement/rules/browser-path-policy';
import type { NormalizedInvocation } from '../types';
import { assert, assertEqual } from './harness/asserts';
import { finish, test } from './harness/test-harness';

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
    assert(!(result instanceof Promise) && result !== null, 'rule should return synchronously');
    assertEqual(result.blocks.length, 1, fixture.command);
    assertEqual(result.blocks[0].code, 'browser-path-policy', fixture.command);
    assert(result.blocks[0].message.includes(CANONICAL_BROWSER_REPLACEMENT), fixture.command);
    assertEqual(result.blocks[0].meta?.violationKind, fixture.violationKind, fixture.command);
  }
});

test('Bash allows approved and unrelated command families', () => {
  for (const command of [...cases.allowedCommands.map(fixture => fixture.command), ...cases.unrelatedCommands]) {
    const result = rule.run(normalizeInvocation('Bash', { command }), { phase: 'pre' });
    assert(!(result instanceof Promise) && result !== null, 'rule should return synchronously');
    assertEqual(result.blocks.length, 0, command);
  }
});

test('Skill and Agent block browser capability names while preserving carve-outs', () => {
  for (const fixture of cases.skillCases) {
    for (const invocation of [
      normalizeInvocation('Skill', { skill: fixture.skillName }),
      taskInvocation(fixture.skillName),
    ]) {
      const result = rule.run(invocation, { phase: 'pre' });
      assert(!(result instanceof Promise) && result !== null, 'rule should return synchronously');
      assertEqual(result.blocks.length, fixture.status === 'blocked' ? 1 : 0, `${invocation.tool}:${fixture.skillName}`);
    }
  }
});

test('WebFetch blocks unconditionally with rendered-page and honest-HTTP guidance', () => {
  const result = rule.run(normalizeInvocation('WebFetch', { url: 'https://example.com' }), { phase: 'pre' });
  assert(!(result instanceof Promise) && result !== null, 'rule should return synchronously');
  assertEqual(result.blocks.length, 1, 'WebFetch block count');
  assertEqual(result.blocks[0].meta?.violationKind, 'host-web-fetch', 'WebFetch violation kind');
  assert(result.blocks[0].message.includes('connectors/browser-automation'), 'WebFetch should name the connector');
  assert(result.blocks[0].message.includes('honest plain HTTP client'), 'WebFetch should name the honest HTTP lane');
});

test('proven personal-browser MCP tools accumulate one warning without blocking', () => {
  const result = rule.run(normalizeInvocation('mcp__claude-in-chrome__read_page', { tabId: 1 }), { phase: 'pre' });
  assert(!(result instanceof Promise) && result !== null, 'rule should return synchronously');
  assertEqual(result.blocks.length, 0, 'MCP block count');
  assertEqual(result.warnings.length, 1, 'MCP warning count');
  assertEqual(result.warnings[0].meta?.violationKind, 'personal-browser-mcp', 'MCP violation kind');
});

finish();
