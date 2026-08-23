#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runtimeSourcePaths, type WatchSourceSnapshot } from '../../pair-orchestrator';

const SCRIPTS_ROOT = path.join(import.meta.dir, '..', '..');

export const ISSUE_MASTER_WATCHDOG_ENTRY_PATH = path.join(SCRIPTS_ROOT, 'issue-master-watchdog.ts');

export function watchdogSourcePaths(): readonly string[] {
  const entryFiles = [
    'issue-master-watchdog.ts',
    'issue-master-liveness.ts',
    'issue-master-session-rotation.ts',
    'issue-master-context-statusline.ts',
    'lifecycle.ts',
    'pair-orchestrator.ts'
  ].map((name) => path.join(SCRIPTS_ROOT, name));
  const runtimeFiles = ['issue-master', 'lifecycle', 'pair-orchestrator'].flatMap((directory) =>
    runtimeSourcePaths(path.join(SCRIPTS_ROOT, directory))
  );
  return [...entryFiles, ...runtimeFiles].sort();
}

export function captureWatchdogSourceSnapshot(): WatchSourceSnapshot {
  return {
    files: watchdogSourcePaths().map((filePath) => ({ filePath, sourceText: fs.readFileSync(filePath, 'utf8') }))
  };
}
