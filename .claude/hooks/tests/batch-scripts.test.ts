/**
 * batch-scripts Test
 *
 * Covers the batch-lane.ts module contracts:
 * - create emits one VALID handoff per non-empty batch, units carrying
 *   manifest pass-through keys plus output_path, evaluator-complete units
 *   excluded, objective passed through the environment intact
 * - repair emits handoffs whose repair units carry repair: {kind, items}
 *   plus pass-through keys like spec_path, and rejects a kind-less entry
 * - sync rejects wrong arg counts, marks units complete/pending from the
 *   outcome store, and never emits in_progress
 * - the partition rule is fatal: unassigned units, multi-batch membership,
 *   over-cap batches, output_path collisions, and mixed groups all exit 1
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { activeWorkspace } from '../infrastructure/paths';
import { decideSpecPath, normalizePath, specPathFamily } from '../validation/validate-spec-path';
import { PREFIX_TO_CATEGORY } from '../infrastructure/skill-registry';

const LOG_CATEGORIES: ReadonlySet<string> = new Set(Object.values(PREFIX_TO_CATEGORY));
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');

const scratch = createScratchRepo('batch-scripts-');
const fixtureRoot = path.join(scratch.root, '.temp/batch-scripts-test');

// The spawned batch-lane resolves skills against the repo it runs in
// (REPO = git rev-parse) and its context builder anchors at import.meta.dir,
// so a symlinked .claude still reads the live checkout. Swap the symlink for a
// private copy of the code and skills the lane reaches; the fixture worker and
// its inject lines then live entirely under scratch.root.
fs.rmSync(path.join(scratch.root, '.claude'), { force: true });
for (const rel of [
  '.claude/hooks/infrastructure',
  '.claude/hooks/validation',
  '.claude/hooks/types',
  '.claude/skills/_shared',
  '.claude/skills/_principles',
  '.claude/skills/write-batch',
  '.claude/skills/write-content',
  '.claude/skills/admin-satellite-help',
  '.claude/skills/dev-build-astro',
  '.claude/skills/dev-render-satellite',
  '.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts',
  '.claude/schemas',
  '.claude/workspaces/global',
  '.claude/workspaces/website',
  '.claude/workspaces/seo/satellite-network',
]) {
  const dst = path.join(scratch.root, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(path.join(repoRoot, rel), dst, { recursive: true });
}
// The no-group cases need a worker pin no slot group declares. The private copy
// carries that fixture pin, so a live admin-satellite-help pin change cannot move it.
const NO_GROUP_PIN = { model: 'claude-opus-5-6', effort: 'low' } as const;
const noGroupSkill = path.join(scratch.root, '.claude/skills/admin-satellite-help/SKILL.md');
fs.writeFileSync(noGroupSkill, fs.readFileSync(noGroupSkill, 'utf8')
  .replace(/^model: .*$/m, 'model: ' + NO_GROUP_PIN.model)
  .replace(/^effort: .*$/m, 'effort: ' + NO_GROUP_PIN.effort));
const validatorSrc = path.join(scratch.root, '.claude/hooks/scripts');
fs.mkdirSync(validatorSrc, { recursive: true });
fs.cpSync(path.join(repoRoot, '.claude/hooks/scripts/validate-handoff.ts'), path.join(validatorSrc, 'validate-handoff.ts'));
fs.mkdirSync(path.join(scratch.root, 'integrations/lens'), { recursive: true });
fs.cpSync(path.join(repoRoot, 'integrations/lens/mockup-types.ts'),
  path.join(scratch.root, 'integrations/lens/mockup-types.ts'));
fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(scratch.root, 'node_modules'), 'dir');

const scriptsDir = path.join(scratch.root, '.claude/skills/_shared/scripts');
const batchLane = path.join(scriptsDir, 'batch-lane.ts');
const validator = path.join(validatorSrc, 'validate-handoff.ts');
// The emitHandoffs backstop renders every candidate batch against the worker's
// SKILL.md, so the test worker must declare the fixture's unit types and repair
// kinds. The real test-schema-batch maps only unit_type 'schema' and no repairs,
// so SKILL points at this temp worker whose batch vocabulary covers the
// fixtures (all subroutine files it names live under write-content). The name
// carries a test- prefix so the skill registry discovers it.
const SKILL = 'test-bsf-scripts-batch';
const WORKER_DIR = path.join(scratch.root, '.claude/skills', SKILL);
fs.mkdirSync(WORKER_DIR, { recursive: true });
fs.writeFileSync(path.join(WORKER_DIR, 'SKILL.md'),
  '---\nname: ' + SKILL + '\ndescription: Temp batch-scripts fixture worker.\ncontext: fork\nagent: general-purpose\nbackground: true\n' +
  'model: claude-opus-5-6\neffort: medium\nallowed-tools: [Read, Write]\nargument-hint: "[handoff-json-path]"\nargument-kind: handoff\noutput-type: log\n' +
  'batch:\n  parent: write-content\n  units:\n    core-homepage: units/core-homepage\n    service-page: units/service-page\n    core-about: units/core-about\n    legal-page: units/legal-page\n  repairs:\n    violations: targeted/violations\n---\n\n' +
  '# Temp ' + SKILL + '\n\nHandoff path: $ARGUMENTS\n\n' +
  Array.from({ length: 10 }, (_, i) =>
    '!`bun "' + path.join(scriptsDir, 'inject-context.ts') + '" ' + SKILL + ' "$ARGUMENTS" --page ' + (i + 1) + '`').join('\n') + '\n');
afterAll(() => {
  scratch.cleanup();
});
const WRITE_SKILL = 'write-batch';
const PHASE = 'test-phase';
const PARENT_JSON = JSON.stringify({
  '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
  blueprint: 'test-blueprint', phase: PHASE,
  inputs: {}, outputs: { log_path: '/.temp/batch-scripts-test/parent.md' },
}, null, 2) + '\n';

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

fs.rmSync(fixtureRoot, { recursive: true, force: true });
fs.mkdirSync(fixtureRoot, { recursive: true });

const OBJECTIVE = 'Write the pages.\nKeep the "tone" consistent.\n';
writeFixture('objective.txt', OBJECTIVE);
writeFixture('parent-blueprint.json', PARENT_JSON);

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
writeFixture('manifest-path-blueprint.yaml', MANIFEST.replace('blueprint: test-blueprint', 'blueprint: .claude/workspaces/website/blueprints/local-business-website.md'));
writeFixture('manifest-subject.yaml', MANIFEST.replace('units:', `subject_identity:
- name: astro
  resolution: installed
  version: '4.16.0'
  links: [https://docs.astro.build]
  unavailable: []
units:`));
// u1 output pre-exists on disk: file presence alone does not exclude it —
// only a current recorded complete does. The outcome store is authoritative.
writeFixture('out/index.md', '# Home\n');

writeFixture('assignments.yaml', `config:
  units_per_agent_per_round: 2
batches:
- batch_id: 1
  unit_ids: [u1, u2]
- batch_id: 2
  unit_ids: [u3, u4]
`);

writeFixture('specs/u2.md', '# spec u2\n');
writeFixture('gate-test-1/repairs.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 2
gate_handoff_id: gate-test-1
repairs:
- unit_id: u2
  path: services.md
  unit_type: service-page
  spec_path: /.temp/batch-scripts-test/specs/u2.md
  kind: violations
  items:
  - rule: no-fluff
    line: 12
- unit_id: u5
  unit_type: legal-page
  path: terms.md
  status: pending
  route: /terms/
  kind: violations
  items:
  - rule: section-order
`);

writeFixture('gate-test-1/repairs-subject.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 2
gate_handoff_id: gate-test-1
subject_identity:
- name: astro
  resolution: planned
  api_revision: '2024-11'
  links: [https://docs.astro.build]
  unavailable: [changelog]
repairs:
- unit_id: u2
  path: services.md
  unit_type: service-page
  spec_path: /.temp/batch-scripts-test/specs/u2.md
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);

writeFixture('gate-log.md', '---\nskill: test-batch-skill\nstatus: success\n---\n\n# gate run\n\n## Summary\n\nAll units checked.\n\nCoverage: complete\n');
writeFixture('gate-handoff.json', JSON.stringify({ id: 'gate-test-1', outputs: { log_path: '/.temp/batch-scripts-test/gate-log.md' } }, null, 2) + '\n');

const { evaluateAttempt } = require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');
const { logBasename } = require('../../skills/_shared/scripts/batch-size-fit') as typeof import('../../skills/_shared/scripts/batch-size-fit');

const rel = (p: string): string => path.relative(scratch.root, p);
const PARENT = rel(path.join(fixtureRoot, 'parent-blueprint.json'));
const handoffDir = path.join(fixtureRoot, 'handoffs');

// sync sources status from the evaluator store, not file presence: seed one
// recorded complete attempt for unitId naming the on-disk artifact.
function seedComplete(manifestAbs: string, unitId: string, artifactAbs: string): void {
  const handoffFile = manifestAbs + '.seed-' + unitId + '.json';
  fs.writeFileSync(handoffFile, JSON.stringify({
    '$schema': 'handoff-v1',
    id: 'seed-' + unitId,
    mode: 'blueprint',
    skill: SKILL,
    inputs: { manifest_path: manifestAbs },
    outputs: { log_path: manifestAbs + '.seed-' + unitId + '.md' },
    work: { batchId: 'b1', items: [{ unit_id: unitId, path: artifactAbs }] },
  }, null, 2) + '\n');
  const logFile = manifestAbs + '.seed-' + unitId + '.md';
  fs.writeFileSync(logFile, [
    '---',
    'skill: ' + SKILL,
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
const logDir = '.spec/testing/logs/test-batch-skill';
const invalidLogDir = '.temp/batch-scripts-test/logs';
const gateFixture = rel(path.join(fixtureRoot, 'gate-handoff.json'));

function emittedIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
}

function expectLaneValid(logPath: string): void {
  const normalized = normalizePath(logPath);
  expect(normalized !== null, `normalizePath null for ${logPath}`).toBe(true);
  const ws = activeWorkspace();
  expect(specPathFamily(normalized as string, ws) === 'logs', `family not logs for ${logPath}`).toBe(true);
  expect(decideSpecPath(normalized as string, ws, LOG_CATEGORIES).allowed, `lane blocked for ${logPath}`).toBe(true);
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

test('create emits one VALID handoff per non-empty batch', () => {
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments.yaml')),
    rel(handoffDir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code === 0, `batch script exited ${r.code}: ${r.stderr}`).toBe(true);
  const files = emittedHandoffs();
  expect(files.length === 2, `expected 2 handoffs, got ${files.join(', ')}`).toBe(true);
  expect(files[0] === 'testpfx-r1-b1.json' && files[1] === 'testpfx-r1-b2.json', `unexpected names: ${files.join(', ')}`).toBe(true);
  for (const f of files) {
    const v = validateHandoff(path.join(handoffDir, f));
    expect(v.code === 0 && v.stdout.trim() === 'VALID', `${f} not VALID: ${v.stdout} ${v.stderr}`).toBe(true);
  }
});

test('create normalizes a parent blueprint path to the qualified handoff name', () => {
  const dir = path.join(fixtureRoot, 'handoffs-path-blueprint');
  writeFixture('parent-path-blueprint.json', JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
    blueprint: '.claude/workspaces/website/blueprints/local-business-website.md', phase: PHASE,
    inputs: {}, outputs: { log_path: '/.temp/batch-scripts-test/parent.md' },
  }, null, 2) + '\n');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-path-blueprint.yaml')),
    rel(path.join(fixtureRoot, 'assignments.yaml')),
    rel(dir),
    'pathpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, rel(path.join(fixtureRoot, 'parent-path-blueprint.json')), SKILL]);
  expect(r.code === 0, `batch script exited ${r.code}: ${r.stderr}`).toBe(true);
  const b1 = JSON.parse(fs.readFileSync(path.join(dir, 'pathpfx-r1-b1.json'), 'utf8'));
  expect(b1.blueprint === 'website/local-business-website', `blueprint normalized: ${JSON.stringify(b1.blueprint)}`).toBe(true);
});

test('create fails on an unknown batch worker naming the skill', () => {
  const dir = path.join(fixtureRoot, 'handoffs-unknown-worker');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments.yaml')),
    rel(dir),
    'unkpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, 'ghost-worker']);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('unknown-batch-worker:ghost-worker'), 'stderr names the worker error: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('create fails when the worker pin matches no pool group', () => {
  // The private admin-satellite-help copy carries NO_GROUP_PIN: no group declares that pin.
  const dir = path.join(fixtureRoot, 'handoffs-no-group-pin');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments.yaml')),
    rel(dir),
    'nogrpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, 'admin-satellite-help']);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('worker-pin-matches-no-group:' + NO_GROUP_PIN.model + '/' + NO_GROUP_PIN.effort), 'stderr names pin and error: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('repair fails on an unknown batch worker naming the skill', () => {
  const dir = path.join(fixtureRoot, 'handoffs-repair-unknown');
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs.yaml')),
    rel(dir),
    'reppfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, 'ghost-worker', gateFixture]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('unknown-batch-worker:ghost-worker'), 'stderr names the worker error: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('create fails loudly when assignments lack a batches array', () => {
  writeFixture('assignments-no-batches.yaml', `config:\n  units_per_agent_per_round: 2\n`);
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-no-batches.yaml')),
    rel(handoffDir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}: ${r.stdout}`).toBe(true);
  expect(r.stderr.length > 0, 'expected a stderr message on missing batches').toBe(true);
});

test('create fails on a batch unit_id with no manifest match', () => {
  writeFixture('assignments-dangling.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [u2, ghost]\n');
  const danglingDir = path.join(fixtureRoot, 'handoffs-dangling');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-dangling.yaml')),
    rel(danglingDir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}: ${r.stdout}`).toBe(true);
  expect(r.stderr.includes('ghost'), `stderr must name the unmatched key: ${r.stderr}`).toBe(true);
  const emitted = fs.existsSync(danglingDir) ? fs.readdirSync(danglingDir).filter((f) => f.endsWith('.json')) : [];
  expect(emitted.length === 0, `no handoff may be emitted, got: ${emitted.join(', ')}`).toBe(true);
});

test('create fails fatally on manifest units assigned to no batch', () => {
  writeFixture('assignments-partial.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [u1, u2]\n');
  const partialDir = path.join(fixtureRoot, 'handoffs-partial');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-partial.yaml')),
    rel(partialDir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code === 1, `unassigned units are fatal, exited ${r.code}: ${r.stdout} ${r.stderr}`).toBe(true);
  expect(r.stderr.includes('u3') && r.stderr.includes('u4'), `stderr must name unassigned units: ${r.stderr}`).toBe(true);
  expect(emittedIn(partialDir).length === 0, 'no handoff may exist, got: ' + emittedIn(partialDir).join(', ')).toBe(true);
});

test('batch handoff units carry pass-through keys, output_path, and include file-present units', () => {
  const b1 = JSON.parse(fs.readFileSync(path.join(handoffDir, 'testpfx-r1-b1.json'), 'utf8'));
  expect(b1.inputs.batch_id === 1, `batch_id: ${JSON.stringify(b1.inputs.batch_id)}`).toBe(true);
  expect(b1.work.batchId === 'b1', `work.batchId: ${JSON.stringify(b1.work.batchId)}`).toBe(true);
  expect(b1.work.parallel_max === 5, `parallel_max: ${JSON.stringify(b1.work.parallel_max)}`).toBe(true);
  const items = b1.work.items;
  // u1's output file exists on disk but no outcome records it complete:
  // file presence alone never excludes a unit, so batch 1 carries both.
  expect(Array.isArray(items) && items.length === 2, `batch 1 holds u1+u2 (file presence is not completion): ${JSON.stringify(items)}`).toBe(true);
  const u2 = items[1];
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
  expect(b1.outputs.log_path === `/.spec/testing/logs/test-batch-skill/${logBasename('testpfx-r1-b1')}`, `log_path: ${b1.outputs.log_path}`).toBe(true);
  expect(JSON.stringify(b1.verified_inputs) === JSON.stringify(['manifest_path', 'batch_assignments_path', 'output_path']), `verified_inputs: ${JSON.stringify(b1.verified_inputs)}`).toBe(true);
  expect(b1.mode === 'blueprint' && b1.blueprint === 'test-blueprint' && b1.phase === PHASE && b1.skill === SKILL, `envelope: ${JSON.stringify({ mode: b1.mode, blueprint: b1.blueprint, phase: b1.phase, skill: b1.skill })}`).toBe(true);

  expect('subject_identity' in b1, 'subject_identity key must be absent when the manifest lacks it').toBe(false);
});

test('emitted handoff log basename equals the shared logBasename output and its date is UTC', () => {
  const b1 = JSON.parse(fs.readFileSync(path.join(handoffDir, 'testpfx-r1-b1.json'), 'utf8'));
  const log = b1.outputs.log_path as string;
  const basename = log.slice(log.lastIndexOf('/') + 1);
  expect(basename, 'emitted basename is logBasename of the handoff id').toBe(logBasename('testpfx-r1-b1'));
  expect(log.startsWith('/.spec/testing/logs/test-batch-skill/'), 'log stays in the lane dir').toBe(true);

  const previousTz = process.env.TZ;
  try {
    const hour = new Date().getUTCHours();
    // Pick a zone whose local date differs from the UTC date right now:
    // Auckland (+13) leads UTC from hour 11 on, Pago_Pago (-11) lags it before.
    process.env.TZ = hour >= 11 ? 'Pacific/Auckland' : 'Pacific/Pago_Pago';
    const localDate = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const utcDate = new Date().toISOString().slice(0, 10);
    expect(localDate !== utcDate, `chosen zone must diverge (hour ${hour})`).toBe(true);
    expect(logBasename('testpfx-r1-b1').startsWith(utcDate), 'basename date is the UTC date').toBe(true);
  } finally {
    if (previousTz === undefined) delete process.env.TZ; else process.env.TZ = previousTz;
  }
});

test('objective with newline and quote survives intact', () => {
  const b1 = JSON.parse(fs.readFileSync(path.join(handoffDir, 'testpfx-r1-b1.json'), 'utf8'));
  expect(b1.objective === OBJECTIVE, `objective mismatch: ${JSON.stringify(b1.objective)}`).toBe(true);
});

test('every doc log-path example the write lane would touch is spec-path allowed', () => {
  const docFiles = [
    '.claude/workflow/orchestrator/batching.md',
    '.claude/workflow/orchestrator/halt.md',
    '.claude/workflow/orchestrator/handoff-schema.md',
    '.claude/workflow/orchestrator/input-resolution.md',
    '.claude/workflow/orchestrator/invoke-contract.md',
    '.claude/workflow/orchestrator/handoff-drafting.md',
    '.claude/workflow/orchestrator/mini-blueprint-plan.md',
    '.claude/workflow/orchestrator/parallel.md',
    '.claude/skills/_template/SKILL.md',
    '.claude/skills/_shared/common-boilerplate.md',
    '.claude/skills/_shared/subroutines/logging/execution-log.md',
    '.claude/skills/admin-mini-blueprint/SKILL.md'
  ];
  const seen = fs.readdirSync(path.join(repoRoot, '.claude', 'skills'))
    .filter((dir) => /^[a-z]+-[a-z0-9-]+$/.test(dir))
    .map((dir) => `.claude/skills/${dir}/SKILL.md`)
    .filter((rel) => fs.existsSync(path.join(repoRoot, rel)));
  const files = [...new Set([...docFiles, ...seen])];
  const failures: string[] = [];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    // The tail class keeps `]` so a placeholder-bearing token like
    // `logs/[category]/[skill-name]/[date]-[name].md` is examined whole
    // instead of truncating at the first bracket and silently skipping.
    const matches = text.match(/\.spec\/[A-Za-z0-9_\[\]\-/\.\{}<>-]*logs[^\s`'")]*/g) ?? [];
    for (const raw of matches) {
      const candidate = raw.replace(/[.,;:]+$/, '');
      if (!candidate.endsWith('.md')) continue;
      const resolved = candidate.replace(/workspaces\/\[workspace\]/g, 'workspaces/website');
      const verdict = decideSpecPath(resolved, 'website', LOG_CATEGORIES);
      if (!verdict.allowed) {
        failures.push(`${rel}: ${candidate} -> ${verdict.message.split('\n')[0]}`);
      }
    }
  }
  expect(failures, `doc log-path examples the judge refuses:\n${failures.join('\n')}`).toEqual([]);
});

