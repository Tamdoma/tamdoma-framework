import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml, dump as dumpYaml } from 'js-yaml';
import { forkPromptEntry } from './harness/paged-prompt';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'phase-advance-replays-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { readHookState } = require('../infrastructure/hook-state');
const { resetWorkspaceCache } = require('../infrastructure/paths');
const { extractFrontmatter } = require('../infrastructure/frontmatter-utils');
const { parseWorkspaceStateSnapshot } = require('../infrastructure/phase-actor');
const { readBlueprint } = require('../infrastructure/blueprint-resolution');
const { readExtensionRegistry } = require('../infrastructure/extension-registry');
// handoff-resolver is required lazily inside the bind test: its module
// scope reads .claude/schemas from cwd, which only exists after beforeAll.

const SKILL_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const POST_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const STOP_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstop-skill.ts');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const INDEX_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/index.ts');
const RECONCILE = path.join(SOURCE_ROOT, '.claude/hooks/scripts/effort-evidence-reconcile.ts');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const ACCEPT_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/record-residue-acceptance.ts');
const ENTER_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/enter-blueprint.ts');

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

  // Schemas and the global workspace package manifest: enforcement rules load
  // these from the spawned hooks' repo root.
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
  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global');
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  resetWorkspaceCache();

  skillMd('test-pa-worker', 'model: claude-opus-5-5\neffort: medium\n');
  skillMd('test-pa-pinned', 'model: sonnet\neffort: high\n');
  skillMd('test-pa-bound', [
    'inputs:',
    '  required:',
    '    - key: network_id',
    '      type: string',
    ''
  ].join('\n'));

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

  writeBlueprint('test-adv-cohort.md', [
    'blueprint: test-adv-cohort',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: h1',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '    parallel-with: h2',
    '  - name: h2',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '    parallel-with: h1',
    '  - name: after',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-cohort2.md', [
    'blueprint: test-adv-cohort2',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: c1',
    '    skill: test-pa-worker',
    '    parallel-with: c2',
    '  - name: c2',
    '    skill: test-pa-worker',
    '    parallel-with: c1',
    '  - name: after',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-cohort3.md', [
    'blueprint: test-adv-cohort3',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: m1',
    '    skill: test-pa-worker',
    '    parallel-with: m2',
    '  - name: m2',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '    parallel-with: m1',
    '  - name: after',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-dual.md', [
    'blueprint: test-adv-dual',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: d1',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '    repairs_with: test-pa-worker',
    '  - name: d2',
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

  writeBlueprint('test-adv-plain.md', [
    'blueprint: test-adv-plain',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: p1',
    '    skill: test-pa-worker',
    '  - name: p2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-bind.md', [
    'blueprint: test-adv-bind',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'bindings: [network_id]',
    'entry_phases: [b1, b2]',
    'phases:',
    '  - name: b1',
    '    skill: test-pa-bound',
    '  - name: b2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  // Offer-walk fixtures: one parallelizable phase closing to 'completed'.
  writeBlueprint('test-adv-offer.md', [
    'blueprint: test-adv-offer',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'bindings: [offer_slug]',
    'project_binding: offer_slug',
    'phases:',
    '  - name: u1',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-offer-ext.md', [
    'blueprint: test-adv-offer-ext',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'bindings: [offer_slug]',
    'project_binding: offer_slug',
    'extension_points:',
    '  - after_phase: u1',
    '    extension_ids: [fixture-extension-proof]',
    'phases:',
    '  - name: u1',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    ''
  ].join('\n'));

  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'extensions', 'fixture-extension-proof'),
    path.join(TEMP_ROOT, '.claude', 'extensions', 'fixture-extension-proof'),
    { recursive: true }
  );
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
  skillOverride?: string;
  dir?: string;
  // Per-unit log facts for the close: when present the log proves these
  // unit outcomes through the real evaluator (Taken Q1-1a: each unit needs
  // its own complete outcome; file presence alone proves nothing).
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
// prove their outcomes through the real evaluator. Defaults to done for
// every unit the handoff carries.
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

function writeRepairs(dirAbs: string, gateHandoffId: string, repairs: unknown[], blueprint = 'test-adv-par'): void {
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


// ============================================================================
// Progression replays (R1-R4, restart trio)
// ============================================================================

test('r1: stale completion after the slot moved on is refused', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a2', 1);

  // A dispatch record left open by a prior visit to a1: the handoff file is
  // intact, the record was never claimed, and the slot has since moved to a2.
  const stale = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(stale.abs, stale.handoff);
  writeLogFor(stale.handoff);
  const agentId = nextId('agent');
  setHookField((s) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[dispatchKey(stale.abs)] = {
      session_id: SESSION,
      skill: 'test-pa-worker',
      handoff_path: handoffArg(stale.abs),
      log_path: stale.handoff.outputs.log_path,
      window_key: dispatchKey(stale.abs),
      agent_id: agentId,
      opened_at: Date.now() - 60000
    };
  });

  const late = stopAgent(agentId);
  expect(late.status).toBe(0);
  const st = readState();
  expect(st.phase).toBe('a2');
  expect(st.currentPhaseIndex).toBe(1);
  const rec = dispatches()[dispatchKey(stale.abs)];
  expect(rec).toBeDefined();
  expect(rec.completed_at).toBeDefined();
});

test('restart-1: reopened phase_entered_at refuses the old opened_at', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);

  const h = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(h.abs, h.handoff);
  const toolUseId = nextId('tu');
  const agentId = nextId('agent');
  admit('test-pa-worker', h.abs, toolUseId);
  writeLogFor(h.handoff);
  forkedReceipt(agentId, 'test-pa-worker', h.abs, toolUseId);

  const opened = dispatches()[dispatchKey(h.abs)].opened_at;
  // Simulated restart: the phase was re-entered after the dispatch opened.
  setStateField('phase_entered_at', String(opened + 1000));

  const stop = stopAgent(agentId);
  expect(stop.status).toBe(0);
  const st = readState();
  expect(st.phase).toBe('a1');
  expect(st.currentPhaseIndex).toBe(0);
});

test('restart-2: missing phase_entered_at stops progression and refuses advance', () => {
  resetAll();
  writeState(
    'mode: blueprint\n' +
    'blueprint: test-adv-basic\n' +
    'phase: a1\n' +
    'current_phase_index: 0\n'
  );

  const { abs, handoff } = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(abs, handoff);
  const toolUseId = nextId('tu');
  const agentId = nextId('agent');
  admit('test-pa-worker', abs, toolUseId);
  writeLogFor(handoff);
  forkedReceipt(agentId, 'test-pa-worker', abs, toolUseId);
  const stop = stopAgent(agentId);
  expect(stop.status).toBe(0);
  expect(readState().currentPhaseIndex).toBe(0);

  const close = advance(['--from', 'a1']);
  expect(close.status).toBe(1);
  expect(close.stderr).toContain('refused:');
  expect(close.stderr).toContain('phase_entered_at');
});

test('restart-3: opened_at equal to phase_entered_at is refused', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);

  const h = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(h.abs, h.handoff);
  const toolUseId = nextId('tu');
  const agentId = nextId('agent');
  admit('test-pa-worker', h.abs, toolUseId);
  writeLogFor(h.handoff);
  forkedReceipt(agentId, 'test-pa-worker', h.abs, toolUseId);

  const opened = dispatches()[dispatchKey(h.abs)].opened_at;
  setStateField('phase_entered_at', String(opened));

  const stop = stopAgent(agentId);
  expect(stop.status).toBe(0);
  const st = readState();
  expect(st.currentPhaseIndex).toBe(0);
  expect(st.phase).toBe('a1');
});

