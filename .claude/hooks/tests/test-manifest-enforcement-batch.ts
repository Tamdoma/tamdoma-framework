#!/usr/bin/env bun
/**
 * Manifest Enforcement Tests
 *
 * Tests manifest-enforcement rule branches for:
 * - batch-id-invalid: non-integer/zero batch_id rejected
 * - batch-id-missing: absent batch_id rejected
 * - batch-assignments-missing: absent path rejected
 * - batch-path-outside-spec: path containment check
 * - batch-path-outside-spec: symlink/junction escape containment check
 * - batch-assignments-not-found: non-existent file rejected
 * - manifest-path-outside-spec: unit manifest containment check
 * - Valid batch and unit execution allowed
 */

import * as fs from 'fs';
import * as path from 'path';

const rule = require('../infrastructure/enforcement/rules/manifest-enforcement').default;
const ROOT_STATE_PATH = path.join(process.cwd(), '.spec', 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = ROOT_STATE_PATH + '.manifest-enforcement-backup';
const WORKSPACE_NAME = '__workspace-manifest-enforcement__';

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

function assertHasBlock(result: any, blockCode: string): void {
  const blocks = result.blocks || [];
  const found = blocks.some((b: any) => b.code === blockCode);
  if (!found) {
    const codes = blocks.map((b: any) => b.code).join(', ');
    throw new Error(`Expected block '${blockCode}', found: [${codes}]`);
  }
}

function assertNoBlocks(result: any): void {
  const blocks = result.blocks || [];
  if (blocks.length > 0) {
    const codes = blocks.map((b: any) => b.code).join(', ');
    throw new Error(`Expected no blocks, found: [${codes}]`);
  }
}

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function backupRootState(): void {
  if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.copyFileSync(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  }
}

function restoreRootState(): void {
  if (fs.existsSync(ROOT_STATE_BACKUP)) {
    fs.copyFileSync(ROOT_STATE_BACKUP, ROOT_STATE_PATH);
    fs.unlinkSync(ROOT_STATE_BACKUP);
  } else if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.unlinkSync(ROOT_STATE_PATH);
  }
  fs.rmSync(path.join(process.cwd(), WORKSPACE_NAME), { recursive: true, force: true });
  fs.rmSync(path.join(process.cwd(), '.spec', 'workspaces', WORKSPACE_NAME), { recursive: true, force: true });
  resetWorkspaceCache();
}

function writeRootState(frontmatter: string): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, `---\n${frontmatter}\n---\n`, 'utf8');
  resetWorkspaceCache();
}

function clearRootState(): void {
  if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.unlinkSync(ROOT_STATE_PATH);
  }
  resetWorkspaceCache();
}

// Build a minimal NormalizedInvocation for a batch subroutine
function makeBatchInvocation(skillName: string, subroutine: string, inputs: Record<string, unknown>) {
  return {
    tool: 'Task',
    skillName,
    subagentType: 'general-purpose',
    taskPrompt: `Execute ${subroutine}`,
    handoffPath: null,
    handoff: {
      '$schema': 'handoff-v1',
      skill: skillName,
      subroutines: [subroutine],
      inputs: { ...inputs }
    },
    skillPath: `.claude/skills/${skillName}/SKILL.md`,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

// Build a minimal NormalizedInvocation for a unit subroutine
function makeUnitInvocation(skillName: string, subroutine: string, inputs: Record<string, unknown>) {
  return {
    tool: 'Task',
    skillName,
    subagentType: 'general-purpose',
    taskPrompt: `Execute ${subroutine}`,
    handoffPath: null,
    handoff: {
      '$schema': 'handoff-v1',
      skill: skillName,
      subroutines: [subroutine],
      inputs: { ...inputs }
    },
    skillPath: `.claude/skills/${skillName}/SKILL.md`,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

const ctx = { phase: 'pre' as const };

backupRootState();
process.on('exit', restoreRootState);

console.log('\nManifest Enforcement Tests');
console.log('==================================================\n');

console.log('Section 1: batch-id validation');
test('batch_id=0 is rejected as invalid', () => {
  const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
    batch_id: 0,
    manifest_path: '/.spec/design/manifest.yaml',
    batch_assignments_path: '/.spec/design/_batch-assignments.yaml'
  });
  const result = rule.run(inv, ctx);
  assertHasBlock(result, 'batch-id-invalid');
});

test('batch_id=-1 is rejected as invalid', () => {
  const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
    batch_id: -1,
    manifest_path: '/.spec/design/manifest.yaml',
    batch_assignments_path: '/.spec/design/_batch-assignments.yaml'
  });
  const result = rule.run(inv, ctx);
  assertHasBlock(result, 'batch-id-invalid');
});

