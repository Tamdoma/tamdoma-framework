import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { forkPromptEntry } from './harness/paged-prompt';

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
  '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill for fork terminal stop"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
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
const { buildForkEvidence } = require('../infrastructure/effort-evidence') as typeof import('../infrastructure/effort-evidence');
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
        role: 'assistant', model: 'claude-opus-5-5', stop_reason: null,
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
        role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn',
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
  ending: { kind: 'handback' } | { kind: 'text' };
  // Emit only events 1..N (1-based).
  through?: number;
  // Rewrite any payload before its handler runs.
  mutate?: (payload: FixtureEvent, index: number) => FixtureEvent;
}

// Replays the recorded sequence through the real hook handlers. The Skill
// receipt itself is seeded in-process (seedForkedBinding); lifecycle and
// stop events run through the new handlers and handleSubagentStop.
async function replay(opts: ReplayOpts): Promise<Array<{ index: number; outcome: string | null }>> {
  const events = readEvents(opts.probe);
  const outcomes: Array<{ index: number; outcome: string | null }> = [];
  const through = opts.through ?? events.length;
  const transcriptDir = path.join(TEMP_ROOT, '.temp', 'transcripts', opts.sessionId);
  const workerTranscript = path.join(transcriptDir, 'agent-' + opts.worker + '.jsonl');
  writeSyntheticForkTranscript(workerTranscript, opts.worker, opts.sessionId,
    opts.ending.kind === 'handback' ? { kind: 'handback' } : { kind: 'text', text: endingText(opts.probe) });
  for (let i = 0; i < events.length && i < through; i += 1) {
    const index = i + 1;
    let event: FixtureEvent = {
      ...events[i],
      session_id: opts.sessionId,
      transcript_path: path.join(transcriptDir, 'main.jsonl')
    };
    if (event.agent_id === opts.worker && event.agent_transcript_path !== undefined) {
      event = { ...event, agent_transcript_path: workerTranscript };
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
const P6_SESSION = 'sess-p6';
const P10_WORKER = 'a9d813455d4e72a30';
const P10_SESSION = 'sess-p10';
const P11_WORKER = 'a9a24f469cc5a6436';
const P11_CHILD = 'a84eb7241b0786234';
const P11_SESSION = 'sess-p11';
const P12_WORKER = 'a51b1a3611114e9dc';
const P12_CHILD = 'ad2ef0edec8c32125';
const P12_SESSION = 'sess-p12';

// Real session ids stamped inside the unmodified probe transcripts, needed
// for the effort-evidence cases which read them verbatim.
const P6_TX_SESSION = 'f86e6ffc-1ae7-4475-a6a6-e68926e31580';
const P10_TX_SESSION = '032b954c-d99d-4317-aee3-d4bfdbeeb404';
const P11_TX_SESSION = '29b4bd70-9565-40a8-9340-b482b28f526d';
const P12_TX_SESSION = 'b0bfca2c-c2c7-4961-b0c1-443b89787492';

console.log('Fork Terminal Stop Tests');
console.log('==================================================\n');

test('p6: auto-mode stops while the child runs or before handback suspend; the stop after handback completes DONE', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p6', P6_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P6_WORKER);
    writeSuccessLog(run.log);

    const outcomes = await replay({ probe: 'p6', worker: P6_WORKER, sessionId: run.sessionId, ending: { kind: 'handback' } });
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
    expect(dispatch?.failure_evidence, 'no killed-run or triage evidence on DONE').toBe(undefined);
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.some((c) => c.kind === 'missing-handback'), 'latest suspension kept its condition').toBe(true);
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

    const outcomes = await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, ending: { kind: 'handback' } });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(4), 'stop while shell b8d6j46tp runs').toBe('suspended');
    expect(byIndex.get(8), 'stop after handback, shell gone').toBe('completed');

    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.completed_at !== undefined, 'completed at terminal stop').toBe(true);
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.some((c) => c.kind === 'shell-running' && c.id === 'b8d6j46tp'), 'named shell in suspension').toBe(true);
  });
}, { timeout: 120000 });

test('p12: a stop while its background child is mid-run suspends; completion follows the child and grandchild terminal stops', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p12', P12_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P12_WORKER);
    writeSuccessLog(run.log);

    const outcomes = await replay({ probe: 'p12', worker: P12_WORKER, sessionId: run.sessionId, ending: { kind: 'text' } });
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
      ending: { kind: 'text' }, through: 21,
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

test('p11: default mode never offers handback; the waiting stop suspends and the final stop completes', async () => {
  await inTempRoot(async () => {
    const run = seedRun('p11', P11_SESSION);
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    await seedForkedBinding(run.handoff, SKILL, run.sessionId, run.toolUseId, P11_WORKER);
    writeSuccessLog(run.log);

    const outcomes = await replay({ probe: 'p11', worker: P11_WORKER, sessionId: run.sessionId, ending: { kind: 'text' } });
    const byIndex = new Map(outcomes.map((o) => [o.index, o.outcome]));
    expect(byIndex.get(4), 'worker waiting stop in default mode').toBe('suspended');
    expect(byIndex.get(5), 'child stop is held (no dispatch)').toBe('held');
    expect(byIndex.get(7), 'worker final stop after log').toBe('completed');

    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.completed_at !== undefined, 'completed at final stop').toBe(true);
    const conditions = (dispatch?.suspended_stop?.conditions ?? []) as Array<Record<string, any>>;
    expect(conditions.every((c) => c.kind !== 'missing-handback'), 'default mode never requires handback').toBe(true);
    expect(conditions.some((c) => c.kind === 'child-not-terminal' && c.id === P11_CHILD), 'named child in suspension').toBe(true);
  });
}, { timeout: 120000 });

