import { resolve } from 'node:path';
import { describe, expect, test } from 'bun:test';

const repoRoot = resolve(import.meta.dir, '../../../../../..');
const runner = resolve(import.meta.dir, 'verify-fixtures.ts');

describe('repo-paths verify-fixtures collect-all', () => {
  test('two seeded expectation failures are both named and the run exits non-zero', () => {
    const result = Bun.spawnSync([
      'bun', runner,
      '--expected', 'posix spec marker=/seeded/wrong-one',
      '--expected', 'win32 claude marker=seeded-wrong-two'
    ], { cwd: repoRoot });
    const output = `${result.stdout.toString()}${result.stderr.toString()}`;
    expect(result.exitCode).not.toBe(0);
    expect(output).toContain('posix spec marker');
    expect(output).toContain('win32 claude marker');
  });
});
