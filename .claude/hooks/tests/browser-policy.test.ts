import * as fs from 'fs';
import * as path from 'path';
import {
  classifyBrowserMcpRecord,
  classifyBrowserSkillName,
  type BrowserMcpRecord,
} from '../infrastructure/browser-policy';
import { test, expect } from 'bun:test';

interface SkillCase {
  skillName: string;
  status: 'allowed' | 'blocked' | 'unrelated';
}

interface McpCase {
  record: BrowserMcpRecord;
  status: 'blocked' | 'unrelated';
}

interface ClassifierCases {
  skillCases: SkillCase[];
  mcpCases: McpCase[];
}

const fixturePath = path.join(__dirname, 'fixtures', 'browser-policy', 'classifier-cases.json');
const cases = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as ClassifierCases;
const FIXTURE_ROOT = '/fixture-checkout';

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
