/**
 * unit-verdict-blocks Test (criteria 1-6)
 *
 * A log-done unit that is not complete in the outcome store — and every
 * evaluator throw — blocks the completion verdict with the units and their
 * missing entries as evidence, without a hard break, ahead of the gate
 * classes: evaluateSkillCompletion never runs, nothing is step-committed or
 * progressed, and gateExcused cannot clear it. The same-attempt recheck is
 * the repair path: with the log unchanged or corrected it re-judges to
 * passed, step-commits every unit's outputs and the phase closes through
 * advance-phase. A blocked record over a DONE log admits re-dispatch.
 *
 * Drives the real admission (openDeclaredOutputAuthority), completion
 * (completeDispatch), gate executor (executeVerificationGates) and the
 * recheck-completion.ts / advance-phase.ts / pretool-skill.ts spawns against
 * a temp git repo; isolation follows phase-close-commit.test.ts.
 */

import { execFileSync, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { mutateHookStateStrict, readHookState, invalidateCache } from '../infrastructure/hook-state';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { recordAnswer, readTriageProblems } from '../infrastructure/residue-triage';
import { invalidateGitConfigCache } from '../infrastructure/git-config';
import { invalidateCache as invalidateSkillRegistry } from '../infrastructure/skill-registry';
import { openDeclaredOutputAuthority } from '../pretool/declared-output-window';
import { completeDispatch } from '../posttool/skill-completion';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import type { ParsedHandoff } from '../types';
import type { SkillDispatch } from '../infrastructure/hook-state';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const RECHECK_CLI = path.join(SOURCE_ROOT, '.claude/hooks/scripts/recheck-completion.ts');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const PRETOOL_CLI = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const SESSION = 'sess-uvb';
const SKILL = 'test-uvb-worker';
const GATED_SKILL = 'test-uvb-gated';
const BLUEPRINT = 'test-uvb-bp';
const PHASE = 'units';
const ENTERED_AT = 1;

const { readOutcomes } = require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');

let project: TempProjectRoot;
let previousCwd = '';
let handoffSeq = 0;

beforeAll(() => {
  project = createTempProjectRoot('unit-verdict-blocks-');
  resetRepoRootCache();
  resetWorkspaceCache();
  previousCwd = process.cwd();
  process.chdir(project.root);

  execFileSync('git', ['init', project.root], { stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: project.root, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: project.root, stdio: 'pipe' });
  fs.writeFileSync(path.join(project.root, 'README.md'), '# Test\n');
  execFileSync('git', ['add', '.'], { cwd: project.root, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'initial'], { cwd: project.root, stdio: 'pipe' });

  fs.mkdirSync(path.dirname(specPath('orchestrator', 'git-config.yaml')), { recursive: true });
  fs.writeFileSync(specPath('orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: true\n');
  invalidateGitConfigCache();

  for (const name of [SKILL, GATED_SKILL]) {
    const skillDir = path.join(project.root, '.claude', 'skills', name);
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: ' + name + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + name + '\n'
    );
  }
  const gatedDir = path.join(project.root, '.claude', 'skills', GATED_SKILL);
  fs.mkdirSync(path.join(gatedDir, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(gatedDir, 'scripts', 'gate-fail.ts'), "process.stdout.write('uvb gate failed');\nprocess.exit(1);\n");
  fs.writeFileSync(
    path.join(gatedDir, 'verification-gates.json'),
    JSON.stringify({ $schema: 'verification-gates-v1', skill: GATED_SKILL, gates: [{ id: 'always-fail', type: 'script', blocking: true, script: 'scripts/gate-fail.ts', timeout_ms: 15000 }] }, null, 2)
  );

  fs.mkdirSync(path.join(project.root, '.claude', 'schemas'), { recursive: true });
  for (const schema of fs.readdirSync(path.join(SOURCE_ROOT, '.claude', 'schemas'))) {
    fs.copyFileSync(path.join(SOURCE_ROOT, '.claude', 'schemas', schema), path.join(project.root, '.claude', 'schemas', schema));
  }

  const pkgDir = path.join(project.root, '.claude', 'workspaces', 'global');
  fs.mkdirSync(path.join(pkgDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', BLUEPRINT + '.md'),
    '---\nname: ' + BLUEPRINT + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: test-uvb/\nplanning_root: .spec/workspaces/global/\nphases:\n  - name: units\n    skill: ' + SKILL + '\n    parallelizable: true\n  - name: after\n    skill: ' + SKILL + '\n---\n\n# ' + BLUEPRINT + '\n'
  );
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
  resetRepoRootCache();
  invalidateGitConfigCache();
});

beforeEach(() => {
  resetHookState();
  invalidateSkillRegistry();
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
  fs.rmSync(specPath('orchestrator', 'effort-evidence.jsonl'), { force: true });
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'session-lease.json')), { recursive: true });
  fs.writeFileSync(specPath('orchestrator', 'session-lease.json'), JSON.stringify({ session_id: SESSION, last_seen: Date.now() }));
});

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: project.root, encoding: 'utf8' }).replace(/\n$/, '');
}

