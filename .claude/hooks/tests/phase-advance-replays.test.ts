import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { forkPromptEntry } from './harness/paged-prompt';

/**
 * phase-advance-replays Test
 *
 * Spawned-process coverage of the advance-phase / checkpoint / stop-hook
 * boundary only: usage exit 2, the step-commit stdout line, real-concurrency
 * races, the checkpoint-approval pair, one record-residue-acceptance CLI run,
 * one effort-evidence-reconcile pair, and one posttool/stop pair proving
 * forked-receipt -> stop -> advance wiring. Every outcome decide() answers
 * in-process lives in phase-advance-decisions.test.ts.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'phase-advance-replays-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { readHookState, setCheckpointGate } = require('../infrastructure/hook-state');
const { resetWorkspaceCache } = require('../infrastructure/paths');
const { parseWorkspaceStateSnapshot } = require('../infrastructure/phase-actor');

const SKILL_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const POST_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const STOP_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstop-skill.ts');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const RECONCILE = path.join(SOURCE_ROOT, '.claude/hooks/scripts/effort-evidence-reconcile.ts');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const ACCEPT_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/record-residue-acceptance.ts');
const ENTER_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/enter-blueprint.ts');
const RECONCILE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/reconcile-phase.ts');

const SESSION = 'session-adv';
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

function runScript(script: string, args: string[], timeout = 30000) {
  return spawnSync('bun', [script, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

function advance(args: string[]) {
  return runScript(ADVANCE_CLI, args);
}

function enter(args: string[]) {
  return runScript(ENTER_CLI, args);
}

// ============================================================================
// Fixture seeding
// ============================================================================

const BP_DIR = path.join(TEMP_ROOT, '.claude/workspaces/global/blueprints');

function skillMd(name: string, frontmatterExtra = ''): void {
  const dir = path.join(TEMP_ROOT, '.claude/skills', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'description: replay fixture skill',
    'argument-kind: handoff',
    'output-type: log',
    frontmatterExtra,
    '---',
    '# ' + name,
    ''
  ].join('\n'));
}

function writeBlueprint(file: string, frontmatter: string): void {
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(path.join(BP_DIR, file), '---\n' + frontmatter + '---\n# body\n');
}

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  process.chdir(TEMP_ROOT);

  // Schemas: enforcement rules load them from the spawned hooks' repo root.
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global');
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  resetWorkspaceCache();

  skillMd('test-pa-worker', 'model: claude-opus-5-5\neffort: medium\ncontext: fork\n');
  skillMd('test-pa-pinned', 'model: sonnet\neffort: high\ncontext: fork\n');

  writeBlueprint('test-adv-basic.md', [
    'blueprint: test-adv-basic',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: a1',
    '    skill: test-pa-worker',
    '  - name: a2',
    '    skill: test-pa-worker',
    '  - name: a3',
    '    skill: test-pa-worker',
    '    checkpoint: true',
    '  - name: a4',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-par.md', [
    'blueprint: test-adv-par',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: units',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '  - name: review',
    '    skill: test-pa-worker',
    '    repairs_with: test-pa-worker',
    '  - name: done',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-pin.md', [
    'blueprint: test-adv-pin',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: p1',
    '    skill: test-pa-pinned',
    '    parallelizable: true',
    '  - name: p2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-acc-gate.md', [
    'blueprint: test-adv-acc-gate',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: review',
    '    skill: test-pa-acc-gate',
    '    repairs_with: test-pa-worker',
    '  - name: done',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  gatedSkill('test-pa-acc-gate');
});

afterAll(() => {
  process.chdir(previousCwd);
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
  resetWorkspaceCache();
});

function gatedSkill(name: string): void {
  const dir = path.join(TEMP_ROOT, '.claude', 'skills', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'description: replay fixture skill with evidence gate',
    'model: claude-opus-5-5',
    'effort: medium',
    'context: fork',
    'argument-kind: handoff',
    'output-type: log',
    '---',
    '# ' + name,
    ''
  ].join('\n'));
  fs.writeFileSync(path.join(dir, 'verification-gates.json'), JSON.stringify({
    gates: [{ id: 'must-say-ok', type: 'evidence', blocking: true, evidence: { mustContain: ['VERIFIED-OK'] } }]
  }));
}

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
  fs.rmSync(path.join(TEST_SPEC_ROOT), { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.temp'), { recursive: true, force: true });
  resetWorkspaceCache();
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  // Without config.md the Write/Edit hook's ensureSpecExists copies the whole
  // spec template over state.md, silently discarding the phase tuple.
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
}

function writeState(fm: string): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(statePath(), '---\n' + fm + '\n---\n# state\n');
}

function blueprintState(blueprintName: string, phase: string, index: number, extra = ''): void {
  writeState(
    'mode: blueprint\n' +
    'blueprint: ' + blueprintName + '\n' +
    'phase: ' + phase + '\n' +
    'current_phase_index: ' + index + '\n' +
    'phase_entered_at: ' + Date.now() + '\n' +
    (extra ? extra + '\n' : '')
  );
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

let handoffSeq = 0;

interface HandoffOpts {
  manifestPath?: string;
  units?: string[];
  reportDir?: string;
  dir?: string;
  facts?: Array<{ unit_id: string; result: 'done' | 'failed' | 'not_run' }>;
}

function phaseHandoff(skill: string, phase: string, blueprintName: string, opts: HandoffOpts = {}): { abs: string; handoff: Record<string, any> } {
  const n = ++handoffSeq;
  const outputs: Record<string, string> = {
    log_path: '/.spec/testing/logs/' + phase + '-' + n + '.md'
  };
  if (opts.units || opts.manifestPath) {
    outputs.deliverable_dir = '/.temp/outputs/' + phase + '-' + n;
  }
  if (opts.reportDir) {
    outputs.report_dir = opts.reportDir;
  }
  const inputs: Record<string, unknown> = {};
  if (opts.manifestPath) {
    inputs.manifest_path = opts.manifestPath;
  }
  const handoff: Record<string, any> = {
    $schema: 'handoff-v1',
    id: 'h-' + n,
    mode: 'blueprint',
    skill,
    blueprint: blueprintName,
    phase,
    objective: 'phase ' + phase + ' work',
    inputs,
    outputs
  };
  if (opts.units) {
    handoff.work = { items: opts.units.map((unitId) => ({ unit_id: unitId })) };
  }
  const abs = path.join(opts.dir ?? orchestratorDir(), 'handoffs', 'h-' + n + '-' + phase + '.json');
  return { abs, handoff };
}

function writeHandoff(abs: string, handoff: Record<string, unknown>): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
}

// Hook args use the /.spec/... field form: resolveRepoPath joins a bare
// leading-slash path under repoRoot, so absolute paths never resolve.
function handoffArg(handoffAbs: string): string {
  return '/.spec/' + path.relative(TEST_SPEC_ROOT, handoffAbs).split(path.sep).join('/');
}

function dispatchKey(handoffAbs: string): string {
  return '.spec/' + path.relative(TEST_SPEC_ROOT, handoffAbs).split(path.sep).join('/');
}

function pretool(skill: string, handoffAbs: string, toolUseId: string, extra: Record<string, unknown> = {}) {
  return runHook(SKILL_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    tool_name: 'Skill',
    tool_use_id: toolUseId,
    tool_input: { skill, args: handoffArg(handoffAbs) },
    ...extra
  });
}

function admit(skill: string, handoffAbs: string, toolUseId: string, extra: Record<string, unknown> = {}) {
  const r = pretool(skill, handoffAbs, toolUseId, extra);
  if (r.status !== 0) {
    throw new Error('pretool refused ' + skill + ' ' + handoffAbs + ': ' + r.stderr + r.stdout);
  }
  return r;
}

function forkedReceipt(agentId: string, skill: string, handoffAbs: string, toolUseId: string, sessionOverride?: string) {
  return runHook(POST_HOOK, {
    hook_event_name: 'PostToolUse',
    session_id: sessionOverride ?? SESSION,
    tool_name: 'Skill',
    tool_use_id: toolUseId,
    tool_input: { skill, args: handoffArg(handoffAbs) },
    tool_response: { status: 'forked', agentId, result: 'running' }
  });
}

function stopAgent(agentId: string, extra: Record<string, unknown> = {}, timeout = 30000) {
  return runHook(STOP_HOOK, {
    hook_event_name: 'SubagentStop',
    session_id: SESSION,
    agent_id: agentId,
    agent_type: 'worker',
    last_assistant_message: 'done',
    ...defaultStopEvidence(agentId, extra),
    ...extra
  }, timeout);
}

// Production SubagentStop always carries the child transcript. Attach a
// verified one matching the dispatch's expected pin unless the caller pins
// its own evidence (the effort pair) or no dispatch exists (held stops).
function defaultStopEvidence(agentId: string, extra: Record<string, unknown>): Record<string, unknown> {
  if ('agent_transcript_path' in extra) return {};
  const dispatch = (Object.values(dispatches()) as Array<any>).find((d) => d.agent_id === agentId);
  const pin = dispatch?.expected_pin as { model: string; effort: string } | undefined;
  if (!pin) return {};
  return { agent_transcript_path: forkTranscript(agentId, 'end_turn', pin) };
}

function setStateField(key: string, value: string): void {
  const content = fs.readFileSync(statePath(), 'utf8');
  const re = new RegExp('^' + key + ':.*$', 'm');
  const next = re.test(content)
    ? content.replace(re, key + ': ' + value)
    : content.replace(/^---\n/, '---\n' + key + ': ' + value + '\n');
  fs.writeFileSync(statePath(), next);
}

// A completed batch dispatch leaves a notice_pending line; the first
// UserPromptSubmit drains it, so the approval prompt lands on the second.
function approveCheckpoint(): void {
  runHook(PROMPT_HOOK, { hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt: 'continue' });
  const r = runHook(PROMPT_HOOK, { hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt: 'APPROVE' });
  if (r.status !== 0) throw new Error('approve failed: ' + r.stderr + r.stdout);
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

// Log with per-unit facts in log-facts frontmatter: the dispatched units
// prove their outcomes through the real evaluator.
function writeFactsLog(handoff: Record<string, any>, facts?: Array<{ unit_id: string; result: 'done' | 'failed' | 'not_run' }>): void {
  const items = Array.isArray(handoff.work?.items) ? handoff.work.items : [];
  const units = facts ?? items.map((item: any) => ({ unit_id: item.unit_id, result: 'done' as const }));
  const residue = units.some((u: { result: string }) => u.result !== 'done');
  const fm = [
    'skill: ' + handoff.skill,
    'result: ' + (residue ? 'PARTIAL' : 'DONE'),
    ...(residue ? ['coverage:', '  residue:', '    - unfinished units remain'] : ['coverage: complete']),
    'units:',
    ...units.flatMap((u: { unit_id: string; result: string }) => [
      '  - unit_id: ' + u.unit_id,
      '    result: ' + u.result,
      '    outputs: []',
      '    findings: []'
    ])
  ].join('\n');
  const abs = specRel(handoff.outputs.log_path);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\n' + fm + '\n---\n\n# log\n');
}

/** Full admitted lifecycle: pretool -> write log -> forked receipt -> stop -> complete. */
function completeDispatch(skill: string, phase: string, blueprintName: string, opts: HandoffOpts = {}) {
  const { abs, handoff } = phaseHandoff(skill, phase, blueprintName, opts);
  writeHandoff(abs, handoff);
  const toolUseId = nextId('tu');
  const agentId = nextId('agent');
  admit(skill, abs, toolUseId);
  if (opts.facts !== undefined) writeFactsLog(handoff, opts.facts);
  else writeLogFor(handoff);
  const rec = forkedReceipt(agentId, skill, abs, toolUseId);
  if (rec.status !== 0) throw new Error('receipt failed: ' + rec.stderr);
  const stop = stopAgent(agentId);
  if (stop.status !== 0) throw new Error('stop failed: ' + stop.stderr + stop.stdout);
  return { abs, handoff };
}

