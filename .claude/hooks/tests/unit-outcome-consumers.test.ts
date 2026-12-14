/**
 * unit-outcome-consumers Test (U2)
 *
 * Batch-lane consumers of the unit-outcome evaluator:
 * - createBatchItems emits only unfinished units: a manifest with one unit
 *   recorded complete (artifact intact), one failed and one not_run re-emits
 *   exactly the failed + not_run units (#158/#159), through both the exported
 *   helper and the real create CLI.
 * - batch-lane sync rewrites status: from unitStatus: a recorded complete
 *   stays complete across a later attempt, and a voided record (artifact
 *   edited between attempts) rewrites to pending.
 * - completeDispatch runs evaluateAttempt for manifest-bearing handoffs: a
 *   completed dispatch writes the outcome store next to the manifest, and a
 *   killed run (no log on disk) still records every dispatched unit
 *   unresolved before the killed-run early return.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { createScratchRepo } from './harness/scratch-repo';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { invalidateCache as invalidateSkillRegistry } from '../infrastructure/skill-registry';
import { mutateHookStateStrict, readHookState } from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { completeDispatch } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const batchLane = path.join(scriptsDir, 'batch-lane.ts');

const { createBatchItems } = require('../../skills/_shared/scripts/batch-size-fit') as typeof import('../../skills/_shared/scripts/batch-size-fit');
const { evaluateAttempt, readOutcomes, unfinishedUnits } = require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');

// batch-lane child argv stays relative to the scratch repo the child
// resolves as its root ('retry/manifest.yaml'), which normalize handles;
// absolute item paths stay absolute by the absPath convention, so a
// tmpdir fixture root needs no re-anchoring.
const fixtureScratch = createScratchRepo('unit-outcome-consumers-');
const fixtureRoot = fixtureScratch.root;
const OBJECTIVE = 'Produce every unit the handoff carries.\n';
const LOG_DIR = '.spec/testing/logs/write-batch';
const PHASE = 'uo-phase';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  // Spawned lane CLIs resolve '/'-rooted item paths against `git rev-parse`
  // of their cwd, so they run inside the scratch repo: absolute fixture paths
  // under it pass through verbatim and .spec log refs land there too.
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
const rootRef = (relPath: string): string => '/' + path.relative(repoRoot, path.join(fixtureRoot, relPath));

interface LogUnit {
  unit_id: string;
  result: 'done' | 'failed' | 'not_run';
  outputs?: string[];
  findings?: string[];
}

// Frontmatter facts per the log-facts contract: exact dispatched unit set,
// residue coverage whenever any unit is not done.
function writeFactsLog(file: string, skill: string, units: LogUnit[]): void {
  const residue = units.some((u) => u.result !== 'done');
  const fm = [
    'skill: ' + skill,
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
function seedAttempt(dir: string, manifestAbs: string, id: string, skill: string, units: LogUnit[], itemPaths: Record<string, string>): void {
  const handoffFile = path.join(dir, id + '.json');
  fs.writeFileSync(handoffFile, JSON.stringify({
    '$schema': 'handoff-v1',
    id,
    mode: 'blueprint',
    skill,
    blueprint: 'test-blueprint',
    phase: PHASE,
    inputs: { manifest_path: manifestAbs },
    outputs: { log_path: path.join(dir, id + '.md') },
    work: {
      batchId: 'b1',
      parallel_max: 4,
      items: units.map((u) => ({
        unit_id: u.unit_id,
        ...(itemPaths[u.unit_id] === undefined ? {} : { path: itemPaths[u.unit_id] }),
      })),
    },
  }, null, 2) + '\n');
  const logFile = path.join(dir, id + '.md');
  writeFactsLog(logFile, skill, units);
  evaluateAttempt(handoffFile, logFile);
}

function statusByUnit(manifestFile: string): Map<string, string> {
  const map = new Map<string, string>();
  let current: string | null = null;
  for (const line of fs.readFileSync(manifestFile, 'utf8').split('\n')) {
    const idMatch = /^(\s*)- unit_id:\s*(\S+)/.exec(line);
    if (idMatch) current = idMatch[2].replace(/^["']|["']$/g, '');
    const statusMatch = /^\s+status:\s*(\S+)/.exec(line);
    if (statusMatch && current !== null) map.set(current, statusMatch[1]);
  }
  return map;
}

afterAll(() => {
  fixtureScratch.cleanup();
});
writeFixture('objective.txt', OBJECTIVE);
writeFixture('parent.json', JSON.stringify({
  '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
  blueprint: 'test-blueprint', phase: PHASE,
  inputs: {}, outputs: { log_path: '/.temp/unit-outcome-consumers-test/parent.md' },
}, null, 2) + '\n');

describe('create emits only unfinished units (#158/#159)', () => {
  // One recorded-complete unit (artifact on disk), one failed, one not_run:
  // the next create carries u2+u3 only. Manifest shape mirrors write-batch
  // (spec_path declared, artifacts under output_dir). spec_path is absolute
  // so the recorded input_revision resolves identically in-process and in
  // spawned CLIs whatever repo root the ambient env names.
  const dir = 'retry';
  const manifestAbs = writeFixture(dir + '/manifest.yaml', 'blueprint: test-blueprint\n' +
    'output_dir: out\n' +
    'units:\n' +
    ['u1', 'u2', 'u3'].map((id) =>
      '- unit_id: ' + id + '\n' +
      '  unit_type: service-page\n' +
      '  path: ' + id + '.md\n' +
      '  spec_path: ' + path.join(fixtureRoot, dir, 'specs', id + '.md') + '\n' +
      '  source_paths: []\n' +
      '  status: pending\n'
    ).join(''));
  for (const id of ['u1', 'u2', 'u3']) writeFixture(dir + '/specs/' + id + '.md', '# spec ' + id + '\n');
  const out1 = path.join(fixtureRoot, dir, 'out', 'u1.md');
  const out2 = path.join(fixtureRoot, dir, 'out', 'u2.md');
  const out3 = path.join(fixtureRoot, dir, 'out', 'u3.md');
  writeFixture(dir + '/out/u1.md', '# u1 done\n');
  seedAttempt(path.join(fixtureRoot, dir), manifestAbs, 'seed-r1', 'write-batch', [
    { unit_id: 'u1', result: 'done', outputs: [out1] },
    { unit_id: 'u2', result: 'failed', findings: ['spec drift'] },
    { unit_id: 'u3', result: 'not_run' },
  ], { u1: out1, u2: out2, u3: out3 });
  writeFixture(dir + '/assignments.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [u1, u2, u3]\n');

  test('createBatchItems returns the failed and not_run units only', () => {
    const manifest = load(fs.readFileSync(manifestAbs, 'utf8')) as Record<string, unknown>;
    const items = createBatchItems(
      { unit_ids: ['u1', 'u2', 'u3'] },
      path.join(fixtureRoot, dir),
      manifest,
      rootRef(dir + '/out'),
    );
    expect(items.map((u) => u.unit_id)).toEqual(['u2', 'u3']);
    expect(items.every((u) => u.status === undefined), 'status stripped: ' + JSON.stringify(items)).toBe(true);
    for (const u of items) {
      expect(u.path === rootRef(dir + '/out') + '/' + u.unit_id + '.md', 'path rebased under outdir: ' + JSON.stringify(u)).toBe(true);
      expect(u.path === u.output_path, 'output_path mirrors path: ' + JSON.stringify(u)).toBe(true);
    }
  });

  test('create CLI re-emits exactly the unfinished units', () => {
    const handoffDir = path.join(fixtureRoot, dir, 'handoffs');
    const r = run(['bun', batchLane, 'create',
      rel(manifestAbs), rel(path.join(fixtureRoot, dir, 'assignments.yaml')), rel(handoffDir),
      'uo', '2', rel(path.join(fixtureRoot, 'objective.txt')), LOG_DIR, rel(path.join(fixtureRoot, 'parent.json')), 'write-batch']);
    expect(r.code === 0, 'create exited ' + r.code + ': ' + r.stderr).toBe(true);
    const files = fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json'));
    expect(files.length === 1, 'expected 1 handoff, got ' + files.join(', ')).toBe(true);
    const h = JSON.parse(fs.readFileSync(path.join(handoffDir, files[0]), 'utf8'));
    const ids = (h.work.items as Record<string, unknown>[]).map((u) => u.unit_id);
    expect(ids).toEqual(['u2', 'u3']);
  });
});

describe('sync sources status from the outcome store', () => {
  test('recorded complete survives a later attempt; voided and failed rewrite pending', () => {
    const dir = 'sync-check';
    const manifestAbs = writeFixture(dir + '/manifest.yaml', [
      'blueprint: test-blueprint',
      'output_dir: out',
      'status: in_progress',
      "updated: '2020-01-01T00:00:00Z'",
      'units:',
      '  - unit_id: keep',
      '    path: keep.md',
      '    status: pending',
      '  - unit_id: voided',
      '    path: voided.md',
      '    status: pending',
      '  - unit_id: open',
      '    path: open.md',
      '    status: pending',
      '',
    ].join('\n'));
    const keepOut = path.join(fixtureRoot, dir, 'out', 'keep.md');
    const voidedOut = path.join(fixtureRoot, dir, 'out', 'voided.md');
    writeFixture(dir + '/out/keep.md', 'keep v1\n');
    writeFixture(dir + '/out/voided.md', 'voided v1\n');
    seedAttempt(path.join(fixtureRoot, dir), manifestAbs, 's-r1', 'write-batch', [
      { unit_id: 'keep', result: 'done', outputs: [keepOut] },
      { unit_id: 'voided', result: 'done', outputs: [voidedOut] },
      { unit_id: 'open', result: 'failed' },
    ], { keep: keepOut, voided: voidedOut });
    // A later attempt reports voided not_run; combineDisposition keeps the
    // recorded complete, but an external artifact edit voids it on disk.
    writeFixture(dir + '/out/voided.md', 'voided v2 external\n');
    seedAttempt(path.join(fixtureRoot, dir), manifestAbs, 's-r2', 'write-batch', [
      { unit_id: 'voided', result: 'not_run' },
    ], { voided: voidedOut });

    const r = run(['bun', batchLane, 'sync', rel(manifestAbs)]);
    expect(r.code === 0, 'sync exited ' + r.code + ': ' + r.stderr).toBe(true);
    const statuses = statusByUnit(manifestAbs);
    expect(statuses.get('keep') === 'complete', 'recorded complete survives: keep=' + statuses.get('keep')).toBe(true);
    expect(statuses.get('voided') === 'pending', 'voided record degrades to pending: voided=' + statuses.get('voided')).toBe(true);
    expect(statuses.get('open') === 'pending', 'failed record stays pending: open=' + statuses.get('open')).toBe(true);
    const after = fs.readFileSync(manifestAbs, 'utf8');
    expect(/^status: in_progress$/m.test(after), 'top-level status untouched: ' + after).toBe(true);
    expect(/updated: '\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z'/.test(after), 'updated rewritten: ' + after.split('\n').find((l) => l.startsWith('updated:'))).toBe(true);
    expect(after.includes("updated: '2020-01-01"), 'stale timestamp must be replaced: ' + after).toBe(false);
    expect(r.stdout === '1 complete\n2 pending\n', 'counts: ' + JSON.stringify(r.stdout)).toBe(true);

    // Second pass: the rewritten status lines are bookkeeping, not request
    // identity, so the store binding survives and statuses stay stable.
    const r2 = run(['bun', batchLane, 'sync', rel(manifestAbs)]);
    expect(r2.code === 0, 'second sync exited ' + r2.code + ': ' + r2.stderr).toBe(true);
    const statuses2 = statusByUnit(manifestAbs);
    expect(statuses2.get('keep') === 'complete', 'keep stays complete across re-sync: keep=' + statuses2.get('keep')).toBe(true);
    expect(statuses2.get('voided') === 'pending', 'voided stays pending: voided=' + statuses2.get('voided')).toBe(true);
    expect(r2.stdout === '1 complete\n2 pending\n', 'second counts: ' + JSON.stringify(r2.stdout)).toBe(true);
  });
});

describe('completeDispatch runs evaluateAttempt for manifest-bearing handoffs', () => {
  const SESSION = 'sess-uo';
  const SKILL = 'test-uo-worker';

  let project: TempProjectRoot;
  let previousCwd = '';

  beforeAll(() => {
    project = createTempProjectRoot('unit-outcome-consumers-dispatch-');
    resetRepoRootCache();
    resetWorkspaceCache();
    invalidateSkillRegistry();
    previousCwd = process.cwd();
    process.chdir(project.root);
    const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
    );
  });

  afterAll(() => {
    process.chdir(previousCwd);
    project.cleanup();
    resetWorkspaceCache();
    resetRepoRootCache();
  });

  beforeEach(() => {
    resetHookState();
    invalidateSkillRegistry();
    fs.rmSync(specPath('orchestrator', 'effort-evidence.jsonl'), { force: true });
    fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
  });

  function dispatchOf(windowKey: string): SkillDispatch | undefined {
    return readHookState(true).skill_dispatches?.[windowKey];
  }

  function writeLaneManifest(label: string): { manifestAbs: string; manifestDir: string; outputs: Record<string, string> } {
    const laneDir = path.join(project.root, 'lane-' + label);
    const outputs: Record<string, string> = {
      u1: path.join(laneDir, 'out', 'u1.md'),
      u2: path.join(laneDir, 'out', 'u2.md'),
    };
    fs.mkdirSync(path.dirname(outputs.u1), { recursive: true });
    fs.writeFileSync(outputs.u1, 'u1 body\n');
    fs.writeFileSync(outputs.u2, 'u2 body\n');
    const manifestAbs = path.join(laneDir, 'manifest.yaml');
    fs.writeFileSync(manifestAbs, [
      'blueprint: test-blueprint',
      'output_dir: ' + path.join(laneDir, 'out'),
      'units:',
      '- unit_id: u1',
      '  path: u1.md',
      '  status: pending',
      '- unit_id: u2',
      '  path: u2.md',
      '  status: pending',
      '',
    ].join('\n'));
    return { manifestAbs, manifestDir: laneDir, outputs };
  }

  function seedDispatch(label: string, manifestAbs: string): { dispatch: SkillDispatch; handoff: ParsedHandoff } {
    const handoffPath = '.spec/orchestrator/handoffs/uo-' + label + '.json';
    const logPath = '.spec/testing/logs/' + SKILL + '/uo-' + label + '.md';
    const handoff: ParsedHandoff = {
      id: 'uo-' + label,
      skill: SKILL,
      mode: 'blueprint',
      blueprint: 'test-blueprint',
      phase: PHASE,
      inputs: { manifest_path: manifestAbs },
      outputs: { log_path: logPath },
      work: { items: [{ unit_id: 'u1' }, { unit_id: 'u2' }] },
    };
    const handoffAbs = path.join(project.root, handoffPath);
    fs.mkdirSync(path.dirname(handoffAbs), { recursive: true });
    fs.writeFileSync(handoffAbs, JSON.stringify(handoff, null, 2) + '\n');
    const dispatch: SkillDispatch = {
      session_id: SESSION,
      tool_use_id: 'tu-' + label,
      skill: SKILL,
      handoff_path: handoffPath,
      log_path: logPath,
      window_key: normalizeRepoRelative(handoffPath),
      opened_at: Date.now() - 1000,
    };
    mutateHookStateStrict((state) => {
      state.skill_dispatches = state.skill_dispatches || {};
      state.skill_dispatches[dispatch.window_key] = dispatch;
    });
    return { dispatch, handoff };
  }

  test('a completed dispatch writes dispositions into the manifest-dir store', () => {
    const { manifestAbs, manifestDir, outputs } = writeLaneManifest('ok');
    const { dispatch, handoff } = seedDispatch('ok', manifestAbs);
    const logAbs = path.join(project.root, dispatch.log_path);
    writeFactsLog(logAbs, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [outputs.u1] },
      { unit_id: 'u2', result: 'done', outputs: [outputs.u2] },
    ]);

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const store = readOutcomes(manifestDir);
    const request = Object.values(store.requests)[0];
    expect(request.units.u1.disposition).toBe('complete');
    expect(request.units.u2.disposition).toBe('complete');
    expect(request.units.u1.attempts[0].attempt_id).toBe('uo-ok');
    expect(dispatchOf(dispatch.window_key)?.failure_evidence).toBeUndefined();
  });

  test('a retained prior DONE log never completes the retry attempt units', () => {
    // halt-record check.fix round 4 F6: admission allows a retry over a
    // blocked attempt's DONE log, and a read-only retry destination keeps
    // that file on disk. Nothing in it is this run's product: the retry
    // records its own attempt unresolved, and unfinishedUnits still selects
    // the unit for the next batch instead of dropping it off the prior
    // attempt's success.
    const { manifestAbs, manifestDir, outputs } = writeLaneManifest('stale');
    const { dispatch, handoff } = seedDispatch('stale', manifestAbs);
    const logAbs = path.join(project.root, dispatch.log_path);
    writeFactsLog(logAbs, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [outputs.u1] },
      { unit_id: 'u2', result: 'done', outputs: [outputs.u2] },
    ]);
    const before = (dispatch.opened_at - 5000) / 1000;
    fs.utimesSync(logAbs, before, before);

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    expect(dispatchOf(dispatch.window_key)?.failure_evidence).toMatch(/^NO_LOG: log at .* predates this run/);
    const store = readOutcomes(manifestDir);
    const request = Object.values(store.requests)[0];
    expect(request.units.u1.disposition).toBe('unresolved');
    expect(request.units.u2.disposition).toBe('unresolved');
    const unfinished = unfinishedUnits(manifestDir, load(fs.readFileSync(manifestAbs, 'utf8')) as { units: unknown[] });
    expect(unfinished.has('u1'), 'u1 stays selected for the next batch').toBe(true);
    expect(unfinished.has('u2'), 'u2 stays selected for the next batch').toBe(true);
  });

  test('a killed run (no log on disk) still records every unit unresolved', () => {
    const { manifestAbs, manifestDir } = writeLaneManifest('killed');
    const { dispatch, handoff } = seedDispatch('killed', manifestAbs);

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    expect(dispatchOf(dispatch.window_key)?.failure_evidence).toMatch(/^NO_LOG: returned without its log/);
    const store = readOutcomes(manifestDir);
    const request = Object.values(store.requests)[0];
    expect(request.units.u1.disposition).toBe('unresolved');
    expect(request.units.u2.disposition).toBe('unresolved');
    expect(request.units.u1.attempts[0].attempt_id).toBe('uo-killed');
  });
});