test('batch_id="abc" (non-numeric) is rejected as invalid', () => {
  const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
    batch_id: 'abc',
    manifest_path: '/.spec/design/manifest.yaml',
    batch_assignments_path: '/.spec/design/_batch-assignments.yaml'
  });
  const result = rule.run(inv, ctx);
  assertHasBlock(result, 'batch-id-invalid');
});

test('batch_id=".*" (regex injection) is rejected as invalid', () => {
  const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
    batch_id: '.*',
    manifest_path: '/.spec/design/manifest.yaml',
    batch_assignments_path: '/.spec/design/_batch-assignments.yaml'
  });
  const result = rule.run(inv, ctx);
  assertHasBlock(result, 'batch-id-invalid');
});

test('missing batch_id is rejected', () => {
  const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
    manifest_path: '/.spec/design/manifest.yaml',
    batch_assignments_path: '/.spec/design/_batch-assignments.yaml'
  });
  const result = rule.run(inv, ctx);
  assertHasBlock(result, 'batch-id-missing');
});

console.log('\nSection 2: batch-assignments-path validation');
test('missing batch_assignments_path is rejected', () => {
  const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
    batch_id: 1,
    manifest_path: '/.spec/design/manifest.yaml'
  });
  const result = rule.run(inv, ctx);
  assertHasBlock(result, 'batch-assignments-missing');
});

test('batch_assignments_path outside .spec/ is rejected', () => {
  // Create a temp file outside .spec to test containment
  const outsidePath = path.join(process.cwd(), '.temp', '_test-batch-containment.yaml');
  const outsideDir = path.dirname(outsidePath);
  fs.mkdirSync(outsideDir, { recursive: true });
  fs.writeFileSync(outsidePath, 'batch_id: 1\n', 'utf-8');

  try {
    const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
      batch_id: 1,
      manifest_path: '/.spec/design/manifest.yaml',
      batch_assignments_path: '/.temp/_test-batch-containment.yaml'
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'batch-path-outside-spec');
  } finally {
    if (fs.existsSync(outsidePath)) fs.unlinkSync(outsidePath);
  }
});

test('batch_assignments_path symlink under .spec/ that resolves outside is rejected', () => {
  const outsideDir = path.join(process.cwd(), '.temp', '_test-batch-link-outside');
  const outsideFile = path.join(outsideDir, '_batch-assignments.yaml');
  fs.mkdirSync(outsideDir, { recursive: true });
  fs.writeFileSync(outsideFile, 'batches:\n  - \n    batch_id: 1\n    page_count: 1\n', 'utf-8');

  const specDir = path.join(process.cwd(), '.spec', 'design', '_test-batch-link');
  fs.mkdirSync(specDir, { recursive: true });

  const fileLinkPath = path.join(specDir, 'batch-link.yaml');
  const dirLinkPath = path.join(specDir, 'batch-link-dir');

  // Path passed to rule (repo-root relative)
  let invocationPath = '/.spec/design/_test-batch-link/batch-link.yaml';

  try {
    try {
      fs.symlinkSync(outsideFile, fileLinkPath, 'file');
    } catch {
      try {
        // Windows fallback: use directory junction if file symlink is unavailable
        fs.symlinkSync(outsideDir, dirLinkPath, 'junction');
        invocationPath = '/.spec/design/_test-batch-link/batch-link-dir/_batch-assignments.yaml';
      } catch {
        console.log('  [SKIP] symlink/junction creation not permitted; escape containment test skipped');
        return;
      }
    }

    const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
      batch_id: 1,
      manifest_path: '/.spec/design/manifest.yaml',
      batch_assignments_path: invocationPath
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'batch-path-outside-spec');
  } finally {
    for (const linkPath of [fileLinkPath, dirLinkPath]) {
      if (fs.existsSync(linkPath)) {
        const stat = fs.lstatSync(linkPath);
        if (stat.isSymbolicLink()) {
          fs.unlinkSync(linkPath);
        }
      }
    }
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
    if (fs.existsSync(outsideDir)) fs.rmSync(outsideDir, { recursive: true, force: true });
  }
});

