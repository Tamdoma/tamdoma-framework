#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const archetypes = require('../kit/nonindexable-archetypes.json');

function terminalSegment(route) {
  const routePath = route.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
  if (routePath === '') return '';
  const segments = routePath.split('/');
  return segments[segments.length - 1];
}

function matchesNonindexableArchetype(route, segments) {
  return new Set(segments).has(terminalSegment(route));
}

function selfTest() {
  const fixturePath = path.join(__dirname, 'fixtures', 'nonindexable-archetypes', 'cases.json');
  const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  if (fixture.schemaVersion !== 1) throw new Error(`NONINDEXABLE_ARCHETYPE_FIXTURE_SCHEMA:${fixture.schemaVersion}`);
  if (archetypes.match !== 'terminal-segment-exact') {
    throw new Error(`NONINDEXABLE_ARCHETYPE_MATCH_MODE:${archetypes.match}`);
  }

  const failures = fixture.cases.filter((entry) => {
    return matchesNonindexableArchetype(entry.route, archetypes.segments) !== entry.matches;
  });

  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`NONINDEXABLE_ARCHETYPE_FIXTURE_MISMATCH:${failure.route}`);
    }
    return 1;
  }

  console.log('[PASS] nonindexable-archetype fixtures verified');
  return 0;
}

if (require.main === module) {
  if (process.argv.includes('--self-test')) {
    process.exit(selfTest());
  }

  console.error('Usage: verify-nonindexable-archetypes.js --self-test');
  process.exit(1);
}

module.exports = {
  matchesNonindexableArchetype,
  terminalSegment
};
