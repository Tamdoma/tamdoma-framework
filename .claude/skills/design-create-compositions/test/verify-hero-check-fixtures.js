#!/usr/bin/env node
// Verifies hero-check fixtures: each fixture dir carries fixture.json with
// { name, binding, sources, component, expectRules }. component names a file
// under ../components (or null), expectRules lists finding rules sorted.

const fs = require('fs');
const path = require('path');
const { checkHeroSection } = require('../scripts/lib/hero-check.js');

const fixtureRoot = process.env.HERO_CHECK_FIXTURE_ROOT || path.join(__dirname, 'hero-check-fixtures', 'cases');
const componentRoot = path.join(__dirname, 'hero-check-fixtures', 'components');

let failures = 0;

for (const name of fs.readdirSync(fixtureRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()) {
  try {
    const fixture = JSON.parse(fs.readFileSync(path.join(fixtureRoot, name, 'fixture.json'), 'utf8'));
    const componentSource = fixture.component === null
      ? null
      : fs.readFileSync(path.join(componentRoot, fixture.component), 'utf8');
    const findings = checkHeroSection({
      section: { shape: 'hero', binding: fixture.binding },
      sources: fixture.sources,
      componentSource,
      page: { slug: 'fixture' },
    });
    const actual = findings.map((finding) => finding.rule).sort();
    const expected = [...fixture.expectRules].sort();
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`${name} expected [${expected}] got [${actual}] ${JSON.stringify(findings)}`);
    }
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`[FAIL] ${error.message}`);
  }
}

if (failures > 0) process.exit(1);
console.log('[PASS] hero-check fixtures verified');