test('drain: a held waiting stop leaves the record open when its receipt arrives', async () => {
  await inTempRoot(async () => {
    const run = seedRun('drain-wait', 'sess-drain-wait');
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    writeSuccessLog(run.log);

    // Replay p6 events 1..5 (worker start, child start, agent launch, main
    // Stop, worker waiting stop) with no Skill receipt bound: the stop is
    // held for the receipt, not completed.
    const events = readEvents('p6');
    const transcriptDir = path.join(TEMP_ROOT, '.temp', 'transcripts', run.sessionId);
    const workerTranscript = path.join(transcriptDir, 'agent-' + P6_WORKER + '.jsonl');
    writeSyntheticForkTranscript(workerTranscript, P6_WORKER, run.sessionId, { kind: 'handback' });
    for (let i = 0; i < 5; i += 1) {
      const event = { ...events[i], session_id: run.sessionId } as FixtureEvent;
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
    const run = seedRun('drain-terminal', 'sess-drain-terminal');
    await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
    writeSuccessLog(run.log);

    // Replay all p10 events 1..8 (through the worker's terminal stop) with no
    // Skill receipt bound: each worker stop is held; the last one is terminal.
    const events = readEvents('p10');
    const transcriptDir = path.join(TEMP_ROOT, '.temp', 'transcripts', run.sessionId);
    const workerTranscript = path.join(transcriptDir, 'agent-' + P10_WORKER + '.jsonl');
    writeSyntheticForkTranscript(workerTranscript, P10_WORKER, run.sessionId, { kind: 'handback' });
    for (let i = 0; i < 8; i += 1) {
      const event = { ...events[i], session_id: run.sessionId } as FixtureEvent;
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
      const run: RunCtx = seedRun('drain-resumed-' + scenario, 'sess-drain-resumed-' + scenario);
      await seedAdmission(SKILL, run.handoff, run.sessionId, run.toolUseId);
      writeSuccessLog(run.log);
      await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, ending: { kind: 'handback' }, through: 8 });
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
      { probe: 'p6', agentId: 'a4d074602992e0d9f', sessionId: P6_TX_SESSION },
      { probe: 'p10', agentId: 'a9d813455d4e72a30', sessionId: P10_TX_SESSION }
    ];
    for (const c of cases) {
      const record = buildForkEvidence({ model: 'claude-haiku-5-5', effort: 'medium' }, {
        kind: 'fork',
        transcriptPath: path.join(FIXTURES, `transcript-${c.probe}-fork.jsonl`),
        agentId: c.agentId,
        sessionId: c.sessionId,
        hookEffortLevel: null,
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
      { probe: 'p11', agentId: P11_WORKER, sessionId: P11_TX_SESSION, last: 'FORK-DONE' },
      { probe: 'p12', agentId: P12_WORKER, sessionId: P12_TX_SESSION, last: endingText('p12') }
    ];
    for (const c of cases) {
      const record = buildForkEvidence({ model: 'claude-haiku-5-5', effort: 'medium' }, {
        kind: 'fork',
        transcriptPath: path.join(FIXTURES, `transcript-${c.probe}-fork.jsonl`),
        agentId: c.agentId,
        sessionId: c.sessionId,
        hookEffortLevel: null,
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
      kind: 'fork', transcriptPath: cut, agentId: 'a4d074602992e0d9f', sessionId: P6_TX_SESSION,
      hookEffortLevel: null, lastAssistantMessage: ''
    }, meta);
    expect(cutRecord.status, 'cut transcript unverified').toBe('unverified');

    const mismatch = buildForkEvidence({ model: 'claude-opus-4-5', effort: 'medium' }, {
      kind: 'fork',
      transcriptPath: path.join(FIXTURES, 'transcript-p6-fork.jsonl'),
      agentId: 'a4d074602992e0d9f', sessionId: P6_TX_SESSION, hookEffortLevel: null, lastAssistantMessage: ''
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
      probe: 'p12', worker: P12_WORKER, sessionId: run.sessionId, ending: { kind: 'text' },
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

    await replay({ probe: 'p10', worker: P10_WORKER, sessionId: run.sessionId, ending: { kind: 'handback' } });
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    const completedAt = dispatch?.completed_at;
    expect(completedAt !== undefined, 'completed').toBe(true);
    const evidenceCount = readEvidenceRecords().length;

    const late = await handleSubagentStop({
      session_id: run.sessionId, agent_id: P10_WORKER, last_assistant_message: '',
      permission_mode: 'auto'
    });
    expect(late, 'late stop after completion').toBe('completed');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.completed_at, 'completed_at unchanged').toBe(completedAt);
    expect(readEvidenceRecords().length, 'no second evidence record').toBe(evidenceCount);
  });
}, { timeout: 120000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