test('r2: partial coverage blocks, failed record requires superseding dispatch', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);

  // Taken Q1-1a: close reads per-unit proof from the shared evaluator, not
  // the dispatch run history; the killed-run variant of this arc now lives
  // in phase-close-obligations.test.ts AC2 (killed records additionally
  // need confirmed termination).
  // u1 dispatched and failed: residue log -> failure_evidence.
  const u1 = phaseHandoff('test-pa-worker', 'units', 'test-adv-par', { units: ['u1'] });
  writeHandoff(u1.abs, u1.handoff);
  const u1Tu = nextId('tu');
  const u1Agent = nextId('agent');
  admit('test-pa-worker', u1.abs, u1Tu);
  writeFactsLog(u1.handoff, [{ unit_id: 'u1', result: 'failed' }]);
  forkedReceipt(u1Agent, 'test-pa-worker', u1.abs, u1Tu);
  expect(stopAgent(u1Agent).status).toBe(0);

  const m = writeManifest('m-r2.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]);
  const manifestRef = specRef(m);
  // Repoint u1's handoff at the manifest so its failure needs superseding.
  (u1.handoff.inputs as any).manifest_path = manifestRef;
  writeHandoff(u1.abs, u1.handoff);

  // Close attempt while a second unit dispatch is still open.
  const u2 = phaseHandoff('test-pa-worker', 'units', 'test-adv-par', { manifestPath: manifestRef, units: ['u2'] });
  writeHandoff(u2.abs, u2.handoff);
  const u2Tu = nextId('tu');
  admit('test-pa-worker', u2.abs, u2Tu);

  const closeEarly = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(closeEarly.status).toBe(1);
  expect(closeEarly.stderr).toContain('refused:');
  // Taken Q1-1a: neither unit has a complete outcome, so coverage refuses
  // before the unfinished-record check is reached.
  expect(closeEarly.stderr).toContain('coverage incomplete');

  writeFactsLog(u2.handoff);
  const u2Agent = nextId('agent');
  forkedReceipt(u2Agent, 'test-pa-worker', u2.abs, u2Tu);
  expect(stopAgent(u2Agent).status).toBe(0);

  const closeFailed = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(closeFailed.status).toBe(1);
  expect(closeFailed.stderr).toContain('refused:');
  // Taken Q1-1a: the failed record no longer blocks by history; u1 blocks
  // as an unproven unit until the retry proves it.
  expect(closeFailed.stderr).toContain('coverage incomplete');
  expect(closeFailed.stderr).toContain('u1');

  // Superseding dispatch covering unit u1.
  const u1b = phaseHandoff('test-pa-worker', 'units', 'test-adv-par', { manifestPath: manifestRef, units: ['u1'] });
  writeHandoff(u1b.abs, u1b.handoff);
  const u1bTu = nextId('tu');
  const u1bAgent = nextId('agent');
  admit('test-pa-worker', u1b.abs, u1bTu);
  writeFactsLog(u1b.handoff);
  forkedReceipt(u1bAgent, 'test-pa-worker', u1b.abs, u1bTu);
  expect(stopAgent(u1bAgent).status).toBe(0);

  const close = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('units -> review');
  const st = readState();
  expect(st.phase).toBe('review');
  expect(st.currentPhaseIndex).toBe(1);
  // Departed phase records are deleted.
  const keys = Object.keys(dispatches()).filter((key) => key.includes('-units.json'));
  expect(keys.length).toBe(0);
});

test('r3: failed gate record refuses close; superseding gate with clean repairs.json closes', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const unitsManifest = writeManifest('m-r3.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // Taken Q1-1a: the units close needs u1's own complete outcome.
  completeDispatch('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(unitsManifest), units: ['u1'], facts: [{ unit_id: 'u1', result: 'done' }] });
  expect(advance(['--from', 'units', '--manifest', specRef(unitsManifest)]).status).toBe(0);
  expect(readState().phase).toBe('review');

  // First gate dispatch fails (HALT in terminal evidence).
  const g1 = phaseHandoff('test-pa-worker', 'review', 'test-adv-par', { reportDir: '/.spec/testing/gates/g1' });
  writeHandoff(g1.abs, g1.handoff);
  const g1Tu = nextId('tu');
  const g1Agent = nextId('agent');
  admit('test-pa-worker', g1.abs, g1Tu);
  writeLogFor(g1.handoff);
  forkedReceipt(g1Agent, 'test-pa-worker', g1.abs, g1Tu);
  expect(stopAgent(g1Agent, { last_assistant_message: 'HALT: gate crashed' }).status).toBe(0);

  const failRecord = Object.values(dispatches()).find((r: any) => r.handoff_path.endsWith(path.basename(g1.abs))) as any;
  expect(failRecord).toBeDefined();
  expect(failRecord.failure_evidence).toBeDefined();

  const stale = advance(['--from', 'review', '--gate-handoff', specRef(g1.abs)]);
  expect(stale.status).toBe(1);
  expect(stale.stderr).toContain('refused:');

  // Re-dispatch the gate; a late stop from the old agent is inert.
  const g2 = phaseHandoff('test-pa-worker', 'review', 'test-adv-par', { reportDir: '/.spec/testing/gates/g2' });
  writeHandoff(g2.abs, g2.handoff);
  const g2Tu = nextId('tu');
  const g2Agent = nextId('agent');
  admit('test-pa-worker', g2.abs, g2Tu);
  writeLogFor(g2.handoff);
  forkedReceipt(g2Agent, 'test-pa-worker', g2.abs, g2Tu);
  expect(stopAgent(g1Agent).status).toBe(0); // late old stop
  // The worker produces its declared report dir before returning DONE; a
  // completion-time failure would otherwise persist as a triage record.
  fs.mkdirSync(path.join(TEST_SPEC_ROOT, 'testing/gates/g2'), { recursive: true });
  expect(stopAgent(g2Agent).status).toBe(0);

  // Stale repairs.json bound to g1 does not satisfy the g2 close.
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/g2'), g1.handoff.id, []);
  const staleRepairs = advance(['--from', 'review', '--gate-handoff', specRef(g2.abs)]);
  expect(staleRepairs.status).toBe(1);
  expect(staleRepairs.stderr).toContain('refused:');
  expect(staleRepairs.stderr).toContain('repairs.json');

  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/g2'), g2.handoff.id, []);
  const close = advance(['--from', 'review', '--gate-handoff', specRef(g2.abs)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('review -> done');
  expect(readState().currentPhaseIndex).toBe(2);
});

test('r5: log-only gate runs bind <log_dir>/<id>; a bare log-dir receipt does not close', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);

  // Two log-only gate handoffs for the same phase share one logs dir.
  const g1 = completeDispatch('test-pa-worker', 'review', 'test-adv-par');
  const g2 = completeDispatch('test-pa-worker', 'review', 'test-adv-par');
  const logsDir = path.dirname(specRel(g1.handoff.outputs.log_path));
  expect(path.dirname(specRel(g2.handoff.outputs.log_path))).toBe(logsDir);

  // Stale repairs.json at the bare logs dir is no longer a candidate; the
  // bound receipt at <log_dir>/<g2.id> closes.
  writeRepairs(logsDir, g1.handoff.id, []);
  writeRepairs(path.join(logsDir, g2.handoff.id), g2.handoff.id, []);
  const close = advance(['--from', 'review', '--gate-handoff', specRef(g2.abs)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('review -> done');
  expect(readState().currentPhaseIndex).toBe(2);
});

test('r6: bare log-dir receipt alone and a foreign-id subdir both refuse', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const g = completeDispatch('test-pa-worker', 'review', 'test-adv-par');
  const logsDir = path.dirname(specRel(g.handoff.outputs.log_path));

  // Bound to g.id but sitting at the bare logs dir: the stale hole.
  writeRepairs(logsDir, g.handoff.id, []);
  const bare = advance(['--from', 'review', '--gate-handoff', specRef(g.abs)]);
  expect(bare.status).toBe(1);
  expect(bare.stderr).toContain('refused:');
  expect(bare.stderr).toContain('repairs.json');

  // A repairs.json under <log_dir>/<other-id> for a different handoff does
  // not satisfy g's close either.
  writeRepairs(path.join(logsDir, 'h-not-g'), 'h-not-g', []);
  const foreign = advance(['--from', 'review', '--gate-handoff', specRef(g.abs)]);
  expect(foreign.status).toBe(1);
  expect(foreign.stderr).toContain('refused:');
  expect(foreign.stderr).toContain('repairs.json');
});

test('r4: one record finishes while another is still open; close requires named manifest', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);

  const a = phaseHandoff('test-pa-worker', 'units', 'test-adv-par', { units: ['u1'] });
  writeHandoff(a.abs, a.handoff);
  const aTu = nextId('tu');
  admit('test-pa-worker', a.abs, aTu);

  const b = phaseHandoff('test-pa-worker', 'units', 'test-adv-par', { units: ['u2'] });
  writeHandoff(b.abs, b.handoff);
  const bTu = nextId('tu');
  admit('test-pa-worker', b.abs, bTu);

  // a finishes while b still open: parallel phase, no advance.
  writeLogFor(a.handoff);
  const aAgent = nextId('agent');
  forkedReceipt(aAgent, 'test-pa-worker', a.abs, aTu);
  expect(stopAgent(aAgent).status).toBe(0);
  const st1 = readState();
  expect(st1.phase).toBe('units');
  expect(st1.currentPhaseIndex).toBe(0);

  writeLogFor(b.handoff);
  const bAgent = nextId('agent');
  forkedReceipt(bAgent, 'test-pa-worker', b.abs, bTu);
  expect(stopAgent(bAgent).status).toBe(0);
  const st2 = readState();
  expect(st2.phase).toBe('units');

  const m = writeManifest('m-r4.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]);
  // Neither record names this manifest.
  const close = advance(['--from', 'units', '--manifest', specRef(m)]);
  expect(close.status).toBe(1);
  expect(close.stderr).toContain('refused:');
  expect(close.stderr).toContain('manifest_path');
});


// ============================================================================
// Close refusals (11 branches on advance-phase.ts)
// ============================================================================

test('refusal: --from a non-current phase', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const r = advance(['--from', 'a3']);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('not current');
  expect(r.stderr).toContain('a1');
});

