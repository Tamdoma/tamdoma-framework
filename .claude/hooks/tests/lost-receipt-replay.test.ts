import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { forkPromptEntry } from './harness/paged-prompt';
import { ledgerConvertedEnv, convertForTest, pushLedgerEvent, readLedgerForTest, seedLedgerEntry, ageSessionFiles, expireCleanupClaims } from './harness/ledger-harness';
import type { HookStateData } from '../infrastructure/hook-state';

/**
 * lost-receipt-replay Test
 *
 * Criterion proofs for recheck-completion's lost-receipt replay
 * (Tamdoma/tamdoma-framework#522): an admitted forked Skill dispatch whose
 * PostToolUse:Skill receipt write was lost stays unbound (no agent_id, no
 * claim, no completion), its worker's SubagentStop was held in
 * pending_skill_stops and its terminal stop sits on the lifecycle ledger.
 * The replay recovers the worker id from the caller transcript's forked
 * receipt, proves the latest stop terminal, binds and claims the exact
 * attempt in one write, and completes through the shared completer.
 *
 * The caller transcript lines copy the recorded host shape of
 * fixtures/context-acceptance/combined-parent.jsonl (top-level sessionId,
 * a message.content tool_result block on tool_use_id, and toolUseResult
 * carrying status 'forked' + agentId); labelled synthetic otherwise.
 * Harness mirrors phase-advance-replays.test.ts: temp project root, real
 * spawned hooks for admission and the stop, in-process ledger seeds.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'lost-receipt-replay-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { readHookState, recordAgentStart, recordAgentStop, recordShellLaunch, claimDispatch, finalizeDispatch, bindAndClaimDispatchAttempt, setBindClaimProbe, setClaimVisibleProbe, lifecycleKey, openDeclaredOutputWindow, mutateHookStateStrict } = require('../infrastructure/hook-state');
const { normalizeRepoRelative } = require('../infrastructure/paths');
const { resetWorkspaceCache } = require('../infrastructure/paths');
const { unitStatus } = require('../../skills/_shared/scripts/unit-outcomes');

const SKILL_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const POST_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const STOP_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstop-skill.ts');
const START_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstart-lifecycle.ts');
const RECHECK = path.join(SOURCE_ROOT, '.claude/hooks/scripts/recheck-completion.ts');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');

const SESSION = 'session-lrr';
const HAIKU_PIN = { model: 'claude-haiku-5-5', effort: 'medium' };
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

function runScript(script: string, args: string[], timeout = 45000) {
  return spawnSync('bun', [script, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

function runRecheck(args: string[]) {
  return runScript(RECHECK, args);
}

function selectorArgs(step: string, record: { session_id: string; window_key: string; opened_at: number }): string[] {
  return ['--step', step, '--session', record.session_id, '--window', record.window_key, '--opened_at', String(record.opened_at)];
}

function advance(args: string[]) {
  return runScript(ADVANCE_CLI, args);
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

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  process.chdir(TEMP_ROOT);

  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global');
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(path.join(pkgDir, 'manifest.yaml'), 'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
  resetWorkspaceCache();

  skillMd('test-lrr-haiku', 'model: claude-haiku-5-5\neffort: medium\ncontext: fork\n');
  skillMd('test-lrr-worker', 'model: claude-opus-5-5\neffort: medium\ncontext: fork\n');

  fs.writeFileSync(path.join(BP_DIR, 'test-lrr-basic.md'), '---\n' + [
    'blueprint: test-lrr-basic',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: units',
    '    skill: test-lrr-haiku',
    '    parallelizable: true',
    '  - name: done',
    '    skill: test-lrr-worker',
    ''
  ].join('\n') + '---\n# body\n');

  // forked-final-replay fixture: the batch skill #533 blocked on. Units are
  // kind rendered-review under unit-outcomes, so advance-phase needs a
  // schema-valid site-review artifact per unit.
  skillMd('test-rendered-satellite-batch', 'model: claude-opus-5-5\neffort: medium\ncontext: fork\n');

  // Inline handoff fixture: `argument-kind: handoff` with no `context: fork`
  // is the inline fact the replay kind selects on. Its verification gate is
  // an evidence gate over the landed log, so "the step's gates ran" is
  // provable from gate_runs without a script or a project.
  skillMd('test-lrr-inline', '');
  fs.writeFileSync(
    path.join(TEMP_ROOT, '.claude/skills/test-lrr-inline/verification-gates.json'),
    JSON.stringify({
      $schema: 'verification-gates-v1',
      skill: 'test-lrr-inline',
      gates: [{
        id: 'log-evidence',
        type: 'evidence',
        blocking: true,
        evidence: { mustContain: ['result: DONE'] }
      }]
    }, null, 2)
  );
  // The two real inline handoff skills: SKILL.md only, so the registry
  // resolves them and no verification-gates.json applies.
  for (const name of ['dev-build-emdash', 'dev-build-redirects']) {
    const dir = path.join(TEMP_ROOT, '.claude/skills', name);
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(
      path.join(SOURCE_ROOT, '.claude/skills', name, 'SKILL.md'),
      path.join(dir, 'SKILL.md')
    );
  }

  // Blueprint whose phases the real inline skills own: `convert` is a plain
  // (auto-advancing) phase and `review` is checkpoint.
  fs.writeFileSync(path.join(BP_DIR, 'test-lrr-inlinebp.md'), '---\n' + [
    'blueprint: test-lrr-inlinebp',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: convert',
    '    skill: dev-build-emdash',
    '  - name: review',
    '    skill: dev-build-redirects',
    '    checkpoint: true',
    ''
  ].join('\n') + '---\n# body\n');
  fs.writeFileSync(path.join(BP_DIR, 'test-ffr-rendered.md'), '---\n' + [
    'blueprint: test-ffr-rendered',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: review',
    '    skill: test-rendered-satellite-batch',
    '    parallelizable: true',
    '  - name: done',
    '    skill: test-lrr-worker',
    ''
  ].join('\n') + '---\n# body\n');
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

function resetAll(): void {
  fs.rmSync(path.join(TEST_SPEC_ROOT), { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.temp'), { recursive: true, force: true });
  resetWorkspaceCache();
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  if (ledgerConvertedEnv()) convertForTest();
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

function unitsPhase(): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(path.join(orchestratorDir(), 'state.md'),
    '---\nmode: blueprint\nblueprint: test-lrr-basic\nphase: units\ncurrent_phase_index: 0\nphase_entered_at: ' + Date.now() + '\n---\n# state\n');
}

function reviewPhase(): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(path.join(orchestratorDir(), 'state.md'),
    '---\nmode: blueprint\nblueprint: test-ffr-rendered\nphase: review\ncurrent_phase_index: 0\nphase_entered_at: ' + Date.now() + '\n---\n# state\n');
}

function inlineBpPhase(phase: string, index: number, enteredAt: number = Date.now()): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(path.join(orchestratorDir(), 'state.md'),
    '---\nmode: blueprint\nblueprint: test-lrr-inlinebp\nphase: ' + phase + '\ncurrent_phase_index: ' + index + '\nphase_entered_at: ' + enteredAt + '\n---\n# state\n');
}

// An admitted, still-open inline dispatch record plus its declared-output
// window: the admission shape pretool leaves and posttool no longer
// completes. The caller transcript is synthetic and unused by the inline
// replay, which proves no worker identity.
interface InlineSeedOpts {
  blueprint?: string;
  phase?: string;
  openedAt?: number;
}

function seedInlineDispatch(skill: string, opts: InlineSeedOpts = {}) {
  const n = ++handoffSeq;
  const logRel = '.spec/testing/logs/' + skill + '/2026-11-12-run-' + n + '.md';
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'h-inline-' + n,
    mode: opts.phase !== undefined ? 'blueprint' : 'direct',
    skill,
    objective: 'inline run',
    inputs: {},
    outputs: { log_path: '/' + logRel },
    user_confirmation: { proceed: true }
  };
  if (opts.phase !== undefined) {
    handoff.blueprint = opts.blueprint ?? 'test-lrr-inlinebp';
    handoff.phase = opts.phase;
  }
  const rel = '.spec/orchestrator/handoffs/h-inline-' + n + '.json';
  const abs = path.join(TEST_SPEC_ROOT, 'orchestrator', 'handoffs', 'h-inline-' + n + '.json');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
  openDeclaredOutputWindow(rel, {
    handoff_path: '/' + rel,
    exact_paths: [logRel],
    directory_roots: []
  }, opts.openedAt ?? Date.now(), {
    session_id: SESSION,
    skill,
    log_path: '/' + logRel,
    tool_use_id: nextId('tu')
  });
  return { rel, key: rel, logRel, handoff, logAbs: specRel('/' + logRel) };
}

// The log an inline run leaves on disk before its Return recheck.
function writeInlineLog(seed: { logAbs: string }, skill: string): void {
  fs.mkdirSync(path.dirname(seed.logAbs), { recursive: true });
  fs.writeFileSync(seed.logAbs,
    '---\nskill: ' + skill + '\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\n---\n\n# log\n');
}

function gateRunsFor(skill: string): Record<string, any>[] {
  return Object.values((hookState().gate_runs ?? {}) as Record<string, any>)
    .filter((run) => run.skill === skill);
}

// The recheck command the skill's own SKILL.md Return section names: the
// last `bun .claude/hooks/scripts/recheck-completion.ts` line inside the
// Return heading, with --step resolved to the seeded record's step
// (handoff.phase for blueprint mode, the skill name for direct).
function skillReturnRecheckCommand(skillName: string, step: string): string[] {
  const source = fs.readFileSync(path.join(SOURCE_ROOT, '.claude/skills', skillName, 'SKILL.md'), 'utf8');
  const returnSection = source.slice(source.indexOf('## Return'));
  const found = [...returnSection.matchAll(/bun \.claude\/hooks\/scripts\/recheck-completion\.ts[^`\n]*/g)].map((m) => m[0]);
  expect(found.length, skillName + ' Return names the recheck command').toBeGreaterThan(0);
  const command = found[found.length - 1];
  const tokens = command.trim().split(/\s+/);
  expect(tokens[1], 'Return command targets recheck-completion.ts').toBe('.claude/hooks/scripts/recheck-completion.ts');
  const stepIndex = tokens.indexOf('--step');
  expect(stepIndex, 'Return command selects --step').toBeGreaterThan(1);
  const arg = tokens[stepIndex + 1];
  const resolvedStep = arg !== undefined && /^[a-z0-9-]+$/i.test(arg) ? arg : step;
  return [RECHECK, '--step', resolvedStep, ...tokens.slice(stepIndex + 2)];
}

