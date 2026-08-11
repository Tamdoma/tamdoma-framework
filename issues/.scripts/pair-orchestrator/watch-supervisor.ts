#!/usr/bin/env bun

import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import {
  SETTLE_DEBOUNCE_MS,
  WATCH_RELOAD_DIAGNOSTICS_UNAVAILABLE_EXIT_CODE,
  WATCH_RELOAD_EXIT_CODE,
  WATCH_WORKER_VERB
} from './driver-model';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import { createHerdrConnector } from './herdr-connector';
import type { WatchHostOptions } from './iteration-context';
import type {
  WatchHostOutcome,
  WatchSupervisorEffects,
  WatchWorkerOptions,
  WatchWorkerSpawnRequest
} from './reconciliation-contract';
import { WatchWorkerLaunchError } from './reconciliation-contract';
import { createOperationalState, initializeWorkerDiagnosticsState } from './reconciliation-scheduler';
import { runWatchHostRuntime } from './watch-host-runtime';

export async function runWatchHost(workerOptions: WatchWorkerOptions, effects: HostEffects): Promise<WatchHostOutcome> {
  const operational = createOperationalState(
    await initializeWorkerDiagnosticsState(workerOptions.diagnostics, effects)
  );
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

export function watchWorkerSpawnRequest(options: WatchWorkerOptions): WatchWorkerSpawnRequest {
  return {
    command: process.execPath,
    argv: [PAIR_ORCHESTRATOR_ENTRY_PATH, WATCH_WORKER_VERB, ...renderWatchWorkerArgs(options)],
    cwd: options.execRoot,
    stdio: 'inherit'
  };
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
    if (result.kind === 'launch-error') throw new WatchWorkerLaunchError(request, result);
    if (result.kind === 'status') {
      if (result.status === WATCH_RELOAD_EXIT_CODE) continue;
      if (result.status === WATCH_RELOAD_DIAGNOSTICS_UNAVAILABLE_EXIT_CODE) {
        diagnosticsAvailable = false;
        continue;
      }
      return result.status;
    }
    return 1;
  }
}
