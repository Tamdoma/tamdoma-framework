import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { afterAll, expect, test } from 'bun:test';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'subagent-stop-completion-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const BACKUP_PATH = STATE_PATH + '.bak';
const TEMP_PATH = STATE_PATH + '.tmp';
const LOCK_PATH = STATE_PATH + '.lock';

const SKILL = 'test-stop-worker';

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', SKILL, 'SKILL.md'),
  '---\nname: ' + SKILL + '\nversion: \"1.0.0\"\ndescription: \"Fixture skill for subagent stop completion\"\noutput-type: log\n---\n\n# ' + SKILL + '\n'
);
fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
fs.copyFileSync(
  path.join(SOURCE_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml'),
  path.join(TEMP_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml')
);
fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data'), { recursive: true });
fs.copyFileSync(
  path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
  path.join(TEMP_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json')
);
writeFile(
  path.join(TEMP_ROOT, '.spec', 'config.md'),
  fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template', 'config.md'), 'utf8')
);

const {
  invalidateCache,
  readHookState,
  mutateHookStateStrict
} = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  DECLARED_OUTPUT_WINDOW_TTL_MS,
  setPendingLogRead
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const {
  normalizeRepoRelative
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

function clearStateArtifacts(): void {
  for (const filePath of [LOCK_PATH, TEMP_PATH, STATE_PATH, BACKUP_PATH]) {
    fs.rmSync(filePath, { recursive: true, force: true });
  }
  fs.mkdirSync(STATE_DIR, { recursive: true });
  invalidateCache();
}

function readState(): import('../infrastructure/hook-state-core').HookStateData {
  invalidateCache();
  return readHookState(true);
}

function getDispatches(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).skill_dispatches || {};
}

function getPendingStops(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).pending_skill_stops || {};
}

function gitQueueLength(): number {
  return (readState().git_queue || []).length;
}

function windowOpen(handoffPath: string): boolean {
  return readState().active_declared_output_windows?.[normalizeRepoRelative(handoffPath)] !== undefined;
}

function pendingLogPaths(): string[] {
  const pending = readState().pending_log_reads || {};
  return Object.values(pending).map((entry) => entry.path);
}

function pathsFor(label: string): { handoff: string; log: string } {
  return {
    handoff: '/.spec/orchestrator/handoffs/stop-' + label + '.json',
    log: '/.spec/testing/logs/' + SKILL + '/stop-' + label + '.md'
  };
}

function writeHandoff(handoffPath: string, logPath: string, id: string): void {
  writeFile(
    path.join(TEMP_ROOT, handoffPath.replace(/^\/+/, '')),
    JSON.stringify({
      $schema: 'handoff-v1',
      id: id,
      mode: 'direct',
      skill: SKILL,
      inputs: {},
      outputs: { log_path: logPath },
      user_confirmation: { proceed: true }
    }, null, 2) + '\n'
  );
}

function writeSuccessLog(logPath: string): void {
  writeFile(
    path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')),
    '---\nskill: ' + SKILL + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n'
  );
}

function writeResidueLog(logPath: string): void {
  writeFile(
    path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')),
    '---\nskill: ' + SKILL + '\nstatus: partial\nresult: PARTIAL\n---\n\n# Execution Log\n\n## Summary\n\nCoverage: residue: header checks\n'
  );
}

function removeLog(logPath: string): void {
  fs.rmSync(path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')), { force: true });
}

interface RunOpts {
  session_id?: string;
  tool_use_id?: string;
}

function runPretool(skillName: string, args: string, opts: RunOpts = {}): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: skillName, args: args },
      session_id: opts.session_id,
      tool_use_id: opts.tool_use_id
    }),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

function runPosttoolReceipt(skillName: string, args: string, receipt: Record<string, unknown>, opts: RunOpts = {}): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: skillName, args: args },
      tool_response: receipt,
      session_id: opts.session_id,
      tool_use_id: opts.tool_use_id
    }),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

