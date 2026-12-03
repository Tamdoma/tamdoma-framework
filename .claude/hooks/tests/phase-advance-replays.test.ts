import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { forkPromptEntry } from './harness/paged-prompt';
import {
  convertForTest,
  ledgerConvertedEnv,
  mutateLedgerEntry,
  seedLedgerEntry
} from './harness/ledger-harness';
import type { AgentLifecycleEntry } from '../infrastructure/hook-state';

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

const { readHookState, setCheckpointGate, setEffortFailure, claimDispatch, recordAgentLaunch, recordAgentStart, recordAgentStop, recordHandback, DECLARED_OUTPUT_WINDOW_TTL_MS } = require('../infrastructure/hook-state');
const { recordHardBreak } = require('../infrastructure/residue-triage');
const { evaluateAttempt } = require('../../skills/_shared/scripts/unit-outcomes');
const { resetWorkspaceCache } = require('../infrastructure/paths');
const { parseWorkspaceStateSnapshot } = require('../infrastructure/phase-actor');

const SKILL_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const POST_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const STOP_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstop-skill.ts');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const RECONCILE = path.join(SOURCE_ROOT, '.claude/hooks/scripts/effort-evidence-reconcile.ts');
const RECHECK = path.join(SOURCE_ROOT, '.claude/hooks/scripts/recheck-completion.ts');
const FTS_FIXTURES = path.join(SOURCE_ROOT, '.claude/hooks/tests/fixtures/fork-terminal-stop');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const APPROVE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/approve-checkpoint.ts');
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
  skillMd('test-pa-haiku', 'model: claude-haiku-5-5\neffort: medium\ncontext: fork\n');
  // Registry-inline skill (no context: fork) for the completed-walk recheck
  // case: isInlineSkill distinguishes it from every test-pa-* fork fixture.
  skillMd('test-pa-inline');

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

  writeBlueprint('test-adv-haiku.md', [
    'blueprint: test-adv-haiku',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: hp1',
    '    skill: test-pa-haiku',
    '    parallelizable: true',
    '  - name: hp2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-vfb.md', [
    'blueprint: test-adv-vfb',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: prod',
    '    skill: test-pa-worker',
    '  - name: done',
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
  if (ledgerConvertedEnv()) convertForTest();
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
    log_path: '/.spec/testing/logs/' + skill + '/2026-11-12-' + phase.replace(/_/g, '-') + '-' + n + '.md'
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
// not-offered one ending on the stop's own 'done' message (matching the
// dispatch's expected pin) unless the caller pins its own evidence (the
// effort pair) or no dispatch exists (held stops).
function defaultStopEvidence(agentId: string, extra: Record<string, unknown>): Record<string, unknown> {
  if ('agent_transcript_path' in extra) return {};
  const dispatch = (Object.values(dispatches()) as Array<any>).find((d) => d.agent_id === agentId);
  const pin = dispatch?.expected_pin as { model: string; effort: string } | undefined;
  if (!pin) return {};
  return { agent_transcript_path: forkTranscript(agentId, 'end_turn', pin, { handback: false, lastText: 'done' }) };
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
// The prompt only stamps the gate now; the approve script resolves it.
function approveCheckpoint(phase: string): void {
  runHook(PROMPT_HOOK, { hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt: 'continue' });
  const r = runHook(PROMPT_HOOK, { hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt: 'APPROVE' });
  if (r.status !== 0) throw new Error('approve stamp failed: ' + r.stderr + r.stdout);
  const s = runScript(APPROVE_CLI, ['--phase', phase]);
  if (s.status !== 0) throw new Error('approve-checkpoint failed: ' + s.stderr + s.stdout);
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
    version: '2.1.295',
    message: { role: 'assistant', model: 'sonnet', content: [{ type: 'tool_use', id: toolUseId, name: 'Skill' }] }
  }) + '\n');
  return abs;
}

function forkTranscript(agentId: string, stopReason: string, pin: { model: string; effort: string } = { model: 'sonnet', effort: 'high' }, opts: { handback?: boolean; lastText?: string } = {}): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('fork-transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const lines: string[] = [JSON.stringify(forkPromptEntry(agentId, SESSION)), JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId: SESSION,
    version: '2.1.295',
    effort: pin.effort,
    message: { role: 'assistant', model: pin.model, stop_reason: stopReason, content: [{ type: 'text', text: opts.lastText ?? 'work' }] }
  })];
  if (stopReason === 'end_turn' && opts.handback !== false) {
    const handbackId = nextId('toolu-handback');
    lines.push(JSON.stringify({
      type: 'assistant',
      agentId,
      sessionId: SESSION,
      version: '2.1.295',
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
    child.on('close', (status: number | null) => resolve({ status, stdout, stderr }));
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
  const stamp = spawnSync('bun', [PROMPT_HOOK], { input: payload, env: childEnv(), cwd: TEMP_ROOT, encoding: 'utf8', timeout: 30000 });
  expect(stamp.status).toBe(0);
  const a = runScript(APPROVE_CLI, ['--phase', 'a3']);
  const b = runScript(APPROVE_CLI, ['--phase', 'a3']);
  expect(a.status, 'first approve resolves: ' + a.stderr).toBe(0);
  expect(b.status, 'second approve is refused, gate gone: ' + b.stderr).toBe(1);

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

  approveCheckpoint('a3');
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
  // Consume-only: the hook records the failed gate's result only after an
  // outside caller executes it; recheck-completion is that caller here.
  const replay = runRecheck(selectorArgs('review', dispatches()[dispatchKey(g.abs)]));
  expect(replay.status).toBe(1);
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

test('accept: a different analytics failure needs consumption and its own acceptance before close', () => {
  resetAll();
  const skill: string = 'test-pa-analytics-gate';
  const blueprint: string = 'test-adv-analytics-gate';
  const phase: string = 'analytics-apply-execute';
  const sourceSkill: string = path.join(SOURCE_ROOT, '.claude/skills/arch-create-analytics-config');
  skillMd(skill, 'model: claude-opus-5-5\neffort: medium\ncontext: fork\ninputs:\n  required:\n    - key: deliverable_dir\n      type: path\n');
  const skillDir: string = path.join(TEMP_ROOT, '.claude/skills', skill);
  fs.copyFileSync(path.join(sourceSkill, 'verification-gates.json'), path.join(skillDir, 'verification-gates.json'));
  fs.symlinkSync(path.join(sourceSkill, 'scripts'), path.join(skillDir, 'scripts'), 'dir');
  fs.symlinkSync(path.join(SOURCE_ROOT, 'node_modules'), path.join(TEMP_ROOT, 'node_modules'), 'dir');
  writeBlueprint(blueprint + '.md', [
    'blueprint: ' + blueprint,
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: ' + phase,
    '    skill: ' + skill,
    '    repairs_with: test-pa-worker',
    '  - name: done',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
  blueprintState(blueprint, phase, 0);
  const deliverables: string = path.join(TEMP_ROOT, '.temp/analytics');
  fs.cpSync(path.join(sourceSkill, 'scripts/fixtures/analytics-apply/empty-fail'), deliverables, { recursive: true });
  const g: ReturnType<typeof phaseHandoff> = phaseHandoff(skill, phase, blueprint, { reportDir: '/.spec/testing/gates/analytics' });
  g.handoff.inputs.deliverable_dir = '/.temp/analytics';
  writeHandoff(g.abs, g.handoff);
  const tu: string = nextId('tu');
  const agent: string = nextId('agent');
  admit(skill, g.abs, tu);
  writeLogFor(g.handoff);
  forkedReceipt(agent, skill, g.abs, tu);
  expect(stopAgent(agent).status).toBe(0);
  const selector: string[] = selectorArgs(phase, dispatches()[dispatchKey(g.abs)]);
  expect(runRecheck(selector).status).toBe(1);
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/analytics'), g.handoff.id, [], blueprint);
  const problems: Array<{ problem_id: string; evidence: string }> = Object.values(hookState().triage_problems);
  expect(problems).toHaveLength(1);
  expect(problems[0].evidence).toContain('ANALYTICS_APPLY_INCOMPLETE');
  acceptAll({ [problems[0].problem_id]: 'good enough' });

  fs.unlinkSync(path.join(deliverables, 'analytics-apply-branch.json'));
  const runner: ReturnType<typeof runScript> = runScript(path.join(SOURCE_ROOT, '.claude/hooks/scripts/run-verification-gates.ts'), selector);
  // The gate re-ran and still failed: the runner reports failed records and
  // exits 1 (one-gate-path); the recorded output carries the real finding.
  expect(runner.status).toBe(1);
  expect(JSON.stringify(hookState().gate_runs)).toContain('ANALYTICS_APPLY_BRANCH_MISSING');
  expect(Object.keys(hookState().triage_problems)).toEqual([problems[0].problem_id]);
  const close: ReturnType<typeof advance> = advance(['--from', phase, '--gate-handoff', specRef(g.abs)]);
  expect(close.status).toBe(1);
  expect(readState().phase).toBe(phase);

  expect(runRecheck(selector).status).toBe(1);
  const newProblems: Array<{ problem_id: string; evidence: string }> = Object.values(hookState().triage_problems);
  const missingBranch: { problem_id: string; evidence: string } = newProblems.find((problem) => problem.evidence.includes('ANALYTICS_APPLY_BRANCH_MISSING'))!;
  expect(missingBranch.problem_id).not.toBe(problems[0].problem_id);
  acceptAll({ [missingBranch.problem_id]: 'good enough' });
  const acceptedClose: ReturnType<typeof advance> = advance(['--from', phase, '--gate-handoff', specRef(g.abs)]);
  expect(acceptedClose.status, acceptedClose.stderr).toBe(0);
  expect(readState().phase).toBe('done');
});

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
      version: '2.1.295',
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

test('effort: pinned mismatches on two handoffs close only after each verified rerun', () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-rerun.json', [{ unit_id: 'u1', path: 'u1.txt' }]);

  const a = phaseHandoff('test-pa-pinned', 'p1', 'test-adv-pin', { manifestPath: specRef(m), units: ['u1'] });
  const b = phaseHandoff('test-pa-pinned', 'p1', 'test-adv-pin', { manifestPath: specRef(m), units: ['u1'] });
  writeHandoff(a.abs, a.handoff);
  writeHandoff(b.abs, b.handoff);
  // The two open mismatches the phase waits on: one per handoff (#324).
  setEffortFailure('sess-fail:tu-a', { skill: 'test-pa-pinned', phase: 'p1', handoff_path: handoffArg(a.abs), status: 'mismatch', record_id: 'rec-a' });
  setEffortFailure('sess-fail:tu-b', { skill: 'test-pa-pinned', phase: 'p1', handoff_path: handoffArg(b.abs), status: 'mismatch', record_id: 'rec-b' });

  // Rerun B while A stays open: its own failure identity admits the spawn.
  const tuB = nextId('tu');
  const agentB = nextId('agent');
  admit('test-pa-pinned', b.abs, tuB, { transcript_path: mainTranscript(tuB) });
  writeFactsLog(b.handoff);
  expect(forkedReceipt(agentB, 'test-pa-pinned', b.abs, tuB).status).toBe(0);
  expect(stopAgent(agentB).status).toBe(0);

  const failuresAfterB = hookState().effort_failures ?? {};
  expect(Object.keys(failuresAfterB)).toEqual(['sess-fail:tu-a']);

  const blocked = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(blocked.status).toBe(1);
  expect(blocked.stderr).toContain('sess-fail:tu-a');

  // Rerun A the same way; its verified completion clears the last failure.
  const tuA = nextId('tu');
  const agentA = nextId('agent');
  admit('test-pa-pinned', a.abs, tuA, { transcript_path: mainTranscript(tuA) });
  writeFactsLog(a.handoff);
  expect(forkedReceipt(agentA, 'test-pa-pinned', a.abs, tuA).status).toBe(0);
  expect(stopAgent(agentA).status).toBe(0);

  expect(Object.keys(hookState().effort_failures ?? {})).toEqual([]);
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('p1 -> p2');
}, 90000);

// ============================================================================
// completion-replay: exact-attempt selector and replay kinds (completion-replay)
//
// The replay acts on one attempt named by --session/--window/--opened_at.
// Deferred records re-verify effort through the shared completer's own drain;
// suspended records re-judge the retained stop against the lifecycle ledger
// (a child's later terminal stop and the worker's own resume never complete
// it); killed-run records re-complete through completeDispatch with rebuilt
// fork evidence. Recorded probe transcripts under fixtures/fork-terminal-stop
// keep their recorded session/agent ids on the seeded records.
// ============================================================================

const P6_SESSION = 'f86e6ffc-1ae7-4475-a6a6-e68926e31580';
const P6_CHILD_AGENT = 'af02e50a9522ab60d';
const P6_FORK_AGENT = 'a4d074602992e0d9f';
const P10_SESSION = '032b954c-d99d-4317-aee3-d4bfdbeeb404';
const P10_FORK_AGENT = 'a9d813455d4e72a30';
// The recorded p11 session identities: transcript entries stamp them, so
// offer-evidence attribution checks match the real handler.
const P11_SESSION = '29b4bd70-9565-40a8-9340-b482b28f526d';
const P11_FORK_AGENT = 'a9a24f469cc5a6436';
const P11_CHILD_AGENT = 'a84eb7241b0786234';
const HAIKU_PIN = { model: 'claude-haiku-5-5', effort: 'medium' };

// Copies a recorded transcript into the temp root so replay reads it like a
// live worker transcript (recorded absolute paths are dead).
function fixtureTranscript(name: string): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.copyFileSync(path.join(FTS_FIXTURES, name + '.jsonl'), abs);
  return abs;
}

function runRecheck(args: string[]) {
  return runScript(RECHECK, args);
}

function selectorArgs(step: string, record: { session_id: string; window_key: string; opened_at: number }): string[] {
  return ['--step', step, '--session', record.session_id, '--window', record.window_key, '--opened_at', String(record.opened_at)];
}

// Declared outputs a real worker would have created at admission: the
// deliverable dir is verified non-empty at completion.
function materializeOutputs(handoff: Record<string, any>): void {
  const dir = handoff.outputs?.deliverable_dir;
  if (typeof dir !== 'string') return;
  const abs = specRel(dir);
  fs.mkdirSync(abs, { recursive: true });
  fs.writeFileSync(path.join(abs, 'deliverable.md'), 'delivered\n');
}

// A completed claimed record holding a deferred progression plus the effort
// evidence line the replay rebuilds from.
function seedDeferredRecord(skill: string, phase: string, blueprintName: string, worker: { session_id: string; agent_id: string; transcript_path: string }, opts: { manifestPath?: string; units?: string[] } = {}) {
  const h = phaseHandoff(skill, phase, blueprintName, opts);
  writeHandoff(h.abs, h.handoff);
  materializeOutputs(h.handoff);
  const key = dispatchKey(h.abs);
  const opened = readState().phaseEnteredAt + 1;
  const toolUseId = nextId('tu');
  setHookField((s: any) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: worker.session_id, skill,
      agent_id: worker.agent_id,
      tool_use_id: toolUseId,
      handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: opened,
      claimed_at: opened + 1, completed_at: opened + 2,
      completion_outcome: 'blocked',
      expected_pin: HAIKU_PIN
    };
    s.deferred_progressions = s.deferred_progressions || {};
    s.deferred_progressions[worker.session_id + ':' + toolUseId] = {
      skillName: skill, logPath: h.handoff.outputs.log_path,
      handoff_path: handoffArg(h.abs), opened_at: opened
    };
  });
  const evidence = {
    schema: 'effort-evidence/v1',
    record_id: 'ev-' + toolUseId,
    dispatch_id: worker.session_id + ':' + toolUseId,
    session_id: worker.session_id,
    dispatch_kind: 'fork',
    skill,
    worker: null,
    handoff_path: handoffArg(h.abs),
    tool_use_id: toolUseId,
    agent_id: worker.agent_id,
    transcript_path: worker.transcript_path,
    interval: null,
    expected: HAIKU_PIN,
    observed: { models: [], efforts: [], host_versions: [], assistant_messages: 0 },
    status: 'unverified',
    reason: 'incomplete-transcript',
    source: 'subagentstop',
    supersedes: null,
    recorded_at: new Date().toISOString()
  };
  const evPath = path.join(TEST_SPEC_ROOT, 'orchestrator', 'effort-evidence.jsonl');
  fs.mkdirSync(path.dirname(evPath), { recursive: true });
  fs.appendFileSync(evPath, JSON.stringify(evidence) + '\n');
  return { abs: h.abs, handoff: h.handoff, key, opened, toolUseId };
}

// Synthetic pinned fork transcript: fingerprinted first prompt (so the
// delivery check passes), matching model/effort, and either a handback tail
// (offer evidence: the tool_use counts as an offer signal) or an end_turn
// text tail with no offer signal. Labelled synthetic; the recorded
// p6/p10/p11/p12 transcripts above are used unmodified where proof needs them.
function synthPinnedTranscript(agentId: string, sessionId: string, opts: { model?: string; handbackMessage?: string; ending?: { kind: 'handback' } | { kind: 'text'; text: string }; terminalAt?: string } = {}): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('synth-transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const pin = { model: opts.model ?? HAIKU_PIN.model, effort: HAIKU_PIN.effort };
  const ending = opts.ending ?? { kind: 'handback' };
  const lines = [JSON.stringify(forkPromptEntry(agentId, sessionId))];
  if (ending.kind === 'handback') {
    const handbackId = nextId('toolu-handback');
    lines.push(
      JSON.stringify({
        type: 'assistant', agentId, sessionId, version: '2.1.295', effort: pin.effort,
        message: { role: 'assistant', model: pin.model, stop_reason: 'tool_use', content: [{ type: 'tool_use', id: handbackId, name: 'SubagentHandback', input: { message: opts.handbackMessage ?? 'done' } }] }
      }),
      JSON.stringify({
        type: 'user', agentId, sessionId,
        ...(opts.terminalAt !== undefined ? { timestamp: opts.terminalAt } : {}),
        toolUseResult: { success: true, message: 'Report delivered to your caller.' },
        toolEndsTurn: true,
        message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: handbackId, content: 'Report delivered to your caller.' }] }
      })
    );
  } else {
    lines.push(JSON.stringify({
      type: 'assistant', agentId, sessionId, version: '2.1.295', effort: pin.effort,
      ...(opts.terminalAt !== undefined ? { timestamp: opts.terminalAt } : {}),
      message: { role: 'assistant', model: pin.model, stop_reason: 'end_turn', content: [{ type: 'text', text: ending.text }] }
    }));
  }
  fs.writeFileSync(abs, lines.join('\n') + '\n');
  return abs;
}

