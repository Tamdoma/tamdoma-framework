/**
 * family-membership resolver test (composition spine)
 *
 * Drives the real family-membership.ts CLI through Bun.spawnSync against the
 * committed composition-spine fixture pack. One check run per case proves the
 * numbered acceptance criteria: the happy spine resolves families/custom/
 * secondary with the stopsol decoy and generated-404 exclusions, each named
 * failure exits 1 with one {error, unit, producer, detail} object per failing
 * unit, the moved fixture keeps membership on the new family only, and the
 * oversized manifest's serialized work.items refuses batch-lane fit.
 *
 * Pure read: no writes, no network.
 */

import * as path from 'path';
import { expect, test } from 'bun:test';
import { loadCompositions, loadSecondary, loadWriterManifest, resolveFamilies } from '../../skills/_shared/scripts/family-membership';
import type { AssignmentError } from '../../skills/_shared/scripts/family-membership';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/family-membership.ts');
const batchLane = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');
const fixtureRoot = path.join(repoRoot, '.claude/hooks/tests/fixtures/composition-spine');

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe', env: { ...process.env } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function check(dir: string): RunResult {
  return run(['bun', script, 'check',
    '--compositions', path.join(dir, 'compositions'),
    '--writer-manifest', path.join(dir, 'writer-manifest.yaml'),
    '--secondary', path.join(dir, 'secondary.txt')]);
}

interface Sets { families: Record<string, string[]>; custom: string[]; secondary: string[] }

function parseErrors(r: RunResult): AssignmentError[] {
  const errors = JSON.parse(r.stdout) as AssignmentError[];
  for (const e of errors) {
    expect(typeof e.error === 'string' && e.error !== '', 'error field').toBe(true);
    expect(typeof e.unit === 'string' && e.unit !== '', 'unit field on ' + e.error).toBe(true);
    expect(['composer', 'planner', 'writer'].includes(e.producer), 'producer field on ' + e.error).toBe(true);
    expect(typeof e.detail === 'string' && e.detail !== '', 'detail field on ' + e.error).toBe(true);
  }
  return errors;
}

test('happy spine resolves the service family, one custom and one secondary unit', () => {
  const r = check(path.join(fixtureRoot, 'happy'));
  expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as Sets;
  expect(out.families.service).toEqual([
    'drain-cleaning', 'leak-detection', 'plumbing-repair', 'sewer-repair', 'water-heaters',
  ]);
  expect(out.custom).toEqual(['about']);
  expect(out.secondary).toEqual(['privacy']);
});

test('stopsol decoy: page_type matching the family type does not make a custom page a member', () => {
  const dir = path.join(fixtureRoot, 'happy');
  const result = resolveFamilies({
    compositions: loadCompositions(path.join(dir, 'compositions')),
    writerManifest: loadWriterManifest(path.join(dir, 'writer-manifest.yaml')),
    secondaryUnitIds: loadSecondary(path.join(dir, 'secondary.txt')),
  });
  if (result.ok === false) throw new Error('expected ok, got ' + JSON.stringify(result.errors));
  // about carries writer page_type: service yet stays custom — page_type never
  // decides membership.
  expect(result.custom).toContain('about');
  expect(result.families.service).not.toContain('about');
});

test('generated 404 census entry is excluded from assignment checks and output sets', () => {
  const r = check(path.join(fixtureRoot, 'happy'));
  expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as Sets;
  const all = [...out.custom, ...out.secondary, ...Object.values(out.families).flat()];
  expect(all).not.toContain('sitemap-404');
});