function runPosttoolSync(skillName: string, args: string, toolOutput: string, opts: RunOpts = {}): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: skillName, args: args },
      tool_output: toolOutput,
      session_id: opts.session_id,
      tool_use_id: opts.tool_use_id
    }),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

function runSubagentStop(payload: Record<string, unknown>): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'subagentstop-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

function runPosttoolFailure(payload: Record<string, unknown>): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-failure-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

function runUserprompt(prompt: string, sessionId?: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({ prompt, session_id: sessionId }),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

console.log('Subagent Stop Completion Tests');
console.log('==================================================\n');

test('2a: forked receipt keeps window open and binds dispatch', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('forked');
  const sessionId = 'sess-forked';
  const toolUseId = 'tu-forked';
  writeHandoff(handoff, log, 'stop-forked');
  removeLog(log);

  const pre = runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId });
  expect(pre.status, 'pretool dispatch status: ' + pre.stderr).toBe(0);
  expect(windowOpen(handoff), 'window open after pretool').toBe(true);

  const receipt = runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId });
  expect(receipt.status, 'forked receipt exit: ' + receipt.stderr).toBe(0);

  expect(windowOpen(handoff), 'forked receipt keeps window open').toBe(true);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch !== undefined, 'dispatch record exists').toBe(true);
  expect(dispatch?.agent_id, 'dispatch bound to agent').toBe('a1');
  expect(dispatch?.session_id, 'dispatch session').toBe(sessionId);
  expect(pendingLogPaths(), 'forked receipt sets no pending log reads').toEqual([]);
  expect(gitQueueLength(), 'forked receipt enqueues no git signals').toBe(0);
}, { timeout: 120000 });

test('2b: SubagentStop closes its own window, sibling stays open', () => {
  clearStateArtifacts();
  const first = pathsFor('sibling-a');
  const second = pathsFor('sibling-b');
  const sessionId = 'sess-sibling';
  writeHandoff(first.handoff, first.log, 'stop-sibling-a');
  writeHandoff(second.handoff, second.log, 'stop-sibling-b');
  removeLog(first.log);
  removeLog(second.log);

  expect(runPretool(SKILL, first.handoff, { session_id: sessionId, tool_use_id: 'tu-sib-a' }).status, 'first pretool').toBe(0);
  expect(runPretool(SKILL, second.handoff, { session_id: sessionId, tool_use_id: 'tu-sib-b' }).status, 'second pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, first.handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: 'tu-sib-a' }).status, 'first receipt').toBe(0);
  expect(runPosttoolReceipt(SKILL, second.handoff, { status: 'forked', agentId: 'a2', background: true }, { session_id: sessionId, tool_use_id: 'tu-sib-b' }).status, 'second receipt').toBe(0);

  writeSuccessLog(first.log);

  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE\nLog: /' + first.log.replace(/^\/+/, '') + '\nCoverage: complete' });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  expect(windowOpen(first.handoff), 'completed window closed').toBe(false);
  expect(windowOpen(second.handoff), 'sibling window stays open').toBe(true);
  const dispatches = getDispatches();
  const done = dispatches[normalizeRepoRelative(first.handoff)];
  const live = dispatches[normalizeRepoRelative(second.handoff)];
  expect(done?.claimed_at !== undefined, 'completed dispatch claimed').toBe(true);
  expect(done?.completed_at !== undefined, 'completed dispatch completed').toBe(true);
  expect(live?.claimed_at, 'sibling dispatch unclaimed').toBe(undefined);
  expect(pendingLogPaths().some((p) => p.includes('sibling-a')), 'completed log read recorded').toBe(true);
  expect(gitQueueLength(), 'direct-mode progression enqueues git signals').toBeGreaterThan(0);
}, { timeout: 120000 });

test('2c: reversed order holds stop then drains on receipt', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('reversed');
  const sessionId = 'sess-reversed';
  const toolUseId = 'tu-reversed';
  writeHandoff(handoff, log, 'stop-reversed');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  writeSuccessLog(log);

  const early = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE' });
  expect(early.status, 'early stop exit: ' + early.stderr).toBe(0);
  expect(windowOpen(handoff), 'window stays open while stop held').toBe(true);
  expect(getPendingStops()[sessionId + ':a1'] !== undefined, 'early stop held').toBe(true);

  const receipt = runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId });
  expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);

  expect(windowOpen(handoff), 'receipt drains held stop and closes').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'drained dispatch claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'drained dispatch completed').toBe(true);
  expect(getPendingStops()[sessionId + ':a1'], 'held stop drained').toBe(undefined);
  expect(gitQueueLength(), 'drained completion progresses').toBeGreaterThan(0);
}, { timeout: 120000 });