test('repair emits repair units with extra keys passed through', () => {
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs.yaml')),
    rel(handoffDir),
    'reppfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL, gateFixture]);
  expect(r.code === 0, `repair script exited ${r.code}: ${r.stderr}`).toBe(true);
  const file = path.join(handoffDir, 'reppfx-r2-b1.json');
  expect(fs.existsSync(file), `expected reppfx-r2-b1.json, dir holds: ${emittedHandoffs().join(', ')}`).toBe(true);
  const v = validateHandoff(file);
  expect(v.code === 0 && v.stdout.trim() === 'VALID', `repair handoff not VALID: ${v.stdout} ${v.stderr}`).toBe(true);
  const h = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(h.work.parallel_max === 5, `opus-group repair parallel_max: ${JSON.stringify(h.work.parallel_max)}`).toBe(true);
  const items = h.work.items as Record<string, unknown>[];
  expect(items.length === 2, `expected 2 units in one batch: ${JSON.stringify(items)}`).toBe(true);
  const repairUnit = items.find((u) => u.unit_id === 'u2');
  expect(repairUnit !== undefined, 'missing repair unit u2').toBe(true);
  const repair = repairUnit!.repair as Record<string, unknown>;
  expect(repair && repair.kind === 'violations' && Array.isArray(repair.items) && repair.items.length === 1, `repair shape: ${JSON.stringify(repairUnit)}`).toBe(true);
  expect(repairUnit!.spec_path === '/.temp/batch-scripts-test/specs/u2.md', `spec_path rides into work.items: ${JSON.stringify(repairUnit)}`).toBe(true);
  const fullUnit = items.find((u) => u.unit_id === 'u5');
  expect(fullUnit !== undefined, 'missing kind-carrying unit u5').toBe(true);
  expect(fullUnit!.unit_type === 'legal-page' && fullUnit!.route === '/terms/', `extra keys pass through: ${JSON.stringify(fullUnit)}`).toBe(true);
  expect(fullUnit!.status === undefined, `status must be stripped: ${JSON.stringify(fullUnit)}`).toBe(true);
  const fullRepair = fullUnit!.repair as Record<string, unknown> | undefined;
  expect(fullRepair !== undefined && fullRepair.kind === 'violations' && Array.isArray(fullRepair.items), `u5 must carry repair: ${JSON.stringify(fullUnit)}`).toBe(true);
  const batchesFile = path.join(fixtureRoot, 'gate-test-1/repairs.yaml.batches.yaml');
  expect(fs.existsSync(batchesFile), 'sibling .batches.yaml not written').toBe(true);
  const batchesContent = fs.readFileSync(batchesFile, 'utf8');
  expect(/batch_id:\s*1/.test(batchesContent), `batches file missing batch_id line: ${batchesContent}`).toBe(true);
  expect(h.inputs.batch_assignments_path === '/.temp/batch-scripts-test/gate-test-1/repairs.yaml.batches.yaml', `batch_assignments_path: ${h.inputs.batch_assignments_path}`).toBe(true);
  // The emitted manifest_path names the frozen per-call copy in the bound
  // receipt dir, not the live source: an overwrite of repairs.yaml can
  // never move the record off this call's validated envelope.
  expect(path.basename(h.inputs.manifest_path).startsWith('gate-test-1.'), `manifest_path: ${h.inputs.manifest_path}`).toBe(true);
  const { parseRepairsEnvelope } = require('../../skills/_shared/scripts/repairs-envelope');
  const { resolveRepoPathField, resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths/index');
  resetRepoRootCache();
  setRepoRootOverride(scratch.root);
  let frozenEnvelope: { envelope: { gate_handoff_id: string; repairs: { unit_id: string }[] } };
  try {
    frozenEnvelope = parseRepairsEnvelope(resolveRepoPathField(h.inputs.manifest_path));
  } finally {
    resetRepoRootCache();
  }
  expect(frozenEnvelope.envelope.gate_handoff_id).toBe('gate-test-1');
  expect(frozenEnvelope.envelope.repairs.map((r: { unit_id: string }) => r.unit_id).sort()).toEqual(['u2', 'u5']);
  expect('subject_identity' in h, 'subject_identity key must be absent when the envelope lacks it').toBe(false);
});

test('subject_identity rides manifest (create) and repairs envelope (repair) into emitted handoffs', () => {
  const createDir = path.join(fixtureRoot, 'handoffs-subject-create');
  const rc = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-subject.yaml')),
    rel(path.join(fixtureRoot, 'assignments.yaml')),
    rel(createDir),
    'subpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(rc.code === 0, `create exited ${rc.code}: ${rc.stderr}`).toBe(true);
  const c = JSON.parse(fs.readFileSync(path.join(createDir, 'subpfx-r1-b1.json'), 'utf8'));
  const createExpected = [{ name: 'astro', resolution: 'installed', version: '4.16.0', links: ['https://docs.astro.build'], unavailable: [] }];
  expect(JSON.stringify(c.subject_identity) === JSON.stringify(createExpected), `create subject_identity: ${JSON.stringify(c.subject_identity)}`).toBe(true);
  const vc = validateHandoff(path.join(createDir, 'subpfx-r1-b1.json'));
  expect(vc.code === 0 && vc.stdout.trim() === 'VALID', `subject handoff not VALID: ${vc.stdout} ${vc.stderr}`).toBe(true);

  const repairDir = path.join(fixtureRoot, 'handoffs-subject-repair');
  const rr = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs-subject.yaml')),
    rel(repairDir),
    'subrep', '3',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL, gateFixture]);
  expect(rr.code === 0, `repair exited ${rr.code}: ${rr.stderr}`).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(repairDir, 'subrep-r3-b1.json'), 'utf8'));
  const repairExpected = [{ name: 'astro', resolution: 'planned', api_revision: '2024-11', links: ['https://docs.astro.build'], unavailable: ['changelog'] }];
  expect(JSON.stringify(h.subject_identity) === JSON.stringify(repairExpected), `repair subject_identity: ${JSON.stringify(h.subject_identity)}`).toBe(true);
});

