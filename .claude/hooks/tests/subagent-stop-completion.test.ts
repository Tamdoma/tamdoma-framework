import { spawnSync } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { forkPromptEntry } from './harness/paged-prompt';
import { afterAll, expect, spyOn, test } from 'bun:test';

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
  '---\nname: ' + SKILL + '\nversion: \"1.0.0\"\ndescription: \"Fixture skill for subagent stop completion\"\nmodel: claude-opus-5-5\neffort: medium\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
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
  setPendingLogRead,
  setPendingLogReadUnlessAcknowledged
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const {
  normalizeRepoRelative
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const effortFailureRule = require('../infrastructure/enforcement/rules/verification-gate-failure').default as typeof import('../infrastructure/enforcement/rules/verification-gate-failure').default;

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

function pendingLogPaths(): string[] {
  const pending = readState().pending_log_reads || {};
  return Object.values(pending).map((entry) => entry.path);
}

function sha256File(logPath: string): string {
  const bytes = fs.readFileSync(path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')));
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

function seedAcknowledgment(logPath: string, hash: string): void {
  mutateHookStateStrict((state: Record<string, any>) => {
    state.read_acknowledgments = state.read_acknowledgments || {};
    state.read_acknowledgments[normalizeRepoRelative(logPath)] = hash;
  });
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

function runPosttoolSync(skillName: string, args: string, toolOutput: string, opts: RunOpts = {}): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: skillName, args: args },
      tool_output: toolOutput,
      session_id: opts.session_id,
      tool_use_id: opts.tool_use_id,
      transcript_path: opts.transcript_path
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

const LIVE_FIXTURE_DIR = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'subagent-stop-completion');

function readLiveFixture(name: string): { json: string; data: Record<string, any> } {
  const json = fs.readFileSync(path.join(LIVE_FIXTURE_DIR, name), 'utf8');
  return { json, data: JSON.parse(json) };
}

function runHookStdin(hookRel: string, stdinJson: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', hookRel)], {
    cwd: TEMP_ROOT,
    input: stdinJson,
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

function ensureLiveSkill(skillName: string): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', skillName, 'SKILL.md'),
    '---\nname: ' + skillName + '\nversion: "1.0.0"\ndescription: "Live replay"\nmodel: claude-opus-5-5\neffort: medium\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + skillName + '\n'
  );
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

function withLiveTranscript(fixture: { json: string; data: Record<string, any> }): string {
  const data = fixture.data;
  const sessionId = data.session_id as string;
  const toolUseId = data.tool_use_id as string | undefined;
  if (toolUseId !== undefined) {
    appendMainTranscriptEntry(sessionId, toolUseId, '2.1.280');
  }
  data.transcript_path = mainTranscriptPath(sessionId);
  return JSON.stringify(data);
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
  writeForkTranscript(filePath, agentId, sessionId, entries);
}

function writeInlineTranscript(name: string, sessionId: string, startToolUseId: string, endToolUseId: string): string {
  const filePath = path.join(TEMP_ROOT, '.temp', 'transcripts', name + '.jsonl');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const entries = [
    { type: 'user', sessionId, isSidechain: false,
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: startToolUseId, content: 'ok' }] } },
    { type: 'assistant', sessionId, version: '2.1.280', effort: 'medium', isSidechain: false,
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn',
        content: [{ type: 'text', text: 'note' }] } },
    { type: 'assistant', sessionId, version: '2.1.280', effort: 'medium', isSidechain: false,
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use',
        content: [{ type: 'tool_use', id: endToolUseId, name: 'Skill', input: {} }] } }
  ];
  fs.writeFileSync(filePath, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n', 'utf8');
  return filePath;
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

function writeLiveHandoff(handoffPath: string, logPath: string, id: string, skill: string): void {
  writeFile(
    path.join(TEMP_ROOT, handoffPath.replace(/^\/+/, '')),
    JSON.stringify({
      $schema: 'handoff-v1',
      id,
      mode: 'direct',
      skill,
      inputs: {},
      outputs: { log_path: logPath },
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
  expect(stepCommits(), 'forked receipt records no step commit').toEqual([]);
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

  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-sibling-a.jsonl');
  writeVerifiedForkTranscript(forkTranscript, 'a1', sessionId);
  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE\nLog: /' + first.log.replace(/^\/+/, '') + '\nCoverage: complete', agent_transcript_path: forkTranscript });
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
  expectProgressed(first.handoff);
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
  const early = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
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
  expectProgressed(handoff);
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

  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-dupe.jsonl');
  writeVerifiedForkTranscript(forkTranscript, 'a1', sessionId);
  const first = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
  expect(first.status, 'first stop exit: ' + first.stderr).toBe(0);
  const completedAt = getDispatches()[normalizeRepoRelative(handoff)]?.completed_at;
  const commitsAfterFirst = stepCommits();
  expect(completedAt !== undefined, 'first stop completes').toBe(true);
  expectProgressed(handoff);

  const second = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE' });
  expect(second.status, 'second stop exit: ' + second.stderr).toBe(0);
  expect(getDispatches()[normalizeRepoRelative(handoff)]?.completed_at, 'completed_at unchanged').toBe(completedAt);
  expect(stepCommits(), 'no second progression').toEqual(commitsAfterFirst);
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
  const commitsBefore = stepCommits();

  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-nolog.jsonl');
  writeVerifiedForkTranscript(forkTranscript, 'a1', sessionId);
  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'worker killed', agent_transcript_path: forkTranscript });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  expect(windowOpen(handoff), 'killed run closes window').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'killed run claimed').toBe(true);
  expect(pendingLogPaths(), 'killed run clears pending entries').toEqual([]);
  expect(stepCommits(), 'killed run does not progress').toEqual(commitsBefore);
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
  const commitsBefore = stepCommits();

  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-veto.jsonl');
  writeVerifiedForkTranscript(forkTranscript, 'a1', sessionId);
  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'HALT: MISSING_INPUT: [scope]\nstatus: failed', agent_transcript_path: forkTranscript });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  expect(windowOpen(handoff), 'vetoed run closes window').toBe(false);
  expect(getDispatches()[normalizeRepoRelative(handoff)]?.claimed_at !== undefined, 'vetoed run claimed').toBe(true);
  expect(pendingLogPaths().some((p) => p.includes('veto')), 'vetoed run records log read').toBe(true);
  const halted = readState().pending_halt !== undefined;
  const noGrowth = stepCommits().length === commitsBefore.length;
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
  expect(dispatch?.failure_evidence, 'plain error text records verbatim').toBe('spawn ENOENT');
  expect(stepCommits(), 'launch failure does not progress').toEqual([]);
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

  const toolUseId2 = 'tu-sync-2';
  const transcript = writeInlineTranscript('sync-inline', sessionId, toolUseId, toolUseId2);
  const done = runPosttoolSync(SKILL, handoff, 'DONE\nLog: /' + log.replace(/^\/+/, '') + '\nCoverage: complete', { session_id: sessionId, tool_use_id: toolUseId, transcript_path: transcript });
  expect(done.status, 'sync completion exit: ' + done.stderr).toBe(0);
  expect(windowOpen(handoff), 'sync return defers until the interval closes').toBe(true);

  const next = pathsFor('sync-next');
  writeHandoff(next.handoff, next.log, 'stop-sync-next');
  removeLog(next.log);
  expect(runPretool(SKILL, next.handoff, { session_id: sessionId, tool_use_id: toolUseId2 }).status, 'next dispatch closes interval').toBe(0);

  expect(windowOpen(handoff), 'sync return closes window').toBe(false);
  expect(pendingLogPaths().some((p) => p.includes('sync')), 'sync return sets pending log read').toBe(true);
  expectProgressed(handoff);
}, { timeout: 120000 });

