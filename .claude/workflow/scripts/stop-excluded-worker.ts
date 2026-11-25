#!/usr/bin/env bun
/**
 * stop-excluded-worker.ts - stop an excluded worker by its recorded task id
 * and confirm termination before close or any colliding write is allowed.
 *
 *   stop-excluded-worker.ts <task-id> [--state <state.md>] [--still-ms <n>] [--force] [--session-ended]
 *
 * The id resolves through the framework's recorded-task lookup, including
 * real receipt ids stashed when a bind was refused or lost. The agent loop
 * is: run once, issue TaskStop for the printed task id, wait for the stop
 * hook to complete the dispatch, run again to confirm and record.
 * Confirmation requires a completed dispatch, harness attestation that the
 * worker ended (a taskstop/subagentstop hook capture, stop evidence on the
 * record, or a DONE success log), and stillness across the dispatch's full
 * declared output authority. --force bypasses only excluded attribution,
 * never termination attestation, completion, or stillness.
 *
 * --session-ended replaces the TaskStop loop for a worker whose session
 * already died: instead of attestation it proves the harness's session task
 * directory and every launched shell's output file exist unheld and still,
 * then closes the record as a killed run in one identity-guarded write. On
 * a completed record the flag changes nothing.
 *
 * Exit 0 after the termination record is written (or already present);
 * exit 1 with a STOP_EXCLUDED_* refusal; exit 2 on usage; exit 3 when the
 * worker is still running (TaskStop instruction on stdout).
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  buildDeclaredOutputAuthority,
  closeSessionEndedAttempt,
  handoffWritePaths,
  isNeverForked,
  readLedgerEntry,
  readHookState,
  recordDeclaredRoots,
  recordTermination,
  recoverForkedReceipt,
  resolveDispatchByTaskId,
  terminationForAttempt,
  type AgentLifecycleEntry,
  type ConfirmedTermination,
  type SkillDispatch
} from '../../hooks/infrastructure/hook-state';
import { parseHandoffFile } from '../../hooks/infrastructure/handoff';
import { captureTerminalSnapshot } from '../../hooks/infrastructure/step-baseline';
import { extractFrontmatter, isFrontmatterError } from '../../hooks/infrastructure/frontmatter-utils';
import { normalizeRepoRelative, repoRoot, resolveInRepo, resolveRepoPathField } from '../../hooks/infrastructure/paths';
import { readRetiredSet } from '../../skills/_shared/scripts/active-set';
import type { ParsedHandoff } from '../../hooks/types';

const USAGE = 'usage: stop-excluded-worker.ts <task-id> [--state <state.md>] [--still-ms <n>] [--force] [--session-ended]';

export interface StillSample {
  mtimeMs: number;
  size: number;
}

export interface StillDeps {
  stat: (target: string) => StillSample | null;
  sleep: (ms: number) => Promise<void>;
  // Re-reads the target set at each sample; defaults to the fixed `targets`
  // argument. A live lister catches files created mid-window under a
  // declared directory.
  list?: () => string[];
}

function defaultStat(target: string): StillSample | null {
  try {
    const stat = fs.statSync(target);
    return { mtimeMs: stat.mtimeMs, size: stat.size };
  } catch {
    return null;
  }
}

/** True when every target is byte-identical across the still window. A target
 * missing on both samples is still; appearing or vanishing is a change. */
export async function confirmStill(
  targets: string[],
  stillMs: number,
  deps: StillDeps = { stat: defaultStat, sleep: Bun.sleep }
): Promise<boolean> {
  const list = deps.list ?? (() => targets);
  const before = new Map(list().map((target) => [target, deps.stat(target)]));
  await deps.sleep(stillMs);
  const after = new Map(list().map((target) => [target, deps.stat(target)]));
  if (before.size !== after.size) {
    return false;
  }
  for (const [target, sample] of before) {
    if (!after.has(target)) {
      return false;
    }
    const next = after.get(target) as StillSample | null;
    if (sample === null || next === null) {
      if (sample !== next) {
        return false;
      }
      continue;
    }
    if (sample.mtimeMs !== next.mtimeMs || sample.size !== next.size) {
      return false;
    }
  }
  return true;
}

