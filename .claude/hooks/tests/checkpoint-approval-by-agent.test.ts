/**
 * checkpoint-approval-by-agent tests (done-criteria 1-4)
 *
 * The fixed-word checkpoint ceremony is gone: with a gate awaiting_user, any
 * operator prompt — approve, A, APPROVED, B, C or D — leaves the gate status
 * and state.md unchanged and only stamps the prompt's key/time/text onto the
 * gate. `approve-checkpoint.ts --phase <phase>`, run from the main session,
 * resolves that open gate: it advances state.md, deletes the gate, records an
 * outcome carrying the stamp plus origin 'approve-checkpoint', and prints the
 * grouped held list. It refuses with one line — wrong phase, no stamp, an
 * approval_skill gate naming its owner, an open deliverable failure, a forked
 * caller — and a task notification never stamps. Driven through the real
 * UserPromptSubmit entry point and the real script. Harness follows
 * checkpoint-skip.test.ts / userprompt-deliverable-gate.test.ts.
 */

import { spawnSync, execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { test, expect, beforeAll, afterAll, beforeEach } from 'bun:test';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'checkpoint-approval-by-agent-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { mutateHookStateStrict, readHookState } = require('../infrastructure/hook-state');
const { recordDeliverableOutcome } = require('../infrastructure/deliverable-verification');
const { resetWorkspaceCache } = require('../infrastructure/paths');
const { parseWorkspaceStateSnapshot } = require('../infrastructure/phase-actor');

const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const BASH_LEASE_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-bash-lease.ts');
const APPROVE_SCRIPT = path.join(SOURCE_ROOT, '.claude/workflow/scripts/approve-checkpoint.ts');

const SESSION = 'session-approve-agent';
const SKILL = 'test-caa-worker';
const BP = 'test-caa-bp';
const PHASE = 'worker_gate';
const NEXT_PHASE = 'free';

function childEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: TEMP_ROOT,
    TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT
  };
}

function runHook(script: string, payload: Record<string, unknown>, timeout = 30000) {
  return spawnSync('bun', [script], {
    input: JSON.stringify(payload),
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

function runPrompt(prompt: string, timeout = 30000) {
  return runHook(PROMPT_HOOK, {
    hook_event_name: 'UserPromptSubmit',
    session_id: SESSION,
    prompt
  }, timeout);
}

function runApproveScript(args: string[], timeout = 30000) {
  return spawnSync('bun', [APPROVE_SCRIPT, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

// ============================================================================
// Fixture seeding
// ============================================================================

const BP_DIR = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global', 'blueprints');
const FIXTURE_DIR = path.join(SOURCE_ROOT, '.claude/hooks/tests/fixtures/checkpoint-approval');

function writeBlueprint(file: string, frontmatter: string): void {
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(path.join(BP_DIR, file), '---\n' + frontmatter + '---\n# body\n');
}

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  process.chdir(TEMP_ROOT);

  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template'),
    path.join(TEMP_ROOT, '.claude', 'workflow', '.spec-template'),
    { recursive: true }
  );

  execFileSync('git', ['init', TEMP_ROOT], { stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: TEMP_ROOT, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: TEMP_ROOT, stdio: 'pipe' });
  fs.writeFileSync(path.join(TEMP_ROOT, 'README.md'), '# test\n');
  execFileSync('git', ['add', '.'], { cwd: TEMP_ROOT, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'initial'], { cwd: TEMP_ROOT, stdio: 'pipe' });

  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global');
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );

  const skillDir = path.join(TEMP_ROOT, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), [
    '---',
    'name: ' + SKILL,
    'description: approval fixture skill',
    'argument-kind: handoff',
    'output-type: log',
    '---',
    '# ' + SKILL,
    ''
  ].join('\n'));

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
    '  - name: ' + NEXT_PHASE,
    '    skill: ' + SKILL,
    ''
  ].join('\n'));

  resetWorkspaceCache();
});

