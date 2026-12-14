/**
 * batch-lane-reconcile Test
 *
 * Inventory reconcile (leaf unit-inventory-reconcile): one deterministic
 * `batch-lane.ts reconcile` step over a closed write-content inventory.
 * - Criterion 1: --retire b --add d with rewrite.unit_ids [a] publishes a
 *   manifest+assignments that pass fit and create's partition check, prints
 *   the added and rewritten ids, deletes b's page and spec, and leaves c's
 *   recorded outcome complete with a and d pending.
 * - Criterion 2: refusals (retained spec linking a retired route outside the
 *   rewrite set, duplicate add id, unknown retire id, fit refusal) write
 *   nothing; a retire-only change prints no units.
 */

import * as fs from 'fs';
import * as path from 'path';
import { strict as assert } from 'node:assert';
import { afterAll, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import { parseHandoffFile } from '../infrastructure/handoff';
import { buildDeclaredOutputAuthority, closeDeclaredOutputWindow, openDeclaredOutputWindow } from '../infrastructure/hook-state-tracking';
import { normalizeRepoRelative, resetWorkspaceCache } from '../infrastructure/paths';
import { runCliHook, type HookResult } from './harness/run-hook';
import { createScratchRepo } from './harness/scratch-repo';
import { restoreVariable, saveVariable, type SavedVariable } from './harness/temp-project-root';

const { evaluateAttempt, readOutcomes, requestIdFor, unitStatus } =
  require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');

const repoRoot = path.resolve(__dirname, '../../..');
const batchLane = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');
const scratch = createScratchRepo('batch-lane-reconcile-');
const fixtureRoot = path.join(scratch.root, '.temp/batch-lane-reconcile-test');
const LOG_DIR = '.spec/testing/logs/write-batch';
const SKILL = 'write-batch';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, {
    cwd: scratch.root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root },
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

const rel = (p: string): string => path.relative(scratch.root, p);
const abs = (p: string): string => p; // absolute scratch paths resolve identically in-process and in spawned CLIs

interface FixtureUnit {
  unit_id: string;
  route: string;
  internal_links?: { to_route: string; anchor_text: string }[];
}

const pageText = (id: string): string => [
  '---',
  'title: ' + id,
  '---',
  '',
  '<!-- section: hero -->',
  '# ' + id,
  '',
  'Hero for ' + id + '.',
  '<!-- /section -->',
  '',
].join('\n');

const specText = (u: FixtureUnit, title?: string): string => [
  'unit_id: ' + u.unit_id,
  'unit_type: service-page',
  'output_relpath: pages/' + u.unit_id + '.md',
  'route: ' + u.route,
  'title: ' + (title ?? u.unit_id + ' page'),
  'inputs:',
  '  voice:',
  '    sources: []',
  '  voc:',
  '    research_path: null',
  '  internal_links: ' + (u.internal_links === undefined ? '[]' : ''),
  ...(u.internal_links ?? []).map((l) =>
    '    - to_route: "' + l.to_route + '"\n      anchor_text: "' + l.anchor_text + '"'),
  '',
].join('\n');

interface Fixture {
  dir: string;
  manifestAbs: string;
  manifestRel: string;
  assignmentsAbs: string;
  specAbs: (id: string) => string;
  pageAbs: (id: string) => string;
}

function manifestText(dir: string, units: FixtureUnit[], generation: number, mark: string[]): string {
  return [
    'blueprint: test-blueprint',
    'skill: write-content',
    'output_dir: ' + path.join(dir, 'out'),
    'inventory_generation: ' + generation,
    'total_units: ' + units.length,
    'batching:',
    '  parallel_max: 5',
    '  total_batches: 1',
    'units:',
    ...units.flatMap((u) => [
      '  - unit_id: ' + u.unit_id,
      '    unit_type: service-page',
      '    path: pages/' + u.unit_id + '.md',
      '    spec_path: ' + abs(path.join(dir, 'specs', u.unit_id + '.yaml')),
      '    source_paths: []',
      '    route: ' + u.route,
      '    title: ' + u.unit_id + ' page',
      '    status: complete',
      '    batch_id: 1',
      '    batch_sequence: ' + units.indexOf(u),
    ]),
    'rewrite:',
    '  unit_ids: [' + mark.join(', ') + ']',
    '  prep_run: prep-fixture',
    '',
  ].join('\n');
}

const assignmentsText = (units: FixtureUnit[]): string => [
  'config:',
  '  parallel_max: 5',
  '  units_per_agent_per_round: 8',
  '  total_units: ' + units.length,
  '  total_batches: 1',
  'batches:',
  '  - batch_id: 1',
  '    unit_ids: [' + units.map((u) => u.unit_id).join(', ') + ']',
  '    unit_count: ' + units.length,
  '',
].join('\n');

// A completed 3-unit inventory: manifest + published assignments, one page and
// one spec per unit, one recorded complete attempt covering every unit.
function buildFixture(name: string, units: FixtureUnit[], mark: string[]): Fixture {
  const dir = path.join(fixtureRoot, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'specs'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'out', 'pages'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'objective.txt'), 'Produce every unit the handoff carries.\n');
  fs.writeFileSync(path.join(dir, 'parent.json'), JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
    blueprint: 'test-blueprint', phase: 'fixture-phase',
    inputs: {}, outputs: { log_path: '/.temp/batch-lane-reconcile-test/parent.md' },
  }, null, 2) + '\n');
  const specAbs = (id: string): string => path.join(dir, 'specs', id + '.yaml');
  const pageAbs = (id: string): string => path.join(dir, 'out', 'pages', id + '.md');
  for (const u of units) {
    fs.writeFileSync(specAbs(u.unit_id), specText(u));
    fs.writeFileSync(pageAbs(u.unit_id), pageText(u.unit_id));
  }
  const manifestAbs = path.join(dir, 'manifest.yaml');
  fs.writeFileSync(manifestAbs, manifestText(dir, units, 1, mark));
  const assignmentsAbs = path.join(dir, 'assignments.yaml');
  fs.writeFileSync(assignmentsAbs, assignmentsText(units));

  const handoffFile = path.join(dir, 'seed.json');
  const logFile = path.join(dir, 'seed.md');
  fs.writeFileSync(handoffFile, JSON.stringify({
    '$schema': 'handoff-v1',
    id: 'seed',
    mode: 'blueprint',
    skill: SKILL,
    inputs: { manifest_path: manifestAbs },
    outputs: { log_path: logFile },
    work: { batchId: 'b1', items: units.map((u) => ({ unit_id: u.unit_id, path: pageAbs(u.unit_id) })) },
  }, null, 2) + '\n');
  fs.writeFileSync(logFile, [
    '---',
    'skill: ' + SKILL,
    'result: DONE',
    'coverage: complete',
    'units:',
    ...units.flatMap((u) => [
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
  return { dir, manifestAbs, manifestRel: rel(manifestAbs), assignmentsAbs, specAbs, pageAbs };
}

const reconcile = (f: Fixture, extra: string[]): RunResult =>
  run(['bun', batchLane, 'reconcile', f.manifestRel, rel(f.assignmentsAbs), '--skill', SKILL, ...extra]);

// Byte-level "nothing written" witness: every manifest/assignments/spec/page
// file and the directory listing must be identical after a refusal.
function treeSnapshot(dir: string): Map<string, string> {
  const map = new Map<string, string>();
  const walk = (d: string): void => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true }).sort()) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) map.set(rel(p), fs.readFileSync(p, 'utf8'));
    }
  };
  walk(dir);
  return map;
}

