// Seeded-break proofs (criterion 2) for the spec contract checks in
// verify-spec-contracts.ts: each check fails when the fixed reference it
// guards is removed from a copy of the spec and passes on the real spec.
// Mutations target contract surface only — codes, recipe kinds, paths,
// structured fields — never prose wording.

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checkInvariantAdherenceSpec,
  checkMetaContentCoverageSpec,
  checkReportCoverageCorpus,
  checkReportCoverageSpec,
  runAll,
} from '../scripts/verify-spec-contracts';

const readSpec = (name: string): string =>
  readFileSync(`.claude/skills/test-verify/subroutines/verify/${name}.md`, 'utf8');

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
    const reworded = readSpec('report-coverage').replace(
      'both sections 3 and 4 carry',
      'each of sections 3 and 4 carries',
    );
    expect(checkReportCoverageSpec(reworded)).toEqual([]);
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
});

describe('invariant-adherence spec contract', () => {
  test('real spec passes against the real hook', () => {
    expect(checkInvariantAdherenceSpec(readSpec('invariant-adherence'), hookSource)).toEqual([]);
  });

  test('equivalent unsupported-recipe failure wording preserves the contract', () => {
    const reworded: string = readSpec('invariant-adherence').replace('must hard-fail', 'must halt with failure');
    expect(checkInvariantAdherenceSpec(reworded, hookSource)).toEqual([]);
  });

  test('weakening the hard-fail requirement breaks the check', () => {
    const broken = readSpec('invariant-adherence').replace('must hard-fail', 'should warn');
    expect(checkInvariantAdherenceSpec(broken, hookSource)).not.toEqual([]);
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
});
