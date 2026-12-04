import { afterAll, expect, test } from 'bun:test';
import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { convertForTest, ledgerConvertedEnv, ledgerEventsForTest } from './harness/ledger-harness';
import { paginate } from '../../skills/_shared/scripts/context-pages';

/**
 * stop-refusal Test — plain-reply exit (criterion 1), binding (criterion 3),
 * cap and exclusions (criterion 4), stdout hygiene (criterion 5).
 *
 * Proofs for the stop-refusal leaf: a forked skill worker's terminal,
 * not-handed-back SubagentStop is blocked while its declared log is absent
 * or stale, bound by agent id or by the single log_path across its first
 * prompt's ## Handoff sections, at most twice per dispatch. Transcripts are
 * synthetic, labelled: fingerprinted valid prompts plus plain end_turn
 * replies; the batch-slot binding case reads the recorded verbatim prompt.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'stop-refusal-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const EVIDENCE_PATH = path.join(STATE_DIR, 'effort-evidence.jsonl');
const FIXTURES = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures');

const SKILL = 'test-stop-worker';

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', SKILL, 'SKILL.md'),
  '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill for stop refusal"\nmodel: claude-haiku-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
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

const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths');
const { handleSubagentStop } = require('../posttool/subagentstop-skill') as typeof import('../posttool/subagentstop-skill');
const {
  invalidateCache,
  readHookState,
  mutateHookStateStrict
} = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  bindDispatchAgent,
  claimDispatch,
  recordHandback,
  stampDispatchForked
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { openDeclaredOutputAuthority } = require('../pretool/declared-output-window') as typeof import('../pretool/declared-output-window');
const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
const {
  leaseNow,
  readLeaseFile,
  withLeaseAdmission,
  withLeaseOwner
} = require('../infrastructure/session-lease') as typeof import('../infrastructure/session-lease');
const {
  normalizeRepoRelative,
  resetWorkspaceCache
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const {
  getSkillEffortPin,
  invalidateCache: invalidateSkillRegistryCache
} = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');

// The new shared rule module and the refusal counter helper land with the
// product code; until then every refusal case must fail rather than silently
// skip the binding.
// Hand-written contract: the module does not exist on main, so typeof
// import() cannot typecheck; the require fallback keeps the red behavioral.
interface ExitRefusalModule {
  resolveExitBinding(sessionId: string, agentId: string, transcriptPath: string | null, state: import('../infrastructure/hook-state-core').HookStateData): import('../infrastructure/hook-state-core').SkillDispatch | null;
  extractHandoffLogPaths(prompt: string): string[];
}
let exitRefusal: ExitRefusalModule;
try {
  exitRefusal = require('../infrastructure/exit-refusal') as ExitRefusalModule;
} catch {
  exitRefusal = new Proxy({} as ExitRefusalModule, {
    get: () => () => { throw new Error('infrastructure/exit-refusal.ts not implemented'); }
  }) as ExitRefusalModule;
}
const { resolveExitBinding, extractHandoffLogPaths } = exitRefusal;
const { tryIncrementExitRefusal } = require('../infrastructure/hook-state-tracking') as unknown as {
  tryIncrementExitRefusal?: (windowKey: string) => boolean;
};

function clearStateArtifacts(): void {
  const leaseFilePath = path.join(STATE_DIR, 'session-lease.json');
  for (const filePath of [
    STATE_PATH, STATE_PATH + '.bak', STATE_PATH + '.tmp', STATE_PATH + '.lock',
    EVIDENCE_PATH, leaseFilePath, leaseFilePath + '.lock'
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

function pathsFor(label: string): { handoff: string; log: string } {
  return {
    handoff: '/.spec/orchestrator/handoffs/refusal-' + label + '.json',
    log: '/.spec/testing/logs/' + SKILL + '/refusal-' + label + '.md'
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

// A valid skill-fork first prompt: the batch-slot shape (base-directory
// header, an empty first ## Handoff block, then the real one), paginated
// whole through the real paginate so checkContextDelivery passes on it.
function skillForkPrompt(logPath: string | null, opts: { header?: boolean; secondLogPath?: string } = {}): string {
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1', id: 'prompt-handoff', mode: 'direct', skill: SKILL, inputs: {},
    outputs: logPath !== null ? { log_path: logPath } : {}
  };
  const sections = [
    '## Handoff',
    '',
    '```json',
    '```',
    '',
    '## Handoff',
    '',
    JSON.stringify(handoff, null, 2)
  ];
  if (opts.secondLogPath !== undefined) {
    sections.push('', '## Handoff', '', JSON.stringify({ outputs: { log_path: opts.secondLogPath } }, null, 2));
  }
  const text = [
    ...(opts.header === false ? [] : ['Base directory for this skill: ' + TEMP_ROOT + '/.claude/skills/' + SKILL]),
    '',
    '# ' + SKILL + ' (forked)',
    '',
    ...sections,
    '',
    '## Instructions',
    '',
    'Do the work, write the log, end your turn.'
  ].join('\n');
  const result = paginate(text);
  if (result.status !== 'ok') {
    throw new Error('skillForkPrompt: paginate failed (' + result.reason + ')');
  }
  return result.pages.join('\n');
}

// A plain-reply worker transcript: the valid first prompt and one end_turn
// assistant text. No offer evidence, no handback — the not-offered terminal
// shape most recorded forks end in.
function writePlainReplyTranscript(filePath: string, agentId: string, sessionId: string, prompt: string, replyText: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lines = [
    { type: 'user', isSidechain: true, agentId, sessionId, message: { role: 'user', content: prompt } },
    {
      type: 'assistant', agentId, sessionId, version: '2.1.302', effort: 'medium',
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: replyText }] }
    }
  ];
  fs.writeFileSync(filePath, lines.map((line) => JSON.stringify(line)).join('\n') + '\n', 'utf8');
}

async function seedAdmission(invokedSkill: string, handoffPath: string, sessionId: string, toolUseId?: string): Promise<void> {
  const parsed = parseHandoffFile(handoffPath);
  if (parsed === null) throw new Error('seedAdmission: unparseable handoff ' + handoffPath);
  const admission = await withLeaseAdmission(sessionId, leaseNow(), async () => {
    openDeclaredOutputAuthority(handoffPath, parsed.handoff, { sessionId, toolUseId, skillName: invokedSkill });
    return { decision: 'allow' } as const;
  });
  if (admission.status !== 'owner') throw new Error('seedAdmission lease refused: ' + admission.reason);
}

async function seedForkedBinding(handoffPath: string, invokedSkill: string, sessionId: string, toolUseId: string | undefined, agentId: string): Promise<void> {
  const windowKey = normalizeRepoRelative(handoffPath);
  const receipt = withLeaseOwner(sessionId, leaseNow(), null, () => bindDispatchAgent(windowKey, {
    agent_id: agentId,
    session_id: sessionId,
    skill: invokedSkill,
    tool_use_id: toolUseId,
    expected_pin: getSkillEffortPin(invokedSkill) ?? undefined
  }));
  if (receipt.status !== 'owner') throw new Error('seedForkedBinding lease refused: ' + receipt.reason);
  const bound = receipt.value;
  if (bound.status !== 'bound') throw new Error('seedForkedBinding rejected: ' + bound.reason);
  stampDispatchForked(windowKey, true);
}

interface StopRun {
  handoff: string;
  log: string;
  sessionId: string;
  toolUseId: string;
  agentId: string;
}

async function seedForkedRun(label: string): Promise<StopRun> {
  const { handoff, log } = pathsFor(label);
  const sessionId = 'sess-refusal-' + label;
  const toolUseId = 'tu-refusal-' + label;
  const agentId = 'agent-' + label;
  writeHandoff(handoff, log, 'refusal-' + label);
  removeLog(log);
  await seedAdmission(SKILL, handoff, sessionId, toolUseId);
  await seedForkedBinding(handoff, SKILL, sessionId, toolUseId, agentId);
  return { handoff, log, sessionId, toolUseId, agentId };
}

// A run whose worker is never bound to its dispatch: the binding must come
// from the first prompt's log_path (the #848 parallel shape).
async function seedUnboundRun(label: string, sessionId: string): Promise<{ handoff: string; log: string; sessionId: string }> {
  const { handoff, log } = pathsFor(label);
  writeHandoff(handoff, log, 'refusal-' + label);
  removeLog(log);
  await seedAdmission(SKILL, handoff, sessionId, 'tu-refusal-' + label);
  return { handoff, log, sessionId };
}

function stopPayload(run: { sessionId: string; agentId: string }, transcript: string, message: string): Record<string, unknown> {
  return {
    session_id: run.sessionId,
    agent_id: run.agentId,
    agent_type: 'general-purpose',
    permission_mode: 'auto',
    hook_event_name: 'SubagentStop',
    stop_hook_active: false,
    agent_transcript_path: transcript,
    last_assistant_message: message,
    background_tasks: []
  };
}

// Captures everything the hook writes to stdout inside the callback: the
// decision JSON is written with process.stdout.write (the hooks carry no
// console.log at all — warnings ride stderr), so that is the patched surface.
function captureStdout<T>(fn: () => Promise<T>): Promise<{ result: T; out: string[] }> {
  const lines: string[] = [];
  const originalWrite = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((chunk: unknown, ...rest: unknown[]) => {
    lines.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  return fn().then(
    (result) => { process.stdout.write = originalWrite; return { result, out: lines }; },
    (error) => { process.stdout.write = originalWrite; throw error; }
  );
}

console.log('Stop Refusal Tests');
console.log('==================================================\n');

// ---------------------------------------------------------------------------
// Criterion 1 — the plain-reply exit refusal
// ---------------------------------------------------------------------------

test('c1: a terminal plain-reply stop with a missing log is refused, writes no ledger stop, refreshes the lease, and the next stop after the log completes', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('basic');
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-basic.jsonl');
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), 'DONE');

    // Age the lease so the refresh is observable: the throttle would swallow
    // a refresh seconds after admission.
    const leaseFilePath = path.join(STATE_DIR, 'session-lease.json');
    const seeded = readLeaseFile();
    expect(seeded, 'lease taken at admission').not.toBeNull();
    writeFile(leaseFilePath, JSON.stringify({ session_id: run.sessionId, last_seen: leaseNow() - 120000 }));

    const { result: outcome, out } = await captureStdout(() => handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100));
    expect(outcome as string, 'the stop is refused').toBe('refused');
    expect(out.length, 'exactly one stdout line').toBe(1);
    const printed = JSON.parse(out[0] ?? 'null') as { decision?: string; reason?: string } | null;
    expect(printed?.decision, 'the printed decision blocks').toBe('block');
    expect(printed?.reason ?? '', 'the refusal names the log path').toContain('refusal-basic.md');

    const events = ledgerEventsForTest(run.sessionId, run.agentId) as Array<Record<string, any>>;
    expect(events.filter((event) => event.kind === 'stop'), 'a refused stop writes no ledger stop event').toEqual([]);
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.claimed_at, 'a refused stop never claims the dispatch').toBe(undefined);
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals, 'the refusal counted on the dispatch').toBe(1);
    expect((readLeaseFile()?.last_seen ?? 0) > leaseNow() - 120000, 'a refused stop refreshes the session lease').toBe(true);

    writeSuccessLog(run.log);
    const second = await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100);
    expect(second, 'the stop after the log lands completes as today').toBe('completed');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.completed_at !== undefined, 'dispatch completed').toBe(true);
  });
}, { timeout: 30000 });

test('c1: a HALT reply without its log is refused the same way', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('halt');
    const halt = 'HALT: MISSING_INPUT: [scope]\nstatus: failed';
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-halt.jsonl');
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), halt);

    const outcome = await handleSubagentStop(stopPayload(run, transcript, halt), 100);
    expect(outcome as string, 'a HALT reply without its log is refused').toBe('refused');
    const events = ledgerEventsForTest(run.sessionId, run.agentId) as Array<Record<string, any>>;
    expect(events.filter((event) => event.kind === 'stop'), 'no ledger stop for the refused HALT').toEqual([]);
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals).toBe(1);
  });
}, { timeout: 30000 });

test('c1: a log written before the dispatch opened is stale and refused; a fresh one passes', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('stale');
    writeSuccessLog(run.log);
    const logFile = path.join(TEMP_ROOT, run.log.replace(/^\/+/, ''));
    const ancient = new Date(Date.now() - 3600000);
    fs.utimesSync(logFile, ancient, ancient);

    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-stale.jsonl');
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), 'DONE');
    const outcome = await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100);
    expect(outcome as string, 'a stale log is no log').toBe('refused');

    const now = new Date();
    fs.utimesSync(logFile, now, now);
    const second = await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100);
    expect(second, 'the freshened log lets the stop through').toBe('completed');
  });
}, { timeout: 30000 });

test('c1: a reply whose Log: line names a fresh file completes without refusal though the declared path is absent', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('replyline');
    const altLog = '/.spec/testing/logs/' + SKILL + '/refusal-replyline-alt.md';
    writeSuccessLog(altLog);
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-replyline.jsonl');
    const reply = 'DONE\nLog: ' + altLog + '\nCoverage complete';
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), reply);

    const outcome = await handleSubagentStop(stopPayload(run, transcript, reply), 100);
    expect(outcome, 'the reply Log: line resolves the log first').toBe('completed');
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.completion_outcome, 'the reply-selected log completes the dispatch passed, not NO_LOG').toBe('passed');
    expect(String(dispatch?.failure_evidence ?? ''), 'no NO_LOG evidence on a passed completion').not.toMatch(/^NO_LOG/);
  });
}, { timeout: 30000 });

test('c1: a stale reply-selected log is refused naming that file even when the declared path is fresh; refreshing it clears the refusal', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('stalereply');
    writeSuccessLog(run.log);
    const altLog = '/.spec/testing/logs/' + SKILL + '/refusal-stalereply-alt.md';
    writeSuccessLog(altLog);
    const altFile = path.join(TEMP_ROOT, altLog.replace(/^\/+/, ''));
    const ancient = new Date(Date.now() - 3600000);
    fs.utimesSync(altFile, ancient, ancient);

    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-stalereply.jsonl');
    const reply = 'DONE\nLog: ' + altLog + '\nCoverage complete';
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), reply);

    const { result: outcome, out } = await captureStdout(() => handleSubagentStop(stopPayload(run, transcript, reply), 100));
    expect(outcome as string, 'the stale selected log is refused').toBe('refused');
    const printed = JSON.parse(out[0] ?? 'null') as { decision?: string; reason?: string } | null;
    expect(printed?.reason ?? '', 'the refusal names the stale selected file').toContain('refusal-stalereply-alt.md');
    expect(printed?.reason ?? '', 'never the fresh declared file').not.toContain('refusal-stalereply.md');

    // Following the instruction clears the obligation: the selected file
    // refreshed, the next stop completes passed.
    writeSuccessLog(altLog);
    const second = await handleSubagentStop(stopPayload(run, transcript, reply), 100);
    expect(second, 'refreshing the named file clears the refusal').toBe('completed');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.completion_outcome, 'the refreshed log passes').toBe('passed');
  });
}, { timeout: 30000 });

// ---------------------------------------------------------------------------
// Criterion 3 — binding
// ---------------------------------------------------------------------------

test('c3: two open unbound fork dispatches in one session refuse each worker for its own log', async () => {
  await inTempRoot(async () => {
    const sessionId = 'sess-refusal-parallel';
    const runA = await seedUnboundRun('bind-a', sessionId);
    const runB = await seedUnboundRun('bind-b', sessionId);

    const transcriptA = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-bind-a.jsonl');
    writePlainReplyTranscript(transcriptA, 'agent-parallel-a', sessionId, skillForkPrompt(runA.log), 'DONE');
    const transcriptB = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-bind-b.jsonl');
    writePlainReplyTranscript(transcriptB, 'agent-parallel-b', sessionId, skillForkPrompt(runB.log), 'DONE');

    const { result: outcomeA, out: outA } = await captureStdout(() =>
      handleSubagentStop(stopPayload({ sessionId, agentId: 'agent-parallel-a' }, transcriptA, 'DONE'), 100));
    expect(outcomeA as string, 'worker a is refused').toBe('refused');
    expect(outA.join('\n'), 'the refusal names dispatch a\'s log').toContain('refusal-bind-a.md');
    expect(outA.join('\n'), 'never the other dispatch\'s log').not.toContain('refusal-bind-b.md');
    expect(getDispatches()[normalizeRepoRelative(runA.handoff)]?.exit_refusals, 'the refusal counted on dispatch a').toBe(1);
    expect(getDispatches()[normalizeRepoRelative(runB.handoff)]?.exit_refusals, 'never on dispatch b').toBe(undefined);

    const outcomeB = await handleSubagentStop(stopPayload({ sessionId, agentId: 'agent-parallel-b' }, transcriptB, 'DONE'), 100);
    expect(outcomeB as string, 'worker b is refused').toBe('refused');
    expect(getDispatches()[normalizeRepoRelative(runB.handoff)]?.exit_refusals, 'the refusal counted on dispatch b').toBe(1);
  });
}, { timeout: 30000 });

test('c3: the recorded batch-slot prompt yields exactly one log_path and binds its dispatch', async () => {
  await inTempRoot(async () => {
    // The verbatim recorded first prompt: it opens with an empty ## Handoff
    // block before the real one (design correction B L1).
    const recorded = path.join(FIXTURES, 'context-delivery', 'recordings', 'batch-slot', 'transcript.jsonl');
    const entries = fs.readFileSync(recorded, 'utf8').split('\n').filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line) as Record<string, any>);
    const first = entries.find((entry) => entry.type === 'user' && entry.isSidechain === true);
    expect(first, 'recorded first prompt present').toBeDefined();
    const prompt = (first as Record<string, any>).message.content as string;
    expect(prompt.startsWith('Base directory for this skill'), 'the recorded prompt carries the fork header').toBe(true);

    const values = extractHandoffLogPaths(prompt);
    expect(values, 'exactly one log_path across every ## Handoff section').toEqual(['/.spec/development/logs/dev-extract-batch/2026-10-05-ctxacc-r1-b2.md']);

    // Binding against a session holding the matching open unbound dispatch.
    const sessionId = 'sess-refusal-batchslot';
    const handoff = '/.spec/orchestrator/handoffs/refusal-batchslot.json';
    const log = '/.spec/development/logs/dev-extract-batch/2026-10-05-ctxacc-r1-b2.md';
    writeHandoff(handoff, log, 'refusal-batchslot');
    await seedAdmission(SKILL, handoff, sessionId, 'tu-refusal-batchslot');

    const copy = path.join(TEMP_ROOT, '.temp', 'recordings', 'batch-slot-transcript.jsonl');
    fs.mkdirSync(path.dirname(copy), { recursive: true });
    fs.copyFileSync(recorded, copy);
    const state = readState();
    const bound = resolveExitBinding(sessionId, 'a24f9b73e6e8ba67c', copy, state);
    expect(bound?.window_key, 'the batch-slot prompt binds its own dispatch').toBe(normalizeRepoRelative(handoff));
  });
}, { timeout: 30000 });

test('c3: a child Agent prompt without the fork header is never refused', async () => {
  await inTempRoot(async () => {
    const sessionId = 'sess-refusal-child';
    const run = await seedUnboundRun('child', sessionId);
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-child.jsonl');
    writePlainReplyTranscript(
      transcript, 'agent-child', sessionId,
      skillForkPrompt(run.log, { header: false }), 'DONE'
    );
    const outcome = await handleSubagentStop(stopPayload({ sessionId, agentId: 'agent-child' }, transcript, 'DONE'), 100);
    expect(outcome, 'no binding: the unbound stop takes today\'s held path').toBe('held');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals, 'no refusal counted').toBe(undefined);
  });
}, { timeout: 30000 });

test('c3: a prompt matching no open dispatch is not refused', async () => {
  await inTempRoot(async () => {
    const sessionId = 'sess-refusal-nomatch';
    await seedUnboundRun('nomatch-other', sessionId);
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-nomatch.jsonl');
    writePlainReplyTranscript(
      transcript, 'agent-nomatch', sessionId,
      skillForkPrompt('/.spec/testing/logs/' + SKILL + '/refusal-nonexistent.md'), 'DONE'
    );
    const outcome = await handleSubagentStop(stopPayload({ sessionId, agentId: 'agent-nomatch' }, transcript, 'DONE'), 100);
    expect(outcome, 'no matching dispatch: held as today').toBe('held');
  });
}, { timeout: 30000 });

test('c3: a prompt matching two open dispatches is not refused', async () => {
  await inTempRoot(async () => {
    const sessionId = 'sess-refusal-twomatch';
    const sharedLog = '/.spec/testing/logs/' + SKILL + '/refusal-shared.md';
    writeHandoff('/.spec/orchestrator/handoffs/refusal-shared-1.json', sharedLog, 'refusal-shared-1');
    writeHandoff('/.spec/orchestrator/handoffs/refusal-shared-2.json', sharedLog, 'refusal-shared-2');
    await seedAdmission(SKILL, '/.spec/orchestrator/handoffs/refusal-shared-1.json', sessionId, 'tu-shared-1');
    await seedAdmission(SKILL, '/.spec/orchestrator/handoffs/refusal-shared-2.json', sessionId, 'tu-shared-2');

    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-twomatch.jsonl');
    writePlainReplyTranscript(transcript, 'agent-twomatch', sessionId, skillForkPrompt(sharedLog), 'DONE');
    const outcome = await handleSubagentStop(stopPayload({ sessionId, agentId: 'agent-twomatch' }, transcript, 'DONE'), 100);
    expect(outcome, 'two matches: no binding, held as today').toBe('held');
    expect(getDispatches()[normalizeRepoRelative('/.spec/orchestrator/handoffs/refusal-shared-1.json')]?.exit_refusals).toBe(undefined);
    expect(getDispatches()[normalizeRepoRelative('/.spec/orchestrator/handoffs/refusal-shared-2.json')]?.exit_refusals).toBe(undefined);
  });
}, { timeout: 30000 });

test('c3: zero or several distinct log_path values across the Handoff sections never bind', async () => {
  await inTempRoot(async () => {
    expect(extractHandoffLogPaths(skillForkPrompt(null)), 'no log_path in any section').toEqual([]);
    const two = extractHandoffLogPaths(skillForkPrompt('/.spec/logs/a.md', { secondLogPath: '/.spec/logs/b.md' }));
    expect(two, 'two distinct values across sections').toEqual(['/.spec/logs/a.md', '/.spec/logs/b.md']);

    const sessionId = 'sess-refusal-twovalues';
    const run = await seedUnboundRun('twovalues', sessionId);
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-twovalues.jsonl');
    writePlainReplyTranscript(
      transcript, 'agent-twovalues', sessionId,
      skillForkPrompt(run.log, { secondLogPath: '/.spec/testing/logs/' + SKILL + '/refusal-other.md' }), 'DONE'
    );
    const outcome = await handleSubagentStop(stopPayload({ sessionId, agentId: 'agent-twovalues' }, transcript, 'DONE'), 100);
    expect(outcome, 'several values: no binding, held as today').toBe('held');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals).toBe(undefined);
  });
}, { timeout: 30000 });

// ---------------------------------------------------------------------------
// Criterion 4 — cap and exclusions
// ---------------------------------------------------------------------------

test('c4: after two refusals the third stop takes today\'s NO_LOG path and the counter stays at two', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('capped');
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-capped.jsonl');
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), 'DONE');

    expect((await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100)) as string, 'first refusal').toBe('refused');
    expect((await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100)) as string, 'second refusal').toBe('refused');
    const third = await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100);
    expect(third, 'the capped stop completes as today').toBe('completed');
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.exit_refusals, 'the counter never exceeds two').toBe(2);
    expect(String(dispatch?.failure_evidence ?? ''), 'the capped stop records NO_LOG').toMatch(/^NO_LOG: returned without its log/);
    const events = ledgerEventsForTest(run.sessionId, run.agentId) as Array<Record<string, any>>;
    expect(events.filter((event) => event.kind === 'stop').length, 'exactly one ledger stop (the capped one)').toBe(1);
  });
}, { timeout: 30000 });

test('c4: a claimed dispatch is never refused', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('claimed');
    claimDispatch(normalizeRepoRelative(run.handoff));
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-claimed.jsonl');
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), 'DONE');
    const outcome = await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100);
    expect(outcome, 'claimed: today\'s path').toBe('completed');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals, 'no refusal counted on a claimed record').toBe(undefined);
  });
}, { timeout: 30000 });

test('c4: a completed dispatch is never refused', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('done');
    mutateHookStateStrict((state) => {
      const record = state.skill_dispatches?.[normalizeRepoRelative(run.handoff)];
      if (record !== undefined) {
        record.claimed_at = Date.now();
        record.completed_at = Date.now();
      }
    });
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-done.jsonl');
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), 'DONE');
    const outcome = await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100);
    expect(outcome, 'completed: today\'s path').toBe('completed');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals, 'no refusal counted on a completed record').toBe(undefined);
  });
}, { timeout: 30000 });

test('c4: a handed-back stop is never refused', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('handedback');
    recordHandback(run.sessionId, run.agentId, 'toolu_handedback', 'DONE');
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-handedback.jsonl');
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), 'DONE');
    const outcome = await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100);
    expect(outcome, 'a handed-back stop takes today\'s NO_LOG path').toBe('completed');
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.exit_refusals, 'no refusal counted').toBe(undefined);
    expect(String(dispatch?.failure_evidence ?? ''), 'today\'s NO_LOG evidence').toMatch(/^NO_LOG: returned without its log/);
  });
}, { timeout: 30000 });

test('c4: a retry record starts at zero refusals', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('retry');
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-retry.jsonl');
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), 'DONE');

    expect((await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100)) as string, 'first refusal').toBe('refused');
    expect((await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100)) as string, 'second refusal').toBe('refused');
    expect(await handleSubagentStop(stopPayload(run, transcript, 'DONE'), 100), 'capped completion').toBe('completed');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals).toBe(2);

    // The retry: a fresh admission over the completed record replaces it,
    // and its worker is refused again — the counter restarted at zero.
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, 'agent-retry-2');
    writePlainReplyTranscript(transcript, 'agent-retry-2', run.sessionId, skillForkPrompt(run.log), 'DONE');
    const outcome = await handleSubagentStop(stopPayload({ sessionId: run.sessionId, agentId: 'agent-retry-2' }, transcript, 'DONE'), 100);
    expect(outcome as string, 'the retry\'s first exit is refused again').toBe('refused');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals, 'the retry record counts from zero').toBe(1);
  });
}, { timeout: 30000 });

test('c4: a failed counter write refuses nothing', async () => {
  await inTempRoot(async () => {
    expect(typeof tryIncrementExitRefusal, 'the counter helper exists').toBe('function');
    const run = await seedForkedRun('writefail');
    expect(tryIncrementExitRefusal!(normalizeRepoRelative(run.handoff)), 'increments on a live record').toBe(true);

    // Obstruct the state directory so the strict mutation cannot persist:
    // the write fails and the helper reports no increment.
    fs.rmSync(STATE_PATH, { force: true });
    fs.rmSync(path.join(STATE_DIR, '.hook-state.json.lock'), { force: true });
    writeFile(STATE_PATH + '.lock', '999999999');
    invalidateCache();
    const incremented = tryIncrementExitRefusal!(normalizeRepoRelative(run.handoff));
    expect(incremented, 'a failed write refuses nothing').toBe(false);
  });
}, { timeout: 30000 });

test('c4: a positional dispatch with no log path anywhere is never refused', async () => {
  await inTempRoot(async () => {
    writeFile(
      path.join(TEMP_ROOT, '.claude', 'skills', 'test-positional-pin', 'SKILL.md'),
      '---\nname: test-positional-pin\nversion: "1.0.0"\ndescription: "Positional fixture"\nmodel: claude-haiku-5-5\neffort: medium\ncontext: fork\nargument-kind: positional\noutput-type: log\n---\n\n# test-positional-pin\n'
    );
    const sessionId = 'sess-refusal-positional';
    const bound = bindDispatchAgent(normalizeRepoRelative('status --all'), {
      agent_id: 'agent-positional',
      session_id: sessionId,
      skill: 'test-positional-pin',
      tool_use_id: 'tu-positional',
      expected_pin: getSkillEffortPin('test-positional-pin') ?? undefined
    });
    if (bound.status !== 'bound') throw new Error('positional bind rejected');
    stampDispatchForked(normalizeRepoRelative('status --all'), true);

    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-positional.jsonl');
    writePlainReplyTranscript(transcript, 'agent-positional', sessionId, skillForkPrompt(null), 'DONE');
    const outcome = await handleSubagentStop(stopPayload({ sessionId, agentId: 'agent-positional' }, transcript, 'DONE'), 100);
    expect(outcome, 'nothing named a log: no obligation, today\'s path').toBe('completed');
  });
}, { timeout: 30000 });

test('c4: a terminal stop whose transcript was still flushing is judged after the offer wait and refused like any other', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('flushing');
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-flushing.jsonl');
    // The transcript mid-flush: the final assistant entry is truncated
    // mid-line, so the first offer read hits an unparseable line (unknown).
    const closing = JSON.stringify({
      type: 'assistant', agentId: run.agentId, sessionId: run.sessionId, version: '2.1.302', effort: 'medium',
      message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'FLUSH-DONE' }] }
    });
    const promptLine = JSON.stringify({
      type: 'user', isSidechain: true, agentId: run.agentId, sessionId: run.sessionId,
      message: { role: 'user', content: skillForkPrompt(run.log) }
    });
    fs.mkdirSync(path.dirname(transcript), { recursive: true });
    const cut = Math.floor(closing.length / 2);
    const part2 = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-flushing-part2');
    fs.writeFileSync(transcript, promptLine + '\n' + closing.slice(0, cut), 'utf8');
    fs.writeFileSync(part2, closing.slice(cut) + '\n', 'utf8');

    // The host flushes concurrently: a detached shell appends the rest while
    // the hook's Atomics.wait poll blocks this process's event loop (a
    // setTimeout writer could never fire inside the wait).
    const appender = spawn('sh', ['-c', 'sleep 0.4; cat "$1" >> "$2"', 'sh', part2, transcript], { stdio: 'ignore' });
    appender.unref();

    const outcome = await handleSubagentStop(stopPayload(run, transcript, 'FLUSH-DONE'), 3000);
    expect(outcome as string, 'judged after the wait: refused like any other terminal stop').toBe('refused');
    const events = ledgerEventsForTest(run.sessionId, run.agentId) as Array<Record<string, any>>;
    expect(events.filter((event) => event.kind === 'stop'), 'no ledger stop for the refusal').toEqual([]);
  });
}, { timeout: 30000 });

// ---------------------------------------------------------------------------
// Criterion 5 — stdout hygiene on the spawned hook
// ---------------------------------------------------------------------------

test('c5: the spawned stop hook prints exactly the decision JSON on a refusal and nothing else on stdout', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('spawned');
    const transcript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-spawned.jsonl');
    writePlainReplyTranscript(transcript, run.agentId, run.sessionId, skillForkPrompt(run.log), 'DONE');

    const result = spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'subagentstop-skill.ts')], {
      cwd: TEMP_ROOT,
      input: JSON.stringify(stopPayload(run, transcript, 'DONE')),
      encoding: 'utf8',
      timeout: 20000,
      env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
    });
    expect(result.status, 'the hook exits 0: ' + result.stderr).toBe(0);
    const lines = result.stdout.split('\n').filter((line: string) => line.trim() !== '');
    expect(lines.length, 'stdout carries exactly one line: ' + result.stdout).toBe(1);
    const printed = JSON.parse(lines[0] ?? 'null') as { decision?: string; reason?: string } | null;
    expect(printed?.decision).toBe('block');
    expect(printed?.reason ?? '').toContain('refusal-spawned.md');
    expect(printed && !('hookSpecificOutput' in printed), 'no other protocol keys on stdout').toBe(true);
  });
}, { timeout: 30000 });

test('c5: warnings in the stop hook never write stdout (no console.log call sites)', async () => {
  const source = fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'subagentstop-skill.ts'), 'utf8');
  expect(source.includes('console.log'), 'warnings moved to stderr so stdout holds only the JSON decision').toBe(false);
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
