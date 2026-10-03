#!/usr/bin/env node

const path = require('path');
const { checkInlineUrlSynthesis } = require('./verify-astro-architecture.js');

const fixtureRoot = process.env.ROUTE_SOURCE_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'route-source-fixtures');
const violationCode = 'INLINE_URL_SYNTHESIS';

const fixtures = [
  { name: 'pass-canonical-route-prop', shouldPass: true },
  { name: 'pass-per-route-data-href', shouldPass: true },
  { name: 'pass-css-class-replace', shouldPass: true },
  { name: 'pass-alt-text-replace', shouldPass: true },
  { name: 'fail-replace-sibling-slug', shouldPass: false },
  { name: 'fail-template-href-from-slug', shouldPass: false, minViolations: 2 },
  { name: 'fail-replace-in-href-attr', shouldPass: false }
];

function resultOutput(result) {
  return [
    result.message,
    ...result.files.map((entry) => `${entry.file}:${entry.line} ${entry.code} ${entry.detail}`)
  ].join('\n');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

let failures = 0;
for (const fixture of fixtures) {
  try {
    const projectPath = path.join(fixtureRoot, fixture.name, 'project');
    const result = checkInlineUrlSynthesis(projectPath);
    const output = resultOutput(result);

    if (fixture.shouldPass) {
      assert(result.ok, `${fixture.name} should pass\n${output}`);
      assert(!output.includes(violationCode), `${fixture.name} should not report ${violationCode}\n${output}`);
    } else {
      assert(!result.ok, `${fixture.name} should fail`);
      assert(output.includes(violationCode), `${fixture.name} should report ${violationCode}\n${output}`);
      if (fixture.minViolations) {
        assert(result.files.length >= fixture.minViolations, `${fixture.name} should report at least ${fixture.minViolations} violations\n${output}`);
      }
    }
    console.log(`[PASS] ${fixture.name}`);
  } catch (error) {
    failures += 1;
    console.error(`[FAIL] ${error.message}`);
  }
}

if (failures > 0) process.exit(1);
console.log('[PASS] route source fixtures verified');
