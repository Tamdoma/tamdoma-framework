import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { readActiveSet } from '../../_shared/scripts/active-set';
import { galleryVariantFiles } from '../scripts/generate-gallery';
import { intendedHtmlFiles } from '../scripts/stage-publish-set';

const repo: string = process.cwd();

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function withFixture(run: (root: string) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'selection-publish-'));
  try {
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('round-1 publication inputs equal the declared set, including missing outputs and excluding stray HTML', (): void => {
  withFixture((root: string): void => {
    const variants: string = join(root, 'mockups');
    const state: string = join(root, 'absent-state.md');
    write(join(variants, '_variant-assignments.yaml'), 'variants:\n  - {id: variant-01, path: variant-01-a.html}\n  - {id: variant-02, path: variant-02-b.html}\n  - {id: variant-03, path: variant-03-c.html}\n');
    write(join(variants, 'variant-01-a.html'), '<html>one</html>');
    write(join(variants, 'variant-03-c.html'), '<html>three</html>');
    write(join(variants, 'variant-99-stray.html'), '<html>stray</html>');
    const expected: string[] = readActiveSet({ variantsDir: variants, statePath: state }).artifacts.map((artifact) => artifact.path);
    expect(galleryVariantFiles(variants, state)).toEqual(expected);
    expect(intendedHtmlFiles(variants, 1, state)).toEqual(expected);
    const generated: ReturnType<typeof spawnSync> = spawnSync('bun', [join(repo, '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts'), '--variants-dir', variants, '--title', 'Fixture', '--round', '1', '--state', state], { encoding: 'utf8' });
    expect(generated.status).toBe(0);
    const html: string = readFileSync(join(variants, 'index.html'), 'utf8');
    expect(html).toContain('variant-02-b.html');
    expect(html).not.toContain('variant-99-stray.html');
  });
});
