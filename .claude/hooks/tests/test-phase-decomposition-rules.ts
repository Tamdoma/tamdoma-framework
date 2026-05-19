#!/usr/bin/env bun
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
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import type { ParsedPhase } from '../infrastructure/phase-actor';
import { validateYamlFrontmatter } from '../validation/validate-yaml-frontmatter';

process.chdir(path.join(__dirname, '../../..'));

// ============================================================================
// Workspace Setup
// ============================================================================

const ROOT_STATE_PATH = path.join(process.cwd(), '.spec', 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = ROOT_STATE_PATH + '.phase-decomposition-test-backup';
const WEBSITE_BLUEPRINT_DIR = path.join(process.cwd(), '.claude', 'workspaces', 'website', 'blueprints');

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function backupRootState(): void {
  if (!fs.existsSync(ROOT_STATE_PATH)) {
    return;
  }
  fs.mkdirSync(path.dirname(ROOT_STATE_BACKUP), { recursive: true });
  fs.copyFileSync(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, `---
mode: direct
workspace: website
---

# Root State
`, 'utf8');
  fs.mkdirSync(WEBSITE_BLUEPRINT_DIR, { recursive: true });
  resetWorkspaceCache();
}

function restoreRootState(): void {
  if (fs.existsSync(ROOT_STATE_BACKUP)) {
    fs.copyFileSync(ROOT_STATE_BACKUP, ROOT_STATE_PATH);
    fs.unlinkSync(ROOT_STATE_BACKUP);
  } else if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.rmSync(ROOT_STATE_PATH, { force: true });
  }
  resetWorkspaceCache();
}

backupRootState();
activateWebsiteWorkspace();
process.on('exit', restoreRootState);

// ============================================================================
// Test Harness
// ============================================================================

