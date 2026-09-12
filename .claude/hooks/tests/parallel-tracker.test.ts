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

import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const project = createTempProjectRoot('parallel-tracker-');

const hookState = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');

function resetState(): void {
  hookState.invalidateCache();
  hookState.writeHookState({});
}

afterAll(() => {
  project.cleanup();
});

test('initParallelPhaseTracker creates state', () => {
  resetState();
  hookState.initParallelPhaseTracker('test-phase', 3);
  const tracker = hookState.getParallelPhaseTracker();
  expect(tracker !== null, 'Tracker is not null after init').toBe(true);
  expect(tracker?.phase, 'Phase name matches').toBe('test-phase');
  expect(tracker?.expected, 'Expected workers = 3').toBe(3);
  expect(tracker?.completed, 'Completed starts at 0').toBe(0);
});

test('fail-closed: no tracker returns false', () => {
  resetState();
  const noTrackerResult = hookState.recordParallelWorkerCompletion('orphan-phase');
  expect(noTrackerResult, 'Returns false when no tracker exists').toBe(false);
});

test('phase mismatch returns false', () => {
  resetState();
  hookState.initParallelPhaseTracker('phase-a', 2);
  const mismatchResult = hookState.recordParallelWorkerCompletion('phase-b');
  expect(mismatchResult, 'Returns false on phase mismatch').toBe(false);
});

test('2-worker completion lifecycle', () => {
  resetState();
  hookState.initParallelPhaseTracker('build-pages', 2);

  const worker1 = hookState.recordParallelWorkerCompletion('build-pages');
  expect(worker1, 'Worker 1 of 2 returns false (not all done)').toBe(false);

  const midTracker = hookState.getParallelPhaseTracker();
  expect(midTracker?.completed, 'Completed = 1 after first worker').toBe(1);

  const worker2 = hookState.recordParallelWorkerCompletion('build-pages');
  expect(worker2, 'Worker 2 of 2 returns true (all done)').toBe(true);

  const doneTracker = hookState.getParallelPhaseTracker();
  expect(doneTracker, 'Tracker is cleared after all workers complete').toBeNull();
});

test('3-worker completion lifecycle', () => {
  resetState();
  hookState.initParallelPhaseTracker('build-variants', 3);
  expect(hookState.recordParallelWorkerCompletion('build-variants'), 'Worker 1/3 → false').toBe(false);
  expect(hookState.recordParallelWorkerCompletion('build-variants'), 'Worker 2/3 → false').toBe(false);
  expect(hookState.recordParallelWorkerCompletion('build-variants'), 'Worker 3/3 → true').toBe(true);
  expect(hookState.getParallelPhaseTracker(), 'Tracker cleared after 3/3').toBeNull();
});