export class StopRefusal extends Error {
  readonly code: string;

  constructor(code: string, detail: string) {
    super(code + ': ' + detail);
    this.name = 'StopRefusal';
    this.code = code;
  }
}

// Every file under the dispatch's declared output authority: the log, the
// handoff's exact paths, and a recursive walk of each directory root. New,
// changed, or vanished files all fail stillness.
export function windowTargets(dispatch: SkillDispatch, handoff: ParsedHandoff | null): string[] {
  const targets = new Set<string>();
  const addRepoPath = (repoPath: string): void => {
    try {
      targets.add(resolveRepoPathField(repoPath));
    } catch {
      // Unresolvable declared path: nothing observable on disk.
    }
  };
  if (typeof dispatch.log_path === 'string' && dispatch.log_path !== '') {
    addRepoPath(dispatch.log_path);
  }
  if (handoff === null) {
    return [...targets];
  }
  const authority = buildDeclaredOutputAuthority(dispatch.handoff_path, handoff);
  for (const exact of authority.exact_paths) {
    addRepoPath(exact);
  }
  for (const root of authority.directory_roots) {
    let rootAbs: string;
    try {
      rootAbs = resolveRepoPathField(root);
    } catch {
      continue;
    }
    const stack: string[] = [rootAbs];
    while (stack.length > 0) {
      const dir = stack.pop() as string;
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        const abs = dir + '/' + entry.name;
        if (entry.isDirectory() && !entry.isSymbolicLink()) {
          stack.push(abs);
        } else if (entry.isFile()) {
          targets.add(abs);
        }
      }
    }
  }
  return [...targets];
}

export interface TerminationAttestation {
  kind: 'taskstop-capture' | 'subagentstop-capture' | 'stop-evidence' | 'done-log';
  detail: string;
}

// Hook captures are keyed by tool_use_id, so every taskstop/subagentstop
// capture is scanned for content naming one of the dispatch's real ids.
function captureAttestation(dispatch: SkillDispatch): TerminationAttestation | null {
  const ids = [dispatch.task_id, dispatch.agent_id, dispatch.unbound_task_id, dispatch.unbound_agent_id]
    .filter((id): id is string => typeof id === 'string' && id !== '');
  if (ids.length === 0) {
    return null;
  }
  // TAMDOMA_CAPTURE_DIR matches the spawner's capture root; unset keeps the
  // legacy <repo>/.temp/hook-capture lookup.
  const captureDir = process.env.TAMDOMA_CAPTURE_DIR
    ? path.join(process.env.TAMDOMA_CAPTURE_DIR, 'hook-capture')
    : resolveInRepo('.temp', 'hook-capture');
  let files: string[];
  try {
    files = fs.readdirSync(captureDir);
  } catch {
    return null;
  }
  for (const file of files) {
    if (!file.startsWith('taskstop-') && !file.startsWith('subagentstop-')) {
      continue;
    }
    let raw = '';
    try {
      raw = fs.readFileSync(path.join(captureDir, file), 'utf8');
    } catch {
      continue;
    }
    const namesId = ids.some((id) => raw.includes(id));
    if (!namesId) {
      continue;
    }
    if (file.startsWith('subagentstop-')) {
      return { kind: 'subagentstop-capture', detail: file };
    }
    if (/killed|stopped/i.test(raw)) {
      return { kind: 'taskstop-capture', detail: file };
    }
  }
  return null;
}

