#!/usr/bin/env bun
/**
 * verify-extract-template-family-fixtures.ts — fixture runner for extract-template-family.ts.
 *
 * Each case dir under test/extract-template-family-fixtures/ holds:
 *   fixture.json     — families to run, expected outputs, absent files, expected halt text
 *   writer/          — writer deliverable markdown (the runner derives writer-manifest.yaml from it)
 *   compositions/    — template-composition-v1 JSON per family; its pages[] becomes --members
 *                      (compositions/assignment-manifest.json is passed via --assignment-manifest)
 *   meta-mapping.md — optional SEO plan meta mapping (Quick Reference table)
 *   site-media-map.json / _component-map.json — optional image-fold inputs; write-mode runs
 *                      always pass both flags, and the runner writes empty stubs when the
 *                      fixture lacks them so required-flag validation still exercises.
 *                      A family run carrying "noFold": true skips the fold flags entirely.
 *   expected/        — golden data files (pass cases)
 *
 * A family run carrying "check": true spawns with --check instead of --out and
 * asserts expectStatus/expectIncludes the same way; it never touches expected/.
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { dump } from 'js-yaml';

const SCRIPT_DIR = import.meta.dir;
const repoRoot = join(SCRIPT_DIR, '..', '..', '..', '..');
const fixtureRoot = process.env.EXTRACT_TEMPLATE_FAMILY_FIXTURE_ROOT || join(SCRIPT_DIR, '..', 'test', 'extract-template-family-fixtures');
const script = join(SCRIPT_DIR, 'extract-template-family.ts');

interface FamilyRun {
  family: string;
  composition: string;
  expectStatus: 'pass' | 'fail';
  expectIncludes?: string[];
  expectMisfitCounts?: Record<string, number>;
  check?: boolean;
  noFold?: boolean;
}

interface Fixture {
  families: FamilyRun[];
  metaMapping?: boolean;
  expectedFiles?: string[];
  absentFiles?: string[];
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function readFixture(name: string): Fixture {
  return JSON.parse(readFileSync(join(fixtureRoot, name, 'fixture.json'), 'utf8')) as Fixture;
}

function frontmatterScalar(file: string, key: string): string {
  const match = readFileSync(file, 'utf8').match(new RegExp('^' + key + ':\\s*(.+)$', 'm'));
  return match === null ? '' : match[1].trim();
}

function writeWriterManifest(writerDir: string): string {
  const units = walkFiles(writerDir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => ({
      unit_id: frontmatterScalar(f, 'slug'),
      path: relative(writerDir, f),
      route: frontmatterScalar(f, 'route'),
      status: 'complete',
      page_type: frontmatterScalar(f, 'page_type'),
    }));
  const manifest = join(writerDir, 'manifest.yaml');
  writeFileSync(manifest, dump({ blueprint: 'fixture', units }));
  return manifest;
}

function runExtraction(root: string, fixture: Fixture, run: FamilyRun): { status: number; output: string } {
  const compositionPath = join(root, 'compositions', run.composition);
  const composition = JSON.parse(readFileSync(compositionPath, 'utf8')) as { pages?: string[] };
  assert(
    Array.isArray(composition.pages) && composition.pages.length > 0,
    `${run.composition}: fixture compositions must list resolved member unit_ids in pages[]`
  );
  const membersPath = join(root, `members-${run.family}.json`);
  writeFileSync(membersPath, JSON.stringify(composition.pages, null, 2));
  const args = [
    script,
    '--family', run.family,
    '--composition', compositionPath,
    '--members', membersPath,
    '--writer-manifest', join(root, 'writer', 'manifest.yaml'),
    '--writer', join(root, 'writer'),
  ];
  if (run.check === true) {
    args.push('--check');
  } else {
    args.push('--out', join(root, 'project'));
    if (run.noFold !== true) {
      args.push('--site-media-map', join(root, 'site-media-map.json'));
      args.push('--component-map', join(root, '_component-map.json'));
      const assignmentManifest = join(root, 'compositions', 'assignment-manifest.json');
      if (existsSync(assignmentManifest)) args.push('--assignment-manifest', assignmentManifest);
    }
  }
  if (fixture.metaMapping === true) args.push('--meta-mapping', join(root, 'meta-mapping.md'));
  const result = spawnSync('bun', args, { cwd: repoRoot, encoding: 'utf8' });
  return { status: result.status ?? -1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

function walkFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full));
    else if (ent.isFile()) out.push(full);
  }
  return out.sort();
}

let failures = 0;
for (const name of readdirSync(fixtureRoot, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort()) {
 try {
  const fixtureDir = join(fixtureRoot, name);
  const fixture = readFixture(name);
  const root = mkdtempSync(join(tmpdir(), `extract-template-family-${name}-`));
  for (const dir of ['writer', 'compositions', 'expected']) {
    const source = join(fixtureDir, dir);
    if (existsSync(source)) cpSync(source, join(root, dir), { recursive: true });
  }
  for (const file of ['site-media-map.json', '_component-map.json']) {
    const source = join(fixtureDir, file);
    if (existsSync(source)) cpSync(source, join(root, file));
  }
  if (!existsSync(join(root, 'site-media-map.json'))) {
    writeFileSync(join(root, 'site-media-map.json'), '{"schema":"site-media-map-v1","entries":{},"video_groups":{},"files":{}}');
  }
  if (!existsSync(join(root, '_component-map.json'))) {
    writeFileSync(join(root, '_component-map.json'), '{"$schema":"component-map-v1","components":{}}');
  }
  writeWriterManifest(join(root, 'writer'));
  const metaMappingSource = join(fixtureDir, 'meta-mapping.md');
  if (existsSync(metaMappingSource)) cpSync(metaMappingSource, join(root, 'meta-mapping.md'));

  for (const run of fixture.families) {
    const first = runExtraction(root, fixture, run);
    for (const [code, expectedCount] of Object.entries(run.expectMisfitCounts ?? {})) {
      const count = first.output.split('\n').filter((line) => line.startsWith(`PAGE_DATA_MISFIT ${code} `)).length;
      assert(count === expectedCount, `${name}/${run.family} expected ${expectedCount} ${code} reports, got ${count}\n${first.output}`);
    }
    if (run.check === true) {
      if (run.expectStatus === 'fail') {
        assert(first.status !== 0, `${name}/${run.family} expected non-zero exit\n${first.output}`);
      } else {
        assert(first.status === 0, `${name}/${run.family} expected exit 0\n${first.output}`);
      }
      for (const expected of run.expectIncludes ?? []) {
        assert(
          first.output.includes(expected),
          `${name}/${run.family} expected output to include ${expected}\n${first.output}`
        );
      }
      continue;
    }
    if (run.expectStatus === 'fail') {
      assert(first.status !== 0, `${name}/${run.family} expected non-zero exit\n${first.output}`);
      for (const expected of run.expectIncludes ?? []) {
        assert(
          first.output.includes(expected),
          `${name}/${run.family} expected output to include ${expected}\n${first.output}`
        );
      }
      continue;
    }
    assert(first.status === 0, `${name}/${run.family} expected exit 0\n${first.output}`);
    const snapshot = new Map(
      walkFiles(join(root, 'project')).map((f) => [f, readFileSync(f, 'utf8')])
    );
    const second = runExtraction(root, fixture, run);
    assert(second.status === 0, `${name}/${run.family} second run expected exit 0\n${second.output}`);
    const rerun = walkFiles(join(root, 'project'));
    assert(
      rerun.length === snapshot.size && rerun.every((f) => snapshot.get(f) === readFileSync(f, 'utf8')),
      `${name}/${run.family} outputs are not deterministic across runs`
    );
  }

  for (const rel of fixture.expectedFiles ?? []) {
    const produced = join(root, 'project', rel);
    const golden = join(root, 'expected', rel);
    assert(existsSync(produced), `${name}: expected output ${rel} was not produced`);
    assert(
      readFileSync(produced, 'utf8') === readFileSync(golden, 'utf8'),
      `${name}: output ${rel} differs from expected golden\n--- produced ---\n${readFileSync(produced, 'utf8')}`
    );
  }
  for (const rel of fixture.absentFiles ?? []) {
    assert(
      !existsSync(join(root, 'project', rel)),
      `${name}: ${rel} must not be produced (CUSTOM pages are not script-extracted)`
    );
  }
  rmSync(root, { recursive: true, force: true });
  console.log(`[PASS] ${name}`);
 } catch (error) {
  failures += 1;
  console.error(`[FAIL] ${name}: ${error instanceof Error ? error.message : String(error)}`);
 }
}

// The stale-member coverage case was deleted: an unbound leftover data file
// is not a coverage defect under declared membership (its old harm — a
// folder file standing in as family coverage — cannot occur once members
// bind through .page-map.json unit_id entries). See leaf composition-page-map.
if (failures > 0) process.exit(1);
console.log('[PASS] extract-template-family fixtures verified');