function seedSuspendedRecord(skill: string, phase: string, blueprintName: string, worker: { session_id: string; agent_id: string; transcript_path?: string }, stop: Record<string, unknown>, ledger?: (entry: AgentLifecycleEntry) => void) {
  const h = phaseHandoff(skill, phase, blueprintName);
  writeHandoff(h.abs, h.handoff);
  materializeOutputs(h.handoff);
  const key = dispatchKey(h.abs);
  const opened = readState().phaseEnteredAt + 1;
  const entry: AgentLifecycleEntry = {
    session_id: worker.session_id,
    agent_id: worker.agent_id,
    launched_agents: [],
    launched_shells: [],
    events: [],
    updated_at: opened
  };
  if (ledger) ledger(entry);
  setHookField((s: any) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: worker.session_id, skill,
      agent_id: worker.agent_id,
      handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: opened,
      suspended_stop: {
        at: opened + 10,
        permission_mode: 'bypassPermissions',
        agent_transcript_path: worker.transcript_path,
        last_assistant_message: 'done',
        ...stop
      }
    };
  });
  seedLedgerEntry(entry);
  return { abs: h.abs, handoff: h.handoff, key, opened };
}

// A completed returned-without-log record: log never landed at terminal
// return. opts.evidence seeds a retired 'killed run: ...' string to prove
// the readers still take records written before the NO_LOG rename. The
// retained suspended_stop carries the worker transcript path, as it does
// on a real record when the last suspension preceded the kill.
function seedKilledRecord(skill: string, phase: string, blueprintName: string, worker: { session_id: string; agent_id: string; transcript_path?: string }, opts: { writeLog?: boolean; evidence?: string; unbound?: boolean } = {}) {
  const h = phaseHandoff(skill, phase, blueprintName);
  writeHandoff(h.abs, h.handoff);
  materializeOutputs(h.handoff);
  if (opts.writeLog !== false) writeLogFor(h.handoff);
  const key = dispatchKey(h.abs);
  const opened = readState().phaseEnteredAt + 1;
  setHookField((s: any) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: worker.session_id, skill,
      handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: opened,
      claimed_at: opened + 1, completed_at: opened + 2,
      completion_outcome: 'blocked',
      failure_evidence: opts.evidence ?? ('NO_LOG: returned without its log (resolved ' + h.handoff.outputs.log_path + ', declared ' + h.handoff.outputs.log_path + ')'),
      expected_pin: HAIKU_PIN
    };
    // unbound seeds the pre-binding shape: the completion return reached the
    // hook before any agent receipt bound, so the evidence prefix is the only
    // signal that routes the replay through terminal proof.
    if (opts.unbound !== true) {
      s.skill_dispatches[key].agent_id = worker.agent_id;
    }
    if (worker.transcript_path !== undefined) {
      s.skill_dispatches[key].suspended_stop = {
        at: opened + 1, permission_mode: 'bypassPermissions',
        agent_transcript_path: worker.transcript_path, last_assistant_message: 'done'
      };
    }
  });
  return { abs: h.abs, handoff: h.handoff, key, opened };
}

test('replay: selector arguments are a usage error without all three flags', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const bare = runRecheck(['--step', 'a1', '--session', 's']);
  expect(bare.status).toBe(2);
  expect(bare.stderr).toContain('usage');
});

test('replay: deferred record verified through the replay, deferral cleared, close passes', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const m = writeManifest('m-replay-def.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // Synthetic paged transcript: the completer's delivery check requires the
  // paged-context fingerprints the recorded transcripts predate (design
  // interpretation corrected under the H1 exception).
  const transcript = synthPinnedTranscript(P6_CHILD_AGENT, P6_SESSION);
  const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, transcript_path: transcript },
    { manifestPath: specRef(m), units: ['u1'] });
  writeFactsLog(rec.handoff, [{ unit_id: 'u1', result: 'done' }]);

  const record = dispatches()[rec.key];
  const r = runRecheck(selectorArgs('hp1', record));
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(0);
  const appended = fs.readFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator', 'effort-evidence.jsonl'), 'utf8')
    .split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line));
  expect(appended.some((e) => e.status === 'verified' && e.source === 'cli-replay')).toBe(true);

  const close = advance(['--from', 'hp1', '--manifest', specRef(m)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('hp1 -> hp2');
}, 90000);

test('replay: deferred record with a model mismatch keeps the deferral and reports it', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const transcript = synthPinnedTranscript(P6_CHILD_AGENT, P6_SESSION, { model: 'claude-opus-5-5' });
  const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, transcript_path: transcript });
  writeFactsLog(rec.handoff);

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toContain('mismatch');
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(1);
  expect(Object.keys(hookState().effort_failures ?? {}).length).toBe(1);
}, 90000);

test('replay: deferred record whose transcript records a launch reports unresolved naming it', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const p6 = fixtureTranscript('transcript-p6-fork');
  const rec6 = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P6_SESSION, agent_id: P6_FORK_AGENT, transcript_path: p6 });
  writeFactsLog(rec6.handoff);
  const r6 = runRecheck(selectorArgs('hp1', dispatches()[rec6.key]));
  expect(r6.status).toBe(1);
  expect(r6.stdout + r6.stderr).toContain('unresolved');
  expect(r6.stdout + r6.stderr).toMatch(/Agent|async/i);
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(1);

  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const p10 = fixtureTranscript('transcript-p10-fork');
  const rec10 = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P10_SESSION, agent_id: P10_FORK_AGENT, transcript_path: p10 });
  writeFactsLog(rec10.handoff);
  const r10 = runRecheck(selectorArgs('hp1', dispatches()[rec10.key]));
  expect(r10.status).toBe(1);
  const out10 = r10.stdout + r10.stderr;
  expect(out10).toContain('unresolved');
  // legacy-shell-notice: the noticed Bash launch clears the terminal gate, so
  // the replay reaches the completer, where the pre-paging recorded prompt
  // fails context delivery on a handoff seed. The launch is never named open.
  expect(out10).toContain('CONTEXT_DELIVERY_FAILED');
  expect(out10).not.toContain('Bash background task');
}, 90000);

test('replay: report separates verified-but-waiting from failed verification', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const transcript = synthPinnedTranscript(P6_CHILD_AGENT, P6_SESSION);
  const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, transcript_path: transcript });
  writeLogFor(rec.handoff);
  // A second unfinished dispatch for the same phase keeps the close waiting:
  // an unfinished record is not superseded by the verified rerun (an effort
  // failure for the phase would be, so it cannot serve as the waiter).
  const other = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-two', agent_id: 'agent-two', transcript_path: transcript });
  setHookField((s: any) => {
    delete s.deferred_progressions['sess-two:' + other.toolUseId];
    delete s.skill_dispatches[other.key].completed_at;
  });

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  const out = r.stdout + r.stderr;
  expect(out).toContain('verified');
  expect(out).toContain('still waits');
  expect(out).not.toContain('unresolved');
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(0);
}, 90000);

