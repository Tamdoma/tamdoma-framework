import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT: string = resolve(import.meta.dir, '../../..');
const FAMILY: string = join(import.meta.dir, 'fixtures/composition-spine');
const STAGE6: string = join(FAMILY, 'recordings/stage-6');
const COMPOSITION: string = join(FAMILY, 'recordings/stage-2/output/templates/service.json');

interface RecordedPage {
  'service-body': {
    blocks: { heading: string; content: string }[];
  };
}

function checkEntries(data: string, composition: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [
    join(ROOT, '.claude/skills/dev-build-astro/scripts/check-extracted-entries.js'),
    '--data', data,
    '--writer', join(FAMILY, 'family/content'),
    '--writer-manifest', join(FAMILY, 'family/content/manifest.yaml'),
    '--composition', composition,
    '--component-map', join(FAMILY, 'family/component-library/_component-map.json'),
    '--manifest', join(STAGE6, 'inputs/manifest.json'),
    '--log', join(STAGE6, 'output/log.md'),
    '--asset-root', join(FAMILY, 'family'),
    '--ia', join(FAMILY, 'family/ia/architecture.md'),
  ], { cwd: ROOT, encoding: 'utf8' });
}

test('source-backed blocks must fit the actual array Props', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'extracted-props-'));
  try {
    cpSync(join(STAGE6, 'output/page-data/services'), root, { recursive: true });
    const file: string = join(root, 'plumbing.json');
    const page: RecordedPage = JSON.parse(readFileSync(file, 'utf8')) as RecordedPage;
    writeFileSync(file, JSON.stringify({
      ...page,
      'service-body': {
        ...page['service-body'],
        blocks: Object.fromEntries(page['service-body'].blocks.map((block, index) => [index, block])),
      },
    }));
    const result: SpawnSyncReturns<string> = checkEntries(root, COMPOSITION);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('plumbing service-body props-misfit blocks');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a source paragraph cannot be certified by a truncated substring', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'extracted-truncation-'));
  try {
    cpSync(join(STAGE6, 'output/page-data/services'), root, { recursive: true });
    const file: string = join(root, 'plumbing.json');
    const page: RecordedPage = JSON.parse(readFileSync(file, 'utf8')) as RecordedPage;
    writeFileSync(file, JSON.stringify({
      ...page,
      'service-body': {
        ...page['service-body'],
        blocks: page['service-body'].blocks.map((block, index) =>
          index === 0 ? { ...block, content: 'Spine Plumbing' } : block),
      },
    }));
    const result: SpawnSyncReturns<string> = checkEntries(root, COMPOSITION);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('plumbing service-body unbound-unit');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
