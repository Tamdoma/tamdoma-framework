import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';

const repoRoot = resolve(import.meta.dir, '../../../../../..');
const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function runRunner(script: string, args: string[], cwd = repoRoot) {
  const result = Bun.spawnSync(['bun', resolve(import.meta.dir, script), ...args], { cwd });
  return {
    exitCode: result.exitCode,
    output: `${result.stdout.toString()}${result.stderr.toString()}`
  };
}

describe('verify-secret-env collect-all', () => {
  test('seeded value mismatch names multiple failed checks and exits non-zero', () => {
    const { exitCode, output } = runRunner('verify-secret-env.ts', ['--fixture-value', 'seeded-secret']);
    expect(exitCode).not.toBe(0);
    expect(output).toContain('read-present-secret');
    expect(output).toContain('redact-registered-secret');
  });
});

describe('verify-secret-env-index collect-all', () => {
  test('coverage misses and a malformed .env.example are both named and the run exits non-zero', () => {
    const root = mkdtempSync(join(tmpdir(), 'secret-env-index-'));
    tempDirs.push(root);
    mkdirSync(join(root, '.claude'), { recursive: true });
    mkdirSync(join(root, 'integrations'), { recursive: true });
    writeFileSync(join(root, '.env.example'), 'BAD LINE\n', 'utf8');

    const { exitCode, output } = runRunner('verify-secret-env-index.ts', [], root);
    expect(exitCode).not.toBe(0);
    expect(output).toContain('consumer-coverage');
    expect(output).toContain('env-example-parse');
  });
});
