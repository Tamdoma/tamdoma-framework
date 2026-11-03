/**
 * unit-outcome-transfer Test
 *
 * Inventory transition outcome carry (leaf unit-outcome-transfer):
 * - transferInventory carries complete-and-current retained records into the
 *   successor request under the outcome-store lock; added, rewrite-set and
 *   changed units carry nothing (criterion 1).
 * - requestIdFor hashes inventory_generation so a retire-then-re-add never
 *   revisits a live predecessor id; a manifest without the field keeps
 *   today's id (criterion 2).
 * - A transfer run before publication leaves predecessor outcomes reading
 *   as before and reruns to byte-identical successor records (criterion 3).
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const batchLane = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');

const {
  evaluateAttempt,
  readOutcomes,
  requestIdFor,
  unfinishedUnits,
  unitStatus,
} = require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');
const { transferInventory } = require('../../skills/_shared/scripts/unit-outcomes') as {
  transferInventory: (manifestPath: string, successorPath: string, rewriteUnits: ReadonlySet<string>) => { request_id: string; carried: string[] };
};
type StoredUnitOutcome = import('../../skills/_shared/scripts/unit-outcomes').StoredUnitOutcome;

// Spawned lane CLIs resolve '/'-rooted item paths against `git rev-parse` of
// their cwd, so they run inside the scratch repo; absolute fixture paths pass
// through verbatim.
const fixtureScratch = createScratchRepo('unit-outcome-transfer-');
const fixtureRoot = fixtureScratch.root;
const SKILL = 'write-batch';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const env = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  const proc = Bun.spawnSync(cmd, { cwd: fixtureRoot, stdout: 'pipe', stderr: 'pipe', env });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeFixture(rel: string, content: string): string {
  const file = path.join(fixtureRoot, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const rel = (p: string): string => path.relative(fixtureRoot, p);

interface UnitSpec {
  unit_id: string;
  path?: string;
  spec_path?: string;
  status?: string;
}

// Plain YAML text writer: per-unit status: lines are what batch-lane sync
// rewrites. fileName lets one lane dir hold predecessor and successor
// manifests; output_dir is always <dir>/out so the successor shares it.
function writeManifestFile(dir: string, fileName: string, units: UnitSpec[], generation?: number): string {
  const lines = [
    'blueprint: test-blueprint',
    'output_dir: ' + path.join(fixtureRoot, dir, 'out'),
    ...(generation === undefined ? [] : ['inventory_generation: ' + generation]),
    'units:',
    ...units.flatMap((unit) => [
      '  - unit_id: ' + unit.unit_id,
      '    unit_type: page',
      ...(unit.path === undefined ? [] : ['    path: ' + unit.path]),
      ...(unit.spec_path === undefined ? [] : ['    spec_path: ' + unit.spec_path]),
      '    status: ' + (unit.status ?? 'pending'),
    ]),
    '',
  ];
  return writeFixture(dir + '/' + fileName, lines.join('\n'));
}

const writeManifest = (dir: string, units: UnitSpec[], generation?: number): string =>
  writeManifestFile(dir, 'manifest.yaml', units, generation);

interface LogUnit {
  unit_id: string;
  result: 'done' | 'failed' | 'not_run';
  outputs?: string[];
  findings?: string[];
}

// Frontmatter facts per the log-facts contract: exact dispatched unit set,
// residue coverage whenever any unit is not done.
function writeFactsLog(file: string, units: LogUnit[]): void {
  const residue = units.some((u) => u.result !== 'done');
  const fm = [
    'skill: ' + SKILL,
    'result: ' + (residue ? 'PARTIAL' : 'DONE'),
    ...(residue ? ['coverage:', '  residue:', '    - unfinished units remain'] : ['coverage: complete']),
    'units:',
    ...units.flatMap((u) => [
      '  - unit_id: ' + u.unit_id,
      '    result: ' + u.result,
      '    outputs: [' + (u.outputs ?? []).map((o) => JSON.stringify(o)).join(', ') + ']',
      '    findings: [' + (u.findings ?? []).map((f) => JSON.stringify(f)).join(', ') + ']',
    ]),
  ].join('\n');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '---\n' + fm + '\n---\n\n# log body\n');
}

// Seed one recorded attempt through the real evaluator: every path field is
// absolute so the store resolves identically in-process and in spawned CLIs.
function seedAttempt(dir: string, manifestAbs: string, id: string, units: LogUnit[]): void {
  const handoffFile = path.join(fixtureRoot, dir, id + '.json');
  fs.writeFileSync(handoffFile, JSON.stringify({
    '$schema': 'handoff-v1',
    id,
    mode: 'blueprint',
    skill: SKILL,
    blueprint: 'test-blueprint',
    phase: 'uo-transfer',
    inputs: { manifest_path: manifestAbs },
    outputs: { log_path: path.join(fixtureRoot, dir, id + '.md') },
    work: {
      batchId: 'b1',
      parallel_max: 4,
      items: units.map((u) => ({ unit_id: u.unit_id })),
    },
  }, null, 2) + '\n');
  const logFile = path.join(fixtureRoot, dir, id + '.md');
  writeFactsLog(logFile, units);
  evaluateAttempt(handoffFile, logFile);
}

function statusByUnit(manifestFile: string): Map<string, string> {
  const map = new Map<string, string>();
  let current: string | null = null;
  for (const line of fs.readFileSync(manifestFile, 'utf8').split('\n')) {
    const idMatch = /^\s*-\s+unit_id:\s*(\S+)/.exec(line);
    if (idMatch) current = idMatch[1];
    const statusMatch = /^\s+status:\s*(\S+)/.exec(line);
    if (statusMatch && current !== null) map.set(current, statusMatch[1]);
  }
  return map;
}

const manifestDir = (dir: string): string => path.join(fixtureRoot, dir);
const manifestAbs = (dir: string, fileName = 'manifest.yaml'): string => path.join(fixtureRoot, dir, fileName);
const manifestOf = (dir: string): Record<string, unknown> =>
  load(fs.readFileSync(manifestAbs(dir), 'utf8')) as Record<string, unknown>;
const publish = (dir: string, nextAbs: string): void => {
  fs.copyFileSync(nextAbs, manifestAbs(dir));
};

// The transition fixture (criterion 1): predecessor units keep1, keep2,
// retire1, retire2, chgpath, specchg, artchg complete at generation 1; the
// generation-2 successor retires two, adds one, rewrites keep2, moves
// chgpath's output path, and sees specchg's spec bytes and artchg's artifact
// bytes changed between attempt and transfer. Only keep1 may carry.
interface Transition {
  dir: string;
  predAbs: string;
  succAbs: string;
}

function buildTransition(dir: string): Transition {
  const spec = (id: string): string => path.join(fixtureRoot, dir, 'specs', id + '.md');
  const out = (id: string): string => path.join(fixtureRoot, dir, 'out', id + '.md');
  const ids = ['keep1', 'keep2', 'retire1', 'retire2', 'chgpath', 'specchg', 'artchg'];
  for (const id of ids) {
    writeFixture(dir + '/out/' + id + '.md', id + ' v1\n');
    writeFixture(dir + '/specs/' + id + '.md', '# spec ' + id + '\n');
  }
  const predUnits: UnitSpec[] = ids.map((id) => ({ unit_id: id, path: id + '.md', spec_path: spec(id) }));
  const predAbs = writeManifest(dir, predUnits, 1);
  seedAttempt(dir, predAbs, dir + '-seed', ids.map((unit_id) => ({
    unit_id, result: 'done' as const, outputs: [out(unit_id)],
  })));
  // Successor composition: retire1/retire2 leave units[], new1 is added,
  // keep2 is the rewrite set, chgpath moves only its output path, specchg's
  // entry stays equal while its spec bytes change, and artchg's entry stays
  // equal while its artifact bytes change.
  writeFixture(dir + '/out/chgpath-v2.md', 'chgpath v1\n');
  writeFixture(dir + '/specs/new1.md', '# spec new1\n');
  writeFixture(dir + '/specs/specchg.md', '# spec specchg v2\n');
  writeFixture(dir + '/out/artchg.md', 'artchg v2 external\n');
  const succUnits: UnitSpec[] = [
    { unit_id: 'keep1', path: 'keep1.md', spec_path: spec('keep1') },
    { unit_id: 'keep2', path: 'keep2.md', spec_path: spec('keep2') },
    { unit_id: 'new1', path: 'new1.md', spec_path: spec('new1') },
    { unit_id: 'chgpath', path: 'chgpath-v2.md', spec_path: spec('chgpath') },
    { unit_id: 'specchg', path: 'specchg.md', spec_path: spec('specchg') },
    { unit_id: 'artchg', path: 'artchg.md', spec_path: spec('artchg') },
  ];
  const succAbs = writeManifestFile(dir, 'manifest.next.yaml', succUnits, 2);
  return { dir, predAbs, succAbs };
}

afterAll(() => {
  fixtureScratch.cleanup();
});

describe('criterion 1: retained units carry into the successor request', () => {
  test('kept complete units read complete through status readers and batch-lane sync after publication', () => {
    const { dir, predAbs, succAbs } = buildTransition('transition');
    const predId = requestIdFor(manifestOf(dir));
    const result = transferInventory(predAbs, succAbs, new Set(['keep2']));
    const succId = result.request_id;
    expect(succId).not.toBe(predId);
    expect(result.carried).toEqual(['keep1']);

    // The carried record lands under the successor request verbatim except
    // request_id, with attempt history and carried_from lineage kept.
    const mid = readOutcomes(manifestDir(dir));
    const carried: StoredUnitOutcome = mid.requests[succId].units['keep1'];
    const source: StoredUnitOutcome = mid.requests[predId].units['keep1'];
    expect(mid.requests[succId].manifest_path).toBe(mid.requests[predId].manifest_path);
    expect(carried.request_id).toBe(succId);
    expect(carried.carried_from).toBe(predId);
    expect(carried.disposition).toBe('complete');
    expect(carried.attempts).toEqual(source.attempts);
    expect(carried.attempt_id).toBe(source.attempt_id);
    expect(carried.log_fingerprint).toBe(source.log_fingerprint);
    expect(carried.artifact_revision).toEqual(source.artifact_revision);
    expect(carried.input_revision).toBe(source.input_revision);
    for (const id of ['keep2', 'new1', 'chgpath', 'specchg', 'artchg']) {
      expect(mid.requests[succId].units[id], id + ' uncarried').toBeUndefined();
    }

    // Before publication the predecessor request is still live and reads
    // exactly as before (criterion 3 head).
    const before = readOutcomes(manifestDir(dir));
    expect(before.requests[predId].units['keep1'].current).toBe(true);
    expect(unitStatus(manifestDir(dir), { unit_id: 'keep1' })).toBe('complete');

    publish(dir, succAbs);

    // After publication every successor reader agrees: keep1 complete; the
    // added unit, the rewrite-set unit and every changed unit pending; the
    // retired units out of the manifest.
    const manifest = manifestOf(dir);
    const unfinished = [...unfinishedUnits(manifestDir(dir), manifest as { units: unknown[] })].sort();
    expect(unfinished).toEqual(['artchg', 'chgpath', 'keep2', 'new1', 'specchg']);
    expect(unitStatus(manifestDir(dir), { unit_id: 'keep1' })).toBe('complete');
    for (const id of ['keep2', 'new1', 'chgpath', 'specchg', 'artchg', 'retire1', 'retire2']) {
      expect(unitStatus(manifestDir(dir), { unit_id: id }), id + ' pending').toBe('pending');
    }

    const r = run(['bun', batchLane, 'sync', rel(manifestAbs(dir))]);
    expect(r.code === 0, 'sync exited ' + r.code + ': ' + r.stderr).toBe(true);
    expect(r.stdout).toBe('1 complete\n5 pending\n');
    const statuses = statusByUnit(manifestAbs(dir));
    expect(statuses.get('keep1')).toBe('complete');
    for (const id of ['keep2', 'new1', 'chgpath', 'specchg', 'artchg']) {
      expect(statuses.get(id), id + ' sync status').toBe('pending');
    }

    // The predecessor request stays as history: not live, record intact.
    const after = readOutcomes(manifestDir(dir));
    expect(after.requests[predId].units['keep1'].current).toBe(false);
    expect(after.requests[predId].units['keep1'].disposition).toBe('complete');
  });
});

describe('criterion 2: predecessor proof never satisfies the successor', () => {
  test('a retired unit re-added with an identical entry and unchanged bytes stays pending', () => {
    const dir = 'readd';
    const spec = (id: string): string => path.join(fixtureRoot, dir, 'specs', id + '.md');
    const out = (id: string): string => path.join(fixtureRoot, dir, 'out', id + '.md');
    for (const id of ['u1', 'u2']) {
      writeFixture(dir + '/specs/' + id + '.md', '# spec ' + id + '\n');
      writeFixture(dir + '/out/' + id + '.md', id + ' body\n');
    }
    const unitsGen1: UnitSpec[] = [
      { unit_id: 'u1', path: 'u1.md', spec_path: spec('u1') },
      { unit_id: 'u2', path: 'u2.md', spec_path: spec('u2') },
    ];
    writeManifest(dir, unitsGen1, 1);
    seedAttempt(dir, manifestAbs(dir), 'readd-r1', [
      { unit_id: 'u1', result: 'done', outputs: [out('u1')] },
      { unit_id: 'u2', result: 'done', outputs: [out('u2')] },
    ]);
    const gen1Id = requestIdFor(manifestOf(dir));

    // Generation 2 retires u1; generation 3 re-adds it with the identical
    // entry and unchanged bytes. Generation hashing keeps the gen-3 request
    // off the gen-1 id, so the retired record can never satisfy it.
    const gen2Abs = writeManifestFile(dir, 'manifest.g2.yaml', [unitsGen1[1]], 2);
    transferInventory(manifestAbs(dir), gen2Abs, new Set());
    publish(dir, gen2Abs);
    expect(unitStatus(manifestDir(dir), { unit_id: 'u1' })).toBe('pending');

    const gen3Abs = writeManifestFile(dir, 'manifest.g3.yaml', unitsGen1, 3);
    transferInventory(manifestAbs(dir), gen3Abs, new Set());
    publish(dir, gen3Abs);

    const gen3Id = requestIdFor(manifestOf(dir));
    const gen2Id = requestIdFor(load(fs.readFileSync(gen2Abs, 'utf8')) as Record<string, unknown>);
    expect(gen3Id).not.toBe(gen1Id);
    expect(gen3Id).not.toBe(gen2Id);
    expect(unitStatus(manifestDir(dir), { unit_id: 'u1' })).toBe('pending');
    const store = readOutcomes(manifestDir(dir));
    expect(store.requests[gen3Id].units['u1']).toBeUndefined();
    expect(store.requests[gen3Id].units['u2'].disposition).toBe('complete');
    expect(store.requests[gen3Id].units['u2'].carried_from).toBe(gen2Id);
  });

  test('requestIdFor hashes inventory_generation only when the field is present', () => {
    const units = [{ unit_id: 'u1', path: 'u1.md' }];
    const base = { blueprint: 'test-blueprint', output_dir: '/tmp/x', units };
    const id = requestIdFor(base);
    expect(requestIdFor({ ...base, inventory_generation: 1 })).not.toBe(id);
    expect(requestIdFor({ ...base, inventory_generation: 2 }))
      .not.toBe(requestIdFor({ ...base, inventory_generation: 1 }));
    // Adding the field later then removing it returns to today's id exactly.
    expect(requestIdFor(base)).toBe(id);
  });

  test('a manifest without inventory_generation keeps its request id and outcomes; transfer is a no-op', () => {
    const dir = 'legacy';
    const spec = path.join(fixtureRoot, dir, 'specs', 'u1.md');
    const out1 = path.join(fixtureRoot, dir, 'out', 'u1.md');
    writeFixture(dir + '/specs/u1.md', '# spec u1\n');
    writeFixture(dir + '/out/u1.md', 'u1 body\n');
    const manifestFile = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md', spec_path: spec }]);
    seedAttempt(dir, manifestFile, 'legacy-r1', [{ unit_id: 'u1', result: 'done', outputs: [out1] }]);
    const id = requestIdFor(manifestOf(dir));
    const rewritten = writeFixture(dir + '/manifest.same.yaml', fs.readFileSync(manifestFile, 'utf8'));
    expect(requestIdFor(load(fs.readFileSync(rewritten, 'utf8')) as Record<string, unknown>)).toBe(id);
    const result = transferInventory(manifestFile, rewritten, new Set());
    expect(result.request_id).toBe(id);
    expect(result.carried).toEqual([]);
    const store = readOutcomes(manifestDir(dir));
    expect(Object.keys(store.requests)).toEqual([id]);
    expect(unitStatus(manifestDir(dir), { unit_id: 'u1' })).toBe('complete');
  });
});

describe('criterion 3: interrupted transfer and rerun determinism', () => {
  test('rerunning the transfer before publication reproduces identical successor records; records are never deleted', () => {
    const { dir, predAbs, succAbs } = buildTransition('rerun');
    const predId = requestIdFor(manifestOf(dir));
    const first = transferInventory(predAbs, succAbs, new Set(['keep2']));
    const storeFile = path.join(manifestDir(dir), 'unit-outcomes.json');
    const firstStore = fs.readFileSync(storeFile, 'utf8');
    const second = transferInventory(predAbs, succAbs, new Set(['keep2']));
    expect(second).toEqual(first);
    expect(fs.readFileSync(storeFile, 'utf8')).toBe(firstStore);

    // The predecessor request is untouched and still live until publication.
    const store = readOutcomes(manifestDir(dir));
    expect(store.requests[predId].units['keep1'].current).toBe(true);
    expect(Object.keys(store.requests).sort()).toEqual([predId, first.request_id].sort());

    publish(dir, succAbs);
    const published = readOutcomes(manifestDir(dir));
    expect(Object.keys(published.requests).sort()).toEqual([predId, first.request_id].sort());
    expect(published.requests[predId].units['keep1'].disposition).toBe('complete');
    expect(published.requests[predId].units['retire1'].disposition).toBe('complete');
  });
});
