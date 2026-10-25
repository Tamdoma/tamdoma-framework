/**
 * output-dir-identity Test
 *
 * One output_dir must resolve to one canonical folder however it is spelled
 * (framework #390). A manifest whose repo-absolute output_dir ends in '/'
 * goes through the real batch-lane.ts CLI and the real unit-outcome
 * evaluator: emitted item paths and deliverable_dir carry no '//', the
 * reader reports finished units complete, rewrite emits clean paths with
 * resolved sibling_heroes, and relative, empty and repo-absolute keys without
 * a trailing slash emit the same paths as before.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const batchLane = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');
const evaluator = path.join(repoRoot, '.claude/skills/_shared/scripts/unit-outcomes.ts');

const scratch = createScratchRepo('output-dir-identity-');
const fixtureRoot = path.join(scratch.root, '.temp/output-dir-identity');
const OBJECTIVE = 'Produce every unit the handoff carries.\n';
const LOG_DIR = '.spec/testing/logs/write-batch';
const SKILL = 'write-batch';
const LANE = '.temp/output-dir-identity/lane';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: scratch.root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeFixture(rel: string, content: string): string {
  const file = path.join(scratch.root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const heroText = (title: string): string => '# ' + title + '\n\nCare for ' + title.toLowerCase() + ' patients.';
const pageText = (title: string): string => [
  '---', 'title: ' + title, '---', '',
  '<!-- section: hero -->', heroText(title), '<!-- /section -->', '',
].join('\n');

interface LaneUnit { unit_id: string; route: string; title: string }
const UNITS: LaneUnit[] = [
  { unit_id: 'u1', route: '/services/u1/', title: 'U1' },
  { unit_id: 'u2', route: '/services/u2/', title: 'U2' },
  { unit_id: 'u3', route: '/services/u3/', title: 'U3' },
];

// Manifest + assignments at <dir>; specs live under the shared lane dir.
// The satellite/content convention keeps the manifest inside output_dir, so
// 'out'/' ' spellings resolve the envelope dir like the real lanes.
function writeLane(dir: string, outputDirKey: string, units: LaneUnit[]): { manifestRel: string; assignmentsRel: string } {
  const manifestRel = dir + '/manifest.yaml';
  writeFixture(manifestRel, [
    'blueprint: test-blueprint',
    'output_dir: ' + outputDirKey,
    'units:',
    ...units.flatMap((u) => [
      '- unit_id: ' + u.unit_id,
      '  unit_type: service-page',
      '  route: ' + u.route,
      '  path: pages/' + u.unit_id + '.md',
      '  spec_path: /' + LANE + '/specs/' + u.unit_id + '.yaml',
      '  source_paths: []',
      '  status: pending',
    ]),
    '',
  ].join('\n'));
  for (const u of units) writeFixture(LANE + '/specs/' + u.unit_id + '.yaml', 'unit_id: ' + u.unit_id + '\n');
  const assignmentsRel = dir + '/assignments.yaml';
  writeFixture(assignmentsRel, [
    'batches:',
    '- batch_id: 1',
    '  unit_ids: [' + units.map((u) => u.unit_id).join(', ') + ']',
    '',
  ].join('\n'));
  return { manifestRel, assignmentsRel };
}

function create(manifestRel: string, assignmentsRel: string, handoffRel: string): RunResult {
  return run(['bun', batchLane, 'create', manifestRel, assignmentsRel, handoffRel,
    'odi', '1', LANE + '/objective.txt', LOG_DIR, 'fixture-phase', SKILL]);
}

// One trailing-slash lane end to end: manifest dir equals the resolved
// outdir, create runs, the one emitted handoff comes back.
function slashLane(dir: string): { manifestRel: string; handoffAbs: string; items: Record<string, unknown>[]; deliverable_dir: string } {
  const { manifestRel, assignmentsRel } = writeLane(dir, '/' + dir + '/', UNITS);
  const r = create(manifestRel, assignmentsRel, dir + '/handoffs');
  expect(r.code, 'create exited ' + r.code + ': ' + r.stderr).toBe(0);
  const handoffs = readHandoffs(dir + '/handoffs');
  expect(handoffs.length).toBe(1);
  const handoffAbs = path.join(scratch.root, dir, 'handoffs', fs.readdirSync(path.join(scratch.root, dir, 'handoffs')).filter((f) => f.endsWith('.json'))[0]);
  return { manifestRel, handoffAbs, items: handoffs[0].items, deliverable_dir: handoffs[0].deliverable_dir };
}

function readHandoffs(handoffRel: string): { id: string; items: Record<string, unknown>[]; deliverable_dir: string }[] {
  const dir = path.join(scratch.root, handoffRel);
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => {
    const h = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Record<string, unknown>;
    const work = h.work as { items: Record<string, unknown>[] };
    const outputs = h.outputs as { deliverable_dir: string; log_path: string };
    return { id: h.id as string, items: work.items, deliverable_dir: outputs.deliverable_dir };
  });
}

const itemPaths = (items: Record<string, unknown>[]): string[] =>
  items.flatMap((item) => [item.path, item.output_path]).filter((v): v is string => typeof v === 'string');

// The reader proof runs the real evaluator as a child rooted at the scratch
// repo so its repo-absolute '/.temp/...' refs resolve to the fixture bytes.
function evaluate(handoffAbs: string, logAbs: string, manifestAbs: string, outFile: string): RunResult {
  const code = [
    'const { evaluateAttempt, unfinishedUnits } = require(' + JSON.stringify(evaluator) + ');',
    'const fs = require("node:fs");',
    'const yaml = require("js-yaml");',
    'const outcomes = evaluateAttempt(' + JSON.stringify(handoffAbs) + ', ' + JSON.stringify(logAbs) + ');',
    'const manifest = yaml.load(fs.readFileSync(' + JSON.stringify(manifestAbs) + ', "utf8"));',
    'const manifestDir = require("node:path").dirname(' + JSON.stringify(manifestAbs) + ');',
    'const report = { dispositions: outcomes.map((o) => o.disposition),',
    '  unfinished_slash: [...unfinishedUnits(manifestDir, manifest)].sort(),',
    '  unfinished_clean: [...unfinishedUnits(manifestDir, { ...manifest, output_dir: manifest.output_dir.replace(/\\/+$/, "") })].sort() };',
    'fs.writeFileSync(' + JSON.stringify(outFile) + ', JSON.stringify(report) + "\\n");',
  ].join('\n');
  return run(['bun', '-e', code]);
}

function writeDoneLog(logAbs: string, items: Record<string, unknown>[]): void {
  fs.writeFileSync(logAbs, [
    '---',
    'skill: ' + SKILL,
    'result: DONE',
    'coverage: complete',
    'units:',
    ...items.flatMap((item) => [
      '  - unit_id: ' + String(item.unit_id),
      '    result: done',
      '    outputs: [' + JSON.stringify(String(item.path)) + ']',
      '    findings: []',
    ]),
    '---',
    '',
    '# run log',
    '',
  ].join('\n'));
}

fs.rmSync(fixtureRoot, { recursive: true, force: true });
writeFixture(LANE + '/objective.txt', OBJECTIVE);

test('trailing-slash output_dir: create emits no // in item paths or deliverable_dir', () => {
  const { items, deliverable_dir } = slashLane(LANE + '/out');
  expect(deliverable_dir, 'deliverable_dir carries //').not.toContain('//');
  expect(deliverable_dir).toBe('/' + LANE + '/out/');
  for (const p of itemPaths(items)) {
    expect(p, 'item path carries //').not.toContain('//');
  }
});

test('root output_dir: create emits repo-rooted unit paths and deliverable_dir', () => {
  const dir: string = LANE + '/root';
  const { manifestRel, assignmentsRel } = writeLane(dir, '/', [UNITS[0]]);
  const handoffRel: string = dir + '/handoffs';
  const result: RunResult = create(manifestRel, assignmentsRel, handoffRel);
  expect(result.code, result.stderr).toBe(0);
  const handoffs: ReturnType<typeof readHandoffs> = readHandoffs(handoffRel);
  expect(handoffs.length).toBe(1);
  expect(handoffs[0].deliverable_dir).toBe('/');
  expect(itemPaths(handoffs[0].items)).toEqual(['/pages/u1.md', '/pages/u1.md']);
});

test('unit-outcome reader reports every unit complete for the trailing-slash manifest', () => {
  const dir = LANE + '/read';
  const { manifestRel, handoffAbs, items } = slashLane(dir + '/out');
  for (const item of items) {
    const abs = path.join(scratch.root, String(item.path).replace(/^\/+/, ''));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, '# ' + String(item.unit_id) + ' done\n');
  }
  const logAbs = path.join(scratch.root, dir, 'run.md');
  writeDoneLog(logAbs, items);
  const reportFile = path.join(scratch.root, dir, 'report.json');
  const r = evaluate(handoffAbs, logAbs, path.join(scratch.root, manifestRel), reportFile);
  expect(r.code, 'evaluator child exited ' + r.code + ': ' + r.stderr).toBe(0);
  const report = JSON.parse(fs.readFileSync(reportFile, 'utf8')) as { dispositions: string[]; unfinished_slash: string[]; unfinished_clean: string[] };
  expect(report.dispositions).toEqual(['complete', 'complete', 'complete']);
  expect(report.unfinished_slash).toEqual([]);
  expect(report.unfinished_clean).toEqual([]);
});

test('rewrite emits no // item paths and resolves sibling_heroes', () => {
  const dir = LANE + '/rewrite';
  const { manifestRel, assignmentsRel } = writeLane(dir, '/' + dir + '/', UNITS);
  for (const u of UNITS) {
    writeFixture(dir + '/pages/' + u.unit_id + '.md', pageText(u.title));
  }
  const r = run(['bun', batchLane, 'rewrite', manifestRel, assignmentsRel, dir + '/handoffs',
    'odirw', '1', LANE + '/objective.txt', LOG_DIR, 'fixture-phase', SKILL, '--units', 'u1']);
  expect(r.code, 'rewrite exited ' + r.code + ': ' + r.stderr).toBe(0);
  const handoffs = readHandoffs(dir + '/handoffs');
  expect(handoffs.length).toBe(1);
  const item = handoffs[0].items.find((i) => i.unit_id === 'u1');
  expect(item).toBeDefined();
  for (const p of itemPaths(handoffs[0].items)) {
    expect(p, 'item path carries //').not.toContain('//');
  }
  const heroes = (item as Record<string, unknown>).sibling_heroes as { unit_id: string; route: string; text: string }[];
  expect(heroes).toEqual([
    { unit_id: 'u2', route: '/services/u2/', text: heroText('U2') },
    { unit_id: 'u3', route: '/services/u3/', text: heroText('U3') },
  ]);
  expect(JSON.stringify(heroes)).not.toContain('//');
});

test('unchanged resolution: relative, empty and repo-absolute output_dir emit the same unit paths', () => {
  const cases: [string, string, string, string][] = [
    ['rel', 'out', LANE + '/six-rel', '/' + LANE + '/six-rel/out'],
    ['empty', '', LANE + '/six-empty', '/' + LANE + '/six-empty'],
    ['abs', '/' + LANE + '/six-abs/out', LANE + '/six-abs', '/' + LANE + '/six-abs/out'],
  ];
  for (const [name, key, dir, want] of cases) {
    const { manifestRel, assignmentsRel } = writeLane(dir, key, [UNITS[0]]);
    const handoffRel = dir + '/handoffs';
    const r = create(manifestRel, assignmentsRel, handoffRel);
    expect(r.code, name + ' create exited ' + r.code + ': ' + r.stderr).toBe(0);
    const handoffs = readHandoffs(handoffRel);
    expect(handoffs.length, name + ' emits one handoff').toBe(1);
    expect(handoffs[0].deliverable_dir, name + ' deliverable_dir').toBe(want + '/');
    expect(itemPaths(handoffs[0].items), name + ' item paths').toEqual([want + '/pages/u1.md', want + '/pages/u1.md']);
  }
});

afterAll(() => scratch.cleanup());
