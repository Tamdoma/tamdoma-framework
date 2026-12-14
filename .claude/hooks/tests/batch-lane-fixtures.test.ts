/**
 * batch-lane-fixtures Test
 *
 * Fixture coverage for the declared batch workers: write-batch,
 * dev-extract-batch, design-variant-batch and dev-assemble-batch. For each
 * worker the test builds minimal manifest/assignments/repairs fixtures plus
 * the small input files the worker's batch.reads map requires (spec files,
 * tokens, content files, IA), runs the real batch-lane.ts CLI, then runs the
 * real validate-handoff.ts on every emitted handoff. Covers create for the
 * three fixture workers, repair for all four, and review_only for write-batch
 * and dev-extract-batch (design-variant-batch declares no review reads).
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createScratchRepo } from './harness/scratch-repo';

const { evaluateAttempt } = require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const batchLane = path.join(scriptsDir, 'batch-lane.ts');
const injectContext = path.join(scriptsDir, 'inject-context.ts');
const validator = path.join(repoRoot, '.claude/hooks/scripts/validate-handoff.ts');

const scratch = createScratchRepo('batch-lane-fixtures-');
const fixtureRoot = path.join(scratch.root, '.temp/batch-lane-fixtures-test');
const OBJECTIVE = 'Produce every unit the handoff carries.\n';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: scratch.root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeFixture(rel: string, content: string): string {
  const file = path.join(fixtureRoot, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

// Absolute scratch paths for unit-file refs: injected create-mode reads
// (design-variant-batch spec_path) are opened by context-build, which anchors
// repo-relative '/.temp' refs at its own physical checkout, not at
// cwd/CLAUDE_PROJECT_DIR. Envelope output_dir stays repo-rooted '/.temp/...':
// the handoff schema requires deliverable_dir repo-relative.
const rootRef = (rel: string): string => path.join(fixtureRoot, rel);
const envRef = (rel: string): string => '/' + path.relative(scratch.root, path.join(fixtureRoot, rel));
const rel = (p: string): string => path.relative(scratch.root, p);
const PARENT = rel(path.join(fixtureRoot, 'parent-blueprint.json'));

// sync sources status from the evaluator store, not file presence: seed one
// recorded complete attempt for unitId naming the on-disk artifact.
function seedComplete(manifestAbs: string, manifestDirAbs: string, unitId: string, artifactAbs: string): void {
  const handoffFile = path.join(manifestDirAbs, 'seed-' + unitId + '.json');
  fs.writeFileSync(handoffFile, JSON.stringify({
    '$schema': 'handoff-v1',
    id: 'seed-' + unitId,
    mode: 'blueprint',
    skill: 'write-batch',
    inputs: { manifest_path: manifestAbs },
    outputs: { log_path: path.join(manifestDirAbs, 'seed-' + unitId + '.md') },
    work: { batchId: 'b1', items: [{ unit_id: unitId, path: artifactAbs }] },
  }, null, 2) + '\n');
  const logFile = path.join(manifestDirAbs, 'seed-' + unitId + '.md');
  fs.writeFileSync(logFile, [
    '---',
    'skill: write-batch',
    'result: DONE',
    'coverage: complete',
    'units:',
    '  - unit_id: ' + unitId,
    '    result: done',
    '    outputs: [' + JSON.stringify(artifactAbs) + ']',
    '    findings: []',
    '---',
    '',
    '# seed log',
    '',
  ].join('\n'));
  evaluateAttempt(handoffFile, logFile);
}

function emittedIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
}

function expectValid(skill: string, file: string): void {
  const v = run(['bun', validator, skill, file]);
  expect(v.code === 0 && v.stdout.trim() === 'VALID', file + ' not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
}

function runCreate(manifestRel: string, handoffDirAbs: string, prefix: string, logDir: string, skill: string): RunResult {
  return run(['bun', batchLane, 'create',
    manifestRel,
    manifestRel.replace(/manifest\.yaml$/, 'assignments.yaml'),
    rel(handoffDirAbs),
    prefix, '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, skill]);
}

function runRepair(repairsRel: string, handoffDirAbs: string, prefix: string, logDir: string, skill: string): RunResult {
  return runRepairWithGate(repairsRel, handoffDirAbs, prefix, logDir, skill, '.temp/batch-lane-fixtures-test/gate-handoff.json');
}

function runRepairWithGate(repairsRel: string, handoffDirAbs: string, prefix: string, logDir: string, skill: string, gateRel: string): RunResult {
  return run(['bun', batchLane, 'repair',
    repairsRel,
    rel(handoffDirAbs),
    prefix, '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, skill,
    gateRel]);
}

function firstHandoff(dir: string): Record<string, unknown> {
  const files = emittedIn(dir);
  expect(files.length === 1, 'expected exactly one handoff in ' + dir + ', got ' + files.join(', ')).toBe(true);
  return JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8')) as Record<string, unknown>;
}

function firstItems(handoffDirAbs: string): Record<string, unknown>[] {
  const files = emittedIn(handoffDirAbs);
  expect(files.length === 1, 'expected exactly one handoff in ' + handoffDirAbs + ', got ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(handoffDirAbs, files[0]), 'utf8'));
  return h.work.items as Record<string, unknown>[];
}

fs.rmSync(fixtureRoot, { recursive: true, force: true });
fs.mkdirSync(fixtureRoot, { recursive: true });
writeFixture('parent-blueprint.json', JSON.stringify({
  '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
  blueprint: 'test-blueprint', phase: 'fixture-phase',
  inputs: {}, outputs: { log_path: '/.temp/batch-lane-fixtures-test/parent.md' },
}, null, 2) + '\n');
writeFixture('objective.txt', OBJECTIVE);
writeFixture('gate-log.md', '---\nskill: gate-fixture\nstatus: success\n---\n\n# gate run\n\n## Summary\n\nAll units checked.\n\nCoverage: complete\n');
writeFixture('gate-handoff.json', JSON.stringify({ id: 'gate-fixture-1', outputs: { log_path: '/.temp/batch-lane-fixtures-test/gate-log.md' } }, null, 2) + '\n');

// The repair schema-facts join names the lane manifest through the gate
// handoff chain (inputs.phase_handoff_path -> inputs.manifest_path), never
// by output dir. relDir scopes the chain's files so several tests can build
// one each; the shared gate-log.md is enough for gate receipt resolution.
function writeGateChain(relDir: string, manifestRepoRef: string, id: string = 'gate-fixture-1'): string {
  writeFixture(relDir + '/phase-handoff.json', JSON.stringify({
    id: 'phase-' + relDir.replace(/[^a-z0-9]+/g, '-'),
    inputs: { manifest_path: manifestRepoRef },
  }, null, 2) + '\n');
  const gateRel = '.temp/batch-lane-fixtures-test/' + relDir + '/gate-handoff.json';
  writeFixture(relDir + '/gate-handoff.json', JSON.stringify({
    id,
    inputs: { phase_handoff_path: '/.temp/batch-lane-fixtures-test/' + relDir + '/phase-handoff.json' },
    outputs: { log_path: '/.temp/batch-lane-fixtures-test/gate-log.md' },
  }, null, 2) + '\n');
  return gateRel;
}

test('write-batch create handoffs cover create and review_only units and validate', () => {
  writeFixture('wb/specs/u1.yaml', 'unit_id: wb1\n');
  writeFixture('wb/specs/u2.yaml', 'unit_id: wb2\n');
  writeFixture('wb/specs/u3.yaml', 'unit_id: wb3\n');
  writeFixture('wb/out/service-pages/u3.md', '# u3 existing page\n');
  writeFixture('wb/manifest.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: wb1
  unit_type: service-page
  path: service-pages/u1.md
  spec_path: ${rootRef('wb/specs/u1.yaml')}
  source_paths: []
  status: pending
- unit_id: wb2
  unit_type: legal-page
  path: legal-pages/u2.md
  spec_path: ${rootRef('wb/specs/u2.yaml')}
  source_paths: []
  status: pending
- unit_id: wb3
  unit_type: service-page
  path: service-pages/u3.md
  spec_path: ${rootRef('wb/specs/u3.yaml')}
  source_paths: []
  review_only: true
  status: pending
`);
  writeFixture('wb/assignments.yaml', `config:
  units_per_agent_per_round: 3
batches:
- batch_id: 1
  unit_ids: [wb1, wb2, wb3]
`);
  const dir = path.join(fixtureRoot, 'wb/handoffs-create');
  const r = runCreate('.temp/batch-lane-fixtures-test/wb/manifest.yaml', dir, 'wbc', '.spec/testing/logs/write-batch', 'write-batch');
  expect(r.code === 0, 'write-batch create exited ' + r.code + ': ' + r.stderr).toBe(true);
  const items = firstItems(dir);
  const modes = new Map(items.map((u) => [u.unit_id as string, u.review_only === true ? 'review' : 'create']));
  expect(modes.get('wb3') === 'review', 'wb3 must stay review_only: ' + JSON.stringify(modes)).toBe(true);
  expect(modes.get('wb1') === 'create' && modes.get('wb2') === 'create', 'wb1/wb2 must be create units: ' + JSON.stringify(modes)).toBe(true);
  for (const f of emittedIn(dir)) expectValid('write-batch', path.join(dir, f));
});

test('write-batch repair handoff validates', () => {
  writeFixture('wb/out/service-pages/u1.md', '# u1 needs repair\n');
  writeFixture('gate-fixture-1/repairs-wb.yaml', `blueprint: test-blueprint
output_dir: ${envRef('wb/out')}
units_per_batch: 2
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: wbr1
  unit_type: service-page
  path: service-pages/u1.md
  spec_path: ${rootRef('wb/specs/u1.yaml')}
  source_paths: []
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const dir = path.join(fixtureRoot, 'wb/handoffs-repair');
  const r = runRepair('.temp/batch-lane-fixtures-test/gate-fixture-1/repairs-wb.yaml', dir, 'wbrp', '.spec/testing/logs/write-batch', 'write-batch');
  expect(r.code === 0, 'write-batch repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const items = firstItems(dir);
  const u = items.find((i) => i.unit_id === 'wbr1');
  const repair = u?.repair as Record<string, unknown> | undefined;
  expect(repair !== undefined && repair.kind === 'violations', 'repair unit must carry repair.kind: ' + JSON.stringify(u)).toBe(true);
  for (const f of emittedIn(dir)) expectValid('write-batch', path.join(dir, f));
});

test('writer repair carries manifest sources from a non-batch phase handoff', () => {
  const outdir: string = envRef('writer-repair/out');
  const voice: string = rootRef('writer-repair/voice.md');
  const research: string = rootRef('writer-repair/research.md');
  writeFixture('writer-repair/voice.md', '# Brand voice\n');
  writeFixture('writer-repair/research.md', '# Customer research\n');
  writeFixture('writer-repair/spec.yaml', 'unit_id: homepage\n');
  writeFixture('writer-repair/out/index.md', '# Homepage\n');
  writeFixture('writer-repair/out/manifest.yaml', `units:
- unit_id: homepage
  source_paths: [${voice}, ${research}]
`);
  writeFixture('writer-repair/phase.json', JSON.stringify({ inputs: { output_path: outdir } }));
  const gate = writeFixture('writer-repair/gate.json', JSON.stringify({
    id: 'gate-fixture-1',
    inputs: { phase_handoff_path: envRef('writer-repair/phase.json') },
    outputs: { log_path: envRef('gate-log.md') },
  }));
  const repairs = writeFixture('gate-fixture-1/repairs-writer-sources.json', JSON.stringify({
    blueprint: 'local-business-website', output_dir: outdir, gate_handoff_id: 'gate-fixture-1',
    repairs: [{ unit_id: 'homepage', unit_type: 'core-page', path: 'index.md',
      spec_path: rootRef('writer-repair/spec.yaml'), kind: 'violations', items: ['Add the state to the city name.'] }],
  }));
  const dir: string = path.join(fixtureRoot, 'writer-repair/handoffs');
  const result: RunResult = runRepairWithGate(rel(repairs), dir, 'wrs', '.spec/testing/logs/write-batch', 'write-batch', rel(gate));
  expect(result.code, result.stderr).toBe(0);
  expect(firstItems(dir).map((item) => item.source_paths)).toEqual([[voice, research]]);
});

test('dev-extract-batch create handoffs cover every page unit and validate', () => {
  writeFixture('dx/specs/p1.yaml', 'unit_id: dx1\n');
  writeFixture('dx/specs/p2.yaml', 'unit_id: dx2\n');
  writeFixture('dx/specs/p3.yaml', 'unit_id: dx3\n');
  writeFixture('dx/out/data/p3.json', '{ "unit": "dx3" }\n');
  writeFixture('dx/custom/p1.json', '{ "composition": "p1" }\n');
  writeFixture('dx/custom/p2.json', '{ "composition": "p2" }\n');
  writeFixture('dx/templates/family-a.json', '{ "composition": "family-a" }\n');
  writeFixture('dx/components/Hero.astro', '<h2>{Astro.props.heading}</h2>\n');
  writeFixture('dx/manifest.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: dx1
  unit_type: page
  path: data/p1.json
  spec_path: ${rootRef('dx/specs/p1.yaml')}
  context_paths:
  - ${rootRef('dx/custom/p1.json')}
  - ${rootRef('dx/components/Hero.astro')}
  status: pending
- unit_id: dx2
  unit_type: page
  path: data/p2.json
  spec_path: ${rootRef('dx/specs/p2.yaml')}
  context_paths:
  - ${rootRef('dx/custom/p2.json')}
  - ${rootRef('dx/components/Hero.astro')}
  status: pending
- unit_id: dx3
  unit_type: page
  path: data/p3.json
  spec_path: ${rootRef('dx/specs/p3.yaml')}
  context_paths:
  - ${rootRef('dx/templates/family-a.json')}
  - ${rootRef('dx/components/Hero.astro')}
  status: pending
`);
  writeFixture('dx/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [dx1, dx2, dx3]
`);
  const dir = path.join(fixtureRoot, 'dx/handoffs-create');
  const r = runCreate('.temp/batch-lane-fixtures-test/dx/manifest.yaml', dir, 'dxc', '.spec/testing/logs/dev-extract-batch', 'dev-extract-batch');
  expect(r.code === 0, 'dev-extract-batch create exited ' + r.code + ': ' + r.stderr).toBe(true);
  for (const stem of ['p1', 'p2', 'p3']) {
    const spec = path.join(fixtureRoot, 'dx/specs/' + stem + '.yaml');
    expect(fs.existsSync(spec), 'dev-extract spec missing on disk: ' + spec).toBe(true);
  }
  const items = firstItems(dir);
  const ctx = new Map(items.map((u) => [u.unit_id as string, u.context_paths]));
  const wantCtx = {
    dx1: [rootRef('dx/custom/p1.json'), rootRef('dx/components/Hero.astro')],
    dx2: [rootRef('dx/custom/p2.json'), rootRef('dx/components/Hero.astro')],
    dx3: [rootRef('dx/templates/family-a.json'), rootRef('dx/components/Hero.astro')],
  };
  for (const [id, want] of Object.entries(wantCtx)) {
    expect(JSON.stringify(ctx.get(id)) === JSON.stringify(want), id + ' context_paths must reach work.items verbatim: ' + JSON.stringify(ctx.get(id))).toBe(true);
  }
  for (const f of emittedIn(dir)) expectValid('dev-extract-batch', path.join(dir, f));
});

test('dev-extract-batch repair handoff validates', () => {
  writeFixture('dx/out/data/p1.json', '{ "unit": "dx1", "broken": true }\n');
  writeFixture('gate-fixture-1/repairs-dx.yaml', `blueprint: test-blueprint
output_dir: ${envRef('dx/out')}
units_per_batch: 2
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: dxr1
  unit_type: page
  path: data/p1.json
  spec_path: ${rootRef('dx/specs/p1.yaml')}
  context_paths:
  - ${rootRef('dx/custom/p1.json')}
  - ${rootRef('dx/components/Hero.astro')}
  kind: missing_fields
  items:
  - field: title
`);
  const dir = path.join(fixtureRoot, 'dx/handoffs-repair');
  const r = runRepair('.temp/batch-lane-fixtures-test/gate-fixture-1/repairs-dx.yaml', dir, 'dxrp', '.spec/testing/logs/dev-extract-batch', 'dev-extract-batch');
  expect(r.code === 0, 'dev-extract-batch repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const items = firstItems(dir);
  const u = items.find((i) => i.unit_id === 'dxr1');
  const repair = u?.repair as Record<string, unknown> | undefined;
  expect(repair !== undefined && repair.kind === 'missing_fields', 'repair unit must carry repair.kind: ' + JSON.stringify(u)).toBe(true);
  for (const f of emittedIn(dir)) expectValid('dev-extract-batch', path.join(dir, f));
});

test('dev-extract-batch create refuses a unit missing the context_paths key', () => {
  writeFixture('dxm/specs/m1.yaml', 'unit_id: dxm1\n');
  writeFixture('dxm/manifest.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: dxm1
  unit_type: page
  path: data/m1.json
  spec_path: ${rootRef('dxm/specs/m1.yaml')}
  status: pending
`);
  writeFixture('dxm/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [dxm1]
`);
  const dir = path.join(fixtureRoot, 'dxm/handoffs-create');
  const r = runCreate('.temp/batch-lane-fixtures-test/dxm/manifest.yaml', dir, 'dxmc', '.spec/testing/logs/dev-extract-batch', 'dev-extract-batch');
  expect(r.code === 1, 'create with a unit missing context_paths must exit 1: ' + r.stdout).toBe(true);
  expect(r.stderr.includes('missing required key context_paths'), 'stderr names the missing key: ' + r.stderr).toBe(true);
  expect(r.stderr.includes('unit dxm1 mode create'), 'stderr names the unit id and mode: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff emitted: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('dev-extract-batch create refuses a review_only unit: the review lane is retired', () => {
  writeFixture('dxb/specs/r1.yaml', 'unit_id: dxbr1\n');
  writeFixture('dxb/out/data/r1.json', '{ "unit": "dxbr1" }\n');
  writeFixture('dxb/manifest.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: dxbr1
  unit_type: page
  path: data/r1.json
  spec_path: ${rootRef('dxb/specs/r1.yaml')}
  context_paths:
  - ${rootRef('dxb/custom/absent.json')}
  review_only: true
  status: pending
`);
  writeFixture('dxb/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [dxbr1]
`);
  const dir = path.join(fixtureRoot, 'dxb/handoffs-create');
  const r = runCreate('.temp/batch-lane-fixtures-test/dxb/manifest.yaml', dir, 'dxbc', '.spec/testing/logs/dev-extract-batch', 'dev-extract-batch');
  expect(r.code === 1, 'create with a review_only unit must exit 1: ' + r.stdout).toBe(true);
  expect(r.stderr.includes('mode review not declared by dev-extract-batch'), 'stderr names the retired mode: ' + r.stderr).toBe(true);
  expect(r.stderr.includes('unit dxbr1'), 'stderr names the unit id: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff emitted: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('dev-extract-batch repair refuses an entry missing the context_paths key', () => {
  writeFixture('dxp/out/data/pr1.json', '{ "unit": "dxpr1", "broken": true }\n');
  writeFixture('dxp/specs/pr1.yaml', 'unit_id: dxpr1\n');
  writeFixture('gate-fixture-1/repairs-dxp.yaml', `blueprint: test-blueprint
output_dir: ${envRef('dxp/out')}
units_per_batch: 2
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: dxpr1
  unit_type: page
  path: data/pr1.json
  spec_path: ${rootRef('dxp/specs/pr1.yaml')}
  kind: missing_fields
  items:
  - field: title
`);
  const dir = path.join(fixtureRoot, 'dxp/handoffs-repair');
  const r = runRepair('.temp/batch-lane-fixtures-test/gate-fixture-1/repairs-dxp.yaml', dir, 'dxprp', '.spec/testing/logs/dev-extract-batch', 'dev-extract-batch');
  expect(r.code === 1, 'repair with an entry missing context_paths must exit 1: ' + r.stdout).toBe(true);
  expect(r.stderr.includes('mode repair missing required key context_paths'), 'stderr names the mode and missing key: ' + r.stderr).toBe(true);
  expect(r.stderr.includes('unit dxpr1'), 'stderr names the unit id: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff emitted: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('write-satellite-batch repair dispatches a dilutor_choice unit whose path does not exist yet', () => {
  writeFixture('sc/specs/dilutor-choice-cycle-1-idea-d1.json', '{ "slug": "dilutor-choice-cycle-1-idea-d1" }\n');
  // The choice file the entry points at is absent on disk by construction:
  // that is the stale-choice case this repair exists for.
  writeFixture('gate-fixture-1/repairs-sc.yaml', `blueprint: satellite-network-v2
output_dir: ${envRef('sc/out')}
units_per_batch: 8
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: site-1/dilutor-choice-cycle-1-idea-d1
  unit_type: dilutor_choice
  path: site-1/04-content/update-choices/cycle-1/idea-d1.json
  spec_path: ${rootRef('sc/specs/dilutor-choice-cycle-1-idea-d1.json')}
  kind: links
  items:
  - dilutor_choice_stale: choice idea-d1
  group: site-1
`);
  const dir = path.join(fixtureRoot, 'sc/handoffs-repair');
  const r = runRepair('.temp/batch-lane-fixtures-test/gate-fixture-1/repairs-sc.yaml', dir, 'scrp', '.spec/testing/logs/write-satellite-batch', 'write-satellite-batch');
  expect(r.code === 0, 'write-satellite-batch repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const items = firstItems(dir);
  const u = items.find((i) => i.unit_id === 'site-1/dilutor-choice-cycle-1-idea-d1');
  const repair = u?.repair as Record<string, unknown> | undefined;
  expect(repair !== undefined && repair.kind === 'links', 'choice unit must carry repair.kind: ' + JSON.stringify(u)).toBe(true);
  for (const f of emittedIn(dir)) expectValid('write-satellite-batch', path.join(dir, f));

  // inject-context on the emitted handoff injects both the unit subroutine
  // and the repair subroutine for a repair item carrying unit_type.
  const emitted = emittedIn(dir);
  // inject-context anchors repo-relative args at its physical checkout, so
  // pass the scratch-rooted handoff path absolutely.
  const ctx = run(['bun', injectContext, 'write-satellite-batch', path.join(dir, emitted[0])]);
  expect(ctx.code === 0, 'inject-context exited ' + ctx.code + ': ' + ctx.stderr).toBe(true);
  expect(ctx.stdout.includes('## Subroutine: units/dilutor-choice'), 'missing unit subroutine').toBe(true);
  expect(ctx.stdout.includes('## Subroutine: targeted/repair-links'), 'missing repair subroutine').toBe(true);
});

test('write-satellite-batch repair still blocks a page unit whose path is missing', () => {
  writeFixture('sc/specs/page-01.json', '{ "slug": "page-01" }\n');
  writeFixture('gate-fixture-1/repairs-sc-page-missing.yaml', `blueprint: satellite-network-v2
output_dir: ${envRef('sc/out')}
units_per_batch: 8
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: site-1/page-01
  unit_type: article
  path: site-1/04-content/pages/page-01.md
  spec_path: ${rootRef('sc/specs/page-01.json')}
  kind: links
  items:
  - link_target_missing: https://client.example/
  group: site-1
`);
  const dir = path.join(fixtureRoot, 'sc/handoffs-repair-page');
  const r = runRepair('.temp/batch-lane-fixtures-test/gate-fixture-1/repairs-sc-page-missing.yaml', dir, 'scrp', '.spec/testing/logs/write-satellite-batch', 'write-satellite-batch');
  expect(r.code === 1, 'page repair with missing path must exit 1: ' + r.stdout).toBe(true);
  expect(r.stderr.includes('mode repair key path path not found'), 'stderr names the missing path: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff emitted: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('design-variant-batch create handoff validates', () => {
  writeFixture('dv/design-tokens.json', '{ "color": {} }\n');
  writeFixture('dv/content/home.json', '{ "sections": [] }\n');
  writeFixture('dv/content/about.json', '{ "sections": [] }\n');
  writeFixture('dv/ia.md', '# ia\n');
  writeFixture('dv/specs/v1.md', '# variant brief v1\n');
  writeFixture('dv/manifest.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: dv1
  unit_type: variant
  path: variants/v1.html
  spec_path: ${rootRef('dv/specs/v1.md')}
  tokens_path: ${rootRef('dv/design-tokens.json')}
  content_files:
  - ${rootRef('dv/content/home.json')}
  - ${rootRef('dv/content/about.json')}
  ia_path: ${rootRef('dv/ia.md')}
  status: pending
`);
  writeFixture('dv/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [dv1]
`);
  const dir = path.join(fixtureRoot, 'dv/handoffs-create');
  const r = runCreate('.temp/batch-lane-fixtures-test/dv/manifest.yaml', dir, 'dvc', '.spec/testing/logs/design-variant-batch', 'design-variant-batch');
  expect(r.code === 0, 'design-variant-batch create exited ' + r.code + ': ' + r.stderr).toBe(true);
  for (const f of emittedIn(dir)) expectValid('design-variant-batch', path.join(dir, f));
});

test('design-variant-batch repair handoff validates', () => {
  writeFixture('dv/out/variants/v1.html', '<html><body>v1</body></html>\n');
  writeFixture('dv/specs/v1-revised.md', '# revised variant brief v1\n');
  writeFixture('gate-fixture-1/repairs-dv.yaml', `blueprint: test-blueprint
output_dir: ${envRef('dv/out')}
units_per_batch: 2
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: dvr1
  unit_type: variant
  path: variants/v1.html
  spec_path: ${rootRef('dv/specs/v1-revised.md')}
  tokens_path: ${rootRef('dv/design-tokens.json')}
  content_files:
  - ${rootRef('dv/content/home.json')}
  - ${rootRef('dv/content/about.json')}
  ia_path: ${rootRef('dv/ia.md')}
  kind: functional
  items:
  - rule: no-dead-links
`);
  const dir = path.join(fixtureRoot, 'dv/handoffs-repair');
  const r = runRepair('.temp/batch-lane-fixtures-test/gate-fixture-1/repairs-dv.yaml', dir, 'dvrp', '.spec/testing/logs/design-variant-batch', 'design-variant-batch');
  expect(r.code === 0, 'design-variant-batch repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const items = firstItems(dir);
  const u = items.find((i) => i.unit_id === 'dvr1');
  const repair = u?.repair as Record<string, unknown> | undefined;
  expect(repair !== undefined && repair.kind === 'functional', 'repair unit must carry repair.kind: ' + JSON.stringify(u)).toBe(true);
  for (const f of emittedIn(dir)) expectValid('design-variant-batch', path.join(dir, f));
});

test('dev-assemble-batch repair stages the filtered envelope and keeps the producerless row', () => {
  // repair-gate-exits criterion 2: for a contested template unit carrying both
  // failing_checks and rendered_review, the parent's derived dev-assemble-batch
  // envelope holds that unit's producerless failing_checks row and drops its
  // review entries; the unrelated assembly review finding stays.
  writeFixture('da/out/src/pages/services-drain-cleaning.astro', '<html>contested page</html>\n');
  writeFixture('da/out/src/pages/about.astro', '<html>about</html>\n');
  writeFixture('da/specs/service-template.yaml', 'template: service\n');
  writeFixture('da/specs/about.json', '{ "composition": "about" }\n');
  writeFixture('gate-fixture-1/repairs.dev-assemble-batch.json', JSON.stringify({
    blueprint: 'test-blueprint',
    output_dir: envRef('da/out'),
    units_per_batch: 2,
    gate_handoff_id: 'gate-fixture-1',
    repairs: [
      {
        unit_id: 'services-drain-cleaning',
        path: 'src/pages/services-drain-cleaning.astro',
        spec_path: rootRef('da/specs/service-template.yaml'),
        kind: 'failing_checks',
        items: ['check-link-targets: /services/drain-cleaning']
      },
      {
        unit_id: 'about',
        path: 'src/pages/about.astro',
        spec_path: rootRef('da/specs/about.json'),
        producer: 'dev-assemble-batch',
        producer_output_dir: envRef('da/out'),
        kind: 'rendered_review',
        items: ['flattened: about intro reads as a list']
      }
    ]
  }, null, 2) + '\n');
  const dir = path.join(fixtureRoot, 'da/handoffs-repair');
  const r = runRepair('.temp/batch-lane-fixtures-test/gate-fixture-1/repairs.dev-assemble-batch.json', dir, 'darp', '.spec/testing/logs/dev-assemble-batch', 'dev-assemble-batch');
  expect(r.code === 0, 'dev-assemble-batch repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const items = firstItems(dir);
  expect(items.length === 2, 'one batch, two repair units: ' + JSON.stringify(items.map((i) => i.unit_id))).toBe(true);
  const kept = items.find((i) => i.unit_id === 'services-drain-cleaning');
  expect(kept !== undefined && (kept.repair as { kind?: string }).kind === 'failing_checks', 'producerless row kept: ' + JSON.stringify(kept)).toBe(true);
  const review = items.find((i) => i.unit_id === 'about');
  expect(review !== undefined && (review.repair as { kind?: string }).kind === 'rendered_review', 'review row kept: ' + JSON.stringify(review)).toBe(true);
});

test('sync binds units indented under a top-level key and rewrites their status lines', () => {
  writeFixture('sy/out/pages/a.json', '{ "unit": "sy1" }\n');
  writeFixture('sy/specs/a.yaml', 'unit_id: sy1\n');
  writeFixture('sy/specs/b.yaml', 'unit_id: sy2\n');
  writeFixture('sy/manifest.yaml', `blueprint: test-blueprint
output_dir: out
status: in_progress
updated: '2020-01-01T00:00:00Z'
units:
  - unit_id: sy1
    unit_type: page
    path: pages/a.json
    spec_path: ${path.join(fixtureRoot, 'sy/specs/a.yaml')}
    context_paths:
      - ${path.join(fixtureRoot, 'sy/specs/a.yaml')}
    status: pending
  - unit_id: sy2
    unit_type: page
    path: pages/b.json
    spec_path: ${path.join(fixtureRoot, 'sy/specs/b.yaml')}
    context_paths:
      - ${path.join(fixtureRoot, 'sy/specs/b.yaml')}
    status: pending
`);
  const syManifest = path.join(fixtureRoot, 'sy/manifest.yaml');
  seedComplete(syManifest, path.join(fixtureRoot, 'sy'), 'sy1', path.join(fixtureRoot, 'sy/out/pages/a.json'));
  const r = run(['bun', batchLane, 'sync', '.temp/batch-lane-fixtures-test/sy/manifest.yaml']);
  expect(r.code === 0, 'sync exited ' + r.code + ': ' + r.stderr).toBe(true);
  const after = fs.readFileSync(path.join(fixtureRoot, 'sy/manifest.yaml'), 'utf8');
  expect(/- unit_id: sy1[\s\S]*?^ {4}status: complete/m.test(after), 'sy1 has a recorded complete so status must be complete: ' + after).toBe(true);
  expect(/- unit_id: sy2[\s\S]*?^ {4}status: pending/m.test(after), 'sy2 has no record so status must stay pending: ' + after).toBe(true);
  expect(/^status: in_progress$/m.test(after), 'top-level status must pass through untouched: ' + after).toBe(true);
  expect(after.split('\n').filter((l) => /^updated:/.test(l)).length === 1, 'updated: rewritten once at top level: ' + after).toBe(true);
  expect(after.includes("updated: '2020-01-01T00:00:00Z'"), 'updated: must carry a fresh timestamp: ' + after).toBe(false);
  expect(r.stdout === '1 complete\n1 pending\n', 'summary must count indented units: ' + JSON.stringify(r.stdout)).toBe(true);
});

test('sync keeps binding column-0 manifest units', () => {
  writeFixture('sz/out/pages/a.json', '{ "unit": "sz1" }\n');
  writeFixture('sz/manifest.yaml', `blueprint: test-blueprint
output_dir: out
updated: '2020-01-01T00:00:00Z'
units:
- unit_id: sz1
  unit_type: page
  path: pages/a.json
  status: pending
- unit_id: sz2
  unit_type: page
  path: pages/b.json
  status: pending
`);
  seedComplete(path.join(fixtureRoot, 'sz/manifest.yaml'), path.join(fixtureRoot, 'sz'), 'sz1', path.join(fixtureRoot, 'sz/out/pages/a.json'));
  const r = run(['bun', batchLane, 'sync', '.temp/batch-lane-fixtures-test/sz/manifest.yaml']);
  expect(r.code === 0, 'sync exited ' + r.code + ': ' + r.stderr).toBe(true);
  const after = fs.readFileSync(path.join(fixtureRoot, 'sz/manifest.yaml'), 'utf8');
  expect(/- unit_id: sz1[\s\S]*?^ {2}status: complete/m.test(after), 'sz1 file exists so status must be complete: ' + after).toBe(true);
  expect(/- unit_id: sz2[\s\S]*?^ {2}status: pending/m.test(after), 'sz2 file missing so status must stay pending: ' + after).toBe(true);
  expect(r.stdout === '1 complete\n1 pending\n', 'summary must count column-0 units: ' + JSON.stringify(r.stdout)).toBe(true);
});

for (const itemIndent of [0, 2]) {
  test('sync uses the direct unit path with fidelity_source at item indent ' + itemIndent, () => {
    const item: string = ' '.repeat(itemIndent);
    const member: string = item + '  ';
    const fixture: string = 'fidelity-sync-' + itemIndent;
    const source: string = '/.spec/workspaces/website/deliverables/design/mockups/acme-site/variant-01-clean.html';
    writeFixture(fixture + '/src/pages/index.astro', '<h1>Home</h1>\n');
    const manifestPath: string = writeFixture(fixture + '/manifest.yaml', `blueprint: local-business-website
skill: dev-build-astro
status: in_progress
units:
${item}- unit_id: homepage
${member}unit_type: page
${member}path: src/pages/index.astro
${member}fidelity_source:
${member}  path: ${source}
${member}  authority: canonical
${member}  surface: page
${member}  page_id: homepage
${member}status: pending
`);
    seedComplete(manifestPath, path.join(fixtureRoot, fixture), 'homepage', path.join(fixtureRoot, fixture + '/src/pages/index.astro'));
    const result: RunResult = run(['bun', batchLane, 'sync', '.temp/batch-lane-fixtures-test/' + fixture + '/manifest.yaml']);
    expect(result.code, result.stderr).toBe(0);
    const after: string = fs.readFileSync(path.join(fixtureRoot, fixture, 'manifest.yaml'), 'utf8');
    expect(after.includes('\n' + member + 'status: complete\n')).toBe(true);
    expect(after.includes('\n' + member + '  path: ' + source + '\n')).toBe(true);
    expect(result.stdout).toBe('1 complete\n');
  });
}


test('sync binds a template unit status by node path past nested member unit_ids', () => {
  writeFixture('tp/out/templates/service.json', '{ "unit": "tpl" }\n');
  writeFixture('tp/out/pages/plain.json', '{ "unit": "pln" }\n');
  const manifestAbs = path.join(fixtureRoot, 'tp/manifest.yaml');
  writeFixture('tp/manifest.yaml', `blueprint: test-blueprint
output_dir: out
# head comment
updated: '2020-01-01T00:00:00Z' # stamp comment
units:
  - unit_id: tpl-pre
    unit_type: template
    path: templates/service.json
    members: # inline comment
      - unit_id: m1
        route: /m1/
      - unit_id: m2
        route: /m2/
    status: pending
  - unit_id: tpl-post
    unit_type: template
    path: templates/service.json
    status: pending
    members:
      - unit_id: m3
        route: /m3/
  - path: pages/plain.json
    unit_id: plain
    status: pending
nested:
  status: not-a-unit
`);
  const before = fs.readFileSync(manifestAbs, 'utf8');
  seedComplete(manifestAbs, path.join(fixtureRoot, 'tp'), 'tpl-pre', path.join(fixtureRoot, 'tp/out/templates/service.json'));
  seedComplete(manifestAbs, path.join(fixtureRoot, 'tp'), 'tpl-post', path.join(fixtureRoot, 'tp/out/templates/service.json'));
  seedComplete(manifestAbs, path.join(fixtureRoot, 'tp'), 'plain', path.join(fixtureRoot, 'tp/out/pages/plain.json'));
  const r = run(['bun', batchLane, 'sync', '.temp/batch-lane-fixtures-test/tp/manifest.yaml']);
  expect(r.code === 0, 'sync exited ' + r.code + ': ' + r.stderr).toBe(true);
  const after = fs.readFileSync(manifestAbs, 'utf8');
  expect(after.includes('        route: /m2/\n    status: complete\n'), 'tpl-pre status binds past its members: ' + after).toBe(true);
  expect(after.includes('    path: templates/service.json\n    status: complete\n    members:'), 'tpl-post status bound ahead of members: ' + after).toBe(true);
  expect(after.includes('    unit_id: plain\n    status: complete\n'), 'unit_id need not be the first key: ' + after).toBe(true);
  expect(/^updated: '\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z' # stamp comment$/m.test(after), 'updated value patched, comment kept: ' + after).toBe(true);
  const keep = (s: string): string[] => s.split('\n').filter((l) => !/^updated:/.test(l) && !/^ {4}status:/.test(l));
  expect(JSON.stringify(keep(after)) === JSON.stringify(keep(before)), 'every byte outside patched status/updated values must be identical\nBEFORE:\n' + before + 'AFTER:\n' + after).toBe(true);
  expect(after.includes('    members: # inline comment\n      - unit_id: m1\n        route: /m1/'), 'member lines and comments unchanged: ' + after).toBe(true);
  expect(after.includes('  status: not-a-unit'), 'nested non-unit status unchanged: ' + after).toBe(true);
  expect(r.stdout === '3 complete\n', 'counts cover root units only: ' + JSON.stringify(r.stdout)).toBe(true);
});

test('sync refuses a manifest that fails to parse and leaves the file unchanged', () => {
  const manifestAbs = path.join(fixtureRoot, 'pe/manifest.yaml');
  writeFixture('pe/manifest.yaml', `blueprint: test-blueprint
output_dir: out
updated: '2020-01-01T00:00:00Z'
units:
  - unit_id: pe1
    path: pages/a.json
    status: "unterminated
  - unit_id: pe2
    path: pages/b.json
    status: pending
`);
  const before = fs.readFileSync(manifestAbs, 'utf8');
  const r = run(['bun', batchLane, 'sync', '.temp/batch-lane-fixtures-test/pe/manifest.yaml']);
  expect(r.code === 1, 'unparseable manifest must exit 1: ' + r.stdout).toBe(true);
  expect(fs.readFileSync(manifestAbs, 'utf8') === before, 'file must be unchanged after refusal').toBe(true);
});

test('direct parent: repair accepts an envelope with no blueprint and emits a direct handoff', () => {
  writeFixture('wb/out/service-pages/u1.md', '# u1 needs repair\n');
  const parent = writeFixture('direct-parent.json', JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-direct-1', mode: 'direct', skill: 'write-content',
    inputs: {}, outputs: { log_path: '/.temp/batch-lane-fixtures-test/gate-log.md' },
  }, null, 2) + '\n');
  writeFixture('gate-fixture-1/repairs-direct.yaml', `output_dir: ${envRef('wb/out')}
units_per_batch: 2
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: wbrd1
  unit_type: service-page
  path: service-pages/u1.md
  spec_path: ${rootRef('wb/specs/u1.yaml')}
  source_paths: []
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const dir = path.join(fixtureRoot, 'wb/handoffs-repair-direct');
  const r = run(['bun', batchLane, 'repair', '.temp/batch-lane-fixtures-test/gate-fixture-1/repairs-direct.yaml',
    rel(dir), 'wbrd', '2', rel(path.join(fixtureRoot, 'objective.txt')),
    '.spec/testing/logs/write-batch', rel(parent), 'write-batch',
    '.temp/batch-lane-fixtures-test/gate-handoff.json']);
  expect(r.code === 0, 'direct repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const h = firstHandoff(dir);
  expect(h.mode).toBe('direct');
  expect('blueprint' in h).toBe(false);
  expect('phase' in h).toBe(false);
  for (const f of emittedIn(dir)) expectValid('write-batch', path.join(dir, f));
});

test('direct parent: fit measures a direct candidate smaller than the blueprint candidate', () => {
  writeFixture('fd/specs/u1.yaml', 'unit_id: fd1\n');
  writeFixture('fd/manifest.yaml', `output_dir: out
units:
- unit_id: fd1
  unit_type: service-page
  path: service-pages/u1.md
  spec_path: ${rootRef('fd/specs/u1.yaml')}
  source_paths: []
  status: pending
`);
  writeFixture('fd/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [fd1]
`);
  const directParent = writeFixture('fd/parent-direct.json', JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-direct-1', mode: 'direct', skill: 'write-content',
    inputs: {}, outputs: { log_path: '/.temp/batch-lane-fixtures-test/gate-log.md' },
  }, null, 2) + '\n');
  const blueprintParent = writeFixture('fd/parent-blueprint.json', JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
    blueprint: 'test-blueprint', phase: 'fixture-phase',
    inputs: {}, outputs: { log_path: '/.temp/batch-lane-fixtures-test/gate-log.md' },
  }, null, 2) + '\n');
  const fitWith = (parentAbs: string): RunResult => run(['bun', batchLane, 'fit',
    '.temp/batch-lane-fixtures-test/fd/manifest.yaml', '.temp/batch-lane-fixtures-test/fd/assignments.yaml', 'write-batch',
    '--objective', rel(path.join(fixtureRoot, 'objective.txt')), '--parent', rel(parentAbs)]);
  const size = (out: string): number => {
    const m = out.match(/size=(\d+)/);
    expect(m !== null, 'fit prints a size: ' + out).toBe(true);
    return parseInt(m![1], 10);
  };
  const d = fitWith(directParent);
  expect(d.code === 0, 'fit under a direct parent exited ' + d.code + ': ' + d.stderr).toBe(true);
  const b = fitWith(blueprintParent);
  expect(b.code === 0, 'fit under a blueprint parent exited ' + b.code + ': ' + b.stderr).toBe(true);
  expect(size(d.stdout) < size(b.stdout), 'direct candidate size ' + size(d.stdout) + ' must be smaller than blueprint candidate size ' + size(b.stdout)).toBe(true);
});

const SCHEMA_FACTS = {
  route: '/',
  template: 'local-page',
  graph: {
    '@type': ['LocalBusiness', 'WebPage'],
    ids: { organization: 'https://acme.test#organization' },
    required_entities: ['LocalBusiness', 'WebPage'],
    required_properties: { LocalBusiness: ['name'] },
    required_relationships: [{ from: 'https://acme.test#webpage', via: 'about', to: 'https://acme.test#organization' }],
  },
  token_values: { 'site-url': 'https://acme.test' },
  required_relationships: [{ from: 'https://acme.test#webpage', via: 'about', to: 'https://acme.test#organization' }],
};

// family-route-unit criterion 1: a manifest with custom units plus one
// 150-member family unit in the new shape (one unit family:<key> whose path is
// the family's root rest route file, no schema_facts, no schema_unit_ids)
// passes create and fit with no output_path collision and no unit-over-limit.
// Regression pin: the lane never blocked this shape (composition-spine
// stage-10 proves one ran); the fixed mechanism lives in prep prose. A hub
// unit whose slug equals the family key stays beside family:<key>.
test('dev-assemble-batch create and fit accept a 150-member family unit beside a custom hub of the same key', () => {
  writeFixture('fc/specs/hub.md', 'unit: hub\n');
  const pages: string[] = Array.from({ length: 150 }, (_, i) => `service-location-${i + 1}`);
  const compositionFile: string = 'fc/compositions/templates/services.json';
  const template: { contentArea: { sections: object[] } } = JSON.parse(fs.readFileSync(
    path.join(__dirname, 'fixtures/schema-spine/family/compositions/service.json'), 'utf8',
  ));
  writeFixture(compositionFile, JSON.stringify({ ...template, pageCount: pages.length, pages }));
  const compositionPath: string = envRef(compositionFile);
  const memberData: string[] = pages.map((slug) => {
    const file: string = `fc/out/src/data/services/${slug}.json`;
    writeFixture(file, JSON.stringify({ slug, route: `/services/${slug}` }));
    return envRef(file);
  });
  writeFixture('fc/manifest.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: services
  unit_type: page
  path: src/pages/services.astro
  spec_path: ${rootRef('fc/specs/hub.md')}
  status: pending
- unit_id: family:services
  unit_type: page
  path: src/pages/[...services].astro
  spec_path: ${compositionPath}
  composition_path: ${compositionPath}
  data_files: ${JSON.stringify(memberData)}
  status: pending
`);
  writeFixture('fc/assignments.yaml', `config:
  units_per_agent_per_round: 8
batches:
- batch_id: 1
  unit_ids: [services, family:services]
`);
  const dir = path.join(fixtureRoot, 'fc/handoffs-create');
  const r = runCreate('.temp/batch-lane-fixtures-test/fc/manifest.yaml', dir, 'fcc', '.spec/testing/logs/dev-assemble-batch', 'dev-assemble-batch');
  expect(r.code === 0, 'create over custom hub plus 150-member family unit exited ' + r.code + ': ' + r.stderr).toBe(true);
  const items = firstItems(dir);
  const ids = items.map((u) => u.unit_id as string).sort();
  expect(JSON.stringify(ids) === JSON.stringify(['family:services', 'services']), 'the family emits as one unit family:services beside the hub unit services, neither dropped nor overwritten: ' + JSON.stringify(ids)).toBe(true);
  const family = items.find((u) => u.unit_id === 'family:services')!;
  expect(family.unit_type === 'page', 'family unit_type stays page: ' + JSON.stringify(family.unit_type)).toBe(true);
  expect(typeof family.path === 'string' && family.path.endsWith('src/pages/[...services].astro'), 'family path is the root rest route file: ' + JSON.stringify(family.path)).toBe(true);
  expect(family.spec_path).toBe(compositionPath);
  expect(family.composition_path).toBe(compositionPath);
  expect(family.data_files).toEqual(memberData);
  expect(!('schema_facts' in family), 'family carries no inline schema_facts: ' + JSON.stringify(Object.keys(family))).toBe(true);
  for (const f of emittedIn(dir)) expectValid('dev-assemble-batch', path.join(dir, f));
  const fitc = run(['bun', batchLane, 'fit',
    '.temp/batch-lane-fixtures-test/fc/manifest.yaml',
    '.temp/batch-lane-fixtures-test/fc/assignments.yaml',
    'dev-assemble-batch', '--parent', PARENT]);
  expect(fitc.code === 0, 'fit over the same shape exited ' + fitc.code + ': ' + fitc.stderr).toBe(true);
  expect(fitc.stdout.includes('batch=1 pages='), 'fit prints the batch size line: ' + fitc.stdout).toBe(true);
  expect(fitc.stderr.includes('unit-over-limit') === false, 'no unit-over-limit: ' + fitc.stderr).toBe(true);
});

// family-route-unit check.fix round-2 F10 reproduction: standalone fit must
// size the handoff create actually emits. A bound manifest's
// schema_recommendations_path is part of every emitted handoff's inputs, so
// fit's measured size must grow with the binding present; at the head before
// the fix fit dropped it and both measurements were equal.
test('fit sizes the binding create emits: bound manifest measures larger than unbound', () => {
  const units = `units:
- unit_id: homepage
  unit_type: page
  path: src/pages/index.astro
  status: pending
`;
  const batches = `batches:
- batch_id: 1
  unit_ids: [homepage]
`;
  writeFixture('fb/manifest.yaml', `blueprint: test-blueprint
output_dir: out
schema_recommendations_path: /.spec/workspaces/website/context/development/site/schema-recommendations.md
` + units);
  writeFixture('fb/assignments.yaml', batches);
  writeFixture('fu/manifest.yaml', `blueprint: test-blueprint
output_dir: out
` + units);
  writeFixture('fu/assignments.yaml', batches);
  const sizeOf = (lane: string): number => {
    const f = run(['bun', batchLane, 'fit',
      '.temp/batch-lane-fixtures-test/' + lane + '/manifest.yaml',
      '.temp/batch-lane-fixtures-test/' + lane + '/assignments.yaml',
      'dev-assemble-batch', '--parent', PARENT,
      '--objective', '.temp/batch-lane-fixtures-test/objective.txt']);
    expect(f.code === 0, 'fit ' + lane + ' exited ' + f.code + ': ' + f.stderr).toBe(true);
    const m = f.stdout.match(/size=(\d+)/);
    expect(m !== null, 'fit ' + lane + ' prints a size: ' + f.stdout).toBe(true);
    return parseInt(m![1], 10);
  };
  const bound = sizeOf('fb');
  const unbound = sizeOf('fu');
  expect(bound > unbound, 'bound fit size ' + bound + ' exceeds unbound ' + unbound + ' — fit measures the inputs create emits').toBe(true);
});

// family-route-unit check.fix F7 reproduction: a manifest declaring
// schema_recommendations_path must carry it into every emitted handoff's
// inputs so the batch worker can take the bound file branch — create and
// repair alike. Red at the head before the passthrough existed: the branch
// contract reads handoff.inputs.* and nothing populated it.
test('create and repair carry the manifest schema_recommendations_path into handoff inputs', () => {
  writeFixture('sg/out/manifest.yaml', `blueprint: test-blueprint
output_dir: out
schema_recommendations_path: /.spec/workspaces/website/context/development/site/schema-recommendations.md
units:
- unit_id: homepage
  unit_type: page
  path: src/pages/index.astro
  status: pending
`);
  writeFixture('sg/out/src/pages/index.astro', '<h1>Home</h1>\n');
  writeFixture('sg/out/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [homepage]
`);
  const createDir = path.join(fixtureRoot, 'sg/handoffs-create');
  const c = runCreate('.temp/batch-lane-fixtures-test/sg/out/manifest.yaml', createDir, 'sgc', '.spec/testing/logs/dev-assemble-batch', 'dev-assemble-batch');
  expect(c.code === 0, 'create exited ' + c.code + ': ' + c.stderr).toBe(true);
  const createInputs = firstHandoff(createDir).inputs as Record<string, unknown>;
  expect(createInputs.schema_recommendations_path, 'create handoff inputs carry the binding: ' + JSON.stringify(Object.keys(createInputs))).toBe('/.spec/workspaces/website/context/development/site/schema-recommendations.md');

  writeFixture('gate-fixture-1/repairs-sg.yaml', `blueprint: test-blueprint
output_dir: ${envRef('sg/out')}
units_per_batch: 8
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: homepage
  unit_type: page
  path: src/pages/index.astro
  kind: failing_checks
  items:
  - SCHEMA_RESIDUAL_TOKEN
`);
  const gateRel = writeGateChain('sg', envRef('sg/out') + '/manifest.yaml');
  const repairDir = path.join(fixtureRoot, 'sg/handoffs-repair');
  const r = runRepairWithGate('.temp/batch-lane-fixtures-test/gate-fixture-1/repairs-sg.yaml', repairDir, 'sgr', '.spec/testing/logs/dev-assemble-batch', 'dev-assemble-batch', gateRel);
  expect(r.code === 0, 'repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const repairInputs = firstHandoff(repairDir).inputs as Record<string, unknown>;
  expect(repairInputs.schema_recommendations_path, 'repair handoff inputs carry the binding: ' + JSON.stringify(Object.keys(repairInputs))).toBe('/.spec/workspaces/website/context/development/site/schema-recommendations.md');
});

// family-route-unit criterion 5 create half (regression pin): a manifest with
// neither schema_unit_ids nor any schema_facts creates. Green at head on the
// new shape; the pins live beside the red-at-head repair half below.
test('dev-assemble-batch create accepts a manifest with neither schema_unit_ids nor schema_facts', () => {
  writeFixture('fp/manifest.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: homepage
  unit_type: page
  path: src/pages/index.astro
  status: pending
`);
  writeFixture('fp/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [homepage]
`);
  const dir = path.join(fixtureRoot, 'fp/handoffs-create');
  const r = runCreate('.temp/batch-lane-fixtures-test/fp/manifest.yaml', dir, 'fpc', '.spec/testing/logs/dev-assemble-batch', 'dev-assemble-batch');
  expect(r.code === 0, 'create exited ' + r.code + ': ' + r.stderr).toBe(true);
  for (const f of emittedIn(dir)) expectValid('dev-assemble-batch', path.join(dir, f));
});

// family-route-unit criterion 5 repair half (red at head): a repair whose unit
// carries a SCHEMA_* finding and no facts is staged instead of refused
// SCHEMA_FACTS_MISSING, and the emitted unit carries no schema_facts.
test('dev-assemble-batch repair stages a SCHEMA_ finding unit that carries no schema_facts', () => {
  writeFixture('fs/out/manifest.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: homepage
  unit_type: page
  path: src/pages/index.astro
  status: pending
`);
  writeFixture('fs/out/src/pages/index.astro', '<h1>Home</h1>\n');
  writeFixture('gate-fixture-1/repairs-fs.yaml', `blueprint: test-blueprint
output_dir: ${envRef('fs/out')}
units_per_batch: 8
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: homepage
  unit_type: page
  path: src/pages/index.astro
  kind: failing_checks
  items:
  - SCHEMA_RESIDUAL_TOKEN
`);
  const gateRel = writeGateChain('fs', envRef('fs/out') + '/manifest.yaml');
  const dir = path.join(fixtureRoot, 'fs/handoffs-repair');
  const r = runRepairWithGate('.temp/batch-lane-fixtures-test/gate-fixture-1/repairs-fs.yaml', dir, 'fsr', '.spec/testing/logs/dev-assemble-batch', 'dev-assemble-batch', gateRel);
  expect(r.code === 0, 'repair with a SCHEMA_ finding and no schema_facts stages, exit ' + r.code + ': ' + r.stderr).toBe(true);
  const items = firstItems(dir);
  const u = items.find((i) => i.unit_id === 'homepage');
  expect(u !== undefined && !('schema_facts' in u), 'the staged repair unit carries no schema_facts: ' + JSON.stringify(Object.keys(u ?? {}))).toBe(true);
  for (const f of emittedIn(dir)) expectValid('dev-assemble-batch', path.join(dir, f));
});

// A manifest written inside the scratch repo's .spec tree: the extraction
// lane's contract location beside _content-batch-assignments.yaml.
function writeSpec(rel: string, content: string): string {
  const file = path.join(scratch.root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const SPEC_CTX = '.spec/workspaces/website/context/development';

test('extraction create emits the project output_path from plain and offer manifests beside the context assignments', () => {
  writeFixture('lane/specs/plain-home.md', 'unit: plain-home\n');
  writeSpec(SPEC_CTX + '/plain-site/manifest.yaml', `blueprint: test-blueprint
output_dir: ${envRef('lane/plain-site')}
units:
- unit_id: plain-home
  unit_type: page
  path: src/data/pages/plain-home.json
  spec_path: ${rootRef('lane/specs/plain-home.md')}
  context_paths: []
  status: pending
`);
  writeSpec(SPEC_CTX + '/plain-site/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [plain-home]
`);
  writeFixture('lane/specs/offer-one-landing.md', 'unit: offer-one-landing\n');
  writeFixture('lane/specs/offer-two-landing.md', 'unit: offer-two-landing\n');
  for (const slug of ['offer-one', 'offer-two']) {
    writeSpec(SPEC_CTX + '/' + slug + '/manifest.yaml', `blueprint: advertising-landing-page
output_dir: ${envRef('lane/offer-project')}
units:
- unit_id: ${slug}-landing
  unit_type: page
  path: src/offers/${slug}/data/pages/landing.json
  spec_path: ${rootRef('lane/specs/' + slug + '-landing.md')}
  context_paths: []
  status: pending
`);
    writeSpec(SPEC_CTX + '/' + slug + '/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [${slug}-landing]
`);
  }
  const createFor = (project: string): Record<string, unknown> => {
    const manifestRel = SPEC_CTX + '/' + project + '/manifest.yaml';
    const dir = path.join(fixtureRoot, 'lane/handoffs-' + project);
    const r = run(['bun', batchLane, 'create', manifestRel, manifestRel.replace(/manifest\.yaml$/, 'assignments.yaml'),
      rel(dir), 'lnc', '1', rel(path.join(fixtureRoot, 'objective.txt')), '.spec/testing/logs/dev-extract-batch', PARENT, 'dev-extract-batch']);
    expect(r.code === 0, 'create for ' + project + ' exited ' + r.code + ': ' + r.stderr).toBe(true);
    return firstHandoff(dir);
  };
  const plain = createFor('plain-site');
  const inputsPlain = plain.inputs as Record<string, unknown>;
  expect(inputsPlain.output_path === envRef('lane/plain-site') + '/', 'plain output_path is the project: ' + JSON.stringify(inputsPlain)).toBe(true);
  expect(inputsPlain.manifest_path === '/' + SPEC_CTX + '/plain-site/manifest.yaml', 'plain manifest_path is the context manifest: ' + JSON.stringify(inputsPlain)).toBe(true);
  const one = createFor('offer-one');
  const two = createFor('offer-two');
  const inputsOne = one.inputs as Record<string, unknown>;
  const inputsTwo = two.inputs as Record<string, unknown>;
  expect(inputsOne.output_path === envRef('lane/offer-project') + '/', 'offer-one output_path is the project: ' + JSON.stringify(inputsOne)).toBe(true);
  expect(inputsTwo.output_path === envRef('lane/offer-project') + '/', 'offer-two output_path is the project: ' + JSON.stringify(inputsTwo)).toBe(true);
  expect(inputsOne.manifest_path !== inputsTwo.manifest_path, 'each offer keeps its own context manifest').toBe(true);
  expect(inputsOne.manifest_path === '/' + SPEC_CTX + '/offer-one/manifest.yaml', 'offer-one manifest_path: ' + JSON.stringify(inputsOne)).toBe(true);
  expect(inputsTwo.manifest_path === '/' + SPEC_CTX + '/offer-two/manifest.yaml', 'offer-two manifest_path: ' + JSON.stringify(inputsTwo)).toBe(true);
});


test('extraction repair after page assembly joins the lane manifest, not the output_path assembly manifest', () => {
  writeFixture('lt/specs/lt.md', 'unit: lt-page\n');
  writeFixture('lt/context/lt-template.json', '{ "composition": "lt" }\n');
  writeFixture('lt/out/src/data/pages/lt.json', '{ "unit": "lt-page" }\n');
  const manifestAbs = writeSpec(SPEC_CTX + '/lt/manifest.yaml', `blueprint: test-blueprint
output_dir: ${envRef('lt/out')}
units:
- unit_id: lt-page
  unit_type: page
  path: src/data/pages/lt.json
  spec_path: ${rootRef('lt/specs/lt.md')}
  context_paths:
  - ${rootRef('lt/context/lt-template.json')}
  source_paths:
  - ${rootRef('lt/context/lt-template.json')}
  status: pending
`);
  writeSpec(SPEC_CTX + '/lt/assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [lt-page]
`);
  const manifestBefore = fs.readFileSync(manifestAbs, 'utf8');
  const createDir = path.join(fixtureRoot, 'lt/handoffs-create');
  const createRel = SPEC_CTX + '/lt/manifest.yaml';
  const c = run(['bun', batchLane, 'create', createRel, createRel.replace(/manifest\.yaml$/, 'assignments.yaml'),
    rel(createDir), 'ltc', '1', rel(path.join(fixtureRoot, 'objective.txt')), '.spec/testing/logs/dev-extract-batch', PARENT, 'dev-extract-batch']);
  expect(c.code === 0, 'extraction create exited ' + c.code + ': ' + c.stderr).toBe(true);
  const createHandoff = firstHandoff(createDir);
  const createInputs = createHandoff.inputs as Record<string, unknown>;
  expect(createInputs.manifest_path === '/' + createRel, 'create manifest_path names the context manifest').toBe(true);
  // Assembly prep: its own manifest at <output_path>/manifest.yaml sharing
  // unit_id lt-page on an Astro path with different source_paths.
  writeFixture('lt/out/manifest.yaml', `blueprint: test-blueprint
units:
- unit_id: lt-page
  unit_type: page
  path: src/pages/lt.astro
  source_paths:
  - ${rootRef('lt/specs/lt.md')}
  status: pending
`);
  writeFixture('lt/phase-handoff-extract.json', JSON.stringify({
    id: 'extract-finalize-1',
    inputs: { manifest_path: '/' + createRel },
  }, null, 2) + '\n');
  writeFixture('lt/gate-log.md', '---\nskill: gate-lt\nresult: DONE\ncoverage: complete\nunits: []\n---\n\n# gate run\n\n## Summary\n\nAll units checked.\n');
  writeFixture('lt/gate-handoff.json', JSON.stringify({
    id: 'gate-lt-1',
    inputs: { phase_handoff_path: '/.temp/batch-lane-fixtures-test/lt/phase-handoff-extract.json' },
    outputs: { log_path: '/.temp/batch-lane-fixtures-test/lt/gate-log.md' },
  }, null, 2) + '\n');
  writeFixture('lt/gate-lt-1/repairs.yaml', `blueprint: test-blueprint
output_dir: ${envRef('lt/out')}
units_per_batch: 8
gate_handoff_id: gate-lt-1
repairs:
- unit_id: lt-page
  unit_type: page
  path: src/data/pages/lt.json
  spec_path: ${rootRef('lt/specs/lt.md')}
  context_paths:
  - ${rootRef('lt/context/lt-template.json')}
  kind: missing_fields
  items:
  - missing section: faq
`);
  const repairDir = path.join(fixtureRoot, 'lt/handoffs-repair');
  const r = runRepairWithGate('.temp/batch-lane-fixtures-test/lt/gate-lt-1/repairs.yaml', repairDir, 'ltr', '.spec/testing/logs/dev-extract-batch', 'dev-extract-batch',
    '.temp/batch-lane-fixtures-test/lt/gate-handoff.json');
  expect(r.code === 0, 'extraction repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const items = firstItems(repairDir);
  const u = items.find((i) => i.unit_id === 'lt-page');
  expect(u !== undefined, 'repair resolution finds the extraction unit').toBe(true);
  expect(u?.path === envRef('lt/out') + '/src/data/pages/lt.json', 'repair unit keeps the JSON path: ' + JSON.stringify(u?.path)).toBe(true);
  expect(JSON.stringify(u?.source_paths) === JSON.stringify([rootRef('lt/context/lt-template.json')]),
    'repair unit joins the extraction row\'s source_paths: ' + JSON.stringify(u?.source_paths)).toBe(true);
  expect(fs.readFileSync(manifestAbs, 'utf8') === manifestBefore, 'extraction manifest intact after assembly prep and repair').toBe(true);
  const assembly = fs.readFileSync(path.join(fixtureRoot, 'lt/out/manifest.yaml'), 'utf8');
  expect(assembly.includes('path: src/pages/lt.astro'), 'assembly manifest keeps its own Astro row').toBe(true);
  for (const f of emittedIn(repairDir)) expectValid('dev-extract-batch', path.join(repairDir, f));
});

afterAll(() => scratch.cleanup());
