#!/usr/bin/env bun
/**
 * verify-check-extracted-entries-fixtures.ts — fixture runner for check-extracted-entries.js.
 *
 * Each case dir under test/check-extracted-entries/ holds literal inputs:
 *   fixture.json       — description + runs[] ({data, log, expectStatus, expectIncludes, expectCount, expectEvidence})
 *                        + optional fixture fields, each defaulting to the layout above:
 *                          "composition"     — file or dir under the fixture root, default composition.json
 *                          "component_map"   — component map file under the fixture root, default component-map.json
 *                          "component_root"  — component root under the fixture root, default the fixture root
 *                          "secondary"       — secondary-unit list file under the fixture root; when it
 *                                              exists it is passed as --secondary
 *                          "writer"          — writer dir; when declared, resolved against the fixture dir
 *                                              when that path exists there, else against the copied root
 *                          "writer_manifest" — same resolution rule as "writer"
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
  expectEvidence?: string[];
}

interface Fixture {
  description: string;
  runs: FixtureRun[];
  composition?: string;
  component_map?: string;
  component_root?: string;
  secondary?: string;
  writer?: string;
  writer_manifest?: string;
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
    // Runs read the copy; a fixture-relative input that is not inside the case
    // dir (a shared writer dir) is read in place.
    const resolvedInput = (value: string): string => {
      if (value.startsWith('/')) return value;
      const inFixture = join(fixtureDir, value);
      return existsSync(inFixture) ? inFixture : join(root, value);
    };
    try {
      cpSync(fixtureDir, root, { recursive: true });
      for (const run of fixture.runs) {
        const cliArgs = [
          script,
          '--data', join(root, run.data),
          '--writer', fixture.writer ? resolvedInput(fixture.writer) : join(root, 'writer'),
          '--writer-manifest', fixture.writer_manifest
            ? resolvedInput(fixture.writer_manifest)
            : join(root, 'writer-manifest.yaml'),
          '--composition', join(root, fixture.composition ?? 'composition.json'),
          '--component-map', join(root, fixture.component_map ?? 'component-map.json'),
          '--manifest', join(root, 'manifest.yaml'),
          '--log', join(root, run.log),
          '--asset-root', root,
          '--component-root', fixture.component_root ? join(root, fixture.component_root) : root,
        ];
        if (existsSync(join(root, 'ia.md'))) cliArgs.push('--ia', join(root, 'ia.md'));
        if (fixture.secondary && existsSync(join(root, fixture.secondary))) {
          cliArgs.push('--secondary', join(root, fixture.secondary));
        }
        const result = spawnSync('bun', cliArgs, { cwd: repoRoot, encoding: 'utf8' });
        const status = result.status ?? -1;
        const stdout = (result.stdout ?? '').trim();
        const stderr = (result.stderr ?? '').trim();
        const lines = stdout.length === 0 ? [] : stdout.split('\n');
        const blocking = lines.filter((line) => !line.startsWith('EVIDENCE '));
        const evidence = lines.filter((line) => line.startsWith('EVIDENCE '));
        const label = `${name} ${run.data} ${run.log}`;
        assert(stderr.length === 0, `${label}: stderr must be empty (no HALT):\n${stderr}`);
        for (const needle of run.expectEvidence ?? []) {
          assert(evidence.some((line) => line.includes(needle)),
            `${label}: missing evidence ${needle}:\n${stdout}`);
        }
        if (run.expectEvidence !== undefined) {
          assert(evidence.length === run.expectEvidence.length,
            `${label}: expected ${run.expectEvidence.length} evidence lines, got ${evidence.length}:\n${stdout}`);
        }
        if (run.expectStatus === 'pass') {
          assert(status === 0, `${label}: expected exit 0, got ${status}:\n${stdout}`);
          assert(blocking.length === 0, `${label}: expected no findings, got:\n${stdout}`);
        } else {
          assert(status === 1, `${label}: expected exit 1, got ${status}:\n${stdout}`);
          for (const needle of run.expectIncludes ?? []) {
            assert(blocking.some((line) => line.includes(needle)),
              `${label}: missing finding ${needle}:\n${stdout}`);
          }
          const expected = run.expectCount ?? (run.expectIncludes ?? []).length;
          assert(blocking.length === expected,
            `${label}: expected ${expected} findings, got ${blocking.length}:\n${stdout}`);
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
