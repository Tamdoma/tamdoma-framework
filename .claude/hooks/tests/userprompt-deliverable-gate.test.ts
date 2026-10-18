/**
 * Checkpoint deliverable-gate tests (U3).
 *
 * Typing A with an unresolved verification failure is refused naming
 * phase plus failed checks with the phase unchanged; the notice drain no
 * longer swallows A. Driven through the real userprompt entry point.
 */

import { test, expect, beforeAll, afterAll, beforeEach } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'userprompt-deliverable-gate-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;

const { mutateHookStateStrict, readHookState } = require('../infrastructure/hook-state');
const { recordDeliverableOutcome, runDeliverableVerification } = require('../infrastructure/deliverable-verification');
const { recordAnswer } = require('../infrastructure/residue-triage');

const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const SKILL = 'test-u3-worker';
const SESSION = 'sess-u3';
const BP = 'u3-bp';
const PHASE = 'phase-x';

function childEnv(): NodeJS.ProcessEnv {
  return { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT };
}

function runPrompt(prompt: string, sessionId: string = SESSION) {
  return spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: sessionId, prompt }),
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
}

function writeRepoFile(rel: string, content: string): string {
  const abs = path.join(TEMP_ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
  return rel;
}

function stateFile(rel: string, content: string): string {
  const abs = path.join(TEST_SPEC_ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
  return abs;
}

function writeFactsLog(missing: string): string {
  const rel = `logs/u3-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.md`;
  writeRepoFile(rel, ['---', `skill: ${SKILL}`, 'result: DONE', 'coverage: complete', 'units: []', 'inventory: []', '---', '', '# Log', '', 'worked'].join('\n'));
  return rel;
}

function writeHandoff(tag: string, logPath: string, extraOutputs: Record<string, string> = {}): string {
  const handoffPath = `handoffs/u3-${tag}.json`;
  stateFile(handoffPath, JSON.stringify({
    $schema: 'handoff-v1', id: `u3-${tag}`, mode: 'blueprint', skill: SKILL,
    blueprint: BP, phase: PHASE, inputs: {}, outputs: { log_path: logPath, ...extraOutputs }
  }));
  return `/.spec/${handoffPath}`;
}

function seedGate(): void {
  mutateHookStateStrict((state: Record<string, any>) => {
    state.checkpoint_gate = {
      blueprint: BP, phase: PHASE, phaseIndex: 0, skill: SKILL, scope: null,
      status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null, override: null
    };
  });
}

function seedDispatch(windowKey: string, handoffPath: string, logPath: string, extra: Record<string, any> = {}): void {
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[windowKey] = {
      session_id: SESSION, skill: SKILL, handoff_path: handoffPath, log_path: logPath,
      window_key: windowKey, opened_at: Date.now(), completed_at: Date.now(), agent_id: 'agent-u3', ...extra
    };
  });
}

function seedFailure(windowKey: string, failedPath: string): void {
  recordDeliverableOutcome({
    phase: PHASE, dispatchKey: windowKey, skill: SKILL, logPath: 'logs/u3.md',
    failed: [{ path: failedPath, source: 'handoff outputs.deliverable_path' }], unknown: []
  });
}

function writeStateMd(): string {
  return stateFile('orchestrator/state.md', [
    '---', 'mode: blueprint', `blueprint: ${BP}`, 'workflow_state: ready', `phase: ${PHASE}`,
    'current_phase_index: 0', `phase_entered_at: ${Date.now()}`, 'blueprint_bindings: {}', 'selected_extension_ids: []', '---', '', '# state', ''
  ].join('\n'));
}

beforeAll(() => {
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template'),
    path.join(TEMP_ROOT, '.claude', 'workflow', '.spec-template'),
    { recursive: true }
  );
  const dir = path.join(TEMP_ROOT, '.claude', 'skills', SKILL);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), ['---', 'name: ' + SKILL, 'description: u3 fixture', 'argument-kind: handoff', 'output-type: log', '---', '# ' + SKILL, ''].join('\n'));
});

