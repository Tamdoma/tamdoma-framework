import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { copyFixture, freePort } from './index';
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(new URL(import.meta.url)));

async function walkFiles(root: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (dir: string): Promise<void> => {
    const entries = await readdir(dir, {withFileTypes: true});
    for (const entry of entries) {
      const full: string = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        out.push(path.relative(root, full));
      }
    }
  };
  await walk(root);
  return out.sort();
}

test('copyFixture builds the identical file tree', async () => {
  const source: string = path.join(HERE, '..', 'fixture');
  const dest: string = await copyFixture('fixture', tmpdir());
  const sourceFiles: string[] = await walkFiles(source);
  const destFiles: string[] = await walkFiles(dest);
  expect(destFiles).toEqual(sourceFiles);
  expect(sourceFiles.length).toBeGreaterThan(10);
  for (const rel of sourceFiles) {
    const a = await readFile(path.join(source, rel));
    const b = await readFile(path.join(dest, rel));
    expect(b.equals(a)).toBe(true);
  }
  const st = await stat(dest);
  expect(st.isDirectory()).toBe(true);
});

test('copyFixture refuses a scratch root inside a git repo', async () => {
  const parent: string = await mkdtemp(path.join(tmpdir(), 'copy-fixture-guard-'));
  try {
    await mkdir(path.join(parent, '.git'));
    await expect(copyFixture('fixture', parent)).rejects.toThrow('inside git repo');
  } finally {
    await rm(parent, {recursive: true, force: true});
  }
});

test('freePort returns a usable port number', async () => {
  const port: number = await freePort();
  expect(Number.isInteger(port)).toBe(true);
  expect(port).toBeGreaterThan(0);
  expect(port).toBeLessThanOrEqual(65535);
});
