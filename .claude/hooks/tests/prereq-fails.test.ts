import { describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/**
 * prereq-fails proof: the five required proofs listed in the brief must fail
 * with a MISSING_PREREQ(<name>) message when their prerequisite is genuinely
 * removed, naming what is missing and how to provide it, and must run green
 * when it is present. Also proves real-cloudflare.test.ts stays out of
 * test:cf-pages-deploy with its reason recorded, and that routing skips
 * pointing at a required separate runner are unchanged.
 */

const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const BUN = process.execPath;

const RUN_FIXTURES = path.join(ROOT, '.claude/skills/test-audit-satellite-network/test/run-fixtures.ts');
const CHROME_CASE = 'headless chrome';
const CSP_SPINE_TEST = path.join(ROOT, '.claude/hooks/tests/csp-spine.test.ts');
const MANIFEST_TEST = path.join(ROOT, '.claude/hooks/tests/manifest-enforcement.test.ts');
const LENS_TEST = path.join(ROOT, 'integrations/tests/lens-closure-proof.test.ts');
const VARIANT_TEST = path.join(ROOT, '.claude/hooks/tests/variant-count-proofs.test.ts');
const VARIANT_CHECK = path.join(ROOT, '.claude/workflow/scripts/check-variant-count-proofs.ts');
const VARIANT_RECORDINGS = path.join(ROOT, '.claude/workflow/scripts/recordings/variant-count-proofs');
const SPEC_PRELOAD = path.join(ROOT, '.claude/hooks/tests/harness/spec-sandbox-preload.ts');
const DENY_SYMLINK_PRELOAD = path.join(ROOT, '.claude/hooks/tests/harness/deny-symlink-preload.ts');
const DENY_CSP_STAGE1_PRELOAD = path.join(ROOT, '.claude/hooks/tests/harness/deny-csp-stage1-preload.ts');
const PACKAGE_JSON = path.join(ROOT, 'package.json');
const CF_TEST_DIR = path.join(ROOT, '.claude/skills/dev-cf-pages-deploy/test');
const SMOKE_FILE = path.join(CF_TEST_DIR, 'smoke/real-cloudflare.test.ts');

interface RunResult {
  status: number;
  output: string;
}

function run(cmd: string[], env: NodeJS.ProcessEnv, timeout = 120_000): RunResult {
  const r = spawnSync(cmd[0], cmd.slice(1), { cwd: ROOT, env, encoding: 'utf8', timeout });
  return { status: r.status ?? 2, output: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

function missingPrereq(name: string): string {
  return `MISSING_PREREQ(${name})`;
}

/** PATH holding only git/bun/which/node plus an empty Playwright browsers dir, so no browser resolves anywhere. */
function pathWithoutChrome(): NodeJS.ProcessEnv {
  const bin = mkdtempSync(path.join(tmpdir(), 'prereq-fails-bin-'));
  for (const tool of ['git', 'bun', 'which', 'node']) {
    symlinkSync(execFileSync('which', [tool], { encoding: 'utf8' }).trim(), path.join(bin, tool));
  }
  return { ...process.env, PATH: bin, CDP_BROWSER_BINARY: '', CHROME_PATH: '', PLAYWRIGHT_BROWSERS_PATH: path.join(bin, 'no-playwright-browsers') };
}

function bunTest(file: string, extraArgs: string[], env?: NodeJS.ProcessEnv, timeout?: number): RunResult {
  return run([BUN, 'test', ...extraArgs, file], env ?? { ...process.env }, timeout);
}

describe('brief criterion 1: each required proof fails naming the missing prerequisite', () => {
  test('run-fixtures headless-chrome case fails MISSING_PREREQ with no resolvable browser', () => {
    const r = run([BUN, RUN_FIXTURES, '--only', CHROME_CASE], pathWithoutChrome(), 240_000);
    expect(r.status).not.toBe(0);
    expect(r.output).toContain(missingPrereq('headless Chrome'));
    expect(r.output).not.toContain(`PASS rendered-review prep captures real pages through ${CHROME_CASE}`);
  }, 240_000);

  test('csp-spine stage-1 suite fails MISSING_PREREQ when the recording is absent', () => {
    const r = bunTest(CSP_SPINE_TEST, [
      '--preload', SPEC_PRELOAD,
      '--preload', DENY_CSP_STAGE1_PRELOAD,
      '-t', 'stage 1',
    ], undefined, 180_000);
    expect(r.status).not.toBe(0);
    expect(r.output).toContain(missingPrereq('csp-spine stage-1 recording'));
  });

  test('manifest-enforcement symlink case fails MISSING_PREREQ when symlink creation is denied', () => {
    const r = bunTest(MANIFEST_TEST, [
      '--preload', SPEC_PRELOAD,
      '--preload', DENY_SYMLINK_PRELOAD,
      '-t', 'symlink under .spec/ that resolves outside',
    ]);
    expect(r.status).not.toBe(0);
    expect(r.output).toContain(missingPrereq('unprivileged symlink creation'));
    expect(r.output).not.toContain('[SKIP] symlink/junction creation not permitted');
  });

  test('lens-closure symlink case fails MISSING_PREREQ when symlink creation is denied', () => {
    const r = bunTest(LENS_TEST, [
      '--preload', DENY_SYMLINK_PRELOAD,
      '-t', 'symlinked evidence path',
    ], undefined, 180_000);
    expect(r.status).not.toBe(0);
    expect(r.output).toContain(missingPrereq('unprivileged symlink creation'));
    expect(r.output).not.toContain('skipped: this platform cannot create a symlink unprivileged');
  });

  test('variant-count replay fails MISSING_PREREQ when recordings are absent', () => {
    const empty = mkdtempSync(path.join(tmpdir(), 'prereq-fails-vcb-'));
    try {
      const r = run([BUN, VARIANT_CHECK, '--recording', empty], { ...process.env });
      expect(r.status).not.toBe(0);
      expect(r.output).toContain(missingPrereq('variant-count recordings'));
    } finally {
      rmSync(empty, { recursive: true, force: true });
    }
  });
});

describe('brief criterion 2: each proof runs and passes with the prerequisite present', () => {
  test('run-fixtures headless-chrome case passes with Chrome on PATH', () => {
    const r = run([BUN, RUN_FIXTURES, '--only', CHROME_CASE], { ...process.env }, 240_000);
    expect(r.status).toBe(0);
    expect(r.output).toContain(`PASS rendered-review prep captures real pages through ${CHROME_CASE}`);
  }, 240_000);

  test('csp-spine stage-1 suite passes with the committed recording', () => {
    const r = bunTest(CSP_SPINE_TEST, ['-t', 'stage 1'], undefined, 180_000);
    expect(r.status).toBe(0);
  }, 180_000);

  test('variant-count replay passes with the committed recordings', () => {
    const r = run([BUN, VARIANT_CHECK, '--recording', VARIANT_RECORDINGS], { ...process.env }, 120_000);
    expect(r.status).toBe(0);
  }, 120_000);
});

function cfTestFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...cfTestFiles(full));
    else if (/\.test\.(ts|mjs|js)$/.test(entry.name)) out.push(path.relative(CF_TEST_DIR, full));
  }
  return out.sort();
}

