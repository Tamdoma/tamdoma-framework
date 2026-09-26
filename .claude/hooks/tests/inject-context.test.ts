/**
 * inject-context.ts Test
 *
 * Covers the skill-lane injector contract:
 * - direct-mode handoff resolves the `default` route and prints
 *   Principles/Quick reference/Library/Subroutine sections in order
 * - blueprint handoff resolves the phase's declared subroutine list via `default`
 * - unknown route, unknown phase, and missing listed files exit non-zero
 * - dev-build-astro `default` prints only `always` + route-mapped libraries,
 *   never the `targets.full` set
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'inject-context-spec-'));

function writeHandoff(body: Record<string, unknown>): string {
  const file = path.join(specRoot, `handoff-${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(file, JSON.stringify({ $schema: 'handoff-v1', mode: 'direct', inputs: {}, outputs: {}, ...body }));
  return file;
}

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[]): RunResult {
  const proc = Bun.spawnSync(['bun', script, ...args], {
    env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return {
    code: proc.exitCode,
    stdout: proc.stdout.toString(),
    stderr: proc.stderr.toString(),
  };
}

const sectionTitles = (stdout: string): string[] =>
  stdout.split(/\n---\n+/).map((s) => s.split('\n')[0].trim()).filter((l) => l.startsWith('## '));

test('direct-mode handoff resolves default route with ordered sections', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles[0] === '## Handoff', `first section is Handoff, got ${titles[0]}`).toBeTruthy();
  expect(titles.includes('## Quick reference'), 'missing Quick reference').toBeTruthy();
  expect(titles.includes('## Subroutine: phases/whole-skill-default'), 'missing default subroutine').toBeTruthy();
});

test('default route prints always + route-mapped libraries, not targets.full', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['arch-create-ia', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const libs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Library:'));
  expect(libs.includes('## Library: libraries/location-page-guide.md'), `missing route-mapped library: ${libs.join(', ')}`).toBeTruthy();
  expect(libs.includes('## Library: libraries/geo-hierarchy-guide.md'), 'missing route-mapped library').toBeTruthy();
  expect(!libs.includes('## Library: libraries/content-hub-guide.md'), 'targets.full-only library leaked into default route').toBeTruthy();
  expect(!libs.includes('## Library: libraries/ecommerce-ia-guide.md'), 'targets.full-only library leaked into default route').toBeTruthy();
});

test('dev-build-astro default route prints exactly always + route-mapped libraries', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const libs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Library:')).sort();
  const expected = [
    '## Library: libraries/astro-syntax-quickref.md',
    '## Library: libraries/content-collections-guide.md',
    '## Library: libraries/content-separation-patterns.md',
    '## Library: libraries/csp-security-guide.md',
    '## Library: libraries/islands-patterns.md',
    '## Library: libraries/middleware-auth-patterns.md',
    '## Library: libraries/mockup-to-components-guide.md',
    '## Library: libraries/performance-checklist.md',
    '## Library: libraries/seo-structured-data.md',
    '## Library: libraries/schema-graph-rendering.md',
    '## Library: libraries/tailwind-integration.md',
    '## Library: libraries/testing-setup.md',
    '## Library: libraries/view-transitions-guide.md',
  ].sort();
  expect(JSON.stringify(libs) === JSON.stringify(expected), `library set mismatch:\n  got ${libs.join(', ')}`).toBeTruthy();
});

test('blueprint handoff resolves phase to its declared list via default', () => {
  const handoff = writeHandoff({
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'information-architecture',
    objective: 'test',
  });
  const r = run(['arch-create-ia', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const subs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Subroutine:'));
  expect(subs.includes('## Subroutine: detection/business-type'), `missing local-business IA subroutine: ${subs.join(', ')}`).toBeTruthy();
  expect(!subs.includes('## Subroutine: detection/ecommerce-model'), 'ecommerce subroutine leaked into local-business default').toBeTruthy();
});

test('explicit route arg overrides blueprint resolution', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff, 'targeted']);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  expect(sectionTitles(r.stdout).includes('## Subroutine: targeted/apply-change'), 'missing targeted subroutine').toBeTruthy();
});

test('unknown route exits non-zero naming the route', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff, 'bogus-route']);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes('bogus-route'), `stderr should name the route: ${r.stderr}`).toBeTruthy();
});

test('unknown blueprint phase exits non-zero naming the phase', () => {
  const handoff = writeHandoff({
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'nonexistent-phase',
    objective: 'test',
  });
  const r = run(['arch-create-ia', handoff]);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes('nonexistent-phase'), `stderr should name the phase: ${r.stderr}`).toBeTruthy();
});

test('missing handoff file exits non-zero with the path', () => {
  const r = run(['dev-build-astro', '/.spec/does-not-exist.json']);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes('does-not-exist.json'), `stderr should name the path: ${r.stderr}`).toBeTruthy();
});

test('malformed handoff file exits non-zero naming the path', () => {
  const file = path.join(specRoot, `malformed-${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(file, '{ not valid json');
  const r = run(['dev-build-astro', file]);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes(file), `stderr should name the path: ${r.stderr}`).toBeTruthy();
});


test('batch mode emits parent kit, libraries, and only present unit types', () => {
  const handoff = writeHandoff({
    blueprint: 'nonexistent-blueprint',
    phase: 'nonexistent-phase',
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'service-page', path: '/a.md', spec_path: '/s1.yaml', output_path: '/o1.md' },
        { unit_id: 'u2', unit_type: 'service-page', path: '/b.md', spec_path: '/s2.yaml', output_path: '/o2.md' },
        { unit_id: 'u3', unit_type: 'location-page', path: '/c.md', spec_path: '/s3.yaml', output_path: '/o3.md' },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles[0] === '## Handoff', `first section is Handoff, got ${titles[0]}`).toBeTruthy();
  expect(titles.includes('## Quick reference'), 'missing parent Quick reference').toBeTruthy();
  expect(titles.includes('## Contracts'), 'missing parent Contracts').toBeTruthy();
  expect(titles.includes('## Library: ../_shared/libraries/humanizer-contract/INDEX.md'), 'missing batch library').toBeTruthy();
  expect(titles.includes('## Library: libraries/humanizer-seo-reconciliation.md'), 'missing batch library').toBeTruthy();
  const subs = titles.filter((t) => t.startsWith('## Subroutine:'));
  expect(JSON.stringify(subs) === JSON.stringify(['## Subroutine: units/service-page', '## Subroutine: units/location-page'])).toBeTruthy();
});

test('batch mode emits repair subroutine for repair.kind present', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'core-about', path: '/a.md', spec_path: '/s1.yaml', output_path: '/o1.md' },
        { unit_id: 'r1', unit_type: 'service-page', path: '/b.md', spec_path: '/s2.yaml', output_path: '/o2.md', repair: { kind: 'missing_sections', items: ['geo-areas'] } },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const subs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Subroutine:'));
  expect(subs.includes('## Subroutine: targeted/missing-sections'), `missing repair subroutine: ${subs.join(', ')}`).toBeTruthy();
  expect(subs.includes('## Subroutine: units/core-about'), `missing unit subroutine: ${subs.join(', ')}`).toBeTruthy();
});

test('batch handoff without work.items halts naming the code', () => {
  const handoff = writeHandoff({ objective: 'test' });
  const r = run(['write-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-missing-work-items'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
});

test('batch unit with unmapped unit_type halts naming code and unit id', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'not-a-real-type', spec_path: '/s1.yaml', path: '/a.md', output_path: '/o1.md' },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-unmapped-unit-type'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('u1'), `stderr should name the unit id: ${r.stderr}`).toBeTruthy();
});

test('batch repair unit with unmapped kind halts naming code and unit id', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'r1', unit_type: 'service-page', spec_path: '/s2.yaml', path: '/b.md', output_path: '/o2.md', repair: { kind: 'not_a_kind', items: [] } },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-unmapped-repair-kind'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('r1'), `stderr should name the unit id: ${r.stderr}`).toBeTruthy();
});

test('batch unit missing a per-mode reads key halts naming code, unit, mode, key', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'service-page', path: '/a.md', output_path: '/o1.md' },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-missing-read'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('u1'), `stderr should name the unit id: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('mode create'), `stderr should name the mode: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('spec_path'), `stderr should name the key: ${r.stderr}`).toBeTruthy();
});

test('batch mode derivation order is repair then review_only then create', () => {
  const mk = (items: Record<string, unknown>[]): string =>
    writeHandoff({ work: { items } });

  const repairFirst = run(['write-batch', mk([
    { unit_id: 'm1', unit_type: 'service-page', spec_path: '/s.yaml', review_only: true, repair: { kind: 'violations', items: ['x'] } },
  ])]);
  expect(repairFirst.code !== 0, `expected non-zero exit, got ${repairFirst.code}`).toBeTruthy();
  expect(repairFirst.stderr.includes('batch-missing-read'), `stderr should name the code: ${repairFirst.stderr}`).toBeTruthy();
  expect(repairFirst.stderr.includes('mode repair'), `repair wins over review_only: ${repairFirst.stderr}`).toBeTruthy();
  expect(!repairFirst.stderr.includes('mode review'), `review must not shadow repair: ${repairFirst.stderr}`).toBeTruthy();

  const reviewSecond = run(['write-batch', mk([
    { unit_id: 'm2', unit_type: 'service-page', spec_path: '/s.yaml', review_only: true },
  ])]);
  expect(reviewSecond.code !== 0, `expected non-zero exit, got ${reviewSecond.code}`).toBeTruthy();
  expect(reviewSecond.stderr.includes('mode review'), `review_only wins over create: ${reviewSecond.stderr}`).toBeTruthy();
  expect(!reviewSecond.stderr.includes('mode create'), `create must not shadow review: ${reviewSecond.stderr}`).toBeTruthy();

  const createLast = run(['write-batch', mk([
    { unit_id: 'm3', unit_type: 'service-page', path: '/a.md' },
  ])]);
  expect(createLast.code !== 0, `expected non-zero exit, got ${createLast.code}`).toBeTruthy();
  expect(createLast.stderr.includes('mode create'), `plain unit derives create: ${createLast.stderr}`).toBeTruthy();
});

test('batch mode injects parent docs declarations only when parent declares docs', () => {
  const docsHandoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'p1', unit_type: 'page', path: '/a.md', spec_path: '/s1.yaml', output_path: '/o1.md' },
      ],
    },
  });
  const r = run(['dev-assemble-batch', docsHandoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles.includes('## Docs declarations'), `missing Docs declarations: ${titles.join(', ')}`).toBeTruthy();
  for (const lib of ['astro', 'svelte', 'tailwindcss', '@astrojs/sitemap']) {
    expect(r.stdout.includes(`library: ${lib}`), `missing docs entry for ${lib}`).toBeTruthy();
  }
  const docsIdx = titles.indexOf('## Docs declarations');
  const firstSub = titles.findIndex((t) => t.startsWith('## Subroutine:'));
  const lastLib = titles.map((t, i) => (t.startsWith('## Library:') ? i : -1)).filter((i) => i >= 0).pop() ?? -1;
  expect(docsIdx > lastLib, 'Docs declarations should come after library sections').toBeTruthy();
  expect(firstSub === -1 || docsIdx < firstSub, 'Docs declarations should come before subroutine sections').toBeTruthy();

  const plainHandoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'service-page', path: '/a.md', spec_path: '/s1.yaml', output_path: '/o1.md' },
      ],
    },
  });
  const r2 = run(['write-batch', plainHandoff]);
  expect(r2.code === 0, `expected exit 0, got ${r2.code}: ${r2.stderr}`).toBeTruthy();
  expect(!sectionTitles(r2.stdout).includes('## Docs declarations'), 'unexpected Docs declarations for parent without docs:').toBeTruthy();
});

test('batch mode missing mapped file exits non-zero', () => {
  const handoff = writeHandoff({
    work: { items: [{ unit_id: 'r1', path: '/a.md', output_path: '/o.md', repair: { kind: 'violations', items: ['x'] } }] },
  });
  const violations = path.join(repoRoot, '.claude/skills/write-content/subroutines/targeted/violations.md');
  const moved = violations + '.test-moved';
  fs.renameSync(violations, moved);
  try {
    const r = run(['write-batch', handoff]);
    expect(r.code !== 0, 'expected non-zero exit for missing mapped file').toBeTruthy();
    expect(r.stderr.includes('targeted/violations'), `stderr should name the missing file: ${r.stderr}`).toBeTruthy();
  } finally {
    fs.renameSync(moved, violations);
  }
});