afterAll(() => {
  process.chdir(previousCwd);
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
  resetWorkspaceCache();
});

function orchestratorDir(): string {
  return path.join(TEST_SPEC_ROOT, 'orchestrator');
}

function statePath(): string {
  return path.join(orchestratorDir(), 'state.md');
}

function resetAll(): void {
  fs.rmSync(TEST_SPEC_ROOT, { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.temp'), { recursive: true, force: true });
  resetWorkspaceCache();
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "tamdoma-framework/1.0.0"',
    'mode: direct',
    'started: null',
    '---',
    '# Project Configuration',
    ''
  ].join('\n'));
  fs.writeFileSync(path.join(orchestratorDir(), 'git-config.yaml'), 'git_automation:\n  enabled: true\n');
}

function blueprintState(enteredAt?: number): number {
  const at = enteredAt ?? Date.now();
  fs.writeFileSync(statePath(), '---\n' +
    'mode: blueprint\n' +
    'blueprint: ' + BP + '\n' +
    'workflow_state: ready\n' +
    'phase: ' + PHASE + '\n' +
    'current_phase_index: 0\n' +
    'phase_entered_at: ' + at + '\n' +
    'blueprint_bindings: {}\n' +
    'selected_extension_ids: []\n' +
    '---\n# state\n');
  return at;
}

function readState(): any {
  return parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath());
}

function hookState(): any {
  return readHookState(true);
}

function seedGate(at: number, extra: Record<string, unknown> = {}): void {
  mutateHookStateStrict((state: Record<string, any>) => {
    state.checkpoint_gate = {
      blueprint: BP, phase: PHASE, phaseIndex: 0, skill: SKILL, scope: null,
      status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null,
      phase_entered_at: at, ...extra
    };
  });
}

function seedGateWithStamp(at: number): void {
  runPrompt('ship it');
  // runPrompt lands the stamp inside the hook; assert harness shape once here.
  expect(hookState().checkpoint_gate?.prompt_stamp?.text).toBe('ship it');
}

function seedDispatch(windowKey: string, logPath: string, outputs: Record<string, string> = {}): void {
  const handoffPath = `/.spec/handoffs/caa-${windowKey}.json`;
  const abs = path.join(TEST_SPEC_ROOT, 'handoffs', `caa-${windowKey}.json`);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify({
    $schema: 'handoff-v1', id: `caa-${windowKey}`, mode: 'blueprint', skill: SKILL,
    blueprint: BP, phase: PHASE, inputs: {}, outputs: { log_path: logPath, ...outputs }
  }));
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[windowKey] = {
      session_id: SESSION, skill: SKILL, handoff_path: handoffPath, log_path: logPath,
      window_key: windowKey, opened_at: Date.now(), completed_at: Date.now(), agent_id: 'agent-caa'
    };
  });
}

function seedDeliverableFailure(windowKey: string, failedPath: string): void {
  recordDeliverableOutcome({
    phase: PHASE, dispatchKey: windowKey, skill: SKILL, logPath: 'logs/caa.md',
    failed: [{ path: failedPath, source: 'handoff outputs.deliverable_path' }], unknown: [],
    handoff: JSON.parse(fs.readFileSync(path.join(TEST_SPEC_ROOT, 'handoffs', `caa-${windowKey}.json`), 'utf8')),
    handoffPath: `/.spec/handoffs/caa-${windowKey}.json`
  });
}

function taskNotificationPrompt(): string {
  const fixture = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'task-notification.json'), 'utf8'));
  return fixture.prompt;
}

// ============================================================================
// C1: fixed words never resolve; the prompt stamps the awaiting gate
// ============================================================================