function write(rel: string, content: string): void {
  const abs = path.join(project.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function writeBlueprintState(phase: string, index: number): void {
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'state.md')), { recursive: true });
  fs.writeFileSync(
    specPath('orchestrator', 'state.md'),
    '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\nphase: ' + phase +
    '\ncurrent_phase_index: ' + index + '\nphase_entered_at: ' + ENTERED_AT + '\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n'
  );
}

function readStatePhase(): string {
  const content = fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8');
  return (content.match(/^phase: (.+)$/m) ?? [])[1] ?? '';
}

interface UnitFixture {
  handoff: ParsedHandoff;
  rel: string;
  manifestRel: string;
  laneRel: string;
  out1: string;
  out2: string;
  logRel: string;
}

// One manifest-bearing batch handoff: units u1/u2 whose declared artifact is
// out/u1.md resp. out/u2.md under the lane root, spelled repo-relative in the
// log so the evaluator, the step commit and the recheck child resolve one
// path. The manifest and log paths follow the batch-lane repo-absolute
// spelling convention.
function makeUnitDispatch(label: string, skill: string = SKILL): UnitFixture {
  const n = ++handoffSeq;
  // Unit outputs live outside .spec/: the step-commit blocklist never
  // commits .spec/-rooted paths, so criterion 2's commit proof needs real
  // repo territory. The handoff's deliverable_dir stays .spec/-rooted —
  // the output-path policy accepts nothing else — and the log does too.
  const laneRel = 'test-uvb-out/uvb-lane-' + label + '-' + n;
  const deliverableRel = '.spec/testing/deliverables/uvb-' + label + '-' + n;
  const manifestRel = '.spec/orchestrator/handoffs/uvb-' + label + '-' + n + '/manifest.yaml';
  const rel = '.spec/orchestrator/handoffs/uvb-' + label + '-' + n + '.json';
  const logRel = '/.spec/testing/logs/' + skill + '/2026-11-25-uvb-' + label + '-' + n + '.md';
  const out1 = laneRel + '/out/u1.md';
  const out2 = laneRel + '/out/u2.md';
  write(manifestRel, [
    'blueprint: ' + BLUEPRINT,
    'output_dir: /' + laneRel,
    'units:',
    '  - unit_id: u1',
    '    path: out/u1.md',
    '    status: pending',
    '  - unit_id: u2',
    '    path: out/u2.md',
    '    status: pending',
    '',
  ].join('\n'));
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'uvb-' + label + '-' + n,
    skill,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: PHASE,
    objective: 'Produce every unit the handoff carries.',
    inputs: { manifest_path: '/' + manifestRel },
    outputs: { log_path: logRel, deliverable_dir: '/' + deliverableRel },
    user_confirmation: { proceed: true },
    work: { items: [{ unit_id: 'u1', path: '/' + out1 }, { unit_id: 'u2', path: '/' + out2 }] },
  };
  write(rel, JSON.stringify(handoff, null, 2) + '\n');
  fs.mkdirSync(path.join(project.root, deliverableRel), { recursive: true });
  return { handoff: handoff as unknown as ParsedHandoff, rel, manifestRel, laneRel, out1, out2, logRel };
}

interface LogUnit {
  unit_id: string;
  result: 'done' | 'failed' | 'not_run';
  outputs?: string[];
  findings?: string[];
}

