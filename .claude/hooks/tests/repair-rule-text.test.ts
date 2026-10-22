/**
 * repair-rule-text.test.ts — repair-before-halt criterion tests for the
 * instruction-text boundary (brief done-criteria 1-5, 7-10; design Q6).
 * The change is text: the proofs pin the rule's structural tokens, the
 * pointers that cite it, and the removal of stop-first wording that sends an
 * agent-produced defect to the operator or bans the rerun. Model compliance
 * is not asserted.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const read = (rel: string): string => fs.readFileSync(path.join(sourceRoot, rel), 'utf8');

// Text from the heading carrying `anchor` to the next `## ` heading.
const section = (text: string, anchor: string): string => {
  const at = text.indexOf(anchor);
  if (at < 0) return '';
  const rest = text.slice(at);
  const end = rest.indexOf('\n## ', 1);
  return end < 0 ? rest : rest.slice(0, end);
};

const boilerplate = (): string => read('.claude/skills/_shared/common-boilerplate.md');

describe('criterion 1: HALT Protocol states the repair rule once', () => {
  test('repair test, bound, recheck, log, exhaustion, BLOCKING_ERROR', () => {
    const halt = section(boilerplate(), '{#halt-protocol}');
    for (const pin of [
      'produced by an agent',
      '2 repair rounds',
      'per check per artifact',
      'identical finding',
      'same check',
      'execution log',
      'HALT: INCOMPLETE',
      'cannot supply',
    ]) {
      expect(halt, `HALT Protocol missing ${JSON.stringify(pin)}`).toContain(pin);
    }
    expect(halt).not.toContain('When in doubt');
    expect(halt).not.toContain('HALT: BLOCKING_ERROR - Cannot proceed due to error');
  });
});

describe('criterion 2: acceptance and dispatch sections point at the rule', () => {
  test('Acceptance Criteria Template failure line points, never restates', () => {
    const acceptance = section(boilerplate(), '{#acceptance-criteria}');
    expect(acceptance).toContain('#halt-protocol');
    expect(acceptance).not.toContain('If ANY criterion fails: `HALT: INCOMPLETE` with failures.');
    expect(acceptance).not.toContain('2 repair rounds');
  });
  test('Dispatch Contract points at the rule', () => {
    const dispatch = section(boilerplate(), '{#dispatch-contract}');
    expect(dispatch).toContain('#halt-protocol');
  });
});

describe('criterion 3: halt.md producer-defect step', () => {
  const halt = (): string => read('.claude/workflow/orchestrator/halt.md');
  test('a producer-defect section runs before the missing-input steps', () => {
    const text = halt();
    const producerAt = text.indexOf('Producer-Defect');
    const missingAt = text.indexOf('## Missing-Input HALT');
    expect(producerAt, 'halt.md carries a producer-defect section').toBeGreaterThan(-1);
    expect(missingAt).toBeGreaterThan(-1);
    expect(producerAt).toBeLessThan(missingAt);
  });
  test('the step references the rule and states orchestrator actions only', () => {
    const text = halt();
    expect(text).toContain('common-boilerplate.md#halt-protocol');
    expect(text).toContain('fresh handoff');
    expect(text).toContain('log_path');
    expect(text).toContain('rounds');
    expect(text).toContain('residue triage');
    expect(text).not.toContain('2 repair rounds');
  });
  test('the scope line no longer limits the runbook to missing inputs', () => {
    expect(halt()).not.toContain('A skill returns a HALT signal with missing inputs.');
  });
});

describe('criterion 4: routing and residue triage scope', () => {
  test('orchestrator.md routes failed steps on agent-produced artifacts through the step', () => {
    const orchestrator = read('.claude/workflow/orchestrator.md');
    const row = orchestrator.split('\n').find((line) => line.includes('Step ends with problems')) ?? '';
    expect(row).toContain('halt.md');
    const haltRow = orchestrator.split('\n').find((line) => line.includes('Skill returns HALT')) ?? '';
    expect(haltRow).toContain('halt.md');
  });
  test('residue-triage.md Scope reports only what remains after the step', () => {
    const scope = section(read('.claude/workflow/orchestrator/residue-triage.md'), '## Scope');
    expect(scope).toContain('producer-defect');
  });
});

describe('criterion 5: cadence caller retry text', () => {
  const skill = (): string => read('.claude/skills/admin-satellite-publish-cadence/SKILL.md');
  test('names retried code-and-detail pairs and keeps the one-receipt rule', () => {
    const text = skill();
    for (const pin of [
      'code-and-detail',
      'drip-proposal.json',
      'PROPOSAL_INVALID',
      'PROPOSAL_SITE_MISMATCH',
      'RECENCY_VIOLATION',
      'CAP_OVERFLOW',
      'exactly one receipt',
    ]) {
      expect(text, `SKILL.md missing ${JSON.stringify(pin)}`).toContain(pin);
    }
  });
  test('no text bans the rerun', () => {
    const text = skill();
    expect(text).not.toContain('exactly once');
    expect(text).not.toContain('more than once per invocation');
  });
});

describe('criterion 7: forms-provision repairs prep-derived problems', () => {
  const doc = (): string => read('.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md');
  test('malformed key or owner is repaired and revalidated before the halt', () => {
    const text = doc();
    expect(text).toContain('repair');
    expect(text).toContain('revalidat');
    expect(text).toContain('FORMSPARK_INPUT_PROBLEMS');
  });
  test('operator-owned problems still halt; no partial create', () => {
    const text = doc();
    expect(text).not.toContain('The operator fixes the briefs');
    expect(text).toContain('no partial');
  });
});

describe('criterion 8: backlink analysis repair', () => {
  test('whole-skill-analysis.md reruns the producing step before propagating', () => {
    const text = read('.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md');
    expect(text).toContain('repair');
  });
  test('disavow-tail-build.md step 6 reruns under the repair rule', () => {
    const text = read('.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md');
    expect(text).toContain('repair');
  });
  test('diff-vs-prior-run.md keeps only the hand-edit ban', () => {
    const text = read('.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md');
    expect(text).not.toContain('do not retry');
    expect(text).toContain('hand-edit');
  });
});

describe('criterion 9: provider finalize repair', () => {
  test('build-providers-file.md returns corrected records to their producing step', () => {
    const text = read('.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md');
    expect(text).toContain('repair');
    expect(text).not.toContain('do not retry, patch inputs, or re-rank');
  });
  test('dilutor-fit.md preview exit-1 no longer says surface and stop', () => {
    const text = read('.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md');
    expect(text).toContain('repair');
    expect(text).not.toContain('never the fit. Surface it verbatim and stop');
  });
});

describe('criterion 10: purchase-facts exit-1 repair', () => {
  test('exit 1 re-emits and reruns; exit 2 routed by cause', () => {
    const text = read('.claude/skills/write-content/subroutines/prep/extract-unit-specs.md');
    expect(text).toContain('re-emit');
    expect(text).toContain('rerun');
    expect(text).toContain('exit 2');
    expect(text).toContain('PURCHASE_FACT_MISMATCH');
  });
});
