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

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('batch-prep-enforcement-');
const tempRoot = project.root;
for (const subtree of [
  ['skills', 'design-create-components'],
  ['skills', 'write-content'],
  ['skills', 'design-create-mockup'],
  ['skills', 'test-audit-technical-seo'],
  ['workspaces', 'website'],
  ['extensions'],
  ['schemas']
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const v = require('../validation/validate-parallel-execution') as typeof import('../validation/validate-parallel-execution');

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

const DESIGN_SKILL = path.join(tempRoot, '.claude', 'skills', 'design-create-components', 'SKILL.md');
const WRITE_SKILL = path.join(tempRoot, '.claude', 'skills', 'write-content', 'SKILL.md');
const MOCKUP_SKILL = path.join(tempRoot, '.claude', 'skills', 'design-create-mockup', 'SKILL.md');
const TECHNICAL_SEO_SKILL = path.join(tempRoot, '.claude', 'skills', 'test-audit-technical-seo', 'SKILL.md');

test('internal prep/content-shape-extraction is BLOCKED', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'prep/content-shape-extraction');
  expect(r.allowed, 'should block').toBe(false);
  expect(r.code, 'mandate code').toBe(v.PARALLEL_EXECUTION_MANDATE_CODE);
});

test('allowed prep/compute-batch-assignments is ALLOWED', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'prep/compute-batch-assignments');
  expect(r.allowed, 'should allow').toBe(true);
});

test('unlisted prep/something-else is BLOCKED', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'prep/something-else');
  expect(r.allowed, 'should block').toBe(false);
  expect(r.code, 'mandate code').toBe(v.PARALLEL_EXECUTION_MANDATE_CODE);
});

test('batch/shape-extraction-batch with valid inputs is ALLOWED', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'batch/shape-extraction-batch', {
    batch_id: 1,
    manifest_path: '/.spec/design/deliverables/manifest.yaml',
    batch_assignments_path: '/.spec/design/deliverables/_batch-assignments.yaml'
  });
  expect(r.allowed, 'should allow').toBe(true);
});

test('write-content allowed prep/extract-unit-specs is ALLOWED', () => {
  const r = validate(WRITE_SKILL, 'write-content', 'prep/extract-unit-specs');
  expect(r.allowed, 'should allow').toBe(true);
});

test('write-content allowed prep/init-manifest is ALLOWED', () => {
  const r = validate(WRITE_SKILL, 'write-content', 'prep/init-manifest');
  expect(r.allowed, 'should allow').toBe(true);
});

test('write-content unlisted prep/not-real is BLOCKED', () => {
  const r = validate(WRITE_SKILL, 'write-content', 'prep/not-real');
  expect(r.allowed, 'should block').toBe(false);
  expect(r.code, 'mandate code').toBe(v.PARALLEL_EXECUTION_MANDATE_CODE);
});

test('write-content batch/batch-writer with valid inputs is ALLOWED', () => {
  const r = validate(WRITE_SKILL, 'write-content', 'batch/batch-writer', {
    batch_id: 1,
    manifest_path: '/.spec/writing/deliverables/pages/manifest.yaml',
    batch_assignments_path: '/.spec/writing/context/project/unit-specs/_batch-assignments.yaml'
  });
  expect(r.allowed, 'should allow').toBe(true);
});

test('test-audit-technical-seo prep/redirect-inventory is ALLOWED', () => {
  const r = validate(TECHNICAL_SEO_SKILL, 'test-audit-technical-seo', 'prep/redirect-inventory');
  expect(r.allowed, 'redirect inventory prep should be spawn-admissible').toBe(true);
});

test('test-audit-technical-seo unlisted redirect prep is BLOCKED', () => {
  const r = validate(TECHNICAL_SEO_SKILL, 'test-audit-technical-seo', 'prep/redirect-inventory-unlisted');
  expect(r.allowed, 'unlisted redirect prep should be blocked').toBe(false);
  expect(r.code, 'mandate code').toBe(v.PARALLEL_EXECUTION_MANDATE_CODE);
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
  expect(r.allowed, 'should block later prep entry').toBe(false);
  expect(r.code, 'mandate code').toBe(v.PARALLEL_EXECUTION_MANDATE_CODE);
});

test('isAllowedPrepSubroutine reads explicit allowed_prep from design frontmatter', () => {
  // design-create-components has allowed_prep: ["prep/compute-batch-assignments"]
  const fm = v.readSkillFrontmatter(DESIGN_SKILL);
  expect(v.isAllowedPrepSubroutine('prep/compute-batch-assignments', fm), 'listed prep').toBe(true);
  expect(v.isAllowedPrepSubroutine('prep/content-shape-extraction', fm), 'unlisted prep').toBe(false);
});

