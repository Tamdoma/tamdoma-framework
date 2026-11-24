import { afterAll, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { forkPromptEntry } from './harness/paged-prompt';
import { convertForTest, ledgerAgentDir } from './harness/ledger-harness';

/**
 * subagent-stop-handler Test
 *
 * In-process coverage of subagentstop-skill.ts's exported handleSubagentStop:
 * held/completed/noop outcomes, dispatch completion state, evidence records
 * and pending-stop bookkeeping, driven by seeded hook state instead of one
 * spawned bun process per case. Admission and receipt binding are seeded
 * through the same exported state writers the spawned hooks call
 * (openDeclaredOutputAuthority, bindDispatchAgent, claimSlotDispatch,
 * stampDispatchForked). Spawned contract runs (drain wiring, receipt
 * binding, taskstop matching, failure-hook text, userprompt dedup, the
 * verification-gate-pass print) stay in subagent-stop-completion.test.ts.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'subagent-stop-handler-'));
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

const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths');
const { handleSubagentStop } = require('../posttool/subagentstop-skill');
const {
  invalidateCache,
  readHookState,
  mutateHookStateStrict
} = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  bindDispatchAgent,
  claimSlotDispatch,
  DECLARED_OUTPUT_WINDOW_TTL_MS,
  recordHandback,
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
const effortFailureRule = require('../infrastructure/enforcement/rules/verification-gate-failure').default as typeof import('../infrastructure/enforcement/rules/verification-gate-failure').default;

function clearStateArtifacts(): void {
  const leaseFilePath = path.join(STATE_DIR, 'session-lease.json');
  for (const filePath of [LOCK_PATH, TEMP_PATH, STATE_PATH, BACKUP_PATH, EVIDENCE_PATH, DECISIONS_PATH, leaseFilePath, leaseFilePath + '.lock']) {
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

function getSlotDispatches(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).slot_dispatches || {};
}

function getEffortFailures(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).effort_failures || {};
}

function getDeferredProgressions(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).deferred_progressions || {};
}

function stepCommits(): string[] {
  return readState().step_commits ?? [];
}

function readEvidenceRecords(): Array<Record<string, any>> {
  if (!fs.existsSync(EVIDENCE_PATH)) return [];
  return fs.readFileSync(EVIDENCE_PATH, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, any>);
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

// The worker's closing exchange in recorded transcripts: the handback call
// and its successful tool_ends_turn result. Completeness proofs read the
// last attributed entry, not stop_reason.
function handbackTailEntries(agentId: string, sessionId: string, opts: { effort?: string; model?: string } = {}): Array<Record<string, unknown>> {
  const toolUseId = 'toolu_handback';
  return [
    { type: 'assistant', agentId, sessionId, version: '2.1.280', effort: opts.effort ?? 'medium', message: { role: 'assistant', model: opts.model ?? 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: toolUseId, name: 'SubagentHandback', input: { message: 'DONE' } }] } },
    { type: 'user', agentId, sessionId, toolUseResult: { success: true, message: 'Handback delivered to parent' }, toolEndsTurn: true, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: 'Handback delivered to parent' }] } }
  ];
}

function writeForkTranscript(filePath: string, agentId: string, sessionId: string, entries: Array<Record<string, unknown>>): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lines = [JSON.stringify(forkPromptEntry(agentId, sessionId)), ...entries.map((entry) => JSON.stringify({
    type: 'assistant',
    agentId,
    sessionId,
    version: '2.1.280',
    effort: 'medium',
    message: { role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: 'worker output' }], ...entry },
    ...entry
  }))];
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

function writeVerifiedForkTranscript(filePath: string, agentId: string, sessionId: string, blocks: number = 1): void {
  const entries: Array<Record<string, unknown>> = [];
  for (let i = 0; i < blocks; i += 1) {
    entries.push({ stop_reason: i === blocks - 1 ? 'end_turn' : null });
  }
  writeForkTranscript(filePath, agentId, sessionId, [...entries, ...handbackTailEntries(agentId, sessionId)]);
}

// Seeds the state the spawned pretool writes: the session lease take that
// lease-scoped admission performs, then the declared-output window plus its
// dispatch record. openDeclaredOutputAuthority is the exported pretool
// helper itself, so the admission record keeps its exact shape.
async function seedAdmission(invokedSkill: string, handoffPath: string, sessionId: string, toolUseId?: string): Promise<void> {
  const parsed = parseHandoffFile(handoffPath);
  if (parsed === null) throw new Error('seedAdmission: unparseable handoff ' + handoffPath);
  const admission = await withLeaseAdmission(sessionId, leaseNow(), async () => {
    openDeclaredOutputAuthority(handoffPath, parsed.handoff, {
      sessionId,
      toolUseId,
      skillName: invokedSkill
    });
    return { decision: 'allow' } as const;
  });
  if (admission.status !== 'owner') throw new Error('seedAdmission lease refused: ' + admission.reason);
}

// Seeds what the spawned forked receipt writes: the lease-owner-checked agent
// binding, forked stamp and the launch pin. bindDispatchAgent is the exported posttool binding call.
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

// A completed pretool+receipt pair for the plain handoff skill, seeded
// in-process; only the SubagentStop call itself remains to run.
async function seedForkedRun(label: string): Promise<StopRun> {
  const { handoff, log } = pathsFor(label);
  const sessionId = 'sess-' + label;
  const toolUseId = 'tu-' + label;
  const agentId = 'a1';
  writeHandoff(handoff, log, 'stop-' + label);
  removeLog(log);
  await seedAdmission(SKILL, handoff, sessionId, toolUseId);
  await seedForkedBinding(handoff, SKILL, sessionId, toolUseId, agentId);
  return { handoff, log, sessionId, toolUseId, agentId };
}

const EFFORT_SLOT = 'meta-batch-slot-9';
const EFFORT_WORKER = 'test-effort-worker';
const EFFORT_GATED_WORKER = 'test-effort-gated';

const POSITIONAL_SKILL = 'test-positional-pin';
const POSITIONAL_ARGS = 'status --all';

function ensureEffortSkill(skillName: string): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', skillName, 'SKILL.md'),
    '---\nname: ' + skillName + '\nversion: \"1.0.0\"\ndescription: \"Effort evidence fixture\"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + skillName + '\n'
  );
}

function ensurePositionalSkill(): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', POSITIONAL_SKILL, 'SKILL.md'),
    '---\nname: ' + POSITIONAL_SKILL + '\nversion: \"1.0.0\"\ndescription: \"Positional pinned fixture\"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: positional\noutput-type: log\n---\n\n# ' + POSITIONAL_SKILL + '\n'
  );
}

function effortPathsFor(label: string): { handoff: string; log: string } {
  return {
    handoff: '/.spec/orchestrator/handoffs/effort-' + label + '.json',
    log: '/.spec/testing/logs/' + EFFORT_WORKER + '/effort-' + label + '.md'
  };
}

function writeSlotHandoff(handoffPath: string, logPath: string, id: string, worker: string): void {
  writeFile(
    path.join(TEMP_ROOT, handoffPath.replace(/^\/+/, '')),
    JSON.stringify({
      $schema: 'handoff-v1',
      id,
      mode: 'direct',
      skill: worker,
      inputs: {},
      outputs: { log_path: logPath, deliverable_dir: '/.spec/orchestrator/deliverables/' + id },
      work: { items: [{ unit_id: 'u1', unit_type: 'service-page' }] },
      user_confirmation: { proceed: true }
    }, null, 2) + '\n'
  );
}

function writeLiveSuccessLog(logPath: string, skill: string): void {
  writeFile(
    path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')),
    '---\nskill: ' + skill + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n'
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

// The seeded equivalent of the spawned pretool+receipt pair for the pinned
// slot fixture: claimed slot, opened window, bound forked dispatch carrying
// the slot's launch pin.
async function seedEffortDispatch(label: string, worker: string = EFFORT_WORKER): Promise<EffortRun> {
  const { handoff, log } = effortPathsFor(label);
  const sessionId = 'sess-effort-' + label;
  const toolUseId = 'tu-effort-' + label;
  const agentId = 'a9effort' + label.replace(/[^a-z0-9]/g, '') + '1';
  writeSlotHandoff(handoff, log, 'effort-' + label, worker);
  removeLog(log);

  claimSlotDispatch({
    session_id: sessionId,
    slot: EFFORT_SLOT,
    handoff_path: handoff,
    tool_use_id: toolUseId
  });
  await seedAdmission(EFFORT_SLOT, handoff, sessionId, toolUseId);
  await seedForkedBinding(handoff, EFFORT_SLOT, sessionId, toolUseId, agentId);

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

console.log('Subagent Stop Handler Tests');
console.log('==================================================\n');

test('a stop for a session with no dispatches does not throw and leaves no dispatch state', async () => {
  setRepoRootOverride(TEMP_ROOT);
  try {
    clearStateArtifacts();
    const outcome = await handleSubagentStop({ session_id: 'sess-none', agent_id: 'agent-none' });
    expect(['held', 'noop']).toContain(outcome);
    invalidateCache();
    const state = readHookState(true);
    expect(state.skill_dispatches ?? {}).toEqual({});
  } finally {
    resetRepoRootCache();
  }
}, { timeout: 30000 });

test('a stop payload missing session or agent id is a noop and writes nothing', async () => {
  await inTempRoot(async () => {
    expect(await handleSubagentStop({})).toBe('noop');
    expect(await handleSubagentStop({ session_id: 'sess-noagent' })).toBe('noop');
    expect(await handleSubagentStop({ agent_id: 'a-nosession' })).toBe('noop');
    expect(getPendingStops()).toEqual({});
    expect(getDispatches()).toEqual({});
  });
}, { timeout: 30000 });

test('2b: SubagentStop closes its own window, sibling stays open', async () => {
  await inTempRoot(async () => {
    const first = pathsFor('sibling-a');
    const second = pathsFor('sibling-b');
    const sessionId = 'sess-sibling';
    writeHandoff(first.handoff, first.log, 'stop-sibling-a');
    writeHandoff(second.handoff, second.log, 'stop-sibling-b');
    removeLog(first.log);
    removeLog(second.log);

    await seedAdmission(SKILL, first.handoff, sessionId, 'tu-sib-a');
    await seedAdmission(SKILL, second.handoff, sessionId, 'tu-sib-b');
    await seedForkedBinding(first.handoff, SKILL, sessionId, 'tu-sib-a', 'a1');
    await seedForkedBinding(second.handoff, SKILL, sessionId, 'tu-sib-b', 'a2');

    writeSuccessLog(first.log);

    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-sibling-a.jsonl');
    writeVerifiedForkTranscript(forkTranscript, 'a1', sessionId);
    // The transcript ends on the delivered handback, so its receipt lands
    // on the ledger before the stop (the offer rule would suspend an
    // offered worker without one).
    recordHandback(sessionId, 'a1', 'toolu_sib_handback', 'DONE');
    const outcome = await handleSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE\nLog: /' + first.log.replace(/^\/+/, '') + '\nCoverage: complete', agent_transcript_path: forkTranscript });
    expect(outcome, 'stop outcome').toBe('completed');

    expect(windowOpen(first.handoff), 'completed window closed').toBe(false);
    expect(windowOpen(second.handoff), 'sibling window stays open').toBe(true);
    const dispatches = getDispatches();
    const done = dispatches[normalizeRepoRelative(first.handoff)];
    const live = dispatches[normalizeRepoRelative(second.handoff)];
    expect(done?.claimed_at !== undefined, 'completed dispatch claimed').toBe(true);
    expect(done?.completed_at !== undefined, 'completed dispatch completed').toBe(true);
    expect(live?.claimed_at, 'sibling dispatch unclaimed').toBe(undefined);
    expectProgressed(first.handoff);
  });
}, { timeout: 30000 });

test('2d: duplicated SubagentStop is a no-op', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('dupe');
    writeSuccessLog(run.log);

    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-dupe.jsonl');
    writeVerifiedForkTranscript(forkTranscript, 'a1', run.sessionId);
    recordHandback(run.sessionId, 'a1', 'toolu_dupe_handback', 'DONE');
    const first = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
    expect(first, 'first stop outcome').toBe('completed');
    const completedAt = getDispatches()[normalizeRepoRelative(run.handoff)]?.completed_at;
    const commitsAfterFirst = stepCommits();
    expect(completedAt !== undefined, 'first stop completes').toBe(true);
    expectProgressed(run.handoff);

    const second = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'a1', last_assistant_message: 'DONE' });
    expect(second, 'second stop outcome').toBe('completed');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.completed_at, 'completed_at unchanged').toBe(completedAt);
    expect(stepCommits(), 'no second progression').toEqual(commitsAfterFirst);
    expect(windowOpen(run.handoff), 'window stays closed').toBe(false);
  });
}, { timeout: 30000 });

test('2e: unknown agent stop held and prunes after TTL', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('unknown');

    const foreign = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'ghost', last_assistant_message: 'DONE' });
    expect(foreign, 'foreign stop outcome').toBe('held');
    expect(windowOpen(run.handoff), 'no window closed for unknown agent').toBe(true);
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.claimed_at, 'no dispatch claimed').toBe(undefined);
    expect(getPendingStops()[run.sessionId + ':ghost'] !== undefined, 'foreign stop held').toBe(true);

    mutateHookStateStrict((state: Record<string, any>) => {
      const stops = state.pending_skill_stops as Record<string, any> | undefined;
      if (stops && stops[run.sessionId + ':ghost']) {
        stops[run.sessionId + ':ghost'].received_at = Date.now() - DECLARED_OUTPUT_WINDOW_TTL_MS - 1000;
      }
    });
    const sweep = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'ghost-2', last_assistant_message: 'DONE' });
    expect(sweep, 'sweep stop outcome').toBe('held');
    expect(getPendingStops()[run.sessionId + ':ghost'], 'expired held stop pruned').toBe(undefined);
  });
}, { timeout: 30000 });

test('2f: stop with no log is non-success', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('nolog');
    const commitsBefore = stepCommits();

    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-nolog.jsonl');
    writeVerifiedForkTranscript(forkTranscript, 'a1', run.sessionId);
    recordHandback(run.sessionId, 'a1', 'toolu_nolog_handback', 'DONE');
    const outcome = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'a1', last_assistant_message: 'worker killed', agent_transcript_path: forkTranscript });
    expect(outcome, 'stop outcome').toBe('completed');

    expect(windowOpen(run.handoff), 'killed run closes window').toBe(false);
    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.claimed_at !== undefined, 'killed run claimed').toBe(true);
    expect(dispatch?.failure_evidence, 'killed run records non-success evidence').toMatch(/killed run/);
    expect(stepCommits(), 'killed run does not progress').toEqual(commitsBefore);
  });
}, { timeout: 30000 });

test('2g: residue log plus HALT evidence vetoes progression', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('veto');
    writeResidueLog(run.log);
    const commitsBefore = stepCommits();

    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-veto.jsonl');
    writeVerifiedForkTranscript(forkTranscript, 'a1', run.sessionId);
    // The delivered handback report carries the HALT the veto reads.
    recordHandback(run.sessionId, 'a1', 'toolu_veto_handback', 'HALT: MISSING_INPUT: [scope]\nstatus: failed');
    const outcome = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'a1', last_assistant_message: 'HALT: MISSING_INPUT: [scope]\nstatus: failed', agent_transcript_path: forkTranscript });
    expect(outcome, 'stop outcome').toBe('completed');

    expect(windowOpen(run.handoff), 'vetoed run closes window').toBe(false);
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.claimed_at !== undefined, 'vetoed run claimed').toBe(true);
    const halted = readState().pending_halt !== undefined;
    const noGrowth = stepCommits().length === commitsBefore.length;
    expect(halted || noGrowth, 'veto sets pending_halt or skips progression').toBe(true);
  });
}, { timeout: 30000 });

test('delivery-a: persisted first prompt records failure and skips progression', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('delivery-persisted');
    writeSuccessLog(run.log);

    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-delivery-persisted.jsonl');
    fs.mkdirSync(path.dirname(forkTranscript), { recursive: true });
    fs.writeFileSync(forkTranscript, [
      JSON.stringify({ type: 'user', isSidechain: true, agentId: 'a1', sessionId: run.sessionId, message: { role: 'user', content: '<persisted-output>\nOutput too large (39KB). Full output saved to: /tmp/x.txt\n</persisted-output>' } }),
      JSON.stringify({ type: 'assistant', agentId: 'a1', sessionId: run.sessionId, version: '2.1.280', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'worker output' }] } }),
      ...handbackTailEntries('a1', run.sessionId).map((entry) => JSON.stringify(entry))
    ].join('\n') + '\n', 'utf8');
    recordHandback(run.sessionId, 'a1', 'toolu_persisted_handback', 'DONE');
    const startedAt = Date.now();
    const outcome = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
    const elapsedMs = Date.now() - startedAt;
    expect(outcome, 'stop outcome').toBe('completed');
    expect(elapsedMs, 'failing check finishes inside the hook timeout').toBeLessThan(8000);

    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.failure_evidence, 'persisted delivery evidence recorded').toMatch(/^context-delivery persisted/);
    expect(dispatch?.claimed_at !== undefined, 'dispatch claimed').toBe(true);
    expect(dispatch?.completed_at !== undefined, 'dispatch finalized').toBe(true);
    expect(windowOpen(run.handoff), 'failed delivery still closes the window').toBe(false);
    expect(stepCommits(), 'failed delivery does not progress').toEqual([]);
  });
}, { timeout: 30000 });

test('delivery-b: unreadable fork transcript records transcript-unreadable', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('delivery-unreadable');
    writeSuccessLog(run.log);

    // A readable transcript with no entries resolves not-offered and the
    // delivery check reports it transcript-unreadable; a missing path is
    // unreadable offer evidence and suspends instead (contract pinned by
    // the missing-transcript stop test).
    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-unreadable.jsonl');
    fs.mkdirSync(path.dirname(forkTranscript), { recursive: true });
    fs.writeFileSync(forkTranscript, '');
    const outcome = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
    expect(outcome, 'stop outcome').toBe('completed');

    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.failure_evidence, 'missing transcript records unreadable').toMatch(/^context-delivery transcript-unreadable/);
    expect(dispatch?.completed_at !== undefined, 'dispatch finalized').toBe(true);
    expect(windowOpen(run.handoff), 'window closed').toBe(false);
    expect(stepCommits(), 'failed delivery does not progress').toEqual([]);
  });
}, { timeout: 30000 });

// unreadable offer evidence suspends even after a delivered handback
{
  const variants: Array<{
    name: string;
    write?: (run: EffortRun) => void;
    path?: (run: EffortRun) => string | null;
  }> = [
    {
      name: 'unparseable line',
      write: (run) => {
        writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
        fs.writeFileSync(run.forkTranscript, 'null\n' + fs.readFileSync(run.forkTranscript, 'utf8'));
      }
    },
    {
      name: 'missing transcript file',
      path: (run) => run.forkTranscript + '.never-written'
    },
    {
      name: 'absent transcript path',
      path: () => null
    },
    {
      name: 'foreign-attributed offer signal',
      write: (run) => {
        writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
        fs.appendFileSync(run.forkTranscript, JSON.stringify({
          type: 'user', isMeta: true, agentId: 'a-foreign', sessionId: 'sess-foreign',
          message: { role: 'user', content: '<system-reminder>\nYour final report is delivered through SubagentHandback</system-reminder>' }
        }) + '\n');
      }
    }
  ];
  for (const variant of variants) {
    test(`a delivered handback cannot terminalize ${variant.name}`, async () => {
      await inTempRoot(async () => {
        ensureEffortSkill(EFFORT_SLOT);
        ensureEffortSkill(EFFORT_WORKER);
        const run = await seedEffortDispatch('offer-unknown-' + variant.name);
        if (variant.write) variant.write(run);
        const transcriptPath = variant.path ? variant.path(run) : run.forkTranscript;
        writeLiveSuccessLog(run.log, EFFORT_WORKER);
        // The worker's handback is on the ledger; criterion 6 still suspends
        // the stop while the offer evidence stays unreadable.
        recordHandback(run.sessionId, run.agentId, 'toolu_corrupt_handback', 'DONE');

        const outcome = await handleSubagentStop({
          session_id: run.sessionId,
          agent_id: run.agentId,
          ...(transcriptPath === null ? {} : { agent_transcript_path: transcriptPath }),
          last_assistant_message: 'DONE'
        }, 100);
        expect(outcome, variant.name).toBe('suspended');
        const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
        expect(dispatch?.completed_at, variant.name).toBeUndefined();
        const conditions = dispatch?.suspended_stop?.conditions as Array<{ kind: string; detail?: string }> | undefined;
        expect(conditions?.[0]?.kind, variant.name).toBe('offer-unknown');
        expect(getSlotDispatches()[run.sessionId + ':' + EFFORT_SLOT], 'slot retained while suspended').toBeDefined();
        expect(windowOpen(run.handoff), 'window stays open').toBe(true);
        expect(stepCommits()).toEqual([]);
        expect(readState().deferred_progressions?.[run.dispatchId]).toBeUndefined();
      });
    }, { timeout: 30000 });
  }
}

test('delivery-d: delivery failure outranks the killed-run text when no log exists', async () => {
  await inTempRoot(async () => {
    const run = await seedForkedRun('delivery-killed');

    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-killed-unreadable.jsonl');
    fs.mkdirSync(path.dirname(forkTranscript), { recursive: true });
    fs.writeFileSync(forkTranscript, '');
    const outcome = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'a1', last_assistant_message: 'worker killed', agent_transcript_path: forkTranscript });
    expect(outcome, 'stop outcome').toBe('completed');

    const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
    expect(dispatch?.failure_evidence, 'delivery reason kept over killed-run text').toMatch(/^context-delivery transcript-unreadable/);
    expect(String(dispatch?.failure_evidence).includes('killed run'), 'killed-run text not recorded').toBe(false);
    expect(dispatch?.completed_at !== undefined, 'dispatch finalized').toBe(true);
    expect(windowOpen(run.handoff), 'window closed').toBe(false);
    expect(stepCommits(), 'does not progress').toEqual([]);
  });
}, { timeout: 30000 });

test('delivery-checkpoint: forked completion with the recorded host reminder arms the checkpoint gate', async () => {
  await inTempRoot(async () => {
    const checkpointBp = 'test-checkpoint-bp';
    const handoff = '/.spec/orchestrator/handoffs/stop-checkpoint.json';
    const log = '/.spec/testing/logs/' + SKILL + '/stop-checkpoint.md';
    const sessionId = 'sess-checkpoint';
    const toolUseId = 'tu-checkpoint';

    // Blueprint fixtures: a global package holding one blueprint whose first
    // phase is checkpoint: true; state.md enters it before the dispatch opens.
    writeFile(path.join(TEMP_ROOT, '.claude', 'workspaces', 'global', 'manifest.yaml'),
      'name: global\nscope: global\ndefault_artifact_root: null\ndefault_planning_root: .spec/workspaces/global/\n');
    writeFile(path.join(TEMP_ROOT, '.claude', 'workspaces', 'global', 'blueprints', checkpointBp + '.md'),
      '---\nname: ' + checkpointBp + '\nversion: \"1.0.0\"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: host-reminder-test/\nplanning_root: .spec/workspaces/global/\nphases:\n  - name: phase-a\n    skill: ' + SKILL + '\n    checkpoint: true\n  - name: phase-b\n    skill: ' + SKILL + '\n    checkpoint: false\n---\n\n# fixture blueprint\n');
    writeFile(path.join(STATE_DIR, 'state.md'),
      '---\nmode: blueprint\nblueprint: ' + checkpointBp + '\nworkflow_state: ready\nphase: phase-a\ncurrent_phase_index: 0\nphase_entered_at: 1000\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n');

    writeFile(
      path.join(TEMP_ROOT, handoff.replace(/^\/+/, '')),
      JSON.stringify({
        $schema: 'handoff-v1',
        id: 'stop-checkpoint',
        mode: 'blueprint',
        blueprint: checkpointBp,
        phase: 'phase-a',
        skill: SKILL,
        objective: 'prove host reminder does not break checkpoint delivery',
        inputs: {},
        outputs: { log_path: log },
        user_confirmation: { proceed: true }
      }, null, 2) + '\n'
    );
    removeLog(log);

    await seedAdmission(SKILL, handoff, sessionId, toolUseId);
    await seedForkedBinding(handoff, SKILL, sessionId, toolUseId, 'a1');
    writeSuccessLog(log);

    // The fork transcript carries the recorded 2.1.274 host reminder between the
    // skill-injected prompt and the first assistant entry (the #225 shape); only
    // agentId/sessionId are rebound to this run.
    const reminder = JSON.parse(
      fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'context-delivery', 'host-reminder-entry.jsonl'), 'utf8').trim()
    ) as Record<string, unknown>;
    reminder.agentId = 'a1';
    reminder.sessionId = sessionId;
    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-checkpoint.jsonl');
    fs.mkdirSync(path.dirname(forkTranscript), { recursive: true });
    fs.writeFileSync(forkTranscript, [
      JSON.stringify(forkPromptEntry('a1', sessionId)),
      JSON.stringify(reminder),
      JSON.stringify({
        type: 'assistant', agentId: 'a1', sessionId, version: '2.1.280', effort: 'medium',
        message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'worker output' }] }
      }),
      ...handbackTailEntries('a1', sessionId).map((entry) => JSON.stringify(entry))
    ].join('\n') + '\n', 'utf8');
    recordHandback(sessionId, 'a1', 'toolu_checkpoint_handback', 'DONE');

    const outcome = await handleSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
    expect(outcome, 'stop outcome').toBe('completed');

    const gate = readState().checkpoint_gate;
    expect(gate?.phase, 'checkpoint gate armed for phase-a').toBe('phase-a');
    expect(gate?.status, 'gate awaiting user').toBe('awaiting_user');
    const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
    expect(dispatch?.claimed_at !== undefined, 'dispatch claimed').toBe(true);
    expect(dispatch?.completed_at !== undefined, 'dispatch completed').toBe(true);
    expect(String(dispatch?.failure_evidence ?? ''), 'no context-delivery failure evidence').not.toMatch(/^context-delivery/);
    expect(windowOpen(handoff), 'window closed').toBe(false);
  });
}, { timeout: 30000 });

test('effort-a: verified fork records verified evidence and releases the slot', async () => {
  await inTempRoot(async () => {
    ensureEffortSkill(EFFORT_SLOT);
    ensureEffortSkill(EFFORT_WORKER);
    const run = await seedEffortDispatch('verified');
    writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
    writeLiveSuccessLog(run.log, EFFORT_WORKER);
    // The transcript ends on the delivered handback; its receipt is on the
    // ledger before the stop (the offer rule suspends an offered worker
    // without it).
    recordHandback(run.sessionId, run.agentId, 'toolu_a_handback', 'DONE');

    const outcome = await handleSubagentStop({
      session_id: run.sessionId,
      agent_id: run.agentId,
      last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
      agent_transcript_path: run.forkTranscript,
      effort: { level: 'medium' }
    });
    expect(outcome, 'stop outcome').toBe('completed');

    const record = expectSingleEvidence(run);
    expect(record.status).toBe('verified');
    expect(record.dispatch_kind).toBe('fork');
    expect(record.source).toBe('subagentstop');
    expect(record.transcript_path).toBe(run.forkTranscript);
    expect(record.observed.assistant_messages).toBe(2);
    expectSlotReleased(run);
    expect(windowOpen(run.handoff), 'verified fork closes window').toBe(false);
    expect(getEffortFailures(), 'verified fork writes no failure').toEqual({});
    expectProgressed(run.handoff);
  });
}, { timeout: 30000 });

test('effort-b: multi-block verified fork records one verified record', async () => {
  await inTempRoot(async () => {
    ensureEffortSkill(EFFORT_SLOT);
    ensureEffortSkill(EFFORT_WORKER);
    const run = await seedEffortDispatch('multiblock');
    writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId, 3);
    writeLiveSuccessLog(run.log, EFFORT_WORKER);
    recordHandback(run.sessionId, run.agentId, 'toolu_b_handback', 'DONE');

    const outcome = await handleSubagentStop({
      session_id: run.sessionId,
      agent_id: run.agentId,
      last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
      agent_transcript_path: run.forkTranscript,
      effort: { level: 'medium' }
    });
    expect(outcome, 'stop outcome').toBe('completed');

    const record = expectSingleEvidence(run);
    expect(record.status).toBe('verified');
    expect(record.observed.assistant_messages).toBe(4);
    expect(record.observed.models).toEqual(['claude-opus-5-5', 'claude-opus-5-5', 'claude-opus-5-5', 'claude-opus-5-5']);
    expectSlotReleased(run);
    expectProgressed(run.handoff);
  });
}, { timeout: 30000 });

test('effort-c: effort mismatch records mismatch, writes failure, defers the progression and releases the slot', async () => {
  await inTempRoot(async () => {
    ensureEffortSkill(EFFORT_SLOT);
    ensureEffortSkill(EFFORT_WORKER);
    const run = await seedEffortDispatch('mismatch');
    writeForkTranscript(run.forkTranscript, run.agentId, run.sessionId, [{ effort: 'high', stop_reason: 'end_turn' }, ...handbackTailEntries(run.agentId, run.sessionId, { effort: 'high' })]);
    writeLiveSuccessLog(run.log, EFFORT_WORKER);
    recordHandback(run.sessionId, run.agentId, 'toolu_c_handback', 'DONE');
    const commitsBefore = stepCommits();

    const outcome = await handleSubagentStop({
      session_id: run.sessionId,
      agent_id: run.agentId,
      last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
      agent_transcript_path: run.forkTranscript,
      effort: { level: 'medium' }
    });
    expect(outcome, 'stop outcome').toBe('completed');

    const record = expectSingleEvidence(run);
    expect(record.status).toBe('mismatch');
    expect(record.reason).toBe('effort-mismatch');
    expect(record.observed.efforts).toEqual(['high', 'high']);
    expect(getEffortFailures()[run.dispatchId]?.status, 'mismatch writes effort failure').toBe('mismatch');
    // A mismatch defers like unverified: the stored stop message re-judges
    // the transcript tail at the re-read without a rerun.
    expect(getDeferredProgressions()[run.dispatchId]?.logPath, 'mismatch defers the progression').toBe(run.log);
    expect(getDeferredProgressions()[run.dispatchId]?.last_assistant_message, 'the deferral carries the stop message').toContain('DONE');
    expectSlotReleased(run);
    expect(stepCommits(), 'mismatch does not progress').toEqual(commitsBefore);
  });
}, { timeout: 30000 });

test('effort-d: empty fork transcript resolves not-offered and completes unverified without deferred progression', async () => {
  await inTempRoot(async () => {
    ensureEffortSkill(EFFORT_SLOT);
    ensureEffortSkill(EFFORT_WORKER);
    const run = await seedEffortDispatch('empty-offer');
    writeLiveSuccessLog(run.log, EFFORT_WORKER);
    const commitsBefore = stepCommits();

    // The worker transcript is readable but carries no offer evidence and
    // no assistant entries at all: a not-offered worker ends on plain text,
    // which records unverified without deferring progression, the same
    // contract the missing-transcript variant pinned. (A missing path is
    // unreadable offer evidence: the stop suspends instead; the
    // suspended-on-unknown contract is pinned by the replay tests.)
    fs.mkdirSync(path.dirname(run.forkTranscript), { recursive: true });
    fs.writeFileSync(run.forkTranscript, '');
    const outcome = await handleSubagentStop({
      session_id: run.sessionId,
      agent_id: run.agentId,
      last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
      agent_transcript_path: run.forkTranscript,
      effort: { level: 'medium' }
    }, 100);
    expect(outcome, 'stop outcome').toBe('completed');

    const record = expectSingleEvidence(run);
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('no-assistant-entries');
    expect(getEffortFailures()[run.dispatchId], 'unverified writes no effort failure').toBe(undefined);
    expect(getDeferredProgressions()[run.dispatchId], 'failed delivery defers nothing').toBeUndefined();
    expectSlotReleased(run);
    expect(stepCommits(), 'unverified does not progress').toEqual(commitsBefore);
  });
}, { timeout: 30000 });

test('repair B-F2: a known not-offered stop waits for its closing transcript entry', async () => {
  await inTempRoot(async () => {
    ensureEffortSkill(EFFORT_SLOT);
    ensureEffortSkill(EFFORT_WORKER);
    const run = await seedEffortDispatch('arriving-tail');
    writeForkTranscript(run.forkTranscript, run.agentId, run.sessionId, [{ stop_reason: 'tool_use' }]);
    writeLiveSuccessLog(run.log, EFFORT_WORKER);
    const closingEntry: Record<string, unknown> = {
      type: 'assistant', agentId: run.agentId, sessionId: run.sessionId,
      version: '2.1.280', effort: 'medium',
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'DONE' }] }
    };
    const closer = Bun.spawn(['bun', '-e',
      'setTimeout(() => require("fs").appendFileSync(' + JSON.stringify(run.forkTranscript) + ', ' + JSON.stringify(JSON.stringify(closingEntry) + '\n') + '), 300);'
    ], { stdout: 'ignore', stderr: 'pipe' });

    const outcome = await handleSubagentStop({
      session_id: run.sessionId,
      agent_id: run.agentId,
      last_assistant_message: 'DONE',
      agent_transcript_path: run.forkTranscript,
      effort: { level: 'medium' }
    }, 2000);
    const record = expectSingleEvidence(run);
    expect(await closer.exited, await new Response(closer.stderr).text()).toBe(0);
    expect(outcome).toBe('completed');
    expect(record.status).toBe('verified');
    expect(getDeferredProgressions()[run.dispatchId]).toBeUndefined();
    expectSlotReleased(run);
  });
}, { timeout: 30000 });

test('effort-e: lagging fork transcript records unverified after the wait', async () => {
  await inTempRoot(async () => {
    ensureEffortSkill(EFFORT_SLOT);
    ensureEffortSkill(EFFORT_WORKER);
    const run = await seedEffortDispatch('lagging');
    writeForkTranscript(run.forkTranscript, run.agentId, run.sessionId, [{ stop_reason: 'tool_use' }]);
    writeLiveSuccessLog(run.log, EFFORT_WORKER);
    const commitsBefore = stepCommits();

    const outcome = await handleSubagentStop({
      session_id: run.sessionId,
      agent_id: run.agentId,
      last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
      agent_transcript_path: run.forkTranscript,
      effort: { level: 'medium' }
    }, 100);
    expect(outcome, 'stop outcome').toBe('completed');

    const record = expectSingleEvidence(run);
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('incomplete-transcript');
    expect(getEffortFailures()[run.dispatchId], 'unverified writes no effort failure').toBe(undefined);
    expect(getDeferredProgressions()[run.dispatchId]?.logPath, 'lagging transcript defers progression').toBe(run.log);
    expectSlotReleased(run);
    expect(stepCommits(), 'lagging transcript does not progress').toEqual(commitsBefore);
  });
}, { timeout: 60000 });

test('effort-f: killed worker with no log still records evidence and releases the slot', async () => {
  await inTempRoot(async () => {
    ensureEffortSkill(EFFORT_SLOT);
    ensureEffortSkill(EFFORT_WORKER);
    const run = await seedEffortDispatch('killed');
    writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
    recordHandback(run.sessionId, run.agentId, 'toolu_killed_handback', 'DONE');
    const commitsBefore = stepCommits();

    const outcome = await handleSubagentStop({
      session_id: run.sessionId,
      agent_id: run.agentId,
      last_assistant_message: 'worker killed',
      agent_transcript_path: run.forkTranscript,
      effort: { level: 'medium' }
    });
    expect(outcome, 'stop outcome').toBe('completed');

    const record = expectSingleEvidence(run);
    expect(record.status).toBe('verified');
    expect(windowOpen(run.handoff), 'killed run closes window').toBe(false);
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.claimed_at !== undefined, 'killed run claimed').toBe(true);
    expect(getEffortFailures(), 'verified killed run writes no failure').toEqual({});
    expect(getDeferredProgressions(), 'killed run defers nothing').toEqual({});
    expectSlotReleased(run);
    expect(stepCommits(), 'killed run does not progress').toEqual(commitsBefore);
  });
}, { timeout: 30000 });

test('effort-o: killed unverified fork with no log leaves only the evidence record', async () => {
  await inTempRoot(async () => {
    ensureEffortSkill(EFFORT_SLOT);
    ensureEffortSkill(EFFORT_WORKER);
    const run = await seedEffortDispatch('killedunv');
    // A readable transcript with no entries resolves not-offered; the
    // completer records unverified evidence and releases the slot. An
    // absent path is unreadable offer evidence and suspends instead.
    fs.mkdirSync(path.dirname(run.forkTranscript), { recursive: true });
    fs.writeFileSync(run.forkTranscript, '');
    const commitsBefore = stepCommits();

    const outcome = await handleSubagentStop({
      session_id: run.sessionId,
      agent_id: run.agentId,
      last_assistant_message: 'worker killed',
      agent_transcript_path: run.forkTranscript,
      effort: { level: 'medium' }
    });
    expect(outcome, 'stop outcome').toBe('completed');

    const record = expectSingleEvidence(run);
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('no-assistant-entries');
    expect(getEffortFailures(), 'killed unverified writes no effort failure').toEqual({});
    expect(getDeferredProgressions(), 'killed run defers nothing').toEqual({});
    expectSlotReleased(run);
    expect(stepCommits(), 'killed run does not progress').toEqual(commitsBefore);
  });
}, { timeout: 30000 });

// A forked positional dispatch record carries no admission window: the
// spawned receipt creates it through bindDispatchAgent on the raw args key.
function seedPositionalDispatch(sessionId: string, toolUseId: string, agentId: string): void {
  const bound = bindDispatchAgent(normalizeRepoRelative(POSITIONAL_ARGS), {
    agent_id: agentId,
    session_id: sessionId,
    skill: POSITIONAL_SKILL,
    tool_use_id: toolUseId,
    expected_pin: getSkillEffortPin(POSITIONAL_SKILL) ?? undefined
  });
  if (bound.status !== 'bound') throw new Error('seedPositionalDispatch rejected: ' + bound.reason);
  stampDispatchForked(normalizeRepoRelative(POSITIONAL_ARGS), true);
}

test('lost-stop c4: a bound worker\'s stop fact file exists before the lease-refresh skip warning with the lock held', async () => {
  // close-lost-stop (#865) criterion 4: the refresh must wait until the
  // stop is recorded. The proof runs in converted (file) mode so the
  // completed write is a fact on disk: the stop event file's mtime is
  // recorded by the filesystem at publish, the WARN's instant by the
  // handler — today the file lands ~5 s after the warning.
  await inTempRoot(async () => {
    const run = await seedForkedRun('lease-order');
    convertForTest();
    writeSuccessLog(run.log);
    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-lease-order.jsonl');
    writeVerifiedForkTranscript(forkTranscript, 'a1', run.sessionId);
    recordHandback(run.sessionId, 'a1', 'toolu_leaseorder_handback', 'DONE');

    // The owner lease is due for a refresh and its lock is held by a
    // foreign process: refreshLease spins on the lock, then warns.
    const leaseFilePath = path.join(STATE_DIR, 'session-lease.json');
    writeFile(leaseFilePath, JSON.stringify({ session_id: run.sessionId, last_seen: leaseNow() - 90_000 }));
    fs.writeFileSync(leaseFilePath + '.lock', '999999');

    let warnAt: number | undefined;
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      if (args.some((arg) => typeof arg === 'string' && arg.includes('Skipped lease refresh: lock acquisition timed out')) && warnAt === undefined) {
        warnAt = Date.now();
      }
      originalError.apply(console, args);
    };
    try {
      await handleSubagentStop({ session_id: run.sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
    } finally {
      console.error = originalError;
    }

    const eventsDir = path.join(ledgerAgentDir(run.sessionId, 'a1'), 'events');
    const stopFiles = fs.readdirSync(eventsDir).filter((name) => name.endsWith('.json'));
    const stopFile = stopFiles
      .map((name) => ({ name, event: JSON.parse(fs.readFileSync(path.join(eventsDir, name), 'utf8')) as { kind: string } }))
      .filter(({ event }) => event.kind === 'stop')
      .map(({ name }) => name)[0];
    expect(stopFile, 'the stop reached the ledger').not.toBeUndefined();
    expect(warnAt, 'the lock-held refresh emitted its skip warning').not.toBeUndefined();
    const stopWrittenAt = fs.statSync(path.join(eventsDir, stopFile)).mtimeMs;
    expect(stopWrittenAt, 'the recorded stop fact precedes the skip warning').toBeLessThanOrEqual(warnAt!);
  });
}, { timeout: 60000 });

test('effort-k: forked positional dispatch records guarded verified evidence', async () => {
  await inTempRoot(async () => {
    ensurePositionalSkill();
    const sessionId = 'sess-pos-fork';
    const agentId = 'a9posfork1';
    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
    writeVerifiedForkTranscript(forkTranscript, agentId, sessionId);

    seedPositionalDispatch(sessionId, 'tu-pos-fork', agentId);
    const dispatch = getDispatches()[normalizeRepoRelative(POSITIONAL_ARGS)];
    expect(dispatch?.expected_pin, 'forked positional record carries the launch pin').toEqual({ model: 'claude-opus-5-5', effort: 'medium' });
    recordHandback(sessionId, agentId, 'toolu_posfork_handback', 'DONE');

    const outcome = await handleSubagentStop({
      session_id: sessionId,
      agent_id: agentId,
      last_assistant_message: 'DONE',
      agent_transcript_path: forkTranscript,
      effort: { level: 'medium' }
    });
    expect(outcome, 'stop outcome').toBe('completed');

    const records = readEvidenceRecords();
    expect(records.length, 'one guarded evidence record').toBe(1);
    expect(records[0].status).toBe('verified');
    expect(records[0].dispatch_kind).toBe('fork');
    expect(records[0].expected).toEqual({ model: 'claude-opus-5-5', effort: 'medium' });
    expect(records[0].agent_id).toBe(agentId);
    expect(getEffortFailures(), 'verified positional fork writes no failure').toEqual({});
  });
}, { timeout: 30000 });

test('effort-l: forked positional dispatch with wrong effort records mismatch and a failure', async () => {
  await inTempRoot(async () => {
    ensurePositionalSkill();
    const sessionId = 'sess-pos-mismatch';
    const agentId = 'a9posmismatch1';
    const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
    writeForkTranscript(forkTranscript, agentId, sessionId, [{ effort: 'high', stop_reason: 'end_turn' }, ...handbackTailEntries(agentId, sessionId, { effort: 'high' })]);

    seedPositionalDispatch(sessionId, 'tu-pos-mismatch', agentId);
    recordHandback(sessionId, agentId, 'toolu_posmm_handback', 'DONE');

    const outcome = await handleSubagentStop({
      session_id: sessionId,
      agent_id: agentId,
      last_assistant_message: 'DONE',
      agent_transcript_path: forkTranscript,
      effort: { level: 'medium' }
    });
    expect(outcome, 'stop outcome').toBe('completed');

    const records = readEvidenceRecords();
    expect(records.length, 'one guarded evidence record').toBe(1);
    expect(records[0].status).toBe('mismatch');
    expect(records[0].reason).toBe('effort-mismatch');
    const dispatchId = sessionId + ':tu-pos-mismatch';
    expect(records[0].dispatch_id).toBe(dispatchId);
    expect(getEffortFailures()[dispatchId]?.status, 'mismatch writes an effort failure').toBe('mismatch');
  });
}, { timeout: 30000 });

test('effort-m: sequential forked positional dispatches with identical args each record evidence', async () => {
  await inTempRoot(async () => {
    ensurePositionalSkill();
    const sessionId = 'sess-pos-seq';
    const agentOne = 'a9posseq1';
    const agentTwo = 'a9posseq2';
    const transcriptOne = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentOne + '.jsonl');
    const transcriptTwo = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentTwo + '.jsonl');
    writeVerifiedForkTranscript(transcriptOne, agentOne, sessionId);
    writeVerifiedForkTranscript(transcriptTwo, agentTwo, sessionId);

    seedPositionalDispatch(sessionId, 'tu-pos-seq-1', agentOne);
    recordHandback(sessionId, agentOne, 'toolu_posseq1_handback', 'DONE');
    expect(await handleSubagentStop({ session_id: sessionId, agent_id: agentOne, last_assistant_message: 'DONE', agent_transcript_path: transcriptOne, effort: { level: 'medium' } }), 'first stop').toBe('completed');
    const first = getDispatches()[normalizeRepoRelative(POSITIONAL_ARGS)];
    expect(first?.claimed_at !== undefined, 'first dispatch claimed').toBe(true);
    expect(first?.completed_at !== undefined, 'first dispatch completed').toBe(true);

    seedPositionalDispatch(sessionId, 'tu-pos-seq-2', agentTwo);
    recordHandback(sessionId, agentTwo, 'toolu_posseq2_handback', 'DONE');
    const rebound = getDispatches()[normalizeRepoRelative(POSITIONAL_ARGS)];
    expect(rebound?.agent_id, 'second dispatch rebinds the window key').toBe(agentTwo);
    expect(rebound?.claimed_at, 'second dispatch record is fresh').toBe(undefined);

    expect(await handleSubagentStop({ session_id: sessionId, agent_id: agentTwo, last_assistant_message: 'DONE', agent_transcript_path: transcriptTwo, effort: { level: 'medium' } }), 'second stop').toBe('completed');

    const records = readEvidenceRecords();
    expect(records.length, 'both sequential dispatches record evidence').toBe(2);
    expect(records[0].agent_id).toBe(agentOne);
    expect(records[1].agent_id).toBe(agentTwo);
    expect(records[1].status).toBe('verified');
    expect(records[0].dispatch_id, 'first dispatch ids by its tool_use_id').toBe(sessionId + ':tu-pos-seq-1');
    expect(records[1].dispatch_id, 'second dispatch ids by its tool_use_id').toBe(sessionId + ':tu-pos-seq-2');
    expect(getDispatches()[normalizeRepoRelative(POSITIONAL_ARGS)]?.completed_at !== undefined, 'second dispatch completed').toBe(true);
  });
}, { timeout: 30000 });

test('effort-n: positional fork mismatch records the skill name and a re-run is allowed', async () => {
  await inTempRoot(async () => {
    ensurePositionalSkill();
    const sessionId = 'sess-pos-rerun';
    const agentOne = 'a9posrerun1';
    const agentTwo = 'a9posrerun2';
    const transcriptOne = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentOne + '.jsonl');
    const transcriptTwo = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentTwo + '.jsonl');
    writeForkTranscript(transcriptOne, agentOne, sessionId, [{ effort: 'high', stop_reason: 'end_turn' }, ...handbackTailEntries(agentOne, sessionId, { effort: 'high' })]);
    writeVerifiedForkTranscript(transcriptTwo, agentTwo, sessionId);

    seedPositionalDispatch(sessionId, 'tu-pos-rerun-1', agentOne);
    recordHandback(sessionId, agentOne, 'toolu_rerun1_handback', 'DONE');
    expect(await handleSubagentStop({ session_id: sessionId, agent_id: agentOne, last_assistant_message: 'DONE', agent_transcript_path: transcriptOne, effort: { level: 'medium' } }), 'first stop').toBe('completed');

    const firstDispatchId = sessionId + ':tu-pos-rerun-1';
    const failure = getEffortFailures()[firstDispatchId];
    expect(failure?.status, 'positional fork mismatch writes an effort failure').toBe('mismatch');
    expect(failure?.skill, 'failure records the real skill name').toBe(POSITIONAL_SKILL);
    expect(failure?.phase, 'failure records the phase').toBe('direct-mode');
    expect(failure?.handoff_path, 'failure records the handoff path').toBe(normalizeRepoRelative(POSITIONAL_ARGS));

    const rerun: import('../types').NormalizedInvocation = {
      tool: 'Skill',
      skillName: POSITIONAL_SKILL,
      skillNameFromText: null,
      subagentType: 'skill',
      taskPrompt: null,
      handoffPath: POSITIONAL_ARGS,
      handoff: null,
      skillPath: null,
      filePath: null,
      content: null,
      model: null,
      command: null,
      raw: {}
    };
    const rerunResult = await effortFailureRule.run(rerun, { phase: 'pre', sessionId });
    expect(rerunResult?.blocks.length ?? -1, 're-run of the same skill, phase and handoff path is allowed').toBe(0);

    seedPositionalDispatch(sessionId, 'tu-pos-rerun-2', agentTwo);
    recordHandback(sessionId, agentTwo, 'toolu_rerun2_handback', 'DONE');
    expect(await handleSubagentStop({ session_id: sessionId, agent_id: agentTwo, last_assistant_message: 'DONE', agent_transcript_path: transcriptTwo, effort: { level: 'medium' } }), 're-run stop').toBe('completed');

    const records = readEvidenceRecords();
    expect(records.length, 'mismatch and verified re-run each record evidence').toBe(2);
    expect(records[0].status).toBe('mismatch');
    expect(records[0].skill).toBe(POSITIONAL_SKILL);
    expect(records[1].status).toBe('verified');
    expect(records[1].dispatch_id).toBe(sessionId + ':tu-pos-rerun-2');
    expect(getEffortFailures(), 'verified re-run clears the mismatch failure').toEqual({});
  });
}, { timeout: 30000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
