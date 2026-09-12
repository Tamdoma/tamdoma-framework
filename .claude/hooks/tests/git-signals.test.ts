/**
 * UNIT TESTS — git-signals.ts (FIFO queue)
 *
 * Tests signal queueing, dequeueing, ordering, and shared emitter.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { afterAll, beforeEach, expect, test } from 'bun:test';
import { resetHookState } from './harness/index';

// Setup: create temp state dir and set env before requiring modules that
// resolve repoRoot()/rootSpecDir().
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
const origSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
process.env.CLAUDE_PROJECT_DIR = tmpDir;
process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(tmpDir, '.spec');

const { invalidateGitConfigCache } = require('../infrastructure/git-config') as typeof import('../infrastructure/git-config');
invalidateGitConfigCache();

const {
  enqueueGitSignal, dequeueGitSignal, peekGitQueue,
  emitGitCommitSignal, getGitState, setGitState, clearGitState
} = require('../infrastructure/git-signals') as typeof import('../infrastructure/git-signals');

beforeEach(() => {
  resetHookState();
});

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
  fs.rmSync(tmpDir, { recursive: true, force: true });
  resetHookState();
  invalidateGitConfigCache();
});

test('empty queue: dequeue returns undefined', () => {
  const result = dequeueGitSignal();
  expect(result, `expected undefined, got ${JSON.stringify(result)}`).toBeUndefined();
});

test('empty queue: peek returns empty array', () => {
  const queue = peekGitQueue();
  expect(Array.isArray(queue) && queue.length === 0, 'should be empty array').toBe(true);
});

test('enqueue single signal', () => {
  enqueueGitSignal({ action: 'branch', skill: 'dev-test' });
  const queue = peekGitQueue();
  expect(queue.length, `expected 1 item, got ${queue.length}`).toBe(1);
  expect(queue[0].action, 'action should be branch').toBe('branch');
  expect(queue[0].skill, 'skill should match').toBe('dev-test');
  expect(typeof queue[0].id === 'string' && queue[0].id.length > 0, 'should have id').toBe(true);
  expect(typeof queue[0].createdAt === 'string', 'should have timestamp').toBe(true);
});

test('FIFO ordering: enqueue [branch, commit, merge] => dequeue in order', () => {
  enqueueGitSignal({ action: 'branch', skill: 'dev-test' });
  enqueueGitSignal({ action: 'commit', skill: 'dev-test', phase: 'phase-1' });
  enqueueGitSignal({ action: 'merge', skill: 'dev-test' });

  const first = dequeueGitSignal();
  expect(first?.action, `first should be branch, got ${first?.action}`).toBe('branch');

  const second = dequeueGitSignal();
  expect(second?.action, `second should be commit, got ${second?.action}`).toBe('commit');
  expect(second?.phase, 'should have phase').toBe('phase-1');

  const third = dequeueGitSignal();
  expect(third?.action, `third should be merge, got ${third?.action}`).toBe('merge');

  const fourth = dequeueGitSignal();
  expect(fourth, 'queue should be empty').toBeUndefined();
});

test('idempotent consumption: dequeue removes item', () => {
  enqueueGitSignal({ action: 'commit', skill: 'dev-test' });
  const item = dequeueGitSignal();
  expect(item?.action, 'should dequeue commit').toBe('commit');

  const queue = peekGitQueue();
  expect(queue.length, `queue should be empty after dequeue, got ${queue.length}`).toBe(0);
});

test('enqueue preserves extra fields', () => {
  enqueueGitSignal({
    action: 'commit',
    skill: 'dev-test',
    phase: 'phase-2',
    blueprint: 'seo-overhaul',
    log_path: '.spec/logs/test.md'
  });

  const item = dequeueGitSignal();
  expect(item?.blueprint, 'blueprint preserved').toBe('seo-overhaul');
  expect(item?.log_path, 'log_path preserved').toBe('.spec/logs/test.md');
});

test('emitGitCommitSignal: enqueues commit signal', () => {
  emitGitCommitSignal({ phase: 'planning', skill: 'dev-create-pages' });
  const queue = peekGitQueue();
  expect(queue.length, `expected 1, got ${queue.length}`).toBe(1);
  expect(queue[0].action, 'should be commit').toBe('commit');
  expect(queue[0].phase, 'should have phase').toBe('planning');
});

test('emitGitCommitSignal: respects config disabled', () => {
  // Write disabled config
  fs.writeFileSync(path.join(specDir, 'git-config.yaml'), `git_automation:
  enabled: false
`);
  invalidateGitConfigCache();

  emitGitCommitSignal({ phase: 'planning', skill: 'dev-test' });
  const queue = peekGitQueue();
  expect(queue.length, `should not enqueue when disabled, got ${queue.length}`).toBe(0);

  // Restore enabled config
  fs.writeFileSync(path.join(specDir, 'git-config.yaml'), `git_automation:
  enabled: true
  commit_on_phase_complete: true
  commit_on_task_complete: true
`);
  invalidateGitConfigCache();
});

test('getGitState: returns undefined when not set', () => {
  const state = getGitState();
  expect(state, 'should be undefined initially').toBeUndefined();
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
  expect(retrieved?.active_branch, 'branch should match').toBe('feature/test');
  expect(retrieved?.status, 'status should match').toBe('active');
});

test('clearGitState removes state', () => {
  clearGitState();
  const state = getGitState();
  expect(state, 'should be undefined after clear').toBeUndefined();
});
