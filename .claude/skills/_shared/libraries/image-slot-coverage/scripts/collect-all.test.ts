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

describe('image-slot-coverage verify-fixtures collect-all', () => {
  test('a crashing fixture and a verdict mismatch are both named and the run exits non-zero', () => {
    const fixtureRoot = mkdtempSync(join(tmpdir(), 'image-slot-fixtures-'));
    tempDirs.push(fixtureRoot);

    // The canonical /.spec handoff case reads all-resolved-pass unconditionally.
    cpSync(join(repoRoot, '.claude/skills/_shared/libraries/image-slot-coverage/kit/fixtures/all-resolved-pass'), join(fixtureRoot, 'all-resolved-pass'), { recursive: true });

    // Malformed fixture.json: readFixture throws inside the case, collected as a failure.
    mkdirSync(join(fixtureRoot, 'seeded-malformed'), { recursive: true });
    writeFileSync(join(fixtureRoot, 'seeded-malformed', 'fixture.json'), '{not-json', 'utf8');
    writeFileSync(join(fixtureRoot, 'seeded-malformed', 'expected.json'), '{"verdict":"PASS"}', 'utf8');

    // no_project triggers the IMAGE_COVERAGE_NO_DIST halt, not the declared verdict.
    mkdirSync(join(fixtureRoot, 'seeded-mismatch'), { recursive: true });
    writeFileSync(join(fixtureRoot, 'seeded-mismatch', 'fixture.json'), '{"no_project":true}', 'utf8');
    writeFileSync(join(fixtureRoot, 'seeded-mismatch', 'expected.json'), '{"verdict":"PASS"}', 'utf8');

    const result = Bun.spawnSync(['bun', runner, '--fixtures-root', fixtureRoot], { cwd: repoRoot });
    const output = `${result.stdout.toString()}${result.stderr.toString()}`;
    expect(result.exitCode).not.toBe(0);
    expect(output).toContain('seeded-malformed');
    expect(output).toContain('seeded-mismatch');
  });
});
