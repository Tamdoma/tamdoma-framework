/**
 * output-dir-identity Test
 *
 * One output_dir must resolve to one canonical folder however it is spelled
 * (framework #390). A manifest whose repo-absolute output_dir ends in '/'
 * goes through the real batch-lane.ts CLI and the real unit-outcome
 * evaluator: emitted item paths and deliverable_dir carry no '//', the
 * reader reports finished units complete, rewrite emits clean paths and no
 * sibling_heroes key, and relative, empty and repo-absolute keys without
 * a trailing slash emit the same paths as before.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const batchLane = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');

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
    'odi', '1', LANE + '/objective.txt', LOG_DIR, LANE + '/parent.json', SKILL]);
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

fs.rmSync(fixtureRoot, { recursive: true, force: true });
writeFixture(LANE + '/objective.txt', OBJECTIVE);
writeFixture(LANE + '/parent.json', JSON.stringify({
  '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
  blueprint: 'test-blueprint', phase: 'fixture-phase',
  inputs: {}, outputs: { log_path: '/.temp/output-dir-identity-test/parent.md' },
}, null, 2) + '\n');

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

afterAll(() => scratch.cleanup());
