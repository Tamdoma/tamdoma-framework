import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { forkPromptEntry } from './harness/paged-prompt';
import { afterAll, expect, test } from 'bun:test';

/**
 * subagent-stop-completion Test
 *
 * Spawned-contract coverage only: each case spawns real hook processes
 * because the assertion itself lives on a wire boundary a hooked function
 * call cannot observe. Everything that only needs the SubagentStop handler
 * (held-stop bookkeeping, completion state, effort evidence, delivery
 * verdicts, ack registration) moved to subagent-stop-handler.test.ts.
 *
 * Kept spawned cases:
 * - 2a forked receipt binds agent + launch pin (posttool-skill receipt path)
 * - 2c held stop drains through the receipt (posttool drain wiring)
 * - 2h pre-launch PostToolUseFailure closes the window (failure hook class)
 * - taskstop match-complete + unknown no-op (posttool-taskstop matcher)
 * - 3a/3b userprompt notice dedup (stdout IS the assertion)
 * - effort-g: a GATE_UNRUN block survives an effort mismatch
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'subagent-stop-completion-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const BACKUP_PATH = STATE_PATH + '.bak';
const TEMP_PATH = STATE_PATH + '.tmp';
const LOCK_PATH = STATE_PATH + '.lock';
const EVIDENCE_PATH = path.join(STATE_DIR, 'effort-evidence.jsonl');
const DECISIONS_PATH = path.join(STATE_DIR, 'effort-guard-decisions.jsonl');

const SKILL = 'test-stop-worker';

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', SKILL, 'SKILL.md'),
  '---\nname: ' + SKILL + '\nversion: \"1.0.0\"\ndescription: \"Fixture skill for subagent stop completion\"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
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
  readHookState
} = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  normalizeRepoRelative
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

function clearStateArtifacts(): void {
  const leaseFilePath = path.join(STATE_DIR, 'session-lease.json');
  for (const filePath of [LOCK_PATH, TEMP_PATH, STATE_PATH, BACKUP_PATH, EVIDENCE_PATH, DECISIONS_PATH, leaseFilePath, leaseFilePath + '.lock']) {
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

function stepCommits(): string[] {
  return readState().step_commits ?? [];
}

// This fixture has no git repo: step_commits is always empty now that a key
// marks only after a real commit. A claimed + finalized dispatch record with
// no failure evidence is the observable that the completion ran to
// progression.
function expectProgressed(handoffPath: string): void {
  const dispatch = getDispatches()[normalizeRepoRelative(handoffPath)];
  expect(dispatch?.claimed_at, 'dispatch claimed').not.toBe(undefined);
  expect(dispatch?.completed_at, 'dispatch finalized').not.toBe(undefined);
  expect(dispatch?.failure_evidence, 'progressing path records no failure').toBe(undefined);
  expect(stepCommits(), 'no git repo marks no step_commits').toEqual([]);
}

function windowOpen(handoffPath: string): boolean {
  return readState().active_declared_output_windows?.[normalizeRepoRelative(handoffPath)] !== undefined;
}

function pathsFor(label: string): { handoff: string; log: string } {
  return {
    handoff: '/.spec/orchestrator/handoffs/stop-' + label + '.json',
    log: '/.spec/testing/logs/' + SKILL + '/2026-11-12-stop-' + label + '.md'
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

function removeLog(logPath: string): void {
  fs.rmSync(path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')), { force: true });
}

interface RunOpts {
  session_id?: string;
  tool_use_id?: string;
  transcript_path?: string;
}

function runPretool(skillName: string, args: string, opts: RunOpts = {}): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: skillName, args: args },
      session_id: opts.session_id,
      tool_use_id: opts.tool_use_id,
      transcript_path: opts.transcript_path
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

// The worker's delivered SubagentHandback receipt, as lifecycle-posttool
// records it: the ledger handback the terminal-stop rule reads for an
// offered worker. Emit it before any stop whose transcript ends on the
// handback tail (writeVerifiedForkTranscript).
function runHandbackReceipt(sessionId: string, agentId: string, message: string = 'DONE'): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'lifecycle-posttool.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'SubagentHandback',
      tool_use_id: 'toolu_handback',
      tool_input: { message },
      tool_response: { success: true },
      session_id: sessionId,
      agent_id: agentId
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

function runTaskstop(payload: Record<string, unknown>): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-taskstop-skill.ts')], {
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

// Recorded fixtures carry the original session's absolute transcript paths.
// The effort guard attributes the call through the assistant entry holding
// this tool_use_id, so replay rewrites transcript_path at a real temp file
// that carries that entry at the running-version floor.
function mainTranscriptPath(sessionId: string): string {
  return path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId + '.jsonl');
}

function appendMainTranscriptEntry(sessionId: string, toolUseId: string, version: string): string {
  const filePath = mainTranscriptPath(sessionId);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.appendFileSync(filePath, JSON.stringify({
    type: 'assistant',
    sessionId,
    version,
    message: {
      role: 'assistant',
      content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }]
    }
  }) + '\n', 'utf8');
  return filePath;
}

function writeForkTranscript(filePath: string, agentId: string, sessionId: string, entries: Array<Record<string, unknown>>): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lines = [JSON.stringify(forkPromptEntry(agentId, sessionId)), ...entries.map((entry) => JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId,
    version: '2.1.295',
    effort: 'medium',
    message: { role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: 'worker output' }], ...entry },
    ...entry
  }))];
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

// The worker's closing exchange in recorded transcripts: the handback call
// and its successful tool_ends_turn result. Completeness proofs read the
// last attributed entry, not stop_reason.
function handbackTailEntries(agentId: string, sessionId: string, opts: { effort?: string; model?: string } = {}): Array<Record<string, unknown>> {
  const toolUseId = 'toolu_handback';
  return [
    { type: 'assistant', agentId, sessionId, version: '2.1.295', effort: opts.effort ?? 'medium', message: { role: 'assistant', model: opts.model ?? 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: toolUseId, name: 'SubagentHandback', input: { message: 'DONE' } }] } },
    { type: 'user', agentId, sessionId, toolUseResult: { success: true, message: 'Handback delivered to parent' }, toolEndsTurn: true, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: 'Handback delivered to parent' }] } }
  ];
}

function writeVerifiedForkTranscript(filePath: string, agentId: string, sessionId: string, blocks: number = 1): void {
  const entries: Array<Record<string, unknown>> = [];
  for (let i = 0; i < blocks; i += 1) {
    entries.push({ stop_reason: i === blocks - 1 ? 'end_turn' : null });
  }
  writeForkTranscript(filePath, agentId, sessionId, [...entries, ...handbackTailEntries(agentId, sessionId)]);
}

function readEvidenceRecords(): Array<Record<string, any>> {
  if (!fs.existsSync(EVIDENCE_PATH)) return [];
  return fs.readFileSync(EVIDENCE_PATH, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, any>);
}

function getSlotDispatches(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).slot_dispatches || {};
}

function getEffortFailures(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).effort_failures || {};
}

function getDeferredProgressions(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).deferred_progressions || {};
}

function writeLiveSuccessLog(logPath: string, skill: string): void {
  writeFile(
    path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')),
    '---\nskill: ' + skill + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n'
  );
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
  expect(dispatch?.expected_pin, 'receipt binds the launch pin').toEqual({ model: 'claude-opus-5-5', effort: 'medium' });
  expect(stepCommits(), 'forked receipt records no step commit').toEqual([]);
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

  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-reversed.jsonl');
  writeVerifiedForkTranscript(forkTranscript, 'a1', sessionId);
  // The transcript ends on a delivered handback, so its receipt lands on
  // the ledger before the worker's stop.
  expect(runHandbackReceipt(sessionId, 'a1').status, 'handback receipt').toBe(0);
  const early = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
  expect(early.status, 'early stop exit: ' + early.stderr).toBe(0);
  expect(windowOpen(handoff), 'window stays open while stop held').toBe(true);
  expect(getPendingStops()[sessionId + ':a1'] !== undefined, 'early stop held').toBe(true);
  expect(readEvidenceRecords(), 'held stop records nothing yet').toEqual([]);

  const receipt = runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId });
  expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);

  expect(windowOpen(handoff), 'receipt drains held stop and closes').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'drained dispatch claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'drained dispatch completed').toBe(true);
  const records = readEvidenceRecords();
  expect(records.length, 'drain appends exactly one evidence record').toBe(1);
  expect(records[0].status).toBe('verified');
  expect(records[0].source, 'drained stop stamps the early-stop source').toBe('early-stop');
  expect(records[0].dispatch_id).toBe(sessionId + ':' + toolUseId);
  expect(getPendingStops()[sessionId + ':a1'], 'held stop drained').toBe(undefined);
  expectProgressed(handoff);
}, { timeout: 120000 });

test('taskstop-space: spaced stop message with fuzzy input still completes', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('taskstop-space');
  const sessionId = 'sess-taskstop-space';
  const toolUseId = 'tu-taskstop-space';
  writeHandoff(handoff, log, 'stop-taskstop-space');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a9spaced1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);
  const commitsBefore = stepCommits();

  const stopped = runTaskstop({
    hook_event_name: 'PostToolUse',
    tool_name: 'TaskStop',
    tool_input: { task_id: SKILL },
    tool_response: 'Successfully stopped task: a9spaced1 (/' + SKILL + ' /.spec/...)',
    session_id: sessionId,
    tool_use_id: 'tu-taskstop-space-stop'
  });
  expect(stopped.status, 'spaced TaskStop exit: ' + stopped.stderr).toBe(0);

  expect(windowOpen(handoff), 'spaced message closes window').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'spaced message claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'spaced message completed').toBe(true);
  expect(stepCommits(), 'spaced message does not progress').toEqual(commitsBefore);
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
  expect(dispatch?.failure_evidence, 'plain error text records verbatim').toBe('spawn ENOENT');
  expect(stepCommits(), 'launch failure does not progress').toEqual([]);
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
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-drain.jsonl');
  writeVerifiedForkTranscript(forkTranscript, 'a1', sessionId);
  expect(runHandbackReceipt(sessionId, 'a1').status, 'handback receipt').toBe(0);
  expect(runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript }).status, 'stop').toBe(0);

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
  const firstForkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-dedup-drain.jsonl');
  writeVerifiedForkTranscript(firstForkTranscript, 'a1', firstSession);
  expect(runHandbackReceipt(firstSession, 'a1').status, 'handback receipt a').toBe(0);
  expect(runSubagentStop({ session_id: firstSession, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: firstForkTranscript }).status, 'stop a').toBe(0);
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
  const secondForkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-dedup-notif.jsonl');
  writeVerifiedForkTranscript(secondForkTranscript, 'a1', secondSession);
  expect(runHandbackReceipt(secondSession, 'a1').status, 'handback receipt b').toBe(0);
  expect(runSubagentStop({ session_id: secondSession, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: secondForkTranscript }).status, 'stop b').toBe(0);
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

test('taskstop-synth: TaskStop response id completes its dispatch without progression', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('taskstop');
  const sessionId = 'sess-taskstop';
  const toolUseId = 'tu-taskstop';
  writeHandoff(handoff, log, 'stop-taskstop');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a9taskstop1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);
  expect(windowOpen(handoff), 'window open before TaskStop').toBe(true);
  const commitsBefore = stepCommits();

  const stopped = runTaskstop({
    hook_event_name: 'PostToolUse',
    tool_name: 'TaskStop',
    tool_input: { task_id: 'a9taskstop1' },
    tool_response: 'Successfully stopped task:a9taskstop1',
    session_id: sessionId,
    tool_use_id: 'tu-taskstop-stop'
  });
  expect(stopped.status, 'taskstop exit: ' + stopped.stderr).toBe(0);

  expect(windowOpen(handoff), 'TaskStop closes window').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'TaskStop claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'TaskStop completed').toBe(true);
  expect(stepCommits(), 'killed run does not progress').toEqual(commitsBefore);
}, { timeout: 120000 });

test('taskstop-unknown: TaskStop for unknown task is a no-op', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('taskstop-ghost');
  const sessionId = 'sess-taskstop-ghost';
  const toolUseId = 'tu-taskstop-ghost';
  writeHandoff(handoff, log, 'stop-taskstop-ghost');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a9live1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);

  const stopped = runTaskstop({
    hook_event_name: 'PostToolUse',
    tool_name: 'TaskStop',
    tool_input: { task_id: 'ghost-task-zzz' },
    tool_response: 'Successfully stopped task:ghost-task-zzz',
    session_id: sessionId,
    tool_use_id: 'tu-taskstop-ghost-stop'
  });
  expect(stopped.status, 'unknown TaskStop exit: ' + stopped.stderr).toBe(0);

  expect(windowOpen(handoff), 'live window stays open').toBe(true);
  expect(getDispatches()[normalizeRepoRelative(handoff)]?.claimed_at, 'live dispatch unclaimed').toBe(undefined);
  expect(stepCommits(), 'unknown TaskStop progresses nothing').toEqual([]);
}, { timeout: 120000 });

const EFFORT_SLOT = 'meta-batch-slot-9';
const EFFORT_WORKER = 'test-effort-worker';
const EFFORT_GATED_WORKER = 'test-effort-gated';

function ensureEffortSkill(skillName: string): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', skillName, 'SKILL.md'),
    '---\nname: ' + skillName + '\nversion: \"1.0.0\"\ndescription: \"Effort evidence fixture\"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + skillName + '\n'
  );
}

function effortPathsFor(label: string): { handoff: string; log: string } {
  return {
    handoff: '/.spec/orchestrator/handoffs/effort-' + label + '.json',
    log: '/.spec/testing/logs/' + EFFORT_WORKER + '/2026-11-12-effort-' + label + '.md'
  };
}

function writeSlotHandoff(handoffPath: string, logPath: string, id: string, worker: string, scratchDir?: string): void {
  writeFile(
    path.join(TEMP_ROOT, handoffPath.replace(/^\/+/, '')),
    JSON.stringify({
      $schema: 'handoff-v1',
      id,
      mode: 'direct',
      skill: worker,
      inputs: {},
      outputs: { log_path: logPath, deliverable_dir: '/.spec/orchestrator/deliverables/' + id, scratch_dir: scratchDir },
      work: { items: [{ unit_id: 'u1', unit_type: 'service-page' }] },
      user_confirmation: { proceed: true }
    }, null, 2) + '\n'
  );
}

interface EffortRun {
  handoff: string;
  log: string;
  sessionId: string;
  toolUseId: string;
  agentId: string;
  dispatchId: string;
  forkTranscript: string;
}

// Dispatches the pinned slot fixture through the real pretool and binds the
// forked receipt, so the dispatch carries expected_pin and a claimed slot.
function runEffortDispatch(label: string, worker: string = EFFORT_WORKER, scratchDir?: string): EffortRun {
  const { handoff, log } = effortPathsFor(label);
  const sessionId = 'sess-effort-' + label;
  const toolUseId = 'tu-effort-' + label;
  const agentId = 'a9effort' + label.replace(/[^a-z0-9]/g, '') + '1';
  const mainTranscript = appendMainTranscriptEntry(sessionId, toolUseId, '2.1.295');
  writeSlotHandoff(handoff, log, 'effort-' + label, worker, scratchDir);
  removeLog(log);

  const pre = runPretool(EFFORT_SLOT, handoff, { session_id: sessionId, tool_use_id: toolUseId, transcript_path: mainTranscript });
  expect(pre.status, 'effort pretool exit: ' + pre.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + EFFORT_SLOT] !== undefined, 'slot claimed at dispatch').toBe(true);

  const receipt = runPosttoolReceipt(EFFORT_SLOT, handoff, { status: 'forked', agentId, background: true }, { session_id: sessionId, tool_use_id: toolUseId });
  expect(receipt.status, 'effort receipt exit: ' + receipt.stderr).toBe(0);

  return {
    handoff,
    log,
    sessionId,
    toolUseId,
    agentId,
    dispatchId: sessionId + ':' + toolUseId,
    forkTranscript: path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl')
  };
}

function expectSlotReleased(run: EffortRun): void {
  expect(getSlotDispatches()[run.sessionId + ':' + EFFORT_SLOT], 'slot released after completion').toBe(undefined);
}

function expectSingleEvidence(run: EffortRun, worker: string = EFFORT_WORKER): Record<string, any> {
  const records = readEvidenceRecords();
  expect(records.length, 'exactly one evidence record per run').toBe(1);
  const record = records[0];
  expect(record.schema).toBe('effort-evidence/v1');
  expect(record.dispatch_id).toBe(run.dispatchId);
  expect(record.session_id).toBe(run.sessionId);
  expect(record.skill).toBe(EFFORT_SLOT);
  expect(record.worker).toBe(worker);
  expect(record.expected).toEqual({ model: 'claude-opus-5-5', effort: 'medium' });
  return record;
}

test('effort-g: mismatch with unrun ordinary gates still blocks progression', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_GATED_WORKER);
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', EFFORT_GATED_WORKER, 'verification-gates.json'),
    JSON.stringify({ gates: [{ id: 'coverage-complete', type: 'evidence', blocking: true, evidence: { mustContain: ['Coverage: complete'] } }] }, null, 2) + '\n'
  );
  const scratchDir = '.temp/batch-scratch/effort-gated/';
  const scratchPath = path.join(TEMP_ROOT, scratchDir);
  const run = runEffortDispatch('gated', EFFORT_GATED_WORKER, scratchDir);
  expect(fs.statSync(scratchPath).isDirectory()).toBe(true);
  writeFile(path.join(scratchPath, 'notes.txt'), 'stop proof');
  writeForkTranscript(run.forkTranscript, run.agentId, run.sessionId, [{ model: 'claude-opus-5-0', stop_reason: 'end_turn' }, ...handbackTailEntries(run.agentId, run.sessionId, { model: 'claude-opus-5-0' })]);
  writeLiveSuccessLog(run.log, EFFORT_GATED_WORKER);
  const commitsBefore = stepCommits();

  // The transcript shows the offered handback delivered; its receipt lands
  // on the ledger before the stop.
  expect(runHandbackReceipt(run.sessionId, run.agentId).status, 'handback receipt').toBe(0);
  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);
  // Completion no longer executes the gate inline: the consume finds no
  // attempt-bound run and blocks GATE_UNRUN on the dispatch record
  // (consume-only semantics). The notice the worker would have seen is
  // queued on the record for the next admission.
  const key = normalizeRepoRelative(run.handoff);
  const notice = String(getDispatches()[key]?.notice_line ?? '');
  expect(notice, 'unrun gate blocks the completion').toContain('GATE_UNRUN');
  expect(notice).toContain('effort evidence mismatch (model-mismatch)');
  expect(notice).toContain('recheck-completion.ts --step');
  expect(String(getDispatches()[key]?.failure_evidence ?? ''), 'the unrun gate names the failure').toContain('verification gates unrun: coverage-complete');

  const record = expectSingleEvidence(run, EFFORT_GATED_WORKER);
  expect(record.status).toBe('mismatch');
  expect(record.reason).toBe('model-mismatch');
  expect(readState().pending_verification_gate, 'passing gate leaves no pending gate').toBe(undefined);
  expect(getEffortFailures()[run.dispatchId]?.status, 'mismatch writes effort failure').toBe('mismatch');
  expectSlotReleased(run);
  expect(stepCommits(), 'mismatch does not progress despite passing gates').toEqual(commitsBefore);
  expect(getDispatches()[key]?.completed_at).toBeDefined();
  expect(getDeferredProgressions()[run.dispatchId]).toMatchObject({ handoff_path: run.handoff });
  expect(fs.existsSync(scratchPath), 'terminal mismatch removes scratch before progression recheck').toBe(false);
}, { timeout: 120000 });

// Criterion 2: a SubagentStop whose payload claims a different effort than
// the transcript's every entry verifies from the transcript alone; the
// payload field is untrusted and never read (issue effort-from-transcript).
test('effort-hook-level: a mismatched effort.level claim still verifies from the transcript', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('hook-level');
  writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
  writeLiveSuccessLog(run.log, EFFORT_WORKER);

  expect(runHandbackReceipt(run.sessionId, run.agentId).status, 'handback receipt').toBe(0);
  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log,
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'high' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status, 'transcript entries at the pin verify despite the differing claim').toBe('verified');
  expect(record.observed).not.toHaveProperty('hook_effort_level');
  expect(getEffortFailures(), 'no effort failure is recorded').toEqual({});
  expectSlotReleased(run);
  expectProgressed(run.handoff);
}, { timeout: 120000 });

test('terminal completion removes admitted scratch when the handoff changes', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const scratchDir = '.temp/batch-scratch/effort-scratch-owner/';
  const siblingDir = '.temp/batch-scratch/effort-scratch-sibling/';
  const run = runEffortDispatch('scratch-owner', EFFORT_WORKER, scratchDir);
  const ownPath = path.join(TEMP_ROOT, scratchDir);
  const siblingFile = path.join(TEMP_ROOT, siblingDir, 'keep.txt');
  expect(fs.statSync(ownPath).isDirectory()).toBe(true);
  writeFile(path.join(ownPath, 'notes.txt'), 'own');
  writeFile(siblingFile, 'sibling');
  writeSlotHandoff(run.handoff, run.log, 'effort-scratch-owner', EFFORT_WORKER, siblingDir);
  writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
  writeLiveSuccessLog(run.log, EFFORT_WORKER);

  expect(runHandbackReceipt(run.sessionId, run.agentId).status).toBe(0);
  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log,
    agent_transcript_path: run.forkTranscript,
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);
  expectSlotReleased(run);
  expect(fs.existsSync(siblingFile), 'sibling scratch survives the changed handoff').toBe(true);
  expect(fs.existsSync(ownPath), 'the admitted scratch directory is removed').toBe(false);
}, { timeout: 120000 });

test('effort-i: TaskStop with a derived transcript records verified and releases the slot', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('taskstop');
  const derived = path.join(path.dirname(mainTranscriptPath(run.sessionId)), run.sessionId, 'subagents', 'agent-' + run.agentId + '.jsonl');
  writeVerifiedForkTranscript(derived, run.agentId, run.sessionId);
  writeLiveSuccessLog(run.log, EFFORT_WORKER);

  const stopped = runTaskstop({
    hook_event_name: 'PostToolUse',
    tool_name: 'TaskStop',
    tool_input: { task_id: run.agentId },
    tool_response: 'Successfully stopped task:' + run.agentId,
    session_id: run.sessionId,
    tool_use_id: 'tu-effort-taskstop-stop',
    transcript_path: mainTranscriptPath(run.sessionId)
  });
  expect(stopped.status, 'taskstop exit: ' + stopped.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status).toBe('verified');
  expect(record.source).toBe('taskstop');
  expect(record.transcript_path).toBe(derived);
  expectSlotReleased(run);
  expect(windowOpen(run.handoff), 'TaskStop closes window').toBe(false);
  expectProgressed(run.handoff);
}, { timeout: 120000 });

test('effort-j: TaskStop without a derived transcript records unverified without deferring', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('taskstop-miss');
  writeLiveSuccessLog(run.log, EFFORT_WORKER);
  const commitsBefore = stepCommits();

  const stopped = runTaskstop({
    hook_event_name: 'PostToolUse',
    tool_name: 'TaskStop',
    tool_input: { task_id: run.agentId },
    tool_response: 'Successfully stopped task:' + run.agentId,
    session_id: run.sessionId,
    tool_use_id: 'tu-effort-taskstop-miss-stop',
    transcript_path: mainTranscriptPath(run.sessionId)
  });
  expect(stopped.status, 'taskstop exit: ' + stopped.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status).toBe('unverified');
  expect(record.reason).toBe('missing-transcript');
  expect(record.source).toBe('taskstop');
  expect(getEffortFailures()[run.dispatchId], 'unverified writes no effort failure').toBe(undefined);
  expect(getDeferredProgressions()[run.dispatchId], 'failed delivery defers nothing').toBeUndefined();
  expectSlotReleased(run);
  expect(stepCommits(), 'unverified TaskStop does not progress').toEqual(commitsBefore);
}, { timeout: 120000 });

// positional-fork-completion: a forked `argument-kind: positional` skill has
// no handoff, so no log path; completion judges it on its failure signals.
const POSITIONAL = 'test-positional-worker';

function ensurePositionalSkill(): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', POSITIONAL, 'SKILL.md'),
    '---\nname: ' + POSITIONAL + '\nversion: \"1.0.0\"\ndescription: \"Positional fork fixture\"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: positional\noutput-type: log\n---\n\n# ' + POSITIONAL + '\n'
  );
}

interface PositionalRun {
  sessionId: string;
  agentId: string;
  forkTranscript: string;
}

// Real pretool admission plus the forked receipt for a positional skill.
function runPositionalDispatch(label: string, args: string): PositionalRun {
  ensurePositionalSkill();
  const sessionId = 'sess-positional-' + label;
  const toolUseId = 'tu-positional-' + label;
  const agentId = 'a9positional' + label.replace(/[^a-z0-9]/g, '') + '1';
  const mainTranscript = appendMainTranscriptEntry(sessionId, toolUseId, '2.1.295');
  const pre = runPretool(POSITIONAL, args, { session_id: sessionId, tool_use_id: toolUseId, transcript_path: mainTranscript });
  expect(pre.status, 'positional pretool exit: ' + pre.stderr).toBe(0);
  const receipt = runPosttoolReceipt(POSITIONAL, args, { status: 'forked', agentId, background: true }, { session_id: sessionId, tool_use_id: toolUseId });
  expect(receipt.status, 'positional receipt exit: ' + receipt.stderr).toBe(0);
  return { sessionId, agentId, forkTranscript: path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl') };
}

function positionalDispatch(run: PositionalRun): Record<string, any> {
  const found = Object.values(getDispatches()).find((dispatch) => dispatch.session_id === run.sessionId && dispatch.agent_id === run.agentId);
  expect(found !== undefined, 'positional fork holds a dispatch record').toBe(true);
  return found as Record<string, any>;
}

function stopPositional(run: PositionalRun, report: string): string {
  writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
  expect(runHandbackReceipt(run.sessionId, run.agentId, report).status, 'handback receipt').toBe(0);
  const stop = runSubagentStop({ session_id: run.sessionId, agent_id: run.agentId, last_assistant_message: report, agent_transcript_path: run.forkTranscript, effort: { level: 'medium' } });
  expect(stop.status, 'positional stop exit: ' + stop.stderr).toBe(0);
  return String(positionalDispatch(run).notice_line ?? '');
}

for (const [label, args] of [['named', 'acme'], ['empty', '']] as const) {
  test('positional-pass-' + label + ': a positional fork with no log and no failure signal passes', () => {
    clearStateArtifacts();
    const run = runPositionalDispatch(label, args);
    const notice = stopPositional(run, 'DONE');
    expect(notice).toContain('Skill ' + POSITIONAL + ' passed');
    expect(notice).not.toContain('blocked');
    expect(notice).not.toContain('NO_LOG');
  }, { timeout: 120000 });
}

test('positional-halt: a HALT line in the positional handback still blocks HALT', () => {
  clearStateArtifacts();
  const run = runPositionalDispatch('halt', 'acme');
  const notice = stopPositional(run, 'HALT: MISSING_INPUT: [partner]');
  expect(notice).toContain('blocked: HALT');
  expect(notice).not.toMatch(/Skill \S+ passed/);
}, { timeout: 120000 });

test('positional-failed-status: a failed status in the positional handback still blocks STATUS_FAILED', () => {
  clearStateArtifacts();
  const run = runPositionalDispatch('failedstatus', 'acme');
  const notice = stopPositional(run, 'status: failed');
  expect(notice).toContain('blocked: STATUS_FAILED');
  expect(notice).not.toMatch(/Skill \S+ passed/);
}, { timeout: 120000 });

test('positional-failed-log: a positional handback naming a FAILED log blocks LOG_RESULT_FAILED', () => {
  clearStateArtifacts();
  const run = runPositionalDispatch('failedlog', 'acme');
  const logPath: string = '.spec/testing/logs/' + POSITIONAL + '/failed-log.md';
  writeFile(
    path.join(TEMP_ROOT, logPath),
    '---\nskill: ' + POSITIONAL + '\nresult: FAILED\ncoverage: complete\nunits: []\ninventory: []\n---\n\n# Execution Log\n'
  );
  const notice: string = stopPositional(run, 'DONE\nLog: ' + logPath);
  expect(notice).toContain('blocked: LOG_RESULT_FAILED');
}, { timeout: 120000 });

test('positional-effort: a positional fork whose effort evidence mismatches blocks EFFORT_MISMATCH', () => {
  clearStateArtifacts();
  const run = runPositionalDispatch('effort', 'acme');
  expect(positionalDispatch(run).expected_pin, 'positional record carries the launch pin').toEqual({ model: 'claude-opus-5-5', effort: 'medium' });
  writeForkTranscript(run.forkTranscript, run.agentId, run.sessionId, [{ model: 'claude-opus-5-0', stop_reason: 'end_turn' }, ...handbackTailEntries(run.agentId, run.sessionId, { model: 'claude-opus-5-0' })]);
  expect(runHandbackReceipt(run.sessionId, run.agentId).status, 'handback receipt').toBe(0);
  const stop = runSubagentStop({ session_id: run.sessionId, agent_id: run.agentId, last_assistant_message: 'DONE', agent_transcript_path: run.forkTranscript, effort: { level: 'medium' } });
  expect(stop.status, 'positional stop exit: ' + stop.stderr).toBe(0);
  const notice = String(positionalDispatch(run).notice_line ?? '');
  expect(notice).toContain('blocked: EFFORT_MISMATCH');
  expect(notice).toContain('recheck with');
  expect(notice).not.toMatch(/Skill \S+ passed/);
}, { timeout: 120000 });

test('positional-taskstop: a positional fork stopped by TaskStop blocks', () => {
  clearStateArtifacts();
  const run = runPositionalDispatch('taskstop', 'acme');
  const derived = path.join(path.dirname(mainTranscriptPath(run.sessionId)), run.sessionId, 'subagents', 'agent-' + run.agentId + '.jsonl');
  writeVerifiedForkTranscript(derived, run.agentId, run.sessionId);
  const stopped = runTaskstop({
    hook_event_name: 'PostToolUse',
    tool_name: 'TaskStop',
    tool_input: { task_id: run.agentId },
    tool_response: 'Successfully stopped task:' + run.agentId,
    session_id: run.sessionId,
    tool_use_id: 'tu-positional-taskstop-stop',
    transcript_path: mainTranscriptPath(run.sessionId)
  });
  expect(stopped.status, 'taskstop exit: ' + stopped.stderr).toBe(0);
  const dispatch = positionalDispatch(run);
  expect(dispatch.completed_at !== undefined, 'TaskStop completed the positional record').toBe(true);
  const notice = String(dispatch.notice_line ?? '');
  expect(notice).toContain('blocked');
  expect(notice).not.toMatch(/Skill \S+ passed/);
}, { timeout: 120000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
