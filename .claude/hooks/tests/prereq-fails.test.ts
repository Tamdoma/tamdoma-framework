import { describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/**
 * prereq-fails proof: the variant-count replay must fail with
 * MISSING_PREREQ(variant-count recordings) when its recordings are absent and
 * run green when present, proven by spawning the check script itself. Also
 * proves real-cloudflare.test.ts stays out of test:cf-pages-deploy with its
 * reason recorded, and that routing skips pointing at a required separate
 * runner are unchanged.
 *
 * The child-rerun cases are deleted (selftest-reruns D3): each spawned
 * another test file or lane. The MISSING_PREREQ throws still live in the
 * children; the dropped negative executions are mapped in the leaf report.
 */

const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const BUN = process.execPath;

const RUN_FIXTURES = path.join(ROOT, '.claude/skills/test-audit-satellite-network/test/run-fixtures.ts');
const VARIANT_CHECK = path.join(ROOT, '.claude/workflow/scripts/check-variant-count-proofs.ts');
const VARIANT_RECORDINGS = path.join(ROOT, '.claude/workflow/scripts/recordings/variant-count-proofs');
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

describe('variant-count replay names the missing prerequisite and runs green with it', () => {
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

describe('real-cloudflare.test.ts leaves merge coverage with the reason recorded', () => {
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
});

describe('routing skips to a required separate runner stay', () => {
  test('the lighthouse routing skip and the CF_SMOKE_TEST gate are unchanged', () => {
    const runFixtures = readFileSync(RUN_FIXTURES, 'utf8');
    expect(runFixtures).toContain("process.exit(0)");
    expect(runFixtures).toMatch(/SKIP real Lighthouse integration: lighthouse CLI is not installed/);
    const smoke = readFileSync(SMOKE_FILE, 'utf8');
    expect(smoke).toContain('CF_SMOKE_TEST');
    expect(smoke).toMatch(/test\.skip/);
  });
});