function writeFactsLog(logRel: string, skill: string, units: LogUnit[], residue: string[] = []): void {
  const fm = [
    'skill: ' + skill,
    'result: ' + (units.some((u) => u.result !== 'done') ? 'PARTIAL' : 'DONE'),
    ...(residue.length > 0
      ? ['coverage:', '  residue:', ...residue.map((r) => '    - ' + JSON.stringify(r))]
      : ['coverage: complete']),
    'units:',
    ...units.flatMap((u) => [
      '  - unit_id: ' + u.unit_id,
      '    result: ' + u.result,
      '    outputs: [' + (u.outputs ?? []).map((o) => JSON.stringify(o)).join(', ') + ']',
      '    findings: [' + (u.findings ?? []).map((f) => JSON.stringify(f)).join(', ') + ']',
    ]),
  ].join('\n');
  write(logRel, '---\n' + fm + '\n---\n\n# log\n');
}

function admit(fixture: UnitFixture): void {
  openDeclaredOutputAuthority(fixture.rel, fixture.handoff, {
    sessionId: SESSION,
    skillName: fixture.handoff.skill as string,
    toolUseId: 'tu-' + (++handoffSeq),
  });
}

function recordOf(fixture: UnitFixture): SkillDispatch {
  const record = readHookState(true).skill_dispatches?.[normalizeRepoRelative(fixture.rel)];
  expect(record, 'dispatch record for ' + fixture.rel).toBeDefined();
  return record!;
}

interface StoredRequest {
  manifest_path?: string;
  units: Record<string, { disposition: string; attempts: unknown[]; current?: boolean }>;
}

function storeRequest(fixture: UnitFixture): StoredRequest['units'] {
  const store = readOutcomes(path.join(project.root, path.dirname(fixture.manifestRel)));
  const request = Object.values(store.requests).find((candidate) =>
    (candidate as StoredRequest).manifest_path === '/' + fixture.manifestRel) as StoredRequest | undefined;
  expect(request, 'outcome store request for ' + fixture.manifestRel).toBeDefined();
  return request!.units;
}

function hardBreaksFor(windowKey: string): unknown[] {
  return readTriageProblems().filter((problem) => problem.kind === 'hard-break' && problem.dispatch === windowKey);
}

function dispatchFailureProblems(): { problem_id: string }[] {
  return readTriageProblems().filter((problem) => problem.obligation === 'dispatch-failure');
}

function runRecheck(record: SkillDispatch): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync('bun', [RECHECK_CLI, '--step', PHASE, '--session', record.session_id, '--window', record.window_key, '--opened_at', String(record.opened_at)], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') },
    cwd: project.root,
    encoding: 'utf8',
    timeout: 60000,
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function runAdvance(manifestRel: string): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync('bun', [ADVANCE_CLI, '--from', PHASE, '--manifest', '/' + manifestRel], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') },
    cwd: project.root,
    encoding: 'utf8',
    timeout: 60000,
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function runPretoolAdmission(fixture: UnitFixture): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync('bun', [PRETOOL_CLI], {
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: fixture.handoff.skill, args: fixture.rel },
    }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec'), TAMDOMA_TEST_MODE: 'true' },
    cwd: project.root,
    encoding: 'utf8',
    timeout: 30000,
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

describe('criterion 1: a directory output blocks the completion and names itself', () => {
  test('T-A: blocked verdict names the unit and the directory with the fix instruction; no hard break, no commit, no progression', () => {
    writeBlueprintState(PHASE, 0);
    const fixture = makeUnitDispatch('ta');
    admit(fixture);
    // u1's declared output is a directory; u2 delivered its file.
    fs.mkdirSync(path.join(project.root, fixture.out1), { recursive: true });
    write(fixture.out2, 'u2 body\n');
    writeFactsLog(fixture.logRel, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [fixture.out1] },
      { unit_id: 'u2', result: 'done', outputs: [fixture.out2] },
    ]);

    const line = completeDispatch(recordOf(fixture), { skillName: SKILL, argsPath: fixture.rel, handoff: fixture.handoff });

    expect(line ?? '', 'the operator-facing notice names the verdict code').toContain('UNIT_OUTCOMES');
    const record = recordOf(fixture);
    expect(record.completion_outcome).toBe('blocked');
    expect(record.failure_evidence ?? '', 'evidence names the unit and its disposition').toContain('unit u1 not complete (unresolved)');
    expect(record.failure_evidence ?? '', 'evidence names the directory with the fix instruction').toContain(fixture.out1 + ' is a directory, list its files');
    expect(record.failure_evidence ?? '', 'unit evidence stands ahead of every gate class').not.toContain('verification gate failed');
    expect(hardBreaksFor(record.window_key), 'no hard break on this path').toEqual([]);
    expect(record.verified_units ?? [], 'nothing verified').toEqual([]);
    expect(readHookState(true).step_commits ?? [], 'nothing step-committed').toEqual([]);
    expect(readStatePhase(), 'no progression').toBe(PHASE);
    const store = storeRequest(fixture);
    expect(store.u1.disposition, 'the defect unit is recorded unresolved').toBe('unresolved');
    expect(store.u2.disposition, 'every other unit is still recorded').toBe('complete');
  });
});