test('refusal: missing phase_entered_at names the state file and repair path', () => {
  resetAll();
  writeState(
    'mode: blueprint\n' +
    'blueprint: test-adv-basic\n' +
    'phase: a1\n' +
    'current_phase_index: 0\n'
  );
  const r = advance(['--from', 'a1']);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('phase_entered_at');
});

test('refusal: checkpoint phase cannot close via advance-phase', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a3', 2);
  const r = advance(['--from', 'a3']);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('checkpoint');
});

test('refusal: plain phase advances on completion, not via CLI', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const r = advance(['--from', 'a1']);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('completion');
});

test('refusal: repairs_with phase missing --gate-handoff', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const r = advance(['--from', 'review']);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('--gate-handoff');
});

test('refusal: parallelizable phase missing --manifest', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const r = advance(['--from', 'units']);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('--manifest');
});

test('refusal: pending_halt signal blocks close', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-ph.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  completeDispatch('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  setHookField((s) => {
    s.pending_halt = { skill: 'test-pa-worker', reason: 'test halt', at: Date.now() };
  });
  const r = advance(['--from', 'units', '--manifest', specRef(m)]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('pending_halt');
});

test('refusal: manifest coverage incomplete names the missing unit', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-cov.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2-missing.txt' }
  ]);
  // u2's file is absent and u2 never completes; u1 proves done so the
  // refusal names exactly the unproven unit (Taken Q1-1a: disposition,
  // not file presence, is coverage).
  fs.rmSync(path.join(TEST_SPEC_ROOT, 'testing/manifests/u2-missing.txt'), { force: true });
  completeDispatch('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1', 'u2'], facts: [{ unit_id: 'u1', result: 'done' }, { unit_id: 'u2', result: 'not_run' }] });
  const r = advance(['--from', 'units', '--manifest', specRef(m)]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('coverage incomplete');
  expect(r.stderr).toContain('u2');
});

test('refusal: gate close without bound repairs.json', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  completeDispatch('test-pa-worker', 'review', 'test-adv-par', { reportDir: '/.spec/testing/gates/nr' });
  const rec = Object.values(dispatches())[0] as any;
  const r = advance(['--from', 'review', '--gate-handoff', rec.handoff_path]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('repairs.json');
});

test('refusal: gate close with non-empty repairs list', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const g = phaseHandoff('test-pa-worker', 'review', 'test-adv-par', { reportDir: '/.spec/testing/gates/nr2' });
  writeHandoff(g.abs, g.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit('test-pa-worker', g.abs, tu);
  writeLogFor(g.handoff);
  forkedReceipt(agent, 'test-pa-worker', g.abs, tu);
  expect(stopAgent(agent).status).toBe(0);
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/nr2'), g.handoff.id, [
    { unit_id: 'u1', path: 'u1.txt', kind: 'fix', items: [] }
  ]);
  const r = advance(['--from', 'review', '--gate-handoff', specRef(g.abs)]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('repair');
});

test('refusal: dual-flag phase needs both --manifest and --gate-handoff', () => {
  resetAll();
  blueprintState('test-adv-dual', 'd1', 0);

  const gateOnly = advance(['--from', 'd1', '--gate-handoff', '/.spec/testing/gates/dual/g.json']);
  expect(gateOnly.status).toBe(1);
  expect(gateOnly.stderr).toContain('refused:');
  expect(gateOnly.stderr).toContain('--manifest');

  const m = writeManifest('m-dual.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestOnly = advance(['--from', 'd1', '--manifest', specRef(m)]);
  expect(manifestOnly.status).toBe(1);
  expect(manifestOnly.stderr).toContain('refused:');
  expect(manifestOnly.stderr).toContain('--gate-handoff');
});

test('refusal: dual-flag close needs coverage plus an accepted envelope', () => {
  resetAll();
  blueprintState('test-adv-dual', 'd1', 0);

  // Full coverage and no accepted envelope: the close names the missing
  // repairs.json bound to the latest gate handoff.
  const m = writeManifest('m-dual-cov.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // Taken Q1-1a: u1 proves done so the first close reaches the gate rule.
  completeDispatch('test-pa-worker', 'd1', 'test-adv-dual', { manifestPath: specRef(m), units: ['u1'], facts: [{ unit_id: 'u1', result: 'done' }] });
  const g = phaseHandoff('test-pa-worker', 'd1', 'test-adv-dual', { manifestPath: specRef(m), reportDir: '/.spec/testing/gates/dual1' });
  writeHandoff(g.abs, g.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit('test-pa-worker', g.abs, tu);
  writeLogFor(g.handoff);
  forkedReceipt(agent, 'test-pa-worker', g.abs, tu);
  expect(stopAgent(agent).status).toBe(0);

  const noEnvelope = advance(['--from', 'd1', '--manifest', specRef(m), '--gate-handoff', specRef(g.abs)]);
  expect(noEnvelope.status).toBe(1);
  expect(noEnvelope.stderr).toContain('refused:');
  expect(noEnvelope.stderr).toContain('repairs.json');

  // Accepted envelope and incomplete coverage: u2 has no complete outcome
  // (Taken Q1-1a: the rewritten manifest is a new request, so u2 is
  // missing regardless of its absent file).
  const g2 = phaseHandoff('test-pa-worker', 'd1', 'test-adv-dual', { manifestPath: specRef(m), reportDir: '/.spec/testing/gates/dual2' });
  writeHandoff(g2.abs, g2.handoff);
  const tu2 = nextId('tu');
  const agent2 = nextId('agent');
  admit('test-pa-worker', g2.abs, tu2);
  writeLogFor(g2.handoff);
  forkedReceipt(agent2, 'test-pa-worker', g2.abs, tu2);
  expect(stopAgent(agent2).status).toBe(0);
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/dual2'), g2.handoff.id, [], 'test-adv-dual');

  writeManifest('m-dual-cov.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2-absent.txt' }
  ], false);
  const shortCoverage = advance(['--from', 'd1', '--manifest', specRef(m), '--gate-handoff', specRef(g2.abs)]);
  expect(shortCoverage.status).toBe(1);
  expect(shortCoverage.stderr).toContain('refused:');
  expect(shortCoverage.stderr).toContain('coverage incomplete');
  expect(shortCoverage.stderr).toContain('u2');
});

test('refusal: pending_verification_gate for the phase blocks the close', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-pvg.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  completeDispatch('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  setHookField((s) => {
    s.pending_verification_gate = {
      skill: 'test-pa-worker',
      gateId: 'must-say-ok',
      script: 'evidence',
      phase: 'units',
      output: 'Evidence file not found',
      set_at: Date.now()
    };
  });
  const r = advance(['--from', 'units', '--manifest', specRef(m)]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('pending_verification_gate');
});

test('refusal: single-dispatch phase advances on the first completion only', () => {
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

test('close: TTL-old completed generation plus superseding repair still closes', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-ttl.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // Taken Q1-1a: the close reads the outcome store, which has no TTL.
  completeDispatch('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'], facts: [{ unit_id: 'u1', result: 'done' }] });

  // A repair record: inputs.manifest_path parses as a repairs envelope, so it
  // adds no generation inventory.
  const repairsDir = path.join(TEST_SPEC_ROOT, 'testing/repairs-ttl');
  writeRepairs(repairsDir, 'gate-ttl', [
    { unit_id: 'u1', path: 'u1.txt', kind: 'fix', items: [] }
  ]);
  const rep = phaseHandoff('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: specRef(path.join(repairsDir, 'repairs.json')),
    units: ['u1']
  });
  writeHandoff(rep.abs, rep.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit('test-pa-worker', rep.abs, tu);
  writeFactsLog(rep.handoff);
  forkedReceipt(agent, 'test-pa-worker', rep.abs, tu);
  expect(stopAgent(agent).status).toBe(0);

  // Age both records and phase entry past the dispatch TTL.
  const old = Date.now() - 90 * 24 * 60 * 60 * 1000;
  setHookField((s) => {
    for (const key of Object.keys(s.skill_dispatches ?? {})) {
      s.skill_dispatches[key].opened_at = old; // eslint-disable-line
      s.skill_dispatches[key].completed_at = old; // eslint-disable-line
    }
    setStateField('phase_entered_at', String(old - 1000));
  });

  const close = advance(['--from', 'units', '--manifest', specRef(m)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('units -> review');
  const st = readState();
  expect(st.phase).toBe('review');
  expect(st.currentPhaseIndex).toBe(1);
});

test('refusal: --gate-handoff is not the latest-opened record', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const g1 = phaseHandoff('test-pa-worker', 'review', 'test-adv-par');
  writeHandoff(g1.abs, g1.handoff);
  const tu1 = nextId('tu');
  const a1id = nextId('agent');
  admit('test-pa-worker', g1.abs, tu1);
  writeLogFor(g1.handoff);
  forkedReceipt(a1id, 'test-pa-worker', g1.abs, tu1);
  expect(stopAgent(a1id).status).toBe(0);

  const g2 = phaseHandoff('test-pa-worker', 'review', 'test-adv-par');
  writeHandoff(g2.abs, g2.handoff);
  const tu2 = nextId('tu');
  const a2id = nextId('agent');
  admit('test-pa-worker', g2.abs, tu2);
  writeLogFor(g2.handoff);
  forkedReceipt(a2id, 'test-pa-worker', g2.abs, tu2);
  expect(stopAgent(a2id).status).toBe(0);

  const r = advance(['--from', 'review', '--gate-handoff', specRef(g1.abs)]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('latest');
});

// ============================================================================
// Registry trio (admission integrity)
// ============================================================================

test('registry: overlapping blueprint dispatch on the same window key is refused', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const h = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(h.abs, h.handoff);
  const tu1 = nextId('tu');
  admit('test-pa-worker', h.abs, tu1);

  const r = pretool('test-pa-worker', h.abs, nextId('tu'));
  expect(r.status).not.toBe(0);
  const rec = dispatches()[dispatchKey(h.abs)];
  expect(rec).toBeDefined();
  expect(rec.completed_at).toBeUndefined();
});

