/**
 * Checkpoint SKIP tests (done-criteria 1-5, 7 + unrun-checkpoint-skip 1-4)
 *
 * CHECKPOINT OVERRIDE: SKIP resolves the live checkpoint gate through the
 * same checked transition approval uses, advances state.md once, records a
 * durable 'skipped' outcome bound to the phase entry, and refuses with a
 * reason when approval would refuse, when no matching gate is live, or when
 * the phase declares approval_required. With no live gate, SKIP derives a
 * transient target from the locked snapshot only when the current effective
 * phase is checkpoint:true with a phase entry time, runs the same checked
 * transition, and refuses otherwise; an approve prompt only stamps the gate
 * so approve-checkpoint.ts --phase can resolve it, and an approve prompt
 * with no gate does nothing.
 * Driven through the real UserPromptSubmit entry point against real
 * hook-state and state.md, with the completion boundary proving the next
 * phase's dispatch is credited. Harness follows
 * phase-advance-replays.test.ts.
 */

import { spawnSync, execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { forkPromptEntry } from './harness/paged-prompt';
import { test, expect, beforeAll, afterAll } from 'bun:test';
import { latestCompletedPhaseDispatch } from '../infrastructure/walk-receipt';
import { reconcileChecked } from '../infrastructure/hook-state-checkpoint';
import { commitStepOutputs } from '../infrastructure/step-commit';
import type { HookStateData } from '../infrastructure/hook-state-core';
import type { WorkspaceStateSnapshot } from '../infrastructure/phase-actor';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'checkpoint-skip-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { readHookState, mutateHookStateStrict } = require('../infrastructure/hook-state');
const { recordHandback } = require('../infrastructure/hook-state-tracking');
const { resetWorkspaceCache } = require('../infrastructure/paths');
const { parseWorkspaceStateSnapshot } = require('../infrastructure/phase-actor');

const SKILL_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const POST_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const STOP_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstop-skill.ts');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const APPROVE_SCRIPT = path.join(SOURCE_ROOT, '.claude/workflow/scripts/approve-checkpoint.ts');

const SESSION = 'session-skip';
const SKILL = 'test-skip-worker';
const BP = 'test-skip-bp';
const SEO_BP = 'seo/backlink-portfolio-audit';

let seq = 0;
function nextId(prefix: string): string {
  return prefix + '-' + (++seq) + '-' + Math.random().toString(36).slice(2, 8);
}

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

function skipCheckpoint(): ReturnType<typeof runPrompt> {
  // A completed batch dispatch leaves a notice_pending line; the first
  // UserPromptSubmit drains it, so the control prompt lands on the second.
  runPrompt('continue');
  return runPrompt('CHECKPOINT OVERRIDE: SKIP');
}

// Approval is the operator flow: a prompt stamps the awaiting gate, then the
// script resolves the stamped gate through the same checked transition.
function approveCheckpointFor(phase: string, noticeDrain: boolean = true): ReturnType<typeof runApproveScript> {
  if (noticeDrain) {
    runPrompt('continue');
  }
  runPrompt('APPROVE');
  return runApproveScript(['--phase', phase]);
}

// ============================================================================
// Fixture seeding
// ============================================================================

const BP_DIR = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global', 'blueprints');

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
  const lensDir = path.join(TEMP_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data');
  fs.mkdirSync(lensDir, { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
    path.join(lensDir, 'lens-connector-handoff.schema.json')
  );

  // Git-backed temp repo so checkpoint step commits run for real.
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

  // The real seo package for the approval_required proof (criterion 5).
  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo'), { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'workspaces', 'seo', 'manifest.yaml'),
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'manifest.yaml')
  );
  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'blueprints'), { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'workspaces', 'seo', 'blueprints', 'backlink-portfolio-audit.md'),
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'blueprints', 'backlink-portfolio-audit.md')
  );

  const skillDir = path.join(TEMP_ROOT, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), [
    '---',
    'name: ' + SKILL,
    'description: skip fixture skill',
    'model: claude-opus-5-5',
    'effort: medium',
    'context: fork',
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
    '  - name: worker_gate',
    '    skill: ' + SKILL,
    '    checkpoint: true',
    '  - name: manual_gate',
    '    skill: manual',
    '    checkpoint: true',
    '  - name: free',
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

// ============================================================================
// State helpers
// ============================================================================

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

function blueprintState(blueprintName: string, phase: string, index: number, enteredAt?: number, extras?: { omitEnteredAt?: boolean; selectedExtensionIds?: string[] }): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(statePath(), '---\n' +
    'mode: blueprint\n' +
    'blueprint: ' + blueprintName + '\n' +
    'workflow_state: ready\n' +
    'phase: ' + phase + '\n' +
    'current_phase_index: ' + index + '\n' +
    (extras?.omitEnteredAt ? '' : 'phase_entered_at: ' + (enteredAt ?? Date.now()) + '\n') +
    'blueprint_bindings: {}\n' +
    'selected_extension_ids: ' + (extras?.selectedExtensionIds ? JSON.stringify(extras.selectedExtensionIds) : '[]') + '\n' +
    '---\n# state\n');
}

