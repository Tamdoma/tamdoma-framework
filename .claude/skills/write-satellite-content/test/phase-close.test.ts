import { afterAll, beforeAll, expect, test } from 'bun:test';
import { forkPromptEntry } from '../../../hooks/tests/harness/paged-prompt';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

// Follows .claude/hooks/tests/phase-advance-replays.test.ts isolation: a TEMP_ROOT
// posing as the repo (CLAUDE_PROJECT_DIR) with its own spec root. No live .spec
// mutation; the previous cwd, env and repo-root cache are restored in afterAll.
const SOURCE_ROOT = process.cwd();
const PREVIOUS_PROJECT_DIR = process.env.CLAUDE_PROJECT_DIR;
const PREVIOUS_SPEC_ROOT = process.env.TAMDOMA_TEST_SPEC_ROOT;
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'content-batch-phase-close-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;

const { readHookState, recordDispatchFailure, preserveAttemptRecord } = require('../../../hooks/infrastructure/hook-state');
const { resetWorkspaceCache } = require('../../../hooks/infrastructure/paths');
const { resetRepoRootCache } = require('../../_shared/libraries/repo-paths') as typeof import('../../_shared/libraries/repo-paths');
const { parseWorkspaceStateSnapshot } = require('../../../hooks/infrastructure/phase-actor');
const { evaluateAttempt } = require('../../_shared/scripts/unit-outcomes') as typeof import('../../_shared/scripts/unit-outcomes');

const SKILL_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const POST_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const STOP_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstop-skill.ts');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const BATCH_LANE = path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/batch-lane.ts');

const SESSION = 'session-cb-close';
const BP_CLOSE = 'satellite-network-v2-close';
const BP_PLAIN = 'satellite-network-v2-plain';
let seq = 0;
let handoffSeq = 0;

function nextId(prefix: string): string {
  return prefix + '-' + (++seq) + '-' + Math.random().toString(36).slice(2, 8);
}