test('passed-outcome: a recheck-passed attempt replaces its dispatch break and the phase closes', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-pov-replay.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  // The dispatch failed before running and recorded an execution break;
  // the re-dispatched attempt on the same window finished blocked on an
  // unrun gate. The GATE_UNRUN text stays stored on the record.
  const h = phaseHandoff('test-pa-worker', 'units', 'test-adv-par', { manifestPath: manifestRef, units: ['u1'] });
  writeHandoff(h.abs, h.handoff);
  materializeOutputs(h.handoff);
  const key = dispatchKey(h.abs);
  const factKey = recordHardBreak('execution', {
    category: 'execution-failure', detail: 'dispatch failed before running', phase: 'units', dispatch: key
  });
  setHookField((s: any) => {
    s.hard_breaks[factKey].recorded_at = enteredAt + 40;
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: 'session-adv', skill: 'test-pa-worker',
      tool_use_id: 'tu-pov', handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: enteredAt + 50, claimed_at: enteredAt + 51, completed_at: enteredAt + 60,
      completion_outcome: 'blocked',
      failure_evidence: 'verification gates unrun: coverage-complete'
    };
  });
  writeFactsLog(h.handoff);
  evaluateAttempt(handoffArg(h.abs), h.handoff.outputs.log_path);

  const before = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(before.status).toBe(1);

  const r = runRecheck(selectorArgs('units', dispatches()[key]));
  expect(r.status, 'recheck output: ' + r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');

  const record = dispatches()[key];
  expect(record.completion_outcome).toBe('passed');
  // criterion 6: the pass never rewrites the stored evidence text.
  expect(record.failure_evidence).toBe('verification gates unrun: coverage-complete');

  const close = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(close.status, 'close output: ' + close.stdout + close.stderr).toBe(0);
  expect(close.stdout).toContain('units ->');
}, 90000);

test('passed-outcome: a sibling recheck no longer reports a passed attempt as waiting', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const enteredAt = readState().phaseEnteredAt;
  // Second attempt in the same phase, finished blocked on an unrun gate
  // and passed recheck: its stored evidence is stale verdict-wise.
  const hPassed = phaseHandoff('test-pa-haiku', 'hp1', 'test-adv-haiku');
  writeHandoff(hPassed.abs, hPassed.handoff);
  const passedKey = dispatchKey(hPassed.abs);
  setHookField((s: any) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[passedKey] = {
      session_id: 'sess-passed', skill: 'test-pa-haiku',
      tool_use_id: 'tu-pov-passed', handoff_path: handoffArg(hPassed.abs), log_path: hPassed.handoff.outputs.log_path,
      window_key: passedKey, opened_at: enteredAt + 50, claimed_at: enteredAt + 51, completed_at: enteredAt + 60,
      completion_outcome: 'passed',
      failure_evidence: 'verification gates unrun: coverage-complete'
    };
  });

  const hBlocked = phaseHandoff('test-pa-haiku', 'hp1', 'test-adv-haiku');
  writeHandoff(hBlocked.abs, hBlocked.handoff);
  const blockedKey = dispatchKey(hBlocked.abs);
  setHookField((s: any) => {
    s.skill_dispatches[blockedKey] = {
      session_id: 'sess-blocked', skill: 'test-pa-haiku',
      tool_use_id: 'tu-pov-blocked', handoff_path: handoffArg(hBlocked.abs), log_path: hBlocked.handoff.outputs.log_path,
      window_key: blockedKey, opened_at: enteredAt + 70, claimed_at: enteredAt + 71, completed_at: enteredAt + 80,
      completion_outcome: 'blocked',
      failure_evidence: 'residue coverage'
    };
  });
  writeLogFor(hBlocked.handoff);

  const r = runRecheck(selectorArgs('hp1', dispatches()[blockedKey]));
  expect(r.stdout + r.stderr).toContain('completed');
  expect(r.stdout + r.stderr).not.toContain(passedKey);
  expect(r.status, 'recheck output: ' + r.stdout + r.stderr).toBe(0);
}, 90000);

test('replay: suspended record completes when the retained stop passes the rule', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const transcript = synthPinnedTranscript('agent-replay-s', 'sess-replay');
  const rec = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-replay', agent_id: 'agent-replay-s', transcript_path: transcript },
    {}, (entry) => {
      entry.handback = { tool_use_id: 'tu-hb', message: 'done report', at: 0 };
      entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended' });
    });
  // Align the ledger stop with the retained suspended_stop.at.
  mutateLedgerEntry('sess-replay', 'agent-replay-s', (entry) => {
    entry.events[0].at = dispatches()[rec.key].suspended_stop.at;
    entry.events[0].outcome = 'suspended';
  });
  writeLogFor(rec.handoff);

  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(readState().phase).toBe('a2');
}, 90000);

test('replay: suspended record stays unresolved when the child stopped only after it', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const transcript = synthPinnedTranscript('agent-replay-c', 'sess-replay');
  const rec = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-replay', agent_id: 'agent-replay-c', transcript_path: transcript },
    {}, (entry) => {
      entry.launched_agents.push('child-1');
      entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended' });
    });
  const stopAt = dispatches()[rec.key].suspended_stop.at;
  mutateLedgerEntry('sess-replay', 'agent-replay-c', (entry) => {
    entry.events[0].at = stopAt;
  });
  // The child's terminal stop lands after the worker's stop: it never
  // makes that stop terminal.
  seedLedgerEntry({
    session_id: 'sess-replay', agent_id: 'child-1',
    launched_agents: [], launched_shells: [],
    events: [{ kind: 'stop', at: stopAt + 50, outcome: 'terminal' }],
    updated_at: stopAt + 50
  });
  writeLogFor(rec.handoff);

  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toContain('unresolved');
  expect(r.stdout + r.stderr).toContain('child-1');
  expect(dispatches()[rec.key].completed_at).toBeUndefined();
}, 90000);

test('replay: suspended record stays unresolved when the worker resumed', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const transcript = synthPinnedTranscript('agent-replay-r', 'sess-replay');
  const rec = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-replay', agent_id: 'agent-replay-r', transcript_path: transcript },
    {}, (entry) => {
      entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended' }, { kind: 'start', at: 1 });
    });
  mutateLedgerEntry('sess-replay', 'agent-replay-r', (entry) => {
    entry.events[0].at = dispatches()[rec.key].suspended_stop.at;
    entry.events[1].at = dispatches()[rec.key].suspended_stop.at + 5;
  });
  writeLogFor(rec.handoff);

  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  const out = r.stdout + r.stderr;
  expect(out).toContain('unresolved');
  expect(out).toContain('agent-replay-r');
  expect(out).toMatch(/still running/i);
}, 90000);

test('replay: suspended record from an offered worker without a handback reports the offer reason', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const transcript = synthPinnedTranscript('agent-replay-h', 'sess-replay', { model: 'claude-opus-5-5' });
  const rec = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-replay', agent_id: 'agent-replay-h', transcript_path: transcript },
    { permission_mode: 'auto' }, (entry) => {
      entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended', offer: { state: 'offered', detail: null } });
    });
  mutateLedgerEntry('sess-replay', 'agent-replay-h', (entry) => {
    entry.events[0].at = dispatches()[rec.key].suspended_stop.at;
  });
  writeLogFor(rec.handoff);

  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  const out = r.stdout + r.stderr;
  expect(out).toContain('unresolved');
  expect(out).toContain('worker was offered SubagentHandback and has not handed back');
}, 90000);

test('replay: not-offered worker suspended record replays terminal from its frozen offer snapshot', () => {
  // Criterion 1's replay leg: the p11 recording produced `not-offered` at
  // stop time (proven by the handler/drain legs in fork-terminal-stop); the
  // judged ledger stop carries that frozen state plus the worker's final
  // message. The seeded transcript is the synthetic fingerprinted
  // not-offered variant because the committed p11 recording predates the
  // completer's delivery fingerprints.
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const transcript = synthPinnedTranscript(P11_FORK_AGENT, P11_SESSION, { ending: { kind: 'text', text: 'FORK-DONE' } });
  const rec = seedSuspendedRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P11_SESSION, agent_id: P11_FORK_AGENT, transcript_path: transcript },
    { permission_mode: 'auto', last_assistant_message: 'FORK-DONE' }, (entry) => {
      entry.launched_agents.push(P11_CHILD_AGENT);
      entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended', offer: { state: 'not-offered', detail: null }, message: 'FORK-DONE' });
    });
  setHookField((s: any) => {
    s.skill_dispatches[rec.key].expected_pin = HAIKU_PIN;
  });
  {
    const stopAt = dispatches()[rec.key].suspended_stop.at;
    mutateLedgerEntry(P11_SESSION, P11_FORK_AGENT, (entry) => {
      entry.events[0].at = stopAt;
    });
    // The p11 child went terminal before the worker's final stop.
    seedLedgerEntry({
      session_id: P11_SESSION, agent_id: P11_CHILD_AGENT,
      launched_agents: [], launched_shells: [],
      events: [{ kind: 'stop', at: stopAt - 1, outcome: 'terminal' }],
      updated_at: stopAt - 1
    });
  }
  writeLogFor(rec.handoff);

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(dispatches()[rec.key].completion_outcome).toBe('passed');
}, 90000);

test('replay: a suspended record without a stored offer re-resolves the recording', () => {
  // Pre-leaf records carry no event.offer snapshot: the replay re-resolves
  // the same worker transcript the stop was judged on. The committed p11
  // recording resolves not-offered, so the terminality gate passes; the
  // only residual block is the pre-fingerprint context-delivery check.
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const transcript = fixtureTranscript('transcript-p11-fork');
  const rec = seedSuspendedRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P11_SESSION, agent_id: P11_FORK_AGENT, transcript_path: transcript },
    { last_assistant_message: 'FORK-DONE' }, (entry) => {
      entry.launched_agents.push(P11_CHILD_AGENT);
      entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended' });
    });
  setHookField((s: any) => {
    s.skill_dispatches[rec.key].expected_pin = HAIKU_PIN;
  });
  {
    const stopAt = dispatches()[rec.key].suspended_stop.at;
    mutateLedgerEntry(P11_SESSION, P11_FORK_AGENT, (entry) => {
      entry.events[0].at = stopAt;
    });
    seedLedgerEntry({
      session_id: P11_SESSION, agent_id: P11_CHILD_AGENT,
      launched_agents: [], launched_shells: [],
      events: [{ kind: 'stop', at: stopAt - 1, outcome: 'terminal' }],
      updated_at: stopAt - 1
    });
  }
  writeLogFor(rec.handoff);

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  const out = r.stdout + r.stderr;
  expect(out).toContain('unresolved');
  expect(out).toContain('context-delivery');
  expect(out).not.toContain('handback');
  const record = dispatches()[rec.key];
  expect(record.claimed_at !== undefined, 'the terminality gate let the replay claim the record').toBe(true);
  expect(record.completed_at !== undefined, 'the terminal stop finalized (blocked on delivery)').toBe(true);
}, 90000);

test('replay: unreadable offer evidence keeps the record unresolved naming it even with a ledger handback', () => {
  const variants: Array<{ name: string; transcript_path?: string; build?: () => string }> = [
    { name: 'no transcript path' },
    { name: 'missing transcript file', transcript_path: path.join(TEMP_ROOT, '.temp', 'never-written.jsonl') },
    {
      name: 'unparseable line',
      build: () => {
        const file = fixtureTranscript('transcript-p11-fork');
        fs.appendFileSync(file, '{not-json\n');
        return file;
      }
    },
    {
      name: 'foreign-attributed signal',
      build: () => {
        const file = fixtureTranscript('transcript-p11-fork');
        fs.appendFileSync(file, JSON.stringify({
          type: 'user', isMeta: true, agentId: 'a-foreign', sessionId: 'sess-foreign',
          message: { role: 'user', content: '<system-reminder>\nYour final report is delivered through SubagentHandback</system-reminder>' }
        }) + '\n');
        return file;
      }
    }
  ];
  for (const variant of variants) {
    resetAll();
    blueprintState('test-adv-basic', 'a1', 0);
    const worker = { session_id: 'sess-replay', agent_id: 'agent-replay-u' } as { session_id: string; agent_id: string; transcript_path?: string };
    const resolved = variant.build?.() ?? variant.transcript_path;
    if (resolved !== undefined) worker.transcript_path = resolved;
    const rec = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic', worker,
      {}, (entry) => {
        // A delivered handback does not rescue unreadable offer evidence:
        // criterion 6 keeps the suspended record unresolved.
        entry.handback = { tool_use_id: 'toolu-seeded-handback', message: 'done', at: 0 };
        entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended' });
      });
    mutateLedgerEntry('sess-replay', 'agent-replay-u', (entry) => {
      entry.events[0].at = dispatches()[rec.key].suspended_stop.at;
    });
    writeLogFor(rec.handoff);

    const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
    const out = r.stdout + r.stderr;
    expect(r.status, variant.name).toBe(1);
    expect(out, variant.name).toContain('unresolved');
    expect(out, variant.name).toContain('handback offer evidence unreadable');
    expect(dispatches()[rec.key].completed_at, variant.name).toBeUndefined();
  }
}, 90000);