function readState(): any {
  return parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath());
}

function hookState(): any {
  return readHookState(true);
}

function dispatches(): Record<string, any> {
  return hookState().skill_dispatches ?? {};
}

function checkpointOutcomes(): Record<string, any> {
  return hookState().checkpoint_outcomes ?? {};
}

let handoffSeq = 0;
function phaseHandoff(skill: string, phase: string, blueprintName: string, extraOutputs: Record<string, string> = {}, extra: Record<string, unknown> = {}) {
  const n = ++handoffSeq;
  const handoff: Record<string, any> = {
    $schema: 'handoff-v1',
    id: 'h-' + n,
    mode: 'blueprint',
    skill,
    blueprint: blueprintName,
    phase,
    objective: 'phase ' + phase + ' work',
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/' + skill + '/2026-11-12-' + phase.replace(/_/g, '-') + '-' + n + '.md', ...extraOutputs },
    ...extra
  };
  const abs = path.join(orchestratorDir(), 'handoffs', 'h-' + n + '-' + phase + '.json');
  return { abs, handoff };
}

function writeHandoff(abs: string, handoff: Record<string, unknown>): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
}

function handoffArg(handoffAbs: string): string {
  return '/.spec/' + path.relative(TEST_SPEC_ROOT, handoffAbs).split(path.sep).join('/');
}

function dispatchKey(handoffAbs: string): string {
  return '.spec/' + path.relative(TEST_SPEC_ROOT, handoffAbs).split(path.sep).join('/');
}

function admit(skill: string, handoffAbs: string, toolUseId: string) {
  const r = runHook(SKILL_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    tool_name: 'Skill',
    tool_use_id: toolUseId,
    tool_input: { skill, args: handoffArg(handoffAbs) }
  });
  if (r.status !== 0) {
    throw new Error('pretool refused ' + skill + ': ' + r.stderr + r.stdout);
  }
  return r;
}

function forkedReceipt(agentId: string, skill: string, handoffAbs: string, toolUseId: string) {
  return runHook(POST_HOOK, {
    hook_event_name: 'PostToolUse',
    session_id: SESSION,
    tool_name: 'Skill',
    tool_use_id: toolUseId,
    tool_input: { skill, args: handoffArg(handoffAbs) },
    tool_response: { status: 'forked', agentId, result: 'running' }
  });
}

function forkTranscript(agentId: string, pin: { model: string; effort: string }): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('fork-transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const handbackId = nextId('toolu-handback');
  fs.writeFileSync(abs, JSON.stringify(forkPromptEntry(agentId, SESSION)) + '\n' + JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId: SESSION,
    version: '2.1.280',
    effort: pin.effort,
    message: { role: 'assistant', model: pin.model, stop_reason: 'end_turn', content: [{ type: 'text', text: 'work' }] }
  }) + '\n' + JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId: SESSION,
    version: '2.1.280',
    effort: pin.effort,
    message: { role: 'assistant', model: pin.model, stop_reason: 'tool_use', content: [{ type: 'tool_use', id: handbackId, name: 'SubagentHandback', input: { message: 'done' } }] }
  }) + '\n' + JSON.stringify({
    type: 'user',
    agentId,
    sessionId: SESSION,
    toolUseResult: { success: true, message: 'Handback delivered to parent' },
    toolEndsTurn: true,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: handbackId, content: 'Handback delivered to parent' }] }
  }) + '\n');
  return abs;
}

