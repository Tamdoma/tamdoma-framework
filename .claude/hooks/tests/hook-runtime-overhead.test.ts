/**
 * Hook Runtime Overhead Tests
 *
 * Focused regressions for the runtime-overhead/source-dedup issue.
 */

import * as fs from 'fs';
import * as path from 'path';
import { getNoticeStats, invalidateCache, resetState } from '../infrastructure/hook-state';
import { analyzeToolOutput } from '../posttool/posttool-core';
import { rootSpecDir } from '../infrastructure/paths';
import { test as bunTest, expect } from 'bun:test';

const STATE_DIR = path.join(rootSpecDir(), 'orchestrator');

function test(name: string, fn: () => void): void {
  bunTest(name, () => {
    resetState();
    invalidateCache();
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fn();
  }, { timeout: 120000 });
}

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');
}

console.log('Hook Runtime Overhead Tests');
console.log('==================================================\n');

test('analyzeToolOutput returns HALT metadata', () => {
  const result = analyzeToolOutput(
    [
      'skill: design-create-components',
      'HALT: MISSING_INPUT: [brand_voice, customer_examples]'
    ].join('\n'),
    'design-create-components'
  );

  expect(result.halt !== null, 'HALT analysis should return metadata').toBe(true);
  expect(result.halt?.skill, 'HALT skill').toBe('design-create-components');
  expect(result.halt?.missingInputs.join(','), 'HALT missing inputs').toBe('brand_voice,customer_examples');
});

test('analyzeToolOutput reads missing inputs from the HALT: line only (halt-line-signal criterion 2)', () => {
  const withInputs = analyzeToolOutput('skill: x\nHALT: MISSING_INPUT: [a, b]', 'x');
  expect(withInputs.halt !== null, 'HALT: MISSING_INPUT reports a halt').toBe(true);
  expect(withInputs.halt?.missingInputs.join(','), 'missing inputs come from the halt line').toBe('a,b');

  const lowercase = analyzeToolOutput('skill: x\nhalt: missing_input: [a]', 'x');
  expect(lowercase.halt, 'lowercase halt: is no signal').toBe(null);

  const otherLine = analyzeToolOutput('skill: x\nHALT: STOP\nMISSING_INPUT: [a]', 'x');
  expect(otherLine.halt, 'names on a different line than the HALT: are not read').toBe(null);

  const noBrackets = analyzeToolOutput('skill: x\nHALT: MISSING_INPUT units', 'x');
  expect(noBrackets.halt, 'unbracketed MISSING_INPUT names carry no halt detail').toBe(null);
});

test('analyzeToolOutput rate-limits invented-data warnings through hook state', () => {
  const output = 'The skill invented a placeholder because the source was missing and not provided.';

  analyzeToolOutput(output, 'write-content');
  const first = getNoticeStats('missing-halt');
  analyzeToolOutput(output, 'write-content');
  const second = getNoticeStats('missing-halt');

  expect(first.count, 'First warning should increment notice count').toBe(1);
  expect(second.count, 'Second immediate warning should be rate-limited').toBe(1);
});

test('settings remove no-op grep hook and extra git executor hooks', () => {
  const settings = readRepoFile('.claude/settings.json');
  expect(!settings.includes('pretool-grep.ts'), 'settings should not register pretool-grep').toBe(true);
  expect(!settings.includes('posttool-git-executor.ts'), 'settings should not register posttool-git-executor').toBe(true);
});

test('pretool-read is registered for Read, Grep and Glob (worker-file-read-scope)', () => {
  const settings = JSON.parse(readRepoFile('.claude/settings.json')) as {
    hooks: { PreToolUse: Array<{ matcher?: string; hooks: Array<{ command?: string }> }> };
  };
  const entries = settings.hooks.PreToolUse.filter((e) =>
    e.hooks.some((h) => (h.command ?? '').includes('pretool-read.ts')));
  expect(entries.length, 'exactly one PreToolUse entry runs pretool-read.ts').toBe(1);
  const matcher: string = entries[0].matcher ?? '';
  for (const tool of ['Read', 'Grep', 'Glob']) {
    expect(new RegExp('^(?:' + matcher + ')$').test(tool), `matcher "${matcher}" covers ${tool}`).toBe(true);
  }
});

test('settings PreToolUse Skill hook fails closed on hook failure', () => {
  const settings = JSON.parse(readRepoFile('.claude/settings.json')) as {
    hooks: {
      PreToolUse: Array<{
        matcher?: string;
        hooks: Array<{ command?: string; timeout?: number; onFailure?: string }>;
      }>;
    };
  };
  const entry = settings.hooks.PreToolUse
    .filter((e) => e.matcher === 'Skill')
    .flatMap((e) => e.hooks)
    .find((h) => typeof h.command === 'string' && h.command.includes('pretool-skill.ts'));
  expect(entry?.onFailure, 'pretool-skill PreToolUse hook should set onFailure: "block" so a hook timeout or failure blocks the Skill call (issue #337)').toBe('block');
  expect(entry?.timeout, 'pretool-skill PreToolUse hook timeout stays 8').toBe(8);
});

resetState();
invalidateCache();