beforeEach(() => {
  mutateHookStateStrict((state: Record<string, any>) => {
    for (const key of Object.keys(state)) delete state[key];
  });
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

test('A with an unresolved failure is refused naming phase plus check; phase unchanged', () => {
  const missing = `deliverables/u3-${Date.now()}.md`;
  const logPath = writeFactsLog(missing);
  const handoffPath = writeHandoff('refuse', logPath, { deliverable_path: missing });
  seedDispatch('handoffs/u3-refuse.json', handoffPath, logPath);
  seedFailure('handoffs/u3-refuse.json', missing);
  seedGate();
  const stateMd = writeStateMd();
  const before = fs.readFileSync(stateMd, 'utf8');

  const result = runPrompt('A');

  expect(result.status).toBe(0);
  expect(String(result.stdout)).toContain(PHASE);
  expect(String(result.stdout)).toContain(missing);
  expect(String(result.stdout)).not.toContain('Checkpoint approved');
  expect(fs.readFileSync(stateMd, 'utf8')).toBe(before);
  expect(readHookState().checkpoint_gate?.status).toBe('awaiting_user');
});

test('A with no armed checkpoint behaves as today', () => {
  const result = runPrompt('A');

  expect(result.status).toBe(0);
  expect(String(result.stdout)).not.toContain('Checkpoint approved');
  expect(String(result.stdout)).not.toContain('still fails verification');
});

test('A after the files are fixed clears and proceeds', () => {
  const missing = `deliverables/u3-fixed-${Date.now()}.md`;
  const logPath = writeFactsLog(missing);
  const handoffPath = writeHandoff('fixed', logPath, { deliverable_path: missing });
  seedDispatch('handoffs/u3-fixed.json', handoffPath, logPath);
  seedFailure('handoffs/u3-fixed.json', missing);
  seedGate();
  writeStateMd();
  writeRepoFile(missing, '# Fixed\n');

  const result = runPrompt('A');

  expect(result.status).toBe(0);
  expect(String(result.stdout)).toContain('Checkpoint approved');
  expect(readHookState().checkpoint_gate).toBeUndefined();
  expect(Object.keys(readHookState().triage_problems ?? {}).length).toBe(0);
});

test('accepted failure lets A proceed', () => {
  const missing = `deliverables/u3-accepted-${Date.now()}.md`;
  const logPath = writeFactsLog(missing);
  const handoffPath = writeHandoff('accepted', logPath, { deliverable_path: missing });
  seedDispatch('handoffs/u3-accepted.json', handoffPath, logPath);
  seedFailure('handoffs/u3-accepted.json', missing);
  seedGate();
  writeStateMd();
  const problemId = Object.keys(readHookState().triage_problems ?? {})[0];
  // The file stays missing: the recheck re-saves the same record id and the
  // recorded acceptance survives the merge, so A proceeds on acceptance alone.
  // The acceptance stamps the live phase entry: an entry-less stamp is void
  // under a blueprint entry.
  const enteredMatch = /phase_entered_at: (\d+)/.exec(fs.readFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator/state.md'), 'utf8'));
  recordAnswer(problemId, 'good enough', 'accepted', 'operator', { phase: PHASE, enteredAt: Number(enteredMatch![1]) });

  const result = runPrompt('A');

  expect(result.status).toBe(0);
  expect(String(result.stdout)).toContain('Checkpoint approved');
});

test('A resolves with a notice pending and the notice still drains after', () => {
  const logPath = writeFactsLog('drain');
  seedDispatch('handoffs/u3-drain.json', writeHandoff('drain', logPath), logPath, {
    notice_pending: true, notice_line: 'Batch u3-drain complete \u2014 log: ' + logPath
  });
  seedGate();
  writeStateMd();

  const first = runPrompt('APPROVE');
  expect(first.status).toBe(0);
  expect(String(first.stdout)).toContain('Checkpoint approved');

  const second = runPrompt('PROCEED');
  expect(second.status).toBe(0);
  expect(String(second.stdout)).toContain('Batch u3-drain complete');
});

test('A preserves a failed placeholder check until its inventory file is repaired', () => {
  const output: string = writeRepoFile('deliverables/placeholder.md', '# [TODO]\n');
  const logPath: string = writeFactsLog(output);
  writeRepoFile(logPath, ['---', `skill: ${SKILL}`, 'result: DONE', 'coverage: complete',
    'units: []', `inventory: [${output}]`, '---', '# Log'].join('\n'));
  const handoffPath: string = writeHandoff('placeholder', logPath);
  seedDispatch('handoffs/u3-placeholder.json', handoffPath, logPath);
  seedFailure('handoffs/u3-placeholder.json', output);
  seedGate();
  const stateMd: string = writeStateMd();
  const before: string = fs.readFileSync(stateMd, 'utf8');

  const refused: ReturnType<typeof runPrompt> = runPrompt('A');

  expect(refused.status).toBe(0);
  expect(String(refused.stdout)).toContain(PHASE);
  expect(String(refused.stdout)).toContain(output);
  expect(fs.readFileSync(stateMd, 'utf8')).toBe(before);
  expect(readHookState().checkpoint_gate?.status).toBe('awaiting_user');
  const problems: Array<{ obligation: string; effect: string }> = Object.values(readHookState().triage_problems);
  expect(problems).toHaveLength(1);
  expect(problems[0].obligation).toBe(output);
  expect(problems[0].effect).toContain('[TODO]');

  writeRepoFile(output, '# Finished\n');
  const approved: ReturnType<typeof runPrompt> = runPrompt('A');

  expect(approved.status).toBe(0);
  expect(readHookState(true).checkpoint_gate).toBeUndefined();
  expect(Object.keys(readHookState().triage_problems ?? {})).toHaveLength(0);
});

test.each(['expired dispatch', 'unparsable handoff'])('A refuses an unknown check with %s', (scenario: string) => {
  const logPath: string = writeFactsLog(scenario);
  writeRepoFile(logPath, fs.readFileSync(path.join(TEMP_ROOT, logPath), 'utf8').replace('result: DONE', 'result: BOGUS'));
  const handoffPath: string = writeHandoff(`unknown-${scenario}`, logPath);
  const windowKey: string = `handoffs/unknown-${scenario}.json`;
  seedDispatch(windowKey, handoffPath, logPath);
  const handoff: { skill: string; mode: string; outputs: { log_path: string } } = {
    skill: SKILL, mode: 'direct', outputs: { log_path: logPath }
  };
  const verification: { failed: Array<{ path: string; source: string }>; unknown: Array<{ reason: string }> } =
    runDeliverableVerification(logPath, handoff, SKILL);
  expect(verification.unknown).toHaveLength(1);
  recordDeliverableOutcome({ phase: PHASE, dispatchKey: windowKey, skill: SKILL, logPath,
    failed: verification.failed, unknown: verification.unknown });
  if (scenario === 'expired dispatch') {
    mutateHookStateStrict((state: { skill_dispatches?: object }) => { delete state.skill_dispatches; });
  } else {
    stateFile(handoffPath.slice('/.spec/'.length), '{');
  }
  seedGate();
  const stateMd: string = writeStateMd();
  const before: string = fs.readFileSync(stateMd, 'utf8');

  const refused: ReturnType<typeof runPrompt> = runPrompt('A');

  expect(refused.status).toBe(0);
  expect(String(refused.stdout)).toContain(PHASE);
  expect(String(refused.stdout)).toContain('BOGUS');
  expect(fs.readFileSync(stateMd, 'utf8')).toBe(before);
  expect(readHookState(true).checkpoint_gate?.status).toBe('awaiting_user');
  const problems: Array<{ skill: string }> = Object.values(readHookState().triage_problems);
  expect(problems).toHaveLength(1);
  expect(problems[0].skill).toBe(SKILL);
});
