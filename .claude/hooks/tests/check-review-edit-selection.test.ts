/**
 * check-review-edit-selection Test
 *
 * Review selection (leaf unit-inventory-reconcile criterion 3):
 * check-review-edit.ts --units <id>[,<id>...] resolves unit ids to page files
 * through manifest.yaml beside the target, records and checks only those
 * pages for the website lane, and leaves today's whole-directory behavior
 * untouched when no selection is passed.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/write-review-copy/scripts/check-review-edit.ts');
const scratch = createScratchRepo('check-review-edit-');
const fixtureRoot = path.join(scratch.root, '.temp/check-review-edit-test');

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[]): RunResult {
  const proc = Bun.spawnSync(['bun', script, ...args], {
    cwd: scratch.root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root },
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

// review-edit-guards: the hero carries a body line; a heading-only section is
// a section_blank finding now, and this fixture asserts unrelated outcomes.
const pageText = (title: string, extra = ''): string => [
  '---',
  'title: ' + title,
  '---',
  '',
  '<!-- section: hero -->',
  '# ' + title,
  'A line of body copy.',
  '<!-- /section -->',
  '',
  '<!-- METADATA -->',
  '',
  extra,
].join('\n');

interface Site { dir: string; target: string; record: string }

// Two-page website fixture with a manifest beside the pages dir mapping unit
// ids to page paths, matching the writer output_dir layout.
function buildSite(name: string): Site {
  const dir = path.join(fixtureRoot, name);
  fs.rmSync(dir, { recursive: true, force: true });
  const target = path.join(dir, 'out');
  fs.mkdirSync(path.join(target, 'core-pages'), { recursive: true });
  fs.writeFileSync(path.join(target, 'core-pages', 'a.md'), pageText('A'));
  fs.writeFileSync(path.join(target, 'core-pages', 'b.md'), pageText('B'));
  fs.writeFileSync(path.join(target, 'manifest.yaml'), [
    'output_dir: ' + target,
    'units:',
    '  - unit_id: a',
    '    path: core-pages/a.md',
    '  - unit_id: b',
    '    path: core-pages/b.md',
    '',
  ].join('\n'));
  return { dir, target, record: path.join(dir, 'before.json') };
}

fs.rmSync(fixtureRoot, { recursive: true, force: true });
afterAll(() => scratch.cleanup());

test('record --units stores only the selected page; check under the same selection ignores sibling drift', () => {
  const s = buildSite('selected');
  const rec = run(['record', 'website', s.target, s.record, '--units', 'a']);
  expect(rec.code, 'record exited ' + rec.code + ': ' + rec.stderr).toBe(0);
  const record = JSON.parse(fs.readFileSync(s.record, 'utf8')) as { pages: Record<string, unknown> };
  expect(Object.keys(record.pages)).toEqual(['core-pages/a.md']);

  // Drift b's frontmatter and add a new page: the selection must not see either.
  fs.writeFileSync(path.join(s.target, 'core-pages', 'b.md'), pageText('B changed'));
  fs.writeFileSync(path.join(s.target, 'core-pages', 'e.md'), pageText('E'));
  const chk = run(['check', 'website', s.target, s.record, '--units', 'a']);
  expect(chk.code, 'check exited ' + chk.code + ': ' + chk.stdout + chk.stderr).toBe(0);
  expect(chk.stdout).not.toContain('REVIEW_EDIT_FINDING');
});

test('no selection records the whole pages directory and check flags unselected-page drift', () => {
  const s = buildSite('whole');
  const rec = run(['record', 'website', s.target, s.record]);
  expect(rec.code, 'record exited ' + rec.code + ': ' + rec.stderr).toBe(0);
  const record = JSON.parse(fs.readFileSync(s.record, 'utf8')) as { pages: Record<string, unknown> };
  expect(Object.keys(record.pages).sort()).toEqual(['core-pages/a.md', 'core-pages/b.md']);

  fs.writeFileSync(path.join(s.target, 'core-pages', 'b.md'), pageText('B changed'));
  const chk = run(['check', 'website', s.target, s.record]);
  expect(chk.code, 'check must flag b drift: ' + chk.stdout).toBe(1);
  expect(chk.stdout).toContain('REVIEW_EDIT_FINDING');
  expect(chk.stdout).toContain('core-pages/b.md');
});

test('record --units with an id absent from the manifest refuses before scanning', () => {
  const s = buildSite('unknown');
  const rec = run(['record', 'website', s.target, s.record, '--units', 'zzz']);
  expect(rec.code !== 0, 'must refuse: ' + rec.stdout).toBe(true);
  expect(fs.existsSync(s.record), 'no record file written').toBe(false);
});

/**
 * copy-review-record criterion 4: satellite --units <site>/<slug> resolved
 * against 04-content files and weave-manifest.json stores the scope and a
 * hash for every body; check reports a changed body outside the scope and
 * passes an in-scope edit; an unknown unit fails at record.
 */

