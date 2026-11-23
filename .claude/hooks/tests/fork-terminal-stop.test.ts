import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { forkPromptEntry } from './harness/paged-prompt';
import { convertForTest, ledgerConvertedEnv, ledgerEventsForTest } from './harness/ledger-harness';

/**
 * fork-terminal-stop Test
 *
 * Criterion proofs for the terminal-stop rule, driven by the recorded p6,
 * p10, p11 and p12 probe sequences (fixtures/fork-terminal-stop/events-*.jsonl)
 * replayed through the real hook entry points in-process. The completing
 * stop's agent transcript is synthetic (labelled): a fingerprinted first
 * prompt plus matching model/effort and the recorded ending shape, because
 * the unmodified probe transcripts cannot pass checkContextDelivery. The
 * effort-* cases read the unmodified probe transcripts.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'fork-terminal-stop-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const EVIDENCE_PATH = path.join(STATE_DIR, 'effort-evidence.jsonl');
const FIXTURES = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'fork-terminal-stop');

const SKILL = 'test-stop-worker';

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', SKILL, 'SKILL.md'),
  '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill for fork terminal stop"\nmodel: claude-haiku-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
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
// The new entry scripts land with the product code; until then each replayed
// lifecycle event must fail the test rather than silently skip the ledger.
let handleLifecyclePosttool: (raw: Record<string, unknown>) => void;
let handleSubagentStart: (raw: Record<string, unknown>) => void;
try {
  handleLifecyclePosttool = (require('../posttool/lifecycle-posttool') as typeof import('../posttool/lifecycle-posttool')).handleLifecyclePosttool;
} catch {
  handleLifecyclePosttool = () => { throw new Error('posttool/lifecycle-posttool.ts not implemented'); };
}
try {
  handleSubagentStart = (require('../posttool/subagentstart-lifecycle') as typeof import('../posttool/subagentstart-lifecycle')).handleSubagentStart;
} catch {
  handleSubagentStart = () => { throw new Error('posttool/subagentstart-lifecycle.ts not implemented'); };
}
const { buildForkEvidence, resolveHandbackOffer } = require('../infrastructure/effort-evidence') as typeof import('../infrastructure/effort-evidence');
const {
  invalidateCache,
  readHookState
} = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  bindDispatchAgent,
  holdPendingStop,
  recordAgentStart,
  stampDispatchForked
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { openDeclaredOutputAuthority } = require('../pretool/declared-output-window') as typeof import('../pretool/declared-output-window');
const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
const {
  leaseNow,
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

interface FixtureEvent {
  hook_event_name: string;
  session_id: string;
  agent_id?: string;
  tool_name?: string;
  tool_input?: Record<string, unknown>;
  tool_response?: unknown;
  tool_use_id?: string;
  permission_mode?: string;
  background_tasks?: Array<{ id: string; type: string; status: string }>;
  last_assistant_message?: string;
  agent_transcript_path?: string;
  transcript_path?: string;
}

function readEvents(probe: string): FixtureEvent[] {
  return fs.readFileSync(path.join(FIXTURES, `events-${probe}.jsonl`), 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as FixtureEvent);
}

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

function getPendingStops(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).pending_skill_stops || {};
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
    handoff: '/.spec/orchestrator/handoffs/forkstop-' + label + '.json',
    log: '/.spec/testing/logs/' + SKILL + '/forkstop-' + label + '.md'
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

// The worker's own transcript at the completing stop: fingerprinted prompt,
// matching model/effort, and the recorded ending shape. For handback runs
// the last entry is the tool_result of the worker's successful
// SubagentHandback (stop_reason null, toolEndsTurn); for end_turn runs the
// last assistant text equals the stop's recorded last_assistant_message.
// Synthetic, labelled: the unmodified probe transcripts cannot pass
// checkContextDelivery's fingerprint check.
function writeSyntheticForkTranscript(
  filePath: string,
  agentId: string,
  sessionId: string,
  ending: { kind: 'handback' } | { kind: 'text'; text: string }
): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lines: string[] = [JSON.stringify(forkPromptEntry(agentId, sessionId))];
  if (ending.kind === 'handback') {
    const toolUseId = 'toolu_synth_handback';
    lines.push(JSON.stringify({
      type: 'assistant', agentId, sessionId, version: '2.1.302', effort: 'medium',
      message: {
        role: 'assistant', model: 'claude-haiku-5-5', stop_reason: null,
        content: [{ type: 'tool_use', id: toolUseId, name: 'SubagentHandback', input: { message: 'done report' } }]
      }
    }));
    lines.push(JSON.stringify({
      type: 'user', agentId, sessionId, version: '2.1.302',
      toolUseResult: { success: true, message: 'Report delivered to your caller.' },
      toolEndsTurn: true,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: [{ type: 'text', text: '{"success":true,"message":"Report delivered to your caller."}' }] }] }
    }));
  } else {
    lines.push(JSON.stringify({
      type: 'assistant', agentId, sessionId, version: '2.1.302', effort: 'medium',
      message: {
        role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn',
        content: [{ type: 'text', text: ending.text }]
      }
    }));
  }
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

function endingText(probe: string): string {
  // The worker's recorded final assistant text for p11/p12 end_turn endings;
  // loaded from the unmodified fixture transcript, never invented.
  const file = probe === 'p11' ? 'transcript-p11-fork.jsonl' : 'transcript-p12-fork.jsonl';
  const entries = fs.readFileSync(path.join(FIXTURES, file), 'utf8')
    .split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line) as Record<string, any>);
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const entry = entries[i];
    if (entry.type !== 'assistant') continue;
    const content = (entry.message?.content ?? []) as Array<Record<string, any>>;
    const text = content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    if (text !== '') return text;
  }
  throw new Error('no assistant text in ' + file);
}

async function seedAdmission(invokedSkill: string, handoffPath: string, sessionId: string, toolUseId: string): Promise<void> {
  const parsed = parseHandoffFile(handoffPath);
  if (parsed === null) throw new Error('seedAdmission: unparseable handoff ' + handoffPath);
  const admission = await withLeaseAdmission(sessionId, leaseNow(), async () => {
    openDeclaredOutputAuthority(handoffPath, parsed.handoff, { sessionId, toolUseId, skillName: invokedSkill });
    return { decision: 'allow' } as const;
  });
  if (admission.status !== 'owner') throw new Error('seedAdmission lease refused: ' + admission.reason);
}

async function seedForkedBinding(handoffPath: string, invokedSkill: string, sessionId: string, toolUseId: string, agentId: string): Promise<void> {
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

interface ReplayOpts {
  probe: string;
  worker: string;
  sessionId: string;
  ending?: { kind: 'handback' } | { kind: 'text' };
  // The worker stop's transcript: the preserved recording (default), the
  // manufactured fingerprinted transcript ('synthetic', for completer-proof
  // cases such as the HALT test whose recordings predate delivery
  // fingerprints), or an explicit labelled-synthetic variant file.
  workerTranscript?: 'recording' | 'synthetic' | { file: string };
  // Emit only events 1..N (1-based).
  through?: number;
  // Emit the recorded events in this 1-based index order (payload reorder
  // inside the test; the committed fixture is never edited). Default is the
  // recorded order; each outcome still keys on the event's own index.
  order?: number[];
  // Rewrite any payload before its handler runs.
  mutate?: (payload: FixtureEvent, index: number) => FixtureEvent;
}

// Replays the recorded sequence through the real hook handlers. The Skill
// receipt itself is seeded in-process (seedForkedBinding); lifecycle and
// stop events run through the new handlers and handleSubagentStop. Every
// agent_transcript_path is redirected to a readable local file: the
// preserved recording copy for recorded agents, or the worker's
// synthetic/variant file when workerTranscript opts out.
async function replay(opts: ReplayOpts): Promise<Array<{ index: number; outcome: string | null }>> {
  const events = readEvents(opts.probe);
  const outcomes: Array<{ index: number; outcome: string | null }> = [];
  const through = opts.through ?? events.length;
  const source = opts.workerTranscript ?? 'recording';
  const workerTranscript = typeof source === 'object'
    ? source.file
    : source === 'synthetic'
      ? path.join(TEMP_ROOT, '.temp', 'transcripts', opts.sessionId, 'agent-' + opts.worker + '.jsonl')
      : recordingCopy(RECORDED_TRANSCRIPTS[opts.worker]);
  if (source === 'synthetic') {
    const ending = opts.ending ?? { kind: 'handback' as const };
    writeSyntheticForkTranscript(workerTranscript, opts.worker, opts.sessionId,
      ending.kind === 'handback' ? { kind: 'handback' } : { kind: 'text', text: endingText(opts.probe) });
  }
  const sequence = opts.order ?? events.map((_event, i) => i + 1);
  for (const index of sequence) {
    if (index < 1 || index > events.length || index > through) continue;
    let event: FixtureEvent = {
      ...events[index - 1],
      session_id: opts.sessionId,
      transcript_path: path.join(TEMP_ROOT, '.temp', 'transcripts', opts.sessionId, 'main.jsonl')
    };
    if (event.agent_transcript_path !== undefined) {
      const recorded = event.agent_id !== undefined ? RECORDED_TRANSCRIPTS[event.agent_id] : undefined;
      const redirected = event.agent_id === opts.worker
        ? workerTranscript
        : recorded !== undefined ? recordingCopy(recorded) : event.agent_transcript_path;
      event = { ...event, agent_transcript_path: redirected };
    }
    if (opts.mutate) event = opts.mutate(event, index);
    if (event.hook_event_name === 'SubagentStart') {
      handleSubagentStart(event as unknown as Record<string, unknown>);
      outcomes.push({ index, outcome: null });
    } else if (event.hook_event_name === 'PostToolUse') {
      handleLifecyclePosttool(event as unknown as Record<string, unknown>);
      outcomes.push({ index, outcome: null });
    } else if (event.hook_event_name === 'SubagentStop') {
      const outcome = await handleSubagentStop(event as unknown as Record<string, unknown>);
      outcomes.push({ index, outcome });
    } else {
      outcomes.push({ index, outcome: null });
    }
  }
  return outcomes;
}

interface RunCtx {
  handoff: string;
  log: string;
  sessionId: string;
  toolUseId: string;
}

function seedRun(label: string, sessionId: string): RunCtx {
  const { handoff, log } = pathsFor(label);
  const toolUseId = 'tu-' + label;
  writeHandoff(handoff, log, 'forkstop-' + label);
  removeLog(log);
  return { handoff, log, sessionId, toolUseId };
}

function runPosttoolReceipt(sessionId: string, handoff: string, toolUseId: string, agentId: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: SKILL, args: handoff },
      tool_response: { status: 'forked', agentId, background: true },
      session_id: sessionId,
      tool_use_id: toolUseId
    }),
    encoding: 'utf8', timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

const P6_WORKER = 'a4d074602992e0d9f';
const P10_WORKER = 'a9d813455d4e72a30';
const P11_WORKER = 'a9a24f469cc5a6436';
const P11_CHILD = 'a84eb7241b0786234';
const P12_WORKER = 'a51b1a3611114e9dc';
const P12_CHILD = 'ad2ef0edec8c32125';

// The replayed session ids are the real ids stamped inside the committed
// probe transcripts: the offer-evidence rule attributes entries by
// sessionId + agentId, so hook events replay under the recorded identity.
const P6_SESSION = 'f86e6ffc-1ae7-4475-a6a6-e68926e31580';
const P10_SESSION = '032b954c-d99d-4317-aee3-d4bfdbeeb404';
const P11_SESSION = '29b4bd70-9565-40a8-9340-b482b28f526d';
const P12_SESSION = 'b0bfca2c-c2c7-4961-b0c1-443b89787492';

// Every recorded worker/child agent id maps to its preserved transcript
// fixture. Replayed stops read the recordings unchanged at readable local
// paths (the recorded absolute paths are dead) per the leaf design; the
// offer-evidence rule and the completer see the same file a live stop sees.
const RECORDED_TRANSCRIPTS: Record<string, string> = {
  [P6_WORKER]: 'transcript-p6-fork.jsonl',
  'af02e50a9522ab60d': 'transcript-p6-child.jsonl',
  [P10_WORKER]: 'transcript-p10-fork.jsonl',
  [P11_WORKER]: 'transcript-p11-fork.jsonl',
  [P11_CHILD]: 'transcript-p11-child.jsonl',
  [P12_WORKER]: 'transcript-p12-fork.jsonl',
  [P12_CHILD]: 'transcript-p12-child.jsonl',
  'a116f512249c82411': 'transcript-p12-grand.jsonl'
};

function recordingCopy(name: string): string {
  const abs = path.join(TEMP_ROOT, '.temp', 'recordings', name);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.copyFileSync(path.join(FIXTURES, name), abs);
  return abs;
}

// A labelled synthetic worker transcript variant: the p11-fork recording
// with one entry inserted or edited by the caller, written to a temp copy.
// The committed fixture is never modified.
function p11Variant(mutate: (entries: Array<Record<string, unknown>>) => void): string {
  const entries = fs.readFileSync(path.join(FIXTURES, 'transcript-p11-fork.jsonl'), 'utf8')
    .split('\n').filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, unknown>);
  mutate(entries);
  const abs = path.join(TEMP_ROOT, '.temp', 'variants', 'p11-' + Math.random().toString(36).slice(2, 8) + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n');
  return abs;
}

function offerEntry(kind: 'reminder' | 'delta' | 'enforce' | 'countermand' | 'remove' | 'both', ids: { agentId?: string; sessionId?: string } = {}): Record<string, unknown> {
  const agentId = ids.agentId ?? P11_WORKER;
  const sessionId = ids.sessionId ?? P11_SESSION;
  const content = kind === 'enforce'
    ? '[handback-send-enforce] Your report has not been delivered. Call SubagentHandback({message: <your full report>}) now; the call ends your run.'
    : kind === 'countermand'
      ? '<system-reminder>\nSubagentHandback is not available in this run; end your turn normally.</system-reminder>'
      : '<system-reminder>\nYour final report is delivered through SubagentHandback: when your work is complete, call SubagentHandback({message: <your full report>}). The call ends your run, so make it your last action.</system-reminder>';
  if (kind === 'delta' || kind === 'remove' || kind === 'both') {
    // The real deferred_tools_delta field set (recorded 2026-10-21): a
    // removal carries the name in removedNames alone; a re-add carries it in
    // both addedNames and removedNames (readdedNames mirrors addedNames).
    const adds = kind === 'remove' ? [] : ['SubagentHandback'];
    const removes = kind === 'delta' ? [] : ['SubagentHandback'];
    return { type: 'attachment', agentId, sessionId, attachment: { type: 'deferred_tools_delta', addedNames: adds, addedLines: adds, removedNames: removes, wireHiddenNames: [], readdedNames: kind === 'both' ? ['SubagentHandback'] : [], surfacedNames: adds, surfacedDefinitions: [] } };
  }
  return { type: 'user', isMeta: true, agentId, sessionId, message: { role: 'user', content } };
}

// A labelled synthetic worker transcript: the fingerprinted fork prompt, the
// caller's offer-shape entries in order, and a matching-model assistant text
// ending equal to lastText so the stop's own last_assistant_message is the
// arrival proof. Offer evidence is read by attribution alone; the ending
// matters only to waitForForkComplete's completeness probe.
function offerTranscript(
  filePath: string,
  agentId: string,
  sessionId: string,
  entries: Array<Record<string, unknown>>,
  lastText: string,
): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lines: Array<Record<string, unknown>> = [forkPromptEntry(agentId, sessionId), ...entries];
  lines.push({
    type: 'assistant', agentId, sessionId, version: '2.1.302', effort: 'medium',
    message: {
      role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn',
      content: [{ type: 'text', text: lastText }]
    }
  });
  fs.writeFileSync(filePath, lines.map((line) => JSON.stringify(line)).join('\n') + '\n', 'utf8');
}

console.log('Fork Terminal Stop Tests');
console.log('==================================================\n');

test('p6: auto-mode stops while the child runs or before handback suspend; the stop after handback completes DONE', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p6', P6_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P6_WORKER);
    writeSuccessLog(run.log);

    const outcomes = await replay({ probe: 'p6', worker: P6_WORKER, sessionId: run.sessionId });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    // Emitted indexes: 5 = worker waiting stop, 8 = child stop, 9 = worker
    // stop after the child's report, 11 = worker stop after the enforcement
    // re-prompt, 12 = worker handback receipt, 13 = terminal stop.
    expect(byIndex.get(5), 'waiting stop while child runs').toBe('suspended');
    expect(byIndex.get(8), 'child stop is held (no dispatch)').toBe('held');
    expect(byIndex.get(9), 'stop after child report, before handback').toBe('suspended');
    expect(byIndex.get(11), 'stop after enforcement re-prompt').toBe('suspended');
    expect(byIndex.get(13), 'stop after successful handback').toBe('completed');

    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.completed_at !== undefined, 'record completed at the terminal stop').toBe(true);
    // The committed p6 recording predates paged-context fingerprints, so the
    // completer finalizes the terminal stop blocked on context delivery;
    // terminality itself is proven by outcomes and conditions here.
    expect(String(dispatch?.failure_evidence ?? ''), 'only residual is the pre-fingerprint delivery failure').toContain('context-delivery');
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.some((c) => c.kind === 'missing-handback'), 'latest suspension kept its condition').toBe(true);
    expect(conditions.find((c) => c.kind === 'missing-handback')?.detail, 'handback owed names the offer').toContain('offered SubagentHandback and has not handed back');
    expect(getPendingStops()[run.sessionId + ':' + P6_WORKER], 'no held worker stop after completion').toBe(undefined);
    expect(readState().active_declared_output_windows?.[normalizeRepoRelative(run.handoff)], 'window closed only at completion').toBe(undefined);
  });
}, { timeout: 120000 });

test('p10: a stop while its own background shell runs suspends; the stop after it clears completes', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p10', P10_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P10_WORKER);
    writeSuccessLog(run.log);

    const outcomes = await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(4), 'stop while shell b8d6j46tp runs').toBe('suspended');
    expect(byIndex.get(8), 'stop after handback, shell gone').toBe('completed');

    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.completed_at !== undefined, 'completed at terminal stop').toBe(true);
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.some((c) => c.kind === 'shell-running' && c.id === 'b8d6j46tp'), 'named shell in suspension').toBe(true);
  });
}, { timeout: 120000 });

test('shell-stall: a handed-back stop on a running own shell queues one named notice', async () => {
  await inTempRoot(async () => {
    const run = seedRun('shell-stall-stop', P10_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P10_WORKER);
    writeSuccessLog(run.log);

    // Reordered recorded payloads (p10): the handback receipt lands before
    // the worker's shell-running stop; no recording holds that order. The
    // shell-gone stop then completes the dispatch.
    const suspended = await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, order: [1, 2, 6, 7, 4] });
    expect(new Map(suspended.map((o) => [o.index, o.outcome])).get(4), 'shell-running stop after the handback suspends').toBe('suspended');
    const queue = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(queue?.notice_pending, 'one suspension notice queued').toBe(true);
    expect(String(queue?.notice_line ?? ''), 'notice names the shell id').toContain('b8d6j46tp');
    expect(String(queue?.notice_line ?? ''), 'notice names the shell description').toContain('Run a 12-second sleep then echo BG-DONE in background');

    const terminal = await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, order: [8] });
    expect(new Map(terminal.map((o) => [o.index, o.outcome])).get(8), 'stop after the shell exits completes').toBe('completed');
    const completed = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(completed?.completed_at !== undefined, 'dispatch completed').toBe(true);
    expect(String(completed?.notice_line ?? ''), 'no stale shell notice after completion').not.toContain('b8d6j46tp');
  });
}, { timeout: 120000 });

test('shell-stall drain: a held handed-back stop on a running own shell queues the notice', async () => {
  await inTempRoot(async () => {
    const run = seedRun('shell-stall-drain', P10_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    writeSuccessLog(run.log);

    // Same reordered sequence with no Skill receipt bound: the shell-running
    // stop is held with its handback already on the ledger; the receipt's
    // early-stop drain queues the same notice.
    const outcomes = await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, order: [1, 2, 6, 7, 4] });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(4), 'held shell-running stop').toBe('held');
    const held = getPendingStops()[run.sessionId + ':' + P10_WORKER];
    expect(held?.rule_outcome, 'held stop stored its suspended verdict').toBe('suspended');

    const receipt = runPosttoolReceipt(run.sessionId, run.handoff, run.toolUseId, P10_WORKER);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.completed_at, 'still suspended: the record stays open').toBe(undefined);
    expect(dispatch?.notice_pending, 'one suspension notice queued').toBe(true);
    expect(String(dispatch?.notice_line ?? ''), 'notice names the shell id').toContain('b8d6j46tp');
    expect(String(dispatch?.notice_line ?? ''), 'notice names the shell description').toContain('Run a 12-second sleep then echo BG-DONE in background');
  });
}, { timeout: 120000 });

test('shell-stall: the recorded mid-run stop before handback queues no notice', async () => {
  await inTempRoot(async () => {
    const run = seedRun('shell-stall-silent', P10_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P10_WORKER);
    writeSuccessLog(run.log);

    // The recorded mid-run stop as captured (p10 event 4): a wait on the own
    // shell before the handback is the normal case and stays silent.
    const outcomes = await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, through: 4 });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(4), 'recorded mid-run stop suspends').toBe('suspended');
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.notice_pending ?? false, 'no notice queued').toBe(false);
    expect(dispatch?.notice_line, 'no notice line').toBe(undefined);
  });
}, { timeout: 120000 });

test('shell-stall drain: a held stop judged before the handback stays silent', async () => {
  await inTempRoot(async () => {
    const run = seedRun('shell-stall-drain-silent', P10_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    writeSuccessLog(run.log);

    // Labelled reorder: the held shell-running stop is judged before its
    // handback receipt lands, so its frozen verdict owes a handback; the
    // drain must not queue a shell notice even though the ledger already
    // holds the handback by then.
    const outcomes = await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, order: [1, 2, 4, 7] });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(4), 'held pre-handback stop').toBe('held');
    const receipt = runPosttoolReceipt(run.sessionId, run.handoff, run.toolUseId, P10_WORKER);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.notice_pending ?? false, 'no notice for a stop judged before handback').toBe(false);
    expect(dispatch?.notice_line, 'no notice line').toBe(undefined);
  });
}, { timeout: 120000 });

test('shell-stall drain: a superseded held stop queues no shell notice', async () => {
  await inTempRoot(async () => {
    const run = seedRun('shell-stall-drain-superseded', P10_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    writeSuccessLog(run.log);

    // Labelled reorder: the worker's handback lands before its held
    // shell-running stop, which is then superseded by a later SubagentStart
    // before the receipt; the drain records the superseded suspension and
    // the held stop's own shell condition never queues a notice.
    const outcomes = await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, order: [1, 2, 7, 4, 6] });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(4), 'held stop later superseded').toBe('held');
    const receipt = runPosttoolReceipt(run.sessionId, run.handoff, run.toolUseId, P10_WORKER);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.notice_pending ?? false, 'no notice for a superseded held stop').toBe(false);
    expect(dispatch?.notice_line, 'no notice line').toBe(undefined);
  });
}, { timeout: 120000 });

test('p12: a stop while its background child is mid-run suspends; completion follows the child and grandchild terminal stops', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p12', P12_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P12_WORKER);
    writeSuccessLog(run.log);

    const outcomes = await replay({ probe: 'p12', worker: P12_WORKER, sessionId: run.sessionId });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    // 5 = worker waiting stop, 8 = child waiting stop, 14 = grandchild
    // terminal stop, 17 = child stop after its handback (a start follows at
    // 18, so it is not the child's terminal stop), 21 = worker stop after
    // its handback while the child is resumed, 22 = child's terminal stop,
    // 24 = worker terminal stop.
    // Child and grandchild stops bind no dispatch, so they are held while
    // their verdicts land on the ledger for the worker's rule.
    expect(byIndex.get(5), 'worker waiting stop').toBe('suspended');
    expect(byIndex.get(8), 'child waiting stop').toBe('held');
    expect(byIndex.get(14), 'grandchild terminal stop').toBe('held');
    expect(byIndex.get(17), 'child stop superseded by its resume').toBe('held');
    expect(byIndex.get(21), 'worker stop while child resumed').toBe('suspended');
    expect(byIndex.get(22), 'child terminal stop').toBe('held');
    expect(byIndex.get(24), 'worker terminal stop').toBe('completed');

    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.completed_at !== undefined, 'completed at worker terminal stop').toBe(true);
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.some((c) => c.kind === 'child-not-terminal' && c.id === P12_CHILD), 'named child in suspension').toBe(true);
  });
}, { timeout: 120000 });

test('p12-missing-list: a waiting child absent from background_tasks still suspends the parent', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p12ml', P12_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P12_WORKER);
    writeSuccessLog(run.log);

    // Synthetic edit of one recorded payload: the resumed child is stripped
    // from the worker stop's background_tasks. The child is still mid-run in
    // the ledger, so absence from the list is not proof (B F1).
    const outcomes = await replay({
      probe: 'p12', worker: P12_WORKER, sessionId: run.sessionId,
      through: 21,
      mutate: (payload, index) => index === 21 && payload.hook_event_name === 'SubagentStop'
        ? { ...payload, background_tasks: (payload.background_tasks ?? []).filter((t) => t.id !== P12_CHILD) }
        : payload
    });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(21), 'worker stop with child absent from list').toBe('suspended');
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.claimed_at, 'not claimed while suspended').toBe(undefined);
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.some((c) => c.kind === 'child-not-terminal' && c.id === P12_CHILD), 'child still named from the ledger').toBe(true);
  });
}, { timeout: 120000 });

async function replayP11(sessionId: string, opts: { workerFile?: string; mutate?: ReplayOpts['mutate'] } = {}) {
  const run = seedRun('p11-' + Math.random().toString(36).slice(2, 8), sessionId);
  await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
  await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P11_WORKER);
  writeSuccessLog(run.log);
  const outcomes = await replay({
    probe: 'p11', worker: P11_WORKER, sessionId: run.sessionId,
    workerTranscript: opts.workerFile !== undefined ? { file: opts.workerFile } : 'recording',
    mutate: opts.mutate
  });
  return { run, byIndex: new Map(outcomes.map((o) => [o.index, o.outcome])) };
}

// The p11 recording carries no host offer evidence: its one tools delta does
// not add SubagentHandback. Permission mode stops being an input, so the
// judged stops behave identically under the recorded default mode and a
// synthetic auto mode (criterion 1; #305's regression shape).
async function expectNotOfferedP11(sessionId: string, opts: { workerFile?: string; mutate?: ReplayOpts['mutate'] } = {}): Promise<void> {
  const { run, byIndex } = await replayP11(sessionId, opts);
  expect(byIndex.get(4), 'worker waiting stop suspends on the child only').toBe('suspended');
  expect(byIndex.get(5), 'child stop is held (no dispatch)').toBe('held');
  expect(byIndex.get(7), 'worker final stop is terminal without a handback').toBe('completed');

  const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
  expect(dispatch?.completed_at !== undefined, 'completed at final stop').toBe(true);
  const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
  expect(conditions.every((c) => c.kind !== 'missing-handback'), 'a worker never offered owes no handback').toBe(true);
  expect(conditions.some((c) => c.kind === 'child-not-terminal' && c.id === P11_CHILD), 'named child in suspension').toBe(true);
  // The judged stop event carries its frozen offer state for the replay.
  const events = ledgerEventsForTest(run.sessionId, P11_WORKER);
  expect(events[events.length - 1]?.offer?.state, 'terminal stop recorded its offer state').toBe('not-offered');
}

test('p11 not-offered, default mode: the waiting stop suspends and the final stop completes', async () => {
  await inTempRoot(async () => {
    await expectNotOfferedP11(P11_SESSION);
  });
}, { timeout: 120000 });

test('p11 not-offered, auto mode: permission mode is not an input to the obligation', async () => {
  await inTempRoot(async () => {
    await expectNotOfferedP11(P11_SESSION, {
      mutate: (payload) => payload.hook_event_name === 'SubagentStop' || payload.hook_event_name === 'Stop'
        ? { ...payload, permission_mode: 'auto' }
        : payload
    });
  });
}, { timeout: 120000 });

test('p11 drain: the held terminal stop completes on receipt under the recorded default mode', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p11-drain', P11_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    writeSuccessLog(run.log);

    // Synthetic event shape: the recorded p11 sequence run without a Skill
    // receipt, so both worker stops are held for binding; the offer-evidence
    // read uses the preserved recording at its readable local copy.
    const workerTranscript = recordingCopy(RECORDED_TRANSCRIPTS[P11_WORKER]);
    const events = readEvents('p11');
    const outcomes: Array<{ index: number; outcome: string | null }> = [];
    for (let i = 0; i < events.length; i += 1) {
      const event = events[i];
      if (event.hook_event_name === 'SubagentStart') {
        handleSubagentStart(event as unknown as Record<string, unknown>);
      } else if (event.hook_event_name === 'PostToolUse') {
        handleLifecyclePosttool(event as unknown as Record<string, unknown>);
      } else if (event.hook_event_name === 'SubagentStop') {
        const recorded = event.agent_id !== undefined ? RECORDED_TRANSCRIPTS[event.agent_id] : undefined;
        const transcript = event.agent_id === P11_WORKER
          ? workerTranscript
          : recorded !== undefined ? recordingCopy(recorded) : event.agent_transcript_path;
        const outcome = await handleSubagentStop({ ...event, agent_transcript_path: transcript } as unknown as Record<string, unknown>);
        outcomes.push({ index: i + 1, outcome });
      }
    }
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(4), 'waiting stop held').toBe('held');
    expect(byIndex.get(7), 'terminal stop held').toBe('held');
    const held = getPendingStops()[P11_SESSION + ':' + P11_WORKER];
    expect(held?.rule_outcome, 'held final stop stored its terminal verdict').toBe('terminal');

    const receipt = runPosttoolReceipt(run.sessionId, run.handoff, run.toolUseId, P11_WORKER);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.claimed_at !== undefined, 'held terminal stop claimed on receipt').toBe(true);
    expect(dispatch?.completed_at !== undefined, 'held terminal stop completed on receipt').toBe(true);
  });
}, { timeout: 120000 });

test('each offer signal alone makes the handback owed (synthetic p11 variants)', async () => {
  // Synthetic: one offer-shaped entry inserted after the first tools delta
  // (entry index 1) in the p11-fork recording copy. p11 stays `default`
  // mode: permission mode no longer feeds the obligation, so the inserted
  // signal alone must be what owes the handback.
  const kinds = ['reminder', 'delta', 'enforce'] as const;
  for (const kind of kinds) {
    await inTempRoot(async () => {
      const file = p11Variant((entries) => entries.splice(2, 0, offerEntry(kind)));
      const { byIndex } = await replayP11(P11_SESSION, { workerFile: file });
      expect(byIndex.get(7), kind + ': offered stop with no handback receipt suspends').toBe('suspended');
    });
  }
  // A SubagentHandback tool_use by the worker with no delivered receipt.
  await inTempRoot(async () => {
    const file = p11Variant((entries) => entries.splice(entries.length - 1, 0, {
      type: 'assistant', agentId: P11_WORKER, sessionId: P11_SESSION,
      message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_synth_offer', name: 'SubagentHandback', input: { message: 'report never delivered' } }] }
    }));
    const { byIndex } = await replayP11(P11_SESSION, { workerFile: file });
    expect(byIndex.get(7), 'tool_use: offered stop with no receipt suspends').toBe('suspended');
  });
  // A later countermand withdraws an earlier offer.
  await inTempRoot(async () => {
    const file = p11Variant((entries) => {
      entries.splice(2, 0, offerEntry('reminder'));
      entries.push(offerEntry('countermand'));
    });
    const { byIndex } = await replayP11(P11_SESSION, { workerFile: file });
    expect(byIndex.get(7), 'countermanded offer owes no handback').toBe('completed');
  });
}, { timeout: 300000 });

// The recorded refusal pair: the worker's own SubagentHandback tool_use and
// the harness's refusal result, copied verbatim from Claude Code session
// b689b695-5ee7-422b-bbeb-ff7594f7056d's subagent recording
// (~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b689b695-5ee7-422b-bbeb-ff7594f7056d/subagents/agent-a73419208ec8e4b07.jsonl
// lines 151-152, recorded 2026-10-06). Never hand-edited.
const REFUSAL_AGENT = 'a73419208ec8e4b07';
const REFUSAL_SESSION = 'b689b695-5ee7-422b-bbeb-ff7594f7056d';

function refusalPair(): Array<Record<string, unknown>> {
  return fs.readFileSync(path.join(FIXTURES, 'transcript-refusal.jsonl'), 'utf8')
    .split('\n').filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

// A labelled synthetic variant of the recorded refusal transcript: the two
// verbatim lines plus caller changes, written to a temp copy.
function refusalVariant(mutate: (entries: Array<Record<string, unknown>>) => void): string {
  const entries = refusalPair();
  mutate(entries);
  const abs = path.join(TEMP_ROOT, '.temp', 'variants', 'refusal-' + Math.random().toString(36).slice(2, 8) + '.jsonl');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n');
  return abs;
}

test('refusal: the recorded refused SubagentHandback resolves not-offered and the stop is terminal', async () => {
  await inTempRoot(async () => {
    const run = seedRun('refusal', REFUSAL_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    recordAgentStart(REFUSAL_SESSION, REFUSAL_AGENT);

    // No dispatch binds this agent, so the judged stop is held; its frozen
    // verdict is the real resolve->judge->ledger chain's answer.
    const outcome = await handleSubagentStop({
      session_id: REFUSAL_SESSION,
      agent_id: REFUSAL_AGENT,
      last_assistant_message: '',
      agent_transcript_path: recordingCopy('transcript-refusal.jsonl'),
      permission_mode: 'default'
    }, 0);
    expect(outcome, 'unbound judged stop is held').toBe('held');
    const held = getPendingStops()[REFUSAL_SESSION + ':' + REFUSAL_AGENT];
    expect(held?.rule_outcome, 'the refused call resolves not-offered: the stop is terminal').toBe('terminal');
    const conditions = (held?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.every((c) => c.kind !== 'missing-handback'), 'a refused call owes no handback').toBe(true);
    const events = ledgerEventsForTest(REFUSAL_SESSION, REFUSAL_AGENT);
    const stops = events.filter((e: any) => e.kind === 'stop');
    expect(stops[stops.length - 1]?.offer?.state, 'stop event freezes the refusal resolution').toBe('not-offered');
  });
}, { timeout: 120000 });

test('refusal: a later advert or call re-offers the handback (synthetic variants)', async () => {
  // The recorded pair alone is the refusal resolution; at base it still
  // resolves offered because the refusal result is not yet a signal.
  const pairOnly = refusalVariant(() => {});
  const resolved = resolveHandbackOffer(pairOnly, REFUSAL_AGENT, REFUSAL_SESSION);
  expect(resolved.state, 'the recorded refusal resolves not-offered').toBe('not-offered');

  // Synthetic: one re-offer signal appended after the verbatim refusal pair.
  const variants: Array<{ name: string; entry: Record<string, unknown> }> = [
    {
      name: 'delta',
      entry: offerEntry('delta', { agentId: REFUSAL_AGENT, sessionId: REFUSAL_SESSION })
    },
    {
      name: 'call',
      entry: {
        type: 'assistant', agentId: REFUSAL_AGENT, sessionId: REFUSAL_SESSION,
        message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_synth_reoffer', name: 'SubagentHandback', input: { message: 'retry report' } }] }
      }
    }
  ];
  for (const { name, entry } of variants) {
    await inTempRoot(async () => {
      const run = seedRun('reoffer-' + name, REFUSAL_SESSION);
      await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
      recordAgentStart(REFUSAL_SESSION, REFUSAL_AGENT);
      const file = refusalVariant((entries) => { entries.push(entry); });
      const outcome = await handleSubagentStop({
        session_id: REFUSAL_SESSION,
        agent_id: REFUSAL_AGENT,
        last_assistant_message: '',
        agent_transcript_path: file,
        permission_mode: 'default'
      }, 0);
      const reoffer = resolveHandbackOffer(file, REFUSAL_AGENT, REFUSAL_SESSION);
      expect(reoffer.state, name + ': the later own signal resolves offered').toBe('offered');
      expect(outcome, name + ': unbound judged stop is held').toBe('held');
      const held = getPendingStops()[REFUSAL_SESSION + ':' + REFUSAL_AGENT];
      expect(held?.rule_outcome, name + ': the later own signal wins').toBe('suspended');
      const conditions = (held?.conditions ?? []) as Array<Record<string, any>>;
      expect(conditions.some((c) => c.kind === 'missing-handback'), name + ': the re-offer owes the handback').toBe(true);
      const events = ledgerEventsForTest(REFUSAL_SESSION, REFUSAL_AGENT);
      const stops = events.filter((e: any) => e.kind === 'stop');
      expect(stops[stops.length - 1]?.offer?.state, name + ': stop event freezes the re-offer').toBe('offered');
    });
  }
}, { timeout: 120000 });

test('refusal: an unrelated refused tool result leaves the offer owed (synthetic variant)', async () => {
  await inTempRoot(async () => {
    const run = seedRun('refusal-unrelated', REFUSAL_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    recordAgentStart(REFUSAL_SESSION, REFUSAL_AGENT);
    // Synthetic: the worker is offered, calls Bash, and that call is refused
    // (success:false). Only a refused SubagentHandback withdraws the offer.
    const file = refusalVariant((entries) => {
      entries.splice(0, entries.length);
      entries.push(
        offerEntry('delta', { agentId: REFUSAL_AGENT, sessionId: REFUSAL_SESSION }),
        {
          type: 'assistant', agentId: REFUSAL_AGENT, sessionId: REFUSAL_SESSION,
          message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_synth_bash', name: 'Bash', input: { command: 'ls' } }] }
        },
        {
          type: 'user', agentId: REFUSAL_AGENT, sessionId: REFUSAL_SESSION,
          toolUseResult: { success: false, message: 'command refused' },
          message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_synth_bash', content: [{ type: 'text', text: '{"success":false,"message":"command refused"}' }] }] }
        }
      );
    });
    const outcome = await handleSubagentStop({
      session_id: REFUSAL_SESSION,
      agent_id: REFUSAL_AGENT,
      last_assistant_message: '',
      agent_transcript_path: file,
      permission_mode: 'default'
    }, 0);
    expect(outcome, 'unbound judged stop is held').toBe('held');
    const held = getPendingStops()[REFUSAL_SESSION + ':' + REFUSAL_AGENT];
    expect(held?.rule_outcome, 'an unrelated refusal never withdraws the offer').toBe('suspended');
    const conditions = (held?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.some((c) => c.kind === 'missing-handback'), 'the offer still owes the handback').toBe(true);
  });
}, { timeout: 120000 });

test('only attributed isMeta entries are offer evidence (synthetic p11 variants)', async () => {
  // Offer text inside an assistant entry is not evidence.
  await inTempRoot(async () => {
    const file = p11Variant((entries) => entries.splice(2, 0, {
      type: 'assistant', agentId: P11_WORKER, sessionId: P11_SESSION,
      message: { role: 'assistant', content: [{ type: 'text', text: '<system-reminder>\nYour final report is delivered through SubagentHandback</system-reminder>' }] }
    }));
    const { byIndex } = await replayP11(P11_SESSION, { workerFile: file });
    expect(byIndex.get(7), 'assistant-carried offer text is not evidence').toBe('completed');
  });
  // Offer text inside a non-meta user entry is not evidence.
  await inTempRoot(async () => {
    const file = p11Variant((entries) => entries.splice(2, 0, {
      type: 'user', agentId: P11_WORKER, sessionId: P11_SESSION,
      message: { role: 'user', content: '<system-reminder>\nYour final report is delivered through SubagentHandback</system-reminder>' }
    }));
    const { byIndex } = await replayP11(P11_SESSION, { workerFile: file });
    expect(byIndex.get(7), 'non-meta user offer text is not evidence').toBe('completed');
  });
  // Signal entries carrying another sessionId or agentId are an attribution
  // failure: the obligation is unknown, never owed and never withdrawn, so
  // the stop stays suspended on unreadable evidence.
  const foreign: Array<{ name: string; entry: Record<string, unknown> }> = [
    { name: 'foreign sessionId reminder', entry: offerEntry('reminder', { sessionId: 'sess-other' }) },
    { name: 'foreign agentId reminder', entry: offerEntry('reminder', { agentId: 'a-foreign' }) },
    { name: 'foreign countermand', entry: offerEntry('countermand', { sessionId: 'sess-other' }) }
  ];
  for (const { name, entry } of foreign) {
    await inTempRoot(async () => {
      const file = p11Variant((entries) => entries.splice(2, 0, entry));
      const { run, byIndex } = await replayP11(P11_SESSION, { workerFile: file });
      expect(byIndex.get(7), name + ' leaves the stop suspended').toBe('suspended');
      const conditions = (getDispatches()[normalizeRepoRelative(run.handoff)]?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
      expect(conditions.some((c) => c.kind === 'offer-unknown'), name + ' reports unreadable offer evidence').toBe(true);
      expect(conditions.every((c) => c.kind !== 'missing-handback'), name + ' never owes the handback').toBe(true);
    });
  }
}, { timeout: 300000 });

test('evidence written after a held stop does not terminalize it (synthetic p11 variant)', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p11-held-offer', P11_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    writeSuccessLog(run.log);

    // Synthetic: the worker's held stop is judged with a reminder already in
    // the transcript; the countermand lands after the hold, before the
    // receipt. The drain must consume the held verdict, not the later file.
    const workerFile = p11Variant((entries) => entries.splice(2, 0, offerEntry('reminder')));
    const events = readEvents('p11');
    const outcomes: Array<{ index: number; outcome: string | null }> = [];
    for (let i = 0; i < events.length; i += 1) {
      const event = events[i];
      if (event.hook_event_name === 'SubagentStart') {
        handleSubagentStart(event as unknown as Record<string, unknown>);
      } else if (event.hook_event_name === 'PostToolUse') {
        handleLifecyclePosttool(event as unknown as Record<string, unknown>);
      } else if (event.hook_event_name === 'SubagentStop') {
        const recorded = event.agent_id !== undefined ? RECORDED_TRANSCRIPTS[event.agent_id] : undefined;
        const transcript = event.agent_id === P11_WORKER
          ? workerFile
          : recorded !== undefined ? recordingCopy(recorded) : event.agent_transcript_path;
        const outcome = await handleSubagentStop({ ...event, agent_transcript_path: transcript } as unknown as Record<string, unknown>);
        outcomes.push({ index: i + 1, outcome });
      }
    }
    const held = getPendingStops()[P11_SESSION + ':' + P11_WORKER];
    expect(held?.rule_outcome, 'held final stop suspended: offered, no handback').toBe('suspended');

    // The countermand lands after the hold: the drain never re-reads it.
    fs.appendFileSync(workerFile, JSON.stringify(offerEntry('countermand')) + '\n');
    const receipt = runPosttoolReceipt(run.sessionId, run.handoff, run.toolUseId, P11_WORKER);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.completed_at, 'later evidence never terminalizes the held stop').toBe(undefined);
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.some((c) => c.kind === 'missing-handback'), 'held suspension moved to the record').toBe(true);
  });
}, { timeout: 120000 });

test('a stop without a readable worker transcript suspends on unknown offer evidence', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p11-missing-tx', P11_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P11_WORKER);
    writeSuccessLog(run.log);

    // Recorded child sequence; the final worker stop omits
    // agent_transcript_path entirely (synthetic field absence: the host
    // always sends it, so a missing path means evidence cannot be judged).
    const events = readEvents('p11');
    const outcomes: Array<{ index: number; outcome: string | null }> = [];
    for (let i = 0; i < events.length; i += 1) {
      const event = events[i];
      if (event.hook_event_name === 'SubagentStart') {
        handleSubagentStart(event as unknown as Record<string, unknown>);
      } else if (event.hook_event_name === 'PostToolUse') {
        handleLifecyclePosttool(event as unknown as Record<string, unknown>);
      } else if (event.hook_event_name === 'SubagentStop') {
        const recorded = event.agent_id !== undefined ? RECORDED_TRANSCRIPTS[event.agent_id] : undefined;
        const transcript = event.agent_id === P11_WORKER
          ? (i + 1 === 7 ? undefined : recordingCopy(RECORDED_TRANSCRIPTS[P11_WORKER]))
          : recorded !== undefined ? recordingCopy(recorded) : event.agent_transcript_path;
        const payload: Record<string, unknown> = { ...event };
        if (transcript === undefined) delete payload.agent_transcript_path;
        else payload.agent_transcript_path = transcript;
        const outcome = await handleSubagentStop(payload);
        outcomes.push({ index: i + 1, outcome });
      }
    }
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(7), 'unreadable offer evidence keeps the stop suspended').toBe('suspended');
    const conditions = (getDispatches()[normalizeRepoRelative(run.handoff)]?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.some((c) => c.kind === 'offer-unknown'), 'named unreadable evidence').toBe(true);
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.completed_at, 'never completed').toBe(undefined);
  });
}, { timeout: 120000 });

test('drain: a held waiting stop leaves the record open when its receipt arrives', async () => {
  await inTempRoot(async () => {
    // The replayed session is the recorded p6 session id so offer evidence
    // attributes correctly (transcript entries stamp it).
    const run = seedRun('drain-wait', P6_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    writeSuccessLog(run.log);

    // Replay p6 events 1..5 (worker start, child start, agent launch, main
    // Stop, worker waiting stop) with no Skill receipt bound: the stop is
    // held for the receipt, not completed. The worker stop reads the
    // preserved p6 recording at its readable local copy.
    const events = readEvents('p6');
    const workerTranscript = recordingCopy(RECORDED_TRANSCRIPTS[P6_WORKER]);
    for (let i = 0; i < 5; i += 1) {
      const event = events[i] as FixtureEvent;
      if (event.hook_event_name === 'SubagentStart') handleSubagentStart(event as unknown as Record<string, unknown>);
      else if (event.hook_event_name === 'PostToolUse') handleLifecyclePosttool(event as unknown as Record<string, unknown>);
      else if (event.hook_event_name === 'SubagentStop') {
        const outcome = await handleSubagentStop({ ...event, agent_transcript_path: workerTranscript } as unknown as Record<string, unknown>);
        expect(outcome, 'waiting stop held for receipt').toBe('held');
      }
    }
    expect(getPendingStops()[run.sessionId + ':' + P6_WORKER]?.rule_outcome, 'held stop stored its verdict').toBe('suspended');

    const receipt = runPosttoolReceipt(run.sessionId, run.handoff, run.toolUseId, P6_WORKER);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.claimed_at, 'held waiting stop leaves record unclaimed').toBe(undefined);
    expect(dispatch?.completed_at, 'held waiting stop leaves record open').toBe(undefined);
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.length > 0, 'suspension moved onto the record').toBe(true);
  });
}, { timeout: 120000 });

test('drain: a held terminal stop completes with the same handback report a live stop would use', async () => {
  await inTempRoot(async () => {
    const run = seedRun('drain-terminal', P10_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    writeSuccessLog(run.log);

    // Replay all p10 events 1..8 (through the worker's terminal stop) with no
    // Skill receipt bound: each worker stop is held; the last one is terminal.
    // The worker stops read the preserved p10 recording at its local copy.
    const events = readEvents('p10');
    const workerTranscript = recordingCopy(RECORDED_TRANSCRIPTS[P10_WORKER]);
    for (let i = 0; i < 8; i += 1) {
      const event = events[i] as FixtureEvent;
      if (event.hook_event_name === 'SubagentStart') handleSubagentStart(event as unknown as Record<string, unknown>);
      else if (event.hook_event_name === 'PostToolUse') handleLifecyclePosttool(event as unknown as Record<string, unknown>);
      else if (event.hook_event_name === 'SubagentStop') {
        const outcome = await handleSubagentStop({ ...event, agent_transcript_path: workerTranscript } as unknown as Record<string, unknown>);
        expect(outcome, `stop ${i + 1} held for receipt`).toBe('held');
      }
    }
    const held = getPendingStops()[run.sessionId + ':' + P10_WORKER];
    expect(held?.rule_outcome, 'held terminal stop stored terminal verdict').toBe('terminal');

    const receipt = runPosttoolReceipt(run.sessionId, run.handoff, run.toolUseId, P10_WORKER);
    expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.claimed_at !== undefined, 'held terminal stop claimed on receipt').toBe(true);
    expect(dispatch?.completed_at !== undefined, 'held terminal stop completed on receipt').toBe(true);
    const records = readEvidenceRecords();
    expect(records.length, 'one evidence record from the drain').toBe(1);
    expect(records[0].source, 'drained stop stamps the early-stop source').toBe('early-stop');
  });
}, { timeout: 120000 });

test('drain: a resumed worker stays open when its start shares the stop timestamp or precedes the hold write', async () => {
  const scenarios: readonly string[] = ['same-millisecond', 'before-hold'];
  for (const scenario of scenarios) {
    await inTempRoot(async () => {
      const run: RunCtx = seedRun('drain-resumed-' + scenario, P10_SESSION);
      await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
      writeSuccessLog(run.log);
      await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, through: 8 });
      const held: import('../infrastructure/hook-state-core').PendingSkillStop = getPendingStops()[run.sessionId + ':' + P10_WORKER];
      expect(held.rule_outcome).toBe('terminal');

      // Synthetic timing on the recorded stop/resume pattern (p12): force
      // equal timestamps or a resume between the stop and hold mutations.
      recordAgentStart(run.sessionId, P10_WORKER, held.received_at);
      if (scenario === 'before-hold') {
        holdPendingStop(run.sessionId, P10_WORKER, held.last_assistant_message, held, held.received_at + 1);
      }

      const receipt: ReturnType<typeof spawnSync> = runPosttoolReceipt(run.sessionId, run.handoff, run.toolUseId, P10_WORKER);
      expect(receipt.status, scenario + ': ' + receipt.stderr).toBe(0);
      const dispatch: import('../infrastructure/hook-state-core').SkillDispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
      expect(dispatch.claimed_at, scenario).toBe(undefined);
      expect(dispatch.completed_at, scenario).toBe(undefined);
      expect(readEvidenceRecords().length, scenario).toBe(0);
    });
  }
}, { timeout: 120000 });

test('effort: p6 and p10 unmodified transcripts verify on the handback-result tail with stop_reason null', async () => {
  await inTempRoot(async () => {
    const meta = {
      session_id: 'sess', skill: 's', worker: null, handoff_path: null,
      tool_use_id: 'tu', agent_id: null, source: 'subagentstop' as const, supersedes: null
    };
    const cases = [
      { probe: 'p6', agentId: 'a4d074602992e0d9f', sessionId: P6_SESSION },
      { probe: 'p10', agentId: 'a9d813455d4e72a30', sessionId: P10_SESSION }
    ];
    for (const c of cases) {
      const record = buildForkEvidence({ model: 'claude-haiku-5-5', effort: 'medium' }, {
        kind: 'fork',
        transcriptPath: path.join(FIXTURES, `transcript-${c.probe}-fork.jsonl`),
        agentId: c.agentId,
        sessionId: c.sessionId,
        lastAssistantMessage: ''
      }, meta);
      expect(record.status, c.probe + ' handback tail verifies with null stop_reason').toBe('verified');
    }
  });
}, { timeout: 30000 });

test('effort: p11 and p12 unmodified transcripts verify on last-message equality', async () => {
  await inTempRoot(async () => {
    const meta = {
      session_id: 'sess', skill: 's', worker: null, handoff_path: null,
      tool_use_id: 'tu', agent_id: null, source: 'subagentstop' as const, supersedes: null
    };
    const cases = [
      { probe: 'p11', agentId: P11_WORKER, sessionId: P11_SESSION, last: 'FORK-DONE' },
      { probe: 'p12', agentId: P12_WORKER, sessionId: P12_SESSION, last: endingText('p12') }
    ];
    for (const c of cases) {
      const record = buildForkEvidence({ model: 'claude-haiku-5-5', effort: 'medium' }, {
        kind: 'fork',
        transcriptPath: path.join(FIXTURES, `transcript-${c.probe}-fork.jsonl`),
        agentId: c.agentId,
        sessionId: c.sessionId,
        lastAssistantMessage: c.last
      }, meta);
      expect(record.status, c.probe + ' last-message equality verifies').toBe('verified');
    }
  });
}, { timeout: 30000 });

test('effort: a transcript cut before its last entry stays unverified; a model mismatch still refuses', async () => {
  await inTempRoot(async () => {
    const meta = {
      session_id: 'sess', skill: 's', worker: null, handoff_path: null,
      tool_use_id: 'tu', agent_id: null, source: 'subagentstop' as const, supersedes: null
    };
    // Synthetic: p6 transcript minus its two final lines (handback tool_use
    // and result) — the run did not arrive.
    const cut = path.join(TEMP_ROOT, '.temp', 'p6-cut.jsonl');
    const lines = fs.readFileSync(path.join(FIXTURES, 'transcript-p6-fork.jsonl'), 'utf8').split('\n').filter((l) => l.trim() !== '');
    fs.mkdirSync(path.dirname(cut), { recursive: true });
    fs.writeFileSync(cut, lines.slice(0, -2).join('\n') + '\n');
    const cutRecord = buildForkEvidence({ model: 'claude-haiku-5-5', effort: 'medium' }, {
      kind: 'fork', transcriptPath: cut, agentId: 'a4d074602992e0d9f', sessionId: P6_SESSION,
      lastAssistantMessage: ''
    }, meta);
    expect(cutRecord.status, 'cut transcript unverified').toBe('unverified');

    const mismatch = buildForkEvidence({ model: 'claude-opus-4-5', effort: 'medium' }, {
      kind: 'fork',
      transcriptPath: path.join(FIXTURES, 'transcript-p6-fork.jsonl'),
      agentId: 'a4d074602992e0d9f', sessionId: P6_SESSION, lastAssistantMessage: ''
    }, meta);
    expect(mismatch.status, 'model mismatch still refused').toBe('mismatch');
  });
}, { timeout: 30000 });

test('halt: a HALT: or status:failed inside the successful handback report blocks the completion with that reason', async () => {
  await inTempRoot(async () => {
    const run = seedRun('halt', P12_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P12_WORKER);
    writeSuccessLog(run.log);

    // Synthetic value on the recorded event: the worker's successful
    // handback (event 20) reports HALT:/status:failed. The later refused
    // child handback (event 19) stays refused and never replaces it; the
    // terminal stop's recorded last_assistant_message is ''.
    const outcomes = await replay({
      probe: 'p12', worker: P12_WORKER, sessionId: run.sessionId,
      // Synthetic worker transcript: the completer must reach the HALT
      // branch, and the preserved recordings predate delivery fingerprints
      // (they block on context-delivery first). Synthetic, labelled.
      workerTranscript: 'synthetic', ending: { kind: 'text' },
      mutate: (payload, index) => index === 20 && payload.hook_event_name === 'PostToolUse'
        ? { ...payload, tool_input: { message: 'HALT: MISSING_INPUT: [scope]\nstatus: failed' } }
        : payload
    });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(24), 'terminal stop ran completion').toBe('completed');
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    const evidence = String(dispatch?.failure_evidence ?? '');
    expect(evidence, 'HALT in the handback report blocks with its reason').toMatch(/HALT: MISSING_INPUT|status: failed/i);
    expect(dispatch?.completed_at !== undefined, 'blocked completion still finalizes').toBe(true);
  });
}, { timeout: 120000 });

test('late-stop: a worker stop after the record completed changes nothing', async () => {
  await inTempRoot(async () => {
    const run = seedRun('late', P10_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P10_WORKER);
    writeSuccessLog(run.log);

    await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId });
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    const completedAt = dispatch?.completed_at;
    expect(completedAt !== undefined, 'completed').toBe(true);
    const evidenceCount = readEvidenceRecords().length;

    // The late stop carries the worker transcript path like every real
    // SubagentStop; an absent path would suspend on unreadable offer
    // evidence (criterion 6).
    const late = await handleSubagentStop({
      session_id: run.sessionId, agent_id: P10_WORKER, last_assistant_message: '',
      agent_transcript_path: recordingCopy(RECORDED_TRANSCRIPTS[P10_WORKER]),
      permission_mode: 'auto'
    });
    expect(late, 'late stop after completion').toBe('completed');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.completed_at, 'completed_at unchanged').toBe(completedAt);
    expect(readEvidenceRecords().length, 'no second evidence record').toBe(evidenceCount);
  });
}, { timeout: 120000 });

test('withdrawn offer: add-then-remove resolves not-offered and the parent stop counts the child terminal', async () => {
  await inTempRoot(async () => {
    // Synthetic: the offer delta lands early in the recorded p11 worker run
    // and the harness withdrawal delta follows it with no call between
    // (issue #342 shape); the committed fixture is never modified.
    const file = p11Variant((entries) => entries.splice(2, 0, offerEntry('delta'), offerEntry('remove')));
    await expectNotOfferedP11(P11_SESSION, { workerFile: file });
  });
}, { timeout: 120000 });

test('withdrawn offer: signal order and attribution in resolveHandbackOffer', async () => {
  await inTempRoot(async () => {
    const variant = (name: string, mutate: (entries: Array<Record<string, unknown>>) => void): string => {
      const entries = refusalPair();
      mutate(entries);
      const abs = path.join(TEMP_ROOT, '.temp', 'variants', 'withdrawn-' + name + '-' + Math.random().toString(36).slice(2, 8) + '.jsonl');
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n');
      return abs;
    };
    const ids = { agentId: REFUSAL_AGENT, sessionId: REFUSAL_SESSION };

    // The core withdrawal case: an own addition then an own removal with no
    // call resolves not-offered; a lone own removal does the same.
    const addThenRemove = variant('add-remove', (entries) => entries.splice(0, entries.length, offerEntry('delta', ids), offerEntry('remove', ids)));
    expect(resolveHandbackOffer(addThenRemove, REFUSAL_AGENT, REFUSAL_SESSION).state,
      'own addition then own removal resolves not-offered').toBe('not-offered');
    const removeOnly = variant('remove-only', (entries) => entries.splice(0, entries.length, offerEntry('remove', ids)));
    expect(resolveHandbackOffer(removeOnly, REFUSAL_AGENT, REFUSAL_SESSION).state,
      'a lone own removal resolves not-offered').toBe('not-offered');

    // A removal attributed to another agent is signal-shaped but not ours:
    // the obligation is unknown, never owed and never withdrawn.
    const foreignRemove = variant('foreign-remove', (entries) => entries.splice(0, entries.length,
      offerEntry('delta', ids), offerEntry('remove', { agentId: 'a-foreign', sessionId: REFUSAL_SESSION })));
    expect(resolveHandbackOffer(foreignRemove, REFUSAL_AGENT, REFUSAL_SESSION).state,
      'an unattributed removal resolves unknown').toBe('unknown');

    // Latest own signal still wins in both directions.
    const addRemoveAdd = variant('add-remove-add', (entries) => entries.splice(0, entries.length,
      offerEntry('delta', ids), offerEntry('remove', ids), offerEntry('delta', ids)));
    expect(resolveHandbackOffer(addRemoveAdd, REFUSAL_AGENT, REFUSAL_SESSION).state,
      'add, remove, add resolves offered').toBe('offered');
    const addRemoveRefused = variant('add-remove-refused', (entries) => entries.splice(0, 0, offerEntry('delta', ids), offerEntry('remove', ids)));
    expect(resolveHandbackOffer(addRemoveRefused, REFUSAL_AGENT, REFUSAL_SESSION).state,
      'add, remove, then the own call\'s refused result resolves not-offered').toBe('not-offered');

    // One delta naming SubagentHandback in both addedNames and removedNames
    // is offered (the recorded re-add shape).
    const bothNames = variant('both-names', (entries) => entries.splice(0, entries.length, offerEntry('both', ids)));
    expect(resolveHandbackOffer(bothNames, REFUSAL_AGENT, REFUSAL_SESSION).state,
      'a both-names delta resolves offered').toBe('offered');

    // A delta whose removedNames is missing, not an array, or names only
    // other tools is no signal: the earlier offer stands.
    const malformed: Array<{ name: string; removedNames: unknown; addedNames?: unknown }> = [
      { name: 'missing', removedNames: undefined },
      { name: 'non-array', removedNames: 'SubagentHandback' },
      { name: 'other-tools', removedNames: ['SomeOtherTool'] }
    ];
    for (const { name, removedNames } of malformed) {
      const file = variant('malformed-' + name, (entries) => entries.splice(0, entries.length,
        offerEntry('delta', ids),
        { type: 'attachment', agentId: REFUSAL_AGENT, sessionId: REFUSAL_SESSION, attachment: { type: 'deferred_tools_delta', addedNames: [], removedNames } }));
      expect(resolveHandbackOffer(file, REFUSAL_AGENT, REFUSAL_SESSION).state,
        'removedNames ' + name + ' changes nothing: offered stands').toBe('offered');
    }
  });
}, { timeout: 120000 });

test('withdrawn offer: an already-stuck run closes on new child-then-parent stops, never rewriting frozen events', async () => {
  // The pre-fix shape (issue #342): child and parent stops judged suspended
  // with the offer frozen offered, reproduced by add-only transcripts — at
  // base the corrected code resolves the same offered the pre-fix code froze,
  // since a stopped worker's transcript never shrinks. Recovery resumes each
  // agent bottom-up: the child's new stop sees the appended removal delta,
  // then the parent's new stop sees its own withdrawal or its own recorded
  // handback.
  const RECHECK = path.join(SOURCE_ROOT, '.claude', 'hooks', 'scripts', 'recheck-completion.ts');
  const SESSION = 'w1thdrawn-recheck-0000-0000-000000000003';
  const PARENT = 'aW1thdrawnParent03';
  const CHILD = 'aW1thdrawnChild03';
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const eventSummary = (agent: string) =>
    (ledgerEventsForTest(SESSION, agent))
      .map((e: any) => `${e.kind}:${e.outcome ?? ''}:${e.offer?.state ?? ''}`);

  for (const parentRecovery of ['removal', 'handback'] as const) {
    await inTempRoot(async () => {
      const run = seedRun('stuck-' + parentRecovery, SESSION);
      await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
      await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, PARENT);
      writeSuccessLog(run.log);

      const childTx = path.join(TEMP_ROOT, '.temp', 'transcripts', SESSION, 'agent-' + CHILD + '.jsonl');
      const parentTx = path.join(TEMP_ROOT, '.temp', 'transcripts', SESSION, 'agent-' + PARENT + '.jsonl');
      offerTranscript(childTx, CHILD, SESSION, [offerEntry('delta', { agentId: CHILD, sessionId: SESSION })], 'CHILD-WAIT');
      offerTranscript(parentTx, PARENT, SESSION, [offerEntry('delta', { agentId: PARENT, sessionId: SESSION })], 'PARENT-DONE');

      handleSubagentStart({ session_id: SESSION, agent_id: PARENT } as unknown as Record<string, unknown>);
      handleLifecyclePosttool({
        session_id: SESSION, agent_id: PARENT, tool_name: 'Agent', tool_use_id: 'toolu_stuck_launch',
        tool_response: { isAsync: true, status: 'async_launched', agentId: CHILD }
      } as unknown as Record<string, unknown>);
      handleSubagentStart({ session_id: SESSION, agent_id: CHILD } as unknown as Record<string, unknown>);

      const childFirst = await handleSubagentStop({
        session_id: SESSION, agent_id: CHILD, last_assistant_message: 'CHILD-WAIT',
        agent_transcript_path: childTx
      }, 0);
      await sleep(5);
      const parentFirst = await handleSubagentStop({
        session_id: SESSION, agent_id: PARENT, last_assistant_message: 'waiting on ' + CHILD,
        agent_transcript_path: parentTx
      }, 0);
      expect(childFirst, 'child first stop is held').toBe('held');
      expect(parentFirst, 'parent first stop suspends').toBe('suspended');
      const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
      const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
      expect(conditions.some((c) => c.kind === 'missing-handback'), parentRecovery + ': parent froze the missing handback').toBe(true);
      expect(conditions.some((c) => c.kind === 'child-not-terminal' && c.id === CHILD), parentRecovery + ': parent froze the waiting child').toBe(true);
      const childLedger = ledgerEventsForTest(SESSION, CHILD);
      const parentLedger = ledgerEventsForTest(SESSION, PARENT);
      expect(childLedger[childLedger.length - 1]?.offer?.state, parentRecovery + ': child stop froze offered').toBe('offered');
      expect(childLedger[childLedger.length - 1]?.outcome, parentRecovery + ': child stop froze suspended').toBe('suspended');
      expect(parentLedger[parentLedger.length - 1]?.offer?.state, parentRecovery + ': parent stop froze offered').toBe('offered');
      expect(parentLedger[parentLedger.length - 1]?.outcome, parentRecovery + ': parent stop froze suspended').toBe('suspended');
      const childBefore = eventSummary(CHILD);
      const parentBefore = eventSummary(PARENT);

      // The stuck run stays unresolved under the real recheck script and no
      // recorded stop event is rewritten.
      const stuck = spawnSync('bun', [RECHECK, '--step', SKILL, '--session', SESSION,
        '--window', dispatch.window_key, '--opened_at', String(dispatch.opened_at)], {
        cwd: TEMP_ROOT, encoding: 'utf8', timeout: 15000,
        env: {
          ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true',
          TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec')
        }
      });
      expect(stuck.status, parentRecovery + ': recheck on frozen stops stays unresolved: ' + stuck.stderr).toBe(1);
      expect(stuck.stdout, parentRecovery + ': recheck reports unresolved').toContain('unresolved');
      expect(eventSummary(CHILD), parentRecovery + ': recheck rewrote no child event').toEqual(childBefore);
      expect(eventSummary(PARENT), parentRecovery + ': recheck rewrote no parent event').toEqual(parentBefore);

      // The child resumes and stops again: the appended removal delta is the
      // latest own signal, so the new stop is terminal.
      handleSubagentStart({ session_id: SESSION, agent_id: CHILD } as unknown as Record<string, unknown>);
      fs.appendFileSync(childTx, JSON.stringify(offerEntry('remove', { agentId: CHILD, sessionId: SESSION })) + '\n');
      await sleep(5);
      const childSecond = await handleSubagentStop({
        session_id: SESSION, agent_id: CHILD, last_assistant_message: 'CHILD-WAIT',
        agent_transcript_path: childTx
      }, 0);
      expect(childSecond, parentRecovery + ': child second stop is held (unbound)').toBe('held');
      const childStops = (ledgerEventsForTest(SESSION, CHILD))
        .filter((e: any) => e.kind === 'stop');
      expect(childStops[childStops.length - 1]?.outcome, parentRecovery + ': child second stop judged terminal under the withdrawal').toBe('terminal');
      expect(childStops[childStops.length - 1]?.offer?.state, parentRecovery + ': child second stop froze not-offered').toBe('not-offered');

      // The parent resumes and stops again under its own evidence: the same
      // withdrawal delta, or its own SubagentHandback call plus the harness
      // success receipt (which also lands the ledger handback).
      handleSubagentStart({ session_id: SESSION, agent_id: PARENT } as unknown as Record<string, unknown>);
      if (parentRecovery === 'removal') {
        fs.appendFileSync(parentTx, JSON.stringify(offerEntry('remove', { agentId: PARENT, sessionId: SESSION })) + '\n');
      } else {
        const callId = 'toolu_stuck_handback';
        fs.appendFileSync(parentTx,
          JSON.stringify({
            type: 'assistant', agentId: PARENT, sessionId: SESSION, version: '2.1.302', effort: 'medium',
            message: { role: 'assistant', model: 'claude-haiku-5-5', stop_reason: null, content: [{ type: 'tool_use', id: callId, name: 'SubagentHandback', input: { message: 'PARENT-DONE report' } }] }
          }) + '\n' +
          JSON.stringify({
            type: 'user', agentId: PARENT, sessionId: SESSION,
            toolUseResult: { success: true, message: 'Report delivered to your caller.' }, toolEndsTurn: true,
            message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: callId, content: [{ type: 'text', text: '{"success":true,"message":"Report delivered to your caller."}' }] }] }
          }) + '\n');
        handleLifecyclePosttool({
          session_id: SESSION, agent_id: PARENT, tool_name: 'SubagentHandback', tool_use_id: callId,
          tool_input: { message: 'PARENT-DONE report' }, tool_response: { success: true, message: 'Report delivered to your caller.' }
        } as unknown as Record<string, unknown>);
      }
      await sleep(5);
      const parentSecond = await handleSubagentStop({
        session_id: SESSION, agent_id: PARENT, last_assistant_message: 'PARENT-DONE',
        agent_transcript_path: parentTx
      }, 0);
      expect(parentSecond, parentRecovery + ': parent second stop completes the dispatch').toBe('completed');
      expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.completed_at,
        parentRecovery + ': dispatch completed').not.toBe(undefined);

      // No earlier stop event is rewritten: both ledgers are the recorded
      // prefix plus appended resume and stop events only.
      expect(eventSummary(CHILD).slice(0, childBefore.length), parentRecovery + ': child events unchanged').toEqual(childBefore);
      expect(eventSummary(PARENT).slice(0, parentBefore.length), parentRecovery + ': parent events unchanged').toEqual(parentBefore);
    });
  }
}, { timeout: 120000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