test('delivery-a: persisted first prompt records failure and skips progression', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('delivery-persisted');
  const sessionId = 'sess-delivery-persisted';
  const toolUseId = 'tu-delivery-persisted';
  writeHandoff(handoff, log, 'stop-delivery-persisted');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);
  writeSuccessLog(log);

  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-delivery-persisted.jsonl');
  fs.mkdirSync(path.dirname(forkTranscript), { recursive: true });
  fs.writeFileSync(forkTranscript, [
    JSON.stringify({ type: 'user', isSidechain: true, agentId: 'a1', sessionId, message: { role: 'user', content: '<persisted-output>\nOutput too large (39KB). Full output saved to: /tmp/x.txt\n</persisted-output>' } }),
    JSON.stringify({ type: 'assistant', agentId: 'a1', sessionId, version: '2.1.280', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'worker output' }] } })
  ].join('\n') + '\n', 'utf8');
  const startedAt = Date.now();
  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
  const elapsedMs = Date.now() - startedAt;
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);
  expect(elapsedMs, 'failing check finishes inside the hook timeout').toBeLessThan(8000);

  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.failure_evidence, 'persisted delivery evidence recorded').toMatch(/^context-delivery persisted/);
  expect(dispatch?.claimed_at !== undefined, 'dispatch claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'dispatch finalized').toBe(true);
  expect(windowOpen(handoff), 'failed delivery still closes the window').toBe(false);
  expect(pendingLogPaths().some((p) => p.includes('delivery-persisted')), 'log still recorded').toBe(true);
  expect(stepCommits(), 'failed delivery does not progress').toEqual([]);
}, { timeout: 120000 });

test('delivery-b: missing transcript path records transcript-unreadable', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('delivery-unreadable');
  const sessionId = 'sess-delivery-unreadable';
  const toolUseId = 'tu-delivery-unreadable';
  writeHandoff(handoff, log, 'stop-delivery-unreadable');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);
  writeSuccessLog(log);

  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE' });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.failure_evidence, 'missing transcript records unreadable').toMatch(/^context-delivery transcript-unreadable/);
  expect(dispatch?.completed_at !== undefined, 'dispatch finalized').toBe(true);
  expect(windowOpen(handoff), 'window closed').toBe(false);
  expect(stepCommits(), 'failed delivery does not progress').toEqual([]);
}, { timeout: 120000 });

test('delivery-c: a thrown check records check-error, never a pass', () => {
  clearStateArtifacts();
  // An unpinned worker keeps the effort recorder off the transcript, so the
  // delivery check is the first transcript reader. The dispatch carries no
  // tool_use_id: the effort guard refuses unpinned skills at admission when
  // the call is attributable, so this invocation omits it.
  const unpinned = 'test-delivery-unpinned';
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', unpinned, 'SKILL.md'),
    '---\nname: ' + unpinned + '\nversion: "1.0.0"\ndescription: "Unpinned handoff fixture"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + unpinned + '\n'
  );
  const handoff = '/.spec/orchestrator/handoffs/stop-delivery-checkerror.json';
  const log = '/.spec/testing/logs/' + unpinned + '/stop-delivery-checkerror.md';
  const sessionId = 'sess-delivery-checkerror';
  writeFile(
    path.join(TEMP_ROOT, handoff.replace(/^\/+/, '')),
    JSON.stringify({ $schema: 'handoff-v1', id: 'stop-delivery-checkerror', mode: 'direct', skill: unpinned, inputs: {}, outputs: { log_path: log }, user_confirmation: { proceed: true } }, null, 2) + '\n'
  );
  removeLog(log);

  expect(runPretool(unpinned, handoff, { session_id: sessionId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(unpinned, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId }).status, 'receipt').toBe(0);
  writeSuccessLog(log);

  // A 'null' line is valid JSON but not an entry: the checker's first-prompt
  // walk dereferences it, the checker's outer catch returns check-error.
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-delivery-checkerror.jsonl');
  fs.mkdirSync(path.dirname(forkTranscript), { recursive: true });
  fs.writeFileSync(forkTranscript, 'null\n' + [
    JSON.stringify(forkPromptEntry('a1', sessionId)),
    JSON.stringify({ type: 'assistant', agentId: 'a1', sessionId, version: '2.1.280', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'worker output' }] } })
  ].join('\n') + '\n', 'utf8');
  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.failure_evidence, 'thrown check records check-error').toMatch(/^context-delivery check-error \(/);
  expect(dispatch?.completed_at !== undefined, 'dispatch finalized').toBe(true);
  expect(stepCommits(), 'check-error does not progress').toEqual([]);
}, { timeout: 120000 });

test('delivery-pinned-error: corrupt transcript records failure and releases the pinned slot', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run: EffortRun = runEffortDispatch('delivery-corrupt');
  writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
  fs.writeFileSync(run.forkTranscript, 'null\n' + fs.readFileSync(run.forkTranscript, 'utf8'));
  writeLiveSuccessLog(run.log, EFFORT_WORKER);

  const startedAt: number = Date.now();
  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    agent_transcript_path: run.forkTranscript,
    last_assistant_message: 'DONE'
  });
  expect(stop.status, stop.stderr).toBe(0);
  expect(Date.now() - startedAt).toBeLessThan(8000);
  const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
  expect(dispatch?.failure_evidence).toMatch(/context-delivery check-error/);
  expect(dispatch?.completed_at).toBeDefined();
  expectSlotReleased(run);
  expect(windowOpen(run.handoff)).toBe(false);
  expect(stepCommits()).toEqual([]);
  expect(readState().deferred_progressions?.[run.dispatchId]).toBeUndefined();
}, { timeout: 120000 });