test('replay: not-offered fork-completion and deferred records rebuild from the judged stop', () => {
  const results: Array<{ leg: string; status: number | null; out: string; outcome?: string }> = [];
  for (const kind of ['fork-completion', 'deferred'] as const) {
    for (const message of ['FORK-DONE', 'HALT: MISSING_INPUT: [scope]\nstatus: failed', 'status: failed'] as const) {
      resetAll();
      blueprintState('test-adv-haiku', 'hp1', 0);
      const agent = 'agent-off-' + kind + '-' + Math.random().toString(36).slice(2, 6);
      const transcript = synthPinnedTranscript(agent, 'sess-offered', { ending: { kind: 'text', text: message } });
      const worker = { session_id: 'sess-offered', agent_id: agent, transcript_path: transcript };
      const rec = kind === 'deferred'
        ? seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku', worker)
        : seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku', worker);
      if (kind === 'fork-completion') {
        // A completion-kind record: claimed and finalized, no killed-run
        // evidence on it. The retained suspended_stop stays, as it does on
        // a real record when the last suspension preceded the completion.
        setHookField((s: any) => {
          delete s.skill_dispatches[rec.key].failure_evidence;
        });
      }
      // The worker was never offered the handback: its judged stop is
      // terminal with its final report carried on the event.
      seedLedgerEntry({
        session_id: 'sess-offered', agent_id: agent,
        launched_agents: [], launched_shells: [],
        events: [{ kind: 'stop', at: rec.opened + 10, outcome: 'terminal', offer: { state: 'not-offered', detail: null }, message }],
        updated_at: rec.opened + 10
      });
      writeLogFor(rec.handoff);
      const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
      results.push({ leg: kind + ':' + message.slice(0, 12), status: r.status, out: r.stdout + r.stderr, outcome: dispatches()[rec.key].completion_outcome });
    }
  }
  const ok = results.filter((r) => r.leg.endsWith('FORK-DONE'));
  const halted = results.filter((r) => !r.leg.endsWith('FORK-DONE'));
  for (const r of ok) {
    expect(r.status, r.leg + ': ' + r.out).toBe(0);
    expect(r.out, r.leg).toContain('completed');
  }
  for (const r of halted) {
    expect(r.status, r.leg + ': ' + r.out).toBe(1);
    expect(r.out, r.leg).toMatch(/HALT|status: failed/i);
  }
}, 90000);

test('replay: suspended record on a running shell stays unresolved naming it', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const transcript = synthPinnedTranscript('agent-replay-sh', 'sess-replay');
  const rec = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-replay', agent_id: 'agent-replay-sh', transcript_path: transcript },
    { background_tasks: [{ id: 'shell-9', type: 'shell', status: 'running' }] }, (entry) => {
      entry.launched_shells.push('shell-9');
      entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended' });
    });
  mutateLedgerEntry('sess-replay', 'agent-replay-sh', (entry) => {
    entry.events[0].at = dispatches()[rec.key].suspended_stop.at;
  });
  writeLogFor(rec.handoff);

  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toContain('unresolved');
  expect(r.stdout + r.stderr).toContain('shell-9');
}, 90000);

// The #514 seed: the worker stopped suspended with two shells running,
// resumed after they exited and handed back DONE with a terminal stop.
// Each variant appends the caller's tail events after the judged suspended
// stop; the terminal stop carries an equal or later `at` on the ledger.
function seedSuspendedShells(worker: { session_id: string; agent_id: string; transcript_path: string }, tail: (stopAt: number) => Array<Record<string, unknown>>): { key: string; abs: string; handoff: Record<string, any> } {
  const rec = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic', worker,
    { background_tasks: [
      { id: 'sh-a', type: 'shell', status: 'running' },
      { id: 'sh-b', type: 'shell', status: 'running' }
    ] }, (entry) => {
      entry.launched_shells.push('sh-a', 'sh-b');
      entry.handback = { tool_use_id: 'tu-hb-sup', message: 'DONE report', at: 0 };
      entry.events.push(
        { kind: 'start', at: 0 },
        { kind: 'stop', at: 0, outcome: 'suspended', offer: { state: 'offered', detail: null }, message: 'waiting' }
      );
    });
  {
    const stopAt = dispatches()[rec.key].suspended_stop.at;
    mutateLedgerEntry(worker.session_id, worker.agent_id, (entry) => {
      entry.events[0].at = stopAt - 10;
      entry.events[1].at = stopAt;
      entry.handback!.at = stopAt + 5;
      for (const event of tail(stopAt)) entry.events.push(event as never);
      entry.updated_at = stopAt + 5;
    });
  }
  writeLogFor(rec.handoff);
  return rec;
}

test('replay: terminal stop after a suspended stop supersedes it and the close stops reporting the worker running', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const transcript = synthPinnedTranscript('agent-replay-t1', 'sess-replay');
  const rec = seedSuspendedShells(
    { session_id: 'sess-replay', agent_id: 'agent-replay-t1', transcript_path: transcript },
    (stopAt) => [{ kind: 'stop', at: stopAt + 5, outcome: 'terminal', offer: { state: 'offered', detail: null }, message: 'DONE' }]
  );

  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(readState().phase).toBe('a2');

  const close = advance(['--from', 'a1']);
  expect(close.stdout + close.stderr).not.toContain('still running');
}, 90000);

test('replay: start after a terminal stop still refuses', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const transcript = synthPinnedTranscript('agent-replay-t2', 'sess-replay');
  const rec = seedSuspendedShells(
    { session_id: 'sess-replay', agent_id: 'agent-replay-t2', transcript_path: transcript },
    (stopAt) => [
      { kind: 'stop', at: stopAt + 5, outcome: 'terminal', offer: { state: 'offered', detail: null }, message: 'DONE' },
      { kind: 'start', at: stopAt + 10 }
    ]
  );

  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  const out = r.stdout + r.stderr;
  expect(out).toContain('unresolved');
  expect(out).toContain('agent-replay-t2');
  expect(out).toMatch(/still running/i);
  expect(dispatches()[rec.key].completed_at).toBeUndefined();
}, 90000);

test('replay: equal-at terminal stop supersedes by ledger order', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const transcript = synthPinnedTranscript('agent-replay-t4', 'sess-replay');
  const rec = seedSuspendedShells(
    { session_id: 'sess-replay', agent_id: 'agent-replay-t4', transcript_path: transcript },
    // The terminal stop lands after the suspended stop in the events array
    // but carries an equal `at`: ledger order, not the timestamp, decides.
    (stopAt) => [{ kind: 'stop', at: stopAt, outcome: 'terminal', offer: { state: 'offered', detail: null }, message: 'DONE' }]
  );

  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  // The completed record is deleted with the departed phase; the phase
  // move is the observable completion.
  expect(readState().phase).toBe('a2');
}, 90000);

test('replay: saved selector never acts on a replaced attempt; archived attempt refused', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const rec = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-replay', agent_id: 'agent-replay-x', transcript_path: synthPinnedTranscript('agent-replay-x', 'sess-replay') },
    {}, (entry) => { entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended' }); });
  writeLogFor(rec.handoff);
  const record = dispatches()[rec.key];

  // A saved selector naming an older admission never replays the newer one.
  const stale = runRecheck(['--step', 'a1', '--session', 'sess-replay', '--window', rec.key, '--opened_at', String(record.opened_at - 50)]);
  expect(stale.status).toBe(1);
  expect(stale.stdout + stale.stderr).toContain('refused');
  expect(dispatches()[rec.key].completed_at).toBeUndefined();

  // An attempt that only survives in attempt_records has no replay inputs.
  setHookField((s: any) => {
    delete s.skill_dispatches[rec.key];
    s.attempt_records = s.attempt_records || {};
    s.attempt_records[rec.key + ':' + record.opened_at] = {
      dispatch_id: rec.key,
      handoff_path: record.handoff_path,
      units: [],
      opened_at: record.opened_at,
      completed_at: record.opened_at + 5,
      termination: null,
      preserved_at: record.opened_at + 6
    };
  });
  const archived = runRecheck(['--step', 'a1', '--session', 'sess-replay', '--window', rec.key, '--opened_at', String(record.opened_at)]);
  expect(archived.status).toBe(1);
  expect(archived.stdout + archived.stderr).toContain('refused');
  expect(archived.stdout + archived.stderr).toMatch(/archiv|lacks/i);
}, 90000);

test('replay: --step alone with several attempts acts on none and lists candidates', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const a = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-replay', agent_id: 'agent-a', transcript_path: synthPinnedTranscript('agent-a', 'sess-replay') },
    {}, (entry) => { entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended' }); });
  const b = seedSuspendedRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-replay', agent_id: 'agent-b', transcript_path: synthPinnedTranscript('agent-b', 'sess-replay') },
    {}, (entry) => { entry.events.push({ kind: 'stop', at: 0, outcome: 'suspended' }); });
  setHookField((s: any) => {
    s.skill_dispatches[a.key].claimed_at = dispatches()[a.key].opened_at + 1;
    s.skill_dispatches[b.key].claimed_at = dispatches()[b.key].opened_at + 1;
  });

  const r = runRecheck(['--step', 'a1']);
  expect(r.status).toBe(1);
  const out = r.stdout + r.stderr;
  expect(out).toContain('candidate');
  expect(out).toContain('--session sess-replay');
  expect(out).toContain('--opened_at ' + dispatches()[a.key].opened_at);
  expect(out).toContain('--opened_at ' + dispatches()[b.key].opened_at);
}, 90000);

test('replay: killed-run record completes again from the landed log and transcript', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const transcript = synthPinnedTranscript('agent-killed', 'sess-killed');
  const rec = seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-killed', agent_id: 'agent-killed', transcript_path: transcript });
  seedLedgerEntry({
    session_id: 'sess-killed', agent_id: 'agent-killed',
    launched_agents: [], launched_shells: [],
    handback: { tool_use_id: 'tu-hb', message: 'done report', at: rec.opened + 10 },
    events: [{ kind: 'stop', at: rec.opened + 11, outcome: 'terminal' }],
    updated_at: rec.opened + 11
  });

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(dispatches()[rec.key].completion_outcome).toBe('passed');
  const appended = fs.existsSync(path.join(TEST_SPEC_ROOT, 'orchestrator', 'effort-evidence.jsonl'))
    ? fs.readFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator', 'effort-evidence.jsonl'), 'utf8').split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l))
    : [];
  expect(appended.some((e) => e.status === 'verified' && e.source === 'cli-replay')).toBe(true);
}, 90000);

test('replay: killed-run record with a HALT handback report still blocks with its reason', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const transcript = synthPinnedTranscript('agent-halt', 'sess-killed', { handbackMessage: 'HALT: MISSING_INPUT units' });
  const rec = seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-killed', agent_id: 'agent-halt', transcript_path: transcript });
  seedLedgerEntry({
    session_id: 'sess-killed', agent_id: 'agent-halt',
    launched_agents: [], launched_shells: [],
    handback: { tool_use_id: 'tu-hb', message: 'HALT: MISSING_INPUT units', at: rec.opened + 10 },
    events: [{ kind: 'stop', at: rec.opened + 11, outcome: 'terminal' }],
    updated_at: rec.opened + 11
  });

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toContain('HALT');
  expect(dispatches()[rec.key].completion_outcome).toBe('blocked');
}, 90000);

test('replay: killed-run record without terminal evidence reports unresolved', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const rec = seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-killed', agent_id: 'agent-none' }, { writeLog: true });
  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toContain('unresolved');
  expect(dispatches()[rec.key].completion_outcome).toBe('blocked');
}, 90000);

test('replay: a record carrying the retired killed run evidence prefix routes as a killed record', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  // An unbound record has no agent to re-judge, so the killed route's
  // terminal proof refuses while plain completion would pass on the landed
  // log. A bound agent would route the replay identically regardless of the
  // evidence prefix, so the prefix reading only shows here.
  const rec = seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-killed-legacy', agent_id: 'agent-killed-legacy' },
    { evidence: 'killed run: no log on disk (resolved old, declared old)', unbound: true });

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toContain('unresolved');
  expect(dispatches()[rec.key].completion_outcome).toBe('blocked');
}, 90000);

