#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';

export function readControlRootStatus(controlRoot: string): string {
  return runExecFileSync('git', ['-C', controlRoot, 'status', '--porcelain=v1', '-z'], { encoding: 'utf8' });
}