const expectUnchanged = (dir: string, before: Map<string, string>, label: string): void => {
  const after = treeSnapshot(dir);
  expect([...after.keys()].sort(), label + ': file set changed').toEqual([...before.keys()].sort());
  for (const [k, v] of before) expect(after.get(k), label + ': ' + k + ' changed').toBe(v);
};

const manifestOf = (f: Fixture): Record<string, unknown> =>
  yaml.load(fs.readFileSync(f.manifestAbs, 'utf8')) as Record<string, unknown>;
const assignmentsOf = (f: Fixture): Record<string, unknown> =>
  yaml.load(fs.readFileSync(f.assignmentsAbs, 'utf8')) as Record<string, unknown>;

const THREE: FixtureUnit[] = [
  { unit_id: 'a', route: '/services/a/' },
  { unit_id: 'b', route: '/services/b/' },
  { unit_id: 'c', route: '/services/c/' },
];

fs.rmSync(fixtureRoot, { recursive: true, force: true });
afterAll(() => scratch.cleanup());

test('criterion 1: reconcile retires b, adds d, carries c, prints a and d', () => {
  const f = buildFixture('main', THREE, ['a']);
  const predId = requestIdFor(manifestOf(f));
  const dSpec = path.join(f.dir, 'specs', 'd.yaml');
  fs.writeFileSync(dSpec, specText({ unit_id: 'd', route: '/services/d/' }));

  const r = reconcile(f, ['--retire', 'b', '--add', dSpec]);
  expect(r.code, 'reconcile exited ' + r.code + ': ' + r.stderr).toBe(0);
  expect(r.stdout.split('\n').filter((l) => l !== '')).toEqual(['d', 'a']);

  const manifest = manifestOf(f);
  const units = manifest.units as { unit_id: string; status: string }[];
  expect(units.map((u) => u.unit_id)).toEqual(['a', 'c', 'd']);
  expect(manifest.inventory_generation).toBe(2);
  const rewriteMark = manifest.rewrite as { unit_ids: string[] };
  expect(rewriteMark.unit_ids).toEqual(['d', 'a']);
  const dRow = units.find((u) => u.unit_id === 'd') as Record<string, unknown>;
  expect(dRow.batch_id).toBe('b-g2-1');
  expect(dRow.batch_sequence).toBe(0);
  expect(dRow.status).toBe('pending');

  const assignments = assignmentsOf(f);
  const batches = assignments.batches as { batch_id: unknown; unit_ids: string[] }[];
  expect(batches.map((b) => String(b.batch_id))).toEqual(['1', 'b-g2-1']);
  expect(batches[0].unit_ids).toEqual(['a', 'c']);
  expect(batches[1].unit_ids).toEqual(['d']);

  // The added spec carries its batch block; b's page and spec are gone.
  const dSpecAfter = yaml.load(fs.readFileSync(dSpec, 'utf8')) as Record<string, unknown>;
  expect(dSpecAfter.batch).toEqual({ batch_id: 'b-g2-1', sequence: 0 });
  expect(fs.existsSync(f.pageAbs('b')), 'b page deleted').toBe(false);
  expect(fs.existsSync(f.specAbs('b')), 'b spec deleted').toBe(false);
  for (const id of ['a', 'c']) {
    expect(fs.existsSync(f.pageAbs(id)), id + ' page kept').toBe(true);
  }
  for (const id of ['a', 'c', 'd']) {
    expect(fs.existsSync(f.specAbs(id)), id + ' spec kept').toBe(true);
  }
  // d's page does not exist yet: the rewrite --units dispatch writes it.
  expect(fs.existsSync(f.pageAbs('d')), 'd page written by the rewrite dispatch, not reconcile').toBe(false);

  // Published pair passes fit and create's partition/dispatch path.
  const fit = run(['bun', batchLane, 'fit', f.manifestRel, rel(f.assignmentsAbs), SKILL, '--parent', rel(path.join(f.dir, 'parent.json'))]);
  expect(fit.code, 'fit exited ' + fit.code + ': ' + fit.stderr).toBe(0);
  const create = run(['bun', batchLane, 'create', f.manifestRel, rel(f.assignmentsAbs),
    rel(path.join(f.dir, 'h-create')), 'recon', '1', rel(path.join(f.dir, 'objective.txt')),
    LOG_DIR, rel(path.join(f.dir, 'parent.json')), SKILL]);
  expect(create.code, 'create exited ' + create.code + ': ' + create.stderr).toBe(0);
  const emitted = fs.readdirSync(path.join(f.dir, 'h-create'))
    .filter((n) => n.endsWith('.json'))
    .flatMap((n) => (JSON.parse(fs.readFileSync(path.join(f.dir, 'h-create', n), 'utf8')) as { work: { items: { unit_id: string }[] } }).work.items)
    .map((i) => i.unit_id)
    .sort();
  expect(emitted).toEqual(['a', 'd']);

  // The route's real dispatch: rewrite --units on the printed set.
  const rewrite = run(['bun', batchLane, 'rewrite', f.manifestRel, rel(f.assignmentsAbs),
    rel(path.join(f.dir, 'h-rewrite')), 'recon', '1', rel(path.join(f.dir, 'objective.txt')),
    LOG_DIR, rel(path.join(f.dir, 'parent.json')), SKILL, '--units', 'd,a']);
  expect(rewrite.code, 'rewrite exited ' + rewrite.code + ': ' + rewrite.stderr).toBe(0);
  const rewritten = fs.readdirSync(path.join(f.dir, 'h-rewrite'))
    .filter((n) => n.endsWith('.json'))
    .flatMap((n) => (JSON.parse(fs.readFileSync(path.join(f.dir, 'h-rewrite', n), 'utf8')) as { work: { items: { unit_id: string }[] } }).work.items)
    .map((i) => i.unit_id)
    .sort();
  expect(rewritten).toEqual(['a', 'd']);
  // The added unit's string batch id ('b-g2-1') names its handoff file bare: a quote in the name breaks the slot's
  // shell-injected handoff path, so the dispatch never finds the file.
  for (const dir of ['h-create', 'h-rewrite']) {
    expect(fs.readdirSync(path.join(f.dir, dir)).filter((n) => n.includes('"')), dir + ' handoff names').toEqual([]);
  }

  // Outcome carry: c complete via the recorded transfer; a and d pending.
  const manifestDir = f.dir;
  expect(unitStatus(manifestDir, { unit_id: 'c' })).toBe('complete');
  expect(unitStatus(manifestDir, { unit_id: 'a' }), 'a pending (rewrite set)').toBe('pending');
  expect(unitStatus(manifestDir, { unit_id: 'd' }), 'd pending (added)').toBe('pending');
  const store = readOutcomes(manifestDir);
  const succId = requestIdFor(manifest);
  expect(succId).not.toBe(predId);
  expect(store.requests[succId].units['c'].disposition).toBe('complete');
  expect(store.requests[succId].units['c'].carried_from).toBe(predId);
  expect(store.requests[succId].units['a'], 'a not carried').toBeUndefined();
  expect(store.requests[succId].units['d'], 'd not carried').toBeUndefined();

  const sync = run(['bun', batchLane, 'sync', f.manifestRel]);
  expect(sync.code, 'sync exited ' + sync.code + ': ' + sync.stderr).toBe(0);
  expect(sync.stdout).toBe('1 complete\n2 pending\n');
});

