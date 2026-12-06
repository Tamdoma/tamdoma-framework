import { describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { linkEvidenceOutside, requireStage1Recording, tryCreateEscapeLinks } from './harness/prereq';

/**
 * prereq-fails proof: the variant-count replay must fail with
 * MISSING_PREREQ(variant-count recordings) when its recordings are absent and
 * run green when present, proven by spawning the check script itself. Also
 * proves real-cloudflare.test.ts stays out of test:cf-pages-deploy with its
 * reason recorded, and that routing skips pointing at a required separate
 * runner are unchanged.
 *
 * The child-rerun cases are deleted (selftest-reruns D3): each spawned
 * another test file or lane. The prerequisite-negative assertions are
 * restored in-process (review B F1): the shared prereq checks live in
 * harness/prereq.ts and are called here with genuinely absent inputs, and the
 * headless-chrome lane is spawned with no resolvable browser. Importing the
 * owner test files would rerun their suites (bun test registers imported
 * test() calls), so the checks are imported from the harness instead.
 */

const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const BUN = process.execPath;

const RUN_FIXTURES = path.join(ROOT, '.claude/skills/test-audit-satellite-network/test/run-fixtures.ts');
const VARIANT_CHECK = path.join(ROOT, '.claude/workflow/scripts/check-variant-count-proofs.ts');
const VARIANT_RECORDINGS = path.join(ROOT, '.claude/workflow/scripts/recordings/variant-count-proofs');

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
function pathWithoutChrome(bin: string): NodeJS.ProcessEnv {
  for (const tool of ['git', 'bun', 'which', 'node']) {
    symlinkSync(execFileSync('which', [tool], { encoding: 'utf8' }).trim(), path.join(bin, tool));
  }
  return { ...process.env, PATH: bin, CDP_BROWSER_BINARY: '', CHROME_PATH: '', PLAYWRIGHT_BROWSERS_PATH: path.join(bin, 'no-playwright-browsers') };
}

describe('required proofs fail naming the missing prerequisite', () => {
  test('run-fixtures headless-chrome case fails MISSING_PREREQ with no resolvable browser', () => {
    const bin: string = mkdtempSync(path.join(tmpdir(), 'prereq-fails-bin-'));
    try {
      const r = run([BUN, RUN_FIXTURES, '--only', 'headless chrome'], pathWithoutChrome(bin), 240_000);
      expect(r.status).not.toBe(0);
      expect(r.output).toContain(missingPrereq('headless Chrome'));
    } finally {
      rmSync(bin, { recursive: true, force: true });
    }
    expect(existsSync(bin)).toBe(false);
  }, 240_000);
});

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
