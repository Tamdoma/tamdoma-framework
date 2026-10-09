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

const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');
const { resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths');
const { invalidateCache, readHookState } = require('../infrastructure/hook-state');
const { leasePath } = require('../infrastructure/session-lease');
const { pendingRefusals } = require('../../workflow/scripts/advance-phase');
const { validateOrchestratorWork } = require('../validation/validate-orchestrator-work');
const { recordTermination, terminationBlockForPath } = require('../infrastructure/hook-state');
const { confirmStill } = require('../../workflow/scripts/stop-excluded-worker');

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
    TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT
  };
}

function runStop(args: string[], timeout = 30000) {
  return spawnSync('bun', [STOP_CLI, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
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
  fs.mkdirSync(path.join(TEST_SPEC_ROOT, 'orchestrator'), { recursive: true });
  fs.mkdirSync(path.dirname(WS_STATE), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), '---\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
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
  fs.writeFileSync(HOOK_STATE, JSON.stringify({ skill_dispatches: dispatches, active_declared_output_windows: windows }, null, 2));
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
  refreshEnv();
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
  const writer = Bun.spawn(['bash', '-c', 'sleep 0.4 && echo v2 >> ' + extra]);
  const r = runStop(['task-c6', '--still-ms', '1500']);
  await writer.exited;
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('STOP_EXCLUDED_STILL_WRITING');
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

test('never-forked dispatches do not block close or writes', () => {
  const { handoffA } = seedAll();
  seedDispatches([{ key: handoffA, task: 'task-c10', handoff: handoffA, completed: false, noIds: true, forked: false }]);
  expect(pendingRefusals(readHookState(true), 'mockups', { enteredAt: Date.now() }).some((entry: string) => entry.includes('unconfirmed-termination'))).toBe(false);
  const { terminationBlockForPath } = require('../infrastructure/hook-state');
  const { readRetiredPathSet } = require('../../skills/_shared/scripts/active-set');
  expect(terminationBlockForPath(RETIRED_A, readRetiredPathSet())).toBeNull();
});
