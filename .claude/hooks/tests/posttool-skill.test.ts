import * as fs from 'fs';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, test as runTest, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import type { SkillDispatch } from '../infrastructure/hook-state';

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');
const project = createTempProjectRoot('posttool-skill-');
const TEMP_ROOT = project.root;
const HOOK_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts');

const {
  invalidateCache,
  mutateHookStateStrict,
  openDeclaredOutputWindow,
  readHookState
} = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

// The nine inline skills the registry carries: no `context: fork`. The seven
// positional admin skills plus the two handoff skills whose record and
// declared-output window must stay open past the inline call.
const INLINE_HANDOFF_SKILLS = ['dev-build-emdash', 'dev-build-redirects'];
const INLINE_POSITIONAL_SKILLS = [
  'admin-apply-framework-update',
  'admin-factory-update',
  'admin-mini-blueprint',
  'admin-project-init',
  'admin-project-status',
  'admin-schema-sync',
  'admin-select-blueprint',
  'admin-select-extensions'
];

function writeRealInlineSkills(): void {
  for (const name of [...INLINE_HANDOFF_SKILLS, ...INLINE_POSITIONAL_SKILLS]) {
    const dest = path.join(TEMP_ROOT, '.claude', 'skills', name);
    fs.mkdirSync(dest, { recursive: true });
    fs.copyFileSync(
      path.join(SOURCE_ROOT, '.claude', 'skills', name, 'SKILL.md'),
      path.join(dest, 'SKILL.md')
    );
  }
}

// The record and declared-output window the pretool admission writes for a
// handoff skill: one dispatch record keyed on the normalized handoff path.
function inlinePaths(skillName: string): { handoffRel: string; logRel: string } {
  return {
    handoffRel: `.spec/orchestrator/handoffs/${skillName}-run.json`,
    logRel: `.spec/testing/logs/${skillName}/2026-11-12-run.md`
  };
}

function openInlineDispatch(skillName: string, sessionId: string): string {
  const { handoffRel, logRel } = inlinePaths(skillName);
  writeFile(handoffRel, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: skillName + '-run',
    mode: 'direct',
    skill: skillName,
    inputs: {},
    outputs: { log_path: '/' + logRel },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
  openDeclaredOutputWindow(normalizeRepoRelative(handoffRel), {
    handoff_path: '/' + handoffRel,
    exact_paths: [logRel],
    directory_roots: []
  }, Date.now(), {
    session_id: sessionId,
    skill: skillName,
    log_path: '/' + logRel,
    tool_use_id: 'tu-' + skillName
  });
  return normalizeRepoRelative(handoffRel);
}

function inlineDispatchRecord(skillName: string): Record<string, any> | undefined {
  invalidateCache();
  return (readHookState(true) as Record<string, any>).skill_dispatches?.[normalizeRepoRelative(inlinePaths(skillName).handoffRel)];
}

function inlineWindowOpen(skillName: string): boolean {
  return readHookState(true).active_declared_output_windows?.[normalizeRepoRelative(inlinePaths(skillName).handoffRel)] !== undefined;
}

const SKILL_NAME = 'test-completion-log';
const POSITIONAL_SKILL = 'test-positional-pin';
const POSITIONAL_ARGS = 'status --all';
const POSITIONAL_LOG_REL = '.spec/testing/logs/test-positional-pin/2026-11-12-run.md';
const HANDOFF_REL = '.spec/orchestrator/handoffs/skill-run.json';
const LOG_REL = '.spec/testing/logs/test-completion-log/2026-11-12-run.md';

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
  writeFile(`.claude/skills/${SKILL_NAME}/SKILL.md`, `---
name: ${SKILL_NAME}
version: "1.0.0"
description: "Fixture skill for completion semantics"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: handoff
output-type: log
---

# ${SKILL_NAME}
`);
  writeFile(`.claude/skills/${POSITIONAL_SKILL}/SKILL.md`, `---
name: ${POSITIONAL_SKILL}
version: "1.0.0"
description: "Fixture positional skill for effort pin tests"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: positional
output-type: log
---

# ${POSITIONAL_SKILL}
`);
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
  writeFile(HANDOFF_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'skill-run',
    mode: 'direct',
    skill: SKILL_NAME,
    inputs: {},
    outputs: { log_path: LOG_REL },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
}

function writeLog(relativePath: string = LOG_REL, body: string = '# Execution Log\n'): void {
  writeFile(relativePath, `---
skill: ${SKILL_NAME}
status: success
---

${body}`);
}

function openWindow(sessionId?: string): void {
  openDeclaredOutputWindow(normalizeRepoRelative(HANDOFF_REL), {
    handoff_path: HANDOFF_REL,
    exact_paths: [LOG_REL],
    directory_roots: []
  }, Date.now(), sessionId !== undefined ? {
    session_id: sessionId,
    skill: SKILL_NAME,
    log_path: LOG_REL,
    tool_use_id: 'tu-' + sessionId
  } : undefined);
}

const EXPECTED_PIN = { model: 'claude-opus-5-5', effort: 'medium' };
const EVIDENCE_PATH = path.join(TEMP_ROOT, '.spec', 'orchestrator', 'effort-evidence.jsonl');
const PRETOOL_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');
const RECONCILE_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'scripts', 'effort-evidence-reconcile.ts');
const HANDOFF2_REL = '.spec/orchestrator/handoffs/skill-run-2.json';
const LOG2_REL = '.spec/testing/logs/test-completion-log/2026-11-12-run-2.md';

