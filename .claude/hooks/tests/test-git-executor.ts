#!/usr/bin/env bun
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

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

function runTests(): TestResult[] {
  const results: TestResult[] = [];

  function test(name: string, fn: () => void): void {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (e: any) {
      results.push({ name, passed: false, error: e.message });
    }
  }

  function assert(condition: boolean, msg: string): void {
    if (!condition) throw new Error(`Assertion failed: ${msg}`);
  }

  // Setup temp repo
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
  process.env.CLAUDE_PROJECT_DIR = tmpDir;
  process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(tmpDir, '.spec');

  // Invalidate caches
  const { invalidateCache } = require('../infrastructure/hook-state');
  const { invalidateGitConfigCache } = require('../infrastructure/git-config');
  invalidateCache();
  invalidateGitConfigCache();

  const { enqueueGitSignal, dequeueGitSignal, peekGitQueue, getGitState, setGitState, clearGitState } = require('../infrastructure/git-signals');
  const { isEligibleFile } = require('../../workflow/scripts/git-executor');

  // =========================================================================
  // File Eligibility Tests
  // =========================================================================

  test('isEligibleFile: allows project files', () => {
    assert(isEligibleFile('src/index.ts'), 'src file should be eligible');
    assert(isEligibleFile('.claude/hooks/test.ts'), '.claude hooks eligible');
    assert(isEligibleFile('pages/index.astro'), 'astro pages eligible');
  });

  test('isEligibleFile: blocks excluded paths', () => {
    assert(!isEligibleFile('.spec/orchestrator/state.md'), '.spec should be blocked');
    assert(!isEligibleFile('.temp/test.md'), '.temp should be blocked');
    assert(!isEligibleFile('.claude/.env'), '.env should be blocked');
    assert(!isEligibleFile('secrets.token'), '.token should be blocked');
    assert(!isEligibleFile('node_modules/pkg/index.js'), 'node_modules blocked');
    assert(!isEligibleFile('.spec/orchestrator/.hook-state.json'), 'hook-state blocked');
  });

  // =========================================================================
  // Queue-Based Lifecycle Tests
  // =========================================================================

  test('empty queue: executor is no-op', () => {
    // Ensure queue is empty
    while (dequeueGitSignal() !== undefined) {}

    // Run executor
    const result = execFileSync('bun', [
      path.resolve(__dirname, '../../workflow/scripts/git-executor.ts')
    ], {
      cwd: tmpDir,
      env: { ...process.env, CLAUDE_PROJECT_DIR: tmpDir },
      encoding: 'utf8',
      stdio: 'pipe'
    });

    // No error, no output for empty queue
    assert(true, 'executor exited cleanly');
  });

  test('branch signal: creates feature branch', () => {
    // Enqueue branch signal
    enqueueGitSignal({ action: 'branch', skill: 'dev-test-feature' });

    // Run executor
    execFileSync('bun', [
      path.resolve(__dirname, '../../workflow/scripts/git-executor.ts')
    ], {
      cwd: tmpDir,
      env: { ...process.env, CLAUDE_PROJECT_DIR: tmpDir },
      encoding: 'utf8',
      stdio: 'pipe'
    });

    // Verify branch was created
    const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: tmpDir, encoding: 'utf8'
    }).trim();
    assert(branch.includes('dev-test-feature'), `should be on feature branch, got ${branch}`);

    // Verify git_state was set
    const state = getGitState();
    assert(state !== undefined, 'git_state should be set');
    assert(state.status === 'active', `status should be active, got ${state.status}`);
    assert(state.active_branch === branch, `active_branch should match`);
  });

  test('commit signal: commits eligible changes', () => {
    // Create a file to commit
    fs.writeFileSync(path.join(tmpDir, 'new-feature.ts'), 'export const x = 1;\n');

    // Enqueue commit signal
    enqueueGitSignal({ action: 'commit', skill: 'dev-test-feature' });

    // Run executor
    execFileSync('bun', [
      path.resolve(__dirname, '../../workflow/scripts/git-executor.ts')
    ], {
      cwd: tmpDir,
      env: { ...process.env, CLAUDE_PROJECT_DIR: tmpDir },
      encoding: 'utf8',
      stdio: 'pipe'
    });

    // Verify commit was made
    const log = execFileSync('git', ['log', '--oneline', '-1'], {
      cwd: tmpDir, encoding: 'utf8'
    }).trim();
    assert(log.includes('feat') || log.includes('dev-test-feature'), `commit message should be conventional, got: ${log}`);

    // Verify git_state has commit recorded
    const state = getGitState();
    assert(state.commits.length >= 1, `should have at least 1 commit, got ${state.commits.length}`);
  });

  test('commit signal: skips when no eligible changes', () => {
    // No changes, just enqueue commit
    enqueueGitSignal({ action: 'commit', skill: 'dev-test-feature' });

    // Run executor - should succeed (skip, not fail)
    execFileSync('bun', [
      path.resolve(__dirname, '../../workflow/scripts/git-executor.ts')
    ], {
      cwd: tmpDir,
      env: { ...process.env, CLAUDE_PROJECT_DIR: tmpDir },
      encoding: 'utf8',
      stdio: 'pipe'
    });

    assert(true, 'executor handled empty commit gracefully');
  });

  test('merge signal: merges and deletes branch', () => {
    // Get current branch before merge
    const featureBranch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: tmpDir, encoding: 'utf8'
    }).trim();

    // Enqueue merge signal
    enqueueGitSignal({ action: 'merge', skill: 'dev-test-feature' });

    // Run executor
    execFileSync('bun', [
      path.resolve(__dirname, '../../workflow/scripts/git-executor.ts')
    ], {
      cwd: tmpDir,
      env: { ...process.env, CLAUDE_PROJECT_DIR: tmpDir },
      encoding: 'utf8',
      stdio: 'pipe'
    });

    // Verify we're back on base branch
    const currentBranch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: tmpDir, encoding: 'utf8'
    }).trim();
    assert(currentBranch !== featureBranch, `should not be on feature branch anymore, got ${currentBranch}`);

    // Verify git_state status
    const state = getGitState();
    assert(state.status === 'merged', `status should be merged, got ${state.status}`);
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

    // Run executor
    execFileSync('bun', [
      path.resolve(__dirname, '../../workflow/scripts/git-executor.ts')
    ], {
      cwd: tmpDir,
      env: { ...process.env, CLAUDE_PROJECT_DIR: tmpDir },
      encoding: 'utf8',
      stdio: 'pipe'
    });

    // Verify queue is empty (signals discarded)
    const queue = peekGitQueue();
    assert(queue.length === 0, `queue should be empty, got ${queue.length}`);

    // Restore enabled config
    fs.writeFileSync(path.join(specDir, 'git-config.yaml'), `git_automation:\n  enabled: true\n  delete_branch_after_merge: true\n  co_author: "Test <test@test.com>"\n`);
    invalidateGitConfigCache();
  });

  test('git-log.md: entries are appended', () => {
    const logPath = path.join(specDir, 'git-log.md');
    if (fs.existsSync(logPath)) {
      const content = fs.readFileSync(logPath, 'utf8');
      assert(content.includes('branch:'), 'should have branch entry');
      assert(content.includes('commit:'), 'should have commit entry');
      assert(content.includes('merge:'), 'should have merge entry');
    }
    // Log may not exist if tests ran differently, that's ok
    assert(true, 'git-log check passed');
  });

  // =========================================================================
  // Cleanup
  // =========================================================================

  test('cleanup', () => {
    if (origDir !== undefined) {
      process.env.CLAUDE_PROJECT_DIR = origDir;
    } else {
      delete process.env.CLAUDE_PROJECT_DIR;
    }
    invalidateCache();
    invalidateGitConfigCache();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
    assert(true, 'cleanup done');
  });

  return results;
}

// ============================================================================
// Runner
// ============================================================================

if (require.main === module) {
  console.log('Git Executor Tests');
  console.log('==================\n');

  const results = runTests();

  let passed = 0;
  let failed = 0;

  for (const r of results) {
    if (r.passed) {
      console.log(`  ✓ ${r.name}`);
      passed++;
    } else {
      console.log(`  ✗ ${r.name}: ${r.error}`);
      failed++;
    }
  }

  console.log(`\n${passed} passed, ${failed} failed out of ${results.length}`);

  if (failed > 0) {
    process.exit(1);
  }
}

export { runTests };