function doneLogAttestation(dispatch: SkillDispatch): TerminationAttestation | null {
  if (typeof dispatch.log_path !== 'string' || dispatch.log_path === '') {
    return null;
  }
  let abs: string;
  try {
    abs = resolveRepoPathField(dispatch.log_path);
  } catch {
    return null;
  }
  if (!fs.existsSync(abs)) {
    return null;
  }
  const frontmatter = extractFrontmatter(fs.readFileSync(abs, 'utf8'));
  if (frontmatter === null || isFrontmatterError(frontmatter)) {
    return null;
  }
  const result = String(frontmatter.result ?? '').toLowerCase();
  const status = String(frontmatter.status ?? '').toLowerCase();
  if (result === 'done' || status === 'success') {
    return { kind: 'done-log', detail: dispatch.log_path };
  }
  return null;
}

// Harness attestation that the worker ended, strongest first: a hook capture
// for the stop (live-trace runs), hook failure evidence naming the stop, or
// a DONE success log (a terminal return means the process ended).
export function findAttestation(dispatch: SkillDispatch): TerminationAttestation | null {
  // halt-record (D8): the attestation reads the retired killed prefix and
  // the current NO_LOG record alike.
  return captureAttestation(dispatch)
    ?? (typeof dispatch.failure_evidence === 'string' && /taskstop|killed run|NO_LOG:/i.test(dispatch.failure_evidence)
      ? { kind: 'stop-evidence', detail: dispatch.failure_evidence.slice(0, 120) }
      : null)
    ?? doneLogAttestation(dispatch);
}

export interface ConfirmOptions {
  stillMs: number;
}

// Confirm a completed dispatch's termination and record it. Throws
// StopRefusal when unattested or still writing. Callers
// check attribution and completion before calling.
export async function confirmDispatchTermination(
  dispatch: SkillDispatch,
  opts: ConfirmOptions
): Promise<ConfirmedTermination> {
  const windowKey = dispatch.window_key;
  const handoff = dispatch.handoff_path !== '' ? parseHandoffFile(dispatch.handoff_path)?.handoff ?? null : null;
  const attestation = findAttestation(dispatch);
  if (attestation === null) {
    throw new StopRefusal(
      'STOP_EXCLUDED_UNATTESTED',
      'dispatch ' + windowKey + ' has no harness attestation that its worker ended (no taskstop/subagentstop capture, stop evidence, or DONE log)'
    );
  }
  const still = await confirmStill(windowTargets(dispatch, handoff), opts.stillMs, {
    stat: defaultStat,
    sleep: Bun.sleep,
    list: () => windowTargets(dispatch, handoff)
  });
  if (!still) {
    throw new StopRefusal(
      'STOP_EXCLUDED_STILL_WRITING',
      'dispatch ' + windowKey + ' output changed during the still window; rerun after writes stop'
    );
  }
  const record: ConfirmedTermination = {
    dispatch_id: windowKey,
    task_id: dispatch.task_id ?? dispatch.unbound_task_id ?? dispatch.agent_id ?? dispatch.unbound_agent_id ?? windowKey,
    stopped_at: new Date().toISOString(),
    confirmed: true,
    attempt: {
      session_id: dispatch.session_id,
      opened_at: dispatch.opened_at,
      ...(dispatch.tool_use_id !== undefined ? { tool_use_id: dispatch.tool_use_id } : {})
    }
  };
  if (!recordTermination(windowKey, record)) {
    throw new StopRefusal('STOP_EXCLUDED_ATTEMPT_REPLACED', 'dispatch ' + windowKey + ' was replaced since the proofs ran');
  }
  return record;
}

function parseArgs(argv: string[]): { taskId: string; statePath?: string; stillMs: number; force: boolean; sessionEnded: boolean } {
  let taskId: string | null = null;
  let statePath: string | undefined;
  let stillMs = 8000;
  let force = false;
  let sessionEnded = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--state') {
      const value = argv[i + 1];
      if (value === undefined) {
        throw new Error(USAGE);
      }
      statePath = value;
      i++;
    } else if (arg === '--still-ms') {
      const value = argv[i + 1];
      if (value === undefined || !/^\d+$/.test(value)) {
        throw new Error(USAGE);
      }
      stillMs = Number(value);
      i++;
    } else if (arg === '--force') {
      force = true;
    } else if (arg === '--session-ended') {
      sessionEnded = true;
    } else if (!arg.startsWith('-') && taskId === null) {
      taskId = arg;
    } else {
      throw new Error(USAGE);
    }
  }
  if (taskId === null) {
    throw new Error(USAGE);
  }
  return { taskId, statePath, stillMs, force, sessionEnded };
}

