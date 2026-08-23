#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { issueMasterWorkspaceDirectory } from '../../issue-master-liveness';
import { readConfig, resolveControlRoot } from '../../lifecycle';
import { WATCH_RELOAD_EXIT_CODE, type LaunchOwnerBinding } from '../../pair-orchestrator';
import { spawnWatchdogWorker } from '../issue-master-effects';
import { observeSessionRegistryVerdict } from '../session-registry-process';
import { WatchdogLockRefusalError } from './infrastructure/lock-delivery';
import { runLoop } from './watchdog-loop-api';
import { ISSUE_MASTER_WATCHDOG_ENTRY_PATH } from './watchdog-sources';

export const WATCHDOG_WORKER_FLAG = '__watchdog-worker';

// A refused duplicate launch retires without respawn: it is success evidence against a live
// owner, and a supervisor that respawned it would contend against that owner forever.
export const WATCHDOG_RETIRE_EXIT_CODE = 76;

export const WATCHDOG_CRASH_RESPAWN_CAP = 5;

export const WATCHDOG_CRASH_BACKOFF_BASE_MS = 1_000;

export const WATCHDOG_CRASH_BACKOFF_MAX_MS = 60_000;

export const WATCHDOG_HEALTHY_UPTIME_MS = 60_000;

export const WATCHDOG_DEATH_LOG_FILE_NAME = 'watchdog-deaths.jsonl';

export interface WatchdogDeathRecord {
  at: string;
  pid: number;
  role: 'supervisor' | 'worker';
  argv: readonly string[];
  cause:
    | { message: string; stack: string | null }
    | { workerStatus: number }
    | { exit: 'completed' | 'reload' | 'lock-refused' };
}

// Detached watchdog processes lose stderr, so every worker exit appends its cause beside the
// lock before the process goes away: clean exits record their outcome, the worker writes its own
// uncaught throw, and the supervisor writes the exit status of a worker that died without one
// (killed, OOM, or a pre-log crash). An exit with no record here is itself a bug.
export function appendWatchdogDeathRecord(controlRoot: string, workspaceId: string, record: WatchdogDeathRecord): void {
  const directory = issueMasterWorkspaceDirectory(controlRoot, workspaceId);
  fs.mkdirSync(directory, { recursive: true });
  fs.appendFileSync(path.join(directory, WATCHDOG_DEATH_LOG_FILE_NAME), `${JSON.stringify(record)}\n`, 'utf8');
}

export interface WatchdogWorkerSpawnRequest {
  args: readonly string[];
  command: string;
  cwd: string;
}

export interface WatchdogSupervisorEffects {
  nowMs(): number;
  recordCrash(record: WatchdogDeathRecord): void;
  sleepMs(durationMs: number): void;
  spawnWorker(request: WatchdogWorkerSpawnRequest): number | null;
}

// The worker exits with the shared reload code when its sources advance on disk; respawning a
// fresh bun process is what actually loads the new code. A crashed worker is respawned too —
// after a death record and an exponential backoff — because a silently absent watchdog costs
// more than a retried one; the cap keeps a hard-broken worker from hot-looping forever, and a
// worker that stayed up past the healthy-uptime window resets the crash streak.
export function runWatchdogSupervisor(argv: readonly string[], effects: WatchdogSupervisorEffects): number {
  let consecutiveCrashes = 0;
  for (;;) {
    const startedMs = effects.nowMs();
    const status = effects.spawnWorker({
      command: process.execPath,
      args: [ISSUE_MASTER_WATCHDOG_ENTRY_PATH, ...argv, WATCHDOG_WORKER_FLAG],
      cwd: process.cwd()
    });
    if (status === WATCH_RELOAD_EXIT_CODE) {
      consecutiveCrashes = 0;
      continue;
    }
    if (status === 0 || status === WATCHDOG_RETIRE_EXIT_CODE) return 0;
    consecutiveCrashes = effects.nowMs() - startedMs >= WATCHDOG_HEALTHY_UPTIME_MS ? 1 : consecutiveCrashes + 1;
    effects.recordCrash({
      at: new Date(effects.nowMs()).toISOString(),
      pid: process.pid,
      role: 'worker',
      argv,
      cause: { workerStatus: status ?? 1 }
    });
    if (consecutiveCrashes >= WATCHDOG_CRASH_RESPAWN_CAP) return status ?? 1;
    effects.sleepMs(
      Math.min(WATCHDOG_CRASH_BACKOFF_BASE_MS * 2 ** (consecutiveCrashes - 1), WATCHDOG_CRASH_BACKOFF_MAX_MS)
    );
  }
}

