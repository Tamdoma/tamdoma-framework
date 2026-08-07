#!/usr/bin/env bun

import { randomUUID } from 'crypto';
import { readConfig, resolveControlRoot } from '../lifecycle.ts';
import { manuallyReleaseMergeLock, mergeLockPath, processIsLive, readMergeLockOwner } from './merge-policy';
import { comparableAbsolutePath } from './herdr-boundaries';
import { commonGitDirectory, discoverOrderedSnapshot, drainMergeLane, gitText } from './merge-lane';
import {
  createRepositoryDrainEffects,
  createSpawnHerdrConnector,
  narrateToStdout,
  parseDrainSelector,
  renderHelp,
  runRelease
} from './repository-effects';

export async function runSelfTest(): Promise<void> {
  const selfTest = await import('./self-test-entry');
  await selfTest.runSelfTest();
}

export function defaultExecRoot(): string {
  return gitText(process.cwd(), ['rev-parse', '--show-toplevel']);
}

function printQueue(controlRoot: string): void {
  const createdAt = new Date().toISOString();
  console.log(
    JSON.stringify(
      discoverOrderedSnapshot(controlRoot, readConfig(controlRoot), `queue-${randomUUID()}`, createdAt),
      null,
      2
    )
  );
}

async function drainWithSelector(controlRoot: string, args: readonly string[]): Promise<void> {
  const selector = parseDrainSelector(args);
  if (selector.kind === 'auto') {
    const result = await runRelease(controlRoot, 30 * 60 * 1_000);
    console.log(JSON.stringify(result));
    return;
  }
  const startedAt = new Date().toISOString();
  const releaseId = randomUUID();
  const connector = createSpawnHerdrConnector();
  const effects = createRepositoryDrainEffects(controlRoot, connector, (warning) =>
    console.warn(JSON.stringify(warning))
  );
  effects.narrate = narrateToStdout;
  const result = await drainMergeLane(
    { selector, releaseId, startedAt, ownerToken: randomUUID(), timeoutMs: 30 * 60 * 1_000 },
    effects
  );
  console.log(JSON.stringify(result));
}

async function runControlRootCommand(controlRoot: string, args: readonly string[]): Promise<boolean> {
  if (args.length === 1 && args[0] === 'queue') {
    printQueue(controlRoot);
    return true;
  }
  if (args.length === 1 && args[0] === 'release') {
    console.log(JSON.stringify(await runRelease(controlRoot, 30 * 60 * 1_000)));
    return true;
  }
  if (args.length === 1 && args[0] === 'lock-release') {
    const lockPath = mergeLockPath(commonGitDirectory(controlRoot));
    const owner = readMergeLockOwner(lockPath);
    console.log(JSON.stringify(owner, null, 2));
    manuallyReleaseMergeLock(lockPath, owner, processIsLive);
    return true;
  }
  if (args[0] === 'drain') {
    await drainWithSelector(controlRoot, args);
    return true;
  }
  return false;
}

export async function runCli(args: readonly string[] = process.argv.slice(2)): Promise<void> {
  if (args.length === 1 && args[0] === '--help') {
    console.log(renderHelp());
    return;
  }
  if (args.length === 1 && args[0] === '--self-test') {
    await runSelfTest();
    return;
  }
  const execRoot = defaultExecRoot();
  const config = readConfig(execRoot);
  const controlRoot = resolveControlRoot(execRoot, config);
  if (comparableAbsolutePath(execRoot) !== comparableAbsolutePath(controlRoot)) {
    throw new Error(
      `Merge drain CLI must run from the lifecycle control root ${JSON.stringify({ execRoot, controlRoot })}`
    );
  }
  if (await runControlRootCommand(controlRoot, args)) return;
  throw new Error('Usage: merge-drain.ts <release|queue|drain [--merger <id>]|lock-release|--help|--self-test>');
}