interface SatelliteNet { dir: string; target: string; record: string }

const satelliteBodyText = (name: string): string => [
  'Cold mornings strain old pipe joints in Tucson homes, and ' + name + ' explains the first checks.',
  '',
  'See [the permit checklist](https://gov.example/permits) before starting any repair.',
  '',
  'Crews photograph each shutoff. [[BODY_LINK_HOST]]',
  '',
].join('\n');

const satellitePageText = (slug: string): string => [
  '---',
  'slug: ' + slug,
  'title: Notes on ' + slug,
  '---',
  '',
  'Assembled body placeholder for ' + slug + '.',
  '',
].join('\n');

// Four-page satellite network fixture: bodies and pages under
// site-1/04-content plus a weave-manifest listing the four slugs, matching
// the layout record satellite scans. No assembly needed: record and check
// read the raw files only.
function buildSatelliteNet(name: string): SatelliteNet {
  const dir = path.join(fixtureRoot, name);
  fs.rmSync(dir, { recursive: true, force: true });
  const target = path.join(dir, 'net');
  const contentDir = path.join(target, 'site-1', '04-content');
  fs.mkdirSync(path.join(contentDir, 'bodies'), { recursive: true });
  fs.mkdirSync(path.join(contentDir, 'pages'), { recursive: true });
  for (const slug of ['a', 'b', 'c', 'd']) {
    fs.writeFileSync(path.join(contentDir, 'bodies', slug + '.body.md'), satelliteBodyText(slug));
    fs.writeFileSync(path.join(contentDir, 'pages', slug + '.md'), satellitePageText(slug));
  }
  fs.writeFileSync(path.join(contentDir, 'weave-manifest.json'), JSON.stringify({
    _schema_version: '1.0.0',
    site_id: 'site-1',
    placed_dilutor_urls: [],
    pages: ['a', 'b', 'c', 'd'].map((slug) => ({
      slug,
      kind: 'article',
      generation: { source: 'session', body_sha256: '0'.repeat(64) },
      links: [],
      anchor_judgments_body_sha256: '0'.repeat(64),
      anchor_judgments: [],
    })),
  }, null, 2) + '\n');
  return { dir, target, record: path.join(dir, 'before.json') };
}