function childEnv(): NodeJS.ProcessEnv {
  return { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT };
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

function advance(args: string[]) {
  return spawnSync('bun', [ADVANCE_CLI, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
}

const BP_DIR = path.join(TEMP_ROOT, '.claude/workspaces/global/blueprints');

// Fixture skills carry the effort pin every dispatch requires; the
// matching verified fork transcript lives in stopAgent.
const FIXTURE_PIN = { model: 'sonnet', effort: 'high' };

function skillMd(name: string): void {
  const dir = path.join(TEMP_ROOT, '.claude/skills', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'description: phase-close fixture skill',
    'argument-kind: handoff',
    'output-type: log',
    'model: ' + FIXTURE_PIN.model,
    'effort: ' + FIXTURE_PIN.effort,
    'context: fork',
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
  spawnSync('git', ['init', '-q'], { cwd: TEMP_ROOT });
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template'),
    path.join(TEMP_ROOT, '.claude', 'workflow', '.spec-template'),
    { recursive: true }
  );
  const lensDir = path.join(TEMP_ROOT, '.claude/skills/dev-lens-connector/data');
  fs.mkdirSync(lensDir, { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json'),
    path.join(lensDir, 'lens-connector-handoff.schema.json')
  );
  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global');
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  resetWorkspaceCache();

  skillMd('test-cb-batch');
  skillMd('test-cb-content');

  writeBlueprint(BP_CLOSE + '.md', [
    'blueprint: ' + BP_CLOSE,
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: content-writing',
    '    skill: test-cb-batch',
    '    parallelizable: true',
    '  - name: content-verify',
    '    skill: test-cb-content',
    '    repairs_with: test-cb-batch',
    '  - name: done',
    '    skill: test-cb-content',
    ''
  ].join('\n'));

  writeBlueprint(BP_PLAIN + '.md', [
    'blueprint: ' + BP_PLAIN,
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: content-prep',
    '    skill: test-cb-content',
    '  - name: content-finalize',
    '    skill: test-cb-content',
    '  - name: end',
    '    skill: test-cb-content',
    ''
  ].join('\n'));
});

afterAll(() => {
  process.chdir(previousCwd);
  if (PREVIOUS_PROJECT_DIR === undefined) delete process.env.CLAUDE_PROJECT_DIR;
  else process.env.CLAUDE_PROJECT_DIR = PREVIOUS_PROJECT_DIR;
  if (PREVIOUS_SPEC_ROOT === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  else process.env.TAMDOMA_TEST_SPEC_ROOT = PREVIOUS_SPEC_ROOT;
  resetRepoRootCache();
  resetWorkspaceCache();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

function orchestratorDir(): string {
  return path.join(TEST_SPEC_ROOT, 'orchestrator');
}

function statePath(): string {
  return path.join(orchestratorDir(), 'state.md');
}

function resetAll(): void {
  fs.rmSync(TEST_SPEC_ROOT, { recursive: true, force: true });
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
}

function blueprintState(blueprintName: string, phase: string, index: number): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(statePath(), '---\n' +
    'mode: blueprint\n' +
    'blueprint: ' + blueprintName + '\n' +
    'phase: ' + phase + '\n' +
    'current_phase_index: ' + index + '\n' +
    'phase_entered_at: ' + Date.now() + '\n' +
    '---\n# state\n');
}

function readState(): { phase: string; currentPhaseIndex: number } {
  return parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath()) as {
    phase: string;
    currentPhaseIndex: number;
  };
}

function dispatches(): Record<string, { handoff_path: string }> {
  return (readHookState(true).skill_dispatches ?? {}) as Record<string, { handoff_path: string }>;
}

function hookState(): Record<string, unknown> {
  return readHookState(true) as Record<string, unknown>;
}

function setHookField(mutate: (state: Record<string, any>) => void): void {
  const p = path.join(orchestratorDir(), '.hook-state.json');
  const raw: Record<string, any> = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
  mutate(raw);
  fs.writeFileSync(p, JSON.stringify(raw));
}

// copy-decision-replay criterion 4: a halted content-verify attempt is a
// completed dispatch record carrying failure evidence — seeded through the
// real recordDispatchFailure so its hard-break triage entry exists — plus
// its preserved attempt-record copy.
function seedHaltedDispatch(skill: string, phase: string, blueprintName: string, evidence: string): { key: string } {
  const { abs, handoff } = phaseHandoff(skill, phase, blueprintName);
  writeHandoff(abs, handoff);
  const key = handoffArg(abs).replace(/^\//, '');
  const opened = Date.now() - 60000;
  setHookField((s) => {
    s.skill_dispatches = s.skill_dispatches ?? {};
    s.skill_dispatches[key] = {
      session_id: SESSION,
      skill,
      handoff_path: key,
      log_path: '/.spec/testing/logs/' + skill + '/2026-10-21-' + phase + '-halted.md',
      window_key: key,
      opened_at: opened,
      completed_at: opened + 1
    };
  });
  recordDispatchFailure(key, evidence);
  setHookField((s) => {
    preserveAttemptRecord(s, key, s.skill_dispatches[key]);
  });
  return { key };
}

interface HandoffOpts {
  manifestPath?: string;
  units?: string[];
  reportDir?: string;
  decisionsPath?: string;
}

function phaseHandoff(skill: string, phase: string, blueprintName: string, opts: HandoffOpts = {}): {
  abs: string;
  handoff: Record<string, unknown>;
} {
  const n = ++handoffSeq;
  const outputs: Record<string, string> = { log_path: '/.spec/testing/logs/' + skill + '/2026-10-21-' + phase + '-' + n + '.md' };
  if (opts.units || opts.manifestPath) outputs.deliverable_dir = '/.temp/outputs/' + phase + '-' + n;
  if (opts.reportDir) outputs.report_dir = opts.reportDir;
  const inputs: Record<string, unknown> = {};
  if (opts.manifestPath) inputs.manifest_path = opts.manifestPath;
  if (opts.decisionsPath) inputs.decisions_path = opts.decisionsPath;
  const handoff: Record<string, unknown> = {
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

function admit(skill: string, handoffAbs: string, toolUseId: string) {
  const r = runHook(SKILL_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    tool_name: 'Skill',
    tool_use_id: toolUseId,
    tool_input: { skill, args: handoffArg(handoffAbs) }
  });
  if (r.status !== 0) throw new Error('pretool refused: ' + r.stderr + r.stdout);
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

function forkTranscript(agentId: string): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('fork-transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(forkPromptEntry(agentId, SESSION)) + '\n' + JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId: SESSION,
    version: '2.1.280',
    effort: FIXTURE_PIN.effort,
    message: { role: 'assistant', model: FIXTURE_PIN.model, stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] }
  }) + '\n');
  return abs;
}

function stopAgent(agentId: string, extra: Record<string, unknown> = {}) {
  return runHook(STOP_HOOK, {
    hook_event_name: 'SubagentStop',
    session_id: SESSION,
    agent_id: agentId,
    agent_type: 'worker',
    agent_transcript_path: forkTranscript(agentId),
    last_assistant_message: 'done',
    ...extra
  });
}


function writeLogFor(handoff: Record<string, unknown>): void {
  const outputs = handoff.outputs as { log_path: string };
  const abs = path.join(TEST_SPEC_ROOT, outputs.log_path.slice('/.spec/'.length));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const items = (handoff.work as { items?: Array<{ unit_id: string }> } | undefined)?.items ?? [];
  const unitLines = items.map((item) =>
    '  - unit_id: ' + item.unit_id + '\n    result: done\n    outputs: []\n    findings: []'
  ).join('\n');
  fs.writeFileSync(abs, [
    '---',
    'skill: ' + handoff.skill,
    'result: DONE',
    'coverage: complete',
    'units:' + (items.length > 0 ? '\n' + unitLines : ' []'),
    '---',
    '',
    '# log',
    'worked',
    ''
  ].join('\n'));
}

function completeDispatch(skill: string, phase: string, blueprintName: string, opts: HandoffOpts = {}) {
  const { abs, handoff } = phaseHandoff(skill, phase, blueprintName, opts);
  writeHandoff(abs, handoff);
  const toolUseId = nextId('tu');
  const agentId = nextId('agent');
  admit(skill, abs, toolUseId);
  writeLogFor(handoff);
  const rec = forkedReceipt(agentId, skill, abs, toolUseId);
  if (rec.status !== 0) throw new Error('receipt failed: ' + rec.stderr);
  const stop = stopAgent(agentId, { agent_transcript_path: forkTranscript(agentId) });
  if (stop.status !== 0) throw new Error('stop failed: ' + stop.stderr + stop.stdout);
  return { abs, handoff };
}

function specRef(absInSpec: string): string {
  return '/.spec/' + path.relative(TEST_SPEC_ROOT, absInSpec).split(path.sep).join('/');
}

// Prep's canonical manifest style: column-0 unit items, 2-space keys, status lines.
function writeContentManifest(name: string, units: Array<{ unit_id: string; path: string }>): string {
  const dir = path.join(TEST_SPEC_ROOT, 'testing', 'manifests');
  fs.mkdirSync(dir, { recursive: true });
  const abs = path.join(dir, name);
  const lines = [
    'blueprint: ' + BP_CLOSE,
    "output_dir: ''",
    'units_per_batch: 8',
    "updated: '2026-09-27T00:00:00Z'",
    'units:'
  ];
  for (const unit of units) {
    lines.push('- unit_id: ' + unit.unit_id, '  path: ' + unit.path, '  status: pending');
  }
  fs.writeFileSync(abs, lines.join('\n') + '\n');
  return abs;
}

function writeUnitFiles(dirAbs: string, units: Array<{ path: string }>): void {
  for (const unit of units) {
    const target = path.join(dirAbs, unit.path);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, 'unit file\n');
  }
}

function runSync(manifestAbs: string) {
  return spawnSync('bun', [BATCH_LANE, 'sync', manifestAbs], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
}

// sync sources status from the evaluator store, not file presence: seed one
// recorded complete attempt for unitId naming the on-disk artifact.
function seedComplete(manifestAbs: string, manifestDirAbs: string, unitId: string, artifactAbs: string): void {
  const safe = unitId.replace(/[^a-zA-Z0-9-_]/g, '-');
  const handoffFile = path.join(manifestDirAbs, 'seed-' + safe + '.json');
  const logDirAbs = path.join(TEST_SPEC_ROOT, 'testing', 'logs', 'write-batch');
  fs.mkdirSync(logDirAbs, { recursive: true });
  const logRef = specRef(path.join(logDirAbs, '2026-10-21-seed-' + safe + '.md'));
  fs.writeFileSync(handoffFile, JSON.stringify({
    '$schema': 'handoff-v1',
    id: 'seed-' + safe,
    mode: 'blueprint',
    skill: 'write-batch',
    inputs: { manifest_path: manifestAbs },
    outputs: { log_path: logRef },
    work: { batchId: 'b1', items: [{ unit_id: unitId, path: artifactAbs }] },
  }, null, 2) + '\n');
  const logFile = path.join(TEST_SPEC_ROOT, logRef.slice('/.spec/'.length));
  fs.writeFileSync(logFile, [
    '---',
    'skill: write-batch',
    'result: DONE',
    'coverage: complete',
    'units:',
    '  - unit_id: ' + unitId,
    '    result: done',
    '    outputs: [' + JSON.stringify(artifactAbs) + ']',
    '    findings: []',
    '---',
    '',
    '# seed log',
    '',
  ].join('\n'));
  evaluateAttempt(handoffFile, logFile);
}

function writeRepairs(dirAbs: string, gateHandoffId: string, repairs: unknown[]): void {
  fs.mkdirSync(dirAbs, { recursive: true });
  fs.writeFileSync(path.join(dirAbs, 'repairs.json'), JSON.stringify({
    blueprint: BP_CLOSE,
    output_dir: '',
    units_per_batch: 8,
    gate_handoff_id: gateHandoffId,
    repairs
  }, null, 2));
}

// Spawns ~8 bun subprocesses; the default 5s timeout is flaky under load.
test('content-writing closes through the parallelizable branch with the manifest', { timeout: 30000 }, () => {
  resetAll();
  blueprintState(BP_CLOSE, 'content-writing', 0);
  const units = [
    { unit_id: 'site-1/drains-101', path: 'pages/drains-101.md' },
    { unit_id: 'site-1/clog-diary', path: 'pages/clog-diary.md' }
  ];
  const manifestAbs = writeContentManifest('content-manifest.yaml', units);
  const manifestText = fs.readFileSync(manifestAbs, 'utf8');
  expect(manifestText).toMatch(/^- unit_id: site-1\/drains-101$/m);

  // The manifest is genuinely sync-shaped: real sync flips pending to complete.
  const before = runSync(manifestAbs);
  expect(before.status).toBe(0);
  expect(before.stdout).toContain('pending');
  writeUnitFiles(path.dirname(manifestAbs), units);
  for (const unit of units) {
    seedComplete(manifestAbs, path.dirname(manifestAbs), unit.unit_id, path.join(path.dirname(manifestAbs), unit.path));
  }
  const after = runSync(manifestAbs);
  expect(after.status).toBe(0);
  expect(after.stdout).toContain('2 complete');

  const manifestRef = specRef(manifestAbs);
  completeDispatch('test-cb-batch', 'content-writing', BP_CLOSE, {
    manifestPath: manifestRef,
    units: units.map((u) => u.unit_id)
  });
  const close = advance(['--from', 'content-writing', '--manifest', manifestRef]);
  expect(close.status, close.stderr + close.stdout).toBe(0);
  expect(close.stdout).toContain('content-writing -> content-verify');
  expect(readState().phase).toBe('content-verify');
});

test('content-verify closes through the repairs_with branch with the gate handoff', { timeout: 30000 }, () => {
  resetAll();
  blueprintState(BP_CLOSE, 'content-verify', 1);
  const gateDir = path.join(TEST_SPEC_ROOT, 'testing/gates/verify-1');
  fs.mkdirSync(gateDir, { recursive: true });
  const gate = completeDispatch('test-cb-content', 'content-verify', BP_CLOSE, {
    reportDir: '/.spec/testing/gates/verify-1'
  });
  const gateId = (gate.handoff as { id: string }).id;
  writeRepairs(gateDir, gateId, []);
  const close = advance(['--from', 'content-verify', '--gate-handoff', specRef(gate.abs)]);
  expect(close.status, close.stderr + close.stdout).toBe(0);
  expect(close.stdout).toContain('content-verify -> done');
  expect(readState().phase).toBe('done');
});

test('prep closes from completion, not via the CLI', { timeout: 30000 }, () => {
  resetAll();
  blueprintState(BP_PLAIN, 'content-prep', 0);
  const refused = advance(['--from', 'content-prep']);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('refused:');
  expect(refused.stderr).toContain('completion');
  completeDispatch('test-cb-content', 'content-prep', BP_PLAIN);
  expect(readState().phase).toBe('content-finalize');
});

test('finalize closes from completion, not via the CLI', { timeout: 30000 }, () => {
  resetAll();
  blueprintState(BP_PLAIN, 'content-finalize', 1);
  const refused = advance(['--from', 'content-finalize']);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('refused:');
  expect(refused.stderr).toContain('completion');
});

// copy-decision-replay criterion 4: a halted content-verify dispatch stays
// on the record as failed; a newly admitted decision-bearing dispatch for
// the same skill and phase supersedes it, so the gate close succeeds with
// the failed attempt preserved — while an unrelated failed record in the
// same phase still refuses.
test('content-verify gate: a halted dispatch superseded by a decision-bearing completion still closes; an unrelated failure refuses', { timeout: 30000 }, () => {
  // Arm A: halt, then a newly admitted content-verify dispatch carrying the
  // decisions, then its completion, then advance-phase succeeds with the
  // halted attempt preserved as failed.
  {
    resetAll();
    blueprintState(BP_CLOSE, 'content-verify', 1);
    seedHaltedDispatch('test-cb-content', 'content-verify', BP_CLOSE,
      'VERIFY_COPY_BOUND: round bound 2 reached: f0 same opening framing');
    const attempts = (hookState().attempt_records ?? {}) as Record<string, { failure_evidence?: string }>;
    expect(Object.values(attempts).some((a) => a.failure_evidence?.includes('VERIFY_COPY_BOUND'))).toBe(true);

    // The decision rerun is a fresh dispatch admitted through the real
    // hooks carrying the operator decisions file in its inputs; its clean
    // completion supersedes the halted record. With no report_dir the gate
    // reads repairs from dirname(log_path)/<handoff id>.
    const decisionsRef = '/.spec/testing/decisions/copy-decisions.json';
    const decisionsAbs = path.join(TEST_SPEC_ROOT, 'testing/decisions');
    fs.mkdirSync(decisionsAbs, { recursive: true });
    fs.writeFileSync(path.join(decisionsAbs, 'copy-decisions.json'), JSON.stringify({
      decisions: [{ reference: 'f0', choice: 'accept', reason: 'accept the shared framing' }]
    }));
    const gate = completeDispatch('test-cb-content', 'content-verify', BP_CLOSE, {
      decisionsPath: decisionsRef
    });
    const gateId = (gate.handoff as { id: string }).id;
    writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/logs/test-cb-content', gateId), gateId, []);

    // The completing dispatch is decision-bearing: its record points at
    // the handoff whose inputs name the decisions file.
    const live = (hookState().skill_dispatches ?? {}) as Record<string, {
      handoff_path: string | null;
      completed_at?: number;
      failure_evidence?: string;
    }>;
    const preserved = (hookState().attempt_records ?? {}) as Record<string, {
      handoff_path: string | null;
      completed_at?: number;
      failure_evidence?: string;
    }>;
    const completed = [...Object.values(live), ...Object.values(preserved)]
      .find((a) => a.completed_at !== undefined && a.failure_evidence === undefined);
    expect(completed === undefined ? 'missing' : 'found').toBe('found');
    const completedInputs = (JSON.parse(fs.readFileSync(
      path.join(TEST_SPEC_ROOT, completed!.handoff_path!.slice('/.spec/'.length)), 'utf8')
    ).inputs ?? {}) as Record<string, unknown>;
    expect(completedInputs.decisions_path).toBe(decisionsRef);

    const close = advance(['--from', 'content-verify', '--gate-handoff', specRef(gate.abs)]);
    expect(close.status, close.stderr + close.stdout).toBe(0);
    expect(close.stdout).toContain('content-verify -> done');
    expect(readState().phase).toBe('done');

    // After completion and advancement the halted attempt stays preserved
    // as failed with its evidence.
    const after = (hookState().attempt_records ?? {}) as Record<string, {
      completed_at?: number;
      failure_evidence?: string;
    }>;
    const halted = Object.values(after).find((a) => a.failure_evidence?.includes('VERIFY_COPY_BOUND'));
    expect(halted === undefined ? 'missing' : 'preserved').toBe('preserved');
    expect(halted!.completed_at === undefined ? 'unfinished' : 'completed').toBe('completed');
  }
  // Arm B: an unrelated failed record in the same phase still refuses the
  // close even when the halted same-skill record is superseded.
  {
    resetAll();
    blueprintState(BP_CLOSE, 'content-verify', 1);
    seedHaltedDispatch('test-cb-content', 'content-verify', BP_CLOSE,
      'VERIFY_COPY_BOUND: round bound 2 reached: f0 same opening framing');
    seedHaltedDispatch('test-cb-batch', 'content-verify', BP_CLOSE,
      'VERIFY_COPY_BOUND: round bound 2 reached: f1 unrelated halt');
    const gate = completeDispatch('test-cb-content', 'content-verify', BP_CLOSE);
    const gateId = (gate.handoff as { id: string }).id;
    writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/logs/test-cb-content', gateId), gateId, []);

    const refused = advance(['--from', 'content-verify', '--gate-handoff', specRef(gate.abs)]);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('failure_evidence');
    expect(refused.stderr).toContain('neither superseded nor accepted');
    expect(readState().phase).toBe('content-verify');
  }
});