/** A parallel-work manifest: units with path fields relative to the manifest dir. */
function writeManifest(name: string, units: Array<{ unit_id: string; path: string }>, writeFiles = true): string {
  const dir = path.join(TEST_SPEC_ROOT, 'testing', 'manifests');
  fs.mkdirSync(dir, { recursive: true });
  const abs = path.join(dir, name);
  fs.writeFileSync(abs, JSON.stringify({ units }, null, 2));
  if (writeFiles) {
    for (const unit of units) {
      const target = path.join(dir, unit.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, 'unit file\n');
    }
  }
  return abs;
}

function specRef(absInSpec: string): string {
  return '/.spec/' + path.relative(TEST_SPEC_ROOT, absInSpec).split(path.sep).join('/');
}

function writeRepairs(dirAbs: string, gateHandoffId: string, repairs: unknown[], blueprint = 'test-adv-acc-gate'): void {
  fs.mkdirSync(dirAbs, { recursive: true });
  fs.writeFileSync(path.join(dirAbs, 'repairs.json'), JSON.stringify({
    blueprint,
    output_dir: '',
    units_per_batch: 4,
    gate_handoff_id: gateHandoffId,
    repairs
  }, null, 2));
}

function setHookField(mutate: (state: any) => void, dir = orchestratorDir()): void {
  const p = path.join(dir, '.hook-state.json');
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, '{}');
  }
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  mutate(raw);
  fs.writeFileSync(p, JSON.stringify(raw));
}