function expectRecordReadWindow(handoffDir: string, declared: string, undeclared: string): void {
  const files: string[] = fs.readdirSync(handoffDir).filter((name) => name.endsWith('.json'));
  assert.equal(files.length, 1, 'expected one write-batch handoff');
  const handoffPath: string = path.join(handoffDir, files[0]);
  const previousCwd: string = process.cwd();
  const previousProjectDir: SavedVariable = saveVariable('CLAUDE_PROJECT_DIR');
  const previousSpecRoot: SavedVariable = saveVariable('TAMDOMA_TEST_SPEC_ROOT');
  process.chdir(scratch.root);
  process.env.CLAUDE_PROJECT_DIR = scratch.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(scratch.root, '.spec');
  resetWorkspaceCache();
  try {
    const parsed: ReturnType<typeof parseHandoffFile> = parseHandoffFile(handoffPath);
    assert(parsed, 'cannot read emitted write-batch handoff');
    const key: string = normalizeRepoRelative(handoffPath);
    openDeclaredOutputWindow(key, buildDeclaredOutputAuthority(key, parsed.handoff));
    try {
      const read = (filePath: string): HookResult => runCliHook('pretool/pretool-read.ts', {
        tool_name: 'Read', tool_input: { file_path: filePath }, cwd: scratch.root, agent_id: 'writer',
      }, { cwd: scratch.root });
      const allowed: HookResult = read(declared);
      expect(allowed.exitCode, allowed.stderr).toBe(0);
      const refused: HookResult = read(undeclared);
      expect(refused.exitCode, refused.stderr).toBe(2);
      expect(refused.stdout + refused.stderr).toContain('[tamdoma][BLOCK][business-read-undeclared]');
    } finally {
      closeDeclaredOutputWindow(key);
    }
  } finally {
    process.chdir(previousCwd);
    restoreVariable('CLAUDE_PROJECT_DIR', previousProjectDir);
    restoreVariable('TAMDOMA_TEST_SPEC_ROOT', previousSpecRoot);
    resetWorkspaceCache();
  }
}

