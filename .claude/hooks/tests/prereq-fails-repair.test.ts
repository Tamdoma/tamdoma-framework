import { expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT: string = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const RECORDINGS: string = join(ROOT, '.claude/workflow/scripts/recordings/variant-count-proofs');

test('variant hooks proof names the prerequisite when its recording directory is absent', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'prereq-variant-missing-'));
  const moved: string = join(scratch, 'recordings');
  cpSync(RECORDINGS, moved, { recursive: true });
  try {
    rmSync(RECORDINGS, { recursive: true });
    const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, [
      'test', './.claude/hooks/tests/variant-count-proofs.test.ts',
    ], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
    const output: string = String(result.stdout) + String(result.stderr);
    expect(result.status).toBe(1);
    expect(output).toContain('MISSING_PREREQ(variant-count recordings)');
    expect(output).toContain('Provide it:');
  } finally {
    cpSync(moved, RECORDINGS, { recursive: true });
    rmSync(scratch, { recursive: true });
  }
});

test('fixture filter with no matching case exits nonzero and identifies the filter', () => {
  const filter: string = 'headless chorme';
  const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, [
    '.claude/skills/test-audit-satellite-network/test/run-fixtures.ts', '--only', filter,
  ], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  const output: string = String(result.stdout) + String(result.stderr);
  expect(result.status).toBe(1);
  expect(output).toContain('--only');
  expect(output).toContain(filter);
  expect(output.split('\n').some((line: string): boolean => line.startsWith('PASS '))).toBe(false);
});

test('fixture filtering reports unexecuted cases as SKIP without PASS', () => {
  const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, [
    '.claude/skills/test-audit-satellite-network/test/run-fixtures.ts', '--only', 'audit rule coverage',
  ], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  const output: string = String(result.stdout) + String(result.stderr);
  expect(result.status).toBe(0);
  expect(output).toContain('PASS audit rule coverage');
  expect(output.split('\n').filter((line: string): boolean => line.startsWith('SKIP ')).length).toBeGreaterThan(0);
  expect(output).not.toContain('PASS SKIP ');
});
