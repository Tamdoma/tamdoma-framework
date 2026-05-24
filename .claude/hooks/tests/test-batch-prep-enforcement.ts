#!/usr/bin/env bun
/**
 * Batch Prep Enforcement Tests
 *
 * Regression tests for:
 * - PARALLEL_EXECUTION_MANDATE_VIOLATION for unlisted prep subroutines
 * - allowed_prep: contract-driven prep allowlist
 * - batch-path-outside-spec: path containment for batch assignments
 * - batch-id-invalid: batch_id type validation
 * - Cross-skill safety: write-content prep follows allowed_prep
 */

const v = require('../validation/validate-parallel-execution');

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    failed++;
    console.log(`  [FAIL] ${name}`);
    console.log(`    ${(e as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertIncludes(actual: string, substring: string, msg: string): void {
  if (!actual.includes(substring)) {
    throw new Error(`${msg}: expected to include "${substring}", got "${actual}"`);
  }
}

// Helper to call validateParallelExecution
function validate(skillPath: string, skillName: string, subroutine: string, extraInputs: Record<string, unknown> = {}) {
  return v.validateParallelExecution({
    taskContent: '',
    fullSkillPath: skillPath,
    skillName,
    workItems: ['a', 'b'],
    handoffSubroutines: [subroutine],
    handoffInputs: { subroutine, ...extraInputs }
  });
}

const DESIGN_SKILL = './.claude/skills/design-create-components/SKILL.md';
const WRITE_SKILL = './.claude/skills/write-content/SKILL.md';

console.log('\nBatch Prep Enforcement Tests');
console.log('==================================================\n');

console.log('Section 1: allowed_prep enforcement (design-create-components)');
test('internal prep/content-shape-extraction is BLOCKED', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'prep/content-shape-extraction');
  assertEqual(r.allowed, false, 'should block');
  assertEqual(r.code, v.PARALLEL_EXECUTION_MANDATE_CODE, 'mandate code');
});

test('allowed prep/compute-batch-assignments is ALLOWED', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'prep/compute-batch-assignments');
  assertEqual(r.allowed, true, 'should allow');
});

test('unlisted prep/something-else is BLOCKED', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'prep/something-else');
  assertEqual(r.allowed, false, 'should block');
  assertEqual(r.code, v.PARALLEL_EXECUTION_MANDATE_CODE, 'mandate code');
});

test('batch/shape-extraction-batch with valid inputs is ALLOWED', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'batch/shape-extraction-batch', {
    batch_id: 1,
    manifest_path: '/.spec/design/deliverables/manifest.yaml',
    batch_assignments_path: '/.spec/design/deliverables/_batch-assignments.yaml'
  });
  assertEqual(r.allowed, true, 'should allow');
});

console.log('\nSection 2: Cross-skill safety (write-content)');
test('write-content allowed prep/extract-unit-specs is ALLOWED', () => {
  const r = validate(WRITE_SKILL, 'write-content', 'prep/extract-unit-specs');
  assertEqual(r.allowed, true, 'should allow');
});

test('write-content allowed prep/init-manifest is ALLOWED', () => {
  const r = validate(WRITE_SKILL, 'write-content', 'prep/init-manifest');
  assertEqual(r.allowed, true, 'should allow');
});

test('write-content unlisted prep/not-real is BLOCKED', () => {
  const r = validate(WRITE_SKILL, 'write-content', 'prep/not-real');
  assertEqual(r.allowed, false, 'should block');
  assertEqual(r.code, v.PARALLEL_EXECUTION_MANDATE_CODE, 'mandate code');
});

test('write-content batch/batch-writer with valid inputs is ALLOWED', () => {
  const r = validate(WRITE_SKILL, 'write-content', 'batch/batch-writer', {
    batch_id: 1,
    manifest_path: '/.spec/writing/deliverables/pages/manifest.yaml',
    batch_assignments_path: '/.spec/writing/context/project/unit-specs/_batch-assignments.yaml'
  });
  assertEqual(r.allowed, true, 'should allow');
});

test('plural selected subroutines enforce every applicable entry', () => {
  const r = v.validateParallelExecution({
    taskContent: '',
    fullSkillPath: DESIGN_SKILL,
    skillName: 'design-create-components',
    workItems: ['a', 'b'],
    handoffSubroutines: ['batch/shape-extraction-batch', 'prep/content-shape-extraction'],
    handoffInputs: {
      batch_id: 1,
      manifest_path: '/.spec/design/deliverables/manifest.yaml',
      batch_assignments_path: '/.spec/design/deliverables/_batch-assignments.yaml'
    }
  });
  assertEqual(r.allowed, false, 'should block later prep entry');
  assertEqual(r.code, v.PARALLEL_EXECUTION_MANDATE_CODE, 'mandate code');
});

console.log('\nSection 3: allowed_prep contract (isAllowedPrepSubroutine)');
test('isAllowedPrepSubroutine reads explicit allowed_prep from design frontmatter', () => {
  // design-create-components has allowed_prep: ["prep/compute-batch-assignments"]
  const fm = v.readSkillFrontmatter(DESIGN_SKILL);
  assertEqual(v.isAllowedPrepSubroutine('prep/compute-batch-assignments', fm), true, 'listed prep');
  assertEqual(v.isAllowedPrepSubroutine('prep/content-shape-extraction', fm), false, 'unlisted prep');
});

test('isAllowedPrepSubroutine reads explicit allowed_prep from write-content frontmatter', () => {
  const writeFm = v.readSkillFrontmatter(WRITE_SKILL);
  assertEqual(v.isAllowedPrepSubroutine('prep/extract-unit-specs', writeFm), true, 'listed extract prep');
  assertEqual(v.isAllowedPrepSubroutine('prep/init-manifest', writeFm), true, 'listed manifest prep');
  assertEqual(v.isAllowedPrepSubroutine('prep/not-real', writeFm), false, 'unlisted prep');
});

console.log('\nSection 4: validateBatchInputs');
test('missing batch_id is rejected', () => {
  const r = v.validateBatchInputs('', { manifest_path: '/x', batch_assignments_path: '/y' });
  assertEqual(r.valid, false, 'should be invalid');
  assertEqual(r.missing!.includes('batch_id'), true, 'missing batch_id');
});

test('missing manifest_path is rejected', () => {
  const r = v.validateBatchInputs('', { batch_id: 1, batch_assignments_path: '/y' });
  assertEqual(r.valid, false, 'should be invalid');
  assertEqual(r.missing!.includes('manifest_path'), true, 'missing manifest_path');
});

test('missing batch_assignments_path is rejected', () => {
  const r = v.validateBatchInputs('', { batch_id: 1, manifest_path: '/x' });
  assertEqual(r.valid, false, 'should be invalid');
  assertEqual(r.missing!.includes('batch_assignments_path'), true, 'missing batch_assignments_path');
});

test('all three batch inputs present is valid', () => {
  const r = v.validateBatchInputs('', {
    batch_id: 1,
    manifest_path: '/x',
    batch_assignments_path: '/y'
  });
  assertEqual(r.valid, true, 'should be valid');
});

// --- Section 5: Structural contract tests (parallelizable requires batching/internal) ---

const fs = require('fs');
const path = require('path');
const TEMP_DIR = path.join(process.cwd(), '.temp', '_test-structural-contract');
const TEMP_SKILL = path.join(TEMP_DIR, 'SKILL.md');

function writeTestSkill(frontmatter: string): void {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
  fs.writeFileSync(TEMP_SKILL, `---\n${frontmatter}\n---\n\n# Test Skill\n`);
}