test.each(['approve', 'A', 'APPROVED', 'B', 'C', 'D'])(
  'prompt "%s" leaves the gate awaiting and state.md unchanged, stamping the prompt onto the gate',
  (prompt) => {
    resetAll();
    const at = blueprintState();
    seedGate(at);
    const before = fs.readFileSync(statePath(), 'utf8');

    const result = runPrompt(prompt);

    expect(result.status).toBe(0);
    const gate = hookState().checkpoint_gate;
    expect(gate?.status).toBe('awaiting_user');
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
    expect(gate?.prompt_stamp?.text).toBe(prompt);
    expect(typeof gate?.prompt_stamp?.key).toBe('string');
    expect(gate?.prompt_stamp?.key.length).toBeGreaterThan(0);
    expect(typeof gate?.prompt_stamp?.at).toBe('number');
  }
);

test('an ordinary prompt stamps too — approval wording is the model call, not the record', () => {
  resetAll();
  const at = blueprintState();
  seedGate(at);
  const before = fs.readFileSync(statePath(), 'utf8');

  runPrompt('looks good, ship it');

  const gate = hookState().checkpoint_gate;
  expect(gate?.status).toBe('awaiting_user');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(gate?.prompt_stamp?.text).toBe('looks good, ship it');
});

test('a prompt with no gate awaiting writes no state', () => {
  resetAll();
  blueprintState();

  const before = fs.existsSync(path.join(orchestratorDir(), '.hook-state.json'))
    ? fs.readFileSync(path.join(orchestratorDir(), '.hook-state.json'), 'utf8')
    : null;
  runPrompt('approve');

  expect(hookState().checkpoint_gate).toBeUndefined();
  const after = fs.existsSync(path.join(orchestratorDir(), '.hook-state.json'))
    ? fs.readFileSync(path.join(orchestratorDir(), '.hook-state.json'), 'utf8')
    : null;
  expect(after).toBe(before);
});

// ============================================================================
// C2: the script resolves a stamped open gate
// ============================================================================

test('approve-checkpoint.ts --phase resolves the stamped gate: state.md advances, gate deletes, outcome holds the stamp and origin', () => {
  resetAll();
  const at = blueprintState();
  seedGate(at);
  seedGateWithStamp(at);

  const result = runApproveScript(['--phase', PHASE]);

  expect(result.status, 'script resolves: ' + result.stderr).toBe(0);
  const st = readState();
  expect(st.phase).toBe(NEXT_PHASE);
  expect(st.currentPhaseIndex).toBe(1);
  expect(hookState().checkpoint_gate).toBeUndefined();
  const outcomes = hookState().checkpoint_outcomes ?? {};
  const key = `${BP}:0:${PHASE}:${at}`;
  expect(outcomes[key], 'outcome bound to the phase entry').toBeDefined();
  expect(outcomes[key].outcome).toBe('approved');
  expect(outcomes[key].origin).toBe('approve-checkpoint');
  expect(outcomes[key].prompt_stamp?.text).toBe('ship it');
  expect(typeof outcomes[key].prompt_stamp?.key).toBe('string');
});