function defaultStopEvidence(agentId: string): Record<string, unknown> {
  const dispatch = (Object.values(dispatches()) as Array<any>).find((d) => d.agent_id === agentId);
  const pin = dispatch?.expected_pin as { model: string; effort: string } | undefined;
  if (!pin) return {};
  const transcript = forkTranscript(agentId, pin);
  // The transcript ends on the worker's delivered SubagentHandback, so the
  // ledger records it: an offered worker without a handback suspends.
  recordHandback(SESSION, agentId, nextId('toolu-handback-receipt'), 'done');
  return { agent_transcript_path: transcript };
}

function stopAgent(agentId: string, extra: Record<string, unknown> = {}) {
  return runHook(STOP_HOOK, {
    hook_event_name: 'SubagentStop',
    session_id: SESSION,
    agent_id: agentId,
    agent_type: 'worker',
    last_assistant_message: 'done',
    ...defaultStopEvidence(agentId),
    ...extra
  });
}

function specRel(logPath: string): string {
  return logPath.startsWith('/.spec/')
    ? path.join(TEST_SPEC_ROOT, logPath.slice('/.spec/'.length))
    : path.join(TEMP_ROOT, logPath);
}

function writeLogFor(handoff: Record<string, any>): void {
  const abs = specRel(handoff.outputs.log_path);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\nskill: ' + handoff.skill + '\nstatus: success\n---\n\n# log\n\n## Summary\n\nworked\n\nCoverage: complete\n');
}

/** Full admitted lifecycle: pretool -> write log -> forked receipt -> stop -> complete. */
function completeDispatch(skill: string, phase: string, blueprintName: string, extraOutputs: Record<string, string> = {}, extra: Record<string, unknown> = {}) {
  const { abs, handoff } = phaseHandoff(skill, phase, blueprintName, extraOutputs, extra);
  writeHandoff(abs, handoff);
  const toolUseId = nextId('tu');
  const agentId = nextId('agent');
  admit(skill, abs, toolUseId);
  writeLogFor(handoff);
  const rec = forkedReceipt(agentId, skill, abs, toolUseId);
  if (rec.status !== 0) throw new Error('receipt failed: ' + rec.stderr + rec.stdout);
  const stop = stopAgent(agentId);
  if (stop.status !== 0) throw new Error('stop failed: ' + stop.stderr + stop.stdout);
  return { abs, handoff };
}

// ============================================================================
// C1/C2/C4/C7: SKIP advances through the checked transition
// ============================================================================

test('SKIP advances the gated phase once, records skipped, and the next phase is credited', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);
  const enteredAt = readState().phaseEnteredAt;

  // Worker dispatch completes at the checkpoint phase; posttool arms the gate.
  const first = completeDispatch(SKILL, 'worker_gate', BP);
  const gate = hookState().checkpoint_gate;
  expect(gate, 'checkpoint gate armed after worker completion').toBeDefined();
  expect(gate.phase).toBe('worker_gate');

  const reply = skipCheckpoint();
  expect(reply.status).toBe(0);

  // C7: success reply names the move only after it happened.
  expect(String(reply.stdout)).toContain('worker_gate');
  expect(String(reply.stdout)).toContain('manual_gate');
  expect(String(reply.stdout)).not.toContain('approved');

  // C1: the blueprint moved through the checked transition; the next manual
  // gate is armed awaiting a new command.
  expect(readState().phase).toBe('manual_gate');
  expect(readState().currentPhaseIndex).toBe(1);
  const armed = hookState().checkpoint_gate;
  expect(armed, 'manual gate armed after skip').toBeDefined();
  expect(armed.phase).toBe('manual_gate');
  expect(armed.status).toBe('awaiting_user');
  expect('override' in armed, 'no override flag outlives the command').toBe(false);
  expect('overrideAt' in armed, 'no override timestamp outlives the command').toBe(false);

  // C2: a durable record bound to blueprint, phase and entry shows skipped.
  const key = BP + ':0:worker_gate:' + enteredAt;
  const outcome = checkpointOutcomes()[key];
  expect(outcome, 'skipped outcome record ' + key + ' got ' + JSON.stringify(checkpointOutcomes())).toBeDefined();
  expect(outcome.outcome).toBe('skipped');
  expect(outcome.origin).toBe('user-command');
  expect(outcome.resolvedAt).toBeDefined();
  expect(Object.values(checkpointOutcomes()).some((o) => o.phase === 'worker_gate' && o.outcome === 'approved'),
    'no record shows the phase approved').toBe(false);

  // C4: a second SKIP resolves only the gate now live (manual_gate).
  const reply2 = skipCheckpoint();
  expect(reply2.status).toBe(0);
  expect(readState().phase).toBe('free');
  expect(hookState().checkpoint_gate, 'no gate remains after the last checkpoint').toBeUndefined();

  // C1: a next-phase dispatch opened after entry completes and is credited.
  const free = completeDispatch(SKILL, 'free', BP);
  const rec = dispatches()[dispatchKey(free.abs)];
  expect(rec, 'free dispatch recorded').toBeDefined();
  expect(rec.completed_at, 'free dispatch credited').toBeDefined();
  expect(readState().phase, 'blueprint completed after free').toBe('completed');
});

