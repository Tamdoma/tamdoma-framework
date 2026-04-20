#!/usr/bin/env bun
/**
 * Parallel Phase Tracker Regression Tests
 *
 * Covers:
 * - initParallelPhaseTracker sets up state correctly
 * - recordParallelWorkerCompletion counts workers and advances on last
 * - Fail-closed: no tracker → returns false (does not auto-advance)
 * - 2-worker completion lifecycle: init(2) → record → false → record → true
 * - Phase mismatch returns false
 */

import * as fs from 'fs';
import * as path from 'path';

const ROOT = process.cwd();
const STATE_DIR = path.join(ROOT, '.spec', 'orchestrator');
const HOOK_STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const HOOK_STATE_LOCK = HOOK_STATE_PATH + '.lock';

const HOOK_STATE_BACKUP = HOOK_STATE_PATH + '.parallel-tracker-backup';

let hookState: any;

let passed = 0;
let failed = 0;

function loadModule(): void {
  delete require.cache[require.resolve('../infrastructure/hook-state')];
  hookState = require('../infrastructure/hook-state');
}

function backupFiles(): void {
  if (fs.existsSync(HOOK_STATE_PATH)) {
    fs.copyFileSync(HOOK_STATE_PATH, HOOK_STATE_BACKUP);
  }
}

function restoreFiles(): void {
  if (fs.existsSync(HOOK_STATE_BACKUP)) {
    fs.copyFileSync(HOOK_STATE_BACKUP, HOOK_STATE_PATH);
    fs.unlinkSync(HOOK_STATE_BACKUP);
  } else if (fs.existsSync(HOOK_STATE_PATH)) {
    fs.unlinkSync(HOOK_STATE_PATH);
  }
  // Clean up stale lock
  if (fs.existsSync(HOOK_STATE_LOCK)) {
    try { fs.unlinkSync(HOOK_STATE_LOCK); } catch {}
  }
}

function assert(condition: boolean, label: string): void {
  if (condition) {
    console.log(`  [PASS] ${label}`);
    passed++;
  } else {
    console.log(`  [FAIL] ${label}`);
    failed++;
  }
}

function resetState(): void {
  hookState.invalidateCache();
  hookState.writeHookState({});
}

function main(): void {
  console.log('Parallel Phase Tracker Regression Tests\n');

  backupFiles();

  try {
    loadModule();
    resetState();

    // Test 1: initParallelPhaseTracker creates state
    console.log('Initialization:');
    hookState.initParallelPhaseTracker('test-phase', 3);
    const tracker = hookState.getParallelPhaseTracker();
    assert(tracker !== null, 'Tracker is not null after init');
    assert(tracker?.phase === 'test-phase', 'Phase name matches');
    assert(tracker?.expected === 3, 'Expected workers = 3');
    assert(tracker?.completed === 0, 'Completed starts at 0');
    resetState();

    // Test 2: Fail-closed — no tracker → returns false
    console.log('\nFail-closed (no tracker):');
    const noTrackerResult = hookState.recordParallelWorkerCompletion('orphan-phase');
    assert(noTrackerResult === false, 'Returns false when no tracker exists');
    resetState();

    // Test 3: Phase mismatch → returns false
    console.log('\nPhase mismatch:');
    hookState.initParallelPhaseTracker('phase-a', 2);
    const mismatchResult = hookState.recordParallelWorkerCompletion('phase-b');
    assert(mismatchResult === false, 'Returns false on phase mismatch');
    resetState();

    // Test 4: 2-worker lifecycle
    console.log('\n2-worker completion lifecycle:');
    hookState.initParallelPhaseTracker('build-pages', 2);

    const worker1 = hookState.recordParallelWorkerCompletion('build-pages');
    assert(worker1 === false, 'Worker 1 of 2 returns false (not all done)');

    const midTracker = hookState.getParallelPhaseTracker();
    assert(midTracker?.completed === 1, 'Completed = 1 after first worker');

    const worker2 = hookState.recordParallelWorkerCompletion('build-pages');
    assert(worker2 === true, 'Worker 2 of 2 returns true (all done)');

    const doneTracker = hookState.getParallelPhaseTracker();
    assert(doneTracker === null, 'Tracker is cleared after all workers complete');
    resetState();

    // Test 5: 3-worker lifecycle
    console.log('\n3-worker completion lifecycle:');
    hookState.initParallelPhaseTracker('build-variants', 3);
    assert(hookState.recordParallelWorkerCompletion('build-variants') === false, 'Worker 1/3 → false');
    assert(hookState.recordParallelWorkerCompletion('build-variants') === false, 'Worker 2/3 → false');
    assert(hookState.recordParallelWorkerCompletion('build-variants') === true, 'Worker 3/3 → true');
    assert(hookState.getParallelPhaseTracker() === null, 'Tracker cleared after 3/3');

    console.log(`\nResults: ${passed} passed, ${failed} failed`);
  } finally {
    restoreFiles();
  }

  process.exit(failed > 0 ? 1 : 0);
}

main();
