import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { copyFixture } from './index';

test('copyFixture refuses a scratch root inside a git repo', async () => {
  const parent: string = await mkdtemp(path.join(tmpdir(), 'copy-fixture-guard-'));
  try {
    await mkdir(path.join(parent, '.git'));
    await expect(copyFixture('fixture', parent)).rejects.toThrow('inside git repo');
  } finally {
    await rm(parent, {recursive: true, force: true});
  }
});
