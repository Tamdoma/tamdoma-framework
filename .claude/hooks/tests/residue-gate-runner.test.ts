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
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache } from '../infrastructure/paths';
import {
  getPendingVerificationGate,
  listPendingVerificationGates,
  mutateHookStateStrict,
  readHookState
} from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { completeDispatch, recordLeftoverProblems, recordRunnerUnknown } from '../posttool/skill-completion';
import { readTriageProblems, recordAnswer, residueDisposition } from '../infrastructure/residue-triage';
import { readHookState } from '../infrastructure/hook-state';
import type { ParsedHandoff } from '../types';

const SKILL = 'test-residue-runner';
const SESSION = 'sess-residue-runner';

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

beforeAll(() => {
  project = createTempProjectRoot('residue-runner-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    ['---', 'name: ' + SKILL, 'version: "1.0.0"', 'description: "Fixture skill for residue runner"', 'argument-kind: handoff', 'output-type: log', '---', '', '# ' + SKILL, ''].join(NL)
  );
  markDir = path.join(project.root, '.temp', 'residue-marks');
  process.env.RESIDUE_MARK_DIR = markDir;
  process.chdir(project.root);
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

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: directHandoff(dispatch.log_path) });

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
    completeDispatch(first, { skillName: SKILL, argsPath: first.handoff_path, handoff: directHandoff(first.log_path) });
    expect(Object.keys(listPendingVerificationGates()).length).toBe(2);

    writeScript('flaky-b.ts', PASS_SCRIPT);
    const second = seedDispatch('rerun-second');
    writeLog(second.log_path, 'status: success', 'Coverage: complete');
    completeDispatch(second, { skillName: SKILL, argsPath: second.handoff_path, handoff: directHandoff(second.log_path) });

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
    expect(readTriageProblems().length).toBe(0);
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
      effortEvidence: { kind: 'fork', transcriptPath: path.join(project.root, 'missing-transcript.jsonl') }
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

  test('recordRunnerUnknown records one unknown problem', () => {
    recordRunnerUnknown(SKILL, 'build', 'boom');
    const problems = readTriageProblems().filter((problem) => problem.kind === 'unknown');
    expect(problems.length).toBe(1);
    expect(problems[0].acceptable).toBe(false);
    expect(problems[0].recommendation).toBe('fix');
    expect(problems[0].evidence).toContain('boom');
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
    completeDispatch(second, { skillName: SKILL, argsPath: second.handoff_path, handoff: directHandoff(second.log_path) });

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
    expect(unknowns[0].evidence).toContain('killed run');
  });

  test('checker problem binds unit artifacts; editing one voids acceptance', () => {
    const seed = seedManifestUnit('checker');
    writeScript('bind-fail.ts', FAIL_SCRIPT);
    writeGates([{ id: 'bind-fail', type: 'script', script: 'scripts/bind-fail.ts', blocking: true }]);
    const dispatch = seedDispatch('bind');
    writeLog(dispatch.log_path, 'status: success', 'Coverage: complete');
    const handoff = directHandoff(dispatch.log_path, { manifest_path: seed.manifestRel });
    (handoff as unknown as { work: unknown }).work = { items: [{ unit_id: 'u-bind' }] };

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
  completeDispatch(second, { skillName: SKILL, argsPath: second.handoff_path, handoff: h2 });
  expect(readTriageProblems().filter((item) => item.kind === 'checker')).toHaveLength(1);
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('void');
  recordAnswer(problem.problem_id, 'good enough', 'accept revised output', 'operator', { phase: 'direct-mode', enteredAt: null });
  expect(residueDisposition(readHookState(true), problem.problem_id).status).toBe('accepted');
});
