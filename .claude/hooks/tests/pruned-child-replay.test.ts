import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { forkPromptEntry } from './harness/paged-prompt';

/**
 * pruned-child-replay Test
 *
 * Criterion proofs for recheck-completion's pruned-child recovery
 * (Tamdoma/tamdoma-framework#378): a dispatch attempt whose worker's latest
 * recorded stop is `suspended` because its launched children's lifecycle
 * entries were pruned under the pre-#361 TTL is re-judged, and each absent
 * child proves terminal from its own transcript. The seeded pre-prune shape
 * is written directly into the state file: the worker ledger entry lists
 * the child in launched_agents while agent_lifecycle holds no entry for it.
 * The leaf's own transcripts are labelled synthetic; the worker transcript
 * reuses the forkPromptEntry fingerprint so context delivery stands.
 *
 * Test numbering is this file's own criterion numbering. The
 * pruned-child-sibling-path leaf (#394) adds: the worker transcript lives
 * at <root>/<session>/subagents/agent-<worker>.jsonl as Claude Code writes
 * it, each child's transcript sits beside it (its sibling), a transcript
 * placed only at the old doubled path is refused as missing, and an absent
 * sibling refusal names the sibling path.
 *
 * The ended-child-terminal leaf (#466) adds: a launched child the ledger
 * cannot prove terminal — a retained entry with no terminal stop or none at
 * all — is judged from its own transcript, and a final attributed assistant
 * entry with no tool_use, stamped before the worker stop, carrying a
 * non-null stop_reason outside end_turn/tool_use/pause_turn recovers as
 * failed-terminal (it owes no handback). A recorded start after the offered
 * ending keeps the child blocking. New cases are labelled `ended-cN` and
 * reuse the file's seeded scenario harness.
 *
 * The transcript-hook-trailers leaf (#513) adds: trailing attributed
 * attachment entries whose attachment.type begins with `hook_` (the
 * hook_cancelled / hook_non_blocking_error entries a lost SubagentStop
 * leaves after the handback) do not decide the terminal entry — the walk
 * skips them and the last real entry still judges. An assistant tool_use or
 * a plain user entry after the handback still refuses. Cases are labelled
 * `trailer-cN`.
 *
 * The ended-child-shell-evidence leaf (#567) adds: a harness-ended
 * child's open background Bash launch counts terminal for absent-child
 * recovery only when the worker stop's recorded `background_tasks`
 * snapshot is present and lists no task with the launch's recorded host
 * task id. A snapshot listing the id under any status or type, an absent
 * snapshot, an unrecorded task id and Agent launches all keep refusing.
 * New variants are labelled `ended-launch-*` and cases `shell-cN`.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'pruned-child-replay-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const EVIDENCE_PATH = path.join(STATE_DIR, 'effort-evidence.jsonl');
const RECHECK = path.join(SOURCE_ROOT, '.claude', 'hooks', 'scripts', 'recheck-completion.ts');

const SKILL = 'test-pcr-worker';
const SESSION = 'sess-pruned-child-replay';
const WORKER = 'aWorkerPruned01';
const CHILD = 'aChildPruned01';
const CHILD2 = 'aChildPruned02';
const STOP_AT = Date.parse('2027-01-15T00:00:00.000Z');
const CHILD_OK_TS = '2026-10-20T10:00:00.000Z';
const CHILD_LATE_TS = new Date(STOP_AT + 60_000).toISOString();
const CHILD_EQ_TS = new Date(STOP_AT).toISOString();
const CHILD_MISSING = '__absent_child_transcript__';

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', SKILL, 'SKILL.md'),
  '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill for pruned child replay"\nmodel: claude-haiku-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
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
  lifecycleKey,
  stampDispatchForked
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

interface SeededRun {
  dispatch: import('../infrastructure/hook-state-core').SkillDispatch;
  workerTranscriptPath: string;
  childTranscriptPath: string;
}

function clearStateArtifacts(): void {
  const leaseFilePath = path.join(STATE_DIR, 'session-lease.json');
  for (const filePath of [
    STATE_PATH, STATE_PATH + '.bak', STATE_PATH + '.tmp', STATE_PATH + '.lock',
    EVIDENCE_PATH, leaseFilePath, leaseFilePath + '.lock',
    // Every scenario shares SESSION/WORKER/CHILD ids, so the flat subagents
    // layout lands them on one path set; drop it or a prior scenario's
    // transcript answers for a later one.
    path.join(TEMP_ROOT, SESSION)
  ]) {
    fs.rmSync(filePath, { recursive: true, force: true });
  }
  fs.mkdirSync(STATE_DIR, { recursive: true });
  invalidateCache();
  invalidateSkillRegistryCache();
  resetWorkspaceCache();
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
    handoff: '/.spec/orchestrator/handoffs/pcr-' + label + '.json',
    log: '/.spec/testing/logs/' + SKILL + '/pcr-' + label + '.md'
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

// The bound dispatch record through the real bind path: admission plus the
// forked-receipt bind, matching the shape the live hooks write.
async function seedBoundDispatch(handoffPath: string, sessionId: string, toolUseId: string): Promise<void> {
  const parsed = parseHandoffFile(handoffPath);
  if (parsed === null) throw new Error('unparseable handoff ' + handoffPath);
  const admission = await withLeaseAdmission(sessionId, leaseNow(), async () => {
    openDeclaredOutputAuthority(handoffPath, parsed.handoff, { sessionId, toolUseId, skillName: SKILL });
    return { decision: 'allow' } as const;
  });
  if (admission.status !== 'owner') throw new Error('lease refused: ' + admission.reason);
  const windowKey = normalizeRepoRelative(handoffPath);
  const receipt = withLeaseOwner(sessionId, leaseNow(), null, () => bindDispatchAgent(windowKey, {
    agent_id: WORKER,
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

// The pre-#361 state: the worker's ledger entry lists the child it launched
// and its latest stop is a judged suspension, while the child's own entry
// was pruned away. Worker stop `at` is pinned so child transcript stamps
// compare deterministically.
function seedSuspendedWorker(opts: {
  launched: string[];
  withHandback?: boolean;
  extraWorkerEvents?: Array<Record<string, unknown>>;
  suspendedFields?: Record<string, unknown>;
  launchedShells?: string[];
}): void {
  mutateHookStateStrict((state) => {
    state.agent_lifecycle = state.agent_lifecycle || {};
    const workerEvents: Array<Record<string, unknown>> = [
      { kind: 'start', at: STOP_AT - 2000 },
      ...(opts.extraWorkerEvents ?? []),
      {
        kind: 'stop', at: STOP_AT, outcome: 'suspended',
        offer: { state: 'offered', detail: 'SubagentHandback was offered to the worker' },
        message: 'waiting on ' + opts.launched.join(',')
      }
    ];
    state.agent_lifecycle[lifecycleKey(SESSION, WORKER)] = {
      session_id: SESSION,
      agent_id: WORKER,
      launched_agents: opts.launched,
      launched_shells: opts.launchedShells ?? [],
      handback: opts.withHandback === false
        ? undefined
        : { tool_use_id: 'tu-worker-hb', message: 'WORKER-DONE report', at: STOP_AT - 1 },
      events: workerEvents,
      updated_at: Date.now()
    } as never;
  });
}

// A labelled synthetic worker transcript: fingerprinted fork prompt plus a
// successful SubagentHandback ending (model/effort match the skill pin).
function writeWorkerTranscript(filePath: string): void {
  const toolUseId = 'toolu_pcr_worker_hb';
  writeFile(filePath, [
    JSON.stringify(forkPromptEntry(WORKER, SESSION)),
    JSON.stringify({
      type: 'assistant', agentId: WORKER, sessionId: SESSION, version: '2.1.302', effort: 'medium',
      timestamp: '2027-01-14T23:59:58.000Z',
      message: {
        role: 'assistant', model: 'claude-haiku-5-5', stop_reason: null,
        content: [{ type: 'tool_use', id: toolUseId, name: 'SubagentHandback', input: { message: 'WORKER-DONE report' } }]
      }
    }),
    JSON.stringify({
      type: 'user', agentId: WORKER, sessionId: SESSION, version: '2.1.302',
      timestamp: '2027-01-14T23:59:59.000Z',
      toolUseResult: { success: true, message: 'Report delivered to your caller.' },
      toolEndsTurn: true,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: [{ type: 'text', text: '{"success":true}' }] }] }
    })
  ].join('\n') + '\n');
}

// The child's transcript is the sibling of the worker's: Claude Code keeps
// every subagent transcript of a session flat under <session>/subagents/.
function childTranscriptPath(workerTranscriptPath: string, childId: string): string {
  return path.join(path.dirname(workerTranscriptPath), 'agent-' + childId + '.jsonl');
}

// The doubled layout the #378 version derived from the worker transcript:
// <dirname(workerTx)>/<session>/subagents/agent-<child>.jsonl. Nothing must
// read this path; the fixture writes it only to prove refusal.
function doubledChildTranscriptPath(workerTranscriptPath: string, childId: string): string {
  return path.join(path.dirname(workerTranscriptPath), SESSION, 'subagents', 'agent-' + childId + '.jsonl');
}

interface ChildVariant {
  kind: 'ok' | 'missing' | 'doubled-only' | 'unparseable' | 'unparseable-ts' | 'at-stop' | 'late-stop'
    | 'entry-after' | 'launch-agent' | 'launch-bash' | 'no-handback' | 'offer-unknown'
    | 'final-reply' | 'early-handback' | 'last-tool-use' | 'pending-result' | 'no-end-turn'
    | 'offered-no-handback' | 'launch-bash-final' | 'bash-notice-noncomplete'
    | 'ended' | 'ended-tool-use' | 'ended-pause' | 'ended-tool-mix' | 'ended-late'
    | 'ended-launch-bash' | 'ended-launch-bash-noid' | 'ended-launch-agent'
    | 'ok-hook-trailers' | 'last-tool-use-hook-trailers'
    | 'user-after-hook-trailers' | 'delta-after-hook-trailers';
  childId?: string;
  // A retained child keeps its ledger entry: one start stamped before its
  // transcript opens plus caller-supplied later events, and never a
  // terminal stop. Absent children keep no entry at all.
  retained?: boolean;
  extraEvents?: Array<{ kind: 'start' | 'stop'; at: number; outcome?: 'terminal' | 'suspended' }>;
}

// The recovered child's own transcript. `ok`, `final-reply` and
// `early-handback` are the pass shapes: the final attributed entry is the
// stamped successful handback result or an `end_turn` assistant reply with
// text, with untimed api-request-blob metadata mid-file like the committed
// probes. `final-reply` carries no offer signal (resolves not-offered);
// `early-handback` keeps the offer and its success result mid-transcript.
function childTranscriptLines(childId: string, variant: ChildVariant['kind']): string[] {
  // The #513 trailer shapes: a base variant plus trailing attributed
  // attachment entries whose attachment.type begins with `hook_` — the
  // hook_cancelled and hook_non_blocking_error entries the transcript
  // carries when its SubagentStop record was lost. `user-after-` and
  // `delta-after-` place one non-hook entry (a plain user message, a
  // non-hook_ attachment) between the handback and the trailers: that
  // entry still decides and refuses.
  if (variant === 'ok-hook-trailers' || variant === 'last-tool-use-hook-trailers'
    || variant === 'user-after-hook-trailers' || variant === 'delta-after-hook-trailers') {
    const base = variant === 'last-tool-use-hook-trailers' ? 'last-tool-use' : 'ok';
    const lines = childTranscriptLines(childId, base);
    if (variant === 'user-after-hook-trailers') {
      lines.push(JSON.stringify({
        type: 'user', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T10:00:01.000Z',
        message: { role: 'user', content: 'keep going' }
      }));
    }
    if (variant === 'delta-after-hook-trailers') {
      lines.push(JSON.stringify({
        type: 'attachment', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T10:00:01.000Z',
        attachment: { type: 'deferred_tools_delta', addedNames: ['Bash'], removedNames: [] }
      }));
    }
    lines.push(JSON.stringify({
      type: 'attachment', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T10:00:02.000Z',
      attachment: { type: 'hook_cancelled', hookName: 'SubagentStop', hookEvent: 'SubagentStop', content: 'cancelled' }
    }));
    lines.push(JSON.stringify({
      type: 'attachment', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T10:00:03.000Z',
      attachment: { type: 'hook_non_blocking_error', hookName: 'SubagentStop', hookEvent: 'SubagentStop', content: 'hook state lock timed out' }
    }));
    return lines;
  }
  const HB = 'toolu_pcr_child_hb';
  const ts = variant === 'at-stop' ? CHILD_EQ_TS
    : variant === 'late-stop' ? CHILD_LATE_TS
    : variant === 'unparseable-ts' ? 'not-a-date'
    : CHILD_OK_TS;
  const offered = variant !== 'final-reply' && variant !== 'last-tool-use';
  const base: Array<Record<string, unknown>> = [
    { type: 'user', isSidechain: true, agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:00.000Z', message: { role: 'user', content: 'Do the work.' } },
    ...(offered ? [{ type: 'attachment', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:01.000Z', attachment: { type: 'deferred_tools_delta', addedNames: ['SubagentHandback'], removedNames: [] } }] : []),
    { type: 'api-request-blob', agentId: childId, sessionId: SESSION, requestId: 'req_1' },
    { type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: '2026-10-20T09:59:30.000Z', message: { role: 'assistant', model: 'claude-haiku-5-5', content: [{ type: 'text', text: 'working' }] } }
  ];
  const lines = base.map((e) => JSON.stringify(e));
  if (variant === 'unparseable') {
    lines.splice(2, 0, 'not json {');
  }
  if (variant === 'launch-agent' || variant === 'ended-launch-agent') {
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:40.000Z',
      message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_launch_agent', name: 'Agent', input: { run_in_background: true, prompt: 'side work' } }] }
    }));
  }
  if (variant === 'launch-bash' || variant === 'launch-bash-final' || variant === 'bash-notice-noncomplete'
    || variant === 'ended-launch-bash' || variant === 'ended-launch-bash-noid') {
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:40.000Z',
      message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_launch_bash', name: 'Bash', input: { run_in_background: true, command: 'sleep 60' } }] }
    }));
  }
  if (variant === 'ended-launch-bash' || variant === 'ended-launch-bash-noid') {
    // The launch's tool result: `ended-launch-bash` records the host task
    // id the host prints; `-noid` records a result without the marker, so
    // the launch carries no host task id.
    lines.push(JSON.stringify({
      type: 'user', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:41.000Z',
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_launch_bash',
        content: variant === 'ended-launch-bash' ? 'Command running in background with ID: btask1' : 'Command running in background' }] }
    }));
  }
  if (variant === 'bash-notice-noncomplete') {
    // A notice that reports the task still running never closes the launch.
    lines.push(JSON.stringify({
      type: 'user', isMeta: true, agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:45.000Z',
      origin: { kind: 'task-notification', producer: 'session-task' },
      message: { role: 'user', content: '<task-notification><tool-use-id>toolu_launch_bash</tool-use-id><task-id>btask1</task-id><status>running</status></task-notification>' }
    }));
  }
  if (variant === 'offer-unknown') {
    lines.push(JSON.stringify({
      type: 'user', isMeta: true, agentId: 'aForeignChild', sessionId: SESSION, timestamp: '2026-10-20T09:59:45.000Z',
      message: { role: 'user', content: '<system-reminder>\nYour final report is delivered through SubagentHandback: when your work is complete, call SubagentHandback({message: <your full report>}).</system-reminder>' }
    }));
  }
  if (variant === 'no-handback') {
    // Own call refused by the harness: the offer withdraws and nothing
    // succeeds — the transcript ends without a successful handback.
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:50.000Z',
      message: { role: 'assistant', content: [{ type: 'tool_use', id: HB, name: 'SubagentHandback', input: { message: 'child report' } }] }
    }));
    lines.push(JSON.stringify({
      type: 'user', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T09:59:51.000Z',
      toolUseResult: { success: false, message: 'SubagentHandback is not available in this run' },
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: HB, content: [{ type: 'text', text: '{"success":false}' }] }] }
    }));
    return lines;
  }
  if (variant === 'final-reply') {
    // Never offered: the child ends on a plain end_turn reply.
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', effort: 'medium', timestamp: ts,
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'CHILD-DONE reply' }] }
    }));
    return lines;
  }
  if (variant === 'early-handback') {
    // Offered, handed back mid-run, kept working and ended on a final reply.
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', effort: 'medium', timestamp: '2026-10-20T09:59:50.000Z',
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: null, content: [{ type: 'tool_use', id: HB, name: 'SubagentHandback', input: { message: 'CHILD-EARLY report' } }] }
    }));
    lines.push(JSON.stringify({
      type: 'user', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: '2026-10-20T09:59:51.000Z',
      toolUseResult: { success: true, message: 'Report delivered to your caller.' }, toolEndsTurn: true,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: HB, content: [{ type: 'text', text: '{"success":true}' }] }] }
    }));
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', effort: 'medium', timestamp: ts,
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'kept working after the handback, now CHILD-DONE' }] }
    }));
    return lines;
  }
  if (variant === 'last-tool-use') {
    // A not-offered child's final reply that also carries a tool_use
    // block: every other terminal condition holds, so only the
    // no-tool_use guard refuses it.
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: ts,
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'CHILD-DONE reply' }, { type: 'tool_use', id: 'toolu_pending_bash', name: 'Bash', input: { command: 'echo still working' } }] }
    }));
    return lines;
  }
  if (variant === 'pending-result') {
    lines.push(JSON.stringify({
      type: 'user', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: ts,
      toolUseResult: { success: false, message: 'command failed' },
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_pending_bash', content: [{ type: 'text', text: 'exit 1' }] }] }
    }));
    return lines;
  }
  if (variant === 'ended' || variant === 'ended-tool-use' || variant === 'ended-pause'
    || variant === 'ended-tool-mix' || variant === 'ended-late'
    || variant === 'ended-launch-bash' || variant === 'ended-launch-bash-noid' || variant === 'ended-launch-agent') {
    // A harness-ended child: the last attributed assistant entry carries a
    // non-null stop_reason and (for ended-tool-mix / ended-tool-use) a
    // trailing tool_use block. `ended` is the #466 report's shape —
    // stop_sequence plus the thrash text; the ended rule places no
    // requirement on the text.
    const endedTs = variant === 'ended-late' ? CHILD_LATE_TS : CHILD_OK_TS;
    const stopReason = variant === 'ended-tool-use' ? 'tool_use'
      : variant === 'ended-pause' ? 'pause_turn'
      : 'stop_sequence';
    const content = variant === 'ended-tool-mix'
      ? [
        { type: 'text', text: 'Autocompact is thrashing; ending now.' },
        { type: 'tool_use', id: 'toolu_ended_bash', name: 'Bash', input: { command: 'tail -1' } }
      ]
      : [{ type: 'text', text: 'Autocompact is thrashing; ending now.' }];
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: endedTs,
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: stopReason, content }
    }));
    return lines;
  }
  if (variant === 'no-end-turn' || variant === 'offered-no-handback') {
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: ts,
      message: variant === 'no-end-turn'
        ? { role: 'assistant', model: 'claude-haiku-5-5', content: [{ type: 'text', text: 'CHILD-DONE reply without a stop reason' }] }
        : { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'CHILD-DONE reply' }] }
    }));
    return lines;
  }
  if (variant === 'launch-bash-final' || variant === 'bash-notice-noncomplete') {
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: ts,
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'CHILD-DONE reply' }] }
    }));
    return lines;
  }
  lines.push(JSON.stringify({
    type: 'assistant', agentId: childId, sessionId: SESSION, version: '2.1.302', effort: 'medium', timestamp: '2026-10-20T09:59:55.000Z',
    message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: null, content: [{ type: 'tool_use', id: HB, name: 'SubagentHandback', input: { message: 'CHILD-DONE report' } }] }
  }));
  lines.push(JSON.stringify({
    type: 'user', agentId: childId, sessionId: SESSION, version: '2.1.302', timestamp: ts,
    toolUseResult: { success: true, message: 'Report delivered to your caller.' }, toolEndsTurn: true,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: HB, content: [{ type: 'text', text: '{"success":true}' }] }] }
  }));
  if (variant === 'entry-after') {
    // An offered child that handed back then ended on a final end_turn
    // reply: the reply is the accepted terminal entry.
    lines.push(JSON.stringify({
      type: 'assistant', agentId: childId, sessionId: SESSION, timestamp: '2026-10-20T10:00:01.000Z',
      message: { role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text: 'trailing text after the handback' }] }
    }));
  }
  return lines;
}

// The one seeded scenario, per replay route: the bound forked dispatch plus
// the worker's suspended stop, one or two pruned children, and the worker
// transcript the child paths derive from. Route flags shape only the
// dispatch record fields the kind selector reads.
async function seedScenario(label: string, route: 'suspended' | 'deferred' | 'fork', opts: {
  children?: ChildVariant[];
  extraWorkerEvents?: Array<Record<string, unknown>>;
  suspendedFields?: Record<string, unknown>;
  launchedShells?: string[];
  withHandback?: boolean;
  claim?: boolean;
} = {}): Promise<SeededRun> {
  const { handoff, log } = pathsFor(label + '-' + Math.random().toString(36).slice(2, 8));
  const toolUseId = 'tu-' + label;
  writeHandoff(handoff, log, 'pcr-' + label);
  writeSuccessLog(log);
  await seedBoundDispatch(handoff, SESSION, toolUseId);

  // The real Claude Code layout: <root>/<session>/subagents/agent-<worker>.jsonl
  // with every child transcript beside it.
  const workerTx = path.join(TEMP_ROOT, SESSION, 'subagents', 'agent-' + WORKER + '.jsonl');
  writeWorkerTranscript(workerTx);
  const children = opts.children ?? [{ kind: 'ok' }];
  const launched = children.map((c) => c.childId ?? CHILD);
  for (const child of children) {
    const id = child.childId ?? CHILD;
    if (child.kind === 'missing') continue;
    if (child.kind === 'doubled-only') {
      writeFile(doubledChildTranscriptPath(workerTx, id), childTranscriptLines(id, 'ok').join('\n') + '\n');
      continue;
    }
    writeFile(childTranscriptPath(workerTx, id), childTranscriptLines(id, child.kind).join('\n') + '\n');
  }
  seedSuspendedWorker({
    launched,
    withHandback: opts.withHandback,
    extraWorkerEvents: opts.extraWorkerEvents,
    launchedShells: opts.launchedShells
  });

  // A retained child keeps its ledger entry: its start is stamped before
  // the transcript opens so the transcript's own order governs, and no
  // terminal stop is ever recorded. Caller events append after it.
  for (const child of children) {
    if (child.retained !== true) continue;
    const id = child.childId ?? CHILD;
    mutateHookStateStrict((state) => {
      state.agent_lifecycle![lifecycleKey(SESSION, id)] = {
        session_id: SESSION,
        agent_id: id,
        launched_agents: [],
        launched_shells: [],
        events: [
          { kind: 'start', at: Date.parse('2026-10-20T09:58:00.000Z') },
          ...(child.extraEvents ?? [])
        ],
        updated_at: Date.now()
      } as never;
    });
  }

  const windowKey = normalizeRepoRelative(handoff);
  const now = Date.now();
  mutateHookStateStrict((state) => {
    const dispatch = state.skill_dispatches![windowKey];
    dispatch.log_path = log;
    if (opts.claim === true || route === 'deferred' || route === 'fork') {
      dispatch.claimed_at = now - 10 * 60 * 1000;
    }
    dispatch.suspended_stop = {
      at: STOP_AT,
      agent_transcript_path: workerTx,
      last_assistant_message: 'waiting on ' + launched.join(','),
      conditions: launched.map((id) => ({ kind: 'child-not-terminal' as const, id, detail: 'background child ' + id + ' not yet terminal' })),
      ...(opts.suspendedFields ?? {})
    };
    if (route === 'fork') {
      dispatch.completed_at = now - 60 * 60 * 1000;
    }
    if (route === 'deferred') {
      const dispatchId = dispatch.session_id + ':' + (dispatch.tool_use_id ?? dispatch.window_key);
      state.deferred_progressions = state.deferred_progressions || {};
      state.deferred_progressions[dispatchId] = {
        skillName: SKILL,
        logPath: log,
        handoff_path: handoff,
        opened_at: dispatch.opened_at
      };
    }
  });
  return {
    dispatch: getDispatches()[windowKey],
    workerTranscriptPath: workerTx,
    childTranscriptPath: childTranscriptPath(workerTx, children[0]?.childId ?? CHILD)
  };
}

function runRecheck(seeded: SeededRun): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [RECHECK, '--step', SKILL, '--session', SESSION,
    '--window', seeded.dispatch.window_key, '--opened_at', String(seeded.dispatch.opened_at)], {
    cwd: TEMP_ROOT, encoding: 'utf8', timeout: 20000,
    env: {
      ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true',
      TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec')
    }
  });
}

function lifecycle(): Record<string, import('../infrastructure/hook-state-core').AgentLifecycleEntry> {
  return (readState() as any).agent_lifecycle ?? {};
}

console.log('Pruned Child Replay Tests');
console.log('==================================================\n');

test('criterion 1: all three replay routes complete a suspended attempt whose pruned child proves terminal from its transcript', async () => {
  for (const route of ['suspended', 'deferred', 'fork'] as const) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('c1-' + route, route);
      const result = runRecheck(seeded);
      expect(result.status, route + ': ' + String(result.stdout) + ' ' + String(result.stderr)).toBe(0);
      expect(String(result.stdout), route + ': recheck completes').toContain('completed');
      const dispatch = getDispatches()[seeded.dispatch.window_key];
      expect(dispatch?.completed_at, route + ': dispatch completed').not.toBeUndefined();
      expect(dispatch?.completion_outcome, route + ': completion passed').toBe('passed');
    });
  }
}, { timeout: 120000 });

test('criterion 2: every child-proof failure leaves the attempt unresolved naming the child', async () => {
  const cases: Array<{ label: string; variant: ChildVariant['kind']; expect: string; namesSiblingPath?: boolean; opts?: Parameters<typeof seedScenario>[2] }> = [
    { label: 'missing transcript', variant: 'missing', expect: 'missing or unreadable', namesSiblingPath: true },
    { label: 'transcript only at the old doubled path', variant: 'doubled-only', expect: 'missing or unreadable', namesSiblingPath: true },
    { label: 'unparseable line', variant: 'unparseable', expect: 'unparseable' },
    { label: 'unknown offer', variant: 'offer-unknown', expect: 'unknown' },
    { label: 'unresolved Agent launch', variant: 'launch-agent', expect: 'launch' },
    { label: 'unresolved Bash launch', variant: 'launch-bash', expect: 'launch' },
    { label: 'no successful handback', variant: 'no-handback', expect: 'does not end on a successful handback, an end_turn reply or a harness-ended reply' },
    { label: 'last attributed entry is a tool_use', variant: 'last-tool-use', expect: 'does not end on a successful handback, an end_turn reply or a harness-ended reply' },
    { label: 'last attributed entry is a pending tool result', variant: 'pending-result', expect: 'does not end on a successful handback, an end_turn reply or a harness-ended reply' },
    { label: 'last assistant reply without end_turn', variant: 'no-end-turn', expect: 'does not end on a successful handback, an end_turn reply or a harness-ended reply' },
    { label: 'offered child never handed back', variant: 'offered-no-handback', expect: 'offered and has no successful handback' },
    { label: 'unresolved Bash launch before a final reply', variant: 'launch-bash-final', expect: 'open launches' },
    { label: 'Bash launch whose notice never completed', variant: 'bash-notice-noncomplete', expect: 'open launches' },
    { label: 'unparseable timestamp', variant: 'unparseable-ts', expect: 'timestamp' },
    { label: 'stamped at the worker stop', variant: 'at-stop', expect: 'at or after' },
    { label: 'stamped after the worker stop', variant: 'late-stop', expect: 'at or after' },
    // The suspended stop carries no worker transcript path, so the child's
    // sibling path cannot be derived even though the file exists.
    { label: 'no worker transcript on record', variant: 'ok', expect: 'cannot be derived', opts: { suspendedFields: { agent_transcript_path: undefined } } }
  ];
  for (const c of cases) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('c2-' + c.variant, 'suspended', { ...c.opts, children: [{ kind: c.variant }] });
      const result = runRecheck(seeded);
      const out = String(result.stdout);
      expect(result.status, c.label + ': ' + out + ' ' + String(result.stderr)).toBe(1);
      expect(out, c.label + ': unresolved').toContain('unresolved');
      expect(out, c.label + ': names the child').toContain(CHILD);
      expect(out.toLowerCase(), c.label + ': names the reason').toContain(c.expect.toLowerCase());
      if (c.namesSiblingPath === true) {
        expect(out, c.label + ': refusal names the sibling path').toContain(seeded.childTranscriptPath);
      }
      expect(getDispatches()[seeded.dispatch.window_key]?.completed_at, c.label + ': not completed').toBeUndefined();
      for (const record of readEvidenceRecords()) {
        expect(record.recovered_children, c.label + ': no recovered-child proof written').toBeUndefined();
      }
    });
  }
  // The deferred and fork routes refuse the same way through the shared re-judge.
  for (const route of ['deferred', 'fork'] as const) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('c2b-' + route, route, { children: [{ kind: 'no-handback' }] });
      const result = runRecheck(seeded);
      const out = String(result.stdout);
      expect(result.status, route + ': ' + out + ' ' + String(result.stderr)).toBe(1);
      expect(out, route + ': unresolved naming the child').toContain(CHILD);
      expect(out.toLowerCase(), route + ': names the reason').toContain('handback');
    });
  }
}, { timeout: 180000 });

test('criterion 6: a not-offered child ending on an end_turn reply recovers as final-reply', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c6', 'deferred', { children: [{ kind: 'final-reply' }] });
    const result = runRecheck(seeded);
    expect(result.status, String(result.stdout) + ' ' + String(result.stderr)).toBe(0);
    expect(String(result.stdout), 'recheck completes').toContain('completed');
    const dispatch = getDispatches()[seeded.dispatch.window_key];
    expect(dispatch?.completed_at, 'deferred progression closed').not.toBeUndefined();
    expect(dispatch?.completion_outcome, 'completion passed').toBe('passed');
    const records = readEvidenceRecords();
    const proofs = records.flatMap((r) => (Array.isArray(r.recovered_children) ? r.recovered_children : []));
    expect(proofs.length, 'one recovered-child proof').toBe(1);
    expect(proofs[0].agent_id).toBe(CHILD);
    expect(proofs[0].terminal, 'the reply shape is recorded').toBe('final-reply');
    expect(proofs[0].handback_timestamp, 'the accepted terminal entry stamp').toBe(CHILD_OK_TS);
  });
}, { timeout: 120000 });

test('criterion 7: offered children with an earlier successful handback recover on their end_turn reply', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c7', 'suspended', {
      children: [{ kind: 'early-handback', childId: CHILD }, { kind: 'entry-after', childId: CHILD2 }]
    });
    const result = runRecheck(seeded);
    expect(result.status, String(result.stdout) + ' ' + String(result.stderr)).toBe(0);
    expect(String(result.stdout), 'recheck completes').toContain('completed');
    const records = readEvidenceRecords();
    const proofs = records.flatMap((r) => (Array.isArray(r.recovered_children) ? r.recovered_children : []));
    expect(proofs.map((p) => p.agent_id).sort(), 'both children recovered').toEqual([CHILD, CHILD2].sort());
    for (const proof of proofs) {
      expect(proof.terminal, proof.agent_id + ': the reply shape is recorded').toBe('final-reply');
    }
    expect(proofs.find((p) => p.agent_id === CHILD)?.handback_timestamp, 'the reply stamp, not the handback stamp').toBe(CHILD_OK_TS);
    expect(proofs.find((p) => p.agent_id === CHILD2)?.handback_timestamp, 'the reply stamp, not the handback stamp').toBe('2026-10-20T10:00:01.000Z');
  });
}, { timeout: 120000 });

test('ended-c1: a retained child whose transcript ends on a harness-ended reply completes as failed-terminal', async () => {
  for (const route of ['suspended', 'deferred', 'fork'] as const) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('ec1-' + route, route, {
        children: [{ kind: 'ended', retained: true }]
      });
      const result = runRecheck(seeded);
      const out = String(result.stdout);
      expect(result.status, route + ': ' + out + ' ' + String(result.stderr)).toBe(0);
      expect(out, route + ': recheck completes').toContain('completed');
      expect(out, route + ': the ledger block is gone').not.toContain('not yet terminal');
      const dispatch = getDispatches()[seeded.dispatch.window_key];
      expect(dispatch?.completion_outcome, route + ': completion passed').toBe('passed');
      const proofs = readEvidenceRecords()
        .flatMap((r) => (Array.isArray(r.recovered_children) ? r.recovered_children : []));
      expect(proofs.length, route + ': one recovered-child proof').toBe(1);
      expect(proofs[0].agent_id).toBe(CHILD);
      expect(proofs[0].terminal, route + ': the ended shape records a failed child').toBe('failed-terminal');
      expect(proofs[0].handback_timestamp, route + ': the ended entry stamp').toBe(CHILD_OK_TS);
    });
  }
}, { timeout: 180000 });

test('ended-c2: an absent child with the same harness-ended transcript completes', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('ec2', 'suspended', { children: [{ kind: 'ended' }] });
    const result = runRecheck(seeded);
    const out = String(result.stdout);
    expect(result.status, out + ' ' + String(result.stderr)).toBe(0);
    expect(out, 'recheck completes').toContain('completed');
    const proofs = readEvidenceRecords()
      .flatMap((r) => (Array.isArray(r.recovered_children) ? r.recovered_children : []));
    expect(proofs.length, 'one recovered-child proof').toBe(1);
    expect(proofs[0].agent_id).toBe(CHILD);
    expect(proofs[0].terminal, 'the ended shape records a failed child').toBe('failed-terminal');
  });
}, { timeout: 120000 });

test('ended-c3: excluded endings and a late stamp still block, retained and absent', async () => {
  const refusalShape = 'does not end on a successful handback, an end_turn reply or a harness-ended reply';
  const cases: Array<{ label: string; variant: ChildVariant['kind']; expect: string; retained?: boolean }> = [
    { label: 'retained stop_reason tool_use', variant: 'ended-tool-use', expect: refusalShape, retained: true },
    { label: 'retained stop_reason pause_turn', variant: 'ended-pause', expect: refusalShape, retained: true },
    { label: 'retained reply without a stop_reason', variant: 'no-end-turn', expect: refusalShape, retained: true },
    { label: 'retained stop_sequence entry carrying tool_use', variant: 'ended-tool-mix', expect: refusalShape, retained: true },
    { label: 'retained ended reply stamped after the worker stop', variant: 'ended-late', expect: 'at or after', retained: true },
    { label: 'absent stop_reason tool_use', variant: 'ended-tool-use', expect: refusalShape },
    { label: 'absent stop_reason pause_turn', variant: 'ended-pause', expect: refusalShape },
    { label: 'absent reply without a stop_reason', variant: 'no-end-turn', expect: refusalShape },
    { label: 'absent stop_sequence entry carrying tool_use', variant: 'ended-tool-mix', expect: refusalShape },
    { label: 'absent ended reply stamped after the worker stop', variant: 'ended-late', expect: 'at or after' }
  ];
  // Manual collection keeps every row observed in one run: a retained row
  // that never reaches the judge cannot mask the absent rows behind it.
  const failures: string[] = [];
  for (const c of cases) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('ec3-' + c.variant + '-' + (c.retained === true ? 'retained' : 'absent'), 'suspended', {
        children: [{ kind: c.variant, retained: c.retained }]
      });
      const result = runRecheck(seeded);
      const out = String(result.stdout);
      const completed = getDispatches()[seeded.dispatch.window_key]?.completed_at !== undefined;
      const refused = result.status === 1 && out.includes('unresolved') && out.includes(CHILD)
        && out.toLowerCase().includes(c.expect.toLowerCase()) && !out.includes('not yet terminal') && !completed;
      if (!refused) {
        failures.push(c.label + ': status=' + result.status + ' completed=' + completed + ' out=' + out.trim());
      }
    });
  }
  expect(failures, 'every excluded ending or stale stamp blocks').toEqual([]);
}, { timeout: 240000 });

test('ended-c5: a recorded start after the offered transcript ending keeps the child blocking', async () => {
  const resumedAt = Date.parse(CHILD_OK_TS) + 1000;
  for (const kind of ['ended', 'ok'] as const) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('ec5-' + kind, 'suspended', {
        children: [{ kind, retained: true, extraEvents: [{ kind: 'start', at: resumedAt }] }]
      });
      const result = runRecheck(seeded);
      const out = String(result.stdout);
      expect(result.status, kind + ': ' + out + ' ' + String(result.stderr)).toBe(1);
      expect(out, kind + ': unresolved').toContain('unresolved');
      expect(out, kind + ': names the child').toContain(CHILD);
      expect(out, kind + ': the ending predates a recorded start').toContain('transcript ending predates a recorded start');
      expect(getDispatches()[seeded.dispatch.window_key]?.completed_at, kind + ': not completed').toBeUndefined();
      for (const record of readEvidenceRecords()) {
        expect(record.recovered_children, kind + ': no recovered-child proof written').toBeUndefined();
      }
    });
  }
}, { timeout: 120000 });

test('ended-c4: a retained offered child ending on end_turn with no successful handback still blocks', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('ec4', 'suspended', {
      children: [{ kind: 'offered-no-handback', retained: true }]
    });
    const result = runRecheck(seeded);
    const out = String(result.stdout);
    expect(result.status, out + ' ' + String(result.stderr)).toBe(1);
    expect(out, 'unresolved').toContain('unresolved');
    expect(out, 'names the child').toContain(CHILD);
    expect(out, 'the missing-handback reason survives on retained children').toContain('was offered and has no successful handback');
    expect(getDispatches()[seeded.dispatch.window_key]?.completed_at, 'not completed').toBeUndefined();
  });
}, { timeout: 120000 });

test('shell-c1: an ended child whose open Bash launch is absent from the snapshot completes failed-terminal', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('sc1', 'suspended', {
      children: [{ kind: 'ended-launch-bash' }],
      suspendedFields: { background_tasks: [{ id: 'bshell-other', type: 'shell', status: 'running' }] }
    });
    const result = runRecheck(seeded);
    const out = String(result.stdout);
    expect(result.status, out + ' ' + String(result.stderr)).toBe(0);
    expect(out, 'recheck completes').toContain('completed');
    const dispatch = getDispatches()[seeded.dispatch.window_key];
    expect(dispatch?.completion_outcome, 'completion passed').toBe('passed');
    const proofs = readEvidenceRecords()
      .flatMap((r) => (Array.isArray(r.recovered_children) ? r.recovered_children : []));
    expect(proofs.length, 'one recovered-child proof').toBe(1);
    expect(proofs[0].agent_id).toBe(CHILD);
    expect(proofs[0].terminal, 'the ended shape records a failed child').toBe('failed-terminal');
    expect(proofs[0].handback_timestamp, 'the ended entry stamp').toBe(CHILD_OK_TS);
    const sha = crypto.createHash('sha256').update(fs.readFileSync(seeded.childTranscriptPath)).digest('hex');
    expect(proofs[0].transcript_sha256, 'sha256 of the transcript content').toBe(sha);
  });
}, { timeout: 120000 });

test('shell-c2: the launch stays blocking when the snapshot lists its id, is absent, or recorded no id', async () => {
  const cases: Array<{ label: string; variant: ChildVariant['kind']; tasks?: Array<Record<string, unknown>>; expect: string }> = [
    { label: 'snapshot lists the id running', variant: 'ended-launch-bash', tasks: [{ id: 'btask1', type: 'shell', status: 'running' }], expect: 'open launches' },
    { label: 'snapshot lists the id completed', variant: 'ended-launch-bash', tasks: [{ id: 'btask1', type: 'shell', status: 'completed' }], expect: 'open launches' },
    { label: 'snapshot lists the id under another type', variant: 'ended-launch-bash', tasks: [{ id: 'btask1', type: 'agent', status: 'running' }], expect: 'open launches' },
    { label: 'snapshot absent', variant: 'ended-launch-bash', expect: 'background_tasks snapshot' },
    { label: 'launch recorded no host task id', variant: 'ended-launch-bash-noid', tasks: [{ id: 'bshell-other', type: 'shell', status: 'running' }], expect: 'open launches' }
  ];
  // Manual collection keeps every row observed in one run: an early row's
  // throw cannot mask the later rows' outcomes.
  const failures: string[] = [];
  for (const c of cases) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('sc2-' + c.label.replaceAll(' ', '-'), 'suspended', {
        children: [{ kind: c.variant }],
        suspendedFields: c.tasks === undefined ? {} : { background_tasks: c.tasks }
      });
      const result = runRecheck(seeded);
      const out = String(result.stdout);
      const completed = getDispatches()[seeded.dispatch.window_key]?.completed_at !== undefined;
      const refused = result.status === 1 && out.includes('unresolved') && out.includes(CHILD)
        && out.includes('Bash background task toolu_launch_bash')
        && out.toLowerCase().includes(c.expect.toLowerCase()) && !completed
        && readEvidenceRecords().every((record) => record.recovered_children === undefined);
      if (!refused) {
        failures.push(c.label + ': status=' + result.status + ' completed=' + completed + ' out=' + out.trim());
      }
    });
  }
  expect(failures, 'every listed-id, absent-snapshot and unrecorded-id row blocks').toEqual([]);
}, { timeout: 240000 });

test('shell-c3: an ended child with an open Agent launch stays blocking', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('sc3', 'suspended', {
      children: [{ kind: 'ended-launch-agent' }],
      suspendedFields: { background_tasks: [{ id: 'bshell-other', type: 'shell', status: 'running' }] }
    });
    const result = runRecheck(seeded);
    const out = String(result.stdout);
    expect(result.status, out + ' ' + String(result.stderr)).toBe(1);
    expect(out, 'unresolved').toContain('unresolved');
    expect(out, 'names the child').toContain(CHILD);
    expect(out, 'names the agent launch').toContain('Agent child');
    expect(getDispatches()[seeded.dispatch.window_key]?.completed_at, 'not completed').toBeUndefined();
  });
}, { timeout: 120000 });

test('criterion 3: a retained child whose transcript ending predates its recorded start still blocks', async () => {
  await inTempRoot(async () => {
    // CHILD stays in the ledger with a non-terminal latest stop plus a
    // start stamped after its transcript's ending: its own transcript
    // cannot prove it terminal (the ending belongs to an earlier
    // execution). CHILD2 was pruned and its transcript passes. The
    // refusal names only the retained child.
    const seeded = await seedScenario('c3', 'suspended', {
      children: [{ kind: 'ok', childId: CHILD2 }, { kind: 'ok', childId: CHILD }]
    });
    mutateHookStateStrict((state) => {
      state.agent_lifecycle![lifecycleKey(SESSION, CHILD)] = {
        session_id: SESSION,
        agent_id: CHILD,
        launched_agents: [],
        launched_shells: [],
        events: [
          { kind: 'start', at: STOP_AT - 3000 },
          { kind: 'stop', at: STOP_AT - 500, outcome: 'suspended' }
        ],
        updated_at: Date.now()
      };
    });
    const result = runRecheck(seeded);
    const out = String(result.stdout);
    expect(result.status, out + ' ' + String(result.stderr)).toBe(1);
    expect(out, 'unresolved names the retained child').toContain(CHILD);
    expect(out, 'the retained child is judged, not ledger-blocked').toContain('transcript ending predates a recorded start');
    expect(out, 'the pruned child was proven, not refused').not.toContain(CHILD2);
    expect(getDispatches()[seeded.dispatch.window_key]?.completed_at, 'not completed').toBeUndefined();
  });
}, { timeout: 120000 });

test('criterion 4: existing refusals hold on the re-judge path', async () => {
  const cases: Array<{
    label: string;
    expect: string;
    opts: Parameters<typeof seedScenario>[2];
    mutate?: (label: string) => void;
  }> = [
    {
      label: 'worker SubagentStart after the stop',
      expect: 'still running',
      opts: {},
      mutate: () => {
        mutateHookStateStrict((state) => {
          state.agent_lifecycle![lifecycleKey(SESSION, WORKER)].events.push({ kind: 'start', at: STOP_AT + 1000 });
        });
      }
    },
    {
      label: 'running background shell',
      expect: 'still running',
      opts: {
        launchedShells: ['shell9running'],
        suspendedFields: { background_tasks: [{ id: 'shell9running', type: 'bash', status: 'running' }] }
      }
    },
    {
      label: 'unmet handback obligation',
      expect: 'has not handed back',
      opts: { withHandback: false }
    },
    {
      label: 'unknown worker offer',
      expect: 'unreadable',
      opts: {},
      mutate: () => {
        mutateHookStateStrict((state) => {
          const events = state.agent_lifecycle![lifecycleKey(SESSION, WORKER)].events;
          const last = events[events.length - 1];
          last.offer = { state: 'unknown', detail: 'offer evidence unreadable' };
        });
      }
    }
  ];
  for (const c of cases) {
    for (const route of ['deferred', 'fork'] as const) {
      await inTempRoot(async () => {
        const seeded = await seedScenario('c4-' + c.label + '-' + route, route, c.opts);
        c.mutate?.(c.label);
        const result = runRecheck(seeded);
        const out = String(result.stdout);
        expect(result.status, route + ' ' + c.label + ': ' + out + ' ' + String(result.stderr)).toBe(1);
        expect(out, route + ' ' + c.label + ': unresolved').toContain('unresolved');
        expect(out.toLowerCase(), route + ' ' + c.label + ': names the refusal').toContain(c.expect.toLowerCase());
        expect(getDispatches()[seeded.dispatch.window_key]?.completion_outcome, 'not passed').not.toBe('passed');
      });
    }
  }
}, { timeout: 240000 });

test('criterion 5: recovery writes no ledger entry or event and the evidence record carries the child proof', async () => {
  await inTempRoot(async () => {
    const seeded = await seedScenario('c5', 'suspended');
    const before = JSON.stringify(lifecycle());
    const result = runRecheck(seeded);
    expect(result.status, String(result.stdout) + ' ' + String(result.stderr)).toBe(0);

    const after = lifecycle();
    expect(JSON.stringify(after), 'recovery created or rewrote no agent_lifecycle entry or event').toBe(before);
    expect(after[lifecycleKey(SESSION, CHILD)], 'the pruned child entry stays absent').toBeUndefined();
    const workerStops = after[lifecycleKey(SESSION, WORKER)].events.filter((e) => e.kind === 'stop');
    expect(workerStops[workerStops.length - 1].outcome, 'the recorded worker stop still reads suspended').toBe('suspended');

    const records = readEvidenceRecords();
    expect(records.length, 'one evidence record from the replay').toBe(1);
    const proof = records[0].recovered_children;
    expect(Array.isArray(proof), 'the replay record names its recovered children').toBe(true);
    expect(proof.length).toBe(1);
    expect(proof[0].agent_id).toBe(CHILD);
    expect(proof[0].terminal, 'the handback shape is recorded').toBe('handback');
    expect(proof[0].transcript_path).toBe(seeded.childTranscriptPath);
    const sha = crypto.createHash('sha256').update(fs.readFileSync(seeded.childTranscriptPath)).digest('hex');
    expect(proof[0].transcript_sha256, 'sha256 of the transcript content').toBe(sha);
    expect(proof[0].handback_timestamp).toBe(CHILD_OK_TS);
  });
}, { timeout: 120000 });

test('trailer-c1: a child transcript ending on its handback plus hook trailers completes the dispatch', async () => {
  for (const route of ['suspended', 'deferred'] as const) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('tc1-' + route, route, {
        children: [{ kind: 'ok-hook-trailers' }]
      });
      const result = runRecheck(seeded);
      const out = String(result.stdout);
      expect(result.status, route + ': ' + out + ' ' + String(result.stderr)).toBe(0);
      expect(out, route + ': recheck completes').toContain('completed');
      const dispatch = getDispatches()[seeded.dispatch.window_key];
      expect(dispatch?.completed_at, route + ': dispatch completed').not.toBeUndefined();
      expect(dispatch?.completion_outcome, route + ': completion passed').toBe('passed');
      const proofs = readEvidenceRecords()
        .flatMap((r) => (Array.isArray(r.recovered_children) ? r.recovered_children : []));
      expect(proofs.length, route + ': one recovered-child proof').toBe(1);
      expect(proofs[0].agent_id).toBe(CHILD);
      expect(proofs[0].terminal, route + ': the handback result is the terminal entry').toBe('handback');
      expect(proofs[0].handback_timestamp, route + ': the handback stamp, not a trailer stamp').toBe(CHILD_OK_TS);
    });
  }
}, { timeout: 180000 });

test('trailer-c2: a last message entry that is a tool_use still refuses behind hook trailers', async () => {
  for (const route of ['suspended', 'deferred'] as const) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('tc2-' + route, route, {
        children: [{ kind: 'last-tool-use-hook-trailers' }]
      });
      const result = runRecheck(seeded);
      const out = String(result.stdout);
      expect(result.status, route + ': ' + out + ' ' + String(result.stderr)).toBe(1);
      expect(out, route + ': unresolved').toContain('unresolved');
      expect(out, route + ': names the child').toContain(CHILD);
      expect(out, route + ': the tool_use ending still refuses').toContain('does not end on a successful handback, an end_turn reply or a harness-ended reply');
      expect(getDispatches()[seeded.dispatch.window_key]?.completed_at, route + ': not completed').toBeUndefined();
    });
  }
}, { timeout: 180000 });

test('trailer-c3: a non-hook trailing entry still decides the terminal judgment', async () => {
  const cases: Array<{ label: string; variant: ChildVariant['kind'] }> = [
    { label: 'user message after the handback', variant: 'user-after-hook-trailers' },
    { label: 'non-hook attachment after the handback', variant: 'delta-after-hook-trailers' }
  ];
  for (const c of cases) {
    await inTempRoot(async () => {
      const seeded = await seedScenario('tc3-' + c.variant, 'suspended', {
        children: [{ kind: c.variant }]
      });
      const result = runRecheck(seeded);
      const out = String(result.stdout);
      expect(result.status, c.label + ': ' + out + ' ' + String(result.stderr)).toBe(1);
      expect(out, c.label + ': unresolved').toContain('unresolved');
      expect(out, c.label + ': names the child').toContain(CHILD);
      expect(out, c.label + ': the trailing entry still refuses').toContain('does not end on a successful handback, an end_turn reply or a harness-ended reply');
      expect(getDispatches()[seeded.dispatch.window_key]?.completed_at, c.label + ': not completed').toBeUndefined();
    });
  }
}, { timeout: 180000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
