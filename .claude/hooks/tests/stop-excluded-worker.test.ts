import { test, expect, beforeEach, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Stop-by-task-id coverage (excluded-worker-stop U2, criteria 2-3):
 * unknown ids refuse, clean dispatches refuse, running excluded workers
 * report awaiting-stop with a TaskStop instruction, and confirmation
 * writes the termination record only after the output is still. Close
 * and colliding writes stay refused until confirmation.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'stop-excluded-worker-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const STOP_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/stop-excluded-worker.ts');
const POSTTOOL_SKILL = path.join(SOURCE_ROOT, '.claude/hooks/posttool/posttool-skill.ts');
const CLAUDE_TMP = path.join(TEMP_ROOT, 'claude-tmp');

const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');
const { resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths');
const { invalidateCache, readHookState } = require('../infrastructure/hook-state');
const { leasePath } = require('../infrastructure/session-lease');
const { pendingRefusals } = require('../../workflow/scripts/advance-phase');
const { validateOrchestratorWork } = require('../validation/validate-orchestrator-work');
const { recordTermination, terminationBlockForPath } = require('../infrastructure/hook-state');
const { confirmStill } = require('../../workflow/scripts/stop-excluded-worker');
const {
  convertForTest,
  deleteLedgerEntryForTest,
  ledgerConvertedEnv,
  readLedgerForTest,
  resetLedgerMode,
  seedLedgerEntry,
  withLedgerFlag
} = require('./harness/ledger-harness');

const WS = 'website';
const WS_STATE = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'orchestrator', 'state.md');
const MOCKUPS_REL = '.spec/workspaces/' + WS + '/deliverables/design/mockups/fixture-site';
const MOCKUPS_DIR = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'deliverables', 'design', 'mockups', 'fixture-site');
const HANDOFFS_DIR = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'orchestrator', 'handoffs');
const HOOK_STATE = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'orchestrator', '.hook-state.json');
const LOG_REL = '.spec/workspaces/' + WS + '/logs/testing/test-stop/2026-10-08-run.md';
const LOG_ABS = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'logs', 'testing', 'test-stop', '2026-10-08-run.md');

const RETIRED_A = MOCKUPS_REL + '/variant-a.html';
const SELECTED_B = MOCKUPS_REL + '/variant-b.html';

function childEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: TEMP_ROOT,
    TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT,
    CLAUDE_CODE_TMPDIR: CLAUDE_TMP
  };
}

function runStop(args: string[], bunArgs: string[] = []) {
  return spawnSync('bun', [...bunArgs, STOP_CLI, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
}

function writeHandoff(name: string, outputFile: string): string {
  const rel = '.spec/workspaces/' + WS + '/orchestrator/handoffs/' + name;
  fs.mkdirSync(HANDOFFS_DIR, { recursive: true });
  fs.writeFileSync(path.join(HANDOFFS_DIR, name), JSON.stringify({
    $schema: 'handoff-v1',
    id: 'stop-' + name,
    mode: 'direct',
    skill: 'test-stop',
    inputs: {},
    outputs: {
      log_path: LOG_REL,
      deliverable_dir: MOCKUPS_REL
    },
    work: { items: [{ unit_id: 'u-1', output_path: MOCKUPS_REL + '/' + outputFile }] },
    user_confirmation: { proceed: true }
  }, null, 2) + '\n');
  return rel;
}

function seedAll(): { handoffA: string; handoffB: string } {
  fs.mkdirSync(path.dirname(WS_STATE), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), '---\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  fs.writeFileSync(WS_STATE, [
    '---',
    'mode: blueprint',
    'blueprint: local-business-website',
    'phase: mockups',
    'workflow_state: phase_active',
    'selected_artifact_path: "' + SELECTED_B + '"',
    'selected_artifact_hash: "abc"',
    'selection_log: [{words: "take B", date: "2026-10-08T00:00:00.000Z", source: "planned"}]',
    'retired_designs:',
    '  - {"path": "' + RETIRED_A + '", "retired_at": "2026-10-08T00:00:00.000Z"}',
    '---',
    '# state',
    ''
  ].join('\n'));
  fs.mkdirSync(MOCKUPS_DIR, { recursive: true });
  fs.writeFileSync(path.join(MOCKUPS_DIR, 'variant-a.html'), '<html><body>a</body></html>');
  fs.writeFileSync(path.join(MOCKUPS_DIR, 'variant-b.html'), '<html><body>b</body></html>');
  fs.mkdirSync(path.dirname(LOG_ABS), { recursive: true });
  fs.writeFileSync(LOG_ABS, 'tick 1\n');
  const handoffA = writeHandoff('run-a.json', 'variant-a.html');
  const handoffB = writeHandoff('run-b.json', 'variant-b.html');
  return { handoffA, handoffB };
}