test('satellite record --units stores the scope and every body hash; check reports an out-of-scope edit and passes an in-scope edit', () => {
  const s = buildSatelliteNet('sat-scoped');
  const rec = run(['record', 'satellite', s.target, s.record, '--units', 'site-1/a,site-1/b']);
  expect(rec.code, 'record exited ' + rec.code + ': ' + rec.stderr).toBe(0);
  const record = JSON.parse(fs.readFileSync(s.record, 'utf8')) as {
    scope?: string[];
    pages: Record<string, { kind: string; body_sha256?: string }>;
  };
  expect(record.scope).toEqual(['site-1/a', 'site-1/b']);
  // Every scanned body carries a hash, in scope or not: out-of-scope
  // detection compares them.
  for (const slug of ['a', 'b', 'c', 'd']) {
    const entry = record.pages['site-1/bodies/' + slug];
    expect(entry, 'missing body entry for ' + slug).toBeDefined();
    expect(entry.body_sha256).toMatch(/^[0-9a-f]{64}$/);
  }

  // A prose edit on out-of-scope body c keeps its sentinel and targets but
  // changes the bytes: the scope comparison must report it.
  const bodyC = path.join(s.target, 'site-1', '04-content', 'bodies', 'c.body.md');
  fs.writeFileSync(bodyC, fs.readFileSync(bodyC, 'utf8').replace('the first checks', 'the early checks'));
  const outside = run(['check', 'satellite', s.target, s.record, '--units', 'site-1/a,site-1/b']);
  expect(outside.code, 'check must flag the out-of-scope edit: ' + outside.stdout).toBe(1);
  expect(outside.stdout).toContain('REVIEW_EDIT_FINDING body_changed_outside_scope site-1/bodies/c');

  // The same prose edit inside the scope is the review's own work: clean.
  const s2 = buildSatelliteNet('sat-inscope');
  const rec2 = run(['record', 'satellite', s2.target, s2.record, '--units', 'site-1/a,site-1/b']);
  expect(rec2.code, 'record exited ' + rec2.code + ': ' + rec2.stderr).toBe(0);
  const bodyA = path.join(s2.target, 'site-1', '04-content', 'bodies', 'a.body.md');
  fs.writeFileSync(bodyA, fs.readFileSync(bodyA, 'utf8').replace('the first checks', 'the early checks'));
  const inside = run(['check', 'satellite', s2.target, s2.record, '--units', 'site-1/a,site-1/b']);
  expect(inside.code, 'check must pass the in-scope edit: ' + inside.stdout).toBe(0);
  expect(inside.stdout).not.toContain('REVIEW_EDIT_FINDING');
});

test('satellite record --units with an unknown unit refuses before scanning', () => {
  const unknownSlug = buildSatelliteNet('sat-unknown-slug');
  fs.writeFileSync(path.join(unknownSlug.target, 'site-1', '04-content', 'bodies', 'zzz.body.md'), satelliteBodyText('zzz'));
  const rec = run(['record', 'satellite', unknownSlug.target, unknownSlug.record, '--units', 'site-1/zzz']);
  expect(rec.code !== 0, 'must refuse a slug absent from the manifest: ' + rec.stdout).toBe(true);
  expect(fs.existsSync(unknownSlug.record), 'no record file written').toBe(false);

  const missingManifest = buildSatelliteNet('sat-missing-manifest');
  fs.unlinkSync(path.join(missingManifest.target, 'site-1', '04-content', 'weave-manifest.json'));
  const rec2 = run(['record', 'satellite', missingManifest.target, missingManifest.record, '--units', 'site-1/a']);
  expect(rec2.code !== 0, 'must refuse a site with no weave-manifest: ' + rec2.stdout).toBe(true);
  expect(fs.existsSync(missingManifest.record), 'no record file written').toBe(false);
});

test('satellite check --units differing from the record scope refuses', () => {
  const s = buildSatelliteNet('sat-check-units');
  const rec = run(['record', 'satellite', s.target, s.record, '--units', 'site-1/a,site-1/b']);
  expect(rec.code, 'record exited ' + rec.code + ': ' + rec.stderr).toBe(0);
  const narrowed = run(['check', 'satellite', s.target, s.record, '--units', 'site-1/a']);
  expect(narrowed.code !== 0, 'a narrower check scope must refuse: ' + narrowed.stdout).toBe(true);
  expect(narrowed.stdout).not.toContain('REVIEW_EDIT_FINDING');
});