function bestTaskId(dispatch: SkillDispatch, requested: string): string {
  return dispatch.task_id ?? dispatch.agent_id
    ?? dispatch.unbound_task_id ?? dispatch.unbound_agent_id ?? requested;
}

// The harness's per-session task directory: <tmpRoot>/<cwd slug>/<session>/
// tasks. The slug is the Claude projects-dir encoding of the session's cwd —
// every '/' and '.' replaced by '-' — recovered from the resolved calling
// transcript's directory when the record carries one, else from the repo
// root. Shell outputs land as <dir>/<shellId>.output.
function sessionTasksDir(record: SkillDispatch): string {
  const tmpRoot = process.env.CLAUDE_CODE_TMPDIR ?? path.join(os.tmpdir(), 'claude-' + os.userInfo().uid);
  const transcript = record.caller_transcript_path ?? record.transcript_path;
  const slug = typeof transcript === 'string' && transcript !== ''
    ? transcript.match(/\/projects\/([^/]+)\//)?.[1] ?? path.basename(path.dirname(transcript))
    : repoRoot().replace(/[/.]/g, '-');
  return path.join(tmpRoot, slug, record.session_id, 'tasks');
}

// Live *.output files under the session task directory, re-read on each
// call so a file appearing mid-window fails stillness.
function taskDirOutputs(dir: string): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.output'))
    .map((entry) => path.join(dir, entry.name));
}

function linkHoldsTarget(link: string, target: string): boolean {
  return link === target || link.startsWith(target + '/');
}

// Type of an fd's link target through /proc (the link itself always
// resolves); null on vanished targets, non-files, or any scan race.
function fdTargetKind(fdLink: string): 'file' | 'directory' | null {
  try {
    const stat = fs.statSync(fdLink);
    return stat.isDirectory() ? 'directory' : stat.isFile() ? 'file' : null;
  } catch {
    return null;
  }
}

// An fd holds a directory target only when the fd is a directory handle
// inside it; a file target only when the fd names that exact path. An fd
// open on a file *under* a directory never holds the directory itself.
function fdHoldsTarget(procDir: string, fd: string, target: string): boolean {
  const fdLink = procDir + '/fd/' + fd;
  let link: string;
  try {
    link = fs.readlinkSync(fdLink);
  } catch {
    return false;
  }
  const kind = fdTargetKind(fdLink);
  if (kind === 'directory') {
    return linkHoldsTarget(link, target);
  }
  return kind === 'file' && link === target;
}

// Pids holding the target open under /proc: a cwd, root, or fd symlink
// resolving to the target or a path beneath it. Own pid and parent are
// excluded. Returns null when /proc itself is unreadable so callers can
// fail closed; per-pid scan races (exit, foreign uid) just skip the pid.
function holderPids(target: string): number[] | null {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync('/proc', { withFileTypes: true });
  } catch {
    return null;
  }
  const self = process.pid;
  const parent = process.ppid;
  const pids: number[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^\d+$/.test(entry.name)) {
      continue;
    }
    const pid = Number(entry.name);
    if (pid === self || pid === parent) {
      continue;
    }
    const procDir = '/proc/' + entry.name;
    try {
      const held = [procDir + '/cwd', procDir + '/root'].some((linkPath) => {
        try {
          return linkHoldsTarget(fs.readlinkSync(linkPath), target);
        } catch {
          return false;
        }
      }) || fs.readdirSync(procDir + '/fd').some((fd) => fdHoldsTarget(procDir, fd, target));
      if (held) {
        pids.push(pid);
      }
    } catch {
      // Process gone or fd dir unreadable: no observable hold.
    }
  }
  return pids;
}