function seedDispatches(entries: Array<{ key: string; task: string; handoff: string; completed: boolean; evidence?: string; unbound?: boolean; noIds?: boolean; forked?: boolean }>): void {
  const now = Date.now();
  const dispatches: Record<string, unknown> = {};
  const windows: Record<string, unknown> = {};
  for (const entry of entries) {
    dispatches[entry.key] = {
      session_id: 'sess-stop',
      skill: 'test-stop',
      handoff_path: entry.handoff,
      log_path: LOG_REL,
      window_key: entry.key,
      ...(entry.noIds
        ? {}
        : entry.unbound
          ? { unbound_agent_id: 'agent-' + entry.task, unbound_task_id: entry.task, forked: true }
          : { agent_id: 'agent-' + entry.task, task_id: entry.task }),
      ...(entry.forked !== undefined ? { forked: entry.forked } : {}),
      opened_at: now - 60000,
      ...(entry.completed ? { completed_at: now - 1000 } : {}),
      ...(entry.evidence !== undefined ? { failure_evidence: entry.evidence } : {})
    };
    windows[entry.key] = {
      handoff_path: entry.handoff,
      exact_paths: [LOG_REL],
      directory_roots: [MOCKUPS_REL],
      opened_at: now - 60000,
      expires_at: now + 3600000
    };
  }
  fs.writeFileSync(HOOK_STATE, JSON.stringify(withLedgerFlag({ skill_dispatches: dispatches, active_declared_output_windows: windows }), null, 2));
  invalidateCache();
}

function refreshEnv(): void {
  process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
  process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
  setTestSpecRoot(TEST_SPEC_ROOT);
  resetRepoRootCache();
  resetWorkspaceCache();
  invalidateCache();
}

beforeEach(() => {
  fs.mkdirSync(path.join(TEST_SPEC_ROOT, 'orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
  refreshEnv();
  resetLedgerMode();
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

test('unknown task id is refused naming the id', () => {
  seedAll();
  seedDispatches([]);
  const r = runStop(['task-nope']);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('STOP_EXCLUDED_UNKNOWN_TASK');
  expect(r.stderr).toContain('task-nope');
});

test('running excluded worker reports awaiting-stop with a TaskStop instruction', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-c1', handoff: handoffA, completed: false }]);
  const r = runStop(['task-c1']);
  expect(r.status, 'stdout=' + r.stdout + ' stderr=' + r.stderr).toBe(3);
  expect(r.stdout).toContain('TaskStop');
  expect(r.stdout).toContain('task-c1');
  expect(readHookState(true).termination_records ?? {}).toEqual({});
});

test('clean dispatch refuses without force and proceeds with it', () => {
  const { handoffB } = seedAll();
  seedDispatches([{ key: handoffB, task: 'task-b1', handoff: handoffB, completed: false }]);
  const refused = runStop(['task-b1']);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('STOP_EXCLUDED_NOT_EXCLUDED');
  const forced = runStop(['task-b1', '--force']);
  expect(forced.status, 'stdout=' + forced.stdout + ' stderr=' + forced.stderr).toBe(3);
  expect(forced.stdout).toContain('task-b1');
});

test('completed excluded worker with still output confirms and records', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-c2', handoff: handoffA, completed: true, evidence: 'stopped by TaskStop' }]);
  const r = runStop(['task-c2', '--still-ms', '20']);
  expect(r.status, 'stdout=' + r.stdout + ' stderr=' + r.stderr).toBe(0);
  expect(r.stdout).toContain('confirmed');
  const records = readHookState(true).termination_records as Record<string, Record<string, unknown>>;
  expect(Object.keys(records)).toEqual([handoffA]);
  expect(records[handoffA].dispatch_id).toBe(handoffA);
  expect(records[handoffA].task_id).toBe('task-c2');
  expect(records[handoffA].confirmed).toBe(true);
  expect(typeof records[handoffA].stopped_at).toBe('string');
});

test('stillness check fails when output changes mid-poll', async () => {
  let calls = 0;
  const changing = () => ({ mtimeMs: 1000 + (++calls * 100), size: 8 });
  expect(await confirmStill(['x'], 5, { stat: changing, sleep: () => Promise.resolve() })).toBe(false);
  const still = () => ({ mtimeMs: 1000, size: 8 });
  expect(await confirmStill(['x'], 5, { stat: still, sleep: () => Promise.resolve() })).toBe(true);
  const missing = () => null;
  expect(await confirmStill(['x'], 5, { stat: missing, sleep: () => Promise.resolve() })).toBe(true);
});

test('close stays refused until termination is confirmed', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-c3', handoff: handoffA, completed: true }]);
  const before = pendingRefusals(readHookState(true), 'mockups', { enteredAt: Date.now() }) as string[];
  expect(before.some((entry) => entry.includes('unconfirmed-termination') && entry.includes('task-c3'))).toBe(true);
  recordTermination(handoffA, { dispatch_id: handoffA, task_id: 'task-c3', stopped_at: new Date().toISOString(), confirmed: true });
  const after = pendingRefusals(readHookState(true), 'mockups', { enteredAt: Date.now() }) as string[];
  expect(after.some((entry) => entry.includes('unconfirmed-termination'))).toBe(false);
});

test('colliding forked write stays refused until confirmation', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-c4', handoff: handoffA, completed: true }]);
  const target = RETIRED_A;
  expect(terminationBlockForPath(target, new Set([RETIRED_A]))).toContain('task-c4');
  const blocked = validateOrchestratorWork('Write', { file_path: target }, { agentId: 'agent-task-c4' });
  expect(blocked.allowed).toBe(false);
  expect(blocked.message).toContain('termination');
  recordTermination(handoffA, { dispatch_id: handoffA, task_id: 'task-c4', stopped_at: new Date().toISOString(), confirmed: true });
  const allowed = validateOrchestratorWork('Write', { file_path: target }, { agentId: 'agent-task-c4' });
  expect(allowed.allowed).toBe(true);
});