test('record reads survive reconcile --add and a later write-batch repair', () => {
  const f: Fixture = buildFixture('record-reads', THREE, []);
  const officeDir: string = path.join(scratch.root, '.spec/shared/business/locations/summit');
  const record: string = path.join(officeDir, 'info.md');
  const sibling: string = path.join(officeDir, 'geo-areas.md');
  const recordRef: string = '/' + rel(record);
  fs.mkdirSync(officeDir, { recursive: true });
  fs.writeFileSync(record, '# Summit office\n');
  fs.writeFileSync(sibling, '# Served towns\n');

  const dSpec: string = f.specAbs('d');
  fs.writeFileSync(dSpec, specText({ unit_id: 'd', route: '/services/d/' }) +
    '  record_paths: [' + JSON.stringify(recordRef) + ']\n');
  const added: RunResult = reconcile(f, ['--add', dSpec]);
  expect(added.code, added.stderr).toBe(0);
  const rewriteDir: string = path.join(f.dir, 'h-rewrite');
  const objective: string = rel(path.join(f.dir, 'objective.txt'));
  const rewritten: RunResult = run(['bun', batchLane, 'rewrite', f.manifestRel, rel(f.assignmentsAbs),
    rel(rewriteDir), 'recon-reads', '1', objective, LOG_DIR, rel(path.join(f.dir, 'parent.json')), SKILL,
    '--units', added.stdout.trim().split('\n').join(',')]);
  expect(rewritten.code, rewritten.stderr).toBe(0);
  expectRecordReadWindow(rewriteDir, record, sibling);
  const manifest = manifestOf(f) as { units: { unit_id: string; source_paths: string[] }[] };
  expect(manifest.units.find((unit) => unit.unit_id === 'd')?.source_paths).toEqual([recordRef]);

  fs.writeFileSync(f.pageAbs('d'), pageText('d'));
  const repairDir: string = path.join(f.dir, 'h-repair');
  const receiptDir: string = path.join(f.dir, 'verify-records');
  fs.mkdirSync(receiptDir);
  const repairs: string = path.join(receiptDir, 'repairs.json');
  const gate: string = path.join(f.dir, 'gate.json');
  const gateLog: string = path.join(f.dir, 'gate.md');
  const phaseHandoff: string = path.join(rewriteDir, fs.readdirSync(rewriteDir)[0]);
  fs.writeFileSync(gateLog, '---\nskill: test-verify\nresult: DONE\ncoverage: complete\nunits: []\n---\n');
  fs.writeFileSync(gate, JSON.stringify({
    id: 'verify-records',
    inputs: { phase_handoff_path: phaseHandoff },
    outputs: { log_path: gateLog },
  }));
  fs.writeFileSync(repairs, JSON.stringify({
    blueprint: 'test-blueprint',
    output_dir: '/' + rel(path.join(f.dir, 'out')),
    gate_handoff_id: 'verify-records',
    repairs: [{ unit_id: 'd', unit_type: 'service-page', path: 'pages/d.md', spec_path: dSpec,
      kind: 'violations', items: ['Verify the office name against the office record.'] }],
  }));
  const repaired: RunResult = run(['bun', batchLane, 'repair', rel(repairs), rel(repairDir),
    'recon-reads', '2', objective, LOG_DIR, rel(path.join(f.dir, 'parent.json')), SKILL, rel(gate)]);
  expect(repaired.code, repaired.stderr).toBe(0);
  expectRecordReadWindow(repairDir, record, sibling);
});

