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
import { expect, test } from 'bun:test';
import { activeWorkspace } from '../infrastructure/paths';
import { decideSpecPath, normalizePath, specPathFamily } from '../validation/validate-spec-path';

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const batchScript = path.join(scriptsDir, 'make-batch-handoffs.sh');
const repairScript = path.join(scriptsDir, 'make-repair-handoffs.sh');
const syncScript = path.join(scriptsDir, 'sync-manifest.sh');
const validator = path.join(repoRoot, '.claude/hooks/scripts/validate-handoff.ts');

const fixtureRoot = path.join(repoRoot, '.temp/batch-scripts-test');
const SKILL = 'test-batch-skill';
const WRITE_SKILL = 'write-batch';
const PHASE = 'test-phase';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe', env: { ...process.env } });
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
const logDir = '.spec/testing/logs/test-batch-skill';
const invalidLogDir = '.temp/batch-scripts-test/logs';
const today = Bun.spawnSync(['date', '+%F'], { cwd: repoRoot }).stdout.toString().trim();

function emittedIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
}

function expectLaneValid(logPath: string): void {
  const normalized = normalizePath(logPath);
  expect(normalized !== null, `normalizePath null for ${logPath}`).toBe(true);
  const ws = activeWorkspace();
  expect(specPathFamily(normalized as string, ws) === 'logs', `family not logs for ${logPath}`).toBe(true);
  expect(decideSpecPath(normalized as string, ws).allowed, `lane blocked for ${logPath}`).toBe(true);
}

function emittedHandoffs(): string[] {
  if (!fs.existsSync(handoffDir)) return [];
  return fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json')).sort();
}

function validateHandoff(file: string): RunResult {
  return run(['bun', validator, SKILL, file]);
}

function validateHandoffAs(skill: string, file: string): RunResult {
  return run(['bun', validator, skill, file]);
}

test('bash -n parses all three scripts', () => {
  for (const script of [batchScript, repairScript, syncScript]) {
    const r = run(['bash', '-n', script]);
    expect(r.code === 0, `bash -n failed for ${path.basename(script)}: ${r.stderr}`).toBe(true);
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
  expect(r.code === 0, `batch script exited ${r.code}: ${r.stderr}`).toBe(true);
  const files = emittedHandoffs();
  expect(files.length === 2, `expected 2 handoffs, got ${files.join(', ')}`).toBe(true);
  expect(files[0] === 'testpfx-r1-b1.json' && files[1] === 'testpfx-r1-b2.json', `unexpected names: ${files.join(', ')}`).toBe(true);
  for (const f of files) {
    const v = validateHandoff(path.join(handoffDir, f));
    expect(v.code === 0 && v.stdout.trim() === 'VALID', `${f} not VALID: ${v.stdout} ${v.stderr}`).toBe(true);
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
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}: ${r.stdout}`).toBe(true);
  expect(r.stderr.length > 0, 'expected a stderr message on missing batches').toBe(true);
});

test('make-batch-handoffs fails on a batch unit_id with no manifest match', () => {
  writeFixture('assignments-dangling.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [u2, ghost]\n');
  const danglingDir = path.join(fixtureRoot, 'handoffs-dangling');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-dangling.yaml')),
    rel(danglingDir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}: ${r.stdout}`).toBe(true);
  expect(r.stderr.includes('ghost'), `stderr must name the unmatched key: ${r.stderr}`).toBe(true);
  const emitted = fs.existsSync(danglingDir) ? fs.readdirSync(danglingDir).filter((f) => f.endsWith('.json')) : [];
  expect(emitted.length === 0, `no handoff may be emitted, got: ${emitted.join(', ')}`).toBe(true);
});

test('make-batch-handoffs warns on manifest units assigned to no batch', () => {
  writeFixture('assignments-partial.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [u1, u2]\n');
  const partialDir = path.join(fixtureRoot, 'handoffs-partial');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-partial.yaml')),
    rel(partialDir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code === 0, `unassigned units are non-fatal, exited ${r.code}: ${r.stderr}`).toBe(true);
  expect(r.stderr.includes('u3') && r.stderr.includes('u4'), `stderr must name unassigned units: ${r.stderr}`).toBe(true);
});