function heldRefusal(code: string, target: string, pids: number[] | null): StopRefusal {
  return pids === null
    ? new StopRefusal(code, 'cannot read /proc to prove ' + target + ' unheld')
    : new StopRefusal(code, target + ' is held by pid(s) ' + pids.join(', '));
}

// The worker identity a dead-session close must prove gone: the bound
// agent, the stashed unbound receipt, or a receipt recovered from the
// caller transcript. A never-forked record spawned no worker, so no
// identity and no launched shells exist to prove.
function sessionWorker(dispatch: SkillDispatch): { agentId: string; taskId: string } {
  const agentId = dispatch.agent_id ?? dispatch.unbound_agent_id ?? null;
  if (agentId !== null) {
    return { agentId, taskId: dispatch.task_id ?? dispatch.unbound_task_id ?? agentId };
  }
  const recovered = recoverForkedReceipt(dispatch);
  if ('receipt' in recovered) {
    return { agentId: recovered.receipt.agentId, taskId: recovered.receipt.taskId ?? recovered.receipt.agentId };
  }
  throw new StopRefusal(
    'STOP_EXCLUDED_WORKER_UNRESOLVED',
    'dispatch ' + dispatch.window_key + ': ' + recovered.refused
  );
}

// Proof-gated close for an unfinished record whose session died (D1-D4):
// resolve the worker, prove the session task directory exists unheld, prove
// every launched shell's output exists unheld, prove stillness across the
// declared window plus live task-dir outputs, then close in one
// identity-guarded write. Every refusal leaves hook state byte-identical.
async function closeEndedSession(
  dispatch: SkillDispatch,
  handoff: ParsedHandoff | null,
  opts: ConfirmOptions
): Promise<void> {
  const windowKey = dispatch.window_key;
  const worker = isNeverForked(dispatch) ? null : sessionWorker(dispatch);
  const entry: AgentLifecycleEntry | null | undefined = worker === null
    ? null
    : readLedgerEntry(readHookState(true), dispatch.session_id, worker.agentId);
  if (entry === undefined) {
    throw new StopRefusal('STOP_EXCLUDED_WORKER_UNRESOLVED', 'dispatch ' + windowKey + ' has no worker lifecycle ledger to prove its launched shell outputs');
  }
  const shells: string[] = entry === null ? [] : entry.launched_shells;
  const taskDir = sessionTasksDir(dispatch);
  if (!fs.existsSync(taskDir)) {
    throw new StopRefusal('STOP_EXCLUDED_TASK_DIR_MISSING', 'session task directory ' + taskDir + ' does not exist');
  }
  const dirHolders = holderPids(taskDir);
  if (dirHolders === null || dirHolders.length > 0) {
    throw heldRefusal('STOP_EXCLUDED_SESSION_HELD', taskDir, dirHolders);
  }
  for (const shellId of shells) {
    const output = path.join(taskDir, shellId + '.output');
    if (!fs.existsSync(output)) {
      throw new StopRefusal('STOP_EXCLUDED_SHELL_OUTPUT_MISSING', 'launched shell ' + shellId + ' has no output file ' + output);
    }
    const holders = holderPids(output);
    if (holders === null || holders.length > 0) {
      throw heldRefusal('STOP_EXCLUDED_SHELL_OUTPUT_HELD', 'launched shell ' + shellId + ' output ' + output, holders);
    }
  }
  // Snapshot the attempt identity before the still window so the guarded
  // write rejects any record replaced, claimed, or completed since.
  const expected = {
    session_id: dispatch.session_id,
    opened_at: dispatch.opened_at,
    tool_use_id: dispatch.tool_use_id,
    claimed_at: dispatch.claimed_at,
    completed_at: undefined
  };
  const still = await confirmStill([], opts.stillMs, {
    stat: defaultStat,
    sleep: Bun.sleep,
    list: () => [...windowTargets(dispatch, handoff), ...taskDirOutputs(taskDir)]
  });
  if (!still) {
    throw new StopRefusal(
      'STOP_EXCLUDED_STILL_WRITING',
      'dispatch ' + windowKey + ' output changed during the still window; rerun after writes stop'
    );
  }
  const taskId = worker?.taskId ?? bestTaskId(dispatch, windowKey);
  const result = closeSessionEndedAttempt(windowKey, expected, {
    task_id: taskId,
    terminal_snapshot: captureTerminalSnapshot(recordDeclaredRoots(dispatch))
  });
  if (result.status === 'rejected') {
    throw new StopRefusal('STOP_EXCLUDED_ATTEMPT_REPLACED', result.reason);
  }
  process.stdout.write('stop-excluded-worker: session ' + dispatch.session_id + ' ended; record closed as killed run (task ' + taskId + ')\n');
}