test('completed excluded window still blocks another worker until confirmation', () => {
  const { handoffA, handoffB } = seedAll();
  seedDispatches([
    { key: handoffA, task: 'task-excluded', handoff: handoffA, completed: true },
    { key: handoffB, task: 'task-selected', handoff: handoffB, completed: false }
  ]);
  const { closeDeclaredOutputWindow } = require('../infrastructure/hook-state');
  closeDeclaredOutputWindow(handoffA);
  expect(pendingRefusals(readHookState(true), 'mockups', { enteredAt: Date.now() }).some((entry: string) => entry.includes('task-excluded'))).toBe(true);
  const blocked = validateOrchestratorWork('Write', { file_path: RETIRED_A }, { agentId: 'agent-task-selected' });
  expect(blocked.allowed).toBe(false);
  recordTermination(handoffA, { dispatch_id: handoffA, task_id: 'task-excluded', stopped_at: new Date().toISOString(), confirmed: true });
  expect(validateOrchestratorWork('Write', { file_path: RETIRED_A }, { agentId: 'agent-task-selected' }).allowed).toBe(true);
});

test('expired excluded window still blocks another worker until confirmation', () => {
  const { handoffA, handoffB } = seedAll();
  seedDispatches([
    { key: handoffA, task: 'task-expired', handoff: handoffA, completed: false },
    { key: handoffB, task: 'task-selected', handoff: handoffB, completed: false }
  ]);
  const { mutateHookStateStrict } = require('../infrastructure/hook-state');
  mutateHookStateStrict((state: { active_declared_output_windows: Record<string, { expires_at: number }> }) => {
    state.active_declared_output_windows[handoffA].expires_at = Date.now() - 1;
  });
  const blocked = validateOrchestratorWork('Write', { file_path: RETIRED_A }, { agentId: 'agent-task-selected' });
  expect(blocked.allowed).toBe(false);
  recordTermination(handoffA, { dispatch_id: handoffA, task_id: 'task-expired', stopped_at: new Date().toISOString(), confirmed: true });
  expect(validateOrchestratorWork('Write', { file_path: RETIRED_A }, { agentId: 'agent-task-selected' }).allowed).toBe(true);
});

function runPosttool(payload: Record<string, unknown>, timeout = 30000) {
  return spawnSync('bun', [POSTTOOL_SKILL], {
    input: JSON.stringify(payload),
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

function seedFixtureSkill(): void {
  const dir = path.join(TEMP_ROOT, '.claude', 'skills', 'test-stop');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---', 'name: test-stop', 'description: "stop fixture"', 'argument-kind: handoff',
    'output-type: log', '---', '', '# test-stop', ''
  ].join('\n'));
}

test('unattested completion stays blocking even when forced', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-c5', handoff: handoffA, completed: true }]);
  const refused = runStop(['task-c5', '--still-ms', '20']);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('STOP_EXCLUDED_UNATTESTED');
  const forced = runStop(['task-c5', '--still-ms', '20', '--force']);
  expect(forced.status, 'stdout=' + forced.stdout + ' stderr=' + forced.stderr).toBe(1);
  expect(forced.stderr).toContain('STOP_EXCLUDED_UNATTESTED');
  expect(readHookState(true).termination_records ?? {}).toEqual({});
  expect(pendingRefusals(readHookState(true), 'mockups', { enteredAt: Date.now() }).some((entry: string) => entry.includes('unconfirmed-termination'))).toBe(true);
  expect(validateOrchestratorWork('Write', { file_path: RETIRED_A }, { agentId: 'other-worker' }).allowed).toBe(false);
});

test('taskstop capture attests termination without other evidence', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-c11', handoff: handoffA, completed: true }]);
  const captureDir = path.join(TEMP_ROOT, '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  fs.writeFileSync(path.join(captureDir, 'taskstop-tu-1.json'), JSON.stringify({
    session_id: 'sess-stop',
    tool_use_id: 'tu-1',
    tool_response: { status: 'killed', task_id: 'task-c11', message: 'Successfully stopped task' }
  }));
  const r = runStop(['task-c11', '--still-ms', '20']);
  expect(r.status, 'stdout=' + r.stdout + ' stderr=' + r.stderr).toBe(0);
  fs.rmSync(path.join(TEMP_ROOT, '.temp'), { recursive: true, force: true });
});

test('unbound receipt ids resolve and record the real task id', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-real-9', handoff: handoffA, completed: true, evidence: 'stopped by TaskStop', unbound: true }]);
  const r = runStop(['task-real-9', '--still-ms', '20']);
  expect(r.status, 'stdout=' + r.stdout + ' stderr=' + r.stderr).toBe(0);
  const records = readHookState(true).termination_records as Record<string, Record<string, unknown>>;
  expect(records[handoffA].task_id).toBe('task-real-9');
});