test('uppercase/underscore id-prefix produces a lane-valid dated basename (batch)', () => {
  writeFixture('assignments-norm.yaml', `batches:
- batch_id: 1
  unit_ids: [u1, u2, u3, u4]
`);
  const dir = path.join(fixtureRoot, 'handoffs-norm-batch');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-norm.yaml')),
    rel(dir),
    'TEST_PFX', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code === 0, 'batch norm exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1 && files[0] === 'TEST_PFX-r1-b1.json', 'names: ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  expect(h.id === 'TEST_PFX-r1-b1', 'id unchanged: ' + h.id).toBe(true);
  expect(h.outputs.log_path === '/.spec/testing/logs/test-batch-skill/' + logBasename('TEST_PFX-r1-b1'), 'log_path: ' + h.outputs.log_path).toBe(true);
  expectLaneValid(h.outputs.log_path);
  const v = validateHandoff(path.join(dir, files[0]));
  expect(v.code === 0 && v.stdout.trim() === 'VALID', 'not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
});

test('uppercase/underscore id-prefix produces a lane-valid dated basename (repair)', () => {
  const dir = path.join(fixtureRoot, 'handoffs-norm-repair');
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs.yaml')),
    rel(dir),
    'REP_PFX', '3',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL, gateFixture]);
  expect(r.code === 0, 'repair norm exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1 && files[0] === 'REP_PFX-r3-b1.json', 'names: ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  expect(h.outputs.log_path === '/.spec/testing/logs/test-batch-skill/' + logBasename('REP_PFX-r3-b1'), 'log_path: ' + h.outputs.log_path).toBe(true);
  expectLaneValid(h.outputs.log_path);
  const v = validateHandoff(path.join(dir, files[0]));
  expect(v.code === 0 && v.stdout.trim() === 'VALID', 'not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
});

test('invalid log dir exits 1 before any handoff file exists (batch)', () => {
  const dir = path.join(fixtureRoot, 'handoffs-invalid-batch');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments.yaml')),
    rel(dir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    invalidLogDir, PARENT, SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('.temp/batch-scripts-test/logs'), 'stderr must name offender: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('invalid log dir exits 1 before any handoff file exists (repair)', () => {
  writeFixture('gate-test-1/repairs-invalid-log.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 2
gate_handoff_id: gate-test-1
repairs:
- unit_id: u2
  path: services.md
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const sidecar = path.join(fixtureRoot, 'gate-test-1/repairs-invalid-log.yaml.batches.yaml');
  fs.rmSync(sidecar, { force: true });
  const dir = path.join(fixtureRoot, 'handoffs-invalid-repair');
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs-invalid-log.yaml')),
    rel(dir),
    'reppfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    invalidLogDir, PARENT, SKILL, gateFixture]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('.temp/batch-scripts-test/logs'), 'stderr must name offender: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(sidecar) === false, 'batches.yaml must not be written on failure').toBe(true);
});

test('colliding normalized ids exit 1 naming both', () => {
  writeFixture('assignments-collide.yaml', `batches:
- batch_id: ["a b"]
  unit_ids: [u1, u2]
- batch_id: ["a", "b"]
  unit_ids: [u3, u4]
`);
  const dir = path.join(fixtureRoot, 'handoffs-collide');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-collide.yaml')),
    rel(dir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('testpfx-r1-b["a b"]'), 'stderr must name first id: ' + r.stderr).toBe(true);
  expect(r.stderr.includes('testpfx-r1-b["a","b"]'), 'stderr must name second id: ' + r.stderr).toBe(true);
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
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-dup.yaml')),
    rel(dir),
    'testpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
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
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest.yaml')),
    rel(path.join(fixtureRoot, 'assignments-atomic.yaml')),
    rel(dir),
    'atomicpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'earlier handoffs must not persist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(path.join(dir, 'atomicpfx-r1-b1.json')) === false, 'first batch file must not exist').toBe(true);
});

test('repair entries require unit_id and last-batch failure leaves nothing', () => {
  writeFixture('gate-test-1/repairs-missing-unit.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 1
gate_handoff_id: gate-test-1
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
  const batchesSidecar = path.join(fixtureRoot, 'gate-test-1/repairs-missing-unit.yaml.batches.yaml');
  fs.rmSync(batchesSidecar, { force: true });
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs-missing-unit.yaml')),
    rel(dir),
    'reppfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL, gateFixture]);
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
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-review.yaml')),
    rel(path.join(fixtureRoot, 'assignments-review.yaml')),
    rel(dir),
    'reviewpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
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

test('sync rejects a wrong arg count', () => {
  const r = run(['bun', batchLane, 'sync', rel(path.join(fixtureRoot, 'manifest-sync.yaml')), 'extra-arg']);
  expect(r.code !== 0, 'expected non-zero exit for extra arg').toBe(true);
});

test('sync marks units from the outcome store and never emits in_progress', () => {
  const manifestRel = rel(path.join(fixtureRoot, 'manifest-sync.yaml'));
  const r = run(['bun', batchLane, 'sync', manifestRel]);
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
  // No outcome records exist: every unit is pending, including u1 whose
  // output file exists — file presence alone never makes a unit complete.
  expect(statusByUnit.get('u1') === 'pending', `u1 (file exists, no record) should be pending: ${statusByUnit.get('u1')}`).toBe(true);
  expect(statusByUnit.get('u2') === 'pending', `u2 should be pending: ${statusByUnit.get('u2')}`).toBe(true);
  expect(statusByUnit.get('u3') === 'pending', `u3 (stale status complete) rewrites to pending: ${statusByUnit.get('u3')}`).toBe(true);
  expect(statusByUnit.get('u4') === 'pending', `u4 should be pending: ${statusByUnit.get('u4')}`).toBe(true);
  expect(/updated: '?\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z'?/.test(synced), `updated not rewritten: ${synced.split('\n').find((l) => l.startsWith('updated:'))}`).toBe(true);
  expect(r.stdout === '4 pending\n', `summary must count all pending: ${JSON.stringify(r.stdout)}`).toBe(true);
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
  source_paths: []
  status: pending
- unit_id: s2
  unit_type: legal-page
  path: s2-out.md
  spec_path: /.temp/batch-scripts-test/specs/s2.md
  source_paths: []
  status: pending
`);
  writeFixture('assignments-spec-pass.yaml', `batches:
- batch_id: 1
  unit_ids: [s1, s2]
`);
  const dir = path.join(fixtureRoot, 'handoffs-spec-pass');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-spec-pass.yaml')),
    rel(path.join(fixtureRoot, 'assignments-spec-pass.yaml')),
    rel(dir),
    'specpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, WRITE_SKILL]);
  expect(r.code === 0, 'spec-pass exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1, 'expected 1 handoff, got ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  expect(h.work.parallel_max === 5, 'sonnet-group create parallel_max: ' + JSON.stringify(h.work.parallel_max)).toBe(true);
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
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-spec-missing.yaml')),
    rel(path.join(fixtureRoot, 'assignments-spec-missing.yaml')),
    rel(dir),
    'misspecpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, WRITE_SKILL]);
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
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-spec-absent.yaml')),
    rel(path.join(fixtureRoot, 'assignments-spec-absent.yaml')),
    rel(dir),
    'absspecpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, WRITE_SKILL]);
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
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-review-fail.yaml')),
    rel(path.join(fixtureRoot, 'assignments-review-fail.yaml')),
    rel(dir),
    'revfailpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, WRITE_SKILL]);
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
  source_paths: []
`);
  writeFixture('assignments-review-pass.yaml', `batches:
- batch_id: 1
  unit_ids: [rpass]
`);
  const dir = path.join(fixtureRoot, 'handoffs-review-pass');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-review-pass.yaml')),
    rel(path.join(fixtureRoot, 'assignments-review-pass.yaml')),
    rel(dir),
    'revpasspfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, WRITE_SKILL]);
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
  writeFixture('gate-test-1/repairs-missing-spec.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 2
gate_handoff_id: gate-test-1
repairs:
- unit_id: repfail1
  path: index.md
  unit_type: service-page
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const sidecar = path.join(fixtureRoot, 'gate-test-1/repairs-missing-spec.yaml.batches.yaml');
  fs.rmSync(sidecar, { force: true });
  const dir = path.join(fixtureRoot, 'handoffs-repair-missing-spec');
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs-missing-spec.yaml')),
    rel(dir),
    'repmisspec', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, WRITE_SKILL, gateFixture]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('repfail1') && r.stderr.includes('repair') && r.stderr.includes('spec_path'), 'stderr must name unit/mode/key: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(sidecar) === false, 'batches.yaml must not be written on failure').toBe(true);
});

test('repair entry missing path is rejected at the envelope boundary', () => {
  writeFixture('specs/repfail2.md', '# spec repfail2\n');
  writeFixture('gate-test-1/repairs-missing-path.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 2
gate_handoff_id: gate-test-1
repairs:
- unit_id: repfail2
  unit_type: service-page
  spec_path: /.temp/batch-scripts-test/specs/repfail2.md
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const sidecar = path.join(fixtureRoot, 'gate-test-1/repairs-missing-path.yaml.batches.yaml');
  fs.rmSync(sidecar, { force: true });
  const dir = path.join(fixtureRoot, 'handoffs-repair-missing-path');
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs-missing-path.yaml')),
    rel(dir),
    'repmispath', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, WRITE_SKILL, gateFixture]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('REPAIRS_ENVELOPE_INVALID:repairs[0].path'), 'stderr must name the field: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(sidecar) === false, 'batches.yaml must not be written on failure').toBe(true);
});

test('repair rejects a kind-less entry at the envelope boundary', () => {
  writeFixture('gate-test-1/repairs-kindless.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 2
gate_handoff_id: gate-test-1
repairs:
- unit_id: u9
  unit_type: legal-page
  path: kindless.md
`);
  const sidecar = path.join(fixtureRoot, 'gate-test-1/repairs-kindless.yaml.batches.yaml');
  fs.rmSync(sidecar, { force: true });
  const dir = path.join(fixtureRoot, 'handoffs-kindless');
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs-kindless.yaml')),
    rel(dir),
    'repkindless', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL, gateFixture]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('REPAIRS_ENVELOPE_INVALID:repairs[0].kind'), 'stderr must name repairs[0].kind: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  expect(fs.existsSync(sidecar) === false, 'batches.yaml must not be written on failure').toBe(true);
});

test('repair entry preserves spec_path and extra fields with repo-rooted path', () => {
  writeFixture('specs/rep1.md', '# spec rep1\n');
  writeFixture('gate-test-1/repairs-spec-pass.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 2
gate_handoff_id: gate-test-1
repairs:
- unit_id: rep1
  path: index.md
  unit_type: service-page
  spec_path: /.temp/batch-scripts-test/specs/rep1.md
  source_paths: []
  route: /services/
  title: Services Repair
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const dir = path.join(fixtureRoot, 'handoffs-repair-spec-pass');
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs-spec-pass.yaml')),
    rel(dir),
    'repspecpass', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, WRITE_SKILL, gateFixture]);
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
  expect(h.work.parallel_max === 5, 'sonnet-group repair parallel_max: ' + JSON.stringify(h.work.parallel_max)).toBe(true);
  const v = validateHandoffAs(WRITE_SKILL, path.join(dir, files[0]));
  expect(v.code === 0 && v.stdout.trim() === 'VALID', 'not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
});



test('create exits 1 naming the unit assigned to two batches', () => {
  writeFixture('manifest-multi.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: mu1
  unit_type: service-page
  path: mu1.md
- unit_id: mu2
  unit_type: service-page
  path: mu2.md
- unit_id: mu3
  unit_type: service-page
  path: mu3.md
`);
  writeFixture('assignments-multi.yaml', `batches:
- batch_id: 1
  unit_ids: [mu1, mu2]
- batch_id: 2
  unit_ids: [mu2, mu3]
`);
  const dir = path.join(fixtureRoot, 'handoffs-multi');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-multi.yaml')),
    rel(path.join(fixtureRoot, 'assignments-multi.yaml')),
    rel(dir),
    'multipfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code !== 0, 'expected non-zero exit, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('mu2'), 'stderr must name the duplicated unit: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('create exits 1 naming units when a batch exceeds units_per_batch', () => {
  writeFixture('manifest-cap.yaml', `blueprint: test-blueprint
output_dir: out
units_per_batch: 1
units:
- unit_id: c1
  unit_type: service-page
  path: c1.md
- unit_id: c2
  unit_type: service-page
  path: c2.md
- unit_id: c3
  unit_type: service-page
  path: c3.md
- unit_id: c4
  unit_type: service-page
  path: c4.md
`);
  writeFixture('assignments-cap.yaml', `batches:
- batch_id: 1
  unit_ids: [c1, c2]
- batch_id: 2
  unit_ids: [c3, c4]
`);
  const dir = path.join(fixtureRoot, 'handoffs-cap');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-cap.yaml')),
    rel(path.join(fixtureRoot, 'assignments-cap.yaml')),
    rel(dir),
    'cappfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code !== 0, 'expected non-zero exit, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('c1') && r.stderr.includes('c2'), 'stderr must name over-cap unit ids: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('create exits 1 naming units that share an output path', () => {
  writeFixture('manifest-collide-path.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: p1
  unit_type: service-page
  path: same.md
- unit_id: p2
  unit_type: service-page
  path: same.md
`);
  writeFixture('assignments-collide-path.yaml', `batches:
- batch_id: 1
  unit_ids: [p1]
- batch_id: 2
  unit_ids: [p2]
`);
  const dir = path.join(fixtureRoot, 'handoffs-collide-path');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-collide-path.yaml')),
    rel(path.join(fixtureRoot, 'assignments-collide-path.yaml')),
    rel(dir),
    'pathpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code !== 0, 'expected non-zero exit, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('p1') && r.stderr.includes('p2'), 'stderr must name colliding unit ids: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('create exits 1 naming units when a batch holds two group values', () => {
  writeFixture('manifest-group-mix.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: gm1
  unit_type: service-page
  path: gm1.md
  group: alpha
- unit_id: gm2
  unit_type: service-page
  path: gm2.md
  group: alpha
- unit_id: gm3
  unit_type: service-page
  path: gm3.md
  group: beta
- unit_id: gm4
  unit_type: service-page
  path: gm4.md
  group: beta
`);
  writeFixture('assignments-group-mix.yaml', `batches:
- batch_id: 1
  unit_ids: [gm1, gm3]
- batch_id: 2
  unit_ids: [gm2, gm4]
`);
  const dir = path.join(fixtureRoot, 'handoffs-group-mix');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-group-mix.yaml')),
    rel(path.join(fixtureRoot, 'assignments-group-mix.yaml')),
    rel(dir),
    'grouppfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code !== 0, 'expected non-zero exit, got ' + r.code + ': ' + r.stdout).toBe(true);
  expect(r.stderr.includes('gm1') && r.stderr.includes('gm3'), 'stderr must name the mixed-batch unit ids: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('create emits exact coverage for a valid grouped partition', () => {
  writeFixture('manifest-group-ok.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: gk1
  unit_type: service-page
  path: gk1.md
  group: alpha
- unit_id: gk2
  unit_type: service-page
  path: gk2.md
  group: alpha
- unit_id: gk3
  unit_type: service-page
  path: gk3.md
  group: beta
- unit_id: gk4
  unit_type: service-page
  path: gk4.md
  group: beta
`);
  writeFixture('assignments-group-ok.yaml', `batches:
- batch_id: 1
  unit_ids: [gk1, gk2]
- batch_id: 2
  unit_ids: [gk3, gk4]
`);
  const dir = path.join(fixtureRoot, 'handoffs-group-ok');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-group-ok.yaml')),
    rel(path.join(fixtureRoot, 'assignments-group-ok.yaml')),
    rel(dir),
    'grppfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code === 0, 'grouped create exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 2, 'expected 2 handoffs, got ' + files.join(', ')).toBe(true);
  const h1 = JSON.parse(fs.readFileSync(path.join(dir, 'grppfx-r1-b1.json'), 'utf8'));
  const h2 = JSON.parse(fs.readFileSync(path.join(dir, 'grppfx-r1-b2.json'), 'utf8'));
  const ids1 = (h1.work.items as Record<string, unknown>[]).map((u) => u.unit_id).sort();
  const ids2 = (h2.work.items as Record<string, unknown>[]).map((u) => u.unit_id).sort();
  expect(ids1.join(',') === 'gk1,gk2', 'batch 1 coverage: ' + JSON.stringify(ids1)).toBe(true);
  expect(ids2.join(',') === 'gk3,gk4', 'batch 2 coverage: ' + JSON.stringify(ids2)).toBe(true);
  for (const u of h1.work.items as Record<string, unknown>[]) {
    expect(u.group === 'alpha', 'group must pass through: ' + JSON.stringify(u)).toBe(true);
  }
  for (const u of h2.work.items as Record<string, unknown>[]) {
    expect(u.group === 'beta', 'group must pass through: ' + JSON.stringify(u)).toBe(true);
  }
});

test('create trusts the supplied partition and never recomputes it', () => {
  writeFixture('manifest-norecompute.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: w1
  unit_type: service-page
  path: w1.md
- unit_id: w2
  unit_type: service-page
  path: w2.md
- unit_id: w3
  unit_type: service-page
  path: w3.md
- unit_id: w4
  unit_type: service-page
  path: w4.md
`);
  writeFixture('assignments-norecompute.yaml', `batches:
- batch_id: 1
  unit_ids: [w2, w4]
- batch_id: 2
  unit_ids: [w1]
- batch_id: 3
  unit_ids: [w3]
`);
  const dir = path.join(fixtureRoot, 'handoffs-norecompute');
  const r = run(['bun', batchLane, 'create',
    rel(path.join(fixtureRoot, 'manifest-norecompute.yaml')),
    rel(path.join(fixtureRoot, 'assignments-norecompute.yaml')),
    rel(dir),
    'nrpfx', '1',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL]);
  expect(r.code === 0, 'non-obvious partition exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 3, 'expected 3 handoffs, got ' + files.join(', ')).toBe(true);
  const expected: Record<string, string[]> = {
    'nrpfx-r1-b1.json': ['w2', 'w4'],
    'nrpfx-r1-b2.json': ['w1'],
    'nrpfx-r1-b3.json': ['w3'],
  };
  for (const f of files) {
    const h = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const ids = (h.work.items as Record<string, unknown>[]).map((u) => u.unit_id).sort();
    expect(JSON.stringify(ids) === JSON.stringify(expected[f]), f + ' membership must match the supplied batch, got ' + JSON.stringify(ids)).toBe(true);
    expect(h.inputs.batch_assignments_path === '/.temp/batch-scripts-test/assignments-norecompute.yaml', f + ' must reference the supplied assignments file: ' + h.inputs.batch_assignments_path).toBe(true);
  }
});

test('repair chunks entries in file order within each group and never mixes groups', () => {
  writeFixture('gate-test-1/repairs-grouped.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 2
gate_handoff_id: gate-test-1
repairs:
- unit_id: rg1
  unit_type: service-page
  path: rg1.md
  group: beta
  kind: violations
  items:
  - rule: no-fluff
- unit_id: rg2
  unit_type: service-page
  path: rg2.md
  group: alpha
  kind: violations
  items:
  - rule: no-fluff
- unit_id: rg3
  unit_type: service-page
  path: rg3.md
  group: beta
  kind: violations
  items:
  - rule: no-fluff
- unit_id: rg4
  unit_type: service-page
  path: rg4.md
  group: beta
  kind: violations
  items:
  - rule: no-fluff
- unit_id: rg5
  unit_type: service-page
  path: rg5.md
  kind: violations
  items:
  - rule: no-fluff
`);
  const sidecar = path.join(fixtureRoot, 'gate-test-1/repairs-grouped.yaml.batches.yaml');
  fs.rmSync(sidecar, { force: true });
  const dir = path.join(fixtureRoot, 'handoffs-repairs-grouped');
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs-grouped.yaml')),
    rel(dir),
    'repgroup', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL, gateFixture]);
  expect(r.code === 0, 'grouped repair exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 4, 'expected 4 handoffs, got ' + files.join(', ')).toBe(true);
  const itemsOf = (f: string): Record<string, unknown>[] =>
    (JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).work.items) as Record<string, unknown>[];
  const ids1 = itemsOf('repgroup-r2-b1.json').map((u) => u.unit_id);
  const ids2 = itemsOf('repgroup-r2-b2.json').map((u) => u.unit_id);
  const ids3 = itemsOf('repgroup-r2-b3.json').map((u) => u.unit_id);
  const ids4 = itemsOf('repgroup-r2-b4.json').map((u) => u.unit_id);
  expect(ids1.join(',') === 'rg1,rg3', 'beta chunk 1 keeps file order: ' + JSON.stringify(ids1)).toBe(true);
  expect(ids2.join(',') === 'rg4', 'beta chunk 2 holds the remainder: ' + JSON.stringify(ids2)).toBe(true);
  expect(ids3.join(',') === 'rg2', 'alpha batch holds only rg2: ' + JSON.stringify(ids3)).toBe(true);
  expect(ids4.join(',') === 'rg5', 'implicit group holds the ungrouped unit: ' + JSON.stringify(ids4)).toBe(true);
  for (const f of files) {
    const groups = new Set(itemsOf(f).map((u) => (u.group === undefined ? '<none>' : u.group)));
    expect(groups.size === 1, f + ' mixes groups: ' + JSON.stringify([...groups])).toBe(true);
  }
  expect(fs.existsSync(sidecar), 'sibling .batches.yaml not written').toBe(true);
  const sidecarLines = fs.readFileSync(sidecar, 'utf8').split('\n').filter((l) => l.includes('batch_id'));
  expect(sidecarLines.length === 4, 'sidecar must list 4 batches: ' + fs.readFileSync(sidecar, 'utf8')).toBe(true);
});

test('repair still emits a unit whose output file exists on disk', () => {
  writeFixture('out/repair-exists.md', '# already there\n');
  writeFixture('gate-test-1/repairs-disk-exists.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-test/out
units_per_batch: 2
gate_handoff_id: gate-test-1
repairs:
- unit_id: de1
  unit_type: service-page
  path: repair-exists.md
  kind: violations
  items:
  - rule: no-fluff
`);
  const dir = path.join(fixtureRoot, 'handoffs-repair-exists');
  const r = run(['bun', batchLane, 'repair',
    rel(path.join(fixtureRoot, 'gate-test-1/repairs-disk-exists.yaml')),
    rel(dir),
    'repexist', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    logDir, PARENT, SKILL, gateFixture]);
  expect(r.code === 0, 'repair over existing file exited ' + r.code + ': ' + r.stderr).toBe(true);
  const files = emittedIn(dir);
  expect(files.length === 1, 'expected 1 handoff, got ' + files.join(', ')).toBe(true);
  const h = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  const ids = (h.work.items as Record<string, unknown>[]).map((u) => u.unit_id);
  expect(ids.length === 1 && ids[0] === 'de1', 'unit with existing output must still be emitted: ' + JSON.stringify(ids)).toBe(true);
});

test('sync rewrites only status and updated lines', () => {
  writeFixture('out/sl1.md', '# s1\n');
  writeFixture('manifest-sync-lines.yaml', `blueprint: test-blueprint
output_dir: out
updated: '2000-01-01T00:00:00Z'
units:
- unit_id: sl1
  unit_type: service-page
  path: sl1.md
  status: in_progress
  title: Keep Me
- unit_id: sl2
  unit_type: service-page
  path: sl2.md
  status: pending
  title: Keep Me Too
`);
  const manifestAbs = path.join(fixtureRoot, 'manifest-sync-lines.yaml');
  const before = fs.readFileSync(manifestAbs, 'utf8');
  seedComplete(manifestAbs, 'sl1', path.join(fixtureRoot, 'out/sl1.md'));
  const r = run(['bun', batchLane, 'sync', rel(manifestAbs)]);
  expect(r.code === 0, 'sync exited ' + r.code + ': ' + r.stderr).toBe(true);
  const after = fs.readFileSync(manifestAbs, 'utf8');
  expect(!/in_progress/.test(after), 'in_progress must not survive sync: ' + after).toBe(true);
  const keep = (s: string): string[] => s.split('\n').filter((l) => !/^updated:/.test(l) && !/^  status:/.test(l));
  expect(JSON.stringify(keep(after)) === JSON.stringify(keep(before)), 'sync must rewrite only status and updated lines\nBEFORE:\n' + before + 'AFTER:\n' + after).toBe(true);
  expect(/^  status: complete$/m.test(after), 'sl1 (recorded complete) should be complete: ' + after).toBe(true);
  expect((after.match(/^  status: pending$/gm) ?? []).length === 1, 'sl2 (no record) should be pending: ' + after).toBe(true);
  expect(/updated: '?\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z'?/.test(after), 'updated not rewritten: ' + after).toBe(true);
});

test('sync binds status to the enclosing - unit_id: item, not parsed order', () => {
  writeFixture('out/c.md', '# c\n');
  writeFixture('manifest-sync-reordered.yaml', `blueprint: test-blueprint
output_dir: out
updated: '2000-01-01T00:00:00Z'
units:
- path: a.md
  unit_id: a
  status: pending
- unit_id: c
  path: c.md
  status: pending
- unit_id: d
  path: c.md   # output_relpath from unit spec
  status: pending
`);
  const manifestAbs = path.join(fixtureRoot, 'manifest-sync-reordered.yaml');
  const cArtifact = path.join(fixtureRoot, 'out/c.md');
  seedComplete(manifestAbs, 'c', cArtifact);
  seedComplete(manifestAbs, 'd', cArtifact);
  const r = run(['bun', batchLane, 'sync', rel(manifestAbs)]);
  expect(r.code === 0, 'sync exited ' + r.code + ': ' + r.stderr).toBe(true);
  const synced = fs.readFileSync(manifestAbs, 'utf8');
  expect(synced.includes('  unit_id: a\n  status: pending'), 'a block status must stay pending (no record): ' + synced).toBe(true);
  expect(synced.includes('  path: c.md\n  status: complete'), 'c (recorded complete) must be complete: ' + synced).toBe(true);
  expect(synced.includes('  path: c.md   # output_relpath from unit spec\n  status: complete'), 'd (comment-bearing path, recorded complete) must be complete: ' + synced).toBe(true);
  expect(r.stdout.includes('2 complete') && r.stdout.includes('1 pending'), 'expected complete/pending counts, got: ' + JSON.stringify(r.stdout)).toBe(true);
});

// Spaced consumer root: create, rewrite and repair each print one bare
// absolute handoff path per stdout line; repair keeps OPERATOR_DISPOSITION.
// The real write-batch skill is reached through the scratch .claude symlink.
test('spaced root: batch-lane stdout is one bare absolute handoff path per line', () => {
  const spaced = createScratchRepo('batch scripts spaced-');
  try {
    const sroot = spaced.root;
    const sfix = path.join(sroot, '.temp/batch-scripts-spaced');
    const srel = (p: string): string => path.relative(sroot, p);
    const srun = (cmd: string[]): RunResult => {
      const proc = Bun.spawnSync(cmd, { cwd: sroot, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CLAUDE_PROJECT_DIR: sroot } });
      return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
    };
    const sWrite = (r: string, content: string): void => {
      const file = path.join(sfix, r);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    };
    sWrite('objective.txt', 'Produce every unit the handoff carries.\n');
    sWrite('parent-blueprint.json', JSON.stringify({
      '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
      blueprint: 'test-blueprint', phase: 'fixture-phase',
      inputs: {}, outputs: { log_path: '/.temp/batch-scripts-spaced/parent.md' },
    }, null, 2) + '\n');
    const unit = (id: string): string => [
      '- unit_id: ' + id,
      '  unit_type: service-page',
      '  path: ' + id + '.md',
      '  spec_path: /.temp/batch-scripts-spaced/specs/' + id + '.yaml',
      '  source_paths: []',
      '  status: pending',
    ].join('\n');
    sWrite('manifest.yaml', 'blueprint: test-blueprint\noutput_dir: out\nunits:\n' + ['w1', 'w2', 'w3', 'w4'].map(unit).join('\n') + '\n');
    sWrite('assignments.yaml', 'config:\n  units_per_agent_per_round: 2\nbatches:\n- batch_id: 1\n  unit_ids: [w1, w2]\n- batch_id: 2\n  unit_ids: [w3, w4]\n');
    for (const id of ['w1', 'w2', 'w3', 'w4']) {
      sWrite('specs/' + id + '.yaml', 'unit_id: ' + id + '\n');
      sWrite('out/' + id + '.md', '# ' + id + '\n');
    }
    sWrite('gate-spaced/repairs.yaml', `blueprint: test-blueprint
output_dir: /.temp/batch-scripts-spaced/out
units_per_batch: 2
gate_handoff_id: gate-spaced
operator_dispositions:
- unit_id: w9
  judgment: deferred
repairs:
- unit_id: w1
  path: w1.md
  unit_type: service-page
  spec_path: /.temp/batch-scripts-spaced/specs/w1.yaml
  source_paths: []
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
    sWrite('gate-log.md', '---\nskill: test-batch-skill\nstatus: success\n---\n\n# gate run\n\n## Summary\n\nAll units checked.\n\nCoverage: complete\n');
    sWrite('gate-handoff.json', JSON.stringify({ id: 'gate-spaced', outputs: { log_path: '/.temp/batch-scripts-spaced/gate-log.md' } }, null, 2) + '\n');

    const laneScript = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');
    const handoffsDir = path.join(sfix, 'handoffs');
    const jsonLines = (stdout: string): string[] => stdout.split('\n').map((l) => l.trim()).filter((l) => l.endsWith('.json'));

    const created = srun(['bun', laneScript, 'create',
      srel(path.join(sfix, 'manifest.yaml')), srel(path.join(sfix, 'assignments.yaml')), srel(handoffsDir),
      'spc', '1', srel(path.join(sfix, 'objective.txt')), '.spec/testing/logs/write-batch', srel(path.join(sfix, 'parent-blueprint.json')), 'write-batch']);
    expect(created.code, 'create exited ' + created.code + ': ' + created.stderr).toBe(0);
    const createLines = jsonLines(created.stdout);
    expect(createLines.length, 'create must print one .json line per emitted handoff: ' + JSON.stringify(created.stdout)).toBe(2);
    for (const line of createLines) {
      expect(line.startsWith(sroot + '/'), 'absolute spaced path, got: ' + line).toBe(true);
      expect(fs.existsSync(line), 'printed path must exist: ' + line).toBe(true);
      expect(path.dirname(line), 'printed path names the handoff dir').toBe(handoffsDir);
    }

    const rewritten = srun(['bun', laneScript, 'rewrite',
      srel(path.join(sfix, 'manifest.yaml')), srel(path.join(sfix, 'assignments.yaml')), srel(path.join(sfix, 'handoffs-rewrite')),
      'spc', '2', srel(path.join(sfix, 'objective.txt')), '.spec/testing/logs/write-batch', srel(path.join(sfix, 'parent-blueprint.json')), 'write-batch',
      '--units', 'w3,w4']);
    expect(rewritten.code, 'rewrite exited ' + rewritten.code + ': ' + rewritten.stderr).toBe(0);
    const rewriteLines = jsonLines(rewritten.stdout);
    expect(rewriteLines.length, 'rewrite must print one .json line per emitted handoff: ' + JSON.stringify(rewritten.stdout)).toBe(1);
    expect(fs.existsSync(rewriteLines[0]), 'rewrite path must exist: ' + rewriteLines[0]).toBe(true);

    const repaired = srun(['bun', laneScript, 'repair',
      srel(path.join(sfix, 'gate-spaced', 'repairs.yaml')), srel(path.join(sfix, 'handoffs-repair')),
      'spcrep', '3', srel(path.join(sfix, 'objective.txt')), '.spec/testing/logs/write-batch', srel(path.join(sfix, 'parent-blueprint.json')), 'write-batch',
      srel(path.join(sfix, 'gate-handoff.json'))]);
    expect(repaired.code, 'repair exited ' + repaired.code + ': ' + repaired.stderr).toBe(0);
    expect(repaired.stdout.includes('OPERATOR_DISPOSITION:w9:deferred'), 'repair keeps OPERATOR_DISPOSITION lines: ' + JSON.stringify(repaired.stdout)).toBe(true);
    const repairLines = jsonLines(repaired.stdout);
    expect(repairLines.length, 'repair must print one .json line per emitted handoff: ' + JSON.stringify(repaired.stdout)).toBe(1);
    expect(fs.existsSync(repairLines[0]), 'repair path must exist: ' + repairLines[0]).toBe(true);
  } finally {
    spaced.cleanup();
  }
});
