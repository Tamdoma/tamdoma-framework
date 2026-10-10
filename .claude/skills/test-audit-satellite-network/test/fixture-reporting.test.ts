import { expect, test } from 'bun:test';
import { join } from 'node:path';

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
