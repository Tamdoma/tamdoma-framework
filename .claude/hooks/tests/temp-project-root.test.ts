import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { activeWorkspace } from '../infrastructure/paths';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

const TEST_SPEC_ROOT_ENV = 'TAMDOMA_TEST_SPEC_ROOT';
const OWNED_VARIABLES = ['CLAUDE_PROJECT_DIR', TEST_SPEC_ROOT_ENV] as const;

type VariableSnapshot =
  | { readonly kind: 'present'; readonly value: string }
  | { readonly kind: 'absent' };

type EnvironmentSnapshot = Record<(typeof OWNED_VARIABLES)[number], VariableSnapshot>;

function snapshotVariable(name: string): VariableSnapshot {
  return Object.prototype.hasOwnProperty.call(process.env, name)
    ? { kind: 'present', value: process.env[name]! }
    : { kind: 'absent' };
}

function snapshotEnvironment(): EnvironmentSnapshot {
  return {
    CLAUDE_PROJECT_DIR: snapshotVariable('CLAUDE_PROJECT_DIR'),
    TAMDOMA_TEST_SPEC_ROOT: snapshotVariable(TEST_SPEC_ROOT_ENV)
  };
}

function restoreEnvironment(snapshot: EnvironmentSnapshot): void {
  for (const name of OWNED_VARIABLES) {
    const saved = snapshot[name];
    if (saved.kind === 'present') {
      process.env[name] = saved.value;
    } else {
      delete process.env[name];
    }
  }
}

test('cleanup restores an originally absent project root and is idempotent', () => {
  const outer = snapshotEnvironment();
  delete process.env.CLAUDE_PROJECT_DIR;
  delete process.env[TEST_SPEC_ROOT_ENV];
  const project = createTempProjectRoot('temp-project-root-absent-');

  try {
    expect(process.env.CLAUDE_PROJECT_DIR!, 'active temporary project root').toBe(project.root);
    expect(process.env[TEST_SPEC_ROOT_ENV]!, 'active temporary spec root').toBe(path.join(project.root, '.spec'));
    expect(fs.existsSync(project.root), 'temporary project root should exist').toBe(true);

    project.cleanup();
    project.cleanup();

    expect(Object.prototype.hasOwnProperty.call(process.env, 'CLAUDE_PROJECT_DIR'), 'project root env should be absent').toBe(false);
    expect(Object.prototype.hasOwnProperty.call(process.env, TEST_SPEC_ROOT_ENV), 'spec root env should be absent').toBe(false);
    expect(fs.existsSync(project.root), 'temporary project root should be removed').toBe(false);
  } finally {
    project.cleanup();
    restoreEnvironment(outer);
  }
});

test('cleanup restores an originally present project root', () => {
  const outer = snapshotEnvironment();
  process.env.CLAUDE_PROJECT_DIR = 'original-project-root';
  process.env[TEST_SPEC_ROOT_ENV] = 'original-spec-root';
  const project = createTempProjectRoot('temp-project-root-present-');

  try {
    expect(process.env.CLAUDE_PROJECT_DIR!, 'active temporary project root').toBe(project.root);
    expect(process.env[TEST_SPEC_ROOT_ENV]!, 'active temporary spec root').toBe(path.join(project.root, '.spec'));

    project.cleanup();

    expect(process.env.CLAUDE_PROJECT_DIR!, 'original project root env').toBe('original-project-root');
    expect(process.env[TEST_SPEC_ROOT_ENV]!, 'original spec root env').toBe('original-spec-root');
    expect(fs.existsSync(project.root), 'temporary project root should be removed').toBe(false);
  } finally {
    project.cleanup();
    restoreEnvironment(outer);
  }
});

// Per-case baseline: the env every case starts from, captured after the preload.
const fileBaseline: EnvironmentSnapshot = snapshotEnvironment();

const writeWorkspaceSelection = (project: TempProjectRoot, workspace: string): void => {
  const orchestratorDir = path.join(project.root, '.spec', 'orchestrator');
  fs.mkdirSync(orchestratorDir, { recursive: true });
  fs.writeFileSync(path.join(orchestratorDir, 'state.md'), `---\nworkspace: ${workspace}\n---\n`);
};

let thrownRoot = '';