test('2d: duplicated SubagentStop is a no-op', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('dupe');
  const sessionId = 'sess-dupe';
  const toolUseId = 'tu-dupe';
  writeHandoff(handoff, log, 'stop-dupe');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);
  writeSuccessLog(log);

  const first = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE' });
  expect(first.status, 'first stop exit: ' + first.stderr).toBe(0);
  const completedAt = getDispatches()[normalizeRepoRelative(handoff)]?.completed_at;
  const queueAfterFirst = gitQueueLength();
  expect(completedAt !== undefined, 'first stop completes').toBe(true);
  expect(queueAfterFirst, 'first stop progresses').toBeGreaterThan(0);

  const second = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE' });
  expect(second.status, 'second stop exit: ' + second.stderr).toBe(0);
  expect(getDispatches()[normalizeRepoRelative(handoff)]?.completed_at, 'completed_at unchanged').toBe(completedAt);
  expect(gitQueueLength(), 'no second progression').toBe(queueAfterFirst);
  expect(windowOpen(handoff), 'window stays closed').toBe(false);
}, { timeout: 120000 });

test('2e: unknown agent stop held and prunes after TTL', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('unknown');
  const sessionId = 'sess-unknown';
  writeHandoff(handoff, log, 'stop-unknown');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: 'tu-unknown' }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: 'tu-unknown' }).status, 'receipt').toBe(0);

  const foreign = runSubagentStop({ session_id: sessionId, agent_id: 'ghost', last_assistant_message: 'DONE' });
  expect(foreign.status, 'foreign stop exit: ' + foreign.stderr).toBe(0);
  expect(windowOpen(handoff), 'no window closed for unknown agent').toBe(true);
  expect(getDispatches()[normalizeRepoRelative(handoff)]?.claimed_at, 'no dispatch claimed').toBe(undefined);
  expect(getPendingStops()[sessionId + ':ghost'] !== undefined, 'foreign stop held').toBe(true);

  mutateHookStateStrict((state: Record<string, any>) => {
    const stops = state.pending_skill_stops as Record<string, any> | undefined;
    if (stops && stops[sessionId + ':ghost']) {
      stops[sessionId + ':ghost'].received_at = Date.now() - DECLARED_OUTPUT_WINDOW_TTL_MS - 1000;
    }
  });
  const sweep = runSubagentStop({ session_id: sessionId, agent_id: 'ghost-2', last_assistant_message: 'DONE' });
  expect(sweep.status, 'sweep stop exit: ' + sweep.stderr).toBe(0);
  expect(getPendingStops()[sessionId + ':ghost'], 'expired held stop pruned').toBe(undefined);
}, { timeout: 120000 });

test('2f: stop with no log is non-success and clears pending entries', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('nolog');
  const sessionId = 'sess-nolog';
  const toolUseId = 'tu-nolog';
  writeHandoff(handoff, log, 'stop-nolog');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);

  setPendingLogRead(log);
  expect(pendingLogPaths().length, 'stale pending entry seeded').toBeGreaterThan(0);
  const queueBefore = gitQueueLength();

  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'worker killed' });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  expect(windowOpen(handoff), 'killed run closes window').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'killed run claimed').toBe(true);
  expect(pendingLogPaths(), 'killed run clears pending entries').toEqual([]);
  expect(gitQueueLength(), 'killed run does not progress').toBe(queueBefore);
}, { timeout: 120000 });