function cleanupTestSkill(): void {
  try {
    if (fs.existsSync(TEMP_DIR)) fs.rmSync(TEMP_DIR, { recursive: true });
  } catch { /* ignore */ }
}

const ROOT_STATE_DIR = path.join(process.cwd(), '.spec', 'orchestrator');
const ROOT_STATE_PATH = path.join(ROOT_STATE_DIR, 'state.md');
const ROOT_STATE_BACKUP = path.join(ROOT_STATE_DIR, 'state.md.batch-prep-test-backup');
const WORKSPACE_STATE_PATH = path.join(process.cwd(), '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
const WORKSPACE_STATE_BACKUP = WORKSPACE_STATE_PATH + '.batch-prep-test-backup';

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function backupState(): void {
  if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.copyFileSync(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  }
  if (fs.existsSync(WORKSPACE_STATE_PATH)) {
    fs.mkdirSync(path.dirname(WORKSPACE_STATE_BACKUP), { recursive: true });
    fs.copyFileSync(WORKSPACE_STATE_PATH, WORKSPACE_STATE_BACKUP);
  }
}

function restoreState(): void {
  if (fs.existsSync(ROOT_STATE_BACKUP)) {
    fs.copyFileSync(ROOT_STATE_BACKUP, ROOT_STATE_PATH);
    fs.unlinkSync(ROOT_STATE_BACKUP);
  } else if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.rmSync(ROOT_STATE_PATH);
  }

  if (fs.existsSync(WORKSPACE_STATE_BACKUP)) {
    fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
    fs.copyFileSync(WORKSPACE_STATE_BACKUP, WORKSPACE_STATE_PATH);
    fs.unlinkSync(WORKSPACE_STATE_BACKUP);
  } else if (fs.existsSync(WORKSPACE_STATE_PATH)) {
    fs.rmSync(WORKSPACE_STATE_PATH);
  }

  resetWorkspaceCache();
}

