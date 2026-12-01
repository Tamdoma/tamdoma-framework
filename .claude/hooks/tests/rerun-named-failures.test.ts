import { expect, test } from 'bun:test';
import { execFileSync, spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('named rerun keeps both setup commands and filters only the final Bun test', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'named-rerun-'));
  try {
    writeFileSync(join(root, 'package.json'), JSON.stringify({ scripts: {
      'framework:verify': 'bun run test:fixture',
      'test:fixture': 'bun setup.ts first && bun setup.ts second && bun test ./fixture.test.ts',
    } }));
    writeFileSync(join(root, 'setup.ts'), "import { appendFileSync } from 'node:fs'; appendFileSync('steps', process.argv[2]);");
    writeFileSync(join(root, 'fixture.test.ts'), `
      import { describe, test } from 'bun:test';
      import { readFileSync, writeFileSync } from 'node:fs';
      describe('fixture suite', () => {
        test('target case', () => writeFileSync('ran', readFileSync('steps', 'utf8')));
        test('unrelated case', () => { throw new Error('test filter was not applied'); });
      });
    `);
    const names: string = join(root, 'names.txt');
    writeFileSync(names, 'fixture suite > target case\n');
    execFileSync('git', ['init', '-q'], { cwd: root });
    execFileSync('git', ['add', 'fixture.test.ts'], { cwd: root });

    const script: string = join(import.meta.dir, '../scripts/rerun-named-failures.ts');
    const result: SpawnSyncReturns<string> = spawnSync('bun', [script], {
      cwd: root, env: { ...process.env, AKROGON_RERUN_NAMES: names }, encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    expect(readFileSync(join(root, 'ran'), 'utf8')).toBe('firstsecond');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
