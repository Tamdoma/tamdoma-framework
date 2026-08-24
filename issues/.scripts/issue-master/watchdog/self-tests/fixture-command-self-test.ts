#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import {
  CommandExecutionError,
  FIXTURE_GIT_TIMEOUT_MS,
  assert,
  runCommand,
  runFixtureGitCommand,
  type CommandRequest,
  type WarningRecord
} from '../watchdog-contract';

type FixtureGit = (cwd: string, args: readonly string[]) => string;

function fixtureRequest(): CommandRequest {
  return { args: ['init'], command: 'git', cwd: '/fixture-root', timeoutMs: FIXTURE_GIT_TIMEOUT_MS };
}

function timeoutError(request: CommandRequest): CommandExecutionError {
  return new CommandExecutionError(request, null, '', '', 'spawnSync git ETIMEDOUT', 'ETIMEDOUT');
}

function assertStructuredTimeoutWarning(warnings: readonly WarningRecord[]): void {
  assert(
    warnings.length === 1 &&
      warnings[0].boundary === 'git' &&
      warnings[0].command === 'git' &&
      warnings[0].args[0] === 'init' &&
      warnings[0].cwd === '/fixture-root' &&
      warnings[0].timeoutMs === FIXTURE_GIT_TIMEOUT_MS &&
      warnings[0].status === 124 &&
      warnings[0].stdout === 'fixture-timeout-stdout' &&
      warnings[0].stderr === 'fixture-timeout-stderr' &&
      warnings[0].spawnErrorCode === 'ETIMEDOUT',
    'expected one structured fixture timeout warning with full command and error context'
  );
}

function assertTimeoutRetried(): void {
  const warnings: WarningRecord[] = [];
  let attempts = 0;
  const output = runFixtureGitCommand(
    fixtureRequest(),
    (record: WarningRecord): void => {
      warnings.push(record);
    },
    (request: CommandRequest): string => {
      attempts += 1;
      if (attempts === 1)
        throw new CommandExecutionError(
          request,
          124,
          'fixture-timeout-stdout',
          'fixture-timeout-stderr',
          'spawnSync git ETIMEDOUT',
          'ETIMEDOUT'
        );
      return 'ok';
    }
  );
  assert(output === 'ok' && attempts === 2, 'expected one fixture retry after ETIMEDOUT');
  assertStructuredTimeoutWarning(warnings);
}

function assertNonZeroExitNotRetried(): void {
  const warnings: WarningRecord[] = [];
  let attempts = 0;
  let finalError: CommandExecutionError | null = null;
  try {
    runFixtureGitCommand(
      fixtureRequest(),
      (record: WarningRecord): void => {
        warnings.push(record);
      },
      (request: CommandRequest): string => {
        attempts += 1;
        throw new CommandExecutionError(request, 128, '', 'fatal: fixture', 'non-zero exit', null);
      }
    );
  } catch (error) {
    finalError = error instanceof CommandExecutionError ? error : null;
  }
  assert(attempts === 1 && warnings.length === 0, 'expected no fixture retry for a non-zero exit');
  assert(finalError !== null && finalError.status === 128, 'expected the original non-zero exit to propagate');
}

function assertNonTimeoutSpawnFailureNotRetried(): void {
  let attempts = 0;
  let finalError: CommandExecutionError | null = null;
  try {
    runFixtureGitCommand(
      fixtureRequest(),
      (): void => {},
      (request: CommandRequest): string => {
        attempts += 1;
        throw new CommandExecutionError(request, null, '', '', 'spawnSync git ENOENT', 'ENOENT');
      }
    );
  } catch (error) {
    finalError = error instanceof CommandExecutionError ? error : null;
  }
  assert(attempts === 1, 'expected a null-status ENOENT spawn failure to fail on its first attempt');
  assert(finalError !== null && finalError.spawnErrorCode === 'ENOENT', 'expected the ENOENT spawn code to propagate');
}

function assertFixtureGitAdapter(fixtureGit: FixtureGit): void {
  assert(
    fixtureGit.toString().includes('timeoutMs: FIXTURE_GIT_TIMEOUT_MS'),
    'expected fixtureGit to use FIXTURE_GIT_TIMEOUT_MS'
  );
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-fixture-git-'));
  try {
    let finalError: CommandExecutionError | null = null;
    try {
      fixtureGit(root, ['rev-parse', '--not-a-real-flag']);
    } catch (error) {
      finalError = error instanceof CommandExecutionError ? error : null;
    }
    assert(
      finalError !== null &&
        finalError.request.command === 'git' &&
        finalError.request.cwd === root &&
        finalError.request.timeoutMs === FIXTURE_GIT_TIMEOUT_MS &&
        finalError.status !== 0,
      'expected fixtureGit to preserve the git request and named timeout'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function assertLiveSpawnTimeoutClassified(): void {
  let finalError: CommandExecutionError | null = null;
  try {
    runCommand({
      args: ['-e', 'while (true) {}'],
      command: process.execPath,
      cwd: os.tmpdir(),
      timeoutMs: 100
    });
  } catch (error) {
    finalError = error instanceof CommandExecutionError ? error : null;
  }
  assert(
    finalError !== null && finalError.spawnErrorCode === 'ETIMEDOUT',
    'expected a live spawn timeout classification'
  );
}

function assertPlainErrorNotRetried(): void {
  const expected = new Error('fixture');
  let attempts = 0;
  let finalError: Error | null = null;
  try {
    runFixtureGitCommand(
      fixtureRequest(),
      (): void => {},
      (): string => {
        attempts += 1;
        throw expected;
      }
    );
  } catch (error) {
    finalError = error instanceof Error ? error : null;
  }
  assert(attempts === 1 && finalError === expected, 'expected a plain fixture error to propagate without retry');
}

function assertRepeatedTimeoutStopsAtTwo(): void {
  let attempts = 0;
  let finalError: CommandExecutionError | null = null;
  const warnings: WarningRecord[] = [];
  try {
    runFixtureGitCommand(
      fixtureRequest(),
      (record: WarningRecord): void => {
        warnings.push(record);
      },
      (request: CommandRequest): string => {
        attempts += 1;
        throw timeoutError(request);
      }
    );
  } catch (error) {
    finalError = error instanceof CommandExecutionError ? error : null;
  }
  assert(
    attempts === 2 && warnings.length === 1,
    'expected exactly two fixture attempts and one warning for repeated ETIMEDOUT'
  );
  assert(finalError !== null && finalError.spawnErrorCode === 'ETIMEDOUT', 'expected the second timeout to propagate');
}

function assertFixtureBudgetIsNamed(): void {
  assert(FIXTURE_GIT_TIMEOUT_MS === 120_000, 'expected the named fixture git budget to be 120_000 ms');
}

export function runWatchdogFixtureCommandSelfTests(fixtureGit: FixtureGit): void {
  assertTimeoutRetried();
  assertNonZeroExitNotRetried();
  assertNonTimeoutSpawnFailureNotRetried();
  assertFixtureGitAdapter(fixtureGit);
  assertLiveSpawnTimeoutClassified();
  assertPlainErrorNotRetried();
  assertRepeatedTimeoutStopsAtTwo();
  assertFixtureBudgetIsNamed();
}