test('non-existent batch_assignments_path under .spec/ is rejected', () => {
  const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
    batch_id: 1,
    manifest_path: '/.spec/design/manifest.yaml',
    batch_assignments_path: '/.spec/design/nonexistent/_batch-assignments.yaml'
  });
  const result = rule.run(inv, ctx);
  assertHasBlock(result, 'batch-assignments-not-found');
});

console.log('\nSection 3: valid batch execution');
test('valid batch with existing file and matching batch_id passes', () => {
  // Create a temp batch assignments file under .spec/
  const specDir = path.join(process.cwd(), '.spec', 'design', '_test-batch');
  fs.mkdirSync(specDir, { recursive: true });
  const batchFile = path.join(specDir, '_batch-assignments.yaml');
  fs.writeFileSync(batchFile, 'batches:\n  - \n    batch_id: 1\n    page_count: 3\n  - \n    batch_id: 2\n    page_count: 4\n', 'utf-8');

  try {
    const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
      batch_id: 1,
      manifest_path: '/.spec/design/manifest.yaml',
      batch_assignments_path: '/.spec/design/_test-batch/_batch-assignments.yaml'
    });
    const result = rule.run(inv, ctx);
    assertNoBlocks(result);
  } finally {
    if (fs.existsSync(batchFile)) fs.unlinkSync(batchFile);
    if (fs.existsSync(specDir)) fs.rmdirSync(specDir);
  }
});

test('valid batch_id=2 in multi-batch file passes', () => {
  const specDir = path.join(process.cwd(), '.spec', 'design', '_test-batch2');
  fs.mkdirSync(specDir, { recursive: true });
  const batchFile = path.join(specDir, '_batch-assignments.yaml');
  fs.writeFileSync(batchFile, 'batches:\n  - \n    batch_id: 1\n    page_count: 3\n  - \n    batch_id: 2\n    page_count: 4\n', 'utf-8');

  try {
    const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
      batch_id: 2,
      manifest_path: '/.spec/design/manifest.yaml',
      batch_assignments_path: '/.spec/design/_test-batch2/_batch-assignments.yaml'
    });
    const result = rule.run(inv, ctx);
    assertNoBlocks(result);
  } finally {
    if (fs.existsSync(batchFile)) fs.unlinkSync(batchFile);
    if (fs.existsSync(specDir)) fs.rmdirSync(specDir);
  }
});

test('workspace-scoped batch assignments path under active workspace .spec passes', () => {
  writeRootState(`mode: direct
workspace: ${WORKSPACE_NAME}`);
  const specDir = path.join(process.cwd(), '.spec', 'workspaces', WORKSPACE_NAME, 'design', '_test-batch-workspace');
  fs.mkdirSync(specDir, { recursive: true });
  const batchFile = path.join(specDir, '_batch-assignments.yaml');
  fs.writeFileSync(batchFile, 'batches:\n  - \n    batch_id: 1\n    page_count: 2\n', 'utf-8');

  try {
    const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
      batch_id: 1,
      manifest_path: `/.spec/workspaces/${WORKSPACE_NAME}/design/manifest.yaml`,
      batch_assignments_path: `/.spec/workspaces/${WORKSPACE_NAME}/design/_test-batch-workspace/_batch-assignments.yaml`
    });
    const result = rule.run(inv, ctx);
    assertNoBlocks(result);
  } finally {
    clearRootState();
    if (fs.existsSync(batchFile)) fs.unlinkSync(batchFile);
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
  }
});

