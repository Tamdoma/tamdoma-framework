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
import { test, finish } from './harness/test-harness';
import { assertEqual, assertTrue } from './harness/asserts';

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-paths-'));
const modulePath = path.join(__dirname, '..', 'infrastructure', 'paths.ts');

process.env.CLAUDE_PROJECT_DIR = tempRoot;

const pathsModule = require(modulePath) as {
  activeWorkspace: () => string | null;
  repoRoot: () => string;
  rootSpecPath: (...segments: string[]) => string;
  specPath: (...segments: string[]) => string;
  resolveInRepo: (...segments: string[]) => string;
  resolveRepoPathField: (inputPath: string) => string;
  resolveInWorkspace: (...segments: string[]) => string;
  workspaceSpecDir: () => string;
  isWorkspaceScoped: () => boolean;
  resetWorkspaceCache: () => void;
  setTestSpecRoot: (specRoot: string) => void;
};

pathsModule.setTestSpecRoot(path.join(tempRoot, '.spec'));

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

  test('activeWorkspace warns once per cached malformed state read', () => {
    const target = statePath();
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, 'not frontmatter', 'utf8');
    pathsModule.resetWorkspaceCache();
    const originalLog = console.log;
    const logs: string[] = [];
    try {
      console.log = (...values: unknown[]) => logs.push(values.map(String).join(' '));
      assertEqual(pathsModule.activeWorkspace(), null, 'First malformed read');
      assertEqual(pathsModule.activeWorkspace(), null, 'Cached malformed read');
      assertEqual(logs.filter((line) => line.includes('frontmatter-parse-failed')).length, 1, 'Cached warning count');
      pathsModule.resetWorkspaceCache();
      assertEqual(pathsModule.activeWorkspace(), null, 'Reset malformed read');
      assertEqual(logs.filter((line) => line.includes('frontmatter-parse-failed')).length, 2, 'Reset warning count');
    } finally {
      console.log = originalLog;
    }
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

  test('resolveRepoPathField resolves marker-root canonical paths under repo root', () => {
    assertEqual(
      pathsModule.resolveRepoPathField('/.spec/workspaces/website/orchestrator/handoff.json'),
      path.join(pathsModule.repoRoot(), '.spec', 'workspaces', 'website', 'orchestrator', 'handoff.json'),
      'Canonical .spec handoff path'
    );
    assertEqual(
      pathsModule.resolveRepoPathField('\\.spec\\workspaces\\website\\orchestrator\\handoff.json'),
      path.join(pathsModule.repoRoot(), '.spec', 'workspaces', 'website', 'orchestrator', 'handoff.json'),
      'Backslash canonical .spec handoff path'
    );
  });

  test('resolveRepoPathField resolves bare repo-relative paths under repo root', () => {
    assertEqual(
      pathsModule.resolveRepoPathField('.claude/workflow/orchestrator.md'),
      path.join(pathsModule.repoRoot(), '.claude', 'workflow', 'orchestrator.md'),
      'Bare .claude path'
    );
    assertEqual(
      pathsModule.resolveRepoPathField('.temp/test-content-quality'),
      path.join(pathsModule.repoRoot(), '.temp', 'test-content-quality'),
      'Bare .temp path'
    );
  });

  test('resolveRepoPathField preserves genuine absolute paths', () => {
    const repoAbsolute = path.join(pathsModule.repoRoot(), '.claude', 'workflow', 'orchestrator.md');
    const foreignAbsolute = path.resolve('/etc/passwd');
    const windowsDrive = 'C:\\Windows\\System32';
    const uncPath = '\\\\server\\share\\folder';
    const foreignRelative = path.relative(pathsModule.repoRoot(), foreignAbsolute);
    assertEqual(pathsModule.resolveRepoPathField(repoAbsolute), path.resolve(repoAbsolute), 'Repo-root absolute path');
    assertEqual(pathsModule.resolveRepoPathField('/etc/passwd'), foreignAbsolute, 'Foreign POSIX absolute path');
    assertTrue(
      foreignRelative.startsWith('..') || path.isAbsolute(foreignRelative),
      'Foreign POSIX path should not be re-rooted under repo'
    );
    assertEqual(pathsModule.resolveRepoPathField(windowsDrive), path.resolve(windowsDrive), 'Windows drive path');
    assertEqual(pathsModule.resolveRepoPathField(uncPath), path.resolve(uncPath), 'UNC path');
  });

  test('resolveRepoPathField matches post-gate legacy validator resolution for real handoff values', () => {
    const values = [
      '/.spec/workspaces/website/orchestrator/handoff.json',
      '.spec/workspaces/website/orchestrator/handoff.json',
      '/.claude/workflow/orchestrator.md',
      '.temp/test-content-quality',
      'relative/input.md'
    ];
    for (const value of values) {
      assertEqual(
        pathsModule.resolveRepoPathField(value),
        pathsModule.resolveInRepo(value.replace(/^\//, '')),
        `Validator parity for ${value}`
      );
    }
  });
} finally {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
}

finish();
