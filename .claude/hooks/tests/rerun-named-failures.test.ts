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

test('a test title resolves to the lane script holding its file; a suite setup failure reruns only the owning file, lane flags intact (#1015)', () => {
  const realManifest = JSON.parse(readFileSync(join(import.meta.dir, '../../../package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };
  const laneBody: string | undefined = realManifest.scripts['test:lane-emdash'];
  expect(typeof laneBody, 'test:lane-emdash exists in the real manifest').toBe('string');
  expect(laneBody as string, 'lane body is one bun test invocation').toMatch(/^bun test /);
  const root: string = mkdtempSync(join(tmpdir(), 'rerun-lane-'));
  try {
    writeFileSync(join(root, 'package.json'), JSON.stringify({ scripts: {
      'framework:verify': 'bun run framework:verify:core',
      'framework:verify:core': 'bun run --parallel --no-exit-on-error test:lane-emdash',
      'test:lane-emdash': laneBody as string,
    } }));
    const dir = '.claude/skills/dev-build-emdash/test';
    mkdirSync(join(root, dir), { recursive: true });
    writeFileSync(join(root, dir, 'probe.test.ts'), `
      import { describe, test, beforeAll } from 'bun:test';
      import { writeFileSync } from 'node:fs';
      describe('probe suite', () => {
        beforeAll(() => { writeFileSync('setup-ran', 'yes'); throw new Error('setup boom'); });
        test('probe case', () => {});
      });
      test('loose probe case', () => {});
    `);
    // an unrelated file in the same lane: a file-scoped setup retry must
    // never execute it, or its own failures would decide this retry
    writeFileSync(join(root, dir, 'unrelated.test.ts'), `
      import { test } from 'bun:test';
      import { writeFileSync } from 'node:fs';
      test('unrelated case', () => { writeFileSync('unrelated-ran', 'yes'); });
    `);
    execFileSync('git', ['init', '-q'], { cwd: root });
    execFileSync('git', ['add', `${dir}/probe.test.ts`, `${dir}/unrelated.test.ts`], { cwd: root });

    const script: string = join(import.meta.dir, '../scripts/rerun-named-failures.ts');

    // a plain case title resolves to the lane filtered with -t
    const names: string = join(root, 'names.txt');
    writeFileSync(names, 'loose probe case\n');
    const filtered: SpawnSyncReturns<string> = spawnSync('bun', [script], {
      cwd: root, env: { ...process.env, AKROGON_RERUN_NAMES: names }, encoding: 'utf8',
    });
    expect(filtered.stdout, 'rerun selects the lane filtered with -t')
      .toContain('rerun: bun run test:lane-emdash -t ');
    expect(filtered.stderr, filtered.stdout).not.toContain('no framework:verify bun test script');

    // #1015: a suite > (unnamed) setup failure reruns the owning file whole
    // through the lane's own flags, no -t filter, and never the lane's other
    // files (review F3: a whole-lane retry executed unrelated files)
    rmSync(join(root, 'setup-ran'), { force: true });
    writeFileSync(names, 'probe suite > (unnamed)\n');
    const setup: SpawnSyncReturns<string> = spawnSync('bun', [script], {
      cwd: root, env: { ...process.env, AKROGON_RERUN_NAMES: names }, encoding: 'utf8',
    });
    expect(setup.status, setup.stderr).toBe(1);
    expect(readFileSync(join(root, 'setup-ran'), 'utf8')).toBe('yes');
    expect(setup.stdout, 'setup failure reruns the owning file with the lane flags')
      .toContain(`rerun: bun test --timeout=10000 --isolate --path-ignore-patterns=**/*.spec.* ./${dir}/probe.test.ts\n`);
    expect(setup.stdout, 'no -t filter for a setup failure').not.toContain(' -t');
    expect(setup.stdout, 'the lane script itself is not rerun for a setup failure')
      .not.toContain('rerun: bun run test:lane-emdash');
    expect(setup.stderr, setup.stdout).not.toContain('no framework:verify bun test script');
    const unrelated: string | null = (() => {
      try { return readFileSync(join(root, 'unrelated-ran'), 'utf8'); } catch { return null; }
    })();
    expect(unrelated, 'the unrelated lane file never executes in a file-scoped retry').toBeNull();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