export function parseWatchdogOwnershipMode(argv: readonly string[]): 'operator-shell-owned' | 'session-owned' {
  const allowed = new Set(['--once', '--session-owner', '--operator-shell-owner']);
  const unexpected = argv.filter((value) => !allowed.has(value));
  const sessionCount = argv.filter((value) => value === '--session-owner').length;
  const operatorCount = argv.filter((value) => value === '--operator-shell-owner').length;
  if (unexpected.length > 0 || sessionCount > 1 || operatorCount > 1 || (sessionCount === 1 && operatorCount === 1)) {
    throw new Error(
      `Expected [--once] with at most one of --session-owner or --operator-shell-owner: ${JSON.stringify(argv)}`
    );
  }
  return sessionCount === 1 ? 'session-owned' : 'operator-shell-owned';
}

export function selectedWatchdogSessionOwner(
  controlRoot: string,
  workspaceId: string,
  paneId: string
): LaunchOwnerBinding {
  const verdict = observeSessionRegistryVerdict(controlRoot, { workspaceId, paneId });
  if (verdict.kind !== 'selected') {
    throw new Error(
      `Issue-master watchdog could not resolve session ownership: ${JSON.stringify({ controlRoot, workspaceId, paneId, verdict })}`
    );
  }
  return { kind: 'session-owned', sessionId: verdict.declaration.sessionId };
}

export async function main(): Promise<void> {
  if (process.argv.includes('--self-test')) {
    const { runSelfTest } = await import('./watchdog-self-test');
    await runSelfTest();
    return;
  }
  const workspaceId = (process.env.HERDR_WORKSPACE_ID ?? '').trim();
  if (workspaceId.length === 0)
    throw new Error('Issue-master watchdog requires HERDR_WORKSPACE_ID; launch it from inside a Herdr pane');
  const execRoot = process.cwd();
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const paneId = (process.env.HERDR_PANE_ID ?? '').trim();
  if (paneId.length === 0)
    throw new Error('Issue-master watchdog requires HERDR_PANE_ID; launch it from inside a Herdr pane');
  const argv = process.argv.slice(2);
  if (!argv.includes(WATCHDOG_WORKER_FLAG)) {
    process.exitCode = runSupervisorWithDeathRecord({ controlRoot, workspaceId }, argv);
    return;
  }
  await runWorkerWithDeathRecord({ controlRoot, workspaceId, paneId }, argv);
}

function runSupervisorWithDeathRecord(
  scope: { controlRoot: string; workspaceId: string },
  argv: readonly string[]
): number {
  const status = runWatchdogSupervisor(argv, {
    nowMs: () => Date.now(),
    recordCrash: (record) => appendWatchdogDeathRecord(scope.controlRoot, scope.workspaceId, record),
    sleepMs: (durationMs) => Bun.sleepSync(durationMs),
    spawnWorker: spawnWatchdogWorker
  });
  if (status !== 0)
    appendWatchdogDeathRecord(scope.controlRoot, scope.workspaceId, {
      at: new Date().toISOString(),
      pid: process.pid,
      role: 'supervisor',
      argv,
      cause: { workerStatus: status }
    });
  return status;
}

function appendWorkerExitRecord(
  scope: { controlRoot: string; workspaceId: string },
  argv: readonly string[],
  exit: 'completed' | 'reload' | 'lock-refused'
): void {
  appendWatchdogDeathRecord(scope.controlRoot, scope.workspaceId, {
    at: new Date().toISOString(),
    pid: process.pid,
    role: 'worker',
    argv,
    cause: { exit }
  });
}

async function runWorkerWithDeathRecord(
  scope: { controlRoot: string; workspaceId: string; paneId: string },
  argv: readonly string[]
): Promise<void> {
  const workerArgv = argv.filter((value) => value !== WATCHDOG_WORKER_FLAG);
  const mode = parseWatchdogOwnershipMode(workerArgv);
  const launchOwner: LaunchOwnerBinding =
    mode === 'session-owned'
      ? selectedWatchdogSessionOwner(scope.controlRoot, scope.workspaceId, scope.paneId)
      : { kind: 'operator-shell-owned' };
  try {
    const outcome = await runLoop({ ...scope, launchOwner }, workerArgv.includes('--once'));
    if (outcome === 'reload') process.exitCode = WATCH_RELOAD_EXIT_CODE;
    appendWorkerExitRecord(scope, argv, outcome);
  } catch (error) {
    // A refused duplicate launch is success evidence against a live owner, not a death; the
    // retire exit code tells the supervisor not to respawn into the live owner's lock.
    if (error instanceof WatchdogLockRefusalError) {
      process.exitCode = WATCHDOG_RETIRE_EXIT_CODE;
      appendWorkerExitRecord(scope, argv, 'lock-refused');
      return;
    }
    appendWatchdogDeathRecord(scope.controlRoot, scope.workspaceId, {
      at: new Date().toISOString(),
      pid: process.pid,
      role: 'worker',
      argv,
      cause: {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? (error.stack ?? null) : null
      }
    });
    throw error;
  }
}
