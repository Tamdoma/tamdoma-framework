#!/usr/bin/env bun
/**
 * Workspace Path Helper Tests
 *
 * Verifies Slice 1 workspace-aware path helpers while preserving
 * backward-compatible repo-root behavior.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (error) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(error as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertTrue(actual: unknown, message: string): void {
  if (!actual) {
    throw new Error(`${message}: expected truthy value`);
  }
}

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-paths-'));
const modulePath = path.join(__dirname, '..', 'infrastructure', 'paths.ts');

process.env.CLAUDE_PROJECT_DIR = tempRoot;

const pathsModule = require(modulePath) as {
  activeWorkspace: () => string | null;
  rootSpecPath: (...segments: string[]) => string;
  specPath: (...segments: string[]) => string;
  resolveInWorkspace: (...segments: string[]) => string;
  workspaceSpecDir: () => string;
  isWorkspaceScoped: () => boolean;
  resetWorkspaceCache: () => void;
};

function statePath(): string {
  return path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
}

function writeState(frontmatter: string): void {
  const target = statePath();
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${frontmatter}\n\n# Project State\n`, 'utf8');
  pathsModule.resetWorkspaceCache();
}

function removeState(): void {
  const target = statePath();
  if (fs.existsSync(target)) {
    fs.unlinkSync(target);
  }
  pathsModule.resetWorkspaceCache();
}

function writeWorkspaceState(workspace: string, frontmatter: string): void {
  const target = path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${frontmatter}\n\n# Workspace State\n`, 'utf8');
  pathsModule.resetWorkspaceCache();
}

console.log('\nWorkspace Path Helper Tests');
console.log('='.repeat(50));

try {
  test('activeWorkspace returns null for empty workspace field', () => {
    writeState(`---
mode: direct
last_updated: null
workspace:
---`);
    assertEqual(pathsModule.activeWorkspace(), null, 'Empty workspace field');
  });

  test('activeWorkspace returns null when workspace field is missing', () => {
    writeState(`---
mode: direct
last_updated: null
---`);
    assertEqual(pathsModule.activeWorkspace(), null, 'Missing workspace field');
  });

  test('activeWorkspace returns null when state.md is missing', () => {
    removeState();
    assertEqual(pathsModule.activeWorkspace(), null, 'Missing state file');
  });

  test('activeWorkspace returns workspace name when set', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    assertEqual(pathsModule.activeWorkspace(), 'website', 'Workspace field');
  });

  test('resolveInWorkspace targets workspace root when active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    assertEqual(
      pathsModule.resolveInWorkspace('.spec', 'orchestrator'),
      path.join(tempRoot, 'website', '.spec', 'orchestrator'),
      'Workspace-scoped resolution'
    );
  });

  test('resolveInWorkspace falls back to repo root when no workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace:
---`);
    assertEqual(
      pathsModule.resolveInWorkspace('.spec', 'orchestrator'),
      path.join(tempRoot, '.spec', 'orchestrator'),
      'Repo-root fallback resolution'
    );
  });

  test('isWorkspaceScoped returns false when no workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace:
---`);
    assertEqual(pathsModule.isWorkspaceScoped(), false, 'Unscoped state');
  });

  test('isWorkspaceScoped returns true when workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    assertEqual(pathsModule.isWorkspaceScoped(), true, 'Scoped state');
  });

  test('workspaceSpecDir resolves to the active workspace runtime directory', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    assertEqual(
      pathsModule.workspaceSpecDir(),
      path.join(tempRoot, '.spec', 'workspaces', 'website'),
      'Workspace runtime resolution'
    );
    assertTrue(pathsModule.workspaceSpecDir().endsWith(path.join('.spec', 'workspaces', 'website')), 'Workspace runtime suffix');
    assertTrue(!pathsModule.workspaceSpecDir().includes(path.join('website', '.spec')), 'Legacy workspace-local .spec path should not be returned');
  });

  test('specPath resolves inside the active workspace runtime directory', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    assertEqual(
      pathsModule.specPath('orchestrator', 'state.md'),
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'),
      'Workspace-aware .spec path'
    );
  });

  test('specPath falls back to root .spec when no workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace:
---`);
    assertEqual(
      pathsModule.specPath('orchestrator', 'state.md'),
      path.join(tempRoot, '.spec', 'orchestrator', 'state.md'),
      'Root fallback .spec path'
    );
  });

  test('rootSpecPath always stays rooted at the repo control plane', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    assertEqual(
      pathsModule.rootSpecPath('orchestrator', 'state.md'),
      path.join(tempRoot, '.spec', 'orchestrator', 'state.md'),
      'Root control-plane .spec path'
    );
  });

  test('activeWorkspace reads only the root bootstrap sentinel', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    writeWorkspaceState('website', `---
mode: direct
last_updated: null
workspace: storefront
---`);
    assertEqual(pathsModule.activeWorkspace(), 'website', 'Root sentinel workspace value');
  });
} finally {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
}

console.log('\n' + '='.repeat(50));
console.log(`Workspace Path Helper Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
