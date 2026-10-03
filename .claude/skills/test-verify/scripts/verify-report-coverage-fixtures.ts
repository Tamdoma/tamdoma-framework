#!/usr/bin/env bun

// Contract check for the agent-executed verify/report-coverage subroutine.
// The subroutine is markdown read by the agent at runtime; the executable
// artifact surface is the declared decision contract (sections, verdict
// rules, FAIL code, coverage_basis) plus the kit fixture corpus the spec
// names. Corpus case expectations are hand-authored answers, never derived
// from the spec text.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const specPath = '.claude/skills/test-verify/subroutines/verify/report-coverage.md';
const corpusPath = '.claude/skills/test-verify/kit/fixtures/report-coverage';

const PRESCRIPTIVE_SECTIONS = ['11', '15'];
const AUDIENCE_SECTIONS = ['3', '4'];
const FAIL_CODE = 'SOCIAL_LAYER_MISSING';

interface CorpusCase {
  name: string;
  prescriptive_who_sections: string[];
  audience_social_sections: string[];
  expect: 'PASS' | 'FAIL';
  expect_code?: string;
}

const failures: string[] = [];
const check = (label: string, ok: boolean): void => {
  if (!ok) failures.push(label);
};

const spec = readFileSync(specPath, 'utf8');
const specChecks: Array<[string, boolean]> = [
  ['spec names the four compared sections', spec.includes('sections 3, 4, 11, and 15')],
  ['spec declares 11/15 the prescriptive WHO/Personal Trust side', spec.includes('sections 11 and 15 as the prescriptive WHO/Personal Trust render side')],
  ['spec declares 3/4 the audience-analysis producer side', spec.includes('sections 3 and 4 as the audience-analysis producer side')],
  ['spec passes silently when WHO/Personal Trust is not rendered', spec.includes('PASS when sections 11/15 do not render WHO/Personal Trust')],
  ['spec requires both audience sections', spec.includes('both sections 3 and 4 carry the `social brain / Personal Trust / WHO` audience-analysis layer')],
  ['spec fails when either audience section lacks the layer', spec.includes('FAIL when sections 11/15 render WHO/Personal Trust and either section 3 or section 4 lacks')],
  ['spec declares the SOCIAL_LAYER_MISSING fail code', spec.includes('FAIL on `SOCIAL_LAYER_MISSING`')],
  ['spec declares census coverage basis', spec.includes('coverage_basis: scope=census; surface=report sections 3, 4, 11, 15')],
  ['spec declares the corpus path', spec.includes(corpusPath)]
];
for (const [label, ok] of specChecks) check(label, ok);

const cases: CorpusCase[] = readdirSync(corpusPath, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((entry) => {
    const casePath = join(corpusPath, entry.name, 'case.json');
    try {
      return [JSON.parse(readFileSync(casePath, 'utf8')) as CorpusCase];
    } catch {
      check(`corpus case ${entry.name} parses`, false);
      return [];
    }
  });

let passCases = 0;
let failCases = 0;
for (const corpusCase of cases) {
  check(`case ${corpusCase.name} declares PASS or FAIL`, corpusCase.expect === 'PASS' || corpusCase.expect === 'FAIL');
  check(`case ${corpusCase.name} prescriptive sections within declared set`, corpusCase.prescriptive_who_sections.every((section) => PRESCRIPTIVE_SECTIONS.includes(section)));
  check(`case ${corpusCase.name} audience sections within declared set`, corpusCase.audience_social_sections.every((section) => AUDIENCE_SECTIONS.includes(section)));
  if (corpusCase.expect === 'FAIL') {
    failCases += 1;
    check(`case ${corpusCase.name} cites the declared fail code`, corpusCase.expect_code === FAIL_CODE);
  } else {
    passCases += 1;
  }
}
check('corpus carries at least one FAIL case', failCases > 0);
check('corpus carries at least one PASS case', passCases > 0);

for (const failure of failures) console.log(`  [FAIL] ${failure}`);
console.log(`Results: ${failures.length === 0 ? 'all checks passed' : `${String(failures.length)} failed`}`);
process.exit(failures.length > 0 ? 1 : 0);