// ============================================================================
// C3/C7: refusals leave state unchanged
// ============================================================================

test('qualified batch handoff stays visible through checkpoint approval and retirement', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);
  const completed: ReturnType<typeof completeDispatch> = completeDispatch(SKILL, 'worker_gate', 'global/' + BP);
  const key: string = dispatchKey(completed.abs);
  const state: HookStateData = readHookState(true);
  const latest: ReturnType<typeof latestCompletedPhaseDispatch> = latestCompletedPhaseDispatch(state, BP, 'worker_gate');
  const content: string = fs.readFileSync(statePath(), 'utf8');
  const snapshot: WorkspaceStateSnapshot = parseWorkspaceStateSnapshot(content, statePath());
  const record = state.skill_dispatches![key];
  const { completed_at, ...unfinished } = record;
  const reconciled: ReturnType<typeof reconcileChecked> = reconcileChecked(
    { ...state, skill_dispatches: { [key]: unfinished } },
    { ...snapshot, phaseEnteredAt: null },
    content
  );

  const approval: ReturnType<typeof runApproveScript> = approveCheckpointFor('worker_gate');
  // step-baseline BLOCKLIST_PATTERNS excludes every .spec/-rooted output and
  // resolveStepOutputs never includes log_path, so this dispatch declares no
  // committable file and its log must stay uncommitted.
  const logCommitted: ReturnType<typeof spawnSync> = spawnSync('git', [
    'cat-file', '-e', 'HEAD:.spec/' + path.relative(TEST_SPEC_ROOT, specRel(completed.handoff.outputs.log_path))
  ], { cwd: TEMP_ROOT, encoding: 'utf8' });
  const after: HookStateData = readHookState(true);
  const current: WorkspaceStateSnapshot = parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath());

  expect({
    completed: completed_at !== undefined,
    latest: latest?.windowKey,
    reconcile: reconciled.result.status,
    approval: approval.status,
    phase: current.phase,
    log_uncommitted: logCommitted.status !== 0,
    retired: after.skill_dispatches?.[key] === undefined
  }).toEqual({
    completed: true,
    latest: key,
    reconcile: 'refused',
    approval: 0,
    phase: 'manual_gate',
    log_uncommitted: true,
    retired: true
  });
});

// ============================================================================
// unrun-checkpoint-skip C1-C3: SKIP on a checkpoint phase whose skill never ran
// ============================================================================

test('SKIP on an unrun checkpoint phase advances once, records skipped, and arms the next manual gate', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);
  const enteredAt = readState().phaseEnteredAt;

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  expect(String(reply.stdout)).toContain('worker_gate');
  expect(String(reply.stdout)).toContain('manual_gate');

  // C1: one checked advance bound to the phase entry.
  expect(readState().phase).toBe('manual_gate');
  expect(readState().currentPhaseIndex).toBe(1);
  const key = BP + ':0:worker_gate:' + enteredAt;
  const outcome = checkpointOutcomes()[key];
  expect(outcome, 'skipped outcome record ' + key + ' got ' + JSON.stringify(checkpointOutcomes())).toBeDefined();
  expect(outcome.outcome).toBe('skipped');
  expect(outcome.origin).toBe('user-command');

  // The next phase's manual gate is armed; nothing persisted awaiting the
  // skipped phase itself.
  const armed = hookState().checkpoint_gate;
  expect(armed, 'manual gate armed after unrun-phase skip').toBeDefined();
  expect(armed.phase).toBe('manual_gate');
  expect(armed.status).toBe('awaiting_user');

  // A second SKIP resolves the gate now live, landing on the free phase.
  const reply2 = skipCheckpoint();
  expect(reply2.status).toBe(0);
  expect(readState().phase).toBe('free');
  expect(hookState().checkpoint_gate, 'no gate remains after the last checkpoint').toBeUndefined();

  // The next-phase dispatch opened after entry completes and is credited.
  const free = completeDispatch(SKILL, 'free', BP);
  const rec = dispatches()[dispatchKey(free.abs)];
  expect(rec, 'free dispatch recorded').toBeDefined();
  expect(rec.completed_at, 'free dispatch credited').toBeDefined();
  expect(readState().phase, 'blueprint completed after free').toBe('completed');
});

