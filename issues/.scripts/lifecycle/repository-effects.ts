#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';

export function readWorktreeList(execRoot: string): string {
  return runExecFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: execRoot, encoding: 'utf8' });
}
