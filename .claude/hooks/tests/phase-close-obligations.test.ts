import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/**
 * Phase-close obligations (phase-close-obligations U3, AC1-AC8): the phase
 * closes against current obligations keyed by walk, phase and unit, with
 * evidence bound to artifact revision. Each case drives the real
 * advance-phase.ts on a temp repo. AC7's cohort/entry/checkpoint barriers
 * are additionally proven by the replay suite's restart, checkpoint-refusal
 * and cohort tests.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'phase-close-obligations-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;

const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const { resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths');
const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');
const { mutateHookStateStrict, invalidateCache, resetState } = require('../infrastructure/hook-state');
const { recordHardBreak, readTriageProblems, residueDisposition } = require('../infrastructure/residue-triage');
const { evaluateAttempt } = require('../../skills/_shared/scripts/unit-outcomes');

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  process.chdir(TEMP_ROOT);
  const skillDir = path.join(TEMP_ROOT, '.claude/skills/test-pa-worker');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), '---\nname: test-pa-worker\ndescription: close fixture skill\nargument-kind: handoff\noutput-type: log\n---\n# t\n');
  const bpDir = path.join(TEMP_ROOT, '.claude/workspaces/global/blueprints');
  fs.mkdirSync(bpDir, { recursive: true });
  fs.writeFileSync(path.join(bpDir, 'test-close.md'), '---\nblueprint: test-close\nworkspace_package: global\nworkspace_scope: global\nartifact_root: testing/\nplanning_root: /testing/plans/\nphases:\n  - name: units\n    skill: test-pa-worker\n    parallelizable: true\n  - name: review\n    skill: test-pa-worker\n    repairs_with: test-pa-worker\n  - name: done\n    skill: test-pa-worker\n  - name: signed\n    skill: test-pa-worker\n    checkpoint: true\n---\n# body\n');
  fs.writeFileSync(path.join(TEMP_ROOT, '.claude/workspaces/global/manifest.yaml'), 'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
  resetRepoRootCache();
  resetWorkspaceCache();
  setTestSpecRoot(TEST_SPEC_ROOT);
  invalidateCache();
});

afterAll(() => {
  process.chdir(previousCwd);
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
  resetWorkspaceCache();
});

function resetSpec(): void {
  fs.rmSync(TEST_SPEC_ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(TEST_SPEC_ROOT, 'orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), '---\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  resetRepoRootCache();
  resetWorkspaceCache();
  setTestSpecRoot(TEST_SPEC_ROOT);
  invalidateCache();
  resetState();
}

function advance(args: string[]) {
  return spawnSync('bun', [ADVANCE_CLI, ...args], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT },
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
}

function writeFile(rel: string, content: string): void {
  const abs = path.join(TEST_SPEC_ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function setState(phase: string, index: number, enteredAt: number, extra = ''): void {
  writeFile('orchestrator/state.md', '---\nmode: blueprint\nblueprint: test-close\nphase: ' + phase
    + '\ncurrent_phase_index: ' + index + '\nphase_entered_at: ' + enteredAt + '\n' + extra + '---\n# state\n');
}

function factsLog(skill: string, units: Array<{ unit_id: string; result: string }>, obligations?: string[]): string {
  const residue = units.some((u) => u.result !== 'done');
  return '---\nskill: ' + skill + '\nresult: ' + (residue ? 'PARTIAL' : 'DONE') + '\n'
    + (residue
      ? 'coverage:\n  residue:\n' + (obligations ?? ['unfinished units remain']).map((o) => '    - ' + o + '\n').join('')
      : 'coverage: complete\n')
    + 'units:\n' + units.map((u) => `  - unit_id: ${u.unit_id}\n    result: ${u.result}\n    outputs: []\n    findings: []\n`).join('') + '---\n\n# log\n';
}

function blueprintHandoff(id: string, phase: string, extra: Record<string, any>): string {
  const rel = 'testing/handoffs/' + id + '.json';
  writeFile(rel, JSON.stringify({
    $schema: 'handoff-v1', id, mode: 'blueprint', skill: 'test-pa-worker',
    blueprint: 'test-close', phase,
    inputs: extra.inputs ?? {},
    outputs: extra.outputs ?? { log_path: '/.spec/testing/logs/test-pa-worker/2026-11-12-' + id + '.md' },
    ...(extra.work ? { work: extra.work } : {})
  }, null, 2));
  return '/.spec/' + rel;
}

function seedRecord(key: string, handoffRef: string, logRef: string, openedAt: number, extra: Record<string, any> = {}): void {
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = state.skill_dispatches ?? {};
    state.skill_dispatches[key] = {
      session_id: 's-' + openedAt, skill: 'test-pa-worker', handoff_path: handoffRef,
      log_path: logRef, window_key: key, opened_at: openedAt, ...extra
    };
  });
}

function seedManifest(name: string, ids: string[]): string {
  const ref = '/.spec/testing/manifests/' + name;
  writeFile('testing/manifests/' + name, JSON.stringify({ units: ids.map((unit_id) => ({ unit_id, path: unit_id + '.txt' })) }, null, 2));
  for (const id of ids) writeFile('testing/manifests/' + id + '.txt', 'bytes\n');
  return ref;
}

test('AC1: round 1 completes 1-4 and fails 5, round 2 carries only 5 and closes', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const ids = ['u1', 'u2', 'u3', 'u4', 'u5'];
  const manifestRef = seedManifest('m-ac1.json', ids);
  const h1 = blueprintHandoff('h1', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: ids.map((unit_id) => ({ unit_id })) }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h1.md', factsLog('test-pa-worker', [
    { unit_id: 'u1', result: 'done' }, { unit_id: 'u2', result: 'done' },
    { unit_id: 'u3', result: 'done' }, { unit_id: 'u4', result: 'done' },
    { unit_id: 'u5', result: 'failed' }
  ]));
  evaluateAttempt(h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md');
  seedRecord('.spec/testing/handoffs/h1.json', h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md', enteredAt + 50,
    { completed_at: enteredAt + 100, failure_evidence: 'residue coverage in log: /.spec/testing/logs/test-pa-worker/2026-11-12-h1.md' });
  const h2 = blueprintHandoff('h2', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u5' }] }
  });
  const h2Body = JSON.parse(fs.readFileSync(path.join(TEST_SPEC_ROOT, 'testing/handoffs/h2.json'), 'utf8'));
  expect(h2Body.work.items.map((i: any) => i.unit_id)).toEqual(['u5']);
  writeFile('testing/logs/test-pa-worker/2026-11-12-h2.md', factsLog('test-pa-worker', [{ unit_id: 'u5', result: 'done' }]));
  evaluateAttempt(h2, '/.spec/testing/logs/test-pa-worker/2026-11-12-h2.md');
  seedRecord('.spec/testing/handoffs/h2.json', h2, '/.spec/testing/logs/test-pa-worker/2026-11-12-h2.md', enteredAt + 150, { completed_at: enteredAt + 200 });
  const r = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(r.status).toBe(0);
  expect(r.stdout).toContain('units -> review');
});

test('AC2: killed proven record closes only with confirmed termination; unproven units are named', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const manifestRef = seedManifest('m-ac2.json', ['u1', 'u2']);
  const h1 = blueprintHandoff('h1', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u1' }] }
  });
  evaluateAttempt(h1, null);
  const key = '.spec/testing/handoffs/h1.json';
  seedRecord(key, h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md', enteredAt + 50,
    { completed_at: enteredAt + 100, failure_evidence: 'NO_LOG: returned without its log (resolved none)', agent_id: 'agent-1', forked: true });
  const h2 = blueprintHandoff('h2', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u1' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h2.md', factsLog('test-pa-worker', [{ unit_id: 'u1', result: 'done' }]));
  evaluateAttempt(h2, '/.spec/testing/logs/test-pa-worker/2026-11-12-h2.md');
  seedRecord('.spec/testing/handoffs/h2.json', h2, '/.spec/testing/logs/test-pa-worker/2026-11-12-h2.md', enteredAt + 150, { completed_at: enteredAt + 200 });
  // u2 has no complete outcome at all: close names it.
  const missing = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain('u2');
  const h3 = blueprintHandoff('h3', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u2' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h3.md', factsLog('test-pa-worker', [{ unit_id: 'u2', result: 'done' }]));
  evaluateAttempt(h3, '/.spec/testing/logs/test-pa-worker/2026-11-12-h3.md');
  seedRecord('.spec/testing/handoffs/h3.json', h3, '/.spec/testing/logs/test-pa-worker/2026-11-12-h3.md', enteredAt + 250, { completed_at: enteredAt + 300 });
  // Units proven, but the killed record's worker end is unconfirmed: blocks.
  const blocked = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(blocked.status).toBe(1);
  expect(blocked.stderr).toContain('u1');
  mutateHookStateStrict((state: Record<string, any>) => {
    state.termination_records = { [key]: { dispatch_id: key, task_id: 'task-1', stopped_at: new Date().toISOString(), confirmed: true } };
  });
  const closed = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(closed.status).toBe(0);
});

test('AC3: a residue list naming only u5 proves nothing about u1-u4', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const ids = ['u1', 'u2', 'u3', 'u4', 'u5'];
  const manifestRef = seedManifest('m-ac3.json', ids);
  const h1 = blueprintHandoff('h1', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: ids.map((unit_id) => ({ unit_id })) }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h1.md', factsLog('test-pa-worker', [
    { unit_id: 'u1', result: 'not_run' }, { unit_id: 'u2', result: 'not_run' },
    { unit_id: 'u3', result: 'not_run' }, { unit_id: 'u4', result: 'not_run' },
    { unit_id: 'u5', result: 'failed' }
  ], ['unit u5 unfinished']));
  evaluateAttempt(h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md');
  seedRecord('.spec/testing/handoffs/h1.json', h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md', enteredAt + 50,
    { completed_at: enteredAt + 100, failure_evidence: 'residue coverage in log: /.spec/testing/logs/test-pa-worker/2026-11-12-h1.md' });
  const r = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(r.status).toBe(1);
  for (const id of ['u1', 'u2', 'u3', 'u4']) expect(r.stderr).toContain(id);
});

test('AC4: effort vetoes are unit-scoped', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const manifestRef = seedManifest('m-ac4.json', ['u1', 'u2']);
  const h1 = blueprintHandoff('h1', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u1' }, { unit_id: 'u2' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h1.md', factsLog('test-pa-worker', [
    { unit_id: 'u1', result: 'done' }, { unit_id: 'u2', result: 'done' }
  ]));
  evaluateAttempt(h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md');
  const key = '.spec/testing/handoffs/h1.json';
  seedRecord(key, h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md', enteredAt + 50, { completed_at: enteredAt + 100 });
  mutateHookStateStrict((state: Record<string, any>) => {
    state.effort_failures = {
      'sess-1:tu-1': {
        skill: 'test-pa-worker', phase: 'units', handoff_path: h1,
        status: 'mismatch', record_id: 'rec-1', origin: { dispatch_id: key, unit_id: 'u2' }
      }
    };
  });
  const effort = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(effort.status).toBe(1);
  expect(effort.stderr).toContain('effort_failures');
  expect(effort.stderr).toContain('u2');
});

test('AC4: context-delivery and Skill failures block every unit in their dispatch', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const manifestRef = seedManifest('m-ac4b.json', ['u1', 'u2', 'u3']);
  const h1 = blueprintHandoff('h1', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u1' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h1.md', factsLog('test-pa-worker', [{ unit_id: 'u1', result: 'done' }]));
  evaluateAttempt(h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md');
  seedRecord('.spec/testing/handoffs/h1.json', h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md', enteredAt + 50, { completed_at: enteredAt + 100 });
  // Skill failure on the u2/u3 dispatch: both units are named.
  const h2 = blueprintHandoff('h2', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u2' }, { unit_id: 'u3' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h2.md', factsLog('test-pa-worker', [
    { unit_id: 'u2', result: 'failed' }, { unit_id: 'u3', result: 'failed' }
  ]));
  evaluateAttempt(h2, '/.spec/testing/logs/test-pa-worker/2026-11-12-h2.md');
  seedRecord('.spec/testing/handoffs/h2.json', h2, '/.spec/testing/logs/test-pa-worker/2026-11-12-h2.md', enteredAt + 150,
    { completed_at: enteredAt + 200, failure_evidence: 'skill failure: worker crashed' });
  const failed = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('u2');
  expect(failed.stderr).toContain('u3');
  // A context-delivery hard break on the same failed dispatch keeps naming
  // its units.
  recordHardBreak('context-delivery', {
    category: 'context-delivery-failure', detail: 'page 3 of 9 missing',
    phase: 'units', dispatch: '.spec/testing/handoffs/h2.json'
  });
  const delivery = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(delivery.status).toBe(1);
  expect(delivery.stderr).toContain('u2');
  expect(delivery.stderr).toContain('u3');
  // The retry proves both units; both failures are history and close passes.
  const h3 = blueprintHandoff('h3', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u2' }, { unit_id: 'u3' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h3.md', factsLog('test-pa-worker', [
    { unit_id: 'u2', result: 'done' }, { unit_id: 'u3', result: 'done' }
  ]));
  evaluateAttempt(h3, '/.spec/testing/logs/test-pa-worker/2026-11-12-h3.md');
  seedRecord('.spec/testing/handoffs/h3.json', h3, '/.spec/testing/logs/test-pa-worker/2026-11-12-h3.md', enteredAt + 250, { completed_at: enteredAt + 300 });
  const closed = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(closed.status).toBe(0);
});

test('AC4: a gate-phase hard break names its dispatch units', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('review', 1, enteredAt);
  const g1 = blueprintHandoff('g1', 'review', {
    outputs: { log_path: '/.spec/testing/logs/test-pa-worker/2026-11-12-g1.md', report_dir: '/.spec/testing/gates/g1' },
    work: { items: [{ unit_id: 'ga' }, { unit_id: 'gb' }] }
  });
  const g1Key = '.spec/testing/handoffs/g1.json';
  seedRecord(g1Key, g1, '/.spec/testing/logs/test-pa-worker/2026-11-12-g1.md', enteredAt + 50,
    { completed_at: enteredAt + 100, failure_evidence: 'page 3 of 9 missing' });
  recordHardBreak('context-delivery', {
    category: 'context-delivery-failure', detail: 'page 3 of 9 missing',
    phase: 'review', dispatch: g1Key
  });
  const g2 = blueprintHandoff('g2', 'review', {
    outputs: { log_path: '/.spec/testing/logs/test-pa-worker/2026-11-12-g2.md', report_dir: '/.spec/testing/gates/g2' }
  });
  writeFile('testing/gates/g2/repairs.json', JSON.stringify({
    blueprint: 'test-close', output_dir: '', gate_handoff_id: 'g2', repairs: []
  }, null, 2));
  seedRecord('.spec/testing/handoffs/g2.json', g2, '/.spec/testing/logs/test-pa-worker/2026-11-12-g2.md', enteredAt + 150, { completed_at: enteredAt + 200 });
  const r = advance(['--from', 'review', '--gate-handoff', g2]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('context-delivery-failure');
  expect(r.stderr).toContain('ga');
  expect(r.stderr).toContain('gb');
});

test('AC5: failed A+B+C gate reruns against B only; dropping repairs never passes', () => {
  resetSpec();
  const enteredAt = Date.now();
  const retiredAt = new Date(enteredAt + 5000).toISOString();
  setState('review', 1, enteredAt,
    'selected_artifact_path: /.spec/designs/b.html\nretired_designs:\n  - {"path": "/.spec/designs/a.html", "retired_at": "' + retiredAt + '"}'
    + '\n  - {"path": "/.spec/designs/c.html", "retired_at": "' + retiredAt + '"}\n');
  const g1 = blueprintHandoff('g1', 'review', {
    outputs: { log_path: '/.spec/testing/logs/test-pa-worker/2026-11-12-g1.md', report_dir: '/.spec/testing/gates/g1' },
    work: { items: [
      { unit_id: 'a', output_path: '/.spec/designs/a.html' },
      { unit_id: 'b', output_path: '/.spec/designs/b.html' },
      { unit_id: 'c', output_path: '/.spec/designs/c.html' }
    ] }
  });
  // The pre-selection envelope's only repair is already retired: dropping it
  // without a rerun must still refuse.
  writeFile('testing/gates/g1/repairs.json', JSON.stringify({
    blueprint: 'test-close', output_dir: '', gate_handoff_id: 'g1',
    repairs: [{ unit_id: 'a', kind: 'functional', items: ['x'], path: '/.spec/designs/a.html' }]
  }, null, 2));
  const g1Key = '.spec/testing/handoffs/g1.json';
  seedRecord(g1Key, g1, '/.spec/testing/logs/test-pa-worker/2026-11-12-g1.md', enteredAt + 50, { completed_at: enteredAt + 100 });
  mutateHookStateStrict((state: Record<string, any>) => {
    state.termination_records = {
      [g1Key]: { dispatch_id: g1Key, task_id: 'task-g1', stopped_at: new Date(enteredAt + 5100).toISOString(), confirmed: true }
    };
  });
  const stale = advance(['--from', 'review', '--gate-handoff', g1]);
  expect(stale.status).toBe(1);
  expect(stale.stderr).toContain('rerun against the active scope');
  const g2 = blueprintHandoff('g2', 'review', {
    outputs: { log_path: '/.spec/testing/logs/test-pa-worker/2026-11-12-g2.md', report_dir: '/.spec/testing/gates/g2' },
    work: { items: [{ unit_id: 'b', output_path: '/.spec/designs/b.html' }] }
  });
  writeFile('testing/gates/g2/repairs.json', JSON.stringify({
    blueprint: 'test-close', output_dir: '', gate_handoff_id: 'g2', repairs: []
  }, null, 2));
  seedRecord('.spec/testing/handoffs/g2.json', g2, '/.spec/testing/logs/test-pa-worker/2026-11-12-g2.md', enteredAt + 6000, { completed_at: enteredAt + 6100 });
  const closed = advance(['--from', 'review', '--gate-handoff', g2]);
  expect(closed.status).toBe(0);
  expect(closed.stdout).toContain('review -> done');
});

test('AC7: checkpoint phases still refuse the CLI path', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('signed', 3, enteredAt);
  const r = advance(['--from', 'signed']);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('checkpoint');
});

test('AC8: output file exists but disposition is not complete blocks and names the unit', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const manifestRef = seedManifest('m-ac8.json', ['u1']);
  const h1 = blueprintHandoff('h1', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u1' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h1.md', factsLog('test-pa-worker', [{ unit_id: 'u1', result: 'not_run' }]));
  evaluateAttempt(h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md');
  seedRecord('.spec/testing/handoffs/h1.json', h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md', enteredAt + 50, { completed_at: enteredAt + 100 });
  expect(fs.existsSync(path.join(TEST_SPEC_ROOT, 'testing/manifests/u1.txt'))).toBe(true);
  const r = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('u1');
});


test('AC4: a Skill failure cannot clear itself with its own done facts', () => {
  resetSpec();
  const enteredAt: number = Date.now() - 1000;
  setState('units', 0, enteredAt);
  const manifestRef: string = seedManifest('m-failed-done.json', ['u1', 'u2']);
  const handoffRef: string = blueprintHandoff('failed-done', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u1' }, { unit_id: 'u2' }] }
  });
  const logRef: string = '/.spec/testing/logs/test-pa-worker/2026-11-12-failed-done.md';
  writeFile('testing/logs/test-pa-worker/2026-11-12-failed-done.md', factsLog('test-pa-worker', [
    { unit_id: 'u1', result: 'done' }, { unit_id: 'u2', result: 'done' }
  ]));
  const key: string = '.spec/testing/handoffs/failed-done.json';
  seedRecord(key, handoffRef, logRef, enteredAt + 10);
  const { readHookState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
  const { completeDispatch } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');
  completeDispatch(readHookState(true).skill_dispatches![key], {
    skillName: 'test-pa-worker', argsPath: handoffRef,
    handoff: parseHandoffFile(handoffRef)!.handoff,
    skillFailure: 'worker tool failed after writing its log'
  });
  const refused: ReturnType<typeof advance> = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('u1');
  expect(refused.stderr).toContain('u2');

  const retry1: string = blueprintHandoff('retry-done-u1', 'units', {
    inputs: { manifest_path: manifestRef }, work: { items: [{ unit_id: 'u1' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-retry-done-u1.md', factsLog('test-pa-worker', [{ unit_id: 'u1', result: 'done' }]));
  evaluateAttempt(retry1, '/.spec/testing/logs/test-pa-worker/2026-11-12-retry-done-u1.md');
  seedRecord('.spec/testing/handoffs/retry-done-u1.json', retry1, '/.spec/testing/logs/test-pa-worker/2026-11-12-retry-done-u1.md',
    Date.now(), { completed_at: Date.now() + 10 });
  const partial: ReturnType<typeof advance> = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(partial.status).toBe(1);
  expect(partial.stderr).toContain('u2');

  const retry2: string = blueprintHandoff('retry-done-u2', 'units', {
    inputs: { manifest_path: manifestRef }, work: { items: [{ unit_id: 'u2' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-retry-done-u2.md', factsLog('test-pa-worker', [{ unit_id: 'u2', result: 'done' }]));
  evaluateAttempt(retry2, '/.spec/testing/logs/test-pa-worker/2026-11-12-retry-done-u2.md');
  seedRecord('.spec/testing/handoffs/retry-done-u2.json', retry2, '/.spec/testing/logs/test-pa-worker/2026-11-12-retry-done-u2.md',
    Date.now(), { completed_at: Date.now() + 10 });
  expect(advance(['--from', 'units', '--manifest', manifestRef]).status).toBe(0);
});

// A unit whose declared output is the choice artifact: the choice, reason and
// weighed evidence live in the file the domain check already requires, never
// in findings. The completion path still opens a leftover problem for the
// findings, and the close treats it as stale for a clean dispatch.
test('a clean dispatch with a done unit carrying findings closes without an operator answer', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const manifestRef = seedManifest('m-choice.json', ['u1', 'u2']);
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'testing/manifests/u2.txt'),
    'choice: pick design B\nreason: matches the brief tone\nevidence weighed: A too loud, C off-palette\n');
  const h1 = blueprintHandoff('h1', 'units', {
    inputs: { manifest_path: manifestRef, output_dir: '/.spec/testing/manifests' },
    work: { items: [{ unit_id: 'u1' }, { unit_id: 'u2' }] }
  });
  const logRef = '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md';
  writeFile('testing/logs/test-pa-worker/2026-11-12-h1.md',
    '---\nskill: test-pa-worker\nresult: DONE\ncoverage: complete\nunits:\n'
    + '  - unit_id: u1\n    result: done\n    outputs: []\n    findings: []\n'
    + '  - unit_id: u2\n    result: done\n    outputs:\n      - /.spec/testing/manifests/u2.txt\n'
    + '    findings:\n      - choice recorded in the declared output\n---\n\n# log\n');
  seedRecord('.spec/testing/handoffs/h1.json', h1, logRef, enteredAt + 50);
  const { readHookState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
  const { completeDispatch } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');
  const notice = completeDispatch(readHookState(true).skill_dispatches!['.spec/testing/handoffs/h1.json'], {
    skillName: 'test-pa-worker', argsPath: h1,
    handoff: parseHandoffFile(h1)!.handoff
  });
  expect(notice).toContain('passed');
  const problems = readTriageProblems().filter((p: any) => p.kind === 'leftover' && p.obligation === 'u2');
  expect(problems.length).toBe(1);
  const disposition = residueDisposition(readHookState(true), problems[0].problem_id, { phaseEnteredAt: enteredAt });
  expect(disposition.status).not.toBe('accepted');
  const r = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(r.status).toBe(0);
  expect(r.stdout).toContain('units -> review');
});

test('a done unit whose declared output is missing refuses the close', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const manifestRef = seedManifest('m-choice-missing.json', ['u1', 'u2']);
  fs.rmSync(path.join(TEST_SPEC_ROOT, 'testing/manifests/u2.txt'));
  const h1 = blueprintHandoff('h1', 'units', {
    inputs: { manifest_path: manifestRef, output_dir: '/.spec/testing/manifests' },
    work: { items: [{ unit_id: 'u1' }, { unit_id: 'u2' }] }
  });
  const logRef = '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md';
  writeFile('testing/logs/test-pa-worker/2026-11-12-h1.md',
    '---\nskill: test-pa-worker\nresult: DONE\ncoverage: complete\nunits:\n'
    + '  - unit_id: u1\n    result: done\n    outputs: []\n    findings: []\n'
    + '  - unit_id: u2\n    result: done\n    outputs:\n      - /.spec/testing/manifests/u2.txt\n'
    + '    findings:\n      - choice recorded in the declared output\n---\n\n# log\n');
  seedRecord('.spec/testing/handoffs/h1.json', h1, logRef, enteredAt + 50);
  const { readHookState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
  const { completeDispatch } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');
  completeDispatch(readHookState(true).skill_dispatches!['.spec/testing/handoffs/h1.json'], {
    skillName: 'test-pa-worker', argsPath: h1,
    handoff: parseHandoffFile(h1)!.handoff
  });
  const r = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('u2');
});
