#!/usr/bin/env bun

import { runSpawnSync, type SpawnSyncReturns } from '../child-process';

export function readMergeFinalizeBranchTip(root: string, branch: string): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', root, 'rev-parse', '--verify', `refs/heads/${branch}^{commit}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

export function deleteMergeFinalizeBranch(root: string, branch: string): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', root, 'branch', '-d', branch], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

export function readMergeFinalizeGit(root: string, args: readonly string[]): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
}