test('registry: expired unfinished record still blocks the close', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-exp.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const h = phaseHandoff('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  writeHandoff(h.abs, h.handoff);
  admit('test-pa-worker', h.abs, nextId('tu'));

  // Age the record past the dispatch horizon; the current-phase exemption
  // keeps it, so the close still refuses on the unfinished record.
  setHookField((s) => {
    const key = dispatchKey(h.abs);
    const rec = s.skill_dispatches[key]; // eslint-disable-line
    rec.opened_at = Date.now() - 90 * 24 * 60 * 60 * 1000;
    setStateField('phase_entered_at', String(rec.opened_at - 1000));
  });
  // Taken Q1-1a: a second dispatch proves u1, so coverage passes and the
  // refusal isolates the unfinished record's live-writer lock.
  completeDispatch('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'], facts: [{ unit_id: 'u1', result: 'done' }] });

  const r = advance(['--from', 'units', '--manifest', specRef(m)]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('refused:');
  expect(r.stderr).toContain('unfinished dispatch records');
});

test('registry: deleted phase records mean the old close path refuses', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-del.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // Taken Q1-1a: u1 proves done so the first close passes.
  completeDispatch('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'], facts: [{ unit_id: 'u1', result: 'done' }] });
  expect(advance(['--from', 'units', '--manifest', specRef(m)]).status).toBe(0);
  expect(readState().phase).toBe('review');

  // Re-entering the blueprint clears its records; a stale close path has
  // nothing left to satisfy either rule.
  const re = enter(['test-adv-par']);
  expect(re.status).toBe(0);
  expect(Object.keys(dispatches()).length).toBe(0);
  const stale = advance(['--from', 'review', '--gate-handoff', specRef('/nonexistent.json' as any)]);
  expect(stale.status).toBe(1);
});


// ============================================================================
// Cohort pair
// ============================================================================

test('cohort: first member close records waiting, second member close advances', () => {
  resetAll();
  blueprintState('test-adv-cohort', 'h1', 0);

  const m = writeManifest('m-cohort.json', [{ unit_id: 'w1', path: 'w1.txt' }]);
  // Taken Q1-1a: each close needs w1's complete outcome from the evaluator.
  completeDispatch('test-pa-worker', 'h1', 'test-adv-cohort', { manifestPath: specRef(m), units: ['w1'], facts: [{ unit_id: 'w1', result: 'done' }] });
  completeDispatch('test-pa-worker', 'h2', 'test-adv-cohort', { manifestPath: specRef(m), units: ['w2'], facts: [{ unit_id: 'w2', result: 'done' }] });

  // Both members done; the hook marks the slot parallel (no advance).
  expect(readState().currentPhaseIndex).toBe(0);

  const close1 = advance(['--from', 'h1', '--manifest', specRef(m)]);
  expect(close1.status).toBe(0);
  expect(close1.stdout).toContain('cohort');
  expect(readState().currentPhaseIndex).toBe(0);
  const tracker = hookState().cohort_tracker;
  expect(tracker).toBeDefined();
  expect(tracker.completed).toEqual(['h1']);

  const close2 = advance(['--from', 'h2', '--manifest', specRef(m)]);
  expect(close2.status).toBe(0);
  expect(close2.stdout).toContain('h2 -> after');
  const st = readState();
  expect(st.phase).toBe('after');
  expect(st.currentPhaseIndex).toBe(2);
  expect(hookState().cohort_tracker).toBeUndefined();
});

test('cohort: hook completion of a non-parallelizable member leaves the tracker', () => {
  resetAll();
  blueprintState('test-adv-cohort2', 'c1', 0);

  completeDispatch('test-pa-worker', 'c1', 'test-adv-cohort2');
  const tracker = hookState().cohort_tracker;
  expect(tracker).toBeDefined();
  expect(tracker.completed).toEqual(['c1']);
  expect(readState().currentPhaseIndex).toBe(0);

  completeDispatch('test-pa-worker', 'c2', 'test-adv-cohort2');
  expect(hookState().cohort_tracker).toBeUndefined();
  const st = readState();
  expect(st.phase).toBe('after');
  expect(st.currentPhaseIndex).toBe(2);
});

