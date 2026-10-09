#!/usr/bin/env bun
/**
 * verify-approved-page-data-fixtures.ts — fixture runner for approved-page-data.js.
 *
 * Each case dir under test/approved-page-data/ holds a project/ tree plus:
 *   fixture.json — description + commands[] run in order in one tmp copy
 *     ({args, expectStatus, expectIncludes[]}) and expectFiles[] (relative
 *     paths that must exist afterwards). Any arg starting with "project/"
 *     resolves against the tmp copy.
 */
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const SCRIPT_DIR = import.meta.dir;
const repoRoot = join(SCRIPT_DIR, '..', '..', '..', '..');
const fixtureRoot = process.env.APPROVED_PAGE_DATA_FIXTURE_ROOT || join(SCRIPT_DIR, '..', 'test', 'approved-page-data');
const script = join(SCRIPT_DIR, 'approved-page-data.js');

interface FixtureCommand {
  args: string[];
  expectStatus: number;
  expectIncludes?: string[];
}

interface Fixture {
  description: string;
  commands: FixtureCommand[];
  expectFiles?: string[];
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

let failures = 0;
const cases = readdirSync(fixtureRoot, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();
assert(cases.length > 0, 'no fixture cases under ' + fixtureRoot);

for (const name of cases) {
  try {
    const fixtureDir = join(fixtureRoot, name);
    const fixture = JSON.parse(readFileSync(join(fixtureDir, 'fixture.json'), 'utf8')) as Fixture;
    assert(Array.isArray(fixture.commands) && fixture.commands.length > 0, name + ': commands[] required');
    const root = mkdtempSync(join(tmpdir(), `approved-page-data-${name}-`));
    try {
      cpSync(join(fixtureDir, 'project'), join(root, 'project'), { recursive: true });
      for (const command of fixture.commands) {
        const resolved = command.args.map((arg) => (arg.startsWith('project/') ? join(root, arg) : arg));
        const result = spawnSync('bun', [script, ...resolved], { cwd: repoRoot, encoding: 'utf8' });
        const status = result.status ?? -1;
        const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
        const label = `${name} ${command.args.join(' ')}`;
        assert(status === command.expectStatus,
          `${label}: expected exit ${command.expectStatus}, got ${status}:\n${output}`);
        for (const needle of command.expectIncludes ?? []) {
          assert(output.includes(needle), `${label}: missing ${needle}:\n${output}`);
        }
      }
      for (const file of fixture.expectFiles ?? []) {
        assert(existsSync(join(root, file)), `${name}: expected file missing: ${file}`);
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`[FAIL] ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures > 0) {
  console.error(`${failures} case(s) failed`);
  process.exit(1);
}
console.log('[PASS] approved-page-data fixtures verified');
