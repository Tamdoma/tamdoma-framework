/**
 * Phase Decomposition Rules Tests
 *
 * Validates that SPLIT/NO-SPLIT decomposition rules from
 * /.claude/workflow/phase-decomposition-rules.md are correctly applied
 * in actual blueprints, and that parallel-with referential integrity
 * is enforced by validate-yaml-frontmatter.ts.
 *
 * Sections:
 *   1. SPLIT rule compliance in local-business-website blueprint
 *   2. NO-SPLIT rule compliance in advertising-landing-page blueprint
 *   3. Explicit verification phase coverage
 *   4. parallel-with cohort validity
 *   5. parallel-with referential integrity in validator
 */

import * as path from 'path';
import * as fs from 'fs';
import type { ParsedPhase } from '../infrastructure/phase-actor';
import { createTempProjectRoot } from './harness/temp-project-root';

import { backupFile, restoreFile, resetWorkspaceCache } from './harness/state-fixtures';
import { afterAll, expect, test } from 'bun:test';

// ============================================================================
// Workspace Setup
// ============================================================================

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('phase-decomposition-rules-');
const tempRoot = project.root;

for (const workspace of ['website', 'landing-pages']) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', 'workspaces', workspace),
    path.join(tempRoot, '.claude', 'workspaces', workspace),
    { recursive: true }
  );
}
fs.cpSync(
  path.join(sourceRoot, '.claude', 'schemas'),
  path.join(tempRoot, '.claude', 'schemas'),
  { recursive: true }
);

const { parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { validateYamlFrontmatter } = require('../validation/validate-yaml-frontmatter') as typeof import('../validation/validate-yaml-frontmatter');
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = path.join(tempRoot, '.fixture-backups', 'root-state.md');
const WEBSITE_BLUEPRINT_DIR = path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints');
const rootStateHandle = backupFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, `---
mode: direct
workspace: website
---

# Root State
`, 'utf8');
  resetWorkspaceCache();
}