function hookState(): any {
  return readHookState(true);
}

function dispatches(): Record<string, any> {
  return hookState().skill_dispatches ?? {};
}

function pendingStops(): Record<string, any> {
  return hookState().pending_skill_stops ?? {};
}

let handoffSeq = 0;

function phaseHandoff(skill: string, phase: string, units: string[], manifestRef: string, blueprint = 'test-lrr-basic') {
  const n = ++handoffSeq;
  const handoff = {
    $schema: 'handoff-v1',
    id: 'h-lrr-' + n,
    mode: 'blueprint',
    skill,
    blueprint,
    phase,
    objective: 'phase ' + phase + ' work',
    inputs: { manifest_path: manifestRef },
    outputs: {
      log_path: '/.spec/testing/logs/' + skill + '/2026-11-12-' + phase.replace(/_/g, '-') + '-' + n + '.md',
      deliverable_dir: '/.temp/outputs/' + phase + '-' + n
    },
    work: { items: units.map((unit_id) => ({ unit_id })) }
  };
  const abs = path.join(orchestratorDir(), 'handoffs', 'h-lrr-' + n + '-' + phase + '.json');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
  return { abs, handoff };
}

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
    throw new Error('pretool refused ' + skill + ': ' + r.stderr + r.stdout);
  }
  return r;
}

function specRel(logPath: string): string {
  return logPath.startsWith('/.spec/')
    ? path.join(TEST_SPEC_ROOT, logPath.slice('/.spec/'.length))
    : path.join(TEMP_ROOT, logPath);
}

function writeFactsLog(handoff: Record<string, any>, facts: Array<{ unit_id: string; result: 'done' | 'failed' | 'not_run' }>): void {
  const residue = facts.some((u) => u.result !== 'done');
  const fm = [
    'skill: ' + handoff.skill,
    'result: ' + (residue ? 'PARTIAL' : 'DONE'),
    ...(residue ? ['coverage:', '  residue:', '    - unfinished units remain'] : ['coverage: complete']),
    'units:',
    ...facts.flatMap((u) => [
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

function writeManifest(name: string, units: Array<{ unit_id: string; path: string }>): string {
  const dir = path.join(TEST_SPEC_ROOT, 'testing', 'manifests');
  fs.mkdirSync(dir, { recursive: true });
  const abs = path.join(dir, name);
  fs.writeFileSync(abs, JSON.stringify({ units }, null, 2));
  for (const unit of units) {
    const target = path.join(dir, unit.path);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, 'unit file\n');
  }
  return abs;
}

function specRef(absInSpec: string): string {
  return '/.spec/' + path.relative(TEST_SPEC_ROOT, absInSpec).split(path.sep).join('/');
}

function setHookField(mutate: (state: any) => void): void {
  const p = path.join(orchestratorDir(), '.hook-state.json');
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, '{}');
  }
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  mutate(raw);
  fs.writeFileSync(p, JSON.stringify(raw));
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

function stopAgent(agentId: string, extra: Record<string, unknown> = {}, timeout = 45000) {
  return runHook(STOP_HOOK, {
    hook_event_name: 'SubagentStop',
    session_id: SESSION,
    agent_id: agentId,
    agent_type: 'worker',
    last_assistant_message: 'done',
    ...extra
  }, timeout);
}

// Caller transcript: first line is the assistant tool_use entry the
// admission stamps, then callers append the host's tool_result line.
function callerTranscript(toolUseId: string, extraLines: Array<Record<string, unknown>> = []): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('caller-transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const lines = [JSON.stringify({
    type: 'assistant',
    sessionId: SESSION,
    version: '2.1.295',
    message: { role: 'assistant', model: 'sonnet', content: [{ type: 'tool_use', id: toolUseId, name: 'Skill' }] }
  }), ...extraLines.map((line) => JSON.stringify(line))];
  fs.writeFileSync(abs, lines.join('\n') + '\n');
  return abs;
}

// The recorded host receipt line: shape of
// fixtures/context-acceptance/combined-parent.jsonl line 21 — top-level
// sessionId, a tool_result content block, toolUseResult.status 'forked'
// plus agentId (taskId kept as supplied).
function receiptLine(toolUseId: string, agentId: string, opts: { sessionId?: string; status?: string; taskId?: string } = {}): Record<string, unknown> {
  const toolUseResult: Record<string, unknown> = {
    success: true,
    commandName: 'test-lrr-haiku',
    status: opts.status ?? 'forked',
    agentId,
    result: 'running'
  };
  if (opts.taskId !== undefined) {
    toolUseResult.taskId = opts.taskId;
  }
  return {
    type: 'user',
    sessionId: opts.sessionId ?? SESSION,
    version: '2.1.295',
    message: {
      role: 'user',
      content: [{ type: 'tool_result', tool_use_id: toolUseId, content: 'Skill "test-lrr-haiku" forked.' }]
    },
    toolUseResult
  };
}

// Synthetic pinned fork transcript (labelled synthetic): fingerprinted
// first prompt for context delivery, matching model/effort, ending on an
// end_turn text reply with no handback offer so the ledger stop judges
// terminal. `terminalTimestamp` stamps the terminal reply line — required
// whenever the resume guard reads it (the seeded ledger holds a start).
function workerTranscript(agentId: string, lastText = 'done', terminalTimestamp?: string): string {
  const abs = path.join(TEMP_ROOT, '.temp', nextId('worker-transcript') + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const terminal: Record<string, unknown> = {
    type: 'assistant',
    agentId,
    sessionId: SESSION,
    version: '2.1.295',
    effort: HAIKU_PIN.effort,
    message: { role: 'assistant', model: HAIKU_PIN.model, stop_reason: 'end_turn', content: [{ type: 'text', text: lastText }] }
  };
  if (terminalTimestamp !== undefined) terminal.timestamp = terminalTimestamp;
  const lines = [
    JSON.stringify(forkPromptEntry(agentId, SESSION)),
    JSON.stringify(terminal)
  ];
  fs.writeFileSync(abs, lines.join('\n') + '\n');
  return abs;
}

// A forkPromptEntry + handback-exchange transcript at a caller-chosen path,
// the terminal result stamped for the resume guard. Attributed offer
// evidence comes from the SubagentHandback call itself.
function handbackWorkerTranscript(dest: string, agentId: string, terminalTimestamp?: string): void {
  const hb = nextId('toolu-hb');
  const result: Record<string, unknown> = {
    type: 'user', agentId, sessionId: SESSION,
    toolUseResult: { success: true, message: 'Report delivered to your caller.' },
    toolEndsTurn: true,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: hb, content: 'Report delivered to your caller.' }] }
  };
  if (terminalTimestamp !== undefined) result.timestamp = terminalTimestamp;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, [
    JSON.stringify(forkPromptEntry(agentId, SESSION)),
    JSON.stringify({
      type: 'assistant', agentId, sessionId: SESSION, version: '2.1.295', effort: HAIKU_PIN.effort,
      message: { role: 'assistant', model: HAIKU_PIN.model, stop_reason: 'tool_use',
        content: [{ type: 'tool_use', id: hb, name: 'SubagentHandback', input: { message: 'done' } }] }
    }),
    JSON.stringify(result)
  ].join('\n') + '\n');
}

// The path workerTranscript()/deriveAgentTranscriptPath resolves for a
// record whose caller transcript is mainT: <dir>/<session>/subagents/.
function derivedWorkerPath(mainT: string, agentId: string): string {
  return path.join(path.dirname(mainT), SESSION, 'subagents', 'agent-' + agentId + '.jsonl');
}

// A passed sibling batch: real admission, facts log, real forked receipt,
// real terminal stop — the full live completion pipeline.
function completePassedBatch(units: string[], manifestRef: string) {
  const h = phaseHandoff('test-lrr-haiku', 'units', units, manifestRef);
  const toolUseId = nextId('tu');
  const agentId = nextId('agent');
  admit('test-lrr-haiku', h.abs, toolUseId, { transcript_path: callerTranscript(toolUseId) });
  writeFactsLog(h.handoff, units.map((unit_id) => ({ unit_id, result: 'done' as const })));
  const rec = forkedReceipt(agentId, 'test-lrr-haiku', h.abs, toolUseId);
  if (rec.status !== 0) throw new Error('receipt failed: ' + rec.stderr);
  const stop = stopAgent(agentId, { agent_transcript_path: workerTranscript(agentId) });
  if (stop.status !== 0) throw new Error('stop failed: ' + stop.stderr + stop.stdout);
  return h;
}

interface LostSeedOpts {
  receipt?: 'append' | 'absent' | 'wrong-session' | 'non-fork';
  taskId?: string;
  stop?: 'held-terminal' | 'none' | 'resumed' | 'suspended-shells-no-snapshot';
  // agent_id stamped on the record without a claim (bound-but-unclaimed);
  // receiptAgent picks the id the transcript receipt names — same as the
  // bound agent for a same-agent case, different for a mismatch.
  boundTo?: string;
  receiptAgent?: string;
  transcript?: 'stamped' | 'none' | 'absent';
}

// An admitted, never-bound record plus its worker's lifecycle seeds. The
// admission runs the real pretool so the record carries session_id,
// tool_use_id, transcript_path and admission_position; the receipt line is
// appended to the caller transcript afterwards (the receipt's hook write
// is the lost piece — the transcript copy is what survives).
function seedLostReceipt(units: string[], manifestRef: string, opts: LostSeedOpts = {}) {
  const h = phaseHandoff('test-lrr-haiku', 'units', units, manifestRef);
  const toolUseId = nextId('tu');
  const worker = nextId('agent');
  const receiptAgent = opts.receiptAgent ?? opts.boundTo ?? worker;
  const mainT = callerTranscript(toolUseId);
  if (opts.transcript === 'absent') {
    fs.rmSync(mainT, { force: true });
  }
  if (opts.transcript === 'none') {
    admit('test-lrr-haiku', h.abs, toolUseId);
  } else {
    admit('test-lrr-haiku', h.abs, toolUseId, { transcript_path: mainT });
    if (opts.receipt !== 'absent') {
      const line = opts.receipt === 'wrong-session'
        ? receiptLine(toolUseId, receiptAgent, { sessionId: 'sess-other', taskId: opts.taskId })
        : opts.receipt === 'non-fork'
          ? receiptLine(toolUseId, receiptAgent, { status: 'completed', taskId: opts.taskId })
          : receiptLine(toolUseId, receiptAgent, { taskId: opts.taskId });
      fs.appendFileSync(mainT, JSON.stringify(line) + '\n');
    }
  }

  const stopAgentId = opts.boundTo ?? worker;
  if (opts.stop === 'held-terminal') {
    recordAgentStart(SESSION, stopAgentId);
    const stop = stopAgent(stopAgentId, { agent_transcript_path: workerTranscript(stopAgentId) });
    if (stop.status !== 0) throw new Error('worker stop failed: ' + stop.stderr + stop.stdout);
  } else if (opts.stop === 'resumed') {
    recordAgentStart(SESSION, stopAgentId);
    const stop = stopAgent(stopAgentId, { agent_transcript_path: workerTranscript(stopAgentId) });
    if (stop.status !== 0) throw new Error('worker stop failed: ' + stop.stderr + stop.stdout);
    recordAgentStart(SESSION, stopAgentId);
  } else if (opts.stop === 'suspended-shells-no-snapshot') {
    recordAgentStart(SESSION, stopAgentId);
    recordShellLaunch(SESSION, stopAgentId, 'shell-lrr-1');
    // No agent_transcript_path, no background_tasks on the payload: the held
    // stop lands suspended (offer-unknown) carrying no task snapshot.
    const stop = stopAgent(stopAgentId);
    if (stop.status !== 0) throw new Error('worker stop failed: ' + stop.stderr + stop.stdout);
  }
  if (opts.boundTo !== undefined) {
    setHookField((s: any) => {
      s.skill_dispatches[dispatchKey(h.abs)].agent_id = opts.boundTo;
    });
  }
  return { abs: h.abs, handoff: h.handoff, key: dispatchKey(h.abs), worker, stopAgentId, toolUseId, mainT };
}

