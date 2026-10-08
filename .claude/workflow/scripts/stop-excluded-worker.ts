#!/usr/bin/env bun
/**
 * stop-excluded-worker.ts - stop an excluded worker by its recorded task id
 * and confirm termination before close or any colliding write is allowed.
 *
 *   stop-excluded-worker.ts <task-id> [--state <state.md>] [--still-ms <n>] [--force]
 *
 * The agent loop is: run once, issue TaskStop for the printed task id, wait
 * for the stop hook to complete the dispatch, run again to confirm and
 * record. Exit 0 after the termination record is written (or already
 * present); exit 1 with a STOP_EXCLUDED_* refusal; exit 2 on usage; exit 3
 * when the worker is still running (TaskStop instruction on stdout).
 */

import * as fs from 'fs';
import {
  getTerminationRecord,
  handoffWritePaths,
  recordTermination,
  resolveDispatchByTaskId
} from '../../hooks/infrastructure/hook-state';
import { parseHandoffFile } from '../../hooks/infrastructure/handoff';
import { normalizeRepoRelative, resolveRepoPathField } from '../../hooks/infrastructure/paths';
import { readRetiredSet } from '../../skills/_shared/scripts/active-set';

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

function refuse(code: string, detail: string): never {
  process.stderr.write(code + ': ' + detail + '\n');
  process.exit(1);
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
    refuse('STOP_EXCLUDED_UNKNOWN_TASK', 'no dispatch recorded for task id ' + args.taskId);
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
      refuse('STOP_EXCLUDED_NOT_EXCLUDED', 'dispatch ' + windowKey + ' writes no retired design; pass --force to stop it anyway');
    }
  } else {
    process.stderr.write('stop-excluded-worker: warning: handoff ' + dispatch.handoff_path + ' is missing or unparsable; proceeding unattributed\n');
  }
  if (dispatch.completed_at === undefined) {
    process.stdout.write(
      'stop-excluded-worker: dispatch ' + windowKey + ' (skill ' + dispatch.skill + ') is still running.\n' +
      'Issue TaskStop for task ' + args.taskId + ', wait for the stop hook to complete the dispatch, then rerun this command to confirm and record termination.\n'
    );
    process.exit(3);
  }
  const targets = [
    ...(typeof dispatch.log_path === 'string' && dispatch.log_path !== '' ? [dispatch.log_path] : []),
    ...handoffWritePaths(handoff)
  ].map((target) => {
    try {
      return resolveRepoPathField(target);
    } catch {
      return null;
    }
  }).filter((target): target is string => target !== null);
  const still = await confirmStill(targets, args.stillMs);
  if (!still) {
    refuse('STOP_EXCLUDED_STILL_WRITING', 'dispatch ' + windowKey + ' output changed during the still window; rerun after writes stop');
  }
  const record = {
    dispatch_id: windowKey,
    task_id: dispatch.task_id ?? args.taskId,
    stopped_at: new Date().toISOString(),
    confirmed: true as const
  };
  recordTermination(windowKey, record);
  process.stdout.write('stop-excluded-worker: termination confirmed for ' + record.task_id + ' at ' + record.stopped_at + '\n');
}

if (import.meta.main) {
  await main();
}