describe('criterion 3: a missing declared output blocks the completion', () => {
  test('T-B: blocked verdict names the unit and the missing path; no step commit, no progression', () => {
    writeBlueprintState(PHASE, 0);
    const fixture = makeUnitDispatch('tb');
    admit(fixture);
    // u1's output is simply absent; u2 delivered.
    write(fixture.out2, 'u2 body\n');
    writeFactsLog(fixture.logRel, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [fixture.out1] },
      { unit_id: 'u2', result: 'done', outputs: [fixture.out2] },
    ]);

    const line = completeDispatch(recordOf(fixture), { skillName: SKILL, argsPath: fixture.rel, handoff: fixture.handoff });

    expect(line ?? '').toContain('UNIT_OUTCOMES');
    const record = recordOf(fixture);
    expect(record.completion_outcome).toBe('blocked');
    expect(record.failure_evidence ?? '').toContain('unit u1 not complete (unresolved)');
    expect(record.failure_evidence ?? '').toContain(fixture.out1);
    expect(record.failure_evidence ?? '', 'a simply-missing output is not a directory finding').not.toContain('is a directory');
    expect(hardBreaksFor(record.window_key)).toEqual([]);
    expect(readHookState(true).step_commits ?? []).toEqual([]);
    expect(readStatePhase()).toBe(PHASE);
    expect(storeRequest(fixture).u1.disposition).toBe('unresolved');
  });
});

describe('criterion 4: an evaluator throw for another reason blocks with the thrown message', () => {
  test('T-C: an output path through a regular file blocks UNIT_OUTCOMES with the eval error, no hard break, nothing recorded', () => {
    writeBlueprintState(PHASE, 0);
    const fixture = makeUnitDispatch('tc');
    admit(fixture);
    // A regular file stands where the output directory must be: reading
    // u1's declared output raises ENOTDIR inside the evaluator.
    write(fixture.laneRel + '/out', 'a regular file, not a directory\n');
    write(fixture.laneRel + '/out2/u2.md', 'u2 body\n');
    writeFactsLog(fixture.logRel, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [fixture.out1] },
      { unit_id: 'u2', result: 'done', outputs: [fixture.out2] },
    ]);

    const line = completeDispatch(recordOf(fixture), { skillName: SKILL, argsPath: fixture.rel, handoff: fixture.handoff });

    expect(line ?? '').toContain('UNIT_OUTCOMES');
    const record = recordOf(fixture);
    expect(record.completion_outcome).toBe('blocked');
    expect(record.failure_evidence ?? '', 'the thrown evaluator message is the evidence').toContain('unit-outcomes eval error: ');
    expect(record.failure_evidence ?? '').toContain('ENOTDIR');
    expect(hardBreaksFor(record.window_key), 'no hard break on the throw path either').toEqual([]);
    expect(readHookState(true).step_commits ?? []).toEqual([]);
    expect(readStatePhase()).toBe(PHASE);
    expect(fs.existsSync(path.join(project.root, fixture.laneRel, 'unit-outcomes.json')), 'nothing is recorded').toBe(false);
  });
});