test('SKIP on an unrun approval_required phase refuses unchanged', () => {
  resetAll();
  blueprintState(SEO_BP, 'backlink-review', 3);
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  const out = String(reply.stdout);
  expect(out).not.toContain('Next phase may proceed');
  expect(/approve|stop/i.test(out), 'refusal names approve or stop: ' + out).toBe(true);
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate, 'no gate persisted by the refusal').toBeUndefined();
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

test('SKIP on a non-checkpoint phase refuses unchanged', () => {
  resetAll();
  blueprintState(BP, 'free', 2);
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  expect(String(reply.stdout).length, 'refusal names a reason').toBeGreaterThan(0);
  expect(String(reply.stdout)).not.toContain('Next phase may proceed');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate, 'no gate persisted by the refusal').toBeUndefined();
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

test('SKIP on an unrun checkpoint phase without a phase entry time refuses unchanged', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0, undefined, { omitEnteredAt: true });
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  expect(String(reply.stdout).length, 'refusal names a reason').toBeGreaterThan(0);
  expect(String(reply.stdout)).not.toContain('Next phase may proceed');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate, 'no gate persisted by the refusal').toBeUndefined();
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

test('SKIP refuses unchanged when the effective phase selection is invalid', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0, undefined, { selectedExtensionIds: ['never-offered-extension'] });
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  expect(String(reply.stdout).length, 'refusal names a reason').toBeGreaterThan(0);
  expect(String(reply.stdout)).not.toContain('Next phase may proceed');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate, 'no gate persisted by the refusal').toBeUndefined();
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

test('SKIP on an unrun phase whose saved tuple does not match the effective phase refuses', () => {
  resetAll();
  // Saved phase 'worker_gate' disagrees with index 1's 'manual_gate'.
  blueprintState(BP, 'worker_gate', 1);
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  expect(String(reply.stdout).length, 'refusal names a reason').toBeGreaterThan(0);
  expect(String(reply.stdout)).not.toContain('Next phase may proceed');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate, 'no gate persisted by the refusal').toBeUndefined();
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

test('APPROVE with no live gate advances nothing and arms nothing', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('APPROVE');
  expect(reply.status).toBe(0);
  expect(String(reply.stdout), 'no approval reply without a live gate').not.toContain('Checkpoint approved');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate, 'no gate armed by approval').toBeUndefined();
  expect(Object.keys(checkpointOutcomes()), 'no outcome recorded').toHaveLength(0);
});

test('SKIP at a stopped checkpoint refuses and keeps the stopped gate', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);
  mutateHookStateStrict((state: any) => {
    state.checkpoint_gate = {
      blueprint: BP, phase: 'worker_gate', phaseIndex: 0, skill: SKILL, scope: null,
      status: 'stopped', createdAt: Date.now(), resolvedAt: Date.now()
    };
  });
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  expect(String(reply.stdout)).not.toContain('Next phase may proceed');
  expect(hookState().checkpoint_gate.status).toBe('stopped');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
});

test('SKIP on a gate that does not match the current phase refuses unchanged', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);
  mutateHookStateStrict((state: any) => {
    state.checkpoint_gate = {
      blueprint: BP, phase: 'manual_gate', phaseIndex: 9, skill: 'manual', scope: null,
      status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null
    };
  });
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  expect(String(reply.stdout)).not.toContain('Next phase may proceed');
  expect(readState().phase).toBe('worker_gate');
  expect(hookState().checkpoint_gate, 'stale gate is not resolved').toBeDefined();
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

