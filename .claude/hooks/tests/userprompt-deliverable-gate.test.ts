/**
 * Checkpoint deliverable-gate tests (U3).
 *
 * An approve prompt only stamps the awaiting gate; approve-checkpoint.ts
 * --phase then runs the deliverable recheck, so a stamped gate with an
 * unresolved verification failure is refused by the script naming phase
 * plus failed checks with the phase unchanged. The notice drain still
 * claims the batch line on the stamping prompt itself. Driven through the
 * real userprompt entry point and the real script.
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
const { resetWorkspaceCache } = require('../infrastructure/paths');

const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const APPROVE_SCRIPT = path.join(SOURCE_ROOT, '.claude/workflow/scripts/approve-checkpoint.ts');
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

function runApproveScript(args: string[], timeout = 30000) {
  return spawnSync('bun', [APPROVE_SCRIPT, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

// Approval is the operator flow: a prompt stamps the awaiting gate, then the
// script resolves the stamped gate or refuses it through the recheck.
function approveGate(prompt: string = 'A'): ReturnType<typeof runApproveScript> {
  runPrompt(prompt);
  return runApproveScript(['--phase', PHASE]);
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

function specJson(rel: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(TEST_SPEC_ROOT, rel), 'utf8')) as Record<string, unknown>;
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

function seedFailure(windowKey: string, failedPath: string, handoff: Record<string, unknown> | null = null, handoffPath: string | null = null): void {
  recordDeliverableOutcome({
    phase: PHASE, dispatchKey: windowKey, skill: SKILL, logPath: 'logs/u3.md',
    failed: [{ path: failedPath, source: 'handoff outputs.deliverable_path' }], unknown: [],
    handoff, handoffPath
  });
}

function writeStateMd(): string {
  return stateFile('orchestrator/state.md', [
    '---', 'mode: blueprint', `blueprint: ${BP}`, 'workflow_state: ready', `phase: ${PHASE}`,
    'current_phase_index: 0', `phase_entered_at: ${Date.now()}`, 'blueprint_bindings: {}', 'selected_extension_ids: []', '---', '', '# state', ''
  ].join('\n'));
}

const BP_DIR = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global', 'blueprints');

function writeBlueprint(file: string, frontmatter: string): void {
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(path.join(BP_DIR, file), '---\n' + frontmatter + '---\n# body\n');
}

beforeAll(() => {
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template'),
    path.join(TEMP_ROOT, '.claude', 'workflow', '.spec-template'),
    { recursive: true }
  );

  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global');
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );

  writeBlueprint(BP + '.md', [
    'name: ' + BP,
    'version: "1.0.0"',
    'type: blueprint',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: ' + PHASE,
    '    skill: ' + SKILL,
    '    checkpoint: true',
    ''
  ].join('\n'));

  resetWorkspaceCache();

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
  resetWorkspaceCache();
});

test('A with an unresolved failure is refused naming phase plus check; phase unchanged', () => {
  const missing = `deliverables/u3-${Date.now()}.md`;
  const logPath = writeFactsLog(missing);
  const handoffPath = writeHandoff('refuse', logPath, { deliverable_path: missing });
  seedDispatch('handoffs/u3-refuse.json', handoffPath, logPath);
  seedFailure('handoffs/u3-refuse.json', missing, specJson('handoffs/u3-refuse.json'), 'handoffs/u3-refuse.json');
  seedGate();
  const stateMd = writeStateMd();
  const before = fs.readFileSync(stateMd, 'utf8');

  const result = approveGate('A');

  expect(result.status, 'script refuses the failing recheck').not.toBe(0);
  const out = String(result.stderr + result.stdout);
  expect(out).toContain(PHASE);
  expect(out).toContain(missing);
  expect(out).not.toContain('Checkpoint approved');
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
  seedFailure('handoffs/u3-fixed.json', missing, specJson('handoffs/u3-fixed.json'), 'handoffs/u3-fixed.json');
  seedGate();
  writeStateMd();
  writeRepoFile(missing, '# Fixed\n');

  const result = approveGate('A');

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
  seedFailure('handoffs/u3-accepted.json', missing, specJson('handoffs/u3-accepted.json'), 'handoffs/u3-accepted.json');
  seedGate();
  writeStateMd();
  const problemId = Object.keys(readHookState().triage_problems ?? {})[0];
  // The file stays missing: the recheck re-saves the same record id and the
  // recorded acceptance survives the merge, so A proceeds on acceptance alone.
  // The acceptance stamps the live phase entry: an entry-less stamp is void
  // under a blueprint entry.
  const enteredMatch = /phase_entered_at: (\d+)/.exec(fs.readFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator/state.md'), 'utf8'));
  recordAnswer(problemId, 'good enough', 'accepted', 'operator', { phase: PHASE, enteredAt: Number(enteredMatch![1]) });

  const result = approveGate('A');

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

  // The stamping prompt itself drains the pending notice; the script then
  // resolves the gate, and a later prompt has nothing left to drain.
  const first = runPrompt('APPROVE');
  expect(first.status).toBe(0);
  expect(String(first.stdout)).toContain('Batch u3-drain complete');

  const approved = runApproveScript(['--phase', PHASE]);
  expect(approved.status).toBe(0);
  expect(String(approved.stdout)).toContain('Checkpoint approved');

  const second = runPrompt('PROCEED');
  expect(second.status).toBe(0);
  expect(String(second.stdout)).not.toContain('Batch u3-drain complete');
});

test('A preserves a failed placeholder check until its inventory file is repaired', () => {
  const output: string = writeRepoFile('deliverables/placeholder.md', '# [TODO]\n');
  const logPath: string = writeFactsLog(output);
  writeRepoFile(logPath, ['---', `skill: ${SKILL}`, 'result: DONE', 'coverage: complete',
    'units: []', `inventory: [${output}]`, '---', '# Log'].join('\n'));
  const handoffPath: string = writeHandoff('placeholder', logPath);
  seedDispatch('handoffs/u3-placeholder.json', handoffPath, logPath);
  seedFailure('handoffs/u3-placeholder.json', output, specJson('handoffs/u3-placeholder.json'), 'handoffs/u3-placeholder.json');
  seedGate();
  const stateMd: string = writeStateMd();
  const before: string = fs.readFileSync(stateMd, 'utf8');

  const refused: ReturnType<typeof runApproveScript> = approveGate('A');

  expect(refused.status, 'script refuses the failing recheck').not.toBe(0);
  const refusedOut = String(refused.stderr + refused.stdout);
  expect(refusedOut).toContain(PHASE);
  expect(refusedOut).toContain(output);
  expect(fs.readFileSync(stateMd, 'utf8')).toBe(before);
  expect(readHookState().checkpoint_gate?.status).toBe('awaiting_user');
  const problems: Array<{ obligation: string; effect: string }> = Object.values(readHookState().triage_problems);
  expect(problems).toHaveLength(1);
  expect(problems[0].obligation).toBe(output);
  expect(problems[0].effect).toContain('[TODO]');

  writeRepoFile(output, '# Finished\n');
  const approved: ReturnType<typeof runApproveScript> = approveGate('A');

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
    failed: verification.failed, unknown: verification.unknown,
    handoff, handoffPath: windowKey });
  if (scenario === 'expired dispatch') {
    mutateHookStateStrict((state: { skill_dispatches?: object }) => { delete state.skill_dispatches; });
  } else {
    stateFile(handoffPath.slice('/.spec/'.length), '{');
  }
  seedGate();
  const stateMd: string = writeStateMd();
  const before: string = fs.readFileSync(stateMd, 'utf8');

  const refused: ReturnType<typeof runApproveScript> = approveGate('A');

  expect(refused.status, 'script refuses the unknown check').not.toBe(0);
  const refusedOut = String(refused.stderr + refused.stdout);
  expect(refusedOut).toContain(PHASE);
  expect(refusedOut).toContain('BOGUS');
  expect(fs.readFileSync(stateMd, 'utf8')).toBe(before);
  expect(readHookState(true).checkpoint_gate?.status).toBe('awaiting_user');
  const problems: Array<{ skill: string }> = Object.values(readHookState().triage_problems);
  expect(problems).toHaveLength(1);
  expect(problems[0].skill).toBe(SKILL);
});

// ── deliverable-acceptance-close (#763): checkpoint Approve after an excused
// completion. deliverableRefusal re-records through the same binding the
// completion path wrote, so an accepted still-missing file approves with no
// second answer while a promoted file voids the acceptance and asks once.

test('Approve after an excused completion accepts a still-missing accepted file with no second answer', () => {
  const missing = `deliverables/u3-excused-${Date.now()}.md`;
  const logPath = writeFactsLog(missing);
  const handoffPath = writeHandoff('excused-missing', logPath, { deliverable_path: missing });
  seedDispatch('handoffs/u3-excused-missing.json', handoffPath, logPath);
  seedFailure('handoffs/u3-excused-missing.json', missing,
    specJson('handoffs/u3-excused-missing.json'), 'handoffs/u3-excused-missing.json');
  seedGate();
  writeStateMd();
  const problemId = Object.keys(readHookState().triage_problems ?? {})[0];
  const enteredMatch = /phase_entered_at: (\d+)/.exec(fs.readFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator/state.md'), 'utf8'));
  recordAnswer(problemId, 'good enough', 'accepted missing deliverable', 'operator', { phase: PHASE, enteredAt: Number(enteredMatch![1]) });

  const result = approveGate('A');

  expect(result.status).toBe(0);
  expect(String(result.stdout)).toContain('Checkpoint approved');
  expect(readHookState(true).checkpoint_gate).toBeUndefined();
  const problem = readHookState(true).triage_problems?.[problemId];
  const bindings = problem?.bindings as { attempt?: { path?: unknown; id?: unknown }; artifacts?: Record<string, string> } | undefined;
  expect(bindings?.attempt?.path, 'the stored binding names the dispatch handoff path').toBe('handoffs/u3-excused-missing.json');
  expect(bindings?.attempt?.id, 'the stored binding names the handoff id').toBe('u3-excused-missing');
  expect(bindings?.artifacts, 'the still-missing file binds no artifact').toEqual({});
});

test('Approve refuses after promotion moved an accepted existing file, then one fresh acceptance clears it', () => {
  // The accepted file carries a placeholder the scan read: its sha is bound
  // in the recorded problem's artifacts, so promotion moving it away voids
  // the answer.
  const existing = `deliverables/u3-promoted-${Date.now()}.md`;
  writeRepoFile(existing, '# Deliverable [TODO]\n');
  const logPath = `logs/u3-moved-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.md`;
  writeRepoFile(logPath, ['---', `skill: ${SKILL}`, 'result: DONE', 'coverage: complete', 'units: []', `inventory: [${existing}]`, '---', '', '# Log', '', 'worked'].join('\n'));
  const handoffPath = writeHandoff('excused-moved', logPath, { deliverable_path: existing });
  seedDispatch('handoffs/u3-excused-moved.json', handoffPath, logPath);
  const verification = runDeliverableVerification(logPath, specJson('handoffs/u3-excused-moved.json'), SKILL);
  recordDeliverableOutcome({
    phase: PHASE, dispatchKey: 'handoffs/u3-excused-moved.json', skill: SKILL, logPath,
    failed: verification.failed, unknown: verification.unknown,
    handoff: specJson('handoffs/u3-excused-moved.json'), handoffPath: 'handoffs/u3-excused-moved.json'
  });
  seedGate();
  const stateMd = writeStateMd();
  const problemId = Object.keys(readHookState().triage_problems ?? {})[0];
  const enteredAt = Number(/phase_entered_at: (\d+)/.exec(fs.readFileSync(stateMd, 'utf8'))![1]);
  recordAnswer(problemId, 'good enough', 'accepted the scanned bytes', 'operator', { phase: PHASE, enteredAt });

  // The excused completion promoted the deliverable: bytes live under the
  // shared root now, so the local read fails the recheck the Approve runs.
  fs.rmSync(path.join(TEMP_ROOT, existing));
  writeRepoFile('.spec/shared/deliverables/design/tokens/moved.md', '# Deliverable\n');

  const refused = approveGate('A');
  expect(refused.status, 'script refuses the moved path').not.toBe(0);
  const refusedOut = String(refused.stderr + refused.stdout);
  expect(refusedOut, 'approve refused naming the moved path').toContain(existing);
  expect(refusedOut).toContain(PHASE);
  expect(readHookState(true).checkpoint_gate?.status).toBe('awaiting_user');

  // The refusal re-recorded the problem with an empty artifact binding; a
  // single fresh acceptance against it clears the gate.
  recordAnswer(problemId, 'good enough', 'accepted after the move', 'operator', { phase: PHASE, enteredAt });
  const approved = approveGate('A');
  expect(approved.status).toBe(0);
  expect(String(approved.stdout)).toContain('Checkpoint approved');
  expect(readHookState(true).checkpoint_gate).toBeUndefined();
});