function mainTranscript(toolUseId: string): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('main-transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify({
    type: 'assistant',
    sessionId: SESSION,
    version: '2.1.280',
    message: { role: 'assistant', model: 'sonnet', content: [{ type: 'tool_use', id: toolUseId, name: 'Skill' }] }
  }) + '\n');
  return abs;
}

function forkTranscript(agentId: string, stopReason: string, pin: { model: string; effort: string } = { model: 'sonnet', effort: 'high' }): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('fork-transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const lines: string[] = [JSON.stringify(forkPromptEntry(agentId, SESSION)), JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId: SESSION,
    version: '2.1.280',
    effort: pin.effort,
    message: { role: 'assistant', model: pin.model, stop_reason: stopReason, content: [{ type: 'text', text: 'work' }] }
  })];
  if (stopReason === 'end_turn') {
    const handbackId = nextId('toolu-handback');
    lines.push(JSON.stringify({
      type: 'assistant',
      agentId,
      sessionId: SESSION,
      version: '2.1.280',
      effort: pin.effort,
      message: { role: 'assistant', model: pin.model, stop_reason: 'tool_use', content: [{ type: 'tool_use', id: handbackId, name: 'SubagentHandback', input: { message: 'done' } }] }
    }), JSON.stringify({
      type: 'user',
      agentId,
      sessionId: SESSION,
      toolUseResult: { success: true, message: 'Handback delivered to parent' },
      toolEndsTurn: true,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: handbackId, content: 'Handback delivered to parent' }] }
    }));
  }
  fs.writeFileSync(abs, lines.join('\n') + '\n');
  return abs;
}

