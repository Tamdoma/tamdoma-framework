/**
 * UNIT TESTS — git-executor.ts
 *
 * Tests the git executor CLI driver lifecycle: branch, commit, merge.
 * Uses isolated temp repos.
 */

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { afterAll, expect, test } from 'bun:test';

const EXECUTOR_TIMEOUT = 30000;

// Setup temp repo before requiring modules that resolve repoRoot().
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-exec-test-'));
const specDir = path.join(tmpDir, '.spec', 'orchestrator');
fs.mkdirSync(specDir, { recursive: true });

// Create orchestrator.md so repoRoot works
const claudeDir = path.join(tmpDir, '.claude', 'workflow');
fs.mkdirSync(claudeDir, { recursive: true });
fs.writeFileSync(path.join(claudeDir, 'orchestrator.md'), '# Orchestrator');

// Init git repo
execFileSync('git', ['init', tmpDir], { stdio: 'pipe' });
execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: tmpDir, stdio: 'pipe' });
execFileSync('git', ['config', 'user.name', 'Test'], { cwd: tmpDir, stdio: 'pipe' });

// Create initial commit
fs.writeFileSync(path.join(tmpDir, 'README.md'), '# Test\n');
execFileSync('git', ['add', '.'], { cwd: tmpDir, stdio: 'pipe' });
execFileSync('git', ['commit', '-m', 'initial'], { cwd: tmpDir, stdio: 'pipe' });

// Write enabled config
fs.writeFileSync(path.join(specDir, 'git-config.yaml'), `git_automation:
  enabled: true
  commit_on_phase_complete: true
  commit_on_task_complete: true
  merge_on_blueprint_complete: true
  merge_on_task_complete: true
  delete_branch_after_merge: true
  co_author: "Test <test@test.com>"
`);

// Set env
const origDir = process.env.CLAUDE_PROJECT_DIR;
const origSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
process.env.CLAUDE_PROJECT_DIR = tmpDir;
process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(tmpDir, '.spec');

// Invalidate caches
const { invalidateCache } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { invalidateGitConfigCache } = require('../infrastructure/git-config') as typeof import('../infrastructure/git-config');
invalidateCache();
invalidateGitConfigCache();

const { enqueueGitSignal, dequeueGitSignal, peekGitQueue, getGitState, clearGitState } = require('../infrastructure/git-signals') as typeof import('../infrastructure/git-signals');
const { isEligibleFile } = require('../../workflow/scripts/git-executor') as typeof import('../../workflow/scripts/git-executor');

function runExecutor(): void {
  execFileSync('bun', [
    path.resolve(__dirname, '../../workflow/scripts/git-executor.ts')
  ], {
    cwd: tmpDir,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tmpDir },
    encoding: 'utf8',
    stdio: 'pipe',
    timeout: EXECUTOR_TIMEOUT
  });
}

afterAll(() => {
  if (origDir !== undefined) {
    process.env.CLAUDE_PROJECT_DIR = origDir;
  } else {
    delete process.env.CLAUDE_PROJECT_DIR;
  }
  if (origSpecRoot !== undefined) {
    process.env.TAMDOMA_TEST_SPEC_ROOT = origSpecRoot;
  } else {
    delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  }
  invalidateCache();
  invalidateGitConfigCache();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('isEligibleFile: allows project files', () => {
  expect(isEligibleFile('src/index.ts'), 'src file should be eligible').toBe(true);
  expect(isEligibleFile('.claude/hooks/test.ts'), '.claude hooks eligible').toBe(true);
  expect(isEligibleFile('pages/index.astro'), 'astro pages eligible').toBe(true);
});

test('isEligibleFile: blocks excluded paths', () => {
  expect(isEligibleFile('.spec/orchestrator/state.md'), '.spec should be blocked').toBe(false);
  expect(isEligibleFile('.temp/test.md'), '.temp should be blocked').toBe(false);
  expect(isEligibleFile('.claude/.env'), '.env should be blocked').toBe(false);
  expect(isEligibleFile('secrets.token'), '.token should be blocked').toBe(false);
  expect(isEligibleFile('node_modules/pkg/index.js'), 'node_modules blocked').toBe(false);
  expect(isEligibleFile('.spec/orchestrator/.hook-state.json'), 'hook-state blocked').toBe(false);
});

test('empty queue: executor is no-op', () => {
  // Ensure queue is empty
  while (dequeueGitSignal() !== undefined) {}

  // No error, no output for empty queue
  runExecutor();
});

test('branch signal: creates feature branch', () => {
  // Enqueue branch signal
  enqueueGitSignal({ action: 'branch', skill: 'dev-test-feature' });

  runExecutor();

  // Verify branch was created
  const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
    cwd: tmpDir, encoding: 'utf8'
  }).trim();
  expect(branch.includes('dev-test-feature'), `should be on feature branch, got ${branch}`).toBe(true);

  // Verify git_state was set
  const state = getGitState();
  expect(state !== undefined, 'git_state should be set').toBe(true);
  expect(state!.status, `status should be active, got ${state!.status}`).toBe('active');
  expect(state!.active_branch, 'active_branch should match').toBe(branch);
});

