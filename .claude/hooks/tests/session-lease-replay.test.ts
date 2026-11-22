/**
 * R5 SESSION-LEASE REPLAY
 *
 * Lease-state semantics are asserted in-process through the exported lease
 * and hook-state primitives the spawned hooks call (withLeaseAdmission,
 * withLeaseOwner, withLeaseLock, refreshLease, leaseNow, readHookState,
 * bindDispatchAgent, handleSubagentStop, completeDispatch). What only real
 * spawned processes can prove stays spawned: the pretool-skill lease-
 * admission refusal (admission is pretool internals; runAdmission is not
 * exported) and the two release races (release\u2225admission/bind/stop and
 * release\u2225advance-phase/checkpoint-approval).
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
delete process.env.TAMDOMA_TEST_NOW_MS;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

// In-process modules resolve the pinned root/spec from the env above.
const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
const {
  isLeaseScoped,
  leaseNow,
  readLeaseFile,
  refreshLease,
  withLeaseAdmission,
  withLeaseLock,
  withLeaseOwner,
  LEASE_IDLE_MS
} = require('../infrastructure/session-lease') as typeof import('../infrastructure/session-lease');
const { invalidateCache, mutateHookStateStrict } = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  bindDispatchAgent,
  recordHandback,
  stampDispatchForked,
  takePendingInlineCompletion
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { openDeclaredOutputAuthority } = require('../pretool/declared-output-window') as typeof import('../pretool/declared-output-window');
const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
const { handleSubagentStop } = require('../posttool/subagentstop-skill') as typeof import('../posttool/subagentstop-skill');
const { completeDispatch } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');
const { findInlineInterval } = require('../infrastructure/effort-evidence') as typeof import('../infrastructure/effort-evidence');
const {
  getSkillEffortPin,
  invalidateCache: invalidateSkillRegistryCache
} = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const { normalizeRepoRelative, resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

const PRETOOL = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');
const POSTTOOL = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const STOP_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/posttool/subagentstop-skill.ts');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const RELEASE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/release-session-lease.ts');
const APPROVE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/approve-checkpoint.ts');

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
const AGENT_A = String(FIX_A_POST.tool_response.agentId);
const TU_A = String(FIX_A_PRE.tool_use_id);
const EXPECTED_PIN = { model: 'claude-opus-5-5', effort: 'medium' };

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
  invalidateCache();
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
  invalidateCache();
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
    'context: fork',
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
    version: '2.1.295',
    message: { role: 'assistant', content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }] }
  });
}

function writeVerifiedForkTranscript(root: string, sessionId: string, agentId: string): string {
  const p = path.join(root, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  const handbackId = 'toolu_handback';
  writeFile(p, JSON.stringify(forkPromptEntry(agentId, sessionId)) + '\n' + JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId,
    version: '2.1.295',
    effort: 'medium',
    message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] }
  }) + '\n' + JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId,
    version: '2.1.295',
    effort: 'medium',
    message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: handbackId, name: 'SubagentHandback', input: { message: 'DONE' } }] }
  }) + '\n' + JSON.stringify({
    type: 'user',
    agentId,
    sessionId,
    toolUseResult: { success: true, message: 'Handback delivered to parent' },
    toolEndsTurn: true,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: handbackId, content: 'Handback delivered to parent' }] }
  }) + '\n');
  return p;
}

// ============================================================================
// Spawn harness (kept cases only)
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
  // The transcript shows the worker's SubagentHandback delivered, so the
  // ledger carries it: under the offer-evidence rule an offered worker
  // without a handback would suspend the stop.
  recordHandback(sessionId, agentId, 'toolu_handback', 'DONE');
  return p;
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
    outputs: { log_path: '/.spec/testing/logs/' + LIVE_SKILL + '/2026-11-12-' + name.replace(/\.json$/, '') + '.md' },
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
    outputs: { log_path: '/.spec/testing/logs/' + LIVE_SKILL + '/2026-11-12-' + name.replace(/\.json$/, '') + '.md' }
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
  writeFile(path.join(TEST_SPEC_ROOT, 'testing', 'logs', LIVE_SKILL, '2026-11-12-' + key + '.md'), '---\nskill: ' + LIVE_SKILL + '\nstatus: success\n---\n\n# log\n\n## Summary\n\nworked\n\nCoverage: complete\n');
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
  writeFile(path.join(TEST_SPEC_ROOT, 'testing', 'logs', LIVE_SKILL, '2026-11-12-' + key + '.md'), '---\n' + fm + '\n---\n\n# log\n');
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

// ============================================================================
// In-process lease primitives
// ============================================================================

// Pins the repo/spec roots for the in-process lease and state calls, drops
// every module cache before fn, and releases the override after.
async function inTempRoot(fn: () => Promise<void> | void): Promise<void> {
  setRepoRootOverride(TEMP_ROOT);
  invalidateCache();
  invalidateSkillRegistryCache();
  resetWorkspaceCache();
  try {
    await fn();
  } finally {
    resetRepoRootCache();
  }
}

// What the spawned pretool take writes: the lease take itself plus the
// admission record (declared-output window + dispatch + effort pin), all
// through the same exported calls runAdmission makes.
async function admitLease(sessionId: string, argsPath: string, toolUseId: string, now = leaseNow()): Promise<void> {
  const parsed = parseHandoffFile(argsPath);
  if (parsed === null) throw new Error('admitLease: unparseable handoff ' + argsPath);
  const admission = await withLeaseAdmission(sessionId, now, async () => {
    openDeclaredOutputAuthority(argsPath, parsed.handoff, {
      sessionId,
      skillName: LIVE_SKILL,
      toolUseId
    });
    const pin = getSkillEffortPin(LIVE_SKILL);
    if (pin !== null) {
      mutateHookStateStrict((state) => {
        const dispatch = state.skill_dispatches?.[dispatchKey(argsPath)];
        if (dispatch) dispatch.expected_pin = pin;
      });
    }
    return { decision: 'allow' } as const;
  });
  if (admission.status !== 'owner') throw new Error('admitLease refused: ' + admission.reason);
}

// What the spawned forked receipt runs: lease-scoped receipts bind the agent
// only while this session owns the lease; refusal stamps the unbound ids and
// leaves the record untouched. Returns the bind status on an owner run, the
// refusal reason otherwise.
function bindReceipt(sessionId: string, argsPath: string, agentId: string, toolUseId = TU_A): 'bound' | 'rejected' | 'owned-by-other' | 'unowned' {
  const windowKey = dispatchKey(argsPath);
  const leaseResult = withLeaseOwner(sessionId, leaseNow(), null, () =>
    bindDispatchAgent(windowKey, {
      agent_id: agentId,
      session_id: sessionId,
      skill: LIVE_SKILL,
      tool_use_id: toolUseId,
      expected_pin: getSkillEffortPin(LIVE_SKILL) ?? undefined
    }));
  if (leaseResult.status !== 'owner') {
    stampDispatchForked(windowKey, true, { agent_id: agentId });
    return leaseResult.reason;
  }
  const bind = leaseResult.value;
  if (bind.status === 'bound') {
    stampDispatchForked(windowKey, true);
  } else {
    stampDispatchForked(windowKey, true, { agent_id: agentId });
  }
  return bind.status;
}

// What release-session-lease.ts runs: the lease file read+delete under the
// lease lock. Returns the released lease contents.
function releaseLeaseInProcess(): { session_id: string; last_seen: number } | null {
  return withLeaseLock(null, () => {
    const lease = readLeaseFile();
    if (fs.existsSync(leasePathAt(TEST_SPEC_ROOT))) {
      fs.unlinkSync(leasePathAt(TEST_SPEC_ROOT));
    }
    return lease;
  });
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
// Group 1: spawned lease-admission refusal (the take is pretool internals)
// ============================================================================

test('r5-c1: spawned refusal under a held lease leaves state untouched', () => {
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
}, { timeout: 120000 });

// ============================================================================
// Group 2: fork bind scoping (in-process)
// ============================================================================

test('r5-c2i: owner fork binds; refresh and non-scoped predicates never touch the lease', async () => {
  await inTempRoot(async () => {
    resetSpec();
    // Positional skill calls are never lease-scoped: the spawned
    // pretool/posttool read the same predicate before any lease logic.
    expect(isLeaseScoped(POS_SKILL, false), 'positional skill not lease-scoped').toBe(false);
    expect(isLeaseScoped(LIVE_SKILL, true), 'handoff skill is lease-scoped').toBe(true);

    // Positional receipt binds with no lease held.
    const posKey = dispatchKey('pos-arg-1');
    const posBound = bindDispatchAgent(posKey, {
      agent_id: 'pos-agent-1',
      session_id: SESSION_B,
      skill: POS_SKILL
    });
    expect(posBound.status, 'leaseless positional bind').toBe('bound');
    expect(dispatches()[posKey]?.agent_id, 'leaseless positional bind').toBe('pos-agent-1');
    expect(leaseAt(), 'positional bind did not take a lease').toBe(null);

    const argsA = directHandoff('live-010.json');
    await admitLease(SESSION_A, argsA, TU_A);
    expect(leaseAt()?.session_id).toBe(SESSION_A);

    // A's recorded forked receipt binds under A's lease.
    expect(bindReceipt(SESSION_A, argsA, AGENT_A), 'owner fork receipt').toBe('bound');
    expect(dispatches()[dispatchKey(argsA)]?.agent_id, 'A fork bound').toBe(AGENT_A);
    expect(leaseAt()?.session_id, 'A still owns').toBe(SESSION_A);

    // A non-owner event refreshes nothing; a positional receipt binds
    // directly even while A owns the lease.
    refreshLease(SESSION_B, leaseNow());
    expect(leaseAt()?.session_id, 'non-owner refresh is inert').toBe(SESSION_A);
    const pos2Key = dispatchKey('pos-arg-2');
    const pos2 = bindDispatchAgent(pos2Key, {
      agent_id: 'pos-agent-2',
      session_id: SESSION_B,
      skill: POS_SKILL
    });
    expect(pos2.status, 'positional bind under foreign lease').toBe('bound');
    expect(dispatches()[pos2Key]?.agent_id, 'positional bound under foreign lease').toBe('pos-agent-2');
    expect(leaseAt()?.session_id, 'non-scoped events never take the lease').toBe(SESSION_A);
  });
}, { timeout: 30000 });

// ============================================================================
// Group 3: late events from the released owner (in-process)
// ============================================================================

test('r5-c3i: after release and B take, A late bind/stop/admission do not bind or advance', async () => {
  await inTempRoot(async () => {
    resetSpec();
    blueprintState('test-lease-seq', 'p1', 0);
    const argsA = blueprintHandoff('h-a3.json', 'test-lease-seq', 'p1');
    const argsB = blueprintHandoff('h-b3.json', 'test-lease-seq', 'p1');

    await admitLease(SESSION_A, argsA, TU_A);
    expect(bindReceipt(SESSION_A, argsA, AGENT_A), 'A bound while owner').toBe('bound');
    expect(dispatches()[dispatchKey(argsA)]?.agent_id).toBe(AGENT_A);

    expect(releaseLeaseInProcess()?.session_id, 'release deletes A lease').toBe(SESSION_A);
    await admitLease(SESSION_B, argsB, TU_A);
    expect(leaseAt()?.session_id, 'B owns after take').toBe(SESSION_B);

    // A's late receipt: refused before binding, agent unchanged.
    const argsA2 = blueprintHandoff('h-a3b.json', 'test-lease-seq', 'p1');
    const late = bindReceipt(SESSION_A, argsA, 'a-late-agent');
    expect(late, 'late receipt refused by the lease').toBe('owned-by-other');
    expect(dispatches()[dispatchKey(argsA)]?.agent_id, 'late receipt rebound nothing').toBe(AGENT_A);
    expect(dispatches()[dispatchKey(argsA2)], 'no record for the never-admitted handoff').toBe(undefined);
    expect(leaseAt()?.session_id, 'B still owns').toBe(SESSION_B);

    // A's late stop on its bound record: claimed but the lease-scoped
    // progression is refused, so the phase never advances.
    writeLogFor(argsA);
    const lateStop = await handleSubagentStop(stop(SESSION_A, AGENT_A));
    expect(lateStop, 'late stop completes the dispatch').toBe('completed');
    expect(dispatches()[dispatchKey(argsA)]?.claimed_at !== undefined, 'bound dispatch claimed').toBe(true);
    expect(stateField('phase'), 'late stop advanced nothing').toBe('p1');
    expect(stateField('current_phase_index'), 'index unchanged').toBe('0');
    expect(leaseAt()?.session_id).toBe(SESSION_B);

    // A's nested Skill admission is refused outright.
    const nested = await withLeaseAdmission(SESSION_A, leaseNow(), async () => ({ decision: 'allow' } as const));
    expect(nested.status, 'nested admission refused').toBe('refused');
    if (nested.status === 'refused') {
      expect(nested.reason).toBe('owned-by-other');
      if (nested.reason === 'owned-by-other') {
        expect(nested.owner).toBe(SESSION_B);
      }
    }
  });
}, { timeout: 30000 });

// ============================================================================
// Group 4: lease admission per checkout (in-process)
// ============================================================================

test('r5-c4i: foreign lease refuses admission; take, re-take and per-checkout leases', async () => {
  await inTempRoot(async () => {
    resetSpec();
    writeLease(SESSION_A, leaseNow());
    const refused = await withLeaseAdmission(SESSION_B, leaseNow(), async () => ({ decision: 'allow' } as const));
    expect(refused.status, 'B refused while A owns').toBe('refused');
    if (refused.status === 'refused') {
      expect(refused.reason).toBe('owned-by-other');
      if (refused.reason === 'owned-by-other') {
        expect(refused.owner).toBe(SESSION_A);
      }
    }
    expect(lockExists(), 'refused admission leaves no lock').toBe(false);

    fs.rmSync(leasePathAt(TEST_SPEC_ROOT), { force: true });
    const leaseless = await withLeaseAdmission(SESSION_B, leaseNow(), async () => ({ decision: 'allow' } as const));
    expect(leaseless.status, 'leaseless admission takes the lease').toBe('owner');
    expect(leaseAt()?.session_id, 'admission wrote the lease').toBe(SESSION_B);

    const again = await withLeaseAdmission(SESSION_B, leaseNow(), async () => ({ decision: 'allow' } as const));
    expect(again.status, 'same-session admission still the owner').toBe('owner');
    expect(leaseAt()?.session_id, 'owner unchanged by re-admission').toBe(SESSION_B);

    // The second checkout resolves its own spec root: its lease is separate.
    setRepoRootOverride(TEMP_ROOT2);
    const restoreSpec = setTestSpecRoot(TEST_SPEC_ROOT2);
    try {
      const worktree = await withLeaseAdmission(SESSION_B, leaseNow(), async () => ({ decision: 'allow' } as const));
      expect(worktree.status, 'linked checkout admits under its own lease').toBe('owner');
      expect(leaseAt(TEST_SPEC_ROOT2)?.session_id, 'second checkout lease belongs to B').toBe(SESSION_B);
      expect(leaseAt()?.session_id, 'main checkout lease unchanged').toBe(SESSION_B);
    } finally {
      restoreSpec();
      setRepoRootOverride(TEMP_ROOT);
    }
  });
}, { timeout: 30000 });

// ============================================================================
// Group 5: refresh, throttle and the idle boundary (in-process)
// ============================================================================

test('r5-c5i: delayed refresh is inert; throttled last_seen holds 30m and frees past 31m', async () => {
  await inTempRoot(async () => {
    resetSpec();
    const event = leaseNow();
    const take = await withLeaseAdmission(SESSION_B, event, async () => ({ decision: 'allow' } as const));
    expect(take.status, 'B takes lease').toBe('owner');
    expect(leaseAt(), 'lease stamped at the take time').toEqual({ session_id: SESSION_B, last_seen: event });

    // A's late refresh after B took the lease writes nothing.
    refreshLease(SESSION_A, event + 5 * MIN);
    expect(leaseAt(), 'A refresh leaves B owner and last_seen').toEqual({ session_id: SESSION_B, last_seen: event });

    // An event 59s later stays inside the throttle: last_seen does not move.
    refreshLease(SESSION_B, event + 59 * 1000);
    expect(leaseAt()?.last_seen, 'throttled refresh held last_seen').toBe(event);

    // C is still refused at event+30m and at the event+31m boundary.
    for (const at of [event + 30 * MIN, event + 31 * MIN]) {
      const held = await withLeaseAdmission(SESSION_C, at, async () => ({ decision: 'allow' } as const));
      expect(held.status, 'held at +' + (at - event) / MIN + 'm').toBe('refused');
    }
    expect(leaseAt(), 'file untouched through the held window').toEqual({ session_id: SESSION_B, last_seen: event });

    const free = await withLeaseAdmission(SESSION_C, event + 31 * MIN + 1000, async () => ({ decision: 'allow' } as const));
    expect(free.status, 'C takes past 31 idle minutes').toBe('owner');
    expect(leaseAt()?.session_id).toBe(SESSION_C);
  });
}, { timeout: 30000 });

// ============================================================================
// Group 6: release races (spawned — the lock is cross-process)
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
  const stamp = runHook(PROMPT_HOOK, { hook_event_name: 'UserPromptSubmit', session_id: SESSION_B, prompt: 'APPROVE' });
  expect(stamp.status, 'stamp finishes: ' + stamp.stderr).toBe(0);
  const [relB, approve] = await Promise.all([
    spawnAsync([RELEASE_CLI], undefined),
    spawnAsync([APPROVE_CLI, '--phase', 'c1'], undefined)
  ]);
  expect(relB.status, 'release finishes').toBe(0);
  expect(approve.status, 'approval finishes: ' + approve.stderr).toBe(0);
  expect(hookState().checkpoint_gate, 'gate resolved').toBe(undefined);
  expect(stateField('phase'), 'checkpoint phase advanced').toBe('p2');
  expect(lockExists(), 'no lock after approval race').toBe(false);
}, { timeout: 120000 });

// c6d's mechanism in-process: a completed dispatch driven under the
// admission-held lease lock advances progression (what reconcileOneInline
// runs from a spawned admission after the interval scan closes).
test('r5-c6di: dispatch completion under the admission lease lock drains pending and advances', async () => {
  await inTempRoot(async () => {
    resetSpec();
    blueprintState('test-lease-seq', 'p1', 0);
    const argsRec = blueprintHandoff('h-rec.json', 'test-lease-seq', 'p1');
    const key = dispatchKey(argsRec);
    const mainTranscript = transcriptPath(TEMP_ROOT, SESSION_B);
    writeHookState({
      skill_dispatches: {
        [key]: {
          session_id: SESSION_B,
          skill: LIVE_SKILL,
          handoff_path: key,
          log_path: '/.spec/testing/logs/' + LIVE_SKILL + '/2026-11-12-h-rec.md',
          window_key: key,
          tool_use_id: 'tu-rec-start',
          expected_pin: EXPECTED_PIN,
          opened_at: Date.now() - 5000
        }
      },
      pending_inline_completions: {
        'sess-inline-2': {
          session_id: SESSION_B,
          skill: LIVE_SKILL,
          start_tool_use_id: 'tu-rec-start',
          transcript_path: mainTranscript,
          expected: EXPECTED_PIN,
          ctx: { skillName: LIVE_SKILL, argsPath: argsRec }
        }
      }
    });
    writeLogFor(argsRec);
    // Closed interval: tool_result for the pending start, one pinned
    // assistant entry, then the closing Skill tool_use boundary.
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
      version: '2.1.295',
      effort: 'medium',
      message: { role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: 'work' }] }
    });
    appendTranscript(TEMP_ROOT, SESSION_B, {
      type: 'assistant',
      isSidechain: false,
      sessionId: SESSION_B,
      version: '2.1.295',
      message: { role: 'assistant', content: [{ type: 'tool_use', id: 'tu-close-1', name: 'Skill', input: {} }] }
    });
    expect(findInlineInterval(mainTranscript, 'tu-rec-start').end !== null, 'interval closed by the new call').toBe(true);

    // The admission take holds the lease lock while the pending completion
    // drains and the dispatch completes: the same serialized transition the
    // spawned admission ran.
    const admission = await withLeaseAdmission(SESSION_B, leaseNow(), async (held) => {
      const taken = takePendingInlineCompletion('sess-inline-2');
      if (taken === null) throw new Error('pending inline entry missing');
      const dispatch = dispatches()[key];
      completeDispatch(dispatch, {
        skillName: LIVE_SKILL,
        argsPath: argsRec,
        handoff: parseHandoffFile(argsRec)?.handoff ?? null,
        effortEvidence: {
          kind: 'inline',
          transcriptPath: mainTranscript,
          startToolUseId: 'tu-rec-start',
          endToolUseId: 'tu-b-adm',
          operatorPromptUuid: null
        },
        evidenceSource: 'inline-reconcile'
      }, held);
      return { decision: 'allow' } as const;
    });
    expect(admission.status, 'admission with reconcile completes').toBe('owner');
    // Departed phase records are deleted on advance; the pending entry is
    // already drained.
    expect(dispatches()[key], 'departed-phase dispatch deleted').toBe(undefined);
    expect(hookState().pending_inline_completions ?? {}, 'pending inline entry drained').toEqual({});
    expect(stateField('phase'), 'completion under the held lock advanced p1 -> p2').toBe('p2');
    expect(leaseAt()?.session_id, 'B holds the lease').toBe(SESSION_B);
    expect(lockExists(), 'no lock left').toBe(false);
  });
}, { timeout: 30000 });

// ============================================================================
// Group 7: post-release unowned and expired files (in-process)
// ============================================================================

test('r5-c7i: pre-take late ops are unowned; expired file runs zero callbacks', async () => {
  await inTempRoot(async () => {
    resetSpec();
    blueprintState('test-lease-seq', 'p1', 0);
    const argsA = blueprintHandoff('h-a7.json', 'test-lease-seq', 'p1');
    await admitLease(SESSION_A, argsA, TU_A);
    expect(bindReceipt(SESSION_A, argsA, AGENT_A), 'owner bind').toBe('bound');
    expect(releaseLeaseInProcess()?.session_id, 'release').toBe(SESSION_A);
    expect(leaseAt()).toBe(null);

    // Late binding on a leaseless checkout: unowned, no rebind, no file.
    const argsA2 = blueprintHandoff('h-a7b.json', 'test-lease-seq', 'p1');
    expect(bindReceipt(SESSION_A, argsA2, 'a7-late'), 'unowned receipt refused').toBe('unowned');
    expect(dispatches()[dispatchKey(argsA2)]?.agent_id, 'nothing bound').toBe(undefined);
    expect(leaseAt(), 'unowned receipt created no lease').toBe(null);

    // Late completion: the bound dispatch is claimed but progression is
    // unowned, so the phase never advances and no lease reappears.
    writeLogFor(argsA);
    const lateStop = await handleSubagentStop(stop(SESSION_A, AGENT_A));
    expect(lateStop, 'unowned stop completes the claim').toBe('completed');
    expect(stateField('phase'), 'unowned completion advanced nothing').toBe('p1');
    expect(leaseAt(), 'unowned completion created no lease').toBe(null);
    expect(lockExists(), 'no lock file left').toBe(false);

    // Expired file: a non-owner event past the idle limit runs zero
    // callbacks and leaves the stale bytes in place (no renew, no take).
    const staleAt = Date.now() - 60 * MIN;
    writeLease(SESSION_A, staleAt);
    const staleRaw = leaseRawAt();
    let ran = false;
    const expired = withLeaseOwner(SESSION_B, staleAt + LEASE_IDLE_MS + 1000, null, () => {
      ran = true;
    });
    expect(expired.status, 'expired-file owner check refused').toBe('refused');
    if (expired.status === 'refused') {
      expect(expired.reason, 'expired file reads unowned').toBe('unowned');
    }
    expect(ran, 'zero callbacks on an expired lease file').toBe(false);
    refreshLease(SESSION_B, staleAt + LEASE_IDLE_MS + 1000);
    expect(leaseRawAt(), 'expired file neither renewed nor taken').toBe(staleRaw);
  });
}, { timeout: 30000 });
