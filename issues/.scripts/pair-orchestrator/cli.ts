#!/usr/bin/env bun

import * as path from 'path';
import { renderHelp } from './cli-help';
import { OrchestratorRefusalError } from './command-boundaries';
import { WATCH_WORKER_VERB } from './driver-model';
import type { WatchHostOptions } from './iteration-context';
import { createNodeHostEffects, createNodeWatchSupervisorEffects } from './node-effects';
import { runWatchWorker } from './node-runtime';
import type { PairBindRequest } from './pair-binding';
import { runPairBindAction, runParkUnparkAction } from './pair-binding';
import type { WatchWorkerOptions } from './reconciliation-contract';
import { runAdoptReleaseAction, runWakeHost } from './wake-actions';
import { runWatchSupervisor } from './watch-supervisor';

export function parsePauseFileArg(argv: readonly string[]): string {
  const index = argv.indexOf('--pause-file');
  if (index < 0 || argv[index + 1] === undefined || argv.length !== index + 2)
    throw new Error('Expected --pause-file <path>');
  return path.resolve(argv[index + 1]);
}

export function parsePaneArg(argv: readonly string[]): string {
  if (argv.length !== 2 || argv[0] !== '--pane' || argv[1].length === 0) throw new Error('Expected --pane <id>');
  return argv[1];
}

export function parsePairBindArgs(argv: readonly string[]): PairBindRequest {
  if ((argv.length !== 2 && argv.length !== 3) || argv[0] !== '--pane' || argv[1].length === 0 || argv[2] === '') {
    throw new Error('Expected --pane <id> [target]');
  }
  return { paneId: argv[1], ...(argv[2] === undefined ? {} : { expectedTarget: argv[2] }) };
}

export function parseWatchArgs(argv: readonly string[], workspaceId: string): WatchHostOptions {
  const once = argv[0] === '--once';
  const pauseArgs = once ? argv.slice(1) : argv;
  return { execRoot: path.resolve(process.cwd()), workspaceId, once, pauseFilePath: parsePauseFileArg(pauseArgs) };
}

export function parseBooleanFlag(value: string, flag: string): boolean {
  if (value === 'yes') return true;
  if (value === 'no') return false;
  throw new Error(`Expected ${flag} <yes|no>`);
}

export function parseFlagValue(argv: readonly string[], flag: string): string {
  const index = argv.indexOf(flag);
  if (index < 0 || argv[index + 1] === undefined) throw new Error(`Expected ${flag} <value>`);
  return argv[index + 1];
}

export function parseWatchWorkerArgs(argv: readonly string[], workspaceId: string): WatchWorkerOptions {
  const once = argv[0] === '--once';
  const pauseIndex = argv.indexOf('--pause-file');
  if (pauseIndex < 0 || argv[pauseIndex + 1] === undefined) throw new Error('Expected --pause-file <path>');
  const base: WatchHostOptions = {
    execRoot: path.resolve(process.cwd()),
    workspaceId,
    once,
    pauseFilePath: path.resolve(argv[pauseIndex + 1])
  };
  return {
    ...base,
    diagnostics: {
      run: {
        runId: parseFlagValue(argv, '--diagnostics-run-id'),
        filePath: path.resolve(parseFlagValue(argv, '--diagnostics-path'))
      },
      available: parseBooleanFlag(parseFlagValue(argv, '--diagnostics-available'), '--diagnostics-available'),
      firstWorker: parseBooleanFlag(parseFlagValue(argv, '--first-worker'), '--first-worker')
    }
  };
}

export function requireSocketPath(verb: string): string {
  const socketPath = process.env.HERDR_SOCKET_PATH;
  if (socketPath === undefined || socketPath.length === 0)
    throw new Error(`HERDR_SOCKET_PATH is required for pair-orchestrator ${verb}`);
  return socketPath;
}

export function requireWorkspaceId(): string {
  const workspaceId = (process.env.HERDR_WORKSPACE_ID ?? '').trim();
  if (workspaceId.length === 0)
    throw new Error('pair-orchestrator requires HERDR_WORKSPACE_ID; launch it from inside a Herdr pane');
  return workspaceId;
}

type CliHandler = (argv: readonly string[], execRoot: string) => Promise<number>;

function runWatchCli(argv: readonly string[], execRoot: string): Promise<number> {
  return Promise.resolve().then(() => {
    const options = parseWatchArgs(argv, requireWorkspaceId());
    return runWatchSupervisor({ ...options, execRoot }, createNodeWatchSupervisorEffects());
  });
}

function runWatchWorkerCli(argv: readonly string[], execRoot: string): Promise<number> {
  const workspaceId = requireWorkspaceId();
  return runWatchWorker(
    { ...parseWatchWorkerArgs(argv, workspaceId), execRoot },
    createNodeHostEffects(requireSocketPath('watch'), execRoot, workspaceId)
  );
}

async function runWakeCli(argv: readonly string[], execRoot: string): Promise<number> {
  const workspaceId = requireWorkspaceId();
  await runWakeHost(
    { execRoot, workspaceId, once: true, pauseFilePath: parsePauseFileArg(argv) },
    createNodeHostEffects(requireSocketPath('wake'), execRoot, workspaceId)
  );
  return 0;
}

async function runAdoptReleaseCli(argv: readonly string[], execRoot: string): Promise<number> {
  await runAdoptReleaseAction(
    execRoot,
    parsePaneArg(argv),
    createNodeHostEffects(requireSocketPath('adopt-release'), execRoot, requireWorkspaceId())
  );
  return 0;
}

async function runPairBindCli(argv: readonly string[], execRoot: string): Promise<number> {
  try {
    const result = await runPairBindAction(
      execRoot,
      parsePairBindArgs(argv),
      createNodeHostEffects(requireSocketPath('pair-bind'), execRoot, requireWorkspaceId())
    );
    console.log(JSON.stringify(result));
    return 0;
  } catch (error) {
    if (!(error instanceof OrchestratorRefusalError)) throw error;
    console.log(JSON.stringify({ refusal: error.reason, message: error.message, details: error.details }));
    return 1;
  }
}

async function runParkUnparkCli(argv: readonly string[], execRoot: string): Promise<number> {
  await runParkUnparkAction(
    execRoot,
    parsePaneArg(argv),
    createNodeHostEffects(requireSocketPath('park-unpark'), execRoot, requireWorkspaceId())
  );
  return 0;
}

const CLI_HANDLERS: Readonly<Record<string, CliHandler>> = {
  watch: runWatchCli,
  [WATCH_WORKER_VERB]: runWatchWorkerCli,
  wake: runWakeCli,
  'adopt-release': runAdoptReleaseCli,
  'pair-bind': runPairBindCli,
  'park-unpark': runParkUnparkCli
};

export async function runCli(argv = process.argv.slice(2), execRoot = process.cwd()): Promise<number> {
  if (argv.length === 1 && argv[0] === '--help') {
    console.log(renderHelp());
    return 0;
  }
  if (argv.length === 1 && argv[0] === '--self-test') {
    const { runSelfTest } = await import('./self-test-entry');
    await runSelfTest();
    return 0;
  }
  const handler = CLI_HANDLERS[argv[0]];
  if (handler !== undefined) return handler(argv.slice(1), path.resolve(execRoot));
  throw new Error(
    'Usage: pair-orchestrator.ts watch [--once] --pause-file <path> | wake --pause-file <path> | adopt-release --pane <id> | pair-bind --pane <id> [target] | park-unpark --pane <id> | --self-test | --help'
  );
}
