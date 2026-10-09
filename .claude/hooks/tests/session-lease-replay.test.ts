/**
 * R5 SESSION-LEASE REPLAY
 *
 * Replays recorded hook payloads through the real entry points on temp
 * checkouts to prove one orchestration lease per checkout. Session A replays
 * the recorded fixtures under tests/fixtures/subagent-stop-completion/;
 * session B is the same JSON with session_id replaced (the recorded
 * activate-pretool.json is rewritten the same way). The lease file itself is
 * written directly for idle/boundary setup; everything else goes through
 * spawned hook or CLI processes.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';
import { forkPromptEntry } from './harness/paged-prompt';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'session-lease-'));
const TEMP_ROOT2 = fs.mkdtempSync(path.join(os.tmpdir(), 'session-lease-wt-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
const TEST_SPEC_ROOT2 = path.join(TEMP_ROOT2, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const PRETOOL = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const POSTTOOL = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const STOP_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstop-skill.ts');
const READ_PRE = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-read.ts');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const RELEASE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/release-session-lease.ts');

const FIXTURE_DIR = path.join(SOURCE_ROOT, '.claude/hooks/tests/fixtures/subagent-stop-completion');
const SESSION_A = 'sess-lease-a';
const SESSION_B = 'sess-lease-b';
const SESSION_C = 'sess-lease-c';
const LIVE_SKILL = 'test-live-batch';
const POS_SKILL = 'test-lease-positional';
const MIN = 60 * 1000;

function fixture(name: string): Record<string, any> {
  return JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, name), 'utf8'));
}
const FIX_A_PRE = fixture('run-a-pretool.json');
const FIX_A_POST = fixture('run-a-posttool.json');
const FIX_A_STOP = fixture('run-a-subagentstop.json');
const FIX_ACT = fixture('activate-pretool.json');
const AGENT_A = String(FIX_A_POST.tool_response.agentId);
const TU_A = String(FIX_A_PRE.tool_use_id);
const TU_ACT = String(FIX_ACT.tool_use_id);

// ============================================================================
// Filesystem helpers
// ============================================================================

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function leasePathAt(specRoot: string): string {
  return path.join(specRoot, 'orchestrator', 'session-lease.json');
}

function leaseAt(specRoot = TEST_SPEC_ROOT): { session_id: string; last_seen: number } | null {
  const p = leasePathAt(specRoot);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function leaseRawAt(specRoot = TEST_SPEC_ROOT): string | null {
  const p = leasePathAt(specRoot);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
}

function writeLease(sessionId: string, lastSeen: number, specRoot = TEST_SPEC_ROOT): void {
  writeFile(leasePathAt(specRoot), JSON.stringify({ session_id: sessionId, last_seen: lastSeen }));
}

function lockExists(specRoot = TEST_SPEC_ROOT): boolean {
  return fs.existsSync(leasePathAt(specRoot) + '.lock');
}

function hookStatePath(): string {
  return path.join(TEST_SPEC_ROOT, 'orchestrator', '.hook-state.json');
}

function hookState(): Record<string, any> {
  try {
    return JSON.parse(fs.readFileSync(hookStatePath(), 'utf8'));
  } catch {
    return {};
  }
}

function hookStateBytes(): Buffer | null {
  return fs.existsSync(hookStatePath()) ? fs.readFileSync(hookStatePath()) : null;
}

function dispatches(): Record<string, any> {
  return hookState().skill_dispatches ?? {};
}

function writeHookState(patch: Record<string, unknown>): void {
  const merged = { ...hookState(), ...patch };
  writeFile(hookStatePath(), JSON.stringify(merged));
}

function statePath(): string {
  return path.join(TEST_SPEC_ROOT, 'orchestrator', 'state.md');
}

function writeState(fm: string): void {
  writeFile(statePath(), '---\n' + fm + '\n---\n# state\n');
}

function blueprintState(blueprint: string, phase: string, index: number): void {
  writeState(
    'mode: blueprint\n' +
    'blueprint: ' + blueprint + '\n' +
    'phase: ' + phase + '\n' +
    'current_phase_index: ' + index + '\n' +
    'phase_entered_at: ' + (Date.now() - 60000) + '\n'
  );
}

function stateField(key: string): string | null {
  if (!fs.existsSync(statePath())) return null;
  const m = fs.readFileSync(statePath(), 'utf8').match(new RegExp('^' + key + ': (.+)$', 'm'));
  return m ? m[1].trim() : null;
}

function resetSpec(specRoot = TEST_SPEC_ROOT): void {
  fs.rmSync(specRoot, { recursive: true, force: true });
  fs.rmSync(path.join(path.dirname(specRoot), '.temp'), { recursive: true, force: true });
  fs.mkdirSync(path.join(specRoot, 'orchestrator'), { recursive: true });
  writeFile(path.join(specRoot, 'config.md'), [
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

// ============================================================================
// Fixture seeding
// ============================================================================

function skillMd(root: string, name: string): void {
  writeFile(path.join(root, '.claude', 'skills', name, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'version: "1.0.0"',
    'description: replay fixture skill',
    'model: claude-opus-5-5',
    'effort: medium',
    'argument-kind: handoff',
    'output-type: log',
    '---',
    '# ' + name,
    ''
  ].join('\n'));
}

function writeBlueprint(root: string, file: string, frontmatter: string): void {
  writeFile(
    path.join(root, '.claude', 'workspaces', 'global', 'blueprints', file),
    '---\n' + frontmatter + '---\n# body\n'
  );
}

function seedRoot(root: string, specRoot: string, withBlueprints: boolean): void {
  skillMd(root, LIVE_SKILL);
  // Positional skill: no effort pin (guard skips unpinned calls), positional args.
  writeFile(path.join(root, '.claude', 'skills', POS_SKILL, 'SKILL.md'), [
    '---',
    'name: ' + POS_SKILL,
    'version: "1.0.0"',
    'description: positional replay skill',
    'argument-kind: positional',
    'output-type: log',
    '---',
    '# ' + POS_SKILL,
    ''
  ].join('\n'));
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'skills', 'admin-activate-workspace'),
    path.join(root, '.claude', 'skills', 'admin-activate-workspace'),
    { recursive: true }
  );
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(root, '.claude', 'schemas'), { recursive: true });
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template'),
    path.join(root, '.claude', 'workflow', '.spec-template'),
    { recursive: true }
  );
  const lensDir = path.join(root, '.claude', 'skills', 'dev-lens-connector', 'data');
  fs.mkdirSync(lensDir, { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
    path.join(lensDir, 'lens-connector-handoff.schema.json')
  );
  writeFile(
    path.join(root, '.claude', 'workspaces', 'global', 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  if (withBlueprints) {
    writeBlueprint(root, 'test-lease-seq.md', [
      'blueprint: test-lease-seq',
      'workspace_package: global',
      'workspace_scope: global',
      'artifact_root: testing/',
      'planning_root: /testing/plans/',
      'phases:',
      '  - name: p1',
      '    skill: ' + LIVE_SKILL,
      '  - name: p2',
      '    skill: ' + LIVE_SKILL,
      ''
    ].join('\n'));
    writeBlueprint(root, 'test-lease-par.md', [
      'blueprint: test-lease-par',
      'workspace_package: global',
      'workspace_scope: global',
      'artifact_root: testing/',
      'planning_root: /testing/plans/',
      'phases:',
      '  - name: units',
      '    skill: ' + LIVE_SKILL,
      '    parallelizable: true',
      '  - name: review',
      '    skill: ' + LIVE_SKILL,
      ''
    ].join('\n'));
    writeBlueprint(root, 'test-lease-chk.md', [
      'blueprint: test-lease-chk',
      'workspace_package: global',
      'workspace_scope: global',
      'artifact_root: testing/',
      'planning_root: /testing/plans/',
      'phases:',
      '  - name: g0',
      '    skill: ' + LIVE_SKILL,
      '  - name: c1',
      '    skill: ' + LIVE_SKILL,
      '    checkpoint: true',
      '  - name: p2',
      '    skill: ' + LIVE_SKILL,
      ''
    ].join('\n'));
  }
  resetSpec(specRoot);
}

// ============================================================================
// Transcripts
// ============================================================================

function transcriptPath(root: string, sessionId: string): string {
  return path.join(root, '.temp', 'transcripts', sessionId + '.jsonl');
}

function appendTranscript(root: string, sessionId: string, entry: Record<string, unknown>): void {
  const p = transcriptPath(root, sessionId);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.appendFileSync(p, JSON.stringify(entry) + '\n', 'utf8');
}

// The effort guard attributes a Skill call through the assistant entry
// holding this tool_use_id; replay writes one at the running-version floor.
function writeGuardEntry(root: string, sessionId: string, toolUseId: string): void {
  appendTranscript(root, sessionId, {
    type: 'assistant',
    sessionId,
    version: '2.1.280',
    message: { role: 'assistant', content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }] }
  });
}

function writeVerifiedForkTranscript(root: string, sessionId: string, agentId: string): string {
  const p = path.join(root, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  writeFile(p, JSON.stringify(forkPromptEntry(agentId, sessionId)) + '\n' + JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId,
    version: '2.1.280',
    effort: 'medium',
    message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] }
  }) + '\n');
  return p;
}

// ============================================================================
// Spawn harness
// ============================================================================

function childEnv(root: string, specRoot: string, clock?: number): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    CLAUDE_PROJECT_DIR: root,
    TAMDOMA_TEST_SPEC_ROOT: specRoot,
    TAMDOMA_TEST_MODE: 'true'
  };
  if (clock !== undefined) env.TAMDOMA_TEST_NOW_MS = String(clock);
  return env;
}

function runHook(script: string, payload: unknown, clock?: number, root = TEMP_ROOT, specRoot = TEST_SPEC_ROOT): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [script], {
    cwd: root,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 15000,
    env: childEnv(root, specRoot, clock)
  });
}

function runScript(script: string, args: string[] = [], clock?: number, root = TEMP_ROOT, specRoot = TEST_SPEC_ROOT): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [script, ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 15000,
    env: childEnv(root, specRoot, clock)
  });
}

interface AsyncResult { status: number; stdout: string; stderr: string }

async function spawnAsync(argv: string[], payload: unknown | undefined, clock?: number): Promise<AsyncResult> {
  const proc = Bun.spawn(['bun', ...argv], {
    cwd: TEMP_ROOT,
    stdin: payload === undefined ? undefined : Buffer.from(JSON.stringify(payload)),
    stdout: 'pipe',
    stderr: 'pipe',
    env: childEnv(TEMP_ROOT, TEST_SPEC_ROOT, clock)
  });
  const timeout = setTimeout(() => proc.kill(), 20000);
  const [stdout, stderr, status] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited
  ]);
  clearTimeout(timeout);
  return { status, stdout, stderr };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================================================
// Payload builders (recorded JSON, session_id rewritten)
// ============================================================================

function replay(base: Record<string, any>, sessionId: string, root = TEMP_ROOT): Record<string, any> {
  const data = JSON.parse(JSON.stringify(base));
  data.session_id = sessionId;
  data.transcript_path = transcriptPath(root, sessionId);
  return data;
}

function pretool(sessionId: string, args: string, toolUseId = TU_A, root = TEMP_ROOT): Record<string, any> {
  const p = replay(FIX_A_PRE, sessionId, root);
  p.tool_input.args = args;
  p.tool_use_id = toolUseId;
  return p;
}

function receipt(sessionId: string, args: string, agentId: string, toolUseId = TU_A): Record<string, any> {
  const p = replay(FIX_A_POST, sessionId);
  p.tool_input.args = args;
  p.tool_response.agentId = agentId;
  p.tool_use_id = toolUseId;
  return p;
}

function stop(sessionId: string, agentId: string): Record<string, any> {
  const p = replay(FIX_A_STOP, sessionId);
  p.agent_id = agentId;
  p.agent_transcript_path = writeVerifiedForkTranscript(TEMP_ROOT, sessionId, agentId);
  return p;
}

function activatePretool(sessionId: string, root = TEMP_ROOT): Record<string, any> {
  return replay(FIX_ACT, sessionId, root);
}

function posPretool(sessionId: string, args: string): Record<string, any> {
  return { tool_name: 'Skill', tool_input: { skill: POS_SKILL, args }, session_id: sessionId };
}

function posReceipt(sessionId: string, args: string, agentId: string): Record<string, any> {
  return {
    tool_name: 'Skill',
    tool_input: { skill: POS_SKILL, args },
    tool_response: { status: 'forked', agentId, result: 'running' },
    session_id: sessionId
  };
}

function readEvent(sessionId: string): Record<string, any> {
  return { tool_name: 'Read', tool_input: { file_path: '/tmp/session-lease-replay-read' }, session_id: sessionId };
}

// ============================================================================
// Handoffs and blueprints
// ============================================================================

function writeHandoffFile(name: string, handoff: Record<string, unknown>): string {
  writeFile(path.join(TEST_SPEC_ROOT, 'orchestrator', 'handoffs', name), JSON.stringify(handoff, null, 2) + '\n');
  return '/.spec/orchestrator/handoffs/' + name;
}

function directHandoff(name: string): string {
  return writeHandoffFile(name, {
    $schema: 'handoff-v1',
    id: name.replace(/\.json$/, ''),
    mode: 'direct',
    skill: LIVE_SKILL,
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/' + LIVE_SKILL + '/' + name.replace(/\.json$/, '') + '.md' },
    user_confirmation: { proceed: true }
  });
}

function blueprintHandoff(name: string, blueprint: string, phase: string, extra: { manifestPath?: string; units?: string[] } = {}): string {
  const handoff: Record<string, any> = {
    $schema: 'handoff-v1',
    id: name.replace(/\.json$/, ''),
    mode: 'blueprint',
    skill: LIVE_SKILL,
    blueprint,
    phase,
    objective: 'phase ' + phase + ' work',
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/' + LIVE_SKILL + '/' + name.replace(/\.json$/, '') + '.md' }
  };
  if (extra.manifestPath) {
    handoff.inputs.manifest_path = extra.manifestPath;
    handoff.outputs.deliverable_dir = '/.temp/outputs/' + name.replace(/\.json$/, '');
  }
  if (extra.units) {
    handoff.work = { items: extra.units.map((unit_id) => ({ unit_id })) };
  }
  return writeHandoffFile(name, handoff);
}

function writeLogFor(argsPath: string): void {
  const key = argsPath.replace('/.spec/orchestrator/handoffs/', '').replace(/\.json$/, '');
  writeFile(path.join(TEST_SPEC_ROOT, 'testing', 'logs', LIVE_SKILL, key + '.md'), '---\nskill: ' + LIVE_SKILL + '\nstatus: success\n---\n\n# log\n\n## Summary\n\nworked\n\nCoverage: complete\n');
}

// Log with per-unit facts: the dispatched units prove their outcomes through
// the real evaluator (Taken Q1-1a: close reads dispositions, not files).
function writeFactsLogFor(argsPath: string, units: Array<{ unit_id: string; result: 'done' | 'failed' | 'not_run' }>): void {
  const key = argsPath.replace('/.spec/orchestrator/handoffs/', '').replace(/\.json$/, '');
  const residue = units.some((u) => u.result !== 'done');
  const fm = [
    'skill: ' + LIVE_SKILL,
    'result: ' + (residue ? 'PARTIAL' : 'DONE'),
    ...(residue ? ['coverage:', '  residue:', '    - unfinished units remain'] : ['coverage: complete']),
    'units:',
    ...units.flatMap((u) => [
      '  - unit_id: ' + u.unit_id,
      '    result: ' + u.result,
      '    outputs: []',
      '    findings: []'
    ])
  ].join('\n');
  writeFile(path.join(TEST_SPEC_ROOT, 'testing', 'logs', LIVE_SKILL, key + '.md'), '---\n' + fm + '\n---\n\n# log\n');
}

function writeManifest(name: string, units: Array<{ unit_id: string; path: string }>): string {
  const dir = path.join(TEST_SPEC_ROOT, 'testing', 'manifests');
  writeFile(path.join(dir, name), JSON.stringify({ units }, null, 2));
  for (const unit of units) {
    writeFile(path.join(dir, unit.path), 'unit file\n');
  }
  return '/.spec/testing/manifests/' + name;
}

function dispatchKey(argsPath: string): string {
  return argsPath.replace(/^\/+/, '');
}

function admitOrThrow(sessionId: string, args: string, toolUseId: string = TU_A, clock?: number): void {
  writeGuardEntry(TEMP_ROOT, sessionId, toolUseId);
  const r = runHook(PRETOOL, pretool(sessionId, args, toolUseId), clock);
  expect(r.status, 'admission ' + sessionId + ' ' + args + ': ' + r.stderr + r.stdout).toBe(0);
}

// Seed one spec root and both roots up front.
seedRoot(TEMP_ROOT, TEST_SPEC_ROOT, true);
seedRoot(TEMP_ROOT2, TEST_SPEC_ROOT2, false);

// ============================================================================
// Group 1: refusal, idle takeover, release
// ============================================================================

test('r5-c1: refusal leaves state untouched; idle boundary and release admit B', () => {
  resetSpec();
  const argsA = directHandoff('live-001.json');
  admitOrThrow(SESSION_A, argsA);
  writeGuardEntry(TEMP_ROOT, SESSION_B, TU_A);
  const owned = leaseAt();
  expect(owned?.session_id, 'A admission takes the lease').toBe(SESSION_A);
  const lastSeen = owned!.last_seen;

  const stateBefore = hookStateBytes();
  const leaseBefore = leaseRawAt();

  const refused = runHook(PRETOOL, pretool(SESSION_B, argsA), lastSeen + MIN);
  expect(refused.status, 'B refused exit 2: ' + refused.stdout).toBe(2);
  expect(String(refused.stderr)).toContain('session-lease');
  expect(String(refused.stderr)).toContain(SESSION_A);
  expect(String(refused.stderr)).toContain(new Date(lastSeen).toISOString());
  expect(String(refused.stderr)).toContain('release-session-lease.ts');
  const stateAfter = hookStateBytes();
  expect(
    stateBefore === null ? stateAfter === null : stateAfter !== null && stateAfter.equals(stateBefore),
    'byte-identical hook state after refusal'
  ).toBe(true);
  expect(leaseRawAt(), 'lease bytes unchanged after refusal').toBe(leaseBefore);
  expect(lockExists(), 'no lock file left by refused admission').toBe(false);

  // Held through event+31m, free only past it.
  const atBoundary = runHook(PRETOOL, pretool(SESSION_B, argsA), lastSeen + 31 * MIN);
  expect(atBoundary.status, 'still held at +31m boundary').toBe(2);
  const pastIdle = runHook(PRETOOL, pretool(SESSION_B, argsA), lastSeen + 31 * MIN + 1000);
  expect(pastIdle.status, 'B admitted past 31 idle minutes: ' + pastIdle.stderr).toBe(0);
  expect(leaseAt()?.session_id, 'B took over the idle lease').toBe(SESSION_B);

  const released = runScript(RELEASE_CLI);
  expect(released.status, 'release exit: ' + released.stderr).toBe(0);
  expect(String(released.stdout)).toContain(SESSION_B);
  expect(leaseAt(), 'lease file deleted by release').toBe(null);
  expect(lockExists(), 'release left no lock').toBe(false);

  const argsA2 = directHandoff('live-002.json');
  const again = runHook(PRETOOL, pretool(SESSION_B, argsA2));
  expect(again.status, 'B admitted at once after release: ' + again.stderr).toBe(0);
  expect(leaseAt()?.session_id, 'B holds the lease after release').toBe(SESSION_B);
}, { timeout: 120000 });

// ============================================================================
// Group 2: fork bind scoping
// ============================================================================

test('r5-c2: owner fork binds; reads and non-scoped Skills never touch the lease', () => {
  resetSpec();

  // Positional fork binds with no lease held.
  const pos1 = runHook(POSTTOOL, posReceipt(SESSION_B, 'pos-arg-1', 'pos-agent-1'));
  expect(pos1.status, 'leaseless positional receipt: ' + pos1.stderr).toBe(0);
  expect(dispatches()['pos-arg-1']?.agent_id, 'leaseless positional bind').toBe('pos-agent-1');
  expect(leaseAt(), 'positional receipt did not take a lease').toBe(null);

  const argsA = directHandoff('live-010.json');
  admitOrThrow(SESSION_A, argsA);
  expect(leaseAt()?.session_id).toBe(SESSION_A);

  // A's recorded forked receipt binds under A's lease.
  const bound = runHook(POSTTOOL, receipt(SESSION_A, argsA, AGENT_A));
  expect(bound.status, 'owner fork receipt: ' + bound.stderr).toBe(0);
  expect(dispatches()[dispatchKey(argsA)]?.agent_id, 'A fork bound').toBe(AGENT_A);
  expect(leaseAt()?.session_id, 'A still owns').toBe(SESSION_A);

  // B reads and B's positional Skill are allowed while A owns.
  const read = runHook(READ_PRE, readEvent(SESSION_B));
  expect(read.status, 'B read allowed under A lease: ' + read.stderr).toBe(0);
  const posPre = runHook(PRETOOL, posPretool(SESSION_B, 'pos-arg-2'));
  expect(posPre.status, 'B positional admission under A lease: ' + posPre.stderr).toBe(0);
  expect(leaseAt()?.session_id, 'non-scoped events never take the lease').toBe(SESSION_A);

  // Positional fork binds while another session owns the lease.
  const pos2 = runHook(POSTTOOL, posReceipt(SESSION_B, 'pos-arg-2', 'pos-agent-2'));
  expect(pos2.status, 'positional receipt under A lease: ' + pos2.stderr).toBe(0);
  expect(dispatches()['pos-arg-2']?.agent_id, 'positional bound under foreign lease').toBe('pos-agent-2');
}, { timeout: 120000 });

// ============================================================================
// Group 3: late events from the released owner
// ============================================================================

test('r5-c3: after release and B take, A late receipt/stop/nested admission do not bind or advance', () => {
  resetSpec();
  blueprintState('test-lease-seq', 'p1', 0);
  const argsA = blueprintHandoff('h-a3.json', 'test-lease-seq', 'p1');
  const argsB = blueprintHandoff('h-b3.json', 'test-lease-seq', 'p1');

  admitOrThrow(SESSION_A, argsA);
  expect(runHook(POSTTOOL, receipt(SESSION_A, argsA, AGENT_A)).status, 'A bound while owner').toBe(0);
  expect(dispatches()[dispatchKey(argsA)]?.agent_id).toBe(AGENT_A);

  expect(runScript(RELEASE_CLI).status, 'release').toBe(0);
  admitOrThrow(SESSION_B, argsB);
  expect(leaseAt()?.session_id, 'B owns after take').toBe(SESSION_B);

  // A's late receipt: refused before binding, agent unchanged.
  const lateReceipt = runHook(POSTTOOL, receipt(SESSION_A, argsA, 'a-late-agent'));
  expect(lateReceipt.status, 'late receipt exits clean: ' + lateReceipt.stderr).toBe(0);
  expect(dispatches()[dispatchKey(argsA)]?.agent_id, 'late receipt rebound nothing').toBe(AGENT_A);
  expect(leaseAt()?.session_id, 'B still owns').toBe(SESSION_B);

  // A's late stop on its bound record: claims but never advances the phase.
  const lateStop = runHook(STOP_HOOK, stop(SESSION_A, AGENT_A));
  expect(lateStop.status, 'late stop exits clean: ' + lateStop.stderr).toBe(0);
  expect(stateField('phase'), 'late stop advanced nothing').toBe('p1');
  expect(stateField('current_phase_index'), 'index unchanged').toBe('0');
  expect(leaseAt()?.session_id).toBe(SESSION_B);

  // A's nested Skill admission is refused outright.
  const argsA2 = blueprintHandoff('h-a3b.json', 'test-lease-seq', 'p1');
  const nested = runHook(PRETOOL, pretool(SESSION_A, argsA2));
  expect(nested.status, 'nested admission refused').toBe(2);
  expect(String(nested.stderr)).toContain('session-lease');
}, { timeout: 120000 });

// ============================================================================
// Group 4: activate admission per checkout
// ============================================================================

test('r5-c4: activate-workspace refused under foreign lease; per-checkout leases after take', () => {
  resetSpec();
  writeLease(SESSION_A, Date.now());
  writeGuardEntry(TEMP_ROOT, SESSION_B, TU_ACT);
  writeGuardEntry(TEMP_ROOT2, SESSION_B, TU_ACT);

  const refused = runHook(PRETOOL, activatePretool(SESSION_B));
  expect(refused.status, 'B activate refused while A owns').toBe(2);
  expect(String(refused.stderr)).toContain('session-lease');
  expect(String(refused.stderr)).toContain(SESSION_A);
  expect(lockExists(), 'refused activate leaves no lock').toBe(false);

  fs.rmSync(leasePathAt(TEST_SPEC_ROOT), { force: true });
  const leaseless = runHook(PRETOOL, activatePretool(SESSION_B));
  expect(leaseless.status, 'leaseless activate takes the lease: ' + leaseless.stderr).toBe(0);
  expect(leaseAt()?.session_id, 'activate wrote the lease').toBe(SESSION_B);

  const again = runHook(PRETOOL, activatePretool(SESSION_B));
  expect(again.status, 'workspace switch still the owner: ' + again.stderr).toBe(0);
  expect(leaseAt()?.session_id, 'owner unchanged by workspace switch').toBe(SESSION_B);

  const worktree = runHook(PRETOOL, activatePretool(SESSION_B, TEMP_ROOT2), undefined, TEMP_ROOT2, TEST_SPEC_ROOT2);
  expect(worktree.status, 'linked worktree activates: ' + worktree.stderr).toBe(0);
  expect(leaseAt(TEST_SPEC_ROOT2)?.session_id, 'worktree lease belongs to B').toBe(SESSION_B);
  expect(leaseAt()?.session_id, 'main checkout lease unchanged').toBe(SESSION_B);
}, { timeout: 120000 });

// ============================================================================
// Group 5: refresh and the throttle boundary
// ============================================================================

test('r5-c5: delayed refresh is inert; throttled last_seen holds 30m and frees past 31m', () => {
  resetSpec();
  const argsB = directHandoff('live-020.json');
  const event = Date.now();
  writeGuardEntry(TEMP_ROOT, SESSION_B, TU_A);
  expect(runHook(PRETOOL, pretool(SESSION_B, argsB), event).status, 'B takes lease').toBe(0);
  expect(leaseAt(), 'lease stamped at the take time').toEqual({ session_id: SESSION_B, last_seen: event });

  // A's late refresh after B took the lease writes nothing.
  expect(runHook(READ_PRE, readEvent(SESSION_A), event + 5 * MIN).status).toBe(0);
  expect(leaseAt(), 'A refresh leaves B owner and last_seen').toEqual({ session_id: SESSION_B, last_seen: event });

  // An event 59s later stays inside the throttle: last_seen does not move.
  expect(runHook(READ_PRE, readEvent(SESSION_B), event + 59 * 1000).status).toBe(0);
  expect(leaseAt()?.last_seen, 'throttled refresh held last_seen').toBe(event);

  // C is still refused at event+30m and at the event+31m boundary.
  writeGuardEntry(TEMP_ROOT, SESSION_C, TU_A);
  expect(runHook(PRETOOL, pretool(SESSION_C, argsB), event + 30 * MIN).status, 'held at +30m').toBe(2);
  expect(runHook(PRETOOL, pretool(SESSION_C, argsB), event + 31 * MIN).status, 'held at +31m').toBe(2);
  expect(leaseAt(), 'file untouched through the held window').toEqual({ session_id: SESSION_B, last_seen: event });

  const free = runHook(PRETOOL, pretool(SESSION_C, argsB), event + 31 * MIN + 1000);
  expect(free.status, 'C takes past 31 idle minutes: ' + free.stderr).toBe(0);
  expect(leaseAt()?.session_id).toBe(SESSION_C);
}, { timeout: 120000 });

// ============================================================================
// Group 6: release races
// ============================================================================

test('r5-c6a: release races admission, binding and hook completion without deadlock', async () => {
  resetSpec();
  const argsRace = directHandoff('h-race-admit.json');

  // Release vs admission: either order ends with no lock and a coherent lease.
  writeLease(SESSION_A, Date.now());
  writeGuardEntry(TEMP_ROOT, SESSION_B, TU_A);
  const [relA, admA] = await Promise.all([
    spawnAsync([RELEASE_CLI], undefined),
    spawnAsync([PRETOOL], pretool(SESSION_B, argsRace))
  ]);
  expect(relA.status, 'release finishes').toBe(0);
  expect([0, 2].includes(admA.status), 'admission exits allow or lease-refuse, got ' + admA.status + ': ' + admA.stderr).toBe(true);
  expect(lockExists(), 'no lock after admission race').toBe(false);
  const coherent = admA.status === 0 ? leaseAt()?.session_id === SESSION_B : true;
  expect(coherent, 'lease coherent with admission outcome').toBe(true);

  // Release vs forked-receipt binding on A's unbound record.
  resetSpec();
  const argsBind = directHandoff('h-race-bind.json');
  admitOrThrow(SESSION_A, argsBind);
  const [relB, recB] = await Promise.all([
    spawnAsync([RELEASE_CLI], undefined),
    spawnAsync([POSTTOOL], receipt(SESSION_A, argsBind, 'agent-race'))
  ]);
  expect(relB.status).toBe(0);
  expect(recB.status, 'raced receipt exits: ' + recB.stderr).toBe(0);
  expect(leaseAt(), 'release deleted the lease').toBe(null);
  expect(lockExists(), 'no lock after binding race').toBe(false);

  // Release vs hook completion: A's bound dispatch stop lands either before
  // the delete or not at all; the lease is gone either way.
  resetSpec();
  blueprintState('test-lease-seq', 'p1', 0);
  const argsComp = blueprintHandoff('h-race-comp.json', 'test-lease-seq', 'p1');
  admitOrThrow(SESSION_A, argsComp);
  expect(runHook(POSTTOOL, receipt(SESSION_A, argsComp, AGENT_A)).status).toBe(0);
  const [relC, stopC] = await Promise.all([
    spawnAsync([RELEASE_CLI], undefined),
    spawnAsync([STOP_HOOK], stop(SESSION_A, AGENT_A))
  ]);
  expect(relC.status).toBe(0);
  expect(stopC.status, 'raced stop exits: ' + stopC.stderr).toBe(0);
  expect(leaseAt(), 'lease deleted after completion race').toBe(null);
  expect(lockExists(), 'no lock after completion race').toBe(false);
  if (stateField('phase') === 'p2') {
    expect(dispatches()[dispatchKey(argsComp)]?.completed_at !== undefined, 'advanced completion finalized').toBe(true);
  }
}, { timeout: 120000 });

test('r5-c6b: release races advance-phase and checkpoint approval', async () => {
  // advance-phase runs under the lease lock only; it finishes either way.
  resetSpec();
  blueprintState('test-lease-par', 'units', 0);
  const manifest = writeManifest('m-race.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const argsUnits = blueprintHandoff('h-race-units.json', 'test-lease-par', 'units', { manifestPath: manifest, units: ['u1'] });
  admitOrThrow(SESSION_B, argsUnits);
  // Taken Q1-1a: u1 proves done so the raced close can pass on coverage.
  writeFactsLogFor(argsUnits, [{ unit_id: 'u1', result: 'done' }]);
  expect(runHook(POSTTOOL, receipt(SESSION_B, argsUnits, 'agent-units')).status).toBe(0);
  expect(runHook(STOP_HOOK, stop(SESSION_B, 'agent-units')).status, 'units dispatch completes').toBe(0);
  const [relA, adv] = await Promise.all([
    spawnAsync([RELEASE_CLI], undefined),
    spawnAsync([ADVANCE_CLI, '--from', 'units', '--manifest', manifest], undefined)
  ]);
  expect(relA.status, 'release finishes').toBe(0);
  expect(adv.status, 'advance finishes: ' + adv.stderr).toBe(0);
  expect(String(adv.stdout)).toContain('units -> review');
  expect(stateField('phase'), 'parallel phase closed').toBe('review');
  expect(leaseAt(), 'lease deleted').toBe(null);
  expect(lockExists(), 'no lock after advance race').toBe(false);

  // Checkpoint approval under the same lock.
  resetSpec();
  blueprintState('test-lease-chk', 'c1', 1);
  writeHookState({
    checkpoint_gate: {
      blueprint: 'test-lease-chk',
      phase: 'c1',
      phaseIndex: 1,
      skill: LIVE_SKILL,
      status: 'awaiting_user',
      createdAt: Date.now(),
      resolvedAt: null
    }
  });
  writeLease(SESSION_B, Date.now());
  const [relB, approve] = await Promise.all([
    spawnAsync([RELEASE_CLI], undefined),
    spawnAsync([PROMPT_HOOK], { hook_event_name: 'UserPromptSubmit', session_id: SESSION_B, prompt: 'APPROVE' })
  ]);
  expect(relB.status, 'release finishes').toBe(0);
  expect(approve.status, 'approval finishes: ' + approve.stderr).toBe(0);
  expect(hookState().checkpoint_gate, 'gate resolved').toBe(undefined);
  expect(stateField('phase'), 'checkpoint phase advanced').toBe('p2');
  expect(lockExists(), 'no lock after approval race').toBe(false);
}, { timeout: 120000 });

test('r5-c6c: release during awaited in-admission enforcement waits, then lands', async () => {
  resetSpec();
  // An open inline interval keeps B's admission inside the 3s reconcile poll
  // while it holds the lease lock; the release waits for that lock, then
  // deletes the lease record the admission already wrote.
  writeGuardEntry(TEMP_ROOT, SESSION_B, 'tu-b-held');
  appendTranscript(TEMP_ROOT, SESSION_B, {
    type: 'user',
    isSidechain: false,
    sessionId: SESSION_B,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu-inline-start', content: 'ok' }] }
  });
  appendTranscript(TEMP_ROOT, SESSION_B, {
    type: 'assistant',
    isSidechain: false,
    sessionId: SESSION_B,
    version: '2.1.280',
    effort: 'medium',
    message: { role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: 'working' }] }
  });
  writeHookState({
    pending_inline_completions: {
      'sess-inline-1': {
        session_id: SESSION_B,
        skill: LIVE_SKILL,
        start_tool_use_id: 'tu-inline-start',
        transcript_path: transcriptPath(TEMP_ROOT, SESSION_B),
        expected: { model: 'claude-opus-5-5', effort: 'medium' },
        ctx: { skillName: LIVE_SKILL, argsPath: '/.spec/orchestrator/handoffs/h-inline-open.json' }
      }
    }
  });
  const argsHeld = directHandoff('h-held.json');

  const admission = spawnAsync([PRETOOL], pretool(SESSION_B, argsHeld, 'tu-b-held'));
  await sleep(700);
  const release = spawnAsync([RELEASE_CLI], undefined);
  const [adm, rel] = await Promise.all([admission, release]);

  expect(adm.status, 'awaited admission finishes: ' + adm.stderr).toBe(0);
  expect(rel.status, 'release finishes').toBe(0);
  expect(String(rel.stdout)).toContain(SESSION_B);
  expect(leaseAt(), 'release landed after the lease record existed').toBe(null);
  expect(lockExists(), 'no lock file left').toBe(false);

  // The async contender did not block the admission continuation: the next
  // admission retakes immediately.
  const argsNext = directHandoff('h-next.json');
  writeGuardEntry(TEMP_ROOT, SESSION_B, 'tu-b-next');
  const next = runHook(PRETOOL, pretool(SESSION_B, argsNext, 'tu-b-next'));
  expect(next.status, 'admission continuation retakes: ' + next.stderr).toBe(0);
  expect(leaseAt()?.session_id).toBe(SESSION_B);
}, { timeout: 120000 });

test('r5-c6d: in-admission reconcile reaches progression without deadlock', () => {
  resetSpec();
  blueprintState('test-lease-seq', 'p1', 0);
  const argsRec = blueprintHandoff('h-rec.json', 'test-lease-seq', 'p1');
  const key = dispatchKey(argsRec);
  writeHookState({
    skill_dispatches: {
      [key]: {
        session_id: SESSION_B,
        skill: LIVE_SKILL,
        handoff_path: key,
        log_path: '/.spec/testing/logs/' + LIVE_SKILL + '/h-rec.md',
        window_key: key,
        tool_use_id: 'tu-rec-start',
        expected_pin: { model: 'claude-opus-5-5', effort: 'medium' },
        opened_at: Date.now() - 5000
      }
    },
    pending_inline_completions: {
      'sess-inline-2': {
        session_id: SESSION_B,
        skill: LIVE_SKILL,
        start_tool_use_id: 'tu-rec-start',
        transcript_path: transcriptPath(TEMP_ROOT, SESSION_B),
        expected: { model: 'claude-opus-5-5', effort: 'medium' },
        ctx: { skillName: LIVE_SKILL, argsPath: argsRec }
      }
    }
  });
  writeLogFor(argsRec);
  writeGuardEntry(TEMP_ROOT, SESSION_B, 'tu-b-adm');
  // Closed interval: tool_result for the pending start, one pinned assistant
  // entry, then the closing Skill tool_use boundary.
  appendTranscript(TEMP_ROOT, SESSION_B, {
    type: 'user',
    isSidechain: false,
    sessionId: SESSION_B,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu-rec-start', content: 'ok' }] }
  });
  appendTranscript(TEMP_ROOT, SESSION_B, {
    type: 'assistant',
    isSidechain: false,
    sessionId: SESSION_B,
    version: '2.1.280',
    effort: 'medium',
    message: { role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: 'work' }] }
  });
  appendTranscript(TEMP_ROOT, SESSION_B, {
    type: 'assistant',
    isSidechain: false,
    sessionId: SESSION_B,
    version: '2.1.280',
    message: { role: 'assistant', content: [{ type: 'tool_use', id: 'tu-close-1', name: 'Skill', input: {} }] }
  });

  const argsAdm = blueprintHandoff('h-adm.json', 'test-lease-seq', 'p1');
  const r = runHook(PRETOOL, pretool(SESSION_B, argsAdm, 'tu-b-adm'));
  expect(r.status, 'admission with reconcile finishes: ' + r.stderr + r.stdout).toBe(0);
  // Reconcile completed the seeded dispatch and advanced p1 -> p2; departed
  // phase records are deleted on advance.
  expect(dispatches()[key], 'departed-phase dispatch deleted').toBe(undefined);
  expect(hookState().pending_inline_completions ?? {}, 'pending inline entry drained').toEqual({});
  expect(stateField('phase'), 'reconcile progression advanced p1 -> p2').toBe('p2');
  expect(leaseAt()?.session_id, 'B holds the lease').toBe(SESSION_B);
  expect(lockExists(), 'no lock left').toBe(false);
}, { timeout: 120000 });

// ============================================================================
// Group 7: post-release unowned and expired files
// ============================================================================

test('r5-c7: pre-take late ops are unowned; expired file runs zero callbacks', () => {
  resetSpec();
  blueprintState('test-lease-seq', 'p1', 0);
  const argsA = blueprintHandoff('h-a7.json', 'test-lease-seq', 'p1');
  admitOrThrow(SESSION_A, argsA);
  expect(runHook(POSTTOOL, receipt(SESSION_A, argsA, AGENT_A)).status).toBe(0);
  expect(runScript(RELEASE_CLI).status, 'release').toBe(0);
  expect(leaseAt()).toBe(null);

  // Late binding on a leaseless checkout: unowned, no rebind, no file.
  const argsA2 = blueprintHandoff('h-a7b.json', 'test-lease-seq', 'p1');
  const lateBind = runHook(POSTTOOL, receipt(SESSION_A, argsA2, 'a7-late'));
  expect(lateBind.status, 'unowned receipt exits clean: ' + lateBind.stderr).toBe(0);
  expect(dispatches()[dispatchKey(argsA2)]?.agent_id, 'nothing bound').toBe(undefined);
  expect(leaseAt(), 'unowned receipt created no lease').toBe(null);

  // Late completion: the bound dispatch is claimed but progression is
  // unowned, so the phase never advances and no lease reappears.
  const lateStop = runHook(STOP_HOOK, stop(SESSION_A, AGENT_A));
  expect(lateStop.status, 'unowned stop exits clean: ' + lateStop.stderr).toBe(0);
  expect(stateField('phase'), 'unowned completion advanced nothing').toBe('p1');
  expect(leaseAt(), 'unowned completion created no lease').toBe(null);
  expect(lockExists(), 'no lock file left').toBe(false);

  // Expired file: a non-owner event past the idle limit runs zero callbacks
  // and leaves the stale bytes in place (no renew, no take).
  const staleAt = Date.now() - 60 * MIN;
  writeLease(SESSION_A, staleAt);
  const staleRaw = leaseRawAt();
  const expired = runHook(POSTTOOL, receipt(SESSION_B, argsA, 'b7-ghost'), staleAt + 31 * MIN + 1000);
  expect(expired.status, 'expired-file receipt exits clean: ' + expired.stderr).toBe(0);
  expect(dispatches()[dispatchKey(argsA)]?.agent_id, 'expired file bound nothing').toBe(AGENT_A);
  expect(leaseRawAt(), 'expired file neither renewed nor taken').toBe(staleRaw);
}, { timeout: 120000 });
