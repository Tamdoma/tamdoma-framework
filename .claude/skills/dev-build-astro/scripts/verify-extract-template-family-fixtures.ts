#!/usr/bin/env bun
/**
 * verify-extract-template-family-fixtures.ts — fixture runner for extract-template-family.ts.
 *
 * Each case dir under test/extract-template-family-fixtures/ holds:
 *   fixture.json     — families to run, expected outputs, absent files, expected halt text
 *   writer/          — writer deliverable markdown (the runner derives writer-manifest.yaml from it)
 *   compositions/    — template-composition-v1 JSON per family; its pages[] becomes --members
 *   meta-lookup.json — optional route-keyed meta lookup
 *   expected/        — golden data files (pass cases)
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
const coverageVerifier = join(SCRIPT_DIR, 'verify-composition-coverage.js');

interface FamilyRun {
  family: string;
  composition: string;
  expectStatus: 'pass' | 'fail';
  expectIncludes?: string[];
}

interface Fixture {
  families: FamilyRun[];
  metaLookup?: boolean;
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
    '--out', join(root, 'project'),
  ];
  if (fixture.metaLookup === true) args.push('--meta-lookup', join(root, 'meta-lookup.json'));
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
  writeWriterManifest(join(root, 'writer'));
  const metaLookupSource = join(fixtureDir, 'meta-lookup.json');
  if (existsSync(metaLookupSource)) cpSync(metaLookupSource, join(root, 'meta-lookup.json'));

  for (const run of fixture.families) {
    const first = runExtraction(root, fixture, run);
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

// Membership-scoped coverage: a data file whose slug is not in the template
// composition's pages[] is stale and must fail strict coverage.
{
  const root = mkdtempSync(join(tmpdir(), 'extract-template-family-stale-member-'));
  try {
    const compositionDir = join(root, 'compositions');
    const templatesDir = join(compositionDir, 'templates');
    const dataDir = join(root, 'project', 'src', 'data', 'services');
    for (const dir of [templatesDir, dataDir]) mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(templatesDir, 'service.json'),
      JSON.stringify({
        $schema: 'template-composition-v1',
        templateType: 'service',
        pages: ['plumbing'],
        contentArea: { sections: [{ order: 1, component: 'comp-hero-service', shape: 'hero', content_mapping: 'hero' }] },
      })
    );
    writeFileSync(
      join(dataDir, 'plumbing.json'),
      JSON.stringify({ hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-hero-service', blocks: [] } })
    );
    writeFileSync(join(dataDir, 'moved.json'), JSON.stringify({}));
    const result = spawnSync('node', [
      coverageVerifier,
      '--project-path', join(root, 'project'),
      '--composition-maps-path', compositionDir,
    ], { cwd: repoRoot, encoding: 'utf8' });
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    try {
      assert(result.status !== 0, 'stale member fixture expected non-zero coverage exit');
      assert(
        output.includes('moved.json') && output.includes('not in composition pages[]'),
        `stale member fixture expected a pages[] violation naming moved.json\n${output}`
      );
      console.log('[PASS] coverage scopes data files to composition.pages[] (stale member rejected)');
    } catch (error) {
      failures += 1;
      console.error(`[FAIL] stale member coverage: ${error instanceof Error ? error.message : String(error)}`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

if (failures > 0) process.exit(1);
console.log('[PASS] extract-template-family fixtures verified');