test('approval refuses when its stamped gate is rearmed during the deliverable check', async () => {
  resetAll();
  const at: number = blueprintState();
  const logPath: string = 'logs/caa-race.md';
  const deliverablePath: string = 'deliverables/caa-race.md';
  seedDispatch('w-race', logPath, { deliverable_path: deliverablePath });
  seedDeliverableFailure('w-race', deliverablePath);
  seedGate(at, { createdAt: at });
  seedGateWithStamp(at);
  for (const [relativePath, content] of [
    [logPath, '---\nskill: ' + SKILL + '\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\n---\n# Log\n'],
    [deliverablePath, '# Completed deliverable\n']
  ]) {
    const absolutePath: string = path.join(TEMP_ROOT, relativePath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, content);
  }

  const lock: string = path.join(orchestratorDir(), 'session-lease.json.lock');
  fs.writeFileSync(lock, String(process.pid), { flag: 'wx' });
  const approval: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = Bun.spawn(['bun', APPROVE_SCRIPT, '--phase', PHASE], {
    env: childEnv(), cwd: TEMP_ROOT, stdout: 'pipe', stderr: 'pipe'
  });
  const rearmedAt: number = at + 1;
  try {
    const deadline: number = Date.now() + 3000;
    while (hookState().triage_problems !== undefined && approval.exitCode === null && Date.now() < deadline) {
      await Bun.sleep(10);
    }
    expect(hookState().triage_problems, 'the CLI finished rechecking the old gate before acquiring the lease').toBeUndefined();
    blueprintState(rearmedAt);
    seedGate(rearmedAt, { createdAt: rearmedAt });
  } finally {
    fs.unlinkSync(lock);
    await approval.exited;
  }

  expect(approval.exitCode, await new Response(approval.stderr).text()).toBe(1);
  expect(readState().phase).toBe(PHASE);
  expect(hookState().checkpoint_gate?.phase_entered_at).toBe(rearmedAt);
  expect(hookState().checkpoint_gate?.prompt_stamp).toBeUndefined();
  expect(hookState().checkpoint_outcomes).toBeUndefined();
}, 10000);

// ============================================================================
// C3: refusals — one line, gate stays open
// ============================================================================

test('script refuses a phase that is not the open gate with one line naming the reason and keeps the gate open', () => {
  resetAll();
  const at = blueprintState();
  seedGate(at);
  seedGateWithStamp(at);

  const result = runApproveScript(['--phase', 'not-the-gate']);

  expect(result.status).not.toBe(0);
  const refusal = String(result.stderr).trim();
  const lines = refusal.split('\n');
  expect(lines, 'one refusal line').toHaveLength(1);
  expect(lines[0], 'the line names the wrong phase and the open gate').toContain('not-the-gate');
  expect(lines[0]).toContain(PHASE);
  expect(hookState().checkpoint_gate?.status).toBe('awaiting_user');
  expect(readState().phase).toBe(PHASE);
});

test('script refuses a gate holding no stamp and keeps it open', () => {
  resetAll();
  const at = blueprintState();
  seedGate(at);

  const result = runApproveScript(['--phase', PHASE]);

  expect(result.status).not.toBe(0);
  expect(String(result.stderr + result.stdout)).toContain(PHASE);
  expect(hookState().checkpoint_gate?.status).toBe('awaiting_user');
});

test('script refuses an approval_skill gate naming the owning skill', () => {
  resetAll();
  const at = blueprintState();
  seedGate(at, { approval_skill: 'admin-satellite-approve' });
  seedGateWithStamp(at);

  const result = runApproveScript(['--phase', PHASE]);

  expect(result.status).not.toBe(0);
  expect(String(result.stderr + result.stdout)).toContain('admin-satellite-approve');
  expect(hookState().checkpoint_gate?.status).toBe('awaiting_user');
});

test('script refuses on an open deliverable failure and keeps the gate open', () => {
  resetAll();
  const at = blueprintState();
  seedDispatch('w-deliverable', 'logs/caa-deliverable.md', { deliverable_path: 'deliverables/caa-missing.md' });
  seedDeliverableFailure('w-deliverable', 'deliverables/caa-missing.md');
  seedGate(at);
  seedGateWithStamp(at);

  const result = runApproveScript(['--phase', PHASE]);

  expect(result.status).not.toBe(0);
  expect(String(result.stderr + result.stdout)).toContain('deliverables/caa-missing.md');
  expect(hookState().checkpoint_gate?.status).toBe('awaiting_user');
  expect(readState().phase).toBe(PHASE);
});

test('a forked caller of the script is refused by pretool-bash-lease', () => {
  const result = runHook(BASH_LEASE_HOOK, {
    tool_name: 'Bash',
    tool_input: { command: 'bun .claude/workflow/scripts/approve-checkpoint.ts --phase ' + PHASE },
    session_id: SESSION,
    agent_id: 'agent-forked'
  });

  const out = String(result.stderr + result.stdout);
  expect(result.status !== 0 || out.includes('forked') || out.includes('BLOCK'), 'forked caller refused: ' + out).toBe(true);
});

