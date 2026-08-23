#!/usr/bin/env bun

import { runSpawnSync } from '../child-process';

interface PacketGitRunOptions {
  env?: NodeJS.ProcessEnv;
  input?: Buffer;
}

export interface PacketGitOutcome {
  command: readonly string[];
  cwd: string;
  status: number | null;
  stdout: Buffer;
  stderr: string;
}

interface PacketGitFailure {
  command: readonly string[];
  cwd: string;
  status: number | null;
  stdout: string;
  stderr: string;
}

export class PacketGitError extends Error {
  readonly command: readonly string[];
  readonly cwd: string;
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;

  constructor(failure: PacketGitFailure) {
    super(`Git command failed: ${JSON.stringify(failure)}`);
    this.name = 'PacketGitError';
    this.command = failure.command;
    this.cwd = failure.cwd;
    this.status = failure.status;
    this.stdout = failure.stdout;
    this.stderr = failure.stderr;
  }
}

export function tryPacketGit(
  worktreeRoot: string,
  args: readonly string[],
  options: PacketGitRunOptions = {}
): PacketGitOutcome {
  const command = ['git', ...args];
  const result = runSpawnSync(command[0], command.slice(1), {
    cwd: worktreeRoot,
    env: options.env,
    input: options.input,
    encoding: 'buffer',
    stdio: [options.input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe']
  });
  return {
    command,
    cwd: worktreeRoot,
    status: result.error === undefined ? result.status : null,
    stdout: result.stdout,
    stderr:
      result.error === undefined
        ? result.stderr.toString('utf8')
        : `${result.stderr.toString('utf8')}${result.error.message}`
  };
}

export function runPacketGit(worktreeRoot: string, args: readonly string[], options: PacketGitRunOptions = {}): Buffer {
  const outcome = tryPacketGit(worktreeRoot, args, options);
  if (outcome.status !== 0)
    throw new PacketGitError({
      command: outcome.command,
      cwd: outcome.cwd,
      status: outcome.status,
      stdout: outcome.stdout.toString('utf8'),
      stderr: outcome.stderr
    });
  return outcome.stdout;
}
