import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from "node:url";

const verifier: string = fileURLToPath(new URL('../../../dev-build-astro/scripts/verify-script-execution.js', import.meta.url));
const wrapper: string = fileURLToPath(new URL('../../scripts/gate-script-execution.ts', import.meta.url));

test('script execution validates folders before no-analytics and live modes', () => {
  const project: string = mkdtempSync(join(tmpdir(), 'script-dist-binding-'));
  try {
    const empty: string = join(project, 'empty');
    const file: string = join(project, 'file');
    mkdirSync(empty);
    writeFileSync(file, 'plain file');
    const cases: Array<[string[], string]> = [
      [['--dist-root', join(project, 'gone')], 'DIST_ROOT_NOT_FOUND'],
      [['--dist-root', empty], 'DIST_ROOT_EMPTY'],
      [['--dist-root', file], 'DIST_ROOT_NOT_DIRECTORY'],
      [['--dist-root', project], 'DIST_ROOT_FOREIGN_BUILD'],
    ];
    for (const script of [verifier, wrapper]) {
      for (const [args, code] of cases) {
        const result = spawnSync(process.execPath, [script, project, ...args], { encoding: 'utf8', timeout: 3000 });
        expect(result.status).toBe(1);
        expect(result.stderr).toContain(code);
      }
    }
    for (const [args, code] of [
      [[], 'DIST_ROOT_MISSING'],
      [['--dist-dir', 'dist'], 'DIST_ROOT_LEGACY_FLAG'],
      [['--dist-root', join(project, 'gone')], 'DIST_ROOT_NOT_FOUND'],
    ] as Array<[string[], string]>) {
      const result = spawnSync(process.execPath, [verifier, project, ...args, '--base-url', 'http://127.0.0.1:1'], { encoding: 'utf8' });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(code);
    }
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
