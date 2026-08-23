#!/usr/bin/env bun

import { runExecFileSync, runSpawnSync, type SpawnSyncReturns } from './child-process';

export function listMergeReplayNotes(execRoot: string, ref: string): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', execRoot, 'notes', `--ref=${ref}`, 'list'], { encoding: 'utf8' });
}

export function showMergeReplayNote(execRoot: string, ref: string, head: string): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', execRoot, 'notes', `--ref=${ref}`, 'show', head], { encoding: 'utf8' });
}

export function readMergeReplayNote(execRoot: string, ref: string, noteTarget: string): string {
  return runExecFileSync('git', ['-C', execRoot, 'notes', `--ref=${ref}`, 'show', noteTarget], {
    encoding: 'utf8'
  });
}

export function inspectMergeReplayObject(execRoot: string, commitId: string): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', execRoot, 'cat-file', '-e', `${commitId}^{commit}`], { encoding: 'utf8' });
}

export function inspectMergeReplayAncestry(
  execRoot: string,
  ancestor: string,
  descendant: string
): SpawnSyncReturns<string> {
  return runSpawnSync('git', ['-C', execRoot, 'merge-base', '--is-ancestor', ancestor, descendant], {
    encoding: 'utf8'
  });
}

export function readMergeReplayDiff(execRoot: string, baseCommit: string, headCommit: string): Buffer {
  return runExecFileSync('git', ['-C', execRoot, 'diff', '--binary', '--full-index', baseCommit, headCommit]);
}

export function writeMergeReplayNote(execRoot: string, ref: string, head: string, input: string): string {
  return runExecFileSync('git', ['-C', execRoot, 'notes', `--ref=${ref}`, 'add', '--force', '-F', '-', head], {
    encoding: 'utf8',
    input
  });
}

export function readMergeReplayText(execRoot: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', execRoot, ...args], { encoding: 'utf8' });
}