async function main(): Promise<void> {
  let args: { taskId: string; statePath?: string; stillMs: number; force: boolean; sessionEnded: boolean };
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
    process.exit(2);
  }
  const dispatch = resolveDispatchByTaskId(args.taskId);
  if (dispatch === null) {
    // --session-ended reports the failed lookup as a worker-resolution
    // refusal: the close's first proof is that the worker can be named.
    const code = args.sessionEnded ? 'STOP_EXCLUDED_WORKER_UNRESOLVED' : 'STOP_EXCLUDED_UNKNOWN_TASK';
    process.stderr.write(code + ': no dispatch recorded for task id ' + args.taskId + '\n');
    process.exit(1);
  }
  const windowKey = dispatch.window_key;
  const existing = terminationForAttempt(readHookState(true), windowKey, dispatch);
  if (existing !== null) {
    process.stdout.write('stop-excluded-worker: termination already confirmed for ' + existing.task_id + ' at ' + existing.stopped_at + '\n');
    process.exit(0);
  }
  const retired = new Set(readRetiredSet({ statePath: args.statePath }).map((row) => normalizeRepoRelative(row.path)));
  const handoff = dispatch.handoff_path !== '' ? parseHandoffFile(dispatch.handoff_path)?.handoff ?? null : null;
  if (handoff !== null) {
    const excluded = handoffWritePaths(handoff).some((written) => retired.has(normalizeRepoRelative(written)));
    if (!excluded && !args.force) {
      process.stderr.write('STOP_EXCLUDED_NOT_EXCLUDED: dispatch ' + windowKey + ' writes no retired design; pass --force to stop it anyway\n');
      process.exit(1);
    }
  } else {
    process.stderr.write('stop-excluded-worker: warning: handoff ' + dispatch.handoff_path + ' is missing or unparsable; proceeding unattributed\n');
  }
  if (dispatch.completed_at === undefined) {
    if (args.sessionEnded) {
      try {
        await closeEndedSession(dispatch, handoff, { stillMs: args.stillMs });
        process.exit(0);
      } catch (error) {
        if (error instanceof StopRefusal) {
          process.stderr.write(error.message + '\n');
          process.exit(1);
        }
        throw error;
      }
    }
    const id = bestTaskId(dispatch, args.taskId);
    process.stdout.write(
      'stop-excluded-worker: dispatch ' + windowKey + ' (skill ' + dispatch.skill + ') is still running.\n' +
      'Issue TaskStop for task ' + id + ', wait for the stop hook to complete the dispatch, then rerun this command to confirm and record termination.\n'
    );
    process.exit(3);
  }
  try {
    const record = await confirmDispatchTermination(dispatch, { stillMs: args.stillMs });
    process.stdout.write('stop-excluded-worker: termination confirmed for ' + record.task_id + ' at ' + record.stopped_at + '\n');
  } catch (error) {
    if (error instanceof StopRefusal) {
      process.stderr.write(error.message + '\n');
      process.exit(1);
    }
    throw error;
  }
}

if (import.meta.main) {
  await main();
}