test('cohort: mixed slot, ordinary hook completion first, CLI close advances once', () => {
  resetAll();
  blueprintState('test-adv-cohort3', 'm1', 0);

  // Ordinary member records waiting; the parallelizable member's hook
  // completion records nothing and advances nothing.
  completeDispatch('test-pa-worker', 'm1', 'test-adv-cohort3');
  const tracker = hookState().cohort_tracker;
  expect(tracker).toBeDefined();
  expect(tracker.completed).toEqual(['m1']);
  expect(readState().currentPhaseIndex).toBe(0);

  const m = writeManifest('m-mixed-a.json', [{ unit_id: 'w1', path: 'w1.txt' }]);
  // Taken Q1-1a: w1 proves done so the m2 close passes.
  completeDispatch('test-pa-worker', 'm2', 'test-adv-cohort3', { manifestPath: specRef(m), units: ['w1'], facts: [{ unit_id: 'w1', result: 'done' }] });
  expect(readState().currentPhaseIndex).toBe(0);
  expect(hookState().cohort_tracker.completed).toEqual(['m1']);

  const close = advance(['--from', 'm2', '--manifest', specRef(m)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('m2 -> after');
  const st = readState();
  expect(st.phase).toBe('after');
  expect(st.currentPhaseIndex).toBe(2);
  expect(hookState().cohort_tracker).toBeUndefined();

  const again = advance(['--from', 'm2', '--manifest', specRef(m)]);
  expect(again.status).toBe(0);
  expect(again.stdout).toContain('already left');
});

test('cohort: mixed slot, parallelizable hook completion first, CLI close advances once', () => {
  resetAll();
  blueprintState('test-adv-cohort3', 'm1', 0);

  const m = writeManifest('m-mixed-b.json', [{ unit_id: 'w1', path: 'w1.txt' }]);
  const m2h = phaseHandoff('test-pa-worker', 'm2', 'test-adv-cohort3', { manifestPath: specRef(m), units: ['w1'] });
  writeHandoff(m2h.abs, m2h.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit('test-pa-worker', m2h.abs, tu);
  writeFactsLog(m2h.handoff);
  forkedReceipt(agent, 'test-pa-worker', m2h.abs, tu);
  const stop = stopAgent(agent);
  expect(stop.status).toBe(0);
  expect(stop.stdout).toContain('advance-phase --from m2 --manifest');
  // The parallelizable member's hook completion writes no tracker.
  expect(hookState().cohort_tracker).toBeUndefined();
  expect(readState().currentPhaseIndex).toBe(0);

  completeDispatch('test-pa-worker', 'm1', 'test-adv-cohort3');
  const tracker = hookState().cohort_tracker;
  expect(tracker).toBeDefined();
  expect(tracker.completed).toEqual(['m1']);
  expect(readState().currentPhaseIndex).toBe(0);

  const close = advance(['--from', 'm2', '--manifest', specRef(m)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('m2 -> after');
  const st = readState();
  expect(st.phase).toBe('after');
  expect(st.currentPhaseIndex).toBe(2);
  expect(hookState().cohort_tracker).toBeUndefined();

  const again = advance(['--from', 'm2', '--manifest', specRef(m)]);
  expect(again.status).toBe(0);
  expect(again.stdout).toContain('already left');
});

// ============================================================================
// Gates trio
// ============================================================================

test('gate: checkpoint completion sets the gate; CLI close is refused; APPROVE advances', () => {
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
});

test('gate: two racing approvals advance once', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  completeDispatch('test-pa-worker', 'a1', 'test-adv-basic');
  completeDispatch('test-pa-worker', 'a2', 'test-adv-basic');
  completeDispatch('test-pa-worker', 'a3', 'test-adv-basic');
  expect(hookState().checkpoint_gate).toBeDefined();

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

test('gate: verification gate failure blocks progression and the recovery dispatch advances', () => {
  resetAll();
  // A skill with a blocking evidence gate.
  const gateDir = path.join(TEMP_ROOT, '.claude/skills/test-pa-gated');
  fs.mkdirSync(gateDir, { recursive: true });
  fs.writeFileSync(path.join(gateDir, 'SKILL.md'), [
    '---',
    'name: test-pa-gated',
    'description: replay fixture skill with evidence gate',
    'model: claude-opus-5-5',
    'effort: medium',
    'argument-kind: handoff',
    'output-type: log',
    '---',
    '# test-pa-gated',
    ''
  ].join('\n'));
  fs.writeFileSync(path.join(gateDir, 'verification-gates.json'), JSON.stringify({
    gates: [{
      id: 'must-say-ok',
      type: 'evidence',
      blocking: true,
      evidence: { mustContain: ['VERIFIED-OK'] }
    }]
  }));
  writeBlueprint('test-adv-gated.md', [
    'blueprint: test-adv-gated',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: g1',
    '    skill: test-pa-gated',
    '  - name: g2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
  blueprintState('test-adv-gated', 'g1', 0);

  // First dispatch: log lacks the token -> gate fails -> no advance.
  const h1 = phaseHandoff('test-pa-gated', 'g1', 'test-adv-gated');
  writeHandoff(h1.abs, h1.handoff);
  const tu1 = nextId('tu');
  const a1 = nextId('agent');
  admit('test-pa-gated', h1.abs, tu1);
  writeLogFor(h1.handoff);
  forkedReceipt(a1, 'test-pa-gated', h1.abs, tu1);
  expect(stopAgent(a1).status).toBe(0);
  expect(readState().currentPhaseIndex).toBe(0);
  expect(Object.keys(hookState().pending_verification_gates ?? {}).length).toBe(1);

  // Recovery dispatch: same phase and skill, log now carries the token.
  const h2 = phaseHandoff('test-pa-gated', 'g1', 'test-adv-gated');
  writeHandoff(h2.abs, h2.handoff);
  const tu2 = nextId('tu');
  const a2 = nextId('agent');
  admit('test-pa-gated', h2.abs, tu2);
  const logAbs = specRel((h2.handoff.outputs as any).log_path);
  fs.mkdirSync(path.dirname(logAbs), { recursive: true });
  fs.writeFileSync(logAbs, '---\nskill: test-pa-gated\nstatus: success\n---\n\n# log\nVERIFIED-OK\n\n## Summary\n\nworked\n\nCoverage: complete\n');
  forkedReceipt(a2, 'test-pa-gated', h2.abs, tu2);
  expect(stopAgent(a2).status).toBe(0);

  const st = readState();
  expect(st.phase).toBe('g2');
  expect(st.currentPhaseIndex).toBe(1);
});


// ============================================================================
// Forked receipt binding rejects (bind trio)
// ============================================================================

test('bind: receipt rejects leave the record untouched', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);

  // 1. Receipt for a handoff with no admitted record: rejected (missing).
  const stray = phaseHandoff('test-pa-worker', 'units', 'test-adv-par');
  writeHandoff(stray.abs, stray.handoff);
  const miss = forkedReceipt('agent-x', 'test-pa-worker', stray.abs, 'tu-x');
  expect(miss.status).toBe(0);
  expect(Object.keys(dispatches()).length).toBe(0);

  // 2. Identity mismatch: receipt naming a different tool_use_id.
  const h = phaseHandoff('test-pa-worker', 'units', 'test-adv-par', { units: ['u1'] });
  writeHandoff(h.abs, h.handoff);
  const tu = nextId('tu');
  admit('test-pa-worker', h.abs, tu);
  const opened = dispatches()[dispatchKey(h.abs)].opened_at;
  const mismatch = forkedReceipt('agent-y', 'test-pa-worker', h.abs, 'tu-wrong');
  expect(mismatch.status).toBe(0);
  let rec = dispatches()[dispatchKey(h.abs)];
  expect(rec.agent_id).toBeUndefined();
  expect(rec.opened_at).toBe(opened);

  // 3. Claimed: a parallelizable phase keeps its record after completion, so a
  // second receipt on the same window hits the claimed branch.
  const agent = nextId('agent');
  forkedReceipt(agent, 'test-pa-worker', h.abs, tu);
  writeLogFor(h.handoff);
  expect(stopAgent(agent).status).toBe(0);
  rec = dispatches()[dispatchKey(h.abs)];
  expect(rec.claimed_at).toBeDefined();
  expect(rec.completed_at).toBeDefined();

  const again = forkedReceipt(nextId('agent'), 'test-pa-worker', h.abs, tu);
  expect(again.status).toBe(0);
  const after = dispatches()[dispatchKey(h.abs)];
  expect(after.agent_id).toBe(rec.agent_id);
  expect(readState().phase).toBe('units'); // parallelizable: stays until CLI close
});

// ============================================================================
// Races
// ============================================================================

test('race: two concurrent closes; one advances, the other is already-left', async () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-race.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // Taken Q1-1a: u1 proves done so both closers race a passable close.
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

  const st = readState();
  expect(st.phase).toBe('review');
  expect(st.currentPhaseIndex).toBe(1);
});

test('race: close refused while a checkpoint gate is live, approval still advances once', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  completeDispatch('test-pa-worker', 'a1', 'test-adv-basic');
  completeDispatch('test-pa-worker', 'a2', 'test-adv-basic');
  completeDispatch('test-pa-worker', 'a3', 'test-adv-basic');
  expect(hookState().checkpoint_gate).toBeDefined();

  const cli = advance(['--from', 'a3']);
  expect(cli.status).toBe(1);
  expect(cli.stderr).toContain('refused:');

  approveCheckpoint();
  expect(readState().currentPhaseIndex).toBe(3);

  // A second close of the departed phase is an idempotent no-op.
  const again = advance(['--from', 'a3']);
  expect(again.status).toBe(0);
  expect(again.stdout).toContain('already left');
});

// ============================================================================
// Selection and edits (tuple guard + enter-blueprint state)
// ============================================================================

test('selection: enter-blueprint writes the managed tuple; edits to tuple fields are blocked', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');

  const r = enter(['test-adv-plain']);
  expect(r.status).toBe(0);
  const st = readState();
  expect(st.mode).toBe('blueprint');
  expect(st.blueprint).toBe('test-adv-plain');
  expect(st.phase).toBe('p1');
  expect(st.currentPhaseIndex).toBe(0);
  expect(st.phaseEnteredAt).not.toBeNull();
  expect(fs.readFileSync(statePath(), 'utf8')).toContain('_schema_version: "1.1.1"');
  expect(fs.readFileSync(statePath(), 'utf8')).toContain('_created_with: "tamdoma-framework/1.0.0"');

  // Direct Edit to a tuple field: blocked.
  const tupleEdit = runHook(INDEX_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    tool_name: 'Edit',
    tool_input: {
      file_path: statePath(),
      old_string: 'phase: p1',
      new_string: 'phase: p2'
    }
  });
  expect(tupleEdit.status).not.toBe(0);
  expect(readState().phase).toBe('p1');

  // Write of identical content is a no-op and is allowed.
  const sameWrite = runHook(INDEX_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    tool_name: 'Write',
    tool_input: {
      file_path: statePath(),
      content: fs.readFileSync(statePath(), 'utf8')
    }
  });
  expect(sameWrite.status).toBe(0);

  // Edit of a non-tuple field passes the tuple guard.
  const content = fs.readFileSync(statePath(), 'utf8');
  const withExtra = content.replace('# state', '# state\nnotes\n');
  const freeEdit = runHook(INDEX_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    tool_name: 'Edit',
    tool_input: {
      file_path: statePath(),
      old_string: '# state',
      new_string: '# state\nnotes'
    }
  });
  expect(freeEdit.status).toBe(0);
});

test('selection: blueprint_bindings edit is blocked, and write with changed tuple is blocked', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');
  expect(enter(['test-adv-bind', '--bind', 'network_id=A']).status).toBe(0);

  const bindEdit = runHook(INDEX_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    tool_name: 'Edit',
    tool_input: {
      file_path: statePath(),
      old_string: '"A"',
      new_string: '"ZZZ"'
    }
  });
  expect(bindEdit.status).not.toBe(0);
  expect(readState().blueprintBindings.network_id).toBe('A');

  const content = fs.readFileSync(statePath(), 'utf8');
  const tupleWrite = runHook(INDEX_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    tool_name: 'Write',
    tool_input: {
      file_path: statePath(),
      content: content.replace('phase: b1', 'phase: b2')
    }
  });
  expect(tupleWrite.status).not.toBe(0);
  expect(readState().phase).toBe('b1');
});