describe('brief criterion 3: real-cloudflare.test.ts leaves merge coverage with the reason recorded', () => {
  test('test:cf-pages-deploy lists every test file except the smoke file, never the directory or smoke path', () => {
    const scripts = (JSON.parse(readFileSync(PACKAGE_JSON, 'utf8')) as { scripts: Record<string, string> }).scripts;
    const cmd = scripts['test:cf-pages-deploy'];
    expect(cmd).toBeDefined();
    expect(cmd).not.toContain('smoke');
    expect(cmd).not.toContain('dev-cf-pages-deploy/test/`');
    expect(cmd).not.toContain('dev-cf-pages-deploy/test/"');
    expect(cmd).not.toMatch(/dev-cf-pages-deploy\/test\/?\s*$/);
    for (const rel of cfTestFiles(CF_TEST_DIR)) {
      if (rel === path.join('smoke', 'real-cloudflare.test.ts')) {
        expect(cmd).not.toContain(rel);
      } else {
        expect(cmd).toContain(rel);
      }
    }
  });

  test('the smoke file carries the reason it is out of merge coverage', () => {
    const src = readFileSync(SMOKE_FILE, 'utf8');
    expect(src).toContain('merge coverage');
    expect(src).toMatch(/never calls Cloudflare|only checks env/i);
    expect(src).toMatch(/real provider/i);
    expect(src).toMatch(/separate work/i);
  });
});

describe('brief criterion 4: routing skips to a required separate runner stay', () => {
  test('the lighthouse routing skip and the CF_SMOKE_TEST gate are unchanged', () => {
    const runFixtures = readFileSync(RUN_FIXTURES, 'utf8');
    expect(runFixtures).toContain("process.exit(0)");
    expect(runFixtures).toMatch(/SKIP real Lighthouse integration: lighthouse CLI is not installed/);
    const smoke = readFileSync(SMOKE_FILE, 'utf8');
    expect(smoke).toContain('CF_SMOKE_TEST');
    expect(smoke).toMatch(/test\.skip/);
  });
});
