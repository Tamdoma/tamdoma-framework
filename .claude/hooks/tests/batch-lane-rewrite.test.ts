/**
 * batch-lane-rewrite Test
 *
 * Runs the real batch-lane.ts CLI against a 6-unit write-content writer
 * manifest whose units are all recorded complete and current. Covers the
 * rewrite subcommand: selection filtering, selection refusals, create's
 * untouched emitted set, item parity with create on siblings that open with a
 * section other than hero, item size independent of sibling count, and a
 * top-level rewrite key leaving the request id unchanged. Also covers
 * sync --units selection filtering and refusal validation on synthetic
 * writer state whose untouched pages carry a finalize write-back after
 * recording.
 */

import * as fs from 'fs';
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

// A product page opening with product-title, no hero section.
const productPageText = (u: FixtureUnit): string => [
  '---',
  'title: ' + u.title,
  '---',
  '',
  '<!-- section: product-title -->',
  '# ' + u.title,
  '<!-- /section -->',
  '',
  '<!-- section: details -->',
  'Details for ' + u.title + '.',
  '<!-- /section -->',
  '',
].join('\n');

const EXTRA_SIBLINGS: FixtureUnit[] = ['a', 'b', 'c'].map((k) => ({
  unit_id: 'extra-' + k, route: '/services/extra-' + k + '/', unit_type: 'service-page', title: 'Extra ' + k.toUpperCase(),
}));

