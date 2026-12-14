/**
 * batch-size-fit Test (spine stage)
 *
 * Proves the batch-lane fit contract end to end against the real builder, the
 * real pager and the real worker frontmatters:
 * - fit's per-batch pages= equals the number of non-empty pages the rendered
 *   slot actually yields via inject-context.ts --render --page 1..10 on the
 *   handoff create emits for the same pool
 * - one sized-pool fit pass per declared batch worker, and the oversize pool
 *   refusal/regroup vocabulary (context-over-limit, then pass or
 *   unit-over-limit)
 * - the emitHandoffs backstop: a candidate batch whose render exceeds the page
 *   budget refuses create with reason=context-over-limit and leaves no file
 * - repair chunks by measured size in stable unit order, and a singleton
 *   oversize repair refuses unit-over-limit naming the unit
 * - refusal words: unit-over-limit unit=<id>, handoff-over-limit batch=shared
 *   (shared overhead alone), line-over-page passthrough
 * - batch briefs are runtime data: fit re-reads the live unit briefs, so
 *   growing a spec file between runs changes the reported size/pages
 *
 * The three write-batch-size-dependent cases (fit/render page equality,
 * repair split, repair singleton) run on the fixed size-fit-batch fixture
 * worker inside a copied .claude tree so a skill rewrite cannot move the
 * size boundary they measure; every other case stays on the real tree.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import { FINGERPRINT_PATTERN, PAGE_COUNT, PAGE_USABLE, pageBodies, pageBody } from '../../skills/_shared/scripts/context-pages';
import { makeSizeFitCopy, type SizeFitCopy } from './fixtures/size-fit/size-fit-copy';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const batchLane = path.join(scriptsDir, 'batch-lane.ts');

const scratch = createScratchRepo('batch-size-fit-');
const fixtureRoot = path.join(scratch.root, '.temp/batch-size-fit-test');
const OBJECTIVE = 'Produce every unit the handoff carries.\n';
const SLOT = 'meta-batch-slot-1';
const LOG_DIR = '.spec/testing/logs/batch-size-fit';
const PHASE = 'fit-phase';
const PARENT_JSON = JSON.stringify({
  '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
  blueprint: 'test-blueprint', phase: PHASE,
  inputs: {}, outputs: { log_path: '/.temp/batch-size-fit-test/parent.md' },
}, null, 2) + '\n';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: scratch.root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeFixture(relPath: string, content: string): string {
  const file = path.join(fixtureRoot, relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

// Absolute scratch paths: injected create-mode reads (design-variant-batch
// spec_path) are opened by context-build, which anchors repo-relative '/.temp'
// refs at its own physical checkout, not at cwd/CLAUDE_PROJECT_DIR.
const rootRef = (relPath: string): string => path.join(fixtureRoot, relPath);
const rel = (p: string): string => path.relative(scratch.root, p);

function emittedIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
}

// One long line of filler: used only where a single-line over-page blob is the
// fixture (line-over-page). Everywhere size must count without tripping the
// per-line budget, use lined() so no line exceeds the page-usable width.
function blob(word: string, len: number): string {
  return (word + ' ').repeat(Math.ceil(len / (word.length + 1))).slice(0, len);
}

// ~len chars of filler split into 60-char lines so page cuts stay line-boundary
// driven and a big file exercises context-over-limit, never line-over-page.
function lined(word: string, len: number): string {
  const line = blob(word, 59) + '\n';
  return line.repeat(Math.ceil(len / 60)).slice(0, len);
}

// Reads a worker's real batch: frontmatter so fixtures use the shipped unit
// vocabulary instead of a duplicated list.
function workerUnits(worker: string): string[] {
  const src = fs.readFileSync(path.join(repoRoot, '.claude/skills', worker, 'SKILL.md'), 'utf8');
  const m = /^---\n([\s\S]*?)\n---/.exec(src);
  const fm = load(m![1]) as { batch: { units: Record<string, string> } };
  return Object.keys(fm.batch.units);
}

// One manifest+assignments pair per worker. Units carry the worker's real
// unit types and every create-mode read key pointing at a fixture file that
// exists on disk; reads and inject keys are declared per worker below.
const WORKER_UNITS: Record<string, { types: string[]; keys: string[] }> = {
  'arch-template-build-batch': { types: ['read-card'], keys: ['spec_path'] },
  'design-compose-batch': { types: ['custom'], keys: ['content_files', 'component_map_path', 'tokens_path', 'wireframe_path', 'mockup_path', 'design_evidence_path', 'members', 'photo_map_path', 'photo_notes_path', 'source_paths'] },
  'design-variant-batch': { types: ['variant'], keys: ['spec_path', 'tokens_path', 'content_files', 'ia_path'] },
  'dev-assemble-batch': { types: ['page'], keys: [] },
  'dev-extract-batch': { types: ['page'], keys: ['spec_path', 'context_paths'] },
  'test-check-batch': { types: ['universal', 'quality-criteria'], keys: [] },
  'test-meta-tag-batch': { types: ['meta-tags'], keys: [] },
  'test-schema-batch': { types: ['schema'], keys: [] },
  'write-batch': { types: ['service-page', 'legal-page'], keys: ['spec_path', 'source_paths'] },
  'test-rendered-satellite-batch': { types: ['site'], keys: ['spec_path'] },
  'write-satellite-batch': { types: ['article'], keys: ['spec_path'] },
};

const LIST_KEYS = new Set(['content_files', 'context_paths', 'source_paths']);

// Writes one fixture dir per worker: per-unit spec/read files plus a manifest
// and a single-batch assignments file covering every declared unit.
function writeWorkerFixture(worker: string, unitCount: number, specLen: number): { manifestRel: string; assignmentsRel: string } {
  const dir = 'pool/' + worker;
  const spec = WORKER_UNITS[worker];
  const unitsYaml: string[] = [];
  const ids: string[] = [];
  for (let i = 1; i <= unitCount; i++) {
    const id = 'u' + i;
    ids.push(id);
    const specFile = dir + '/specs/' + id + '.md';
    writeFixture(specFile, '# ' + worker + ' unit ' + id + '\n' + lined('requirement', Math.max(0, specLen - 40)));
    const fields: string[] = [
      '- unit_id: ' + id,
      '  unit_type: ' + spec.types[(i - 1) % spec.types.length],
      '  path: out/' + id + '.md',
      '  status: pending',
    ];
    for (const key of spec.keys) {
      if (key === 'members') {
        fields.push('  ' + key + ': null');
      } else if (key === 'spec_path') {
        fields.push('  spec_path: ' + rootRef(specFile));
      } else if (LIST_KEYS.has(key)) {
        const f = dir + '/inputs/' + id + '-' + key + '.json';
        writeFixture(f, '{ "unit": "' + id + '" }\n');
        fields.push('  ' + key + ':', '  - ' + rootRef(f));
      } else {
        const f = dir + '/inputs/' + id + '-' + key + '.md';
        writeFixture(f, '# ' + key + ' for ' + id + '\n');
        fields.push('  ' + key + ': ' + rootRef(f));
      }
    }
    unitsYaml.push(fields.join('\n'));
  }
  writeFixture(dir + '/manifest.yaml', 'blueprint: test-blueprint\noutput_dir: out\nunits:\n' + unitsYaml.join('\n') + '\n');
  writeFixture(dir + '/assignments.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [' + ids.join(', ') + ']\n');
  return {
    manifestRel: rel(path.join(fixtureRoot, dir, 'manifest.yaml')),
    assignmentsRel: rel(path.join(fixtureRoot, dir, 'assignments.yaml')),
  };
}

function runFit(manifestRel: string, assignmentsRel: string, skill: string): RunResult {
  return run(['bun', batchLane, 'fit', manifestRel, assignmentsRel, skill,
    '--objective', rel(path.join(fixtureRoot, 'objective.txt')),
    '--log-dir', LOG_DIR, '--parent', PARENT]);
}

function runCreate(manifestRel: string, assignmentsRel: string, handoffDirAbs: string, prefix: string, skill: string): RunResult {
  return run(['bun', batchLane, 'create',
    manifestRel, assignmentsRel, rel(handoffDirAbs),
    prefix, '1', rel(path.join(fixtureRoot, 'objective.txt')),
    LOG_DIR, PARENT, skill]);
}

// Copy-side helpers for the size-fit fixture cases: one copied .claude tree
// per file (git-inited by makeSizeFitCopy so spawned CLIs resolve REPO to the
// copy root), every moved-test path under <copy>/.temp/<case>/. runIn pins
// CLAUDE_PROJECT_DIR to the copy so in-process repo lookups agree.
let sizeFit: SizeFitCopy | null = null;
const copyTemp = (copyRoot: string): string => path.join(copyRoot, '.temp');
const copyScript = (copyRoot: string, name: string): string =>
  path.join(copyRoot, '.claude/skills/_shared/scripts', name);

// Lazily creates the copy and its shared objective file; case dirs isolate
// each moved test's fixtures under .temp/<case>/.
function copyRootForCase(): string {
  if (sizeFit === null) {
    sizeFit = makeSizeFitCopy();
    writeCopyRef(sizeFit.copyRoot, 'objective.txt', OBJECTIVE);
  }
  return sizeFit.copyRoot;
}

function runIn(copyRoot: string, cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: copyRoot, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CLAUDE_PROJECT_DIR: copyRoot } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

// Same argument shape as rootRef for the copy: a '/'-prefixed path under the
// copy root (/.temp/... resolves via the copy's repo-paths markers).
const copyRel = (copyRoot: string, p: string): string => '/' + path.relative(copyRoot, p);

// Writes relPath under <copy>/.temp/ and returns its copyRel form; fixture
// paths are built from the returned ref, never from the real fixtureRoot.
function writeCopyRef(copyRoot: string, relPath: string, content: string): string {
  const file = path.join(copyTemp(copyRoot), relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return copyRel(copyRoot, file);
}

const copyObjectiveArg = (copyRoot: string): string => copyRel(copyRoot, path.join(copyTemp(copyRoot), 'objective.txt'));
const copyParentArg = (copyRoot: string): string => writeCopyRef(copyRoot, 'parent-blueprint.json', PARENT_JSON);

function runCopyFit(copyRoot: string, manifestArg: string, assignmentsArg: string): RunResult {
  return runIn(copyRoot, ['bun', copyScript(copyRoot, 'batch-lane.ts'), 'fit', manifestArg, assignmentsArg, 'size-fit-batch',
    '--objective', copyObjectiveArg(copyRoot), '--log-dir', LOG_DIR, '--parent', copyParentArg(copyRoot)]);
}

function runCopyCreate(copyRoot: string, manifestArg: string, assignmentsArg: string, handoffDirAbs: string, prefix: string, skill: string = 'size-fit-batch'): RunResult {
  return runIn(copyRoot, ['bun', copyScript(copyRoot, 'batch-lane.ts'), 'create',
    manifestArg, assignmentsArg, copyRel(copyRoot, handoffDirAbs),
    prefix, '1', copyObjectiveArg(copyRoot), LOG_DIR, copyParentArg(copyRoot), skill]);
}

// fit prints one 'batch=<id> pages=<n> size=<n>' line per emitted batch.
function fitPages(stdout: string): Map<string, number> {
  const pages = new Map<string, number>();
  for (const line of stdout.split('\n')) {
    const m = /^batch=(\S+) pages=(\d+) size=(\d+)$/.exec(line);
    if (m) pages.set(m[1], Number(m[2]));
  }
  return pages;
}

fs.rmSync(fixtureRoot, { recursive: true, force: true });
fs.mkdirSync(fixtureRoot, { recursive: true });
writeFixture('objective.txt', OBJECTIVE);
writeFixture('parent-blueprint.json', PARENT_JSON);
const PARENT = rel(path.join(fixtureRoot, 'parent-blueprint.json'));

// ---------------------------------------------------------------------------
// Criterion 1: fit's pages= equals the paged slot render's real page count.
// size-fit-batch pool of 6 units over 2 batches on the fixture copy, each
// render spanning >1 page (asserted, not assumed: pages >= 2 and < PAGE_COUNT).
// ---------------------------------------------------------------------------
test('fit pages equal the emitted handoff slot-render page count (size-fit-batch)', () => {
  const copyRoot = copyRootForCase();
  let units = '';
  for (let i = 1; i <= 6; i++) {
    const specArg = writeCopyRef(copyRoot, 'eq/specs/w' + i + '.md', '# spec w' + i + '\n' + lined('lorem', 9000));
    units += '- unit_id: w' + i + '\n  unit_type: service-page\n  path: pages/w' + i + '.md\n  spec_path: ' + specArg + '\n  status: pending\n';
  }
  const manifestArg = writeCopyRef(copyRoot, 'eq/manifest.yaml', 'blueprint: test-blueprint\noutput_dir: out\nunits_per_batch: 3\nunits:\n' + units);
  const assignmentsArg = writeCopyRef(copyRoot, 'eq/assignments.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [w1, w2, w3]\n- batch_id: 2\n  unit_ids: [w4, w5, w6]\n');

  const fit = runCopyFit(copyRoot, manifestArg, assignmentsArg);
  expect(fit.code === 0, 'fit exited ' + fit.code + ': ' + fit.stderr).toBe(true);
  const pages = fitPages(fit.stdout);
  expect(pages.size === 2, 'expected 2 emitted batches, got: ' + fit.stdout).toBe(true);
  for (const [bid, n] of pages) {
    expect(n >= 2, 'batch ' + bid + ' must span at least 2 pages, got ' + n).toBe(true);
    expect(n < PAGE_COUNT, 'batch ' + bid + ' must stay under the page budget, got ' + n).toBe(true);
  }

  const dir = path.join(copyTemp(copyRoot), 'eq/handoffs');
  const create = runCopyCreate(copyRoot, manifestArg, assignmentsArg, dir, 'eq');
  expect(create.code === 0, 'create exited ' + create.code + ': ' + create.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 2, 'expected 2 handoffs, got: ' + files.join(', ')).toBe(true);
  for (const f of files) {
    const bid = /^eq-r1-b(.+)\.json$/.exec(f)![1];
    const expected = pages.get(bid);
    expect(expected !== undefined, 'no fit pages for ' + f + ': ' + fit.stdout).toBe(true);
    const handoffArg = copyRel(copyRoot, path.join(dir, f));
    let nonEmpty = 0;
    const bodies: string[] = [];
    for (let n = 1; n <= PAGE_COUNT; n++) {
      const r = runIn(copyRoot, ['bun', copyScript(copyRoot, 'inject-context.ts'), '--render', SLOT, handoffArg, '--page', String(n)]);
      expect(r.code === 0, '--page ' + n + ' for ' + f + ' exited ' + r.code + ': ' + r.stderr).toBe(true);
      const page = r.stdout;
      const lastNl = page.lastIndexOf('\n');
      expect(FINGERPRINT_PATTERN.test(page.slice(lastNl + 1)), 'page ' + n + ' last line is not the fingerprint: ' + page.slice(lastNl + 1)).toBe(true);
      const body = pageBody(page);
      bodies.push(body);
      if (body.length > 0) nonEmpty++;
    }
    expect(nonEmpty === expected, 'handoff ' + f + ' renders ' + nonEmpty + ' non-empty pages, fit said ' + expected).toBe(true);
    const full = runIn(copyRoot, ['bun', copyScript(copyRoot, 'inject-context.ts'), '--render', SLOT, handoffArg]);
    expect(full.code === 0, 'full render for ' + f + ' exited ' + full.code + ': ' + full.stderr).toBe(true);
    expect(bodies.join('') === full.stdout, 'paged bodies for ' + f + ' must rejoin into the full render').toBe(true);
  }
});

// ---------------------------------------------------------------------------
// Criterion 2: one sized-pool fit pass per writer's worker. The writer ->
// worker mapping is: write -> write-batch, write-satellite-batch; dev ->
// dev-assemble-batch, dev-extract-batch; design -> design-compose-batch,
// design-variant-batch; arch ->
// arch-template-build-batch; test -> test-check-batch, test-meta-tag-batch,
// test-schema-batch, test-rendered-satellite-batch.
// ---------------------------------------------------------------------------
for (const worker of Object.keys(WORKER_UNITS)) {
  test('fit accepts a sized unit pool for ' + worker, () => {
    const fix = writeWorkerFixture(worker, 3, 8192);
    const declared = workerUnits(worker);
    for (const t of WORKER_UNITS[worker].types) {
      expect(declared.includes(t), worker + ' does not declare unit_type ' + t).toBe(true);
    }
    const r = runFit(fix.manifestRel, fix.assignmentsRel, worker);
    expect(r.code === 0, worker + ' fit exited ' + r.code + ': ' + r.stderr).toBe(true);
    expect(r.stdout.includes('batch=1 pages='), worker + ' fit printed no pages line: ' + r.stdout).toBe(true);
  });
}

// Oversize pool: write-batch carries spec_path as a pass-through key only (no
// inject), so a spec file cannot grow its render; the worker that turns unit
// briefs into render bytes is design-variant-batch via batch.inject.create.
test('oversize unit pool refuses context-over-limit then passes or refuses unit-over-limit when split (design-variant-batch)', () => {
  const fix = writeWorkerFixture('design-variant-batch', 4, 68 * 1024);
  const r = runFit(fix.manifestRel, fix.assignmentsRel, 'design-variant-batch');
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('reason=context-over-limit'), 'expected context-over-limit: ' + r.stderr).toBe(true);
  expect(r.stderr.includes('skill=design-variant-batch') && r.stderr.includes('batch=1'), 'refusal names skill and batch: ' + r.stderr).toBe(true);

  // Regroup the same pool into singleton batches: the loop terminates in the
  // documented vocabulary (pass, or unit-over-limit naming the unit).
  const assignments = ['batches:'];
  for (let i = 1; i <= 4; i++) {
    assignments.push('- batch_id: ' + i, '  unit_ids: [u' + i + ']');
  }
  writeFixture('pool/design-variant-batch/assignments.yaml', assignments.join('\n') + '\n');
  const r2 = runFit(fix.manifestRel, fix.assignmentsRel, 'design-variant-batch');
  const ok = r2.code === 0;
  const unitRefused = r2.code === 1 && /reason=unit-over-limit unit=u\d/.test(r2.stderr);
  expect(ok || unitRefused, 'split-pool fit must pass or refuse unit-over-limit, got ' + r2.code + ': ' + r2.stderr).toBe(true);
});

test('fit prints no success output when a later batch refuses', () => {
  const fix = writeWorkerFixture('design-variant-batch', 2, 1024);
  writeFixture('pool/design-variant-batch/specs/u2.md', '# oversized variant\n' + lined('requirement', 310000));
  writeFixture('pool/design-variant-batch/assignments.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [u1]\n- batch_id: 2\n  unit_ids: [u2]\n');
  const result: RunResult = runFit(fix.manifestRel, fix.assignmentsRel, 'design-variant-batch');
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('reason=unit-over-limit');
  expect(result.stderr).toContain('unit=u2');
  expect(result.stdout).toBe('');
});

// ---------------------------------------------------------------------------
// Criterion 3: emitHandoffs backstop. A candidate batch whose render exceeds
// the page budget refuses create and leaves no files.
// ---------------------------------------------------------------------------
test('create refuses a batch whose render exceeds the page budget and writes nothing', () => {
  const fix = writeWorkerFixture('design-variant-batch', 4, 80 * 1024);
  const handoffDir = path.join(fixtureRoot, 'backstop-handoffs');
  const r = runCreate(fix.manifestRel, fix.assignmentsRel, handoffDir, 'bstop', 'design-variant-batch');
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('reason=context-over-limit'), 'expected context-over-limit: ' + r.stderr).toBe(true);
  expect(emittedIn(handoffDir).length === 0, 'no handoff may be emitted, got: ' + emittedIn(handoffDir).join(', ')).toBe(true);
});

// ---------------------------------------------------------------------------
// Criterion 4: repair size-chunking. Repair items carry the size (repair mode
// does not inject spec files); units_per_batch is set high so size binds first.
// ---------------------------------------------------------------------------
// Gate pair under the copy case dir; the gate handoff's log_path is a
// copyRel '/.temp/...' ref so the copy's repair resolves it under the copy.
function writeCopyGate(copyRoot: string, dir: string): string {
  const logArg = writeCopyRef(copyRoot, dir + '/gate-log.md', '---\nskill: gate-fit\nstatus: success\n---\n\n# gate run\n\n## Summary\n\nAll units checked.\n\nCoverage: complete\n');
  return writeCopyRef(copyRoot, dir + '/gate-handoff.json',
    JSON.stringify({ id: 'gate-fit-1', outputs: { log_path: logArg } }, null, 2) + '\n');
}

// One repair entry whose handoff payload is ~noteLen*4 chars spread over four
// items entries (single long YAML scalars are fine; the renderer only ever
// prints them inside the handoff JSON's own item lines). Four notes at 11K
// packs two per page: a 3-item candidate lands on page 9, a 4-item on 11.
function copyRepairEntry(copyRoot: string, dir: string, id: string, noteLen: number): string {
  const lines = [
    '- unit_id: ' + id,
    '  unit_type: service-page',
    '  path: ' + id + '.md',
    '  spec_path: ' + copyRel(copyRoot, path.join(copyTemp(copyRoot), dir, 'out', id + '.md')),
    '  kind: violations',
    '  items:',
  ];
  for (let i = 0; i < 4; i++) lines.push('  - note: ' + blob('repair', noteLen));
  return lines.join('\n');
}

// The emitted repair item shape for the same entry: unit/path/output_path
// rebased under the envelope's out dir, repair kind and items preserved.
function copyRepairItem(copyRoot: string, dir: string, id: string, noteLen: number): Record<string, unknown> {
  const outRef = copyRel(copyRoot, path.join(copyTemp(copyRoot), dir, 'out'));
  return {
    unit_id: id,
    unit_type: 'service-page',
    path: outRef + '/' + id + '.md',
    output_path: outRef + '/' + id + '.md',
    spec_path: outRef + '/' + id + '.md',
    repair: { kind: 'violations', items: Array.from({ length: 4 }, () => ({ note: blob('repair', noteLen) })) },
  };
}

// Full slot render of a candidate batch handoff through the copy's
// inject-context, returning checkFit's pages_needed count: real bodies on a
// clean walk, the length lower bound when a long line stops the walk early.
function copyRenderPages(copyRoot: string, dir: string, items: Record<string, unknown>[], name: string): number {
  const handoff = { '$schema': 'handoff-v1', id: 'premise-' + name, mode: 'direct', skill: 'size-fit-batch', work: { items } };
  const handoffArg = writeCopyRef(copyRoot, dir + '/premise-' + name + '.json', JSON.stringify(handoff, null, 2) + '\n');
  const r = runIn(copyRoot, ['bun', copyScript(copyRoot, 'inject-context.ts'), '--render', SLOT, handoffArg]);
  expect(r.code === 0, 'premise render ' + name + ' exited ' + r.code + ': ' + r.stderr).toBe(true);
  const cut = pageBodies(r.stdout);
  return cut.status === 'ok' ? cut.bodies.length : Math.ceil(r.stdout.length / PAGE_USABLE);
}

test('repair cuts batches at the size boundary in stable unit order', () => {
  const copyRoot = copyRootForCase();
  const dir = 'rsz';
  const gateArg = writeCopyGate(copyRoot, dir);
  const entries: string[] = [];
  for (let i = 1; i <= 5; i++) {
    writeCopyRef(copyRoot, dir + '/out/r' + i + '.md', '# old r' + i + '\n');
    entries.push(copyRepairEntry(copyRoot, dir, 'r' + i, 11 * 1024));
  }
  const repairsArg = writeCopyRef(copyRoot, dir + '/gate-fit-1/repairs-size.yaml',
    'blueprint: test-blueprint\noutput_dir: ' + copyRel(copyRoot, path.join(copyTemp(copyRoot), dir, 'out')) + '\nunits_per_batch: 8\ngate_handoff_id: gate-fit-1\nrepairs:\n' + entries.join('\n') + '\n');

  // Split premise: the 3-item candidate renders inside the page budget while
  // the 4-item candidate exceeds it, so the cut must land after r3.
  const item = (id: string): Record<string, unknown> => copyRepairItem(copyRoot, dir, id, 11 * 1024);
  const pages3 = copyRenderPages(copyRoot, dir, ['r1', 'r2', 'r3'].map(item), '3');
  const pages4 = copyRenderPages(copyRoot, dir, ['r1', 'r2', 'r3', 'r4'].map(item), '4');
  expect(pages3 <= PAGE_COUNT, '3-item candidate must fit the page budget, got ' + pages3).toBe(true);
  expect(pages4 > PAGE_COUNT, '4-item candidate must exceed the page budget, got ' + pages4).toBe(true);

  const handoffDir = path.join(copyTemp(copyRoot), dir, 'handoffs-size');
  const r = runIn(copyRoot, ['bun', copyScript(copyRoot, 'batch-lane.ts'), 'repair',
    repairsArg,
    copyRel(copyRoot, handoffDir), 'rsz', '2', copyObjectiveArg(copyRoot),
    LOG_DIR, copyParentArg(copyRoot), 'size-fit-batch', gateArg]);
  expect(r.code === 0, 'repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(handoffDir);
  expect(files.length === 2, 'expected 2 handoffs (3 fit, then the rest), got: ' + files.join(', ')).toBe(true);
  const itemsOf = (f: string): string[] =>
    (JSON.parse(fs.readFileSync(path.join(handoffDir, f), 'utf8')).work.items as Record<string, unknown>[]).map((u) => u.unit_id as string);
  expect(itemsOf(files[0]).join(',') === 'r1,r2,r3', 'first batch must hold the 3-item fitting prefix: ' + JSON.stringify(itemsOf(files[0]))).toBe(true);
  expect(itemsOf(files[1]).join(',') === 'r4,r5', 'second batch must continue in file order: ' + JSON.stringify(itemsOf(files[1]))).toBe(true);
});

test('repair refuses a singleton oversize unit naming its unit_id', () => {
  const copyRoot = copyRootForCase();
  const dir = 'rov';
  const gateArg = writeCopyGate(copyRoot, dir);
  writeCopyRef(copyRoot, dir + '/out/big1.md', '# old big1\n');
  writeCopyRef(copyRoot, dir + '/out/small.md', '# old small\n');
  const repairsArg = writeCopyRef(copyRoot, dir + '/gate-fit-1/repairs-oversize.yaml',
    'blueprint: test-blueprint\noutput_dir: ' + copyRel(copyRoot, path.join(copyTemp(copyRoot), dir, 'out')) + '\nunits_per_batch: 8\ngate_handoff_id: gate-fit-1\nrepairs:\n' +
    copyRepairEntry(copyRoot, dir, 'big1', 56 * 1024) + '\n' + copyRepairEntry(copyRoot, dir, 'small', 400) + '\n');

  // Singleton premise: big1 alone renders over the page budget, so it must
  // refuse as the first item of its candidate batch.
  const big1Pages = copyRenderPages(copyRoot, dir, [copyRepairItem(copyRoot, dir, 'big1', 56 * 1024)], 'big1');
  expect(big1Pages > PAGE_COUNT, 'big1 candidate must exceed the page budget, got ' + big1Pages).toBe(true);

  const handoffDir = path.join(copyTemp(copyRoot), dir, 'handoffs-oversize');
  const r = runIn(copyRoot, ['bun', copyScript(copyRoot, 'batch-lane.ts'), 'repair',
    repairsArg,
    copyRel(copyRoot, handoffDir), 'rov', '2', copyObjectiveArg(copyRoot),
    LOG_DIR, copyParentArg(copyRoot), 'size-fit-batch', gateArg]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('reason=unit-over-limit') && r.stderr.includes('unit=big1'), 'expected unit-over-limit naming big1: ' + r.stderr).toBe(true);
  expect(emittedIn(handoffDir).length === 0, 'no handoff may be emitted, got: ' + emittedIn(handoffDir).join(', ')).toBe(true);
});

// ---------------------------------------------------------------------------
// Criterion 5: refusal words.
// ---------------------------------------------------------------------------
test('create refuses a singleton oversize unit with unit-over-limit naming the unit', () => {
  const fix = writeWorkerFixture('design-variant-batch', 1, 300 * 1024);
  const dir = path.join(fixtureRoot, 'handoffs-singleton-oversize');
  const r = runCreate(fix.manifestRel, fix.assignmentsRel, dir, 'solo', 'design-variant-batch');
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('reason=unit-over-limit') && r.stderr.includes('unit=u1'), 'expected unit-over-limit naming u1: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may be emitted, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

// A temp worker whose always-set library overflows the page budget: the
// empty-items shared-overhead probe refuses create with
// handoff-over-limit batch=shared. The library sits on the worker's own
// context_loading.always because the batch libraries key is gone
// (batch-library-map).
test('shared overhead alone refuses create with handoff-over-limit batch=shared', () => {
  const copyRoot = copyRootForCase();
  const skill = 'test-bsf-fat-batch';
  // The worker lives in the copied tree, never the live .claude: parallel
  // siblings snapshot or copy the checkout while this dir exists.
  const dir = path.join(copyRoot, '.claude/skills', skill);
  fs.mkdirSync(path.join(dir, 'libraries'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'subroutines'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'libraries', 'fat.md'), lined('fat library line', 300 * 1024));
  fs.writeFileSync(path.join(dir, 'subroutines', 'page.md'), '# page unit\n');
  const pages = Array.from({ length: PAGE_COUNT }, (_, i) =>
    '!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" ' + skill + ' "$ARGUMENTS" --page ' + (i + 1) + '`').join('\n');
  fs.writeFileSync(path.join(dir, 'SKILL.md'),
    '---\nname: ' + skill + '\ndescription: Temp fat-library worker.\ncontext: fork\nagent: general-purpose\nbackground: true\n' +
    'model: claude-opus-5-5\neffort: medium\nallowed-tools: [Read, Write]\nargument-hint: "[handoff-json-path]"\nargument-kind: handoff\noutput-type: log\n' +
    'context_loading:\n  always:\n    libraries: [libraries/fat.md]\n' +
    'batch:\n  parent: ' + skill + '\n  units:\n    page: page\n---\n\n# Temp ' + skill + '\n\nHandoff path: $ARGUMENTS\n\n' + pages + '\n');
  const manifestArg = writeCopyRef(copyRoot, 'fat/manifest.yaml', 'blueprint: test-blueprint\noutput_dir: out\nunits:\n- unit_id: u1\n  unit_type: page\n  path: u1.md\n  status: pending\n');
  const assignmentsArg = writeCopyRef(copyRoot, 'fat/assignments.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [u1]\n');
  const handoffDir = path.join(copyTemp(copyRoot), 'fat/handoffs');
  const r = runCopyCreate(copyRoot, manifestArg, assignmentsArg, handoffDir, 'fat', skill);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('reason=handoff-over-limit') && r.stderr.includes('batch=shared'), 'expected handoff-over-limit batch=shared: ' + r.stderr).toBe(true);
  expect(emittedIn(handoffDir).length === 0, 'no handoff may be emitted, got: ' + emittedIn(handoffDir).join(', ')).toBe(true);
});

// A library on a selected subroutine's context_loading entry is part of the
// batch render now: an oversized one passes the empty-items probe (the probe
// selects no subroutine) and refuses the one-unit candidate with
// unit-over-limit. The private TMPDIR proves the fit stage files are removed.
test('an oversized subroutine-entry library refuses the unit batch with unit-over-limit', () => {
  const copyRoot = copyRootForCase();
  const skill = 'test-bsf-fatsub-batch';
  const dir = path.join(copyRoot, '.claude/skills', skill);
  fs.mkdirSync(path.join(dir, 'libraries'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'subroutines'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'libraries', 'fat.md'), lined('fat subroutine library line', 300 * 1024));
  fs.writeFileSync(path.join(dir, 'subroutines', 'page.md'), '# page unit\n');
  const pages = Array.from({ length: PAGE_COUNT }, (_, i) =>
    '!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" ' + skill + ' "$ARGUMENTS" --page ' + (i + 1) + '`').join('\n');
  fs.writeFileSync(path.join(dir, 'SKILL.md'),
    '---\nname: ' + skill + '\ndescription: Temp fat-subroutine-library worker.\ncontext: fork\nagent: general-purpose\nbackground: true\n' +
    'model: claude-opus-5-5\neffort: medium\nallowed-tools: [Read, Write]\nargument-hint: "[handoff-json-path]"\nargument-kind: handoff\noutput-type: log\n' +
    'context_loading:\n  always: { libraries: [] }\n  targets:\n    subroutines:\n      page:\n        libraries: [libraries/fat.md]\n' +
    'batch:\n  parent: ' + skill + '\n  units:\n    page: page\n---\n\n# Temp ' + skill + '\n\nHandoff path: $ARGUMENTS\n\n' + pages + '\n');
  const manifestArg = writeCopyRef(copyRoot, 'fatsub/manifest.yaml', 'blueprint: test-blueprint\noutput_dir: out\nunits:\n- unit_id: u1\n  unit_type: page\n  path: u1.md\n  status: pending\n');
  const assignmentsArg = writeCopyRef(copyRoot, 'fatsub/assignments.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [u1]\n');
  const handoffDir = path.join(copyTemp(copyRoot), 'fatsub/handoffs');
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'fatsub-tmp-'));
  try {
    const proc = Bun.spawnSync(['bun', copyScript(copyRoot, 'batch-lane.ts'), 'create',
      manifestArg, assignmentsArg, copyRel(copyRoot, handoffDir),
      'fatsub', '1', copyObjectiveArg(copyRoot), LOG_DIR, copyParentArg(copyRoot), skill], {
      cwd: copyRoot,
      stdout: 'pipe',
      stderr: 'pipe',
      env: { ...process.env, CLAUDE_PROJECT_DIR: copyRoot, TMPDIR: tmpHome },
    });
    expect(proc.exitCode === 1, 'expected exit 1, got ' + proc.exitCode + ': ' + proc.stdout.toString()).toBe(true);
    const stderr = proc.stderr.toString();
    expect(stderr.includes('reason=unit-over-limit') && stderr.includes('unit=u1'), 'expected unit-over-limit naming u1: ' + stderr).toBe(true);
    expect(emittedIn(handoffDir).length === 0, 'no handoff may be emitted, got: ' + emittedIn(handoffDir).join(', ')).toBe(true);
    const leftovers = fs.readdirSync(tmpHome).filter((n) => n.startsWith('batch-fit-') || n.startsWith('batch-lane-'));
    expect(leftovers, 'fit staging files left behind: ' + leftovers.join(', ')).toEqual([]);
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('a single over-page line in an injected spec passes through as line-over-page', () => {
  const fix = writeWorkerFixture('design-variant-batch', 2, 4096);
  fs.writeFileSync(path.join(fixtureRoot, 'pool/design-variant-batch/specs/u1.md'),
    '# spec u1\n' + 'x'.repeat(30 * 1024) + '\n');
  const dir = path.join(fixtureRoot, 'handoffs-line-over-page');
  const r = runCreate(fix.manifestRel, fix.assignmentsRel, dir, 'lop', 'design-variant-batch');
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('reason=line-over-page'), 'expected line-over-page: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may be emitted, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

// ---------------------------------------------------------------------------
// Criterion 6: batch briefs are runtime data. fit re-reads the live spec files,
// so growing one between runs changes the measured size (and pages once the
// growth crosses a page boundary).
// ---------------------------------------------------------------------------
test('batch briefs are runtime data: fit re-reads live unit briefs', () => {
  const fix = writeWorkerFixture('design-variant-batch', 2, 8 * 1024);
  const before = runFit(fix.manifestRel, fix.assignmentsRel, 'design-variant-batch');
  expect(before.code === 0, 'first fit exited ' + before.code + ': ' + before.stderr).toBe(true);
  const specFile = path.join(fixtureRoot, 'pool/design-variant-batch/specs/u1.md');
  fs.writeFileSync(specFile, fs.readFileSync(specFile, 'utf8') + '\n' + lined('grown requirement', 60 * 1024));
  const after = runFit(fix.manifestRel, fix.assignmentsRel, 'design-variant-batch');
  expect(after.code === 0, 'second fit exited ' + after.code + ': ' + after.stderr).toBe(true);
  const sizeOf = (out: string): number => Number(/size=(\d+)/.exec(out)![1]);
  const pagesOf = (out: string): number => Number(/pages=(\d+)/.exec(out)![1]);
  expect(sizeOf(after.stdout) > sizeOf(before.stdout),
    'growing a unit brief must change the measured size: ' + before.stdout.trim() + ' -> ' + after.stdout.trim()).toBe(true);
  expect(pagesOf(after.stdout) > pagesOf(before.stdout),
    'growing a unit brief must change the page count: ' + before.stdout.trim() + ' -> ' + after.stdout.trim()).toBe(true);
});

// ---------------------------------------------------------------------------
// --batch-type scopes fit/create to one batch_type subset of a mixed file
// (compute-audit-batches shape); unfiltered, foreign unit types refuse.
// ---------------------------------------------------------------------------
test('--batch-type scopes fit and create to one worker subset of a mixed file', () => {
  writeFixture('bt/manifest.yaml', 'blueprint: test-blueprint\noutput_dir: out\nunits:\n' +
    '- unit_id: p1\n  unit_type: meta-tags\n  path: meta/p1.md\n  status: pending\n' +
    '- unit_id: s1\n  unit_type: schema\n  path: schema/s1.md\n  status: pending\n');
  writeFixture('bt/assignments.yaml', 'batches:\n' +
    '- batch_id: 1\n  batch_type: meta-tags\n  unit_ids: [p1]\n' +
    '- batch_id: 2\n  batch_type: schema\n  unit_ids: [s1]\n');
  const manifestRel = rel(path.join(fixtureRoot, 'bt/manifest.yaml'));
  const assignmentsRel = rel(path.join(fixtureRoot, 'bt/assignments.yaml'));

  const fitMt = run(['bun', batchLane, 'fit', manifestRel, assignmentsRel, 'test-meta-tag-batch',
    '--objective', rel(path.join(fixtureRoot, 'objective.txt')), '--log-dir', LOG_DIR, '--parent', PARENT,
    '--batch-type', 'meta-tags']);
  expect(fitMt.code === 0, 'meta-tags fit exited ' + fitMt.code + ': ' + fitMt.stderr).toBe(true);
  expect(/^batch=1 pages=\d+ size=\d+$/m.test(fitMt.stdout) && !/^batch=2 /m.test(fitMt.stdout),
    'meta-tags fit must cover only batch 1: ' + fitMt.stdout).toBe(true);
  const fitSc = run(['bun', batchLane, 'fit', manifestRel, assignmentsRel, 'test-schema-batch',
    '--objective', rel(path.join(fixtureRoot, 'objective.txt')), '--log-dir', LOG_DIR, '--parent', PARENT,
    '--batch-type', 'schema']);
  expect(fitSc.code === 0 && /^batch=2 pages=/m.test(fitSc.stdout) && !/^batch=1 /m.test(fitSc.stdout),
    'schema fit must cover only batch 2: ' + fitSc.code + ' ' + fitSc.stderr + ' ' + fitSc.stdout).toBe(true);

  const unfiltered = runFit(manifestRel, assignmentsRel, 'test-schema-batch');
  expect(unfiltered.code === 1 && unfiltered.stderr.includes('batch-unmapped-unit-type'),
    'unfiltered fit must refuse foreign unit types: ' + unfiltered.stderr).toBe(true);

  const dir = path.join(fixtureRoot, 'bt/handoffs');
  const create = run(['bun', batchLane, 'create', manifestRel, assignmentsRel, rel(dir),
    'bt', '1', rel(path.join(fixtureRoot, 'objective.txt')), LOG_DIR, PARENT, 'test-meta-tag-batch',
    '--batch-type', 'meta-tags']);
  expect(create.code === 0, 'create exited ' + create.code + ': ' + create.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1 && files[0].includes('-b1'), 'create must emit only the meta-tags batch: ' + files.join(', ')).toBe(true);
});

afterAll(() => {
  scratch.cleanup();
  sizeFit?.cleanup();
});