function acceptAll(answers: Record<string, string>): any {
  const problems = Object.values(hookState().triage_problems ?? {}) as Array<{ problem_id: string }>;
  const dir = path.join(TEMP_ROOT, '.temp', 'accept');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(problems, null, 2));
  const lines = Object.entries(answers).map(([id, answer]) => {
    const match = problems.find((problem) => problem.problem_id === id || problem.problem_id.startsWith(id));
    if (!match) throw new Error('no triage problem for ' + id);
    return match.problem_id + ': ' + answer;
  });
  fs.writeFileSync(path.join(dir, 'answers.txt'), lines.join('\n') + '\n');
  const run = runScript(ACCEPT_CLI, ['--report', path.join(dir, 'report.json'), '--answers', path.join(dir, 'answers.txt'), '--operator', 'replay-op']);
  if (run.status !== 0) throw new Error('accept CLI failed: ' + run.stderr + run.stdout);
  return JSON.parse(run.stdout);
}

// ============================================================================
// Usage boundary
// ============================================================================

test('entry phases: --at with no value is a usage error', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');
  const r = enter(['test-adv-basic', '--at']);
  expect(r.status).toBe(2);
  expect(r.stderr).toContain('usage:');
});

test('reconcile-phase: arguments are a usage error; a stale tuple realigns, then no-ops', () => {
  resetAll();
  const junk = runScript(RECONCILE_CLI, ['junk']);
  expect(junk.status).toBe(2);
  expect(junk.stderr).toContain('usage:');

  blueprintState('test-adv-basic', 'a2', 0);
  const stale = runScript(RECONCILE_CLI, []);
  expect(stale.status).toBe(0);
  expect(stale.stdout).toContain('a2');
  expect(readState().currentPhaseIndex).toBe(1);

  const again = runScript(RECONCILE_CLI, []);
  expect(again.status).toBe(0);
  expect(again.stdout).toContain('already consistent');
});

