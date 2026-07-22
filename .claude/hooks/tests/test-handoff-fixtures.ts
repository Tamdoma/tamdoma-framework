#!/usr/bin/env bun

import * as fs from 'fs';
import { checkHandoffFixtures, scanLiveHandoffFixtures } from '../validation/validate-handoff-fixtures';
import type { HandoffFixtureObservation } from '../validation/validate-handoff-fixtures';
import { assert } from './harness/asserts';
import { finish, test } from './harness/test-harness';

function observation(
  skill: string,
  expectedInvalid: boolean,
  valid: boolean
): HandoffFixtureObservation {
  return {
    filePath: `.claude/skills/${skill}/fixtures/handoffs/${expectedInvalid ? 'invalid-' : ''}fixture.json`,
    skill,
    expectedInvalid,
    status: 'parsed',
    validation: { valid, errors: valid ? [] : ['fixture error'], warnings: [] }
  };
}

console.log('Handoff Fixture Tests');
console.log('=====================');

const fixtureDeliverableDir = '.temp/fixtures/lens-connector/deliverable';
fs.mkdirSync(fixtureDeliverableDir, { recursive: true });

test('pure fixture check emits stable validity codes and skill-scoped severity', () => {
  const findings = checkHandoffFixtures([
    observation('dev-lens-connector', false, false),
    observation('admin-activate-partner', true, true),
    observation('test-example', false, false),
    {
      ...observation('test-example', false, false),
      status: 'json-invalid',
      parseError: 'invalid JSON'
    }
  ]);
  assert(findings[0]?.code === 'HANDOFF_FIXTURE_CANONICAL_INVALID' && findings[0].severity === 'error', 'Expected Lens canonical-invalid error');
  assert(findings[1]?.code === 'HANDOFF_INVALID_FIXTURE_CANONICAL_VALID' && findings[1].severity === 'error', 'Expected activate-partner invalid-accepted error');
  assert(findings[2]?.code === 'HANDOFF_FIXTURE_CANONICAL_INVALID' && findings[2].severity === 'warning', 'Expected non-Lens canonical-invalid warning');
  assert(findings[3]?.code === 'HANDOFF_FIXTURE_JSON_INVALID' && findings[3].severity === 'warning', 'Expected JSON warning code');
});

test('live handoff fixture fleet has no blocking findings', () => {
  const findings = scanLiveHandoffFixtures();
  const errors = findings.filter((finding) => finding.severity === 'error');
  for (const warning of findings.filter((finding) => finding.severity === 'warning')) {
    console.warn(JSON.stringify(warning));
  }
  assert(errors.length === 0, `Expected no blocking handoff fixture findings: ${JSON.stringify(errors, null, 2)}`);
});

fs.rmSync(fixtureDeliverableDir, { recursive: true, force: true });
finish();