test('delivery-d: delivery failure outranks the killed-run text when no log exists', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('delivery-killed');
  const sessionId = 'sess-delivery-killed';
  const toolUseId = 'tu-delivery-killed';
  writeHandoff(handoff, log, 'stop-delivery-killed');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);

  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'worker killed' });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.failure_evidence, 'delivery reason kept over killed-run text').toMatch(/^context-delivery transcript-unreadable/);
  expect(String(dispatch?.failure_evidence).includes('killed run'), 'killed-run text not recorded').toBe(false);
  expect(dispatch?.completed_at !== undefined, 'dispatch finalized').toBe(true);
  expect(windowOpen(handoff), 'window closed').toBe(false);
  expect(stepCommits(), 'does not progress').toEqual([]);
}, { timeout: 120000 });

test('delivery-e: held stop drains to a delivery failure through the receipt', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('delivery-drain');
  const sessionId = 'sess-delivery-drain';
  const toolUseId = 'tu-delivery-drain';
  const mainTranscript = appendMainTranscriptEntry(sessionId, toolUseId, '2.1.280');
  writeHandoff(handoff, log, 'stop-delivery-drain');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId, transcript_path: mainTranscript }).status, 'pretool').toBe(0);
  writeSuccessLog(log);

  // The stop races ahead of the receipt and is held; its transcript carries
  // an unpaged first prompt so the drained completion fails the check.
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', 'fork-delivery-drain.jsonl');
  fs.mkdirSync(path.dirname(forkTranscript), { recursive: true });
  fs.writeFileSync(forkTranscript, [
    JSON.stringify({ type: 'user', isSidechain: true, agentId: 'a1', sessionId, message: { role: 'user', content: 'plain context with no fingerprint lines' } }),
    JSON.stringify({ type: 'assistant', agentId: 'a1', sessionId, version: '2.1.280', effort: 'medium', message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'worker output' }] } })
  ].join('\n') + '\n', 'utf8');
  const early = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
  expect(early.status, 'early stop exit: ' + early.stderr).toBe(0);
  expect(getPendingStops()[sessionId + ':a1'] !== undefined, 'stop held before receipt').toBe(true);

  const receipt = runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId });
  expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);

  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.failure_evidence, 'drained completion records delivery failure').toMatch(/^context-delivery incomplete/);
  expect(dispatch?.claimed_at !== undefined, 'drained dispatch claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'drained dispatch finalized').toBe(true);
  expect(getPendingStops()[sessionId + ':a1'], 'held stop drained').toBe(undefined);
  expect(windowOpen(handoff), 'window closed').toBe(false);
  expect(stepCommits(), 'drained failure does not progress').toEqual([]);
}, { timeout: 120000 });

test('delivery-f: PostToolUseFailure on a claimed slot clears occupancy and keeps the error text', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const { handoff, log } = effortPathsFor('slotfail');
  const sessionId = 'sess-effort-slotfail';
  const toolUseId = 'tu-effort-slotfail';
  const mainTranscript = appendMainTranscriptEntry(sessionId, toolUseId, '2.1.280');
  writeSlotHandoff(handoff, log, 'effort-slotfail', EFFORT_WORKER);
  removeLog(log);

  const pre = runPretool(EFFORT_SLOT, handoff, { session_id: sessionId, tool_use_id: toolUseId, transcript_path: mainTranscript });
  expect(pre.status, 'slot pretool exit: ' + pre.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + EFFORT_SLOT] !== undefined, 'slot claimed').toBe(true);

  const failure = runPosttoolFailure({
    tool_name: 'Skill',
    tool_input: { skill: EFFORT_SLOT, args: handoff },
    tool_use_id: toolUseId,
    tool_response: { error: 'spawn ENOENT' },
    session_id: sessionId
  });
  expect(failure.status, 'failure hook exit: ' + failure.stderr).toBe(0);

  expect(getSlotDispatches()[sessionId + ':' + EFFORT_SLOT], 'unbound failure releases the slot').toBe(undefined);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.failure_evidence, 'error text records verbatim').toBe('spawn ENOENT');
  expect(dispatch?.completed_at !== undefined, 'dispatch finalized').toBe(true);
  expect(windowOpen(handoff), 'window closed').toBe(false);
  expect(stepCommits(), 'failure does not progress').toEqual([]);
}, { timeout: 120000 });

test('delivery-g: bound PostToolUseFailure keeps the text and the completing stop releases the slot', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('boundfail');
  writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
  writeLiveSuccessLog(run.log, EFFORT_WORKER);

  const failure = runPosttoolFailure({
    tool_name: 'Skill',
    tool_input: { skill: EFFORT_SLOT, args: run.handoff },
    tool_use_id: run.toolUseId,
    tool_response: { error: 'Shell command permission check failed for pattern "bun inject-context.ts --page 1": This command requires approval' },
    session_id: run.sessionId
  });
  expect(failure.status, 'failure hook exit: ' + failure.stderr).toBe(0);

  const bound = getDispatches()[normalizeRepoRelative(run.handoff)];
  expect(bound?.failure_evidence, 'bound failure keeps the refusal text').toContain('permission check failed');
  expect(bound?.failure_evidence, 'refusal names the allow rule').toContain('permissions.allow');
  expect(bound?.failure_evidence, 'refusal names the rule text').toContain('Bash(bun:*)');
  expect(getSlotDispatches()[run.sessionId + ':' + EFFORT_SLOT], 'slot held until the worker stops').not.toBe(undefined);

  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const dispatch = getDispatches()[normalizeRepoRelative(run.handoff)];
  expect(dispatch?.failure_evidence, 'recorded evidence survives completion').toContain('Bash(bun:*)');
  expect(dispatch?.completed_at !== undefined, 'stop completes the dispatch').toBe(true);
  expect(getSlotDispatches()[run.sessionId + ':' + EFFORT_SLOT], 'bound release lands on the completing stop').toBe(undefined);
}, { timeout: 120000 });

