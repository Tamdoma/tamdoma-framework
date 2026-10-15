/**
 * scratch-repo-lifetime test (scratch-lifetime leaf, criterion 2)
 *
 * A createScratchRepo call that fails after mkdtempSync must not leave its
 * root behind. The failure is forced at the real boundary: PATH points at an
 * empty bin dir so execFileSync('git') throws ENOENT after the root exists
 * (design: "a failing git init through a missing binary on PATH"). TMPDIR is
 * pointed at an observed dir so the leaked root, if any, lands inside it.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { expect, test } from 'bun:test';
import { createScratchRepo } from './harness/scratch-repo';

test('createScratchRepo removes its root when git init cannot run', () => {
  const observed = fs.mkdtempSync(path.join(os.tmpdir(), 'scratch-repo-life-obs-'));
  const emptyBin = fs.mkdtempSync(path.join(os.tmpdir(), 'scratch-repo-life-bin-'));
  const savedTmpdir = process.env.TMPDIR;
  const savedPath = process.env.PATH;
  process.env.TMPDIR = observed;
  process.env.PATH = emptyBin;
  try {
    expect(() => createScratchRepo('scratch-repo-life-')).toThrow();
    expect(fs.readdirSync(observed)).toEqual([]);
  } finally {
    if (savedTmpdir === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = savedTmpdir;
    process.env.PATH = savedPath ?? '';
    fs.rmSync(observed, { recursive: true, force: true });
    fs.rmSync(emptyBin, { recursive: true, force: true });
  }
});
