// SESSION TRACE - shared launch/capture helpers for live trace scripts.
// Runs one 'claude -p' session with hook stdin capture on (the spawn env
// routes TAMDOMA_CAPTURE_DIR at the consumer's .temp), then collects every
// Skill dispatch for its session_id from <consumer>/.temp/hook-capture/:
// pretool-<toolUseId> names the dispatch, posttool-<toolUseId> carries
// tool_response.agentId, subagentstop-<agentId> carries agent_transcript_path.
// Dispatch timestamps come from capture-file mtimes in ISO form.

import * as fs from 'fs';
import * as path from 'path';

const CAPTURE_REL = path.join('.temp', 'hook-capture');
const SESSION_TIMEOUT_MS = 1_800_000;
// Subagentstop captures land when the dispatched child settles, which
// can take the session's full budget; the wait must outlive slow children.
const STOP_WAIT_MS = 1_800_000;
const POSTTOOL_GRACE_MS = 300_000;
// Posttool fires with the tool result while the session is still alive, so
// collection (which runs after the session ended) only ever waits out hook
// flush lag. A pretool still missing its posttool past this grace is a
// blocked or dropped call: skip it instead of burning the child budget.

export interface SkillLaunch { consumer: string; prompt: string; model: string; effort: string; skipPermissions?: boolean; allowedTools?: string[]; env?: Record<string, string> }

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

async function runSession(argv: string[], cwd: string, env?: Record<string, string>): Promise<{ stdout: string; stderr: string; exitCode: number; timedOut: boolean }> {
  const proc = Bun.spawn(argv, {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, ...(env ?? {}), TAMDOMA_CAPTURE_HOOK_STDIN: '1', TAMDOMA_CAPTURE_DIR: path.join(cwd, '.temp') },
  });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    proc.kill();
  }, SESSION_TIMEOUT_MS);
  try {
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    return { stdout, stderr, exitCode, timedOut };
  } finally {
    clearTimeout(timer);
  }
}

function parseSessionId(stdout: string, exitCode: number, stderr: string): string {
  let result: { session_id?: string } | null = null;
  try {
    result = JSON.parse(stdout) as { session_id?: string };
  } catch {
    const lastLine = stdout.split('\n').filter((line) => line.trim() !== '').pop() ?? '';
    try {
      result = JSON.parse(lastLine) as { session_id?: string };
    } catch {
      result = null;
    }
  }
  if (result === null || typeof result.session_id !== 'string' || result.session_id === '') {
    throw new Error('session-trace: claude result missing session_id (exit ' + exitCode + '): '
      + stdout.slice(0, 1500) + ' | stderr: ' + stderr.slice(0, 1500));
  }
  return result.session_id;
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
  const running = runSession(argv, launch.consumer, launch.env);
  const done = (async (): Promise<SessionRecord> => {
  const { stdout, stderr, exitCode, timedOut } = await running;
  if (timedOut) {
    throw new Error('session-trace: claude session timed out after ' + SESSION_TIMEOUT_MS + 'ms');
  }
  if (exitCode !== 0) {
    throw new Error('session-trace: claude exited ' + exitCode + ': ' + stderr.slice(0, 2000));
  }
  const sessionId = parseSessionId(stdout, exitCode, stderr);

  const captureDir = path.join(launch.consumer, CAPTURE_REL);
  if (!fs.existsSync(captureDir)) {
    throw new Error('session-trace: no hook captures at ' + captureDir);
  }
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
