#!/usr/bin/env bun

import { runSpawnSync, type SpawnSyncReturns } from '../child-process';

export function runCommitContainmentCommand(command: readonly string[]): SpawnSyncReturns<string> {
  return runSpawnSync(command[0], command.slice(1), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}