test('replay: an unbound NO_LOG record routes as a killed record, not a plain completion', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const rec = seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-killed-nolog', agent_id: 'agent-killed-nolog' },
    { unbound: true });

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toContain('unresolved');
  expect(dispatches()[rec.key].completion_outcome).toBe('blocked');
}, 90000);

// Synthetic state follows recorded worker resume/wait sequences (p11/p12).
test('repair F1: deferred and killed replays require the latest worker stop to remain terminal', () => {
  const results: (number | null)[][] = [];
  {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, transcript_path: fixtureTranscript('transcript-p6-child') });
  writeLogFor(rec.handoff);
  seedLedgerEntry({
    session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, launched_agents: [], launched_shells: [],
    events: [{ kind: 'stop', at: rec.opened + 10, outcome: 'terminal' }, { kind: 'start', at: rec.opened + 20 }],
    updated_at: rec.opened + 20
  });
  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  results.push([r.status, Object.keys(hookState().deferred_progressions ?? {}).length]);
  }
  {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const rec = seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-killed', agent_id: 'agent-killed', transcript_path: synthPinnedTranscript('agent-killed', 'sess-killed') });
  seedLedgerEntry({
    session_id: 'sess-killed', agent_id: 'agent-killed', launched_agents: ['child-live'], launched_shells: [],
    handback: { tool_use_id: 'tu-hb', message: 'done report', at: rec.opened + 10 },
    events: [{ kind: 'stop', at: rec.opened + 11, outcome: 'terminal' }, { kind: 'start', at: rec.opened + 12 }, { kind: 'stop', at: rec.opened + 13, outcome: 'suspended' }],
    updated_at: rec.opened + 13
  });
  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  results.push([r.status, dispatches()[rec.key].completion_outcome === 'blocked' ? 1 : 0]);
  }
  expect(results).toEqual([[1, 1], [1, 1]]);
}, 90000);

// Synthetic complete transcript carries the worker's failed handback report.
test('repair F2: deferred replay preserves the successful handback report veto', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const rec = seedDeferredRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-halt', agent_id: 'agent-halt', transcript_path: synthPinnedTranscript('agent-halt', 'sess-halt', { handbackMessage: 'HALT: MISSING_INPUT units' }) });
  writeLogFor(rec.handoff);
  setHookField((s: any) => { s.skill_dispatches[rec.key].failure_evidence = 'HALT: MISSING_INPUT units'; });
  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  expect(readState().phase).toBe('a1');
}, 90000);


test('repair F3: deferred replay reports the selected attempt verification failure', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, transcript_path: fixtureTranscript('transcript-p6-child') });
  writeLogFor(rec.handoff);
  rec.handoff.outputs.deliverable_dir = '/.temp/missing-output';
  writeHandoff(rec.abs, rec.handoff);
  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
}, 90000);


// Synthetic handback veto plus a second real same-phase dispatch record.
test('repair A-F2: a blocked attempt stays failed when another dispatch waits', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const rec = seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-halt', agent_id: 'agent-halt', transcript_path: synthPinnedTranscript('agent-halt', 'sess-halt', { handbackMessage: 'HALT: MISSING_INPUT units' }) });
  seedSuspendedRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-other', agent_id: 'agent-other' }, {});
  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status).toBe(1);
  expect(dispatches()[rec.key].completion_outcome).toBe('blocked');
  expect(r.stdout).not.toContain('verified;');
  expect(r.stdout).toContain('HALT');
}, 90000);


// Synthetic replay states use the recorded worker handback/context contracts.
test('repair F2 retry: every fork replay keeps its worker checks after refusal', () => {
  const observations: Array<{ kind: string; mode: string; statuses: (number | null)[]; checked: boolean[]; outcome: string }> = [];
  for (const kind of ['deferred', 'killed', 'suspended']) {
    for (const mode of ['context', 'handback']) {
      resetAll();
      blueprintState('test-adv-haiku', 'hp1', 0);
      const message = mode === 'handback' ? 'HALT: MISSING_INPUT scope' : 'done';
      const transcript = mode === 'context'
        ? fixtureTranscript('transcript-p6-child')
        : synthPinnedTranscript(P6_CHILD_AGENT, P6_SESSION, { handbackMessage: message });
      const worker = { session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, transcript_path: transcript };
      const rec = kind === 'deferred'
        ? seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku', worker)
        : kind === 'killed'
          ? seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku', worker)
          : seedSuspendedRecord('test-pa-haiku', 'hp1', 'test-adv-haiku', worker, {}, (entry) => {
              entry.events.push({ kind: 'stop', at: 0, outcome: 'terminal' });
              entry.handback = { tool_use_id: 'tu-retry-handback', message, at: 0 };
            });
      writeLogFor(rec.handoff);
      const selector = selectorArgs('hp1', dispatches()[rec.key]);
      const runs = [runRecheck(selector), runRecheck(selector), runRecheck(selector)];
      const code = mode === 'context' ? 'CONTEXT_DELIVERY_FAILED' : 'HALT';
      observations.push({
        kind, mode,
        statuses: runs.map((run) => run.status),
        checked: runs.map((run) => run.stdout.includes(code)),
        outcome: dispatches()[rec.key].completion_outcome
      });
    }
  }
  expect(observations).toEqual(['deferred', 'killed', 'suspended'].flatMap((kind) =>
    ['context', 'handback'].map((mode) => ({ kind, mode, statuses: [1, 1, 1], checked: [true, true, true], outcome: 'blocked' }))));
}, 90000);

// ============================================================================
// legacy-shell-notice: pre-ledger replay of a worker transcript whose only
// background launches are Bash commands closed by host task notices
// (brief done-criteria 1-3). The p10 recording holds the real launch, notice
// and handback; every variant is hand-written synthetic and labelled. The
// seeded record is direct-mode: the completer's context-delivery gate fires
// only for handoff skills and the recorded prompt predates paged context, so
// a handoff seed could never replay the way the real #303 record did.
// ============================================================================

const P10_BASH_TOOL_USE = 'toolu_016YNXBXBy5wAKSSvyeTXic6';
const P10_BASH_TASK = 'b8d6j46tp';
const P12_FORK_AGENT = 'a51b1a3611114e9dc';
const P12_SESSION = 'b0bfca2c-c2c7-4961-b0c1-443b89787492';
const LEGACY_SKILL = 'legacy-shell-notice-worker';

// A completed claimed record for a skill name no SKILL.md defines, carrying a
// deferred progression and the effort line the replay rebuilds the transcript
// path from. No agent_lifecycle entry: this is a pre-ledger record.
function seedLegacyDeferredRecord(worker: { session_id: string; agent_id: string; transcript_path: string }, opts: { writeLog?: boolean } = {}) {
  const key = '.spec/orchestrator/handoffs/' + nextId('legacy') + '.json';
  const logPath = '/.spec/testing/logs/' + nextId('legacy-log') + '.md';
  const opened = Date.now() - 60000;
  const toolUseId = nextId('tu');
  if (opts.writeLog !== false) {
    const abs = specRel(logPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, '---\nskill: ' + LEGACY_SKILL + '\nresult: DONE\ncoverage: complete\n---\n\n# log\n');
  }
  setHookField((s: any) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: worker.session_id, skill: LEGACY_SKILL,
      agent_id: worker.agent_id,
      tool_use_id: toolUseId,
      handoff_path: '', log_path: logPath,
      window_key: key, opened_at: opened,
      claimed_at: opened + 1, completed_at: opened + 2,
      completion_outcome: 'blocked',
      expected_pin: HAIKU_PIN
    };
    s.deferred_progressions = s.deferred_progressions || {};
    s.deferred_progressions[worker.session_id + ':' + toolUseId] = {
      skillName: LEGACY_SKILL, logPath, handoff_path: null, opened_at: opened
    };
  });
  const evidence = {
    schema: 'effort-evidence/v1',
    record_id: 'ev-' + toolUseId,
    dispatch_id: worker.session_id + ':' + toolUseId,
    session_id: worker.session_id,
    dispatch_kind: 'fork',
    skill: LEGACY_SKILL,
    worker: null,
    handoff_path: null,
    tool_use_id: toolUseId,
    agent_id: worker.agent_id,
    transcript_path: worker.transcript_path,
    interval: null,
    expected: HAIKU_PIN,
    observed: { models: [], efforts: [], host_versions: [], assistant_messages: 0 },
    status: 'unverified',
    reason: 'incomplete-transcript',
    source: 'subagentstop',
    supersedes: null,
    recorded_at: new Date().toISOString()
  };
  const evPath = path.join(TEST_SPEC_ROOT, 'orchestrator', 'effort-evidence.jsonl');
  fs.mkdirSync(path.dirname(evPath), { recursive: true });
  fs.appendFileSync(evPath, JSON.stringify(evidence) + '\n');
  return { key, opened, toolUseId, logPath };
}

interface TranscriptLine {
  [key: string]: any;
}

// Parse a committed fixture into mutable line objects; a variant writer
// mutates and rewrites under TEMP_ROOT. The committed file is never edited.
function readFixtureLines(name: string): TranscriptLine[] {
  return fs.readFileSync(path.join(FTS_FIXTURES, name + '.jsonl'), 'utf8')
    .split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line) as TranscriptLine);
}

function writeTranscriptVariant(lines: TranscriptLine[]): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('legacy-variant') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, lines.map((line) => JSON.stringify(line)).join('\n') + '\n');
  return abs;
}

const isNoticeLine = (entry: TranscriptLine): boolean =>
  typeof entry.message?.content === 'string' && entry.message.content.includes('<task-notification>');

const contentBlocksOf = (entry: TranscriptLine): any[] =>
  Array.isArray(entry.message?.content) ? entry.message.content : [];

// The p10 host notice line, carrying agentId, sessionId, isMeta and origin.
function p10NoticeLine(lines: TranscriptLine[]): TranscriptLine {
  const line = lines.find(isNoticeLine);
  if (!line) throw new Error('p10 fixture has no task-notification line');
  return line;
}

function p10HandbackCallIndex(lines: TranscriptLine[]): number {
  let index = -1;
  lines.forEach((entry, i) => {
    for (const block of contentBlocksOf(entry)) {
      if (typeof block === 'object' && block?.type === 'tool_use' && block?.name === 'SubagentHandback') index = i;
    }
  });
  if (index < 0) throw new Error('p10 fixture has no SubagentHandback call');
  return index;
}

function p10HandbackResultIndex(lines: TranscriptLine[]): number {
  return lines.findIndex((entry) => entry.toolEndsTurn === true);
}

test('replay: pre-ledger deferred record whose Bash launch has a completed host notice completes', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');
  const transcript = fixtureTranscript('transcript-p10-fork');
  const rec = seedLegacyDeferredRecord({ session_id: P10_SESSION, agent_id: P10_FORK_AGENT, transcript_path: transcript });

  const r = runRecheck(selectorArgs(LEGACY_SKILL, dispatches()[rec.key]));
  if (r.status !== 0) console.log('recheck output:', r.stdout + r.stderr);
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(dispatches()[rec.key].completion_outcome).toBe('passed');
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(0);
  const appended = fs.readFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator', 'effort-evidence.jsonl'), 'utf8')
    .split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line));
  expect(appended.some((e) => e.status === 'verified' && e.source === 'cli-replay')).toBe(true);
}, 90000);

