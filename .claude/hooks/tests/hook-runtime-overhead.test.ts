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
  expect(!readRepoFile('.claude/hooks/pretool/pretool-agent.ts').includes('SUBAGENT_ALLOWLIST'), 'pretool-agent should not keep verification bypass allowlists').toBe(true);
});

test('posttool hooks wrap drainQueue in fail-open boundary before exitAllow', () => {
  for (const relativePath of [
    '.claude/hooks/posttool/posttool-agent.ts',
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

test('posttool-agent early exit still surfaces git drain failures and preserves the queued signal', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hook-runtime-overhead-'));
  const hookPath = path.join(process.cwd(), '.claude', 'hooks', 'posttool', 'posttool-agent.ts');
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
        toolName: 'Agent',
        toolInput: { prompt: 'Run this task.' },
        toolOutput: ''
      }),
      encoding: 'utf8',
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempDir,
        TAMDOMA_TEST_SPEC_ROOT: path.join(tempDir, '.spec'),
        TAMDOMA_TEST_MODE: 'true'
      }
    });

    expect(result.status, 'posttool-agent should fail-open on drain failure').toBe(0);
    const combinedOutput = `${result.stdout || ''}${result.stderr || ''}`;
    expect(combinedOutput.includes('git drain warning'), 'drain failure should still be surfaced').toBe(true);

    const state = JSON.parse(fs.readFileSync(statePath, 'utf8')) as { git_queue?: Array<unknown> };
    expect(Array.isArray(state.git_queue) ? state.git_queue.length : 0, 'failed git signal should remain queued').toBe(1);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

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

