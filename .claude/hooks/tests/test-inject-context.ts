#!/usr/bin/env bun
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
import { test, finish } from './harness/test-harness';
import { assert } from './harness/asserts';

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
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`);
  const titles = sectionTitles(r.stdout);
  assert(titles[0] === '## Principles', `first section is Principles, got ${titles[0]}`);
  assert(titles.includes('## Quick reference'), 'missing Quick reference');
  assert(titles.includes('## Subroutine: phases/whole-skill-default'), 'missing default subroutine');
});

test('default route prints always + route-mapped libraries, not targets.full', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['arch-create-ia', handoff]);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`);
  const libs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Library:'));
  assert(libs.includes('## Library: libraries/location-page-guide.md'), `missing route-mapped library: ${libs.join(', ')}`);
  assert(libs.includes('## Library: libraries/geo-hierarchy-guide.md'), 'missing route-mapped library');
  assert(!libs.includes('## Library: libraries/content-hub-guide.md'), 'targets.full-only library leaked into default route');
  assert(!libs.includes('## Library: libraries/ecommerce-ia-guide.md'), 'targets.full-only library leaked into default route');
});

test('dev-build-astro default route prints exactly always + route-mapped libraries', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff]);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`);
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
  assert(JSON.stringify(libs) === JSON.stringify(expected), `library set mismatch:\n  got ${libs.join(', ')}`);
});

test('blueprint handoff resolves phase to its declared list via default', () => {
  const handoff = writeHandoff({
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'information-architecture',
    objective: 'test',
  });
  const r = run(['arch-create-ia', handoff]);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`);
  const subs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Subroutine:'));
  assert(subs.includes('## Subroutine: detection/business-type'), `missing local-business IA subroutine: ${subs.join(', ')}`);
  assert(!subs.includes('## Subroutine: detection/ecommerce-model'), 'ecommerce subroutine leaked into local-business default');
});

test('explicit route arg overrides blueprint resolution', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff, 'targeted']);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`);
  assert(sectionTitles(r.stdout).includes('## Subroutine: targeted/apply-change'), 'missing targeted subroutine');
});

test('unknown route exits non-zero naming the route', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff, 'bogus-route']);
  assert(r.code !== 0, 'expected non-zero exit');
  assert(r.stderr.includes('bogus-route'), `stderr should name the route: ${r.stderr}`);
});

test('unknown blueprint phase exits non-zero naming the phase', () => {
  const handoff = writeHandoff({
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'nonexistent-phase',
    objective: 'test',
  });
  const r = run(['arch-create-ia', handoff]);
  assert(r.code !== 0, 'expected non-zero exit');
  assert(r.stderr.includes('nonexistent-phase'), `stderr should name the phase: ${r.stderr}`);
});

test('missing handoff file exits non-zero with the path', () => {
  const r = run(['dev-build-astro', '/.spec/does-not-exist.json']);
  assert(r.code !== 0, 'expected non-zero exit');
  assert(r.stderr.includes('does-not-exist.json'), `stderr should name the path: ${r.stderr}`);
});

finish();
