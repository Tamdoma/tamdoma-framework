/**
 * Residue acceptance CLI tests (plan D8).
 *
 * The CLI records operator answers plus the allowed gate transition in one
 * checked state-boundary operation: acceptances carry operator words beside
 * the recommendation, fix answers route, ambiguous lines stay open, and
 * hard-break acceptances are refused.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createHash } from 'crypto';
import { spawnSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';
import { buildTriageProblems, canonicalJson, residueDisposition } from '../../hooks/infrastructure/residue-triage';
import type { HookStateData, TriageBindings } from '../../hooks/infrastructure/hook-state-core';
import { hardBreakKey, hardBreakProblem } from '../../hooks/infrastructure/hook-state-core';

const SOURCE_ROOT = process.cwd();
const CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/record-residue-acceptance.ts');
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'residue-acceptance-'));
const SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
const STATE_PATH = path.join(SPEC_ROOT, 'orchestrator', '.hook-state.json');

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

function childEnv(): NodeJS.ProcessEnv {
  return { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: SPEC_ROOT };
}

function runCli(args: string[]): { status: number; stdout: string; stderr: string } {
  const result = spawnSync('bun', [CLI, ...args], { env: childEnv(), cwd: TEMP_ROOT, encoding: 'utf8', timeout: 60000 });
  return { status: result.status ?? -1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

function seedState(state: Record<string, unknown>): void {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
}

function readState(): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')) as Record<string, unknown>;
}

function writeFile(name: string, content: string): string {
  const abs = path.join(TEMP_ROOT, name);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return abs;
}

function seedProblems() {
  const problems = buildTriageProblems({
    leftovers: [
      { location: 'w/a.md', obligation: 'unit-a', effect: 'e', evidence: 'log line', uncertainty: 'u', evidence_revision: 'rev-a' },
      { location: 'w/b.md', obligation: 'unit-b', effect: 'e', evidence: 'log line', uncertainty: '', evidence_revision: 'rev-b' }
    ],
    gateFindings: [],
    unrunChecks: [],
    hardBreaks: []
  }, { phase: 'build' });
  const fact = { category: 'execution-failure', detail: 'boom', phase: 'build', dispatch: 'w1' };
  const factKey = hardBreakKey('execution', fact.phase, fact.dispatch, fact.detail);
  const hard = hardBreakProblem('execution', fact, factKey);
  const byId: Record<string, unknown> = {};
  for (const problem of [...problems, hard]) byId[problem.problem_id] = problem;
  seedState({ triage_problems: byId, hard_breaks: { [factKey]: { boundary: 'execution', ...fact, recorded_at: 1 } } });
  return { problems, hard };
}

test('mixed answers record one acceptance and route the other', () => {
  const { problems } = seedProblems();
  const report = writeFile('report.json', JSON.stringify(problems));
  const answers = writeFile('answers.txt', `${problems[0].problem_id}: good enough\n${problems[1].problem_id}: fix\n`);
  const run = runCli(['--report', report, '--answers', answers, '--operator', 'ivan', '--entered-at', '100']);
  expect(run.status).toBe(0);
  const summary = JSON.parse(run.stdout) as Record<string, unknown>;
  expect(summary.recorded).toEqual([problems[0].problem_id]);
  expect(summary.routed).toEqual([problems[1].problem_id]);
  expect(summary.open).toEqual([]);
  expect(summary.refused).toEqual([]);

  const state = readState();
  const acceptances = state.residue_acceptances as Record<string, Record<string, unknown>>;
  expect(Object.keys(acceptances)).toEqual([problems[0].problem_id]);
  expect(acceptances[problems[0].problem_id].operator_words).toBe('good enough');
  expect(acceptances[problems[0].problem_id].recommendation).toBe('harmless');
  expect(acceptances[problems[0].problem_id].evidence_revision).toBe('rev-a');
  expect(acceptances[problems[0].problem_id].operator).toBe('ivan');
  expect(acceptances[problems[0].problem_id].entered_at).toBe(100);
  const saved = (state.triage_problems as Record<string, Record<string, unknown>>)[problems[1].problem_id];
  expect(saved.answer).toBe('fix');
});

test('ambiguous lines stay open while matched answers record', () => {
  const { problems } = seedProblems();
  const report = writeFile('report.json', JSON.stringify(problems));
  const answers = writeFile('answers.txt', `not-a-problem-id: good enough\n${problems[0].problem_id} fix\n${problems[1].problem_id}: GOOD ENOUGH\n`);
  const run = runCli(['--report', report, '--answers', answers]);
  expect(run.status).toBe(0);
  const summary = JSON.parse(run.stdout) as Record<string, unknown>;
  expect(summary.recorded).toEqual([problems[1].problem_id]);
  expect(summary.routed).toEqual([]);
  expect((summary.open as string[]).length).toBe(2);

  const state = readState();
  const acceptances = state.residue_acceptances as Record<string, unknown>;
  expect(Object.keys(acceptances)).toEqual([problems[1].problem_id]);
});

test('hard-break acceptance is refused and writes nothing for it', () => {
  const { problems, hard } = seedProblems();
  const report = writeFile('report.json', JSON.stringify([...problems, hard]));
  const answers = writeFile('answers.txt', `${hard.problem_id}: good enough\n${problems[0].problem_id}: good enough\n`);
  const run = runCli(['--report', report, '--answers', answers]);
  expect(run.status).toBe(0);
  const summary = JSON.parse(run.stdout) as Record<string, unknown>;
  expect((summary.refused as Array<Record<string, string>>).map((r) => r.problem_id)).toEqual([hard.problem_id]);
  expect(summary.recorded).toEqual([problems[0].problem_id]);

  const state = readState();
  expect((state.residue_acceptances as Record<string, unknown>)[hard.problem_id]).toBeUndefined();
  expect((state.triage_problems as Record<string, Record<string, unknown>>)[hard.problem_id].answer).toBeUndefined();
});

test('accepted checker deletes its gate entries in the same operation', () => {
  const found = buildTriageProblems({
    leftovers: [],
    gateFindings: [{
      gateId: 'g1', finding_id: 'f1', skill: 'w', location: 'checker:g1:f1',
      obligation: 'build', effect: 'e', evidence: 'out', uncertainty: '', evidence_revision: 'f1'
    }],
    unrunChecks: [],
    hardBreaks: []
  }, { phase: 'build' });
  const byId: Record<string, unknown> = { [found[0].problem_id]: found[0] };
  seedState({
    triage_problems: byId,
    pending_verification_gates: {
      'g1::f1': { skill: 'w', gateId: 'g1', finding_id: 'f1', script: 's.sh', phase: 'build', output: 'out', set_at: 1 },
      'g1::f2': { skill: 'w', gateId: 'g1', finding_id: 'f2', script: 's.sh', phase: 'build', output: 'out2', set_at: 2 }
    }
  });
  const report = writeFile('report.json', JSON.stringify(found));
  const answers = writeFile('answers.txt', `${found[0].problem_id}: good enough\n`);
  const run = runCli(['--report', report, '--answers', answers]);
  expect(run.status).toBe(0);

  const state = readState();
  expect(Object.keys((state.pending_verification_gates as Record<string, unknown>)).sort()).toEqual(['g1::f2']);
  expect(Object.keys((state.residue_acceptances as Record<string, unknown>))).toEqual([found[0].problem_id]);
  // The problem record persists beside its acceptance.
  expect((state.triage_problems as Record<string, unknown>)[found[0].problem_id]).toBeDefined();
});

test('stale report revision leaves the problem open', () => {
  const { problems } = seedProblems();
  const stale = JSON.parse(JSON.stringify(problems)) as Array<Record<string, unknown>>;
  stale[0].evidence_revision = 'changed-bytes';
  const report = writeFile('report.json', JSON.stringify(stale));
  const answers = writeFile('answers.txt', `${problems[0].problem_id}: good enough\n`);
  const run = runCli(['--report', report, '--answers', answers]);
  expect(run.status).toBe(0);
  const summary = JSON.parse(run.stdout) as Record<string, unknown>;
  expect(summary.recorded).toEqual([]);
  expect(summary.open).toEqual([problems[0].problem_id]);
});

test('print-report dumps state problems; reruns stay single', () => {
  const { problems } = seedProblems();
  const dumped = runCli(['--print-report']);
  expect(dumped.status).toBe(0);
  expect((JSON.parse(dumped.stdout) as Array<{ problem_id: string }>).length).toBe(3);

  const report = writeFile('report.json', JSON.stringify(problems));
  const answers = writeFile('answers.txt', `${problems[0].problem_id}: good enough\n`);
  expect(runCli(['--report', report, '--answers', answers]).status).toBe(0);
  expect(runCli(['--report', report, '--answers', answers]).status).toBe(0);
  const state = readState();
  expect(Object.keys((state.residue_acceptances as Record<string, unknown>)).length).toBe(1);
});

test('usage and schema errors exit 1', () => {
  expect(runCli([]).status).toBe(1);
  expect(runCli(['--report', '/nonexistent.json', '--answers', '/nonexistent.txt']).status).toBe(1);
  const bad = writeFile('bad.json', '{"not":"an array"}');
  const answers = writeFile('answers.txt', 'x: fix\n');
  expect(runCli(['--report', bad, '--answers', answers]).status).toBe(1);
});

test('B-F5: a fix answer revokes the earlier CLI acceptance', () => {
  const { problems } = seedProblems();
  const report: string = writeFile('report.json', JSON.stringify(problems));
  const id: string = problems[0].problem_id;
  const answers: string = writeFile('answers.txt', `${id}: good enough\n`);
  expect(runCli(['--report', report, '--answers', answers]).status).toBe(0);
  fs.writeFileSync(answers, `${id}: fix\n`);
  const run: ReturnType<typeof runCli> = runCli(['--report', report, '--answers', answers]);
  expect(run.status).toBe(0);
  expect(JSON.parse(run.stdout).routed).toEqual([id]);
  const state: HookStateData = readState() as HookStateData;
  expect(residueDisposition(state, id).status).toBe('fix');
  expect(state.residue_acceptances?.[id]).toBeUndefined();
});

test('B-F3: re-entry blocks admission after the CLI removes an accepted finding', () => {
  const problems: ReturnType<typeof buildTriageProblems> = buildTriageProblems({
    leftovers: [],
    gateFindings: [{ gateId: 'g1', finding_id: 'f1', skill: 'w', location: 'checker:g1:f1', obligation: 'build', effect: 'e', evidence: 'out', uncertainty: '', evidence_revision: 'f1' }],
    unrunChecks: [], hardBreaks: []
  }, { phase: 'build' });
  seedState({
    triage_problems: { [problems[0].problem_id]: problems[0] },
    pending_verification_gates: { 'g1::f1': { skill: 'w', gateId: 'g1', finding_id: 'f1', script: 's.sh', phase: 'build', output: 'out', set_at: 1 } }
  });
  const report: string = writeFile('report.json', JSON.stringify(problems));
  const answers: string = writeFile('answers.txt', `${problems[0].problem_id}: good enough\n`);
  expect(runCli(['--report', report, '--answers', answers, '--entered-at', '100']).status).toBe(0);
  fs.writeFileSync(path.join(SPEC_ROOT, 'orchestrator', 'state.md'), '---\nmode: blueprint\nphase: build\nphase_entered_at: 200\n---\n');
  const rulePath: string = path.join(SOURCE_ROOT, '.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts');
  const code: string = `const rule = require(${JSON.stringify(rulePath)}).default; console.log(JSON.stringify(rule.run({skillName:'other-skill',handoff:{phase:'build'}},{phase:'pre'}).blocks));`;
  const run: ReturnType<typeof spawnSync> = spawnSync('bun', ['-e', code], { env: childEnv(), cwd: TEMP_ROOT, encoding: 'utf8', timeout: 60000 });
  expect(run.status).toBe(0);
  expect(JSON.parse(String(run.stdout))).toHaveLength(1);
  fs.unlinkSync(path.join(SPEC_ROOT, 'orchestrator', 'state.md'));
});

// ── accepted-residue-close: the printed recheck command (design D2) ──

const RESIDUE_SKILL_DISPATCH = {
  'h-residue.json': {
    session_id: 'sess-residue',
    skill: 'res-skill',
    handoff_path: 'h-residue.json',
    log_path: 'w/a.md',
    window_key: 'h-residue.json',
    opened_at: 42,
    claimed_at: 43,
    completed_at: 44
  }
};

function seedResidueAttempt(): { problems: ReturnType<typeof buildTriageProblems> } {
  const problems = buildTriageProblems({
    leftovers: [
      { location: 'w/a.md', obligation: 'pagespeed skipped', effect: 'e', evidence: 'log line', uncertainty: 'u', evidence_revision: 'rev-a' }
    ],
    gateFindings: [],
    unrunChecks: [],
    hardBreaks: []
  }, { phase: 'build' });
  problems[0].dispatch = 'h-residue.json';
  seedState({ triage_problems: { [problems[0].problem_id]: problems[0] }, skill_dispatches: RESIDUE_SKILL_DISPATCH });
  return { problems };
}

test('stdout stays one JSON document carrying recheck_command for the accepted attempt', () => {
  const { problems } = seedResidueAttempt();
  const report = writeFile('report.json', JSON.stringify(problems));
  const answers = writeFile('answers.txt', `${problems[0].problem_id}: good enough\n`);
  const run = runCli(['--report', report, '--answers', answers, '--operator', 'ivan', '--entered-at', '100']);
  expect(run.status).toBe(0);
  const summary = JSON.parse(run.stdout) as Record<string, unknown>;
  expect(summary.recorded).toEqual([problems[0].problem_id]);
  expect(summary.recheck_command).toBe(
    'bun .claude/hooks/scripts/recheck-completion.ts --step build'
    + ' --session sess-residue --window h-residue.json --opened_at 42');
});

test('recheck_command is null when no acceptance was recorded', () => {
  const { problems, hard } = seedProblems();
  const report = writeFile('report.json', JSON.stringify([...problems, hard]));
  const answers = writeFile('answers.txt', `${hard.problem_id}: good enough\n`);
  const run = runCli(['--report', report, '--answers', answers]);
  expect(run.status).toBe(0);
  const summary = JSON.parse(run.stdout) as Record<string, unknown>;
  expect(summary.recorded).toEqual([]);
  expect(summary.recheck_command).toBeNull();
});

// ── accepted-complaints-survive-edits: refusal chain (criterion 3) and
// re-entry re-answer (criterion 4) ──

function sha256(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

function inputsHash(inputs: Record<string, unknown>): string {
  return createHash('sha256').update(canonicalJson(inputs)).digest('hex');
}

interface RefusalSeed {
  problemId: string;
  bindings: TriageBindings;
}

function seedDriftedChecker(bindings: TriageBindings): RefusalSeed {
  const problems = buildTriageProblems({
    leftovers: [],
    gateFindings: [{ gateId: 'g1', finding_id: 'f1', skill: 'w', location: 'checker:g1:f1', obligation: 'build', effect: 'e', evidence: 'out', uncertainty: '', evidence_revision: 'f1' }],
    unrunChecks: [], hardBreaks: []
  }, { phase: 'build' });
  problems[0].bindings = bindings;
  seedState({
    triage_problems: { [problems[0].problem_id]: problems[0] },
    pending_verification_gates: { 'g1::f1': { skill: 'w', gateId: 'g1', finding_id: 'f1', script: 's.sh', phase: 'build', output: 'out', set_at: 1 } }
  });
  return { problemId: problems[0].problem_id, bindings };
}

function answerOnce(problemId: string, extraArgs: string[] = []): { status: number; summary: Record<string, unknown> } {
  const state = readState();
  const pinned = [(state.triage_problems as Record<string, unknown>)[problemId]];
  const report = writeFile('report.json', JSON.stringify(pinned));
  const answers = writeFile('answers.txt', `${problemId}: good enough\n`);
  const run = runCli(['--report', report, '--answers', answers, ...extraArgs]);
  return { status: run.status, summary: run.status === 0 ? JSON.parse(run.stdout) as Record<string, unknown> : { stderr: run.stderr } };
}

function expectRefusal(problemId: string, check: string): void {
  const { status, summary } = answerOnce(problemId);
  expect(status).toBe(0);
  expect(summary.recorded).toEqual([]);
  const refused = summary.refused as Array<{ problem_id: string; reason: string }>;
  expect(refused.length).toBe(1);
  expect(refused[0].problem_id).toBe(problemId);
  expect(refused[0].reason).toContain(check);
  const state = readState();
  expect((state.residue_acceptances as Record<string, unknown> | undefined)?.[problemId]).toBeUndefined();
  // A refused answer never touches the complaint's pending gate entry.
  expect((state.pending_verification_gates as Record<string, unknown>)['g1::f1']).toBeDefined();
  expect((state.triage_problems as Record<string, Record<string, unknown>>)[problemId].answer).toBeUndefined();
}

test('criterion 3: evidence-bytes drift and attempt drift together refuse naming artifact first', () => {
  writeFile('w/evidence.md', 'v1-bytes');
  writeFile('handoffs/h1.json', JSON.stringify({ id: 'h1', inputs: { a: 1 } }));
  const inputsSha = inputsHash({ a: 1 });
  const bindings: TriageBindings = {
    artifacts: {},
    attempt: { path: 'handoffs/h1.json', id: 'h1', inputs_sha: inputsSha }
  };
  const problems = buildTriageProblems({
    leftovers: [{ location: 'w/evidence.md', obligation: 'unit-a', effect: 'e', evidence: 'log', uncertainty: 'u', evidence_revision: sha256('v1-bytes') }],
    gateFindings: [], unrunChecks: [], hardBreaks: []
  }, { phase: 'build' });
  problems[0].bindings = bindings;
  seedState({ triage_problems: { [problems[0].problem_id]: problems[0] } });
  // Both the evidence file and the attempt handoff drift before the answer:
  // the refusal must name artifact, the first failing check in the order.
  writeFile('w/evidence.md', 'v2-bytes');
  writeFile('handoffs/h1.json', JSON.stringify({ id: 'h1', inputs: { a: 2 } }));
  const report = writeFile('report.json', JSON.stringify([problems[0]]));
  const answers = writeFile('answers.txt', `${problems[0].problem_id}: good enough\n`);
  const run = runCli(['--report', report, '--answers', answers]);
  expect(run.status).toBe(0);
  const summary = JSON.parse(run.stdout) as Record<string, unknown>;
  expect(summary.recorded).toEqual([]);
  const refused = summary.refused as Array<{ problem_id: string; reason: string }>;
  expect(refused.length).toBe(1);
  expect(refused[0].reason).toContain('artifact');
  expect(refused[0].reason).not.toContain('attempt');
  const state = readState();
  expect((state.residue_acceptances as Record<string, unknown> | undefined)?.[problems[0].problem_id]).toBeUndefined();
});

test('criterion 3: attempt drift on a never-accepted complaint refuses naming attempt', () => {
  writeFile('handoffs/h-att.json', JSON.stringify({ id: 'h1', inputs: { a: 1 } }));
  const inputsSha = inputsHash({ a: 1 });
  const seeded = seedDriftedChecker({
    artifacts: {},
    attempt: { path: 'handoffs/h-att.json', id: 'h1', inputs_sha: inputsSha }
  });
  writeFile('handoffs/h-att.json', JSON.stringify({ id: 'h1', inputs: { a: 2 } }));
  expectRefusal(seeded.problemId, 'attempt');
});

test('criterion 3: evaluator drift on a never-accepted complaint refuses naming evaluator', () => {
  writeFile('ev/manifest.yaml', 'blueprint: b\noutput_dir: /\nunits:\n  - unit_id: u-other\n');
  const seeded = seedDriftedChecker({
    artifacts: {},
    evaluator: { manifest_path: 'ev/manifest.yaml', request_id: 'recorded-request', unit_ids: ['u1'] }
  });
  expectRefusal(seeded.problemId, 'evaluator');
});

test('criterion 3: build drift on a never-accepted complaint refuses naming build', () => {
  writeFile('proj/dist/index.html', '<html>live bytes</html>');
  const seeded = seedDriftedChecker({
    artifacts: {},
    build: { project_path: 'proj', root: 'proj/dist', tree_sha: '0'.repeat(64), build_id: 'b1', built_at: '2026-01-01T00:00:00.000Z' }
  });
  expectRefusal(seeded.problemId, 'build');
});

test('criterion 3: re-answer of a voided acceptance is refused and the original acceptance is untouched', () => {
  writeFile('handoffs/h-re.json', JSON.stringify({ id: 'h1', inputs: { a: 1 } }));
  const inputsSha = inputsHash({ a: 1 });
  const seeded = seedDriftedChecker({
    artifacts: {},
    attempt: { path: 'handoffs/h-re.json', id: 'h1', inputs_sha: inputsSha }
  });
  const accepted = answerOnce(seeded.problemId, ['--entered-at', '100']);
  expect(accepted.status).toBe(0);
  expect(accepted.summary.recorded).toEqual([seeded.problemId]);
  const original = (readState().residue_acceptances as Record<string, unknown>)[seeded.problemId];
  expect(original).toBeDefined();
  // The attempt handoff drifts: the acceptance is now void and the re-answer
  // cannot cure it, so it is refused naming the binding and writes nothing.
  writeFile('handoffs/h-re.json', JSON.stringify({ id: 'h1', inputs: { a: 2 } }));
  const pendingBefore = readState().pending_verification_gates as Record<string, unknown> | undefined;
  const { status, summary } = answerOnce(seeded.problemId, ['--entered-at', '100']);
  expect(status).toBe(0);
  expect(summary.recorded).toEqual([]);
  const refused = summary.refused as Array<{ problem_id: string; reason: string }>;
  expect(refused.length).toBe(1);
  expect(refused[0].reason).toContain('attempt');
  const state = readState();
  expect((state.residue_acceptances as Record<string, unknown>)[seeded.problemId]).toEqual(original);
  // The first accepted answer deleted the complaint's pending entry in the
  // same operation; the refused re-answer leaves the pending map exactly as
  // it found it.
  expect(state.pending_verification_gates as Record<string, unknown> | undefined).toEqual(pendingBefore);
});

test('criterion 4: re-answer of a re-entry-voided acceptance records and reads accepted', () => {
  const seeded = seedDriftedChecker({ artifacts: {} });
  const first = answerOnce(seeded.problemId, ['--entered-at', '100']);
  expect(first.status).toBe(0);
  expect(first.summary.recorded).toEqual([seeded.problemId]);
  // The phase re-entered: nothing but the entry time changed, and the answer
  // itself cures that void because recording re-stamps entered_at.
  const second = answerOnce(seeded.problemId, ['--entered-at', '200']);
  expect(second.status).toBe(0);
  expect(second.summary.recorded).toEqual([seeded.problemId]);
  const state = readState() as HookStateData;
  const acceptance = state.residue_acceptances![seeded.problemId];
  expect(acceptance.entered_at).toBe(200);
  expect(residueDisposition(state, seeded.problemId, { phaseEnteredAt: 200 }).status).toBe('accepted');
});
