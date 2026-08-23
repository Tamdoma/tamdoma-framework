#!/usr/bin/env bun

import { runExecFileSync, runSpawnSync, type SpawnSyncReturns } from '../child-process';
import * as path from 'path';

export function runMergeLaneLifecycleCommand(controlRoot: string, args: readonly string[]): string {
  return runExecFileSync('bun', [path.join(controlRoot, 'issues', '.scripts', 'lifecycle.ts'), ...args], {
    cwd: controlRoot,
    encoding: 'utf8'
  });
}

export function readMergeLaneText(root: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
}

export function runMergeLaneStatus(root: string, args: readonly string[]): SpawnSyncReturns<Buffer> {
  return runSpawnSync('git', ['-C', root, ...args], { stdio: 'ignore' });
}

export function readMergeLaneUntracked(root: string, args: readonly string[]): Buffer {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'buffer' });
}

export function abortMergeLane(root: string): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', root, 'merge', '--abort'], { encoding: 'utf8' });
}
