#!/usr/bin/env bun

import { runExecFileSync, runSpawnSync, type SpawnSyncReturns } from './child-process';

export function readWorktreeText(root: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
}

export function readWorktreeBranchTip(root: string, branch: string): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', root, 'rev-parse', '--verify', `refs/heads/${branch}^{commit}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

export function runWorktreeRemoveCommand(root: string, args: readonly string[]): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

export function readWorktreeCliRoot(): string {
  return runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
}
