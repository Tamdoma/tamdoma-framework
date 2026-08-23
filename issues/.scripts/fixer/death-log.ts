#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fixerLockPath } from './run-paths';

export const FIXER_DEATH_LOG_FILE_NAME = 'fixer-deaths.jsonl';

// The FIXER host runs detached, so its stderr is lost; an uncaught cycle throw appends its cause
// beside the lock before the process exits.
export function appendFixerDeathRecord(configPath: string, error: unknown): void {
  const record = {
    at: new Date().toISOString(),
    pid: process.pid,
    cause: {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? (error.stack ?? null) : null
    }
  };
  fs.appendFileSync(
    path.join(path.dirname(fixerLockPath(configPath)), FIXER_DEATH_LOG_FILE_NAME),
    `${JSON.stringify(record)}\n`,
    'utf8'
  );
}