test('full-window stillness catches off-target writes', async () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-c6', handoff: handoffA, completed: true, evidence: 'stopped by TaskStop' }]);
  const extra = path.join(MOCKUPS_DIR, 'notes.txt');
  fs.writeFileSync(extra, 'v1');
  // The writer keeps appending until the test kills it, and a preload delays
  // the stop command's start by a second: however late the stop command
  // starts, writes land inside its still window.
  const writer = Bun.spawn(['bash', '-c', 'while :; do echo v2 >> ' + extra + '; sleep 0.1; done']);
  const preload = path.join(TEMP_ROOT, 'delay-stop-start.ts');
  fs.writeFileSync(preload, 'await Bun.sleep(1000);\n');
  try {
    const r = runStop(['task-c6', '--still-ms', '1500'], ['--preload', preload]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('STOP_EXCLUDED_STILL_WRITING');
  } finally {
    writer.kill();
    await writer.exited;
  }
});

test('posttool stamps forked on receipt and false on plain results', () => {
  const { handoffA } = seedAll();
  seedFixtureSkill();
  seedDispatches([{ key: handoffA, task: 'task-c7', handoff: handoffA, completed: false }]);
  const stripped = readHookState(true);
  delete stripped.skill_dispatches[handoffA].task_id;
  delete stripped.skill_dispatches[handoffA].agent_id;
  fs.writeFileSync(HOOK_STATE, JSON.stringify(stripped, null, 2));
  invalidateCache();
  fs.writeFileSync(leasePath(), JSON.stringify({ session_id: 'sess-stamp', last_seen: Date.now() }));
  const receipt = runPosttool({
    hook_event_name: 'PostToolUse',
    session_id: 'sess-stamp',
    tool_name: 'Skill',
    tool_input: { skill: 'test-stop', args: handoffA },
    tool_use_id: 'tu-stamp-1',
    tool_response: { status: 'forked', agentId: 'agent-stamped', taskId: 'task-stamped' }
  });
  expect(receipt.status).toBe(0);
  let seen = readHookState(true).skill_dispatches[handoffA];
  expect(seen.forked).toBe(true);
  expect(seen.agent_id).toBe('agent-stamped');
  expect(seen.task_id).toBe('task-stamped');
  const { stampDispatchForked } = require('../infrastructure/hook-state');
  stampDispatchForked(handoffA, false);
  expect(readHookState(true).skill_dispatches[handoffA].forked).toBe(true);
  fs.rmSync(leasePath(), { force: true });
  fs.rmSync(leasePath() + '.lock', { force: true });

  seedDispatches([{ key: handoffA, task: 'task-c8', handoff: handoffA, completed: false }]);
  const plain = runPosttool({
    hook_event_name: 'PostToolUse',
    session_id: 'sess-stamp',
    tool_name: 'Skill',
    tool_input: { skill: 'test-stop', args: handoffA },
    tool_use_id: 'tu-stamp-2',
    tool_response: 'DONE\nLog: ' + LOG_REL
  });
  expect(plain.status).toBe(0);
  seen = readHookState(true).skill_dispatches[handoffA];
  expect(seen.forked).toBe(false);
});

test('lease-refused receipt stashes real unbound ids', () => {
  const { handoffA } = seedAll();
  seedFixtureSkill();
  seedDispatches([{ key: handoffA, task: 'task-c9', handoff: handoffA, completed: false }]);
  const stripped = readHookState(true);
  delete stripped.skill_dispatches[handoffA].task_id;
  delete stripped.skill_dispatches[handoffA].agent_id;
  fs.writeFileSync(HOOK_STATE, JSON.stringify(stripped, null, 2));
  invalidateCache();
  fs.writeFileSync(leasePath(), JSON.stringify({ session_id: 'sess-holder', last_seen: Date.now() }));
  try {
    const r = runPosttool({
      hook_event_name: 'PostToolUse',
      session_id: 'sess-other',
      tool_name: 'Skill',
      tool_input: { skill: 'test-stop', args: handoffA },
      tool_use_id: 'tu-stamp-3',
      tool_response: { status: 'forked', agentId: 'agent-real-2', taskId: 'task-real-2' }
    });
    expect(r.status).toBe(0);
    const seen = readHookState(true).skill_dispatches[handoffA];
    expect(seen.forked).toBe(true);
    expect(seen.agent_id).toBeUndefined();
    expect(seen.unbound_agent_id).toBe('agent-real-2');
    expect(seen.unbound_task_id).toBe('task-real-2');
  } finally {
    fs.rmSync(leasePath(), { force: true });
    fs.rmSync(leasePath() + '.lock', { force: true });
  }
});

// --- session-ended close (dead-session-close) ---------------------------------

// The harness task directory the close proves dead: the runtime temp root
// plus the cwd slug plus the record's session id.
function sessionTasksDir(session = 'sess-stop'): string {
  return path.join(CLAUDE_TMP, TEMP_ROOT.replace(/[/.]/g, '-'), session, 'tasks');
}

