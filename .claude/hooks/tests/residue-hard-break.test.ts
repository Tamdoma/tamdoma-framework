/**
 * Residue hard-break tests (plan D5 contract/input site, criterion 4).
 *
 * Hard breaks from every originating boundary are reported but never
 * offered: acceptance attempts are refused and classification never reads
 * names or stderr.
 */

import { expect, test as runTest } from 'bun:test';
import {
  buildTriageProblems,
  readTriageProblems,
  recordAnswer,
  recordHardBreak,
  saveTriageProblems
} from '../infrastructure/residue-triage';
import { readHookState, resetState } from '../infrastructure/hook-state';

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetState();
    fn();
  });
}

// eslint-disable-next-line @typescript-eslint/no-var-requires
const rule = require('../infrastructure/enforcement/rules/handoff-schema').default;

function invocation(overrides: Record<string, unknown> = {}) {
  return {
    tool: 'Skill',
    skillName: 'test-verify',
    skillNameFromText: null,
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {},
    ...overrides
  };
}

const CTX = { phase: 'pre' as const, sessionId: null };

test('refused handoff records a contract-input fact; pass-through records none', () => {
  const blocked = rule.run(invocation(), CTX);
  expect(blocked.blocks.length).toBe(1);
  const facts = Object.values(readHookState().hard_breaks ?? {});
  expect(facts.length).toBe(1);
  expect(facts[0].boundary).toBe('contract-input');
  expect(facts[0].category).toBe('invalid-contract-or-input');

  resetState();
  const positional = rule.run(invocation({ skillName: 'admin-activate-workspace' }), CTX);
  expect(positional.blocks.length).toBe(0);
  expect(Object.keys(readHookState().hard_breaks ?? {}).length).toBe(0);

  resetState();
  const foreign = rule.run(invocation({ skillName: 'not-a-real-skill' }), CTX);
  expect(foreign.blocks.length).toBe(0);
  expect(Object.keys(readHookState().hard_breaks ?? {}).length).toBe(0);
});

test('all four categories are reported and never offered', () => {
  recordHardBreak('contract-input', { category: 'invalid-contract-or-input', detail: 'bad handoff', phase: 'build', dispatch: 'h.json' });
  recordHardBreak('context-delivery', { category: 'context-delivery-failure', detail: 'no prompt', phase: 'build', dispatch: 'w1' });
  recordHardBreak('execution', { category: 'execution-failure', detail: 'boom', phase: 'build', dispatch: 'w1' });
  recordHardBreak('effort', { category: 'effort-veto', detail: 'pin mismatch', phase: 'build', dispatch: 'd1' });

  const problems = readTriageProblems().filter((problem) => problem.kind === 'hard-break');
  expect(problems.length).toBe(4);
  for (const problem of problems) {
    expect(problem.acceptable).toBe(false);
    expect(problem.recommendation).toBe('fix');
    expect(problem.location.length).toBeGreaterThan(0);
    expect(problem.effect.length).toBeGreaterThan(0);
    expect(problem.evidence.length).toBeGreaterThan(0);
  }
});

test('acceptance attempts for every category are refused without writes', () => {
  recordHardBreak('contract-input', { category: 'invalid-contract-or-input', detail: 'bad handoff', phase: 'build', dispatch: 'h.json' });
  recordHardBreak('context-delivery', { category: 'context-delivery-failure', detail: 'no prompt', phase: 'build', dispatch: 'w1' });
  recordHardBreak('execution', { category: 'execution-failure', detail: 'boom', phase: 'build', dispatch: 'w1' });
  recordHardBreak('effort', { category: 'effort-veto', detail: 'pin mismatch', phase: 'build', dispatch: 'd1' });

  for (const problem of readTriageProblems()) {
    const result = recordAnswer(problem.problem_id, 'good enough', 'ship it', 'ivan', { phase: 'build', enteredAt: 1 });
    expect(result).toEqual({ refused: true, problem_id: problem.problem_id, reason: expect.stringContaining('hard-break') });
  }
  expect(Object.keys(readHookState().residue_acceptances ?? {}).length).toBe(0);
  expect(readTriageProblems().every((problem) => problem.answer === undefined)).toBe(true);
});

test('classification ignores names: a hard-break-named checker stays eligible', () => {
  const problems = buildTriageProblems({
    leftovers: [],
    gateFindings: [{
      gateId: 'effort-veto-check', finding_id: 'f1', location: 'checker:effort-veto-check:f1',
      obligation: 'u1', effect: 'e', evidence: 'out', uncertainty: '', evidence_revision: 'f1'
    }],
    unrunChecks: [],
    hardBreaks: []
  }, { phase: 'build' });
  expect(problems[0].kind).toBe('checker');
  expect(problems[0].acceptable).toBe(true);
  saveTriageProblems(problems);
  const accepted = recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'build', enteredAt: null });
  expect('problem_id' in accepted).toBe(true);
});