test('delivery-h: untrusted-workspace failure text keeps its text and names workspace trust', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('delivery-trust');
  const sessionId = 'sess-delivery-trust';
  const toolUseId = 'tu-delivery-trust';
  writeHandoff(handoff, log, 'stop-delivery-trust');
  removeLog(log);

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  const failure = runPosttoolFailure({
    tool_name: 'Skill',
    tool_input: { skill: SKILL, args: handoff },
    tool_use_id: toolUseId,
    tool_response: { error: 'Ignoring 9 permissions.allow entries from .claude/settings.json: this workspace has not been trusted' },
    session_id: sessionId
  });
  expect(failure.status, 'failure hook exit: ' + failure.stderr).toBe(0);

  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.failure_evidence, 'untrusted text kept').toContain('has not been trusted');
  expect(dispatch?.failure_evidence, 'trust named').toContain('workspace trust');
  expect(dispatch?.completed_at !== undefined, 'dispatch finalized').toBe(true);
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

test('live-a: recorded reversed receipt without background drains held stop', () => {
  clearStateArtifacts();
  const skill = 'test-live-batch';
  const handoff = '/.spec/orchestrator/handoffs/live-001.json';
  const log = '/.spec/testing/logs/test-live-batch/live-001.md';
  ensureLiveSkill(skill);
  writeLiveHandoff(handoff, log, 'live-001', skill);
  removeLog(log);

  const pre = readLiveFixture('run-a-pretool.json');
  const stopF = readLiveFixture('run-a-subagentstop.json');
  const post = readLiveFixture('run-a-posttool.json');
  const sessionId = pre.data.session_id as string;
  const agentId = (post.data.tool_response as Record<string, any>).agentId as string;
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  writeVerifiedForkTranscript(forkTranscript, agentId, sessionId);
  stopF.data.agent_transcript_path = forkTranscript;
  stopF.json = JSON.stringify(stopF.data);

  expect(runHookStdin('pretool/pretool-skill.ts', withLiveTranscript(pre)).status, 'live pretool').toBe(0);
  expect(windowOpen(handoff), 'window open after live pretool').toBe(true);
  writeLiveSuccessLog(log, skill);

  expect(runHookStdin('posttool/subagentstop-skill.ts', stopF.json).status, 'live early stop').toBe(0);
  expect(windowOpen(handoff), 'window stays open while live stop held').toBe(true);
  expect(getPendingStops()[sessionId + ':' + agentId] !== undefined, 'live early stop held').toBe(true);

  expect(runHookStdin('posttool/posttool-skill.ts', withLiveTranscript(post)).status, 'live receipt').toBe(0);
  expect(windowOpen(handoff), 'live receipt drains and closes').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.agent_id, 'live dispatch bound').toBe(agentId);
  expect(dispatch?.claimed_at !== undefined, 'live drained claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'live drained completed').toBe(true);
  expect(getPendingStops()[sessionId + ':' + agentId], 'live held stop drained').toBe(undefined);
  expectProgressed(handoff);
}, { timeout: 120000 });

test('live-a2: recorded normal receipt with background completes via stop', () => {
  clearStateArtifacts();
  const skill = 'test-live-batch';
  const handoff = '/.spec/orchestrator/handoffs/live-001.json';
  const log = '/.spec/testing/logs/test-live-batch/live-001.md';
  ensureLiveSkill(skill);
  writeLiveHandoff(handoff, log, 'live-001', skill);
  removeLog(log);

  const pre = readLiveFixture('run-a2-pretool.json');
  const post = readLiveFixture('run-a2-posttool.json');
  const stopF = readLiveFixture('run-a2-subagentstop.json');
  const agentId = (post.data.tool_response as Record<string, any>).agentId as string;
  const sessionIdA2 = pre.data.session_id as string;
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionIdA2, 'subagents', 'agent-' + agentId + '.jsonl');
  writeVerifiedForkTranscript(forkTranscript, agentId, sessionIdA2);
  stopF.data.agent_transcript_path = forkTranscript;
  stopF.json = JSON.stringify(stopF.data);

  expect(runHookStdin('pretool/pretool-skill.ts', withLiveTranscript(pre)).status, 'live pretool').toBe(0);
  expect(runHookStdin('posttool/posttool-skill.ts', withLiveTranscript(post)).status, 'live receipt').toBe(0);
  expect(windowOpen(handoff), 'live forked keeps window open').toBe(true);
  expect(getDispatches()[normalizeRepoRelative(handoff)]?.agent_id, 'live bound').toBe(agentId);
  expect(pendingLogPaths(), 'live receipt sets no pending reads').toEqual([]);
  expect(stepCommits(), 'live receipt records no step commit').toEqual([]);

  writeLiveSuccessLog(log, skill);
  expect(runHookStdin('posttool/subagentstop-skill.ts', stopF.json).status, 'live stop').toBe(0);
  expect(windowOpen(handoff), 'live stop closes').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'live stop claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'live stop completed').toBe(true);
  expect(pendingLogPaths().some((p) => p.includes('live-001')), 'live stop records log read').toBe(true);
  expectProgressed(handoff);
}, { timeout: 120000 });

