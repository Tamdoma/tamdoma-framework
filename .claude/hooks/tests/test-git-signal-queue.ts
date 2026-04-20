#!/usr/bin/env bun
/**
 * UNIT TESTS â€” git-signals.ts (FIFO queue)
 *
 * Tests signal queueing, dequeueing, ordering, and shared emitter.
 */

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

  // Setup: create temp state dir and set env
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-signal-test-'));
  const specDir = path.join(tmpDir, '.spec', 'orchestrator');
  fs.mkdirSync(specDir, { recursive: true });

  // Write a git-config.yaml so loadGitConfig works
  fs.writeFileSync(path.join(specDir, 'git-config.yaml'), `git_automation:
  enabled: true
  commit_on_phase_complete: true
  commit_on_task_complete: true
  merge_on_blueprint_complete: true
  merge_on_task_complete: true
  delete_branch_after_merge: true
  co_author: "Test <test@test.com>"
`);

  // Also create the orchestrator.md so repoRoot discovery works
  const claudeDir = path.join(tmpDir, '.claude', 'workflow');
  fs.mkdirSync(claudeDir, { recursive: true });
  fs.writeFileSync(path.join(claudeDir, 'orchestrator.md'), '# Orchestrator');

  const origDir = process.env.CLAUDE_PROJECT_DIR;
  process.env.CLAUDE_PROJECT_DIR = tmpDir;

  // Invalidate caches
  const { invalidateCache } = require('../infrastructure/hook-state');
  const { invalidateGitConfigCache } = require('../infrastructure/git-config');
  invalidateCache();
  invalidateGitConfigCache();

  const {
    enqueueGitSignal, dequeueGitSignal, peekGitQueue,
    emitGitCommitSignal, getGitState, setGitState, clearGitState
  } = require('../infrastructure/git-signals');

  // =========================================================================
  // Queue Tests
  // =========================================================================

  test('empty queue: dequeue returns undefined', () => {
    const result = dequeueGitSignal();
    assert(result === undefined, `expected undefined, got ${JSON.stringify(result)}`);
  });

  test('empty queue: peek returns empty array', () => {
    const queue = peekGitQueue();
    assert(Array.isArray(queue) && queue.length === 0, 'should be empty array');
  });

  test('enqueue single signal', () => {
    enqueueGitSignal({ action: 'branch', skill: 'dev-test' });
    const queue = peekGitQueue();
    assert(queue.length === 1, `expected 1 item, got ${queue.length}`);
    assert(queue[0].action === 'branch', 'action should be branch');
    assert(queue[0].skill === 'dev-test', 'skill should match');
    assert(typeof queue[0].id === 'string' && queue[0].id.length > 0, 'should have id');
    assert(typeof queue[0].createdAt === 'string', 'should have timestamp');
  });

  test('FIFO ordering: enqueue [branch, commit, merge] => dequeue in order', () => {
    // Clear queue first
    while (dequeueGitSignal() !== undefined) {}

    enqueueGitSignal({ action: 'branch', skill: 'dev-test' });
    enqueueGitSignal({ action: 'commit', skill: 'dev-test', phase: 'phase-1' });
    enqueueGitSignal({ action: 'merge', skill: 'dev-test' });

    const first = dequeueGitSignal();
    assert(first?.action === 'branch', `first should be branch, got ${first?.action}`);

    const second = dequeueGitSignal();
    assert(second?.action === 'commit', `second should be commit, got ${second?.action}`);
    assert(second?.phase === 'phase-1', 'should have phase');

    const third = dequeueGitSignal();
    assert(third?.action === 'merge', `third should be merge, got ${third?.action}`);

    const fourth = dequeueGitSignal();
    assert(fourth === undefined, 'queue should be empty');
  });

  test('idempotent consumption: dequeue removes item', () => {
    enqueueGitSignal({ action: 'commit', skill: 'dev-test' });
    const item = dequeueGitSignal();
    assert(item?.action === 'commit', 'should dequeue commit');

    const queue = peekGitQueue();
    assert(queue.length === 0, `queue should be empty after dequeue, got ${queue.length}`);
  });

  test('enqueue preserves extra fields', () => {
    while (dequeueGitSignal() !== undefined) {}

    enqueueGitSignal({
      action: 'commit',
      skill: 'dev-test',
      phase: 'phase-2',
      blueprint: 'seo-overhaul',
      log_path: '.spec/logs/test.md'
    });

    const item = dequeueGitSignal();
    assert(item?.blueprint === 'seo-overhaul', 'blueprint preserved');
    assert(item?.log_path === '.spec/logs/test.md', 'log_path preserved');
  });

  // =========================================================================
  // Shared Emitter Tests
  // =========================================================================

  test('emitGitCommitSignal: enqueues commit signal', () => {
    while (dequeueGitSignal() !== undefined) {}

    emitGitCommitSignal({ phase: 'planning', skill: 'dev-create-pages' });
    const queue = peekGitQueue();
    assert(queue.length === 1, `expected 1, got ${queue.length}`);
    assert(queue[0].action === 'commit', 'should be commit');
    assert(queue[0].phase === 'planning', 'should have phase');
  });

  test('emitGitCommitSignal: respects config disabled', () => {
    while (dequeueGitSignal() !== undefined) {}

    // Write disabled config
    fs.writeFileSync(path.join(specDir, 'git-config.yaml'), `git_automation:
  enabled: false
`);
    invalidateGitConfigCache();

    emitGitCommitSignal({ phase: 'planning', skill: 'dev-test' });
    const queue = peekGitQueue();
    assert(queue.length === 0, `should not enqueue when disabled, got ${queue.length}`);

    // Restore enabled config
    fs.writeFileSync(path.join(specDir, 'git-config.yaml'), `git_automation:
  enabled: true
  commit_on_phase_complete: true
  commit_on_task_complete: true
`);
    invalidateGitConfigCache();
  });

  // =========================================================================
  // Git State Tests
  // =========================================================================

  test('getGitState: returns undefined when not set', () => {
    const state = getGitState();
    assert(state === undefined, 'should be undefined initially');
  });

  test('setGitState and getGitState roundtrip', () => {
    const testState = {
      active_branch: 'feature/test',
      base_branch: 'main',
      created_at: new Date().toISOString(),
      mode: 'direct' as const,
      commits: [],
      status: 'active' as const
    };
    setGitState(testState);

    const retrieved = getGitState();
    assert(retrieved?.active_branch === 'feature/test', 'branch should match');
    assert(retrieved?.status === 'active', 'status should match');
  });

  test('clearGitState removes state', () => {
    clearGitState();
    const state = getGitState();
    assert(state === undefined, 'should be undefined after clear');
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
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
    invalidateCache();
    invalidateGitConfigCache();
    assert(true, 'cleanup done');
  });

  return results;
}

// ============================================================================
// Runner
// ============================================================================

if (require.main === module) {
  console.log('Git Signal Queue Tests');
  console.log('======================\n');

  const results = runTests();

  let passed = 0;
  let failed = 0;

  for (const r of results) {
    if (r.passed) {
      console.log(`  âœ“ ${r.name}`);
      passed++;
    } else {
      console.log(`  âœ— ${r.name}: ${r.error}`);
      failed++;
    }
  }

  console.log(`\n${passed} passed, ${failed} failed out of ${results.length}`);

  if (failed > 0) {
    process.exit(1);
  }
}

export { runTests };