test('replay: a Bash notice that fails correlation keeps the record unresolved', () => {
  const LAUNCH_NAME = 'Bash background task ' + P10_BASH_TOOL_USE;
  interface Variant { name: string; apply: (lines: TranscriptLine[]) => TranscriptLine[]; namesLaunch: boolean; launchName?: string }
  const variants: Variant[] = [
    { name: 'notice missing', namesLaunch: true,
      apply: (lines) => lines.filter((l) => !isNoticeLine(l)) },
    { name: 'notice after the handback result', namesLaunch: true,
      apply: (lines) => {
        const notice = p10NoticeLine(lines);
        const rest = lines.filter((l) => l !== notice);
        return [...rest, notice];
      } },
    { name: 'notice tool-use-id names another launch', namesLaunch: true,
      apply: (lines) => lines.map((l) => isNoticeLine(l)
        ? { ...l, message: { ...l.message, content: l.message.content.replace(P10_BASH_TOOL_USE, 'toolu_otherlaunch00000000000') } } : l) },
    { name: 'notice task-id differs from the launch result task id', namesLaunch: true,
      apply: (lines) => lines.map((l) => isNoticeLine(l)
        ? { ...l, message: { ...l.message, content: l.message.content.replace('<task-id>' + P10_BASH_TASK, '<task-id>other99task') } } : l) },
    { name: 'final handback result not successful', namesLaunch: false,
      apply: (lines) => lines.map((l, i) => i === p10HandbackResultIndex(lines)
        ? { ...l, toolUseResult: { success: false, message: 'refused' } } : l) },
    { name: 'attributed worker activity after the handback result', namesLaunch: false,
      apply: (lines) => [...lines, {
        type: 'assistant', agentId: P10_FORK_AGENT, sessionId: P10_SESSION, version: '2.1.302',
        message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'extra' }] }
      }] },
    { name: 'notice carries another agentId', namesLaunch: true,
      apply: (lines) => lines.map((l) => isNoticeLine(l) ? { ...l, agentId: 'adifferentagent9999' } : l) },
    { name: 'notice carries another sessionId', namesLaunch: true,
      apply: (lines) => lines.map((l) => isNoticeLine(l) ? { ...l, sessionId: 'sess-other-notice' } : l) },
    { name: 'notice text inside an assistant entry', namesLaunch: true,
      apply: (lines) => lines.map((l) => isNoticeLine(l)
        ? { ...l, type: 'assistant', isMeta: undefined, origin: undefined,
            message: { role: 'assistant', model: 'claude-haiku-5-5', content: [{ type: 'text', text: l.message.content }] } } : l) },
    { name: 'notice text in a user entry without isMeta and origin', namesLaunch: true,
      apply: (lines) => lines.map((l) => isNoticeLine(l)
        ? { ...l, isMeta: undefined, origin: undefined } : l) },
    { name: 'notice status failed', namesLaunch: true,
      apply: (lines) => lines.map((l) => isNoticeLine(l)
        ? { ...l, message: { ...l.message, content: l.message.content.replace('<status>completed', '<status>failed') } } : l) },
    { name: 'notice status killed', namesLaunch: true,
      apply: (lines) => lines.map((l) => isNoticeLine(l)
        ? { ...l, message: { ...l.message, content: l.message.content.replace('<status>completed', '<status>killed') } } : l) },
    { name: 'notice status blocked', namesLaunch: true,
      apply: (lines) => lines.map((l) => isNoticeLine(l)
        ? { ...l, message: { ...l.message, content: l.message.content.replace('<status>completed', '<status>blocked') } } : l) },
    { name: 'a second background Bash with no notice', namesLaunch: true, launchName: 'Bash background task toolu_secondbash0000000000',
      apply: (lines) => {
        const insert = p10HandbackResultIndex(lines) - 1;
        const second = {
          type: 'assistant', agentId: P10_FORK_AGENT, sessionId: P10_SESSION, version: '2.1.302', effort: 'medium',
          message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: null,
            content: [{ type: 'tool_use', id: 'toolu_secondbash0000000000', name: 'Bash', input: { command: 'sleep 1', run_in_background: true } }] }
        };
        return [...lines.slice(0, insert), second, ...lines.slice(insert)];
      } },
  ];
  for (const variant of variants) {
    resetAll();
    writeState('mode: direct\nworkflow_state: ready\n');
    // Synthetic variant of the committed p10 recording, hand-written.
    const transcript = writeTranscriptVariant(variant.apply(readFixtureLines('transcript-p10-fork')));
    const rec = seedLegacyDeferredRecord({ session_id: P10_SESSION, agent_id: P10_FORK_AGENT, transcript_path: transcript });
    const r = runRecheck(selectorArgs(LEGACY_SKILL, dispatches()[rec.key]));
    expect(r.status, variant.name).toBe(1);
    expect(r.stdout + r.stderr, variant.name).toContain('unresolved');
    if (variant.namesLaunch) {
      expect(r.stdout + r.stderr, variant.name).toContain(variant.launchName ?? LAUNCH_NAME);
    }
    expect(dispatches()[rec.key].completion_outcome, variant.name).toBe('blocked');
  }
}, 90000);

test('replay: an async Agent launch stays unresolved even with a completed notice', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');
  // Synthetic variant of the committed p12 recording: a completed host notice
  // for the worker's async Agent launch inserted before the handback call.
  const lines = readFixtureLines('transcript-p12-fork');
  const launch = lines.findIndex((l) => contentBlocksOf(l).some(
    (b: any) => b?.type === 'tool_use' && b?.name === 'Agent' && String(b?.input?.run_in_background) === 'true'));
  const call = lines.findIndex((l) => contentBlocksOf(l).some(
    (b: any) => b?.type === 'tool_use' && b?.name === 'SubagentHandback'));
  if (launch < 0 || call < 0) throw new Error('p12 fixture missing its Agent launch or handback call');
  const launchId = (lines[launch].message.content as any[]).find((b) => b?.name === 'Agent').id;
  const notice: TranscriptLine = {
    type: 'user', isMeta: true, agentId: P12_FORK_AGENT, sessionId: P12_SESSION,
    origin: { kind: 'task-notification', producer: 'session-task' },
    message: { role: 'user', content:
      '<task-notification>\n<task-id>ad2ef0edec8c32125</task-id>\n<tool-use-id>' + launchId + '</tool-use-id>\n<status>completed</status>\n</task-notification>' }
  };
  const transcript = writeTranscriptVariant([...lines.slice(0, call), notice, ...lines.slice(call)]);
  const rec = seedLegacyDeferredRecord({ session_id: P12_SESSION, agent_id: P12_FORK_AGENT, transcript_path: transcript });

  const r = runRecheck(selectorArgs(LEGACY_SKILL, dispatches()[rec.key]));
  expect(r.status).toBe(1);
  const out = r.stdout + r.stderr;
  expect(out).toContain('unresolved');
  expect(out).toContain('Agent child ' + launchId);
  expect(dispatches()[rec.key].completion_outcome).toBe('blocked');
}, 90000);

// lifecycle-prune-references criterion 4: the #361 sequence. The parent's
// children stopped terminal, then more than one TTL passed with other hook
// writes before the parent was resumed, reprompted by handback-send-enforce
// and stopped again after delivering the handback. On main the prune deletes
// the still-referenced children, the resumed stop records suspended, and the
// replay refuses at ledgerRefusal; with retention the children survive the
// prune and the deferred progression drains.
// close-lost-stop (#865) criterion 1, deferred route: a finished worker
// whose ledger holds only its start closes through the same transcript
// terminal rule as a pre-ledger record. The handback terminal carries the
// pinned stamp the resume guard reads; the deferred route stays
// handback-only. Synthetic transcript, pinned start `at`.
test('lost-stop c1: a deferred record whose worker ledger holds only its start replays from a stamped handback transcript', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const startAt = Date.parse('2027-01-10T12:00:00.000Z');
  const worker = 'agent-loststop-def';
  const transcript = synthPinnedTranscript(worker, 'sess-loststop', {
    ending: { kind: 'handback' },
    terminalAt: '2027-01-10T12:00:05.000Z'
  });
  const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-loststop', agent_id: worker, transcript_path: transcript });
  recordAgentStart('sess-loststop', worker, startAt);
  writeLogFor(rec.handoff);

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(0);
}, 90000);

test('replay: lifecycle-prune keeps referenced children so a deferred record replays (#361 shape)', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const PRUNE_SESSION = 'sess-prune-361';
  const PRUNE_PARENT = 'agent-361parent';
  const PRUNE_CHILDREN = ['agent-361child1', 'agent-361child2', 'agent-361child3'];
  const TTL = DECLARED_OUTPUT_WINDOW_TTL_MS;

  // The worker transcript ends on the second SubagentHandback after the
  // host's enforce reprompt: the earlier stop's evidence was recorded
  // incomplete-transcript because the reprompt was the last entry then, and
  // this tail is what buildForkEvidence rebuilds against on replay.
  const hb1 = nextId('toolu-hb1');
  const hb2 = nextId('toolu-hb2');
  const transcript = writeTranscriptVariant([
    forkPromptEntry(PRUNE_PARENT, PRUNE_SESSION) as TranscriptLine,
    { type: 'assistant', agentId: PRUNE_PARENT, sessionId: PRUNE_SESSION, version: '2.1.295', effort: 'medium',
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: hb1, name: 'SubagentHandback', input: { message: 'review report' } }] } },
    { type: 'user', agentId: PRUNE_PARENT, sessionId: PRUNE_SESSION,
      toolUseResult: { success: true, message: 'Report delivered to your caller.' }, toolEndsTurn: true,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: hb1, content: 'Report delivered to your caller.' }] } },
    { type: 'user', isMeta: true, agentId: PRUNE_PARENT, sessionId: PRUNE_SESSION,
      message: { role: 'user', content: '[handback-send-enforce] Your report has not been delivered. Call SubagentHandback({message: <your full report>}) now; the call ends your run.' } },
    { type: 'assistant', agentId: PRUNE_PARENT, sessionId: PRUNE_SESSION, version: '2.1.295', effort: 'medium',
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: hb2, name: 'SubagentHandback', input: { message: 'review report' } }] } },
    { type: 'user', agentId: PRUNE_PARENT, sessionId: PRUNE_SESSION,
      toolUseResult: { success: true, message: 'Report delivered to your caller.' }, toolEndsTurn: true,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: hb2, content: 'Report delivered to your caller.' }] } }
  ]);

  const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: PRUNE_SESSION, agent_id: PRUNE_PARENT, transcript_path: transcript });
  writeLogFor(rec.handoff);
  // The record's last suspension carried the worker transcript, as a real
  // pre-completion suspended stop does; workerTranscript reads it first.
  setHookField((s: any) => {
    s.skill_dispatches[rec.key].suspended_stop = {
      at: rec.opened + 4,
      agent_transcript_path: transcript,
      last_assistant_message: 'waiting on children',
      conditions: [{ kind: 'child-not-terminal', id: PRUNE_CHILDREN[0], detail: 'background child not yet terminal' }]
    };
  });

  // Children stopped terminal more than one TTL before the parent's resume.
  const t0 = Date.now() - TTL - 60_000;
  for (const child of PRUNE_CHILDREN) {
    recordAgentLaunch(PRUNE_SESSION, PRUNE_PARENT, child, t0);
    recordAgentStart(PRUNE_SESSION, child, t0);
    recordAgentStop(PRUNE_SESSION, child, { offer: { state: 'not-offered', detail: null }, last_assistant_message: 'child done' }, t0 + 1);
  }
  const t1 = Date.now();
  recordAgentStart(PRUNE_SESSION, PRUNE_PARENT, t1);
  recordHandback(PRUNE_SESSION, PRUNE_PARENT, hb2, 'review report', t1 + 1);
  // A pruning write after the resume: the children are past their TTL.
  claimDispatch('nonexistent-window', t1 + 1);
  const stop = recordAgentStop(PRUNE_SESSION, PRUNE_PARENT, { offer: { state: 'offered', detail: 'offered' }, last_assistant_message: 'review report' }, t1 + 2);

  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  if (r.status !== 0) console.log('recheck output:', r.stdout + r.stderr, '| parent stop outcome:', stop.outcome);
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(dispatches()[rec.key].completion_outcome).toBe('passed');
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(0);
  const appended = fs.readFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator', 'effort-evidence.jsonl'), 'utf8')
    .split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line));
  expect(appended.some((e) => e.status === 'verified' && e.source === 'cli-replay')).toBe(true);
}, 90000);

// ============================================================================
// verify-fail-blocks: FAILED blocks a non-repairs phase, DONE rerun advances
// (done-criterion 2); a repairs_with FAIL refuses with the unit count, a PASS
// rerun closes (done-criterion 3).
// ============================================================================

// The FAILED facts log the new test-verify Step 4 prescribes for a completed
// run on a phase without repairs_with: result: FAILED, coverage: complete.
function writeFailedFactsLog(handoff: Record<string, any>): void {
  const abs = specRel(handoff.outputs.log_path);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\nskill: ' + handoff.skill + '\nresult: FAILED\ncoverage: complete\n---\n\n# log\n\n## Summary\n\nFAIL verdict.\n');
}

test('vfb c2: FAILED+complete log on a non-repairs_with phase ends blocked and holds the phase; a DONE rerun advances', () => {
  resetAll();
  blueprintState('test-adv-vfb', 'prod', 0);

  const fail = phaseHandoff('test-pa-worker', 'prod', 'test-adv-vfb');
  writeHandoff(fail.abs, fail.handoff);
  const failTu = nextId('tu');
  const failAgent = nextId('agent');
  admit('test-pa-worker', fail.abs, failTu);
  writeFailedFactsLog(fail.handoff);
  expect(forkedReceipt(failAgent, 'test-pa-worker', fail.abs, failTu).status).toBe(0);
  expect(stopAgent(failAgent).status).toBe(0);

  const failRec = dispatches()[dispatchKey(fail.abs)];
  expect(failRec.completion_outcome).toBe('blocked');
  expect(String(failRec.notice_line ?? '')).toContain('LOG_RESULT_FAILED');
  expect(String(failRec.failure_evidence ?? '')).toContain('FAILED result in log');
  expect(readState().phase).toBe('prod');
  expect(readState().currentPhaseIndex).toBe(0);

  const pass = phaseHandoff('test-pa-worker', 'prod', 'test-adv-vfb');
  writeHandoff(pass.abs, pass.handoff);
  const passTu = nextId('tu');
  const passAgent = nextId('agent');
  admit('test-pa-worker', pass.abs, passTu);
  writeLogFor(pass.handoff);
  expect(forkedReceipt(passAgent, 'test-pa-worker', pass.abs, passTu).status).toBe(0);
  expect(stopAgent(passAgent).status).toBe(0);
  expect(readState().phase).toBe('done');
  expect(readState().currentPhaseIndex).toBe(1);
  // The advance deletes both prod records outright (phase-leave-retention).
  const passKey = dispatchKey(pass.abs);
  expect(dispatches()[passKey], 'the pass record left with the phase').toBeUndefined();
  const attempts = Object.values(hookState().attempt_records ?? {}) as Array<Record<string, any>>;
  expect(attempts.some((attempt) => attempt.dispatch_id === passKey), 'the pass run leaves no attempt record').toBe(false);
});