// ============================================================================
// Criterion 1: a passed sibling plus a never-bound forked batch complete
// through --step and the exact selector; advance-phase then closes.
// ============================================================================

test('criterion 1: selector completes the never-bound batch, unit outcomes land, advance closes', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c1.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]));
  completePassedBatch(['u1'], manifest);
  const seed = seedLostReceipt(['u2'], manifest, { stop: 'held-terminal', taskId: 'task-lrr-b2' });
  writeFactsLog(seed.handoff, [{ unit_id: 'u2', result: 'done' }]);

  const before = dispatches()[seed.key];
  expect(before.agent_id).toBeUndefined();
  expect(before.claimed_at).toBeUndefined();
  expect(pendingStops()[SESSION + ':' + seed.worker]).toBeDefined();

  const r = runRecheck(selectorArgs('units', before));
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');

  const after = dispatches()[seed.key];
  expect(after.agent_id).toBe(seed.worker);
  expect(after.task_id).toBe('task-lrr-b2');
  expect(after.forked).toBe(true);
  expect(after.claimed_at).not.toBeUndefined();
  expect(after.completed_at).not.toBeUndefined();
  expect(after.completion_outcome).toBe('passed');
  // Recheck reads the held stop; only the receipt write drains it.
  expect(pendingStops()[SESSION + ':' + seed.worker]).toBeDefined();

  const manifestDir = path.dirname(path.join(TEMP_ROOT, manifest.slice(1)));
  expect(unitStatus(manifestDir, { unit_id: 'u2' })).toBe('complete');

  const close = advance(['--from', 'units', '--manifest', manifest]);
  expect(close.status, close.stdout + close.stderr).toBe(0);
  expect(close.stdout + close.stderr).toContain('units -> done');
}, 90000);

test('criterion 1: --step alone picks the unfinished batch over the passed sibling', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c1b.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]));
  completePassedBatch(['u1'], manifest);
  const seed = seedLostReceipt(['u2'], manifest, { stop: 'held-terminal' });
  writeFactsLog(seed.handoff, [{ unit_id: 'u2', result: 'done' }]);

  const r = runRecheck(['--step', 'units']);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(dispatches()[seed.key].completion_outcome).toBe('passed');
}, 90000);

// ============================================================================
// Criterion 2: every refusal prints its reason and adds nothing — no claim,
// no completion, pending_skill_stops untouched.
// ============================================================================

function expectUnfinished(key: string): void {
  const record = dispatches()[key];
  expect(record.claimed_at).toBeUndefined();
  expect(record.completed_at).toBeUndefined();
  expect(record.completion_outcome).toBeUndefined();
}

test('criterion 2: a record with no tool_use_id refuses naming it', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2a.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const h = phaseHandoff('test-lrr-haiku', 'units', ['u1'], manifest);
  const key = dispatchKey(h.abs);
  setHookField((s: any) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: SESSION, skill: 'test-lrr-haiku',
      handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: Date.now()
    };
  });
  const r = runRecheck(selectorArgs('units', dispatches()[key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toMatch(/refused|unresolved/);
  expect(r.stdout + r.stderr).toContain('no tool_use_id on record');
  expectUnfinished(key);
}, 90000);

test('criterion 2: a record with no caller transcript refuses naming it', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2b.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { transcript: 'none' });
  setHookField((s: any) => {
    delete s.skill_dispatches[seed.key].transcript_path;
    delete s.skill_dispatches[seed.key].admission_position;
    delete s.skill_dispatches[seed.key].caller_transcript_path;
    delete s.skill_dispatches[seed.key].caller_agent_id;
  });
  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toMatch(/refused|unresolved/);
  expect(r.stdout + r.stderr).toContain('no caller transcript on record');
  expectUnfinished(seed.key);
}, 90000);

test('criterion 2: a caller transcript without the tool_result refuses (the call has not returned)', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2c.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { receipt: 'absent' });
  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toMatch(/refused|unresolved/);
  expect(r.stdout + r.stderr).toContain('no tool_result for tool_use_id');
  expectUnfinished(seed.key);
}, 90000);

test('criterion 2: a tool_result stamped to another session refuses', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2d.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { receipt: 'wrong-session' });
  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toMatch(/refused|unresolved/);
  expect(r.stdout + r.stderr).toContain('belongs to session');
  expectUnfinished(seed.key);
}, 90000);

test('criterion 2: a non-fork tool_result refuses', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2e.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { receipt: 'non-fork' });
  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toMatch(/refused|unresolved/);
  expect(r.stdout + r.stderr).toContain('not a forked receipt');
  expectUnfinished(seed.key);
}, 90000);

test('criterion 2: a ledger start after the untimed transcript refuses still running', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2f.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const startAt = Date.parse('2027-01-10T12:00:00.000Z');
  const seed = seedLostReceipt(['u1'], manifest, { stop: 'none' });
  // Unstamped terminal reply: the start-only ledger's resume guard cannot
  // prove the ending precedes the start, so the worker reads still running.
  handbackWorkerTranscript(derivedWorkerPath(seed.mainT, seed.worker), seed.worker);
  recordAgentStart(SESSION, seed.worker, startAt);
  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toContain('unresolved');
  expect(r.stdout + r.stderr).toContain('still running');
  expectUnfinished(seed.key);
}, 90000);

test('criterion 2: a worker start after the latest stop refuses', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2g.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { stop: 'resumed' });
  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toContain('unresolved');
  expect(r.stdout + r.stderr).toMatch(/still running/);
  expectUnfinished(seed.key);
}, 90000);

// ============================================================================
// close-lost-stop (#865): a finished worker whose ledger holds only its
// start — or an entry with no events — closes through the one transcript
// terminal rule on every replay route. The resume guard adds: the
// transcript's terminal entry must carry a parseable timestamp strictly
// later than every ledger start, else 'still running'. Each unstamped
// fixture stays valid only where the guard never reads it (no ledger
// start). Transcripts labelled synthetic; stamps pinned to the seeded
// start `at`.
// ============================================================================

const START_AT = Date.parse('2027-01-10T12:00:00.000Z');
const TERMINAL_TS = '2027-01-10T12:00:05.000Z';
const TERMINAL_BEFORE_TS = '2027-01-10T11:59:59.000Z';

test('lost-stop c1: an unbound record whose ledger holds only its start completes on a handback transcript and closes the phase', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-ls-c1a.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]));
  completePassedBatch(['u1'], manifest);
  const seed = seedLostReceipt(['u2'], manifest, { stop: 'none', taskId: 'task-ls-c1a' });
  handbackWorkerTranscript(derivedWorkerPath(seed.mainT, seed.worker), seed.worker, TERMINAL_TS);
  recordAgentStart(SESSION, seed.worker, START_AT);
  writeFactsLog(seed.handoff, [{ unit_id: 'u2', result: 'done' }]);

  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');

  const after = dispatches()[seed.key];
  expect(after.agent_id).toBe(seed.worker);
  expect(after.task_id).toBe('task-ls-c1a');
  expect(after.claimed_at).not.toBeUndefined();
  expect(after.completion_outcome).toBe('passed');

  const manifestDir = path.dirname(path.join(TEMP_ROOT, manifest.slice(1)));
  expect(unitStatus(manifestDir, { unit_id: 'u2' })).toBe('complete');

  const close = advance(['--from', 'units', '--manifest', manifest]);
  expect(close.status, close.stdout + close.stderr).toBe(0);
  expect(close.stdout + close.stderr).toContain('units -> done');
}, 90000);

test.each(['handback', 'final reply'] as const)('lost-stop c1: a claimed start-only record completes on a %s', (ending) => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-ls-c1b.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]));
  completePassedBatch(['u1'], manifest);
  const seed = seedLostReceipt(['u2'], manifest, { stop: 'none' });
  const wt: string = ending === 'handback'
    ? derivedWorkerPath(seed.mainT, seed.worker)
    : workerTranscript(seed.worker, 'done', TERMINAL_TS);
  if (ending === 'handback') handbackWorkerTranscript(wt, seed.worker, TERMINAL_TS);
  recordAgentStart(SESSION, seed.worker, START_AT);
  writeFactsLog(seed.handoff, [{ unit_id: 'u2', result: 'done' }]);
  setHookField((s: any) => {
    const record = s.skill_dispatches[seed.key];
    record.agent_id = seed.worker;
    record.forked = true;
    record.claimed_at = Date.now() - 600_001;
    record.suspended_stop = { at: START_AT - 1, agent_transcript_path: wt, last_assistant_message: 'done' };
  });

  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(dispatches()[seed.key].completion_outcome).toBe('passed');

  const manifestDir = path.dirname(path.join(TEMP_ROOT, manifest.slice(1)));
  expect(unitStatus(manifestDir, { unit_id: 'u2' })).toBe('complete');

  const close = advance(['--from', 'units', '--manifest', manifest]);
  expect(close.status, close.stdout + close.stderr).toBe(0);
  expect(close.stdout + close.stderr).toContain('units -> done');
}, 90000);