function manifestText(dir: string, withRoutes: boolean, extra: string, units: FixtureUnit[] = UNITS): string {
  return [
    'blueprint: test-blueprint',
    'output_dir: out',
    'units:',
    ...units.flatMap((u) => [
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
  fs.writeFileSync(path.join(dir, 'parent-blueprint.json'), JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
    blueprint: 'test-blueprint', phase: 'fixture-phase',
    inputs: {}, outputs: { log_path: '/.temp/batch-lane-rewrite-test/parent.md' },
  }, null, 2) + '\n');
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

  const fixture: Fixture = { dir, manifestAbs, manifestRel: rel(manifestAbs), pageAbs };
  recordCompletion(fixture, 'seed', UNITS.map((u) => u.unit_id));
  return fixture;
}

function recordCompletion(f: Fixture, id: string, units: readonly string[]): void {
  const handoffFile: string = path.join(f.dir, id + '.json');
  const logFile: string = path.join(f.dir, id + '.md');
  fs.writeFileSync(handoffFile, JSON.stringify({
    '$schema': 'handoff-v1',
    id,
    mode: 'blueprint',
    skill: SKILL,
    inputs: { manifest_path: f.manifestAbs },
    outputs: { log_path: logFile },
    work: { batchId: 'b1', items: units.map((unit_id) => ({ unit_id, path: f.pageAbs(unit_id) })) },
  }, null, 2) + '\n');
  fs.writeFileSync(logFile, [
    '---',
    'skill: ' + SKILL,
    'result: DONE',
    'coverage: complete',
    'units:',
    ...units.flatMap((unitId) => [
      '  - unit_id: ' + unitId,
      '    result: done',
      '    outputs: [' + JSON.stringify(f.pageAbs(unitId)) + ']',
      '    findings: []',
    ]),
    '---',
    '',
    '# seed log',
    '',
  ].join('\n'));
  evaluateAttempt(handoffFile, logFile);
}

function lane(f: Fixture, sub: 'create' | 'rewrite', handoffDir: string, extra: string[]): RunResult {
  return run(['bun', batchLane, sub,
    f.manifestRel,
    rel(path.join(f.dir, 'assignments.yaml')),
    rel(path.join(f.dir, handoffDir)),
    sub + '-' + handoffDir, '1',
    rel(path.join(f.dir, 'objective.txt')),
    LOG_DIR, rel(path.join(f.dir, 'parent-blueprint.json')), SKILL,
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

test('4: siblings opening with product-title: rewrite exits 0 and its item deep-equals the create item', () => {
  const f = buildFixture('parity');
  for (const u of UNITS.filter((x) => x.unit_id === 'pelvic-floor' || x.unit_id === 'post-surgical-rehab')) {
    fs.writeFileSync(f.pageAbs(u.unit_id), productPageText(u));
  }
  const rw = lane(f, 'rewrite', 'hr', ['--units', 'sports-injury']);
  expect(rw.code, rw.stderr).toBe(0);
  const rewriteItem = itemFor(itemsOf(f, 'hr'), 'sports-injury');
  removeRecords(f, ['sports-injury']);
  const cr = lane(f, 'create', 'hc', []);
  expect(cr.code, cr.stderr).toBe(0);
  expect(rewriteItem).toEqual(itemFor(itemsOf(f, 'hc'), 'sports-injury'));
});

test('selected rewrite replaces stale record paths and preserves the other five current outcomes', () => {
  const f: Fixture = buildFixture('refresh-selected-sources');
  const record: string = '/.spec/shared/business/services/sports-injury.md';
  const file: string = path.join(scratch.root, record.slice(1));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '# Sports Injury Rehabilitation\n');
  fs.writeFileSync(path.join(f.dir, 'specs', 'sports-injury.yaml'), yaml.dump({
    unit_id: 'sports-injury',
    inputs: { voice: { sources: [] }, voc: { research_path: null }, record_paths: [record] },
  }));
  const rows = (): Item[] => (yaml.load(fs.readFileSync(f.manifestAbs, 'utf8')) as { units: Item[] }).units;
  const neighbors: Item[] = rows().filter((row) => row.unit_id !== 'sports-injury');
  const rewrite: RunResult = lane(f, 'rewrite', 'hr', ['--units', 'sports-injury']);
  expect(rewrite.code, rewrite.stderr).toBe(0);
  expect(itemFor(itemsOf(f, 'hr'), 'sports-injury').source_paths).toEqual([record]);
  expect(itemFor(rows(), 'sports-injury').source_paths).toEqual([record]);
  expect(rows().filter((row) => row.unit_id !== 'sports-injury')).toEqual(neighbors);
  const create: RunResult = lane(f, 'create', 'hc', []);
  expect(create.code, create.stderr).toBe(0);
  expect(itemsOf(f, 'hc').map((item) => item.unit_id)).toEqual(['sports-injury']);
});

test('restoring a selected rewrite record preserves the intervening sibling completion', () => {
  const f: Fixture = buildFixture('restored-selected-sources');
  const selected: string = 'sports-injury';
  const record: string = '/.spec/shared/business/services/sports-injury.md';
  const recordFile: string = path.join(scratch.root, record.slice(1));
  const recordText: string = '# Sports Injury Rehabilitation\n';
  const specFile: string = path.join(f.dir, 'specs', selected + '.yaml');
  const writeSpec = (paths: string[]): void => fs.writeFileSync(specFile, yaml.dump({
    unit_id: selected, inputs: { voice: { sources: [] }, record_paths: paths },
  }));
  fs.mkdirSync(path.dirname(recordFile), { recursive: true });
  fs.writeFileSync(recordFile, recordText);
  writeSpec([record]);
  const original = yaml.load(fs.readFileSync(f.manifestAbs, 'utf8')) as { units: Item[] };
  itemFor(original.units, selected).source_paths = [record];
  fs.writeFileSync(f.manifestAbs, yaml.dump(original));
  recordCompletion(f, 'baseline', UNITS.map((u) => u.unit_id));
  const before: RunResult = lane(f, 'create', 'before', []);
  expect(before.code, before.stderr).toBe(0);
  expect(itemsOf(f, 'before')).toEqual([]);

  fs.unlinkSync(recordFile);
  writeSpec([]);
  const removed: RunResult = lane(f, 'rewrite', 'removed', ['--units', selected]);
  expect(removed.code, removed.stderr).toBe(0);
  expect(itemFor(itemsOf(f, 'removed'), selected).source_paths).toEqual([]);
  const office: RunResult = lane(f, 'rewrite', 'office', ['--units', 'summit']);
  expect(office.code, office.stderr).toBe(0);
  expect(itemsOf(f, 'office').map((item) => item.unit_id)).toEqual(['summit']);
  fs.appendFileSync(f.pageAbs('summit'), '\nUpdated office hours.\n');
  recordCompletion(f, 'office-completed', ['summit']);
  const middle: RunResult = lane(f, 'create', 'middle', []);
  expect(middle.code, middle.stderr).toBe(0);
  expect(itemsOf(f, 'middle').map((item) => item.unit_id)).toEqual([selected]);

  fs.writeFileSync(recordFile, recordText);
  writeSpec([record]);
  const restored: RunResult = lane(f, 'rewrite', 'restored', ['--units', selected]);
  expect(restored.code, restored.stderr).toBe(0);
  expect(itemsOf(f, 'restored').map((item) => item.unit_id)).toEqual([selected]);
  expect(itemFor(itemsOf(f, 'restored'), selected).source_paths).toEqual([record]);
  const after: RunResult = lane(f, 'create', 'after', []);
  expect(after.code, after.stderr).toBe(0);
  expect(itemsOf(f, 'after').map((item) => item.unit_id)).toEqual([selected]);
});

test('5: the rewrite item size stays the same when more unselected siblings share the route parent', () => {
  const f = buildFixture('size');
  const r1 = lane(f, 'rewrite', 'h1', ['--units', 'sports-injury']);
  expect(r1.code, r1.stderr).toBe(0);
  const before = JSON.stringify(itemFor(itemsOf(f, 'h1'), 'sports-injury')).length;
  for (const u of EXTRA_SIBLINGS) {
    fs.writeFileSync(path.join(f.dir, 'specs', u.unit_id + '.yaml'), 'unit_id: ' + u.unit_id + '\n');
    fs.writeFileSync(f.pageAbs(u.unit_id), pageText(u, true));
  }
  fs.writeFileSync(f.manifestAbs, manifestText(f.dir, true, '', [...UNITS, ...EXTRA_SIBLINGS]));
  fs.appendFileSync(path.join(f.dir, 'assignments.yaml'), '- batch_id: 3\n  unit_ids: [' + EXTRA_SIBLINGS.map((u) => u.unit_id).join(', ') + ']\n');
  const r2 = lane(f, 'rewrite', 'h2', ['--units', 'sports-injury']);
  expect(r2.code, r2.stderr).toBe(0);
  expect(JSON.stringify(itemFor(itemsOf(f, 'h2'), 'sports-injury')).length).toBe(before);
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

// sync runs the real CLI in-process-free over the fixture: same subcommand
// the write lane's finalize runs after a rewrite round.
function sync(f: Fixture, extra: string[]): RunResult {
  return run(['bun', batchLane, 'sync', f.manifestRel, ...extra]);
}

const statusOf = (manifestText: string, unitId: string): string => {
  const units = (yaml.load(manifestText) as { units: { unit_id: string; status: string }[] }).units;
  return (units.find((u) => u.unit_id === unitId) as { status: string }).status;
};

const setStatus = (manifestText: string, unitId: string, status: string): string =>
  manifestText.replace(new RegExp('(- unit_id: ' + unitId + '\\n(?:[^\\n]*\\n)*?[ \\t]*status: )\\S+'), '$1' + status);

// The finalize write-back lands on the 4 untouched pages after recording,
// so a whole sync voids their outcome records while the selected rows' records
// still match their bytes.
test('7: sync --units on the finalized writer state re-evaluates only the selected rows', () => {
  const f = buildFixture('sync-scoped');
  const SELECTED: readonly string[] = ['sports-injury', 'summit'];
  const untouched = UNITS.map((u) => u.unit_id).filter((id) => !SELECTED.includes(id));
  expect(untouched.length).toBe(4);
  for (const id of untouched) fs.appendFileSync(f.pageAbs(id), '<!-- finalize write-back: media wiring -->\n');

  const original = fs.readFileSync(f.manifestAbs, 'utf8');
  const stale = SELECTED.reduce((text, id) => setStatus(text, id, 'pending'), original);
  for (const id of SELECTED) expect(statusOf(stale, id), id).toBe('pending');
  fs.writeFileSync(f.manifestAbs, stale);

  const scoped = sync(f, ['--units', SELECTED.join(',')]);
  expect(scoped.code, scoped.stderr).toBe(0);
  expect(scoped.stdout).toBe('6 complete\n');
  expect(fs.readFileSync(f.manifestAbs, 'utf8')).toBe(original);

  const whole = sync(f, []);
  expect(whole.code, whole.stderr).toBe(0);
  expect(whole.stdout).toBe('2 complete\n4 pending\n');
  const synced = fs.readFileSync(f.manifestAbs, 'utf8');
  for (const id of untouched) expect(statusOf(synced, id), id).toBe('pending');
});

test('8: sync --units refuses dangling, duplicate and empty ids without writing the manifest', () => {
  const f = buildFixture('sync-refuse');
  const stale = setStatus(fs.readFileSync(f.manifestAbs, 'utf8'), 'sports-injury', 'pending');
  fs.writeFileSync(f.manifestAbs, stale);
  const cases: [string, string, string][] = [
    ['dangling', 'sports-injury,nope', 'unmatched rewrite unit_ids: nope'],
    ['duplicate', 'sports-injury,sports-injury', 'duplicate rewrite unit_ids: sports-injury'],
    ['empty', '', 'empty rewrite unit_ids'],
  ];
  for (const [name, ids, message] of cases) {
    const res = sync(f, ['--units', ids]);
    expect(res.code, name).toBe(1);
    expect(res.stderr, name).toContain(message);
    expect(fs.readFileSync(f.manifestAbs, 'utf8'), name).toBe(stale);
  }
});
test('9: rewrite under a direct parent emits direct handoffs with no blueprint or phase', () => {
  const f = buildFixture('direct-parent');
  const parentAbs = path.join(f.dir, 'parent-direct.json');
  fs.writeFileSync(parentAbs, JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-direct-1', mode: 'direct', skill: 'write-content',
    inputs: { manifest_path: f.manifestAbs }, outputs: { log_path: path.join(f.dir, 'parent.md') },
  }, null, 2) + '\n');
  const r = run(['bun', batchLane, 'rewrite', f.manifestRel, rel(path.join(f.dir, 'assignments.yaml')),
    rel(path.join(f.dir, 'h-direct')), 'direct-r', '1', rel(path.join(f.dir, 'objective.txt')),
    LOG_DIR, rel(parentAbs), SKILL, '--units', 'sports-injury']);
  expect(r.code, r.stderr).toBe(0);
  const files = emitted(f, 'h-direct');
  expect(files.length).toBe(1);
  const h = JSON.parse(fs.readFileSync(path.join(f.dir, 'h-direct', files[0]), 'utf8')) as Record<string, unknown>;
  expect(h.mode).toBe('direct');
  expect('blueprint' in h).toBe(false);
  expect('phase' in h).toBe(false);
});

afterAll(() => scratch.cleanup());
