import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'bun:test';

type ReplayCase = { name: string; searchPath: string | undefined; exit: number };

const cases: ReplayCase[] = [
  { name: 'successful', searchPath: process.env.PATH, exit: 0 },
  { name: 'failed', searchPath: '', exit: 1 },
];

test.each(cases)('recorded fixture replay removes temporary files after $name runs', ({ searchPath, exit }: ReplayCase): void => {
  const root: string = mkdtempSync(join(tmpdir(), 'content-batch-cleanup-'));
  try {
    const result: SpawnSyncReturns<string> = spawnSync(process.execPath, [
      'test',
      join(import.meta.dir, 'content-batch-schemas.test.ts'),
      '-t',
      'byte-identically',
    ], {
      cwd: join(import.meta.dir, '..', '..', '..', '..'),
      env: { ...process.env, TMPDIR: root, PATH: searchPath === '' ? root : searchPath },
      encoding: 'utf8',
    });
    expect(result.status, result.stdout + result.stderr).toBe(exit);
    expect(readdirSync(root)).toEqual([]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