test('batch handoff units carry pass-through keys, output_path, and exclude disk-complete units', () => {
  const b1 = JSON.parse(fs.readFileSync(path.join(handoffDir, 'testpfx-r1-b1.json'), 'utf8'));
  expect(b1.inputs.batch_id === 1, `batch_id: ${JSON.stringify(b1.inputs.batch_id)}`).toBe(true);
  expect(b1.work.batchId === 'b1', `work.batchId: ${JSON.stringify(b1.work.batchId)}`).toBe(true);
  expect(b1.work.parallel_max === 5, `parallel_max: ${JSON.stringify(b1.work.parallel_max)}`).toBe(true);
  const items = b1.work.items;
  expect(Array.isArray(items) && items.length === 1, `batch 1 should hold only u2 (u1 output exists): ${JSON.stringify(items)}`).toBe(true);
  const u2 = items[0];
  expect(u2.unit_id === 'u2' && u2.unit_type === 'service-page' && u2.path === '/.temp/batch-scripts-test/out/services.md', `u2 core keys: ${JSON.stringify(u2)}`).toBe(true);
  expect(u2.route === '/services/' && u2.title === 'Services', `u2 pass-through keys missing: ${JSON.stringify(u2)}`).toBe(true);
  expect(u2.status === undefined, `status must be stripped: ${JSON.stringify(u2)}`).toBe(true);
  expect(u2.output_path === '/.temp/batch-scripts-test/out/services.md', `u2 output_path: ${JSON.stringify(u2.output_path)}`).toBe(true);
  const b2 = JSON.parse(fs.readFileSync(path.join(handoffDir, 'testpfx-r1-b2.json'), 'utf8'));
  const ids = b2.work.items.map((u: Record<string, unknown>) => u.unit_id);
  expect(ids.length === 2 && ids.includes('u3') && ids.includes('u4'), `batch 2 unit ids: ${JSON.stringify(ids)}`).toBe(true);
  expect(b1.inputs.manifest_path === '/.temp/batch-scripts-test/manifest.yaml', `manifest_path: ${b1.inputs.manifest_path}`).toBe(true);
  expect(b1.inputs.batch_assignments_path === '/.temp/batch-scripts-test/assignments.yaml', `batch_assignments_path: ${b1.inputs.batch_assignments_path}`).toBe(true);
  expect(b1.inputs.output_path === '/.temp/batch-scripts-test/out/', `output_path: ${b1.inputs.output_path}`).toBe(true);
  expect(b1.outputs.deliverable_dir === '/.temp/batch-scripts-test/out/', `deliverable_dir: ${b1.outputs.deliverable_dir}`).toBe(true);
  expect(/^\/\.spec\/testing\/logs\/test-batch-skill\/\d{4}-\d{2}-\d{2}-testpfx-r1-b1\.md$/.test(b1.outputs.log_path), `log_path shape: ${b1.outputs.log_path}`).toBe(true);
  expect(b1.outputs.log_path === `/.spec/testing/logs/test-batch-skill/${today}-testpfx-r1-b1.md`, `log_path: ${b1.outputs.log_path}`).toBe(true);
  expect(JSON.stringify(b1.verified_inputs) === JSON.stringify(['manifest_path', 'batch_assignments_path', 'output_path']), `verified_inputs: ${JSON.stringify(b1.verified_inputs)}`).toBe(true);
  expect(b1.mode === 'blueprint' && b1.blueprint === 'test-blueprint' && b1.phase === PHASE && b1.skill === SKILL, `envelope: ${JSON.stringify({ mode: b1.mode, blueprint: b1.blueprint, phase: b1.phase, skill: b1.skill })}`).toBe(true);
});

test('objective with newline and quote survives intact', () => {
  const b1 = JSON.parse(fs.readFileSync(path.join(handoffDir, 'testpfx-r1-b1.json'), 'utf8'));
  expect(b1.objective === OBJECTIVE, `objective mismatch: ${JSON.stringify(b1.objective)}`).toBe(true);
});

