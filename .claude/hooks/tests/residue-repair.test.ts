import { beforeEach, expect, test } from 'bun:test';
import { clearEffortFailure, readHookState, resetState, setEffortFailure } from '../infrastructure/hook-state';
import { effortProblemId } from '../infrastructure/residue-triage';
import type { EffortFailure } from '../infrastructure/hook-state';

beforeEach((): void => {
  resetState();
});

test('A-F1: rebuilt effort evidence keeps one occurrence and clears it', (): void => {
  const first: EffortFailure = { skill: 'test-worker', phase: 'build', handoff_path: null, status: 'mismatch', record_id: 'first-record' };
  const second: EffortFailure = { ...first, record_id: 'rebuilt-record' };
  setEffortFailure('session:tool', first);
  setEffortFailure('session:tool', second);
  expect(Object.keys(readHookState().hard_breaks ?? {})).toHaveLength(1);
  expect(Object.keys(readHookState().triage_problems ?? {})).toEqual([effortProblemId('session:tool', second)]);
  clearEffortFailure('session:tool');
  expect(Object.keys(readHookState().triage_problems ?? {})).toHaveLength(0);
});
