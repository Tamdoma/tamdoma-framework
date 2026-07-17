#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { assertEqual, assertFalse, assertTrue } from './harness/asserts';
import { createTempProjectRoot } from './harness/temp-project-root';
import { finish, test } from './harness/test-harness';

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
    assertEqual(process.env.CLAUDE_PROJECT_DIR, project.root, 'active temporary project root');
    assertEqual(process.env[TEST_SPEC_ROOT_ENV], path.join(project.root, '.spec'), 'active temporary spec root');
    assertTrue(fs.existsSync(project.root), 'temporary project root should exist');

    project.cleanup();
    project.cleanup();

    assertFalse(Object.prototype.hasOwnProperty.call(process.env, 'CLAUDE_PROJECT_DIR'), 'project root env should be absent');
    assertFalse(Object.prototype.hasOwnProperty.call(process.env, TEST_SPEC_ROOT_ENV), 'spec root env should be absent');
    assertFalse(fs.existsSync(project.root), 'temporary project root should be removed');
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
    assertEqual(process.env.CLAUDE_PROJECT_DIR, project.root, 'active temporary project root');
    assertEqual(process.env[TEST_SPEC_ROOT_ENV], path.join(project.root, '.spec'), 'active temporary spec root');

    project.cleanup();

    assertEqual(process.env.CLAUDE_PROJECT_DIR, 'original-project-root', 'original project root env');
    assertEqual(process.env[TEST_SPEC_ROOT_ENV], 'original-spec-root', 'original spec root env');
    assertFalse(fs.existsSync(project.root), 'temporary project root should be removed');
  } finally {
    project.cleanup();
    restoreEnvironment(outer);
  }
});

finish();
