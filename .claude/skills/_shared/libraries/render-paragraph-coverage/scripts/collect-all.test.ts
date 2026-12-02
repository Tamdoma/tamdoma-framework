import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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

  test('a fixtures-root pointed at one fixture folder runs that fixture and reports its result', () => {
    const fixtureRoot = mkdtempSync(join(tmpdir(), 'render-leaf-root-'));
    tempDirs.push(fixtureRoot);
    const leaf = join(fixtureRoot, 'halt-missing-page-map');
    cpSync(resolve(import.meta.dir, '../kit/fixtures/halt-missing-page-map'), leaf, { recursive: true });

    const result = Bun.spawnSync(['bun', runner, '--fixtures-root', leaf], { cwd: repoRoot });
    const output = `${result.stdout.toString()}${result.stderr.toString()}`;
    expect(result.exitCode).toBe(0);
    expect(output).toContain(`PASS ${leaf}`);
  });

  test('a fixtures-root collecting zero fixtures fails naming the root', () => {
    const emptyRoot = mkdtempSync(join(tmpdir(), 'render-empty-root-'));
    tempDirs.push(emptyRoot);

    const empty = Bun.spawnSync(['bun', runner, '--fixtures-root', emptyRoot], { cwd: repoRoot });
    const emptyOutput = `${empty.stdout.toString()}${empty.stderr.toString()}`;
    expect(empty.exitCode).not.toBe(0);
    expect(emptyOutput).toContain(emptyRoot);

    // Subdirectories without expected.json collect nothing either: the
    // refusal covers the recursive zero, not only the flat empty root.
    const nestedRoot = mkdtempSync(join(tmpdir(), 'render-nested-root-'));
    tempDirs.push(nestedRoot);
    mkdirSync(join(nestedRoot, 'not-a-fixture'), { recursive: true });
    writeFileSync(join(nestedRoot, 'not-a-fixture', 'readme.txt'), 'no expected.json here\n', 'utf8');

    const nested = Bun.spawnSync(['bun', runner, '--fixtures-root', nestedRoot], { cwd: repoRoot });
    const nestedOutput = `${nested.stdout.toString()}${nested.stderr.toString()}`;
    expect(nested.exitCode).not.toBe(0);
    expect(nestedOutput).toContain(nestedRoot);
  });
});