describe('criterion 2 gateExcused arm: an excused gate finding cannot clear a unit outcome block', () => {
  test('T-H: an excused gate arm passes without a unit defect; the same completion with a unit defect blocks UNIT_OUTCOMES', () => {
    writeBlueprintState(PHASE, 0);
    const fixture = makeUnitDispatch('th', GATED_SKILL);

    const completeOnce = (): void => {
      admit(fixture);
      writeFactsLog(fixture.logRel, GATED_SKILL, [
        { unit_id: 'u1', result: 'done', outputs: [fixture.out1] },
        { unit_id: 'u2', result: 'done', outputs: [fixture.out2] },
      ]);
      const record = recordOf(fixture);
      executeVerificationGates({
        skillName: GATED_SKILL,
        handoff: fixture.handoff,
        phase: PHASE,
        attempt: { session: record.session_id, window_key: record.window_key, opened_at: record.opened_at },
      });
      completeDispatch(recordOf(fixture), { skillName: GATED_SKILL, argsPath: fixture.rel, handoff: fixture.handoff });
    };

    // First attempt: outputs delivered, the gate fails, the verdict blocks on
    // the gate finding alone (no unit outcome defect exists).
    write(fixture.out1, 'u1 body\n');
    write(fixture.out2, 'u2 body\n');
    completeOnce();
    expect(recordOf(fixture).failure_evidence ?? '', 'control: the unexcused gate failure blocks first').toContain('verification gate failed: always-fail');

    // The operator accepts the finding; a re-dispatch of the same handoff
    // re-derives the same accepted-current finding, so gateExcused engages
    // and the completion passes with no unit defect in play.
    const finding = readTriageProblems().find((problem) => problem.kind === 'checker');
    expect(finding, 'the gate finding is recorded').toBeDefined();
    recordAnswer(finding!.problem_id, 'good enough', 'ok', 'operator', { phase: PHASE, enteredAt: ENTERED_AT });
    completeOnce();
    expect(recordOf(fixture).completion_outcome, 'control: the excused gate arm passes without a unit defect').toBe('passed');

    // Now a unit outcome defect exists: the same excused findings are in
    // play and gateExcused must not clear the block.
    fs.rmSync(path.join(project.root, fixture.out1));
    fs.mkdirSync(path.join(project.root, fixture.out1), { recursive: true });
    completeOnce();
    const after = recordOf(fixture);
    expect(after.completion_outcome).toBe('blocked');
    expect(after.failure_evidence ?? '', 'the unit evidence leads the record').toMatch(/^unit u1 not complete/);
    expect(after.failure_evidence ?? '', 'the directory finding names itself').toContain('is a directory, list its files');
  });
});

describe('criterion 6: a delivered missing output under an unchanged log closes through recheck', () => {
  test('T-E: recheck on the blocked record prints completed and the store reads the unit complete', () => {
    writeBlueprintState(PHASE, 0);
    const fixture = makeUnitDispatch('te');
    admit(fixture);
    write(fixture.out2, 'u2 body\n');
    writeFactsLog(fixture.logRel, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [fixture.out1] },
      { unit_id: 'u2', result: 'done', outputs: [fixture.out2] },
    ]);
    completeDispatch(recordOf(fixture), { skillName: SKILL, argsPath: fixture.rel, handoff: fixture.handoff });
    expect(recordOf(fixture).completion_outcome).toBe('blocked');
    expect(storeRequest(fixture).u1.disposition).toBe('unresolved');

    // The worker delivers the missing output; the log bytes stay identical.
    write(fixture.out1, 'u1 delivered after the block\n');
    const recheck = runRecheck(recordOf(fixture));
    expect(recheck.status, 'recheck exits clean: ' + recheck.stderr + recheck.stdout).toBe(0);
    expect(recheck.stdout, 'recheck prints the completed verdict').toContain('completed');
    expect(recordOf(fixture).completion_outcome).toBe('passed');
    expect(storeRequest(fixture).u1.disposition).toBe('complete');
  });
});

