#!/usr/bin/env bun
/**
 * Hook Runtime Overhead Tests
 *
 * Focused regressions for the runtime-overhead/source-dedup issue.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { getNoticeStats, invalidateCache, resetState } from '../infrastructure/hook-state';
import { analyzeToolOutput } from '../posttool/posttool-core';

let passed = 0;
let failed = 0;
const STATE_DIR = path.join(process.cwd(), '.spec', 'orchestrator');

function test(name: string, fn: () => void): void {
  resetState();
  invalidateCache();
  fs.mkdirSync(STATE_DIR, { recursive: true });
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (error) {
    failed++;
    console.log(`  [FAIL] ${name}`);
    console.log(`    ${(error as Error).message}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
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

  assert(result.halt !== null, 'HALT analysis should return metadata');
  assertEqual(result.halt?.skill, 'design-create-components', 'HALT skill');
  assertEqual(result.halt?.missingInputs.join(','), 'brand_voice,customer_examples', 'HALT missing inputs');
});

test('analyzeToolOutput rate-limits invented-data warnings through hook state', () => {
  const output = 'The skill invented a placeholder because the source was missing and not provided.';

  analyzeToolOutput(output, 'write-content');
  const first = getNoticeStats('missing-halt');
  analyzeToolOutput(output, 'write-content');
  const second = getNoticeStats('missing-halt');

  assertEqual(first.count, 1, 'First warning should increment notice count');
  assertEqual(second.count, 1, 'Second immediate warning should be rate-limited');
});

test('deliverable verification rename is wired through runtime', () => {
  assert(readRepoFile('.claude/hooks/posttool/posttool-core.ts').includes('runDeliverableVerification'), 'posttool-core should call runDeliverableVerification');
  assert(readRepoFile('.claude/hooks/infrastructure/deliverable-verification.ts').includes('deliverable-verification-passed'), 'deliverable verification should emit renamed events');
  assert(!readRepoFile('.claude/hooks/pretool/pretool-task.ts').includes('SUBAGENT_ALLOWLIST'), 'pretool-task should not keep verification bypass allowlists');
});

test('posttool hooks wrap drainQueue in fail-open boundary before exitAllow', () => {
  for (const relativePath of [
    '.claude/hooks/posttool/posttool-task.ts',
    '.claude/hooks/posttool/posttool-skill.ts'
  ]) {
    const source = readRepoFile(relativePath).replace(/\r\n/g, '\n');
    const helperIndex = source.indexOf('function drainAndExitAllow(): never');
    const tryIndex = source.indexOf('try {\n    const gitDrainResult = drainQueue();', helperIndex);
    const catchIndex = source.indexOf('} catch (error) {', tryIndex);
    const exitAllowIndex = source.indexOf('exitAllow();', catchIndex);
    const usageIndex = source.indexOf('drainAndExitAllow();', helperIndex + 1);

    assert(helperIndex >= 0, `${relativePath} should define a shared drain-and-exit helper`);
    assert(tryIndex > helperIndex, `${relativePath} should call drainQueue inside helper try`);
    assert(catchIndex > tryIndex, `${relativePath} should catch drainQueue failures`);
    assert(exitAllowIndex > catchIndex, `${relativePath} should still reach exitAllow after drainQueue catch`);
    assert(usageIndex > helperIndex, `${relativePath} should use the shared drain-and-exit helper`);
  }
});

test('posttool-task early exit still surfaces git drain failures and preserves the queued signal', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hook-runtime-overhead-'));
  const hookPath = path.join(process.cwd(), '.claude', 'hooks', 'posttool', 'posttool-task.ts');
  const stateDir = path.join(tempDir, '.spec', 'orchestrator');
  const statePath = path.join(stateDir, '.hook-state.json');

  fs.mkdirSync(stateDir, { recursive: true });
  fs.mkdirSync(path.join(tempDir, '.claude', 'workflow'), { recursive: true });
  fs.writeFileSync(path.join(tempDir, '.claude', 'workflow', 'orchestrator.md'), '# Orchestrator\n', 'utf8');
  fs.writeFileSync(
    path.join(stateDir, 'git-config.yaml'),
    [
      'git_automation:',
      '  enabled: true',
      '  commit_on_phase_complete: true',
      '  commit_on_task_complete: true',
      '  merge_on_blueprint_complete: true',
      '  merge_on_task_complete: true',
      '  delete_branch_after_merge: true'
    ].join('\n') + '\n',
    'utf8'
  );
  fs.writeFileSync(
    statePath,
    JSON.stringify({
      git_queue: [
        {
          id: 'signal-1',
          action: 'branch',
          skill: 'dev-test-feature',
          createdAt: new Date().toISOString()
        }
      ]
    }, null, 2),
    'utf8'
  );

  try {
    const result = spawnSync('bun', [hookPath], {
      cwd: tempDir,
      input: JSON.stringify({
        toolName: 'Task',
        toolInput: { prompt: 'Run this task.' },
        toolOutput: ''
      }),
      encoding: 'utf8',
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempDir,
        TAMDOMA_TEST_MODE: 'true'
      }
    });

    assertEqual(result.status, 0, 'posttool-task should fail-open on drain failure');
    const combinedOutput = `${result.stdout || ''}${result.stderr || ''}`;
    assert(combinedOutput.includes('git drain warning'), 'drain failure should still be surfaced');

    const state = JSON.parse(fs.readFileSync(statePath, 'utf8')) as { git_queue?: Array<unknown> };
    assertEqual(Array.isArray(state.git_queue) ? state.git_queue.length : 0, 1, 'failed git signal should remain queued');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('git-executor keeps process.exit in CLI wrapper, not drainQueue', () => {
  const source = readRepoFile('.claude/workflow/scripts/git-executor.ts');
  const drainStart = source.indexOf('export function drainQueue');
  const mainStart = source.indexOf('function main(): void', drainStart);
  const drainBody = source.slice(drainStart, mainStart);
  const mainBody = source.slice(mainStart);

  assert(drainStart >= 0 && mainStart > drainStart, 'git-executor should define drainQueue before main');
  assert(!drainBody.includes('process.exit'), 'drainQueue must not call process.exit');
  assert(mainBody.includes('process.exit'), 'CLI wrapper should still translate result to process.exit');
});

test('settings remove no-op grep hook and extra git executor hooks', () => {
  const settings = readRepoFile('.claude/settings.json');
  assert(!settings.includes('pretool-grep.ts'), 'settings should not register pretool-grep');
  assert(!settings.includes('posttool-git-executor.ts'), 'settings should not register posttool-git-executor');
});

console.log('\n==================================================');
console.log(`Hook Runtime Overhead Tests: ${passed} passed, ${failed} failed`);

resetState();
invalidateCache();

if (failed > 0) {
  process.exit(1);
}
