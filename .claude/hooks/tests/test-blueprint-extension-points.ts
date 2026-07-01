#!/usr/bin/env bun
/**
 * Blueprint Extension Points Tests
 *
 * Tests the optional top-level `extension_points:` blueprint schema field at
 * the validateYamlFrontmatter boundary.
 */

import * as path from 'path';
import { validateYamlFrontmatter } from '../validation/validate-yaml-frontmatter';
import { test, finish } from './harness/test-harness';
import { assertContains } from './harness/asserts';

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

const BLUEPRINT_PATH = path.join(
  process.cwd(),
  '.claude',
  'workspaces',
  'global',
  'blueprints',
  'extension-points-fixture.md'
);

function validateBlueprint(content: string): ReturnType<typeof validateYamlFrontmatter> {
  return validateYamlFrontmatter(BLUEPRINT_PATH, content);
}

console.log('\nBlueprint Extension Points Tests');
console.log('='.repeat(50));

test('blueprint without extension_points validates', () => {
  const result = validateBlueprint(`---
name: extension-points-fixture
version: "1.0.0"
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: build
    skill: dev-build-astro
    checkpoint: false
---

# Extension Points Fixture
`);

  assertEqual(result.allowed, true, 'Blueprint without extension_points should validate');
});

test('blueprint with well-formed extension_points validates', () => {
  const result = validateBlueprint(`---
name: extension-points-fixture
version: "1.0.0"
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: build
    skill: dev-build-astro
    checkpoint: false
extension_points:
  - after_phase: build
    extension_ids:
      - analytics-audit
      - search-console-review
---

# Extension Points Fixture
`);

  assertEqual(result.allowed, true, 'Blueprint with well-formed extension_points should validate');
});

test('extension_points item missing after_phase is rejected', () => {
  const result = validateBlueprint(`---
name: extension-points-fixture
version: "1.0.0"
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: build
    skill: dev-build-astro
    checkpoint: false
extension_points:
  - extension_ids:
      - analytics-audit
---

# Extension Points Fixture
`);

  assertEqual(result.allowed, false, 'Missing after_phase should be rejected');
  assertContains(result.message, 'extension_points[0].after_phase', 'Error should mention missing after_phase');
});

test('extension_points item missing extension_ids is rejected', () => {
  const result = validateBlueprint(`---
name: extension-points-fixture
version: "1.0.0"
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: build
    skill: dev-build-astro
    checkpoint: false
extension_points:
  - after_phase: build
---

# Extension Points Fixture
`);

  assertEqual(result.allowed, false, 'Missing extension_ids should be rejected');
  assertContains(result.message, 'extension_points[0].extension_ids', 'Error should mention missing extension_ids');
});

// Bad id format, unknown after_phase, duplicate after_phase, and empty extension_ids are 06s framework:verify cases.

finish();