test.each(['unbound', 'claimed'] as const)('lost-stop c1: a %s start-only record completes on a never-offered final reply with a hook_cancelled trailer (#533 shape)', (binding) => {
  resetAll();
  reviewPhase();
  const manifest = writeReviewManifest('m-ls-c1c.yaml', [{ unit_id: 'site-a' }]);
  const seed = seedForkedNoLedger({ units: ['site-a'], manifestRef: manifest, taskId: 'task-ls-c1c', terminalTimestamp: TERMINAL_TS });
  recordAgentStart(SESSION, seed.worker, START_AT);
  writeFactsLog(seed.handoff, [{ unit_id: 'site-a', result: 'done' }]);
  if (binding === 'claimed') {
    const receipt = forkedReceipt(seed.worker, 'test-rendered-satellite-batch', seed.abs, seed.toolUseId);
    expect(receipt.status, receipt.stdout + receipt.stderr).toBe(0);
    expect(dispatches()[seed.key].agent_id).toBe(seed.worker);
    expect(claimDispatch(seed.key, Date.now() - 600_001)).toBe(true);
  }

  const r = runRecheck(selectorArgs('review', dispatches()[seed.key]));
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');

  const after = dispatches()[seed.key];
  expect(after.agent_id).toBe(seed.worker);
  expect(after.completion_outcome).toBe('passed');

  const manifestDir = path.dirname(path.join(TEMP_ROOT, manifest.slice(1)));
  expect(unitStatus(manifestDir, { unit_id: 'site-a' })).toBe('complete');

  const close = advance(['--from', 'review', '--manifest', manifest]);
  expect(close.status, close.stdout + close.stderr).toBe(0);
  expect(close.stdout + close.stderr).toContain('review -> done');
}, 90000);

test('lost-stop c1: a ledger entry with no events needs no timestamp and completes', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-ls-c1d.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]));
  completePassedBatch(['u1'], manifest);
  const seed = seedLostReceipt(['u2'], manifest, { stop: 'none' });
  // The resume guard only reads a timestamp when the ledger holds a start:
  // an empty event list leaves the unstamped terminal valid.
  handbackWorkerTranscript(derivedWorkerPath(seed.mainT, seed.worker), seed.worker);
  seedLedgerEntry({
    session_id: SESSION, agent_id: seed.worker,
    launched_agents: [], launched_shells: [], events: [], updated_at: Date.now()
  });
  writeFactsLog(seed.handoff, [{ unit_id: 'u2', result: 'done' }]);

  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  expect(dispatches()[seed.key].completion_outcome).toBe('passed');

  const manifestDir = path.dirname(path.join(TEMP_ROOT, manifest.slice(1)));
  expect(unitStatus(manifestDir, { unit_id: 'u2' })).toBe('complete');

  const close = advance(['--from', 'units', '--manifest', manifest]);
  expect(close.status, close.stdout + close.stderr).toBe(0);
  expect(close.stdout + close.stderr).toContain('units -> done');
}, 90000);

test('lost-stop c2: a start at the terminal millisecond refuses, and a start after the terminal in [start,stop,start] refuses', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-ls-c2a.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { stop: 'none' });
  handbackWorkerTranscript(derivedWorkerPath(seed.mainT, seed.worker), seed.worker, TERMINAL_TS);
  recordAgentStart(SESSION, seed.worker, Date.parse(TERMINAL_TS));
  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status, r.stdout + r.stderr).toBe(1);
  expect(r.stdout + r.stderr).toContain('still running');
  expectUnfinished(seed.key);

  resetAll();
  unitsPhase();
  const seed2 = seedLostReceipt(['u1'], manifest, { stop: 'none' });
  handbackWorkerTranscript(derivedWorkerPath(seed2.mainT, seed2.worker), seed2.worker, TERMINAL_TS);
  recordAgentStart(SESSION, seed2.worker, START_AT);
  recordAgentStop(SESSION, seed2.worker, { offer: { state: 'not-offered', detail: null }, last_assistant_message: 'done' }, Date.parse(TERMINAL_TS) - 1);
  recordAgentStart(SESSION, seed2.worker, Date.parse(TERMINAL_TS) + 1);
  const r2 = runRecheck(selectorArgs('units', dispatches()[seed2.key]));
  expect(r2.status, r2.stdout + r2.stderr).toBe(1);
  expect(r2.stdout + r2.stderr).toContain('still running');
  expectUnfinished(seed2.key);
}, 90000);

test('lost-stop c2: a start-only ledger whose transcript ends on a tool call or holds an open launch refuses', () => {
  resetAll();
  reviewPhase();
  const manifest = writeReviewManifest('m-ls-c2b.yaml', [{ unit_id: 'site-a' }]);
  const seed = seedForkedNoLedger({ units: ['site-a'], manifestRef: manifest, ending: 'tool-call' });
  recordAgentStart(SESSION, seed.worker, START_AT);
  writeFactsLog(seed.handoff, [{ unit_id: 'site-a', result: 'done' }]);
  const r = runRecheck(selectorArgs('review', dispatches()[seed.key]));
  expect(r.status, r.stdout + r.stderr).toBe(1);
  expect(r.stdout + r.stderr).toContain('unresolved');
  expect(r.stdout + r.stderr).toContain('worker transcript does not end on a handback or final reply');
  expectUnfinished(seed.key);

  resetAll();
  reviewPhase();
  const seed2 = seedForkedNoLedger({ units: ['site-a'], manifestRef: manifest, openLaunch: 'Bash' });
  recordAgentStart(SESSION, seed2.worker, START_AT);
  writeFactsLog(seed2.handoff, [{ unit_id: 'site-a', result: 'done' }]);
  const r2 = runRecheck(selectorArgs('review', dispatches()[seed2.key]));
  expect(r2.status, r2.stdout + r2.stderr).toBe(1);
  expect(r2.stdout + r2.stderr).toContain('unresolved');
  expect(r2.stdout + r2.stderr).toContain('recorded launches still open');
  expectUnfinished(seed2.key);
}, 90000);

test('lost-stop c2: a start-only ledger with an open async Agent launch refuses without binding', () => {
  resetAll();
  reviewPhase();
  const manifest: string = writeReviewManifest('m-ls-c2-agent.yaml', [{ unit_id: 'site-a' }]);
  const seed: ReturnType<typeof seedForkedNoLedger> = seedForkedNoLedger({
    units: ['site-a'], manifestRef: manifest, openLaunch: 'Agent', terminalTimestamp: TERMINAL_TS
  });
  recordAgentStart(SESSION, seed.worker, START_AT);
  writeFactsLog(seed.handoff, [{ unit_id: 'site-a', result: 'done' }]);

  const r: ReturnType<typeof runRecheck> = runRecheck(selectorArgs('review', dispatches()[seed.key]));
  expect(r.status, r.stdout + r.stderr).toBe(1);
  expect(r.stdout + r.stderr).toContain('recorded launches still open: Agent child toolu-ffr-launch');
  expect(dispatches()[seed.key].agent_id).toBeUndefined();
  expectUnfinished(seed.key);
}, 90000);

test('lost-stop c2: a ledger event appended between the judged read and the write refuses the bind-claim', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-ls-c2d.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { stop: 'none' });
  recordAgentStart(SESSION, seed.worker, START_AT);

  const record = dispatches()[seed.key];
  const expected = {
    session_id: record.session_id,
    opened_at: record.opened_at,
    tool_use_id: record.tool_use_id,
    agent_id: seed.worker,
    judged_latest_event_index: 0,
    claimed_at: record.claimed_at,
    completed_at: record.completed_at
  };

  // A stop appended after the judged read moved the last event position.
  pushLedgerEvent(SESSION, seed.worker, { kind: 'stop', at: START_AT + 5, outcome: 'terminal' });
  const write = bindAndClaimDispatchAttempt(seed.key, expected);
  expect(write.status).toBe('rejected');
  expect(write.reason).toContain('ledger advanced');

  // The no-append arm: the same judged position binds and claims.
  const seed2 = seedLostReceipt(['u1'], manifest, { stop: 'none' });
  recordAgentStart(SESSION, seed2.worker, START_AT);
  const record2 = dispatches()[seed2.key];
  const write2 = bindAndClaimDispatchAttempt(seed2.key, {
    session_id: record2.session_id,
    opened_at: record2.opened_at,
    tool_use_id: record2.tool_use_id,
    agent_id: seed2.worker,
    judged_latest_event_index: 0,
    claimed_at: record2.claimed_at,
    completed_at: record2.completed_at
  });
  expect(write2.status, JSON.stringify(write2)).toBe('bound-claimed');
  expect(dispatches()[seed2.key].agent_id).toBe(seed2.worker);
}, 90000);

test('lost-stop c2: a resumed worker racing the claim keeps its claim atomic and keeps the concurrent stop evidence', async () => {
  // B check.review F1/F6 (#865): a file-mode SubagentStart that publishes
  // after the judged position read must never share a window where a
  // stale claim is observable. The start hook is spawned inside the
  // mutation; the claim must commit before that start can publish, and a
  // real SubagentStop run at the claim's first visible instant must keep
  // the suspension evidence it writes. Under the old publish-then-revert
  // repair the stop judged the stale binding and the revert deleted its
  // suspension.
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-ls-c2f.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { stop: 'none' });
  recordAgentStart(SESSION, seed.worker, START_AT);
  convertForTest();

  const offeredTranscript = path.join(TEMP_ROOT, '.temp', nextId('offered-worker') + '.jsonl');
  fs.mkdirSync(path.dirname(offeredTranscript), { recursive: true });
  fs.writeFileSync(offeredTranscript, [
    JSON.stringify(forkPromptEntry(seed.worker, SESSION)),
    JSON.stringify({
      type: 'user', isMeta: true, agentId: seed.worker, sessionId: SESSION,
      message: { role: 'user', content: 'Your final report is delivered through SubagentHandback' }
    })
  ].join('\n') + '\n');

  const record = dispatches()[seed.key];
  let startProc: { exited: Promise<number> } | undefined;
  const restoreBindProbe = setBindClaimProbe(() => {
    startProc = Bun.spawn({
      cmd: ['bun', START_HOOK],
      stdin: new Blob([JSON.stringify({ session_id: SESSION, agent_id: seed.worker })]),
      env: childEnv(),
      cwd: TEMP_ROOT,
      stdout: 'ignore',
      stderr: 'ignore'
    });
  });
  let claimSeen: { agent_id?: string; claimed_at?: number } | undefined;
  const restoreVisibleProbe = setClaimVisibleProbe(() => {
    // An independent reader sees whatever is durable right now; the real
    // stop hook then runs exactly as it would in production.
    const visible = readHookState(true).skill_dispatches?.[seed.key];
    claimSeen = { agent_id: visible?.agent_id, claimed_at: visible?.claimed_at };
    // Wait for the spawned start's fact before judging publication order.
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline
      && !(readLedgerForTest(SESSION, seed.worker)?.events.length === 2)) {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
    const stop = stopAgent(seed.worker, { agent_transcript_path: offeredTranscript });
    expect(stop.status, String(stop.stdout) + String(stop.stderr)).toBe(0);
  });
  let write: ReturnType<typeof bindAndClaimDispatchAttempt> | undefined;
  try {
    write = bindAndClaimDispatchAttempt(seed.key, {
      session_id: record.session_id,
      opened_at: record.opened_at,
      tool_use_id: record.tool_use_id,
      agent_id: seed.worker,
      judged_latest_event_index: 0,
      claimed_at: record.claimed_at,
      completed_at: record.completed_at
    });
  } finally {
    restoreBindProbe();
    restoreVisibleProbe();
  }
  expect(startProc).toBeDefined();
  expect(await startProc!.exited).toBe(0);
  // The start scheduled after the judged read published only after the
  // claim committed, so the claim stands and the stop that observed the
  // durable claim keeps its evidence.
  expect(claimSeen?.agent_id).toBe(seed.worker);
  expect(claimSeen?.claimed_at).toBeDefined();
  expect(write?.status).toBe('bound-claimed');
  const after = dispatches()[seed.key];
  expect(after.agent_id).toBe(seed.worker);
  expect(after.claimed_at).toBeDefined();
  expect(after.suspended_stop, 'the concurrent stop evidence survived the claim').toBeDefined();
  const events = readLedgerForTest(SESSION, seed.worker)?.events.map((e) => e.kind) ?? [];
  expect(events).toEqual(['start', 'start', 'stop']);
}, 120000);