test.failing('a case that throws after binding a root leaves env changed', () => {
  thrownRoot = createTempProjectRoot('temp-project-root-thrown-').root;
  throw new Error('setup failed after binding a root');
});

test('the case after a throw starts from the per-case baseline', () => {
  expect(snapshotEnvironment(), 'env after a thrown case').toEqual(fileBaseline);
  fs.rmSync(thrownRoot, { recursive: true, force: true });
});

let leakedRoot: TempProjectRoot | null = null;

test('a case that never calls cleanup leaves its root bound with a fresh workspace selection', () => {
  expect(activeWorkspace(), 'baseline workspace selection').toBeNull();
  leakedRoot = createTempProjectRoot('temp-project-root-leaked-');
  writeWorkspaceSelection(leakedRoot, 'leaked-workspace');
  expect(activeWorkspace(), 'workspace selection after binding a root').toBe('leaked-workspace');
});

test('the case after a missing cleanup starts from the baseline and a late cleanup leaves its root alone', () => {
  expect(snapshotEnvironment(), 'env after a missing cleanup').toEqual(fileBaseline);
  expect(activeWorkspace(), 'workspace selection after a missing cleanup').toBeNull();

  const current = createTempProjectRoot('temp-project-root-current-');
  try {
    writeWorkspaceSelection(current, 'current-workspace');
    expect(activeWorkspace(), 'workspace selection inside the current root').toBe('current-workspace');

    leakedRoot!.cleanup();

    expect(process.env.CLAUDE_PROJECT_DIR!, 'project root env after a late cleanup').toBe(current.root);
    expect(process.env[TEST_SPEC_ROOT_ENV]!, 'spec root env after a late cleanup').toBe(path.join(current.root, '.spec'));
    expect(fs.existsSync(leakedRoot!.root), 'late cleanup removes its own folder').toBe(false);
    expect(fs.existsSync(current.root), 'late cleanup keeps the current root').toBe(true);

    current.cleanup();

    expect(snapshotEnvironment(), 'env after the current root cleans up').toEqual(fileBaseline);
    expect(activeWorkspace(), 'workspace selection after the current root cleans up').toBeNull();
  } finally {
    current.cleanup();
  }
});

describe('a scope root bound before its cases (file-scope shape)', () => {
  let scopeRoot: TempProjectRoot | null = null;

  beforeAll(() => {
    scopeRoot = createTempProjectRoot('temp-project-root-scope-');
  });

  afterAll(() => {
    scopeRoot!.cleanup();
  });

  test('a per-case root inside the scope root restores the scope root', () => {
    expect(process.env.CLAUDE_PROJECT_DIR!, 'case starts inside the scope root').toBe(scopeRoot!.root);
    const inner = createTempProjectRoot('temp-project-root-inner-');
    inner.cleanup();
    expect(process.env.CLAUDE_PROJECT_DIR!, 'project root env after the inner cleanup').toBe(scopeRoot!.root);
    expect(process.env[TEST_SPEC_ROOT_ENV]!, 'spec root env after the inner cleanup').toBe(path.join(scopeRoot!.root, '.spec'));
  });

  test('the next case in the scope still starts inside the scope root', () => {
    expect(process.env.CLAUDE_PROJECT_DIR!, 'project root env in the next scoped case').toBe(scopeRoot!.root);
  });
});

test('after the scope root cleans up, env is back to the file baseline', () => {
  expect(snapshotEnvironment(), 'env after the scope root cleanup').toEqual(fileBaseline);
});

test('a plain bun --preload process loads the preload and removes its spec root on exit', () => {
  const preload = path.join(import.meta.dir, 'harness', 'spec-sandbox-preload.ts');
  const code = `const root = process.env.${TEST_SPEC_ROOT_ENV}; console.log(JSON.stringify({ root, exists: require('fs').existsSync(root) }));`;
  const child = spawnSync(process.execPath, ['--preload', preload, '-e', code], { encoding: 'utf8' });

  expect(child.status, `plain preload process exit\n${child.stderr}`).toBe(0);
  const reported = JSON.parse(child.stdout.trim()) as { root: string; exists: boolean };
  expect(reported.exists, 'spec root exists while the process runs').toBe(true);
  expect(fs.existsSync(reported.root), 'spec root removed on exit').toBe(false);
});