test('reconcile-phase: close works after realign, refused stale close names it', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a2', 0);

  const refused = advance(['--from', 'a2']);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('reconcile-phase');

  const fixed = runScript(RECONCILE_CLI, []);
  expect(fixed.status).toBe(0);
  expect(readState().currentPhaseIndex).toBe(1);

  const h = phaseHandoff('test-pa-worker', 'a2', 'test-adv-basic');
  writeHandoff(h.abs, h.handoff);
  const key = dispatchKey(h.abs);
  setHookField((s) => {
    s.skill_dispatches = {};
    s.skill_dispatches[key] = {
      session_id: SESSION, skill: 'test-pa-worker',
      handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: readState().phaseEnteredAt + 1,
      completed_at: readState().phaseEnteredAt + 2
    };
  });
  const close = advance(['--from', 'a2']);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('a2 -> a3');
});

// ============================================================================
// Races (real concurrency across processes)
// ============================================================================

test('race: two concurrent closes; one advances, the other is already-left, step-commit line prints', async () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-race.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // u1 proves done so both closers race a passable close.
  completeDispatch('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'], facts: [{ unit_id: 'u1', result: 'done' }] });

  const { spawn } = require('child_process');
  const run = () => new Promise<{ status: number | null; stdout: string; stderr: string }>((resolve) => {
    const child = spawn('bun', [ADVANCE_CLI, '--from', 'units', '--manifest', specRef(m)], {
      env: childEnv(),
      cwd: TEMP_ROOT
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => { stdout += d.toString(); });
    child.stderr.on('data', (d: Buffer) => { stderr += d.toString(); });
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
  const [r1, r2] = await Promise.all([run(), run()]);
  expect(r1.status).toBe(0);
  expect(r2.status).toBe(0);
  const outputs = [r1.stdout + r1.stderr, r2.stdout + r2.stderr].join('\n');
  expect(outputs).toContain('units -> review');
  expect(outputs).toContain('already left');
  // The advance stdout line pair: close line plus the step-commit attempt
  // line main() prints for the advancing decision.
  expect(outputs).toContain('[step-commit]');

  const st = readState();
  expect(st.phase).toBe('review');
  expect(st.currentPhaseIndex).toBe(1);
});

test('race: two concurrent checkpoint approvals advance once', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a3', 2);
  setCheckpointGate({ blueprint: 'test-adv-basic', phase: 'a3', phaseIndex: 2, skill: 'test-pa-worker', phaseEnteredAt: readState().phaseEnteredAt });

  const payload = JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt: 'APPROVE' });
  const a = spawnSync('bun', [PROMPT_HOOK], { input: payload, env: childEnv(), cwd: TEMP_ROOT, encoding: 'utf8', timeout: 30000 });
  const b = spawnSync('bun', [PROMPT_HOOK], { input: payload, env: childEnv(), cwd: TEMP_ROOT, encoding: 'utf8', timeout: 30000 });
  expect(a.status).toBe(0);
  expect(b.status).toBe(0);

  const st = readState();
  expect(st.phase).toBe('a4');
  expect(st.currentPhaseIndex).toBe(3);
  expect(hookState().checkpoint_gate).toBeUndefined();
});