test('isAllowedPrepSubroutine reads explicit allowed_prep from write-content frontmatter', () => {
  const writeFm = v.readSkillFrontmatter(WRITE_SKILL);
  expect(v.isAllowedPrepSubroutine('prep/extract-unit-specs', writeFm), 'listed extract prep').toBe(true);
  expect(v.isAllowedPrepSubroutine('prep/init-manifest', writeFm), 'listed manifest prep').toBe(true);
  expect(v.isAllowedPrepSubroutine('prep/not-real', writeFm), 'unlisted prep').toBe(false);
});

test('missing batch_id is rejected', () => {
  const r = v.validateBatchInputs('', { manifest_path: '/x', batch_assignments_path: '/y' });
  expect(r.valid, 'should be invalid').toBe(false);
  expect(r.missing!.includes('batch_id'), 'missing batch_id').toBe(true);
});

test('missing manifest_path is rejected', () => {
  const r = v.validateBatchInputs('', { batch_id: 1, batch_assignments_path: '/y' });
  expect(r.valid, 'should be invalid').toBe(false);
  expect(r.missing!.includes('manifest_path'), 'missing manifest_path').toBe(true);
});

test('missing batch_assignments_path is rejected', () => {
  const r = v.validateBatchInputs('', { batch_id: 1, manifest_path: '/x' });
  expect(r.valid, 'should be invalid').toBe(false);
  expect(r.missing!.includes('batch_assignments_path'), 'missing batch_assignments_path').toBe(true);
});

test('all three batch inputs present is valid', () => {
  const r = v.validateBatchInputs('', {
    batch_id: 1,
    manifest_path: '/x',
    batch_assignments_path: '/y'
  });
  expect(r.valid, 'should be valid').toBe(true);
});

// --- Structural contract tests (parallelizable requires batching/internal) ---

const TEMP_DIR = path.join(tempRoot, '.temp', '_test-structural-contract');
const TEMP_SKILL = path.join(TEMP_DIR, 'SKILL.md');

function writeTestSkill(frontmatter: string): void {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
  fs.writeFileSync(TEMP_SKILL, `---\n${frontmatter}\n---\n\n# Test Skill\n`);
}

const ROOT_STATE_DIR = path.join(tempRoot, '.spec', 'orchestrator');
const ROOT_STATE_PATH = path.join(ROOT_STATE_DIR, 'state.md');
const WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
const INFERENCE_BLUEPRINT_PATH = path.join(
  tempRoot,
  '.claude',
  'workspaces',
  'website',
  'blueprints',
  'unit-evidence-inference.md'
);

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function writeState(content: string): void {
  fs.mkdirSync(ROOT_STATE_DIR, { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function activateWebsiteWorkspace(): void {
  writeState(`---
workspace: website
---`);
}

function writeWorkspaceState(content: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function writeInferenceBlueprint(): void {
  fs.writeFileSync(INFERENCE_BLUEPRINT_PATH, `---
name: unit-evidence-inference
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: inferred-batch
    skill: design-create-components
    checkpoint: false
    route: batch
  - name: inferred-non-batch
    skill: design-create-components
    checkpoint: false
    route: prep
---

# Unit Evidence Inference Fixture
`, 'utf8');
}

function clearState(): void {
  if (fs.existsSync(ROOT_STATE_PATH)) fs.rmSync(ROOT_STATE_PATH);
  if (fs.existsSync(WORKSPACE_STATE_PATH)) fs.rmSync(WORKSPACE_STATE_PATH);
  resetWorkspaceCache();
}

function validateStructural(frontmatter: string, subroutine: string = 'batch/test') {
  writeTestSkill(frontmatter);
  return v.validateParallelExecution({
    taskContent: '',
    fullSkillPath: TEMP_SKILL,
    skillName: 'test-structural',
    workItems: ['a', 'b'],
    handoffSubroutines: [subroutine],
    handoffInputs: { subroutine, batch_id: 1, manifest_path: '/x', batch_assignments_path: '/y' }
  });
}

test('parallelizable: true without batching or internal -> BLOCK', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.1"\ndescription: "test skill for structural contract validation"\nparallelizable: true'
  );
  expect(r.allowed, 'should block').toBe(false);
  expect(r.message, 'error code').toContain('missing-batch-infrastructure');
});

test('parallelizable: true with parallel_mode: internal -> ALLOW', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.1"\ndescription: "test skill for structural contract validation"\nparallelizable: true\nparallel_mode: internal',
    'batch/test'
  );
  expect(r.allowed, 'should allow').toBe(true);
});

