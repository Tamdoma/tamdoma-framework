#!/usr/bin/env bun

import { runExecFileSync, runSpawnSync, type SpawnSyncReturns } from '../child-process';

export function readBranchTip(command: readonly string[]): SpawnSyncReturns<string> {
  return runSpawnSync(command[0], command.slice(1), {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

export function readBranchCommit(command: readonly string[]): SpawnSyncReturns<string> {
  return runSpawnSync(command[0], command.slice(1), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

export function readCreatedFor(root: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
}

export function runCheckpointCommand(
  root: string,
  args: readonly string[],
  env: NodeJS.ProcessEnv = process.env
): void {
  runExecFileSync('git', ['-C', root, ...args], { stdio: 'ignore', env });
}
