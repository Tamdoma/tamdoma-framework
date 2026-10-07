import { test, expect } from 'bun:test';
import { cpSync, mkdtempSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const repo: string = resolve(import.meta.dir, '../../..');
const fixtureRoot: string = join(repo, '.claude/skills/dev-build-astro/test/extract-template-family-fixtures');

for (const name of ['pass-template-shared-source-slices', 'fail-template-shared-source-unresolved', 'fail-template-shared-source-collision']) {
  test(`template coverage resolves shared writer slices: ${name}`, () => {
    const root: string = mkdtempSync(join(tmpdir(), 'template-shared-source-'));
    try {
      const project: string = join(root, 'project');
      const maps: string = join(root, 'maps');
      cpSync(join(fixtureRoot, 'pass-template-shared-source-slices/expected'), project, { recursive: true });
      mkdirSync(join(maps, 'templates'), { recursive: true });
      copyFileSync(join(fixtureRoot, name, 'compositions/service.json'), join(maps, 'templates/service.json'));
      const result = spawnSync('node', [join(repo, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js'), '--project-path', project, '--composition-maps-path', maps], { encoding: 'utf8' });
      if (name.startsWith('pass')) {
        expect(result.status, result.stdout + result.stderr).toBe(0);
      } else {
        expect(result.status).not.toBe(0);
        expect(result.stdout + result.stderr).toContain('N1_SOURCE_UNRESOLVED');
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
