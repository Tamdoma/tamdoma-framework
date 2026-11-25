/**
 * repair-rule-text.test.ts — repair-before-halt literal-reference checks for
 * the instruction-text boundary (brief done-criteria 1-5, 7-10; design Q6).
 * Only commands, refusal codes, anchors, filenames and numbers that run
 * literally as written are pinned; instruction semantics are proven by the
 * recorded instruction review in the leaf's implementation/report.md, not by
 * wording assertions.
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

describe('criterion 1: HALT Protocol literal references', () => {
  test('bound, codes and anchor; deleted stop-first lines absent', () => {
    const halt = section(boilerplate(), '{#halt-protocol}');
    expect(halt, 'HALT Protocol section missing').not.toBe('');
    for (const pin of ['2 repair rounds', 'HALT: INCOMPLETE', 'BLOCKING_ERROR']) {
      expect(halt, `HALT Protocol missing ${JSON.stringify(pin)}`).toContain(pin);
    }
    expect(halt).not.toContain('When in doubt');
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
  test('## Producer-Defect HALT precedes ## Missing-Input HALT', () => {
    const text = halt();
    const producerAt = text.indexOf('## Producer-Defect HALT');
    const missingAt = text.indexOf('## Missing-Input HALT');
    expect(producerAt, 'halt.md carries ## Producer-Defect HALT').toBeGreaterThan(-1);
    expect(missingAt).toBeGreaterThan(-1);
    expect(producerAt).toBeLessThan(missingAt);
  });
  test('the step cites the rule and names log_path, never restates the bound', () => {
    const text = halt();
    expect(text).toContain('common-boilerplate.md#halt-protocol');
    expect(text).toContain('log_path');
    expect(text).not.toContain('2 repair rounds');
  });
  test('the old scope line is gone', () => {
    expect(halt()).not.toContain('A skill returns a HALT signal with missing inputs.');
  });
});

describe('criterion 4: routing and residue triage scope', () => {
  test('orchestrator.md routes both failure rows through halt.md', () => {
    const orchestrator = read('.claude/workflow/orchestrator.md');
    const row = orchestrator.split('\n').find((line) => line.includes('Step ends with problems')) ?? '';
    expect(row).toContain('halt.md');
    const haltRow = orchestrator.split('\n').find((line) => line.includes('Skill returns HALT')) ?? '';
    expect(haltRow).toContain('halt.md');
  });
  test('residue-triage.md Scope cites halt.md', () => {
    const scope = section(read('.claude/workflow/orchestrator/residue-triage.md'), '## Scope');
    expect(scope).toContain('halt.md');
  });
});

describe('criterion 5: cadence caller retry text', () => {
  const skill = (): string => read('.claude/skills/admin-satellite-publish-cadence/SKILL.md');
  test('names the retried refusal codes and detail gates', () => {
    const text = skill();
    for (const code of [
      'MISSING_INPUT',
      'NETWORK_ID_MISMATCH',
      'PROPOSAL_INVALID',
      'PROPOSAL_BINDING_MISMATCH',
      'PROPOSAL_SITE_MISMATCH',
      'PROPOSAL_PERSONA_MISMATCH',
      'PROPOSAL_PAGE_UNKNOWN',
      'SELF_TARGET_INTERNAL_LINK',
      'SELF_REPLACEMENT_DILUTOR',
      'BANNED_DOMAIN_TARGET',
      'SATELLITE_SIBLING_TARGET',
      'UNKNOWN_CANDIDATE',
      'RECENCY_VIOLATION',
      'CAP_OVERFLOW',
      'TITLE_COLLISION',
      'drip-proposal.json',
      'proposal network_id',
      'common-boilerplate.md#halt-protocol',
      'outputs.log_path',
    ]) {
      expect(text, `SKILL.md missing ${JSON.stringify(code)}`).toContain(code);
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
  test('prep-derived validator types, halt code and rule citation', () => {
    const text = doc();
    for (const pin of [
      'invalid-key',
      'invalid-owner',
      'duplicate-key',
      'FORMSPARK_INPUT_PROBLEMS',
      'common-boilerplate.md#halt-protocol',
      'integrations/formspark/input.ts',
    ]) {
      expect(text, `forms-provision.md missing ${JSON.stringify(pin)}`).toContain(pin);
    }
  });
  test('the operator-fixes-briefs line is gone', () => {
    expect(doc()).not.toContain('The operator fixes the briefs');
  });
});

describe('criterion 8: backlink analysis repair', () => {
  test('whole-skill-analysis.md cites the rule and the same-route artifacts', () => {
    const text = read('.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md');
    expect(text).toContain('_shared/common-boilerplate.md#halt-protocol');
    expect(text).toContain('analysis/disavow-legit-marks.json');
    expect(text).toContain('analysis/coverage-unclear-marks.json');
  });
  test('disavow-tail-build.md cites the rule and names the emitted refusal code', () => {
    const text = read('.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md');
    expect(text).toContain('_shared/common-boilerplate.md#halt-protocol');
    expect(text).toContain('legit-marks-malformed');
    expect(text).not.toContain('do not retry');
  });
  test('diff-vs-prior-run.md drops the no-retry line and keeps the refusal contract', () => {
    const text = read('.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md');
    expect(text).not.toContain('do not retry');
    expect(text).toContain('CODE: <detail>');
  });
});

describe('criterion 9: provider finalize repair', () => {
  test('build-providers-file.md cites the rule and its exit-1 codes', () => {
    const text = read('.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md');
    for (const pin of [
      'common-boilerplate.md#halt-protocol',
      'CLIENT_NOT_RANKABLE',
      'PROVIDER_SEARCH_INSUFFICIENT',
      'PROVIDERS_SCHEMA_INVALID',
      'PROVIDERS_GBP_INVALID',
    ]) {
      expect(text, `build-providers-file.md missing ${JSON.stringify(pin)}`).toContain(pin);
    }
    expect(text).not.toContain('do not retry, patch inputs, or re-rank');
  });
  test('dilutor-fit.md cites the rule and drops the surface-and-stop tail', () => {
    const text = read('.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md');
    expect(text).toContain('common-boilerplate.md#halt-protocol');
    expect(text).toContain('HALT: DILUTOR_FIT_PREVIEW_FAILED');
    expect(text).not.toContain('Surface it verbatim and stop');
  });
});

// specs-hold-no-copies: the purchase-facts checker is deleted; a product with a
// missing record or fact is a prep-failed unit, never an exit-1 gate finding.
describe('criterion 10: purchase-facts prep failure, no checker', () => {
  test('record admission codes named, checker and mismatch codes gone', () => {
    const text = read('.claude/skills/write-content/subroutines/prep/extract-unit-specs.md');
    for (const pin of [
      'product_record_path',
      'PRODUCT_RECORD_MISSING',
      'PURCHASE_FACT_MISSING',
      'PREP-FAILED UNITS',
    ]) {
      expect(text, `extract-unit-specs.md missing ${JSON.stringify(pin)}`).toContain(pin);
    }
    for (const gone of ['check-purchase-facts', 'inputs.purchase_facts', 'PURCHASE_FACT_MISMATCH']) {
      expect(text, `extract-unit-specs.md still carries ${JSON.stringify(gone)}`).not.toContain(gone);
    }
  });
});

describe('criterion 11: coverage.md producer-defect routing', () => {
  const step4 = (): string => section(
    read('.claude/skills/dev-build-astro/subroutines/finalize/coverage.md'),
    '### Step 4: Verify Content Coverage',
  );
  test('Step 4 branches findings by producer under the existing HALT protocol', () => {
    const text = step4();
    expect(text, 'Step 4 section missing').not.toBe('');
    for (const pin of [
      'dev-extract-batch',
      'HALT: BLOCKING_ERROR',
    ]) {
      expect(text, `Step 4 missing ${JSON.stringify(pin)}`).toContain(pin);
    }
    expect(text).not.toContain('PRODUCER_DEFECT');
  });
});
