#!/usr/bin/env bun

import { runSpawnSync, type SpawnSyncReturns } from '../child-process';

export function runTargetReapProcess(
  executable: string,
  args: readonly string[],
  cwd: string,
  env: NodeJS.ProcessEnv
): SpawnSyncReturns<string> {
  return runSpawnSync(executable, args, { cwd, encoding: 'utf8', env });
}