function assertTrue(condition: boolean, msg: string): void {
  if (!condition) {
    throw new Error(`${msg}: expected true`);
  }
}

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected output to include "${needle}"`);
  }
}

// ============================================================================
// Temp File Helpers
// ============================================================================

const TEMP_DIR = WEBSITE_BLUEPRINT_DIR;
const TEMP_FILE = path.join(TEMP_DIR, '_test-decomposition-temp.md');

function writeTempBlueprint(content: string): void {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
  fs.writeFileSync(TEMP_FILE, content, 'utf8');
}

// ============================================================================
// Load blueprints once
// ============================================================================

activateWebsiteWorkspace();
const lbwPhases = parseBlueprintPhases('local-business-website');
const alpPhases = parseBlueprintPhases('advertising-landing-page');

if (!lbwPhases) {
  throw new Error('Could not parse local-business-website blueprint');
}
if (!alpPhases) {
  throw new Error('Could not parse advertising-landing-page blueprint');
}

function findPhase(phases: ParsedPhase[], name: string): ParsedPhase | undefined {
  return phases.find(p => p.name === name);
}

function hasPhase(phases: ParsedPhase[], name: string): boolean {
  return phases.some(p => p.name === name);
}

// ============================================================================
// Section 1: SPLIT rule compliance in local-business-website blueprint
// ============================================================================

console.log('\nPhase Decomposition Rules Tests');
console.log('='.repeat(50));
console.log('\nSection 1: SPLIT rule compliance');

test('1. SPLIT-01: dev-build-astro split into development prep/exec/finalize triples', () => {
  for (const base of ['development-data-extraction', 'development-page-assembly']) {
    assertTrue(
      hasPhase(lbwPhases!, `${base}-prep`),
      `${base}-prep sub-phase should exist`
    );
    assertTrue(
      hasPhase(lbwPhases!, base),
      `${base} exec sub-phase should exist`
    );
    assertTrue(
      hasPhase(lbwPhases!, `${base}-finalize`),
      `${base}-finalize sub-phase should exist`
    );
  }
  assertTrue(
    hasPhase(lbwPhases!, 'development-component-build'),
    'development-component-build sub-phase should exist'
  );

  expect(findPhase(lbwPhases!, 'development-data-extraction-prep')!.skill, 'development-data-extraction-prep skill').toBe('dev-build-astro');
  expect(findPhase(lbwPhases!, 'development-data-extraction')!.skill, 'development-data-extraction skill').toBe('dev-extract-batch');
  expect(findPhase(lbwPhases!, 'development-data-extraction-finalize')!.skill, 'development-data-extraction-finalize skill').toBe('dev-build-astro');
  expect(findPhase(lbwPhases!, 'development-component-build')!.skill, 'development-component-build skill').toBe('dev-build-astro');
  expect(findPhase(lbwPhases!, 'development-page-assembly-prep')!.skill, 'development-page-assembly-prep skill').toBe('dev-build-astro');
  expect(findPhase(lbwPhases!, 'development-page-assembly')!.skill, 'development-page-assembly skill').toBe('dev-assemble-batch');
  expect(findPhase(lbwPhases!, 'development-page-assembly-finalize')!.skill, 'development-page-assembly-finalize skill').toBe('dev-build-astro');
});

test('2. SPLIT-01: write-content split plus content-quality gate', () => {
  assertTrue(
    hasPhase(lbwPhases!, 'content-writing-prep'),
    'content-writing-prep sub-phase should exist'
  );
  assertTrue(
    hasPhase(lbwPhases!, 'content-writing'),
    'content-writing exec sub-phase should exist'
  );
  assertTrue(
    hasPhase(lbwPhases!, 'content-writing-finalize'),
    'content-writing-finalize sub-phase should exist'
  );
  assertTrue(
    hasPhase(lbwPhases!, 'content-quality-check'),
    'content-quality-check phase should exist'
  );

  expect(findPhase(lbwPhases!, 'content-writing-prep')!.skill, 'content-writing-prep skill').toBe('write-content');
  expect(findPhase(lbwPhases!, 'content-writing')!.skill, 'content-writing skill').toBe('write-batch');
  expect(findPhase(lbwPhases!, 'content-writing-finalize')!.skill, 'content-writing-finalize skill').toBe('write-content');
  expect(findPhase(lbwPhases!, 'content-quality-check')!.skill, 'content-quality-check skill').toBe('test-content-quality');
});

test('3. SPLIT-03: analytics-apply split into preflight/execute sub-phases', () => {
  assertTrue(
    hasPhase(lbwPhases!, 'analytics-apply-preflight'),
    'analytics-apply-preflight sub-phase should exist'
  );
  assertTrue(
    hasPhase(lbwPhases!, 'analytics-apply-execute'),
    'analytics-apply-execute sub-phase should exist'
  );

  expect(findPhase(lbwPhases!, 'analytics-apply-preflight')!.skill, 'analytics-apply-preflight skill').toBe('arch-create-analytics-config');
  expect(findPhase(lbwPhases!, 'analytics-apply-execute')!.skill, 'analytics-apply-execute skill').toBe('arch-create-analytics-config');
});

// ============================================================================
// Section 2: Advertising blueprint decomposition compliance
// ============================================================================

console.log('\nSection 2: Advertising blueprint decomposition compliance');

test('4. advertising-landing-page uses split dev-build-astro development phases', () => {
  assertTrue(
    hasPhase(alpPhases!, 'development-data-extraction'),
    'development-data-extraction should exist in advertising blueprint'
  );
  assertTrue(
    hasPhase(alpPhases!, 'development-component-build'),
    'development-component-build should exist in advertising blueprint'
  );
  assertTrue(
    hasPhase(alpPhases!, 'development-page-assembly'),
    'development-page-assembly should exist in advertising blueprint'
  );

  expect(findPhase(alpPhases!, 'development-data-extraction-prep')!.skill, 'development-data-extraction-prep skill').toBe('dev-build-astro');
  expect(findPhase(alpPhases!, 'development-data-extraction')!.skill, 'development-data-extraction skill').toBe('dev-extract-batch');
  expect(findPhase(alpPhases!, 'development-data-extraction-finalize')!.skill, 'development-data-extraction-finalize skill').toBe('dev-build-astro');
  expect(findPhase(alpPhases!, 'development-component-build')!.skill, 'development-component-build skill').toBe('dev-build-astro');
  expect(findPhase(alpPhases!, 'development-page-assembly-prep')!.skill, 'development-page-assembly-prep skill').toBe('dev-build-astro');
  expect(findPhase(alpPhases!, 'development-page-assembly')!.skill, 'development-page-assembly skill').toBe('dev-assemble-batch');
  expect(findPhase(alpPhases!, 'development-page-assembly-finalize')!.skill, 'development-page-assembly-finalize skill').toBe('dev-build-astro');

  assertTrue(
    !hasPhase(alpPhases!, 'development'),
    'Legacy single development phase should not exist in advertising blueprint'
  );
});

// ============================================================================
// Section 3: Explicit verification phase coverage
// ============================================================================

console.log('\nSection 3: Explicit verification phase coverage');

test('5. content-writing and development groups keep their split execution phases', () => {
  expect(findPhase(lbwPhases!, 'content-writing-prep')!.skill, 'content-writing-prep skill').toBe('write-content');
  expect(findPhase(lbwPhases!, 'development-data-extraction')!.skill, 'development-data-extraction skill').toBe('dev-extract-batch');
});

test('6. subphase execution and verification phases do not add confirmation checkpoints', () => {
  expect(findPhase(lbwPhases!, 'development-page-assembly')!.checkpoint, 'development-page-assembly checkpoint').toBe(false);
  expect(findPhase(lbwPhases!, 'content-writing')!.checkpoint, 'content-writing checkpoint').toBe(false);
  expect(findPhase(lbwPhases!, 'content-quality-check')!.checkpoint, 'content-quality-check checkpoint').toBe(false);
  expect(findPhase(lbwPhases!, 'analytics-apply-execute')!.checkpoint, 'analytics-apply-execute checkpoint').toBe(false);
});

// ============================================================================
// Section 4: parallel-with cohort validity
// ============================================================================

console.log('\nSection 4: parallel-with cohort validity');

test('7. development-component-build has parallel-with: development-data-extraction', () => {
  const componentBuild = findPhase(lbwPhases!, 'development-component-build');
  expect(componentBuild, 'development-component-build should exist').not.toBeNull();
  expect(componentBuild!.parallel_with, 'parallel-with field').toBe('development-data-extraction');
});

test('8. Every parallel-with target references an existing phase in the blueprint', () => {
  const allNames = new Set(lbwPhases!.map(p => p.name));
  const parallelWithPhases = lbwPhases!.filter(p => p.parallel_with !== null);

  assertTrue(parallelWithPhases.length > 0, 'Should have at least one parallel-with phase');

  for (const phase of parallelWithPhases) {
    assertTrue(
      allNames.has(phase.parallel_with!),
      `Phase "${phase.name}" references parallel-with "${phase.parallel_with}" which must exist in blueprint`
    );
  }
});

// ============================================================================
// Section 5: parallel-with referential integrity in validator
// ============================================================================

console.log('\nSection 5: parallel-with referential integrity in validator');

test('9. Valid parallel-with passes validation', () => {
    const content = `---