describe('criterion 2: the corrected same-attempt recheck commits every unit output and the phase closes', () => {
  test('T-I1: corrected log recheck prints completed, step commit holds the outputs, advance-phase closes the phase', () => {
    writeBlueprintState(PHASE, 0);
    const fixture = makeUnitDispatch('ti1');
    // font2 is the F5 shape, set up before admission: a tracked file the
    // operator edited before the dispatch and the worker preserves — its
    // prior bytes must stay in HEAD and the edit must stay local, while the
    // newly written font1 must reach the step commit.
    const font1 = fixture.laneRel + '/out/u1-assets/font1.woff2';
    const font2 = fixture.laneRel + '/out/u1-assets/font2.woff2';
    write(font2, 'font2 original\n');
    git(['add', font2]);
    git(['commit', '-m', 'fixture: tracked font2']);
    write(font2, 'font2 operator edit\n');
    admit(fixture);
    write(fixture.out2, 'u2 body\n');
    // u1 is the #875 package shape: the unit's work item declares one file
    // while the run also wrote a package file beside it — the design repair's
    // font next to its manifest.json — written inside the dispatch window.
    write(fixture.out1, 'u1 body\n');
    write(font1, 'font bytes\n');
    // The first log is the #875 shape verbatim: it lists a directory among
    // u1's outputs — the package folder beside the work-item file — so the
    // completion blocks on the directory; the correction lists the files.
    const u1Assets = fixture.laneRel + '/out/u1-assets';
    writeFactsLog(fixture.logRel, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [u1Assets] },
      { unit_id: 'u2', result: 'done', outputs: [fixture.out2] },
    ]);
    completeDispatch(recordOf(fixture), { skillName: SKILL, argsPath: fixture.rel, handoff: fixture.handoff });
    expect(recordOf(fixture).completion_outcome).toBe('blocked');
    expect(dispatchFailureProblems().length, 'the unattributed failure problem is recorded for the operator').toBeGreaterThan(0);

    // The log is corrected to list every file the unit wrote, both package
    // files included; the bytes themselves never move.
    writeFactsLog(fixture.logRel, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [fixture.out1, font1, font2] },
      { unit_id: 'u2', result: 'done', outputs: [fixture.out2] },
    ]);
    const recheck = runRecheck(recordOf(fixture));
    expect(recheck.status, 'recheck exits clean: ' + recheck.stderr + recheck.stdout).toBe(0);
    expect(recheck.stdout).toContain('completed');
    expect(recordOf(fixture).completion_outcome).toBe('passed');
    expect(storeRequest(fixture).u1.disposition).toBe('complete');
    expect(dispatchFailureProblems(), 'the passing completion clears the leftover failure evidence').toEqual([]);

    // The step commit holds every output the dispatch produced — the
    // package file as well as the declared work items: the only bytes left
    // uncommitted are the pre-dispatch edit, which stays local by the
    // ownership contract.
    expect(git(['status', '--porcelain', '-uall', '--', fixture.laneRel]), 'step commit holds the unit outputs, the pre-dispatch edit stays local').toBe(' M ' + font2);
    expect(git(['show', 'HEAD:' + fixture.out1]), 'u1 bytes committed').toBe('u1 body');
    expect(git(['show', 'HEAD:' + font1]), 'package file committed').toBe('font bytes');
    expect(git(['show', 'HEAD:' + font2]), 'the pre-dispatch edit never enters the step commit').toBe('font2 original');
    expect(
      fs.readFileSync(path.join(project.root, font2), 'utf8'),
      'the operator edit stays local in the working tree',
    ).toBe('font2 operator edit\n');
    expect(git(['show', 'HEAD:' + fixture.out2]), 'u2 bytes committed').toBe('u2 body');

    const advance = runAdvance(fixture.manifestRel);
    expect(advance.status, 'advance-phase closes: ' + advance.stderr + advance.stdout).toBe(0);
    expect(readStatePhase(), 'the phase closes').toBe('after');
  });

  test('T-J1: an edited sibling output under an unchanged log blocks the recheck instead of committing the drifted bytes', () => {
    // review-B F1: the missing output is delivered and an already proven
    // sibling's bytes are edited afterwards, the log untouched. The store
    // keeps the sibling's completing proof, so the unit is not complete and
    // the drifted bytes must never reach the step commit.
    writeBlueprintState(PHASE, 0);
    const fixture = makeUnitDispatch('tj1');
    admit(fixture);
    write(fixture.out2, 'u2 body\n');
    writeFactsLog(fixture.logRel, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [fixture.out1] },
      { unit_id: 'u2', result: 'done', outputs: [fixture.out2] },
    ]);
    completeDispatch(recordOf(fixture), { skillName: SKILL, argsPath: fixture.rel, handoff: fixture.handoff });
    expect(recordOf(fixture).completion_outcome).toBe('blocked');

    // u1's output lands; u2's bytes are edited afterwards. The log never moves.
    write(fixture.out1, 'u1 body\n');
    write(fixture.out2, 'u2 edited body\n');
    const recheck = runRecheck(recordOf(fixture));
    expect(recheck.status, 'a blocked replay exits 1: ' + recheck.stderr + recheck.stdout).toBe(1);
    expect(recheck.stdout, 'the recheck never prints completed').not.toContain('completed');
    expect(recordOf(fixture).completion_outcome, 'the drifted sibling blocks the recheck').toBe('blocked');
    const evidence = recordOf(fixture).failure_evidence ?? '';
    expect(evidence, 'the evidence names the drifted unit').toContain('unit u2');
    expect(evidence, 'the evidence names the drifted path').toContain('out/u2.md');
    const stored = storeRequest(fixture);
    expect(stored.u2.disposition, 'the completing proof stays recorded').toBe('complete');
    expect(stored.u2.current, 'the drifted proof reads not current').not.toBe(true);
    expect(git(['status', '--porcelain', '-uall', '--', fixture.laneRel]), 'nothing commits while the verdict disagrees with the store').not.toBe('');
  });

  test('T-K2: two concurrent batches sharing a nested parent commit only their own pages', () => {
    // review-B F6: the production content-writing phase splits one site's
    // pages across parallel batches whose disjoint files sit in one shared
    // nested directory (pages/). Widening either batch's scan to that
    // directory stamps it as an overlap and holds every page. Because no
    // unit owns its parent exclusively in this manifest, file-level
    // ownership must hold, and each completion commits only its own files.
    writeBlueprintState(PHASE, 0);
    const n = ++handoffSeq;
    const laneRel = 'test-uvb-out/uvb-lane-tk2-' + n;
    const manifestRel = '.spec/orchestrator/handoffs/uvb-tk2-' + n + '/manifest.yaml';
    write(manifestRel, [
      'blueprint: ' + BLUEPRINT,
      'output_dir: /' + laneRel,
      'units:',
      '  - unit_id: u1',
      '    path: pages/p1.md',
      '    status: pending',
      '  - unit_id: u2',
      '    path: pages/p2.md',
      '    status: pending',
      '',
    ].join('\n'));
    const makeBatch = (batch: number): UnitFixture => {
      const rel = '.spec/orchestrator/handoffs/uvb-tk2-' + n + '-b' + batch + '.json';
      const logRel = '/.spec/testing/logs/' + SKILL + '/2026-11-25-uvb-tk2-' + n + '-b' + batch + '.md';
      const deliverableRel = '.spec/testing/deliverables/uvb-tk2-' + n + '-b' + batch;
      const unitId = 'u' + batch;
      const page = laneRel + '/pages/p' + batch + '.md';
      const handoff: Record<string, unknown> = {
        $schema: 'handoff-v1',
        id: 'uvb-tk2-' + n + '-b' + batch,
        skill: SKILL,
        mode: 'blueprint',
        blueprint: BLUEPRINT,
        phase: PHASE,
        objective: 'Produce every unit the handoff carries.',
        inputs: { manifest_path: '/' + manifestRel },
        outputs: { log_path: logRel, deliverable_dir: '/' + deliverableRel },
        user_confirmation: { proceed: true },
        work: { items: [{ unit_id: unitId, path: '/' + page }] },
      };
      write(rel, JSON.stringify(handoff, null, 2) + '\n');
      fs.mkdirSync(path.join(project.root, deliverableRel), { recursive: true });
      return { handoff: handoff as unknown as ParsedHandoff, rel, manifestRel, laneRel, out1: page, out2: page, logRel };
    };
    const batch1 = makeBatch(1);
    const batch2 = makeBatch(2);
    admit(batch1);
    admit(batch2);
    write(batch1.out1, 'page one\n');
    write(batch2.out1, 'page two\n');
    writeFactsLog(batch1.logRel, SKILL, [{ unit_id: 'u1', result: 'done', outputs: [batch1.out1] }]);
    const line1 = completeDispatch(recordOf(batch1), { skillName: SKILL, argsPath: batch1.rel, handoff: batch1.handoff });
    expect(line1, 'batch one completes: ' + (line1 ?? '')).toContain('passed');
    expect(recordOf(batch1).frozen?.filter((file) => file.state === 'hold') ?? [], 'no overlap holds on batch one').toEqual([]);
    expect(git(['show', 'HEAD:' + batch1.out1]), 'batch one commits its own page').toBe('page one');
    expect(
      fs.existsSync(path.join(project.root, '.git')) && git(['status', '--porcelain', '-uall', '--', batch2.out1]),
      'batch two page stays uncommitted',
    ).not.toBe('');

    writeFactsLog(batch2.logRel, SKILL, [{ unit_id: 'u2', result: 'done', outputs: [batch2.out1] }]);
    const line2 = completeDispatch(recordOf(batch2), { skillName: SKILL, argsPath: batch2.rel, handoff: batch2.handoff });
    expect(line2, 'batch two completes: ' + (line2 ?? '')).toContain('passed');
    expect(git(['show', 'HEAD:' + batch2.out1]), 'batch two commits its own page').toBe('page two');
  });

  test('T-J2: a primary failure keeps the unit evidence in the dispatch record', () => {
    // review-B F3: a PARTIAL batch log with residue coverage and a done unit
    // whose output is a directory blocks on the residue class, and the record
    // still names the unit defect the operator must repair.
    writeBlueprintState(PHASE, 0);
    const fixture = makeUnitDispatch('tj2');
    admit(fixture);
    const dirOut = fixture.laneRel + '/out/u1.md';
    fs.mkdirSync(path.join(project.root, dirOut), { recursive: true });
    write(fixture.out2, 'u2 partial body\n');
    writeFactsLog(fixture.logRel, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [dirOut] },
      { unit_id: 'u2', result: 'failed', findings: ['assemble exited non-zero'], outputs: [] },
    ], ['u2 failed: assemble exited non-zero']);
    completeDispatch(recordOf(fixture), { skillName: SKILL, argsPath: fixture.rel, handoff: fixture.handoff });
    const record = recordOf(fixture);
    expect(record.completion_outcome).toBe('blocked');
    const evidence = record.failure_evidence ?? '';
    expect(evidence, 'the primary failure stays in the record').toContain('residue coverage in log');
    expect(evidence, 'the unit defect is kept beside the primary failure').toContain('unit u1 not complete (unresolved)');
    expect(evidence, 'the directory entry survives').toContain('is a directory, list its files');
  });

  test('T-I0: a blocked record over its DONE log admits re-dispatch', () => {
    writeBlueprintState(PHASE, 0);
    const fixture = makeUnitDispatch('ti0');
    admit(fixture);
    write(fixture.out2, 'u2 body\n');
    writeFactsLog(fixture.logRel, SKILL, [
      { unit_id: 'u1', result: 'done', outputs: [fixture.out1] },
      { unit_id: 'u2', result: 'done', outputs: [fixture.out2] },
    ]);
    completeDispatch(recordOf(fixture), { skillName: SKILL, argsPath: fixture.rel, handoff: fixture.handoff });
    expect(recordOf(fixture).completion_outcome).toBe('blocked');
    expect(recordOf(fixture).failure_evidence ?? '', 'the record is blocked on the unit outcome, not another class').toContain('unit u1 not complete (unresolved)');

    // The DONE log is still on disk and uncorrected: the collision rule
    // stays out because the owning record is blocked, so the retry is
    // admitted over it.
    const admission = runPretoolAdmission(fixture);
    expect(admission.status, 're-dispatch admitted: ' + admission.stderr).toBe(0);
    expect(admission.stderr).not.toContain('log-collision');
    expect(admission.stderr).not.toContain('[tamdoma][BLOCK]');
  });
});
