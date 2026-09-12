import { expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';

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