test('entry phases: --at a declared phase selects its index; undeclared is refused', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');

  const bad = enter(['test-adv-bind', '--at', 'zzz', '--bind', 'network_id=A']);
  expect(bad.status).toBe(1);
  expect(bad.stderr).toContain('ENTRY_PHASE_NOT_DECLARED');

  const good = enter(['test-adv-bind', '--at', 'b2', '--bind', 'network_id=A']);
  expect(good.status).toBe(0);
  const st = readState();
  expect(st.phase).toBe('b2');
  expect(st.currentPhaseIndex).toBe(1);

  // --at on a blueprint without declared entry phases refuses.
  const noEntry = enter(['test-adv-plain', '--at', 'p2']);
  expect(noEntry.status).toBe(1);
  expect(noEntry.stderr).toContain('ENTRY_PHASE_NOT_DECLARED');
});

test('entry phases: --at with no value is a usage error', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');
  const r = enter(['test-adv-bind', '--at']);
  expect(r.status).toBe(2);
  expect(r.stderr).toContain('usage:');
});

test('bind trio: missing binding refuses; provided binding flows into the drafted handoff; re-entry overwrites', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');

  // Missing declared binding key.
  const missing = enter(['test-adv-bind']);
  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain('BLUEPRINT_BINDING_INVALID');
  expect(missing.stderr).toContain('network_id');

  // Extra key not declared.
  const extra = enter(['test-adv-bind', '--bind', 'network_id=A', '--bind', 'surprise=x']);
  expect(extra.status).toBe(1);
  expect(extra.stderr).toContain('BLUEPRINT_BINDING_INVALID');
  expect(extra.stderr).toContain('surprise');

  // Correct binding: state carries it and the next handoff input resolves it.
  expect(enter(['test-adv-bind', '--bind', 'network_id=A']).status).toBe(0);
  expect(readState().blueprintBindings.network_id).toBe('A');

  const { draft } = require('../infrastructure/handoff-resolver');
  const report = draft({
    skillName: 'test-pa-bound',
    mode: 'blueprint',
    manifest: { required: [{ key: 'network_id', type: 'string' }] },
    userOverlay: { outputs: { log_path: '.spec/test/logs/path-policy.md', deliverable_dir: '.spec/test/deliverables/' } }
  });
  expect(report.status).toBe('RESOLVED');
  const field = report.resolved_fields.find((f: any) => f.key === 'network_id');
  expect(field).toBeDefined();
  expect(field.source).toBe('blueprint_binding');
  expect((report.draft_handoff.inputs as any).network_id).toBe('A');

  // Re-entry overwrites the binding; a fresh draft sees the new value.
  expect(enter(['test-adv-bind', '--bind', 'network_id=B']).status).toBe(0);
  const report2 = draft({ skillName: 'test-pa-bound', mode: 'blueprint', manifest: { required: [{ key: 'network_id', type: 'string' }] }, userOverlay: { outputs: { log_path: '.spec/test/logs/path-policy.md', deliverable_dir: '.spec/test/deliverables/' } } });
  expect((report2.draft_handoff.inputs as any).network_id).toBe('B');
});


// ============================================================================
// Effort pair
// ============================================================================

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
  fs.writeFileSync(abs, JSON.stringify(forkPromptEntry(agentId, SESSION)) + '\n' + JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId: SESSION,
    version: '2.1.280',
    effort: pin.effort,
    message: { role: 'assistant', model: pin.model, stop_reason: stopReason, content: [{ type: 'text', text: 'work' }] }
  }) + '\n');
  return abs;
}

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

  // Taken Q1-1a: u1 proves done so the post-verify close passes.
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

  // A close attempt while the deferred progression is pending is refused and named.
  const blocked = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(blocked.status).toBe(1);
  expect(blocked.stderr).toContain('deferred_progressions');

  // The transcript closes; reconcile verifies the pin and applies the
  // deferred progression (parallel: the phase itself still needs the close).
  fs.appendFileSync(forkT, JSON.stringify({
    type: 'assistant',
    agentId: agent,
    sessionId: SESSION,
    version: '2.1.280',
    effort: 'high',
    message: { role: 'assistant', model: 'sonnet', stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] }
  }) + '\n');
  const reconcile = runScript(RECONCILE, []);
  expect(reconcile.status).toBe(0);
  expect(Object.keys(hookState().effort_failures ?? {}).length).toBe(0);
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(0);

  // Post-verify close proceeds without regenerating the unit.
  const close = advance(['--from', 'p1', '--manifest', specRef(m)]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('p1 -> p2');
  const st = readState();
  expect(st.phase).toBe('p2');
  expect(st.currentPhaseIndex).toBe(1);
}, 90000);

test('effort: unverified fork evidence blocks progression at the completion itself', () => {
  resetAll();
  // A blueprint whose plain phase runs the pinned skill: progression is
  // suppressed while the fork transcript is incomplete, applied on reconcile.
  writeBlueprint('test-adv-pin2.md', [
    'blueprint: test-adv-pin2',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: q1',
    '    skill: test-pa-pinned',
    '  - name: q2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
  blueprintState('test-adv-pin2', 'q1', 0);
  const h = phaseHandoff('test-pa-pinned', 'q1', 'test-adv-pin2');
  writeHandoff(h.abs, h.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit('test-pa-pinned', h.abs, tu, { transcript_path: mainTranscript(tu) });
  writeLogFor(h.handoff);
  forkedReceipt(agent, 'test-pa-pinned', h.abs, tu);
  const forkT = forkTranscript(agent, 'tool_use');
  expect(stopAgent(agent, { agent_transcript_path: forkT }, 45000).status).toBe(0);
  expect(readState().phase).toBe('q1');

  fs.appendFileSync(forkT, JSON.stringify({
    type: 'assistant',
    agentId: agent,
    sessionId: SESSION,
    version: '2.1.280',
    effort: 'high',
    message: { role: 'assistant', model: 'sonnet', stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] }
  }) + '\n');
  expect(runScript(RECONCILE, []).status).toBe(0);
  const st = readState();
  expect(st.phase).toBe('q2');
  expect(st.currentPhaseIndex).toBe(1);
}, 90000);

// ============================================================================
// Offer-walk replays (project binding + walk receipts, workspace-scoped)
//
// D11: the root .spec/orchestrator/state.md is only the workspace sentinel
// (workspace: global); the blueprint walk lives in the workspace state at
// .spec/workspaces/global/orchestrator/state.md, and hook-state, handoffs and
// receipts resolve under that workspace orchestrator dir. The helpers below
// mirror the root ones; resetWorkspaceCache() runs after each sentinel write.
// ============================================================================

function wsOrchestratorDir(): string {
  return path.join(TEST_SPEC_ROOT, 'workspaces', 'global', 'orchestrator');
}

function wsStatePath(): string {
  return path.join(wsOrchestratorDir(), 'state.md');
}

function wsHookStatePath(): string {
  return path.join(wsOrchestratorDir(), '.hook-state.json');
}

// The root sentinel selects the workspace for specPath() in every spawned
// hook and CLI; the cache must drop before the next spawn resolves it.
function writeRootWorkspaceSentinel(workspace = 'global'): void {
  writeState('workspace: ' + workspace);
  resetWorkspaceCache();
}

function wsWriteState(fm: string): void {
  fs.mkdirSync(wsOrchestratorDir(), { recursive: true });
  fs.writeFileSync(wsStatePath(), '---\n' + fm + '\n---\n# state\n');
}

function wsBlueprintState(blueprintName: string, phase: string, index: number, extra = ''): void {
  wsWriteState(
    'mode: blueprint\n' +
    'blueprint: ' + blueprintName + '\n' +
    'phase: ' + phase + '\n' +
    'current_phase_index: ' + index + '\n' +
    'phase_entered_at: ' + Date.now() + '\n' +
    (extra ? extra + '\n' : '')
  );
}

function wsReadState(): any {
  return parseWorkspaceStateSnapshot(fs.readFileSync(wsStatePath(), 'utf8'), wsStatePath());
}

function wsHookState(): any {
  const p = wsHookStatePath();
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
}

function wsDispatches(): Record<string, any> {
  return wsHookState().skill_dispatches ?? {};
}

function wsSetHookField(mutate: (state: any) => void): void {
  setHookField(mutate, wsOrchestratorDir());
}

// A completed blueprint-mode dispatch record without deprecated fields,
// seeded for refusal tests: opened_at defaults to just after phase_entered_at
// so a finishing seed still sits inside the phase's admission window.
function seedWsCompletedRecord(over: Record<string, unknown> = {}): { abs: string; handoff: Record<string, any>; key: string } {
  const h = phaseHandoff('test-pa-worker', 'u1', 'test-adv-offer', { dir: wsOrchestratorDir() });
  writeHandoff(h.abs, h.handoff);
  const key = dispatchKey(h.abs);
  const opened = (wsReadState().phaseEnteredAt ?? 0) + 1;
  wsSetHookField((s) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: SESSION,
      skill: 'test-pa-worker',
      handoff_path: handoffArg(h.abs),
      log_path: h.handoff.outputs.log_path,
      window_key: key,
      opened_at: opened,
      completed_at: opened + 1,
      ...over
    };
  });
  return { abs: h.abs, handoff: h.handoff, key };
}