test('live-b: recorded launch failure closes without progression', () => {
  clearStateArtifacts();
  const skill = 'test-live-fail2';
  const handoff = '/.spec/orchestrator/handoffs/live-fail2.json';
  const log = '/.spec/testing/logs/test-live-fail2/live-fail2.md';
  ensureLiveSkill(skill);
  writeLiveHandoff(handoff, log, 'live-fail2', skill);
  removeLog(log);

  const pre = readLiveFixture('run-b-pretool.json');
  const fail = readLiveFixture('run-b-posttool-failure.json');

  expect(runHookStdin('pretool/pretool-skill.ts', withLiveTranscript(pre)).status, 'live pretool').toBe(0);
  expect(windowOpen(handoff), 'window open before live failure').toBe(true);

  expect(runHookStdin('posttool/posttool-failure-skill.ts', fail.json).status, 'live failure').toBe(0);
  expect(windowOpen(handoff), 'live failure closes window').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'live failure claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'live failure completed').toBe(true);
  expect(dispatch?.agent_id, 'live failure has no agent').toBe(undefined);
  expect(stepCommits(), 'live failure does not progress').toEqual([]);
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
  expect(pendingLogPaths(), 'killed run sets no pending reads').toEqual([]);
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

test('live-d: recorded TaskStop completes the stopped dispatch', () => {
  clearStateArtifacts();
  const skill = 'test-live-slow';
  const handoff = '/.spec/orchestrator/handoffs/live-slow.json';
  const log = '/.spec/testing/logs/test-live-slow/live-slow.md';
  ensureLiveSkill(skill);
  writeLiveHandoff(handoff, log, 'live-slow', skill);
  removeLog(log);

  const pre = readLiveFixture('run-d-pretool.json');
  const post = readLiveFixture('run-d-posttool.json');
  const taskstop = readLiveFixture('run-d-taskstop.json');
  const agentId = (post.data.tool_response as Record<string, any>).agentId as string;
  expect((taskstop.data.tool_response as Record<string, any>).task_id, 'fixture response carries worker id').toBe(agentId);

  expect(runHookStdin('pretool/pretool-skill.ts', withLiveTranscript(pre)).status, 'live pretool').toBe(0);
  expect(runHookStdin('posttool/posttool-skill.ts', withLiveTranscript(post)).status, 'live receipt').toBe(0);
  expect(windowOpen(handoff), 'live forked keeps window open').toBe(true);
  expect(getDispatches()[normalizeRepoRelative(handoff)]?.agent_id, 'live bound').toBe(agentId);
  const commitsBefore = stepCommits();

  expect(runHookStdin('posttool/posttool-taskstop-skill.ts', withLiveTranscript(taskstop)).status, 'live taskstop').toBe(0);
  expect(windowOpen(handoff), 'live TaskStop closes window').toBe(false);
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'live TaskStop claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'live TaskStop completed').toBe(true);
  expect(dispatch?.notice_pending, 'live TaskStop queues notice').toBe(true);
  expect(pendingLogPaths(), 'live TaskStop sets no pending reads').toEqual([]);
  expect(stepCommits(), 'live TaskStop does not progress').toEqual(commitsBefore);
}, { timeout: 120000 });

test('ack-same: identical bytes suppress pending registration', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('ack-same');
  const sessionId = 'sess-ack-same';
  const toolUseId = 'tu-ack-same';
  writeHandoff(handoff, log, 'stop-ack-same');
  removeLog(log);
  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  writeSuccessLog(log);
  seedAcknowledgment(log, sha256File(log));
  const done = runPosttoolSync(SKILL, handoff, 'DONE\nLog: /' + log.replace(/^\/+/,'') + '\nCoverage: complete', { session_id: sessionId, tool_use_id: toolUseId });
  expect(done.status, 'completion exit: ' + done.stderr).toBe(0);
  expect(pendingLogPaths(), 'identical bytes set no pending entry').toEqual([]);
  expect(String(done.stdout).includes('pending-log-acknowledged'), 'suppressed emits acknowledged INFO').toBe(true);
  expect(String(done.stdout).includes('[NOTICE][pending-log]'), 'suppressed emits no pending-log NOTICE').toBe(false);
}, { timeout: 120000 });

test('ack-changed: changed bytes register a pending entry', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('ack-changed');
  const sessionId = 'sess-ack-changed';
  const toolUseId = 'tu-ack-changed';
  writeHandoff(handoff, log, 'stop-ack-changed');
  removeLog(log);
  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  writeSuccessLog(log);
  seedAcknowledgment(log, crypto.createHash('sha256').update('stale bytes', 'utf8').digest('hex'));
  const done = runPosttoolSync(SKILL, handoff, 'DONE\nLog: /' + log.replace(/^\/+/,'') + '\nCoverage: complete', { session_id: sessionId, tool_use_id: toolUseId });
  expect(done.status, 'completion exit: ' + done.stderr).toBe(0);
  expect(pendingLogPaths().some((p) => p.includes('ack-changed')), 'changed bytes register').toBe(true);
  expect(String(done.stdout).includes('[NOTICE][pending-log]'), 'changed bytes emit NOTICE').toBe(true);
}, { timeout: 120000 });

test('ack-none: completion before any Read registers, later covering Read clears', () => {
  clearStateArtifacts();
  const { handoff, log } = pathsFor('ack-none');
  const sessionId = 'sess-ack-none';
  const toolUseId = 'tu-ack-none';
  writeHandoff(handoff, log, 'stop-ack-none');
  removeLog(log);
  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  writeSuccessLog(log);
  const done = runPosttoolSync(SKILL, handoff, 'DONE\nLog: /' + log.replace(/^\/+/,'') + '\nCoverage: complete', { session_id: sessionId, tool_use_id: toolUseId });
  expect(done.status, 'completion exit: ' + done.stderr).toBe(0);
  expect(pendingLogPaths().some((p) => p.includes('ack-none')), 'no ack registers').toBe(true);
  const read = runHookStdin('posttool/posttool-read.ts', JSON.stringify({ tool_name: 'Read', tool_input: { file_path: log } }));
  expect(read.status, 'covering read exit: ' + read.stderr).toBe(0);
  expect(pendingLogPaths(), 'later covering Read clears').toEqual([]);
}, { timeout: 120000 });

test('ack-single-mutation: helper does one state write', () => {
  clearStateArtifacts();
  const { log } = pathsFor('ack-single');
  writeSuccessLog(log);
  const spy = spyOn(fs, 'writeFileSync');
  try {
    const registered = setPendingLogReadUnlessAcknowledged(log);
    expect(registered, 'mismatch registers').toBe(true);
    const tmpWrites = (spy.mock.calls as unknown[][]).filter((call) => String(call[0]).endsWith('.hook-state.json.tmp'));
    expect(tmpWrites.length, 'one tmp write for check+register').toBe(1);
  } finally {
    (spy as unknown as { mockRestore: () => void }).mockRestore();
  }
  expect(pendingLogPaths().some((p) => p.includes('ack-single')), 'entry registered').toBe(true);
  clearStateArtifacts();
  writeSuccessLog(log);
  seedAcknowledgment(log, sha256File(log));
  const suppressedSpy = spyOn(fs, 'writeFileSync');
  try {
    const registered = setPendingLogReadUnlessAcknowledged(log);
    expect(registered, 'identical bytes suppress').toBe(false);
    const tmpWrites = (suppressedSpy.mock.calls as unknown[][]).filter((call) => String(call[0]).endsWith('.hook-state.json.tmp'));
    expect(tmpWrites.length, 'one tmp write for suppressed check').toBe(1);
  } finally {
    (suppressedSpy as unknown as { mockRestore: () => void }).mockRestore();
  }
  expect(pendingLogPaths(), 'suppressed sets nothing').toEqual([]);
}, { timeout: 120000 });

const EFFORT_SLOT = 'meta-batch-slot-9';
const EFFORT_WORKER = 'test-effort-worker';
const EFFORT_GATED_WORKER = 'test-effort-gated';

const POSITIONAL_SKILL = 'test-positional-pin';
const POSITIONAL_ARGS = 'status --all';

function ensurePositionalSkill(): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', POSITIONAL_SKILL, 'SKILL.md'),
    '---\nname: ' + POSITIONAL_SKILL + '\nversion: "1.0.0"\ndescription: "Positional pinned fixture"\nmodel: claude-opus-5-5\neffort: medium\nargument-kind: positional\noutput-type: log\n---\n\n# ' + POSITIONAL_SKILL + '\n'
  );
}

