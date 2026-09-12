#!/usr/bin/env bun
/**
 * batch-scripts Test
 *
 * Covers the shared batch script contracts:
 * - make-batch-handoffs.sh emits one VALID handoff per non-empty batch, units
 *   carrying manifest pass-through keys plus output_path, disk-complete units
 *   excluded, objective passed through the environment intact
 * - make-repair-handoffs.sh emits handoffs whose repair units carry
 *   repair: {kind, items} and no spec_path, mixed with full pass-through units
 * - sync-manifest.sh rejects wrong arg counts, marks units complete/pending
 *   from disk truth, and never emits in_progress
 * - bash -n parses all three scripts
 */

import * as fs from 'fs';
import * as path from 'path';
import { test, finish } from './harness/test-harness';
import { assert } from './harness/asserts';

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const batchScript = path.join(scriptsDir, 'make-batch-handoffs.sh');
const repairScript = path.join(scriptsDir, 'make-repair-handoffs.sh');
const syncScript = path.join(scriptsDir, 'sync-manifest.sh');
const validator = path.join(repoRoot, '.claude/hooks/scripts/validate-handoff.ts');

const fixtureRoot = path.join(repoRoot, '.temp/batch-scripts-test');
const SKILL = 'test-batch-skill';
const PHASE = 'test-phase';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeFixture(rel: string, content: string): string {
  const file = path.join(fixtureRoot, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

fs.rmSync(fixtureRoot, { recursive: true, force: true });
fs.mkdirSync(fixtureRoot, { recursive: true });

const OBJECTIVE = 'Write the pages.\nKeep the "tone" consistent.\n';
writeFixture('objective.txt', OBJECTIVE);

const MANIFEST = `blueprint: test-blueprint
output_dir: out
updated: '2000-01-01T00:00:00Z'
units:
- unit_id: u1
  unit_type: core-homepage
  path: index.md
  status: pending
  route: /
  title: Home
- unit_id: u2
  unit_type: service-page
  path: services.md
  status: pending
  route: /services/
  title: Services
- unit_id: u3
  unit_type: core-about
  path: about.md
  status: complete
  route: /about/
  title: About
- unit_id: u4
  unit_type: legal-page
  path: privacy.md
  status: pending
  route: /privacy/
  title: Privacy
`;
writeFixture('manifest.yaml', MANIFEST);
writeFixture('manifest-sync.yaml', MANIFEST);
// u1 output pre-exists on disk: the batch script must exclude it and sync must mark it complete.
writeFixture('out/index.md', '# Home\n');

writeFixture('assignments.yaml', `config:
  units_per_agent_per_round: 2
batches:
- batch_id: 1
  unit_ids: [u1, u2]
- batch_id: 2
  unit_ids: [u3, u4]
`);

writeFixture('repairs.yaml', `blueprint: test-blueprint
output_dir: out
units_per_batch: 2
repairs:
- unit_id: u2
  path: services.md
  unit_type: service-page
  kind: violations
  items:
  - rule: no-fluff
    line: 12
- unit_id: u5
  unit_type: legal-page
  path: terms.md
  status: pending
  route: /terms/
`);

const rel = (p: string): string => path.relative(repoRoot, p);
const handoffDir = path.join(fixtureRoot, 'handoffs');
const logDir = '.temp/batch-scripts-test/logs';

function emittedHandoffs(): string[] {
  if (!fs.existsSync(handoffDir)) return [];
  return fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json')).sort();
}

function validateHandoff(file: string): RunResult {
  return run(['bun', validator, SKILL, file]);
}

test('bash -n parses all three scripts', () => {
  for (const script of [batchScript, repairScript, syncScript]) {
    const r = run(['bash', '-n', script]);
    assert(r.code === 0, `bash -n failed for ${path.basename(script)}: ${r.stderr}`);
  }
});

test('make-batch-handoffs emits one VALID handoff per non-empty batch', () => {
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments.yaml')),
    rel(handoffDir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  assert(r.code === 0, `batch script exited ${r.code}: ${r.stderr}`);
  const files = emittedHandoffs();
  assert(files.length === 2, `expected 2 handoffs, got ${files.join(', ')}`);
  assert(files[0] === 'testpfx-r1-b1.json' && files[1] === 'testpfx-r1-b2.json', `unexpected names: ${files.join(', ')}`);
  for (const f of files) {
    const v = validateHandoff(path.join(handoffDir, f));
    assert(v.code === 0 && v.stdout.trim() === 'VALID', `${f} not VALID: ${v.stdout} ${v.stderr}`);
  }
});

test('make-batch-handoffs fails loudly when assignments lack a batches array', () => {
  writeFixture('assignments-no-batches.yaml', `config:\n  units_per_agent_per_round: 2\n`);
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-no-batches.yaml')),
    rel(handoffDir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  assert(r.code !== 0, `expected non-zero exit, got ${r.code}: ${r.stdout}`);
  assert(r.stderr.length > 0, 'expected a stderr message on missing batches');
});

test('batch handoff units carry pass-through keys, output_path, and exclude disk-complete units', () => {
  const b1 = JSON.parse(fs.readFileSync(path.join(handoffDir, 'testpfx-r1-b1.json'), 'utf8'));
  assert(b1.inputs.batch_id === 1, `batch_id: ${JSON.stringify(b1.inputs.batch_id)}`);
  assert(b1.work.batchId === 'b1', `work.batchId: ${JSON.stringify(b1.work.batchId)}`);
  assert(b1.work.parallel_max === 2, `parallel_max: ${JSON.stringify(b1.work.parallel_max)}`);
  const items = b1.work.items;
  assert(Array.isArray(items) && items.length === 1, `batch 1 should hold only u2 (u1 output exists): ${JSON.stringify(items)}`);
  const u2 = items[0];
  assert(u2.unit_id === 'u2' && u2.unit_type === 'service-page' && u2.path === 'services.md', `u2 core keys: ${JSON.stringify(u2)}`);
  assert(u2.route === '/services/' && u2.title === 'Services', `u2 pass-through keys missing: ${JSON.stringify(u2)}`);
  assert(u2.status === undefined, `status must be stripped: ${JSON.stringify(u2)}`);
  assert(u2.output_path === '/.temp/batch-scripts-test/out/services.md', `u2 output_path: ${JSON.stringify(u2.output_path)}`);
  const b2 = JSON.parse(fs.readFileSync(path.join(handoffDir, 'testpfx-r1-b2.json'), 'utf8'));
  const ids = b2.work.items.map((u: Record<string, unknown>) => u.unit_id);
  assert(ids.length === 2 && ids.includes('u3') && ids.includes('u4'), `batch 2 unit ids: ${JSON.stringify(ids)}`);
  assert(b1.inputs.manifest_path === '/.temp/batch-scripts-test/manifest.yaml', `manifest_path: ${b1.inputs.manifest_path}`);
  assert(b1.inputs.batch_assignments_path === '/.temp/batch-scripts-test/assignments.yaml', `batch_assignments_path: ${b1.inputs.batch_assignments_path}`);
  assert(b1.inputs.output_path === '/.temp/batch-scripts-test/out/', `output_path: ${b1.inputs.output_path}`);
  assert(b1.outputs.deliverable_dir === '/.temp/batch-scripts-test/out/', `deliverable_dir: ${b1.outputs.deliverable_dir}`);
  assert(b1.outputs.log_path === '/.temp/batch-scripts-test/logs/testpfx-r1-b1.md', `log_path: ${b1.outputs.log_path}`);
  assert(JSON.stringify(b1.verified_inputs) === JSON.stringify(['manifest_path', 'batch_assignments_path', 'output_path']), `verified_inputs: ${JSON.stringify(b1.verified_inputs)}`);
  assert(b1.mode === 'blueprint' && b1.blueprint === 'test-blueprint' && b1.phase === PHASE && b1.skill === SKILL, `envelope: ${JSON.stringify({ mode: b1.mode, blueprint: b1.blueprint, phase: b1.phase, skill: b1.skill })}`);
});

test('objective with newline and quote survives intact', () => {
  const b1 = JSON.parse(fs.readFileSync(path.join(handoffDir, 'testpfx-r1-b1.json'), 'utf8'));
  assert(b1.objective === OBJECTIVE, `objective mismatch: ${JSON.stringify(b1.objective)}`);
});

test('make-repair-handoffs emits repair units and full units, no spec_path on repair units', () => {
  const r = run(['bash', repairScript,
    rel(path.join(fixtureRoot, 'repairs.yaml')),
    rel(handoffDir),
    'reppfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  assert(r.code === 0, `repair script exited ${r.code}: ${r.stderr}`);
  const file = path.join(handoffDir, 'reppfx-r2-b1.json');
  assert(fs.existsSync(file), `expected reppfx-r2-b1.json, dir holds: ${emittedHandoffs().join(', ')}`);
  const v = validateHandoff(file);
  assert(v.code === 0 && v.stdout.trim() === 'VALID', `repair handoff not VALID: ${v.stdout} ${v.stderr}`);
  const h = JSON.parse(fs.readFileSync(file, 'utf8'));
  const items = h.work.items as Record<string, unknown>[];
  assert(items.length === 2, `expected 2 units in one batch: ${JSON.stringify(items)}`);
  const repairUnit = items.find((u) => u.unit_id === 'u2');
  assert(repairUnit !== undefined, 'missing repair unit u2');
  const repair = repairUnit!.repair as Record<string, unknown>;
  assert(repair && repair.kind === 'violations' && Array.isArray(repair.items) && repair.items.length === 1, `repair shape: ${JSON.stringify(repairUnit)}`);
  assert(repairUnit!.spec_path === undefined, `repair unit must not carry spec_path: ${JSON.stringify(repairUnit)}`);
  const fullUnit = items.find((u) => u.unit_id === 'u5');
  assert(fullUnit !== undefined, 'missing pass-through unit u5');
  assert(fullUnit!.unit_type === 'legal-page' && fullUnit!.route === '/terms/', `full unit pass-through: ${JSON.stringify(fullUnit)}`);
  assert(fullUnit!.status === undefined, `status must be stripped: ${JSON.stringify(fullUnit)}`);
  assert(fullUnit!.repair === undefined, `full unit must not carry repair: ${JSON.stringify(fullUnit)}`);
  const batchesFile = path.join(fixtureRoot, 'repairs.yaml.batches.yaml');
  assert(fs.existsSync(batchesFile), 'sibling .batches.yaml not written');
  const batchesContent = fs.readFileSync(batchesFile, 'utf8');
  assert(/batch_id:\s*1/.test(batchesContent), `batches file missing batch_id line: ${batchesContent}`);
  assert(h.inputs.batch_assignments_path === '/.temp/batch-scripts-test/repairs.yaml.batches.yaml', `batch_assignments_path: ${h.inputs.batch_assignments_path}`);
  assert(h.inputs.manifest_path === '/.temp/batch-scripts-test/repairs.yaml', `manifest_path: ${h.inputs.manifest_path}`);
});

test('sync-manifest rejects a wrong arg count', () => {
  const r = run(['bash', syncScript, rel(path.join(fixtureRoot, 'manifest-sync.yaml')), 'extra-arg']);
  assert(r.code !== 0, 'expected non-zero exit for extra arg');
});

test('sync-manifest marks units from disk truth and never emits in_progress', () => {
  const manifestRel = rel(path.join(fixtureRoot, 'manifest-sync.yaml'));
  const r = run(['bash', syncScript, manifestRel]);
  assert(r.code === 0, `sync exited ${r.code}: ${r.stderr}`);
  const synced = fs.readFileSync(path.join(fixtureRoot, 'manifest-sync.yaml'), 'utf8');
  assert(!/in_progress/.test(synced), `in_progress leaked: ${synced}`);
  const statusByUnit = new Map<string, string>();
  let current: string | null = null;
  for (const line of synced.split('\n')) {
    const idMatch = line.match(/^- unit_id:\s*(\S+)/);
    if (idMatch) current = idMatch[1];
    const statusMatch = line.match(/^\s+status:\s*(\S+)/);
    if (statusMatch && current) statusByUnit.set(current, statusMatch[1]);
  }
  assert(statusByUnit.get('u1') === 'complete', `u1 (file exists) should be complete: ${statusByUnit.get('u1')}`);
  assert(statusByUnit.get('u2') === 'pending', `u2 (no file) should be pending: ${statusByUnit.get('u2')}`);
  assert(statusByUnit.get('u3') === 'pending', `u3 (status complete but no file) should be pending: ${statusByUnit.get('u3')}`);
  assert(statusByUnit.get('u4') === 'pending', `u4 should be pending: ${statusByUnit.get('u4')}`);
  assert(/updated: '?\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z'?/.test(synced), `updated not rewritten: ${synced.split('\n').find((l) => l.startsWith('updated:'))}`);
  assert(/complete/.test(r.stdout) && /pending/.test(r.stdout), `summary missing counts: ${r.stdout}`);
});

finish();
