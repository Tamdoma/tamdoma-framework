import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { forkPromptEntry } from './harness/paged-prompt';
import { afterAll, expect, test } from 'bun:test';

/**
 * gate-runs-outside-hooks Criterion Tests
 *
 * Spawned-contract coverage of the gate split: no hook path executes a gate
 * script; the gate-runner command executes missing gates and stamps
 * attempt-bound GateRun records; every completion consumes only runs bound
 * to its own attempt (session, window_key, opened_at) and records missing
 * gates as unrun unknown problems naming an executable recovery command.
 *
 * Fixture skills: test-gate-plain (unpinned, completes at PostToolUse) and
 * test-gate-pinned (effort-pinned, defers into pending_inline_completions),
 * each carrying verification-gates.json whose blocking scripts write marker
 * files under GATE_MARK_DIR — the observable for "the gate script ran".
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-runs-outside-hooks-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const MARK_DIR = path.join(TEMP_ROOT, '.temp', 'gate-marks');

const PLAIN = 'test-gate-plain';
const PINNED = 'test-gate-pinned';
const ROUTED = 'test-gate-routed';
const BARE = 'test-gate-bare';

const {
  invalidateCache,
  readHookState,
  mutateHookStateStrict
} = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const { normalizeRepoRelative, resetWorkspaceCache } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const skillRegistry = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function writeSkill(name: string, pinned: boolean, routes?: Record<string, string[]>): void {
  const pin = pinned ? 'claude-opus-5-5' : 'claude-haiku-5-5';
  const routesYaml = routes === undefined ? '' : 'routes:\n' + Object.entries(routes)
    .map(([route, entries]) => '  ' + route + ':\n' + entries.map((entry) => '    - ' + entry).join('\n'))
    .join('\n') + '\n';
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', name, 'SKILL.md'),
    '---\nname: ' + name + '\nversion: "1.0.0"\ndescription: "Gate-runner fixture"\nmodel: ' + pin + '\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n' + routesYaml + '---\n\n# ' + name + '\n'
  );
}

// Marker scripts named by gate id: every gate writes $GATE_MARK_DIR/<id>.
// The kill script ends the runner process itself mid-suite.
function writeGateScripts(name: string): void {
  const marker = [
    "import * as fs from 'fs';",
    "import * as path from 'path';",
    "const dir = process.env.GATE_MARK_DIR;",
    "if (dir) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, path.basename(process.argv[1]).replace(/\\.ts$/, '')), 'ran'); }",
    "process.exit(0);"
  ].join('\n');
  const failer = [
    "import * as fs from 'fs';",
    "import * as path from 'path';",
    "const dir = process.env.GATE_MARK_DIR;",
    "if (dir) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'marker-fail'), 'ran'); }",
    "process.stdout.write('gate failed hard');",
    "process.exit(1);"
  ].join('\n');
  writeFile(path.join(TEMP_ROOT, '.claude', 'skills', name, 'scripts', 'gate-a.ts'), marker);
  writeFile(path.join(TEMP_ROOT, '.claude', 'skills', name, 'scripts', 'gate-b.ts'), marker);
  writeFile(path.join(TEMP_ROOT, '.claude', 'skills', name, 'scripts', 'marker-fail.ts'), failer);
  const killer = [
    "import * as fs from 'fs';",
    "import * as path from 'path';",
    "const dir = process.env.GATE_MARK_DIR;",
    "// Kill the runner process exactly once; a rerun records this gate as passed.",
    "if (dir && !fs.existsSync(path.join(dir, 'killed-once'))) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'killed-once'), '1'); process.kill(process.ppid); }",
    "process.exit(0);"
  ].join('\n');
  writeFile(path.join(TEMP_ROOT, '.claude', 'skills', name, 'scripts', 'gate-kill.ts'), killer);
  // Flaky gates fail until the caller sets their FIX env var, so a "fixed"
  // rerun provably re-executed without any gate input drifting.
  for (const [script, flag] of [['gate-flaky.ts', 'FLAKY_GATE_PASS'], ['gate-flaky2.ts', 'FLAKY_GATE2_PASS']] as const) {
    writeFile(path.join(TEMP_ROOT, '.claude', 'skills', name, 'scripts', script), [
      "import * as fs from 'fs';",
      "import * as path from 'path';",
      "const dir = process.env.GATE_MARK_DIR;",
      `if (process.env.${flag} !== '1') { process.stdout.write('flaky gate broke: fix the cause'); process.exit(1); }`,
      `if (dir) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, '${script.replace('.ts', '')}'), 'ran'); }`,
      "process.exit(0);"
    ].join('\n'));
  }
}

function writeGates(name: string, gates: Array<Record<string, unknown>>): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', name, 'verification-gates.json'),
    JSON.stringify({ $schema: 'verification-gates-v1', skill: name, gates }, null, 2)
  );
}

function blockingGate(id: string, script: string): Record<string, unknown> {
  return { id, type: 'script', blocking: true, script: 'scripts/' + script, timeout_ms: 15000 };
}

function markerNames(): string[] {
  if (!fs.existsSync(MARK_DIR)) return [];
  return fs.readdirSync(MARK_DIR).sort();
}

function clearMarks(): void {
  fs.rmSync(MARK_DIR, { recursive: true, force: true });
}

const DEFAULT_GATES = [blockingGate('gate-a', 'gate-a.ts'), blockingGate('gate-b', 'gate-b.ts')];

function clearStateArtifacts(): void {
  // Each test starts from the default gate set; a test that rewrites
  // verification-gates.json (t3's kill gate) must not leak it onward.
  writeGates(PLAIN, DEFAULT_GATES);
  writeGates(PINNED, DEFAULT_GATES);
  for (const filePath of [STATE_PATH, STATE_PATH + '.bak', STATE_PATH + '.tmp', STATE_PATH + '.lock',
    path.join(STATE_DIR, 'effort-evidence.jsonl'), path.join(STATE_DIR, 'session-lease.json'),
    path.join(STATE_DIR, 'session-lease.json.lock')]) {
    fs.rmSync(filePath, { recursive: true, force: true });
  }
  fs.mkdirSync(STATE_DIR, { recursive: true });
  invalidateCache();
  skillRegistry.invalidateCache();
  resetWorkspaceCache();
  clearMarks();
}

function readState(): ReturnType<typeof readHookState> {
  invalidateCache();
  return readHookState(true);
}

function gateRuns(): Array<Record<string, any>> {
  return Object.values((readState() as unknown as Record<string, any>).gate_runs ?? {});
}

function dispatches(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).skill_dispatches ?? {};
}

function triageProblems(): Array<Record<string, any>> {
  return Object.values((readState() as unknown as Record<string, any>).triage_problems ?? {});
}

function pendingEntries(): Record<string, any> {
  return (readState() as Record<string, any>).pending_inline_completions ?? {};
}

function writeSkillFixtures(): void {
  writeSkill(PLAIN, false);
  writeSkill(PINNED, true);
  for (const name of [PLAIN, PINNED]) {
    writeGateScripts(name);
    writeGates(name, [blockingGate('gate-a', 'gate-a.ts'), blockingGate('gate-b', 'gate-b.ts')]);
  }
  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml'),
    path.join(TEMP_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml')
  );
  writeFile(
    path.join(TEMP_ROOT, '.spec', 'config.md'),
    fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template', 'config.md'), 'utf8')
  );
}

writeSkillFixtures();

function env(extra: Record<string, string> = {}): Record<string, string | undefined> {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: TEMP_ROOT,
    TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec'),
    TAMDOMA_TEST_MODE: 'true',
    GATE_MARK_DIR: MARK_DIR,
    ...extra
  };
}

function describeSpawn(result: ReturnType<typeof spawnSync>): string {
  return 'status=' + String(result.status) + ' sig=' + String(result.signal) + ' err=' + String(result.error) + ' stderr=' + String(result.stderr);
}

function spawnHook(relScript: string, payload: Record<string, unknown>, timeout = 45000): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', relScript)], {
    cwd: TEMP_ROOT, input: JSON.stringify(payload), encoding: 'utf8', timeout, env: env()
  });
}

function spawnScript(relScript: string, args: string[] = [], timeout = 30000): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', relScript), ...args], {
    cwd: TEMP_ROOT, encoding: 'utf8', timeout, env: env()
  });
}

function runPretool(skillName: string, args: string, opts: { session_id?: string; tool_use_id?: string; transcript_path?: string } = {}): ReturnType<typeof spawnSync> {
  return spawnHook('pretool/pretool-skill.ts', {
    tool_name: 'Skill', tool_input: { skill: skillName, args },
    session_id: opts.session_id, tool_use_id: opts.tool_use_id, transcript_path: opts.transcript_path
  });
}

function runPosttool(skillName: string, args: string, opts: { session_id?: string; tool_use_id?: string; receipt?: Record<string, unknown>; transcript_path?: string } = {}): ReturnType<typeof spawnSync> {
  return spawnHook('posttool/posttool-skill.ts', {
    tool_name: 'Skill', tool_input: { skill: skillName, args },
    tool_response: opts.receipt ?? 'DONE',
    session_id: opts.session_id, tool_use_id: opts.tool_use_id, transcript_path: opts.transcript_path
  });
}

function runSubagentStop(payload: Record<string, unknown>): ReturnType<typeof spawnSync> {
  return spawnHook('posttool/subagentstop-skill.ts', payload);
}

function runTaskstop(payload: Record<string, unknown>): ReturnType<typeof spawnSync> {
  return spawnHook('posttool/posttool-taskstop-skill.ts', payload);
}

function runPosttoolFailure(payload: Record<string, unknown>): ReturnType<typeof spawnSync> {
  return spawnHook('posttool/posttool-failure-skill.ts', payload);
}

function runHandbackReceipt(sessionId: string, agentId: string): ReturnType<typeof spawnSync> {
  return spawnHook('posttool/lifecycle-posttool.ts', {
    tool_name: 'SubagentHandback', tool_use_id: 'toolu_handback',
    tool_input: { message: 'DONE' }, tool_response: { success: true },
    session_id: sessionId, agent_id: agentId
  });
}

function runGateRunner(args: string[], extraEnv: Record<string, string> = {}): SpawnSyncReturns<string> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks/scripts/run-verification-gates.ts'), ...args], {
    cwd: TEMP_ROOT, encoding: 'utf8', timeout: 30000, env: env(extraEnv)
  });
}

function pathsFor(label: string, skill: string): { handoff: string; log: string } {
  return {
    handoff: '/.spec/orchestrator/handoffs/gates-' + label + '.json',
    log: '/.spec/testing/logs/' + skill + '/2026-11-12-gates-' + label + '.md'
  };
}

function writeHandoff(handoffPath: string, logPath: string, id: string, skill: string, extra: Record<string, unknown> = {}): void {
  writeFile(
    path.join(TEMP_ROOT, handoffPath.replace(/^\/+/, '')),
    JSON.stringify({
      $schema: 'handoff-v1', id, mode: 'direct', skill,
      inputs: {}, outputs: { log_path: logPath },
      user_confirmation: { proceed: true },
      ...extra
    }, null, 2) + '\n'
  );
}

function writeSuccessLog(logPath: string, skill: string): void {
  writeFile(
    path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')),
    '---\nskill: ' + skill + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n'
  );
}

function removeLog(logPath: string): void {
  fs.rmSync(path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')), { force: true });
}

function mainTranscriptPath(sessionId: string): string {
  return path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId + '.jsonl');
}

function writeMainTranscript(sessionId: string, toolUseId: string): string {
  const filePath = mainTranscriptPath(sessionId);
  writeFile(filePath, JSON.stringify({
    type: 'assistant', sessionId, version: '2.1.295',
    message: { role: 'assistant', content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }] }
  }) + '\n');
  return filePath;
}

function writeForkTranscript(filePath: string, agentId: string, sessionId: string): void {
  const toolUseId = 'toolu_handback';
  const lines = [
    JSON.stringify(forkPromptEntry(agentId, sessionId)),
    JSON.stringify({ type: 'assistant', agentId, sessionId, version: '2.1.295', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'worker output' }] } }),
    JSON.stringify({ type: 'assistant', agentId, sessionId, version: '2.1.295', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: toolUseId, name: 'SubagentHandback', input: { message: 'DONE' } }] } }),
    JSON.stringify({ type: 'user', agentId, sessionId, toolUseResult: { success: true, message: 'Handback delivered to parent' }, toolEndsTurn: true, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: 'Handback delivered to parent' }] } })
  ];
  writeFile(filePath, lines.join('\n') + '\n');
}

// Admission + forked receipt for a pinned skill: the dispatch record stays
// unclaimed until a terminal SubagentStop completes it.
function forkDispatch(label: string, skill: string = PINNED): { handoff: string; log: string; sessionId: string; toolUseId: string; agentId: string; forkTranscript: string } {
  const { handoff, log } = pathsFor(label, skill);
  const sessionId = 'sess-' + label;
  const toolUseId = 'tu-' + label;
  const agentId = 'a9' + label.replace(/[^a-z0-9]/g, '') + '1';
  writeHandoff(handoff, log, 'gates-' + label, skill);
  removeLog(log);
  writeMainTranscript(sessionId, toolUseId);
  const receipt = { status: 'forked', agentId, background: true };
  const pre = runPretool(skill, handoff, { session_id: sessionId, tool_use_id: toolUseId, transcript_path: mainTranscriptPath(sessionId) });
  expect(pre.status, 'pretool exit: ' + pre.stderr).toBe(0);
  writeSuccessLog(log, skill);
  const post = runPosttool(skill, handoff, { session_id: sessionId, tool_use_id: toolUseId, receipt });
  expect(post.status, 'posttool receipt exit: ' + post.stderr).toBe(0);
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  writeForkTranscript(forkTranscript, agentId, sessionId);
  return { handoff, log, sessionId, toolUseId, agentId, forkTranscript };
}

// Admission for an unpinned skill. The log is written by the caller after
// admission, so no prior DONE log sits at the declared path when the hook
// runs; posttool credits only a log written after the dispatch opened.
function admitPlain(label: string): { handoff: string; log: string; sessionId: string; toolUseId: string } {
  const { handoff, log } = pathsFor(label, PLAIN);
  const sessionId = 'sess-' + label;
  const toolUseId = 'tu-' + label;
  writeHandoff(handoff, log, 'gates-' + label, PLAIN);
  removeLog(log);
  const pre = runPretool(PLAIN, handoff, { session_id: sessionId, tool_use_id: toolUseId });
  expect(pre.status, 'pretool exit: ' + pre.stderr).toBe(0);
  return { handoff, log, sessionId, toolUseId };
}

function dispatchFor(handoffPath: string): Record<string, any> {
  const record = dispatches()[normalizeRepoRelative(handoffPath)];
  expect(record, 'admitted dispatch record exists').toBeDefined();
  return record;
}

function attemptOf(record: Record<string, any>): { session: string; window_key: string; opened_at: number } {
  return { session: record.session_id, window_key: record.window_key, opened_at: record.opened_at };
}

// Seed one attempt-bound GateRun directly into hook state, the shape the
// executor writes: identity fields plus outcome.
function seedGateRun(skill: string, gateId: string, phase: string, attempt: { session: string; window_key: string; opened_at: number }, opts: { outcome?: { kind: 'passed' } | { kind: 'failed'; output: string }; artifacts?: Record<string, string> } = {}): void {
  mutateHookStateStrict((state: Record<string, any>) => {
    state.gate_runs = state.gate_runs ?? {};
    state.gate_runs[skill + '::' + gateId + '::' + phase + '::' + attempt.session + ':' + attempt.opened_at] = {
      skill, gateId, phase,
      at: Date.now(),
      artifacts: opts.artifacts ?? {},
      session: attempt.session,
      window_key: attempt.window_key,
      opened_at: attempt.opened_at,
      outcome: opts.outcome ?? { kind: 'passed' }
    };
  });
}

function shaOf(filePath: string): string {
  const crypto = require('crypto') as typeof import('crypto');
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

// ============================================================================
// Criterion 1: no hook path executes a gate script
// ============================================================================

test('t1a-posttool: a completing PostToolUse dispatch executes no gate script and reports unrun', () => {
  clearStateArtifacts();
  const { handoff, log, sessionId, toolUseId } = admitPlain('posttool');
  writeSuccessLog(log, PLAIN);
  const post = runPosttool(PLAIN, handoff, { session_id: sessionId, tool_use_id: toolUseId });
  expect(post.status, 'posttool exit: ' + String(post.stderr) + ' sig=' + String(post.signal) + ' err=' + String(post.error)).toBe(0);

  expect(markerNames(), 'PostToolUse executed gate scripts: ' + markerNames().join(',')).toEqual([]);
  expect(gateRuns().length, 'no GateRun recorded for the hook path').toBe(0);
  const dispatch = dispatches()[normalizeRepoRelative(handoff)];
  expect(String(dispatch?.failure_evidence ?? ''), 'unrun gates must block the completion').toContain('unrun');
  expect(String(dispatch?.failure_evidence ?? '') + JSON.stringify(triageProblems()), 'the notice names an executable recovery command').toMatch(/run-verification-gates|recheck-completion|effort-evidence-reconcile/);
  const unknown = triageProblems().filter((problem) => problem.kind === 'unknown');
  expect(unknown.length, 'unrun gates recorded as unknown problems').toBeGreaterThan(0);
}, { timeout: 120000 });

test('t1b-subagentstop: a worker terminal stop executes no gate script', () => {
  clearStateArtifacts();
  const run = forkDispatch('substop');
  expect(runHandbackReceipt(run.sessionId, run.agentId).status).toBe(0);
  const stop = runSubagentStop({
    session_id: run.sessionId, agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  expect(markerNames(), 'SubagentStop executed gate scripts: ' + markerNames().join(',')).toEqual([]);
  const boundRuns = gateRuns().filter((gateRun) => gateRun.session === run.sessionId);
  expect(boundRuns.length, 'no attempt-bound GateRun from the stop').toBe(0);
}, { timeout: 120000 });

test('t1c-taskstop: TaskStop completion executes no gate script', () => {
  clearStateArtifacts();
  const run = forkDispatch('taskstop');
  const stopped = runTaskstop({
    hook_event_name: 'PostToolUse', tool_name: 'TaskStop',
    tool_input: { task_id: run.agentId },
    tool_response: 'Successfully stopped task:' + run.agentId,
    session_id: run.sessionId, tool_use_id: 'tu-taskstop-stop',
    transcript_path: mainTranscriptPath(run.sessionId)
  });
  expect(stopped.status, 'taskstop exit: ' + stopped.stderr).toBe(0);
  expect(markerNames(), 'TaskStop executed gate scripts').toEqual([]);
}, { timeout: 120000 });

test('t1d-posttoolfailure: PostToolUseFailure executes no gate script and names recovery', () => {
  clearStateArtifacts();
  const { handoff, log, sessionId, toolUseId } = admitPlain('failure');
  writeSuccessLog(log, PLAIN);
  const failure = runPosttoolFailure({
    hook_event_name: 'PostToolUseFailure', tool_name: 'Skill',
    tool_input: { skill: PLAIN, args: handoff },
    tool_response: { error: 'tool blew up' },
    session_id: sessionId, tool_use_id: toolUseId
  });
  expect(failure.status, 'failure hook exit: ' + failure.stderr).toBe(0);

  expect(markerNames(), 'PostToolUseFailure executed gate scripts').toEqual([]);
  const unknown = triageProblems().filter((problem) => problem.kind === 'unknown');
  expect(unknown.length, 'skipped gates recorded as unknown problems').toBeGreaterThan(0);
  expect(JSON.stringify(unknown), 'unknown problems name an executable recovery command').toMatch(/run-verification-gates|recheck-completion|effort-evidence-reconcile/);
}, { timeout: 120000 });

test('t1e-inline-admission: a recordless inline completion at admission executes no gate script', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('inline', PINNED);
  const sessionId = 'sess-inline';
  const startToolUseId = 'tu-inline-old';
  writeHandoff(handoff, log, 'gates-inline', PINNED);
  writeSuccessLog(log, PINNED);
  seedPendingInline({ sessionId, skill: PINNED, argsPath: handoff, startToolUseId, toolOutput: 'Log: ' + log });
  writeMainTranscript(sessionId, 'tu-inline-next');
  const nextHandoff = '/.spec/orchestrator/handoffs/gates-inline-next.json';
  writeHandoff(nextHandoff, '/.spec/testing/logs/' + PINNED + '/2026-11-12-gates-inline-next.md', 'gates-inline-next', PINNED);
  const pre = runPretool(PINNED, nextHandoff, { session_id: sessionId, tool_use_id: 'tu-inline-next', transcript_path: mainTranscriptPath(sessionId) });
  expect(pre.status, 'admission exit: ' + pre.stderr).toBe(0);

  expect(markerNames(), 'admission reconcile executed gate scripts').toEqual([]);
  expect(gateRuns().length, 'no GateRun recorded at admission').toBe(0);
}, { timeout: 120000 });

// ============================================================================
// Criterion 2: the runner resolves the live record, executes missing gates
// ============================================================================

test('t2-runner: --handoff runs missing gates and stamps the attempt identity', () => {
  clearStateArtifacts();
  const { handoff, log, sessionId } = admitPlain('runner');
  writeSuccessLog(log, PLAIN);
  const dispatch = dispatchFor(handoff);

  const run = runGateRunner(['--handoff', handoff]);
  expect(run.status, 'runner exit: ' + run.stderr).toBe(0);
  expect(run.stdout, 'a bound route keeps the recorded line').toContain(PLAIN + ' gates recorded for attempt');
  expect(run.stdout, 'the recorded line names the executed gates').toContain('; executed: gate-a, gate-b');
  expect(run.stdout).not.toContain('nothing verified');
  expect(markerNames().sort(), 'both gates executed').toEqual(['gate-a', 'gate-b']);
  const runs = gateRuns();
  expect(runs.length).toBe(2);
  for (const gateRun of runs) {
    expect(gateRun.session, 'run stamps the record session').toBe(sessionId);
    expect(gateRun.window_key, 'run stamps the record window key').toBe(dispatch.window_key);
    expect(gateRun.opened_at, 'run stamps the record opened_at').toBe(dispatch.opened_at);
    expect(gateRun.outcome?.kind).toBe('passed');
  }
}, { timeout: 120000 });

test('t2b-runner-refusals: --handoff refuses a missing record and a claimed record', () => {
  clearStateArtifacts();
  const missing = runGateRunner(['--handoff', '/.spec/orchestrator/handoffs/no-such.json']);
  expect(missing.status, 'missing record refuses').not.toBe(0);
  expect(`${missing.stdout}${missing.stderr}`, 'refusal says so').toContain('refused');

  const { handoff, log, sessionId } = admitPlain('claimed');
  writeSuccessLog(log, PLAIN);
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches![normalizeRepoRelative(handoff)].claimed_at = Date.now();
  });
  const claimed = runGateRunner(['--handoff', handoff]);
  expect(claimed.status, 'claimed record refuses').not.toBe(0);
  expect(`${claimed.stdout}${claimed.stderr}`, 'claimed refusal names recheck').toContain('recheck-completion');
  expect(markerNames(), 'refusals execute nothing').toEqual([]);
  expect(sessionId !== '').toBe(true);
}, { timeout: 120000 });

// ============================================================================
// Criterion 3: killed mid-suite, rerun executes only the missing
// ============================================================================

test('t3-resume: a runner killed mid-suite reruns only the unrecorded gates', () => {
  clearStateArtifacts();
  writeGates(PLAIN, [
    blockingGate('gate-a', 'gate-a.ts'),
    blockingGate('gate-kill', 'gate-kill.ts'),
    blockingGate('gate-b', 'gate-b.ts')
  ]);
  const { handoff, log } = admitPlain('resume');
  writeSuccessLog(log, PLAIN);

  const first = runGateRunner(['--handoff', handoff]);
  expect(first.status, 'killed runner exits nonzero').not.toBe(0);
  const recordedAfterKill = gateRuns().map((gateRun) => gateRun.gateId).sort();
  expect(recordedAfterKill, 'finished gates kept their records').toContain('gate-a');
  expect(recordedAfterKill).not.toContain('gate-b');
  const gateAMark = path.join(MARK_DIR, 'gate-a');
  expect(fs.existsSync(gateAMark), 'gate-a ran in the first invocation').toBe(true);
  fs.writeFileSync(gateAMark, 'sentinel');

  const second = runGateRunner(['--handoff', handoff]);
  expect(second.status, 'resumed runner completes the set: ' + second.stderr).toBe(0);
  expect(fs.readFileSync(gateAMark, 'utf8'), 'gate-a did not re-execute').toBe('sentinel');
  expect(gateRuns().map((gateRun) => gateRun.gateId).sort(), 'all three gates recorded').toEqual(['gate-a', 'gate-b', 'gate-kill']);
}, { timeout: 120000 });

// ============================================================================
// Criterion 4: consume judges the attempt-bound result set
// ============================================================================

test('t4-consume: a failed attempt-bound run derives the finding and blocks', () => {
  clearStateArtifacts();
  const { handoff, log, sessionId, toolUseId } = admitPlain('consume');
  writeSuccessLog(log, PLAIN);
  const dispatch = dispatchFor(handoff);
  const attempt = attemptOf(dispatch);
  seedGateRun(PLAIN, 'gate-a', 'direct-mode', attempt, { outcome: { kind: 'failed', output: 'gate failed hard' } });

  const post = runPosttool(PLAIN, handoff, { session_id: sessionId, tool_use_id: toolUseId });
  expect(post.status, describeSpawn(post)).toBe(0);
  expect(markerNames(), 'consume executed no script').toEqual([]);
  const record = dispatches()[normalizeRepoRelative(handoff)];
  expect(String(record?.failure_evidence ?? ''), 'failed run blocks as gate failure').toContain('gate-a');
  expect(Object.keys((readState() as Record<string, any>).pending_verification_gates ?? {}).length, 'failed run produces the pending finding').toBeGreaterThan(0);
}, { timeout: 120000 });

test('t4b-consume-missing: a completion with no attempt-bound runs blocks unrun and names the recheck', () => {
  clearStateArtifacts();
  const { handoff, log, sessionId, toolUseId } = admitPlain('unrun');
  writeSuccessLog(log, PLAIN);
  const post = runPosttool(PLAIN, handoff, { session_id: sessionId, tool_use_id: toolUseId });
  expect(post.status, describeSpawn(post)).toBe(0);
  const record = dispatches()[normalizeRepoRelative(handoff)];
  expect(String(record?.failure_evidence ?? ''), 'missing gates block').toContain('unrun');
  expect(String(record?.failure_evidence ?? ''), 'blocked notice names the validated recheck for the claimed record').toContain('recheck-completion');
  const recovery: string = String(record?.failure_evidence ?? '').split('; run ')[1];
  expect(recovery, 'the notice recovery command starts with its executable').toStartWith('bun .claude/hooks/scripts/recheck-completion.ts ');
  expect(markerNames()).toEqual([]);
}, { timeout: 120000 });

test('t4c-consume-stale: a run whose artifacts drifted becomes unrun', () => {
  clearStateArtifacts();
  const { handoff, log, sessionId, toolUseId } = admitPlain('stale');
  writeSuccessLog(log, PLAIN);
  const artifactRel = 'out/artifact.md';
  writeFile(path.join(TEMP_ROOT, artifactRel), 'rev1');
  const dispatch = dispatchFor(handoff);
  const attempt = attemptOf(dispatch);
  seedGateRun(PLAIN, 'gate-a', 'direct-mode', attempt, { artifacts: { [artifactRel]: shaOf(path.join(TEMP_ROOT, artifactRel)) } });
  seedGateRun(PLAIN, 'gate-b', 'direct-mode', attempt);
  writeFile(path.join(TEMP_ROOT, artifactRel), 'rev2-drifted');

  const post = runPosttool(PLAIN, handoff, { session_id: sessionId, tool_use_id: toolUseId });
  expect(post.status, describeSpawn(post)).toBe(0);
  const record = dispatches()[normalizeRepoRelative(handoff)];
  expect(String(record?.failure_evidence ?? ''), 'stale run blocks').toContain('unrun');
  expect(String(record?.failure_evidence ?? ''), 'the report names the stale verdict').toContain('stale');
  expect(String(record?.failure_evidence ?? ''), 'the report names the bound path that changed').toContain('out/artifact.md');
  expect(triageProblems().filter((problem) => problem.kind === 'unknown' && problem.location.includes('gate-a')).length).toBeGreaterThan(0);
}, { timeout: 120000 });

test('t4d-close: an unrun gate blocks the phase close through uncoveredRequiredGates', () => {
  clearStateArtifacts();
  // Relied-on invariant: unrun required gates refuse the phase close. Green
  // at base and after; the leaf's change is what produces the unrun state.
  // Skill paths are repo-relative, so the check runs as a spawned process
  // anchored at the fixture root like every hook.
  const probe = spawnSync('bun', ['-e',
    "const { readHookState } = await import('" + SOURCE_ROOT + "/.claude/hooks/infrastructure/hook-state-core.ts');" +
    "const { triageRefusals } = await import('" + SOURCE_ROOT + "/.claude/workflow/scripts/advance-phase.ts');" +
    "const r = triageRefusals(readHookState(true), 'direct-mode', { enteredAt: Date.now() - 1000, skill: '" + PLAIN + "' }, []);" +
    "console.log(r.join('\\n'));"
  ], { cwd: TEMP_ROOT, encoding: 'utf8', env: env() });
  expect(probe.status, 'probe exit: ' + probe.stderr).toBe(0);
  expect(probe.stdout, 'unrun gate refuses close').toContain('required gate gate-a');
}, { timeout: 120000 });

// ============================================================================
// Criterion 5: a run for another attempt is not consumed
// ============================================================================

test('t5-foreign-attempt: a run stamped for another attempt leaves the gate unrun', () => {
  clearStateArtifacts();
  const { handoff, log, sessionId, toolUseId } = admitPlain('foreign');
  writeSuccessLog(log, PLAIN);
  const dispatch = dispatchFor(handoff);
  seedGateRun(PLAIN, 'gate-a', 'direct-mode', { session: 'sess-earlier-attempt', window_key: dispatch.window_key, opened_at: dispatch.opened_at - 1 });
  seedGateRun(PLAIN, 'gate-b', 'direct-mode', { session: 'sess-earlier-attempt', window_key: dispatch.window_key, opened_at: dispatch.opened_at - 1 });

  const post = runPosttool(PLAIN, handoff, { session_id: sessionId, tool_use_id: toolUseId });
  expect(post.status, describeSpawn(post)).toBe(0);
  const record = dispatches()[normalizeRepoRelative(handoff)];
  expect(String(record?.failure_evidence ?? ''), 'foreign runs are not consumed').toContain('unrun');
  expect(gateRuns().length, 'the foreign runs survive').toBe(2);
}, { timeout: 120000 });

test('t5b-own-attempt: after the foreign run the attempt\'s own run completes it', () => {
  clearStateArtifacts();
  const { handoff, log, sessionId, toolUseId } = admitPlain('own');
  writeSuccessLog(log, PLAIN);
  const dispatch = dispatchFor(handoff);
  seedGateRun(PLAIN, 'gate-a', 'direct-mode', { session: 'sess-older', window_key: dispatch.window_key, opened_at: dispatch.opened_at - 5 });
  const run = runGateRunner(['--handoff', handoff]);
  expect(run.status, 'runner executes despite the foreign run: ' + run.stderr).toBe(0);
  const post = runPosttool(PLAIN, handoff, { session_id: sessionId, tool_use_id: toolUseId });
  expect(post.status, describeSpawn(post)).toBe(0);
  const record = dispatches()[normalizeRepoRelative(handoff)];
  expect(record?.failure_evidence, 'the attempt\'s own runs consume').toBeUndefined();
}, { timeout: 120000 });

// ============================================================================
// Criterion 6: retiring findings and clearing unknowns happens at consume
// ============================================================================

test('t6-retire-at-consume: the executor retires nothing; consume does', () => {
  clearStateArtifacts();
  const { handoff, log, sessionId, toolUseId } = admitPlain('retire');
  writeSuccessLog(log, PLAIN);
  const { setPendingVerificationGate } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const { checkerProblemId, buildTriageProblems, saveTriageProblems } = require('../infrastructure/residue-triage') as typeof import('../infrastructure/residue-triage');
  setPendingVerificationGate({ skill: PLAIN, gateId: 'gate-a', script: 'scripts/gate-a.ts', phase: 'direct-mode', output: 'earlier failure', finding_id: 'earlier-f' });
  saveTriageProblems(buildTriageProblems({
    leftovers: [], gateFindings: [{
      gateId: 'gate-a', finding_id: 'earlier-f', skill: PLAIN,
      location: 'checker:gate-a:earlier-f', obligation: 'direct-mode',
      effect: 'gate gate-a failed', evidence: 'earlier failure', uncertainty: '', evidence_revision: 'earlier-f'
    }], unrunChecks: [], hardBreaks: []
  }, { phase: 'direct-mode' }));

  // The executor writes the attempt-bound runs itself. Retirement and
  // clearing are consume work: after the runner exits, the finding and its
  // checker problem are still live even though the passing run exists.
  const run = runGateRunner(['--handoff', handoff]);
  expect(run.status, 'runner records the attempt\'s gates: ' + run.stderr).toBe(0);
  invalidateCache();
  const beforeConsume = readState() as Record<string, any>;
  expect(gateRuns().length, 'executor wrote both runs').toBe(2);
  expect(beforeConsume.pending_verification_gates?.['gate-a::earlier-f'], 'a written run retires nothing').toBeDefined();
  expect(beforeConsume.triage_problems?.[checkerProblemId('gate-a', 'earlier-f', 'direct-mode')]?.retired_at, 'problem stays live pre-consume').toBeUndefined();

  clearMarks();
  const post = runPosttool(PLAIN, handoff, { session_id: sessionId, tool_use_id: toolUseId });
  expect(post.status, describeSpawn(post)).toBe(0);
  expect(markerNames(), 'consume is read-only: no gate script ran').toEqual([]);
  invalidateCache();
  const after = readState() as Record<string, any>;
  expect(after.pending_verification_gates?.['gate-a::earlier-f'], 'consume retires the covered finding').toBeUndefined();
  expect(after.triage_problems?.[checkerProblemId('gate-a', 'earlier-f', 'direct-mode')]?.retired_at, 'problem retired at consume').toBeDefined();
}, { timeout: 120000 });

// ============================================================================
// Criterion 7 + 9: recordless inline recovery and the retained selector
// ============================================================================

function seedPendingInline(opts: { sessionId: string; skill: string; argsPath: string; startToolUseId: string; toolOutput: string; gateAttempt?: { session: string; window_key: string; opened_at: number } }): string {
  const transcriptPath = path.join(TEMP_ROOT, '.temp', 'transcripts', opts.sessionId + '-old.jsonl');
  writeFile(transcriptPath, [
    JSON.stringify({ type: 'user', sessionId: opts.sessionId, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: opts.startToolUseId, content: 'done' }] } }),
    JSON.stringify({ type: 'assistant', sessionId: opts.sessionId, version: '2.1.295', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] } }),
    JSON.stringify({ type: 'assistant', sessionId: opts.sessionId, version: '2.1.295', message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'tu-close', name: 'Skill', input: {} }] } })
  ].join('\n') + '\n');
  const dispatchId = opts.sessionId + ':' + opts.startToolUseId;
  mutateHookStateStrict((state: Record<string, any>) => {
    state.pending_inline_completions = state.pending_inline_completions ?? {};
    state.pending_inline_completions[dispatchId] = {
      session_id: opts.sessionId,
      skill: opts.skill,
      start_tool_use_id: opts.startToolUseId,
      transcript_path: transcriptPath,
      expected: { model: 'claude-opus-5-5', effort: 'medium' },
      ctx: { skillName: opts.skill, argsPath: opts.argsPath, toolOutput: opts.toolOutput },
      ...(opts.gateAttempt !== undefined ? { gate_attempt: opts.gateAttempt } : {})
    };
  });
  return dispatchId;
}

test('t7-retained: a recordless completion consumes retained-identity runs', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('retained', PINNED);
  const sessionId = 'sess-retained';
  writeHandoff(handoff, log, 'gates-retained', PINNED);
  writeSuccessLog(log, PINNED);
  const attempt = { session: sessionId, window_key: normalizeRepoRelative(handoff), opened_at: 111111 };
  const dispatchId = seedPendingInline({ sessionId, skill: PINNED, argsPath: handoff, startToolUseId: 'tu-retained', toolOutput: 'Log: ' + log, gateAttempt: attempt });
  seedGateRun(PINNED, 'gate-a', 'direct-mode', attempt);
  seedGateRun(PINNED, 'gate-b', 'direct-mode', attempt);
  writeMainTranscript(sessionId, 'tu-next');
  const nextHandoff = '/.spec/orchestrator/handoffs/gates-retained-next.json';
  writeHandoff(nextHandoff, '/.spec/testing/logs/' + PINNED + '/2026-11-12-gates-retained-next.md', 'gates-retained-next', PINNED);

  const pre = runPretool(PINNED, nextHandoff, { session_id: sessionId, tool_use_id: 'tu-next', transcript_path: mainTranscriptPath(sessionId) });
  expect(pre.status).toBe(0);
  expect(markerNames(), 'retained runs consumed, no script ran').toEqual([]);
  expect(pendingEntries()[dispatchId], 'entry drained on the retained evidence').toBeUndefined();
}, { timeout: 120000 });

test('t9-selector: recordless recovery names and accepts the retained selector', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('selector', PINNED);
  const sessionId = 'sess-selector';
  writeHandoff(handoff, log, 'gates-selector', PINNED);
  writeSuccessLog(log, PINNED);
  const attempt = { session: sessionId, window_key: normalizeRepoRelative(handoff), opened_at: 222222 };
  const dispatchId = seedPendingInline({ sessionId, skill: PINNED, argsPath: handoff, startToolUseId: 'tu-selector', toolOutput: 'Log: ' + log, gateAttempt: attempt });
  writeMainTranscript(sessionId, 'tu-next-sel');
  const nextHandoff = '/.spec/orchestrator/handoffs/gates-selector-next.json';
  writeHandoff(nextHandoff, '/.spec/testing/logs/' + PINNED + '/2026-11-12-gates-selector-next.md', 'gates-selector-next', PINNED);

  const pre = runPretool(PINNED, nextHandoff, { session_id: sessionId, tool_use_id: 'tu-next-sel', transcript_path: mainTranscriptPath(sessionId) });
  expect(pre.status).toBe(0);
  expect(markerNames(), 'admission reconcile executed nothing').toEqual([]);
  const unknown = triageProblems().filter((problem) => problem.kind === 'unknown');
  expect(unknown.length, 'unrun gates recorded with the retained selector').toBeGreaterThan(0);
  const detail = JSON.stringify(unknown);
  expect(detail, 'unknown problems name an executable recovery command').toMatch(/run-verification-gates|effort-evidence-reconcile/);
  expect(pendingEntries()[dispatchId], 'entry retained for the named recovery').toBeDefined();

  const selectorRun = runGateRunner(['--step', PINNED, '--session', sessionId, '--window', handoff, '--opened_at', String(attempt.opened_at)]);
  expect(selectorRun.status, 'runner accepts the retained selector: ' + selectorRun.stderr).toBe(0);
  expect(markerNames().sort()).toEqual(['gate-a', 'gate-b']);
  const runs = gateRuns();
  expect(runs.length).toBe(2);
  for (const gateRun of runs) {
    expect(gateRun.session).toBe(sessionId);
    expect(gateRun.opened_at).toBe(attempt.opened_at);
  }
}, { timeout: 120000 });

test('t9b-recordless-direct: a never-admitted recordless completion records unrun without advancing a phase', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('recordless', PLAIN);
  writeHandoff(handoff, log, 'gates-recordless', PLAIN);
  writeSuccessLog(log, PLAIN);
  const post = runPosttool(PLAIN, handoff, { session_id: 'sess-recordless' });
  expect(post.status, describeSpawn(post)).toBe(0);
  expect(markerNames(), 'recordless completion executed nothing').toEqual([]);
  const unknown = triageProblems().filter((problem) => problem.kind === 'unknown');
  expect(unknown.length, 'direct-mode recordless completion records missing gates unrun').toBeGreaterThan(0);
  const commits = (readState() as Record<string, any>).step_commits ?? [];
  expect(commits.length, 'no phase progression for a recordless completion').toBe(0);
}, { timeout: 120000 });

// ============================================================================
// Criterion 8: recheck and effort-reconcile execute missing gates themselves
// ============================================================================

test('t8a-recheck: a blocked claimed record replays through gates executed by recheck-completion', () => {
  clearStateArtifacts();
  // The pinned fork path carries real effort evidence: the SubagentStop
  // claims and completes the dispatch blocked on unrun gates, so recheck
  // re-judges it as a fork replay rather than needing a transcript-free
  // route a pinned skill could never legitimately take.
  const run = forkDispatch('recheck', PINNED);
  expect(runHandbackReceipt(run.sessionId, run.agentId).status).toBe(0);
  const stop = runSubagentStop({
    session_id: run.sessionId, agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'high' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);
  const dispatch = dispatchFor(run.handoff);
  expect(String(dispatch?.failure_evidence ?? ''), 'the attempt blocked on unrun gates').toContain('unrun');
  clearMarks();

  const recheck = spawnScript('hooks/scripts/recheck-completion.ts',
    ['--step', PINNED, '--session', run.sessionId, '--window', dispatch.window_key, '--opened_at', String(dispatch.opened_at)]);
  expect(markerNames().sort(), 'recheck executed the missing gates').toEqual(['gate-a', 'gate-b']);
  const runs = gateRuns();
  expect(runs.length).toBe(2);
  for (const gateRun of runs) {
    expect(gateRun.session, 'recheck stamps the attempt session').toBe(run.sessionId);
    expect(gateRun.opened_at, 'recheck stamps the attempt opened_at').toBe(dispatch.opened_at);
    expect(gateRun.outcome?.kind).toBe('passed');
  }
  expect(recheck.status, 'recheck completes after gates: ' + recheck.stdout + recheck.stderr).toBe(0);
}, { timeout: 120000 });

test('t8b-effort-reconcile: a retained pending entry drains through gates executed by effort-evidence-reconcile', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('eereconcile', PINNED);
  const sessionId = 'sess-eereconcile';
  writeHandoff(handoff, log, 'gates-eereconcile', PINNED);
  writeSuccessLog(log, PINNED);
  const attempt = { session: sessionId, window_key: normalizeRepoRelative(handoff), opened_at: 333333 };
  const dispatchId = seedPendingInline({ sessionId, skill: PINNED, argsPath: handoff, startToolUseId: 'tu-ee', toolOutput: 'Log: ' + log, gateAttempt: attempt });

  const reconcile = spawnScript('hooks/scripts/effort-evidence-reconcile.ts');
  expect(markerNames().sort(), 'the reconcile executed the missing gates').toEqual(['gate-a', 'gate-b']);
  const runs = gateRuns();
  expect(runs.length).toBe(2);
  for (const gateRun of runs) {
    expect(gateRun.session, 'retained-identity stamp').toBe(sessionId);
    expect(gateRun.opened_at).toBe(attempt.opened_at);
    expect(gateRun.outcome?.kind).toBe('passed');
  }
  expect(reconcile.status, 'reconcile exits 0: ' + reconcile.stderr).toBe(0);
  expect(pendingEntries()[dispatchId], 'entry drained').toBeUndefined();
}, { timeout: 120000 });

test('F2: direct recordless completion retains an executable selector through recovery', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('direct-recovery', PLAIN);
  const sessionId: string = 'sess-direct-recovery';
  writeHandoff(handoff, log, 'direct-recovery', PLAIN);
  writeSuccessLog(log, PLAIN);
  const post = runPosttool(PLAIN, handoff, { session_id: sessionId });
  expect(post.status, describeSpawn(post)).toBe(0);
  const unknowns = triageProblems().filter((problem) => problem.kind === 'unknown');
  const command: string = unknowns[0].evidence.split('unrun: ')[1];
  expect(command).toContain('run-verification-gates.ts --step ' + PLAIN);
  const hooksPath: string = path.join(TEMP_ROOT, '.claude/hooks');
  if (!fs.existsSync(hooksPath)) fs.symlinkSync(path.join(SOURCE_ROOT, '.claude/hooks'), hooksPath, 'dir');
  const recovery = spawnSync('sh', ['-c', command], { cwd: TEMP_ROOT, env: env(), encoding: 'utf8' });
  expect(recovery.status, recovery.stdout + recovery.stderr).toBe(0);
  expect(gateRuns().length).toBe(2);
  expect(gateRuns().every((run) => run.session === sessionId)).toBe(true);
  clearMarks();
  const replay = runPosttool(PLAIN, handoff, { session_id: sessionId });
  expect(replay.status, describeSpawn(replay)).toBe(0);
  expect(markerNames()).toEqual([]);
  expect(triageProblems().filter((problem) => problem.kind === 'unknown')).toEqual([]);
}, { timeout: 120000 });

test('F3: a live runner refuses result writes after its attempt is replaced', async () => {
  clearStateArtifacts();
  const { handoff, log, sessionId } = admitPlain('write-race');
  writeSuccessLog(log, PLAIN);
  const dispatch = dispatchFor(handoff);
  writeFile(path.join(TEMP_ROOT, '.claude/skills', PLAIN, 'scripts/gate-a.ts'), [
    "import fs from 'node:fs';",
    "import path from 'node:path';",
    "fs.mkdirSync(process.env.GATE_MARK_DIR, { recursive: true });",
    "fs.writeFileSync(path.join(process.env.GATE_MARK_DIR, 'started'), 'started');",
    'await Bun.sleep(700);'
  ].join('\n'));
  try {
    const child = Bun.spawn(['bun', path.join(SOURCE_ROOT, '.claude/hooks/scripts/run-verification-gates.ts'), '--handoff', handoff], {
      cwd: TEMP_ROOT, env: env(), stdout: 'pipe', stderr: 'pipe'
    });
    for (let n: number = 0; n < 200 && !markerNames().includes('started'); n += 1) await Bun.sleep(10);
    expect(markerNames()).toContain('started');
    const { claimDispatch, bindDispatchAgent } = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
    expect(claimDispatch(dispatch.window_key)).toBe(true);
    const replacement = bindDispatchAgent(dispatch.window_key, { session_id: sessionId, agent_id: 'replacement-agent', skill: PLAIN }, Date.now() + 1);
    expect(replacement.status).toBe('bound');
    const status: number = await child.exited;
    const output: string = await new Response(child.stdout).text() + await new Response(child.stderr).text();
    expect(status, output).toBe(1);
    expect(gateRuns().some((run) => run.opened_at === dispatch.opened_at)).toBe(false);
    expect(markerNames()).not.toContain('gate-b');
  } finally {
    writeGateScripts(PLAIN);
  }
}, { timeout: 120000 });

// ============================================================================
// Criteria 1+2 (one-gate-path): a failed current record re-runs in its
// attempt, and the runner reports every failed gate with its output
// ============================================================================

test('t11-rerun: a failed gate re-runs in its attempt and the runner reports it', () => {
  clearStateArtifacts();
  writeGates(PLAIN, [
    blockingGate('gate-a', 'gate-a.ts'),
    blockingGate('flaky-gate', 'gate-flaky.ts'),
    blockingGate('flaky-gate2', 'gate-flaky2.ts')
  ]);
  const { handoff, log } = admitPlain('rerun');
  writeSuccessLog(log, PLAIN);

  // Both flaky gates fail: the runner exits 1 and names each failed id with
  // its recorded output, not just the first.
  const first = runGateRunner(['--handoff', handoff]);
  expect(first.status, 'a failed gate exits 1: ' + first.stdout + first.stderr).toBe(1);
  expect(first.stdout, 'each failed gate id is printed').toContain('flaky-gate');
  expect(first.stdout, 'each failed gate id is printed').toContain('flaky-gate2');
  expect(first.stdout, 'each failed gate output is printed').toContain('flaky gate broke');

  // Fixing one flaky gate (no input drift: the failed record stays current)
  // re-executes it; the still-failed sibling keeps exit 1 and is the only
  // gate reported.
  const second = runGateRunner(['--handoff', handoff], { FLAKY_GATE_PASS: '1' });
  expect(second.status, 'a still-failed gate keeps exit 1: ' + second.stdout + second.stderr).toBe(1);
  expect(second.stdout).toContain('flaky-gate2');
  expect(second.stdout).not.toContain('flaky-gate:');
  expect(markerNames(), 'the fixed gate re-executed').toContain('gate-flaky');
  const flakyRuns = gateRuns().filter((run) => run.gateId === 'flaky-gate');
  expect(flakyRuns.length, 'the rerun overwrote the failed record').toBe(1);
  expect(flakyRuns[0].outcome?.kind).toBe('passed');

  // A passed current record is still skipped: the sentinel marker survives.
  fs.writeFileSync(path.join(MARK_DIR, 'gate-a'), 'sentinel');
  const third = runGateRunner(['--handoff', handoff], { FLAKY_GATE_PASS: '1', FLAKY_GATE2_PASS: '1' });
  expect(third.status, 'all-pass exits 0: ' + third.stdout + third.stderr).toBe(0);
  expect(fs.readFileSync(path.join(MARK_DIR, 'gate-a'), 'utf8'), 'a passed record is not re-executed').toBe('sentinel');
}, { timeout: 120000 });

test('runner reports every current failure when another gate becomes unrecorded', () => {
  clearStateArtifacts();
  const pageMap = path.join(TEMP_ROOT, '.temp', '.page-map.json');
  writeFile(pageMap, JSON.stringify([{ route: '/' }]));
  const metadataOutput = 'first metadata finding\nsecond metadata finding';
  writeFile(path.join(TEMP_ROOT, '.claude', 'skills', PLAIN, 'scripts', 'fail-after-publish.ts'), [
    "import { writeFileSync } from 'node:fs';",
    // A replacement publish invalidates the earlier gate's input before
    // the runner reads back the results. The failing gate has no such input.
    `writeFileSync(${JSON.stringify(pageMap)}, '[{"route":"/revised/"}]');`,
    `process.stdout.write(${JSON.stringify(metadataOutput)});`,
    'process.exit(1);'
  ].join('\n'));
  writeGates(PLAIN, [
    { ...blockingGate('page-map', 'gate-a.ts'), artifacts: [pageMap] },
    blockingGate('metadata-boundary', 'fail-after-publish.ts'),
    blockingGate('another-gate', 'marker-fail.ts')
  ]);
  const { handoff, log } = admitPlain('mixed-status');
  writeSuccessLog(log, PLAIN);

  const run = runGateRunner(['--handoff', handoff]);
  expect(run.status, run.stdout + run.stderr).toBe(1);
  expect(run.stdout).toContain('gates still unrecorded for this attempt: page-map');
  expect(run.stdout).toContain('metadata-boundary: ' + metadataOutput);
  expect(run.stdout).toContain('another-gate: gate failed hard');
}, { timeout: 120000 });

test('metadata gate checks added page data after a same-attempt no-subject pass', () => {
  clearStateArtifacts();
  const skill = 'dev-build-astro';
  const skillPath = path.join('.claude', 'skills', skill);
  const registryPath = path.join(skillPath, 'verification-gates.json');
  const registry = JSON.parse(fs.readFileSync(path.join(SOURCE_ROOT, registryPath), 'utf8')) as {
    gates: { id: string; script: string }[];
  };
  const gate = registry.gates.find((entry) => entry.id === 'metadata-boundary')!;
  for (const file of [path.join(skillPath, 'SKILL.md'), path.join(skillPath, gate.script),
    '.claude/skills/_shared/constants/metadata-boundary.json']) {
    writeFile(path.join(TEMP_ROOT, file), fs.readFileSync(path.join(SOURCE_ROOT, file), 'utf8'));
  }
  fs.symlinkSync(path.join(SOURCE_ROOT, skillPath, 'subroutines'), path.join(TEMP_ROOT, skillPath, 'subroutines'));
  writeFile(path.join(TEMP_ROOT, registryPath), JSON.stringify({ ...registry, gates: [gate] }));

  const site = path.join(TEMP_ROOT, 'metadata-site');
  fs.mkdirSync(site);
  const { handoff, log } = pathsFor('metadata-source', skill);
  writeFile(path.join(TEMP_ROOT, handoff.slice(1)), JSON.stringify({
    $schema: 'handoff-v1', id: 'metadata-source', skill, mode: 'direct', route: 'default',
    inputs: { project_path: site }, outputs: { log_path: log }
  }));
  const args = ['--step', skill, '--session', 'metadata-source', '--window', handoff, '--opened_at', '1'];
  const first = runGateRunner(args);
  expect(first.status, first.stdout + first.stderr).toBe(0);
  expect(gateRuns()[0].outcome?.kind).toBe('passed');

  const homeFixture = path.join(import.meta.dir, 'fixtures/internal-gate-function/recordings/pre-page/project/src/data/pages/home.json');
  const home = JSON.parse(fs.readFileSync(homeFixture, 'utf8')) as Record<string, string>;
  const dataFile = path.join(site, 'src/data/pages/home.json');
  writeFile(dataFile, JSON.stringify({ ...home, importedWriterText: '## SEO Principles Applied' }, null, 2));
  const rerun = runGateRunner(args);
  expect(rerun.status, rerun.stdout + rerun.stderr).toBe(1);
  expect(rerun.stdout).toContain('SEO Principles Applied');

  writeFile(dataFile, JSON.stringify(home));
  const fixed = runGateRunner(args);
  expect(fixed.status, fixed.stdout + fixed.stderr).toBe(0);
  writeFile(dataFile, JSON.stringify({ ...home, importedWriterText: '## Handoff Notes' }, null, 2));
  const edited = runGateRunner(args);
  expect(edited.status, edited.stdout + edited.stderr).toBe(1);
  expect(edited.stdout).toContain('Handoff Notes');
}, { timeout: 120000 });

test('F1: real analytics gate results expire when its non-unit inputs change', () => {
  clearStateArtifacts();
  const fixtures: string = path.join(SOURCE_ROOT, '.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply');
  const deliverableDir: string = path.join(TEMP_ROOT, '.temp/analytics-inputs');
  fs.cpSync(path.join(fixtures, 'configured-pass'), deliverableDir, { recursive: true });
  const handoff = { skill: 'arch-create-analytics-config', phase: 'analytics-apply-execute', inputs: { deliverable_dir: deliverableDir }, outputs: {} };
  const code: string = [
    "import fs from 'node:fs'; import assert from 'node:assert/strict';",
    `const { executeVerificationGates } = await import(${JSON.stringify(path.join(SOURCE_ROOT, '.claude/hooks/infrastructure/verification-gates.ts'))});`,
    `const { consumeVerificationGates } = await import(${JSON.stringify(path.join(SOURCE_ROOT, '.claude/hooks/posttool/skill-completion.ts'))});`,
    `const { getSkillByName } = await import(${JSON.stringify(path.join(SOURCE_ROOT, '.claude/hooks/infrastructure/skill-registry.ts'))});`,
    `const { readHookState } = await import(${JSON.stringify(path.join(SOURCE_ROOT, '.claude/hooks/infrastructure/hook-state-core.ts'))});`,
    `const handoff = ${JSON.stringify(handoff)};`,
    "const attempt = { session: 'analytics-repair', window_key: '.spec/analytics.json', opened_at: 1 };",
    "const input = { skillName: handoff.skill, phase: handoff.phase, handoff, attempt };",
    "assert.deepEqual(executeVerificationGates(input).ran, ['analytics-apply-output']);",
    "assert.deepEqual(executeVerificationGates(input).ran, []);",
    `fs.copyFileSync(${JSON.stringify(path.join(fixtures, 'empty-fail/outputs.json'))}, ${JSON.stringify(path.join(deliverableDir, 'outputs.json'))});`,
    "const consumed = consumeVerificationGates(getSkillByName(handoff.skill), handoff.skill, handoff, handoff.phase, attempt, { dispatchKey: null, handoffPath: null, recoveryCommand: 'review' }, { origin: null });",
    "assert.deepEqual(consumed.unrun.map(item => item.gateId), ['analytics-apply-output']);",
    "assert.deepEqual(executeVerificationGates(input).ran, ['analytics-apply-output']);",
    "assert.equal(Object.values(readHookState(true).gate_runs)[0].outcome.kind, 'failed');",
    `fs.copyFileSync(${JSON.stringify(path.join(fixtures, 'configured-pass/outputs.json'))}, ${JSON.stringify(path.join(deliverableDir, 'outputs.json'))});`,
    "assert.deepEqual(executeVerificationGates(input).ran, ['analytics-apply-output']);",
    "assert.equal(Object.values(readHookState(true).gate_runs)[0].outcome.kind, 'passed');"
  ].join('\n');
  // The probe needs repo-root script imports; env() already spreads
  // process.env and binds the sandbox root, and this override rebinds the
  // project root for the child alone.
  const probe = spawnSync('bun', ['-e', code], {
    cwd: SOURCE_ROOT, env: { ...process.env, ...env({ CLAUDE_PROJECT_DIR: SOURCE_ROOT }) }, encoding: 'utf8'
  });
  expect(probe.status, probe.stdout + probe.stderr).toBe(0);
}, { timeout: 120000 });

// ============================================================================
// Criterion: a run no gate binds prints the true line, never "gates recorded"
// ============================================================================

test('t10a-unbound-route: a dispatch route no gate binds prints the route line and exits 0', () => {
  clearStateArtifacts();
  writeSkill(ROUTED, false, { build: ['phases/build'], 'apply-change': ['subroutines/targeted/apply-change.md'] });
  writeGateScripts(ROUTED);
  writeGates(ROUTED, [{ ...blockingGate('build-gate', 'gate-a.ts'), routes: ['build'] }]);
  const { handoff, log } = pathsFor('unbound-route', ROUTED);
  writeHandoff(handoff, log, 'gates-unbound-route', ROUTED, { route: 'apply-change' });

  const run = runGateRunner(['--step', ROUTED, '--session', 'sess-unbound-route', '--window', handoff, '--opened_at', '1']);
  expect(run.status, 'unbound route exits 0: ' + describeSpawn(run)).toBe(0);
  expect(run.stdout).toContain('no gate binds route apply-change for ' + ROUTED + '; nothing verified by this run');
  expect(run.stdout, 'the false success is gone').not.toContain('gates recorded');
  expect(markerNames(), 'no gate ran').toEqual([]);
}, { timeout: 120000 });

test('t10b-unbound-phase: a phase-bound registry with no match prints the phase line and exits 0', () => {
  clearStateArtifacts();
  writeGates(PLAIN, [{ ...blockingGate('assemble-gate', 'gate-a.ts'), phases: ['assemble'] }]);
  const { handoff, log } = pathsFor('unbound-phase', PLAIN);
  writeHandoff(handoff, log, 'gates-unbound-phase', PLAIN, { phase: 'build' });

  const run = runGateRunner(['--step', PLAIN, '--session', 'sess-unbound-phase', '--window', handoff, '--opened_at', '2']);
  expect(run.status, 'unbound phase exits 0: ' + describeSpawn(run)).toBe(0);
  expect(run.stdout).toContain('no gate binds phase build for ' + PLAIN + '; nothing verified by this run');
  expect(run.stdout).not.toContain('gates recorded');
  expect(markerNames(), 'no gate ran').toEqual([]);
}, { timeout: 120000 });

test('t10c-no-registry: a skill with no verification-gates.json prints the registry line and exits 0', () => {
  clearStateArtifacts();
  writeSkill(BARE, false);
  const { handoff, log } = pathsFor('no-registry', BARE);
  writeHandoff(handoff, log, 'gates-no-registry', BARE);

  const run = runGateRunner(['--step', BARE, '--session', 'sess-no-registry', '--window', handoff, '--opened_at', '3']);
  expect(run.status, 'no registry exits 0: ' + describeSpawn(run)).toBe(0);
  expect(run.stdout).toContain('no gate registry for ' + BARE + '; nothing verified by this run');
  expect(run.stdout).not.toContain('gates recorded');
}, { timeout: 120000 });

test('t10d-already-recorded: a bound route whose gates hold current records keeps the recorded line', () => {
  clearStateArtifacts();
  const { handoff, log } = admitPlain('recorded');
  writeSuccessLog(log, PLAIN);
  const attempt = attemptOf(dispatchFor(handoff));
  seedGateRun(PLAIN, 'gate-a', 'direct-mode', attempt);
  seedGateRun(PLAIN, 'gate-b', 'direct-mode', attempt);

  const run = runGateRunner(['--handoff', handoff]);
  expect(run.status, 'recorded run exits 0: ' + describeSpawn(run)).toBe(0);
  expect(run.stdout).toContain(PLAIN + ' gates recorded for attempt');
  expect(run.stdout, 'recorded gates do not re-execute').not.toContain('; executed:');
  expect(run.stdout).not.toContain('nothing verified');
  expect(markerNames(), 'no gate re-ran').toEqual([]);
}, { timeout: 120000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