test('make-repair-handoffs emits repair units and full units, no spec_path on repair units', () => {
  const r = run(['bash', repairScript,
    rel(path.join(fixtureRoot, 'repairs.yaml')),
    rel(handoffDir),
    'reppfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code === 0, `repair script exited ${r.code}: ${r.stderr}`).toBe(true);
  const file = path.join(handoffDir, 'reppfx-r2-b1.json');
  expect(fs.existsSync(file), `expected reppfx-r2-b1.json, dir holds: ${emittedHandoffs().join(', ')}`).toBe(true);
  const v = validateHandoff(file);
  expect(v.code === 0 && v.stdout.trim() === 'VALID', `repair handoff not VALID: ${v.stdout} ${v.stderr}`).toBe(true);
  const h = JSON.parse(fs.readFileSync(file, 'utf8'));
  const items = h.work.items as Record<string, unknown>[];
  expect(items.length === 2, `expected 2 units in one batch: ${JSON.stringify(items)}`).toBe(true);
  const repairUnit = items.find((u) => u.unit_id === 'u2');
  expect(repairUnit !== undefined, 'missing repair unit u2').toBe(true);
  const repair = repairUnit!.repair as Record<string, unknown>;
  expect(repair && repair.kind === 'violations' && Array.isArray(repair.items) && repair.items.length === 1, `repair shape: ${JSON.stringify(repairUnit)}`).toBe(true);
  expect(repairUnit!.spec_path === undefined, `repair unit must not carry spec_path: ${JSON.stringify(repairUnit)}`).toBe(true);
  const fullUnit = items.find((u) => u.unit_id === 'u5');
  expect(fullUnit !== undefined, 'missing pass-through unit u5').toBe(true);
  expect(fullUnit!.unit_type === 'legal-page' && fullUnit!.route === '/terms/', `full unit pass-through: ${JSON.stringify(fullUnit)}`).toBe(true);
  expect(fullUnit!.status === undefined, `status must be stripped: ${JSON.stringify(fullUnit)}`).toBe(true);
  expect(fullUnit!.repair === undefined, `full unit must not carry repair: ${JSON.stringify(fullUnit)}`).toBe(true);
  const batchesFile = path.join(fixtureRoot, 'repairs.yaml.batches.yaml');
  expect(fs.existsSync(batchesFile), 'sibling .batches.yaml not written').toBe(true);
  const batchesContent = fs.readFileSync(batchesFile, 'utf8');
  expect(/batch_id:\s*1/.test(batchesContent), `batches file missing batch_id line: ${batchesContent}`).toBe(true);
  expect(h.inputs.batch_assignments_path === '/.temp/batch-scripts-test/repairs.yaml.batches.yaml', `batch_assignments_path: ${h.inputs.batch_assignments_path}`).toBe(true);
  expect(h.inputs.manifest_path === '/.temp/batch-scripts-test/repairs.yaml', `manifest_path: ${h.inputs.manifest_path}`).toBe(true);
});

test('uppercase/underscore id-prefix produces a lane-valid dated basename (batch)', () => {
  writeFixture('assignments-norm.yaml', `batches:
- batch_id: 1
  unit_ids: [u2]
`);
  const dir = path.join(fixtureRoot, 'handoffs-norm-batch');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-norm.yaml')),
    rel(dir),
    'TEST_PFX', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code === 0, 'batch norm exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1 && files[0] === 'TEST_PFX-r1-b1.json', 'names: ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  expect(h.id === 'TEST_PFX-r1-b1', 'id unchanged: ' + h.id).toBe(true);
  expect(h.outputs.log_path === '/.spec/testing/logs/test-batch-skill/' + today + '-test-pfx-r1-b1.md', 'log_path: ' + h.outputs.log_path).toBe(true);
  expectLaneValid(h.outputs.log_path);
  const v = validateHandoff(path.join(dir, files[0]));
  expect(v.code === 0 && v.stdout.trim() === 'VALID', 'not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
});

test('uppercase/underscore id-prefix produces a lane-valid dated basename (repair)', () => {
  const dir = path.join(fixtureRoot, 'handoffs-norm-repair');
  const r = run(['bash', repairScript,
    rel(path.join(fixtureRoot, 'repairs.yaml')),
    rel(dir),
    'REP_PFX', '3',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code === 0, 'repair norm exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1 && files[0] === 'REP_PFX-r3-b1.json', 'names: ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  expect(h.outputs.log_path === '/.spec/testing/logs/test-batch-skill/' + today + '-rep-pfx-r3-b1.md', 'log_path: ' + h.outputs.log_path).toBe(true);
  expectLaneValid(h.outputs.log_path);
  const v = validateHandoff(path.join(dir, files[0]));
  expect(v.code === 0 && v.stdout.trim() === 'VALID', 'not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
});

test('invalid log dir exits 1 before any handoff file exists (batch)', () => {
  const dir = path.join(fixtureRoot, 'handoffs-invalid-batch');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments.yaml')),
    rel(dir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    invalidLogDir, PHASE, SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('.temp/batch-scripts-test/logs'), 'stderr must name offender: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('invalid log dir exits 1 before any handoff file exists (repair)', () => {
  writeFixture('repairs-invalid-log.yaml', `blueprint: test-blueprint
output_dir: out
units_per_batch: 2
repairs:
- unit_id: u2
  path: services.md
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const sidecar = path.join(fixtureRoot, 'repairs-invalid-log.yaml.batches.yaml');
  fs.rmSync(sidecar, { force: true });
  const dir = path.join(fixtureRoot, 'handoffs-invalid-repair');
  const r = run(['bash', repairScript,
    rel(path.join(fixtureRoot, 'repairs-invalid-log.yaml')),
    rel(dir),
    'reppfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    invalidLogDir, PHASE, SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('.temp/batch-scripts-test/logs'), 'stderr must name offender: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(sidecar) === false, 'batches.yaml must not be written on failure').toBe(true);
});

test('colliding normalized ids exit 1 naming both', () => {
  writeFixture('assignments-collide.yaml', `batches:
- batch_id: 1
  unit_ids: [u2]
- batch_id: "1"
  unit_ids: [u3]
`);
  const dir = path.join(fixtureRoot, 'handoffs-collide');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-collide.yaml')),
    rel(dir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('testpfx-r1-b1'), 'stderr must name both ids: ' + r.stderr).toBe(true);
  expect(r.stderr.split('testpfx-r1-b1').length >= 3, 'stderr must name both colliding ids: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('duplicate batch ids exit 1 naming both', () => {
  writeFixture('assignments-dup.yaml', `batches:
- batch_id: 1
  unit_ids: [u2]
- batch_id: 2
  unit_ids: [u3]
- batch_id: 1
  unit_ids: [u4]
- batch_id: 2
  unit_ids: [u2]
`);
  const dir = path.join(fixtureRoot, 'handoffs-dup');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-dup.yaml')),
    rel(dir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('duplicate'), 'stderr must say duplicate: ' + r.stderr).toBe(true);
  expect(r.stderr.includes('1') && r.stderr.includes('2'), 'stderr must name both duplicate ids: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('failure on the last batch leaves no earlier handoff file (batch)', () => {
  writeFixture('assignments-atomic.yaml', `batches:
- batch_id: 1
  unit_ids: [u2]
- batch_id: 2
  unit_ids: [u3]
- batch_id: "1"
  unit_ids: [u4]
`);
  const dir = path.join(fixtureRoot, 'handoffs-atomic-batch');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-atomic.yaml')),
    rel(dir),
    'atomicpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'earlier handoffs must not persist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(path.join(dir, 'atomicpfx-r1-b1.json')) === false, 'first batch file must not exist').toBe(true);
});

test('repair entries require unit_id and last-batch failure leaves nothing', () => {
  writeFixture('repairs-missing-unit.yaml', `blueprint: test-blueprint
output_dir: out
units_per_batch: 1
repairs:
- unit_id: u2
  path: services.md
  kind: violations
  items:
  - rule: no-fluff
    line: 12
- path: orphan.md
  kind: violations
  items:
  - rule: no-fluff
    line: 5
`);
  const dir = path.join(fixtureRoot, 'handoffs-atomic-repair');
  const batchesSidecar = path.join(fixtureRoot, 'repairs-missing-unit.yaml.batches.yaml');
  fs.rmSync(batchesSidecar, { force: true });
  const r = run(['bash', repairScript,
    rel(path.join(fixtureRoot, 'repairs-missing-unit.yaml')),
    rel(dir),
    'reppfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('unit_id'), 'stderr must name unit_id: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(batchesSidecar) === false, 'batches.yaml must not be written on failure').toBe(true);
});

test('each emitted outputs.log_path passes the logs lane', () => {
  for (const f of emittedHandoffs()) {
    const h = JSON.parse(fs.readFileSync(path.join(handoffDir, f), 'utf8'));
    expectLaneValid(h.outputs.log_path);
  }
  const normBatch = emittedIn(path.join(fixtureRoot, 'handoffs-norm-batch'));
  for (const f of normBatch) {
    const h = JSON.parse(fs.readFileSync(path.join(fixtureRoot, 'handoffs-norm-batch', f), 'utf8'));
    expectLaneValid(h.outputs.log_path);
  }
});

test('review_only and missing-path selection unchanged', () => {
  writeFixture('manifest-review.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: u_review
  unit_type: core-homepage
  path: index.md
  review_only: true
  title: Review
- unit_id: u_nopath
  unit_type: service-page
  title: NoPath
- unit_id: u_normal
  unit_type: service-page
  path: missing-review.md
  title: Normal
`);
  writeFixture('assignments-review.yaml', `batches:
- batch_id: 1
  unit_ids: [u_review, u_nopath, u_normal]
`);
  const dir = path.join(fixtureRoot, 'handoffs-review');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest-review.yaml')),
    rel(path.join(fixtureRoot, 'assignments-review.yaml')),
    rel(dir),
    'reviewpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, SKILL]);
  expect(r.code === 0, 'review script exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1, 'expected 1 handoff, got ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  const ids = (h.work.items as Record<string, unknown>[]).map((u) => u.unit_id);
  expect(ids.includes('u_review'), 'review_only unit with existing output must be emitted: ' + JSON.stringify(ids)).toBe(true);
  expect(ids.includes('u_nopath'), 'unit with no path must be emitted: ' + JSON.stringify(ids)).toBe(true);
  expect(ids.includes('u_normal'), 'normal unit must be emitted: ' + JSON.stringify(ids)).toBe(true);
  const nopath = (h.work.items as Record<string, unknown>[]).find((u) => u.unit_id === 'u_nopath') as Record<string, unknown> | undefined;
  expect(nopath !== undefined && nopath.output_path === undefined, 'no-path unit must not carry output_path: ' + JSON.stringify(nopath)).toBe(true);
});

test('sync-manifest rejects a wrong arg count', () => {
  const r = run(['bash', syncScript, rel(path.join(fixtureRoot, 'manifest-sync.yaml')), 'extra-arg']);
  expect(r.code !== 0, 'expected non-zero exit for extra arg').toBe(true);
});

test('sync-manifest marks units from disk truth and never emits in_progress', () => {
  const manifestRel = rel(path.join(fixtureRoot, 'manifest-sync.yaml'));
  const r = run(['bash', syncScript, manifestRel]);
  expect(r.code === 0, `sync exited ${r.code}: ${r.stderr}`).toBe(true);
  const synced = fs.readFileSync(path.join(fixtureRoot, 'manifest-sync.yaml'), 'utf8');
  expect(!/in_progress/.test(synced), `in_progress leaked: ${synced}`).toBe(true);
  const statusByUnit = new Map<string, string>();
  let current: string | null = null;
  for (const line of synced.split('\n')) {
    const idMatch = line.match(/^- unit_id:\s*(\S+)/);
    if (idMatch) current = idMatch[1];
    const statusMatch = line.match(/^\s+status:\s*(\S+)/);
    if (statusMatch && current) statusByUnit.set(current, statusMatch[1]);
  }
  expect(statusByUnit.get('u1') === 'complete', `u1 (file exists) should be complete: ${statusByUnit.get('u1')}`).toBe(true);
  expect(statusByUnit.get('u2') === 'pending', `u2 (no file) should be pending: ${statusByUnit.get('u2')}`).toBe(true);
  expect(statusByUnit.get('u3') === 'pending', `u3 (status complete but no file) should be pending: ${statusByUnit.get('u3')}`).toBe(true);
  expect(statusByUnit.get('u4') === 'pending', `u4 should be pending: ${statusByUnit.get('u4')}`).toBe(true);
  expect(/updated: '?\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z'?/.test(synced), `updated not rewritten: ${synced.split('\n').find((l) => l.startsWith('updated:'))}`).toBe(true);
  expect(/complete/.test(r.stdout) && /pending/.test(r.stdout), `summary missing counts: ${r.stdout}`).toBe(true);
});

test('spawned validator honors TAMDOMA_TEST_SPEC_ROOT sandbox', () => {
  writeFixture('foreign-spec/orchestrator/state.md', '---\nworkspace: website\n---\n');
  writeFixture('foreign-spec/workspaces/website/orchestrator/state.md', '---\nmode: blueprint\nblueprint: local-business-website\nphase: information-architecture\n---\n');
  const saved = process.env.TAMDOMA_TEST_SPEC_ROOT;
  process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(fixtureRoot, 'foreign-spec');
  try {
    const v = validateHandoff(path.join(handoffDir, 'testpfx-r1-b1.json'));
    expect(v.code === 1, `expected exit 1, got ${v.code}: ${v.stdout} ${v.stderr}`).toBe(true);
    const output = v.stdout + v.stderr;
    expect(output.includes('handoff-blueprint-mismatch'), `expected handoff-blueprint-mismatch: ${output}`).toBe(true);
  } finally {
    if (saved === undefined) {
      delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    } else {
      process.env.TAMDOMA_TEST_SPEC_ROOT = saved;
    }
  }
});

test('batch spec_path pass-through and repo-rooted path (create)', () => {
  writeFixture('specs/s1.md', '# spec s1\n');
  writeFixture('specs/s2.md', '# spec s2\n');
  writeFixture('manifest-spec-pass.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: s1
  unit_type: service-page
  path: s1-out.md
  spec_path: /.temp/batch-scripts-test/specs/s1.md
  status: pending
- unit_id: s2
  unit_type: legal-page
  path: s2-out.md
  spec_path: /.temp/batch-scripts-test/specs/s2.md
  status: pending
`);
  writeFixture('assignments-spec-pass.yaml', `batches:
- batch_id: 1
  unit_ids: [s1, s2]
`);
  const dir = path.join(fixtureRoot, 'handoffs-spec-pass');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest-spec-pass.yaml')),
    rel(path.join(fixtureRoot, 'assignments-spec-pass.yaml')),
    rel(dir),
    'specpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, WRITE_SKILL]);
  expect(r.code === 0, 'spec-pass exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1, 'expected 1 handoff, got ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  const items = h.work.items as Record<string, unknown>[];
  expect(items.length === 2, 'expected 2 items: ' + JSON.stringify(items)).toBe(true);
  for (const u of items) {
    const id = u.unit_id as string;
    expect(u.spec_path === '/.temp/batch-scripts-test/specs/' + id + '.md', 'spec_path pass-through for ' + id + ': ' + JSON.stringify(u)).toBe(true);
    expect(typeof u.path === 'string' && (u.path as string).startsWith('/'), 'path repo-rooted for ' + id + ': ' + JSON.stringify(u)).toBe(true);
    expect(u.path === u.output_path, 'path equals output_path for ' + id + ': ' + JSON.stringify(u)).toBe(true);
  }
  const v = validateHandoffAs(WRITE_SKILL, path.join(dir, files[0]));
  expect(v.code === 0 && v.stdout.trim() === 'VALID', 'not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
});

test('create unit missing spec_path fails in preflight naming unit/mode/key', () => {
  writeFixture('manifest-spec-missing.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: m1
  unit_type: service-page
  path: m1-out.md
  status: pending
`);
  writeFixture('assignments-spec-missing.yaml', `batches:
- batch_id: 1
  unit_ids: [m1]
`);
  const dir = path.join(fixtureRoot, 'handoffs-spec-missing');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest-spec-missing.yaml')),
    rel(path.join(fixtureRoot, 'assignments-spec-missing.yaml')),
    rel(dir),
    'misspecpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, WRITE_SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('m1') && r.stderr.includes('create') && r.stderr.includes('spec_path'), 'stderr must name unit/mode/key: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('declared spec_path absent on disk fails in preflight', () => {
  writeFixture('manifest-spec-absent.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: a1
  unit_type: service-page
  path: a1-out.md
  spec_path: /.temp/batch-scripts-test/specs/no-such-file.md
  status: pending
`);
  writeFixture('assignments-spec-absent.yaml', `batches:
- batch_id: 1
  unit_ids: [a1]
`);
  const dir = path.join(fixtureRoot, 'handoffs-spec-absent');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest-spec-absent.yaml')),
    rel(path.join(fixtureRoot, 'assignments-spec-absent.yaml')),
    rel(dir),
    'absspecpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, WRITE_SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('a1') && r.stderr.includes('create') && r.stderr.includes('spec_path'), 'stderr must name unit/mode/key: ' + r.stderr).toBe(true);
  expect(r.stderr.includes('no-such-file.md'), 'stderr must name offending path: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('review_only unit with missing artifact fails in preflight', () => {
  writeFixture('specs/rfail.md', '# spec rfail\n');
  writeFixture('manifest-review-fail.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: rfail
  unit_type: service-page
  path: does-not-exist.md
  review_only: true
  spec_path: /.temp/batch-scripts-test/specs/rfail.md
`);
  writeFixture('assignments-review-fail.yaml', `batches:
- batch_id: 1
  unit_ids: [rfail]
`);
  const dir = path.join(fixtureRoot, 'handoffs-review-fail');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest-review-fail.yaml')),
    rel(path.join(fixtureRoot, 'assignments-review-fail.yaml')),
    rel(dir),
    'revfailpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, WRITE_SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('rfail') && r.stderr.includes('review') && r.stderr.includes('path'), 'stderr must name unit/mode/key: ' + r.stderr).toBe(true);
  expect(r.stderr.includes('does-not-exist.md'), 'stderr must name offending path: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('review_only unit with existing artifact passes with repo-rooted path', () => {
  writeFixture('specs/rpass.md', '# spec rpass\n');
  writeFixture('manifest-review-pass.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: rpass
  unit_type: service-page
  path: index.md
  review_only: true
  spec_path: /.temp/batch-scripts-test/specs/rpass.md
`);
  writeFixture('assignments-review-pass.yaml', `batches:
- batch_id: 1
  unit_ids: [rpass]
`);
  const dir = path.join(fixtureRoot, 'handoffs-review-pass');
  const r = run(['bash', batchScript,
    rel(path.join(fixtureRoot, 'manifest-review-pass.yaml')),
    rel(path.join(fixtureRoot, 'assignments-review-pass.yaml')),
    rel(dir),
    'revpasspfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, WRITE_SKILL]);
  expect(r.code === 0, 'review-pass exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1, 'expected 1 handoff, got ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  const items = h.work.items as Record<string, unknown>[];
  expect(items.length === 1, 'expected 1 item: ' + JSON.stringify(items)).toBe(true);
  const item = items[0];
  expect(item.spec_path === '/.temp/batch-scripts-test/specs/rpass.md', 'spec_path: ' + JSON.stringify(item)).toBe(true);
  expect(item.path === '/.temp/batch-scripts-test/out/index.md', 'path repo-rooted: ' + JSON.stringify(item)).toBe(true);
  expect(item.path === item.output_path, 'path equals output_path: ' + JSON.stringify(item)).toBe(true);
  const v = validateHandoffAs(WRITE_SKILL, path.join(dir, files[0]));
  expect(v.code === 0 && v.stdout.trim() === 'VALID', 'not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
});

test('repair unit missing spec_path fails in preflight', () => {
  writeFixture('repairs-missing-spec.yaml', `blueprint: test-blueprint
output_dir: out
units_per_batch: 2
repairs:
- unit_id: repfail1
  path: index.md
  unit_type: service-page
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const sidecar = path.join(fixtureRoot, 'repairs-missing-spec.yaml.batches.yaml');
  fs.rmSync(sidecar, { force: true });
  const dir = path.join(fixtureRoot, 'handoffs-repair-missing-spec');
  const r = run(['bash', repairScript,
    rel(path.join(fixtureRoot, 'repairs-missing-spec.yaml')),
    rel(dir),
    'repmisspec', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, WRITE_SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('repfail1') && r.stderr.includes('repair') && r.stderr.includes('spec_path'), 'stderr must name unit/mode/key: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(sidecar) === false, 'batches.yaml must not be written on failure').toBe(true);
});

test('repair unit missing path fails in preflight', () => {
  writeFixture('specs/repfail2.md', '# spec repfail2\n');
  writeFixture('repairs-missing-path.yaml', `blueprint: test-blueprint
output_dir: out
units_per_batch: 2
repairs:
- unit_id: repfail2
  unit_type: service-page
  spec_path: /.temp/batch-scripts-test/specs/repfail2.md
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const sidecar = path.join(fixtureRoot, 'repairs-missing-path.yaml.batches.yaml');
  fs.rmSync(sidecar, { force: true });
  const dir = path.join(fixtureRoot, 'handoffs-repair-missing-path');
  const r = run(['bash', repairScript,
    rel(path.join(fixtureRoot, 'repairs-missing-path.yaml')),
    rel(dir),
    'repmispath', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, WRITE_SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('repfail2') && r.stderr.includes('repair') && r.stderr.includes('path'), 'stderr must name unit/mode/key: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(sidecar) === false, 'batches.yaml must not be written on failure').toBe(true);
});

test('repair entry preserves spec_path and extra fields with repo-rooted path', () => {
  writeFixture('specs/rep1.md', '# spec rep1\n');
  writeFixture('repairs-spec-pass.yaml', `blueprint: test-blueprint
output_dir: out
units_per_batch: 2
repairs:
- unit_id: rep1
  path: index.md
  unit_type: service-page
  spec_path: /.temp/batch-scripts-test/specs/rep1.md
  route: /services/
  title: Services Repair
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const dir = path.join(fixtureRoot, 'handoffs-repair-spec-pass');
  const r = run(['bash', repairScript,
    rel(path.join(fixtureRoot, 'repairs-spec-pass.yaml')),
    rel(dir),
    'repspecpass', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PHASE, WRITE_SKILL]);
  expect(r.code === 0, 'repair spec-pass exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1, 'expected 1 handoff, got ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  const items = h.work.items as Record<string, unknown>[];
  expect(items.length === 1, 'expected 1 item: ' + JSON.stringify(items)).toBe(true);
  const item = items[0];
  expect(item.spec_path === '/.temp/batch-scripts-test/specs/rep1.md', 'spec_path preserved: ' + JSON.stringify(item)).toBe(true);
  expect(item.route === '/services/' && item.title === 'Services Repair', 'extra fields preserved: ' + JSON.stringify(item)).toBe(true);
  expect(item.path === '/.temp/batch-scripts-test/out/index.md', 'path repo-rooted: ' + JSON.stringify(item)).toBe(true);
  expect(item.path === item.output_path, 'path equals output_path: ' + JSON.stringify(item)).toBe(true);
  const repair = item.repair as Record<string, unknown>;
  expect(repair && repair.kind === 'violations' && Array.isArray(repair.items), 'repair shape: ' + JSON.stringify(item)).toBe(true);
  const v = validateHandoffAs(WRITE_SKILL, path.join(dir, files[0]));
  expect(v.code === 0 && v.stdout.trim() === 'VALID', 'not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
});