let passed = 0;
let failed = 0;
const results: Array<{ name: string; status: string; error?: string }> = [];

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    results.push({ name, status: 'PASS' });
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    results.push({ name, status: 'FAIL', error: (e as Error).message });
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertNotNull(actual: unknown, msg: string): void {
  if (actual === null || actual === undefined) {
    throw new Error(`${msg}: expected non-null value`);
  }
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

function cleanupTemp(): void {
  if (fs.existsSync(TEMP_FILE)) {
    fs.unlinkSync(TEMP_FILE);
  }
}

// ============================================================================
// Load blueprints once
// ============================================================================

const lbwPhases = parseBlueprintPhases('local-business-website');
const alpPhases = parseBlueprintPhases('advertising-landing-page');

if (!lbwPhases) {
  console.error('FATAL: Could not parse local-business-website blueprint');
  process.exit(1);
}
if (!alpPhases) {
  console.error('FATAL: Could not parse advertising-landing-page blueprint');
  process.exit(1);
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

test('1. SPLIT-01: dev-build-astro split into 3 development sub-phases', () => {
  assertTrue(
    hasPhase(lbwPhases!, 'development-data-extraction'),
    'development-data-extraction sub-phase should exist'
  );
  assertTrue(
    hasPhase(lbwPhases!, 'development-component-build'),
    'development-component-build sub-phase should exist'
  );
  assertTrue(
    hasPhase(lbwPhases!, 'development-page-assembly'),
    'development-page-assembly sub-phase should exist'
  );

  assertEqual(
    findPhase(lbwPhases!, 'development-data-extraction')!.skill,
    'dev-build-astro',
    'development-data-extraction skill'
  );
  assertEqual(
    findPhase(lbwPhases!, 'development-component-build')!.skill,
    'dev-build-astro',
    'development-component-build skill'
  );
  assertEqual(
    findPhase(lbwPhases!, 'development-page-assembly')!.skill,
    'dev-build-astro',
    'development-page-assembly skill'
  );
});

test('2. SPLIT-01: write-content split plus content-quality gate', () => {
  assertTrue(
    hasPhase(lbwPhases!, 'content-writing-prep'),
    'content-writing-prep sub-phase should exist'
  );
  assertTrue(
    hasPhase(lbwPhases!, 'content-writing-execution'),
    'content-writing-execution sub-phase should exist'
  );
  assertTrue(
    hasPhase(lbwPhases!, 'content-quality-check'),
    'content-quality-check phase should exist'
  );

  assertEqual(
    findPhase(lbwPhases!, 'content-writing-prep')!.skill,
    'write-content',
    'content-writing-prep skill'
  );
  assertEqual(
    findPhase(lbwPhases!, 'content-writing-execution')!.skill,
    'write-content',
    'content-writing-execution skill'
  );
  assertEqual(
    findPhase(lbwPhases!, 'content-quality-check')!.skill,
    'test-content-quality',
    'content-quality-check skill'
  );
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

  assertEqual(
    findPhase(lbwPhases!, 'analytics-apply-preflight')!.skill,
    'arch-create-analytics-config',
    'analytics-apply-preflight skill'
  );
  assertEqual(
    findPhase(lbwPhases!, 'analytics-apply-execute')!.skill,
    'arch-create-analytics-config',
    'analytics-apply-execute skill'
  );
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

  assertEqual(
    findPhase(alpPhases!, 'development-data-extraction')!.skill,
    'dev-build-astro',
    'development-data-extraction skill'
  );
  assertEqual(
    findPhase(alpPhases!, 'development-component-build')!.skill,
    'dev-build-astro',
    'development-component-build skill'
  );
  assertEqual(
    findPhase(alpPhases!, 'development-page-assembly')!.skill,
    'dev-build-astro',
    'development-page-assembly skill'
  );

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
  assertEqual(
    findPhase(lbwPhases!, 'content-writing-prep')!.skill,
    'write-content',
    'content-writing-prep skill'
  );
  assertEqual(
    findPhase(lbwPhases!, 'development-data-extraction')!.skill,
    'dev-build-astro',
    'development-data-extraction skill'
  );
});

test('6. final execution and content-quality phases keep intended checkpoints', () => {
  assertEqual(
    findPhase(lbwPhases!, 'development-page-assembly')!.checkpoint,
    true,
    'development-page-assembly checkpoint'
  );
  assertEqual(
    findPhase(lbwPhases!, 'content-writing-execution')!.checkpoint,
    false,
    'content-writing-execution checkpoint'
  );
  assertEqual(
    findPhase(lbwPhases!, 'content-quality-check')!.checkpoint,
    true,
    'content-quality-check checkpoint'
  );
  assertEqual(
    findPhase(lbwPhases!, 'analytics-apply-execute')!.checkpoint,
    true,
    'analytics-apply-execute checkpoint'
  );
});

// ============================================================================
// Section 4: parallel-with cohort validity
// ============================================================================

console.log('\nSection 4: parallel-with cohort validity');

test('7. development-component-build has parallel-with: development-data-extraction', () => {
  const componentBuild = findPhase(lbwPhases!, 'development-component-build');
  assertNotNull(componentBuild, 'development-component-build should exist');
  assertEqual(
    componentBuild!.parallel_with,
    'development-data-extraction',
    'parallel-with field'
  );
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

try {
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
    assertEqual(result.allowed, true, 'Valid parallel-with should pass validation');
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
    assertEqual(result.allowed, false, 'Invalid parallel-with should be blocked');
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
    assertEqual(result.allowed, false, 'Missing name should be blocked');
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
    assertEqual(result.allowed, false, 'Missing skill should be blocked');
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
    assertEqual(result.allowed, false, 'Missing checkpoint should be blocked');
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
    assertEqual(result.allowed, true, 'All required fields present should pass');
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
    assertEqual(result.allowed, true, 'Phase inputs mapping should pass');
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
    assertEqual(result.allowed, false, 'Scalar phase inputs should be blocked');
    assertContains(result.message, 'inputs', 'Error should mention inputs');
    assertContains(result.message, 'object', 'Error should mention object');
  });
} finally {
  cleanupTemp();
  restoreRootState();
}

console.log('\n' + '='.repeat(50));
console.log(`Phase Decomposition Rules Tests: ${passed} passed, ${failed} failed out of ${passed + failed} tests`);

if (failed > 0) {
  console.log('\nFailed tests:');
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.log(`  - ${r.name}: ${r.error}`);
  });
  process.exit(1);
} else {
  console.log('\nAll phase decomposition rules tests passed!');
  process.exit(0);
}
