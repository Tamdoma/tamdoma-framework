import * as fs from 'fs';
import * as path from 'path';
import {
  CANONICAL_BROWSER_REPLACEMENT,
  classifyBrowserCommand,
  classifyBrowserMcpRecord,
  classifyBrowserSkillName,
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
    expect(decision.allowance, fixture.command).toBe(fixture.allowance);
  }
});

test('blocked command families include compound-command suffixes', () => {
  for (const fixture of cases.blockedCommands) {
    const decision = classifyBrowserCommand(fixture.command, FIXTURE_ROOT);
    expect(decision.status, fixture.command).toBe('blocked');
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
  expect(decision.violationKind).toBe('chrome-debug-launch');
});

test('path-qualified node and bun runners cannot invoke browser engine scripts', () => {
  const commands: readonly string[] = [
    '/usr/bin/node /home/agent/blepsis/scripts/blepsis.mjs navigate ABC https://example.com',
    '/opt/homebrew/bin/node .claude/browser-core/scripts/browser-core.mjs list_tabs',
    '"/usr/local/bin/bun" /home/agent/blepsis/scripts/blepsis.mjs list_tabs',
    'C:\\tools\\bun.exe C:\\blepsis\\scripts\\blepsis.mjs list_tabs',
  ];
  for (const command of commands) {
    const decision: ReturnType<typeof classifyBrowserCommand> = classifyBrowserCommand(command, FIXTURE_ROOT);
    expect(decision.status, command).toBe('blocked');
    expect(decision.violationKind, command).toBe('raw-browser-core');
  }
});
