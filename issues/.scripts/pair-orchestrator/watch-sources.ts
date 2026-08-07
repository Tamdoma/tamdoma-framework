#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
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

export function sameWatchSourceSnapshot(left: WatchSourceSnapshot, right: WatchSourceSnapshot): boolean {
  return (
    left.files.length === right.files.length &&
    left.files.every(
      (file, index) =>
        file.filePath === right.files[index]?.filePath && file.sourceText === right.files[index]?.sourceText
    )
  );
}
