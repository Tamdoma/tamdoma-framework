#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

type FixtureVerdict = 'PASS' | 'FAIL';
type PrescriptiveWhoSection = '11' | '15';
type AudienceSocialSection = '3' | '4';

interface FixtureCase {
  name: string;
  prescriptive_who_sections: PrescriptiveWhoSection[];
  audience_social_sections: AudienceSocialSection[];
  expect: FixtureVerdict;
  expect_code?: string;
}

interface FixtureResult {
  verdict: FixtureVerdict;
  citations: string[];
}

const fixtureRoot = path.resolve(__dirname, '..', 'kit', 'fixtures', 'report-coverage');
const requiredAudienceSections: AudienceSocialSection[] = ['3', '4'];

function readFixture(filePath: string): FixtureCase {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as FixtureCase;
}

function runFixture(fixture: FixtureCase): FixtureResult {
  if (fixture.prescriptive_who_sections.length === 0) {
    return { verdict: 'PASS', citations: ['WHO_GATE_SILENT: social audience-analysis row not required'] };
  }

  const missingSections = requiredAudienceSections.filter((section) => !fixture.audience_social_sections.includes(section));
  if (missingSections.length > 0) {
    return { verdict: 'FAIL', citations: missingSections.map((section) => `SOCIAL_LAYER_MISSING: section ${section}`) };
  }

  return { verdict: 'PASS', citations: requiredAudienceSections.map((section) => `social audience-analysis row present: section ${section}`) };
}

let passed = 0;
let failed = 0;

for (const entry of fs.readdirSync(fixtureRoot).sort()) {
  const casePath = path.join(fixtureRoot, entry, 'case.json');
  if (!fs.existsSync(casePath)) continue;
  const fixture = readFixture(casePath);
  const result = runFixture(fixture);
  const codeMatch = fixture.expect_code === undefined || result.citations.some((citation) => citation.includes(fixture.expect_code!));
  if (result.verdict === fixture.expect && codeMatch) {
    passed++;
    console.log(`  [PASS] ${fixture.name}`);
  } else {
    failed++;
    console.log(`  [FAIL] ${fixture.name}`);
    console.log(`    expected ${fixture.expect} ${fixture.expect_code || ''}`);
    console.log(`    got ${result.verdict}: ${result.citations.join('; ')}`);
  }
}

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