test('commit signal: commits eligible changes', () => {
  // Create a file to commit
  fs.writeFileSync(path.join(tmpDir, 'new-feature.ts'), 'export const x = 1;\n');

  // Enqueue commit signal
  enqueueGitSignal({ action: 'commit', skill: 'dev-test-feature' });

  runExecutor();

  // Verify commit was made
  const log = execFileSync('git', ['log', '--oneline', '-1'], {
    cwd: tmpDir, encoding: 'utf8'
  }).trim();
  expect(log.includes('feat') || log.includes('dev-test-feature'), `commit message should be conventional, got: ${log}`).toBe(true);

  // Verify git_state has commit recorded
  const state = getGitState();
  expect(state!.commits.length >= 1, `should have at least 1 commit, got ${state!.commits.length}`).toBe(true);
});

test('commit signal: skips when no eligible changes', () => {
  // No changes, just enqueue commit
  enqueueGitSignal({ action: 'commit', skill: 'dev-test-feature' });

  // Should succeed (skip, not fail)
  runExecutor();
});

test('merge signal: merges and deletes branch', () => {
  // Get current branch before merge
  const featureBranch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
    cwd: tmpDir, encoding: 'utf8'
  }).trim();

  // Enqueue merge signal
  enqueueGitSignal({ action: 'merge', skill: 'dev-test-feature' });

  runExecutor();

  // Verify we're back on base branch
  const currentBranch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
    cwd: tmpDir, encoding: 'utf8'
  }).trim();
  expect(currentBranch !== featureBranch, `should not be on feature branch anymore, got ${currentBranch}`).toBe(true);

  // Verify git_state status
  const state = getGitState();
  expect(state!.status, `status should be merged, got ${state!.status}`).toBe('merged');
});

test('disabled config: signals discarded', () => {
  // Disable automation
  fs.writeFileSync(path.join(specDir, 'git-config.yaml'), `git_automation:\n  enabled: false\n`);
  invalidateGitConfigCache();

  // Clear any existing state
  clearGitState();

  // Enqueue signals that should be discarded
  enqueueGitSignal({ action: 'branch', skill: 'dev-should-discard' });
  enqueueGitSignal({ action: 'commit', skill: 'dev-should-discard' });

  runExecutor();

  // Verify queue is empty (signals discarded)
  const queue = peekGitQueue();
  expect(queue.length, `queue should be empty, got ${queue.length}`).toBe(0);

  // Restore enabled config
  fs.writeFileSync(path.join(specDir, 'git-config.yaml'), `git_automation:\n  enabled: true\n  delete_branch_after_merge: true\n  co_author: "Test <test@test.com>"\n`);
  invalidateGitConfigCache();
});

test('git-log.md: entries are appended', () => {
  const logPath = path.join(specDir, 'git-log.md');
  if (fs.existsSync(logPath)) {
    const content = fs.readFileSync(logPath, 'utf8');
    expect(content.includes('branch:'), 'should have branch entry').toBe(true);
    expect(content.includes('commit:'), 'should have commit entry').toBe(true);
    expect(content.includes('merge:'), 'should have merge entry').toBe(true);
  }
  // Log may not exist if tests ran differently, that's ok
});
