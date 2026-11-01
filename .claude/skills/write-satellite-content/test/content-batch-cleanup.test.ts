import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'bun:test';
import { runReplay } from './content-batch-replay';

type ReplayCase = { name: string; bunBin: string; throws: boolean };

const cases: ReplayCase[] = [
  { name: 'successful', bunBin: 'bun', throws: false },
  // A nonexistent binary makes the spawned assemble run fail mid-replay; the
  // replay root must still be removed.
  { name: 'failed', bunBin: '/nonexistent/replay-bun', throws: true },
];

test.each(cases)('recorded fixture replay removes temporary files after $name runs', ({ bunBin, throws }: ReplayCase): void => {
  const root: string = mkdtempSync(join(tmpdir(), 'content-batch-cleanup-'));
  try {
    if (throws) {
      expect(() => runReplay(root, bunBin)).toThrow(/assemble failed/);
    } else {
      runReplay(root, bunBin);
    }
    expect(readdirSync(root)).toEqual([]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
