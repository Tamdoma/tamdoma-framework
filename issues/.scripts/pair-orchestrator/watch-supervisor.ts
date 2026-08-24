#!/usr/bin/env bun

import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import {
  SETTLE_DEBOUNCE_MS,
  WATCH_RELOAD_DIAGNOSTICS_UNAVAILABLE_EXIT_CODE,
  WATCH_RELOAD_EXIT_CODE,
  WATCH_WORKER_VERB
} from './driver-model';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import { loadPersistedOwnedBenches } from './bench-owner-store';
import { loadPersistedReapedBenches } from './failure-recovery';
import { createHerdrConnector } from './herdr-connector';
import type { HostDeathRecord } from './host-death-log';
import type { WatchHostOptions } from './iteration-context';
import type {
  WatchHostOutcome,
  WatchSupervisorEffects,
  WatchWorkerOptions,
  WatchWorkerSpawnRequest,
  WatchWorkerSpawnResult
} from './reconciliation-contract';
import { WatchWorkerLaunchError } from './reconciliation-contract';
import { createOperationalState, initializeWorkerDiagnosticsState } from './reconciliation-scheduler';
import { runWatchHostRuntime } from './watch-host-runtime';

export async function runWatchHost(workerOptions: WatchWorkerOptions, effects: HostEffects): Promise<WatchHostOutcome> {
  const operational = createOperationalState(
    await initializeWorkerDiagnosticsState(workerOptions.diagnostics, effects)
  );
  await loadPersistedReapedBenches(workerOptions.execRoot, effects, operational);
  await loadPersistedOwnedBenches(workerOptions.execRoot, effects, operational);
  return runWatchHostWithConnector(
    workerOptions,
    effects,
    createHerdrConnector(workerOptions.execRoot, effects, operational, SETTLE_DEBOUNCE_MS, effects.herdrBinPath),
    operational
  );
}

export async function runWatchHostWithConnector(
  workerOptions: WatchWorkerOptions,
  effects: HostEffects,
  connector: HerdrConnector,
  operational: OperationalState
): Promise<WatchHostOutcome> {
  return runWatchHostRuntime(workerOptions, effects, connector, operational);
}

export function renderWatchArgs(options: WatchHostOptions): readonly string[] {
  return [...(options.once ? ['--once'] : []), '--pause-file', options.pauseFilePath];
}

export function renderWatchWorkerArgs(options: WatchWorkerOptions): readonly string[] {
  return [
    ...renderWatchArgs(options),
    '--diagnostics-run-id',
    options.diagnostics.run.runId,
    '--diagnostics-path',
    options.diagnostics.run.filePath,
    '--diagnostics-available',
    options.diagnostics.available ? 'yes' : 'no',
    '--first-worker',
    options.diagnostics.firstWorker ? 'yes' : 'no',
    '--pinned-owner-binding',
    JSON.stringify(options.launchOwner)
  ];
}

export function watchWorkerStderrPath(runFilePath: string): string {
  return runFilePath.replace(/\.jsonl$/, '.stderr.log');
}

export function watchWorkerSpawnRequest(options: WatchWorkerOptions): WatchWorkerSpawnRequest {
  return {
    command: process.execPath,
    argv: [PAIR_ORCHESTRATOR_ENTRY_PATH, WATCH_WORKER_VERB, ...renderWatchWorkerArgs(options)],
    cwd: options.execRoot,
    stdio: 'inherit',
    stderrPath: watchWorkerStderrPath(options.diagnostics.run.filePath)
  };
}

interface WorkerExitContext {
  effects: WatchSupervisorEffects;
  execRoot: string;
  request: WatchWorkerSpawnRequest;
  runId: string;
}

function workerDeathRecord(
  context: WorkerExitContext,
  evidence: {
    kind: 'worker-exit' | 'worker-launch-error';
    message: string;
    status: number | null;
    signal: string | null;
  }
): HostDeathRecord {
  return {
    timestamp: new Date().toISOString(),
    pid: process.pid,
    role: 'watch-supervisor',
    argv: context.request.argv.slice(1),
    kind: evidence.kind,
    message: evidence.message,
    stack: null,
    status: evidence.status,
    signal: evidence.signal,
    runId: context.runId,
    stderrPath: context.request.stderrPath
  };
}

function recordedLaunchError(
  context: WorkerExitContext,
  result: Extract<WatchWorkerSpawnResult, { kind: 'launch-error' }>
): WatchWorkerLaunchError {
  const launchError = new WatchWorkerLaunchError(context.request, result);
  context.effects.recordWorkerDeath(
    context.execRoot,
    workerDeathRecord(context, {
      kind: 'worker-launch-error',
      message: launchError.message,
      status: result.status,
      signal: result.signal
    })
  );
  return launchError;
}

// A worker that stops without a reload code stopped for good; anything but a clean zero leaves a
// durable death record so a detached supervisor's exit still has evidence.
function settleWorkerExit(
  context: WorkerExitContext,
  result: Exclude<WatchWorkerSpawnResult, { kind: 'launch-error' }>
): number {
  if (result.kind === 'status' && result.status === 0) return 0;
  const evidence =
    result.kind === 'status'
      ? { message: `watch worker exited with status ${result.status}`, status: result.status, signal: null }
      : result.kind === 'signal'
        ? { message: `watch worker killed by signal ${result.signal}`, status: null, signal: result.signal }
        : { message: 'watch worker exited with no status and no signal', status: null, signal: null };
  context.effects.recordWorkerDeath(context.execRoot, workerDeathRecord(context, { kind: 'worker-exit', ...evidence }));
  return result.kind === 'status' ? result.status : 1;
}

export function runWatchSupervisor(options: WatchHostOptions, effects: WatchSupervisorEffects): number {
  const diagnosticsRun = effects.initializeDiagnosticsRun(options.execRoot, options.workspaceId);
  let diagnosticsAvailable = true;
  let firstWorker = true;
  for (;;) {
    const request = watchWorkerSpawnRequest({
      ...options,
      diagnostics: { run: diagnosticsRun, available: diagnosticsAvailable, firstWorker }
    });
    const result = effects.spawnWatchWorker(request);
    firstWorker = false;
    const context: WorkerExitContext = { effects, execRoot: options.execRoot, request, runId: diagnosticsRun.runId };
    if (result.kind === 'launch-error') throw recordedLaunchError(context, result);
    if (result.kind === 'status' && result.status === WATCH_RELOAD_EXIT_CODE) continue;
    if (result.kind === 'status' && result.status === WATCH_RELOAD_DIAGNOSTICS_UNAVAILABLE_EXIT_CODE) {
      diagnosticsAvailable = false;
      continue;
    }
    return settleWorkerExit(context, result);
  }
}
