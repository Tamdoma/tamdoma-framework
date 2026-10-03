import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';

const repoRoot = resolve(import.meta.dir, '../../../../../..');
const runner = resolve(import.meta.dir, 'verify-fixtures.ts');
const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('render-paragraph-coverage verify-fixtures collect-all', () => {
  test('a mismatched fixture and a crashing fixture are both named and the run exits non-zero', () => {
    const fixtureRoot = mkdtempSync(join(tmpdir(), 'render-fixtures-'));
    tempDirs.push(fixtureRoot);

    // Missing coverage inputs: runCoverage halts instead of the declared pass status.
    mkdirSync(join(fixtureRoot, 'seeded-halt'), { recursive: true });
    writeFileSync(join(fixtureRoot, 'seeded-halt', 'expected.json'), '{"status":"pass"}', 'utf8');
    mkdirSync(join(fixtureRoot, 'seeded-halt', 'project'), { recursive: true });

    // Malformed expected.json: readExpected throws inside the case, collected as a failure.
    mkdirSync(join(fixtureRoot, 'seeded-malformed'), { recursive: true });
    writeFileSync(join(fixtureRoot, 'seeded-malformed', 'expected.json'), '{not-json', 'utf8');

    const result = Bun.spawnSync(['bun', runner, '--fixtures-root', fixtureRoot], { cwd: repoRoot });
    const output = `${result.stdout.toString()}${result.stderr.toString()}`;
    expect(result.exitCode).not.toBe(0);
    expect(output).toContain('seeded-halt');
    expect(output).toContain('seeded-malformed');
  });
});