// Seeds the dispatch record the pretool hook writes for a pinned dispatch:
// declared-output window plus skill_dispatches entry carrying expected_pin.
function openPinnedWindow(sessionId: string, toolUseId: string, handoffRel: string = HANDOFF_REL, logRel: string = LOG_REL): void {
  openDeclaredOutputWindow(normalizeRepoRelative(handoffRel), {
    handoff_path: handoffRel,
    exact_paths: [logRel],
    directory_roots: []
  }, Date.now(), {
    session_id: sessionId,
    skill: SKILL_NAME,
    log_path: '/' + logRel,
    tool_use_id: toolUseId
  });
  mutateHookStateStrict((state) => {
    const dispatch = state.skill_dispatches?.[normalizeRepoRelative(handoffRel)];
    if (dispatch) {
      dispatch.expected_pin = EXPECTED_PIN;
    }
  });
}

function toolResultEntry(sessionId: string, toolUseId: string): Record<string, unknown> {
  return {
    type: 'user',
    sessionId,
    isSidechain: false,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: 'ok' }] }
  };
}

function assistantEntry(sessionId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    type: 'assistant',
    sessionId,
    version: '2.1.295',
    effort: 'medium',
    isSidechain: false,
    message: {
      role: 'assistant',
      model: 'claude-opus-5-5',
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: 'note' }]
    },
    ...overrides
  };
}

// An assistant entry whose Skill tool_use closes the inline interval.
function skillCallEntry(sessionId: string, toolUseId: string): Record<string, unknown> {
  return assistantEntry(sessionId, {
    message: {
      role: 'assistant',
      model: 'claude-opus-5-5',
      stop_reason: 'tool_use',
      content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }]
    }
  });
}

function operatorPromptEntry(sessionId: string, uuid: string): Record<string, unknown> {
  return {
    type: 'user',
    sessionId,
    uuid,
    isSidechain: false,
    message: { role: 'user', content: 'next instruction' }
  };
}

function writeTranscript(name: string, entries: Array<Record<string, unknown>>): string {
  const filePath = path.join(TEMP_ROOT, '.temp', 'transcripts', name + '.jsonl');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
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

function pendingInline(): Record<string, any> {
  invalidateCache();
  return (readHookState(true) as Record<string, any>).pending_inline_completions || {};
}

function dispatchRecord(handoffRel: string = HANDOFF_REL): Record<string, any> | undefined {
  invalidateCache();
  return (readHookState(true) as Record<string, any>).skill_dispatches?.[normalizeRepoRelative(handoffRel)];
}

function effortFailures(): Record<string, any> {
  invalidateCache();
  return (readHookState(true) as Record<string, any>).effort_failures || {};
}

function runPretoolHook(sessionId: string, toolUseId: string, transcriptPath: string, handoffRel: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [PRETOOL_PATH], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: SKILL_NAME, args: handoffRel },
      session_id: sessionId,
      tool_use_id: toolUseId,
      transcript_path: transcriptPath
    }),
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

function windowOpen(): boolean {
  return readHookState(true).active_declared_output_windows?.[normalizeRepoRelative(HANDOFF_REL)] !== undefined;
}

function runHook(toolInput: Record<string, unknown>, extra: Record<string, unknown> = {}): SpawnSyncReturns<string> {
  return spawnSync('bun', [HOOK_PATH], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: SKILL_NAME, args: HANDOFF_REL, ...toolInput },
      ...extra
    }),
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

test('returned without its log closes the declared-output window', () => {
  openWindow();

  const result = runHook({}, { tool_output: 'Worker terminated before writing its log.' });

  expect(result.status, `no-log exit: ${result.stderr}`).toBe(0);
  expect(windowOpen(), 'no-log run must close the declared-output window').toBe(false);
  expect(result.stderr, 'no-log run emits the no-log INFO').toContain('returned-no-log');
});

test('async receipt is processed as a terminal return', () => {
  openWindow();

  const result = runHook({}, {
    tool_response: { isAsync: true, status: 'async_launched', agentId: 'fixture' }
  });

  expect(result.status, `async receipt exit: ${result.stderr}`).toBe(0);
  expect(windowOpen(), 'async receipt must close the declared-output window').toBe(false);
  expect(result.stderr, 'async receipt emits the no-log INFO').toContain('returned-no-log');
  expect(result.stderr, 'async receipt must not emit the deferred NOTICE').not.toContain('agent-launch-deferred');
});

