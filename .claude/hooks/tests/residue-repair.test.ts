import { beforeEach, expect, test } from 'bun:test';
import { clearEffortFailure, consumeGateRunSideEffects, readHookState, recordGateRun, resetState, resolveVerificationGate, setEffortFailure, setPendingVerificationGate } from '../infrastructure/hook-state';
import { buildTriageProblems, effortProblemId, recordAnswer, saveTriageProblems } from '../infrastructure/residue-triage';
import type { EffortFailure } from '../infrastructure/hook-state';
import { reconcileBlocked } from '../scripts/effort-evidence-reconcile';

beforeEach((): void => {
  resetState();
});

test('B-F3: a passing rerun removes a checker retained after acceptance', (): void => {
  const problems: ReturnType<typeof buildTriageProblems> = buildTriageProblems({
    leftovers: [], gateFindings: [{ gateId: 'g', finding_id: 'f', skill: 's', location: 'checker:g:f', obligation: 'build', effect: 'e', evidence: 'out', uncertainty: '', evidence_revision: 'f' }],
    unrunChecks: [], hardBreaks: []
  }, { phase: 'build' });
  saveTriageProblems(problems);
  setPendingVerificationGate({ skill: 's', gateId: 'g', finding_id: 'f', phase: 'build', script: 's.ts', output: 'out' });
  recordAnswer(problems[0].problem_id, 'good enough', 'good enough', 'ivan', { phase: 'build', enteredAt: 100 });
  resolveVerificationGate('g::f');
  // Retirement moved to consume (D3): the run must bind an attempt and
  // consumeGateRunSideEffects applies the in-place retire.
  const attempt = { session: 'session', window_key: 'w', opened_at: 200 };
  recordGateRun('s', 'g', 'build', 300, {}, undefined, undefined, attempt);
  consumeGateRunSideEffects(attempt, []);
  // The finished rerun retires the problem in place: it stays readable in
  // state, drops out of the active set, and its acceptance is moot.
  expect(readHookState().triage_problems?.[problems[0].problem_id]?.retired_at).toBeDefined();
  expect(readHookState().residue_acceptances?.[problems[0].problem_id]).toBeUndefined();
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

test('B-F4: reconciliation evaluates open, accepted and rejected checker findings', (): void => {
  const problems: ReturnType<typeof buildTriageProblems> = buildTriageProblems({
    leftovers: [], gateFindings: [{ gateId: 'g', finding_id: 'f', skill: 's', location: 'checker:g:f', obligation: 'build', effect: 'e', evidence: 'out', uncertainty: '', evidence_revision: 'f' }],
    unrunChecks: [], hardBreaks: []
  }, { phase: 'build' });
  const target: { skill: string; phase: string } = { skill: 's', phase: 'build' };
  saveTriageProblems(problems);
  expect(reconcileBlocked(readHookState(), 'session:tool', 'logs/build.md', target)).toContain('open');
  expect(reconcileBlocked(readHookState(), 'session:tool', 'logs/build.md', { skill: 'other', phase: 'build' })).toBeNull();
  recordAnswer(problems[0].problem_id, 'good enough', 'good enough', 'ivan', { phase: 'build', enteredAt: null });
  expect(reconcileBlocked(readHookState(), 'session:tool', 'logs/build.md', target)).toBeNull();
  recordAnswer(problems[0].problem_id, 'fix', 'fix', 'ivan', { phase: 'build', enteredAt: null });
  expect(reconcileBlocked(readHookState(), 'session:tool', 'logs/build.md', target)).toContain('fix');
});