function seedCloseFixture(entry: {
  handoff: string; task: string; agent?: string; unbound?: boolean;
  claimed?: boolean; suspended?: boolean; shells?: string[];
  noIds?: boolean; caller?: string; session?: string;
}): string {
  const session = entry.session ?? 'sess-stop';
  const agentId = entry.agent ?? 'agent-' + entry.task;
  const now = Date.now();
  const record: Record<string, unknown> = {
    session_id: session,
    skill: 'test-stop',
    handoff_path: entry.handoff,
    log_path: LOG_REL,
    window_key: entry.handoff,
    opened_at: now - 60000
  };
  if (entry.unbound) {
    record.unbound_agent_id = agentId;
    record.unbound_task_id = entry.task;
    record.forked = true;
  } else if (!entry.noIds) {
    record.agent_id = agentId;
    record.task_id = entry.task;
    record.forked = true;
  }
  if (entry.claimed) record.claimed_at = now - 50000;
  if (entry.caller) record.caller_transcript_path = entry.caller;
  if (entry.suspended) {
    record.suspended_stop = {
      at: now - 40000,
      conditions: [{ kind: 'shell-running', id: 'shell-held', detail: 'background shell still running' }]
    };
  }
  const state: Record<string, unknown> = {
    skill_dispatches: { [entry.handoff]: record },
    active_declared_output_windows: {
      [entry.handoff]: {
        handoff_path: entry.handoff,
        exact_paths: [LOG_REL],
        directory_roots: [MOCKUPS_REL],
        opened_at: now - 60000,
        expires_at: now + 3600000
      }
    }
  };
  fs.writeFileSync(HOOK_STATE, JSON.stringify(withLedgerFlag(state), null, 2));
  invalidateCache();
  if (!entry.noIds) {
    seedLedgerEntry({
      session_id: session,
      agent_id: agentId,
      launched_agents: [],
      launched_shells: entry.shells ?? [],
      events: entry.suspended ? [{ kind: 'stop', at: now - 40000, outcome: 'suspended' }] : [],
      updated_at: now - 39000
    });
  }
  return agentId;
}

function hookStateBytes(): string {
  return fs.readFileSync(HOOK_STATE, 'utf8');
}

test('normal confirmation rejects a retry admitted during stillness', async () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, handoff: handoffA, task: 'task-confirm-a', completed: true, evidence: 'NO_LOG: returned without its log' }]);
  const confirming: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = Bun.spawn(['bun', STOP_CLI, 'task-confirm-a', '--still-ms', '1500', '--force'], {
    env: childEnv(), cwd: TEMP_ROOT, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe'
  });
  const stdout: Promise<string> = new Response(confirming.stdout).text();
  const stderr: Promise<string> = new Response(confirming.stderr).text();
  try {
    await Bun.sleep(500);
    expect(confirming.exitCode).toBeNull();
    const { openDeclaredOutputWindow, buildDeclaredOutputAuthority, stampDispatchForked } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
    const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
    const authority: ReturnType<typeof buildDeclaredOutputAuthority> = buildDeclaredOutputAuthority(handoffA, parseHandoffFile(handoffA)!.handoff);
    openDeclaredOutputWindow(handoffA, authority, Date.now(), {
      session_id: 'sess-confirm-b', skill: 'test-stop', log_path: LOG_REL, tool_use_id: 'tu-confirm-b'
    });
    stampDispatchForked(handoffA, true, { agent_id: 'agent-confirm-b', task_id: 'task-confirm-b' });
    const before: string = hookStateBytes();
    expect(await confirming.exited, await stdout).toBe(1);
    expect(await stderr).toContain('STOP_EXCLUDED_ATTEMPT_REPLACED');
    expect(hookStateBytes()).toBe(before);
    const retry: ReturnType<typeof runStop> = runStop(['task-confirm-b', '--force']);
    expect(retry.status, retry.stdout + retry.stderr).toBe(3);
    expect(readHookState(true).termination_records).toBeUndefined();
  } finally {
    if (confirming.exitCode === null) confirming.kill();
    await confirming.exited;
  }
});

test('session-ended close locates tasks for a nested-agent caller transcript', () => {
  const { handoffA } = seedAll();
  const { deriveAgentTranscriptPath } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const mainTranscript: string = path.join(TEMP_ROOT, '.claude', 'projects', TEMP_ROOT.replace(/[/.]/g, '-'), 'sess-stop.jsonl');
  const caller: string = deriveAgentTranscriptPath(mainTranscript, 'sess-stop', 'nested-caller')!;
  seedCloseFixture({ handoff: handoffA, task: 'task-nested', caller, unbound: true, suspended: true, shells: ['shell-nested'] });
  const dir: string = sessionTasksDir();
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'shell-nested.output'), 'tail\n');
  const result: ReturnType<typeof runStop> = runStop(['task-nested', '--session-ended', '--still-ms', '20', '--force']);
  expect(result.status, result.stderr).toBe(0);
  expect(readHookState(true).skill_dispatches[handoffA].failure_evidence).toMatch(/^killed run:/);
});

