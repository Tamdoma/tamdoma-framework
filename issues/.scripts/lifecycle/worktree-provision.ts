#!/usr/bin/env bun

// One provisioning rule for every worktree a pass can run verification in: the issue-scoped managed
// worktree (`create-worktree.ts`) and the packet-scoped scratch worktree
// (`packet-scratch-worktree.ts`) both resolve their verification commands against the worktree's own
// script manifest, so both must install the locked dependencies at creation.

import * as fs from 'fs';
import * as path from 'path';
import { runSpawnSync } from '../child-process';

export class WorktreeProvisionError extends Error {}

// The script manifest a worktree pass's verification commands resolve against. A repository that
// tracks no manifest has nothing to provision, so the command is absent rather than failing.
export function worktreeInstallCommand(worktreeDir: string): { cwd: string; argv: readonly string[] } | undefined {
  const manifestDir = path.join(worktreeDir, 'issues', '.scripts');
  return fs.existsSync(path.join(manifestDir, 'package.json'))
    ? { cwd: manifestDir, argv: ['bun', 'install', '--frozen-lockfile'] }
    : undefined;
}

// A worktree is dispatch-ready at creation: the locked dependencies install here, before any pass
// can run a gate there, so a missing module is one loud creation-time error and never a per-pass
// environmental block.
export function provisionWorktreeDependencies(worktreeDir: string): void {
  const command = worktreeInstallCommand(worktreeDir);
  if (command === undefined) return;
  const install = runSpawnSync(command.argv[0], command.argv.slice(1), { cwd: command.cwd, stdio: 'inherit' });
  if (install.status !== 0)
    throw new WorktreeProvisionError(
      `${command.argv.join(' ')} failed in ${command.cwd} (exit ${JSON.stringify(install.status)})`
    );
}