test('lost-stop c2: a claim waiting on the state lock holds no append lock; a live resume refuses the stale read', async () => {
  // B check.review round 4 F1 (#865): a claimant that held the append
  // lock while it waited on the state lock blocked the resumed worker's
  // SubagentStart past its 3 s deadline, then claimed on a superseded
  // read. The real hook must publish inside its deadline while the
  // claimant waits, and the claimant must refuse once it owns the lock.
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-ls-c2g.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { stop: 'none' });
  recordAgentStart(SESSION, seed.worker, START_AT);
  convertForTest();

  const record = dispatches()[seed.key];
  const expected = {
    session_id: record.session_id,
    opened_at: record.opened_at,
    tool_use_id: record.tool_use_id,
    agent_id: seed.worker,
    judged_latest_event_index: 0,
    claimed_at: record.claimed_at,
    completed_at: record.completed_at
  };
  const locker = spawn('bun', [path.join(SOURCE_ROOT, '.claude/hooks/tests/fixtures/agent-ledger/lock-holder.ts')], {
    env: childEnv(), cwd: TEMP_ROOT, stdio: ['ignore', 'pipe', 'inherit']
  });
  await new Promise<void>((resolve) => locker.stdout.on('data', () => resolve()));
  const claimant = spawn('bun', [
    path.join(SOURCE_ROOT, '.claude/hooks/tests/fixtures/agent-ledger/claim-attempt.ts'),
    seed.key, JSON.stringify(expected)
  ], { env: childEnv(), cwd: TEMP_ROOT, stdio: ['ignore', 'pipe', 'inherit'] });
  let claimantOut = '';
  claimant.stdout.on('data', (d) => { claimantOut += d; });

  const stateLock = path.join(orchestratorDir(), '.hook-state.json.lock');
  try {
    // The claimant is queued on the state lock; the real resume must
    // still publish inside the SubagentStart deadline. A claimant
    // holding the append lock through its 5 s state-lock wait keeps the
    // hook waiting past it.
    const start = runHook(START_HOOK, { session_id: SESSION, agent_id: seed.worker }, 4000);
    expect(start.error, `SubagentStart ran inside its deadline: ${start.error ?? ''}`).toBeUndefined();
    expect(start.status, String(start.stdout) + String(start.stderr)).toBe(0);
    const events = readLedgerForTest(SESSION, seed.worker)?.events.map((e) => e.kind) ?? [];
    expect(events, 'the resumed start published while the claimant waited').toEqual(['start', 'start']);
  } finally {
    // The killed holder leaves its lock file; removing it frees the
    // claimant's pending acquisition so the verdict runs.
    locker.kill('SIGKILL');
    fs.rmSync(stateLock, { force: true });
  }
  expect(await new Promise<number>((resolve) => claimant.on('exit', (code) => resolve(code ?? 1)))).toBe(0);
  expect(claimantOut, claimantOut).toContain('status=rejected');
  expect(claimantOut).toContain('ledger advanced');
  const after = dispatches()[seed.key];
  expect(after.agent_id).toBeUndefined();
  expect(after.claimed_at).toBeUndefined();
}, 90000);

test('lost-stop c2: backup recovery during cleanup never cycles the locks and never drops the pinned ledger', async () => {
  // B check.review round 5 F10 (#865): the claimant holds hook state
  // then takes the append lock, while a recorder's cleanup turn holds
  // the append lock and its backup-recovery write once waited on hook
  // state — the reverse order, a live cycle. The recovery write timed
  // out, the sweep read fell back to empty state, and the quiet ledger
  // still named by the dispatch in the valid backup was deleted. The
  // preloads gate both processes: the claimant holds state while the
  // recorder reaches its state read under the append lock.
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-ls-c2h.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { stop: 'none' });
  recordAgentStart(SESSION, seed.worker, START_AT);
  convertForTest();
  ageSessionFiles(SESSION, Date.now() - 3_601_000);
  expireCleanupClaims(Date.now() - 3_601_000);

  // Capture the claim facts before corrupting: any test-process state
  // read after this point runs backup recovery and, on a cyclic head,
  // heals the primary before the spawned processes see it.
  const record = dispatches()[seed.key];
  const expected = {
    session_id: record.session_id,
    opened_at: record.opened_at,
    tool_use_id: record.tool_use_id,
    agent_id: seed.worker,
    judged_latest_event_index: 0,
    claimed_at: record.claimed_at,
    completed_at: record.completed_at
  };
  const statePath = path.join(orchestratorDir(), '.hook-state.json');
  fs.copyFileSync(statePath, statePath + '.bak');
  fs.writeFileSync(statePath, '{"corrupt"');
  const markDir = path.join(TEMP_ROOT, '.temp', nextId('f10-marks'));
  fs.mkdirSync(markDir, { recursive: true });
  const waitMark = (name: string, label: string): Promise<void> => new Promise((resolve, reject) => {
    const deadline = setTimeout(() => reject(new Error(label)), 20000);
    const poll = setInterval(() => {
      if (fs.existsSync(path.join(markDir, name))) {
        clearInterval(poll);
        clearTimeout(deadline);
        resolve();
      }
    }, 5);
  });

  const fixtures = path.join(SOURCE_ROOT, '.claude/hooks/tests/fixtures/agent-ledger');
  const env = (extra: Record<string, string>): NodeJS.ProcessEnv => ({
    ...childEnv(),
    F10_MARK_DIR: markDir,
    ...extra
  });
  const exitOf = (proc: import('child_process').ChildProcess): Promise<number> => new Promise((resolve) => proc.on('exit', (code) => resolve(code ?? 1)));
  const claimant = spawn('bun', [
    '--preload', path.join(fixtures, 'f10-claimant-preload.ts'),
    path.join(fixtures, 'claim-attempt.ts'),
    seed.key, JSON.stringify(expected)
  ], { env: env({ F10_STATE_PATH: statePath, F10_STATE_LOCK: statePath + '.lock' }), cwd: TEMP_ROOT, stdio: ['ignore', 'pipe', 'inherit'] });
  let claimantOut = '';
  claimant.stdout.on('data', (d) => { claimantOut += d; });
  const claimantExit = exitOf(claimant);
  await waitMark('claimant-held', 'claimant never reached its in-lock state read');

  const stopProc = spawn('bun', [
    '--preload', path.join(fixtures, 'f10-stop-preload.ts'),
    STOP_HOOK
  ], { env: env({ F10_STATE_PATH: statePath, F10_STATE_LOCK: statePath + '.lock' }), cwd: TEMP_ROOT, stdio: ['pipe', 'pipe', 'inherit'] });
  let stopOut = '';
  stopProc.stdout.on('data', (d) => { stopOut += d; });
  const stopExit = exitOf(stopProc);
  stopProc.stdin.write(JSON.stringify({
    hook_event_name: 'SubagentStop',
    session_id: 'sess-f10stop',
    agent_id: 'w-stop',
    agent_type: 'worker',
    last_assistant_message: 'done'
  }));
  stopProc.stdin.end();
  await waitMark('sweep-reading', 'cleanup never reached its state read');

  // Release the reader first. On a cyclic head its recovery write
  // escalates into the state lock (the EEXIST attempts) while the
  // claimant still waits at its gate; on a repaired head no such write
  // runs. The claimant is released once the escalation is observed —
  // or when none can still appear — so the reverse-order wait is
  // deterministic instead of a race against its own persist.
  fs.writeFileSync(path.join(markDir, 'go-read'), '');
  const attemptsLog = path.join(markDir, 'attempts.log');
  const escalationDeadline = Date.now() + 1500;
  for (;;) {
    const attempts = fs.existsSync(attemptsLog) ? fs.readFileSync(attemptsLog, 'utf8') : '';
    if (attempts.includes('lock-write-EEXIST') || Date.now() > escalationDeadline) break;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  const goAt = Date.now();
  fs.writeFileSync(path.join(markDir, 'go'), '');

  const stopCode = await Promise.race([stopExit, new Promise<number>((resolve) => setTimeout(() => resolve(-1), 20000))]);
  expect(stopCode, `stop exited ${stopCode}: ${stopOut}`).toBe(0);
  const claimantCode = await Promise.race([claimantExit, new Promise<number>((resolve) => setTimeout(() => resolve(-1), 20000))]);
  const clog = path.join(markDir, 'claimant.log');
  console.log('DBG rec:', fs.existsSync(attemptsLog) ? fs.readFileSync(attemptsLog, 'utf8') : 'none', 'cla:', fs.existsSync(clog) ? fs.readFileSync(clog, 'utf8') : 'none', 'elapsed:', Date.now() - goAt);
  expect(claimantCode, `claimant exited ${claimantCode}: ${claimantOut}`).toBe(0);
  expect(Date.now() - goAt, 'the claimant finished without waiting out a recovery-write lock timeout').toBeLessThan(4500);
  const entry = readLedgerForTest(SESSION, seed.worker);
  expect(entry?.events.map((e) => e.kind), 'the ledger named by the dispatch in the backup survived cleanup').toEqual(['start']);
  expect(dispatches()[seed.key]).toBeDefined();
}, 120000);

