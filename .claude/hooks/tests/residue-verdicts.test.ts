/**
 * Residue verdicts tests (brief criteria 1-8).
 *
 * One shared evaluation decides whether a recorded gate finding or hard
 * break still blocks admission, completion, recheck and phase close. A
 * finished same-work gate run replaces earlier findings (kept as history),
 * findings and breaks are scoped to walk/entry/skill/gate/unit, and a hard
 * break stops blocking only when a later completed attempt replaced it.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness';
import { resetWorkspaceCache } from '../infrastructure/paths';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { invalidateCache as invalidateSkillCache } from '../infrastructure/skill-registry';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import {
  consumeGateRunSideEffects,
  listPendingVerificationGates,
  mutateHookStateStrict,
  readHookState,
  recordGateRun,
  setPendingVerificationGate
} from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { hardBreakKey } from '../infrastructure/hook-state-core';
import {
  attemptEvidenceClear,
  buildTriageProblems,
  candidateClear,
  checkerProblemId,
  problemBlocking,
  readBlockingProblems,
  readTriageProblems,
  recordAnswer,
  recordHardBreak,
  residueDisposition,
  saveTriageProblems
} from '../infrastructure/residue-triage';
import { completeDispatch } from '../posttool/skill-completion';
import { pendingRefusals, triageRefusals } from '../../workflow/scripts/advance-phase';
import type { ParsedHandoff } from '../types';

const SKILL = 'test-rv';
const SESSION = 'sess-rv';
const PHASE = 'build';
const ENTERED_AT = 1000;
const DIRECT_PHASE = 'direct-mode';
const NL = String.fromCharCode(10);
const SOURCE_ROOT = process.cwd();
const ACCEPT_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/record-residue-acceptance.ts');

// eslint-disable-next-line @typescript-eslint/no-var-requires
const gateRule = require('../infrastructure/enforcement/rules/verification-gate-failure').default;

let project: TempProjectRoot;
let skillDir = '';
let previousCwd = '';

// Gate script that exits 1 printing the current marker bytes: rewriting the
// marker between dispatches yields different finding_ids under one gate id.
const ECHO_FAIL_SCRIPT = [
  "import * as fs from 'fs';",
  "const marker = process.env.RV_MARKER_FILE;",
  "const out = marker && fs.existsSync(marker) ? fs.readFileSync(marker, 'utf8') : 'no-marker';",
  "process.stdout.write('gate-fail:' + out);",
  "process.exit(1);",
  ''
].join(NL);

const PASS_SCRIPT = ['process.exit(0);', ''].join(NL);

function markerFile(): string {
  return path.join(project.root, '.temp', 'rv-marker.txt');
}

function setMarker(content: string): void {
  fs.mkdirSync(path.dirname(markerFile()), { recursive: true });
  fs.writeFileSync(markerFile(), content);
}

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

function blueprintState(enteredAt: number): void {
  const dir = path.join(project.root, '.spec', 'orchestrator');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'state.md'), ['---', 'mode: blueprint', 'blueprint: rv-bp', 'phase: ' + PHASE, 'current_phase_index: 0', 'phase_entered_at: ' + enteredAt, '---', '# state', ''].join('\n'));
}

function unitHandoff(id: string, units: string[]): ParsedHandoff {
  return {
    id,
    skill: SKILL,
    mode: 'blueprint',
    blueprint: 'rv-bp',
    phase: PHASE,
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/' + SKILL + '/2026-11-12-' + id + '.md' },
    work: { items: units.map((unit_id) => ({ unit_id })) }
  };
}

function directHandoff(id: string): ParsedHandoff {
  return {
    id,
    skill: SKILL,
    mode: 'direct',
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/' + SKILL + '/2026-11-12-' + id + '.md' }
  };
}

function writeLog(logPath: string): void {
  const absolute = path.join(project.root, logPath.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, ['---', 'skill: ' + SKILL, 'status: success', '---', '', '# Execution Log', '', '## Summary', '', 'Did the thing.', '', 'Coverage: complete', ''].join(NL));
}

function handoffFile(handoff: ParsedHandoff): string {
  const rel = '.spec/orchestrator/handoffs/' + handoff.id + '.json';
  const abs = path.join(project.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff));
  return rel;
}

function seedDispatch(handoff: ParsedHandoff, openedAt: number): SkillDispatch {
  const key = handoffFile(handoff);
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + handoff.id,
    skill: SKILL,
    handoff_path: key,
    log_path: handoff.outputs.log_path as string,
    window_key: key,
    opened_at: openedAt
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[key] = dispatch;
  });
  return dispatch;
}

// Gate execution left the completer (consume-only semantics): this is the
// runner step the consume reads, bound to this dispatch's attempt triple.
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

function seedCheckerProblem(gateId: string, findingId: string, phase: string = PHASE): string {
  const problems = buildTriageProblems({
    leftovers: [],
    gateFindings: [{
      gateId, finding_id: findingId, skill: SKILL, location: `checker:${gateId}:${findingId}`,
      obligation: phase, effect: 'e', evidence: 'out', uncertainty: '', evidence_revision: findingId
    }],
    unrunChecks: [],
    hardBreaks: []
  }, { phase });
  saveTriageProblems(problems);
  return problems[0].problem_id;
}

function seedHardBreak(windowKey: string, detail: string): { problemId: string; recordedAt: number } {
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail, phase: PHASE, dispatch: windowKey });
  expect(factKey).toBe(hardBreakKey('execution', PHASE, windowKey, detail));
  const problemId = readTriageProblems().find((entry) => entry.kind === 'hard-break' && entry.evidence_revision === factKey)!.problem_id;
  return { problemId, recordedAt: readHookState(true).hard_breaks![factKey].recorded_at };
}

function checkerProblems(): ReturnType<typeof readTriageProblems> {
  return readTriageProblems().filter((problem) => problem.kind === 'checker');
}

function findingIds(): string[] {
  return Object.values(listPendingVerificationGates()).map((finding) => finding.finding_id);
}

beforeAll(() => {
  project = createTempProjectRoot('residue-verdicts-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    ['---', 'name: ' + SKILL, 'version: "1.0.0"', 'description: "Fixture skill for residue verdicts"', 'argument-kind: handoff', 'output-type: log', '---', '', '# ' + SKILL, ''].join(NL)
  );
  blueprintState(ENTERED_AT);
  process.env.RV_MARKER_FILE = markerFile();
  process.chdir(project.root);
  // Bind this file's root: a prior file's cached root/registry would
  // otherwise resolve skills against a deleted temp root.
  resetRepoRootCache();
  invalidateSkillCache();
});

afterAll(() => {
  delete process.env.RV_MARKER_FILE;
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
  blueprintState(ENTERED_AT);
  setMarker('x');
  // Default empty gate set: tests that need gates call writeGates. Keeps
  // uncoveredRequiredGates quiet for seeded-state tests.
  writeGates([]);
});

describe('criterion 1: a current acceptance blocks nothing', () => {
  test('recheck replay of the same dispatch passes with the accepted finding still pending', () => {
    // Direct-mode completion: phaseEnteredAt null, so enteredAt null matches.
    const dir = path.join(project.root, '.spec', 'orchestrator');
    fs.writeFileSync(path.join(dir, 'state.md'), ['---', 'mode: direct', '---', '# state', ''].join('\n'));
    setMarker('boom');
    writeScript('echo-fail.ts', ECHO_FAIL_SCRIPT);
    writeGates([{ id: 'g1', type: 'script', script: 'scripts/echo-fail.ts', blocking: true }]);
    const handoff = directHandoff('h-c1');
    // Direct-mode records are not exempt from the dispatch TTL: opened_at
    // must be fresh or the record prunes at claim time.
    const dispatch = seedDispatch(handoff, Date.now());
    writeLog(dispatch.log_path);

    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
    const problem = checkerProblems()[0];
    expect(problem).toBeDefined();
    recordAnswer(problem.problem_id, 'good enough', 'ok', 'ivan', { phase: DIRECT_PHASE, enteredAt: null });

    // Replay the same claimed record like recheck-completion does: the
    // rerun's identical complaint is already excused, so the completion
    // passes while keeping the failing gate result as evidence.
    const live = readHookState(true).skill_dispatches![dispatch.window_key]!;
    completeDispatch(live, { skillName: SKILL, argsPath: live.handoff_path, handoff, recheck: true });
    const after = readHookState(true).skill_dispatches![dispatch.window_key]!;
    expect(after.completion_outcome).toBe('passed');
    expect(after.failure_evidence).toMatch(/verification gate failed/);

    // Admission for a foreign skill stays unblocked: the accepted finding is
    // still pending but non-blocking.
    expect(findingIds().length).toBe(1);
    const verdict = gateRule.run({
      tool: 'Skill', skillName: 'other-skill', subagentType: null, taskPrompt: null,
      handoffPath: null, handoff: null, skillPath: null, filePath: null, content: null, model: null, raw: {}
    }, { phase: 'pre' });
    expect(verdict.blocks.length).toBe(0);
  });
});

describe('criterion 2: a finished rerun replaces earlier findings', () => {
  test('failing rerun retires old findings into history and blocks on its own', () => {
    setMarker('out-a');
    writeScript('echo-fail.ts', ECHO_FAIL_SCRIPT);
    writeGates([{ id: 'g1', type: 'script', script: 'scripts/echo-fail.ts', blocking: true }]);
    const h1 = unitHandoff('h-c2a', ['u1']);
    const first = seedDispatch(h1, ENTERED_AT + 10);
    writeLog(first.log_path);
    runGates(first, h1);
    completeDispatch(first, { skillName: SKILL, argsPath: first.handoff_path, handoff: h1 });
    const firstFinding = Object.values(listPendingVerificationGates())[0];
    const firstProblemId = checkerProblemId('g1', firstFinding.finding_id, PHASE);

    setMarker('out-b');
    const h2 = unitHandoff('h-c2b', ['u1']);
    const second = seedDispatch(h2, ENTERED_AT + 20);
    writeLog(second.log_path);
    runGates(second, h2);
    completeDispatch(second, { skillName: SKILL, argsPath: second.handoff_path, handoff: h2 });

    const pending = Object.values(listPendingVerificationGates());
    expect(pending.map((finding) => finding.finding_id)).not.toContain(firstFinding.finding_id);
    expect(pending.length).toBe(1);
    const firstProblem = readTriageProblems().find((problem) => problem.problem_id === firstProblemId);
    expect(firstProblem?.retired_at).toBeDefined();
    const retired = readHookState(true).retired_signals ?? [];
    expect(retired.some((signal) => JSON.stringify(signal).includes(firstFinding.finding_id))).toBe(true);

    // A passing rerun retires the newer finding the same way.
    writeScript('echo-fail.ts', PASS_SCRIPT);
    const h3 = unitHandoff('h-c2c', ['u1']);
    const third = seedDispatch(h3, ENTERED_AT + 30);
    writeLog(third.log_path);
    runGates(third, h3);
    completeDispatch(third, { skillName: SKILL, argsPath: third.handoff_path, handoff: h3 });
    expect(Object.keys(listPendingVerificationGates()).length).toBe(0);
    expect(checkerProblems().length).toBeGreaterThan(0);
    expect(checkerProblems().every((problem) => problem.retired_at !== undefined)).toBe(true);
  });
});

describe('criterion 3: another unit never retires a finding', () => {
  test('B-F2 A-F1: retirement keeps findings from a previous entry and unattributed history', () => {
    for (const finding_id of ['previous', 'current']) {
      setPendingVerificationGate({ skill: SKILL, gateId: 'entry-gate', script: 's.sh', phase: PHASE, output: finding_id, finding_id });
      seedCheckerProblem('entry-gate', finding_id);
    }
    const orphanId: string = seedCheckerProblem('entry-gate', 'orphan');
    mutateHookStateStrict((state) => {
      state.pending_verification_gates!['entry-gate::previous'].set_at = ENTERED_AT - 1;
      state.pending_verification_gates!['entry-gate::current'].set_at = ENTERED_AT + 1;
    });
    // Retirement moved to consume: recordGateRun writes the record and
    // consumeGateRunSideEffects applies it under the binding attempt.
    const attempt = { session: SESSION, window_key: 'entry-window', opened_at: ENTERED_AT + 10 };
    recordGateRun(SKILL, 'entry-gate', PHASE, ENTERED_AT + 10, {}, undefined, { entered_at: ENTERED_AT, unit_ids: null }, attempt);
    consumeGateRunSideEffects(attempt, []);
    expect(findingIds()).toEqual(['previous']);
    expect(readHookState().triage_problems![checkerProblemId('entry-gate', 'previous', PHASE)].retired_at).toBeUndefined();
    expect(readHookState().triage_problems![checkerProblemId('entry-gate', 'current', PHASE)].retired_at).toBeDefined();
    // accepted-complaints-survive-edits criterion 5: an orphan (no pending
    // record) carries no entry window, so the covering phase-scoped run
    // retires it now.
    expect(readHookState().triage_problems![orphanId].retired_at).toBeDefined();
  });

  test('B-F1: identical failures remain separate when a sibling unit passes', () => {
    writeScript('echo-fail.ts', ECHO_FAIL_SCRIPT);
    writeGates([{ id: 'g1', type: 'script', script: 'scripts/echo-fail.ts', blocking: true }]);
    for (const unit of ['u1', 'u2']) {
      const handoff: ParsedHandoff = unitHandoff('identical-' + unit, [unit]);
      const dispatch: SkillDispatch = seedDispatch(handoff, Date.now());
      writeLog(dispatch.log_path);
      runGates(dispatch, handoff);
      completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
    }
    const firstFinding = Object.values(listPendingVerificationGates()).find((finding) => finding.unit_ids?.includes('u1'));
    expect(firstFinding).toBeDefined();
    expect(findingIds()).toHaveLength(2);

    writeScript('echo-fail.ts', PASS_SCRIPT);
    const handoff: ParsedHandoff = unitHandoff('identical-u2-pass', ['u2']);
    const dispatch: SkillDispatch = seedDispatch(handoff, Date.now());
    writeLog(dispatch.log_path);
    runGates(dispatch, handoff);
    completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
    expect(Object.values(listPendingVerificationGates()).map((finding) => finding.unit_ids)).toEqual([['u1']]);
    expect(readHookState().triage_problems![checkerProblemId('g1', firstFinding!.finding_id, PHASE)].retired_at).toBeUndefined();
  });

  test('a passing unit-scoped run leaves the sibling unit finding live', () => {
    setMarker('u1-broke');
    writeScript('echo-fail.ts', ECHO_FAIL_SCRIPT);
    writeGates([{ id: 'g1', type: 'script', script: 'scripts/echo-fail.ts', blocking: true }]);
    const h1 = unitHandoff('h-u1', ['u1']);
    const first = seedDispatch(h1, ENTERED_AT + 10);
    writeLog(first.log_path);
    runGates(first, h1);
    completeDispatch(first, { skillName: SKILL, argsPath: first.handoff_path, handoff: h1 });
    expect(findingIds().length).toBe(1);

    writeScript('echo-fail.ts', PASS_SCRIPT);
    const h2 = unitHandoff('h-u2', ['u2']);
    const second = seedDispatch(h2, ENTERED_AT + 20);
    writeLog(second.log_path);
    runGates(second, h2);
    completeDispatch(second, { skillName: SKILL, argsPath: second.handoff_path, handoff: h2 });

    // Unit u2's passing run is not u1's work: u1's finding is still pending
    // and still blocks the phase close.
    expect(findingIds().length).toBe(1);
    const refusals = pendingRefusals(readHookState(), PHASE, { enteredAt: ENTERED_AT });
    expect(refusals.join(';')).toContain('g1');
  });
});

describe('criteria 4 and 5: hard-break replacement', () => {
  const refusals = () => triageRefusals(readHookState(), PHASE, { enteredAt: ENTERED_AT, skill: SKILL }, []);

  test('A-F2: another blueprint cannot replace the original handoff break', () => {
    const original: SkillDispatch = seedDispatch(unitHandoff('blueprint-old', ['u1']), Date.now());
    const { problemId, recordedAt } = seedHardBreak(original.window_key, 'original blueprint failed');
    const handoff: ParsedHandoff = { ...unitHandoff('blueprint-new', ['u1']), blueprint: 'other-blueprint' };
    const replacement: SkillDispatch = seedDispatch(handoff, recordedAt + 10);
    mutateHookStateStrict((state) => {
      state.skill_dispatches![replacement.window_key].completed_at = recordedAt + 20;
    });
    expect(refusals().join(';')).toContain(problemId);
    handoffFile({ ...handoff, blueprint: 'rv-bp' });
    expect(refusals().join(';')).not.toContain(problemId);
  });

  test('a completed attempt with accepted residue replaces the break', () => {
    const window = '.spec/orchestrator/handoffs/h-hb1.json';
    const { problemId: breakProblemId, recordedAt } = seedHardBreak(window, 'first attempt broke');
    // The origin attempt's own failed record sits on the window.
    mutateHookStateStrict((state) => {
      state.skill_dispatches = { [window]: {
        session_id: SESSION, skill: SKILL, handoff_path: window, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-hb1-old.md',
        window_key: window, opened_at: recordedAt - 2, completed_at: recordedAt - 1,
        failure_evidence: 'first attempt broke'
      } };
    });
    expect(refusals().join(';')).toContain(breakProblemId);

    // Its replacement completed on the same window with residue problems,
    // every one accepted-current.
    mutateHookStateStrict((state) => {
      state.skill_dispatches![window] = {
        session_id: SESSION, skill: SKILL, handoff_path: window, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-hb1.md',
        window_key: window, opened_at: recordedAt + 20, completed_at: recordedAt + 25,
        failure_evidence: 'residue coverage'
      };
    });
    const problems = buildTriageProblems({
      leftovers: [{ location: '.spec/testing/logs/test-rv/2026-11-12-h-hb1.md', obligation: 'u1', effect: 'e', evidence: 'ev', uncertainty: 'u', evidence_revision: 'rev-hb1' }],
      gateFindings: [], unrunChecks: [], hardBreaks: []
    }, { phase: PHASE });
    mutateHookStateStrict((state) => {
      problems[0].dispatch = window;
      state.triage_problems = state.triage_problems || {};
      state.triage_problems[problems[0].problem_id] = problems[0];
    });
    recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });
    expect(refusals().join(';')).not.toContain(breakProblemId);
  });

  test('a completed attempt on a newer handoff for the same phase and skill replaces the break', () => {
    const oldWindow = handoffFile(unitHandoff('h-hb2-old', ['u1']));
    const { problemId: breakProblemId, recordedAt } = seedHardBreak(oldWindow, 'old handoff broke');
    // The broken attempt's own record is still live and failed.
    mutateHookStateStrict((state) => {
      state.skill_dispatches = { [oldWindow]: {
        session_id: SESSION, skill: SKILL, handoff_path: oldWindow, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-hb2-old.md',
        window_key: oldWindow, opened_at: recordedAt - 2, completed_at: recordedAt - 1,
        failure_evidence: 'old handoff broke'
      } };
    });
    const newer = seedDispatch(unitHandoff('h-hb2-new', ['u1']), recordedAt + 40);
    mutateHookStateStrict((state) => {
      state.skill_dispatches![newer.window_key].completed_at = recordedAt + 45;
    });
    expect(refusals().join(';')).not.toContain(breakProblemId);
  });

  test('the break blocks while the replacing attempt is unfinished, failed-unaccepted, or missing', () => {
    const window = '.spec/orchestrator/handoffs/h-hb3.json';
    const { problemId: breakProblemId, recordedAt } = seedHardBreak(window, 'attempt broke');

    // (a) replacing attempt still running (failure recorded, no completed_at)
    mutateHookStateStrict((state) => {
      state.skill_dispatches = { [window]: {
        session_id: SESSION, skill: SKILL, handoff_path: window, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-hb3.md',
        window_key: window, opened_at: recordedAt + 20, failure_evidence: 'attempt broke'
      } };
    });
    expect(refusals().join(';')).toContain(breakProblemId);

    // (b) completed but failed and not accepted
    mutateHookStateStrict((state) => {
      state.skill_dispatches![window].completed_at = recordedAt + 25;
    });
    expect(refusals().join(';')).toContain(breakProblemId);

    // (c) window replaced; attempt history shows no completed replacement
    mutateHookStateStrict((state) => {
      delete state.skill_dispatches![window];
      state.attempt_records = { [`${window}:${recordedAt + 20}`]: {
        dispatch_id: window, handoff_path: window, units: ['u1'], opened_at: recordedAt + 20,
        skill: SKILL, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-hb3.md',
        termination: null, preserved_at: recordedAt + 30
      } };
    });
    expect(refusals().join(';')).toContain(breakProblemId);
  });

  test('a completion_outcome blocked candidate with no failure evidence replaces no break', () => {
    const origin = seedDispatch(unitHandoff('h-wi-b1-old', ['u1']), Date.now());
    const { problemId: breakProblemId, recordedAt } = seedHardBreak(origin.window_key, 'old attempt broke');
    mutateHookStateStrict((state) => {
      state.skill_dispatches![origin.window_key].skill = 'meta-batch-slot-1';
      state.skill_dispatches![origin.window_key].completed_at = recordedAt - 1;
    });
    // Blocked completion on a newer window for the same worker skill. The
    // launcher names match (both ran through meta-batch-slot-1) so today's
    // launcher comparison replaces the break; handoff skill decides instead.
    const blocked = seedDispatch(unitHandoff('h-wi-b1-new', ['u1']), recordedAt + 20);
    mutateHookStateStrict((state) => {
      state.skill_dispatches![blocked.window_key].skill = 'meta-batch-slot-1';
      state.skill_dispatches![blocked.window_key].completed_at = recordedAt + 25;
      state.skill_dispatches![blocked.window_key].completion_outcome = 'blocked';
    });
    expect(refusals().join(';')).toContain(breakProblemId);
  });

  test('a completion_outcome blocked candidate on the same window replaces no break', () => {
    const window = '.spec/orchestrator/handoffs/h-wi-b2.json';
    const { problemId: breakProblemId, recordedAt } = seedHardBreak(window, 'attempt broke');
    mutateHookStateStrict((state) => {
      state.skill_dispatches = { [window]: {
        session_id: SESSION, skill: SKILL, handoff_path: window, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-wi-b2.md',
        window_key: window, opened_at: recordedAt + 20, completed_at: recordedAt + 25,
        completion_outcome: 'blocked'
      } };
    });
    expect(refusals().join(';')).toContain(breakProblemId);
  });

  test('a blocked candidate whose residue is all accepted still replaces the break', () => {
    const origin = seedDispatch(unitHandoff('h-wi-b3-old', ['u1']), Date.now());
    const { problemId: breakProblemId, recordedAt } = seedHardBreak(origin.window_key, 'old attempt broke');
    mutateHookStateStrict((state) => {
      state.skill_dispatches![origin.window_key].completed_at = recordedAt - 1;
    });
    const candidate = seedDispatch(unitHandoff('h-wi-b3-new', ['u1']), recordedAt + 20);
    mutateHookStateStrict((state) => {
      state.skill_dispatches![candidate.window_key].completed_at = recordedAt + 25;
      state.skill_dispatches![candidate.window_key].completion_outcome = 'blocked';
      state.skill_dispatches![candidate.window_key].failure_evidence = 'residue coverage';
    });
    const problems = buildTriageProblems({
      leftovers: [{ location: '.spec/testing/logs/' + SKILL + '/2026-11-12-h-wi-b3-new.md', obligation: 'u1', effect: 'e', evidence: 'ev', uncertainty: 'u', evidence_revision: 'rev-wi-b3' }],
      gateFindings: [], unrunChecks: [], hardBreaks: []
    }, { phase: PHASE });
    mutateHookStateStrict((state) => {
      problems[0].dispatch = candidate.window_key;
      state.triage_problems = state.triage_problems || {};
      state.triage_problems[problems[0].problem_id] = problems[0];
    });
    recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });
    expect(refusals().join(';')).not.toContain(breakProblemId);
  });
});

describe('criterion 6: null-stamped acceptance never excuses in a blueprint entry', () => {
  test('acceptance entered_at null is void under a known phase entry', () => {
    const problemId = seedCheckerProblem('g6', 'f6');
    setPendingVerificationGate({ skill: SKILL, gateId: 'g6', script: 's.sh', phase: PHASE, output: 'o', finding_id: 'f6' });
    recordAnswer(problemId, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: null });
    const state = readHookState();
    expect(residueDisposition(state, problemId, { phaseEnteredAt: ENTERED_AT }).status).toBe('void');
    expect(residueDisposition(state, problemId, { phaseEnteredAt: null }).status).toBe('accepted');
    expect(pendingRefusals(state, PHASE, { enteredAt: ENTERED_AT }).join(';')).toContain('g6');
  });
});

describe('criterion 7: the active report lists only blocking problems', () => {
  test('--print-report omits accepted, retired and replaced problems', () => {
    const openId = seedCheckerProblem('g-live', 'f-live');
    const acceptedId = seedCheckerProblem('g-acc', 'f-acc');
    recordAnswer(acceptedId, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });
    const retiredId = seedCheckerProblem('g-ret', 'f-ret');
    const replacedWindow = '.spec/orchestrator/handoffs/h-report.json';
    const { problemId: replacedBreakId, recordedAt } = seedHardBreak(replacedWindow, 'replaced break');
    mutateHookStateStrict((state) => {
      // Retired finding: stamped problem, pending entry already gone.
      state.triage_problems![retiredId] = { ...state.triage_problems![retiredId], retired_at: ENTERED_AT + 50 };
      // Replaced break: a clean completed later attempt on the window.
      state.skill_dispatches = { [replacedWindow]: {
        session_id: SESSION, skill: SKILL, handoff_path: replacedWindow, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-report.md',
        window_key: replacedWindow, opened_at: recordedAt + 20, completed_at: recordedAt + 25
      } };
    });

    const run = spawnSync('bun', [ACCEPT_CLI, '--print-report'], {
      env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') },
      cwd: project.root, encoding: 'utf8', timeout: 60000
    });
    expect(run.status).toBe(0);
    const ids = (JSON.parse(run.stdout) as Array<{ problem_id: string }>).map((problem) => problem.problem_id);
    expect(ids).toContain(openId);
    expect(ids).not.toContain(acceptedId);
    expect(ids).not.toContain(retiredId);
    expect(ids).not.toContain(replacedBreakId);
  });
});

describe('refusal-no-break (criterion 4): contract-input breaks block no reader', () => {
  // One seed: a completed-with-residue attempt carrying one hard-break
  // problem and one accepted-current leftover problem attributed to it.
  function seedCarryingAttempt(boundary: 'contract-input' | 'execution'): { key: string; recordedAt: number; breakProblemId: string; leftoverId: string } {
    const key = '.spec/orchestrator/handoffs/h-rnb-' + boundary + '.json';
    const factKey = recordHardBreak(boundary, {
      category: boundary === 'contract-input' ? 'invalid-contract-or-input' : 'execution-failure',
      detail: boundary + ' break',
      phase: PHASE,
      dispatch: key
    });
    const breakProblemId = readTriageProblems().find((problem) => problem.kind === 'hard-break' && problem.evidence_revision === factKey)!.problem_id;
    const recordedAt = readHookState(true).hard_breaks![factKey].recorded_at;
    const leftovers = buildTriageProblems({
      leftovers: [{ location: '.spec/testing/logs/' + SKILL + '/2026-11-12-h-rnb-' + boundary + '.md', obligation: 'u1', effect: 'e', evidence: 'ev', uncertainty: 'u', evidence_revision: 'rev-rnb-' + boundary }],
      gateFindings: [], unrunChecks: [], hardBreaks: []
    }, { phase: PHASE });
    mutateHookStateStrict((state) => {
      leftovers[0].dispatch = key;
      state.triage_problems = state.triage_problems || {};
      state.triage_problems[leftovers[0].problem_id] = leftovers[0];
    });
    recordAnswer(leftovers[0].problem_id, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });
    return { key, recordedAt, breakProblemId, leftoverId: leftovers[0].problem_id };
  }

  const carryingView = (key: string, recordedAt: number) => ({
    key,
    log_path: '.spec/testing/logs/' + SKILL + '/2026-11-12-h-rnb-' + key.slice(-13, -5) + '.md',
    opened_at: recordedAt - 10,
    completed_at: recordedAt + 5,
    failure_evidence: 'residue coverage'
  });

  test('refusal-no-break: a stored contract-input problem omits the blocking report and never blocks its attempt clear', () => {
    const { key, recordedAt, breakProblemId, leftoverId } = seedCarryingAttempt('contract-input');
    const state = readHookState();
    const ids = readBlockingProblems(state).map((problem) => problem.problem_id);
    expect(ids).not.toContain(breakProblemId);
    expect(problemBlocking(state, state.triage_problems![breakProblemId])).toBe(false);
    expect(ids, 'the accepted leftover blocks nothing either').not.toContain(leftoverId);
    const view = carryingView(key, recordedAt);
    expect(attemptEvidenceClear(state, view)).toBe(true);
    expect(candidateClear(state, view)).toBe(true);
  });

  test('refusal-no-break: the same seed at boundary execution lists the problem and never clears the attempt', () => {
    const { key, recordedAt, breakProblemId } = seedCarryingAttempt('execution');
    const state = readHookState();
    expect(readBlockingProblems(state).map((problem) => problem.problem_id)).toContain(breakProblemId);
    const view = carryingView(key, recordedAt);
    expect(attemptEvidenceClear(state, view)).toBe(false);
    expect(candidateClear(state, view)).toBe(false);
  });

  test('refusal-no-break: a hard-break problem whose fact is missing keeps blocking every reader', () => {
    const [problem] = buildTriageProblems({
      leftovers: [], gateFindings: [], unrunChecks: [],
      hardBreaks: [{
        location: 'hard-break:contract-input:' + PHASE,
        obligation: 'invalid-contract-or-input',
        effect: 'e', evidence: 'ev', uncertainty: 'none: hard break',
        evidence_revision: 'missing-fact-key'
      }]
    }, { phase: PHASE });
    saveTriageProblems([problem]);
    const state = readHookState();
    expect(state.hard_breaks?.['missing-fact-key']).toBeUndefined();
    expect(problemBlocking(state, problem)).toBe(true);
    expect(readBlockingProblems(state).map((entry) => entry.problem_id)).toContain(problem.problem_id);
    expect(triageRefusals(state, PHASE, { enteredAt: ENTERED_AT, skill: SKILL }, []).join(';')).toContain(problem.problem_id);
  });
});

describe('passed-outcome verdict (passed-outcome-verdict criteria 1-6)', () => {
  const refusals = () => triageRefusals(readHookState(), PHASE, { enteredAt: ENTERED_AT, skill: SKILL }, []);

  test('a passed outcome on the same window clears stale failure evidence for the break verdict', () => {
    const window = '.spec/orchestrator/handoffs/h-pov.json';
    const { problemId: breakProblemId, recordedAt } = seedHardBreak(window, 'dispatch failed before running');
    // The re-dispatched attempt on the broken window finished blocked on an
    // unrun gate; recheck ran the gate and stamped completion_outcome passed.
    // The GATE_UNRUN text stays on the record, the only problem attributed to
    // it is the break the attempt post-dates.
    mutateHookStateStrict((state) => {
      state.skill_dispatches = { [window]: {
        session_id: SESSION, skill: SKILL, handoff_path: window, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-pov.md',
        window_key: window, opened_at: recordedAt + 20, completed_at: recordedAt + 30,
        failure_evidence: 'verification gates unrun: coverage-complete',
        completion_outcome: 'passed'
      } };
    });
    const state = readHookState();
    const view = state.skill_dispatches![window];
    expect(attemptEvidenceClear(state, {
      key: window, log_path: view.log_path, opened_at: view.opened_at,
      failure_evidence: view.failure_evidence, completion_outcome: view.completion_outcome
    })).toBe(true);
    expect(refusals().join(';')).not.toContain(breakProblemId);
  });

  test('a passed attempt still carries a break recorded after it opened', () => {
    const key = '.spec/orchestrator/handoffs/h-pov2.json';
    const openedAt = ENTERED_AT + 10;
    const completedAt = ENTERED_AT + 20;
    const factKey = recordHardBreak('execution', {
      category: 'execution-failure', detail: 'break after open', phase: PHASE, dispatch: key
    });
    const breakProblemId = readTriageProblems().find((problem) => problem.kind === 'hard-break' && problem.evidence_revision === factKey)!.problem_id;
    const recordedAt = readHookState(true).hard_breaks![factKey].recorded_at;
    expect(recordedAt).toBeGreaterThanOrEqual(openedAt);
    const state = readHookState();
    expect(attemptEvidenceClear(state, {
      key, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-pov2.md', opened_at: openedAt, completed_at: completedAt,
      failure_evidence: 'residue coverage', completion_outcome: 'passed'
    }, { phaseEnteredAt: ENTERED_AT })).toBe(false);
    expect(refusals().join(';')).toContain(breakProblemId);
  });

  test('a passed attempt with a live unaccepted problem is never clear', () => {
    const window = '.spec/orchestrator/handoffs/h-pov3.json';
    const record = {
      key: window, log_path: '.spec/testing/logs/' + SKILL + '/2026-11-12-h-pov3.md', opened_at: ENTERED_AT + 20,
      completed_at: ENTERED_AT + 30, failure_evidence: 'residue coverage', completion_outcome: 'passed' as const
    };
    mutateHookStateStrict((state) => {
      state.skill_dispatches = { [window]: {
        session_id: SESSION, skill: SKILL, handoff_path: window, log_path: record.log_path,
        window_key: window, opened_at: record.opened_at, completed_at: record.completed_at,
        failure_evidence: record.failure_evidence, completion_outcome: 'passed'
      } };
    });
    const [leftover] = buildTriageProblems({
      leftovers: [{ location: record.log_path, obligation: 'u1', effect: 'e', evidence: 'ev', uncertainty: '', evidence_revision: 'rev-pov3' }],
      gateFindings: [], unrunChecks: [], hardBreaks: []
    }, { phase: PHASE });
    mutateHookStateStrict((state) => {
      leftover.dispatch = window;
      state.triage_problems = state.triage_problems || {};
      state.triage_problems[leftover.problem_id] = leftover;
    });
    const state = readHookState();
    expect(attemptEvidenceClear(state, record)).toBe(false);
  });

  test('a passed attempt over a voided acceptance stays blocked', () => {
    const window = '.spec/orchestrator/handoffs/h-pov4.json';
    const record = {
      key: window, log_path: '.spec/testing/logs/' + SKILL + '/2026-11-12-h-pov4.md', opened_at: ENTERED_AT + 20,
      completed_at: ENTERED_AT + 30, failure_evidence: 'residue coverage', completion_outcome: 'passed' as const
    };
    const [leftover] = buildTriageProblems({
      leftovers: [{ location: record.log_path, obligation: 'u1', effect: 'e', evidence: 'ev', uncertainty: '', evidence_revision: 'rev-pov4' }],
      gateFindings: [], unrunChecks: [], hardBreaks: []
    }, { phase: PHASE });
    mutateHookStateStrict((state) => {
      leftover.dispatch = window;
      state.triage_problems = state.triage_problems || {};
      state.triage_problems[leftover.problem_id] = leftover;
    });
    // Accepted under a different entry (enteredAt null): the acceptance
    // voided when the phase moved on, so the finding's acceptance no longer
    // excuses the passed attempt.
    recordAnswer(leftover.problem_id, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: null });
    const state = readHookState();
    expect(attemptEvidenceClear(state, record, { phaseEnteredAt: ENTERED_AT })).toBe(false);
  });

  test('an attempt with no recorded outcome keeps the evidence verdicts it had', () => {
    const window = '.spec/orchestrator/handoffs/h-pov5.json';
    const { problemId: breakProblemId, recordedAt } = seedHardBreak(window, 'dispatch failed before running');
    // Same shape as the passed case minus the stamp: the legacy record's
    // stale evidence is still its verdict, so the break stays live.
    mutateHookStateStrict((state) => {
      state.skill_dispatches = { [window]: {
        session_id: SESSION, skill: SKILL, handoff_path: window, log_path: '.spec/testing/logs/test-rv/2026-11-12-h-pov5.md',
        window_key: window, opened_at: recordedAt + 20, completed_at: recordedAt + 30,
        failure_evidence: 'verification gates unrun: coverage-complete'
      } };
    });
    const state = readHookState();
    const view = state.skill_dispatches![window];
    expect(attemptEvidenceClear(state, {
      key: window, log_path: view.log_path, opened_at: view.opened_at,
      failure_evidence: view.failure_evidence, completion_outcome: view.completion_outcome
    })).toBe(false);
    expect(refusals().join(';')).toContain(breakProblemId);
  });
});

describe('criterion 8: legacy records attribute from their own fields', () => {
  test('a finished same-work run retires an old-shape finding; a unit-missing record stays live', () => {
    // Old-shape finding: skill, gate, phase, set_at only — no origin, no unit_ids.
    setPendingVerificationGate({ skill: SKILL, gateId: 'g8', script: 's.sh', phase: PHASE, output: 'legacy-out', finding_id: 'legacy-f' });
    seedCheckerProblem('g8', 'legacy-f');
    // Retirement moved to consume (D3): a finished attempt-bound run retires
    // the old-shape finding when the completer consumes it.
    const attempt = { session: SESSION, window_key: 'legacy-window', opened_at: Date.now() };
    recordGateRun(SKILL, 'g8', PHASE, Date.now(), {}, undefined, undefined, attempt);
    consumeGateRunSideEffects(attempt, []);
    expect(findingIds()).not.toContain('legacy-f');

    // A record missing the unit a unit-scoped run needs stays live.
    setPendingVerificationGate({ skill: SKILL, gateId: 'g8u', script: 's.sh', phase: PHASE, output: 'o', finding_id: 'no-unit' });
    recordGateRun(SKILL, 'g8u', PHASE, Date.now(), {}, undefined, { entered_at: ENTERED_AT, unit_ids: ['u2'] }, attempt);
    consumeGateRunSideEffects(attempt, []);
    expect(findingIds()).toContain('no-unit');
  });
});

describe('accepted-complaints-survive-edits criterion 5: orphan checker complaints retire on coverage alone', () => {
  // An orphan checker problem (no pending record) carries no entry window:
  // a current completed run of the same skill, gate and phase that covers
  // its unit scope and did not produce its key retires it, whatever time
  // the run entered at, and its acceptance is removed.
  test('a current completed run retires orphans with no pending record and removes their acceptances', () => {
    const orphanPhase = seedCheckerProblem('orphan-gate', 'orphan-phase');
    const orphanScoped = seedCheckerProblem('orphan-gate', 'orphan-scoped');
    mutateHookStateStrict((state) => {
      state.triage_problems![orphanScoped].bindings = {
        artifacts: {},
        evaluator: { manifest_path: 'no-such/manifest.yaml', request_id: 'r', unit_ids: ['u1'] }
      };
    });
    recordAnswer(orphanPhase, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: null });
    recordAnswer(orphanScoped, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: null });
    expect(Object.keys(readHookState().residue_acceptances ?? {}).length).toBe(2);

    // The run entered long after the complaints were recorded; the missing
    // pending record carries no entry window, so coverage alone decides. A
    // unit-scoped run covering u1 retires the u1 orphan; the unattributed
    // orphan stays live until an unscoped run covers it.
    const attempt = { session: SESSION, window_key: 'orphan-window', opened_at: ENTERED_AT + 10 };
    recordGateRun(SKILL, 'orphan-gate', PHASE, ENTERED_AT + 10, {}, undefined, { entered_at: ENTERED_AT, unit_ids: ['u1'] }, attempt);
    consumeGateRunSideEffects(attempt, []);

    let state = readHookState();
    expect(state.triage_problems![orphanScoped].retired_at).toBeDefined();
    expect(state.residue_acceptances?.[orphanScoped]).toBeUndefined();
    expect(state.triage_problems![orphanPhase].retired_at).toBeUndefined();
    expect(state.residue_acceptances?.[orphanPhase]).toBeDefined();

    const phaseAttempt = { session: SESSION, window_key: 'orphan-window-2', opened_at: ENTERED_AT + 20 };
    recordGateRun(SKILL, 'orphan-gate', PHASE, ENTERED_AT + 20, {}, undefined, { entered_at: ENTERED_AT, unit_ids: null }, phaseAttempt);
    consumeGateRunSideEffects(phaseAttempt, []);

    state = readHookState();
    expect(state.triage_problems![orphanPhase].retired_at).toBeDefined();
    expect(state.residue_acceptances?.[orphanPhase]).toBeUndefined();
  });

  test('a run covering other units leaves an out-of-scope orphan unretired', () => {
    const orphanScoped = seedCheckerProblem('orphan-gate', 'orphan-scoped');
    mutateHookStateStrict((state) => {
      state.triage_problems![orphanScoped].bindings = {
        artifacts: {},
        evaluator: { manifest_path: 'no-such/manifest.yaml', request_id: 'r', unit_ids: ['u1'] }
      };
    });
    const attempt = { session: SESSION, window_key: 'orphan-window', opened_at: ENTERED_AT + 10 };
    recordGateRun(SKILL, 'orphan-gate', PHASE, ENTERED_AT + 10, {}, undefined, { entered_at: ENTERED_AT, unit_ids: ['u2'] }, attempt);
    consumeGateRunSideEffects(attempt, []);
    expect(readHookState().triage_problems![orphanScoped].retired_at).toBeUndefined();
  });
});
