#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';

export function readGitDirectory(execRoot: string, flag: '--git-dir' | '--git-common-dir'): string {
  return runExecFileSync('git', ['rev-parse', flag], { cwd: execRoot, encoding: 'utf8' }).trim();
}

export function readWorktreeList(execRoot: string): string {
  return runExecFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: execRoot, encoding: 'utf8' });
}
