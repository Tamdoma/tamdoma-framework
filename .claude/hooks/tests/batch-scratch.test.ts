/**
 * batch-scratch Test (per-batch-scratch leaf, criterion 1)
 *
 * Proves the emitted batch handoff contract at the real CLI boundary:
 * - create, rewrite and repair handoffs each carry
 *   outputs.scratch_dir equal to .temp/batch-scratch/<emitted handoff id>/
 * - every emitted handoff validates VALID through the real validate-handoff.ts
 * - the validator accepts a strict child of .temp/batch-scratch/ and refuses
 *   the root itself, a .temp sibling tree and a non-.temp path as scratch_dir
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const batchLane = path.join(scriptsDir, 'batch-lane.ts');
const validator = path.join(repoRoot, '.claude/hooks/scripts/validate-handoff.ts');

const scratch = createScratchRepo('batch-scratch-');
const fixtureRoot = path.join(scratch.root, '.temp/batch-scratch-test');
const LOG_DIR = '.spec/testing/logs/write-batch';
const SKILL = 'write-batch';
const PHASE = 'fixture-phase';
const PARENT_JSON = JSON.stringify({
  '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
  blueprint: 'test-blueprint', phase: PHASE,
  inputs: {}, outputs: { log_path: '/.temp/batch-scratch-test/parent.md' },
}, null, 2) + '\n';

afterAll(() => {
  scratch.cleanup();
});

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

function writeFixture(relPath: string, content: string): string {
  const file = path.join(fixtureRoot, relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const rel = (p: string): string => path.relative(scratch.root, p);
const envRef = (relPath: string): string => '/' + path.relative(scratch.root, path.join(fixtureRoot, relPath));
const rootRef = (relPath: string): string => path.join(fixtureRoot, relPath);

function emittedIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
}

function emittedHandoffs(dir: string): { file: string; handoff: Record<string, unknown> }[] {
  return emittedIn(dir).map((file) => ({
    file,
    handoff: JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) as Record<string, unknown>,
  }));
}

function expectScratchDir(dir: string): void {
  const emitted = emittedHandoffs(dir);
  expect(emitted.length > 0, 'no handoffs emitted in ' + dir).toBe(true);
  for (const { file, handoff } of emitted) {
    const outputs = handoff.outputs as Record<string, unknown>;
    const id = handoff.id as string;
    expect(
      outputs.scratch_dir,
      file + ' outputs.scratch_dir must equal .temp/batch-scratch/<id>/: ' + JSON.stringify(outputs),
    ).toBe('.temp/batch-scratch/' + id + '/');
  }
}

function expectValid(skill: string, file: string): void {
  const v = run(['bun', validator, skill, file]);
  expect(v.code === 0 && v.stdout.trim() === 'VALID', file + ' not VALID: ' + v.stdout + ' ' + v.stderr).toBe(true);
}

// One 2-unit write-batch manifest over a single batch. spec_path uses the
// absolute scratch ref (context-build anchors '/.temp' at the live checkout);
// source_paths stays empty because write-batch declares it in batch.reads.
function writeWriterFixture(): { manifestRel: string; assignmentsRel: string; objectiveRel: string } {
  writeFixture('specs/u1.yaml', 'unit_id: u1\n');
  writeFixture('specs/u2.yaml', 'unit_id: u2\n');
  writeFixture('out/pages/u1.md', '# u1\n');
  writeFixture('out/pages/u2.md', '# u2\n');
  writeFixture('manifest.yaml', `blueprint: test-blueprint
output_dir: out
units:
- unit_id: u1
  unit_type: service-page
  path: pages/u1.md
  spec_path: ${rootRef('specs/u1.yaml')}
  source_paths: []
  status: pending
- unit_id: u2
  unit_type: service-page
  path: pages/u2.md
  spec_path: ${rootRef('specs/u2.yaml')}
  source_paths: []
  status: pending
`);
  writeFixture('assignments.yaml', `batches:
- batch_id: 1
  unit_ids: [u1, u2]
`);
  writeFixture('objective.txt', 'Produce every unit the handoff carries.\n');
  writeFixture('parent.json', PARENT_JSON);
  return {
    manifestRel: '.temp/batch-scratch-test/manifest.yaml',
    assignmentsRel: '.temp/batch-scratch-test/assignments.yaml',
    objectiveRel: '.temp/batch-scratch-test/objective.txt',
  };
}

function laneArgs(sub: 'create' | 'rewrite', fix: { manifestRel: string; assignmentsRel: string; objectiveRel: string }, handoffDirAbs: string, prefix: string, extra: string[]): string[] {
  return ['bun', batchLane, sub,
    fix.manifestRel, fix.assignmentsRel, rel(handoffDirAbs),
    prefix, '1', fix.objectiveRel, LOG_DIR, '.temp/batch-scratch-test/parent.json', SKILL,
    ...extra];
}

fs.rmSync(fixtureRoot, { recursive: true, force: true });
fs.mkdirSync(fixtureRoot, { recursive: true });
writeFixture('gate-log.md', '---\nskill: gate-fixture\nstatus: success\n---\n\n# gate run\n\n## Summary\n\nAll units checked.\n\nCoverage: complete\n');
writeFixture('gate-handoff.json', JSON.stringify({ id: 'gate-fixture-1', outputs: { log_path: '/.temp/batch-scratch-test/gate-log.md' } }, null, 2) + '\n');

test('create handoff carries scratch_dir for its own id and validates', () => {
  const fix = writeWriterFixture();
  const dir = path.join(fixtureRoot, 'handoffs-create');
  const r = run(laneArgs('create', fix, dir, 'pbs-cr', []));
  expect(r.code, 'create exited ' + r.code + ': ' + r.stderr).toBe(0);
  expectScratchDir(dir);
  for (const { file } of emittedHandoffs(dir)) expectValid(SKILL, path.join(dir, file));
});

test('rewrite handoff carries scratch_dir for its own id and validates', () => {
  const fix = writeWriterFixture();
  const dir = path.join(fixtureRoot, 'handoffs-rewrite');
  const r = run(laneArgs('rewrite', fix, dir, 'pbs-rw', ['--units', 'u1']));
  expect(r.code, 'rewrite exited ' + r.code + ': ' + r.stderr).toBe(0);
  expect(emittedIn(dir).length === 1, 'rewrite --units u1 emits exactly one handoff: ' + emittedIn(dir).join(', ')).toBe(true);
  expectScratchDir(dir);
  for (const { file } of emittedHandoffs(dir)) expectValid(SKILL, path.join(dir, file));
});

test('repair handoff carries scratch_dir for its own id and validates', () => {
  writeFixture('out/pages/u1.md', '# u1 needs repair\n');
  writeFixture('gate-fixture-1/repairs.yaml', `blueprint: test-blueprint
output_dir: ${envRef('out')}
units_per_batch: 2
gate_handoff_id: gate-fixture-1
repairs:
- unit_id: rp1
  unit_type: service-page
  path: pages/u1.md
  spec_path: ${rootRef('specs/u1.yaml')}
  source_paths: []
  kind: violations
  items:
  - rule: no-fluff
    line: 12
`);
  const dir = path.join(fixtureRoot, 'handoffs-repair');
  const r = run(['bun', batchLane, 'repair',
    '.temp/batch-scratch-test/gate-fixture-1/repairs.yaml',
    rel(dir), 'pbs-rp', '2', '.temp/batch-scratch-test/objective.txt',
    LOG_DIR, '.temp/batch-scratch-test/parent.json', SKILL, '.temp/batch-scratch-test/gate-handoff.json']);
  expect(r.code, 'repair exited ' + r.code + ': ' + r.stderr).toBe(0);
  expectScratchDir(dir);
  for (const { file } of emittedHandoffs(dir)) expectValid(SKILL, path.join(dir, file));
});

// Validator acceptance/refusal for hand-written shapes. The refusal rows are
// outside-.temp/batch-scratch shapes the completion hook must never delete;
// the validator is their first gate.
function writeValidatorHandoff(name: string, scratchDir: string | undefined): string {
  const outputs: Record<string, unknown> = { log_path: '.spec/testing/logs/write-batch/2026-01-01-pbs.md' };
  if (scratchDir !== undefined) outputs.scratch_dir = scratchDir;
  return writeFixture('validator/' + name + '.json', JSON.stringify({
    $schema: 'handoff-v1',
    id: 'pbs-val-' + name,
    mode: 'direct',
    skill: SKILL,
    inputs: {},
    outputs,
    user_confirmation: { proceed: true },
  }, null, 2) + '\n');
}

test('validator accepts a strict child of .temp/batch-scratch/', () => {
  const file = writeValidatorHandoff('valid', '.temp/batch-scratch/pbs-val-valid/');
  expectValid(SKILL, file);
});

for (const [name, scratchDir] of [
  ['empty', ''],
  ['root-exact', '.temp/batch-scratch/'],
  ['root-alias', '.temp/batch-scratch/./'],
  ['temp-sibling', '.temp/other/x/'],
  ['repo-src', 'src/'],
  ['repo-root', '/'],
] as const) {
  test('validator refuses scratch_dir ' + scratchDir + ' (' + name + ')', () => {
    const file = writeValidatorHandoff('refuse-' + name, scratchDir);
    const v = run(['bun', validator, SKILL, file]);
    expect(v.stdout, 'validator refusal must identify the scratch_dir field: ' + v.stdout + ' ' + v.stderr).toContain('outputs.scratch_dir');
    expect(v.code).toBe(1);
  });
}
