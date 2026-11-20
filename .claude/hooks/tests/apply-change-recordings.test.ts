/**
 * apply-change-recordings.test.ts
 *
 * Criterion proofs for the re-recorded apply-change runs
 * (apply-change-rerecord, Tamdoma/tamdoma-framework#731). Every case folder
 * under fixtures/apply-change-routes/recordings/ is read from disk:
 * - criterion 1: the recorded worker log parses as log facts with
 *   result DONE and coverage complete, and the recorded dispatch completes
 *   through the real pretool, receipt and SubagentStop hooks with
 *   completion_outcome 'passed'
 * - criterion 2: the no-change case's worker changed no file
 * - criterion 3: the recorded child transcript's first prompt carries the
 *   shared apply-change skeleton with its log step
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { contextFromHandoff, parseLogFacts } from '../infrastructure/log-facts';
import type { ParsedHandoff } from '../types';

const SOURCE_ROOT: string = path.resolve(__dirname, '../../..');
const FIXTURE_ROOT: string = path.join(SOURCE_ROOT, '.claude/hooks/tests/fixtures/apply-change-routes');
const RECORDINGS_ROOT: string = path.join(FIXTURE_ROOT, 'recordings');
const STAGING_REL = '.temp/apply-change-proof';
const NO_CHANGE_CASE = 'write-content-no-change';
const WORKSPACE = 'apply-change-test';
const SHARED_SKELETON_TITLE = '## Shared subroutine: targeted/apply-change\n';
const LOG_STEP = 'Step 6: Write the Standard Log';
const TEMP_ROOTS: string[] = [];

afterAll(() => {
  for (const root of TEMP_ROOTS) fs.rmSync(root, { recursive: true, force: true });
});

interface TranscriptEntry {
  type?: string;
  agentId?: string;
  sessionId?: string;
  version?: string;
  effort?: string;
  isSidechain?: boolean;
  message?: { model?: string; content?: unknown };
}

interface Recording {
  name: string;
  dir: string;
  handoff: ParsedHandoff;
  log: string;
  changed: Record<string, { before: string; after: string }>;
  meta: { model: string };
  transcript: TranscriptEntry[];
}

const caseNames: string[] = fs.readdirSync(RECORDINGS_ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

function readRecording(name: string): Recording {
  const dir: string = path.join(RECORDINGS_ROOT, name);
  const readJson = (file: string): unknown => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  return {
    name,
    dir,
    handoff: readJson('handoff.json') as ParsedHandoff,
    log: fs.readFileSync(path.join(dir, 'worker.log.md'), 'utf8'),
    changed: readJson('changed-files.json') as Recording['changed'],
    meta: readJson('meta.json') as Recording['meta'],
    transcript: fs.readFileSync(path.join(dir, 'child-transcript.jsonl'), 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line) as TranscriptEntry),
  };
}

function contentText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map((block) => (typeof block === 'object' && block !== null && typeof (block as { text?: unknown }).text === 'string'
      ? (block as { text: string }).text
      : ''))
    .join('\n');
}

// The worker's first prompt: the first sidechain user entry (attachment and
// replayed blob lines are not prompts).
function firstPrompt(transcript: TranscriptEntry[]): string {
  const entry = transcript.find((e) => e.type === 'user');
  expect(entry !== undefined, 'child transcript has a user entry').toBe(true);
  return contentText((entry as TranscriptEntry).message?.content);
}

test('recordings include the no-change case', () => {
  expect(caseNames, 'recording case folders').toContain(NO_CHANGE_CASE);
});

for (const name of caseNames) {
  test(`criterion 1: recorded worker log parses as DONE complete facts: ${name}`, () => {
    const r = readRecording(name);
    const facts = parseLogFacts(r.log, contextFromHandoff(r.handoff, String(r.handoff.skill)));
    expect(facts.outcome, 'log result').toBe('DONE');
    expect(facts.coverage, 'log coverage').toEqual({ kind: 'complete' });
  });

  test(`criterion 3: first child prompt carries the shared skeleton and its log step: ${name}`, () => {
    const prompt = firstPrompt(readRecording(name).transcript);
    const titleAt = prompt.indexOf(SHARED_SKELETON_TITLE);
    expect(titleAt, 'shared skeleton section in the first prompt').toBeGreaterThanOrEqual(0);
    expect(prompt.indexOf(LOG_STEP, titleAt) > titleAt, 'log step under the shared skeleton section').toBe(true);
  });

  test(`criterion 1: recorded dispatch completes through the real hooks: ${name}`, () => {
    const notice = completeThroughHooks(readRecording(name));
    expect(notice.outcome, `completion notice: ${notice.line}`).toBe('passed');
  }, { timeout: 120000 });
}

test('criterion 2: the no-change worker changed no file', () => {
  expect(caseNames, 'no-change recording present').toContain(NO_CHANGE_CASE);
  expect(readRecording(NO_CHANGE_CASE).changed, 'recorded changed files').toEqual({});
});

// ---------------------------------------------------------------------------
// Real-hook completion replay
// ---------------------------------------------------------------------------

// A project root whose .claude links every checkout entry except the case's
// skill folder, which is copied with its model line set to the recorded pin:
// the same rewrite run-apply-change-proof.ts makes inside its consumer.
function stageRoot(r: Recording): string {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-change-recordings-'));
  TEMP_ROOTS.push(root);
  spawnSync('git', ['init', '-q'], { cwd: root });
  const claudeSrc: string = path.join(SOURCE_ROOT, '.claude');
  const claudeDest: string = path.join(root, '.claude');
  fs.mkdirSync(path.join(claudeDest, 'skills'), { recursive: true });
  for (const entry of fs.readdirSync(claudeSrc)) {
    if (entry !== 'skills') fs.symlinkSync(path.join(claudeSrc, entry), path.join(claudeDest, entry));
  }
  const skill = String(r.handoff.skill);
  for (const entry of fs.readdirSync(path.join(claudeSrc, 'skills'))) {
    const from: string = path.join(claudeSrc, 'skills', entry);
    const to: string = path.join(claudeDest, 'skills', entry);
    if (entry === skill) fs.cpSync(from, to, { recursive: true });
    else fs.symlinkSync(from, to);
  }
  const skillFile: string = path.join(claudeDest, 'skills', skill, 'SKILL.md');
  fs.writeFileSync(skillFile, fs.readFileSync(skillFile, 'utf8').replace(/^model: .+$/m, 'model: ' + r.meta.model));

  for (const dir of ['compositions', 'writing']) {
    fs.cpSync(path.join(FIXTURE_ROOT, dir), path.join(root, STAGING_REL, dir), { recursive: true });
  }
  const write = (rel: string, content: string): void => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), content);
  };
  write('.spec/config.md', fs.readFileSync(path.join(SOURCE_ROOT, '.claude/workflow/.spec-template/config.md'), 'utf8'));
  write('.spec/orchestrator/state.md', '---\nworkspace: ' + WORKSPACE + '\n---\n');
  write(STAGING_REL + '/handoff-' + r.name + '.json', JSON.stringify(r.handoff, null, 2) + '\n');
  return root;
}

function runHook(root: string, hook: string, input: Record<string, unknown>): void {
  const proc = spawnSync('bun', [path.join(SOURCE_ROOT, '.claude/hooks', hook)], {
    cwd: root,
    input: JSON.stringify(input),
    encoding: 'utf8',
    timeout: 30000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_MODE: 'true', TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') },
  });
  expect(proc.status, `${hook} exit: ${proc.stderr}`).toBe(0);
}

interface Notice { outcome: string | null; line: string }

// pretool admission, forked receipt, the worker's handback when its
// transcript made one, then the SubagentStop that completes the dispatch.
function completeThroughHooks(r: Recording): Notice {
  const root = stageRoot(r);
  const skill = String(r.handoff.skill);
  const args = STAGING_REL + '/handoff-' + r.name + '.json';
  const attributed = r.transcript.filter((e) => typeof e.agentId === 'string' && typeof e.sessionId === 'string');
  const agentId = String(attributed[0].agentId);
  const sessionId = String(attributed[0].sessionId);
  const assistants = r.transcript.filter((e) => e.type === 'assistant');
  const last = assistants[assistants.length - 1];
  const toolUseId = 'toolu_apply_change_' + r.name.replace(/[^a-z]/g, '_');

  const mainTranscript: string = path.join(root, '.temp/transcripts', sessionId + '.jsonl');
  fs.mkdirSync(path.dirname(mainTranscript), { recursive: true });
  fs.writeFileSync(mainTranscript, JSON.stringify({
    type: 'assistant',
    sessionId,
    version: String(attributed[0].version),
    message: { role: 'assistant', content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }] },
  }) + '\n');
  const childTranscript: string = path.join(root, '.temp/transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  fs.mkdirSync(path.dirname(childTranscript), { recursive: true });
  fs.copyFileSync(path.join(r.dir, 'child-transcript.jsonl'), childTranscript);

  runHook(root, 'pretool/pretool-skill.ts', {
    tool_name: 'Skill', tool_input: { skill, args }, session_id: sessionId, tool_use_id: toolUseId, transcript_path: mainTranscript,
  });
  runHook(root, 'posttool/posttool-skill.ts', {
    tool_name: 'Skill', tool_input: { skill, args }, tool_response: { status: 'forked', agentId, background: true },
    session_id: sessionId, tool_use_id: toolUseId,
  });
  const logAbs: string = path.join(root, String((r.handoff.outputs as { log_path: string }).log_path).replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(logAbs), { recursive: true });
  fs.writeFileSync(logAbs, r.log);
  const handback = assistants
    .flatMap((e) => (Array.isArray(e.message?.content) ? e.message?.content as Array<Record<string, unknown>> : []))
    .find((block) => block.type === 'tool_use' && block.name === 'SubagentHandback');
  if (handback !== undefined) {
    runHook(root, 'posttool/lifecycle-posttool.ts', {
      tool_name: 'SubagentHandback', tool_use_id: String(handback.id), tool_input: handback.input,
      tool_response: { success: true }, session_id: sessionId, agent_id: agentId,
    });
  }
  runHook(root, 'posttool/subagentstop-skill.ts', {
    session_id: sessionId,
    agent_id: agentId,
    last_assistant_message: contentText(last.message?.content),
    agent_transcript_path: childTranscript,
    effort: { level: String(last.effort) },
  });

  const state = JSON.parse(fs.readFileSync(path.join(root, '.spec/workspaces', WORKSPACE, 'orchestrator/.hook-state.json'), 'utf8')) as {
    skill_dispatches?: Record<string, { completion_outcome?: string; notice_line?: string }>;
  };
  const dispatch = Object.values(state.skill_dispatches ?? {})[0];
  return { outcome: dispatch?.completion_outcome ?? null, line: String(dispatch?.notice_line ?? 'no dispatch record') };
}