test('batch_id not in file is rejected', () => {
  const specDir = path.join(process.cwd(), '.spec', 'design', '_test-batch3');
  fs.mkdirSync(specDir, { recursive: true });
  const batchFile = path.join(specDir, '_batch-assignments.yaml');
  fs.writeFileSync(batchFile, 'batches:\n  - \n    batch_id: 1\n    page_count: 3\n  - \n    batch_id: 2\n    page_count: 4\n', 'utf-8');

  try {
    const inv = makeBatchInvocation('design-create-components', 'batch/shape-extraction-batch', {
      batch_id: 99,
      manifest_path: '/.spec/design/manifest.yaml',
      batch_assignments_path: '/.spec/design/_test-batch3/_batch-assignments.yaml'
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'batch-not-found');
  } finally {
    if (fs.existsSync(batchFile)) fs.unlinkSync(batchFile);
    if (fs.existsSync(specDir)) fs.rmdirSync(specDir);
  }
});

console.log('\nSection 4: non-batch subroutine passthrough');
test('non-batch subroutine is not checked by this rule', () => {
  const inv = makeBatchInvocation('design-create-components', 'prep/compute-batch-assignments', {});
  const result = rule.run(inv, ctx);
  assertNoBlocks(result);
});

test('plural batch subroutine is checked by manifest enforcement', () => {
  const inv = makeBatchInvocation('design-create-components', 'prep/compute-batch-assignments', {
    batch_assignments_path: '/.spec/design/_test-batch/_batch-assignments.yaml'
  });
  inv.handoff.subroutines = ['prep/compute-batch-assignments', 'batch/shape-extraction-batch'];

  const result = rule.run(inv, ctx);
  assertHasBlock(result, 'batch-id-missing');
});

console.log('\nSection 5: unit manifest_path containment');
test('unit manifest_path outside .spec/ is rejected', () => {
  const outsidePath = path.join(process.cwd(), '.temp', '_test-unit-manifest-outside.yaml');
  const outsideDir = path.dirname(outsidePath);
  fs.mkdirSync(outsideDir, { recursive: true });
  fs.writeFileSync(outsidePath, 'units:\n  - unit_id: home\n    status: pending\n', 'utf-8');

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: '/.temp/_test-unit-manifest-outside.yaml'
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'manifest-path-outside-spec');
  } finally {
    if (fs.existsSync(outsidePath)) fs.unlinkSync(outsidePath);
  }
});

test('unit manifest_path symlink under .spec/ that resolves outside is rejected', () => {
  const outsideDir = path.join(process.cwd(), '.temp', '_test-unit-manifest-link-outside');
  const outsideFile = path.join(outsideDir, 'manifest.yaml');
  fs.mkdirSync(outsideDir, { recursive: true });
  fs.writeFileSync(outsideFile, 'units:\n  - unit_id: home\n    status: pending\n', 'utf-8');

  const specDir = path.join(process.cwd(), '.spec', 'writing', '_test-unit-manifest-link');
  fs.mkdirSync(specDir, { recursive: true });

  const fileLinkPath = path.join(specDir, 'manifest-link.yaml');
  const dirLinkPath = path.join(specDir, 'manifest-link-dir');
  let invocationPath = '/.spec/writing/_test-unit-manifest-link/manifest-link.yaml';

  try {
    try {
      fs.symlinkSync(outsideFile, fileLinkPath, 'file');
    } catch {
      try {
        fs.symlinkSync(outsideDir, dirLinkPath, 'junction');
        invocationPath = '/.spec/writing/_test-unit-manifest-link/manifest-link-dir/manifest.yaml';
      } catch {
        console.log('  [SKIP] symlink/junction creation not permitted; unit manifest escape test skipped');
        return;
      }
    }

    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: invocationPath
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'manifest-path-outside-spec');
  } finally {
    for (const linkPath of [fileLinkPath, dirLinkPath]) {
      if (fs.existsSync(linkPath)) {
        const stat = fs.lstatSync(linkPath);
        if (stat.isSymbolicLink()) {
          fs.unlinkSync(linkPath);
        }
      }
    }
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
    if (fs.existsSync(outsideDir)) fs.rmSync(outsideDir, { recursive: true, force: true });
  }
});