test('normal completion closes the window', () => {
  writeLog(LOG_REL, '# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');
  // runHook binds TAMDOMA_TEST_SPEC_ROOT to the temp root, which has no
  // git-config.yaml: enabled default on a non-git root. Declaring an output
  // pushes the step commit into git, which fails and warns fail-open.
  writeFile(HANDOFF_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'skill-run',
    mode: 'direct',
    skill: SKILL_NAME,
    inputs: {},
    outputs: { log_path: LOG_REL, deliverable_dir: 'deliverables' },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
  // halt-record round 3: a recordless completion can never prove the log is
  // its run's product, so production admission seeds the dispatch record the
  // completion judges freshness against — the test mirrors that shape.
  openWindow('sess-normal');

  const result = runHook({}, { tool_output: `DONE\nLog: /${LOG_REL}\nCoverage: complete` });

  expect(result.status, `normal completion exit: ${result.stderr}`).toBe(0);
  expect(windowOpen(), 'normal completion must close the declared-output window').toBe(false);
  invalidateCache();
  expect(result.stderr, 'git failure surfaces as a fail-open warning').toMatch(/\[step-commit\] git .* failed exit/);
});

test('residue completion skips verification and progression', () => {
  writeFile(LOG_REL, `---
skill: ${SKILL_NAME}
status: partial
result: PARTIAL
---

# Execution Log

## Summary

Coverage: residue: header checks
`);
  openWindow();

  const result = runHook({}, { tool_output: `PARTIAL\nLog: /${LOG_REL}\nCoverage: residue: header checks` });

  expect(result.status, `residue completion exit: ${result.stderr}`).toBe(0);
  expect(windowOpen(), 'residue completion must close the declared-output window').toBe(false);
  invalidateCache();
  expect(readHookState(true).step_commits ?? [], 'residue completion records no step commit').toEqual([]);
});

test('inline pinned dispatch defers completion into pending_inline_completions', () => {
  const sessionId = 'sess-inline-defer';
  const toolUseId = 'tu-inline-defer';
  const transcript = writeTranscript('inline-defer', [toolResultEntry(sessionId, toolUseId)]);
  openPinnedWindow(sessionId, toolUseId);

  const result = runHook({}, {
    tool_output: 'DONE\nLog: /' + LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });

  expect(result.status, `deferred completion exit: ${result.stderr}`).toBe(0);
  const pending = pendingInline();
  expect(Object.keys(pending), 'one pending inline completion').toEqual([sessionId + ':' + toolUseId]);
  expect(pending[sessionId + ':' + toolUseId].expected).toEqual(EXPECTED_PIN);
  expect(pending[sessionId + ':' + toolUseId].start_tool_use_id).toBe(toolUseId);
  const dispatch = dispatchRecord();
  expect(dispatch?.claimed_at, 'deferred dispatch unclaimed').toBe(undefined);
  expect(dispatch?.completed_at, 'deferred dispatch not completed').toBe(undefined);
  expect(windowOpen(), 'deferred dispatch keeps window open').toBe(true);
  expect(readEvidenceRecords(), 'deferred dispatch records no evidence yet').toEqual([]);
  invalidateCache();
  expect(readHookState(true).step_commits ?? [], 'deferred dispatch records no step commit').toEqual([]);
});

test('inline deferral reconciles through a recordless drain using the retained admission time', () => {
  // halt-record round 3: the deferred completion can run after the dispatch
  // record is pruned. The drain then has no record to read opened_at from,
  // so the retained context must carry the admission time stamped at
  // deferral — otherwise the fresh log can never prove it belongs to the
  // run and the completion blocks NO_LOG forever.
  const sessionId = 'sess-inline-recordless';
  const toolUseId = 'tu-inline-recordless-1';
  const toolUseId2 = 'tu-inline-recordless-2';
  const transcript = writeTranscript('inline-recordless', [
    toolResultEntry(sessionId, toolUseId),
    assistantEntry(sessionId),
    skillCallEntry(sessionId, toolUseId2)
  ]);
  openPinnedWindow(sessionId, toolUseId);

  const deferred = runHook({}, {
    tool_output: 'DONE\nLog: /' + LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(deferred.status, `deferral exit: ${deferred.stderr}`).toBe(0);
  expect(Object.keys(pendingInline()), 'pending entry stored').toEqual([sessionId + ':' + toolUseId]);
  const retainedCtx = pendingInline()[sessionId + ':' + toolUseId]?.ctx as { opened_at?: number } | undefined;
  expect(retainedCtx?.opened_at, 'deferral retains the admission time').not.toBeUndefined();

  writeFile(HANDOFF2_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'skill-run-2',
    mode: 'direct',
    skill: SKILL_NAME,
    inputs: {},
    outputs: { log_path: LOG2_REL },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
  writeLog(LOG_REL, '# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');

  // The record is gone before the drain completes the retained entry.
  mutateHookStateStrict((state) => {
    delete state.skill_dispatches?.[normalizeRepoRelative(HANDOFF_REL)];
  });

  const next = runPretoolHook(sessionId, toolUseId2, transcript, HANDOFF2_REL);
  expect(next.status, `next dispatch exit: ${next.stderr}`).toBe(0);

  expect(pendingInline(), 'reconcile consumed the pending entry').toEqual({});
  const records = readEvidenceRecords();
  expect(records.length, 'one evidence record for the reconciled dispatch').toBe(1);
  expect(records[0].status).toBe('verified');
  const completionLines = next.stdout + next.stderr;
  expect(completionLines, 'recordless drain completion does not block the fresh log as predating').not.toMatch(/predates this run/);
});

test('recheck cannot complete a pinned fork skill while its host-inline interval is pending', () => {
  const skillName: string = 'dev-build-astro';
  const sessionId: string = 'sess-pinned-recheck';
  const toolUseId: string = 'tu-' + skillName;
  const { handoffRel, logRel }: { handoffRel: string; logRel: string } = inlinePaths(skillName);
  writeFile(`.claude/skills/${skillName}/SKILL.md`, fs.readFileSync(
    path.join(SOURCE_ROOT, '.claude/skills', skillName, 'SKILL.md'), 'utf8'
  ));
  const windowKey: string = openInlineDispatch(skillName, sessionId);
  mutateHookStateStrict((state) => {
    state.skill_dispatches![windowKey].expected_pin = EXPECTED_PIN;
  });
  const transcript: string = writeTranscript('pinned-recheck', [toolResultEntry(sessionId, toolUseId)]);
  const launched: SpawnSyncReturns<string> = runHook({ skill: skillName, args: handoffRel }, {
    tool_output: 'launched',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(launched.status, launched.stderr).toBe(0);
  expect(inlineDispatchRecord(skillName)?.forked).toBe(false);
  expect(Object.keys(pendingInline())).toEqual([sessionId + ':' + toolUseId]);
  writeFile(logRel, `---\nskill: ${skillName}\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\n---\n\n# log\n`);

  const replay: SpawnSyncReturns<string> = spawnSync('bun', [
    path.join(SOURCE_ROOT, '.claude/hooks/scripts/recheck-completion.ts'), '--step', skillName
  ], {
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
  expect(replay.status, replay.stdout + replay.stderr).toBe(1);
  const record: SkillDispatch = readHookState(true).skill_dispatches![windowKey];
  expect(record.claimed_at).toBeUndefined();
  expect(record.completed_at).toBeUndefined();
  expect(record.completion_outcome).toBeUndefined();
  expect(Object.keys(pendingInline())).toEqual([sessionId + ':' + toolUseId]);
  expect(inlineWindowOpen(skillName)).toBe(true);
  expect(readEvidenceRecords()).toEqual([]);
});

test('inline deferral reconciles to verified on the next Skill dispatch with one completion', () => {
  const sessionId = 'sess-inline-multi';
  const toolUseId = 'tu-inline-multi-1';
  const toolUseId2 = 'tu-inline-multi-2';
  const transcript = writeTranscript('inline-multi', [
    toolResultEntry(sessionId, toolUseId),
    assistantEntry(sessionId),
    skillCallEntry(sessionId, toolUseId2)
  ]);
  openPinnedWindow(sessionId, toolUseId);

  const deferred = runHook({}, {
    tool_output: 'DONE\nLog: /' + LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(deferred.status, `deferral exit: ${deferred.stderr}`).toBe(0);
  expect(Object.keys(pendingInline()), 'pending entry stored').toEqual([sessionId + ':' + toolUseId]);

  writeFile(HANDOFF2_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'skill-run-2',
    mode: 'direct',
    skill: SKILL_NAME,
    inputs: {},
    outputs: { log_path: LOG2_REL },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
  writeLog(LOG_REL, '# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');

  const next = runPretoolHook(sessionId, toolUseId2, transcript, HANDOFF2_REL);
  expect(next.status, `next dispatch exit: ${next.stderr}`).toBe(0);

  expect(pendingInline(), 'reconcile consumed the pending entry').toEqual({});
  const dispatch = dispatchRecord();
  expect(dispatch?.claimed_at !== undefined, 'reconciled dispatch claimed once').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'reconciled dispatch completed once').toBe(true);
  const records = readEvidenceRecords();
  expect(records.length, 'one evidence record for the reconciled dispatch').toBe(1);
  expect(records[0].status).toBe('verified');
  expect(records[0].dispatch_kind).toBe('inline');
  expect(records[0].source).toBe('inline-reconcile');
  expect(records[0].dispatch_id).toBe(sessionId + ':' + toolUseId);
  expect(records[0].interval?.end).toEqual({ kind: 'skill_tool_use', tool_use_id: toolUseId2 });
  expect(records[0].observed.assistant_messages).toBe(1);
  expect(effortFailures(), 'verified reconcile writes no failure').toEqual({});

  const completedAt = dispatchRecord()?.completed_at;
  const repeat = runReconcile();
  expect(repeat.status, `repeat reconcile exit: ${repeat.stderr}`).toBe(0);
  expect(reconcileSummary(repeat.stdout).reconciled, 'repeat reconcile has no targets').toBe(0);
  expect(readEvidenceRecords().length, 'repeat reconcile appends nothing').toBe(1);
  expect(dispatchRecord()?.completed_at, 'repeat reconcile does not re-complete').toBe(completedAt);
});

test('a deferred inline entry carries the record\'s admission position, not the scan watermark', () => {
  const sessionId = 'sess-inline-pos';
  const toolUseId = 'tu-inline-pos';
  const transcript = writeTranscript('inline-pos', [
    assistantEntry(sessionId),
    toolResultEntry(sessionId, toolUseId),
    assistantEntry(sessionId)
  ]);
  openPinnedWindow(sessionId, toolUseId);
  // Simulate an admission stamp taken at PreToolUse (before the call's
  // result) and a later reconcile watermark that advanced past it. The
  // pending entry must bind the earlier admission byte or the interval's
  // start is skipped.
  const st = fs.statSync(transcript);
  const admissionPos = { path: transcript, byte: 0, dev: st.dev, ino: st.ino };
  mutateHookStateStrict((state) => {
    const dispatch = state.skill_dispatches?.[HANDOFF_REL];
    if (dispatch) {
      dispatch.admission_position = admissionPos;
      dispatch.scan_position = { ...admissionPos, byte: fs.statSync(transcript).size };
    }
  });

  const result = runHook({}, {
    tool_output: 'DONE\nLog: /' + LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });

  expect(result.status, `deferred completion exit: ${result.stderr}`).toBe(0);
  const pending = pendingInline();
  const entry = pending[sessionId + ':' + toolUseId];
  expect(entry, 'pending entry stored').toBeDefined();
  expect(entry.start_position, 'entry binds the admission position, never the scan watermark').toEqual(admissionPos);
});

test('a deferred positional entry records that no position exists', () => {
  const sessionId = 'sess-positional-pos';
  const toolUseId = 'tu-positional-pos';
  const transcript = writeTranscript('positional-pos', [toolResultEntry(sessionId, toolUseId)]);

  const deferred = runHook({ skill: POSITIONAL_SKILL, args: POSITIONAL_ARGS }, {
    tool_output: 'DONE\nLog: /' + POSITIONAL_LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(deferred.status, `positional deferral exit: ${deferred.stderr}`).toBe(0);
  const pending = pendingInline();
  const entry = pending[sessionId + ':' + toolUseId];
  expect(entry, 'positional dispatch defers').toBeDefined();
  expect(entry.start_position, 'no dispatch record: no position exists').toBe(null);
});

test('inline positional dispatch defers on the frontmatter pin and reconciles to verified', () => {
  const sessionId = 'sess-positional-inline';
  const toolUseId = 'tu-positional-inline';
  const toolUseId2 = 'tu-positional-next';
  const transcript = writeTranscript('positional-inline', [
    toolResultEntry(sessionId, toolUseId),
    assistantEntry(sessionId),
    skillCallEntry(sessionId, toolUseId2)
  ]);

  const deferred = runHook({ skill: POSITIONAL_SKILL, args: POSITIONAL_ARGS }, {
    tool_output: 'DONE\nLog: /' + POSITIONAL_LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(deferred.status, `positional deferral exit: ${deferred.stderr}`).toBe(0);
  const pending = pendingInline();
  expect(Object.keys(pending), 'positional dispatch defers into pending_inline_completions').toEqual([sessionId + ':' + toolUseId]);
  expect(pending[sessionId + ':' + toolUseId].expected, 'pin read from skill frontmatter').toEqual(EXPECTED_PIN);
  expect(pending[sessionId + ':' + toolUseId].skill).toBe(POSITIONAL_SKILL);
  expect(readEvidenceRecords(), 'deferred positional dispatch records no evidence yet').toEqual([]);

  writeFile(HANDOFF2_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'skill-run-2',
    mode: 'direct',
    skill: SKILL_NAME,
    inputs: {},
    outputs: { log_path: LOG2_REL },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
  writeFile(POSITIONAL_LOG_REL, `---
skill: ${POSITIONAL_SKILL}
status: success
---

# Execution Log

## Summary

Did the thing.

Coverage: complete
`);

  const next = runPretoolHook(sessionId, toolUseId2, transcript, HANDOFF2_REL);
  expect(next.status, `next dispatch exit: ${next.stderr}`).toBe(0);

  expect(pendingInline(), 'reconcile consumed the positional pending entry').toEqual({});
  const records = readEvidenceRecords();
  expect(records.length, 'one evidence record for the positional dispatch').toBe(1);
  expect(records[0].status).toBe('verified');
  expect(records[0].dispatch_kind).toBe('inline');
  expect(records[0].skill).toBe(POSITIONAL_SKILL);
  expect(records[0].expected).toEqual(EXPECTED_PIN);
  expect(records[0].interval?.end).toEqual({ kind: 'skill_tool_use', tool_use_id: toolUseId2 });
  expect(effortFailures(), 'verified positional reconcile writes no failure').toEqual({});
});

test('inline skill with a stray effort opens no pending inline completion', () => {
  const sessionId = 'sess-inline-stray';
  const toolUseId = 'tu-inline-stray';
  const transcript = writeTranscript('inline-stray', [
    toolResultEntry(sessionId, toolUseId),
    assistantEntry(sessionId)
  ]);
  writeFile('.claude/skills/test-inline-stray/SKILL.md', `---
name: test-inline-stray
version: "1.0.0"
description: "Inline fixture skill with a stray effort"
model: claude-opus-5-5
effort: medium
argument-kind: positional
output-type: log
---

# test-inline-stray
`);

  const result = runHook({ skill: 'test-inline-stray', args: POSITIONAL_ARGS }, {
    tool_output: 'DONE',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(result.status, `inline stray-effort exit: ${result.stderr}`).toBe(0);
  expect(pendingInline(), 'inline skill opens no pending inline completion').toEqual({});
  expect(effortFailures(), 'inline skill records no effort failure').toEqual({});
});

test('operator prompt boundary closes the interval and the CLI completes it', () => {
  const sessionId = 'sess-inline-operator';
  const toolUseId = 'tu-inline-operator';
  const transcript = writeTranscript('inline-operator', [
    toolResultEntry(sessionId, toolUseId),
    assistantEntry(sessionId),
    operatorPromptEntry(sessionId, 'uuid-operator-1')
  ]);
  openPinnedWindow(sessionId, toolUseId);

  const deferred = runHook({}, {
    tool_output: 'DONE\nLog: /' + LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(deferred.status, `deferral exit: ${deferred.stderr}`).toBe(0);
  writeLog(LOG_REL, '# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');

  const reconcile = runReconcile();
  expect(reconcile.status, `reconcile exit: ${reconcile.stderr}`).toBe(0);
  expect(reconcileSummary(reconcile.stdout).results[sessionId + ':' + toolUseId]).toBe('verified');

  expect(pendingInline(), 'operator-closed entry consumed').toEqual({});
  const records = readEvidenceRecords();
  expect(records.length, 'one evidence record').toBe(1);
  expect(records[0].status).toBe('verified');
  expect(records[0].source).toBe('cli-reconcile');
  expect(records[0].interval?.end).toEqual({ kind: 'operator_prompt', uuid: 'uuid-operator-1' });
  const dispatch = dispatchRecord();
  expect(dispatch?.claimed_at !== undefined, 'operator-closed dispatch claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'operator-closed dispatch completed').toBe(true);
});

test('closed interval with zero assistant entries completes as no-model-request', () => {
  const sessionId = 'sess-inline-zero';
  const toolUseId = 'tu-inline-zero';
  const transcript = writeTranscript('inline-zero', [
    toolResultEntry(sessionId, toolUseId),
    operatorPromptEntry(sessionId, 'uuid-zero-1')
  ]);
  openPinnedWindow(sessionId, toolUseId);

  const deferred = runHook({}, {
    tool_output: 'DONE\nLog: /' + LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(deferred.status, `deferral exit: ${deferred.stderr}`).toBe(0);
  writeLog(LOG_REL, '# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');

  const reconcile = runReconcile();
  expect(reconcile.status, `reconcile exit: ${reconcile.stderr}`).toBe(0);
  expect(reconcileSummary(reconcile.stdout).results[sessionId + ':' + toolUseId]).toBe('no-model-request');

  const records = readEvidenceRecords();
  expect(records.length, 'one evidence record').toBe(1);
  expect(records[0].status).toBe('no-model-request');
  expect(records[0].dispatch_kind).toBe('no-model-request');
  expect(records[0].observed.assistant_messages).toBe(0);
  expect(pendingInline(), 'no-model-request entry consumed').toEqual({});
  expect(dispatchRecord()?.completed_at !== undefined, 'no-model-request dispatch completed').toBe(true);
  expect(effortFailures(), 'no-model-request writes no failure').toEqual({});
});

test('never-closed interval stays pending with no evidence and no failure', () => {
  const sessionId = 'sess-inline-open';
  const toolUseId = 'tu-inline-open';
  const transcript = writeTranscript('inline-open', [
    toolResultEntry(sessionId, toolUseId),
    assistantEntry(sessionId)
  ]);
  openPinnedWindow(sessionId, toolUseId);

  const deferred = runHook({}, {
    tool_output: 'DONE\nLog: /' + LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(deferred.status, `deferral exit: ${deferred.stderr}`).toBe(0);

  const reconcile = runReconcile();
  expect(reconcile.status, `reconcile exit: ${reconcile.stderr}`).toBe(0);
  expect(reconcileSummary(reconcile.stdout).results[sessionId + ':' + toolUseId]).toBe('still-unverified');

  const pending = pendingInline();
  expect(Object.keys(pending), 'never-closed entry stays pending').toEqual([sessionId + ':' + toolUseId]);
  expect(readEvidenceRecords(), 'never-closed appends no evidence').toEqual([]);
  expect(effortFailures(), 'never-closed writes no failure').toEqual({});
  const dispatch = dispatchRecord();
  expect(dispatch?.claimed_at, 'never-closed dispatch unclaimed').toBe(undefined);
  expect(dispatch?.completed_at, 'never-closed dispatch not completed').toBe(undefined);

  const repeat = runReconcile();
  expect(repeat.status, `repeat reconcile exit: ${repeat.stderr}`).toBe(0);
  expect(reconcileSummary(repeat.stdout).results[sessionId + ':' + toolUseId]).toBe('still-unverified');
  expect(readEvidenceRecords(), 'repeat reconcile still appends nothing').toEqual([]);
  expect(Object.keys(pendingInline()), 'repeat reconcile keeps the entry pending').toEqual([sessionId + ':' + toolUseId]);
});

test('pretool close with the closing entry absent leaves pending; a later call completes once', () => {
  const sessionId = 'sess-inline-late';
  const toolUseId = 'tu-inline-late';
  const toolUseId2 = 'tu-inline-late-2';
  const transcript = writeTranscript('inline-late', [
    toolResultEntry(sessionId, toolUseId),
    assistantEntry(sessionId)
  ]);
  openPinnedWindow(sessionId, toolUseId);

  const deferred = runHook({}, {
    tool_output: 'DONE\nLog: /' + LOG_REL + '\nCoverage: complete',
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(deferred.status, `deferral exit: ${deferred.stderr}`).toBe(0);
  expect(Object.keys(pendingInline()), 'pending entry stored').toEqual([sessionId + ':' + toolUseId]);

  // The next dispatch's own entry is not yet on disk: the interval is still
  // open, so the pending completion is left in place.
  const early = runPretoolHook(sessionId, toolUseId2, transcript, HANDOFF2_REL);
  expect(early.error, 'early pretool spawned').toBeUndefined();
  expect(Object.keys(pendingInline()), 'absent closing entry keeps pending').toEqual([sessionId + ':' + toolUseId]);
  expect(readEvidenceRecords(), 'absent closing entry appends no evidence').toEqual([]);

  fs.appendFileSync(transcript, JSON.stringify(skillCallEntry(sessionId, toolUseId2)) + '\n', 'utf8');

  const late = runPretoolHook(sessionId, toolUseId2, transcript, HANDOFF2_REL);
  expect(late.error, 'late pretool spawned').toBeUndefined();

  expect(pendingInline(), 'present closing entry consumes pending').toEqual({});
  const dispatch = dispatchRecord();
  expect(dispatch?.claimed_at !== undefined, 'dispatch claimed').toBe(true);
  expect(dispatch?.completed_at !== undefined, 'dispatch completed').toBe(true);
  const records = readEvidenceRecords();
  expect(records.length, 'one evidence record').toBe(1);
  expect(records[0].interval?.end).toEqual({ kind: 'skill_tool_use', tool_use_id: toolUseId2 });

  const completedAt = dispatchRecord()?.completed_at;
  const reconcile = runReconcile();
  expect(reconcile.status, `reconcile exit: ${reconcile.stderr}`).toBe(0);
  expect(reconcileSummary(reconcile.stdout).reconciled, 'consumed entry leaves no CLI target').toBe(0);
  expect(readEvidenceRecords().length, 'CLI does not append a second record').toBe(1);
  expect(dispatchRecord()?.completed_at, 'dispatch not completed twice').toBe(completedAt);
});

const PRETOOL_READ_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-read.ts');
const POSTTOOL_READ_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-read.ts');

function runReadHook(hookPath: string, relativePath: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [hookPath], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({ tool_name: 'Read', tool_input: { file_path: path.join(TEMP_ROOT, relativePath) }, tool_response: {} }),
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

// The additionalContext a hook hands the model, from its hookSpecificOutput
// JSON line; plain stdout lines are printed, not delivered.
// The host parses the whole stdout as one JSON object.
function deliveredContext(stdout: string, eventName: string): string {
  const output: { hookSpecificOutput: { hookEventName: string; additionalContext: string } } = JSON.parse(stdout);
  expect(output.hookSpecificOutput.hookEventName).toBe(eventName);
  return output.hookSpecificOutput.additionalContext;
}

function writeFactsLog(relativePath: string, result: string, coverage: string): void {
  writeFile(relativePath, `---
skill: ${SKILL_NAME}
result: ${result}
${coverage}
units: []
inventory: []
---

# Execution Log
`);
}

test('foreground completion delivers its result as PostToolUse additionalContext', () => {
  writeFactsLog(LOG_REL, 'PARTIAL', 'coverage:\n  residue: [header checks]');
  openWindow('sess-foreground');

  const result = runHook({}, { tool_output: `PARTIAL\nLog: /${LOG_REL}` });

  expect(result.status, `foreground completion exit: ${result.stderr}`).toBe(0);
  const context = deliveredContext(result.stdout, 'PostToolUse');
  expect(context, 'result notice delivered: ' + result.stdout).toContain('blocked');
  expect(context).toContain('LOG_RESIDUE');
  expect(context).toContain(LOG_REL);
});

test('killed completion stdout contains only its result JSON', () => {
  openWindow();
  const result: SpawnSyncReturns<string> = runHook({}, { tool_output: 'Worker terminated before writing its log.' });
  expect(result.status).toBe(0);
  const output: { hookSpecificOutput: { hookEventName: string; additionalContext: string } } = JSON.parse(result.stdout);
  expect(output.hookSpecificOutput.hookEventName).toBe('PostToolUse');
  expect(output.hookSpecificOutput.additionalContext).toContain('NO_LOG');
});

test('foreground killed run delivers a no-log result as PostToolUse additionalContext', () => {
  openWindow();

  const result = runHook({}, { tool_output: 'Worker terminated before writing its log.' });

  expect(result.status, `killed run exit: ${result.stderr}`).toBe(0);
  const context = deliveredContext(result.stdout, 'PostToolUse');
  expect(context, 'result notice delivered: ' + result.stdout).toContain('NO_LOG');
  expect(context).toMatch(/log: none/i);
});

test('deferred inline completion delivers its result on the next Skill PreToolUse', () => {
  const sessionId = 'sess-inline-deliver';
  const toolUseId = 'tu-inline-deliver-1';
  const toolUseId2 = 'tu-inline-deliver-2';
  const transcript = writeTranscript('inline-deliver', [
    toolResultEntry(sessionId, toolUseId),
    assistantEntry(sessionId),
    skillCallEntry(sessionId, toolUseId2)
  ]);
  openPinnedWindow(sessionId, toolUseId);
  const deferred = runHook({}, {
    tool_output: 'DONE\nLog: /' + LOG_REL,
    session_id: sessionId,
    tool_use_id: toolUseId,
    transcript_path: transcript
  });
  expect(deferred.status, `deferral exit: ${deferred.stderr}`).toBe(0);
  writeFile(HANDOFF2_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'skill-run-2',
    mode: 'direct',
    skill: SKILL_NAME,
    inputs: {},
    outputs: { log_path: LOG2_REL },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
  writeFactsLog(LOG_REL, 'PARTIAL', 'coverage:\n  residue: [header checks]');

  const next = runPretoolHook(sessionId, toolUseId2, transcript, HANDOFF2_REL);

  expect(next.status, `next dispatch exit: ${next.stderr}`).toBe(0);
  expect(dispatchRecord()?.completed_at !== undefined, 'deferred dispatch completed').toBe(true);
  const context = deliveredContext(next.stdout, 'PreToolUse');
  expect(context, 'result notice delivered: ' + next.stdout).toContain('LOG_RESIDUE');
  expect(context).toContain(LOG_REL);
});

test('a completion writes no pending-log state and later Read and Skill calls are neither warned nor refused', () => {
  writeFactsLog(LOG_REL, 'DONE', 'coverage: complete');
  openWindow();
  const completion = runHook({}, { tool_output: `DONE\nLog: /${LOG_REL}` });
  expect(completion.status, `completion exit: ${completion.stderr}`).toBe(0);
  invalidateCache();
  const afterCompletion = readHookState(true) as Record<string, unknown>;
  expect(afterCompletion.pending_log_reads ?? {}, 'no pending-log entry').toEqual({});

  for (let call = 0; call < 6; call++) {
    const read = runReadHook(PRETOOL_READ_PATH, '.spec/testing/notes-' + call + '.md');
    expect(read.status, `read ${call} exit: ${read.stderr}`).toBe(0);
  }
  const logRead = runReadHook(POSTTOOL_READ_PATH, LOG_REL);
  expect(logRead.status, `log read exit: ${logRead.stderr}`).toBe(0);
  invalidateCache();
  expect((readHookState(true) as Record<string, unknown>).read_acknowledgments ?? {}, 'no read acknowledgment').toEqual({});

  const sessionId = 'sess-no-gate';
  const transcript = writeTranscript('no-gate', [skillCallEntry(sessionId, 'tu-no-gate')]);
  writeFile(HANDOFF2_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'skill-run-2',
    mode: 'direct',
    skill: SKILL_NAME,
    inputs: {},
    outputs: { log_path: LOG2_REL },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
  const next = runPretoolHook(sessionId, 'tu-no-gate', transcript, HANDOFF2_REL);
  expect(next.status, `next Skill exit: ${next.stderr}`).toBe(0);
  expect(next.stdout + next.stderr, 'no log-read warning or refusal').not.toContain('pending-log');
});

test('an inline handoff Skill call runs no completion, keeps record and window open, and prints nothing', () => {
  writeRealInlineSkills();
  for (const skillName of INLINE_HANDOFF_SKILLS) {
    const sessionId = 'sess-inline-' + skillName;
    const { handoffRel, logRel } = inlinePaths(skillName);
    openInlineDispatch(skillName, sessionId);

    const result = runHook({ skill: skillName, args: handoffRel }, {
      tool_output: 'DONE\nLog: /' + logRel,
      session_id: sessionId,
      tool_use_id: 'tu-' + skillName
    });
    expect(result.status, `posttool exit for ${skillName}: ${result.stderr}`).toBe(0);
    expect(result.stdout, `no PostToolUse output for ${skillName}: ${result.stdout}`).toBe('');
    const record = inlineDispatchRecord(skillName);
    expect(record?.forked, `${skillName} record stamped forked:false`).toBe(false);
    expect(record?.claimed_at, `${skillName} record unclaimed`).toBe(undefined);
    expect(record?.completed_at, `${skillName} record not completed`).toBe(undefined);
    expect(record?.completion_outcome, `${skillName} no outcome`).toBe(undefined);
    expect(inlineWindowOpen(skillName), `${skillName} window stays open`).toBe(true);
  }
});

test('an inline Skill call still delivers completion notices other dispatches queued', () => {
  writeRealInlineSkills();
  const sessionId = 'sess-inline-notices';
  const skillName = 'dev-build-emdash';
  const { handoffRel } = inlinePaths(skillName);
  openInlineDispatch(skillName, sessionId);
  mutateHookStateStrict((state) => {
    const key = 'queued-sibling:1000';
    state.retired_completion_notices = state.retired_completion_notices || {};
    state.retired_completion_notices[key] = {
      window_key: 'queued-sibling',
      opened_at: 1000,
      session_id: sessionId,
      log_path: '',
      completed_at: Date.now(),
      notice_pending: true,
      notice_line: 'Skill test-completion-log passed — log: .spec/testing/logs/test-completion-log/2026-11-12-sib.md'
    };
  });

  const result = runHook({ skill: skillName, args: handoffRel }, {
    tool_output: 'DONE',
    session_id: sessionId,
    tool_use_id: 'tu-' + skillName
  });
  expect(result.status, `posttool exit: ${result.stderr}`).toBe(0);
  const context = deliveredContext(result.stdout, 'PostToolUse');
  expect(context).toContain('test-completion-log');
  const record = inlineDispatchRecord(skillName);
  expect(record?.completed_at, 'inline record still not completed').toBe(undefined);
  expect(inlineWindowOpen(skillName), 'inline window still open').toBe(true);
});

test('a recordless Skill call on each inline positional skill leaves nothing and prints nothing', () => {
  writeRealInlineSkills();
  for (const skillName of INLINE_POSITIONAL_SKILLS) {
    const result = runHook({ skill: skillName, args: 'status --all' }, {
      tool_output: 'done',
      session_id: 'sess-pos-' + skillName,
      tool_use_id: 'tu-pos-' + skillName
    });
    expect(result.status, `posttool exit for ${skillName}: ${result.stderr}`).toBe(0);
    expect(result.stdout, `no PostToolUse output for ${skillName}: ${result.stdout}`).toBe('');
  }
  invalidateCache();
  const state = readHookState(true) as Record<string, any>;
  expect(state.skill_dispatches ?? {}, 'no dispatch record created').toEqual({});
  expect(state.completed_notices ?? {}, 'no completion notices queued').toEqual({});
});

test('hook state holding legacy pending-log keys loads and the keys have no effect', () => {
  writeFactsLog(LOG_REL, 'DONE', 'coverage: complete');
  mutateHookStateStrict((state) => {
    const legacy = state as Record<string, unknown>;
    legacy.pending_log_reads = { ['/' + LOG_REL]: { path: '/' + LOG_REL, set_at: 1, tool_calls_since: 99 } };
    legacy.pending_log_read = { path: '/' + LOG_REL, set_at: 1, tool_calls_since: 99 };
    legacy.read_acknowledgments = { ['/' + LOG_REL]: 'deadbeef' };
  });

  const sessionId = 'sess-legacy';
  const transcript = writeTranscript('legacy', [skillCallEntry(sessionId, 'tu-legacy')]);
  writeFile(HANDOFF2_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'skill-run-2',
    mode: 'direct',
    skill: SKILL_NAME,
    inputs: {},
    outputs: { log_path: LOG2_REL },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
  const next = runPretoolHook(sessionId, 'tu-legacy', transcript, HANDOFF2_REL);

  expect(next.status, `legacy-state Skill exit: ${next.stderr}`).toBe(0);
  expect(next.stdout + next.stderr, 'legacy entries neither warn nor refuse').not.toContain('pending-log');
  invalidateCache();
  const loaded = readHookState(true) as Record<string, unknown>;
  expect(loaded.pending_log_reads, 'legacy map has no effect after load').toBeUndefined();
  expect(loaded.pending_log_read, 'legacy singular entry has no effect after load').toBeUndefined();
  expect(loaded.read_acknowledgments, 'legacy acknowledgments have no effect after load').toBeUndefined();
});

afterAll(() => {
  project.cleanup();
});
