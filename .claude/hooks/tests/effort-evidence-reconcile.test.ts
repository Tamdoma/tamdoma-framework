/**
 * effort-evidence-reconcile CLI Test
 *
 * Covers the reconcile CLI's open-obligation targeting:
 * - cleared dispatch whose latest record is unverified stays untouched
 * - deferred progression whose transcript is still incomplete: no evidence,
 *   no failure, entry kept, second run identical
 * - deferred progression with a now-complete transcript upgrades to verified,
 *   clears the failure and applies the progression exactly once
 * - deferred progression with a mismatch transcript appends and re-flags
 * - unclassifiable deferred entries stay skipped
 * - a deferred entry retired by a verified re-run is not replayed
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, test as runTest, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { forkPromptEntry } from './harness/paged-prompt';
import { resetHookState } from './harness/index';

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');
const project = createTempProjectRoot('effort-evidence-reconcile-');
const TEMP_ROOT = project.root;
const RECONCILE_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'scripts', 'effort-evidence-reconcile.ts');
const EVIDENCE_PATH = path.join(TEMP_ROOT, '.spec', 'orchestrator', 'effort-evidence.jsonl');

const {
  mutateHookStateStrict,
  putDeferredProgression,
  openPendingInlineCompletion,
  readHookState,
  recordAgentStart,
  replayCommand,
  setEffortFailure
} = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { appendEvidence, buildForkEvidence } = require('../infrastructure/effort-evidence') as typeof import('../infrastructure/effort-evidence');
const { completeDispatch } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');
const { buildTriageProblems, recordAnswer, saveTriageProblems } = require('../infrastructure/residue-triage') as typeof import('../infrastructure/residue-triage');
const { effortProblemId, hardBreakKey } = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
import type { DeferredProgression, SkillDispatch } from '../infrastructure/hook-state';
import type { ParsedHandoff } from '../types';

const SESSION = 'sess-reconcile';
const AGENT = 'agent-reconcile-1';
const SKILL = 'test-reconcile-worker';
const EXPECTED = { model: 'claude-opus-5-5', effort: 'medium' };

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    try {
      resetFixture();
      fn();
    } finally {
      resetHookState();
    }
  }, { timeout: 120000 });
}

function writeFile(relativePath: string, content: string): void {
  const fullPath = path.join(TEMP_ROOT, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function resetFixture(): void {
  resetHookState();
  fs.rmSync(path.join(TEMP_ROOT, '.spec'), { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.claude'), { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.temp'), { recursive: true, force: true });
  writeFile(`.claude/skills/${SKILL}/SKILL.md`, `---
name: ${SKILL}
version: "1.0.0"
description: "Fixture skill for reconcile CLI tests"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: handoff
output-type: log
---

# ${SKILL}
`);
}

function handoffRel(label: string): string {
  return '.spec/orchestrator/handoffs/reconcile-' + label + '.json';
}

function logRel(label: string): string {
  return '.spec/testing/logs/' + SKILL + '/reconcile-' + label + '.md';
}

function writeHandoff(label: string): void {
  writeFile(handoffRel(label), JSON.stringify({
    $schema: 'handoff-v1',
    id: 'reconcile-' + label,
    mode: 'direct',
    skill: SKILL,
    inputs: {},
    outputs: { log_path: '/' + logRel(label) },
    user_confirmation: { proceed: true }
  }, null, 2) + '\n');
}

function writeLog(label: string): void {
  writeFile(logRel(label), '---\nskill: ' + SKILL + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');
}

function forkAssistant(agentId: string, sessionId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    type: 'assistant',
    agentId,
    sessionId,
    version: '2.1.280',
    effort: 'medium',
    isSidechain: false,
    message: {
      role: 'assistant',
      model: 'claude-opus-5-5',
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: 'done' }]
    },
    ...overrides
  };
}

function writeForkTranscript(name: string, agentId: string, sessionId: string, entries: Array<Record<string, unknown>>): string {
  const filePath = path.join(TEMP_ROOT, '.temp', 'transcripts', name + '.jsonl');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n', 'utf8');
  return filePath;
}

// The worker's closing exchange in recorded transcripts: the handback call
// and its successful tool_ends_turn result. Reconcile records carry no stop
// message, so the handback-result tail is the only completeness proof.
function handbackTailEntries(agentId: string, sessionId: string, effort: string = 'medium'): Array<Record<string, unknown>> {
  const toolUseId = 'toolu_handback';
  return [
    { type: 'assistant', agentId, sessionId, version: '2.1.280', effort, message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: toolUseId, name: 'SubagentHandback', input: { message: 'DONE' } }] } },
    { type: 'user', agentId, sessionId, toolUseResult: { success: true, message: 'Handback delivered to parent' }, toolEndsTurn: true, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: 'Handback delivered to parent' }] } }
  ];
}

function appendHandbackTail(transcript: string, agentId: string, sessionId: string, effort: string = 'medium'): void {
  fs.appendFileSync(transcript, handbackTailEntries(agentId, sessionId, effort).map((entry) => JSON.stringify(entry)).join('\n') + '\n', 'utf8');
}

// A dispatch record carrying the effort pin; terminal fields come from the
// caller (claimed_at/completed_at mark a cleared dispatch).
function seedDispatch(label: string, overrides: Partial<SkillDispatch> = {}): SkillDispatch {
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label,
    skill: SKILL,
    handoff_path: handoffRel(label),
    log_path: logRel(label),
    window_key: handoffRel(label),
    agent_id: AGENT,
    expected_pin: EXPECTED,
    opened_at: Date.now(),
    ...overrides
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

// The record a SubagentStop completion wrote at lag time: unverified against
// the still-incomplete fork transcript.
function seedUnverifiedForkRecord(dispatch: SkillDispatch, transcriptPath: string | null): void {
  const record = buildForkEvidence(EXPECTED, {
    kind: 'fork',
    transcriptPath,
    agentId: AGENT,
    sessionId: dispatch.session_id,
    // The lag-time records this seeds were written before the stop's last
    // message was threaded through; they carry none.
    lastAssistantMessage: null
  }, {
    session_id: dispatch.session_id,
    skill: dispatch.skill,
    worker: null,
    handoff_path: dispatch.handoff_path,
    tool_use_id: dispatch.tool_use_id ?? null,
    agent_id: AGENT,
    source: 'subagentstop',
    supersedes: null
  });
  record.dispatch_id = dispatch.session_id + ':' + dispatch.tool_use_id;
  appendEvidence(record);
}

function evidenceRecords(): Array<Record<string, any>> {
  if (!fs.existsSync(EVIDENCE_PATH)) return [];
  return fs.readFileSync(EVIDENCE_PATH, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, any>);
}

function hookState(): Record<string, any> {
  return readHookState(true) as Record<string, any>;
}

function stepCommits(): string[] {
  return readHookState(true).step_commits ?? [];
}

function reconcileSummary(stdout: string): { reconciled: number; results: Record<string, string> } {
  const start = stdout.search(/^\{/m);
  expect(start >= 0, 'reconcile prints a JSON summary: ' + stdout).toBe(true);
  return JSON.parse(stdout.slice(start)) as { reconciled: number; results: Record<string, string> };
}

function runReconcile(): SpawnSyncReturns<string> {
  return spawnSync('bun', [RECONCILE_PATH], {
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 15000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec'),
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

function runRecheck(step: string, dispatch: SkillDispatch): SpawnSyncReturns<string> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'scripts', 'recheck-completion.ts'),
    '--step', step, '--session', dispatch.session_id, '--window', dispatch.window_key, '--opened_at', String(dispatch.opened_at)], {
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 15000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec'),
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

// The stuck state the Buffalo run left behind (record 8e7cf6e0, issue
// effort-from-transcript): a mismatch record whose observed carries the
// hook's effort.level claim, a recorded effort failure, the deferred
// progression the mismatch now stores, and the live dispatch's blocked
// notice naming the printed recheck.
function seedMismatchDeferral(label: string, transcript: string, lastMessage: string | null = null): SkillDispatch {
  const dispatch = seedDispatch(label, { claimed_at: Date.now(), completed_at: Date.now() });
  writeHandoff(label);
  writeLog(label);
  const record = buildForkEvidence(EXPECTED, {
    kind: 'fork',
    transcriptPath: transcript,
    agentId: AGENT,
    sessionId: SESSION,
    lastAssistantMessage: lastMessage
  }, {
    session_id: SESSION,
    skill: SKILL,
    worker: null,
    handoff_path: handoffRel(label),
    tool_use_id: 'tu-' + label,
    agent_id: AGENT,
    source: 'taskstop',
    supersedes: null
  });
  record.status = 'mismatch';
  record.reason = 'hook-effort-mismatch';
  (record.observed as Record<string, unknown>).hook_effort_level = 'high';
  appendEvidence(record);
  const dispatchId = SESSION + ':tu-' + label;
  putDeferredProgression(dispatchId, {
    skillName: SKILL,
    logPath: logRel(label),
    handoff_path: handoffRel(label),
    opened_at: dispatch.opened_at,
    last_assistant_message: lastMessage
  } as DeferredProgression);
  setEffortFailure(dispatchId, { skill: SKILL, phase: 'direct-mode', handoff_path: handoffRel(label), status: 'mismatch', record_id: record.record_id });
  mutateHookStateStrict((state) => {
    const stored = state.skill_dispatches?.[dispatch.window_key];
    if (stored) {
      stored.completion_outcome = 'blocked';
      stored.failure_evidence = 'effort mismatch: hook-effort-mismatch';
      stored.notice_line = `Skill ${SKILL} blocked: EFFORT_MISMATCH — effort evidence mismatch (hook-effort-mismatch); recheck with ${replayCommand(dispatch)}`;
    }
  });
  return dispatch;
}

function expectMismatchCleared(dispatch: SkillDispatch, dispatchId: string, recordId: string): void {
  const failure = { skill: SKILL, phase: 'direct-mode', record_id: recordId };
  const stored = hookState().skill_dispatches?.[dispatch.window_key];
  expect(stored?.completion_outcome, 'the drain completes the held dispatch').toBe('passed');
  expect(hookState().effort_failures ?? {}, 'the effort failure is cleared').toEqual({});
  expect(hookState().hard_breaks?.[hardBreakKey('effort', 'direct-mode', dispatchId, `${SKILL} direct-mode`)], 'the effort-veto fact is deleted').toBeUndefined();
  expect((hookState().triage_problems ?? {})[effortProblemId(dispatchId, failure)], 'the effort problem is deleted').toBeUndefined();
  expect(hookState().deferred_progressions?.[dispatchId], 'deferred progression consumed').toBeUndefined();
}

test('reconcile-effort-3: reconcile drains a mismatch deferral whose transcript verifies', () => {
  const label = 'mismatch-clear';
  const transcript = writeForkTranscript(label, AGENT, SESSION, [forkPromptEntry(AGENT, SESSION), ...handbackTailEntries(AGENT, SESSION)]);
  const dispatch = seedMismatchDeferral(label, transcript);
  const dispatchId = SESSION + ':tu-' + label;

  const result = runReconcile();
  expect(result.status, 'reconcile exit: ' + result.stderr).toBe(0);
  const records = evidenceRecords();
  expect(records.length, 'one superseding record').toBe(2);
  expect(records[1].status).toBe('verified');
  expect(records[1].source).toBe('cli-reconcile');
  expect(records[1].supersedes).toBe(records[0].record_id);
  expect(records[1].observed).not.toHaveProperty('hook_effort_level');
  expectMismatchCleared(dispatch, dispatchId, records[0].record_id);
});

test('reconcile binds deferred gates and completion to the exact handoff attempt', () => {
  writeFile(`.claude/skills/${SKILL}/verification-gates.json`, JSON.stringify({
    gates: [{ id: 'coverage', type: 'evidence', blocking: true, evidence: { mustContain: ['Coverage: complete'] } }]
  }));
  const transcript = writeForkTranscript('attempt-identity', AGENT, SESSION, [
    forkPromptEntry(AGENT, SESSION), ...handbackTailEntries(AGENT, SESSION)
  ]);
  const replaced = seedMismatchDeferral('replaced', transcript);
  const replacement = seedDispatch('replaced', {
    tool_use_id: 'tu-replacement',
    opened_at: replaced.opened_at + 1
  });
  const live = seedMismatchDeferral('slash-rooted', transcript);
  const slashRooted = '/' + live.handoff_path;
  mutateHookStateStrict((state) => {
    state.skill_dispatches![live.window_key].handoff_path = slashRooted;
    state.deferred_progressions![SESSION + ':tu-slash-rooted'].handoff_path = slashRooted;
  });

  const result = runReconcile();
  expect(result.status, result.stdout + result.stderr).toBe(0);
  const dispatches = readHookState(true).skill_dispatches!;
  expect({
    replacement: dispatches[replacement.window_key],
    liveOutcome: dispatches[live.window_key].completion_outcome
  }).toEqual({ replacement, liveOutcome: 'passed' });
});

test('lost-stop: the deferred route closes a start-only ledger from a stamped handback transcript', () => {
  // close-lost-stop (#865) criterion 1, deferred leg: the taskstop-only
  // branch is gone; a finished worker whose ledger holds only its start is
  // judged by the one transcript rule, which needs the terminal stamp the
  // resume guard reads. Pinned start `at`, terminal stamped after it.
  const label = 'taskstop-start-only';
  const startAt = Date.parse('2027-01-10T12:00:00.000Z');
  const transcript = writeForkTranscript(label, AGENT, SESSION, [
    forkPromptEntry(AGENT, SESSION),
    ...handbackTailEntries(AGENT, SESSION).map((entry, index) => index === 1 ? { ...entry, timestamp: '2027-01-10T12:00:05.000Z' } : entry)
  ]);
  recordAgentStart(SESSION, AGENT, startAt);
  const dispatch = seedMismatchDeferral(label, transcript);
  const dispatchId: string = SESSION + ':tu-' + label;
  const priorRecordId: string = readHookState(true).effort_failures![dispatchId].record_id;

  const result = runRecheck(SKILL, dispatch);
  expect(result.status, result.stdout + result.stderr).toBe(0);
  expectMismatchCleared(dispatch, dispatchId, priorRecordId);
});

test('reconcile-effort-4: the printed recheck command clears a stored mismatch', () => {
  const label = 'mismatch-recheck';
  const transcript = writeForkTranscript(label, AGENT, SESSION, [forkPromptEntry(AGENT, SESSION), ...handbackTailEntries(AGENT, SESSION)]);
  const dispatch = seedMismatchDeferral(label, transcript);
  const dispatchId = SESSION + ':tu-' + label;

  const notice = hookState().skill_dispatches?.[dispatch.window_key]?.notice_line ?? '';
  const match = /recheck-completion\.ts --step (\S+) --session (\S+) --window (\S+) --opened_at (\S+)/.exec(notice);
  expect(match, 'the blocked notice names an executable recheck: ' + notice).not.toBeNull();
  const result = runRecheck(match![1], { ...dispatch, session_id: match![2], window_key: match![3], opened_at: Number(match![4]) });
  expect(result.status, 'recheck exit: ' + result.stderr + result.stdout).toBe(0);
  const records = evidenceRecords();
  expect(records.length, 'the replay appends its superseding record').toBeGreaterThanOrEqual(2);
  expect(records[1].status, 'the superseding record verifies').toBe('verified');
  expect(records[1].source).toBe('cli-replay');
  expect(records[1].dispatch_id, 'the superseding record re-judges the same dispatch').toBe(records[0].dispatch_id);
  expect(records[1].supersedes).toBe(records[0].record_id);
  expectMismatchCleared(dispatch, dispatchId, records[0].record_id);
});

test('reconcile-effort-5: a mismatch deferral carries its stop message so reconcile can re-verify a plain text tail', () => {
  const label = 'mismatch-final-reply';
  const transcript = writeForkTranscript(label, AGENT, SESSION, [forkAssistant(AGENT, SESSION)]);
  const dispatch = seedMismatchDeferral(label, transcript, 'done');
  const dispatchId = SESSION + ':tu-' + label;

  const result = runReconcile();
  expect(result.status, 'reconcile exit: ' + result.stderr).toBe(0);
  const records = evidenceRecords();
  expect(records.length, 'one superseding record').toBe(2);
  expect(records[1].status, 'the stored stop message re-verifies the transcript tail').toBe('verified');
  expectMismatchCleared(dispatch, dispatchId, records[0].record_id);
});

test('B-F4: a checker-blocked inline completion remains pending until acceptance', () => {
  const label: string = 'checker-inline';
  seedDispatch(label, { claimed_at: Date.now(), completed_at: Date.now() });
  writeHandoff(label);
  writeLog(label);
  const start: string = 'tu-' + label;
  const transcript: string = writeForkTranscript(label, AGENT, SESSION, [
    { type: 'user', sessionId: SESSION, isSidechain: false, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: start, content: 'ok' }] } },
    { type: 'assistant', sessionId: SESSION, isSidechain: false, effort: EXPECTED.effort, version: '2.1.280', message: { role: 'assistant', model: EXPECTED.model, stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'next', name: 'Skill', input: {} }] } }
  ]);
  const dispatchId: string = SESSION + ':' + start;
  openPendingInlineCompletion(dispatchId, { session_id: SESSION, skill: SKILL, start_tool_use_id: start, transcript_path: transcript, expected: EXPECTED, ctx: { skillName: SKILL, argsPath: handoffRel(label) } });
  const problems: ReturnType<typeof buildTriageProblems> = buildTriageProblems({
    leftovers: [], gateFindings: [{ gateId: 'g', finding_id: 'f', skill: SKILL, location: 'checker:g:f', obligation: 'direct-mode', effect: 'e', evidence: 'out', uncertainty: '', evidence_revision: 'f' }], unrunChecks: [], hardBreaks: []
  }, { phase: 'direct-mode' });
  saveTriageProblems(problems);
  const blocked: SpawnSyncReturns<string> = runReconcile();
  expect(blocked.status, blocked.stderr).toBe(0);
  expect(reconcileSummary(blocked.stdout).results[dispatchId]).toContain('blocked:checker');
  expect(readHookState(true).pending_inline_completions?.[dispatchId]).toBeDefined();
  recordAnswer(problems[0].problem_id, 'good enough', 'good enough', 'ivan', { phase: 'direct-mode', enteredAt: null });
  const accepted: SpawnSyncReturns<string> = runReconcile();
  expect(accepted.status, accepted.stderr).toBe(0);
  expect(reconcileSummary(accepted.stdout).results[dispatchId]).toBe('no-model-request');
  expect(readHookState(true).pending_inline_completions?.[dispatchId]).toBeUndefined();
});

for (const delivery of ['persisted', 'complete'] as const) {
  test(`lagging fork with ${delivery} delivery reconciles without losing its delivery verdict`, () => {
    const label = 'delivery-' + delivery;
    const dispatch = seedDispatch(label);
    writeHandoff(label);
    writeLog(label);
    const prompt = delivery === 'complete'
      ? forkPromptEntry(AGENT, SESSION)
      : { type: 'user', isSidechain: true, agentId: AGENT, sessionId: SESSION, message: { role: 'user', content: '<persisted-output>partial context</persisted-output>' } };
    const transcript = writeForkTranscript(label, AGENT, SESSION, [
      prompt,
      forkAssistant(AGENT, SESSION, {
        message: { role: 'assistant', model: EXPECTED.model, stop_reason: 'tool_use', content: [{ type: 'text', text: 'done' }] }
      })
    ]);
    const handoff: ParsedHandoff = JSON.parse(fs.readFileSync(path.join(TEMP_ROOT, handoffRel(label)), 'utf8'));
    completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff,
      toolOutput: 'Log: /' + logRel(label),
      effortEvidence: { kind: 'fork', transcriptPath: transcript, agentId: AGENT, sessionId: SESSION, lastAssistantMessage: null }
    });
    const stored: SkillDispatch = readHookState(true).skill_dispatches![dispatch.window_key];
    if (delivery === 'persisted') expect(stored.failure_evidence).toMatch(/context-delivery persisted/);
    else expect(stored.failure_evidence).toBeUndefined();
    const commitsBefore: string[] = stepCommits();
    appendHandbackTail(transcript, AGENT, SESSION);
    const result: SpawnSyncReturns<string> = runReconcile();
    expect(result.status, result.stderr).toBe(0);
    if (delivery === 'persisted') {
      expect(stepCommits()).toEqual(commitsBefore);
      expect(reconcileSummary(result.stdout).reconciled).toBe(0);
    } else {
      // step_commits can never grow here (no git repo; keys mark only after
      // a real commit): the progression observable is the verified verdict
      // plus the consumed deferred entry.
      const dispatchId = SESSION + ':' + dispatch.tool_use_id;
      expect(reconcileSummary(result.stdout).results[dispatchId], 'reconcile upgrades to verified').toBe('verified');
      expect(hookState().deferred_progressions?.[dispatchId], 'progression applied: deferred entry consumed').toBeUndefined();
      expect(reconcileSummary(result.stdout).reconciled).toBe(1);
    }
  });
}

test('cleared dispatch with latest unverified record stays untouched and gains no failure', () => {
  const dispatch = seedDispatch('cleared', { claimed_at: Date.now(), completed_at: Date.now() });
  writeHandoff('cleared');
  const truncated = writeForkTranscript('cleared', AGENT, SESSION, [
    forkAssistant(AGENT, SESSION, {
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_x', name: 'Read', input: {} }] }
    })
  ]);
  seedUnverifiedForkRecord(dispatch, truncated);
  const dispatchId = SESSION + ':tu-cleared';

  const result = runReconcile();
  expect(result.status, 'reconcile exit: ' + result.stderr).toBe(0);
  const summary = reconcileSummary(result.stdout);
  expect(summary.reconciled, 'cleared dispatch is not a target').toBe(0);
  expect(summary.results[dispatchId], 'cleared dispatch absent from results').toBeUndefined();
  expect(evidenceRecords().length, 'no superseding record appended').toBe(1);
  expect(hookState().effort_failures ?? {}, 'cleared dispatch gains no failure').toEqual({});
  const stored = hookState().skill_dispatches?.[dispatch.window_key];
  expect(stored?.claimed_at !== undefined, 'dispatch still claimed').toBe(true);
});

test('deferred dispatch with still-incomplete transcript appends nothing and second run is identical', () => {
  const dispatch = seedDispatch('lagging');
  writeHandoff('lagging');
  writeLog('lagging');
  const truncated = writeForkTranscript('lagging', AGENT, SESSION, [
    forkAssistant(AGENT, SESSION, {
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_x', name: 'Read', input: {} }] }
    })
  ]);
  seedUnverifiedForkRecord(dispatch, truncated);
  const dispatchId = SESSION + ':tu-lagging';
  putDeferredProgression(dispatchId, { skillName: SKILL, logPath: logRel('lagging'), handoff_path: handoffRel('lagging'), opened_at: dispatch.opened_at });

  const first = runReconcile();
  expect(first.status, 'first reconcile exit: ' + first.stderr).toBe(0);
  expect(reconcileSummary(first.stdout).results[dispatchId]).toBe('still-unverified');
  expect(evidenceRecords().length, 'still-incomplete appends no evidence').toBe(1);
  expect(hookState().effort_failures ?? {}, 'still-incomplete writes no failure').toEqual({});
  expect(hookState().deferred_progressions?.[dispatchId], 'deferred entry kept').not.toBe(undefined);

  const evidenceAfterFirst = fs.readFileSync(EVIDENCE_PATH, 'utf8');
  const deferredAfterFirst = hookState().deferred_progressions;
  const second = runReconcile();
  expect(second.status, 'second reconcile exit: ' + second.stderr).toBe(0);
  expect(reconcileSummary(second.stdout).results[dispatchId]).toBe('still-unverified');
  expect(fs.readFileSync(EVIDENCE_PATH, 'utf8'), 'second run leaves evidence unchanged').toBe(evidenceAfterFirst);
  expect(hookState().deferred_progressions, 'second run leaves hook state unchanged').toEqual(deferredAfterFirst);
});

test('deferred dispatch whose transcript completed upgrades to verified and applies the progression once', () => {
  const dispatch = seedDispatch('deferred');
  writeHandoff('deferred');
  writeLog('deferred');
  const truncated = writeForkTranscript('deferred', AGENT, SESSION, [
    forkPromptEntry(AGENT, SESSION),
    forkAssistant(AGENT, SESSION, {
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_x', name: 'Read', input: {} }] }
    })
  ]);
  seedUnverifiedForkRecord(dispatch, truncated);
  const dispatchId = SESSION + ':tu-deferred';
  putDeferredProgression(dispatchId, { skillName: SKILL, logPath: logRel('deferred'), handoff_path: handoffRel('deferred'), opened_at: dispatch.opened_at });
  setEffortFailure(dispatchId, { skill: SKILL, phase: 'direct-mode', handoff_path: handoffRel('deferred'), status: 'unverified', record_id: 'legacy' });
  // The fork transcript finished after the lagging record: the handback
  // exchange is the last attributed entry.
  appendHandbackTail(truncated, AGENT, SESSION);

  const first = runReconcile();
  expect(first.status, 'reconcile exit: ' + first.stderr).toBe(0);
  expect(reconcileSummary(first.stdout).results[dispatchId]).toBe('verified');
  const records = evidenceRecords();
  expect(records.length, 'reconcile plus the completer each append a record').toBe(3);
  expect(records[1].status).toBe('verified');
  expect(records[1].source).toBe('cli-reconcile');
  expect(records[1].supersedes).toBe(records[0].record_id);
  expect(records[2].status, 'the drain completion writes its own verified record').toBe('verified');
  expect(hookState().effort_failures ?? {}, 'verified clears the failure').toEqual({});
  expect(hookState().deferred_progressions ?? {}, 'deferred entry consumed').toEqual({});
  expect(hookState().skill_dispatches?.[dispatch.window_key]?.completion_outcome, 'the deferred completion finalizes the live record').toBe('passed');
  // step_commits can never grow here (no git repo; keys mark only after a
  // real commit): the commit step's own stderr line is the observable that
  // the deferred completion ran to the step commit.
  expect(first.stderr, 'progression reached the step commit: stdout=' + first.stdout).toContain('[step-commit]');

  const commitsAfterFirst = stepCommits();
  const second = runReconcile();
  expect(second.status, 'second reconcile exit: ' + second.stderr).toBe(0);
  expect(reconcileSummary(second.stdout).reconciled, 'second run has no targets').toBe(0);
  expect(evidenceRecords().length, 'second run appends nothing').toBe(3);
  expect(stepCommits(), 'progression not applied twice').toEqual(commitsAfterFirst);
});

test('verified record-less pending rerun with a claimed dispatch clears the older same-handoff failure only', () => {
  const label = 'pending-clear';
  writeHandoff(label);
  writeLog(label);
  // The rerun's dispatch record: already claimed by its own completion,
  // so the pending entry reconciles through the record-less path.
  seedDispatch(label, { claimed_at: Date.now(), completed_at: Date.now() });
  const start = 'tu-pc-old';
  // Inline interval: tool_result opens it, a matching-effort assistant reply
  // carries the observed effort, a Skill tool_use closes it -> verified.
  const transcript = writeForkTranscript(label, AGENT, SESSION, [
    { type: 'user', sessionId: SESSION, isSidechain: false, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: start, content: 'ok' }] } },
    { type: 'assistant', sessionId: SESSION, isSidechain: false, version: '2.1.280', effort: EXPECTED.effort, message: { role: 'assistant', model: EXPECTED.model, stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] } },
    { type: 'assistant', sessionId: SESSION, isSidechain: false, version: '2.1.280', message: { role: 'assistant', model: EXPECTED.model, stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'next', name: 'Skill', input: {} }] } }
  ]);
  const dispatchId = SESSION + ':' + start;
  openPendingInlineCompletion(dispatchId, { session_id: SESSION, skill: SKILL, start_tool_use_id: start, transcript_path: transcript, expected: EXPECTED, ctx: { skillName: SKILL, argsPath: handoffRel(label) } });
  setEffortFailure('sess-1:pc-older', { skill: SKILL, phase: 'direct-mode', handoff_path: handoffRel(label), status: 'mismatch', record_id: 'rec-older' });
  setEffortFailure('sess-1:pc-other', { skill: SKILL, phase: 'other-phase', handoff_path: null, status: 'mismatch', record_id: 'rec-other' });

  const result = runReconcile();
  expect(result.status, result.stderr).toBe(0);
  expect(reconcileSummary(result.stdout).results[dispatchId]).toBe('verified');
  expect(Object.keys(hookState().effort_failures ?? {}), 'only the unmatched failure remains').toEqual(['sess-1:pc-other']);
  expect(hookState().pending_inline_completions?.[dispatchId], 'pending entry consumed').toBeUndefined();
});

test('a verified deferred rebuild with a claimed dispatch clears the older same-handoff failure only', () => {
  const dispatch = seedDispatch('defolder', { claimed_at: Date.now(), completed_at: Date.now() });
  writeHandoff('defolder');
  writeLog('defolder');
  const truncated = writeForkTranscript('defolder', AGENT, SESSION, [
    forkAssistant(AGENT, SESSION, {
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_x', name: 'Read', input: {} }] }
    })
  ]);
  seedUnverifiedForkRecord(dispatch, truncated);
  const dispatchId = SESSION + ':tu-defolder';
  putDeferredProgression(dispatchId, { skillName: SKILL, logPath: logRel('defolder'), handoff_path: handoffRel('defolder'), opened_at: dispatch.opened_at });
  setEffortFailure('sess-1:df-older', { skill: SKILL, phase: 'direct-mode', handoff_path: handoffRel('defolder'), status: 'mismatch', record_id: 'rec-df-old' });
  setEffortFailure('sess-1:df-other', { skill: SKILL, phase: 'other-phase', handoff_path: null, status: 'mismatch', record_id: 'rec-df-o' });
  appendHandbackTail(truncated, AGENT, SESSION);

  const result = runReconcile();
  expect(result.status, result.stderr).toBe(0);
  expect(reconcileSummary(result.stdout).results[dispatchId]).toBe('verified');
  expect(Object.keys(hookState().effort_failures ?? {}), 'only the unmatched failure remains').toEqual(['sess-1:df-other']);
  expect(hookState().deferred_progressions ?? {}, 'deferred entry consumed').toEqual({});
});

test('deferred dispatch rebuilding to mismatch appends and writes the failure', () => {
  const dispatch = seedDispatch('mismatch');
  writeHandoff('mismatch');
  writeLog('mismatch');
  const truncated = writeForkTranscript('mismatch', AGENT, SESSION, [
    forkAssistant(AGENT, SESSION, {
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_x', name: 'Read', input: {} }] }
    })
  ]);
  seedUnverifiedForkRecord(dispatch, truncated);
  const dispatchId = SESSION + ':tu-mismatch';
  putDeferredProgression(dispatchId, { skillName: SKILL, logPath: logRel('mismatch'), handoff_path: handoffRel('mismatch'), opened_at: dispatch.opened_at });
  fs.appendFileSync(truncated, JSON.stringify(forkAssistant(AGENT, SESSION, { effort: 'high' })) + '\n', 'utf8');
  appendHandbackTail(truncated, AGENT, SESSION, 'high');

  const result = runReconcile();
  expect(result.status, 'reconcile exit: ' + result.stderr).toBe(0);
  expect(reconcileSummary(result.stdout).results[dispatchId]).toBe('mismatch');
  const records = evidenceRecords();
  expect(records.length, 'one superseding record').toBe(2);
  expect(records[1].status).toBe('mismatch');
  const failure = hookState().effort_failures?.[dispatchId];
  expect(failure?.status, 'mismatch writes the failure').toBe('mismatch');
  expect(failure?.record_id, 'failure references the new record').toBe(records[1].record_id);
  expect(hookState().deferred_progressions?.[dispatchId], 'mismatch keeps the deferred entry').not.toBe(undefined);
});

test('unclassifiable deferred target stays skipped', () => {
  const dispatch = seedDispatch('unclassifiable', { expected_pin: { model: '', effort: '' } });
  writeHandoff('unclassifiable');
  writeLog('unclassifiable');
  seedUnverifiedForkRecord(dispatch, null);
  // Force the seeded record's pin empty to match its dispatch.
  const first = evidenceRecords()[0];
  first.expected = { model: '', effort: '' };
  fs.writeFileSync(EVIDENCE_PATH, JSON.stringify(first) + '\n', 'utf8');
  const dispatchId = SESSION + ':tu-unclassifiable';
  putDeferredProgression(dispatchId, { skillName: SKILL, logPath: logRel('unclassifiable'), handoff_path: handoffRel('unclassifiable'), opened_at: dispatch.opened_at });

  const result = runReconcile();
  expect(result.status, 'reconcile exit: ' + result.stderr).toBe(0);
  expect(reconcileSummary(result.stdout).results[dispatchId]).toBe('skipped-unclassifiable');
  expect(evidenceRecords().length, 'unclassifiable appends nothing').toBe(1);
  expect(hookState().deferred_progressions?.[dispatchId], 'unclassifiable keeps the deferred entry').not.toBe(undefined);
});

test('deferred dispatch retired by a verified re-run is not replayed', () => {
  const label = 'retired';
  const first = seedDispatch(label, { tool_use_id: 'tu-retired-a', agent_id: AGENT });
  writeHandoff(label);
  writeLog(label);
  const truncated = writeForkTranscript('retired', AGENT, SESSION, [
    forkAssistant(AGENT, SESSION, {
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_x', name: 'Read', input: {} }] }
    })
  ]);
  seedUnverifiedForkRecord(first, truncated);
  const firstDispatchId = SESSION + ':tu-retired-a';
  putDeferredProgression(firstDispatchId, { skillName: SKILL, logPath: logRel(label), handoff_path: handoffRel(label), opened_at: first.opened_at });

  // Verified re-run of the same skill, phase and handoff path retires the
  // older deferred progression instead of leaving it for the CLI.
  const rerun = seedDispatch(label, { tool_use_id: 'tu-retired-b', agent_id: 'agent-reconcile-2' });
  const rerunTranscript = writeForkTranscript('retired-rerun', 'agent-reconcile-2', SESSION, [
    forkPromptEntry('agent-reconcile-2', SESSION),
    forkAssistant('agent-reconcile-2', SESSION),
    ...handbackTailEntries('agent-reconcile-2', SESSION)
  ]);
  const handoff: ParsedHandoff = {
    id: 'reconcile-' + label,
    skill: SKILL,
    mode: 'direct',
    inputs: {},
    outputs: { log_path: '/' + logRel(label) }
  };
  completeDispatch(rerun, {
    skillName: SKILL,
    argsPath: rerun.handoff_path,
    handoff,
    toolOutput: 'DONE\nLog: /' + logRel(label) + '\nCoverage: complete',
    effortEvidence: {
      kind: 'fork',
      transcriptPath: rerunTranscript,
      agentId: 'agent-reconcile-2',
      sessionId: SESSION,
      lastAssistantMessage: null
    }
  });
  expect(hookState().deferred_progressions?.[firstDispatchId], 'verified re-run retires the deferred entry').toBe(undefined);
  const commitsAfterRerun = stepCommits();

  const result = runReconcile();
  expect(result.status, 'reconcile exit: ' + result.stderr).toBe(0);
  const summary = reconcileSummary(result.stdout);
  expect(summary.results[firstDispatchId], 'retired deferred entry is not a target').toBeUndefined();
  expect(stepCommits(), 'retired progression not replayed').toEqual(commitsAfterRerun);
});

afterAll(() => {
  project.cleanup();
});


test('F8: the reconcile CLI reads a positioned pending entry without its prefix', () => {
  const start: string = 'tu-positioned-cli';
  const prefix: string = (JSON.stringify({ type: 'assistant', sessionId: SESSION, message: { role: 'assistant', content: [{ type: 'text', text: 'history' }] } }) + '\n').repeat(10000);
  const transcript: string = writeForkTranscript('positioned-cli', AGENT, SESSION, [
    { type: 'user', sessionId: SESSION, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: start, content: 'ok' }] } },
    { type: 'assistant', sessionId: SESSION, message: { role: 'assistant', content: [{ type: 'tool_use', name: 'Skill', id: 'boundary', input: {} }] } }
  ]);
  const interval: string = fs.readFileSync(transcript, 'utf8');
  fs.writeFileSync(transcript, prefix + interval);
  const stat: fs.Stats = fs.statSync(transcript);
  openPendingInlineCompletion(SESSION + ':' + start, {
    session_id: SESSION, skill: SKILL, start_tool_use_id: start, transcript_path: transcript,
    start_position: { path: transcript, byte: Buffer.byteLength(prefix), dev: stat.dev, ino: stat.ino },
    expected: EXPECTED, ctx: { skillName: SKILL, argsPath: '' }
  });
  const preload: string = path.join(TEMP_ROOT, 'positioned-cli-reads.ts');
  fs.writeFileSync(preload, `import { countTranscriptReads } from ${JSON.stringify(path.join(SOURCE_ROOT, '.claude/hooks/tests/harness/transcript-read-counter'))};
const counter = countTranscriptReads();
process.on('exit', () => process.stderr.write(JSON.stringify({ bytes: counter.bytesFor(${JSON.stringify(transcript)}), whole: counter.fileReadsFor(${JSON.stringify(transcript)}) }) + '\\n'));
`);
  const result: SpawnSyncReturns<string> = spawnSync('bun', ['--preload', preload, RECONCILE_PATH], {
    cwd: TEMP_ROOT, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec'), TAMDOMA_TEST_MODE: 'true' }
  });
  expect(result.status, result.stderr).toBe(0);
  const measured: { bytes: number; whole: number } = JSON.parse(result.stderr.trim().split('\n').at(-1)!);
  expect(measured.whole).toBe(0);
  expect(measured.bytes).toBeGreaterThan(0);
  expect(measured.bytes).toBeLessThanOrEqual(Buffer.byteLength(interval) + 1);
});
