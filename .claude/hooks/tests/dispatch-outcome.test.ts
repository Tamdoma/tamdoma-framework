/**
 * dispatch-outcome Test (phase-advance brief 3)
 *
 * - completeDispatch ordered outcome evaluator: killed run, residue coverage,
 *   HALT/status: failed, and failed verification gate each record
 *   failure_evidence via recordDispatchFailure and skip gates/progression;
 *   a clean run records none. Effort unverified defers with the admission
 *   opened_at and never lands in failure_evidence.
 * - bindDispatchAgent BindResult: blueprint records bind only when the record
 *   exists, is unclaimed, and matches session_id plus tool_use_id; rejections
 *   mutate nothing. Non-blueprint records keep bind/replace/create.
 * - Registry lifetime: blueprint admission refused over an unfinished record,
 *   completed records replaced; pruneSkillDispatches never deletes a
 *   blueprint record whose phase is current or in the current slot, and
 *   exempts all blueprint records when the current phase is indeterminable.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import {
  bindDispatchAgent,
  claimDispatch,
  listEffortFailures,
  mutateHookStateStrict,
  openDeclaredOutputWindow,
  readHookState
} from '../infrastructure/hook-state';
import { takeCompletionNotices, writeHookState } from '../infrastructure/hook-state';
import { leasePath } from '../infrastructure/session-lease';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { completeDispatch, completeDispatchResult } from '../posttool/skill-completion';
import { readTriageProblems } from '../infrastructure/residue-triage';
import type { ParsedHandoff } from '../types';

const SESSION = 'sess-outcome';
const SKILL = 'test-outcome-worker';
const GATED_SKILL = 'test-outcome-gated';
const EXPECTED = { model: 'claude-opus-5-5', effort: 'medium' };
const BLUEPRINT = 'test-bp';

let project: TempProjectRoot;
let previousCwd = '';

beforeAll(() => {
  project = createTempProjectRoot('dispatch-outcome-');
  resetWorkspaceCache();
  // skill.path is repo-relative; gate lookup resolves it against cwd.
  previousCwd = process.cwd();
  process.chdir(project.root);
  for (const name of [SKILL, GATED_SKILL]) {
    const skillDir = path.join(project.root, '.claude', 'skills', name);
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: ' + name + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + name + '\n'
    );
  }
  const gatedDir = path.join(project.root, '.claude', 'skills', GATED_SKILL);
  fs.writeFileSync(path.join(gatedDir, 'gate-fail.ts'), 'process.exit(1);\n');
  fs.writeFileSync(
    path.join(gatedDir, 'verification-gates.json'),
    JSON.stringify({ gates: [{ id: 'always-fail', type: 'script', script: 'gate-fail.ts', blocking: true }] })
  );

  fs.mkdirSync(path.join(project.root, '.claude', 'schemas'), { recursive: true });
  const sourceSchemas = path.resolve(__dirname, '..', '..', '..', '.claude', 'schemas');
  for (const schema of fs.readdirSync(sourceSchemas)) {
    fs.copyFileSync(path.join(sourceSchemas, schema), path.join(project.root, '.claude', 'schemas', schema));
  }

  const pkgDir = path.join(project.root, '.claude', 'workspaces', 'global');
  fs.mkdirSync(path.join(pkgDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', BLUEPRINT + '.md'),
    '---\nname: ' + BLUEPRINT + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: test-bp/\nplanning_root: .spec/workspaces/global/\nphases:\n  - name: phase-a\n    skill: ' + SKILL + '\n    checkpoint: false\n  - name: phase-b\n    skill: ' + SKILL + '\n    checkpoint: false\n  - name: phase-c\n    skill: ' + SKILL + '\n    checkpoint: false\n---\n\n# test-bp\n'
  );
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(specPath('orchestrator', 'effort-evidence.jsonl'), { force: true });
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
});

function stepCommits(): string[] {
  return readHookState(true).step_commits ?? [];
}

function dispatchOf(windowKey: string): SkillDispatch | undefined {
  return readHookState(true).skill_dispatches?.[windowKey];
}

function writeBlueprintState(phaseIndex: number): void {
  const phases = ['phase-a', 'phase-b', 'phase-c'];
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'state.md')), { recursive: true });
  fs.writeFileSync(
    specPath('orchestrator', 'state.md'),
    '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\nphase: ' + phases[phaseIndex] + '\ncurrent_phase_index: ' + phaseIndex + '\nphase_entered_at: 1\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n'
  );
}

function handoffOnDisk(rel: string, handoff: Record<string, unknown>): void {
  const abs = path.join(project.root, rel.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2) + '\n');
}

function writeBlueprintHandoff(rel: string, phase: string): void {
  handoffOnDisk(rel, {
    id: rel,
    skill: SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase,
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/' + SKILL + '/2026-11-12-bp.md' },
    user_confirmation: { proceed: true }
  });
}

function writeDirectHandoff(rel: string): void {
  handoffOnDisk(rel, {
    id: rel,
    skill: SKILL,
    mode: 'direct',
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/' + SKILL + '/2026-11-12-direct.md' },
    user_confirmation: { proceed: true }
  });
}

function seedDispatch(label: string, overrides: Partial<SkillDispatch> = {}): SkillDispatch {
  const handoffPath = '.spec/orchestrator/handoffs/outcome-' + label + '.json';
  const logPath = '.spec/testing/logs/' + SKILL + '/outcome-' + label + '.md';
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label,
    skill: SKILL,
    handoff_path: handoffPath,
    log_path: logPath,
    window_key: normalizeRepoRelative(handoffPath),
    expected_pin: EXPECTED,
    opened_at: Date.now() - 1000,
    ...overrides,
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function handoffFor(logPath: string): ParsedHandoff {
  return {
    id: 'handoff-' + logPath,
    skill: SKILL,
    mode: 'direct',
    inputs: {},
    outputs: { log_path: logPath },
  };
}

function writeLog(logPath: string, coverage: string, skill: string = SKILL): void {
  const absolute = path.join(project.root, logPath.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(
    absolute,
    '---\nskill: ' + skill + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: ' + coverage + '\n'
  );
}

describe('completeDispatch outcome evaluator', () => {
  test('successful blueprint advancement delivers one notice after its dispatch retires', () => {
    for (const background of [false, true]) {
      resetHookState();
      writeBlueprintState(0);
      const dispatch: SkillDispatch = seedDispatch('blueprint-notice', {
        expected_pin: undefined,
        ...(background ? { agent_id: 'blueprint-notice-agent' } : {})
      });
      writeBlueprintHandoff(dispatch.handoff_path, 'phase-a');
      const handoff: ParsedHandoff = JSON.parse(fs.readFileSync(path.join(project.root, dispatch.handoff_path), 'utf8'));
      writeLog(handoff.outputs.log_path as string, 'complete');
      fs.mkdirSync(path.dirname(leasePath()), { recursive: true });
      fs.writeFileSync(leasePath(), JSON.stringify({ session_id: SESSION, last_seen: Date.now() }));
      const beforeCompletion: ReturnType<typeof readHookState> = readHookState(true);

      const line: string | null = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

      expect(fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8')).toContain('phase: phase-b');
      expect(dispatchOf(dispatch.window_key)).toBeUndefined();
      writeHookState(beforeCompletion);
      expect(takeCompletionNotices(SESSION)).toEqual([line as string]);
      expect(takeCompletionNotices(SESSION)).toEqual([]);
    }
  });

  // halt-record: a returned-without-log run records the NO_LOG record; the
  // 'killed run' wording is retired for this shape (design interpretation).
  test('returned without its log records NO_LOG failure_evidence and skips progression', () => {
    const dispatch = seedDispatch('killed');
    const handoff = handoffFor(dispatch.log_path);

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    const stored = dispatchOf(dispatch.window_key);
    expect(stored?.failure_evidence).toMatch(/^NO_LOG: returned without its log/);
    expect(stored?.completed_at).not.toBeUndefined();
    expect(stepCommits()).toEqual([]);
    // halt-record check.fix F2: the operator must be handed the executable
    // recheck command on this ordinary no-gate completion path; red today
    // because the NO_LOG branch finalizes without recordUnattributedFailureProblem.
    const recovery = readTriageProblems().filter((problem) => problem.obligation === 'dispatch-failure');
    expect(recovery.length).toBe(1);
    expect(recovery[0]?.evidence).toContain('recheck with bun .claude/hooks/scripts/recheck-completion.ts');
  });

  test('a returned dispatch with no log and a terminal halt records NO_LOG evidence and surfaces the halt', () => {
    // halt-record check.fix round 5 F7: rendered-review prep can halt after
    // reading its handoff while unable to create its declared log. Both
    // facts must survive completion: the notice surfaces the halt the
    // operator must act on, and the record keeps the NO_LOG evidence with
    // the executable recheck hint every reader keys on. Red today: the
    // round 4 hoist skips the missing-log branch entirely, so the record
    // stores only the halt text with no recheck recovery.
    const dispatch = seedDispatch('haltnolog');

    const line = completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff: handoffFor(dispatch.log_path),
      terminalEvidence: 'HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: config drifted'
    });

    const stored = dispatchOf(dispatch.window_key);
    expect(stored?.failure_evidence).toMatch(/^NO_LOG: returned without its log/);
    expect(line ?? '', 'halt surfaced on the completion line').toContain('SATELLITE_CONFIG_SCHEMA_MISMATCH');
    const recovery = readTriageProblems().filter((problem) => problem.obligation === 'dispatch-failure');
    expect(recovery.length).toBe(1);
    expect(recovery[0]?.evidence).toContain('recheck with bun .claude/hooks/scripts/recheck-completion.ts');
  });

  test('residue coverage records failure_evidence and skips progression', () => {
    const dispatch = seedDispatch('residue');
    writeLog(dispatch.log_path, 'residue: header checks');

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: handoffFor(dispatch.log_path) });

    const stored = dispatchOf(dispatch.window_key);
    expect(stored?.failure_evidence).toMatch(/residue/);
    expect(stepCommits()).toEqual([]);
  });

  test('HALT terminal evidence records failure_evidence and skips progression', () => {
    const dispatch = seedDispatch('halt');
    writeLog(dispatch.log_path, 'complete');

    completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff: handoffFor(dispatch.log_path),
      terminalEvidence: 'HALT: MISSING_INPUT: [scope]'
    });

    const stored = dispatchOf(dispatch.window_key);
    expect(stored?.failure_evidence).toMatch(/HALT:/);
    expect(stepCommits()).toEqual([]);
  });

  test('status: failed records failure_evidence and skips progression', () => {
    const dispatch = seedDispatch('failed');
    writeLog(dispatch.log_path, 'complete');

    completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff: handoffFor(dispatch.log_path),
      toolOutput: 'Log: ' + dispatch.log_path + '\nstatus: failed'
    });

    expect(dispatchOf(dispatch.window_key)?.failure_evidence).toMatch(/status:\s*failed/i);
    expect(stepCommits()).toEqual([]);
  });

  test('failed verification gate records failure_evidence and skips progression', () => {
    const dispatch = seedDispatch('gated', { skill: GATED_SKILL });
    writeLog(dispatch.log_path, 'complete', GATED_SKILL);

    // Consume-only: the outside runner records the attempt-bound run the
    // completion consumes.
    const handoff = handoffFor(dispatch.log_path);
    const gateResult = executeVerificationGates({
      skillName: GATED_SKILL,
      handoff,
      phase: 'direct-mode',
      attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
    });
    if (gateResult.error !== null) throw new Error(`executeVerificationGates: ${gateResult.error}`);
    completeDispatch(dispatch, { skillName: GATED_SKILL, argsPath: dispatch.handoff_path, handoff });

    const stored = dispatchOf(dispatch.window_key);
    expect(stored?.failure_evidence).toMatch(/verification gate failed: always-fail/);
    expect(Object.values(readHookState(true).pending_verification_gates ?? {}).map((gate) => gate.gateId)).toEqual(['always-fail']);
    expect(stepCommits()).toEqual([]);
  });

  for (const status of ['', 'status: failed\n']) {
    test('FAILED facts block completion with ' + (status === '' ? 'no status' : 'failed status'), () => {
      const dispatch = seedDispatch('failed-facts', { expected_pin: undefined });
      delete dispatch.expected_pin;
      const absolute = path.join(project.root, dispatch.log_path.replace(/^\/+/, ''));
      fs.mkdirSync(path.dirname(absolute), { recursive: true });
      fs.writeFileSync(absolute, '---\nskill: ' + SKILL + '\nresult: FAILED\ncoverage: complete\n' + status + '---\nThe run failed.\n');

      completeDispatch(dispatch, {
        skillName: SKILL,
        argsPath: dispatch.handoff_path,
        handoff: handoffFor(dispatch.log_path),
        toolOutput: 'FAILED\nLog: ' + dispatch.log_path + '\nCoverage: complete'
      });

      expect(dispatchOf(dispatch.window_key)?.failure_evidence).toMatch(/FAILED/);
      expect(stepCommits()).toEqual([]);
    });
  }

  test('a retained prior FAILED log never outranks the current terminal halt', () => {
    // halt-record check.fix round 4 F6: a prep retry over a read-only prior
    // FAILED log keeps its own halt on stderr while the file keeps the
    // earlier attempt's halt. The file is no evidence of this run at all:
    // completion must surface the terminal HALT line, never the retained
    // log's different halt code.
    const dispatch = seedDispatch('stalehalt');
    const absolute = path.join(project.root, dispatch.log_path.replace(/^\/+/, ''));
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, '---\nskill: ' + SKILL + '\nresult: FAILED\ncoverage: complete\nhalt: SITEMAP_PAGE_MISSING\n---\nHALT: SITEMAP_PAGE_MISSING: prior run\n');
    const before = (dispatch.opened_at - 5000) / 1000;
    fs.utimesSync(absolute, before, before);

    const line = completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff: handoffFor(dispatch.log_path),
      terminalEvidence: 'HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: config drifted'
    });

    const stored = dispatchOf(dispatch.window_key);
    // The record keeps the missing-log evidence: this run wrote no usable
    // log, so every reader routes it as the no-log condition with its
    // recheck recovery. The retained log's halt never leaks, and the
    // current halt surfaces on the notice — both facts of round 5's F7.
    expect(stored?.failure_evidence).toMatch(/^NO_LOG: log at .* predates this run/);
    expect(stored?.failure_evidence).not.toMatch(/SITEMAP_PAGE_MISSING/);
    expect(line ?? '', 'current halt surfaced on the completion line').toContain('SATELLITE_CONFIG_SCHEMA_MISMATCH');
  });

  // halt-record: a FAILED log carrying a halt fact reports the halt code,
  // not LOG_RESULT_FAILED's generic wording.
  test('FAILED facts carrying a halt fact report the halt code', () => {
    const dispatch = seedDispatch('failed-facts', { expected_pin: undefined });
    delete dispatch.expected_pin;
    const absolute = path.join(project.root, dispatch.log_path.replace(/^\/+/, ''));
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, '---\nskill: ' + SKILL + '\nresult: FAILED\ncoverage: complete\nhalt: SITE_REVIEW_MISSING\n---\nHALT: SITE_REVIEW_MISSING: site-1 needs a fresh review\n');

    const line = completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff: handoffFor(dispatch.log_path),
      toolOutput: 'FAILED\nLog: ' + dispatch.log_path + '\nCoverage: complete'
    });

    expect(line ?? '', 'halt code surfaced on the completion line').toContain('SITE_REVIEW_MISSING');
    expect(dispatchOf(dispatch.window_key)?.failure_evidence).toMatch(/SITE_REVIEW_MISSING/);
    expect(stepCommits()).toEqual([]);
  });

  test('a log written before the dispatch opened reads as returned without its log', () => {
    // halt-record check.fix F4: a prep rerun that cannot overwrite a
    // read-only prior DONE log still halts with its own message, yet the
    // file on disk keeps reporting the earlier success. The log's write time
    // predating the dispatch's opened_at is the only evidence the file is not
    // this run's product, so completion must read it as no log — never as a
    // pass. Red today: the stale DONE passes the completion.
    const dispatch = seedDispatch('stalelog');
    writeLog(dispatch.log_path, 'complete');
    const absolute = path.join(project.root, dispatch.log_path.replace(/^\/+/, ''));
    const before = (dispatch.opened_at - 5000) / 1000;
    fs.utimesSync(absolute, before, before);

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: handoffFor(dispatch.log_path) });

    const stored = dispatchOf(dispatch.window_key);
    expect(stored?.failure_evidence).toMatch(/^NO_LOG: log at .* predates this run/);
    expect(stepCommits()).toEqual([]);
  });

  test('a recordless completion with a retained start time refuses a predating log and passes a fresh one', () => {
    // halt-record check.fix round 3: deferred progression completes without
    // a live dispatch record but carries the original admission time; the
    // same staleness rule must hold there or a read-only rerun passes off
    // the earlier DONE.
    const logPath = '.spec/testing/logs/' + SKILL + '/outcome-recordless.md';
    writeLog(logPath, 'complete');
    const absolute = path.join(project.root, logPath.replace(/^\/+/, ''));
    const retained = Date.now();
    const before = (retained - 5000) / 1000;
    fs.utimesSync(absolute, before, before);

    const blocked = completeDispatchResult(null, { skillName: SKILL, argsPath: '', handoff: handoffFor(logPath), opened_at: retained });
    expect(blocked.outcome).toBe('blocked');
    if (blocked.outcome !== 'blocked') throw new Error('expected blocked');
    expect(blocked.code).toBe('NO_LOG');
    expect(blocked.detail).toMatch(/predates this run/);

    const after = (retained + 5000) / 1000;
    fs.utimesSync(absolute, after, after);
    const fresh = completeDispatchResult(null, { skillName: SKILL, argsPath: '', handoff: handoffFor(logPath), opened_at: retained });
    expect(fresh.outcome).toBe('passed');
  });

  test('a recordless completion without any admission time never passes off a log', () => {
    // halt-record check.fix round 3: a completion with no live record and no
    // retained start time cannot prove the log is its own product — the
    // file may be a prior run's retained DONE — so it never passes off it,
    // while the file's own failure signals still report truthfully.
    const logPath = '.spec/testing/logs/' + SKILL + '/outcome-no-admission.md';
    writeLog(logPath, 'complete');

    const blocked = completeDispatchResult(null, { skillName: SKILL, argsPath: '', handoff: handoffFor(logPath) });
    expect(blocked.outcome).toBe('blocked');
    if (blocked.outcome !== 'blocked') throw new Error('expected blocked');
    expect(blocked.code).toBe('NO_LOG');
    expect(blocked.detail).toMatch(/cannot be verified as this run's/);
  });

  test('a log written after the dispatch opened stays the run evidence', () => {
    const dispatch = seedDispatch('freshlog');
    writeLog(dispatch.log_path, 'complete');
    const absolute = path.join(project.root, dispatch.log_path.replace(/^\/+/, ''));
    const after = (dispatch.opened_at + 5000) / 1000;
    fs.utimesSync(absolute, after, after);

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: handoffFor(dispatch.log_path) });

    expect(dispatchOf(dispatch.window_key)?.failure_evidence).toBeUndefined();
  });

  test('clean run records no failure_evidence and progresses', () => {
    const dispatch = seedDispatch('clean', { expected_pin: undefined });
    delete dispatch.expected_pin;
    writeLog(dispatch.log_path, 'complete');

    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: handoffFor(dispatch.log_path) });

    const stored = dispatchOf(dispatch.window_key);
    expect(stored?.failure_evidence).toBeUndefined();
    // No git repo and no declared outputs: a step commit legitimately never
    // happens (keys mark only after a real commit). Claimed + finalized is
    // the observable that the completion path ran to progression.
    expect(stored?.claimed_at, 'clean run claimed').not.toBeUndefined();
    expect(stored?.completed_at, 'clean run finalized after progression').not.toBeUndefined();
  });

  test('qualified blueprint handoff passes progression and records units resolved', () => {
    // #357: batch-lane emits the qualified name (global/test-bp) while the
    // workspace state holds the bare name (test-bp). Both name the same
    // blueprint file, so the identity rule must let progression pass.
    const manifestDir = path.join(project.root, '.temp', 'identity-batch');
    fs.mkdirSync(manifestDir, { recursive: true });
    // Q1: the manifest unit path is output_dir-relative; the artifact lives
    // at <manifestDir>/out/u1.md.
    const artifactAbs = path.join(manifestDir, 'out', 'u1.md');
    const artifactRel = '.temp/identity-batch/out/u1.md';
    fs.mkdirSync(path.dirname(artifactAbs), { recursive: true });
    fs.writeFileSync(artifactAbs, 'unit one output\n');
    const manifestAbs = path.join(manifestDir, 'manifest.yaml');
    fs.writeFileSync(manifestAbs, [
      'blueprint: ' + BLUEPRINT,
      'output_dir: out',
      'units:',
      '  - unit_id: u1',
      '    path: u1.md',
    ].join('\n') + '\n');
    writeBlueprintState(0);
    const dispatch = seedDispatch('identity-batch', { expected_pin: undefined });
    handoffOnDisk(dispatch.handoff_path, {
      id: 'identity-batch',
      skill: SKILL,
      mode: 'blueprint',
      blueprint: 'global/' + BLUEPRINT,
      phase: 'phase-a',
      inputs: { manifest_path: manifestAbs },
      outputs: { log_path: dispatch.log_path },
      work: { batchId: 'b1', items: [{ unit_id: 'u1', path: artifactAbs }] },
      user_confirmation: { proceed: true }
    });
    const handoff: ParsedHandoff = JSON.parse(fs.readFileSync(path.join(project.root, dispatch.handoff_path), 'utf8'));
    fs.mkdirSync(path.dirname(path.join(project.root, dispatch.log_path)), { recursive: true });
    fs.writeFileSync(path.join(project.root, dispatch.log_path), [
      '---',
      'skill: ' + SKILL,
      'result: DONE',
      'coverage: complete',
      'units:',
      '  - unit_id: u1',
      '    result: done',
      '    outputs: [' + JSON.stringify(artifactRel) + ']',
      '    findings: []',
      '---',
      '',
      '# identity batch log',
      '',
    ].join('\n'));
    fs.mkdirSync(path.dirname(leasePath()), { recursive: true });
    fs.writeFileSync(leasePath(), JSON.stringify({ session_id: SESSION, last_seen: Date.now() }));

    const line: string | null = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });

    expect(line, 'qualified-vs-bare must not land PROGRESSION_BLOCKED: ' + line).not.toContain('PROGRESSION_BLOCKED');
    expect(fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8')).toContain('phase: phase-b');
    const store = JSON.parse(fs.readFileSync(path.join(manifestDir, 'unit-outcomes.json'), 'utf8')) as {
      requests: Record<string, { units: Record<string, { disposition: string }> }>
    };
    const dispositions = Object.values(store.requests).flatMap((request) => Object.values(request.units).map((unit) => unit.disposition));
    expect(dispositions).toContain('complete');
    expect(dispositions).not.toContain('unresolved');
  });

  test('unverified effort with failed delivery records its failure without deferred progression', () => {
    const dispatch = seedDispatch('deferral');
    writeLog(dispatch.log_path, 'complete');

    completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff: handoffFor(dispatch.log_path),
      effortEvidence: { kind: 'fork', transcriptPath: null, agentId: 'a1', sessionId: SESSION, lastAssistantMessage: null }
    });

    const dispatchId = SESSION + ':tu-deferral';
    const deferred = readHookState(true).deferred_progressions?.[dispatchId];
    expect(deferred).toBeUndefined();
    expect(listEffortFailures()[dispatchId]).toBeUndefined();
    expect(dispatchOf(dispatch.window_key)?.failure_evidence).toMatch(/context-delivery transcript-unreadable/);
    expect(stepCommits()).toEqual([]);
  });
});

describe('stale-log completion protection after the collision guard removal', () => {
  // The pretool DONE-log collision guard is deleted; the remaining
  // protection is posttool's staleness rule: a completion can only credit a
  // log written after its dispatch opened. T-C2a is the double-advance
  // pitfall: the second dispatch finishes without touching the log, so
  // nothing in it is this run's product and the phase must stay put.
  // T-C2b is the accepted case: the run rewrites the log, completes once,
  // advances once.
  const PRETOOL_CLI = path.resolve(__dirname, '..', '..', '..', '.claude', 'hooks', 'pretool', 'pretool-skill.ts');

  function writeBlueprintHandoffOnDisk(rel: string, logPath: string, phase: string): void {
    handoffOnDisk(rel, {
      $schema: 'handoff-v1',
      id: rel,
      skill: SKILL,
      mode: 'blueprint',
      blueprint: BLUEPRINT,
      phase,
      objective: 'Produce the phase work.',
      inputs: {},
      outputs: { log_path: logPath },
      user_confirmation: { proceed: true }
    });
  }

  function runAdmission(handoffRel: string): { status: number | null; stderr: string } {
    const result = spawnSync('bun', [PRETOOL_CLI], {
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill: SKILL, args: handoffRel },
        session_id: SESSION,
        tool_use_id: 'tu-admit-' + handoffRel,
      }),
      env: { ...(process.env as Record<string, string>), CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec'), TAMDOMA_TEST_MODE: 'true' },
      cwd: project.root,
      encoding: 'utf8',
      timeout: 30000,
    });
    return { status: result.status, stderr: result.stderr };
  }

  function stageCollision(label: string): { handoffRel: string; logPath: string; handoff: ParsedHandoff } {
    const handoffRel = '.spec/orchestrator/handoffs/stale-' + label + '.json';
    const logPath = '.spec/testing/logs/' + SKILL + '/2026-11-25-stale-' + label + '.md';
    writeBlueprintState(0);
    writeBlueprintHandoffOnDisk(handoffRel, logPath, 'phase-a');
    // The earlier run's DONE log sits at the declared path, written long
    // before this dispatch is admitted — its mtime must predate the
    // admission's opened_at by far more than the staleness tolerance.
    writeLog(logPath, 'complete');
    const logAbs = path.join(project.root, logPath.replace(/^\/+/, ''));
    const before = (Date.now() - 10000) / 1000;
    fs.utimesSync(logAbs, before, before);
    fs.mkdirSync(path.dirname(leasePath()), { recursive: true });
    fs.writeFileSync(leasePath(), JSON.stringify({ session_id: SESSION, last_seen: Date.now() }));
    const handoff = JSON.parse(fs.readFileSync(path.join(project.root, handoffRel), 'utf8')) as ParsedHandoff;
    return { handoffRel, logPath, handoff };
  }

  function admittedRecord(handoffRel: string): SkillDispatch {
    const record = readHookState(true).skill_dispatches?.[normalizeRepoRelative(handoffRel)];
    expect(record, 'dispatch record for ' + handoffRel).toBeDefined();
    return record!;
  }

  test('T-C2a: a completion that leaves the predating DONE log untouched blocks NO_LOG and the phase stays', () => {
    const { handoffRel, logPath, handoff } = stageCollision('c2a');
    const admission = runAdmission(handoffRel);
    expect(admission.status, 're-dispatch over the DONE log admitted: ' + admission.stderr).toBe(0);
    const record = admittedRecord(handoffRel);

    completeDispatch(record, { skillName: SKILL, argsPath: handoffRel, handoff });

    const stored = dispatchOf(record.window_key);
    expect(stored?.completion_outcome, 'the completion is blocked').toBe('blocked');
    expect(stored?.failure_evidence ?? '', 'the predating log is no evidence of this run').toMatch(/^NO_LOG: log at .* predates this run/);
    expect(stepCommits(), 'nothing step-committed').toEqual([]);
    expect(fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8'), 'the phase does not advance').toContain('phase: phase-a');
    expect(fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8'), 'the phase does not advance').not.toContain('phase: phase-b');
  });

  test('T-C2b: a completion that rewrites the log passes once and the phase advances once', () => {
    const { handoffRel, logPath, handoff } = stageCollision('c2b');
    const admission = runAdmission(handoffRel);
    expect(admission.status, 're-dispatch over the DONE log admitted: ' + admission.stderr).toBe(0);
    const record = admittedRecord(handoffRel);
    // The run delivers its own evidence: the log is rewritten inside the
    // dispatch window, so its fresh mtime makes it this run's product.
    writeLog(logPath, 'complete');

    const line = completeDispatch(record, { skillName: SKILL, argsPath: handoffRel, handoff });

    expect(line ?? '', 'the completion passes off the rewritten log').toContain('passed');
    expect(fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8'), 'the phase advances once').toContain('phase: phase-b');

    // The advance swept the closing phase's records, so a re-completion of
    // the same attempt is recordless; even so the stale-phase refusal —
    // the attempt did not open after phase-b was entered — keeps the phase
    // from moving a second time off one dispatch.
    completeDispatch(dispatchOf(record.window_key) ?? null, { skillName: SKILL, argsPath: handoffRel, handoff });
    const after = fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8');
    expect(after, 'the phase does not advance again').toContain('phase: phase-b');
    expect(after, 'never reaches phase-c off one dispatch').not.toContain('phase: phase-c');
  });
});

describe('bindDispatchAgent BindResult', () => {
  const KEY = '.spec/orchestrator/handoffs/bp-bind.json';

  function seedBlueprintRecord(overrides: Partial<SkillDispatch> = {}): SkillDispatch {
    writeBlueprintHandoff(KEY, 'phase-a');
    const record: SkillDispatch = {
      session_id: SESSION,
      tool_use_id: 'tu-bind',
      skill: SKILL,
      handoff_path: KEY,
      log_path: '.spec/testing/logs/' + SKILL + '/bp-bind.md',
      window_key: KEY,
      opened_at: 5000,
      ...overrides,
    };
    mutateHookStateStrict((state) => {
      state.skill_dispatches = state.skill_dispatches || {};
      state.skill_dispatches[KEY] = record;
    });
    return record;
  }

  test('missing record rejects with reason missing and creates nothing', () => {
    writeBlueprintHandoff(KEY, 'phase-a');
    const result = bindDispatchAgent(KEY, { agent_id: 'a1', session_id: SESSION, tool_use_id: 'tu-bind' });
    expect(result.status).toBe('rejected');
    expect(result.status === 'rejected' && result.reason).toBe('missing');
    expect(dispatchOf(KEY)).toBeUndefined();
  });

  test('claimed record rejects with reason claimed and changes nothing', () => {
    const record = seedBlueprintRecord({ claimed_at: 6000 });
    const result = bindDispatchAgent(KEY, { agent_id: 'a1', session_id: SESSION, tool_use_id: 'tu-bind' });
    expect(result.status === 'rejected' && result.reason).toBe('claimed');
    expect(dispatchOf(KEY)?.agent_id).toBeUndefined();
    expect(dispatchOf(KEY)?.opened_at).toBe(record.opened_at);
  });

  test('session or tool_use_id mismatch rejects and changes nothing', () => {
    seedBlueprintRecord();
    const wrongSession = bindDispatchAgent(KEY, { agent_id: 'a1', session_id: 'other', tool_use_id: 'tu-bind' });
    expect(wrongSession.status === 'rejected' && wrongSession.reason).toBe('identity-mismatch');
    const wrongTool = bindDispatchAgent(KEY, { agent_id: 'a1', session_id: SESSION, tool_use_id: 'tu-other' });
    expect(wrongTool.status === 'rejected' && wrongTool.reason).toBe('identity-mismatch');
    expect(dispatchOf(KEY)?.agent_id).toBeUndefined();
  });

  test('matching unclaimed record binds agent and task, never opened_at', () => {
    const record = seedBlueprintRecord();
    const result = bindDispatchAgent(KEY, { agent_id: 'a9', task_id: 't-9', session_id: SESSION, tool_use_id: 'tu-bind' });
    expect(result.status).toBe('bound');
    if (result.status === 'bound') {
      expect(result.record.agent_id).toBe('a9');
      expect(result.record.task_id).toBe('t-9');
    }
    const stored = dispatchOf(KEY);
    expect(stored?.agent_id).toBe('a9');
    expect(stored?.task_id).toBe('t-9');
    expect(stored?.opened_at).toBe(record.opened_at);
    expect(stored?.session_id).toBe(SESSION);
  });

  test('non-blueprint dispatch binds and returns bound', () => {
    const key = '.spec/orchestrator/handoffs/direct-bind.json';
    writeDirectHandoff(key);
    const record: SkillDispatch = {
      session_id: SESSION,
      tool_use_id: 'tu-direct',
      skill: SKILL,
      handoff_path: key,
      log_path: '',
      window_key: key,
      opened_at: 5000,
    };
    mutateHookStateStrict((state) => {
      state.skill_dispatches = { [key]: record };
    });
    const result = bindDispatchAgent(key, { agent_id: 'a1', session_id: SESSION, tool_use_id: 'tu-direct' });
    expect(result.status).toBe('bound');
    expect(dispatchOf(key)?.agent_id).toBe('a1');
  });
});

describe('blueprint registry lifetime', () => {
  const KEY = '.spec/orchestrator/handoffs/bp-admit.json';
  const authority = { handoff_path: KEY, exact_paths: [], directory_roots: [] };
  const identity = { session_id: SESSION, skill: SKILL, log_path: '.spec/testing/logs/test-worker/2026-11-12-x.md', tool_use_id: 'tu-new' };

  function seedRecord(key: string, phase: string, overrides: Partial<SkillDispatch> = {}): void {
    writeBlueprintHandoff(key, phase);
    mutateHookStateStrict((state) => {
      state.skill_dispatches = state.skill_dispatches || {};
      state.skill_dispatches[key] = {
        session_id: SESSION,
        tool_use_id: 'tu-old',
        skill: SKILL,
        handoff_path: key,
        log_path: '',
        window_key: key,
        opened_at: 1,
        ...overrides,
      };
    });
  }

  test('admission over an unfinished blueprint record is refused naming the handoff', () => {
    seedRecord(KEY, 'phase-a');
    expect(() => openDeclaredOutputWindow(KEY, authority, Date.now(), identity))
      .toThrow(/Blueprint dispatch admission refused: handoff .*bp-admit/);
    expect(dispatchOf(KEY)?.tool_use_id).toBe('tu-old');
  });

  test('admission over a completed blueprint record replaces it', () => {
    seedRecord(KEY, 'phase-a', { claimed_at: 2, completed_at: 3 });
    openDeclaredOutputWindow(KEY, authority, Date.now(), identity);
    const stored = dispatchOf(KEY);
    expect(stored?.tool_use_id).toBe('tu-new');
    expect(stored?.completed_at).toBeUndefined();
  });

  test('direct-mode admission over an unfinished record is not refused', () => {
    const key = '.spec/orchestrator/handoffs/direct-admit.json';
    writeDirectHandoff(key);
    mutateHookStateStrict((state) => {
      state.skill_dispatches = { [key]: {
        session_id: SESSION, skill: SKILL, handoff_path: key, log_path: '', window_key: key, opened_at: 1
      } };
    });
    openDeclaredOutputWindow(key, { handoff_path: key, exact_paths: [], directory_roots: [] }, Date.now(), identity);
    expect(dispatchOf(key)?.tool_use_id).toBe('tu-new');
  });

  test('prune keeps current-phase and slot blueprint records, drops other phases', () => {
    writeBlueprintState(0);
    seedRecord('.spec/orchestrator/handoffs/bp-current.json', 'phase-a', { opened_at: 1, completed_at: 2 });
    seedRecord('.spec/orchestrator/handoffs/bp-other.json', 'phase-c', { opened_at: 1 });
    seedRecord(KEY, 'phase-a', { opened_at: 1 });

    claimDispatch('nonexistent', Date.now() + 10_000_000_000);

    expect(dispatchOf('.spec/orchestrator/handoffs/bp-current.json')).not.toBeUndefined();
    expect(dispatchOf(KEY)).not.toBeUndefined();
    expect(dispatchOf('.spec/orchestrator/handoffs/bp-other.json')).toBeUndefined();
  });

  test('indeterminable current phase exempts every blueprint record', () => {
    seedRecord(KEY, 'phase-c', { opened_at: 1 });
    claimDispatch('nonexistent', Date.now() + 10_000_000_000);
    expect(dispatchOf(KEY)).not.toBeUndefined();
  });
});
