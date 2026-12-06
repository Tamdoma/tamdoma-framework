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

test('a test title in the conversion area resolves to the script holding its file, serial or light, never the chain', () => {
  // verify-area-lanes criterion 4: the real manifest's lane bodies copied
  // verbatim into a fixture repo must resolve a title in a serial-listed
  // file to test:emdash-conversion:serial filtered with -t, and a title in
  // a light file to test:emdash-conversion filtered with -t — the script
  // its file runs in, never the heavy chain member.
  const realManifest = JSON.parse(readFileSync(join(import.meta.dir, '../../../package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };
  const lightBody: string | undefined = realManifest.scripts['test:emdash-conversion'];
  const serialBody: string | undefined = realManifest.scripts['test:emdash-conversion:serial'];
  expect(typeof lightBody, 'test:emdash-conversion exists in the real manifest').toBe('string');
  expect(typeof serialBody, 'test:emdash-conversion:serial exists in the real manifest').toBe('string');
  const root: string = mkdtempSync(join(tmpdir(), 'rerun-conversion-'));
  try {
    writeFileSync(join(root, 'package.json'), JSON.stringify({ scripts: {
      'framework:verify': 'bun run framework:verify:core',
      'framework:verify:core': 'bun run --parallel --no-exit-on-error framework:core-heavy test:emdash-conversion',
      'framework:core-heavy': 'bun run --sequential --no-exit-on-error test:emdash-conversion:serial test:satellite-network:serial',
      'test:emdash-conversion': lightBody as string,
      'test:emdash-conversion:serial': serialBody as string,
      'test:satellite-network:serial': 'bun test --parallel=1 ./missing.test.ts',
    } }));
    const dir = '.claude/skills/dev-build-emdash/test';
    // Every literal file path the real serial body names exists in the
    // fixture as an empty test file, so the rerun's real invocation runs.
    const serialFiles = (serialBody as string).split(/\s+/)
      .filter((token) => token.endsWith('.test.ts') || token.endsWith('.spec.ts'))
      .map((token) => token.replace(/^\.\//, ''));
    expect(serialFiles.length, 'serial body names literal test file paths').toBeGreaterThan(0);
    execFileSync('git', ['init', '-q'], { cwd: root });
    for (const file of serialFiles) {
      mkdirSync(join(root, file, '..'), { recursive: true });
      writeFileSync(join(root, file), "import { test } from 'bun:test'; test('serial probe case', () => {});\n");
      execFileSync('git', ['add', file], { cwd: root });
    }
    mkdirSync(join(root, dir), { recursive: true });
    writeFileSync(join(root, dir, 'probe.test.ts'), `
      import { test } from 'bun:test';
      test('conversion probe case', () => {});
    `);
    execFileSync('git', ['add', `${dir}/probe.test.ts`], { cwd: root });

    const names: string = join(root, 'names.txt');
    writeFileSync(names, 'conversion probe case\nserial probe case\n');
    const script: string = join(import.meta.dir, '../scripts/rerun-named-failures.ts');
    const result: SpawnSyncReturns<string> = spawnSync('bun', [script], {
      cwd: root, env: { ...process.env, AKROGON_RERUN_NAMES: names }, encoding: 'utf8',
    });
    expect(result.stdout, 'rerun selects the serial script for a serial file title')
      .toContain('rerun: bun run test:emdash-conversion:serial -t ');
    expect(result.stdout, 'rerun selects the light root for a light file title')
      .toContain('rerun: bun run test:emdash-conversion -t ');
    expect(result.stdout, 'the chain itself never reruns a test title')
      .not.toContain('rerun: bun run framework:core-heavy');
    expect(result.stderr, result.stdout).not.toContain('no framework:verify bun test script');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