test('SKIP on a gate armed under a previous phase entry refuses unchanged', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);
  const enteredAt = readState().phaseEnteredAt;
  // The gate matches blueprint, phase and index but was armed under an
  // earlier entry to the same phase: its bound entry is not the live one.
  mutateHookStateStrict((state: any) => {
    state.checkpoint_gate = {
      blueprint: BP, phase: 'worker_gate', phaseIndex: 0, skill: SKILL, scope: null,
      status: 'awaiting_user', createdAt: enteredAt - 1000, resolvedAt: null,
      phase_entered_at: enteredAt - 1000
    };
  });
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  expect(String(reply.stdout)).not.toContain('Next phase may proceed');
  expect(readState().phase).toBe('worker_gate');
  expect(hookState().checkpoint_gate, 'stale-entry gate is not resolved').toBeDefined();
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

test('SKIP refuses while the phase has an open deliverable failure', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);
  // Top-level deliverable_dir (verification check 2) is never created:
  // pretool mkdirs only outputs.deliverable_dir, so this dir stays missing.
  const missing = '/.spec/testing/deliverables/skip-missing-dir';
  completeDispatch(SKILL, 'worker_gate', BP, {}, { deliverable_dir: missing });
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = skipCheckpoint();
  expect(reply.status).toBe(0);
  expect(String(reply.stdout)).toContain('worker_gate');
  expect(String(reply.stdout)).toContain(missing);
  expect(String(reply.stdout)).not.toContain('Next phase may proceed');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate, 'gate survives the refusal').toBeDefined();
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

// ============================================================================
// C5: approval_required refuses SKIP; approve still advances
// ============================================================================

test('SKIP at backlink-review (approval_required) refuses; approve advances to backlink-promote', () => {
  resetAll();
  blueprintState(SEO_BP, 'backlink-review', 3);
  mutateHookStateStrict((state: any) => {
    state.checkpoint_gate = {
      blueprint: SEO_BP, phase: 'backlink-review', phaseIndex: 3, skill: 'manual', scope: 'review',
      status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null
    };
  });
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  const out = String(reply.stdout);
  expect(out).not.toContain('Next phase may proceed');
  expect(/approve|stop/i.test(out), 'refusal names approve or stop: ' + out).toBe(true);
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate.status).toBe('awaiting_user');
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);

  // Approving the same gate still advances to backlink-promote: the prompt
  // stamps the gate, then the script resolves it.
  const approve = approveCheckpointFor('backlink-review');
  expect(approve.status).toBe(0);
  expect(String(approve.stdout)).toContain('Checkpoint approved');
  expect(readState().phase).toBe('backlink-promote');
});

test('approval_required parses from the real blueprint frontmatter', () => {
  const { parseBlueprintPhases } = require('../infrastructure/phase-actor');
  const phases = parseBlueprintPhases(SEO_BP);
  const review = phases?.find((p: any) => p.name === 'backlink-review');
  expect(review, 'backlink-review parsed').toBeDefined();
  expect(review.approval_required, 'backlink-review marked approval_required').toBe(true);
});

// ============================================================================
// held-file-list C6: the checkpoint hook output carries the live held list
// ============================================================================

/** Seed live holds directly on hook state; files written untracked on disk.
 * held-print-summary C1: checkpoint output is the grouped print. */
function seedHolds(holds: Array<{ path: string; reason: string; step: string; skill: string }>): void {
  for (const hold of holds) {
    const abs = path.join(TEMP_ROOT, hold.path);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, 'held bytes ' + hold.path + '\n');
  }
  mutateHookStateStrict((state: HookStateData) => {
    state.held_files = state.held_files ?? {};
    for (const hold of holds) {
      state.held_files[hold.path] = {
        kind: 'file',
        reason: hold.reason,
        step: hold.step,
        skill: hold.skill,
        commit_key: 'seed-key',
        held_at: 1
      };
    }
  });
}

function resolveHolds(paths: string[]): void {
  execFileSync('git', ['add', ...paths], { cwd: TEMP_ROOT });
  execFileSync('git', ['commit', '-m', 'resolve seeded holds'], { cwd: TEMP_ROOT });
}