test('2g: residue log plus HALT evidence vetoes progression', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('veto');
  const sessionId = 'sess-veto';
  const toolUseId = 'tu-veto';
  writeHandoff(handoff, log, 'stop-veto');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);
  writeResidueLog(log);
  const queueBefore = gitQueueLength();

  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'HALT: MISSING_INPUT: [scope]\nstatus: failed' });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  expect(windowOpen(handoff), 'vetoed run closes window').toBe(false);
  expect(getDispatches()[normalizeRepoRelative(handoff)]?.claimed_at !== undefined, 'vetoed run claimed').toBe(true);
  expect(pendingLogPaths().some((p) => p.includes('veto')), 'vetoed run records log read').toBe(true);
  const halted = readState().pending_halt !== undefined;
  const noGrowth = gitQueueLength() === queueBefore;
  expect(halted || noGrowth, 'veto sets pending_halt or skips progression').toBe(true);
}, { timeout: 120000 });

test('2h: pre-agent launch failure closes window without progression', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('launchfail');
  const sessionId = 'sess-launchfail';
  const toolUseId = 'tu-launchfail';
  writeHandoff(handoff, log, 'stop-launchfail');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(windowOpen(handoff), 'window open before failure').toBe(true);

  const failure = runPosttoolFailure({
    tool_name: 'Skill',
    tool_input: { skill: SKILL, args: handoff },
    tool_use_id: toolUseId,
    tool_response: { error: 'spawn ENOENT' },
    session_id: sessionId
  });
  expect(failure.status, 'failure hook exit: ' + failure.stderr).toBe(0);

  expect(windowOpen(handoff), 'launch failure closes window').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'launch failure claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'launch failure completed').toBe(true);
  expect(gitQueueLength(), 'launch failure does not progress').toBe(0);
}, { timeout: 120000 });

test('2i: synchronous return keeps today terminal path', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('sync');
  const sessionId = 'sess-sync';
  const toolUseId = 'tu-sync';
  writeHandoff(handoff, log, 'stop-sync');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  writeSuccessLog(log);

  const done = runPosttoolSync(SKILL, handoff, 'DONE\nLog: /' + log.replace(/^\/+/, '') + '\nCoverage: complete', { session_id: sessionId, tool_use_id: toolUseId });
  expect(done.status, 'sync completion exit: ' + done.stderr).toBe(0);

  expect(windowOpen(handoff), 'sync return closes window').toBe(false);
  expect(pendingLogPaths().some((p) => p.includes('sync')), 'sync return sets pending log read').toBe(true);
  expect(gitQueueLength(), 'sync return progresses').toBeGreaterThan(0);
}, { timeout: 120000 });

test('3a: userprompt drain emits queued notice once per session', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('drain');
  const sessionId = 'sess-drain';
  const toolUseId = 'tu-drain';
  writeHandoff(handoff, log, 'stop-drain');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);
  writeSuccessLog(log);
  expect(runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE' }).status, 'stop').toBe(0);

  const key = normalizeRepoRelative(handoff);
  const notice = getDispatches()[key]?.notice_line as string | undefined;
  expect(getDispatches()[key]?.notice_pending, 'notice queued').toBe(true);
  expect(typeof notice === 'string' && notice !== '', 'notice line set').toBe(true);

  const foreign = runUserprompt('PROCEED', 'sess-foreign');
  expect(foreign.status, 'foreign session exit: ' + foreign.stderr).toBe(0);
  expect(String(foreign.stdout).includes(notice as string), 'foreign session drains nothing').toBe(false);
  expect(getDispatches()[key]?.notice_pending, 'notice still pending after foreign prompt').toBe(true);

  const first = runUserprompt('PROCEED', sessionId);
  expect(first.status, 'drain exit: ' + first.stderr).toBe(0);
  expect(String(first.stdout).includes(notice as string), 'drain emits queued line').toBe(true);
  expect(getDispatches()[key]?.notice_pending ?? false, 'drain clears flag').toBe(false);

  const second = runUserprompt('PROCEED', sessionId);
  expect(second.status, 'second drain exit: ' + second.stderr).toBe(0);
  expect(String(second.stdout).includes(notice as string), 'no second emit').toBe(false);
}, { timeout: 120000 });

