import { expect, test } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { backupFile, restoreFile } from './harness/state-fixtures';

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

    expect(fs.readFileSync(source).equals(original), 'restored bytes should match original bytes').toBe(true);
    expect(fs.existsSync(backup), 'backup should be removed after restore').toBe(false);
  });
});

test('removes a source created after an absent-original backup', () => {
  withFixture((source, backup) => {
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'fixture');

    restoreFile(handle);

    expect(fs.existsSync(source), 'fixture-created source should be removed').toBe(false);
    expect(fs.existsSync(backup), 'absent-original backup should not create an artifact').toBe(false);
  });
});

test('distinguishes an absent source from a zero-byte source', () => {
  withFixture((source, backup) => {
    fs.writeFileSync(source, Buffer.alloc(0));
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'mutated');

    restoreFile(handle);

    expect(fs.existsSync(source), 'zero-byte original should remain present').toBe(true);
    expect(fs.statSync(source).size, 'zero-byte original size').toBe(0);
  });
});

test('repeated restore is a no-op for a present original', () => {
  withFixture((source, backup) => {
    fs.writeFileSync(source, 'original');
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'mutated');

    restoreFile(handle);
    restoreFile(handle);

    expect(fs.readFileSync(source, 'utf8'), 'second restore should preserve restored source').toBe('original');
  });
});

test('repeated restore is a no-op for an absent original', () => {
  withFixture((source, backup) => {
    const handle = backupFile(source, backup);
    fs.writeFileSync(source, 'fixture');

    restoreFile(handle);
    fs.writeFileSync(source, 'created-after-completion');
    restoreFile(handle);

    expect(
      fs.readFileSync(source, 'utf8'),
      'completed handle should not inspect or remove the source'
    ).toBe('created-after-completion');
  });
});

test('missing recorded-present backup is a path-rich hard error', () => {
  withFixture((source, backup) => {
    fs.writeFileSync(source, 'original');
    const handle = backupFile(source, backup);
    fs.unlinkSync(backup);

    const error = captureError(() => restoreFile(handle));

    expect(error.message, 'missing-backup error should name source').toContain(source);
    expect(error.message, 'missing-backup error should name backup').toContain(backup);
    expect(fs.readFileSync(source, 'utf8'), 'failed restore should leave source untouched').toBe('original');
  });
});

test('pre-existing backup artifact is a path-rich hard error', () => {
  withFixture((source, backup) => {
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.writeFileSync(backup, 'stale');

    const error = captureError(() => backupFile(source, backup));

    expect(error.message, 'pre-existing-backup error should name source').toContain(source);
    expect(error.message, 'pre-existing-backup error should name backup').toContain(backup);
    expect(fs.readFileSync(backup, 'utf8'), 'pre-existing backup should not be overwritten').toBe('stale');
  });
});

test('dangling backup symlink is rejected and preserved', () => {
  withFixture((source, backup) => {
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.symlinkSync(path.join(path.dirname(backup), 'missing-target'), backup, 'file');

    const error = captureError(() => backupFile(source, backup));

    expect(error.message, 'dangling-backup error should name source').toContain(source);
    expect(error.message, 'dangling-backup error should name backup').toContain(backup);
    expect(fs.lstatSync(backup).isSymbolicLink(), 'dangling backup symlink should be preserved').toBe(true);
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

    expect(fs.readFileSync(source, 'utf8'), 'two cleanup triggers should preserve original').toBe('original');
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

    expect(fs.existsSync(source), 'two cleanup triggers should keep absent original absent').toBe(false);
  });
});