// Step 8 of the extension-selection write recipe on the workspace runtime
// state.md: the initial-selection caller writes only these two fields.
function writeExtensionSelection(ids: string[], log: Array<Record<string, unknown>>): void {
  const content = fs.readFileSync(wsStatePath(), 'utf8');
  const match = content.match(/^---\n([\s\S]*?)\n---([\s\S]*)$/);
  if (!match) throw new Error('no frontmatter in ' + wsStatePath());
  const fm = loadYaml(match[1]) as Record<string, unknown>;
  fm.selected_extension_ids = ids;
  fm.extension_selection_log = log;
  fs.writeFileSync(wsStatePath(), '---\n' + dumpYaml(fm) + '---' + match[2]);
}

test('offer-bind: invalid project binding values refuse with state unchanged', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  wsBlueprintState('test-adv-offer', 'u1', 0);
  seedWsCompletedRecord();

  for (const value of ['../x', 'Offer A', '']) {
    const stateBytes = fs.readFileSync(wsStatePath(), 'utf8');
    const rootBytes = fs.readFileSync(statePath(), 'utf8');
    const hookBefore = wsHookState();

    const r = enter(['test-adv-offer', '--bind', 'offer_slug=' + value]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('BLUEPRINT_BINDING_INVALID');

    expect(fs.readFileSync(wsStatePath(), 'utf8')).toBe(stateBytes);
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(rootBytes);
    expect(wsHookState()).toEqual(hookBefore);
  }
});

test('offer-walk: a real walk to completed leaves a receipt with every dispatch path', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  expect(enter(['test-adv-offer', '--bind', 'offer_slug=offer-a']).status).toBe(0);

  const m = writeManifest('m-offer.json', [
    { unit_id: 'w1', path: 'w1.txt' },
    { unit_id: 'w2', path: 'w2.txt' }
  ]);
  const manifestRef = specRef(m);
  // Taken Q1-1a: each unit proves done through the real evaluator.
  completeDispatch('test-pa-worker', 'u1', 'test-adv-offer', { manifestPath: manifestRef, units: ['w1'], dir: wsOrchestratorDir(), facts: [{ unit_id: 'w1', result: 'done' }] });
  completeDispatch('test-pa-worker', 'u1', 'test-adv-offer', { manifestPath: manifestRef, units: ['w2'], dir: wsOrchestratorDir(), facts: [{ unit_id: 'w2', result: 'done' }] });

  // The close's step-commit key embeds the entry's phase_entered_at.
  const enteredAt = wsReadState().phaseEnteredAt;
  const close = advance(['--from', 'u1', '--manifest', manifestRef]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('u1 -> completed');
  expect(wsReadState().phase).toBe('completed');
  // Final-advance retention: the completed walk's records stay in hook state.
  const preRecords = wsDispatches();
  expect(Object.keys(preRecords).length).toBe(2);
  const minOpened = Math.min(...(Object.values(preRecords) as Array<any>).map((d) => d.opened_at));
  // The manifest close ran its step-commit attempt; this fixture has no git
  // repo, so the commit cannot land and no key is marked — a key is recorded
  // only after a real commit under the baseline contract. The receipt carries
  // whatever step_commits state exists.
  expect(close.stdout).toContain('[step-commit]');
  const preStepCommits = (wsHookState().step_commits ?? []) as string[];
  expect(preStepCommits).toEqual([]);

  const reEntry = enter(['test-adv-offer', '--bind', 'offer_slug=offer-b']);
  expect(reEntry.status).toBe(0);
  const expectedPath = path.join(wsOrchestratorDir(), 'walks', 'test-adv-offer', 'offer-a', minOpened + '.json');
  expect(reEntry.stdout).toContain('receipt: ' + expectedPath);
  expect(fs.existsSync(expectedPath)).toBe(true);

  const receipt = JSON.parse(fs.readFileSync(expectedPath, 'utf8'));
  expect(receipt.schema).toBe('walk-receipt-v1');
  expect(receipt.blueprint).toBe('test-adv-offer');
  expect(receipt.bindings).toEqual({ offer_slug: 'offer-a' });
  expect(receipt.phase).toBe('completed');
  expect(receipt.workflow_state).toBe('ready');
  expect(receipt.finished).toBe(true);
  expect(receipt.step_commits).toEqual(preStepCommits);
  expect(typeof receipt.written_at).toBe('string');
  // The receipt was written before the records were deleted: it carries every
  // retained record's handoff/log paths and opened/completed times, and the
  // post-entry hook state holds none of them.
  const receiptKeys = receipt.dispatches.map((d: any) => d.key).sort();
  expect(receiptKeys).toEqual(Object.keys(preRecords).sort());
  for (const [key, record] of Object.entries(preRecords) as Array<[string, any]>) {
    const d = receipt.dispatches.find((x: any) => x.key === key);
    expect(d).toBeDefined();
    expect(d.skill).toBe(record.skill);
    expect(d.handoff_path).toBe(record.handoff_path);
    expect(d.log_path).toBe(record.log_path);
    expect(d.opened_at).toBe(record.opened_at);
    expect(d.completed_at).toBe(record.completed_at);
  }
  expect(wsDispatches()).toEqual({});

  const st = wsReadState();
  expect(st.blueprint).toBe('test-adv-offer');
  expect(st.blueprintBindings.offer_slug).toBe('offer-b');
});

test('offer-walk: an unwritable walks dir refuses entry with state and hook-state unchanged', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  wsBlueprintState('test-adv-offer', 'u1', 0);
  seedWsCompletedRecord();

  const walksDir = path.join(wsOrchestratorDir(), 'walks');
  fs.mkdirSync(walksDir, { recursive: true });
  fs.chmodSync(walksDir, 0o555);
  try {
    const stateBytes = fs.readFileSync(wsStatePath(), 'utf8');
    const rootBytes = fs.readFileSync(statePath(), 'utf8');
    const hookBefore = wsHookState();

    const r = enter(['test-adv-offer', '--bind', 'offer_slug=offer-b']);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('refused:');
    expect(r.stderr).toContain('WALK_RECEIPT_WRITE_FAILED');

    expect(fs.readFileSync(wsStatePath(), 'utf8')).toBe(stateBytes);
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(rootBytes);
    expect(wsHookState()).toEqual(hookBefore);
    expect(fs.readdirSync(walksDir)).toEqual([]);
  } finally {
    fs.chmodSync(walksDir, 0o755);
  }
});

test('offer-walk: walking the same slug twice writes a second receipt and keeps the first', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  expect(enter(['test-adv-offer', '--bind', 'offer_slug=offer-a']).status).toBe(0);

  const m = writeManifest('m-offer-twice.json', [{ unit_id: 'w1', path: 'w1.txt' }]);
  const manifestRef = specRef(m);
  // Taken Q1-1a: w1 proves done through the real evaluator.
  completeDispatch('test-pa-worker', 'u1', 'test-adv-offer', { manifestPath: manifestRef, units: ['w1'], dir: wsOrchestratorDir(), facts: [{ unit_id: 'w1', result: 'done' }] });
  expect(advance(['--from', 'u1', '--manifest', manifestRef]).status).toBe(0);
  const pre1 = wsDispatches();
  const firstOpened = Math.min(...(Object.values(pre1) as Array<any>).map((d) => d.opened_at));
  const receipt1 = path.join(wsOrchestratorDir(), 'walks', 'test-adv-offer', 'offer-a', firstOpened + '.json');

  // First walk out: receipt r1 under the offer-a binding dir.
  expect(enter(['test-adv-offer', '--bind', 'offer_slug=offer-b']).status).toBe(0);
  expect(fs.existsSync(receipt1)).toBe(true);
  const bytes1 = fs.readFileSync(receipt1, 'utf8');
  expect(wsDispatches()).toEqual({});

  // offer-b leaves no records, so this re-entry writes no receipt.
  expect(enter(['test-adv-offer', '--bind', 'offer_slug=offer-a']).status).toBe(0);

  // Walk offer-a a second time through the same real path.
  completeDispatch('test-pa-worker', 'u1', 'test-adv-offer', { manifestPath: manifestRef, units: ['w1'], dir: wsOrchestratorDir(), facts: [{ unit_id: 'w1', result: 'done' }] });
  expect(advance(['--from', 'u1', '--manifest', manifestRef]).status).toBe(0);
  const pre2 = wsDispatches();
  const secondOpened = Math.min(...(Object.values(pre2) as Array<any>).map((d) => d.opened_at));
  const receipt2 = path.join(wsOrchestratorDir(), 'walks', 'test-adv-offer', 'offer-a', secondOpened + '.json');
  expect(receipt2).not.toBe(receipt1);

  const out = enter(['test-adv-offer', '--bind', 'offer_slug=offer-b']);
  expect(out.status).toBe(0);
  expect(out.stdout).toContain('receipt: ' + receipt2);
  expect(fs.existsSync(receipt2)).toBe(true);
  expect(JSON.parse(fs.readFileSync(receipt2, 'utf8')).bindings).toEqual({ offer_slug: 'offer-a' });
  // The first receipt's bytes are untouched.
  expect(fs.readFileSync(receipt1, 'utf8')).toBe(bytes1);
});

