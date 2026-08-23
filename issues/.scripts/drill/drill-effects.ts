#!/usr/bin/env bun

import { runExecFileSync, runSpawnSync, type SpawnSyncReturns } from '../child-process';
import { resolveHerdrBinaryPath } from '../pair-orchestrator';

export function readCleanupWorktreeList(controlRoot: string): string {
  return runExecFileSync('git', ['-C', controlRoot, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' });
}

export function removeCleanupWorktree(controlRoot: string, worktreePath: string): void {
  runExecFileSync('git', ['-C', controlRoot, 'worktree', 'remove', '--force', worktreePath], { encoding: 'utf8' });
}

export function inspectCleanupBranch(controlRoot: string, branch: string): SpawnSyncReturns<Buffer> {
  return runSpawnSync('git', ['-C', controlRoot, 'show-ref', '--verify', '--quiet', `refs/heads/${branch}`], {
    stdio: 'ignore'
  });
}

export function deleteCleanupBranch(controlRoot: string, branch: string): void {
  runExecFileSync('git', ['-C', controlRoot, 'branch', '-D', branch], { encoding: 'utf8' });
}

export function runCleanupHerdrCommand(controlRoot: string, args: readonly string[]): SpawnSyncReturns<string> {
  return runSpawnSync(resolveHerdrBinaryPath(process.env), args, { cwd: controlRoot, encoding: 'utf8' });
}

export function readCleanupHerdrSnapshot(controlRoot: string): SpawnSyncReturns<string> {
  return runSpawnSync(resolveHerdrBinaryPath(process.env), ['api', 'snapshot'], {
    cwd: controlRoot,
    encoding: 'utf8'
  });
}

export function readDrillGitRoot(): string {
  return runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
}

export function runEnrollmentProcess(
  command: string,
  args: readonly string[],
  cwd: string,
  env: NodeJS.ProcessEnv
): SpawnSyncReturns<string> {
  return runSpawnSync(command, args, { cwd, env, encoding: 'utf8' });
}

export function runQualityGateProcess(cwd: string): SpawnSyncReturns<string> {
  return runSpawnSync('bun', ['--no-install', 'run', 'quality'], { cwd, encoding: 'utf8' });
}

export function readMutationLandedSourcePath(controlRoot: string, head: string, repoPath: string): string {
  return runExecFileSync('git', ['-C', controlRoot, 'ls-tree', '-r', '--name-only', head, '--', repoPath], {
    encoding: 'utf8'
  });
}

export function readMutationSource(controlRoot: string, head: string, repoPath: string): string {
  return runExecFileSync('git', ['-C', controlRoot, 'show', head + ':' + repoPath], { encoding: 'utf8' });
}