function ensureEffortSkill(skillName: string): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', skillName, 'SKILL.md'),
    '---\nname: ' + skillName + '\nversion: "1.0.0"\ndescription: "Effort evidence fixture"\nmodel: claude-opus-5-5\neffort: medium\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + skillName + '\n'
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
function runEffortDispatch(label: string, worker: string = EFFORT_WORKER): EffortRun {
  const { handoff, log } = effortPathsFor(label);
  const sessionId = 'sess-effort-' + label;
  const toolUseId = 'tu-effort-' + label;
  const agentId = 'a9effort' + label.replace(/[^a-z0-9]/g, '') + '1';
  const mainTranscript = appendMainTranscriptEntry(sessionId, toolUseId, '2.1.280');
  writeSlotHandoff(handoff, log, 'effort-' + label, worker);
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

test('effort-a: verified fork records verified evidence and releases the slot', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('verified');
  writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
  writeLiveSuccessLog(run.log, EFFORT_WORKER);

  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status).toBe('verified');
  expect(record.dispatch_kind).toBe('fork');
  expect(record.source).toBe('subagentstop');
  expect(record.transcript_path).toBe(run.forkTranscript);
  expect(record.observed.assistant_messages).toBe(1);
  expect(record.observed.hook_effort_level).toBe('medium');
  expectSlotReleased(run);
  expect(windowOpen(run.handoff), 'verified fork closes window').toBe(false);
  expect(getEffortFailures(), 'verified fork writes no failure').toEqual({});
  expectProgressed(run.handoff);
}, { timeout: 120000 });

test('effort-b: multi-block verified fork records one verified record', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('multiblock');
  writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId, 3);
  writeLiveSuccessLog(run.log, EFFORT_WORKER);

  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status).toBe('verified');
  expect(record.observed.assistant_messages).toBe(3);
  expect(record.observed.models).toEqual(['claude-opus-5-5', 'claude-opus-5-5', 'claude-opus-5-5']);
  expectSlotReleased(run);
  expectProgressed(run.handoff);
}, { timeout: 120000 });

test('effort-c: effort mismatch records mismatch, writes failure and releases the slot', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('mismatch');
  writeForkTranscript(run.forkTranscript, run.agentId, run.sessionId, [{ effort: 'high', stop_reason: 'end_turn' }]);
  writeLiveSuccessLog(run.log, EFFORT_WORKER);
  const commitsBefore = stepCommits();

  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status).toBe('mismatch');
  expect(record.reason).toBe('effort-mismatch');
  expect(record.observed.efforts).toEqual(['high']);
  expect(getEffortFailures()[run.dispatchId]?.status, 'mismatch writes effort failure').toBe('mismatch');
  expect(getDeferredProgressions()[run.dispatchId], 'mismatch defers nothing').toBe(undefined);
  expectSlotReleased(run);
  expect(stepCommits(), 'mismatch does not progress').toEqual(commitsBefore);
}, { timeout: 120000 });

test('effort-d: missing fork transcript records unverified without deferred progression', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('missing');
  writeLiveSuccessLog(run.log, EFFORT_WORKER);
  const commitsBefore = stepCommits();

  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status).toBe('unverified');
  expect(record.reason).toBe('missing-transcript');
  expect(getEffortFailures()[run.dispatchId], 'unverified writes no effort failure').toBe(undefined);
  expect(getDeferredProgressions()[run.dispatchId], 'failed delivery defers nothing').toBeUndefined();
  expectSlotReleased(run);
  expect(stepCommits(), 'unverified does not progress').toEqual(commitsBefore);
}, { timeout: 120000 });

test('effort-e: lagging fork transcript records unverified after the wait', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('lagging');
  writeForkTranscript(run.forkTranscript, run.agentId, run.sessionId, [{ stop_reason: 'tool_use' }]);
  writeLiveSuccessLog(run.log, EFFORT_WORKER);
  const commitsBefore = stepCommits();

  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status).toBe('unverified');
  expect(record.reason).toBe('incomplete-transcript');
  expect(getEffortFailures()[run.dispatchId], 'unverified writes no effort failure').toBe(undefined);
  expect(getDeferredProgressions()[run.dispatchId]?.logPath, 'lagging transcript defers progression').toBe(run.log);
  expectSlotReleased(run);
  expect(stepCommits(), 'lagging transcript does not progress').toEqual(commitsBefore);
}, { timeout: 120000 });

test('effort-f: killed worker with no log still records evidence and releases the slot', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('killed');
  writeVerifiedForkTranscript(run.forkTranscript, run.agentId, run.sessionId);
  const commitsBefore = stepCommits();

  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'worker killed',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status).toBe('verified');
  expect(windowOpen(run.handoff), 'killed run closes window').toBe(false);
  expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.claimed_at !== undefined, 'killed run claimed').toBe(true);
  expect(getEffortFailures(), 'verified killed run writes no failure').toEqual({});
  expect(getDeferredProgressions(), 'killed run defers nothing').toEqual({});
  expectSlotReleased(run);
  expect(stepCommits(), 'killed run does not progress').toEqual(commitsBefore);
}, { timeout: 120000 });

test('effort-g: mismatch with passing ordinary gates still blocks progression', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_GATED_WORKER);
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', EFFORT_GATED_WORKER, 'verification-gates.json'),
    JSON.stringify({ gates: [{ id: 'coverage-complete', type: 'evidence', blocking: true, evidence: { mustContain: ['Coverage: complete'] } }] }, null, 2) + '\n'
  );
  const run = runEffortDispatch('gated', EFFORT_GATED_WORKER);
  writeForkTranscript(run.forkTranscript, run.agentId, run.sessionId, [{ model: 'claude-opus-5-0', stop_reason: 'end_turn' }]);
  writeLiveSuccessLog(run.log, EFFORT_GATED_WORKER);
  const commitsBefore = stepCommits();

  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);
  expect(String(stop.stdout).includes('verification-gate-pass'), 'ordinary gate passed: ' + stop.stdout).toBe(true);

  const record = expectSingleEvidence(run, EFFORT_GATED_WORKER);
  expect(record.status).toBe('mismatch');
  expect(record.reason).toBe('model-mismatch');
  expect(readState().pending_verification_gate, 'passing gate leaves no pending gate').toBe(undefined);
  expect(getEffortFailures()[run.dispatchId]?.status, 'mismatch writes effort failure').toBe('mismatch');
  expectSlotReleased(run);
  expect(stepCommits(), 'mismatch does not progress despite passing gates').toEqual(commitsBefore);
}, { timeout: 120000 });

