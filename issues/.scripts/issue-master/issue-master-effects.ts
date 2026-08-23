#!/usr/bin/env bun

import { runSpawnSync, type SpawnSyncReturns } from '../child-process';
import type { ActivationCommand, ActivationCommandResult } from './issue-master-activation';
import type { WatchdogWorkerSpawnRequest } from './watchdog/cli';
import type { CommandRequest } from './watchdog/watchdog-contract';

export function runActivationCommand(request: ActivationCommand): ActivationCommandResult {
  const result = runSpawnSync(request.command, [...request.args], {
    cwd: request.cwd,
    encoding: 'utf8',
    timeout: request.timeoutMs
  });
  return {
    ...(result.error === undefined ? {} : { error: result.error }),
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? ''
  };
}

export function runActivationFixtureGit(cwd: string, args: readonly string[]): SpawnSyncReturns<string> {
  return runSpawnSync('git', [...args], { cwd, encoding: 'utf8' });
}

export function spawnWatchdogWorker(request: WatchdogWorkerSpawnRequest): number | null {
  const result = runSpawnSync(request.command, [...request.args], {
    cwd: request.cwd,
    stdio: 'inherit',
    windowsHide: true
  });
  if (result.error !== undefined) throw result.error;
  return result.status;
}

export function runWatchdogCommand(request: CommandRequest): SpawnSyncReturns<string> {
  return runSpawnSync(request.command, request.args, {
    cwd: request.cwd,
    encoding: 'utf8',
    timeout: request.timeoutMs
  });
}