test('session-ended close completes a suspended claimed record with a bound termination', () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-dead-1', claimed: true, suspended: true, shells: ['shell-1'] });
  const dir = sessionTasksDir();
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'shell-1.output'), 'tail\n');
  const r = runStop(['task-dead-1', '--session-ended', '--still-ms', '20', '--force']);
  expect(r.status, 'stdout=' + r.stdout + ' stderr=' + r.stderr).toBe(0);
  const state = readHookState(true);
  const rec = state.skill_dispatches[handoffA];
  expect(rec.completed_at).toBeDefined();
  expect(rec.failure_evidence).toMatch(/^killed run: session sess-stop ended/);
  expect(rec.completion_outcome).toBe('blocked');
  const term = state.termination_records[handoffA];
  expect(term.confirmed).toBe(true);
  expect(term.task_id).toBe('task-dead-1');
  expect(term.attempt.session_id).toBe('sess-stop');
  expect(term.attempt.opened_at).toBe(rec.opened_at);
  // The killed-run hard-break fact set lands with the stamp.
  const facts = Object.values(state.hard_breaks ?? {}) as Array<{ boundary: string; dispatch: string }>;
  expect(facts.some((fact) => fact.boundary === 'execution' && fact.dispatch === handoffA)).toBe(true);
  const problems = Object.values(state.triage_problems ?? {}) as Array<{ kind: string; dispatch?: string | null }>;
  expect(problems.some((p) => p.kind === 'hard-break' && p.dispatch === handoffA)).toBe(true);
});

test('session-ended close on an unclaimed suspended record recovers the worker and closes', () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-dead-2', unbound: true, suspended: true, shells: ['shell-2'] });
  const dir = sessionTasksDir();
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'shell-2.output'), 'tail\n');
  const r = runStop(['task-dead-2', '--session-ended', '--still-ms', '20', '--force']);
  expect(r.status, 'stdout=' + r.stdout + ' stderr=' + r.stderr).toBe(0);
  const state = readHookState(true);
  const rec = state.skill_dispatches[handoffA];
  expect(rec.completed_at).toBeDefined();
  expect(rec.failure_evidence).toMatch(/^killed run:/);
  expect(state.termination_records[handoffA].task_id).toBe('task-dead-2');
});

test('session-ended close admits a re-dispatch of the same handoff and preserves the bound termination', () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-dead-3', claimed: true, suspended: true, shells: [] });
  const dir = sessionTasksDir();
  fs.mkdirSync(dir, { recursive: true });
  const close = runStop(['task-dead-3', '--session-ended', '--still-ms', '20', '--force']);
  expect(close.status, 'stdout=' + close.stdout + ' stderr=' + close.stderr).toBe(0);
  const openedA = readHookState(true).skill_dispatches[handoffA].opened_at;
  // Re-dispatch of the same handoff: the finished record is replaced and
  // preserved with its bound termination.
  const { openDeclaredOutputWindow, buildDeclaredOutputAuthority } = require('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff');
  const authority = buildDeclaredOutputAuthority(handoffA, parseHandoffFile(handoffA).handoff);
  openDeclaredOutputWindow(handoffA, authority, Date.now(), {
    session_id: 'sess-retry', skill: 'test-stop', log_path: LOG_REL, tool_use_id: 'tu-retry'
  });
  const state = readHookState(true);
  expect(state.skill_dispatches[handoffA].session_id).toBe('sess-retry');
  expect(state.skill_dispatches[handoffA].completed_at).toBeUndefined();
  const attempt = state.attempt_records[handoffA + ':' + openedA];
  expect(attempt).toBeDefined();
  expect(attempt.termination.attempt.opened_at).toBe(openedA);
  expect(attempt.termination.attempt.session_id).toBe('sess-stop');
});

test('the retry at the same handoff is not confirmed by the killed attempt\'s termination', () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-dead-4', claimed: true, suspended: true, shells: [] });
  const dir = sessionTasksDir();
  fs.mkdirSync(dir, { recursive: true });
  const close = runStop(['task-dead-4', '--session-ended', '--still-ms', '20', '--force']);
  expect(close.status, 'stdout=' + close.stdout + ' stderr=' + close.stderr).toBe(0);
  const { openDeclaredOutputWindow, buildDeclaredOutputAuthority } = require('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff');
  const authority = buildDeclaredOutputAuthority(handoffA, parseHandoffFile(handoffA).handoff);
  openDeclaredOutputWindow(handoffA, authority, Date.now(), {
    session_id: 'sess-retry', skill: 'test-stop', log_path: LOG_REL, tool_use_id: 'tu-retry'
  });
  fs.writeFileSync(HOOK_STATE, JSON.stringify((() => { const s = readHookState(true); s.skill_dispatches[handoffA].agent_id = 'agent-retry'; s.skill_dispatches[handoffA].task_id = 'task-retry'; s.skill_dispatches[handoffA].forked = true; return s; })(), null, 2));
  invalidateCache();
  const r = runStop(['task-retry']);
  expect(r.status, 'stdout=' + r.stdout + ' stderr=' + r.stderr).toBe(3);
  expect(r.stdout).toContain('TaskStop');
  expect(r.stdout).not.toContain('already confirmed');
  expect(r.stdout).not.toContain('termination confirmed');
  // The blocking read sees the live attempt, not the bound record.
  const blocking = pendingRefusals(readHookState(true), 'mockups', { enteredAt: Date.now() }) as string[];
  expect(blocking.some((entry) => entry.includes('unconfirmed-termination') && entry.includes('task-retry'))).toBe(true);
});

test('session-ended close refuses while the session task directory is held', async () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-held-1', claimed: true, suspended: true, shells: [] });
  const dir = sessionTasksDir();
  fs.mkdirSync(dir, { recursive: true });
  const holder = Bun.spawn(['bash', '-c', 'cd ' + JSON.stringify(dir) + ' && sleep 8']);
  await Bun.sleep(300);
  try {
    const before = hookStateBytes();
    const r = runStop(['task-held-1', '--session-ended', '--still-ms', '20', '--force']);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('STOP_EXCLUDED_SESSION_HELD');
    expect(hookStateBytes()).toBe(before);
  } finally {
    holder.kill();
    await holder.exited;
  }
});

