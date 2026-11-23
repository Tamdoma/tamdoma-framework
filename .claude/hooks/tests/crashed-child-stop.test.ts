import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { forkPromptEntry } from './harness/paged-prompt';
import {
  convertForTest,
  ledgerConvertedEnv,
  seedLedgerEntry
} from './harness/ledger-harness';

/**
 * crashed-child-stop Test
 *
 * Live-path coverage for #685: a bound, handed-back worker whose launched
 * child has no terminal stop on the lifecycle ledger completes at its own
 * SubagentStop when the child's transcript proves it ended, in both receipt
 * orders — and stays suspended with exactly one queued orchestrator notice
 * when it cannot be proven ended. The judge is the same absent-child
 * transcript proof recheck-completion runs today, moved to shared
 * infrastructure (criterion 5 keeps recheck's cases on pruned-child-replay).
 *
 * Fixture: the worker's ledger entry lists its launched children with no
 * stop events (the crashed-child shape), its transcript resolves the
 * handback offer and its handback receipt is on the ledger. Child
 * transcripts sit as siblings of the worker transcript (the real Claude
 * Code layout pruned-child pins). Spawned hook processes are used where
 * the assertion lives on a wire boundary: the forked Skill receipt
 * (posttool-skill.ts) and UserPromptSubmit output (userprompt-controls).
 * Ledger entry: seedLedgerEntry writes the launch list directly so no
 * child entry exists — the absent-child case the judge proves.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'crashed-child-stop-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const EVIDENCE_PATH = path.join(STATE_DIR, 'effort-evidence.jsonl');
const POSTTOOL = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts');
const USERPROMPT = path.join(SOURCE_ROOT, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts');

const SKILL = 'test-ccs-worker';
const SESSION = 'sess-crashed-child-stop';
const WORKER = 'aWorkerCrashed01';
const CHILD = 'aChildCrashed01';
const CHILD2 = 'aChildCrashed02';
const CHILD_OK_TS = '2026-10-20T10:00:00.000Z';

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', SKILL, 'SKILL.md'),
  '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill for crashed child stop"\nmodel: claude-haiku-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
);
fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
fs.copyFileSync(
  path.join(SOURCE_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml'),
  path.join(TEMP_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml')
);
writeFile(
  path.join(TEMP_ROOT, '.spec', 'config.md'),
  fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template', 'config.md'), 'utf8')
);

const { invalidateCache, readHookState, mutateHookStateStrict } = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  bindDispatchAgent,
  recordAgentLaunch,
  stampDispatchForked,
  takeCompletionNotices
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { openDeclaredOutputAuthority } = require('../pretool/declared-output-window') as typeof import('../pretool/declared-output-window');
const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
const { leaseNow, withLeaseAdmission, withLeaseOwner } = require('../infrastructure/session-lease') as typeof import('../infrastructure/session-lease');
const { normalizeRepoRelative, resetWorkspaceCache } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths');
const {
  getSkillEffortPin,
  invalidateCache: invalidateSkillRegistryCache
} = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const { handleSubagentStop } = require('../posttool/subagentstop-skill') as typeof import('../posttool/subagentstop-skill');

function clearStateArtifacts(): void {
  const leaseFilePath = path.join(STATE_DIR, 'session-lease.json');
  for (const filePath of [
    STATE_PATH, STATE_PATH + '.bak', STATE_PATH + '.tmp', STATE_PATH + '.lock',
    EVIDENCE_PATH, leaseFilePath, leaseFilePath + '.lock',
    path.join(TEMP_ROOT, SESSION)
  ]) {
    fs.rmSync(filePath, { recursive: true, force: true });
  }
  fs.rmSync(path.join(STATE_DIR, 'agent-ledger'), { recursive: true, force: true });
  fs.mkdirSync(STATE_DIR, { recursive: true });
  invalidateCache();
  invalidateSkillRegistryCache();
  resetWorkspaceCache();
  if (ledgerConvertedEnv()) convertForTest();
}

async function inTempRoot(fn: () => Promise<void> | void): Promise<void> {
  setRepoRootOverride(TEMP_ROOT);
  try {
    clearStateArtifacts();
    await fn();
  } finally {
    resetRepoRootCache();
  }
}

function readState(): import('../infrastructure/hook-state-core').HookStateData {
  invalidateCache();
  return readHookState(true);
}

function getDispatches(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).skill_dispatches || {};
}

function readEvidenceRecords(): Array<Record<string, any>> {
  if (!fs.existsSync(EVIDENCE_PATH)) return [];
  return fs.readFileSync(EVIDENCE_PATH, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, any>);
}

function pathsFor(label: string): { handoff: string; log: string } {
  return {
    handoff: '/.spec/orchestrator/handoffs/ccs-' + label + '.json',
    log: '/.spec/testing/logs/' + SKILL + '/ccs-' + label + '.md'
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

// The admitted dispatch record plus an optional forked-receipt bind,
// matching the shape the live hooks write.
async function seedBoundDispatch(handoffPath: string, sessionId: string, toolUseId: string, agentId: string | null): Promise<void> {
  const parsed = parseHandoffFile(handoffPath);
  if (parsed === null) throw new Error('unparseable handoff ' + handoffPath);
  const admission = await withLeaseAdmission(sessionId, leaseNow(), async () => {
    openDeclaredOutputAuthority(handoffPath, parsed.handoff, { sessionId, toolUseId, skillName: SKILL });
    return { decision: 'allow' } as const;
  });
  if (admission.status !== 'owner') throw new Error('lease refused: ' + admission.reason);
  if (agentId === null) return;
  const windowKey = normalizeRepoRelative(handoffPath);
  const receipt = withLeaseOwner(sessionId, leaseNow(), null, () => bindDispatchAgent(windowKey, {
    agent_id: agentId,
    session_id: sessionId,
    skill: SKILL,
    tool_use_id: toolUseId,
    expected_pin: getSkillEffortPin(SKILL) ?? undefined
  }));
  if (receipt.status !== 'owner') throw new Error('bind lease refused: ' + receipt.reason);
  const bound = receipt.value;
  if (bound.status !== 'bound') throw new Error('bind rejected: ' + bound.reason);
  stampDispatchForked(windowKey, true);
}

// A labelled synthetic worker transcript: fingerprinted fork prompt plus a
// successful SubagentHandback ending (resolves 'offered'; model/effort
// match the skill pin).
function writeWorkerTranscript(filePath: string, sessionId: string): void {
  const toolUseId = 'toolu_ccs_worker_hb';
  writeFile(filePath, [
    JSON.stringify(forkPromptEntry(WORKER, sessionId)),
    JSON.stringify({
      type: 'assistant', agentId: WORKER, sessionId, version: '2.1.302', effort: 'medium',
      timestamp: '2027-01-14T23:59:58.000Z',
      message: {
        role: 'assistant', model: 'claude-haiku-5-5', stop_reason: null,
        content: [{ type: 'tool_use', id: toolUseId, name: 'SubagentHandback', input: { message: 'WORKER-DONE report' } }]
      }
    }),
    JSON.stringify({
      type: 'user', agentId: WORKER, sessionId, version: '2.1.302',
      timestamp: '2027-01-14T23:59:59.000Z',
      toolUseResult: { success: true, message: 'Report delivered to your caller.' },
      toolEndsTurn: true,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: [{ type: 'text', text: '{"success":true}' }] }] }
    })
  ].join('\n') + '\n');
}

// The child's transcript is the sibling of the worker's: every subagent
// transcript of a session is flat under <session>/subagents/.
function childTranscriptPath(workerTranscriptPath: string, childId: string): string {
  return path.join(path.dirname(workerTranscriptPath), 'agent-' + childId + '.jsonl');
}

type ChildKind = 'ok' | 'ended' | 'missing' | 'no-end-turn' | 'ended-launch-agent';

// The crashed child's own transcript, reduced from pruned-child-replay's
// builder: `ok` is the offered handback ending, `ended` the harness-ended
// reply (stop_reason outside end_turn/tool_use/pause_turn), `no-end-turn`
// an assistant reply carrying no stop_reason (no terminal entry), and
// `ended-launch-agent` an ended reply behind an unresolved background
// Agent launch. `missing` writes nothing.
function childTranscriptLines(childId: string, kind: ChildKind): string[] {
  const HB = 'toolu_ccs_child_hb';
  const offered = kind !== 'ended' && kind !== 'ended-launch-agent';
  const base: Array<Record<string, unknown>> = [
    { type: 'user', isSidechain: true, agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:00.000Z', message: { role: 'user', content: 'Do the work.' } },
    ...(offered ? [{ type: 'attachment', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:01.000Z', attachment: { type: 'deferred_tools_delta', addedNames: ['SubagentHandback'], removedNames: [] } }] : []),
    { type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: '2026-10-20T09:59:30.000Z', message: { role: 'assistant', model: 'claude-haiku-5-5', content: [{ type: 'text', text: 'working' }] } }
  ];
  const lines = base.map((e) => JSON.stringify(e));
  if (kind === 'ended-launch-agent') {
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:40.000Z',
      message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_ccs_launch_agent', name: 'Agent', input: { run_in_background: true, prompt: 'side work' } }] }
    }));
  }
  if (kind === 'ended' || kind === 'ended-launch-agent') {
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: CHILD_OK_TS,
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'stop_sequence', content: [{ type: 'text', text: 'Autocompact is thrashing; ending now.' }] }
    }));
    return lines;
  }
  if (kind === 'no-end-turn') {
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: CHILD_OK_TS,
      message: { role: 'assistant', model: 'claude-haiku-5-5', content: [{ type: 'text', text: 'CHILD-DONE reply without a stop reason' }] }
    }));
    return lines;
  }
  lines.push(JSON.stringify({
    type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', effort: 'medium', timestamp: '2026-10-20T09:59:55.000Z',
    message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: null, content: [{ type: 'tool_use', id: HB, name: 'SubagentHandback', input: { message: 'CHILD-DONE report' } }] }
  }));
  lines.push(JSON.stringify({
    type: 'user', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: CHILD_OK_TS,
    toolUseResult: { success: true, message: 'Report delivered to your caller.' }, toolEndsTurn: true,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: HB, content: [{ type: 'text', text: '{"success":true}' }] }] }
  }));
  return lines;
}

interface SeededRun {
  dispatch: Record<string, any>;
  workerTranscriptPath: string;
  childTranscriptPath: string;
}

// The one seeded scenario: an admitted dispatch (bound when `bound`), a
// worker ledger entry listing its launched children plus its handback
// receipt, the worker transcript and each child's transcript on disk.
async function seedScenario(label: string, opts: {
  bound?: boolean;
  children?: Array<{ kind: ChildKind; childId?: string }>;
  withHandback?: boolean;
  launchedShells?: string[];
} = {}): Promise<SeededRun> {
  const { handoff, log } = pathsFor(label + '-' + Math.random().toString(36).slice(2, 8));
  const toolUseId = 'tu-' + label + Math.random().toString(36).slice(2, 6);
  const bound = opts.bound !== false;
  writeHandoff(handoff, log, 'ccs-' + label);
  writeSuccessLog(log);
  await seedBoundDispatch(handoff, SESSION, toolUseId, bound ? WORKER : null);

  const workerTx = path.join(TEMP_ROOT, SESSION, 'subagents', 'agent-' + WORKER + '.jsonl');
  writeWorkerTranscript(workerTx, SESSION);
  const children = opts.children ?? [{ kind: 'ok' }];
  const launched = children.map((c) => c.childId ?? CHILD);
  for (const child of children) {
    if (child.kind === 'missing') continue;
    const id = child.childId ?? CHILD;
    writeFile(childTranscriptPath(workerTx, id), childTranscriptLines(id, child.kind).join('\n') + '\n');
  }
  seedLedgerEntry({
    session_id: SESSION,
    agent_id: WORKER,
    launched_agents: launched,
    launched_shells: opts.launchedShells ?? [],
    handback: opts.withHandback === false
      ? undefined
      : { tool_use_id: 'toolu_ccs_worker_hb', message: 'WORKER-DONE report', at: Date.now() - 10 },
    events: [{ kind: 'start', at: Date.now() - 60_000 }],
    updated_at: Date.now()
  });

  const windowKey = normalizeRepoRelative(handoff);
  mutateHookStateStrict((state) => {
    state.skill_dispatches![windowKey].log_path = log;
  });
  return {
    dispatch: getDispatches()[windowKey],
    workerTranscriptPath: workerTx,
    childTranscriptPath: childTranscriptPath(workerTx, children[0]?.childId ?? CHILD)
  };
}

function runSubagentStop(payload: Record<string, unknown>): Promise<import('../posttool/subagentstop-skill').StopOutcome> {
  return handleSubagentStop(payload, 100);
}

function runPosttoolReceipt(handoff: string, agentId: string, toolUseId: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [POSTTOOL], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: SKILL, args: handoff },
      tool_response: { status: 'forked', agentId, background: true },
      session_id: SESSION,
      tool_use_id: toolUseId
    }),
    encoding: 'utf8',
    timeout: 20000,
    env: {
      ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true',
      TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec')
    }
  });
}

function runUserprompt(prompt: string, sessionId: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [USERPROMPT], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({ prompt, session_id: sessionId }),
    encoding: 'utf8',
    timeout: 20000,
    env: {
      ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true',
      TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec')
    }
  });
}

function stopPayload(seeded: SeededRun, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    session_id: SESSION,
    agent_id: WORKER,
    last_assistant_message: 'WORKER-DONE report',
    agent_transcript_path: seeded.workerTranscriptPath,
    ...extra
  };
}

console.log('Crashed Child Stop Tests');
console.log('==================================================\n');

test('c1-receipt-first: a bound handed-back worker completes at its live stop when the absent child proves ended', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c1-live', { children: [{ kind: 'ended' }] });
    const outcome = await runSubagentStop(stopPayload(seeded));
    expect(outcome, 'stop outcome').toBe('completed');
    const dispatch = getDispatches()[seeded.dispatch.window_key];
    expect(dispatch?.completed_at, 'dispatch completed at the live stop').not.toBeUndefined();
    const proofs = readEvidenceRecords()
      .flatMap((r) => (Array.isArray(r.recovered_children) ? r.recovered_children : []));
    expect(proofs.length, 'one recovered-child proof on the completion record').toBe(1);
    expect(proofs[0].agent_id).toBe(CHILD);
    expect(proofs[0].terminal, 'the ended shape records a failed child').toBe('failed-terminal');
    expect(proofs[0].transcript_path).toBe(seeded.childTranscriptPath);
  });
}, { timeout: 60000 });

test('c1-stop-first: a held suspended stop drains through the receipt and completes with the child proof', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c1-held', { bound: false, children: [{ kind: 'ended' }] });
    const outcome = await runSubagentStop(stopPayload(seeded));
    expect(outcome, 'stop held for the missing receipt').toBe('held');
    expect(getDispatches()[seeded.dispatch.window_key]?.completed_at, 'nothing completes before the receipt').toBeUndefined();

    const receipt = runPosttoolReceipt(seeded.dispatch.handoff_path, WORKER, seeded.dispatch.tool_use_id);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr + ' ' + receipt.stdout).toBe(0);
    const dispatch = getDispatches()[seeded.dispatch.window_key];
    expect(dispatch?.agent_id, 'receipt bound the worker').toBe(WORKER);
    expect(dispatch?.completed_at, 'drain completes the dispatch').not.toBeUndefined();
    const proofs = readEvidenceRecords()
      .flatMap((r) => (Array.isArray(r.recovered_children) ? r.recovered_children : []));
    expect(proofs.length, 'one recovered-child proof carried to completion').toBe(1);
    expect(proofs[0].agent_id).toBe(CHILD);
    expect(proofs[0].terminal, 'the ended shape records a failed child').toBe('failed-terminal');
  });
}, { timeout: 60000 });

test('c2-notice: a child the transcript cannot prove ended stays suspended and queues one notice', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c2-live', { children: [{ kind: 'no-end-turn' }] });
    const outcome = await runSubagentStop(stopPayload(seeded));
    expect(outcome, 'stop outcome').toBe('suspended');
    const dispatch = getDispatches()[seeded.dispatch.window_key];
    expect(dispatch?.completed_at, 'dispatch stays open').toBeUndefined();
    expect(dispatch?.notice_pending, 'one notice queued for the orchestrator').toBe(true);
    const line = String(dispatch?.notice_line ?? '');
    expect(line, 'notice names the child').toContain(CHILD);
    expect(line.toLowerCase(), 'notice names the condition').toContain('does not end on a successful handback');
    expect(line, 'notice names the replay command').toContain('recheck-completion.ts --step');
    expect(line, 'replay names this attempt').toContain(SESSION);
  });
}, { timeout: 60000 });

test('c2-dedup: a repeated stop adds no second notice and a later stop still completes', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c2-dedup', { children: [{ kind: 'no-end-turn' }] });
    const first = await runSubagentStop(stopPayload(seeded));
    expect(first, 'first stop suspends').toBe('suspended');
    const suspendedLine = String(getDispatches()[seeded.dispatch.window_key]?.notice_line ?? '');
    expect(suspendedLine, 'first notice queued').not.toBe('');

    const drained = takeCompletionNotices(SESSION);
    expect(drained.some((line) => line === suspendedLine), 'first drain emits the notice once').toBe(true);
    expect(getDispatches()[seeded.dispatch.window_key]?.notice_pending ?? false, 'drained flag cleared').toBe(false);

    const second = await runSubagentStop(stopPayload(seeded));
    expect(second, 'second stop still suspends').toBe('suspended');
    expect(getDispatches()[seeded.dispatch.window_key]?.notice_pending ?? false, 'unchanged conditions add no second notice').toBe(false);

    // The child's transcript now ends on its handback: the next stop completes.
    writeFile(seeded.childTranscriptPath, childTranscriptLines(CHILD, 'ok').join('\n') + '\n');
    const third = await runSubagentStop(stopPayload(seeded));
    expect(third, 'later stop completes').toBe('completed');
    const dispatch = getDispatches()[seeded.dispatch.window_key];
    expect(dispatch?.completed_at, 'completion published').not.toBeUndefined();
    const proofs = readEvidenceRecords()
      .flatMap((r) => (Array.isArray(r.recovered_children) ? r.recovered_children : []));
    expect(proofs.length, 'completion carries the child proof').toBe(1);
  });
}, { timeout: 60000 });

test('c2-notification: a task-notification prompt shows the queued notice before reporting the batch', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c2-notif', { children: [{ kind: 'no-end-turn' }] });
    const outcome = await runSubagentStop(stopPayload(seeded));
    expect(outcome, 'stop suspends').toBe('suspended');
    const suspendedLine = String(getDispatches()[seeded.dispatch.window_key]?.notice_line ?? '');
    expect(suspendedLine, 'notice queued').not.toBe('');

    // A notification naming a different log path cannot reach the suspended
    // notice through log matching; only the session drain delivers it.
    const batch = runUserprompt(
      '<task-notification>\ntask_id: batch-ccs\nLog: /.spec/testing/logs/other/2026-01-01-other.md\n</task-notification>',
      SESSION
    );
    expect(batch.status, 'notification exit: ' + batch.stderr).toBe(0);
    expect(String(batch.stdout), 'notification surfaces the suspended notice').toContain(suspendedLine);
    expect(String(batch.stdout).includes('Batch'), 'batch line still reports').toBe(true);

    const again = runUserprompt('<task-notification>\ntask_id: batch-ccs2\ncompleted with no log output\n</task-notification>', SESSION);
    expect(again.status, 'second notification exit: ' + again.stderr).toBe(0);
    expect(String(again.stdout).includes(suspendedLine), 'notice is not emitted twice').toBe(false);
  });
}, { timeout: 60000 });

test('c2-receipt-order: the receipt drain queues the same one notice', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c2-held', { bound: false, children: [{ kind: 'no-end-turn' }] });
    const outcome = await runSubagentStop(stopPayload(seeded));
    expect(outcome, 'stop held').toBe('held');

    const receipt = runPosttoolReceipt(seeded.dispatch.handoff_path, WORKER, seeded.dispatch.tool_use_id);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr + ' ' + receipt.stdout).toBe(0);
    const dispatch = getDispatches()[seeded.dispatch.window_key];
    expect(dispatch?.completed_at, 'still suspended, nothing completed').toBeUndefined();
    expect(dispatch?.notice_pending, 'receipt order queues the notice').toBe(true);
    const line = String(dispatch?.notice_line ?? '');
    expect(line, 'notice names the child').toContain(CHILD);
    expect(line, 'notice names the replay command').toContain('recheck-completion.ts --step');
  });
}, { timeout: 60000 });

test('c3-protections: own obligations and live-work signals suspend without child recovery', async () => {
  const shellId = 'bshell-live1';
  const cases: Array<{
    label: string;
    opts: Parameters<typeof seedScenario>[1];
    stop?: Record<string, unknown>;
    shellNotice?: string;
  }> = [
    { label: 'missing handback', opts: { withHandback: false } },
    {
      label: 'running shell',
      opts: { launchedShells: [shellId] },
      stop: { background_tasks: [{ id: shellId, type: 'shell', status: 'running' }] },
      shellNotice: shellId
    },
    {
      label: 'child listed in the stop snapshot',
      opts: {},
      stop: { background_tasks: [{ id: CHILD, type: 'agent', status: 'running' }] }
    },
    { label: 'child holds an unresolved Agent launch', opts: { children: [{ kind: 'ended-launch-agent' }] } }
  ];
  for (const c of cases) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('c3-' + c.label.replaceAll(' ', '-'), c.opts);
      const outcome = await runSubagentStop(stopPayload(seeded, c.stop));
      expect(outcome, c.label + ': suspends').toBe('suspended');
      const dispatch = getDispatches()[seeded.dispatch.window_key];
      expect(dispatch?.completed_at, c.label + ': nothing completes').toBeUndefined();
      expect(dispatch?.notice_pending ?? false, c.label + ': notice pending').toBe(c.shellNotice !== undefined);
      if (c.shellNotice !== undefined) {
        expect(dispatch?.notice_line, c.label + ': notice names the shell').toContain(c.shellNotice);
        expect(dispatch?.notice_line, c.label + ': no child notice').not.toContain(CHILD);
      }
      expect(readEvidenceRecords().every((r) => r.recovered_children === undefined),
        c.label + ': no recovered proof written').toBe(true);
    });
  }
}, { timeout: 120000 });

test('c4-voided-proof: a child launched after the worker stop voids the held proof', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c4', { bound: false, children: [{ kind: 'ended' }] });
    const outcome = await runSubagentStop(stopPayload(seeded));
    expect(outcome, 'stop held').toBe('held');

    // A new child launch lands between the worker stop and the receipt: the
    // earlier proof cannot stand for it. The drain's re-judge must see the
    // post-stop launch — not just decline to complete: a drain that never
    // re-judged also stays uncompleted, so the suspended record's own
    // conditions carry the proof the re-judge ran.
    recordAgentLaunch(SESSION, WORKER, CHILD2, Date.now());
    const receipt = runPosttoolReceipt(seeded.dispatch.handoff_path, WORKER, seeded.dispatch.tool_use_id);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr + ' ' + receipt.stdout).toBe(0);
    const dispatch = getDispatches()[seeded.dispatch.window_key];
    expect(dispatch?.completed_at, 'dispatch stays suspended').toBeUndefined();
    expect(dispatch?.notice_pending ?? false, 'post-stop launch emits no notice').toBe(false);
    expect(readEvidenceRecords().every((r) => r.recovered_children === undefined),
      'no recovered proof reaches a completion record').toBe(true);
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<{ kind: string; id?: string }>;
    expect(conditions.some((c) => c.kind === 'child-not-terminal' && c.id === CHILD2),
      'the suspended record names the post-stop launch the old proof could not see').toBe(true);
  });
}, { timeout: 60000 });

test('c5-single-proof: the absent-child proof is defined exactly once, in shared infrastructure', () => {
  const hooksRoot = path.join(SOURCE_ROOT, '.claude', 'hooks');
  const sources: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'tests' || entry.name === 'node_modules') continue;
        walk(full);
      } else if (entry.name.endsWith('.ts')) {
        sources.push(full);
      }
    }
  };
  walk(hooksRoot);
  const defs = sources.filter((file) =>
    /function proveAbsentChildTerminal/.test(fs.readFileSync(file, 'utf8')));
  expect(defs.map((file) => path.relative(hooksRoot, file)).sort(),
    'exactly one definition, in infrastructure').toEqual([path.join('infrastructure', 'absent-child-proof.ts')]);
  const recheck = fs.readFileSync(path.join(hooksRoot, 'scripts', 'recheck-completion.ts'), 'utf8');
  expect(recheck.includes('proveAbsentChildTerminal'), 'recheck calls the shared proof').toBe(true);
});

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
