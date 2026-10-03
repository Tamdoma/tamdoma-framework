import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const UNMATCHED_YAML = [
  '$schema: sanctions-v1',
  'sanctions:',
  '  - rule_id: COMPOSITION_CONTRACT',
  '    scope: other/scope',
  '    authority: "Fixture Authority"',
  '    justification: "Unmatched scope still fails the gate"',
  '    date: "2026-01-01"',
  ''
].join('\n');

describe('sanctions-register verify-fixtures collect-all', () => {
  test('two failing cases are both named and the run exits non-zero', () => {
    const specRoot = mkdtempSync(join(tmpdir(), 'sanctions-spec-root-'));
    tempDirs.push(specRoot);
    // matched-entry receives an unmatched register entry: the violation stands, exit != 0.
    mkdirSync(join(specRoot, 'matched-entry', 'spec'), { recursive: true });
    writeFileSync(join(specRoot, 'matched-entry', 'spec', 'sanctions.yaml'), UNMATCHED_YAML, 'utf8');
    // malformed-register receives a well-formed entry: expected SANCTIONS_REGISTER_INVALID never appears.
    mkdirSync(join(specRoot, 'malformed-register', 'spec'), { recursive: true });
    writeFileSync(join(specRoot, 'malformed-register', 'spec', 'sanctions.yaml'), UNMATCHED_YAML, 'utf8');

    const runner = resolve(import.meta.dir, 'verify-fixtures.js');
    const result = Bun.spawnSync(['node', runner, '--spec-root', specRoot]);
    const output = `${result.stdout.toString()}${result.stderr.toString()}`;
    expect(result.exitCode).not.toBe(0);
    expect(output).toContain('matched-entry');
    expect(output).toContain('malformed-register');
  });
});
