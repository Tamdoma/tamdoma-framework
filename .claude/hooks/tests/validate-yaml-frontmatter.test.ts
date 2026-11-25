/**
 * Blueprint Extension Points Tests
 *
 * Tests the optional top-level `extension_points:` blueprint schema field at
 * the validateYamlFrontmatter boundary.
 */

import * as fs from 'fs';
import * as path from 'path';
import { validateYamlFrontmatter } from '../validation/validate-yaml-frontmatter';
import { test, expect } from 'bun:test';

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

test('backlink review rejects a misspelled approval requirement without a current schema pin', () => {
  const blueprintPath = path.join(process.cwd(), '.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md');
  const content = fs.readFileSync(blueprintPath, 'utf8');
  const typo = content.replace('approval_required: true', 'approval_requred: true');
  const versions: string[] = ['', '_schema_version: "1.0.1"\n', '_schema_version: "1.0.4"\n'];
  for (const version of versions) {
    expect(validateYamlFrontmatter(blueprintPath, content.replace('---\n', `---\n${version}`)).allowed).toBe(true);
    const result: ReturnType<typeof validateYamlFrontmatter> = validateYamlFrontmatter(
      blueprintPath, typo.replace('---\n', `---\n${version}`));
    expect(result.allowed).toBe(false);
    expect(result.message).toContain('phases[3].approval_requred');
  }
});

console.log('\nBlueprint Extension Points Tests');
console.log('='.repeat(50));

