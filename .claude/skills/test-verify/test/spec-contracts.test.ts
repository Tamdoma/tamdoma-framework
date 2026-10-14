// Seeded-break proofs (criterion 2) for the spec contract checks in
// verify-spec-contracts.ts: each check fails when the fixed reference it
// guards is removed from a copy of the spec and passes on the real spec.
// Mutations target contract surface only — codes, recipe kinds, paths,
// structured fields — never prose wording.

import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  checkInvariantAdherenceSpec,
  checkMetaContentCoverageSpec,
  checkReportCoverageCorpus,
  checkReportCoverageSpec,
  emittedMetaCodes,
  evaluateReportGate,
  runAll,
} from '../scripts/verify-spec-contracts';

const readSpec = (name: string): string =>
  readFileSync(`.claude/skills/test-verify/subroutines/verify/${name}.md`, 'utf8');

const replaceAnchor = (text: string, anchor: string, replacement: string, expectedCount = 1): string => {
  const occurrences = text.split(anchor).length - 1;
  expect(occurrences, `anchor "${anchor}"`).toBe(expectedCount);
  const changed = text.replace(anchor, replacement);
  expect(changed).not.toBe(text);
  return changed;
};

const hookSource = readFileSync('.claude/hooks/infrastructure/operator-invariants.ts', 'utf8');
const emitterSource = readFileSync('.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js', 'utf8');

describe('report-coverage spec contract', () => {
  test('real spec passes', () => {
    expect(checkReportCoverageSpec(readSpec('report-coverage'))).toEqual([]);
  });

  test('removing the declared fail code breaks the check', () => {
    const broken = readSpec('report-coverage').replace(/SOCIAL_LAYER_MISSING/g, 'SOCIAL_LAYER_ABSENT');
    expect(checkReportCoverageSpec(broken)).not.toEqual([]);
    expect(checkReportCoverageCorpus(broken)).not.toEqual([]);
  });

  test('removing the census basis breaks the check', () => {
    const broken = readSpec('report-coverage').replace('coverage_basis: scope=census; surface=report sections 3, 4, 11, 15', 'coverage_basis: none');
    expect(checkReportCoverageSpec(broken)).not.toEqual([]);
  });

  test('an equivalent wording change passes the check', () => {
    const reworded = replaceAnchor(readSpec('report-coverage'), 'renditions=rendered report slice', 'renditions=the rendered report slice');
    expect(checkReportCoverageSpec(reworded)).toEqual([]);
  });

  test('declared gate weakening breaks the corpus (F3 round-3 probe)', () => {
    // B's F3 seeded break: "both sections" → "either section". Now the gate is
    // declared data, so flipping it recomputes corpus verdicts.
    const weakened = readSpec('report-coverage').replace(/^gate:\s*both/m, 'gate: either');
    expect(checkReportCoverageCorpus(weakened)).not.toEqual([]);
  });

  test('vacuous-pass allows rendered WHO and breaks the required corpus outcome', () => {
    expect(evaluateReportGate({
      name: 'rendered WHO without audience layer',
      prescriptive_who_sections: ['11', '15'],
      audience_social_sections: [],
      expect: 'FAIL',
    }, 'vacuous-pass')).toBe('PASS');
    const weakened: string = readSpec('report-coverage').replace(/^gate:\s*both/m, 'gate: vacuous-pass');
    expect(checkReportCoverageCorpus(weakened)).not.toEqual([]);
  });

  test('an unsupported declared gate is rejected', () => {
    const invalid: string = readSpec('report-coverage').replace(/^gate:\s*both/m, 'gate: invalid');
    expect(checkReportCoverageCorpus(invalid)).not.toEqual([]);
  });

  test('gate deletion breaks the corpus', () => {
    const broken = readSpec('report-coverage').replace(/^gate:\s*both\n/m, '');
    expect(checkReportCoverageCorpus(broken)).not.toEqual([]);
  });
});

