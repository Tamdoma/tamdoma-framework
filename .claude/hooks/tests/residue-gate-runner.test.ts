/**
 * Residue gate runner tests (plan D4, D5 delivery/execution sites).
 *
 * The runner records every failing check with full evidence, resolves
 * per-finding on pass, records leftover problems from residue logs, and
 * classifies failures: gates/residue/halt never become execution
 * hard-break facts.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { spawnSync } from 'child_process';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache } from '../infrastructure/paths';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { invalidateCache as invalidateSkillCache } from '../infrastructure/skill-registry';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import {
  getPendingVerificationGate,
  listPendingVerificationGates,
  mutateHookStateStrict,
  readHookState
} from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import type { HookStateData } from '../infrastructure/hook-state-core';
import { completeDispatch, recordLeftoverProblems } from '../posttool/skill-completion';
import { readTriageProblems, recordAnswer, residueDisposition } from '../infrastructure/residue-triage';
import type { ParsedHandoff } from '../types';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const gateRule = require('../infrastructure/enforcement/rules/verification-gate-failure').default;

const SKILL = 'test-residue-runner';
const SESSION = 'sess-residue-runner';
const SOURCE_ROOT = process.cwd();

let project: TempProjectRoot;
let skillDir = '';
let markDir = '';
let previousCwd = '';

const NL = String.fromCharCode(10);
const LONG_OUTPUT = 'E' + 'x'.repeat(3000);

const FAIL_SCRIPT = [
  "import * as fs from 'fs';",
  "import * as path from 'path';",
  "const dir = process.env.RESIDUE_MARK_DIR;",
  "if (dir) {",
  "  fs.mkdirSync(dir, { recursive: true });",
  "  const id = path.basename(__filename).replace(/\\.ts$/, '');",
  "  fs.writeFileSync(path.join(dir, id + '.txt'), 'ran');",
  "}",
  `process.stdout.write(${JSON.stringify(LONG_OUTPUT)});`,
  "process.exit(1);",
  ''
].join(NL);

const PASS_SCRIPT = [
  "import * as fs from 'fs';",
  "import * as path from 'path';",
  "const dir = process.env.RESIDUE_MARK_DIR;",
  "if (dir) {",
  "  fs.mkdirSync(dir, { recursive: true });",
  "  const id = path.basename(__filename).replace(/\\.ts$/, '');",
  "  fs.writeFileSync(path.join(dir, id + '.txt'), 'ran');",
  "}",
  "process.exit(0);",
  ''
].join(NL);

function writeScript(name: string, content: string): void {
  const scriptPath = path.join(skillDir, 'scripts', name);
  fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
  fs.writeFileSync(scriptPath, content);
}

// The runner the completer's consume reads: gates execute outside the
// hook under this dispatch's attempt identity, then completeDispatch
// consumes the attempt-bound records (consume-only semantics).
function runGates(dispatch: SkillDispatch, handoff: ParsedHandoff): void {
  const phase = typeof handoff.phase === 'string' ? handoff.phase : 'direct-mode';
  const result = executeVerificationGates({
    skillName: dispatch.skill,
    handoff,
    phase,
    attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
  });
  if (result.error !== null) throw new Error(`executeVerificationGates: ${result.error}`);
}

function writeGates(gates: Array<Record<string, unknown>>): void {
  fs.writeFileSync(
    path.join(skillDir, 'verification-gates.json'),
    JSON.stringify({ $schema: 'verification-gates-v1', skill: SKILL, gates }, null, 2)
  );
}

function marker(gate: string): string | null {
  const markerPath = path.join(markDir, gate + '.txt');
  return fs.existsSync(markerPath) ? fs.readFileSync(markerPath, 'utf8') : null;
}

function writeLog(logPath: string, statusLine: string, coverageLine: string): void {
  const absolute = path.join(project.root, logPath.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, ['---', 'skill: ' + SKILL, statusLine, '---', '', '# Execution Log', '', '## Summary', '', 'Did the thing.', '', coverageLine, ''].join(NL));
}

function seedDispatch(label: string): SkillDispatch {
  const handoffPath = '.spec/orchestrator/handoffs/residue-' + label + '.json';
  const logPath = '.spec/testing/logs/' + SKILL + '/residue-' + label + '.md';
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label,
    skill: SKILL,
    handoff_path: handoffPath,
    log_path: logPath,
    window_key: normalizeRepoRelative(handoffPath),
    opened_at: Date.now()
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function directHandoff(logPath: string, inputs: Record<string, string> = {}): ParsedHandoff {
  return {
    id: 'handoff-residue-direct',
    skill: SKILL,
    mode: 'direct',
    inputs,
    outputs: { log_path: logPath, deliverable_dir: '.spec/testing/deliv' }
  };
}

function seedManifestUnit(suffix: string): { manifestRel: string; unitRel: string; unitAbs: string } {
  const manifestRel = 'triage-bind-' + suffix + '/manifest.yaml';
  const unitRel = 'triage-bind-' + suffix + '/out/unit.txt';
  const unitAbs = path.join(project.root, unitRel);
  fs.mkdirSync(path.dirname(unitAbs), { recursive: true });
  fs.writeFileSync(unitAbs, 'v1-' + suffix);
  const manifestAbs = path.join(project.root, manifestRel);
  fs.mkdirSync(path.dirname(manifestAbs), { recursive: true });
  fs.writeFileSync(manifestAbs, 'blueprint: b\noutput_dir: triage-bind\nunits:\n  - unit_id: u-bind\n');
  const store = {
    schema_version: 1,
    requests: {
      'req-1': {
        phase: 'build',
        manifest_path: manifestRel,
        units: {
          'u-bind': {
            unit_id: 'u-bind', kind: 'ordinary', disposition: 'complete', request_id: 'req-1',
            attempt_id: 'a1', artifact_revision: { [unitRel]: '' }, input_revision: 'in-1',
            evidence: { log_path: null, result: 'done', outputs: [], findings: [] },
            recorded_at: '2026-10-08T00:00:00.000Z', attempts: []
          }
        }
      }
    }
  };
  const sha = require('node:crypto').createHash('sha256').update(fs.readFileSync(unitAbs)).digest('hex');
  (store.requests['req-1'].units['u-bind'].artifact_revision as Record<string, string>)[unitRel] = sha;
  fs.writeFileSync(path.join(project.root, 'triage-bind-' + suffix, 'unit-outcomes.json'), JSON.stringify(store));
  return { manifestRel, unitRel, unitAbs };
}

function seedFailedUnitOutcome(manifestRel: string, unitId: string): void {
  const dir: string = path.dirname(path.join(project.root, manifestRel));
  const handoffPath: string = path.join(dir, 'seed-outcome.json');
  const logPath: string = path.join(dir, 'seed-outcome.md');
  fs.writeFileSync(handoffPath, JSON.stringify({ id: 'a1', skill: SKILL, inputs: { manifest_path: manifestRel }, work: { items: [{ unit_id: unitId }] } }));
  fs.writeFileSync(logPath, ['---', 'skill: ' + SKILL, 'result: PARTIAL', 'coverage:', '  residue:', '    - unfinished unit', 'units:', '  - unit_id: ' + unitId, '    result: failed', '    outputs: []', '    findings: [unfinished detail]', '---', ''].join(NL));
  const { evaluateAttempt: evaluate } = require('../../skills/_shared/scripts/unit-outcomes') as { evaluateAttempt: (handoff: string, log: string) => object[] };
  evaluate(handoffPath, logPath);
}

beforeAll(() => {
  project = createTempProjectRoot('residue-runner-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    ['---', 'name: ' + SKILL, 'version: "1.0.0"', 'description: "Fixture skill for residue runner"', 'argument-kind: handoff', 'output-type: log', 'inputs:', '  optional:', '    - key: project_path', '      type: path', '---', '', '# ' + SKILL, ''].join(NL)
  );
  markDir = path.join(project.root, '.temp', 'residue-marks');
  process.env.RESIDUE_MARK_DIR = markDir;
  process.chdir(project.root);
  // Bind this file's root: a prior file's cached root/registry would
  // otherwise resolve skills against a deleted temp root.
  resetRepoRootCache();
  invalidateSkillCache();
});

afterAll(() => {
  delete process.env.RESIDUE_MARK_DIR;
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(markDir, { recursive: true, force: true });
});

describe('residue gate runner', () => {
  test('two failing gates are both recorded with full untruncated output', () => {
    writeScript('fail-a.ts', FAIL_SCRIPT);
    writeScript('fail-b.ts', FAIL_SCRIPT);
    writeGates([
      { id: 'fail-a', type: 'script', script: 'scripts/fail-a.ts', blocking: true },
      { id: 'fail-b', type: 'script', script: 'scripts/fail-b.ts', blocking: true }
    ]);
    const dispatch = seedDispatch('two-fail');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');

    const handoff = directHandoff(dispatch.log_path);
    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    expect(marker('fail-a')).toBe('ran');
    expect(marker('fail-b')).toBe('ran');
    const gates = listPendingVerificationGates();
    expect(Object.keys(gates).length).toBe(2);
    for (const gate of Object.values(gates)) {
      expect(gate.output).toBe(LONG_OUTPUT);
      expect(gate.output.length).toBeGreaterThan(2000);
    }
    expect(readHookState(true).skill_dispatches?.[dispatch.window_key]?.failure_evidence).toMatch(/verification gate failed/);
    const problems = readTriageProblems().filter((problem) => problem.kind === 'checker');
    expect(problems.length).toBe(2);
    expect(problems.every((problem) => problem.recommendation === 'fix')).toBe(true);
    expect(problems.every((problem) => problem.evidence === LONG_OUTPUT)).toBe(true);
    // A failed gate is a checker complaint, never an execution hard break.
    expect(Object.values(readHookState(true).hard_breaks ?? {}).some((fact) => fact.boundary === 'execution')).toBe(false);
  });

  test('passing rerun resolves only its own gate findings', () => {
    writeScript('flaky-a.ts', FAIL_SCRIPT);
    writeScript('flaky-b.ts', FAIL_SCRIPT);
    writeGates([
      { id: 'flaky-a', type: 'script', script: 'scripts/flaky-a.ts', blocking: true },
      { id: 'flaky-b', type: 'script', script: 'scripts/flaky-b.ts', blocking: true }
    ]);
    const first = seedDispatch('rerun-first');
    writeLog(first.log_path, 'status: success', 'Coverage: complete');
    const firstHandoff = directHandoff(first.log_path);
    runGates(first, firstHandoff);
    completeDispatch(first, { skillName: SKILL, argsPath: first.handoff_path, handoff: firstHandoff });
    expect(Object.keys(listPendingVerificationGates()).length).toBe(2);

    writeScript('flaky-b.ts', PASS_SCRIPT);
    const second = seedDispatch('rerun-second');
    writeLog(second.log_path, 'status: success', 'Coverage: complete');
    const secondHandoff = directHandoff(second.log_path);
    runGates(second, secondHandoff);
    completeDispatch(second, { skillName: SKILL, argsPath: second.handoff_path, handoff: secondHandoff });

    const gates = listPendingVerificationGates();
    expect(Object.values(gates).map((gate) => gate.gateId)).toEqual(['flaky-a']);
    expect(getPendingVerificationGate()?.gateId).toBe('flaky-a');
  });

  test('binding-skipped gate runs nothing and records no problem', () => {
    writeScript('other-phase.ts', FAIL_SCRIPT);
    writeGates([{ id: 'other-phase', type: 'script', script: 'scripts/other-phase.ts', blocking: true, phases: ['some-other-phase'] }]);
    const dispatch = seedDispatch('skipped');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: directHandoff(dispatch.log_path) });

    expect(marker('other-phase')).toBeNull();
    expect(getPendingVerificationGate()).toBeNull();
    // The skipped gate records nothing; the run's failing deliverable check
    // (missing .spec/testing/deliv) saves its own record per the brief.
    const problems = readTriageProblems();
    expect(problems.length).toBe(1);
    expect(problems[0].obligation).toBe('.spec/testing/deliv');
    expect(readHookState(true).skill_dispatches?.[dispatch.window_key]?.failure_evidence).toBeUndefined();
  });

  test('failed context delivery records a context-delivery fact, not an execution fact', () => {
    writeGates([]);
    const dispatch = seedDispatch('delivery');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');

    completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff: directHandoff(dispatch.log_path),
      effortEvidence: { kind: 'fork', transcriptPath: path.join(project.root, 'missing-transcript.jsonl'), agentId: null, sessionId: SESSION, lastAssistantMessage: null }
    });

    const facts = Object.values(readHookState(true).hard_breaks ?? {});
    expect(facts.some((fact) => fact.boundary === 'context-delivery')).toBe(true);
    expect(facts.some((fact) => fact.boundary === 'execution')).toBe(false);
    expect(readTriageProblems().some((problem) => problem.kind === 'hard-break' && problem.acceptable === false)).toBe(true);
  });

  test('residue log records leftover problems and no execution fact', () => {
    writeGates([]);
    const dispatch = seedDispatch('residue');
    writeLog(dispatch.log_path, 'status: partial', 'Coverage: residue: sidebar missing; cta stale');

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: directHandoff(dispatch.log_path) });

    const problems = readTriageProblems().filter((problem) => problem.kind === 'leftover');
    expect(problems.length).toBe(2);
    expect(problems.every((problem) => problem.recommendation === 'fix')).toBe(true);
    expect(problems.every((problem) => problem.acceptable)).toBe(true);
    expect(Object.values(readHookState(true).hard_breaks ?? {}).some((fact) => fact.boundary === 'execution')).toBe(false);
  });

  test('excluded-only gate failure retires without a triage problem', () => {
    const outRel = '.temp/retired-work/unit-x.md';
    const wsState = path.join(project.root, '.spec', 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(wsState), { recursive: true });
    fs.writeFileSync(wsState, ['---', 'workspace: proof', 'retired_designs:', '  - {path: ' + outRel + ', retired_at: "2026-10-08T00:00:00.000Z"}', '---', ''].join('\n'));
    writeScript('retire-fail.ts', FAIL_SCRIPT);
    writeGates([{ id: 'retire-fail', type: 'script', script: 'scripts/retire-fail.ts', blocking: true }]);
    const dispatch = seedDispatch('retire');
    const handoff = directHandoff(dispatch.log_path);
    (handoff as unknown as { work: unknown }).work = { items: [{ unit_id: 'unit-x', output_path: outRel }] };
    const handoffAbs = path.join(project.root, dispatch.handoff_path);
    fs.mkdirSync(path.dirname(handoffAbs), { recursive: true });
    fs.writeFileSync(handoffAbs, JSON.stringify(handoff));
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');

    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const state = readHookState(true);
    expect(state.retired_signals?.map((signal: { kind: string }) => signal.kind)).toEqual(['verification']);
    expect(state.pending_verification_gates ?? {}).toEqual({});
    expect(readTriageProblems().length).toBe(0);
    expect(state.skill_dispatches?.[dispatch.window_key]?.failure_evidence).toMatch(/verification gate failed/);
    expect(Object.keys(state.gate_runs ?? {}).length).toBe(1);
  });

  test('selection at the finding write boundary leaves no retired checker problem', () => {
    const workspaceDir: string = path.join(project.root, '.spec/workspaces/race');
    const rootState: string = path.join(project.root, '.spec/orchestrator/state.md');
    const priorState: Buffer | null = fs.existsSync(rootState) ? fs.readFileSync(rootState) : null;
    const variantsRel: string = '.spec/workspaces/race/deliverables/design/mockups/site';
    const variantsDir: string = path.join(project.root, variantsRel);
    const hookState: string = path.join(workspaceDir, 'orchestrator/.hook-state.json');
    fs.mkdirSync(path.dirname(rootState), { recursive: true });
    fs.mkdirSync(path.dirname(hookState), { recursive: true });
    fs.mkdirSync(variantsDir, { recursive: true });
    fs.writeFileSync(rootState, '---\nworkspace: race\n---\n');
    fs.writeFileSync(path.join(workspaceDir, 'orchestrator/state.md'), '---\nmode: blueprint\nblueprint: local-business-website\nphase: mockups\nworkflow_state: phase_active\nselection_log: []\n---\n');
    for (const variant of ['a', 'b']) {
      fs.writeFileSync(path.join(variantsDir, 'variant-' + variant + '.html'), '<html><body>' + variant + '</body></html>');
    }
    fs.writeFileSync(path.join(variantsDir, '_variant-assignments.yaml'), 'variants:\n  - id: a\n    path: variant-a.html\n  - id: b\n    path: variant-b.html\n');
    resetWorkspaceCache();
    writeScript('race-fail.ts', FAIL_SCRIPT);
    writeGates([{ id: 'race-fail', type: 'script', script: 'scripts/race-fail.ts', blocking: true }]);
    const dispatch: SkillDispatch = seedDispatch('selection-race');
    const handoff: ParsedHandoff = {
      ...directHandoff(dispatch.log_path),
      phase: 'mockups',
      work: { items: [{ unit_id: 'a', output_path: variantsRel + '/variant-a.html' }] }
    };
    const handoffAbs: string = path.join(project.root, dispatch.handoff_path);
    fs.mkdirSync(path.dirname(handoffAbs), { recursive: true });
    fs.writeFileSync(handoffAbs, JSON.stringify(handoff));
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');
    const unlink: typeof fs.unlinkSync = fs.unlinkSync;
    let selected: boolean = false;
    let selectionStatus: number | null | undefined;
    let selectionError: string | undefined;
    const release = spyOn(fs, 'unlinkSync').mockImplementation((file: fs.PathLike): void => {
      unlink(file);
      if (String(file) !== hookState + '.lock' || selected) return;
      const state: HookStateData = JSON.parse(fs.readFileSync(hookState, 'utf8'));
      if (!Object.values(state.pending_verification_gates ?? {}).some((gate) => gate.gateId === 'race-fail')) return;
      selected = true;
      const result = spawnSync('bun', [path.join(SOURCE_ROOT, '.claude/workflow/scripts/select-mockup.ts'),
        'select', 'variant-b.html', '--words', 'take B', '--variants-dir', variantsDir], {
        cwd: project.root, env: process.env, encoding: 'utf8', timeout: 30000
      });
      selectionStatus = result.status;
      selectionError = result.stderr;
    });
    runGates(dispatch, handoff);
    try {
      completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
      expect(selected).toBe(true);
      expect(selectionStatus, selectionError).toBe(0);
      const state: HookStateData = readHookState(true);
      expect(state.pending_verification_gates ?? {}).toEqual({});
      expect(state.triage_problems ?? {}).toEqual({});
      expect(state.residue_acceptances ?? {}).toEqual({});
      expect(state.retired_signals?.map((signal) => signal.kind)).toEqual(['verification']);
      expect(state.skill_dispatches?.[dispatch.window_key]?.failure_evidence).toMatch(/verification gate failed/);
      expect(Object.keys(state.gate_runs ?? {}).length).toBe(1);
    } finally {
      release.mockRestore();
      if (priorState === null) fs.rmSync(rootState);
      else fs.writeFileSync(rootState, priorState);
      fs.rmSync(workspaceDir, { recursive: true, force: true });
      resetWorkspaceCache();
    }
  });

  test('residue log records unknowns for applicable gates that never ran', () => {
    writeScript('skipped-a.ts', PASS_SCRIPT);
    writeScript('skipped-b.ts', PASS_SCRIPT);
    writeGates([
      { id: 'skipped-a', type: 'script', script: 'scripts/skipped-a.ts', blocking: true },
      { id: 'skipped-b', type: 'script', script: 'scripts/skipped-b.ts', blocking: true, phases: ['other-phase'] }
    ]);
    const dispatch = seedDispatch('skip-unknown');
    writeLog(dispatch.log_path, 'status: partial', 'Coverage: residue: sidebar missing');

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: directHandoff(dispatch.log_path) });

    expect(marker('skipped-a')).toBeNull();
    const unknowns = readTriageProblems().filter((problem) => problem.kind === 'unknown');
    expect(unknowns.length).toBe(1);
    expect(unknowns[0].location).toBe(`unknown:${SKILL}:skipped-a:direct-mode`);
    expect(unknowns[0].acceptable).toBe(false);
    expect(unknowns[0].recommendation).toBe('fix');
    expect(unknowns[0].evidence).toContain('skipped-a');
    // Skipped-check unknowns name an executable recovery command (D6).
    expect(unknowns[0].evidence).toContain('unrun:');
    expect(unknowns[0].evidence).toMatch(/run-verification-gates|recheck-completion/);
    expect(unknowns[0].dispatch).toBe(dispatch.window_key);
    expect(readTriageProblems().filter((problem) => problem.kind === 'leftover').length).toBe(1);
  });

  test('rerun that executes the gate clears its unknown', () => {
    writeScript('late-run.ts', PASS_SCRIPT);
    writeGates([{ id: 'late-run', type: 'script', script: 'scripts/late-run.ts', blocking: true }]);
    const first = seedDispatch('skip-then-run');
    writeLog(first.log_path, 'status: partial', 'Coverage: residue: sidebar missing');
    completeDispatch(first, { skillName: SKILL, argsPath: first.handoff_path, handoff: directHandoff(first.log_path) });
    expect(readTriageProblems().filter((problem) => problem.kind === 'unknown').length).toBe(1);

    const second = seedDispatch('skip-then-run-2');
    writeLog(second.log_path, 'status: success', 'Coverage: complete');
    const secondHandoff = directHandoff(second.log_path);
    runGates(second, secondHandoff);
    completeDispatch(second, { skillName: SKILL, argsPath: second.handoff_path, handoff: secondHandoff });

    expect(marker('late-run')).toBe('ran');
    expect(readTriageProblems().filter((problem) => problem.kind === 'unknown').length).toBe(0);
  });

  test('killed run records unknowns for applicable gates', () => {
    writeScript('killed-gate.ts', PASS_SCRIPT);
    writeGates([{ id: 'killed-gate', type: 'script', script: 'scripts/killed-gate.ts', blocking: true }]);
    const dispatch = seedDispatch('killed-unknown');

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: directHandoff(dispatch.log_path) });

    expect(marker('killed-gate')).toBeNull();
    const unknowns = readTriageProblems().filter((problem) => problem.kind === 'unknown');
    expect(unknowns.length).toBe(1);
    expect(unknowns[0].evidence).toContain('NO_LOG');
  });

  test('checker problem binds unit artifacts; editing one voids acceptance', () => {
    const seed = seedManifestUnit('checker');
    writeScript('bind-fail.ts', FAIL_SCRIPT);
    writeGates([{ id: 'bind-fail', type: 'script', script: 'scripts/bind-fail.ts', blocking: true }]);
    const dispatch = seedDispatch('bind');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');
    const handoff = directHandoff(dispatch.log_path, { manifest_path: seed.manifestRel });
    (handoff as unknown as { work: unknown }).work = { items: [{ unit_id: 'u-bind' }] };

    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const problems = readTriageProblems().filter((problem) => problem.kind === 'checker');
    expect(problems.length).toBe(1);
    expect(problems[0].dispatch).toBe(dispatch.window_key);
    expect(Object.keys(problems[0].bindings?.artifacts ?? {})).toContain(seed.unitRel);
    expect(problems[0].bindings?.attempt?.id).toBe('handoff-residue-direct');
    recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'direct-mode', enteredAt: null });
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
    fs.writeFileSync(seed.unitAbs, 'v2-changed');
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
  });

  test('leftover unit findings bind that unit only', () => {
    const seed = seedManifestUnit('leftover');
    writeGates([]);
    const dispatch = seedDispatch('bind-leftover');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');
    const handoff = directHandoff(dispatch.log_path, { manifest_path: seed.manifestRel });
    (handoff as unknown as { work: unknown }).work = { items: [{ unit_id: 'u-bind' }] };
    const logAbs = path.join(project.root, dispatch.log_path.replace(/^\/+/, ''));
    fs.writeFileSync(logAbs, ['---', 'skill: ' + SKILL, 'result: DONE', 'coverage: complete', 'units:', '  - unit_id: u-bind', '    result: done', '    findings:', '      - rough edge', '---', '', '# log', ''].join('\n'));

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const problems = readTriageProblems().filter((problem) => problem.kind === 'leftover');
    expect(problems.length).toBe(1);
    expect(problems[0].obligation).toBe('u-bind');
    expect(Object.keys(problems[0].bindings?.artifacts ?? {})).toEqual([seed.unitRel]);
    recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'direct-mode', enteredAt: null });
    fs.writeFileSync(seed.unitAbs, 'v2-changed');
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
  });

  function seedProject(label: string): { projectPath: string; distRoot: string; indexAbs: string } {
    const projectPath = path.join(project.root, 'site-' + label);
    const distRoot = path.join(projectPath, 'dist');
    fs.mkdirSync(distRoot, { recursive: true });
    const distTarget = path.join(project.root, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js');
    if (!fs.existsSync(distTarget)) {
      fs.mkdirSync(path.dirname(distTarget), { recursive: true });
      fs.copyFileSync(
        path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js'),
        distTarget
      );
    }
    const indexAbs = path.join(distRoot, 'index.html');
    fs.writeFileSync(indexAbs, '<html>build ' + label + '</html>');
    return { projectPath, distRoot, indexAbs };
  }

  function publishBuild(seed: { projectPath: string; distRoot: string }, buildId: string): void {
    fs.writeFileSync(path.join(seed.projectPath, '.build-published.json'), JSON.stringify({
      site: 'https://example.com', base: '/', built_root: seed.distRoot, build_id: buildId,
      built_at: new Date().toISOString(), routes: ['/']
    }, null, 2));
    fs.writeFileSync(path.join(seed.distRoot, '.build-origin.json'), JSON.stringify({ build_id: buildId }, null, 2));
  }

  test('dist-using gate binds the published build; edited output voids acceptance', () => {
    const seed = seedProject('bind');
    writeScript('build-check.ts', FAIL_SCRIPT);
    writeGates([{ id: 'build-check', type: 'script', script: 'scripts/build-check.ts', blocking: true, args: ['${project_path}', '${dist_root}'] }]);
    const dispatch = seedDispatch('build-bind');
    publishBuild(seed, 'build-1');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');
    const handoff = directHandoff(dispatch.log_path, { project_path: seed.projectPath });

    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const problems = readTriageProblems().filter((problem) => problem.kind === 'checker');
    expect(problems.length).toBe(1);
    expect(problems[0].bindings?.build?.root).toBe(seed.distRoot);
    expect(problems[0].bindings?.build?.build_id).toBe('build-1');
    recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'direct-mode', enteredAt: null });
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
    fs.writeFileSync(seed.indexAbs, '<html>edited</html>');
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
  });

  test('checker binds evaluator request scope; new manifest revision voids', () => {
    const dir = 'triage-eval-scope';
    const manifestRel = dir + '/manifest.yaml';
    const manifestAbs = path.join(project.root, manifestRel);
    fs.mkdirSync(path.dirname(manifestAbs), { recursive: true });
    const manifestBody = 'blueprint: b\noutput_dir: /\nunits:\n  - unit_id: u-eval\n';
    fs.writeFileSync(manifestAbs, manifestBody);
    const { requestIdFor: ridFor } = require('../../skills/_shared/scripts/unit-outcomes') as { requestIdFor: (m: unknown) => string };
    const rid = ridFor({ blueprint: 'b', output_dir: '/', units: [{ unit_id: 'u-eval' }] });
    seedFailedUnitOutcome(manifestRel, 'u-eval');
    writeScript('eval-fail.ts', FAIL_SCRIPT);
    writeGates([{ id: 'eval-fail', type: 'script', script: 'scripts/eval-fail.ts', blocking: true }]);
    const dispatch = seedDispatch('eval-scope');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');
    const handoff = directHandoff(dispatch.log_path, { manifest_path: manifestRel });
    (handoff as unknown as { work: unknown }).work = { items: [{ unit_id: 'u-eval' }] };

    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const problems = readTriageProblems().filter((problem) => problem.kind === 'checker');
    expect(problems.length).toBe(1);
    expect(problems[0].bindings?.evaluator?.request_id).toBe(rid);
    recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'direct-mode', enteredAt: null });
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
    fs.writeFileSync(manifestAbs, manifestBody + '  - unit_id: u-new\n');
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
    fs.writeFileSync(manifestAbs, manifestBody);
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
    fs.writeFileSync(path.join(project.root, dir, 'unit-outcomes.json'), JSON.stringify({ schema_version: 1, requests: { [rid]: { phase: 'build', manifest_path: manifestRel, units: {} } } }));
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
    fs.rmSync(path.join(project.root, dir, 'unit-outcomes.json'));
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
  });

  test('c1: accepted complaint survives input-manifest byte edits and admits other skills', () => {
    const dir = 'triage-c1-scope';
    const manifestRel = dir + '/manifest.yaml';
    const manifestAbs = path.join(project.root, manifestRel);
    fs.mkdirSync(path.dirname(manifestAbs), { recursive: true });
    const manifestBody = 'blueprint: b\noutput_dir: /\nunits:\n  - unit_id: u-c1\n';
    fs.writeFileSync(manifestAbs, manifestBody);
    const { requestIdFor: ridFor } = require('../../skills/_shared/scripts/unit-outcomes') as { requestIdFor: (m: unknown) => string };
    const rid = ridFor({ blueprint: 'b', output_dir: '/', units: [{ unit_id: 'u-c1' }] });
    seedFailedUnitOutcome(manifestRel, 'u-c1');
    writeScript('c1-fail.ts', FAIL_SCRIPT);
    writeGates([{ id: 'c1-fail', type: 'script', script: 'scripts/c1-fail.ts', blocking: true }]);
    const dispatch = seedDispatch('c1-scope');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');
    const handoff = directHandoff(dispatch.log_path, { manifest_path: manifestRel });
    (handoff as unknown as { work: unknown }).work = { items: [{ unit_id: 'u-c1' }] };

    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const problems = readTriageProblems().filter((problem) => problem.kind === 'checker');
    expect(problems.length).toBe(1);
    // The evaluator binding survives the manifest-write removal: the scope
    // proof the unit outcomes store carries still pins the acceptance.
    expect(problems[0].bindings?.evaluator?.request_id).toBe(rid);
    // The input manifest is no longer a currency binding of new complaints.
    expect(problems[0].bindings?.manifest).toBeUndefined();
    recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'direct-mode', enteredAt: null });
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
    // A comment-only edit changes the file bytes but not the parse tree, so
    // the evaluator request id and unit revisions stay identical and only
    // the manifest binding could void the acceptance.
    fs.writeFileSync(manifestAbs, manifestBody + '# operator notes below\n');
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
    const verdict = gateRule.run({
      tool: 'Skill', skillName: 'other-skill', subagentType: null, taskPrompt: null,
      handoffPath: null, handoff: null, skillPath: null, filePath: null, content: null, model: null, raw: {}
    }, { phase: 'pre' });
    expect(verdict.blocks.length).toBe(0);
  });

  test('leftover unit findings bind evaluator scope; new request voids', () => {
    const dir = 'triage-eval-left';
    const manifestRel = dir + '/manifest.yaml';
    const manifestAbs = path.join(project.root, manifestRel);
    fs.mkdirSync(path.dirname(manifestAbs), { recursive: true });
    const manifestBody = 'blueprint: b\noutput_dir: /\nunits:\n  - unit_id: u-lf\n';
    fs.writeFileSync(manifestAbs, manifestBody);
    const { requestIdFor: ridFor } = require('../../skills/_shared/scripts/unit-outcomes') as { requestIdFor: (m: unknown) => string };
    const rid = ridFor({ blueprint: 'b', output_dir: '/', units: [{ unit_id: 'u-lf' }] });
    seedFailedUnitOutcome(manifestRel, 'u-lf');
    const logPath = '.spec/testing/logs/' + SKILL + '/eval-left.md';
    const logAbs = path.join(project.root, logPath);
    fs.mkdirSync(path.dirname(logAbs), { recursive: true });
    fs.writeFileSync(logAbs, 'log bytes');
    recordLeftoverProblems(logPath, {
      skill: SKILL, outcome: 'PARTIAL',
      coverage: { kind: 'residue', obligations: ['rough edge remains'] },
      units: [{ unit_id: 'u-lf', result: 'failed', outputs: [], findings: ['rough edge'] }],
      inventory: [], local_plans: []
    }, 'build', {
      dispatchKey: null,
      handoff: { id: 'h-lf', inputs: { manifest_path: manifestRel }, work: { items: [{ unit_id: 'u-lf' }] } } as unknown as ParsedHandoff,
      handoffPath: null
    });
    const unitProblem = readTriageProblems().find((problem) => problem.obligation === 'u-lf')!;
    expect(unitProblem.bindings?.evaluator?.request_id).toBe(rid);
    recordAnswer(unitProblem.problem_id, 'good enough', 'ok', 'ivan', { phase: 'build', enteredAt: null });
    expect(residueDisposition(readHookState(), unitProblem.problem_id).status).toBe('accepted');
    fs.writeFileSync(manifestAbs, manifestBody + '  - unit_id: u-new\n');
    expect(residueDisposition(readHookState(), unitProblem.problem_id).status).toBe('void');
  });

  test('evidence gate on dist binds the build', () => {
    const seed = seedProject('evdist');
    const relRoot = 'site-evdist/dist';
    writeGates([{ id: 'ev-dist', type: 'evidence', blocking: true, evidence: { path: '${dist_root}/index.html', mustContain: ['no-such-token'] } }]);
    const dispatch = seedDispatch('ev-dist');
    // Deterministic build time: sampling built_at before opened_at straddles
    // a millisecond boundary ~1 run in 6, and builtAt < openedAt refuses
    // the binding. The build lands during the dispatch, never before it.
    fs.writeFileSync(path.join(seed.projectPath, '.build-published.json'), JSON.stringify({
      site: 'https://example.com', base: '/', built_root: relRoot, build_id: 'build-9',
      built_at: new Date(dispatch.opened_at + 1).toISOString(), routes: ['/']
    }));
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');
    const handoff = directHandoff(dispatch.log_path, { project_path: seed.projectPath });

    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const problems = readTriageProblems().filter((problem) => problem.kind === 'checker');
    expect(problems.length).toBe(1);
    expect(problems[0].bindings?.build?.root).toBe(relRoot);
    recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'direct-mode', enteredAt: null });
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
    fs.writeFileSync(path.join(seed.distRoot, 'index.html'), '<html>edited</html>');
    expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
  });

  test('gate without dist args binds no build; rebuild voids', () => {
    const seed = seedProject('nodist');
    writeScript('plain-check.ts', FAIL_SCRIPT);
    writeGates([{ id: 'plain-check', type: 'script', script: 'scripts/plain-check.ts', blocking: true }]);
    const dispatch = seedDispatch('nobuild');
    publishBuild(seed, 'build-1');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');
    const handoff = directHandoff(dispatch.log_path, { project_path: seed.projectPath });

    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const problems = readTriageProblems().filter((problem) => problem.kind === 'checker');
    expect(problems.length).toBe(1);
    expect(problems[0].bindings?.build).toBeUndefined();
  });

  test('recordLeftoverProblems saves residue obligations and unit findings', () => {
    const logPath = '.spec/testing/logs/' + SKILL + '/leftover-unit.md';
    const absolute = path.join(project.root, logPath);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, 'log bytes');
    recordLeftoverProblems(logPath, {
      skill: SKILL,
      outcome: 'PARTIAL',
      coverage: { kind: 'residue', obligations: ['sidebar missing'] },
      units: [{ unit_id: 'u1', result: 'failed', outputs: [], findings: ['assemble failed'] }],
      inventory: [],
      local_plans: []
    }, 'build');
    const problems = readTriageProblems().filter((problem) => problem.kind === 'leftover');
    expect(problems.length).toBe(2);
    expect(problems.map((problem) => problem.obligation).sort()).toEqual(['sidebar missing', 'u1']);
  });
});


test('B-F2: identical checker rerun cannot accept a changed artifact revision', () => {
  const artifactRel = 'rerun-acceptance/unit.txt';
  const artifactAbs = path.join(project.root, artifactRel);
  fs.mkdirSync(path.dirname(artifactAbs), { recursive: true });
  fs.writeFileSync(artifactAbs, 'v1');
  writeScript('repeat-fail.ts', FAIL_SCRIPT);
  writeGates([{ id: 'repeat-fail', type: 'script', script: 'scripts/repeat-fail.ts', blocking: true }]);
  const first = seedDispatch('accept-first');
  writeLog(first.log_path, 'status: success', 'Coverage: complete');
  const h1: ParsedHandoff = { ...directHandoff(first.log_path), work: { items: [{ unit_id: 'unit-1', output_path: artifactRel }] } };
  fs.mkdirSync(path.dirname(path.join(project.root, first.handoff_path)), { recursive: true });
  fs.writeFileSync(path.join(project.root, first.handoff_path), JSON.stringify(h1));
  runGates(first, h1);
  completeDispatch(first, { skillName: SKILL, argsPath: first.handoff_path, handoff: h1 });
  const problem = readTriageProblems().find((item) => item.kind === 'checker')!;
  recordAnswer(problem.problem_id, 'good enough', 'good enough', 'operator', { phase: 'direct-mode', enteredAt: null });
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('accepted');
  fs.writeFileSync(artifactAbs, 'v2');
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('void');
  const second = seedDispatch('accept-second');
  writeLog(second.log_path, 'status: success', 'Coverage: complete');
  const h2: ParsedHandoff = { ...directHandoff(second.log_path), work: h1.work };
  fs.writeFileSync(path.join(project.root, second.handoff_path), JSON.stringify(h2));
  runGates(second, h2);
  completeDispatch(second, { skillName: SKILL, argsPath: second.handoff_path, handoff: h2 });
  expect(readTriageProblems().filter((item) => item.kind === 'checker')).toHaveLength(1);
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('void');
  recordAnswer(problem.problem_id, 'good enough', 'accept revised output', 'operator', { phase: 'direct-mode', enteredAt: null });
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('accepted');
});


test.each(['failed', 'not_run'] as const)('B-F2: %s unit acceptance pins spec, context and attempt revisions', (result) => {
  const dir = path.join(project.root, 'input-currency-' + result);
  fs.mkdirSync(dir, { recursive: true });
  const spec = path.join(dir, 'requirements.txt');
  const context = path.join(dir, 'context.txt');
  fs.writeFileSync(spec, 'original requirements');
  fs.writeFileSync(context, 'original context');
  const manifest = path.join(dir, 'manifest.yaml');
  fs.writeFileSync(manifest, ['blueprint: b', 'output_dir: ' + dir, 'units:', '  - unit_id: u-currency', '    spec_path: ' + spec, '    context_paths: [' + context + ']'].join(NL));
  writeGates([]);
  const dispatch = seedDispatch('input-currency-' + result);
  const handoff: ParsedHandoff = { ...directHandoff(dispatch.log_path, { manifest_path: manifest }), work: { items: [{ unit_id: 'u-currency' }] } };
  const handoffAbs = path.join(project.root, dispatch.handoff_path);
  fs.mkdirSync(path.dirname(handoffAbs), { recursive: true });
  fs.writeFileSync(handoffAbs, JSON.stringify(handoff));
  const logAbs = path.join(project.root, dispatch.log_path);
  fs.mkdirSync(path.dirname(logAbs), { recursive: true });
  fs.writeFileSync(logAbs, ['---', 'skill: ' + SKILL, 'result: PARTIAL', 'coverage:', '  residue:', '    - unfinished unit', 'units:', '  - unit_id: u-currency', '    result: ' + result, '    outputs: []', '    findings: [unfinished detail]', '---', '', '# Execution Log', ''].join(NL));
  completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
  const problem = readTriageProblems().find((item) => item.obligation === 'u-currency')!;
  recordAnswer(problem.problem_id, 'good enough', 'accept original requirements', 'operator', { phase: 'direct-mode', enteredAt: null });
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('accepted');
  fs.writeFileSync(spec, 'revised requirements');
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('void');
  fs.writeFileSync(spec, 'original requirements');
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('accepted');
  fs.writeFileSync(context, 'revised context');
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('void');
  const retryPath = path.join(dir, 'retry.json');
  fs.writeFileSync(retryPath, JSON.stringify({ ...handoff, id: 'retry-input-currency' }));
  const { evaluateAttempt: evaluate } = require('../../skills/_shared/scripts/unit-outcomes') as { evaluateAttempt: (handoffPath: string, logPath: string) => object[] };
  evaluate(retryPath, dispatch.log_path);
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('void');
});