test('vfb c3: a repairs_with FAIL run (DONE log, non-empty repairs) refuses with the unit count; a PASS rerun closes the phase', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);

  const gFail = phaseHandoff('test-pa-worker', 'review', 'test-adv-par');
  writeHandoff(gFail.abs, gFail.handoff);
  const failTu = nextId('tu');
  const failAgent = nextId('agent');
  admit('test-pa-worker', gFail.abs, failTu);
  writeLogFor(gFail.handoff);
  expect(forkedReceipt(failAgent, 'test-pa-worker', gFail.abs, failTu).status).toBe(0);
  expect(stopAgent(failAgent).status).toBe(0);
  expect(dispatches()[dispatchKey(gFail.abs)].completion_outcome).toBe('passed');

  const failDir = path.join(path.dirname(specRel(gFail.handoff.outputs.log_path)), gFail.handoff.id);
  writeRepairs(failDir, gFail.handoff.id, [
    { unit_id: 'page-1', path: 'page-1.md', kind: 'missing_sections', items: ['faq'] }
  ], 'test-adv-par');
  const refused = advance(['--from', 'review', '--gate-handoff', specRef(gFail.abs)]);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('did not accept');
  expect(refused.stderr).toContain('1 repair unit');

  const gPass = phaseHandoff('test-pa-worker', 'review', 'test-adv-par');
  writeHandoff(gPass.abs, gPass.handoff);
  const passTu = nextId('tu');
  const passAgent = nextId('agent');
  admit('test-pa-worker', gPass.abs, passTu);
  writeLogFor(gPass.handoff);
  expect(forkedReceipt(passAgent, 'test-pa-worker', gPass.abs, passTu).status).toBe(0);
  expect(stopAgent(passAgent).status).toBe(0);
  expect(dispatches()[dispatchKey(gPass.abs)].completion_outcome).toBe('passed');

  const passDir = path.join(path.dirname(specRel(gPass.handoff.outputs.log_path)), gPass.handoff.id);
  writeRepairs(passDir, gPass.handoff.id, [], 'test-adv-par');
  const closed = advance(['--from', 'review', '--gate-handoff', specRef(gPass.abs)]);
  expect(closed.status).toBe(0);
  expect(closed.stdout).toContain('review -> done');
  expect(readState().phase).toBe('done');
});

// ============================================================================
// transcript-hook-trailers (#513), worker lane: the pre-ledger
// legacyTerminalEvidence path reads the same inspectWorkerTranscript
// selection, so a worker transcript ending on its successful handback plus
// trailing attributed `hook_` attachment entries completes instead of
// refusing 'does not end on its own successful handback'. A worker whose
// last message entry is an end_turn reply still refuses (no handback
// message). Synthetic seeded transcripts, labelled.
// ============================================================================

const TRAILER_WORKER = 'aWorkerTrailer01';
const TRAILER_SESSION = 'sess-trailer-worker';

// The #513 worker transcript shape: the successful SubagentHandback result
// followed by the attributed hook_cancelled / hook_non_blocking_error
// attachment entries a lost SubagentStop leaves behind (same layout as the
// committed hook_success fixture, attributed like a child transcript).
function trailerWorkerTranscript(lastMessageEntry: 'handback' | 'end-reply'): string {
  const hb = nextId('toolu-hb');
  const lines: TranscriptLine[] = [
    { type: 'assistant', agentId: TRAILER_WORKER, sessionId: TRAILER_SESSION, version: '2.1.302', effort: 'medium',
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'tool_use',
        content: [{ type: 'tool_use', id: hb, name: 'SubagentHandback', input: { message: 'WORKER-DONE report' } }] } },
    { type: 'user', agentId: TRAILER_WORKER, sessionId: TRAILER_SESSION,
      toolUseResult: { success: true, message: 'Report delivered to your caller.' }, toolEndsTurn: true,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: hb, content: 'Report delivered to your caller.' }] } }
  ];
  if (lastMessageEntry === 'end-reply') {
    lines.push({ type: 'assistant', agentId: TRAILER_WORKER, sessionId: TRAILER_SESSION, version: '2.1.302', effort: 'medium',
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn',
        content: [{ type: 'text', text: 'plain reply instead of a handback' }] } });
  }
  lines.push(
    { type: 'attachment', agentId: TRAILER_WORKER, sessionId: TRAILER_SESSION,
      attachment: { type: 'hook_cancelled', hookName: 'SubagentStop', hookEvent: 'SubagentStop', content: 'cancelled' } },
    { type: 'attachment', agentId: TRAILER_WORKER, sessionId: TRAILER_SESSION,
      attachment: { type: 'hook_non_blocking_error', hookName: 'SubagentStop', hookEvent: 'SubagentStop', content: 'hook state lock timed out' } }
  );
  return writeTranscriptVariant(lines);
}

test('trailer-c4: a pre-ledger worker transcript ending on its handback plus hook trailers completes', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');
  const transcript = trailerWorkerTranscript('handback');
  const rec = seedLegacyDeferredRecord({ session_id: TRAILER_SESSION, agent_id: TRAILER_WORKER, transcript_path: transcript });

  const r = runRecheck(selectorArgs(LEGACY_SKILL, dispatches()[rec.key]));
  expect(r.status, String(r.stdout) + String(r.stderr)).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(dispatches()[rec.key].completion_outcome).toBe('passed');
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(0);
  const appended = fs.readFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator', 'effort-evidence.jsonl'), 'utf8')
    .split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line));
  expect(appended.some((e) => e.status === 'verified' && e.source === 'cli-replay')).toBe(true);
}, 90000);

test('trailer-c4b: a worker ending on an end_turn reply behind hook trailers still refuses', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');
  const transcript = trailerWorkerTranscript('end-reply');
  const rec = seedLegacyDeferredRecord({ session_id: TRAILER_SESSION, agent_id: TRAILER_WORKER, transcript_path: transcript });

  const r = runRecheck(selectorArgs(LEGACY_SKILL, dispatches()[rec.key]));
  expect(r.status, String(r.stdout) + String(r.stderr)).toBe(1);
  expect(r.stdout + r.stderr).toContain('unresolved');
  expect(r.stdout + r.stderr).toContain('worker transcript does not end on its own successful handback');
  expect(dispatches()[rec.key].completion_outcome, 'still blocked').toBe('blocked');
}, 90000);

// ============================================================================
// rewind-phase CLI boundary (walk-rewind): --to moves the tuple back through
// the spawned script; usage errors exit 2, refusals exit 1.
// ============================================================================

const REWIND_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/rewind-phase.ts');

test('rewind cli: --to rewinds the tuple, a later target is refused, and usage errors exit 2', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a4', 3);
  const before = readState();

  const usage = runScript(REWIND_CLI, []);
  expect(usage.status).toBe(2);
  expect(usage.stderr).toContain('usage:');

  const rewound = runScript(REWIND_CLI, ['--to', 'a2']);
  expect(rewound.status, rewound.stderr).toBe(0);
  expect(rewound.stdout).toContain('rewound');
  expect(rewound.stdout).toContain('a2');

  const after = readState();
  expect(after.phase).toBe('a2');
  expect(after.currentPhaseIndex).toBe(1);
  expect(after.phaseEnteredAt).toBeGreaterThanOrEqual(before.phaseEnteredAt);
  expect(after.blueprint).toBe('test-adv-basic');

  const refused = runScript(REWIND_CLI, ['--to', 'a4']);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('refused');
});

// ============================================================================
// finished-walk-orphan-entry (#765): recheck-completion on a record the
// completed walk left behind. An unfinished record refuses naming the left
// phase, for inline and deferred records alike; a passed record keeps
// 'completion already passed'. Synthetic seeds, labelled.
// ============================================================================

function completedWalkState(blueprintName: string, index: number): void {
  writeState(
    'mode: blueprint\n' +
    'blueprint: ' + blueprintName + '\n' +
    'phase: completed\n' +
    'current_phase_index: ' + index + '\n' +
    'phase_entered_at: ' + Date.now() + '\n'
  );
}

// An unfinished, never-claimed blueprint-mode record: the orphan shape the
// late handback leaves behind.
function seedOrphanRecord(skill: string, phase: string, blueprintName: string) {
  const h = phaseHandoff(skill, phase, blueprintName);
  writeHandoff(h.abs, h.handoff);
  const key = dispatchKey(h.abs);
  const opened = readState().phaseEnteredAt + 1;
  setHookField((s: any) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: 'sess-orphan', skill,
      handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: opened
    };
  });
  return { abs: h.abs, handoff: h.handoff, key };
}

test('recheck completed-walk: an unfinished record refuses naming the left phase, inline and deferred; a passed record keeps the old refusal', () => {
  resetAll();
  completedWalkState('test-adv-basic', 4);

  // Inline route: an unclaimed blueprint-mode record.
  const orphan = seedOrphanRecord('test-pa-worker', 'a4', 'test-adv-basic');
  const inline = runRecheck(selectorArgs('a4', dispatches()[orphan.key]));
  expect(inline.status, inline.stdout + inline.stderr).toBe(1);
  expect(inline.stdout + inline.stderr).toContain("refused: phase 'a4' cannot be replayed: the walk completed and left it");
  expect(dispatches()[orphan.key], 'refused record kept').toBeDefined();

  // Deferred route: a record carrying a deferral reaches the same refusal
  // before replayDeferred runs its transcript work.
  const deferral = seedDeferredRecord('test-pa-worker', 'a4', 'test-adv-basic',
    { session_id: 'sess-orphan-def', agent_id: 'agent-orphan-def', transcript_path: '/.temp/no-such-transcript.jsonl' });
  setHookField((s: any) => { delete s.skill_dispatches[deferral.key].completed_at; });
  const deferred = runRecheck(selectorArgs('a4', dispatches()[deferral.key]));
  expect(deferred.status, deferred.stdout + deferred.stderr).toBe(1);
  expect(deferred.stdout + deferred.stderr).toContain("phase 'a4' cannot be replayed: the walk completed and left it");
  expect(Object.keys(hookState().deferred_progressions ?? {})).toContain('sess-orphan-def:' + deferral.toolUseId);

  // Passed sibling: the old refusal text stays.
  const passed = seedRecordPassed();
  const again = runRecheck(selectorArgs('a4', dispatches()[passed.key]));
  expect(again.status, again.stdout + again.stderr).toBe(1);
  expect(again.stdout + again.stderr).toContain('completion already passed');
}, 90000);

test('recheck completed-walk: an unfinished inline-skill record refuses naming the left phase', () => {
  resetAll();
  completedWalkState('test-adv-basic', 4);
  const orphan = seedOrphanRecord('test-pa-inline', 'a4', 'test-adv-basic');
  const r = runRecheck(selectorArgs('a4', dispatches()[orphan.key]));
  expect(r.status, r.stdout + r.stderr).toBe(1);
  expect(r.stdout + r.stderr).toContain("refused: phase 'a4' cannot be replayed: the walk completed and left it");
  expect(dispatches()[orphan.key], 'refused record kept').toBeDefined();
}, 90000);

test('recheck completed-walk: a persisted blocked deferral refuses naming the left phase without transcript replay', () => {
  resetAll();
  completedWalkState('test-adv-haiku', 2);
  // The deferral's persisted shape: completion_outcome blocked and
  // completed_at stamped (the deferral is written for an effort-blocked
  // completion at skill-completion.ts:400, the dispatch finalized at :824).
  const deferral = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-orphan-def2', agent_id: 'agent-orphan-def2', transcript_path: '/.temp/no-such-transcript.jsonl' });
  const r = runRecheck(selectorArgs('hp1', dispatches()[deferral.key]));
  expect(r.status, r.stdout + r.stderr).toBe(1);
  expect(r.stdout + r.stderr).toContain("refused: phase 'hp1' cannot be replayed: the walk completed and left it");
  expect(Object.keys(hookState().deferred_progressions ?? {})).toContain('sess-orphan-def2:' + deferral.toolUseId);
}, 90000);

