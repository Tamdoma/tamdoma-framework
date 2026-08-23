#!/usr/bin/env bun

import { runSpawnSync, type SpawnSyncReturns } from '../child-process';

const HERDR_TIMEOUT_MS = 15_000;

export function runBoardCommand(command: string, args: readonly string[], cwd: string): SpawnSyncReturns<string> {
  return runSpawnSync(command, [...args], { cwd, encoding: 'utf8', timeout: HERDR_TIMEOUT_MS });
}
