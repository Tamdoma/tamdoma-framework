#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runExecFileSync } from '../child-process';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import type { WatchSourceSnapshot } from './reconciliation-contract';

export function watchLifecyclePath(): string {
  return path.join(path.dirname(PAIR_ORCHESTRATOR_ENTRY_PATH), 'lifecycle.ts');
}

export function watchMergeDrainPath(): string {
  return path.join(path.dirname(PAIR_ORCHESTRATOR_ENTRY_PATH), 'merge-drain.ts');
}

export function watchSourcePaths(): readonly string[] {
  const scriptsDirectory = path.dirname(PAIR_ORCHESTRATOR_ENTRY_PATH);
  const runtimeFiles = ['pair-orchestrator', 'lifecycle', 'merge-drain'].flatMap((directory) =>
    runtimeSourcePaths(path.join(scriptsDirectory, directory))
  );
  return [PAIR_ORCHESTRATOR_ENTRY_PATH, watchLifecyclePath(), watchMergeDrainPath(), ...runtimeFiles].sort();
}

export function runtimeSourcePaths(directory: string): readonly string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry): readonly string[] => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === 'self-tests' ? [] : runtimeSourcePaths(entryPath);
    return entry.name.endsWith('.ts') &&
      !entry.name.endsWith('-self-test.ts') &&
      !entry.name.endsWith('-self-tests.ts') &&
      entry.name !== 'self-test-entry.ts' &&
      entry.name !== 'self-test-fixtures.ts' &&
      entry.name !== 'test-harness.ts'
      ? [entryPath]
      : [];
  });
}

export async function captureWatchSourceSnapshot(): Promise<WatchSourceSnapshot> {
  const filePaths = watchSourcePaths();
  const sourceTexts = await Promise.all(filePaths.map((filePath) => fs.promises.readFile(filePath, 'utf8')));
  return { files: filePaths.map((filePath, index) => ({ filePath, sourceText: sourceTexts[index] })) };
}

// The uncommitted source paths the driver must not relaunch for. `git status` is asked once, only
// when a snapshot difference has already been observed, so the ordinary quiet cycle stays free of
// subprocesses.
export function captureUncommittedSourcePaths(): readonly string[] {
  const scriptsDirectory = path.dirname(PAIR_ORCHESTRATOR_ENTRY_PATH);
  const porcelain = runExecFileSync('git', ['-C', scriptsDirectory, 'status', '--porcelain=v1', '-z', '--', '.'], {
    encoding: 'utf8'
  });
  const repoRoot = runExecFileSync('git', ['-C', scriptsDirectory, 'rev-parse', '--show-toplevel'], {
    encoding: 'utf8'
  }).trim();
  return porcelain
    .split('\0')
    .filter((entry) => entry.length > 3)
    .map((entry) => path.resolve(repoRoot, entry.slice(3)));
}

export function changedWatchSourcePaths(left: WatchSourceSnapshot, right: WatchSourceSnapshot): readonly string[] {
  const before = new Map(left.files.map((file) => [file.filePath, file.sourceText]));
  const after = new Map(right.files.map((file) => [file.filePath, file.sourceText]));
  return [...new Set([...before.keys(), ...after.keys()])].filter(
    (filePath) => before.get(filePath) !== after.get(filePath)
  );
}

// The driver relaunches for source that is committed, never for source that is merely on disk. An
// uncommitted edit — an operator mid-change, or a wrong-root write landing in the control checkout —
// is not code anyone chose to run, and killing a live pass for it is how a mid-write pass got
// orphaned. Committed changes still reload on the next cycle, drained as before.
export function reloadableSourceChange(request: {
  launch: WatchSourceSnapshot;
  current: WatchSourceSnapshot;
  uncommittedPaths: readonly string[];
}): boolean {
  const changed = changedWatchSourcePaths(request.launch, request.current);
  if (changed.length === 0) return false;
  const uncommitted = new Set(request.uncommittedPaths.map((filePath) => path.resolve(filePath)));
  return changed.some((filePath) => !uncommitted.has(path.resolve(filePath)));
}

export function sameWatchSourceSnapshot(left: WatchSourceSnapshot, right: WatchSourceSnapshot): boolean {
  return (
    left.files.length === right.files.length &&
    left.files.every(
      (file, index) =>
        file.filePath === right.files[index]?.filePath && file.sourceText === right.files[index]?.sourceText
    )
  );
}