test('offer-walk: re-entry clears the mockup selection while the route fields survive', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  expect(enter(['test-adv-offer', '--bind', 'offer_slug=offer-a']).status).toBe(0);

  // Seed a recorded selection; select-mockup.ts is the field's single writer,
  // and re-entry must clear whatever a prior walk recorded.
  const content = fs.readFileSync(wsStatePath(), 'utf8');
  const match = content.match(/^---\n([\s\S]*?)\n---([\s\S]*)$/);
  if (!match) throw new Error('no frontmatter in ' + wsStatePath());
  const seeded = loadYaml(match[1]) as Record<string, unknown>;
  seeded.selected_artifact_path = 'variant-01-bold.html';
  seeded.selected_artifact_hash = 'deadbeef';
  seeded.selection_log = [{ words: 'client picked variant one', date: new Date().toISOString(), source: 'planned' }];
  fs.writeFileSync(wsStatePath(), '---\n' + dumpYaml(seeded) + '---' + match[2]);
  const before = extractFrontmatter(fs.readFileSync(wsStatePath(), 'utf8')) as any;
  expect(before.selected_artifact_path).toBe('variant-01-bold.html');
  expect(before.selection_log).toHaveLength(1);

  const re = enter(['test-adv-offer', '--bind', 'offer_slug=offer-b']);
  expect(re.status).toBe(0);
  const after = extractFrontmatter(fs.readFileSync(wsStatePath(), 'utf8')) as any;
  expect(after.selected_artifact_path).toBeNull();
  expect(after.selected_artifact_hash).toBeNull();
  expect(after.selection_log).toEqual([]);
  expect(after.blueprint).toBe('test-adv-offer');
  expect(after.phase).toBe('u1');
  expect(after.current_phase_index).toBe(0);
  expect(after.blueprint_bindings).toEqual({ offer_slug: 'offer-b' });
});

test('offer-walk: re-entry clears extension selection while offers re-resolve unchanged', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  expect(enter(['test-adv-offer-ext', '--bind', 'offer_slug=offer-a']).status).toBe(0);

  // The initial-selection step-8 write selects the offered extension.
  writeExtensionSelection(['fixture-extension-proof'], [
    { action: 'add', extension_id: 'fixture-extension-proof', recorded_at: new Date().toISOString() }
  ]);
  const before = extractFrontmatter(fs.readFileSync(wsStatePath(), 'utf8')) as any;
  expect(before.selected_extension_ids).toEqual(['fixture-extension-proof']);
  expect(before.extension_selection_log).toHaveLength(1);

  const re = enter(['test-adv-offer-ext', '--bind', 'offer_slug=offer-b']);
  expect(re.status).toBe(0);
  const after = extractFrontmatter(fs.readFileSync(wsStatePath(), 'utf8')) as any;
  expect(after.selected_extension_ids).toEqual([]);
  expect(after.extension_selection_log).toEqual([]);

  // Re-resolution (steps 3-7 of Common Resolution): the allowlist plus the
  // manifest description, unaffected by the selection write or re-entry.
  const content = (readBlueprint('test-adv-offer-ext') as any).content;
  const blueprintFm = extractFrontmatter(content) as any;
  const registry = readExtensionRegistry(TEMP_ROOT);
  expect(registry.findings).toEqual([]);
  const descriptions = new Map<string, string>(
    registry.extensions.map((e: any) => [e.id, e.manifest.description])
  );
  const offers = (blueprintFm.extension_points as Array<any>).map((point) => ({
    after_phase: point.after_phase,
    offers: (point.extension_ids as string[]).map((id) => ({
      extension_id: id,
      description: descriptions.get(id)
    }))
  }));
  expect(offers).toEqual([{
    after_phase: 'u1',
    offers: [{
      extension_id: 'fixture-extension-proof',
      description: 'Fixture proof that an extension inserts a phase boundary and contributes to a target phase under framework:verify.'
    }]
  }]);
});

// ============================================================================
// Residue acceptance lifecycle (B-F1): real completion -> real CLI -> real close
// ============================================================================

function gatedSkill(name: string): void {
  const dir = path.join(TEMP_ROOT, '.claude', 'skills', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'description: replay fixture skill with evidence gate',
    'model: claude-opus-5-5',
    'effort: medium',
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

test('accept: failed manifest record closes after CLI acceptance without superseding dispatch', () => {
  resetAll();
  gatedSkill('test-pa-acc-manifest');
  writeBlueprint('test-adv-acc-manifest.md', [
    'blueprint: test-adv-acc-manifest',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: units',
    '    skill: test-pa-acc-manifest',
    '    parallelizable: true',
    '  - name: review',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
  blueprintState('test-adv-acc-manifest', 'units', 0);

  const m = writeManifest('m-acc.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  const h = phaseHandoff('test-pa-acc-manifest', 'units', 'test-adv-acc-manifest', { manifestPath: manifestRef, units: ['u1'] });
  writeHandoff(h.abs, h.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit('test-pa-acc-manifest', h.abs, tu);
  writeLogFor(h.handoff);
  forkedReceipt(agent, 'test-pa-acc-manifest', h.abs, tu);
  expect(stopAgent(agent).status).toBe(0);

  const blocked = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(blocked.status).toBe(1);
  expect(blocked.stderr).toContain('pending_verification_gate');

  setHookField((state: any) => { delete state.pending_verification_gates; });
  const failed = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(failed.status).toBe(1);
  // Taken Q1-1a: u1 has no complete outcome, so coverage refuses before the
  // failed-record check; the CLI acceptance below resolves it.
  expect(failed.stderr).toContain('coverage incomplete');

  const problems = Object.values(hookState().triage_problems ?? {}) as Array<{ problem_id: string; kind: string }>;
  expect(problems.length).toBe(1);
  expect(problems[0].kind).toBe('checker');
  const summary = acceptAll({ [problems[0].problem_id]: 'good enough' });
  expect(summary.recorded).toEqual([problems[0].problem_id]);
  const close = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('units -> review');
  expect(readState().phase).toBe('review');
});

test('accept: failed plain phase closes after CLI acceptance', () => {
  resetAll();
  gatedSkill('test-pa-acc-plain');
  writeBlueprint('test-adv-acc-plain.md', [
    'blueprint: test-adv-acc-plain',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: solo',
    '    skill: test-pa-acc-plain',
    '  - name: next',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
  blueprintState('test-adv-acc-plain', 'solo', 0);

  const h = phaseHandoff('test-pa-acc-plain', 'solo', 'test-adv-acc-plain');
  writeHandoff(h.abs, h.handoff);
  const tu = nextId('tu');
  const agent = nextId('agent');
  admit('test-pa-acc-plain', h.abs, tu);
  writeLogFor(h.handoff);
  forkedReceipt(agent, 'test-pa-acc-plain', h.abs, tu);
  expect(stopAgent(agent).status).toBe(0);
  expect(readState().phase).toBe('solo');

  const blocked = advance(['--from', 'solo']);
  expect(blocked.status).toBe(1);
  expect(blocked.stderr).toContain('pending_verification_gate');

  setHookField((state: any) => { delete state.pending_verification_gates; });
  const failed = advance(['--from', 'solo']);
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('neither superseded nor accepted');

  const problems = Object.values(hookState().triage_problems ?? {}) as Array<{ problem_id: string }>;
  expect(problems.length).toBe(1);
  acceptAll({ [problems[0].problem_id]: 'good enough' });

  const close = advance(['--from', 'solo']);
  expect(close.status).toBe(0);
  expect(close.stdout).toContain('solo -> next');
  expect(readState().phase).toBe('next');
});

test('accept: failed gate record closes after CLI acceptance with bound repairs', () => {
  resetAll();
  gatedSkill('test-pa-acc-gate');
  writeBlueprint('test-adv-acc-gate.md', [
    'blueprint: test-adv-acc-gate',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: units',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '  - name: review',
    '    skill: test-pa-acc-gate',
    '    repairs_with: test-pa-worker',
    '  - name: done',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
  blueprintState('test-adv-acc-gate', 'units', 0);
  const unitsManifest = writeManifest('m-acc-gate.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // Taken Q1-1a: u1 proves done so the units close passes.
  completeDispatch('test-pa-worker', 'units', 'test-adv-acc-gate', { manifestPath: specRef(unitsManifest), units: ['u1'], facts: [{ unit_id: 'u1', result: 'done' }] });
  expect(advance(['--from', 'units', '--manifest', specRef(unitsManifest)]).status).toBe(0);
  expect(readState().phase).toBe('review');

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