// ============================================================================
// Checkpoint-approval pair (checkpoint phase close is operator-only)
// ============================================================================

test('gate: checkpoint completion sets the gate; CLI close is refused; APPROVE advances; a late reclose is already-left', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  completeDispatch('test-pa-worker', 'a1', 'test-adv-basic');
  completeDispatch('test-pa-worker', 'a2', 'test-adv-basic');
  expect(readState().phase).toBe('a3');

  completeDispatch('test-pa-worker', 'a3', 'test-adv-basic');
  expect(readState().currentPhaseIndex).toBe(2); // gated, not advanced
  const gate = hookState().checkpoint_gate;
  expect(gate).toBeDefined();
  expect(gate.phase).toBe('a3');
  expect(gate.status).toBe('awaiting_user');

  const cli = advance(['--from', 'a3']);
  expect(cli.status).toBe(1);
  expect(cli.stderr).toContain('checkpoint');

  approveCheckpoint();
  const st = readState();
  expect(st.phase).toBe('a4');
  expect(st.currentPhaseIndex).toBe(3);
  expect(hookState().checkpoint_gate).toBeUndefined();

  // A second close of the departed phase is an idempotent no-op.
  const again = advance(['--from', 'a3']);
  expect(again.status).toBe(0);
  expect(again.stdout).toContain('already left');
});

// ============================================================================
// Posttool/stop pair: forked receipt -> stop -> advance wiring
// ============================================================================

test('wiring: forked receipt binds the record and the stop advances the phase once', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);

  const d1 = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(d1.abs, d1.handoff);
  const tu1 = nextId('tu');
  const agent1 = nextId('agent');
  admit('test-pa-worker', d1.abs, tu1);
  const d2 = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(d2.abs, d2.handoff);
  const tu2 = nextId('tu');
  const agent2 = nextId('agent');
  admit('test-pa-worker', d2.abs, tu2);
  const d3 = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(d3.abs, d3.handoff);
  const tu3 = nextId('tu');
  const agent3 = nextId('agent');
  admit('test-pa-worker', d3.abs, tu3);

  writeLogFor(d1.handoff);
  forkedReceipt(agent1, 'test-pa-worker', d1.abs, tu1);
  expect(stopAgent(agent1).status).toBe(0);
  expect(readState().phase).toBe('a2');
  expect(readState().currentPhaseIndex).toBe(1);

  // Late stops find no record (advance deleted the phase's records) and
  // advance nothing.
  writeLogFor(d2.handoff);
  writeLogFor(d3.handoff);
  expect(stopAgent(agent2).status).toBe(0);
  expect(stopAgent(agent3).status).toBe(0);
  const st = readState();
  expect(st.phase).toBe('a2');
  expect(st.currentPhaseIndex).toBe(1);
});

// ============================================================================
// record-residue-acceptance CLI run (arg parsing is main-only)
// ============================================================================