function writeState(content: string): void {
  fs.mkdirSync(ROOT_STATE_DIR, { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function activateWebsiteWorkspace(): void {
  writeState(`---
mode: direct
workspace: website
---`);
}

function writeWorkspaceState(content: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function clearState(): void {
  if (fs.existsSync(ROOT_STATE_PATH)) fs.rmSync(ROOT_STATE_PATH);
  if (fs.existsSync(WORKSPACE_STATE_PATH)) fs.rmSync(WORKSPACE_STATE_PATH);
  resetWorkspaceCache();
}

function validateStructural(frontmatter: string, subroutine: string = 'batch/test') {
  writeTestSkill(frontmatter);
  const result = v.validateParallelExecution({
    taskContent: '',
    fullSkillPath: TEMP_SKILL,
    skillName: 'test-structural',
    workItems: ['a', 'b'],
    handoffSubroutines: [subroutine],
    handoffInputs: { subroutine, batch_id: 1, manifest_path: '/x', batch_assignments_path: '/y' }
  });
  return result;
}

console.log('\nSection 5: Structural contract (parallelizable requires batching/internal)');

test('parallelizable: true without batching or internal â†’ BLOCK', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.0"\ndescription: "test skill for structural contract validation"\nparallelizable: true'
  );
  assertEqual(r.allowed, false, 'should block');
  assertIncludes(r.message, 'missing-batch-infrastructure', 'error code');
});

test('parallelizable: true with parallel_mode: internal â†’ ALLOW', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.0"\ndescription: "test skill for structural contract validation"\nparallelizable: true\nparallel_mode: internal',
    'batch/test'
  );
  assertEqual(r.allowed, true, 'should allow');
});

test('parallelizable: true with parallel_mode: internal and whole-skill fallback â†’ BLOCK', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.0"\ndescription: "test skill for structural contract validation"\nparallelizable: true\nparallel_mode: internal',
    'phases/whole-skill-default'
  );
  assertEqual(r.allowed, false, 'should block whole-skill fallback');
  assertEqual(r.code, v.PARALLEL_EXECUTION_MANDATE_CODE, 'mandate code');
});

test('parallel_mode: internal + unit_execution â†’ BLOCK (mixed mode)', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.0"\ndescription: "test skill for structural contract validation"\nparallelizable: true\nparallel_mode: internal\nunit_execution:\n  subroutine_path: "subroutines/batch/"\n  batching:\n    units_per_agent_per_round: 5\n  allowed_prep:\n    - "prep/compute-batch-assignments"',
    'batch/test'
  );
  assertEqual(r.allowed, false, 'should block mixed mode');
  assertIncludes(r.message, 'mixed-parallel-mode', 'error code');
});

test('parallelizable: true with unit_execution.batching â†’ ALLOW (existing behavior)', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'batch/shape-extraction-batch', {
    batch_id: 1,
    manifest_path: '/.spec/design/deliverables/manifest.yaml',
    batch_assignments_path: '/.spec/design/deliverables/_batch-assignments.yaml'
  });
  assertEqual(r.allowed, true, 'should allow');
});

test('parallelizable: false is not subject to structural check', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.0"\ndescription: "test skill non-parallel"\nparallelizable: false',
    'batch/test'
  );
  // Non-parallelizable skills without unit_execution are allowed
  assertEqual(r.allowed, true, 'should allow');
});

console.log('\nSection 6: blueprint-mode default subroutine inference');
backupState();

test('blueprint-mode phase infers mockup prep subroutine when omitted', () => {
  activateWebsiteWorkspace();
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 6
phase: mockups
---

# Workspace State
`);
  const r = v.validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/design-create-mockup/SKILL.md',
    skillName: 'design-create-mockup',
    workItems: ['a', 'b'],
    handoffInputs: {}
  });
  assertEqual(r.allowed, true, 'should allow by inferring prep/variant-planner');
});

test('direct-mode style spawn without subroutine stays blocked', () => {
  clearState();
  const r = v.validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/design-create-mockup/SKILL.md',
    skillName: 'design-create-mockup',
    workItems: ['a', 'b'],
    handoffInputs: {}
  });
  assertEqual(r.allowed, false, 'should block without explicit or inferred subroutine');
  assertIncludes(r.message, 'unit-execution-required', 'error code');
});

restoreState();
cleanupTestSkill();

console.log('\n==================================================');
console.log(`Batch Prep Enforcement Tests: ${passed} passed, ${failed} failed\n`);

if (failed > 0) {
  process.exit(1);
}