test('effort-h: early stop drains through the receipt with verified evidence', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const { handoff, log } = effortPathsFor('early');
  const sessionId = 'sess-effort-early';
  const toolUseId = 'tu-effort-early';
  const agentId = 'a9effortearly1';
  const mainTranscript = appendMainTranscriptEntry(sessionId, toolUseId, '2.1.280');
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  writeSlotHandoff(handoff, log, 'effort-early', EFFORT_WORKER);
  removeLog(log);
  writeVerifiedForkTranscript(forkTranscript, agentId, sessionId);

  const pre = runPretool(EFFORT_SLOT, handoff, { session_id: sessionId, tool_use_id: toolUseId, transcript_path: mainTranscript });
  expect(pre.status, 'pretool exit: ' + pre.stderr).toBe(0);
  writeLiveSuccessLog(log, EFFORT_WORKER);

  const early = runSubagentStop({
    session_id: sessionId,
    agent_id: agentId,
    last_assistant_message: 'DONE\nLog: ' + log + '\nCoverage: complete',
    agent_transcript_path: forkTranscript,
    effort: { level: 'medium' }
  });
  expect(early.status, 'early stop exit: ' + early.stderr).toBe(0);
  expect(getPendingStops()[sessionId + ':' + agentId] !== undefined, 'early stop held').toBe(true);
  expect(readEvidenceRecords(), 'held stop records nothing yet').toEqual([]);

  const receipt = runPosttoolReceipt(EFFORT_SLOT, handoff, { status: 'forked', agentId, background: true }, { session_id: sessionId, tool_use_id: toolUseId });
  expect(receipt.status, 'receipt exit: ' + receipt.stderr).toBe(0);

  const records = readEvidenceRecords();
  expect(records.length, 'drain appends exactly one record').toBe(1);
  expect(records[0].status).toBe('verified');
  expect(records[0].source).toBe('early-stop');
  expect(records[0].dispatch_id).toBe(sessionId + ':' + toolUseId);
  expect(getPendingStops()[sessionId + ':' + agentId], 'held stop drained').toBe(undefined);
  expect(getSlotDispatches()[sessionId + ':' + EFFORT_SLOT], 'slot released on drain').toBe(undefined);
  expectProgressed(handoff);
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

test('effort-o: killed unverified fork with no log leaves only the evidence record', () => {
  clearStateArtifacts();
  ensureEffortSkill(EFFORT_SLOT);
  ensureEffortSkill(EFFORT_WORKER);
  const run = runEffortDispatch('killedunv');
  // No transcript on disk and no log: killed run with unobservable evidence.
  const commitsBefore = stepCommits();

  const stop = runSubagentStop({
    session_id: run.sessionId,
    agent_id: run.agentId,
    last_assistant_message: 'worker killed',
    agent_transcript_path: run.forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const record = expectSingleEvidence(run);
  expect(record.status).toBe('unverified');
  expect(record.reason).toBe('missing-transcript');
  expect(getEffortFailures(), 'killed unverified writes no effort failure').toEqual({});
  expect(getDeferredProgressions(), 'killed run defers nothing').toEqual({});
  expectSlotReleased(run);
  expect(stepCommits(), 'killed run does not progress').toEqual(commitsBefore);
}, { timeout: 120000 });

test('effort-k: forked positional dispatch records guarded verified evidence', () => {
  clearStateArtifacts();
  ensurePositionalSkill();
  const sessionId = 'sess-pos-fork';
  const agentId = 'a9posfork1';
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  writeVerifiedForkTranscript(forkTranscript, agentId, sessionId);

  const receipt = runPosttoolReceipt(POSITIONAL_SKILL, POSITIONAL_ARGS, { status: 'forked', agentId, background: true }, { session_id: sessionId, tool_use_id: 'tu-pos-fork' });
  expect(receipt.status, 'positional receipt exit: ' + receipt.stderr).toBe(0);
  const dispatch = getDispatches()[normalizeRepoRelative(POSITIONAL_ARGS)];
  expect(dispatch?.expected_pin, 'forked positional record carries the launch pin').toEqual({ model: 'claude-opus-5-5', effort: 'medium' });

  const stop = runSubagentStop({
    session_id: sessionId,
    agent_id: agentId,
    last_assistant_message: 'DONE',
    agent_transcript_path: forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const records = readEvidenceRecords();
  expect(records.length, 'one guarded evidence record').toBe(1);
  expect(records[0].status).toBe('verified');
  expect(records[0].dispatch_kind).toBe('fork');
  expect(records[0].expected).toEqual({ model: 'claude-opus-5-5', effort: 'medium' });
  expect(records[0].agent_id).toBe(agentId);
  expect(getEffortFailures(), 'verified positional fork writes no failure').toEqual({});
}, { timeout: 120000 });

test('effort-l: forked positional dispatch with wrong effort records mismatch and a failure', () => {
  clearStateArtifacts();
  ensurePositionalSkill();
  const sessionId = 'sess-pos-mismatch';
  const agentId = 'a9posmismatch1';
  const forkTranscript = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  writeForkTranscript(forkTranscript, agentId, sessionId, [{ effort: 'high', stop_reason: 'end_turn' }]);

  const receipt = runPosttoolReceipt(POSITIONAL_SKILL, POSITIONAL_ARGS, { status: 'forked', agentId, background: true }, { session_id: sessionId, tool_use_id: 'tu-pos-mismatch' });
  expect(receipt.status, 'positional receipt exit: ' + receipt.stderr).toBe(0);

  const stop = runSubagentStop({
    session_id: sessionId,
    agent_id: agentId,
    last_assistant_message: 'DONE',
    agent_transcript_path: forkTranscript,
    effort: { level: 'medium' }
  });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const records = readEvidenceRecords();
  expect(records.length, 'one guarded evidence record').toBe(1);
  expect(records[0].status).toBe('mismatch');
  expect(records[0].reason).toBe('effort-mismatch');
  const dispatchId = sessionId + ':tu-pos-mismatch';
  expect(records[0].dispatch_id).toBe(dispatchId);
  expect(getEffortFailures()[dispatchId]?.status, 'mismatch writes an effort failure').toBe('mismatch');
}, { timeout: 120000 });

test('effort-m: sequential forked positional dispatches with identical args each record evidence', () => {
  clearStateArtifacts();
  ensurePositionalSkill();
  const sessionId = 'sess-pos-seq';
  const agentOne = 'a9posseq1';
  const agentTwo = 'a9posseq2';
  const transcriptOne = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentOne + '.jsonl');
  const transcriptTwo = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentTwo + '.jsonl');
  writeVerifiedForkTranscript(transcriptOne, agentOne, sessionId);
  writeVerifiedForkTranscript(transcriptTwo, agentTwo, sessionId);

  expect(runPosttoolReceipt(POSITIONAL_SKILL, POSITIONAL_ARGS, { status: 'forked', agentId: agentOne, background: true }, { session_id: sessionId, tool_use_id: 'tu-pos-seq-1' }).status, 'first receipt').toBe(0);
  expect(runSubagentStop({ session_id: sessionId, agent_id: agentOne, last_assistant_message: 'DONE', agent_transcript_path: transcriptOne, effort: { level: 'medium' } }).status, 'first stop').toBe(0);
  const first = getDispatches()[normalizeRepoRelative(POSITIONAL_ARGS)];
  expect(first?.claimed_at !== undefined, 'first dispatch claimed').toBe(true);
  expect(first?.completed_at !== undefined, 'first dispatch completed').toBe(true);

  expect(runPosttoolReceipt(POSITIONAL_SKILL, POSITIONAL_ARGS, { status: 'forked', agentId: agentTwo, background: true }, { session_id: sessionId, tool_use_id: 'tu-pos-seq-2' }).status, 'second receipt').toBe(0);
  const rebound = getDispatches()[normalizeRepoRelative(POSITIONAL_ARGS)];
  expect(rebound?.agent_id, 'second dispatch rebinds the window key').toBe(agentTwo);
  expect(rebound?.claimed_at, 'second dispatch record is fresh').toBe(undefined);

  expect(runSubagentStop({ session_id: sessionId, agent_id: agentTwo, last_assistant_message: 'DONE', agent_transcript_path: transcriptTwo, effort: { level: 'medium' } }).status, 'second stop').toBe(0);

  const records = readEvidenceRecords();
  expect(records.length, 'both sequential dispatches record evidence').toBe(2);
  expect(records[0].agent_id).toBe(agentOne);
  expect(records[1].agent_id).toBe(agentTwo);
  expect(records[1].status).toBe('verified');
  expect(records[0].dispatch_id, 'first dispatch ids by its tool_use_id').toBe(sessionId + ':tu-pos-seq-1');
  expect(records[1].dispatch_id, 'second dispatch ids by its tool_use_id').toBe(sessionId + ':tu-pos-seq-2');
  expect(getDispatches()[normalizeRepoRelative(POSITIONAL_ARGS)]?.completed_at !== undefined, 'second dispatch completed').toBe(true);
}, { timeout: 120000 });

test('effort-n: positional fork mismatch records the skill name and a re-run is allowed', () => {
  clearStateArtifacts();
  ensurePositionalSkill();
  const sessionId = 'sess-pos-rerun';
  const agentOne = 'a9posrerun1';
  const agentTwo = 'a9posrerun2';
  const transcriptOne = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentOne + '.jsonl');
  const transcriptTwo = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId, 'subagents', 'agent-' + agentTwo + '.jsonl');
  writeForkTranscript(transcriptOne, agentOne, sessionId, [{ effort: 'high', stop_reason: 'end_turn' }]);
  writeVerifiedForkTranscript(transcriptTwo, agentTwo, sessionId);

  expect(runPosttoolReceipt(POSITIONAL_SKILL, POSITIONAL_ARGS, { status: 'forked', agentId: agentOne, background: true }, { session_id: sessionId, tool_use_id: 'tu-pos-rerun-1' }).status, 'first receipt').toBe(0);
  expect(runSubagentStop({ session_id: sessionId, agent_id: agentOne, last_assistant_message: 'DONE', agent_transcript_path: transcriptOne, effort: { level: 'medium' } }).status, 'first stop').toBe(0);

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
  const rerunResult = effortFailureRule.run(rerun, { phase: 'pre', sessionId });
  expect(rerunResult.blocks.length, 're-run of the same skill, phase and handoff path is allowed').toBe(0);

  expect(runPosttoolReceipt(POSITIONAL_SKILL, POSITIONAL_ARGS, { status: 'forked', agentId: agentTwo, background: true }, { session_id: sessionId, tool_use_id: 'tu-pos-rerun-2' }).status, 're-run receipt').toBe(0);
  expect(runSubagentStop({ session_id: sessionId, agent_id: agentTwo, last_assistant_message: 'DONE', agent_transcript_path: transcriptTwo, effort: { level: 'medium' } }).status, 're-run stop').toBe(0);

  const records = readEvidenceRecords();
  expect(records.length, 'mismatch and verified re-run each record evidence').toBe(2);
  expect(records[0].status).toBe('mismatch');
  expect(records[0].skill).toBe(POSITIONAL_SKILL);
  expect(records[1].status).toBe('verified');
  expect(records[1].dispatch_id).toBe(sessionId + ':tu-pos-rerun-2');
  expect(getEffortFailures(), 'verified re-run clears the mismatch failure').toEqual({});
}, { timeout: 120000 });

test('delivery-checkpoint: forked completion with the recorded host reminder arms the checkpoint gate', () => {
  clearStateArtifacts();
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
    '---\nname: ' + checkpointBp + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: host-reminder-test/\nplanning_root: .spec/workspaces/global/\nphases:\n  - name: phase-a\n    skill: ' + SKILL + '\n    checkpoint: true\n  - name: phase-b\n    skill: ' + SKILL + '\n    checkpoint: false\n---\n\n# fixture blueprint\n');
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

  expect(runPretool(SKILL, handoff, { session_id: sessionId, tool_use_id: toolUseId }).status, 'pretool').toBe(0);
  expect(runPosttoolReceipt(SKILL, handoff, { status: 'forked', agentId: 'a1', background: true }, { session_id: sessionId, tool_use_id: toolUseId }).status, 'receipt').toBe(0);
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
    })
  ].join('\n') + '\n', 'utf8');

  const stop = runSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
  expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);

  const gate = readState().checkpoint_gate;
  expect(gate?.phase, 'checkpoint gate armed for phase-a').toBe('phase-a');
  expect(gate?.status, 'gate awaiting user').toBe('awaiting_user');
  const dispatch = getDispatches()[normalizeRepoRelative(handoff)];
  expect(dispatch?.claimed_at !== undefined, 'dispatch claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'dispatch completed').toBe(true);
  expect(String(dispatch?.failure_evidence ?? ''), 'no context-delivery failure evidence').not.toMatch(/^context-delivery/);
  expect(windowOpen(handoff), 'window closed').toBe(false);
}, { timeout: 120000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