test('accept: failed gate record closes after CLI acceptance with bound repairs', () => {
  resetAll();
  blueprintState('test-adv-acc-gate', 'review', 0);

  const g = phaseHandoff('test-pa-acc-gate', 'review', 'test-adv-acc-gate', { reportDir: '/.spec/testing/gates/acc-g' });
  writeHandoff(g.abs, g.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit('test-pa-acc-gate', g.abs, tu);
  writeLogFor(g.handoff);
  forkedReceipt(agent, 'test-pa-acc-gate', g.abs, tu);
  expect(stopAgent(agent).status).toBe(0);
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/acc-g'), g.handoff.id, [], 'test-adv-acc-gate');

  const blocked = advance(['--from', 'review', '--gate-handoff', specRef(g.abs)]);
  expect(blocked.status).toBe(1);
  expect(blocked.stderr).toContain('pending_verification_gate');

  setHookField((state: any) => { delete state.pending_verification_gates; });
  const failed = advance(['--from', 'review', '--gate-handoff', specRef(g.abs)]);
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('failure_evidence');

  const problems = Object.values(hookState().triage_problems ?? {}) as Array<{ problem_id: string }>;
  expect(problems.length).toBe(1);
  acceptAll({ [problems[0].problem_id]: 'good enough' });

  const close = advance(['--from', 'review', '--gate-handoff', specRef(g.abs)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('review -> done');
});

// ============================================================================
// effort-evidence-reconcile pair (reconcile main is private)
// ============================================================================

test('effort: forked pinned dispatch defers progression until evidence verifies, then closes', () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-pin.json', [{ unit_id: 'u1', path: 'u1.txt' }]);

  const h = phaseHandoff('test-pa-pinned', 'p1', 'test-adv-pin', { manifestPath: specRef(m), units: ['u1'] });
  writeHandoff(h.abs, h.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit('test-pa-pinned', h.abs, tu, { transcript_path: mainTranscript(tu) });

  const key = dispatchKey(h.abs);
  expect(dispatches()[key].expected_pin).toEqual({ model: 'sonnet', effort: 'high' });

  writeFactsLog(h.handoff);
  expect(forkedReceipt(agent, 'test-pa-pinned', h.abs, tu).status).toBe(0);

  // Fork transcript exists but its assistant entry has no end_turn yet.
  const forkT = forkTranscript(agent, 'tool_use');
  const stop = stopAgent(agent, { agent_transcript_path: forkT }, 45000);
  expect(stop.status).toBe(0);

  // Unverified evidence: no failure written; the deferred progression holds
  // only this dispatch, and the close is refused while it is pending.
  expect(readState().currentPhaseIndex).toBe(0);
  const failures = hookState().effort_failures ?? {};
  expect(Object.keys(failures).length).toBe(0);
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(1);

  const blocked = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(blocked.status).toBe(1);
  expect(blocked.stderr).toContain('deferred_progressions');

  // The transcript closes; reconcile verifies the pin and applies the
  // deferred progression (parallel: the phase itself still needs the close).
  const handbackId = nextId('toolu-handback');
  fs.appendFileSync(forkT, [
    JSON.stringify({
      type: 'assistant',
      agentId: agent,
      sessionId: SESSION,
      version: '2.1.280',
      effort: 'high',
      message: { role: 'assistant', model: 'sonnet', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: handbackId, name: 'SubagentHandback', input: { message: 'done' } }] }
    }),
    JSON.stringify({
      type: 'user',
      agentId: agent,
      sessionId: SESSION,
      toolUseResult: { success: true, message: 'Handback delivered to parent' },
      toolEndsTurn: true,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: handbackId, content: 'Handback delivered to parent' }] }
    })
  ].join('\n') + '\n');
  const reconcile = runScript(RECONCILE, []);
  expect(reconcile.status).toBe(0);
  expect(Object.keys(hookState().effort_failures ?? {}).length).toBe(0);
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(0);

  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('p1 -> p2');
  const st = readState();
  expect(st.phase).toBe('p2');
  expect(st.currentPhaseIndex).toBe(1);
}, 90000);
