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

test('posttool hooks wrap drainQueue in fail-open boundary before exitAllow', () => {
  for (const relativePath of [
    '.claude/hooks/posttool/posttool-skill.ts'
  ]) {
    const source = readRepoFile(relativePath).replace(/\r\n/g, '\n');
    const helperIndex = source.indexOf('function drainAndExitAllow(): never');
    const tryIndex = source.indexOf('try {\n    const gitDrainResult = drainQueue();', helperIndex);
    const catchIndex = source.indexOf('} catch (error) {', tryIndex);
    const exitAllowIndex = source.indexOf('exitAllow();', catchIndex);
    const usageIndex = source.indexOf('drainAndExitAllow();', helperIndex + 1);

    expect(helperIndex >= 0, `${relativePath} should define a shared drain-and-exit helper`).toBe(true);
    expect(tryIndex > helperIndex, `${relativePath} should call drainQueue inside helper try`).toBe(true);
    expect(catchIndex > tryIndex, `${relativePath} should catch drainQueue failures`).toBe(true);
    expect(exitAllowIndex > catchIndex, `${relativePath} should still reach exitAllow after drainQueue catch`).toBe(true);
    expect(usageIndex > helperIndex, `${relativePath} should use the shared drain-and-exit helper`).toBe(true);
  }
});

test('git-executor keeps process.exit in CLI wrapper, not drainQueue', () => {
  const source = readRepoFile('.claude/workflow/scripts/git-executor.ts');
  const drainStart = source.indexOf('export function drainQueue');
  const mainStart = source.indexOf('function main(): void', drainStart);
  const drainBody = source.slice(drainStart, mainStart);
  const mainBody = source.slice(mainStart);

  expect(drainStart >= 0 && mainStart > drainStart, 'git-executor should define drainQueue before main').toBe(true);
  expect(!drainBody.includes('process.exit'), 'drainQueue must not call process.exit').toBe(true);
  expect(mainBody.includes('process.exit'), 'CLI wrapper should still translate result to process.exit').toBe(true);
});

test('settings remove no-op grep hook and extra git executor hooks', () => {
  const settings = readRepoFile('.claude/settings.json');
  expect(!settings.includes('pretool-grep.ts'), 'settings should not register pretool-grep').toBe(true);
  expect(!settings.includes('posttool-git-executor.ts'), 'settings should not register posttool-git-executor').toBe(true);
});

resetState();
invalidateCache();

