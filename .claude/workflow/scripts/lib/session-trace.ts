// SESSION TRACE - shared launch/capture helpers for live trace scripts.
// Runs one 'claude -p' session with hook stdin capture on (the spawn env
// routes TAMDOMA_CAPTURE_DIR at the consumer's .temp), then collects every
// Skill dispatch for its session_id from <consumer>/.temp/hook-capture/:
// pretool-<toolUseId> names the dispatch, posttool-<toolUseId> carries
// tool_response.agentId, subagentstop-<agentId> carries agent_transcript_path.
// Dispatch timestamps come from capture-file mtimes in ISO form.

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const CAPTURE_REL = path.join('.temp', 'hook-capture');
const SESSION_TIMEOUT_MS = 1_800_000;
// Subagentstop captures land when the dispatched child settles, which
// can take the session's full budget; the wait must outlive slow children.
const STOP_WAIT_MS = 1_800_000;
// Denied Skill calls never produce a posttool capture, and a denied call is
// the common real-world shape (gates, phase-sequence). 15 s covers a real
// posttool delay; denied calls must not stall the ledger for minutes.
const POSTTOOL_GRACE_MS = 15_000;
// Posttool fires with the tool result while the session is still alive, so
// collection (which runs after the session ended) only ever waits out hook
// flush lag. A pretool still missing its posttool past this grace is a
// blocked or dropped call: skip it instead of burning the child budget.

export interface SkillLaunch { consumer: string; prompt: string; model: string; effort: string; skipPermissions?: boolean; allowedTools?: string[]; env?: Record<string, string>; maxBudgetUsd?: string; chrome?: boolean; timeoutMs?: number }

export interface SkillDispatchRecord {
  session_id: string; skill: string; handoff_path: string; tool_use_id: string; agent_id: string;
  child_transcript_path: string; dispatched_at: string; stopped_at: string;
}

export interface SessionRecord { argv: string[]; cwd: string; session_id: string; dispatches: SkillDispatchRecord[] }

export interface TranscriptEntry {
  type?: string;
  agentId?: string;
  sessionId?: string;
  version?: string;
  effort?: string;
  message?: { model?: string };
}

export interface TierCheck { pass: boolean; failure: string | null }

export interface GateRecord { gate_handoff_id: string; repairs_path: string; repairs_sha256: string; repair_unit_ids: string[]; accepted: boolean }

export interface TraceReceipt<E> {
  label: 'live' | 'fixture';
  source_revision: string;
  sessions: SessionRecord[];
  gates: GateRecord[];
  extension: E;
}

function readCapture(captureDir: string, file: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(captureDir, file), 'utf8')) as Record<string, unknown>;
}

function captureMtime(filePath: string): string {
  return fs.statSync(filePath).mtime.toISOString();
}

async function waitForCapture(filePath: string): Promise<void> {
  const deadline = Date.now() + STOP_WAIT_MS;
  while (!fs.existsSync(filePath)) {
    if (Date.now() > deadline) throw new Error('session-trace: timed out waiting for ' + filePath);
    await Bun.sleep(1000);
  }
}

async function posttoolLanded(filePath: string): Promise<boolean> {
  const deadline = Date.now() + POSTTOOL_GRACE_MS;
  while (!fs.existsSync(filePath)) {
    if (Date.now() > deadline) return false;
    await Bun.sleep(1000);
  }
  return true;
}

