import { expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';

const ROOT: string = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();

// The copy-tree variant-count rerun is deleted (selftest-reruns D4): it
// spawned ./variant-count-proofs.test.ts in a private root, duplicating the
// kept prereq-fails variant-count negative.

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