test('blueprint without extension_points validates', () => {
  const result = validateBlueprint(`---
name: extension-points-fixture
version: "1.0.0"
type: blueprint
_schema_version: "1.0.5"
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
_schema_version: "1.0.5"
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
_schema_version: "1.0.5"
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
  expect(result.message, 'Error should mention missing after_phase').toContain('extension_points[0].after_phase');
});

test('extension_points item missing extension_ids is rejected', () => {
  const result = validateBlueprint(`---
name: extension-points-fixture
version: "1.0.0"
type: blueprint
_schema_version: "1.0.5"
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
  expect(result.message, 'Error should mention missing extension_ids').toContain('extension_points[0].extension_ids');
});

// Bad id format, unknown after_phase, duplicate after_phase, and empty extension_ids are 06s framework:verify cases.

test('project_binding naming an undeclared binding is rejected', () => {
  const result = validateBlueprint(`---
name: extension-points-fixture
version: "1.0.0"
type: blueprint
_schema_version: "1.0.5"
phases:
  - name: build
    skill: dev-build-astro
    checkpoint: false
bindings:
  - network_id
project_binding: offer_slug
---

# Binding Fixture
`);

  assertEqual(result.allowed, false, 'project_binding naming an undeclared binding should be rejected');
  expect(result.message, 'Error should name the offending key').toContain('offer_slug');
});

test('project_binding without bindings is rejected', () => {
  const result = validateBlueprint(`---
name: extension-points-fixture
version: "1.0.0"
type: blueprint
_schema_version: "1.0.5"
phases:
  - name: build
    skill: dev-build-astro
    checkpoint: false
project_binding: offer_slug
---

# Binding Fixture
`);

  assertEqual(result.allowed, false, 'project_binding without bindings should be rejected');
  expect(result.message, 'Error should name the offending key').toContain('offer_slug');
});

const CONFIG_PATH = '.spec/config.md';

function validateConfig(content: string): ReturnType<typeof validateYamlFrontmatter> {
  return validateYamlFrontmatter(CONFIG_PATH, content);
}

test('config mode blueprint without blueprint is blocked naming blueprint', () => {
  const result = validateConfig(`---
_schema_version: "1.1.0"
mode: blueprint
started: 2026-01-15
validation_profile: balanced
---

# Config
`);

  assertEqual(result.allowed, false, 'Blueprint mode without blueprint should be blocked');
  expect(result.message, 'Error should name blueprint').toContain('blueprint');
});

test('config mode blueprint with bracket token blueprint is blocked naming blueprint', () => {
  const result = validateConfig(`---
_schema_version: "1.1.0"
mode: blueprint
blueprint: "[blueprint-name]"
started: 2026-01-15
validation_profile: balanced
---

# Config
`);

  assertEqual(result.allowed, false, 'Bracket token blueprint should be blocked');
  expect(result.message, 'Error should name blueprint').toContain('blueprint');
});

test('config required field holding a bracket token is blocked naming the field', () => {
  const result = validateConfig(`---
_schema_version: "1.1.0"
mode: direct
started: "[start-date]"
validation_profile: balanced
---

# Config
`);

  assertEqual(result.allowed, false, 'Required field with bracket token should be blocked');
  expect(result.message, 'Error should name started').toContain('started');
});

test('config started holding an empty string is blocked naming started', () => {
  const result = validateConfig(`---
_schema_version: "1.1.0"
mode: direct
started: ""
validation_profile: balanced
---

# Config
`);

  assertEqual(result.allowed, false, 'Empty-string required date field should be blocked');
  expect(result.message, 'Error should name started').toContain('started');
});

test('config started null pre-start template state is allowed', () => {
  const result = validateConfig(`---
_schema_version: "1.1.0"
mode: direct
started: null
validation_profile: balanced
---

# Config
`);

  assertEqual(result.allowed, true, `Null started template state should validate: ${result.message}`);
});

test('config mode blueprint with real blueprint value is allowed', () => {
  const result = validateConfig(`---
_schema_version: "1.1.0"
mode: blueprint
blueprint: website/local-business-website
started: 2026-01-15
validation_profile: balanced
---

# Config
`);

  assertEqual(result.allowed, true, `Real blueprint value should validate: ${result.message}`);
});

test('config mode direct without blueprint is allowed', () => {
  const result = validateConfig(`---
_schema_version: "1.1.0"
mode: direct
started: 2026-01-15
validation_profile: balanced
---

# Config
`);

  assertEqual(result.allowed, true, `Direct mode should validate: ${result.message}`);
});

test('config body containing quoted wording is still allowed', () => {
  const result = validateConfig(`---
_schema_version: "1.1.0"
mode: direct
started: 2026-01-15
validation_profile: balanced
---

# Config

Status note: "Coming Soon" appears in prose.
`);

  assertEqual(result.allowed, true, `Quoted wording in body should validate: ${result.message}`);
});

test('bound advertising-landing-page frontmatter validates', () => {
  const advertisingPath = path.join(
    process.cwd(),
    '.claude',
    'workspaces',
    'landing-pages',
    'blueprints',
    'advertising-landing-page.md'
  );
  const content = fs.readFileSync(advertisingPath, 'utf8');

  expect(content, 'advertising-landing-page should declare the offer_slug project binding').toContain('project_binding: offer_slug');

  const result = validateYamlFrontmatter(advertisingPath, content);
  assertEqual(result.allowed, true, 'Bound advertising-landing-page frontmatter should validate');
});

// ---------- gate-approval-skill leaf: approval_skill phase field (criterion 5) ----------

function approvalSkillBlueprint(version: string, field: string): string {
  return `---
name: extension-points-fixture
version: "1.0.0"
type: blueprint
${version}phases:
  - name: gate
    skill: manual
    checkpoint: true
    ${field}
---

# Approval Skill Fixture
`;
}

for (const [label, version] of [
  ['unpinned', ''],
  ['legacy pin', '_schema_version: "1.0.0"\n'],
  ['current pin', '_schema_version: "1.0.5"\n']
] as const) {
  test(`non-string approval_skill is refused with a ${label} _schema_version`, () => {
    const result = validateBlueprint(approvalSkillBlueprint(version, 'approval_skill: 3'));
    expect(result.allowed, `${label}: non-string approval_skill refused`).toBe(false);
    expect(result.message, `${label}: refusal names the field type`).toContain('phases[0].approval_skill: must be a string');
  });
}

test('string approval_skill validates at the current schema version', () => {
  const result = validateBlueprint(approvalSkillBlueprint('_schema_version: "1.0.5"\n', 'approval_skill: admin-satellite-approve'));
  expect(result.allowed, 'string approval_skill validates: ' + result.message).toBe(true);
});


// verify-reviews-repairs criterion 1: the real satellite-network-v2 blueprint
// declares reviews_with/reviews_route on content-verify and validates.
test('satellite-network-v2 validates with reviews_with and reviews_route on content-verify', () => {
  const blueprintPath = path.join(process.cwd(), '.claude/workspaces/seo/blueprints/satellite-network-v2.md');
  const content = fs.readFileSync(blueprintPath, 'utf8');
  const result = validateYamlFrontmatter(blueprintPath, content);
  expect(result.allowed, 'satellite-network-v2 validates: ' + result.message).toBe(true);
  const fm = content.match(/^---\n([\s\S]*?)\n---/);
  expect(fm, 'frontmatter present').not.toBeNull();
  const text = fm![1];
  const verifyBlock = text.split(/\n  - name: /).find((block) => block.startsWith('content-verify'));
  expect(verifyBlock, 'content-verify phase block present').toBeDefined();
  expect(verifyBlock, 'content-verify declares reviews_with write-review-copy').toContain('reviews_with: write-review-copy');
  expect(verifyBlock, 'content-verify declares reviews_route satellite').toContain('reviews_route: satellite');
});

test('a misspelled reviews_with key is rejected as an unknown phase field', () => {
  const blueprintPath = path.join(process.cwd(), '.claude/workspaces/seo/blueprints/satellite-network-v2.md');
  const content = fs.readFileSync(blueprintPath, 'utf8');
  const typo = content.replace('reviews_with: write-review-copy', 'reviews_wth: write-review-copy');
  expect(typo, 'the replacement applied').not.toBe(content);
  const result = validateYamlFrontmatter(blueprintPath, typo);
  expect(result.allowed, 'typo key refused').toBe(false);
  expect(result.message, 'refusal names the unknown field').toContain('reviews_wth');
});