test('session-ended close refuses while a launched shell output file is held', async () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-held-2', claimed: true, suspended: true, shells: ['shell-9'] });
  const dir = sessionTasksDir();
  fs.mkdirSync(dir, { recursive: true });
  const output = path.join(dir, 'shell-9.output');
  fs.writeFileSync(output, 'tail\n');
  const holder = Bun.spawn(['bash', '-c', 'exec 9< ' + JSON.stringify(output) + ' && sleep 8']);
  await Bun.sleep(300);
  try {
    const before = hookStateBytes();
    const r = runStop(['task-held-2', '--session-ended', '--still-ms', '20', '--force']);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('STOP_EXCLUDED_SHELL_OUTPUT_HELD');
    expect(r.stderr).toContain('shell-9');
    expect(hookStateBytes()).toBe(before);
  } finally {
    holder.kill();
    await holder.exited;
  }
});

test('session-ended close retains an unclaimed worker shell proof across pruning', async () => {
  const { handoffA } = seedAll();
  const { claimDispatch, mutateHookStateStrict, recordAgentStop, recordShellLaunch, DECLARED_OUTPUT_WINDOW_TTL_MS } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const handoffFile: string = path.join(TEMP_ROOT, handoffA);
  const handoff: { mode: string; blueprint: string; phase: string } = JSON.parse(fs.readFileSync(handoffFile, 'utf8'));
  fs.writeFileSync(handoffFile, JSON.stringify({ ...handoff, mode: 'blueprint', blueprint: 'local-business-website', phase: 'mockups' }));
  const agent: string = seedCloseFixture({ handoff: handoffA, task: 'task-pruned', unbound: true, suspended: true, shells: [] });
  const old: number = Date.now() - DECLARED_OUTPUT_WINDOW_TTL_MS - 10000;
  mutateHookStateStrict((state) => { state.skill_dispatches![handoffA].opened_at = old; });
  recordShellLaunch('sess-stop', agent, 'shell-pruned', old);
  recordAgentStop('sess-stop', agent, {
    offer: { state: 'not-offered', detail: null },
    background_tasks: [{ id: 'shell-pruned', type: 'shell', status: 'running' }]
  }, old + 1);
  claimDispatch('missing-window');
  expect(readHookState(true).skill_dispatches[handoffA]).toBeDefined();
  const dir: string = sessionTasksDir();
  fs.mkdirSync(dir, { recursive: true });
  const output: string = path.join(dir, 'shell-pruned.output');
  fs.writeFileSync(output, 'tail\n');
  const holder: Bun.Subprocess<'ignore', 'ignore', 'ignore'> = Bun.spawn(['bash', '-c', 'exec 9< "$1"; exec sleep 8', 'holder', output], {
    stdin: 'ignore', stdout: 'ignore', stderr: 'ignore'
  });
  try {
    await Bun.sleep(100);
    const before: string = hookStateBytes();
    const result: ReturnType<typeof runStop> = runStop(['task-pruned', '--session-ended', '--still-ms', '20', '--force']);
    expect(result.status, result.stdout + result.stderr).toBe(1);
    expect(result.stderr).toContain('STOP_EXCLUDED_SHELL_OUTPUT_HELD');
    expect(hookStateBytes()).toBe(before);
    expect(readLedgerForTest('sess-stop', agent)!.launched_shells).toEqual(['shell-pruned']);
    const retained = readLedgerForTest('sess-stop', agent)!;
    deleteLedgerEntryForTest('sess-stop', agent);
    const missingBefore: string = hookStateBytes();
    const missing: ReturnType<typeof runStop> = runStop(['task-pruned', '--session-ended', '--still-ms', '20', '--force']);
    expect(missing.status, missing.stdout + missing.stderr).toBe(1);
    expect(missing.stderr).toContain('STOP_EXCLUDED_WORKER_UNRESOLVED');
    expect(hookStateBytes()).toBe(missingBefore);
    seedLedgerEntry(retained);
  } finally {
    holder.kill();
    await holder.exited;
  }
  const released: ReturnType<typeof runStop> = runStop(['task-pruned', '--session-ended', '--still-ms', '20', '--force']);
  expect(released.status, released.stderr).toBe(0);
});

test('session-ended close refuses naming the missing task directory and missing shell output', () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-miss-1', claimed: true, suspended: true, shells: [] });
  fs.rmSync(sessionTasksDir(), { recursive: true, force: true });
  const missing = runStop(['task-miss-1', '--session-ended', '--still-ms', '20', '--force']);
  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain('STOP_EXCLUDED_TASK_DIR_MISSING');

  seedCloseFixture({ handoff: handoffA, task: 'task-miss-2', claimed: true, suspended: true, shells: ['shell-7'] });
  const dir = sessionTasksDir();
  fs.mkdirSync(dir, { recursive: true });
  const before = hookStateBytes();
  const noOutput = runStop(['task-miss-2', '--session-ended', '--still-ms', '20', '--force']);
  expect(noOutput.status).toBe(1);
  expect(noOutput.stderr).toContain('STOP_EXCLUDED_SHELL_OUTPUT_MISSING');
  expect(noOutput.stderr).toContain('shell-7');
  expect(hookStateBytes()).toBe(before);
});