test('lost-stop c3: closing the first attempt after a second attempt passed keeps units complete and closes the phase', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-ls-c3.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]));
  const seed = seedLostReceipt(['u2'], manifest, { stop: 'none' });
  handbackWorkerTranscript(derivedWorkerPath(seed.mainT, seed.worker), seed.worker, TERMINAL_TS);
  recordAgentStart(SESSION, seed.worker, START_AT);
  writeFactsLog(seed.handoff, [{ unit_id: 'u2', result: 'done' }]);
  // The second attempt over the same units passes first.
  completePassedBatch(['u1', 'u2'], manifest);

  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');

  const manifestDir = path.dirname(path.join(TEMP_ROOT, manifest.slice(1)));
  expect(unitStatus(manifestDir, { unit_id: 'u1' })).toBe('complete');
  expect(unitStatus(manifestDir, { unit_id: 'u2' })).toBe('complete');

  const close = advance(['--from', 'units', '--manifest', manifest]);
  expect(close.status, close.stdout + close.stderr).toBe(0);
  expect(close.stdout + close.stderr).toContain('units -> done');
}, 90000);

test('criterion 2: a suspended latest stop with launched shells and no task snapshot refuses', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2h.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { stop: 'suspended-shells-no-snapshot' });
  const held = pendingStops()[SESSION + ':' + seed.worker];
  expect(held).toBeDefined();
  expect(held.background_tasks).toBeUndefined();
  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toMatch(/refused|unresolved/);
  expect(r.stdout + r.stderr).toContain('task snapshot');
  expectUnfinished(seed.key);
  expect(pendingStops()[SESSION + ':' + seed.worker]).toBeDefined();

  // Bound variant, today's hole: a bound, unclaimed suspended record whose
  // suspended_stop carries no task snapshot still refuses — the shell list
  // is never judged empty.
  const seed2 = seedLostReceipt(['u1'], manifest, { boundTo: 'agent-bound-shell' });
  recordAgentStart(SESSION, 'agent-bound-shell');
  recordShellLaunch(SESSION, 'agent-bound-shell', 'shell-lrr-2');
  const boundWorkerT = workerTranscript('agent-bound-shell');
  pushLedgerEvent(SESSION, 'agent-bound-shell', { kind: 'stop', at: Date.now(), outcome: 'suspended' });
  setHookField((s: any) => {
    s.skill_dispatches[seed2.key].suspended_stop = {
      at: Date.now(), agent_transcript_path: boundWorkerT, last_assistant_message: 'waiting', conditions: [{ kind: 'shell-running', id: 'shell-lrr-2', detail: 'background shell shell-lrr-2 still running' }]
    };
  });
  const r2 = runRecheck(selectorArgs('units', dispatches()[seed2.key]));
  expect(r2.status).toBe(1);
  expect(r2.stdout + r2.stderr).toContain('task snapshot');
  expectUnfinished(seed2.key);
  expect(dispatches()[seed2.key].agent_id).toBe('agent-bound-shell');
}, 90000);

test('criterion 2: a receipt naming a different worker than the bound agent refuses', () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2i.json', [{ unit_id: 'u1', path: 'u1.txt' }]));
  const seed = seedLostReceipt(['u1'], manifest, { boundTo: 'agent-other', receiptAgent: 'agent-receipt-b' });
  // The bound agent's terminal stop lands straight on the ledger: the live
  // stop hook would complete the record before the recheck could refuse.
  recordAgentStart(SESSION, 'agent-other');
  recordAgentStop(SESSION, 'agent-other', { offer: { state: 'not-offered', detail: null }, last_assistant_message: 'done' });
  const r = runRecheck(selectorArgs('units', dispatches()[seed.key]));
  expect(r.status).toBe(1);
  expect(r.stdout + r.stderr).toMatch(/refused|unresolved/);
  expect(r.stdout + r.stderr).toContain('another agent');
  expectUnfinished(seed.key);
  expect(dispatches()[seed.key].agent_id).toBe('agent-other');
}, 90000);

test('criterion 2: a second completer adds nothing — sequential and concurrent', async () => {
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2j.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]));
  completePassedBatch(['u1'], manifest);
  const seed = seedLostReceipt(['u2'], manifest, { stop: 'held-terminal' });
  writeFactsLog(seed.handoff, [{ unit_id: 'u2', result: 'done' }]);
  const selector = selectorArgs('units', dispatches()[seed.key]);

  // Sequential: the completed record refuses.
  expect(runRecheck(selector).status).toBe(0);
  const second = runRecheck(selector);
  expect(second.status).toBe(1);
  expect(second.stdout + second.stderr).toContain('completion already passed');
  expect(dispatches()[seed.key].completion_outcome).toBe('passed');

  // Concurrent pair on a fresh lost record: exactly one completes.
  const seed2 = seedLostReceipt(['u2'], manifest, { stop: 'held-terminal' });
  writeFactsLog(seed2.handoff, [{ unit_id: 'u2', result: 'done' }]);
  const selector2 = selectorArgs('units', dispatches()[seed2.key]);
  const run = () => new Promise<{ status: number | null; stdout: string; stderr: string }>((resolve) => {
    const child = spawn('bun', [RECHECK, ...selector2], { env: childEnv(), cwd: TEMP_ROOT });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => { stdout += d.toString(); });
    child.stderr.on('data', (d: Buffer) => { stderr += d.toString(); });
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
  const [a, b] = await Promise.all([run(), run()]);
  const statuses = [a.status, b.status].sort();
  expect(statuses, a.stdout + a.stderr + ' | ' + b.stdout + b.stderr).toEqual([0, 1]);
  expect(dispatches()[seed2.key].completion_outcome).toBe('passed');
}, 120000);

// ============================================================================
// forked-final-reply (Tamdoma/tamdoma-framework#533): a never-bound forked
// attempt whose receipt AND SubagentStop writes were both lost has no
// agent_lifecycle entry; the no-ledger route accepts the worker's own
// end_turn final reply as the terminal when the worker was never offered a
// handback. Offered/unknown/ended/tool-call/open-launch still refuse.
// Synthetic transcripts, labelled.
// ============================================================================

const OPUS_PIN = { model: 'claude-opus-5-5', effort: 'medium' };
const ffrSha = (s: string): string => require('crypto').createHash('sha256').update(s).digest('hex');

// Schema-valid site review (shape copied from unit-outcomes.test.ts's
// writeSiteReview): rendered-review units need it under domainCheck.
function writeSiteReviewJson(file: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({
    _schema_version: '1.0.0',
    site_id: 'site-a',
    build_record_hash: ffrSha('build'),
    dist_tree_hash: ffrSha('dist'),
    capture_manifest_hash: ffrSha('capture'),
    review_session_id: 'sess-1',
    p1: [{ url_path: '/', width: 360, state: 'default', result: 'pass', evidence: [] }],
    result: 'pass',
    findings: []
  }, null, 2) + '\n');
}

// The manifest a rendered-review batch closes on: unit paths resolve under
// the manifest dir (output_dir '' → envelope dir), one review artifact
// planted per unit. Returns the spec-ref the handoff names.
function writeReviewManifest(name: string, units: Array<{ unit_id: string }>): string {
  const dir = path.join(TEST_SPEC_ROOT, 'testing', 'manifests');
  fs.mkdirSync(dir, { recursive: true });
  const abs = path.join(dir, name);
  const lines = [
    'blueprint: test-ffr-rendered',
    'output_dir: ' + dir,
    'units:',
    ...units.flatMap((unit) => [
      '  - unit_id: ' + unit.unit_id,
      '    path: ' + unit.unit_id + '/08-review/site-review.json',
      '    status: pending',
    ]),
  ];
  fs.writeFileSync(abs, lines.join('\n') + '\n');
  for (const unit of units) {
    writeSiteReviewJson(path.join(dir, unit.unit_id, '08-review', 'site-review.json'));
  }
  return specRef(abs);
}

interface FfrTranscriptOpts {
  ending?: 'final-reply' | 'handback' | 'tool-call' | 'ended';
  offer?: 'none' | 'offered' | 'unknown';
  openLaunch?: 'Agent' | 'Bash';
  hookTrailer?: boolean;
  lastText?: string;
  // Stamps the terminal entry for the resume guard — required whenever the
  // seeded ledger holds a start (the lost-stop leaf's start-only cases).
  terminalTimestamp?: string;
}

// Synthetic pinned worker transcript (labelled synthetic), written at the
// path deriveAgentTranscriptPath resolves for the never-bound record:
// <caller dir>/<session>/subagents/agent-<agent>.jsonl. The default shape
// reproduces #533: an end_turn final reply, a hook_cancelled SubagentStop
// attachment trailer, and no handback offer anywhere.
function ffrWorkerTranscript(dest: string, agentId: string, opts: FfrTranscriptOpts = {}): void {
  const ending = opts.ending ?? 'final-reply';
  const lines: Array<Record<string, unknown>> = [forkPromptEntry(agentId, SESSION)];
  if (opts.offer === 'offered') {
    lines.push({
      type: 'user', isMeta: true, agentId, sessionId: SESSION,
      message: { role: 'user', content: 'Your final report is delivered through SubagentHandback' }
    });
  } else if (opts.offer === 'unknown') {
    lines.push({
      type: 'user', isMeta: true, agentId: 'agent-ffr-other', sessionId: SESSION,
      message: { role: 'user', content: 'Your final report is delivered through SubagentHandback' }
    });
  }
  if (opts.openLaunch !== undefined) {
    const input: { prompt: string; run_in_background: true } | { command: string; run_in_background: true } = opts.openLaunch === 'Agent'
      ? { prompt: 'Review the draft', run_in_background: true }
      : { command: 'sleep 30', run_in_background: true };
    lines.push({
      type: 'assistant', agentId, sessionId: SESSION, version: '2.1.295', effort: OPUS_PIN.effort,
      message: { role: 'assistant', model: OPUS_PIN.model, stop_reason: null,
        content: [{ type: 'tool_use', id: 'toolu-ffr-launch', name: opts.openLaunch, input }] }
    });
  }
  if (ending === 'handback') {
    const hb = nextId('toolu-ffr-hb');
    lines.push(
      { type: 'assistant', agentId, sessionId: SESSION, version: '2.1.295', effort: OPUS_PIN.effort,
        message: { role: 'assistant', model: OPUS_PIN.model, stop_reason: 'tool_use',
          content: [{ type: 'tool_use', id: hb, name: 'SubagentHandback', input: { message: opts.lastText ?? 'done' } }] } },
      { type: 'user', agentId, sessionId: SESSION, toolEndsTurn: true,
        toolUseResult: { success: true, message: 'Report delivered to your caller.' },
        message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: hb, content: 'Report delivered to your caller.' }] } }
    );
  } else if (ending === 'tool-call') {
    lines.push({
      type: 'assistant', agentId, sessionId: SESSION, version: '2.1.295', effort: OPUS_PIN.effort,
      message: { role: 'assistant', model: OPUS_PIN.model, stop_reason: 'tool_use',
        content: [{ type: 'tool_use', id: 'toolu-ffr-read', name: 'Read', input: { file_path: '/x' } }] }
    });
  } else if (ending === 'ended') {
    lines.push({
      type: 'assistant', agentId, sessionId: SESSION, version: '2.1.295', effort: OPUS_PIN.effort,
      message: { role: 'assistant', model: OPUS_PIN.model, stop_reason: 'max_tokens',
        content: [{ type: 'text', text: 'truncated run' }] }
    });
  } else {
    lines.push({
      type: 'assistant', agentId, sessionId: SESSION, version: '2.1.295', effort: OPUS_PIN.effort,
      ...(opts.terminalTimestamp !== undefined ? { timestamp: opts.terminalTimestamp } : {}),
      message: { role: 'assistant', model: OPUS_PIN.model, stop_reason: 'end_turn',
        content: [{ type: 'text', text: opts.lastText ?? 'done' }] }
    });
  }
  if (opts.hookTrailer !== false) {
    lines.push({
      type: 'attachment', agentId, sessionId: SESSION,
      attachment: { type: 'hook_cancelled', hookName: 'SubagentStop', hookEvent: 'SubagentStop', content: 'cancelled' }
    });
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, lines.map((line) => JSON.stringify(line)).join('\n') + '\n');
}