test('3b: task notification dedups against queued notice', () => {
  clearStateArtifacts();
  const firstPaths = pathsFor('dedup-drain');
  const firstSession = 'sess-dedup-drain';
  writeHandoff(firstPaths.handoff, firstPaths.log, 'stop-dedup-drain');
  removeLog(firstPaths.log);
  expect(runPretool(SKILL, firstPaths.handoff, { session_id: firstSession, tool_use_id: 'tu-dedup-a' }).status, 'pretool a').toBe(0);
  expect(runPosttoolReceipt(SKILL, firstPaths.handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: firstSession, tool_use_id: 'tu-dedup-a' }).status, 'receipt a').toBe(0);
  writeSuccessLog(firstPaths.log);
  expect(runSubagentStop({ session_id: firstSession, agent_id: 'a1', last_assistant_message: 'DONE' }).status, 'stop a').toBe(0);
  const firstKey = normalizeRepoRelative(firstPaths.handoff);
  const firstNotice = getDispatches()[firstKey]?.notice_line as string;
  expect(runUserprompt('PROCEED', firstSession).stdout.toString().includes(firstNotice), 'drain emits first').toBe(true);
  const suppressed = runUserprompt('<task-notification>\ntask_id: batch-x\nLog: ' + firstPaths.log + '\n</task-notification>', firstSession);
  expect(suppressed.status, 'suppressed notification exit: ' + suppressed.stderr).toBe(0);
  expect(String(suppressed.stdout).includes(firstNotice), 'notification suppressed after drain').toBe(false);

  clearStateArtifacts();
  const secondPaths = pathsFor('dedup-notif');
  const secondSession = 'sess-dedup-notif';
  writeHandoff(secondPaths.handoff, secondPaths.log, 'stop-dedup-notif');
  removeLog(secondPaths.log);
  expect(runPretool(SKILL, secondPaths.handoff, { session_id: secondSession, tool_use_id: 'tu-dedup-b' }).status, 'pretool b').toBe(0);
  expect(runPosttoolReceipt(SKILL, secondPaths.handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: secondSession, tool_use_id: 'tu-dedup-b' }).status, 'receipt b').toBe(0);
  writeSuccessLog(secondPaths.log);
  expect(runSubagentStop({ session_id: secondSession, agent_id: 'a1', last_assistant_message: 'DONE' }).status, 'stop b').toBe(0);
  const secondKey = normalizeRepoRelative(secondPaths.handoff);
  const secondNotice = getDispatches()[secondKey]?.notice_line as string;
  const notifFirst = runUserprompt('<task-notification>\ntask_id: batch-y\nLog: ' + secondPaths.log + '\n</task-notification>', 'sess-other');
  expect(notifFirst.status, 'notification exit: ' + notifFirst.stderr).toBe(0);
  expect(String(notifFirst.stdout).includes(secondNotice), 'notification emits and wins').toBe(true);
  expect(getDispatches()[secondKey]?.notice_pending ?? false, 'notification clears flag').toBe(false);
  const drainAfter = runUserprompt('PROCEED', secondSession);
  expect(drainAfter.status, 'drain-after exit: ' + drainAfter.stderr).toBe(0);
  expect(String(drainAfter.stdout).includes(secondNotice), 'drain emits nothing after notification win').toBe(false);

  clearStateArtifacts();
  const unknown = runUserprompt('<task-notification>\ntask_id: batch-007\ncompleted with no log output\n</task-notification>', 'sess-unknown-notif');
  expect(unknown.status, 'unknown notification exit: ' + unknown.stderr).toBe(0);
  expect(String(unknown.stdout).includes('Batch batch-007 complete'), 'notification without dispatch still emits').toBe(true);
}, { timeout: 120000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
