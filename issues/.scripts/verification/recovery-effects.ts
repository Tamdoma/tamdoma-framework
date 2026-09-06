#!/usr/bin/env bun

import { runExecFileSync, runSpawnSync, type SpawnSyncReturns } from '../child-process';

export function readRecoveryGitText(worktreePath: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', worktreePath, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  });
}

export function runRecoveryGitOutput(cwd: string, args: readonly string[]): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
}
