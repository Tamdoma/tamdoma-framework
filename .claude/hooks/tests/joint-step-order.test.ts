import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

interface StepPage {
  sections: {
    steps: { steps: string[] };
  };
}

test('joint coverage cannot certify reversed steps from partial values', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'joint-step-order-'));
  const scripts: string = resolve(import.meta.dir, '../../skills/dev-build-astro/scripts');
  try {
    cpSync(join(scripts, '../test/check-extracted-entries/fail-reordered-steps'), root, { recursive: true });
    const file: string = join(root, 'data/page.json');
    const page: StepPage = JSON.parse(readFileSync(file, 'utf8')) as StepPage;
    writeFileSync(file, JSON.stringify({
      ...page,
      sections: {
        ...page.sections,
        steps: {
          ...page.sections.steps,
          steps: ['Pressure-test', 'the line', 'Replace the', 'failed section', 'Isolate the', 'water supply'],
        },
      },
    }));
    const result: SpawnSyncReturns<string> = spawnSync('bun', [
      join(scripts, 'check-extracted-entries.js'),
      '--data', file,
      '--writer', join(root, 'writer'),
      '--writer-manifest', join(root, 'writer-manifest.yaml'),
      '--composition', join(root, 'composition.json'),
      '--component-map', join(root, 'component-map.json'),
      '--manifest', join(root, 'manifest.yaml'),
      '--log', join(root, 'log.md'),
      '--asset-root', root,
      '--ia', join(root, 'ia.md'),
    ], { encoding: 'utf8' });
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('plumbing steps broken-relation');
    expect(result.stdout).toContain('EVIDENCE plumbing steps unbound-unit steps#ordered-step-1');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