test('criterion 2: retained spec linking a retired route outside the rewrite set refuses and writes nothing', () => {
  const linked: FixtureUnit[] = [
    THREE[0],
    THREE[1],
    { ...THREE[2], internal_links: [{ to_route: '/services/b/', anchor_text: 'b page' }] },
  ];
  const f = buildFixture('link', linked, ['a']);
  const before = treeSnapshot(f.dir);
  const r = reconcile(f, ['--retire', 'b']);
  expect(r.code, 'must refuse: ' + r.stdout).toBe(1);
  expect(r.stderr).toContain('c');
  expect(r.stderr).toContain('/services/b/');
  expectUnchanged(f.dir, before, 'link refusal');
});

test('criterion 2: a retained unit in the rewrite set may link to a retired route', () => {
  const linked: FixtureUnit[] = [
    THREE[0],
    THREE[1],
    { ...THREE[2], internal_links: [{ to_route: '/services/b/', anchor_text: 'b page' }] },
  ];
  const f = buildFixture('link-exempt', linked, ['a', 'c']);
  const r = reconcile(f, ['--retire', 'b']);
  expect(r.code, 'reconcile exited ' + r.code + ': ' + r.stderr).toBe(0);
  expect(r.stdout.split('\n').filter((l) => l !== '')).toEqual(['a', 'c']);
});