name: test-valid-pw
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: build-prep
    skill: dev-build-astro
    scope: prep
    checkpoint: false
  - name: build-exec
    skill: dev-build-astro
    scope: exec
    parallel-with: build-prep
    checkpoint: false
---

# Test
`;
    writeTempBlueprint(content);
    const result = validateYamlFrontmatter(TEMP_FILE, content);
    expect(result.allowed, 'Valid parallel-with should pass validation').toBe(true);
    assertTrue(
      !result.message.includes('parallel-with'),
      'No parallel-with error in message'
    );
  });

  test('10. Invalid parallel-with target is blocked by validator', () => {
    const content = `---
name: test-invalid-pw
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: build-prep
    skill: dev-build-astro
    scope: prep
    checkpoint: false
  - name: build-exec
    skill: dev-build-astro
    scope: exec
    parallel-with: nonexistent-phase
    checkpoint: false
---

# Test
`;
    writeTempBlueprint(content);
    const result = validateYamlFrontmatter(TEMP_FILE, content);
    expect(result.allowed, 'Invalid parallel-with should be blocked').toBe(false);
    assertContains(
      result.message,
      'parallel-with',
      'Error message should mention parallel-with'
    );
    assertContains(
      result.message,
      'nonexistent-phase',
      'Error message should mention the invalid target name'
    );
  });

  console.log('\nSection 6: Required item field enforcement');

  test('11. Phase missing name is blocked', () => {
    const content = `---
