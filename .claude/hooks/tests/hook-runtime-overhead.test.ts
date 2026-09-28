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

test('analyzeToolOutput rate-limits invented-data warnings through hook state', () => {
  const output = 'The skill invented a placeholder because the source was missing and not provided.';

  analyzeToolOutput(output, 'write-content');
  const first = getNoticeStats('missing-halt');
  analyzeToolOutput(output, 'write-content');
  const second = getNoticeStats('missing-halt');

  expect(first.count, 'First warning should increment notice count').toBe(1);
  expect(second.count, 'Second immediate warning should be rate-limited').toBe(1);
});

test('deliverable verification rename is wired through runtime', () => {
  expect(readRepoFile('.claude/hooks/posttool/posttool-core.ts').includes('runDeliverableVerification'), 'posttool-core should call runDeliverableVerification').toBe(true);
  expect(readRepoFile('.claude/hooks/infrastructure/deliverable-verification.ts').includes('deliverable-verification-passed'), 'deliverable verification should emit renamed events').toBe(true);
});

test('skill-completion wraps commitStepOutputs in a fail-open boundary', () => {
  const source = readRepoFile('.claude/hooks/posttool/skill-completion.ts').replace(/\r\n/g, '\n');
  const callIndex = source.indexOf('commitVerifiedStepOutputs(dispatch, skillName, argsPath, handoff, openedAt)');
  const tryIndex = source.lastIndexOf('try {', callIndex);
  const catchIndex = source.indexOf('} catch (error) {', callIndex);
  const helperIndex = source.indexOf('commitStepOutputs({', callIndex);

  expect(callIndex >= 0, 'skill-completion should call the step-commit helper').toBe(true);
  expect(tryIndex >= 0, 'step-commit call should sit inside a try block').toBe(true);
  expect(catchIndex > callIndex, 'step-commit failures should be caught').toBe(true);
  expect(helperIndex > callIndex, 'commitStepOutputs should run inside the wrapped helper').toBe(true);
});

test('settings remove no-op grep hook and extra git executor hooks', () => {
  const settings = readRepoFile('.claude/settings.json');
  expect(!settings.includes('pretool-grep.ts'), 'settings should not register pretool-grep').toBe(true);
  expect(!settings.includes('posttool-git-executor.ts'), 'settings should not register posttool-git-executor').toBe(true);
});

resetState();
invalidateCache();