// ============================================================================
// C4: notifications write nothing; control prompts still run
// ============================================================================

test('a compact-class prompt while a gate awaits warns and leaves the gate awaiting', () => {
  resetAll();
  // A compact-boundary prompt only warns when the workspace is not resume-ready.
  const wsOrch = path.join(TEST_SPEC_ROOT, 'workspaces', 'caa-ws', 'orchestrator');
  fs.mkdirSync(wsOrch, { recursive: true });
  fs.writeFileSync(statePath(), '---\nmode: blueprint\nworkspace: caa-ws\n---\n# state\n');
  fs.writeFileSync(path.join(wsOrch, 'state.md'), '---\nmode: blueprint\nworkflow_state: ready\n---\n# ws state\n');
  mutateHookStateStrict((state: Record<string, any>) => {
    state.checkpoint_gate = {
      blueprint: BP, phase: PHASE, phaseIndex: 0, skill: SKILL, scope: null,
      status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null, phase_entered_at: Date.now()
    };
  });

  const result = runPrompt('compact the conversation');

  expect(result.status).toBe(0);
  expect(String(result.stdout + result.stderr), 'compact-class prompt still warns').toContain('compact');
  const gate = hookState().checkpoint_gate;
  expect(gate?.status).toBe('awaiting_user');
  expect(gate?.prompt_stamp?.text).toBe('compact the conversation');
});

test('PARALLEL OVERRIDE while a gate awaits sets the override and leaves the gate awaiting', () => {
  resetAll();
  const at = blueprintState();
  seedGate(at);

  const result = runPrompt('PARALLEL OVERRIDE: ALLOW_SEQUENTIAL');

  expect(result.status).toBe(0);
  const state = hookState();
  expect(state.checkpoint_gate?.status).toBe('awaiting_user');
  expect(state.checkpoint_gate?.prompt_stamp?.text).toBe('PARALLEL OVERRIDE: ALLOW_SEQUENTIAL');
  expect(state.parallel_override, 'parallel override recorded').toBeDefined();
});

test('a task notification while a gate awaits writes no stamp and keeps the earlier stamp', () => {
  resetAll();
  const at = blueprintState();
  seedGate(at);
  seedGateWithStamp(at);
  const stamped = hookState().checkpoint_gate?.prompt_stamp?.key;

  const result = runPrompt(taskNotificationPrompt());

  expect(result.status).toBe(0);
  const gate = hookState().checkpoint_gate;
  expect(gate?.status).toBe('awaiting_user');
  expect(gate?.prompt_stamp?.key).toBe(stamped);
  expect(gate?.prompt_stamp?.text).toBe('ship it');
});

test('RESUME on a stopped gate still clears it', () => {
  resetAll();
  const at = blueprintState();
  seedGate(at, { status: 'stopped' });

  const result = runPrompt('RESUME');

  expect(result.status).toBe(0);
  expect(hookState().checkpoint_gate).toBeUndefined();
});

test('CHECKPOINT OVERRIDE: SKIP on the awaiting gate still resolves through the checked transition', () => {
  resetAll();
  const at = blueprintState();
  seedGate(at);
  seedGateWithStamp(at);

  const result = runPrompt('CHECKPOINT OVERRIDE: SKIP');

  expect(result.status).toBe(0);
  const st = readState();
  expect(st.phase).toBe(NEXT_PHASE);
  expect(hookState().checkpoint_gate).toBeUndefined();
  const outcomes = hookState().checkpoint_outcomes ?? {};
  expect(outcomes[`${BP}:0:${PHASE}:${at}`]?.outcome).toBe('skipped');
  expect(outcomes[`${BP}:0:${PHASE}:${at}`]?.origin).toBe('user-command');
});