const NEGATIVES: { dir: string; errors: [string, string][] }[] = [
  { dir: 'family-member-no-writer-page', errors: [['FAMILY_MEMBER_NO_WRITER_PAGE', 'ghost-page']] },
  { dir: 'unassigned-page', errors: [['UNASSIGNED_PAGE', 'not-found']] },
  { dir: 'unit-no-artifact-no-assignment', errors: [['UNIT_NO_ARTIFACT_NO_ASSIGNMENT', 'missing-page']] },
  { dir: 'page-in-two-families', errors: [['PAGE_IN_TWO_FAMILIES', 'contested-page']] },
  { dir: 'custom-and-family', errors: [['CUSTOM_AND_FAMILY', 'claimed-twice']] },
  { dir: 'duplicate-unit-id', errors: [['DUPLICATE_UNIT_ID', 'dup-unit']] },
  {
    dir: 'duplicate-route',
    errors: [['DUPLICATE_ROUTE', 'page-a'], ['DUPLICATE_ROUTE', 'page-b']],
  },
  {
    dir: 'duplicate-route-trailing',
    errors: [
      ['DUPLICATE_ROUTE', 'page-a'], ['DUPLICATE_ROUTE', 'page-b'],
      ['DUPLICATE_ROUTE', 'root-a'], ['DUPLICATE_ROUTE', 'root-b'],
    ],
  },
  { dir: 'empty-family', errors: [['EMPTY_FAMILY', 'service']] },
];

for (const c of NEGATIVES) {
  test('negative ' + c.dir + ' fails with only the expected error objects', () => {
    const r = check(path.join(fixtureRoot, 'negative', c.dir));
    expect(r.code === 1, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
    const errors = parseErrors(r);
    expect(errors.map((e) => [e.error, e.unit])).toEqual(c.errors);
  });
}

test('duplicate-route-trailing detail names both raw routes', () => {
  const r = check(path.join(fixtureRoot, 'negative', 'duplicate-route-trailing'));
  expect(r.code).toBe(1);
  const errors = parseErrors(r);
  for (const e of errors.filter((x) => x.unit.startsWith('page-'))) {
    expect(e.detail, 'detail names the trailing-slash route').toContain('/dup/');
    expect(e.detail, 'detail names the bare route').toMatch(/\/dup(?![\w/])/);
  }
  for (const e of errors.filter((x) => x.unit.startsWith('root-'))) {
    expect(e.detail, 'detail names the double-slash root').toContain('//');
    expect(e.detail, 'detail names the bare root').toMatch(/\/(?!\w)/);
  }
});

test('route forms that differ only in case, .html or /index are not folded', () => {
  const r = check(path.join(fixtureRoot, 'route-forms-distinct'));
  expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
});

test('unassigned-page fixture is also the markerless-404 case', () => {
  const r = check(path.join(fixtureRoot, 'negative', 'unassigned-page'));
  expect(r.code).toBe(1);
  const errors = parseErrors(r);
  // no generated: marker, existing artifact -> UNASSIGNED_PAGE (not the
  // no-artifact error and not skipped).
  expect(errors).toHaveLength(1);
  expect(errors[0]?.error).toBe('UNASSIGNED_PAGE');
  expect(errors[0]?.unit).toBe('not-found');
});

test('moved member lists under the new family only', () => {
  const r = check(path.join(fixtureRoot, 'moved'));
  expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as Sets;
  expect(out.families.service).toEqual(['drain-cleaning', 'water-heaters']);
  expect(out.families.location).toEqual(['plumbing-repair']);
});

test('oversized template members[] refuses batch-lane fit with a reason= line', () => {
  const dir = path.join(fixtureRoot, 'oversized');
  const r = run(['bun', batchLane, 'fit',
    path.join(dir, 'manifest.yaml'),
    path.join(dir, '_batch-assignments.candidate.yaml'),
    'design-compose-batch']);
  expect(r.code).not.toBe(0);
  const m = /reason=(\S+).*pages_needed=\d+ max_pages=10/.exec(r.stderr);
  expect(m !== null, 'no reason= refusal line in stderr: ' + r.stderr).toBe(true);
  expect(['context-over-limit', 'unit-over-limit']).toContain(m?.[1] ?? '');
});
