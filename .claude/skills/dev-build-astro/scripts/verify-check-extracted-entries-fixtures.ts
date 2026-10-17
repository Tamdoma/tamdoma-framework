#!/usr/bin/env bun
/**
 * verify-check-extracted-entries-fixtures.ts — fixture runner for check-extracted-entries.js.
 *
 * Each case dir under test/check-extracted-entries/ holds literal inputs:
 *   fixture.json       — description + runs[] ({data, log, expectStatus, expectIncludes, expectCount})
 *                        + optional "composition" (file or dir, default composition.json)
 *   writer/            — writer deliverable markdown
 *   writer-manifest.yaml, manifest.yaml, log.md (+ per-run log overrides)
 *   composition.json   — sections with binding {consumer_id, sources, component, shown};
 *                        candidate props are intentionally omitted: the extraction
 *                        check derives props from entries, never from the candidate.
 *   component-map.json + components/*.astro — Props stubs (interface Props text)
 *   data/              — page-data files, one per run
 */
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const SCRIPT_DIR = import.meta.dir;
const repoRoot = join(SCRIPT_DIR, '..', '..', '..', '..');
const fixtureRoot = process.env.CHECK_EXTRACTED_FIXTURE_ROOT || join(SCRIPT_DIR, '..', 'test', 'check-extracted-entries');
const script = join(SCRIPT_DIR, 'check-extracted-entries.js');

interface FixtureRun {
  data: string;
  log: string;
  expectStatus: 'pass' | 'fail';
  expectIncludes?: string[];
  expectCount?: number;
}

interface Fixture {
  description: string;
  runs: FixtureRun[];
  composition?: string;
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
    assert(Array.isArray(fixture.runs) && fixture.runs.length > 0, name + ': runs[] required');
    const root = mkdtempSync(join(tmpdir(), `check-extracted-${name}-`));
    try {
      cpSync(fixtureDir, root, { recursive: true });
      for (const run of fixture.runs) {
        const cliArgs = [
          script,
          '--data', join(root, run.data),
          '--writer', join(root, 'writer'),
          '--writer-manifest', join(root, 'writer-manifest.yaml'),
          '--composition', join(root, fixture.composition ?? 'composition.json'),
          '--component-map', join(root, 'component-map.json'),
          '--manifest', join(root, 'manifest.yaml'),
          '--log', join(root, run.log),
          '--asset-root', root,
          '--component-root', root,
        ];
        if (existsSync(join(root, 'ia.md'))) cliArgs.push('--ia', join(root, 'ia.md'));
        const result = spawnSync('bun', cliArgs, { cwd: repoRoot, encoding: 'utf8' });
        const status = result.status ?? -1;
        const stdout = (result.stdout ?? '').trim();
        const stderr = (result.stderr ?? '').trim();
        const lines = stdout.length === 0 ? [] : stdout.split('\n');
        const label = `${name} ${run.data} ${run.log}`;
        assert(stderr.length === 0, `${label}: stderr must be empty (no HALT):\n${stderr}`);
        if (run.expectStatus === 'pass') {
          assert(status === 0, `${label}: expected exit 0, got ${status}:\n${stdout}`);
          assert(lines.length === 0, `${label}: expected no findings, got:\n${stdout}`);
        } else {
          assert(status === 1, `${label}: expected exit 1, got ${status}:\n${stdout}`);
          for (const needle of run.expectIncludes ?? []) {
            assert(stdout.includes(needle), `${label}: missing finding ${needle}:\n${stdout}`);
          }
          const expected = run.expectCount ?? (run.expectIncludes ?? []).length;
          assert(lines.length === expected,
            `${label}: expected ${expected} findings, got ${lines.length}:\n${stdout}`);
        }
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
console.log('[PASS] check-extracted-entries fixtures verified');