interface FfrSeedOpts extends FfrTranscriptOpts {
  units: string[];
  manifestRef: string;
  taskId?: string;
  writeWorkerTranscript?: boolean;
}

// The #533 attempt: the real pretool admission runs (record carries
// session_id, tool_use_id, transcript_path, admission_position and the
// skill's expected pin), the caller transcript keeps the forked receipt,
// and the worker's only surviving record is its own transcript at the
// derived path — the PostToolUse:Skill receipt write and the SubagentStop
// write were both lost, so no agent_id, no ledger entry, no pending stop.
function seedForkedNoLedger(opts: FfrSeedOpts) {
  const h = phaseHandoff('test-rendered-satellite-batch', 'review', opts.units, opts.manifestRef, 'test-ffr-rendered');
  const toolUseId = nextId('tu');
  const worker = nextId('agent');
  const mainT = callerTranscript(toolUseId);
  admit('test-rendered-satellite-batch', h.abs, toolUseId, { transcript_path: mainT });
  fs.appendFileSync(mainT, JSON.stringify(receiptLine(toolUseId, worker, { taskId: opts.taskId })) + '\n');
  const wt = path.join(path.dirname(mainT), SESSION, 'subagents', 'agent-' + worker + '.jsonl');
  if (opts.writeWorkerTranscript !== false) {
    ffrWorkerTranscript(wt, worker, opts);
  }
  return { abs: h.abs, handoff: h.handoff, key: dispatchKey(h.abs), worker, toolUseId, mainT };
}

function expectNoLedger(key: string, worker: string): void {
  const record = dispatches()[key];
  expect(record.agent_id).toBeUndefined();
  expect(record.claimed_at).toBeUndefined();
  expect(record.completed_at).toBeUndefined();
  expect(record.completion_outcome).toBeUndefined();
  expect(readLedgerForTest(SESSION, worker)).toBeUndefined();
  expect(pendingStops()[SESSION + ':' + worker]).toBeUndefined();
}

test('forked-final-reply criterion 1: a no-ledger forked attempt ending on a final reply completes and closes the phase', () => {
  // --step completes the single open attempt.
  resetAll();
  reviewPhase();
  const manifest = writeReviewManifest('m-ffr-c1.yaml', [{ unit_id: 'site-a' }]);
  const seed = seedForkedNoLedger({ units: ['site-a'], manifestRef: manifest, taskId: 'task-ffr-r11' });
  writeFactsLog(seed.handoff, [{ unit_id: 'site-a', result: 'done' }]);
  expectNoLedger(seed.key, seed.worker);

  const r = runRecheck(['--step', 'review']);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');

  const after = dispatches()[seed.key];
  expect(after.agent_id).toBe(seed.worker);
  expect(after.task_id).toBe('task-ffr-r11');
  expect(after.forked).toBe(true);
  expect(after.claimed_at).not.toBeUndefined();
  expect(after.completed_at).not.toBeUndefined();
  expect(after.completion_outcome).toBe('passed');

  // The exact selector completes a second attempt before the phase closes;
  // a repeated selector prints 'completion already passed' (criterion 3's
  // spot check).
  const seed2 = seedForkedNoLedger({ units: ['site-a'], manifestRef: manifest });
  writeFactsLog(seed2.handoff, [{ unit_id: 'site-a', result: 'done' }]);
  expectNoLedger(seed2.key, seed2.worker);
  const sel = runRecheck(selectorArgs('review', dispatches()[seed2.key]));
  expect(sel.status, sel.stdout + sel.stderr).toBe(0);
  expect(sel.stdout + sel.stderr).toContain('completed');
  const again = runRecheck(selectorArgs('review', dispatches()[seed2.key]));
  expect(again.status).toBe(1);
  expect(again.stdout + again.stderr).toContain('completion already passed');

  const manifestDir = path.dirname(path.join(TEMP_ROOT, manifest.slice(1)));
  expect(unitStatus(manifestDir, { unit_id: 'site-a' })).toBe('complete');

  const close = advance(['--from', 'review', '--manifest', manifest]);
  expect(close.status, close.stdout + close.stderr).toBe(0);
  expect(close.stdout + close.stderr).toContain('review -> done');
}, 120000);

function expectRefused(label: string, reason: string, opts: Omit<FfrSeedOpts, 'units' | 'manifestRef'>): void {
  resetAll();
  reviewPhase();
  const manifest = writeReviewManifest('m-ffr-' + nextId('c2') + '.yaml', [{ unit_id: 'site-a' }]);
  const seed = seedForkedNoLedger({ units: ['site-a'], manifestRef: manifest, ...opts });
  writeFactsLog(seed.handoff, [{ unit_id: 'site-a', result: 'done' }]);
  expectNoLedger(seed.key, seed.worker);
  const r = runRecheck(selectorArgs('review', dispatches()[seed.key]));
  expect(r.status, label + ': ' + r.stdout + r.stderr).toBe(1);
  expect(r.stdout + r.stderr, label).toContain('unresolved');
  expect(r.stdout + r.stderr, label).toContain(reason);
  expectUnfinished(seed.key);
  expect(readLedgerForTest(SESSION, seed.worker)).toBeUndefined();
}

test('forked-final-reply criterion 2: an offered worker without a handback stays unresolved', () => {
  expectRefused('offered', 'worker was offered SubagentHandback and has not handed back', { offer: 'offered' });
}, 90000);

test('forked-final-reply criterion 2: an unattributed offer entry stays unresolved', () => {
  expectRefused('unattributed offer entry', 'handback offer evidence unreadable', { offer: 'unknown' });
}, 90000);

test('forked-final-reply criterion 2: an unreadable worker transcript stays unresolved', () => {
  expectRefused('unreadable transcript', 'handback offer evidence unreadable', { writeWorkerTranscript: false });
}, 90000);

test('forked-final-reply criterion 2: a transcript ending on a tool call stays unresolved', () => {
  expectRefused('tool call', 'worker transcript does not end on a handback or final reply', { ending: 'tool-call' });
}, 90000);

test('forked-final-reply criterion 2: a harness-ended transcript stays unresolved', () => {
  expectRefused('ended', 'worker transcript ended without a final reply or handback', { ending: 'ended' });
}, 90000);

test('forked-final-reply criterion 2: an open background launch stays unresolved', () => {
  expectRefused('open launch', 'recorded launches still open', { openLaunch: 'Bash' });
}, 90000);

test('B-F1: an expired direct replay refuses without replacing or claiming the attempt', () => {
  for (const bound of [false, true]) {
    resetAll();
    const h = phaseHandoff('test-lrr-haiku', 'units', [], '');
    const direct = {
      ...h.handoff,
      mode: 'direct',
      blueprint: undefined,
      phase: undefined,
      work: undefined,
      inputs: {}
    };
    fs.writeFileSync(h.abs, JSON.stringify(direct));
    const toolUseId: string = nextId('tu-direct');
    const agentId: string = nextId('agent-direct');
    const caller: string = callerTranscript(toolUseId);
    admit('test-lrr-haiku', h.abs, toolUseId, { transcript_path: caller });
    fs.appendFileSync(caller, JSON.stringify(receiptLine(toolUseId, agentId)) + '\n');
    recordAgentStart(SESSION, agentId);
    const stop = stopAgent(agentId, { agent_transcript_path: workerTranscript(agentId) });
    expect(stop.status, stop.stdout + stop.stderr).toBe(0);
    fs.writeFileSync(specRel(direct.outputs.log_path), [
      '---', 'skill: test-lrr-haiku', 'result: DONE',
      'coverage: complete', 'units: []', '---', '# log', ''
    ].join('\n'));
    const key: string = dispatchKey(h.abs);
    setHookField((state: HookStateData): void => {
      state.skill_dispatches![key].opened_at -= 3_600_001;
      if (bound) state.skill_dispatches![key].agent_id = agentId;
    });
    const before: HookStateData = hookState();
    const result = runRecheck(selectorArgs('test-lrr-haiku', before.skill_dispatches![key]));
    expect(result.status, result.stdout + result.stderr).toBe(1);
    expect(hookState()).toEqual(before);
  }
}, 90000);