describe('meta-content-coverage spec contract', () => {
  test('real spec passes against the real emitter', () => {
    expect(checkMetaContentCoverageSpec(readSpec('meta-content-coverage'), emitterSource)).toEqual([]);
  });

  test('removing a declared FAIL code breaks the check', () => {
    const broken = readSpec('meta-content-coverage').replace(/- FAIL with `META_H1_EMPTY:<route>`[^\n]*\n/, '');
    expect(checkMetaContentCoverageSpec(broken, emitterSource)).not.toEqual([]);
  });

  test('dropping a repairs-mapping row breaks the check', () => {
    const broken = readSpec('meta-content-coverage').replace(/`META_TITLE_DUPLICATE:<route-a>,<route-b>` \| `failing_checks`[^\n]*\n/, '');
    expect(checkMetaContentCoverageSpec(broken, emitterSource)).not.toEqual([]);
  });

  test('removing the summary script path breaks the check', () => {
    const broken = readSpec('meta-content-coverage').replace(/meta-plan-summary\.js/g, 'meta-summary-v2.js');
    expect(checkMetaContentCoverageSpec(broken, emitterSource)).not.toEqual([]);
  });

  test('an emitter-pushed undeclared code breaks the check and names it', () => {
    const broken = 'findings.push(`META_H1_BOGUS:${record.route}`);';
    const failures = checkMetaContentCoverageSpec(readSpec('meta-content-coverage'), broken);
    expect(failures.some((f) => f.includes('META_H1_BOGUS'))).toBe(true);
  });

  test('emitter source with no pushed codes breaks the check', () => {
    expect(checkMetaContentCoverageSpec(readSpec('meta-content-coverage'), 'const x = 1;')).not.toEqual([]);
  });

  test('unreadable emitter source breaks the check', () => {
    expect(checkMetaContentCoverageSpec(readSpec('meta-content-coverage'), undefined)).not.toEqual([]);
  });

  test('a quoted but non-pushed META_ code is not seen', () => {
    const emitter = "const note = 'META_H1_BOGUS:';";
    const failures = checkMetaContentCoverageSpec(readSpec('meta-content-coverage'), emitter);
    expect(failures.some((f) => f.includes('META_H1_BOGUS'))).toBe(false);
  });

  test('a pushed single-quoted undeclared code is seen', () => {
    const broken = "findings.push('META_H1_ALSO_BOGUS');";
    const failures = checkMetaContentCoverageSpec(readSpec('meta-content-coverage'), broken);
    expect(failures.some((f) => f.includes('META_H1_ALSO_BOGUS'))).toBe(true);
  });

  test('removing an H1 FAIL line and its repairs row still names the emitted code', () => {
    const broken = readSpec('meta-content-coverage')
      .replace(/- FAIL with `META_H1_EMPTY:<route>`[^\n]*\n/, '')
      .replace(/\| `META_H1_EMPTY:<route>` \| `failing_checks`[^\n]*\n/, '');
    const failures = checkMetaContentCoverageSpec(broken, emitterSource);
    expect(failures.some((f) => f.includes('META_H1_EMPTY'))).toBe(true);
  });

  test('emittedMetaCodes pins the real emitter inventory', () => {
    expect(emittedMetaCodes(emitterSource)).toEqual(['META_H1_DUPLICATE', 'META_H1_EMPTY']);
  });
});

describe('invariant-adherence spec contract', () => {
  test('real spec passes against the real hook', () => {
    expect(checkInvariantAdherenceSpec(readSpec('invariant-adherence'), hookSource)).toEqual([]);
  });

  test('an equivalent wording change preserves the contract', () => {
    const reworded = replaceAnchor(readSpec('invariant-adherence'), 'renditions=declared target artifacts', 'renditions=artifacts each declaration names');
    expect(checkInvariantAdherenceSpec(reworded, hookSource)).toEqual([]);
  });

  test('an unsupported hook kind added to the spec breaks the check', () => {
    const broken = readSpec('invariant-adherence').replace('`artifact-presence`', '`artifact-presence`\n- `artifact-fingerprint`: invented kind.');
    expect(checkInvariantAdherenceSpec(broken, hookSource)).not.toEqual([]);
  });

  test('removing the unsupported-recipe halt code breaks the check', () => {
    const broken = readSpec('invariant-adherence').replace('INV_UNSUPPORTED_RECIPE_KIND', 'INV_UNKNOWN_KIND');
    expect(checkInvariantAdherenceSpec(broken, hookSource)).not.toEqual([]);
  });
});

describe('runAll', () => {
  test('real specs all pass', () => {
    expect(runAll()).toEqual([]);
  });

  test('a missing emitter file reports an emitter failure', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'spec-contracts-'));
    try {
      const hookDest = join(tempRoot, '.claude/hooks/infrastructure/operator-invariants.ts');
      mkdirSync(join(tempRoot, '.claude/hooks/infrastructure'), { recursive: true });
      writeFileSync(hookDest, readFileSync('.claude/hooks/infrastructure/operator-invariants.ts'));
      const failures = runAll(tempRoot);
      expect(failures.some((f) => f.includes('emitter'))).toBe(true);
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
