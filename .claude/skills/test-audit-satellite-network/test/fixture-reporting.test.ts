import { expect, test } from 'bun:test';
import { join } from 'node:path';
import { existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';

const repoRootDir = join(import.meta.dir, '..', '..', '..', '..');
const runner = '.claude/skills/test-audit-satellite-network/test/run-fixtures.ts';

test('run-fixtures --selfcheck prints per-fixture failure causes and exits non-zero', () => {
  const proc = Bun.spawnSync(['bun', runner, '--selfcheck'], {
    cwd: repoRootDir,
    stdout: 'pipe',
    stderr: 'pipe'
  });
  const stdout = proc.stdout.toString();
  const stderr = proc.stderr.toString();

  expect(proc.exitCode).not.toBe(0);
  expect(stdout).toContain('PASS selfcheck-ok');

  expect(stdout).toContain('FAIL selfcheck-throw');
  expect(stdout).toContain('error: selfcheck boom');
  expect(stdout).toMatch(/at .*run-fixtures\.ts:\d+/);

  expect(stdout).toContain('FAIL selfcheck-condition');
  expect(stdout).toContain('condition failed: selfcheck label');

  expect(stdout).toContain('FAIL selfcheck-nonerror');
  expect(stdout).toContain('error: selfcheck-string');

  for (const name of ['selfcheck-condition', 'selfcheck-throw', 'selfcheck-nonerror']) {
    expect(stderr).toContain(name);
  }
  expect(stderr).toContain('fixture failures:');
});


test('an inner-catch Lighthouse fixture preserves the command failure message and stack', () => {
  const proc = Bun.spawnSync(['bun', runner, '--selfcheck'], {
    cwd: repoRootDir,
    stdout: 'pipe',
    stderr: 'pipe'
  });
  const stdout = proc.stdout.toString();

  expect(proc.exitCode).not.toBe(0);
  expect(stdout).toContain('FAIL lighthouse accepts report json on non-zero exit');
  expect(stdout).toMatch(/error: http:\/\/127\.0\.0\.1:\d+\//);
  expect(stdout).toMatch(/at .*audit-core\.ts:\d+/);
  expect(proc.stderr.toString()).toContain('lighthouse accepts report json on non-zero exit');
});


test('a throwing Lighthouse fixture removes its staged state in finally', () => {
  const proc = Bun.spawnSync(['bun', runner, '--selfcheck'], {
    cwd: repoRootDir,
    stdout: 'pipe',
    stderr: 'pipe'
  });

  expect(proc.exitCode).not.toBe(0);
  expect(proc.stdout.toString()).toContain('FAIL lighthouse accepts report json on non-zero exit');
  expect(proc.stdout.toString()).toMatch(/at .*audit-core\.ts:\d+/);
  const leftovers = readdirSync(tmpdir()).filter((entry) => entry.startsWith('test-audit-satellite-network-selfcheck-'));
  expect(leftovers).toEqual([]);
  expect(existsSync(join(repoRootDir, '.temp/test-audit-satellite-network-selfcheck'))).toBe(false);
});
