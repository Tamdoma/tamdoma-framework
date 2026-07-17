#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { assertContains, assertEqual, assertFalse, assertTrue } from './harness/asserts';
import { backupFile, restoreFile } from './harness/state-fixtures';
import { finish, test } from './harness/test-harness';

function withFixture(run: (source: string, backup: string) => void): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'state-fixtures-'));
  try {
    run(path.join(root, 'state.md'), path.join(root, 'backup', 'state.md'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function captureError(run: () => void): Error {
  try {
    run();
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected operation to throw');
}

test('restores present source byte-exactly and removes the backup', () => {
  withFixture((source, backup) => {
    const original = Buffer.from([0x00, 0xff, 0x80, 0x41, 0x0a]);
    fs.writeFileSync(source, original);
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, Buffer.from('mutated'));

    restoreFile(handle);

    assertTrue(fs.readFileSync(source).equals(original), 'restored bytes should match original bytes');
    assertFalse(fs.existsSync(backup), 'backup should be removed after restore');
  });
});

test('removes a source created after an absent-original backup', () => {
  withFixture((source, backup) => {
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'fixture');

    restoreFile(handle);

    assertFalse(fs.existsSync(source), 'fixture-created source should be removed');
    assertFalse(fs.existsSync(backup), 'absent-original backup should not create an artifact');
  });
});

test('distinguishes an absent source from a zero-byte source', () => {
  withFixture((source, backup) => {
    fs.writeFileSync(source, Buffer.alloc(0));
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'mutated');

    restoreFile(handle);

    assertTrue(fs.existsSync(source), 'zero-byte original should remain present');
    assertEqual(fs.statSync(source).size, 0, 'zero-byte original size');
  });
});

test('repeated restore is a no-op for a present original', () => {
  withFixture((source, backup) => {
    fs.writeFileSync(source, 'original');
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'mutated');

    restoreFile(handle);
    restoreFile(handle);

    assertEqual(fs.readFileSync(source, 'utf8'), 'original', 'second restore should preserve restored source');
  });
});

test('repeated restore is a no-op for an absent original', () => {
  withFixture((source, backup) => {
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'fixture');

    restoreFile(handle);
    fs.writeFileSync(source, 'created-after-completion');
    restoreFile(handle);

    assertEqual(
      fs.readFileSync(source, 'utf8'),
      'created-after-completion',
      'completed handle should not inspect or remove the source'
    );
  });
});

test('missing recorded-present backup is a path-rich hard error', () => {
  withFixture((source, backup) => {
    fs.writeFileSync(source, 'original');
    const handle = backupFile(source, backup);
    fs.unlinkSync(backup);

    const error = captureError(() => restoreFile(handle));

    assertContains(error.message, source, 'missing-backup error should name source');
    assertContains(error.message, backup, 'missing-backup error should name backup');
    assertEqual(fs.readFileSync(source, 'utf8'), 'original', 'failed restore should leave source untouched');
  });
});

test('pre-existing backup artifact is a path-rich hard error', () => {
  withFixture((source, backup) => {
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.writeFileSync(backup, 'stale');

    const error = captureError(() => backupFile(source, backup));

    assertContains(error.message, source, 'pre-existing-backup error should name source');
    assertContains(error.message, backup, 'pre-existing-backup error should name backup');
    assertEqual(fs.readFileSync(backup, 'utf8'), 'stale', 'pre-existing backup should not be overwritten');
  });
});

test('dangling backup symlink is rejected and preserved', () => {
  withFixture((source, backup) => {
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.symlinkSync(path.join(path.dirname(backup), 'missing-target'), backup, 'file');

    const error = captureError(() => backupFile(source, backup));

    assertContains(error.message, source, 'dangling-backup error should name source');
    assertContains(error.message, backup, 'dangling-backup error should name backup');
    assertTrue(fs.lstatSync(backup).isSymbolicLink(), 'dangling backup symlink should be preserved');
  });
});

test('historical finally and exit-handler sequence is safe for a present original', () => {
  withFixture((source, backup) => {
    fs.writeFileSync(source, 'original');
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'mutated');
    const finallyCleanup = (): void => restoreFile(handle);
    const exitCleanup = (): void => restoreFile(handle);

    finallyCleanup();
    exitCleanup();

    assertEqual(fs.readFileSync(source, 'utf8'), 'original', 'two cleanup triggers should preserve original');
  });
});

test('historical finally and exit-handler sequence is safe for an absent original', () => {
  withFixture((source, backup) => {
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'fixture');
    const finallyCleanup = (): void => restoreFile(handle);
    const exitCleanup = (): void => restoreFile(handle);

    finallyCleanup();
    exitCleanup();

    assertFalse(fs.existsSync(source), 'two cleanup triggers should keep absent original absent');
  });
});

finish();
