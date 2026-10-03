// D7 proof (plan criterion 3): the converted python fixture runners report
// every failing fixture case and exit non-zero instead of stopping at the
// first failure. Each verifier resolves its fixture root relative to its own
// script location, so the test mirrors <tmp>/scripts + <tmp>/kit/fixtures.
import { afterAll, expect, test } from 'bun:test';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const scriptsDir = join(import.meta.dir, '..');
const skillRoot = join(import.meta.dir, '..', '..');
const tempRoots: string[] = [];

interface RunResult { status: number; output: string }

const mirrorSkill = (fixtureDirs: string[]): string => {
  const root = mkdtempSync(join(tmpdir(), 'abp-runner-'));
  tempRoots.push(root);
  mkdirSync(join(root, 'scripts'), { recursive: true });
  for (const dir of fixtureDirs) {
    cpSync(join(skillRoot, 'kit', 'fixtures', dir), join(root, 'kit', 'fixtures', dir), { recursive: true });
  }
  return root;
};

const runPython = (scriptPath: string): RunResult => {
  const result = Bun.spawnSync(['python3', scriptPath], { stdout: 'pipe', stderr: 'pipe' });
  return { status: result.exitCode, output: result.stdout.toString() + result.stderr.toString() };
};

const breakJson = (path: string, mutate: (data: Record<string, unknown>) => void): void => {
  const data = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  mutate(data);
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
};

afterAll(() => {
  for (const root of tempRoots) rmSync(root, { recursive: true, force: true });
});

test('verify-diff-fixture names two failing cases and exits non-zero', () => {
  const root = mirrorSkill(['diff-vs-prior-run']);
  cpSync(join(scriptsDir, 'verify-diff-fixture.py'), join(root, 'scripts', 'verify-diff-fixture.py'));
  const fixtureRoot = join(root, 'kit', 'fixtures', 'diff-vs-prior-run');
  for (const dir of ['01-baseline-no-prior-pack', '02-populated-second-run']) {
    writeFileSync(join(fixtureRoot, dir, 'expected-diff.json'), '{}\n', 'utf8');
  }
  const result = runPython(join(root, 'scripts', 'verify-diff-fixture.py'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('FAIL 01-baseline-no-prior-pack');
  expect(result.output).toContain('FAIL 02-populated-second-run');
});

test('verify-disavow-tail-build names two failing cases and exits non-zero', () => {
  const root = mirrorSkill(['disavow-tail-build']);
  cpSync(join(scriptsDir, 'verify-disavow-tail-build-fixtures.py'), join(root, 'scripts', 'verify-disavow-tail-build-fixtures.py'));
  const fixtureRoot = join(root, 'kit', 'fixtures', 'disavow-tail-build');
  for (const dir of ['01-per-domain', '02-tld-aggressive']) {
    breakJson(join(fixtureRoot, dir, 'fixture.json'), (data) => {
      data.case_id = 'broken';
    });
  }
  const result = runPython(join(root, 'scripts', 'verify-disavow-tail-build-fixtures.py'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('FAIL 01-per-domain');
  expect(result.output).toContain('FAIL 02-tld-aggressive');
});

test('kit-smoke-check names two failing kit entries and exits non-zero', () => {
  const root = mirrorSkill([]);
  cpSync(join(skillRoot, 'kit', 'INDEX.md'), join(root, 'kit', 'INDEX.md'));
  for (const dir of ['patent-reference', 'data-studies']) {
    cpSync(join(skillRoot, 'kit', dir), join(root, 'kit', dir), { recursive: true });
  }
  cpSync(join(scriptsDir, 'kit-smoke-check.py'), join(root, 'scripts', 'kit-smoke-check.py'));
  for (const file of ['us-8577893.md', 'us-7603345.md']) {
    const path = join(root, 'kit', 'patent-reference', file);
    writeFileSync(path, readFileSync(path, 'utf8').replace(/^citation_key:.*$/m, 'citation_key: broken-key'), 'utf8');
  }
  const result = runPython(join(root, 'scripts', 'kit-smoke-check.py'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('us-8577893.md');
  expect(result.output).toContain('us-7603345.md');
});

test('kit-smoke-check rejects duplicate resolver rows in the root index', () => {
  const root: string = mirrorSkill([]);
  cpSync(join(skillRoot, 'kit'), join(root, 'kit'), { recursive: true });
  cpSync(join(scriptsDir, 'kit-smoke-check.py'), join(root, 'scripts', 'kit-smoke-check.py'));
  expect(runPython(join(root, 'scripts', 'kit-smoke-check.py')).status).toBe(0);
  const index: string = join(root, 'kit', 'INDEX.md');
  writeFileSync(index, `${readFileSync(index, 'utf8')}\n| citation_key | citation_string |\n`, 'utf8');
  const result: RunResult = runPython(join(root, 'scripts', 'kit-smoke-check.py'));
  expect(result.status).toBe(1);
});

test('verify-single-cohort names both changed byte pairs and exits non-zero', () => {
  const root = mirrorSkill(['diff-vs-prior-run/01-baseline-no-prior-pack']);
  mkdirSync(join(root, 'kit', 'fixtures', 'single-cohort-benchmark'), { recursive: true });
  cpSync(join(skillRoot, 'kit', 'fixtures', 'single-cohort-benchmark', 'legacy-golden'), join(root, 'kit', 'fixtures', 'single-cohort-benchmark', 'legacy-golden'), { recursive: true });
  cpSync(join(skillRoot, 'kit', 'fixtures', 'canonical-pull'), join(root, 'kit', 'fixtures', 'canonical-pull'), { recursive: true });
  cpSync(join(scriptsDir, 'verify-single-cohort-benchmark-fixture.py'), join(root, 'scripts', 'verify-single-cohort-benchmark-fixture.py'));
  cpSync(join(scriptsDir, 'verify-canonical-pull-fixture.py'), join(root, 'scripts', 'verify-canonical-pull-fixture.py'));
  writeFileSync(join(root, 'kit', 'fixtures', 'canonical-pull', 'manifest.json'), '{}\n', 'utf8');
  writeFileSync(join(root, 'kit', 'fixtures', 'diff-vs-prior-run', '01-baseline-no-prior-pack', 'current-run', 'competitor-benchmark.csv'), 'x\n', 'utf8');
  const result = runPython(join(root, 'scripts', 'verify-single-cohort-benchmark-fixture.py'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('canonical-pull/manifest.json');
  expect(result.output).toContain('competitor-benchmark.csv');
});

test('verify-single-cohort reports a byte pair and analysis failure together', () => {
  const root: string = mirrorSkill(['canonical-pull', 'single-cohort-benchmark', 'diff-vs-prior-run/01-baseline-no-prior-pack']);
  for (const script of ['verify-single-cohort-benchmark-fixture.py', 'verify-canonical-pull-fixture.py']) {
    cpSync(join(scriptsDir, script), join(root, 'scripts', script));
  }
  const golden: string = join(root, 'kit', 'fixtures', 'single-cohort-benchmark', 'legacy-golden');
  writeFileSync(join(golden, 'manifest.json'), '{}\n', 'utf8');
  writeFileSync(join(golden, 'analysis', 'competitor-benchmark.json'), '{}\n', 'utf8');
  const result: RunResult = runPython(join(root, 'scripts', 'verify-single-cohort-benchmark-fixture.py'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('canonical-pull/manifest.json');
  expect(result.output).toContain('analysis/competitor-benchmark.json');
});
