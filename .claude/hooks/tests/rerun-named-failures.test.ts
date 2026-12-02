import { expect, test } from 'bun:test';
import { execFileSync, spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

test('a test title from the conversion directory resolves to the real test:emdash-conversion script', () => {
  // emdash-directory-lane criterion 3: the real manifest's directory script
  // body copied verbatim into a fixture repo must resolve a title defined in
  // a file under the conversion test directory, selecting
  // test:emdash-conversion filtered with -t (the bunTestScript path).
  const realManifest = JSON.parse(readFileSync(join(import.meta.dir, '../../../package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };
  const conversionBody: string | undefined = realManifest.scripts['test:emdash-conversion'];
  expect(typeof conversionBody, 'test:emdash-conversion exists in the real manifest').toBe('string');
  const root: string = mkdtempSync(join(tmpdir(), 'rerun-conversion-'));
  try {
    writeFileSync(join(root, 'package.json'), JSON.stringify({ scripts: {
      'framework:verify': 'bun run framework:verify:core',
      'framework:verify:core': 'bun run --parallel --no-exit-on-error test:emdash-conversion',
      'test:emdash-conversion': conversionBody as string,
    } }));
    const dir = '.claude/skills/dev-build-emdash/test';
    mkdirSync(join(root, dir), { recursive: true });
    writeFileSync(join(root, dir, 'probe.test.ts'), `
      import { test } from 'bun:test';
      test('conversion probe case', () => {});
    `);
    const names: string = join(root, 'names.txt');
    writeFileSync(names, 'conversion probe case\n');
    execFileSync('git', ['init', '-q'], { cwd: root });
    execFileSync('git', ['add', `${dir}/probe.test.ts`], { cwd: root });

    const script: string = join(import.meta.dir, '../scripts/rerun-named-failures.ts');
    const result: SpawnSyncReturns<string> = spawnSync('bun', [script], {
      cwd: root, env: { ...process.env, AKROGON_RERUN_NAMES: names }, encoding: 'utf8',
    });
    expect(result.stdout, 'rerun selects the directory script with -t')
      .toContain('rerun: bun run test:emdash-conversion -t ');
    expect(result.stderr, result.stdout).not.toContain('no framework:verify bun test script');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
