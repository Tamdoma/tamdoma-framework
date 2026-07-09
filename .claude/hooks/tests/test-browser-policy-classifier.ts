#!/usr/bin/env bun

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
import { assert, assertEqual } from './harness/asserts';
import { finish, test } from './harness/test-harness';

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

console.log('\nBrowser Policy Classifier Tests');
console.log('='.repeat(50));

test('approved command families require a whole-command match', () => {
  for (const fixture of cases.allowedCommands) {
    const decision = classifyBrowserCommand(fixture.command);
    assertEqual(decision.status, 'allowed', fixture.command);
    assert(decision.status === 'allowed', `${fixture.command} should be allowed`);
    assertEqual(decision.allowance, fixture.allowance, fixture.command);
  }
});

test('blocked command families include compound-command suffixes', () => {
  for (const fixture of cases.blockedCommands) {
    const decision = classifyBrowserCommand(fixture.command);
    assertEqual(decision.status, 'blocked', fixture.command);
    assert(decision.status === 'blocked', `${fixture.command} should be blocked`);
    assertEqual(decision.violationKind, fixture.violationKind, fixture.command);
    assertEqual(decision.replacement, CANONICAL_BROWSER_REPLACEMENT, fixture.command);
  }
});

test('unrelated commands stay outside the policy', () => {
  for (const command of cases.unrelatedCommands) {
    assertEqual(classifyBrowserCommand(command).status, 'unrelated', command);
  }
});

test('skill classifier preserves canonical and user-tool carve-outs', () => {
  for (const fixture of cases.skillCases) {
    assertEqual(classifyBrowserSkillName(fixture.skillName).status, fixture.status, fixture.skillName);
  }
});

test('MCP classifier catches exact, suffix, engine, and execution-shape records', () => {
  for (const fixture of cases.mcpCases) {
    assertEqual(classifyBrowserMcpRecord(fixture.record).status, fixture.status, fixture.record.name);
  }
});

finish();