async function runSession(argv: string[], cwd: string, env?: Record<string, string>, timeoutMs: number = SESSION_TIMEOUT_MS): Promise<{ stdout: string; stderr: string; exitCode: number; timedOut: boolean }> {
  // stdout/stderr go to files, not pipes: a piped reader stalls forever when
  // any grandchild inherits the write end, and the session output is small
  // enough that a file is simpler. The wait polls proc.exitCode and falls
  // back to /proc/<pid> state, because Bun's exit watcher has been observed
  // to miss exits when many spawned children terminate together (zombies
  // that never resolve proc.exited). The poll deadline replaces the kill
  // timer so a wedged watcher still times the session out.
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-trace-'));
  const stdoutPath = path.join(tmpDir, 'stdout.json');
  const stderrPath = path.join(tmpDir, 'stderr.log');
  const proc = Bun.spawn(argv, {
    cwd,
    stdout: Bun.file(stdoutPath),
    stderr: Bun.file(stderrPath),
    env: { ...process.env, ...(env ?? {}), TAMDOMA_CAPTURE_HOOK_STDIN: '1', TAMDOMA_CAPTURE_DIR: path.join(cwd, '.temp') },
  });
  let timedOut = false;
  const deadline = Date.now() + timeoutMs;
  try {
    while (proc.exitCode === null) {
      let state: string | null = null;
      try {
        const stat = fs.readFileSync('/proc/' + proc.pid + '/stat', 'utf8');
        state = stat.slice(stat.lastIndexOf(')') + 2, stat.lastIndexOf(')') + 3);
      } catch {
        state = null; // reaped elsewhere
      }
      if (state === 'Z' || state === null || state === 'X') {
        // The child is gone but exitCode may not have been delivered yet;
        // wait for the real code instead of misreading a dead child as 0.
        const grace = Date.now() + 5000;
        while (proc.exitCode === null && Date.now() < grace) await Bun.sleep(25);
        break;
      }
      if (Date.now() > deadline) {
        timedOut = true;
        proc.kill();
        break;
      }
      await Bun.sleep(1000);
    }
    const stdout = fs.existsSync(stdoutPath) ? fs.readFileSync(stdoutPath, 'utf8') : '';
    const stderr = fs.existsSync(stderrPath) ? fs.readFileSync(stderrPath, 'utf8') : '';
    // A zombie leaves exitCode unset; the JSON result carries is_error, so
    // treat a missing code as success and let the result parse decide.
    return { stdout, stderr, exitCode: proc.exitCode ?? 0, timedOut };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function parseResult(stdout: string): Record<string, unknown> | null {
  for (const text of [stdout, stdout.split('\n').filter((l) => l.trim() !== '').pop() ?? '']) {
    try { const v = JSON.parse(text) as unknown; if (typeof v === 'object' && v !== null && !Array.isArray(v)) return v as Record<string, unknown>; } catch { /* next */ }
  }
  return null;
}
function parseSessionId(stdout: string, exitCode: number, stderr: string): string {
  const result = parseResult(stdout);
  if (result === null || typeof result.session_id !== 'string' || result.session_id === '') {
    throw new Error('session-trace: claude result missing session_id (exit ' + exitCode + '): '
      + stdout.slice(0, 1500) + ' | stderr: ' + stderr.slice(0, 1500));
  }
  return result.session_id;
}

type Json = Record<string, unknown>;
type TokenUsage = Record<string, { inputTokens: number; outputTokens: number }>;

const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

// Per-model token sums of assistant messages, one count per message id
// (stream-json and transcripts repeat a message once per content block).
export function assistantUsage(lines: Json[]): TokenUsage {
  const byId = new Map<string, { model: string; input: number; output: number }>();
  lines.forEach((line: Json, i: number) => {
    const message = line.message;
    if (line.type !== 'assistant' || !isRecord(message) || !isRecord(message.usage) || typeof message.model !== 'string') return;
    const id = typeof message.id === 'string' ? message.id : 'line-' + i;
    const input = typeof message.usage.input_tokens === 'number' ? message.usage.input_tokens : 0;
    const output = typeof message.usage.output_tokens === 'number' ? message.usage.output_tokens : 0;
    byId.set(id, { model: message.model, input, output });
  });
  return [...byId.values()].reduce((acc: TokenUsage, m) => {
    const prev = acc[m.model] ?? { inputTokens: 0, outputTokens: 0 };
    return { ...acc, [m.model]: { inputTokens: prev.inputTokens + m.input, outputTokens: prev.outputTokens + m.output } };
  }, {});
}

export type SessionCost = { known: true; subtype: string; total_cost_usd: number } | { known: false };
export class SessionExitError extends Error {
  constructor(message: string, readonly exitCode: number, readonly timedOut: boolean, readonly cost: SessionCost) { super(message); this.name = 'SessionExitError'; }
}
export function sessionCost(stdout: string): SessionCost {
  const r = parseResult(stdout);
  return r !== null && typeof r.subtype === 'string' && typeof r.total_cost_usd === 'number' ? { known: true, subtype: r.subtype, total_cost_usd: r.total_cost_usd } : { known: false };
}
export function sessionExitError(run: { stdout: string; stderr: string; exitCode: number; timedOut: boolean }): SessionExitError {
  return new SessionExitError('session-trace: claude ' + (run.timedOut ? 'timed out' : 'exited ' + run.exitCode) + ': ' + run.stderr.slice(0, 2000), run.exitCode, run.timedOut, sessionCost(run.stdout));
}

export interface SkillLaunchHandle { done: Promise<SessionRecord> }

// Permission mode: default skips all permission prompts; skipPermissions ===
// false drops the skip flag and grants only the listed tools (default Skill),
// leaving every other tool to the consumer's own permission settings.
// Callers needing a backgroundable, stoppable worker pass Task plus TaskStop:
// Skill children block their -p parent until completion, while Task children
// run concurrently and stop by id.
export function buildArgv(launch: SkillLaunch): string[] {
  const argv = [
    'claude', '-p', '--output-format', 'json',
    '--model', launch.model, '--effort', launch.effort,
    launch.prompt,
  ];
  if (launch.maxBudgetUsd !== undefined) argv.push('--max-budget-usd', launch.maxBudgetUsd);
  if (launch.chrome === true) argv.push('--chrome');
  if (launch.skipPermissions === false) {
    argv.push('--allowedTools', ...(launch.allowedTools ?? ['Skill']));
  } else {
    argv.push('--dangerously-skip-permissions');
  }
  return argv;
}

// Spawn-first split of launchSkillSession: the claude process starts inside
// runSession before this resolves; done carries the unchanged run+collect
// tail. Callers that need the lease freed mid-session (the chunked batch
// lane) watch captures themselves while done keeps running.
export async function launchSkillSessionAsync(launch: SkillLaunch): Promise<SkillLaunchHandle> {
  const argv = buildArgv(launch);
  const running = runSession(argv, launch.consumer, launch.env, launch.timeoutMs);
  const done = (async (): Promise<SessionRecord> => {
  const { stdout, stderr, exitCode, timedOut } = await running;
  if (timedOut || exitCode !== 0) throw sessionExitError({ stdout, stderr, exitCode, timedOut });
  const sessionId = parseSessionId(stdout, exitCode, stderr);

  // Prompt-only sessions produce no pretool Skill captures; the dir exists
  // so the scan below returns an empty dispatch list instead of throwing.
  const captureDir = path.join(launch.consumer, CAPTURE_REL);
  fs.mkdirSync(captureDir, { recursive: true });
  // The raw claude result is useful to capture callers (cost, modelUsage);
  // keep it beside the hook captures, named by session.
  fs.writeFileSync(path.join(captureDir, 'result-' + sessionId + '.json'), stdout);
  const pretoolFiles = fs
    .readdirSync(captureDir)
    .filter((file) => file.startsWith('pretool-'))
    .sort()
    .filter((file) => {
      const payload = readCapture(captureDir, file);
      const input = payload.tool_input as { skill?: unknown } | undefined;
      return payload.session_id === sessionId && typeof input?.skill === 'string';
    });
  const dispatches: SkillDispatchRecord[] = [];
  for (const pretoolFile of pretoolFiles) {
    const pretoolPath = path.join(captureDir, pretoolFile);
    const pretool = readCapture(captureDir, pretoolFile);
    const toolUseId = pretool.tool_use_id;
    if (typeof toolUseId !== 'string' || toolUseId === '') {
      throw new Error('session-trace: pretool capture missing tool_use_id: ' + pretoolPath);
    }
    const posttoolPath = path.join(captureDir, 'posttool-' + toolUseId + '.json');
    if (!(await posttoolLanded(posttoolPath))) continue;
    const posttool = readCapture(captureDir, 'posttool-' + toolUseId + '.json');
    const toolResponse = posttool.tool_response as { agentId?: string } | undefined;
    if (typeof toolResponse?.agentId !== 'string' || toolResponse.agentId === '') continue;
    const agentId = toolResponse.agentId;

    const stopPath = path.join(captureDir, 'subagentstop-' + agentId + '.json');
    await waitForCapture(stopPath);
    const stop = readCapture(captureDir, 'subagentstop-' + agentId + '.json');
    const childTranscriptPath = stop.agent_transcript_path;
    if (typeof childTranscriptPath !== 'string' || childTranscriptPath === '') {
      throw new Error('session-trace: subagentstop capture missing agent_transcript_path: ' + stopPath);
    }
    const input = pretool.tool_input as { skill: string; args?: unknown };
    dispatches.push({
      session_id: sessionId,
      skill: input.skill,
      handoff_path: typeof input.args === 'string' ? input.args : '',
      tool_use_id: toolUseId,
      agent_id: agentId,
      child_transcript_path: childTranscriptPath,
      dispatched_at: captureMtime(pretoolPath),
      stopped_at: captureMtime(stopPath),
    });
  }
  dispatches.sort((a, b) => a.tool_use_id.localeCompare(b.tool_use_id));
  if (pretoolFiles.length > 0 && dispatches.length === 0) {
    throw new Error('session-trace: session ' + sessionId + ' made ' + pretoolFiles.length + ' Skill call(s) but none produced a dispatch receipt');
  }
  return { argv, cwd: launch.consumer, session_id: sessionId, dispatches };
  })();
  return { done };
}

export async function launchSkillSession(launch: SkillLaunch): Promise<SessionRecord> {
  return await (await launchSkillSessionAsync(launch)).done;
}

export function checkChildTier(
  record: SkillDispatchRecord,
  transcript: { path: string; entries: TranscriptEntry[] },
  expected: { model: string; effort: string },
): TierCheck {
  if (path.resolve(transcript.path) !== path.resolve(record.child_transcript_path)) {
    return { pass: false, failure: 'unrelated-child' };
  }
  for (const entry of transcript.entries) {
    if (entry.agentId !== record.agent_id || entry.sessionId !== record.session_id) {
      return { pass: false, failure: 'unrelated-child' };
    }
  }
  const assistant = transcript.entries.filter((entry) => entry.type === 'assistant');
  if (assistant.length === 0) {
    return { pass: false, failure: 'no-assistant-requests' };
  }
  for (const entry of assistant) {
    if (entry.effort === undefined) {
      return { pass: false, failure: 'effort-missing' };
    }
    if (entry.message?.model !== expected.model) {
      return { pass: false, failure: 'model-mismatch' };
    }
    if (entry.effort !== expected.effort) {
      return { pass: false, failure: 'effort-mismatch' };
    }
  }
  return { pass: true, failure: null };
}