// B-F2: the after-read competing-completer outcome criterion 2 names. The
// judged read is the snapshot the fork route carries into its one write;
// a live completer's claim or completion landing between that read and
// the write must be refused and left standing, recheck adding nothing.
test('criterion 2: a competing claim or completion after the judged read stands and recheck adds nothing', () => {
  const judged = (key: string, worker: string) => {
    const record = dispatches()[key];
    const entry = readLedgerForTest(SESSION, worker);
    const stopIndex = (entry?.events ?? []).map((e: { kind: string }) => e.kind).lastIndexOf('stop');
    return {
      session_id: record.session_id,
      opened_at: record.opened_at,
      tool_use_id: record.tool_use_id,
      agent_id: worker,
      judged_latest_event_index: stopIndex,
      claimed_at: record.claimed_at,
      completed_at: record.completed_at
    };
  };

  // Case 1: another completer claims between the judged read and the write.
  resetAll();
  unitsPhase();
  const manifest = specRef(writeManifest('m-lrr-c2k.json', [{ unit_id: 'u2', path: 'u2.txt' }]));
  const seed = seedLostReceipt(['u2'], manifest, { stop: 'held-terminal' });
  writeFactsLog(seed.handoff, [{ unit_id: 'u2', result: 'done' }]);
  const expected = judged(seed.key, seed.stopAgentId);
  expect(claimDispatch(seed.key)).toBe(true);
  const winnerClaim = dispatches()[seed.key].claimed_at;

  const write = bindAndClaimDispatchAttempt(seed.key, expected);
  expect(write.status).toBe('rejected');
  expect(write.reason).toContain('claimed or completed');

  const afterClaim = dispatches()[seed.key];
  expect(afterClaim.claimed_at).toBe(winnerClaim);
  expect(afterClaim.agent_id).toBeUndefined();
  expect(afterClaim.completed_at).toBeUndefined();
  expect(pendingStops()[SESSION + ':' + seed.worker]).toBeDefined();

  const refused = runRecheck(selectorArgs('units', afterClaim));
  expect(refused.status).toBe(1);
  const afterRefuse = dispatches()[seed.key];
  expect(afterRefuse.claimed_at).toBe(winnerClaim);
  expect(afterRefuse.completed_at).toBeUndefined();
  const manifestDir = path.dirname(path.join(TEMP_ROOT, manifest.slice(1)));
  expect(unitStatus(manifestDir, { unit_id: 'u2' })).not.toBe('complete');

  // Case 2: another completer claims and completes between read and write,
  // on a bound record — no bind backstop, the mutation's own check is the
  // only thing refusing the stale write.
  const seed2 = seedLostReceipt(['u2'], manifest, { stop: 'held-terminal', boundTo: 'agent-c2k-winner' });
  writeFactsLog(seed2.handoff, [{ unit_id: 'u2', result: 'done' }]);
  const expected2 = judged(seed2.key, seed2.stopAgentId);
  expect(claimDispatch(seed2.key)).toBe(true);
  finalizeDispatch(seed2.key, undefined, Date.now(), 'passed');
  const winner = dispatches()[seed2.key];

  const write2 = bindAndClaimDispatchAttempt(seed2.key, expected2);
  expect(write2.status).toBe('rejected');
  expect(write2.reason).toContain('claimed or completed');

  const refused2 = runRecheck(selectorArgs('units', winner));
  expect(refused2.status).toBe(1);
  expect(refused2.stdout + refused2.stderr).toContain('completion already passed');
  const afterDone = dispatches()[seed2.key];
  expect(afterDone.claimed_at).toBe(winner.claimed_at);
  expect(afterDone.completed_at).toBe(winner.completed_at);
  expect(afterDone.completion_outcome).toBe('passed');
  expect(afterDone.agent_id).toBe('agent-c2k-winner');
  expect(pendingStops()[SESSION + ':' + seed2.stopAgentId]).toBeDefined();
}, 90000);

// ============================================================================
// inline-dispatch-finish: an inline handoff skill's Return completes its own
// dispatch through recheck-completion's inline replay kind. No worker
// identity exists on these records — the claim is taken inside the lock and
// the landed log plus the step's gates judge the outcome. The two real
// inline skills' SKILL.md Returns are proven by function: the command each
// names runs against a seeded record.
// ============================================================================

test('inline replay: open direct record completes once through its own recheck command', () => {
  resetAll();
  const seed = seedInlineDispatch('dev-build-emdash');
  writeInlineLog(seed, 'dev-build-emdash');

  const [script, ...args] = skillReturnRecheckCommand('dev-build-emdash', 'dev-build-emdash');
  const r = runScript(script, args);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');

  const record = dispatches()[seed.key];
  expect(record.agent_id, 'no worker identity is bound').toBeUndefined();
  expect(record.claimed_at, 'inline replay claims the attempt').not.toBeUndefined();
  expect(record.completion_outcome).toBe('passed');

  const again = runScript(script, args);
  expect(again.status, again.stdout + again.stderr).toBe(1);
  expect(again.stdout + again.stderr).toContain('completion already passed');
  expect(dispatches()[seed.key].completion_outcome).toBe('passed');
}, 90000);

test('inline replay: missing log finishes killed-blocked and a landed log re-judges to passed', () => {
  resetAll();
  const seed = seedInlineDispatch('dev-build-redirects');
  const [script, ...args] = skillReturnRecheckCommand('dev-build-redirects', 'dev-build-redirects');

  const killed = runScript(script, args);
  expect(killed.status, killed.stdout + killed.stderr).toBe(1);
  expect(killed.stdout + killed.stderr).toMatch(/unresolved|blocked/);
  const killedRecord = dispatches()[seed.key];
  expect(killedRecord.completion_outcome).toBe('blocked');
  expect(killedRecord.failure_evidence ?? '', 'NO_LOG evidence').toContain('NO_LOG: returned without its log');

  writeInlineLog(seed, 'dev-build-redirects');
  const replay = runScript(script, args);
  expect(replay.status, replay.stdout + replay.stderr).toBe(0);
  expect(replay.stdout + replay.stderr).toContain('completed');
  const record = dispatches()[seed.key];
  expect(record.completion_outcome, 'blocked inline record re-judges, never replayForkCompletion').toBe('passed');

  const again = runScript(script, args);
  expect(again.status).toBe(1);
  expect(again.stdout + again.stderr).toContain('completion already passed');
}, 90000);

test('inline replay: the step gates run before the claim and unrun gates block', () => {
  resetAll();
  const seed = seedInlineDispatch('test-lrr-inline');
  writeInlineLog(seed, 'test-lrr-inline');

  const r = runRecheck(['--step', 'test-lrr-inline']);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  const runs = gateRunsFor('test-lrr-inline');
  expect(runs.map((run) => run.gateId), 'the step gate executed').toContain('log-evidence');
  expect(runs.find((run) => run.gateId === 'log-evidence')?.outcome?.kind).toBe('passed');
  expect(dispatches()[seed.key].completion_outcome).toBe('passed');
}, 90000);

test('inline replay: a plain blueprint phase completes and advances; a rerun names the unknown step', () => {
  resetAll();
  // The dispatch must open strictly after the phase entered, or progression
  // refuses it as a prior-visit record.
  inlineBpPhase('convert', 0, Date.now() - 1000);
  const seed = seedInlineDispatch('dev-build-emdash', { phase: 'convert' });
  writeInlineLog(seed, 'dev-build-emdash');

  const [script, ...args] = skillReturnRecheckCommand('dev-build-emdash', 'convert');
  const r = runScript(script, args);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
  const stateMd = fs.readFileSync(path.join(orchestratorDir(), 'state.md'), 'utf8');
  expect(stateMd, 'completion advances the plain phase').toContain('phase: review');
  expect(dispatches()[seed.key], 'advance deletes the departed phase record').toBeUndefined();

  const again = runScript(script, args);
  expect(again.status).toBe(1);
  expect(again.stdout + again.stderr).toContain("unknown step 'convert'");
}, 90000);

test('inline replay: a checkpoint phase arms the gate, keeps the record and refuses a second pass', () => {
  resetAll();
  // The dispatch must open strictly after the phase entered, or progression
  // refuses it as a prior-visit record and the gate never arms.
  inlineBpPhase('review', 1, Date.now() - 1000);
  const seed = seedInlineDispatch('dev-build-redirects', { phase: 'review' });
  writeInlineLog(seed, 'dev-build-redirects');

  const [script, ...args] = skillReturnRecheckCommand('dev-build-redirects', 'review');
  const r = runScript(script, args);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  const record = dispatches()[seed.key];
  expect(record.completion_outcome).toBe('passed');
  expect(record.completed_at).not.toBeUndefined();
  expect(hookState().checkpoint_gate, 'checkpoint gate armed').toBeDefined();

  const again = runScript(script, args);
  expect(again.status, again.stdout + again.stderr).toBe(1);
  expect(again.stdout + again.stderr).toContain('completion already passed');
  expect(dispatches()[seed.key].completion_outcome).toBe('passed');
}, 90000);

test('inline replay past one hour: direct prunes and refuses; blueprint keeps the record and completes', () => {
  // Direct mode: an admitted record aged past the one-hour TTL prunes on the
  // next strict mutation, the log write has no dispatched context and the
  // recheck names an unknown step.
  resetAll();
  const stale = seedInlineDispatch('dev-build-redirects', { openedAt: Date.now() - 3_600_001 });
  expect(claimDispatch('never-present'), 'pruning mutation sweeps the aged record').toBe(false);
  expect(dispatches()[stale.key], 'aged direct record pruned').toBeUndefined();
  // The expired window is already dead on the live-window checks; drop it so
  // the dispatch-context resolver sees what the write path sees.
  setHookField((s: any) => { delete s.active_declared_output_windows?.[stale.key]; });
  const { validateLogRoute } = require('../validation/validate-log-route') as typeof import('../validation/validate-log-route');
  const refused = validateLogRoute(stale.logAbs, '---\nskill: dev-build-redirects\nresult: DONE\ncoverage: complete\n---\n\n# log\n');
  expect(refused.allowed, 'log write refused with no dispatched context: ' + (refused.message ?? '')).toBe(false);
  expect(refused.message ?? '').toContain('log-facts-context-missing');
  const unknown = runRecheck(['--step', 'dev-build-redirects']);
  expect(unknown.status).toBe(1);
  expect(unknown.stdout + unknown.stderr).toContain("unknown step 'dev-build-redirects'");

  // Blueprint mode: the current-slot record is exempt from pruning, so the
  // aged run still writes its log and completes.
  resetAll();
  inlineBpPhase('convert', 0);
  const kept = seedInlineDispatch('dev-build-emdash', { phase: 'convert', openedAt: Date.now() - 3_600_001 });
  expect(claimDispatch('never-present'), 'pruning mutation keeps the current-slot record').toBe(false);
  expect(dispatches()[kept.key], 'blueprint record kept').toBeDefined();
  const allowed = validateLogRoute(kept.logAbs, '---\nskill: dev-build-emdash\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\n---\n\n# log\n');
  expect(allowed.allowed, 'log write allowed on the kept record: ' + (allowed.message ?? '')).toBe(true);
  writeInlineLog(kept, 'dev-build-emdash');
  const r = runRecheck(['--step', 'convert']);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  expect(r.stdout + r.stderr).toContain('completed');
}, 90000);