test('criterion 2: an added spec whose id is already in the manifest refuses and writes nothing', () => {
  const f = buildFixture('dup', THREE, ['a']);
  const dupSpec = path.join(f.dir, 'specs', 'a-dup.yaml');
  fs.writeFileSync(dupSpec, specText({ unit_id: 'a', route: '/services/a2/' }));
  const before = treeSnapshot(f.dir);
  const r = reconcile(f, ['--add', dupSpec]);
  expect(r.code, 'must refuse: ' + r.stdout).toBe(1);
  expect(r.stderr).toContain('a');
  expectUnchanged(f.dir, before, 'dup-add refusal');
});

test('criterion 2: retiring an id absent from the manifest refuses and writes nothing', () => {
  const f = buildFixture('unknown', THREE, ['a']);
  const before = treeSnapshot(f.dir);
  const r = reconcile(f, ['--retire', 'zzz']);
  expect(r.code, 'must refuse: ' + r.stdout).toBe(1);
  expect(r.stderr).toContain('zzz');
  expectUnchanged(f.dir, before, 'unknown-retire refusal');
});

test('criterion 2: a result fit refuses is not published and nothing is written', () => {
  const f = buildFixture('fit', THREE, ['a']);
  const bigSpec = path.join(f.dir, 'specs', 'big.yaml');
  // A 60KB single-line title makes the rendered batch handoff unpageable
  // (line-over-page), so fit must refuse the successor.
  fs.writeFileSync(bigSpec, specText({ unit_id: 'big', route: '/services/big/' }, 'X'.repeat(60000)));
  const before = treeSnapshot(f.dir);
  const r = reconcile(f, ['--add', bigSpec]);
  expect(r.code, 'must refuse: ' + r.stdout).toBe(1);
  expect(r.stderr).toContain('reason=');
  expectUnchanged(f.dir, before, 'fit refusal');
});

test('criterion 2: a retire-only change prints no units', () => {
  const f = buildFixture('retire-only', THREE, []);
  const r = reconcile(f, ['--retire', 'b']);
  expect(r.code, 'reconcile exited ' + r.code + ': ' + r.stderr).toBe(0);
  expect(r.stdout).toBe('');
  const manifest = manifestOf(f);
  expect((manifest.units as { unit_id: string }[]).map((u) => u.unit_id)).toEqual(['a', 'c']);
  expect(manifest.inventory_generation).toBe(2);
  expect(((manifest.rewrite as { unit_ids: string[] } | undefined)?.unit_ids) ?? []).toEqual([]);
  expect(fs.existsSync(f.pageAbs('b'))).toBe(false);
  expect(fs.existsSync(f.specAbs('b'))).toBe(false);
  const sync = run(['bun', batchLane, 'sync', f.manifestRel]);
  expect(sync.code, sync.stderr).toBe(0);
  expect(sync.stdout).toBe('2 complete\n');
});
