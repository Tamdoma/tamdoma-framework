/**
 * page-reviews-carriage.test.ts
 *
 * Proves carry-page-reviews.ts (prep Step 5d) copies each route row of
 * customers/google-reviews-by-page.md into that route's spec inputs.reviews
 * byte for byte, keeps pool and note rows out of every spec, gives every spec
 * [] when it has no rows or the record is absent, stops with exit 1 naming the
 * label and the record path while writing nothing, and in Rewrite Mode checks
 * labels against every spec while writing only the selected ones.
 *
 * Every reviewer, quote and business name here is synthetic.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import { CORE_SCHEMA, dump, load } from 'js-yaml';

const REPO_ROOT: string = path.resolve(import.meta.dir, '..', '..', '..');
const SCRIPT: string = path.join(REPO_ROOT, '.claude', 'skills', 'write-content', 'scripts', 'carry-page-reviews.ts');
const TEMP: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'page-reviews-carriage-')));

afterAll(() => fs.rmSync(TEMP, { recursive: true, force: true }));

type Review = { reviewer: string; stars: number; quote: string; source: string };
type Spec = { unit_id: string; unit_type: string; route: string; inputs: { seo: { title: string }; reviews?: Review[] } };
type Run = { exitCode: number; stdout: string; stderr: string };
type Site = { root: string; record: string; specs: string };

const SPECS: Spec[] = [
  { unit_id: 'alden-ny', unit_type: 'location-page', route: '/locations/alden-ny/', inputs: { seo: { title: 'Alden' } } },
  { unit_id: 'ant-control', unit_type: 'service-page', route: '/services/ant-control/', inputs: { seo: { title: 'Ants' } } },
  // A stale row from an earlier run: the step replaces it, never merges into it.
  {
    unit_id: 'homepage',
    unit_type: 'core-homepage',
    route: '/',
    inputs: { seo: { title: 'Home' }, reviews: [{ reviewer: 'Stale Row', stars: 3, quote: 'From an earlier run.', source: 'old' }] }
  }
];

// Quotes with the characters a YAML round trip or a body parser could alter.
const ALDEN_FIRST: Review = {
  reviewer: 'Corin V.',
  stars: 5,
  quote: 'Dr. Lena Park at Harbor Light Studio said: no "fuss" — 100% gone #1  (twice), café-level calm.',
  source: 'https://maps.example.test/review/aaa111'
};
const ALDEN_SECOND: Review = { reviewer: 'Pell, Avery', stars: 4, quote: "Came back 'twice'; quick.", source: 'operator chat 2026-11-11' };
const ANTS: Review = { reviewer: 'Juno Q.', stars: 1, quote: 'Late, but the ants are gone.', source: 'https://maps.example.test/review/bbb222' };

const row = (label: string, review: Review): string =>
  `- ${label}: ${review.reviewer}, ${review.stars} stars: "${review.quote}" (source: ${review.source})`;

const RECORD_LINES: string[] = [
  '# Google reviews by page',
  '',
  '## Facts',
  '',
  row('/locations/alden-ny/', ALDEN_FIRST),
  row('Pool ant control', { reviewer: 'Rhea T.', stars: 5, quote: 'Pool row, never on a page.', source: 'https://maps.example.test/review/ccc333' }),
  '- Note: do not quote the Harlow Street review; owner asked.',
  row('/services/ant-control/', ANTS),
  row('/locations/alden-ny/', ALDEN_SECOND)
];

let siteCount = 0;

function site(recordLines: string[] | null, specs: Spec[] = SPECS): Site {
  siteCount += 1;
  const root: string = path.join(TEMP, `site-${siteCount}`);
  const specDir: string = path.join(root, 'specs');
  const business: string = path.join(root, 'business', 'customers');
  fs.mkdirSync(specDir, { recursive: true });
  fs.mkdirSync(business, { recursive: true });
  for (const spec of specs) fs.writeFileSync(path.join(specDir, `${spec.unit_id}.yaml`), dump(spec, { lineWidth: -1 }));
  fs.writeFileSync(path.join(specDir, 'internal-links.yaml'), 'links: []\n');
  fs.writeFileSync(path.join(specDir, '_batch-assignments.candidate.yaml'), 'batches: []\n');
  const record: string = path.join(business, 'google-reviews-by-page.md');
  if (recordLines !== null) fs.writeFileSync(record, recordLines.join('\n') + '\n');
  return { root, record, specs: specDir };
}

const run = (s: Site, unitIds: string[] = []): Run => {
  const proc = Bun.spawnSync(['bun', SCRIPT, '--record', s.record, '--specs', s.specs, ...unitIds], { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' });
  return { exitCode: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};

const reviewsOf = (s: Site, unitId: string): Review[] | undefined =>
  (load(fs.readFileSync(path.join(s.specs, `${unitId}.yaml`), 'utf8'), { schema: CORE_SCHEMA }) as Spec).inputs.reviews;

const snapshot = (s: Site): Record<string, string> =>
  Object.fromEntries(fs.readdirSync(s.specs).sort().map((name): [string, string] => [name, fs.readFileSync(path.join(s.specs, name), 'utf8')]));

describe('carry-page-reviews', () => {
  test('route rows land on their route byte for byte, in record order; pool and note rows land nowhere; a page with no rows gets []', () => {
    const s = site(RECORD_LINES);
    const before = snapshot(s);
    const result = run(s);
    expect(result.exitCode, result.stderr).toBe(0);
    expect(reviewsOf(s, 'alden-ny')).toEqual([ALDEN_FIRST, ALDEN_SECOND]);
    expect(reviewsOf(s, 'ant-control')).toEqual([ANTS]);
    expect(reviewsOf(s, 'homepage')).toEqual([]);
    // Each carried quote is the exact substring of the record line it came from.
    const recordText: string = fs.readFileSync(s.record, 'utf8');
    for (const review of [ALDEN_FIRST, ALDEN_SECOND, ANTS]) expect(recordText).toContain(`"${review.quote}" (source: ${review.source})`);
    // Files that are not unit specs are never touched.
    const after = snapshot(s);
    expect(after['internal-links.yaml']).toBe(before['internal-links.yaml']);
    expect(after['_batch-assignments.candidate.yaml']).toBe(before['_batch-assignments.candidate.yaml']);
    expect(Object.values(after).join('\n')).not.toContain('Pool row, never on a page.');
    expect(Object.values(after).join('\n')).not.toContain('Harlow Street');
  });

  test('a run with no record gives every spec inputs.reviews: []', () => {
    const s = site(null);
    const result = run(s);
    expect(result.exitCode, result.stderr).toBe(0);
    for (const spec of SPECS) expect(reviewsOf(s, spec.unit_id), spec.unit_id).toEqual([]);
  });

  test('prep can use repo-rooted paths for the review record and unit specs', () => {
    const s = site(RECORD_LINES);
    const result = Bun.spawnSync([
      'bun', SCRIPT, '--record', '/.spec/business/customers/google-reviews-by-page.md', '--specs', '/.spec/specs'
    ], {
      cwd: s.root,
      env: { ...process.env, CLAUDE_PROJECT_DIR: s.root, TAMDOMA_TEST_SPEC_ROOT: s.root },
      stderr: 'pipe'
    });
    expect(result.exitCode, result.stderr.toString()).toBe(0);
    expect(reviewsOf(s, 'alden-ny')).toEqual([ALDEN_FIRST, ALDEN_SECOND]);
  });

  const stops: { name: string; line: string; label: string }[] = [
    { name: 'an unrecognised label', line: '- Location page Alden: Corin V., 5 stars: "Fine." (source: operator)', label: 'Location page Alden' },
    { name: 'a pool label without a service', line: row('Pool ', ANTS), label: 'Pool ' },
    { name: 'a route row whose body does not match', line: '- /services/ant-control/: Juno Q. said the ants are gone (source: operator)', label: '/services/ant-control/' },
    { name: 'a pool row whose body does not match', line: '- Pool ant control: Rhea T., five stars: "Quick." (source: operator)', label: 'Pool ant control' },
    { name: 'a route no spec has', line: row('/locations/nowhere-ny/', ANTS), label: '/locations/nowhere-ny/' }
  ];
  for (const stop of stops) {
    test(`${stop.name} stops with exit 1 naming the label and the record path, and writes no spec`, () => {
      // The bad line comes after valid rows, so a write-as-you-go run would already have written a spec.
      const s = site([...RECORD_LINES, stop.line]);
      const before = snapshot(s);
      const result = run(s);
      expect(result.exitCode, result.stdout).toBe(1);
      expect(result.stderr).toContain(stop.label);
      expect(result.stderr).toContain(s.record);
      expect(snapshot(s)).toEqual(before);
    });
  }

  test('Rewrite Mode checks labels against every spec and writes only the selected ones', () => {
    const s = site(RECORD_LINES);
    const before = snapshot(s);
    const result = run(s, ['ant-control']);
    expect(result.exitCode, result.stderr).toBe(0);
    expect(reviewsOf(s, 'ant-control')).toEqual([ANTS]);
    const after = snapshot(s);
    expect(after['alden-ny.yaml']).toBe(before['alden-ny.yaml']);
    expect(after['homepage.yaml']).toBe(before['homepage.yaml']);

    const stale = site([...RECORD_LINES, row('/locations/nowhere-ny/', ANTS)]);
    const staleBefore = snapshot(stale);
    const refused = run(stale, ['ant-control']);
    expect(refused.exitCode, refused.stdout).toBe(1);
    expect(refused.stderr).toContain('/locations/nowhere-ny/');
    expect(refused.stderr).toContain(stale.record);
    expect(snapshot(stale)).toEqual(staleBefore);
  });
});