test('held-print-summary C1: checkpoint approve and skip print the grouped held list', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);

  completeDispatch(SKILL, 'worker_gate', BP);
  expect(hookState().checkpoint_gate, 'gate armed').toBeDefined();
  seedHolds([
    { path: 'checkpoint-hold/a.md', reason: 'changed since baseline: untracked', step: 'hold-step', skill: SKILL },
    { path: 'checkpoint-hold/b.md', reason: 'changed since baseline: untracked', step: 'hold-step', skill: SKILL },
    { path: 'checkpoint-hold/c.md', reason: 'changed since baseline: untracked', step: 'hold-step', skill: SKILL },
    { path: 'other-hold/lone.md', reason: 'outputs never frozen', step: 'lone-step', skill: SKILL }
  ]);

  const approval = approveCheckpointFor('worker_gate');
  expect(approval.status).toBe(0);
  const approvedOut = String(approval.stdout);
  expect(approvedOut, 'one line for the 3-path group').toContain('held: changed since baseline: untracked — 3 paths under checkpoint-hold (step hold-step, skill ' + SKILL + ')');
  expect(approvedOut, 'singleton keeps its full line').toContain('held: outputs never frozen — other-hold/lone.md (step lone-step, skill ' + SKILL + ', commit seed-key)');
  expect(approvedOut, 'reader command named for the full list').toContain('bun .claude/hooks/scripts/held-files.ts');
  // The script prints one held line per group plus one per singleton.
  const approvedHeld = approvedOut.split('\n').filter((line) => line.startsWith('held:'));
  expect(approvedHeld, 'one line per group plus one per singleton').toHaveLength(2);

  // Resolve those holds, reseed a 2-path group in a second directory, and
  // skip the next gate: the same grouped form.
  resolveHolds(['checkpoint-hold', 'other-hold']);
  seedHolds([
    { path: 'skip-hold/one.md', reason: 'commit pending at phase close', step: 'skip-step', skill: SKILL },
    { path: 'skip-hold/two.md', reason: 'commit pending at phase close', step: 'skip-step', skill: SKILL }
  ]);
  const skip = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(skip.status).toBe(0);
  const skippedOut = String(skip.stdout);
  expect(skippedOut, 'skip resolved the manual gate').toContain('manual_gate');
  expect(skippedOut, 'one line for the 2-path group').toContain('held: commit pending at phase close — 2 paths under skip-hold (step skip-step, skill ' + SKILL + ')');
  expect(skippedOut, 'reader command named').toContain('bun .claude/hooks/scripts/held-files.ts');
  expect(skippedOut.split('\\n').filter((line) => line.startsWith('held:')), 'one held line for the group').toHaveLength(1);
  expect(skippedOut).not.toContain('checkpoint-hold');
});

test('C6: the checkpoint hook output carries the live held list; an empty list prints nothing', () => {
  resetAll();
  blueprintState(BP, 'worker_gate', 0);

  // A completed dispatch arms the gate; the list writer itself is covered by
  // held-files.test.ts — here the print point only needs a seeded open hold.
  const first = completeDispatch(SKILL, 'worker_gate', BP);
  expect(hookState().checkpoint_gate, 'gate armed').toBeDefined();
  fs.mkdirSync(path.join(TEMP_ROOT, 'held-c6'), { recursive: true });
  fs.writeFileSync(path.join(TEMP_ROOT, 'held-c6', 'pre.txt'), 'held bytes\n');
  commitStepOutputs({
    blueprint: null, skill: SKILL, step: 'worker_gate', index: 0, total: 2,
    files: [{ path: 'held-c6/pre.txt', sha256: null, state: 'hold', reason: 'overlapping dispatch' }],
    commitKey: 'c6-seed'
  });

  const approval = approveCheckpointFor('worker_gate');
  expect(approval.status).toBe(0);
  expect(String(approval.stdout), 'checkpoint output carries the held path').toContain('held-c6/pre.txt');
  expect(String(approval.stdout)).toContain('overlapping dispatch');

  // Empty list: committing the held file drops it, so the next resolved
  // checkpoint's output carries no held line.
  execFileSync('git', ['add', 'held-c6/pre.txt'], { cwd: TEMP_ROOT });
  execFileSync('git', ['commit', '-m', 'resolve hold'], { cwd: TEMP_ROOT });
  expect(hookState().checkpoint_gate?.phase, 'manual gate armed after approval').toBe('manual_gate');
  const skip = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(skip.status).toBe(0);
  expect(String(skip.stdout), 'skip resolved the manual gate').toContain('manual_gate');
  expect(String(skip.stdout), 'empty held list prints nothing').not.toContain('held:');
  expect(String(skip.stdout)).not.toContain('held-c6/pre.txt');
});