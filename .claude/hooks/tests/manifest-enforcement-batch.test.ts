/**
 * Manifest Enforcement Tests
 *
 * Tests manifest-enforcement rule branches for:
 * - manifest-path-outside-spec: unit manifest containment check
 * - manifest-path-outside-spec: symlink/junction escape containment check
 * - manifest-not-found / manifest-parse-error handling
 * - Valid unit execution allowed
 */

import * as fs from 'fs';
import * as path from 'path';

import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('manifest-enforcement-batch-');
const tempRoot = project.root;
fs.cpSync(
  path.join(sourceRoot, '.claude', 'skills', 'write-content'),
  path.join(tempRoot, '.claude', 'skills', 'write-content'),
  { recursive: true }
);
const rule = require('../infrastructure/enforcement/rules/manifest-enforcement').default;
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_NAME = '__workspace-manifest-enforcement__';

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

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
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

// Build a minimal NormalizedInvocation for a unit subroutine
function makeUnitInvocation(skillName: string, subroutine: string, inputs: Record<string, unknown>) {
  return {
    tool: 'Agent',
    skillName,
    subagentType: 'general-purpose',
    taskPrompt: `Execute ${subroutine}`,
    handoffPath: null,
    handoff: {
      '$schema': 'handoff-v1',
      skill: skillName,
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

console.log('\nManifest Enforcement Tests');
console.log('==================================================\n');

console.log('Section 1: unit manifest_path containment');
test('unit manifest_path outside .spec/ is rejected', () => {
  const outsidePath = path.join(tempRoot, '.temp', '_test-unit-manifest-outside.yaml');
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
  const outsideDir = path.join(tempRoot, '.temp', '_test-unit-manifest-link-outside');
  const outsideFile = path.join(outsideDir, 'manifest.yaml');
  fs.mkdirSync(outsideDir, { recursive: true });
  fs.writeFileSync(outsideFile, 'units:\n  - unit_id: home\n    status: pending\n', 'utf-8');

  const specDir = path.join(tempRoot, '.spec', 'writing', '_test-unit-manifest-link');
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
  const specDir = path.join(tempRoot, '.spec', 'writing', '_test-unit-manifest');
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
  const specDir = path.join(tempRoot, '.spec', 'writing', '_test-unit-manifest-malformed');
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
  const specDir = path.join(tempRoot, '.spec', 'writing', '_test-unit-manifest-missing-units');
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
  writeRootState(`workspace: ${WORKSPACE_NAME}`);
  const specDir = path.join(tempRoot, '.spec', 'workspaces', WORKSPACE_NAME, 'writing', '_test-unit-manifest-workspace');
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

afterAll(() => {
  cleanupFixture();
});

