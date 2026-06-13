#!/usr/bin/env bun
/**
 * Blueprint Extension Points Tests
 *
 * Tests the optional top-level `extension_points:` blueprint schema field at
 * the validateYamlFrontmatter boundary.
 */

import * as path from 'path';
import { validateYamlFrontmatter } from '../validation/validate-yaml-frontmatter';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertContains(actual: string, expected: string, msg: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(actual)} to include ${JSON.stringify(expected)}`);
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

console.log('\n' + '='.repeat(50));
console.log(`Blueprint Extension Points Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
