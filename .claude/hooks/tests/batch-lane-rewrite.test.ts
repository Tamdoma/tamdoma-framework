/**
 * batch-lane-rewrite Test
 *
 * Runs the real batch-lane.ts CLI against a 6-unit write-content writer
 * manifest whose units are all recorded complete and current. Covers the
 * rewrite subcommand: selection filtering, selection refusals, create's
 * untouched emitted set, item parity with create, sibling_heroes rules, and a
 * top-level rewrite key leaving the request id unchanged. Also covers
 * sync --units on the recorded website rewrite extraction state after an
 * image-prop-wiring Step 5 write-back on an untouched page.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import { createScratchRepo } from './harness/scratch-repo';

const { evaluateAttempt, requestIdFor } = require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');

const repoRoot = path.resolve(__dirname, '../../..');
const batchLane = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');
const scratch = createScratchRepo('batch-lane-rewrite-');
const fixtureRoot = path.join(scratch.root, '.temp/batch-lane-rewrite-test');
const LOG_DIR = '.spec/testing/logs/write-batch';
const SKILL = 'write-batch';

type Item = Record<string, unknown>;
interface RunResult { code: number; stdout: string; stderr: string }
interface Fixture { dir: string; manifestAbs: string; manifestRel: string; pageAbs: (id: string) => string }
interface FixtureUnit { unit_id: string; route: string; unit_type: string; title: string }

const UNITS: FixtureUnit[] = [
  { unit_id: 'homepage', route: '/', unit_type: 'core-homepage', title: 'Home' },
  { unit_id: 'sports-injury', route: '/services/sports-injury/', unit_type: 'service-page', title: 'Sports Injury' },
  { unit_id: 'pelvic-floor', route: '/services/pelvic-floor/', unit_type: 'service-page', title: 'Pelvic Floor' },
  { unit_id: 'post-surgical-rehab', route: '/services/post-surgical-rehab/', unit_type: 'service-page', title: 'Post-Surgical Rehab' },
  { unit_id: 'summit', route: '/locations/summit/', unit_type: 'location-page', title: 'Summit' },
  { unit_id: 'contact', route: '/contact/', unit_type: 'core-contact', title: 'Contact' },
];

const heroText = (u: FixtureUnit): string => '# ' + u.title + '\n\nCare for ' + u.title.toLowerCase() + ' patients.';

const pageText = (u: FixtureUnit, withHero: boolean): string => [
  '---',
  'title: ' + u.title,
  '---',
  '',
  ...(withHero ? ['<!-- section: hero -->', heroText(u), '<!-- /section -->', ''] : []),
  '<!-- section: details -->',
  '## Details',
  '',
  'Details for ' + u.title + '.',
  '<!-- /section -->',
  '',
].join('\n');

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: scratch.root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

const rel = (p: string): string => path.relative(scratch.root, p);
// Absolute scratch paths for spec_path: the seeded outcome's input_revision is
// hashed in-process while the child rehashes under the scratch root; only an
// absolute ref resolves identically in both.
const rootRef = (abs: string): string => abs;

function manifestText(dir: string, withRoutes: boolean, extra: string): string {
  return [
    'blueprint: test-blueprint',
    'output_dir: out',
    'units:',
    ...UNITS.flatMap((u) => [
      '- unit_id: ' + u.unit_id,
      '  unit_type: ' + u.unit_type,
      ...(withRoutes ? ['  route: ' + u.route] : []),
      '  path: pages/' + u.unit_id + '.md',
      '  spec_path: ' + rootRef(path.join(dir, 'specs', u.unit_id + '.yaml')),
      '  source_paths: []',
      '  status: complete',
    ]),
    extra,
  ].join('\n');
}

// Fresh fixture per test: manifest, published assignments over 2 batches, one
// page per unit, and one recorded complete attempt covering all 6 units.
function buildFixture(name: string, withRoutes: boolean = true): Fixture {
  const dir = path.join(fixtureRoot, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'specs'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'out/pages'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'objective.txt'), 'Produce every unit the handoff carries.\n');
  const pageAbs = (id: string): string => path.join(dir, 'out/pages', id + '.md');
  for (const u of UNITS) {
    fs.writeFileSync(path.join(dir, 'specs', u.unit_id + '.yaml'), 'unit_id: ' + u.unit_id + '\n');
    fs.writeFileSync(pageAbs(u.unit_id), pageText(u, true));
  }
  const manifestAbs = path.join(dir, 'manifest.yaml');
  fs.writeFileSync(manifestAbs, manifestText(dir, withRoutes, ''));
  fs.writeFileSync(path.join(dir, 'assignments.yaml'), [
    'batches:',
    '- batch_id: 1',
    '  unit_ids: [homepage, sports-injury, pelvic-floor]',
    '- batch_id: 2',
    '  unit_ids: [post-surgical-rehab, summit, contact]',
    '',
  ].join('\n'));

  const handoffFile = path.join(dir, 'seed.json');
  const logFile = path.join(dir, 'seed.md');
  fs.writeFileSync(handoffFile, JSON.stringify({
    '$schema': 'handoff-v1',
    id: 'seed',
    mode: 'blueprint',
    skill: SKILL,
    inputs: { manifest_path: manifestAbs },
    outputs: { log_path: logFile },
    work: { batchId: 'b1', items: UNITS.map((u) => ({ unit_id: u.unit_id, path: pageAbs(u.unit_id) })) },
  }, null, 2) + '\n');
  fs.writeFileSync(logFile, [
    '---',
    'skill: ' + SKILL,
    'result: DONE',
    'coverage: complete',
    'units:',
    ...UNITS.flatMap((u) => [
      '  - unit_id: ' + u.unit_id,
      '    result: done',
      '    outputs: [' + JSON.stringify(pageAbs(u.unit_id)) + ']',
      '    findings: []',
    ]),
    '---',
    '',
    '# seed log',
    '',
  ].join('\n'));
  evaluateAttempt(handoffFile, logFile);
  return { dir, manifestAbs, manifestRel: rel(manifestAbs), pageAbs };
}

function lane(f: Fixture, sub: 'create' | 'rewrite', handoffDir: string, extra: string[]): RunResult {
  return run(['bun', batchLane, sub,
    f.manifestRel,
    rel(path.join(f.dir, 'assignments.yaml')),
    rel(path.join(f.dir, handoffDir)),
    sub + '-' + handoffDir, '1',
    rel(path.join(f.dir, 'objective.txt')),
    LOG_DIR, 'fixture-phase', SKILL,
    ...extra]);
}

function emitted(f: Fixture, handoffDir: string): string[] {
  const dir = path.join(f.dir, handoffDir);
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort() : [];
}

function itemsOf(f: Fixture, handoffDir: string): Item[] {
  return emitted(f, handoffDir).flatMap((n) => {
    const h = JSON.parse(fs.readFileSync(path.join(f.dir, handoffDir, n), 'utf8')) as { work: { items: Item[] } };
    return h.work.items;
  });
}

function itemFor(items: Item[], id: string): Item {
  const item = items.find((i) => i.unit_id === id);
  expect(item, 'no item for ' + id + ' in ' + JSON.stringify(items.map((i) => i.unit_id))).toBeDefined();
  return item as Item;
}

function removeRecords(f: Fixture, ids: string[]): void {
  const storeAbs = path.join(f.dir, 'unit-outcomes.json');
  const store = JSON.parse(fs.readFileSync(storeAbs, 'utf8')) as { requests: Record<string, { units: Record<string, unknown> }> };
  for (const request of Object.values(store.requests)) for (const id of ids) delete request.units[id];
  fs.writeFileSync(storeAbs, JSON.stringify(store, null, 2) + '\n');
}

const sibling = (id: string): { unit_id: string; route: string; text: string } => {
  const u = UNITS.find((x) => x.unit_id === id) as FixtureUnit;
  return { unit_id: u.unit_id, route: u.route, text: heroText(u) };
};

fs.rmSync(fixtureRoot, { recursive: true, force: true });

test('1: rewrite emits exactly the selected units and leaves other pages byte-identical', () => {
  const f = buildFixture('select');
  const others = ['homepage', 'pelvic-floor', 'post-surgical-rehab', 'contact'];
  const before = new Map(others.map((id) => [id, fs.readFileSync(f.pageAbs(id))]));
  const r = lane(f, 'rewrite', 'h', ['--units', 'sports-injury,summit']);
  expect(r.code, r.stderr).toBe(0);
  expect(itemsOf(f, 'h').map((i) => i.unit_id).sort()).toEqual(['sports-injury', 'summit']);
  expect(emitted(f, 'h').length).toBe(2);
  for (const id of others) expect(fs.readFileSync(f.pageAbs(id)).equals(before.get(id) as Buffer), id + ' page changed').toBe(true);
});

test('2: rewrite refuses dangling, duplicate, empty and missing --units without emitting', () => {
  const f = buildFixture('refuse');
  const cases: [string, string[], string | null][] = [
    ['dangling', ['--units', 'sports-injury,nope'], 'unmatched rewrite unit_ids: nope'],
    ['duplicate', ['--units', 'summit,summit'], 'duplicate rewrite unit_ids: summit'],
    ['empty', ['--units', ''], null],
    ['missing', [], null],
  ];
  for (const [name, extra, message] of cases) {
    const r = lane(f, 'rewrite', 'h-' + name, extra);
    expect(r.code !== 0, name + ' must exit non-zero: ' + r.stdout).toBe(true);
    if (message !== null) expect(r.stderr, name).toContain(message);
    expect(emitted(f, 'h-' + name), name).toEqual([]);
  }
});

test('3: create emits nothing until 2 records are removed, then exactly those 2', () => {
  const f = buildFixture('create');
  const r1 = lane(f, 'create', 'h1', []);
  expect(r1.code, r1.stderr).toBe(0);
  expect(emitted(f, 'h1')).toEqual([]);
  removeRecords(f, ['pelvic-floor', 'contact']);
  const r2 = lane(f, 'create', 'h2', []);
  expect(r2.code, r2.stderr).toBe(0);
  expect(itemsOf(f, 'h2').map((i) => i.unit_id).sort()).toEqual(['contact', 'pelvic-floor']);
});

test('4: a rewrite item without sibling_heroes deep-equals the create item', () => {
  const f = buildFixture('parity');
  const rw = lane(f, 'rewrite', 'hr', ['--units', 'sports-injury']);
  expect(rw.code, rw.stderr).toBe(0);
  const rewriteItem = { ...itemFor(itemsOf(f, 'hr'), 'sports-injury') };
  expect('sibling_heroes' in rewriteItem).toBe(true);
  delete rewriteItem.sibling_heroes;
  removeRecords(f, ['sports-injury']);
  const cr = lane(f, 'create', 'hc', []);
  expect(cr.code, cr.stderr).toBe(0);
  expect(rewriteItem).toEqual(itemFor(itemsOf(f, 'hc'), 'sports-injury'));
});

test('5a: sibling_heroes lists route-parent siblings, excludes selected units, and is [] for root and lone units', () => {
  const f = buildFixture('siblings');
  const r = lane(f, 'rewrite', 'h', ['--units', 'sports-injury,summit,homepage']);
  expect(r.code, r.stderr).toBe(0);
  const items = itemsOf(f, 'h');
  expect(itemFor(items, 'sports-injury').sibling_heroes).toEqual([sibling('pelvic-floor'), sibling('post-surgical-rehab')]);
  expect(itemFor(items, 'summit').sibling_heroes).toEqual([]);
  expect(itemFor(items, 'homepage').sibling_heroes).toEqual([]);

  const r2 = lane(f, 'rewrite', 'h2', ['--units', 'sports-injury,pelvic-floor']);
  expect(r2.code, r2.stderr).toBe(0);
  const items2 = itemsOf(f, 'h2');
  expect(itemFor(items2, 'sports-injury').sibling_heroes).toEqual([sibling('post-surgical-rehab')]);
  expect(itemFor(items2, 'pelvic-floor').sibling_heroes).toEqual([sibling('post-surgical-rehab')]);
});

test('5b: a sibling page without a hero section fails with SIBLING_HERO_MISSING', () => {
  const f = buildFixture('no-hero');
  fs.writeFileSync(f.pageAbs('pelvic-floor'), pageText(UNITS[2], false));
  const r = lane(f, 'rewrite', 'h', ['--units', 'sports-injury']);
  expect(r.code !== 0, 'must exit non-zero: ' + r.stdout).toBe(true);
  expect(r.stderr).toContain('SIBLING_HERO_MISSING:pelvic-floor');
  expect(emitted(f, 'h')).toEqual([]);
});

test('5c: a sibling whose page file is missing is skipped', () => {
  const f = buildFixture('no-page');
  fs.rmSync(f.pageAbs('post-surgical-rehab'));
  const r = lane(f, 'rewrite', 'h', ['--units', 'sports-injury']);
  expect(r.code, r.stderr).toBe(0);
  expect(itemFor(itemsOf(f, 'h'), 'sports-injury').sibling_heroes).toEqual([sibling('pelvic-floor')]);
});

test('5d: units without route get no sibling_heroes key', () => {
  const f = buildFixture('no-route', false);
  const r = lane(f, 'rewrite', 'h', ['--units', 'sports-injury,summit']);
  expect(r.code, r.stderr).toBe(0);
  const items = itemsOf(f, 'h');
  expect(items.length).toBe(2);
  for (const item of items) expect('sibling_heroes' in item, String(item.unit_id)).toBe(false);
});

test('6: a top-level rewrite key leaves requestIdFor unchanged and create emits nothing', () => {
  const f = buildFixture('rewrite-key');
  const before = requestIdFor(yaml.load(fs.readFileSync(f.manifestAbs, 'utf8')) as Record<string, unknown>);
  fs.writeFileSync(f.manifestAbs, manifestText(f.dir, true,
    'rewrite:\n  unit_ids: [sports-injury, summit]\n  prep_run: 2026-10-09-rewrite\n'));
  const after = requestIdFor(yaml.load(fs.readFileSync(f.manifestAbs, 'utf8')) as Record<string, unknown>);
  expect(after).toBe(before);
  const r = lane(f, 'create', 'h', []);
  expect(r.code, r.stderr).toBe(0);
  expect(emitted(f, 'h')).toEqual([]);
});

// The committed website rewrite recording's extraction state in a temp git
// repo: site manifest, outcome store, extracted JSON, extraction context
// inputs and writer pages (the extraction spec_paths).
const RECORDING = path.join(repoRoot, '.claude/hooks/tests/fixtures/client-voice-spine/website');
const SITE_REL = 'website/hollow-brook-site';
const EXTRACT_MANIFEST = '/' + SITE_REL + '/manifest.yaml';
const EXTRACT_SELECTED: readonly string[] = ['services-sports-injury', 'locations-summit'];

interface Recorded { root: string; manifestAbs: string; sync: (extra: string[]) => RunResult }

function recordedExtraction(): Recorded {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'batch-lane-scoped-sync-'));
  Bun.spawnSync(['git', 'init', '-q'], { cwd: root });
  const copy = (src: string, rel: string): void => fs.cpSync(src, path.join(root, rel), { recursive: true });
  copy(path.join(RECORDING, 'rewrite/artifacts/site'), SITE_REL);
  copy(path.join(RECORDING, 'rewrite/artifacts/workspaces/website'), '.spec/workspaces/website');
  copy(path.join(RECORDING, 'inputs'), '.temp/website-inputs');
  const sync = (extra: string[]): RunResult => {
    const proc = Bun.spawnSync(['bun', batchLane, 'sync', EXTRACT_MANIFEST, ...extra], {
      cwd: root,
      stdout: 'pipe',
      stderr: 'pipe',
      env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') },
    });
    return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
  };
  return { root, manifestAbs: path.join(root, SITE_REL, 'manifest.yaml'), sync };
}

const statusOf = (manifestText: string, unitId: string): string => {
  const units = (yaml.load(manifestText) as { units: { unit_id: string; status: string }[] }).units;
  return (units.find((u) => u.unit_id === unitId) as { status: string }).status;
};

const setStatus = (manifestText: string, unitId: string, status: string): string =>
  manifestText.replace(new RegExp('(- unit_id: ' + unitId + '\\n(?:    .*\\n)*?    status: )\\S+'), '$1' + status);

// The recording carries the finalize images write-back on the 4 untouched
// pages, so a whole sync voids their extraction records.
test('7: sync --units on the finalized recorded state re-evaluates only the selected rows', () => {
  const r = recordedExtraction();
  try {
    const original = fs.readFileSync(r.manifestAbs, 'utf8');
    const stale = EXTRACT_SELECTED.reduce((text, id) => setStatus(text, id, 'pending'), original);
    for (const id of EXTRACT_SELECTED) expect(statusOf(stale, id), id).toBe('pending');
    fs.writeFileSync(r.manifestAbs, stale);

    const scoped = r.sync(['--units', EXTRACT_SELECTED.join(',')]);
    expect(scoped.code, scoped.stderr).toBe(0);
    expect(scoped.stdout).toBe('6 complete\n');
    expect(fs.readFileSync(r.manifestAbs, 'utf8')).toBe(original);

    const whole = r.sync([]);
    expect(whole.code, whole.stderr).toBe(0);
    expect(whole.stdout).toBe('2 complete\n4 pending\n');
    const synced = fs.readFileSync(r.manifestAbs, 'utf8');
    const untouched = (yaml.load(original) as { units: { unit_id: string }[] }).units
      .map((u) => u.unit_id)
      .filter((id) => !EXTRACT_SELECTED.includes(id));
    expect(untouched.length).toBe(4);
    for (const id of untouched) expect(statusOf(synced, id), id).toBe('pending');
  } finally {
    fs.rmSync(r.root, { recursive: true, force: true });
  }
});

test('8: sync --units refuses dangling, duplicate and empty ids without writing the manifest', () => {
  const r = recordedExtraction();
  try {
    const stale = setStatus(fs.readFileSync(r.manifestAbs, 'utf8'), 'services-sports-injury', 'pending');
    fs.writeFileSync(r.manifestAbs, stale);
    const cases: [string, string, string][] = [
      ['dangling', 'services-sports-injury,nope', 'unmatched rewrite unit_ids: nope'],
      ['duplicate', 'services-sports-injury,services-sports-injury', 'duplicate rewrite unit_ids: services-sports-injury'],
      ['empty', '', 'empty rewrite unit_ids'],
    ];
    for (const [name, ids, message] of cases) {
      const res = r.sync(['--units', ids]);
      expect(res.code, name).toBe(1);
      expect(res.stderr, name).toContain(message);
      expect(fs.readFileSync(r.manifestAbs, 'utf8'), name).toBe(stale);
    }
  } finally {
    fs.rmSync(r.root, { recursive: true, force: true });
  }
});
afterAll(() => scratch.cleanup());
