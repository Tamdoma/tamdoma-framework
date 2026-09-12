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
import { test, expect, beforeAll, afterAll, mock } from 'bun:test';

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-paths-'));
const modulePath = path.join(__dirname, '..', 'infrastructure', 'paths.ts');
const repoPathsDir = path.join(__dirname, '..', '..', 'skills', '_shared', 'libraries', 'repo-paths');
const repoPathsPath = path.join(repoPathsDir, 'index.ts');

process.env.CLAUDE_PROJECT_DIR = tempRoot;

// The bunfig preload already imported paths.ts + repo-paths with the sandbox
// env. Re-import repo-paths query-busted so it caches this file's temp root,
// then mock.module it into a fresh paths.ts graph (require.cache eviction is
// unreliable under bun test).
let pathsModule: {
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

beforeAll(async () => {
  const freshRepoPaths = await import(repoPathsPath + '?workspace-paths=' + Date.now());
  mock.module(repoPathsDir, () => freshRepoPaths);
  pathsModule = await import(modulePath + '?workspace-paths=' + Date.now());
  pathsModule.setTestSpecRoot(path.join(tempRoot, '.spec'));
});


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

test('activeWorkspace returns null for empty workspace field', () => {
    writeState(`---
mode: direct
last_updated: null
workspace:
---`);
    expect(pathsModule.activeWorkspace(), 'Empty workspace field').toBe(null);
  });

  test('activeWorkspace returns null when workspace field is missing', () => {
    writeState(`---
mode: direct
last_updated: null
---`);
    expect(pathsModule.activeWorkspace(), 'Missing workspace field').toBe(null);
  });

  test('activeWorkspace returns null when state.md is missing', () => {
    removeState();
    expect(pathsModule.activeWorkspace(), 'Missing state file').toBe(null);
  });

  test('activeWorkspace returns workspace name when set', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    expect(pathsModule.activeWorkspace(), 'Workspace field').toBe('website');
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
      expect(pathsModule.activeWorkspace(), 'First malformed read').toBe(null);
      expect(pathsModule.activeWorkspace(), 'Cached malformed read').toBe(null);
      expect(logs.filter((line) => line.includes('frontmatter-parse-failed')).length, 'Cached warning count').toBe(1);
      pathsModule.resetWorkspaceCache();
      expect(pathsModule.activeWorkspace(), 'Reset malformed read').toBe(null);
      expect(logs.filter((line) => line.includes('frontmatter-parse-failed')).length, 'Reset warning count').toBe(2);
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
    expect(pathsModule.resolveInWorkspace('.spec', 'orchestrator'), 'Workspace-scoped resolution').toBe(path.join(tempRoot, 'website', '.spec', 'orchestrator'));
  });

  test('resolveInWorkspace falls back to repo root when no workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace:
---`);
    expect(pathsModule.resolveInWorkspace('.spec', 'orchestrator'), 'Repo-root fallback resolution').toBe(path.join(tempRoot, '.spec', 'orchestrator'));
  });

  test('isWorkspaceScoped returns false when no workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace:
---`);
    expect(pathsModule.isWorkspaceScoped(), 'Unscoped state').toBe(false);
  });

  test('isWorkspaceScoped returns true when workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    expect(pathsModule.isWorkspaceScoped(), 'Scoped state').toBe(true);
  });

  test('workspaceSpecDir resolves to the active workspace runtime directory', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    expect(pathsModule.workspaceSpecDir(), 'Workspace runtime resolution').toBe(path.join(tempRoot, '.spec', 'workspaces', 'website'));
    expect(pathsModule.workspaceSpecDir().endsWith(path.join('.spec', 'workspaces', 'website')), 'Workspace runtime suffix').toBe(true);
    expect(!pathsModule.workspaceSpecDir().includes(path.join('website', '.spec')), 'Legacy workspace-local .spec path should not be returned').toBe(true);
  });

  test('specPath resolves inside the active workspace runtime directory', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    expect(pathsModule.specPath('orchestrator', 'state.md'), 'Workspace-aware .spec path').toBe(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'));
  });

  test('specPath falls back to root .spec when no workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace:
---`);
    expect(pathsModule.specPath('orchestrator', 'state.md'), 'Root fallback .spec path').toBe(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'));
  });

  test('rootSpecPath always stays rooted at the repo control plane', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    expect(pathsModule.rootSpecPath('orchestrator', 'state.md'), 'Root control-plane .spec path').toBe(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'));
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
    expect(pathsModule.activeWorkspace(), 'Root sentinel workspace value').toBe('website');
  });

  test('resolveRepoPathField resolves marker-root canonical paths under repo root', () => {
    expect(pathsModule.resolveRepoPathField('/.spec/workspaces/website/orchestrator/handoff.json'), 'Canonical .spec handoff path').toBe(path.join(pathsModule.repoRoot(), '.spec', 'workspaces', 'website', 'orchestrator', 'handoff.json'));
    expect(pathsModule.resolveRepoPathField('\\.spec\\workspaces\\website\\orchestrator\\handoff.json'), 'Backslash canonical .spec handoff path').toBe(path.join(pathsModule.repoRoot(), '.spec', 'workspaces', 'website', 'orchestrator', 'handoff.json'));
  });

  test('resolveRepoPathField resolves bare repo-relative paths under repo root', () => {
    expect(pathsModule.resolveRepoPathField('.claude/workflow/orchestrator.md'), 'Bare .claude path').toBe(path.join(pathsModule.repoRoot(), '.claude', 'workflow', 'orchestrator.md'));
    expect(pathsModule.resolveRepoPathField('.temp/test-content-quality'), 'Bare .temp path').toBe(path.join(pathsModule.repoRoot(), '.temp', 'test-content-quality'));
  });

  test('resolveRepoPathField preserves genuine absolute paths', () => {
    const repoAbsolute = path.join(pathsModule.repoRoot(), '.claude', 'workflow', 'orchestrator.md');
    const foreignAbsolute = path.resolve('/etc/passwd');
    const windowsDrive = 'C:\\Windows\\System32';
    const uncPath = '\\\\server\\share\\folder';
    const foreignRelative = path.relative(pathsModule.repoRoot(), foreignAbsolute);
    expect(pathsModule.resolveRepoPathField(repoAbsolute), 'Repo-root absolute path').toBe(path.resolve(repoAbsolute));
    expect(pathsModule.resolveRepoPathField('/etc/passwd'), 'Foreign POSIX absolute path').toBe(foreignAbsolute);
    expect(foreignRelative.startsWith('..') || path.isAbsolute(foreignRelative), 'Foreign POSIX path should not be re-rooted under repo').toBe(true);
    expect(pathsModule.resolveRepoPathField(windowsDrive), 'Windows drive path').toBe(path.resolve(windowsDrive));
    expect(pathsModule.resolveRepoPathField(uncPath), 'UNC path').toBe(path.resolve(uncPath));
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
      expect(pathsModule.resolveRepoPathField(value), `Validator parity for ${value}`).toBe(pathsModule.resolveInRepo(value.replace(/^\//, '')));
    }
  });

afterAll(() => {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
});

