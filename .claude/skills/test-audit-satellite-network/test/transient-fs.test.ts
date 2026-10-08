import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readdirTolerant, readFileTolerant, walkFiles } from './transient-fs';

function scratch(): string {
  return mkdtempSync(join(tmpdir(), 'transient-fs-'));
}

test('walkFiles skips dangling symlinks and lists real files', () => {
  const dir = scratch();
  try {
    writeFileSync(join(dir, 'real.ts'), 'partner_business review_or_comparison info_or_blog local_qa\n');
    symlinkSync(join(dir, 'deleted-mid-scan.ts'), join(dir, 'dangling.ts'));
    expect(walkFiles(dir)).toEqual([join(dir, 'real.ts')]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('walkFiles treats a deleted root as empty', () => {
  const dir = scratch();
  rmSync(dir, { recursive: true, force: true });
  expect(walkFiles(dir)).toEqual([]);
});

test('readFileTolerant returns content, null when deleted', () => {
  const dir = scratch();
  try {
    const kept = join(dir, 'kept.txt');
    writeFileSync(kept, 'hello');
    expect(readFileTolerant(kept)).toBe('hello');
    expect(readFileTolerant(join(dir, 'gone.ts'))).toBeNull();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('readdirTolerant returns entries, empty when deleted', () => {
  const dir = scratch();
  try {
    writeFileSync(join(dir, 'a.txt'), 'a');
    expect(readdirTolerant(dir)).toEqual(['a.txt']);
    rmSync(dir, { recursive: true, force: true });
    expect(readdirTolerant(dir)).toEqual([]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