// admission-reads-phase criterion 3: a mid-walk record whose phase is not
// current refuses naming the two phases instead of 'completion already
// passed'.
test('recheck phase-mismatch: an unfinished record of a left phase prints "phase <x> is not current (<y>)"', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a2', 1);
  const orphan = seedOrphanRecord('test-pa-worker', 'a1', 'test-adv-basic');
  const r = runRecheck(selectorArgs('a1', dispatches()[orphan.key]));
  expect(r.status, r.stdout + r.stderr).toBe(1);
  expect(r.stdout + r.stderr).toContain('phase a1 is not current (a2)');
  expect(dispatches()[orphan.key], 'refused record kept').toBeDefined();
}, 90000);

// A passed blueprint-mode record of phase a4: the sibling whose success
// completed the walk.
function seedRecordPassed() {
  const h = phaseHandoff('test-pa-worker', 'a4', 'test-adv-basic');
  writeHandoff(h.abs, h.handoff);
  const key = dispatchKey(h.abs);
  const opened = readState().phaseEnteredAt + 1;
  setHookField((s: any) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: 'sess-passed', skill: 'test-pa-worker',
      handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: opened,
      claimed_at: opened + 1, completed_at: opened + 2,
      completion_outcome: 'passed'
    };
  });
  return { abs: h.abs, handoff: h.handoff, key };
}

// ============================================================================
// deferral-unit-supersede (brief criteria 1-4): a deferred progression stops
// blocking the close once every unit of its handoff is proven complete and
// current by later clear same-skill dispatches, and phase advance deletes
// the closing phase's deferrals. Real hook lifecycle for both the deferred
// dispatch and its rewrites: the rewrite must write a new handoff (the
// #1010 shape that defeats the equal-path retire), and unit outcome records
// prove which rewrite carries proof.
// ============================================================================

// One pinned batch dispatch admitted through the real hook lane whose worker
// completes but defers progression: the fork transcript stops mid-turn, so
// effort evidence is unverified and completion defers instead of passing.
// Mirrors the effort case at 'forked pinned dispatch defers progression'.
function unitDeferral(
  skill: string,
  phase: string,
  blueprintName: string,
  manifestRef: string,
  units: string[],
  opts: { noUnits?: boolean } = {}
): { abs: string; handoff: Record<string, any>; key: string } {
  const h = phaseHandoff(skill, phase, blueprintName, {
    manifestPath: manifestRef,
    ...(opts.noUnits === true ? {} : { units })
  });
  writeHandoff(h.abs, h.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit(skill, h.abs, tu, { transcript_path: mainTranscript(tu) });
  writeFactsLog(h.handoff, units.map((unit_id) => ({ unit_id, result: 'done' as const })));
  expect(forkedReceipt(agent, skill, h.abs, tu).status).toBe(0);
  const incomplete = forkTranscript(agent, 'tool_use');
  const stop = stopAgent(agent, { agent_transcript_path: incomplete }, 45000);
  expect(stop.status, 'deferral stop exits clean: ' + stop.stderr + stop.stdout).toBe(0);
  const deferrals = Object.keys(hookState().deferred_progressions ?? {});
  expect(deferrals, 'exactly one deferred progression written').toHaveLength(1);
  const key = dispatchKey(h.abs);
  expect(dispatches()[key]?.completion_outcome, 'deferred completion is blocked').toBe('blocked');
  return { abs: h.abs, handoff: h.handoff, key };
}

// One pinned batch dispatch admitted through the real hook lane whose fork
// transcript completes (end_turn + matching pin): completion passes with no
// deferral, and its evaluateAttempt outcomes land in the manifest store.
function unitRewrite(
  skill: string,
  phase: string,
  blueprintName: string,
  manifestRef: string,
  units: string[]
): { abs: string; handoff: Record<string, any>; key: string } {
  const h = phaseHandoff(skill, phase, blueprintName, { manifestPath: manifestRef, units });
  writeHandoff(h.abs, h.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit(skill, h.abs, tu, { transcript_path: mainTranscript(tu) });
  writeFactsLog(h.handoff, units.map((unit_id) => ({ unit_id, result: 'done' as const })));
  expect(forkedReceipt(agent, skill, h.abs, tu).status).toBe(0);
  const stop = stopAgent(agent, {}, 45000);
  expect(stop.status, 'rewrite stop exits clean: ' + stop.stderr + stop.stdout).toBe(0);
  const key = dispatchKey(h.abs);
  const record = dispatches()[key];
  expect(record?.completed_at, 'rewrite completed').toBeDefined();
  expect(record?.completion_outcome, 'rewrite passed: ' + (record?.notice_line ?? '')).toBe('passed');
  expect(Object.keys(hookState().deferred_progressions ?? {}).filter((k) => k.endsWith(tu)), 'rewrite writes no new deferral').toEqual([]);
  return { abs: h.abs, handoff: h.handoff, key };
}

// The deferral ids in hook state whose handoff file belongs to one phase of
// one blueprint, read back through the parse the close itself performs.
function deferralKeysFor(phase: string, blueprintName: string): string[] {
  const out: string[] = [];
  for (const [key, entry] of Object.entries(hookState().deferred_progressions ?? {}) as Array<[string, any]>) {
    if (entry.handoff_path === null || entry.handoff_path === undefined) continue;
    const rel = entry.handoff_path.startsWith('/')
      ? path.join(TEMP_ROOT, entry.handoff_path)
      : path.join(TEMP_ROOT, entry.handoff_path);
    let parsed: Record<string, any> | null = null;
    try {
      parsed = JSON.parse(fs.readFileSync(rel, 'utf8'));
    } catch {
      continue;
    }
    if (parsed?.phase === phase && parsed?.blueprint === blueprintName) out.push(key);
  }
  return out;
}

test('deferral-unit-supersede C1: covering rewrite in one dispatch clears the close', () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-dus-c1.json', [{ unit_id: 'u1', path: 'u1.txt' }, { unit_id: 'u2', path: 'u2.txt' }]);

  unitDeferral('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2']);
  const blocked = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(blocked.status, 'close refused while the deferral is unproven').toBe(1);
  expect(blocked.stderr).toContain('deferred_progressions');

  unitRewrite('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2']);
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status, 'close advances once the rewrite proves both units: ' + close.stderr).toBe(0);
  expect(close.stdout).toContain('p1 -> p2');
  const st = readState();
  expect(st.phase).toBe('p2');
  expect(st.currentPhaseIndex).toBe(1);
}, 120000);

test('deferral-unit-supersede C2: rewrite split across two dispatches clears the close', () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-dus-c2.json', [{ unit_id: 'u1', path: 'u1.txt' }, { unit_id: 'u2', path: 'u2.txt' }]);

  unitDeferral('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2']);
  unitRewrite('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1']);
  const partial = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(partial.status, 'half-covered close still refuses').toBe(1);
  expect(partial.stderr).toContain('deferred_progressions');

  unitRewrite('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u2']);
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status, 'split rewrite clears the close: ' + close.stderr).toBe(0);
  expect(close.stdout).toContain('p1 -> p2');
}, 120000);

test('deferral-unit-supersede C3a: an unproven unit keeps the close refused', () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-dus-c3a.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' },
    { unit_id: 'u3', path: 'u3.txt' }
  ]);

  unitDeferral('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2', 'u3']);
  unitRewrite('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2']);
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status, 'one unproven unit blocks').toBe(1);
  expect(close.stderr).toContain('deferred_progressions');
}, 120000);

test('deferral-unit-supersede C3b: a rewrite covering only other units keeps the close refused', () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-dus-c3b.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' },
    { unit_id: 'u3', path: 'u3.txt' },
    { unit_id: 'u4', path: 'u4.txt' }
  ]);

  unitDeferral('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2']);
  unitRewrite('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u3', 'u4']);
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status, 'proof of other units never excuses').toBe(1);
  expect(close.stderr).toContain('deferred_progressions');
}, 120000);

test("deferral-unit-supersede C3c: the deferred dispatch's own outcome never proves its units", () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-dus-c3c.json', [{ unit_id: 'u1', path: 'u1.txt' }, { unit_id: 'u2', path: 'u2.txt' }]);

  // No rewrite: the deferred attempt's own complete outcomes sit in the
  // store and coverage passes, yet the deferral must keep blocking.
  unitDeferral('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2']);
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status, 'own outcome never supersedes').toBe(1);
  expect(close.stderr).toContain('deferred_progressions');
}, 120000);

test('deferral-unit-supersede C3d: a handoff yielding no units keeps the close refused', () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-dus-c3d.json', [{ unit_id: 'u1', path: 'u1.txt' }, { unit_id: 'u2', path: 'u2.txt' }]);

  unitDeferral('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), [], { noUnits: true });
  unitRewrite('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2']);
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status, 'no-unit handoff never excuses vacuously').toBe(1);
  expect(close.stderr).toContain('deferred_progressions');
}, 120000);

test('deferral-unit-supersede C3e: a deferral with no recorded opening time keeps the close refused', () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-dus-c3e.json', [{ unit_id: 'u1', path: 'u1.txt' }, { unit_id: 'u2', path: 'u2.txt' }]);

  // The legacy entry shape: opened_at absent, everything else in place,
  // including a rewrite whose proofs cover the entry's handoff units.
  const legacy = phaseHandoff('test-pa-pinned', 'p1', 'test-adv-pin', { manifestPath: specRef(m), units: ['u1', 'u2'] });
  writeHandoff(legacy.abs, legacy.handoff);
  writeFactsLog(legacy.handoff, [{ unit_id: 'u1', result: 'done' }, { unit_id: 'u2', result: 'done' }]);
  setHookField((s: any) => {
    s.deferred_progressions = s.deferred_progressions || {};
    s.deferred_progressions['sess-legacy:tu-legacy'] = {
      skillName: 'test-pa-pinned',
      logPath: legacy.handoff.outputs.log_path,
      handoff_path: handoffArg(legacy.abs)
      // opened_at deliberately absent: entries written before the
      // checked-progression leaf carry none.
    };
  });
  unitRewrite('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2']);
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status, 'legacy entry without opened_at blocks').toBe(1);
  expect(close.stderr).toContain('deferred_progressions');
}, 120000);

test('deferral-unit-supersede C4: close deletes the phase deferral and the next walk closes clean', () => {
  resetAll();
  blueprintState('test-adv-pin', 'p1', 0);
  const m = writeManifest('m-dus-c4.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' },
    { unit_id: 'u3', path: 'u3.txt' }
  ]);

  unitDeferral('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2']);
  // Foreign deferrals the sweep must not touch: another blueprint's phase,
  // and this blueprint's still-retained next phase.
  const foreign = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-foreign', agent_id: 'agent-foreign', transcript_path: '/.temp/no-such-transcript.jsonl' });
  const retained = seedDeferredRecord('test-pa-worker', 'p2', 'test-adv-pin',
    { session_id: 'sess-retained', agent_id: 'agent-retained', transcript_path: '/.temp/no-such-transcript.jsonl' });

  unitRewrite('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u1', 'u2', 'u3']);
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status, 'walk-1 close advances: ' + close.stderr).toBe(0);

  expect(deferralKeysFor('p1', 'test-adv-pin'), 'advanced-phase deferrals swept').toEqual([]);
  expect(deferralKeysFor('hp1', 'test-adv-haiku'), 'foreign deferral kept').toHaveLength(1);
  expect(deferralKeysFor('p2', 'test-adv-pin'), 'retained-phase deferral kept').toHaveLength(1);
  expect(Object.keys(hookState().deferred_progressions ?? {})).toContain('sess-foreign:' + foreign.toolUseId);
  expect(Object.keys(hookState().deferred_progressions ?? {})).toContain('sess-retained:' + retained.toolUseId);

  // Finish walk 1: p2 is plain, one passing dispatch advances it to the end.
  completeDispatch('test-pa-worker', 'p2', 'test-adv-pin');
  expect(readState().phase, 'walk completed').toBe('completed');

  // Walk 2 over the same blueprint and manifest: one clean generation
  // dispatch covering only u3 (never the deferral's units). If the
  // orphaned deferral survived walk 1's close it is refused here: its
  // proof records were swept, and no walk-2 dispatch proves u1 or u2.
  const entry = enter(['test-adv-pin']);
  expect(entry.status, 're-entry enters: ' + entry.stderr + entry.stdout).toBe(0);
  expect(readState().phase).toBe('p1');
  unitRewrite('test-pa-pinned', 'p1', 'test-adv-pin', specRef(m), ['u3']);
  const close2 = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close2.status, 'next walk closes clean: ' + close2.stderr).toBe(0);
  expect(close2.stdout).toContain('p1 -> p2');
}, 240000);
