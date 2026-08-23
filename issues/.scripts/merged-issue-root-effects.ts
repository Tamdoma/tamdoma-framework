#!/usr/bin/env bun

import { runExecFileSync, runSpawnSync, type SpawnSyncReturns } from './child-process';

export function runRootDiscoveryContainment(execRoot: string, args: readonly string[]): SpawnSyncReturns<Buffer> {
  return runSpawnSync('git', ['-C', execRoot, ...args], { stdio: 'pipe' });
}

export function readRootDiscoveryText(execRoot: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', execRoot, ...args], { encoding: 'utf8' });
}

export function readRootDiscoveryWorktreeList(execRoot: string): string {
  return runExecFileSync('git', ['-C', execRoot, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' });
}