test('parallelizable: true with parallel_mode: internal and whole-skill fallback -> BLOCK', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.1"\ndescription: "test skill for structural contract validation"\nparallelizable: true\nparallel_mode: internal',
    'phases/whole-skill-default'
  );
  expect(r.allowed, 'should block whole-skill fallback').toBe(false);
  expect(r.code, 'mandate code').toBe(v.PARALLEL_EXECUTION_MANDATE_CODE);
});

test('parallel_mode: internal + unit_execution -> BLOCK (mixed mode)', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.1"\ndescription: "test skill for structural contract validation"\nparallelizable: true\nparallel_mode: internal\nunit_execution:\n  subroutine_path: "subroutines/batch/"\n  batching:\n    units_per_agent_per_round: 5\n  allowed_prep:\n    - "prep/compute-batch-assignments"',
    'batch/test'
  );
  expect(r.allowed, 'should block mixed mode').toBe(false);
  expect(r.message, 'error code').toContain('mixed-parallel-mode');
});

test('parallelizable: true with unit_execution.batching -> ALLOW (existing behavior)', () => {
  const r = validate(DESIGN_SKILL, 'design-create-components', 'batch/shape-extraction-batch', {
    batch_id: 1,
    manifest_path: '/.spec/design/deliverables/manifest.yaml',
    batch_assignments_path: '/.spec/design/deliverables/_batch-assignments.yaml'
  });
  expect(r.allowed, 'should allow').toBe(true);
});

test('parallelizable: false is not subject to structural check', () => {
  const r = validateStructural(
    'name: test-structural\nversion: "1.0.0"\n_schema_version: "3.0.1"\ndescription: "test skill non-parallel"\nparallelizable: false',
    'batch/test'
  );
  // Non-parallelizable skills without unit_execution are allowed
  expect(r.allowed, 'should allow').toBe(true);
});

test('blueprint-mode phase infers the default route when the phase carries none', () => {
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
    fullSkillPath: MOCKUP_SKILL,
    skillName: 'design-create-mockup',
    workItems: ['a', 'b'],
    handoffInputs: {}
  });
  expect(r.allowed, 'inferred default route is not unit evidence and must fire the mandate').toBe(false);
  expect(r.message, 'diagnostic should name the inferred default route entries').toContain('phases/whole-skill-page-mockups');
});

test('direct-mode style spawn without subroutine stays blocked', () => {
  clearState();
  const r = v.validateParallelExecution({
    taskContent: '',
    fullSkillPath: MOCKUP_SKILL,
    skillName: 'design-create-mockup',
    workItems: ['a', 'b'],
    handoffInputs: {}
  });
  expect(r.allowed, 'should block without explicit or inferred subroutine').toBe(false);
  expect(r.message, 'error code').toContain('unit-execution-required');
});

test('state-inferred batch target fires without work.items while non-batch mirror does not', () => {
  activateWebsiteWorkspace();
  writeInferenceBlueprint();
  writeWorkspaceState(`---
mode: blueprint
blueprint: unit-evidence-inference
current_phase_index: 0
phase: inferred-batch
---

# Workspace State
`);
  const batch = v.validateParallelExecution({
    taskContent: '',
    fullSkillPath: DESIGN_SKILL,
    skillName: 'design-create-components',
    handoffInputs: {}
  });
  expect(batch.allowed, 'state-inferred batch should fire its lane check').toBe(false);
  expect(batch.message, 'state-inferred batch diagnostic').toContain('batch-inputs-missing');

  writeWorkspaceState(`---
mode: blueprint
blueprint: unit-evidence-inference
current_phase_index: 1
phase: inferred-non-batch
---

# Workspace State
`);
  const nonBatch = v.validateParallelExecution({
    taskContent: '',
    fullSkillPath: DESIGN_SKILL,
    skillName: 'design-create-components',
    handoffInputs: {}
  });
  expect(nonBatch.allowed, 'state-inferred non-batch should stay outside the mandate').toBe(true);
  expect(nonBatch.warning, 'state-inferred non-batch warning').toContain('parallel-unknown');
});

afterAll(() => {
  if (fs.existsSync(TEMP_DIR)) fs.rmSync(TEMP_DIR, { recursive: true });
  resetWorkspaceCache();
  project.cleanup();
});