test('session-ended close refuses when a new file lands under a declared directory mid-window', () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-late', claimed: true, suspended: true, shells: [] });
  fs.mkdirSync(sessionTasksDir(), { recursive: true });
  const stillMs: number = 1500;
  const preload: string = path.join(TEMP_ROOT, 'write-during-stillness.ts');
  fs.writeFileSync(preload, `
    import { writeFileSync } from 'node:fs';
    const sleep = Bun.sleep;
    Bun.sleep = async (ms: number | Date) => {
      if (ms !== ${stillMs}) return sleep(ms);
      writeFileSync(${JSON.stringify(path.join(MOCKUPS_DIR, 'late.txt'))}, 'late');
    };
  `);
  const r = runStop(['task-late', '--session-ended', '--still-ms', String(stillMs), '--force'], ['--preload', preload]);
  expect(r.status, r.stdout + r.stderr).toBe(1);
  expect(r.stderr).toContain('STOP_EXCLUDED_STILL_WRITING');
});

test('a repeated session-ended close is idempotent and a no-shells worker closes on the directory alone', () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-idem', claimed: true, suspended: true, shells: [] });
  fs.mkdirSync(sessionTasksDir(), { recursive: true });
  const first = runStop(['task-idem', '--session-ended', '--still-ms', '20', '--force']);
  expect(first.status, 'stdout=' + first.stdout + ' stderr=' + first.stderr).toBe(0);
  const after = hookStateBytes();
  const second = runStop(['task-idem', '--session-ended', '--still-ms', '20', '--force']);
  expect(second.status).toBe(0);
  expect(second.stdout).toContain('already confirmed');
  expect(hookStateBytes()).toBe(after);
});

test('session-ended close refuses when the worker cannot be resolved', () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-unresolved', unbound: true });
  // Forked with no bound id, no unbound id, and no tool_use_id to recover
  // a receipt from: the worker identity cannot be proven.
  setHookStateField((s: any) => {
    delete s.skill_dispatches[handoffA].unbound_agent_id;
    delete s.skill_dispatches[handoffA].unbound_task_id;
  });
  fs.mkdirSync(sessionTasksDir(), { recursive: true });
  const before = hookStateBytes();
  const r = runStop(['task-unresolved', '--session-ended', '--still-ms', '20', '--force']);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('STOP_EXCLUDED_WORKER_UNRESOLVED');
  expect(hookStateBytes()).toBe(before);
});

test('--session-ended on a completed record runs the normal attestation path', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-done-1', handoff: handoffA, completed: true, evidence: 'stopped by TaskStop' }]);
  const r = runStop(['task-done-1', '--session-ended', '--still-ms', '20']);
  expect(r.status, 'stdout=' + r.stdout + ' stderr=' + r.stderr).toBe(0);
  seedDispatches([{ key: handoffA, task: 'task-done-2', handoff: handoffA, completed: true }]);
  const refused = runStop(['task-done-2', '--session-ended', '--still-ms', '20']);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('STOP_EXCLUDED_UNATTESTED');
});

test('closeSessionEndedAttempt rejects a record replaced since the proofs ran', () => {
  const { handoffA } = seedAll();
  seedCloseFixture({ handoff: handoffA, task: 'task-race', claimed: true, suspended: true, shells: [] });
  const record = readHookState(true).skill_dispatches[handoffA];
  const expected = {
    session_id: record.session_id,
    opened_at: record.opened_at,
    tool_use_id: undefined as string | undefined,
    claimed_at: record.claimed_at as number | undefined,
    completed_at: undefined as number | undefined
  };
  setHookStateField((s: any) => { s.skill_dispatches[handoffA].session_id = 'sess-replaced'; });
  const { closeSessionEndedAttempt } = require('../infrastructure/hook-state');
  const result = closeSessionEndedAttempt(handoffA, expected, { task_id: 'task-race' });
  expect(result.status).toBe('rejected');
  const after = readHookState(true).skill_dispatches[handoffA];
  expect(after.completed_at).toBeUndefined();
  expect(after.failure_evidence).toBeUndefined();
  expect(readHookState(true).termination_records ?? {}).toEqual({});
});

function setHookStateField(mutate: (state: any) => void): void {
  const raw = JSON.parse(hookStateBytes());
  mutate(raw);
  fs.writeFileSync(HOOK_STATE, JSON.stringify(raw));
  invalidateCache();
}

test('never-forked dispatches do not block close or writes', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-c10', handoff: handoffA, completed: false, noIds: true, forked: false }]);
  expect(pendingRefusals(readHookState(true), 'mockups', { enteredAt: Date.now() }).some((entry: string) => entry.includes('unconfirmed-termination'))).toBe(false);
  const { terminationBlockForPath } = require('../infrastructure/hook-state');
  const { readRetiredPathSet } = require('../../skills/_shared/scripts/active-set');
  expect(terminationBlockForPath(RETIRED_A, readRetiredPathSet())).toBeNull();
});