name: test-missing-name
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
phases:
  - skill: dev-build-astro
    checkpoint: false
---

# Test
`;
    writeTempBlueprint(content);
    const result = validateYamlFrontmatter(TEMP_FILE, content);
    expect(result.allowed, 'Missing name should be blocked').toBe(false);
    assertContains(result.message, 'name', 'Error should mention name');
    assertContains(result.message, 'required', 'Error should mention required');
  });

  test('12. Phase missing skill is blocked', () => {
    const content = `---
name: test-missing-skill
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: build
    checkpoint: false
---

# Test
`;
    writeTempBlueprint(content);
    const result = validateYamlFrontmatter(TEMP_FILE, content);
    expect(result.allowed, 'Missing skill should be blocked').toBe(false);
    assertContains(result.message, 'skill', 'Error should mention skill');
  });

  test('13. Phase missing checkpoint is blocked', () => {
    const content = `---
name: test-missing-checkpoint
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: build
    skill: dev-build-astro
---

# Test
`;
    writeTempBlueprint(content);
    const result = validateYamlFrontmatter(TEMP_FILE, content);
    expect(result.allowed, 'Missing checkpoint should be blocked').toBe(false);
    assertContains(result.message, 'checkpoint', 'Error should mention checkpoint');
  });

  test('14. Phase with all required fields passes', () => {
    const content = `---
name: test-valid-required
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: build
    skill: dev-build-astro
    checkpoint: false
  - name: deploy
    skill: manual
    checkpoint: true
---

# Test
`;
    writeTempBlueprint(content);
    const result = validateYamlFrontmatter(TEMP_FILE, content);
    expect(result.allowed, 'All required fields present should pass').toBe(true);
  });

  test('15. Phase inputs mapping passes validation', () => {
    const content = `---
name: test-phase-inputs
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: deploy
    skill: dev-cf-pages-deploy
    checkpoint: false
    inputs:
      deploy_mode: satellite
---

# Test
`;
    writeTempBlueprint(content);
    const result = validateYamlFrontmatter(TEMP_FILE, content);
    expect(result.allowed, 'Phase inputs mapping should pass').toBe(true);
  });

  test('16. Phase inputs scalar is blocked', () => {
    const content = `---
name: test-invalid-phase-inputs
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
phases:
  - name: deploy
    skill: dev-cf-pages-deploy
    checkpoint: false
    inputs: satellite
---

# Test
`;
    writeTempBlueprint(content);
    const result = validateYamlFrontmatter(TEMP_FILE, content);
    expect(result.allowed, 'Scalar phase inputs should be blocked').toBe(false);
    assertContains(result.message, 'inputs', 'Error should mention inputs');
    assertContains(result.message, 'object', 'Error should mention object');
  });
afterAll(() => {
  restoreFile(rootStateHandle);
});

afterAll(() => {
  resetWorkspaceCache();
  project.cleanup();
});
