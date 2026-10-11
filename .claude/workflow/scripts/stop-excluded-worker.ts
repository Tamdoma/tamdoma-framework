#!/usr/bin/env bun
/**
 * stop-excluded-worker.ts - stop an excluded worker by its recorded task id
 * and confirm termination before close or any colliding write is allowed.
 *
 *   stop-excluded-worker.ts <task-id> [--state <state.md>] [--still-ms <n>] [--force]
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
 * Exit 0 after the termination record is written (or already present);
 * exit 1 with a STOP_EXCLUDED_* refusal; exit 2 on usage; exit 3 when the
 * worker is still running (TaskStop instruction on stdout).
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  buildDeclaredOutputAuthority,
  getTerminationRecord,
  handoffWritePaths,
  recordTermination,
  resolveDispatchByTaskId,
  type ConfirmedTermination,
  type SkillDispatch
} from '../../hooks/infrastructure/hook-state';
import { parseHandoffFile } from '../../hooks/infrastructure/handoff';
import { extractFrontmatter, isFrontmatterError } from '../../hooks/infrastructure/frontmatter-utils';
import { normalizeRepoRelative, resolveInRepo, resolveRepoPathField } from '../../hooks/infrastructure/paths';
import { readRetiredSet } from '../../skills/_shared/scripts/active-set';
import type { ParsedHandoff } from '../../hooks/types';

const USAGE = 'usage: stop-excluded-worker.ts <task-id> [--state <state.md>] [--still-ms <n>] [--force]';

export interface StillSample {
  mtimeMs: number;
  size: number;
}

export interface StillDeps {
  stat: (target: string) => StillSample | null;
  sleep: (ms: number) => Promise<void>;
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
  const before = targets.map(deps.stat);
  await deps.sleep(stillMs);
  const after = targets.map(deps.stat);
  return before.every((sample, index) => {
    const next = after[index];
    if (sample === null || next === null) {
      return sample === null && next === null;
    }
    return sample.mtimeMs === next.mtimeMs && sample.size === next.size;
  });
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
  return captureAttestation(dispatch)
    ?? (typeof dispatch.failure_evidence === 'string' && /taskstop|killed run/i.test(dispatch.failure_evidence)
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
  const still = await confirmStill(windowTargets(dispatch, handoff), opts.stillMs);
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
    confirmed: true
  };
  recordTermination(windowKey, record);
  return record;
}

function parseArgs(argv: string[]): { taskId: string; statePath?: string; stillMs: number; force: boolean } {
  let taskId: string | null = null;
  let statePath: string | undefined;
  let stillMs = 8000;
  let force = false;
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
    } else if (!arg.startsWith('-') && taskId === null) {
      taskId = arg;
    } else {
      throw new Error(USAGE);
    }
  }
  if (taskId === null) {
    throw new Error(USAGE);
  }
  return { taskId, statePath, stillMs, force };
}

function bestTaskId(dispatch: SkillDispatch, requested: string): string {
  return dispatch.task_id ?? dispatch.agent_id
    ?? dispatch.unbound_task_id ?? dispatch.unbound_agent_id ?? requested;
}

async function main(): Promise<void> {
  let args: { taskId: string; statePath?: string; stillMs: number; force: boolean };
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
    process.exit(2);
  }
  const dispatch = resolveDispatchByTaskId(args.taskId);
  if (dispatch === null) {
    process.stderr.write('STOP_EXCLUDED_UNKNOWN_TASK: no dispatch recorded for task id ' + args.taskId + '\n');
    process.exit(1);
  }
  const windowKey = dispatch.window_key;
  const existing = getTerminationRecord(windowKey);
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
