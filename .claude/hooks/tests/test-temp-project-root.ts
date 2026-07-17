#!/usr/bin/env bun

import * as fs from 'fs';
import { assertEqual, assertFalse, assertTrue } from './harness/asserts';
import { createTempProjectRoot } from './harness/temp-project-root';
import { finish, test } from './harness/test-harness';

type ProjectDirSnapshot =
  | { readonly kind: 'present'; readonly value: string }
  | { readonly kind: 'absent' };

function snapshotProjectDir(): ProjectDirSnapshot {
  return Object.prototype.hasOwnProperty.call(process.env, 'CLAUDE_PROJECT_DIR')
    ? { kind: 'present', value: process.env.CLAUDE_PROJECT_DIR! }
    : { kind: 'absent' };
}

function restoreProjectDir(snapshot: ProjectDirSnapshot): void {
  if (snapshot.kind === 'present') {
    process.env.CLAUDE_PROJECT_DIR = snapshot.value;
  } else {
    delete process.env.CLAUDE_PROJECT_DIR;
  }
}

test('cleanup restores an originally absent project root and is idempotent', () => {
  const outer = snapshotProjectDir();
  delete process.env.CLAUDE_PROJECT_DIR;
  const project = createTempProjectRoot('temp-project-root-absent-');

  try {
    assertEqual(process.env.CLAUDE_PROJECT_DIR, project.root, 'active temporary project root');
    assertTrue(fs.existsSync(project.root), 'temporary project root should exist');

    project.cleanup();
    project.cleanup();

    assertFalse(Object.prototype.hasOwnProperty.call(process.env, 'CLAUDE_PROJECT_DIR'), 'project root env should be absent');
    assertFalse(fs.existsSync(project.root), 'temporary project root should be removed');
  } finally {
    project.cleanup();
    restoreProjectDir(outer);
  }
});

test('cleanup restores an originally present project root', () => {
  const outer = snapshotProjectDir();
  process.env.CLAUDE_PROJECT_DIR = 'original-project-root';
  const project = createTempProjectRoot('temp-project-root-present-');

  try {
    assertEqual(process.env.CLAUDE_PROJECT_DIR, project.root, 'active temporary project root');

    project.cleanup();

    assertEqual(process.env.CLAUDE_PROJECT_DIR, 'original-project-root', 'original project root env');
    assertFalse(fs.existsSync(project.root), 'temporary project root should be removed');
  } finally {
    project.cleanup();
    restoreProjectDir(outer);
  }
});

finish();