test('valid unit manifest_path under .spec/ with pending unit passes', () => {
  const specDir = path.join(process.cwd(), '.spec', 'writing', '_test-unit-manifest');
  fs.mkdirSync(specDir, { recursive: true });
  const manifestFile = path.join(specDir, 'manifest.yaml');
  fs.writeFileSync(
    manifestFile,
    'units:\n  - unit_id: home\n    status: pending\n  - unit_id: about\n    status: complete\n',
    'utf-8'
  );

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: '/.spec/writing/_test-unit-manifest/manifest.yaml'
    });
    const result = rule.run(inv, ctx);
    assertNoBlocks(result);
  } finally {
    if (fs.existsSync(manifestFile)) fs.unlinkSync(manifestFile);
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
  }
});

test('malformed manifest YAML blocks instead of crashing', () => {
  const specDir = path.join(process.cwd(), '.spec', 'writing', '_test-unit-manifest-malformed');
  fs.mkdirSync(specDir, { recursive: true });
  const manifestFile = path.join(specDir, 'manifest.yaml');
  fs.writeFileSync(manifestFile, 'units:\n  - unit_id: home\n    status: [\n', 'utf-8');

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: '/.spec/writing/_test-unit-manifest-malformed/manifest.yaml'
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'manifest-parse-error');
  } finally {
    if (fs.existsSync(manifestFile)) fs.unlinkSync(manifestFile);
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
  }
});

test('valid YAML without units array blocks instead of crashing', () => {
  const specDir = path.join(process.cwd(), '.spec', 'writing', '_test-unit-manifest-missing-units');
  fs.mkdirSync(specDir, { recursive: true });
  const manifestFile = path.join(specDir, 'manifest.yaml');
  fs.writeFileSync(manifestFile, 'batch_id: 7\nsummary: no units here\n', 'utf-8');

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: '/.spec/writing/_test-unit-manifest-missing-units/manifest.yaml'
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'manifest-parse-error');
  } finally {
    if (fs.existsSync(manifestFile)) fs.unlinkSync(manifestFile);
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
  }
});

test('workspace-scoped unit manifest_path under active workspace .spec with pending unit passes', () => {
  writeRootState(`mode: direct
workspace: ${WORKSPACE_NAME}`);
  const specDir = path.join(process.cwd(), '.spec', 'workspaces', WORKSPACE_NAME, 'writing', '_test-unit-manifest-workspace');
  fs.mkdirSync(specDir, { recursive: true });
  const manifestFile = path.join(specDir, 'manifest.yaml');
  fs.writeFileSync(
    manifestFile,
    'units:\n  - unit_id: home\n    status: pending\n  - unit_id: about\n    status: complete\n',
    'utf-8'
  );

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: `/.spec/workspaces/${WORKSPACE_NAME}/writing/_test-unit-manifest-workspace/manifest.yaml`
    });
    const result = rule.run(inv, ctx);
    assertNoBlocks(result);
  } finally {
    clearRootState();
    if (fs.existsSync(manifestFile)) fs.unlinkSync(manifestFile);
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
  }
});

console.log('\n==================================================');
console.log(`Manifest Enforcement Tests: ${passed} passed, ${failed} failed\n`);

if (failed > 0) {
  process.exit(1);
}
