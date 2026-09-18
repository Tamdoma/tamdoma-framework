import * as fs from 'fs';
import * as path from 'path';
import {
  CANONICAL_BROWSER_REPLACEMENT,
  classifyBrowserCommand,
  classifyBrowserMcpRecord,
  classifyBrowserSkillName,
  classifyBrowserToolName,
  type BrowserMcpRecord,
  type BrowserPolicyAllowance,
  type BrowserPolicyViolationKind,
} from '../infrastructure/browser-policy';
import { test, expect } from 'bun:test';

interface AllowedCommandCase {
  command: string;
  allowance: BrowserPolicyAllowance;
}

interface BlockedCommandCase {
  command: string;
  violationKind: BrowserPolicyViolationKind;
}

interface SkillCase {
  skillName: string;
  status: 'allowed' | 'blocked' | 'unrelated';
}

interface McpCase {
  record: BrowserMcpRecord;
  status: 'blocked' | 'unrelated';
}

interface ClassifierCases {
  allowedCommands: AllowedCommandCase[];
  blockedCommands: BlockedCommandCase[];
  unrelatedCommands: string[];
  skillCases: SkillCase[];
  mcpCases: McpCase[];
}

const fixturePath = path.join(__dirname, 'fixtures', 'browser-policy', 'classifier-cases.json');
const cases = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as ClassifierCases;
const FIXTURE_ROOT = '/fixture-checkout';

test('approved command families require a whole-command match', () => {
  for (const fixture of cases.allowedCommands) {
    const decision = classifyBrowserCommand(fixture.command, FIXTURE_ROOT);
    expect(decision.status, fixture.command).toBe('allowed');
    expect(decision.status === 'allowed', `${fixture.command} should be allowed`).toBe(true);
    expect(decision.allowance, fixture.command).toBe(fixture.allowance);
  }
});

test('blocked command families include compound-command suffixes', () => {
  for (const fixture of cases.blockedCommands) {
    const decision = classifyBrowserCommand(fixture.command, FIXTURE_ROOT);
    expect(decision.status, fixture.command).toBe('blocked');
    expect(decision.status === 'blocked', `${fixture.command} should be blocked`).toBe(true);
    expect(decision.violationKind, fixture.command).toBe(fixture.violationKind);
    expect(decision.replacement, fixture.command).toBe(CANONICAL_BROWSER_REPLACEMENT);
  }
});

test('unrelated commands stay outside the policy', () => {
  for (const command of cases.unrelatedCommands) {
    expect(classifyBrowserCommand(command, FIXTURE_ROOT).status, command).toBe('unrelated');
  }
});

test('skill classifier preserves canonical and user-tool carve-outs', () => {
  for (const fixture of cases.skillCases) {
    expect(classifyBrowserSkillName(fixture.skillName).status, fixture.skillName).toBe(fixture.status);
  }
});

test('MCP classifier catches exact, suffix, engine, and execution-shape records', () => {
  for (const fixture of cases.mcpCases) {
    expect(classifyBrowserMcpRecord(fixture.record).status, fixture.record.name).toBe(fixture.status);
  }
});

test('raw google-chrome-stable debug launch stays blocked', () => {
  const decision = classifyBrowserCommand('google-chrome-stable --remote-debugging-port=9222', FIXTURE_ROOT);
  expect(decision.status).toBe('blocked');
  expect(decision.status === 'blocked' && decision.violationKind).toBe('chrome-debug-launch');
});

test('runtime tool classifier warns only for the proven claude-in-chrome server identity', () => {
  expect(classifyBrowserToolName('mcp__claude-in-chrome__read_page').status, 'claude-in-chrome').toBe('warned');
  expect(classifyBrowserToolName('mcp__chrome-cdp__read_page').status, 'unproven chrome-cdp').toBe('unrelated');
  expect(classifyBrowserToolName('mcp__astro-docs__search').status, 'unrelated MCP').toBe('unrelated');
});
