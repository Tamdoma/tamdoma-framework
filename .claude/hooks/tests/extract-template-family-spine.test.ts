/**
 * extract-template-family over the composition-spine recorded inputs.
 *
 * Real good case for the deterministic extractor (template-faq-headings):
 * the script runs on the fixture family's recorded writer copy
 * (family/content) plus the recorded stage-2 service composition, its
 * output is compared to the goldens committed under
 * fixtures/composition-spine/extract-script/, and the same output is fed to
 * the downstream consumer check verify-composition-coverage.js.
 */
import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT: string = resolve(import.meta.dir, '../../..');
const FIXTURES: string = join(import.meta.dir, 'fixtures/composition-spine');
const STAGE2_COMPOSITION: string = join(FIXTURES, 'recordings/stage-2/output/templates/service.json');
const EXPECTED_DIR: string = join(FIXTURES, 'extract-script');
const PAGES: string[] = ['drain-cleaning', 'plumbing'];

function runExtraction(root: string): SpawnSyncReturns<string> {
  const members: string = join(root, 'members.json');
  writeFileSync(members, JSON.stringify(PAGES));
  return spawnSync('bun', [
    join(ROOT, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts'),
    '--family', 'services',
    '--composition', STAGE2_COMPOSITION,
    '--members', members,
    '--writer-manifest', join(FIXTURES, 'family/content/manifest.yaml'),
    '--writer', join(FIXTURES, 'family/content'),
    '--out', join(root, 'project'),
  ], { cwd: ROOT, encoding: 'utf8' });
}

test('extracted data matches the recorded goldens and passes render coverage', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'extract-template-family-spine-'));
  try {
    const result: SpawnSyncReturns<string> = runExtraction(root);
    expect(result.status, (result.stderr ?? '') + (result.stdout ?? '')).toBe(0);
    const dataDir: string = join(root, 'project', 'src', 'data', 'services');
    for (const slug of PAGES) {
      const produced: string = readFileSync(join(dataDir, `${slug}.json`), 'utf8');
      const golden: string = readFileSync(join(EXPECTED_DIR, `${slug}.json`), 'utf8');
      expect(produced, `${slug}.json`).toBe(golden);
    }
    const mapsRoot: string = join(root, 'compositions');
    mkdirSync(join(mapsRoot, 'templates'), { recursive: true });
    cpSync(STAGE2_COMPOSITION, join(mapsRoot, 'templates', 'service.json'));
    const coverage: SpawnSyncReturns<string> = spawnSync('bun', [
      join(ROOT, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js'),
      '--project-path', join(root, 'project'),
      '--composition-maps-path', mapsRoot,
    ], { cwd: ROOT, encoding: 'utf8' });
    expect(coverage.status, (coverage.stderr ?? '') + (coverage.stdout ?? '')).toBe(0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
