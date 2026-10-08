import { afterEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { disallowedFiles } from '../kit/scripts/lib/disallowed-assets.mjs';

const scratchDirs: string[] = [];

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function variantsDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'disallowed-assets-'));
  scratchDirs.push(dir);
  return dir;
}

function writeVariantFile(root: string, rel: string): void {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, 'x');
}

test('reports unsupported extensions under assets while admitting the Lens copy', () => {
  const root = variantsDir();
  writeVariantFile(root, 'assets/font.otf');
  writeVariantFile(root, 'assets/fonts/nested/font.ttf');
  writeVariantFile(root, 'assets/deep/down/font.eot');
  writeVariantFile(root, 'assets/tool.exe');
  writeVariantFile(root, 'assets/captions.vtt');
  writeVariantFile(root, 'assets/hero.mp4');
  expect(disallowedFiles(root)).toEqual([
    'assets/deep/down/font.eot',
    'assets/font.otf',
    'assets/tool.exe',
  ]);
});

test('matches uppercase extensions and ignores allowed ones', () => {
  const root = variantsDir();
  writeVariantFile(root, 'assets/font.OTF');
  writeVariantFile(root, 'assets/font.woff2');
  writeVariantFile(root, 'assets/icon.svg');
  expect(disallowedFiles(root)).toEqual(['assets/font.OTF']);
});

test('ignores font files outside assets and a missing assets dir', () => {
  const root = variantsDir();
  writeVariantFile(root, 'font.otf');
  expect(disallowedFiles(root)).toEqual([]);
  const bare = variantsDir();
  expect(disallowedFiles(bare)).toEqual([]);
});
