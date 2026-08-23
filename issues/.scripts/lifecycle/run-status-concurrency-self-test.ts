#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { assert, createIssueState, writeIssuePhase } from './repository-discovery';
import { readRunStatus } from './run-status-store';
import { asPresentRunStatusRead } from './merge-status-reconciliation';
import { writeRunStatusNextStep, writeRunStatusRecord } from './run-status-transitions';
import { execGit, writeRunStatusMergeVerdict } from './run-status-blocks';
import type { FixtureRepo } from './self-test-support';
import { advanceIssueToReady, assertVersionedStatus } from './run-status-self-test-support';
import type { ConcurrentRunStatusCliCommand } from './run-status-transition-self-tests';

export const RUN_STATUS_CONCURRENCY_DRIVER = [
  "const fs = require('fs');",
  "const path = require('path');",
  "const { runSpawn } = await import(path.join(path.dirname(process.env.LIFECYCLE_CONCURRENCY_SCRIPT_PATH), 'child-process.ts'));",
  'const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));',
  'const waitForFile = async (filePath, label, child, getStderr) => {',
  '  const started = Date.now();',
  '  while (!fs.existsSync(filePath)) {',
  '    if (child.exitCode !== null) throw new Error(`${label} exited early ${child.exitCode}: ${getStderr()}`);',
  '    if (Date.now() - started > 5000) throw new Error(`timed out waiting for ${label}`);',
  '    await wait(25);',
  '  }',
  '};',
  'const waitForExit = (child, label, expectedExitCode) => new Promise((resolve, reject) => {',
  "  let stderr = '';",
  "  child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });",
  "  child.on('exit', (code) => { code === expectedExitCode ? resolve() : reject(new Error(`${label} exited ${code}, expected ${expectedExitCode}: ${stderr}`)); });",
  '});',
  'const spawnCli = (tag, command) => runSpawn(process.execPath, [process.env.LIFECYCLE_CONCURRENCY_SCRIPT_PATH, ...command.args], {',
  '  cwd: path.dirname(process.env.LIFECYCLE_CONCURRENCY_SCRIPT_PATH),',
  '  env: { ...process.env, LIFECYCLE_EXEC_ROOT: process.env.LIFECYCLE_CONCURRENCY_ROOT, LIFECYCLE_RUN_STATUS_HOOK_DIR: process.env.LIFECYCLE_CONCURRENCY_HOOK_DIR, LIFECYCLE_RUN_STATUS_HOOK_TAG: tag, LIFECYCLE_RUN_STATUS_HOOK_STAGE: command.stage },',
  "  stdio: ['ignore', 'ignore', 'pipe'],",
  '  windowsHide: true',
  '});',
  'const readyPath = (tag) => path.join(process.env.LIFECYCLE_CONCURRENCY_HOOK_DIR, `${tag}.ready`);',
  "const release = (tag) => fs.writeFileSync(path.join(process.env.LIFECYCLE_CONCURRENCY_HOOK_DIR, `${tag}.release`), 'release', 'utf8');",
  '(async () => {',
  '  const firstTag = process.env.LIFECYCLE_CONCURRENCY_FIRST_TAG;',
  '  const secondTag = process.env.LIFECYCLE_CONCURRENCY_SECOND_TAG;',
  '  const firstCommand = JSON.parse(process.env.LIFECYCLE_CONCURRENCY_FIRST_COMMAND);',
  '  const secondCommand = JSON.parse(process.env.LIFECYCLE_CONCURRENCY_SECOND_COMMAND);',
  '  const first = spawnCli(firstTag, firstCommand);',
  "  let firstStderr = '';",
  "  first.stderr.on('data', (chunk) => { firstStderr += chunk.toString(); });",
  "  await waitForFile(readyPath(firstTag), 'first ready file', first, () => firstStderr);",
  '  const second = spawnCli(secondTag, secondCommand);',
  "  let secondStderr = '';",
  "  second.stderr.on('data', (chunk) => { secondStderr += chunk.toString(); });",
  '  await wait(25);',
  "  if (fs.existsSync(readyPath(secondTag))) throw new Error('expected second command to block on the run-status lock');",
  '  release(firstTag);',
  "  await waitForFile(readyPath(secondTag), 'second ready file', second, () => secondStderr);",
  '  release(secondTag);',
  "  await Promise.all([waitForExit(first, 'first', firstCommand.expectExitCode), waitForExit(second, 'second', secondCommand.expectExitCode)]);",
  '})().catch((error) => { console.error(error instanceof Error ? error.stack ?? error.message : String(error)); process.exit(1); });'
].join('\n');

export function runConcurrentRunStatusCliCommands(
  root: string,
  firstCommand: ConcurrentRunStatusCliCommand,
  secondCommand: ConcurrentRunStatusCliCommand
): void {
  const hookDir = fs.mkdtempSync(path.join(os.tmpdir(), 'issues-run-status-lock-'));
  try {
    runExecFileSync('bun', ['-e', RUN_STATUS_CONCURRENCY_DRIVER], {
      cwd: root,
      stdio: 'inherit',
      env: {
        ...process.env,
        LIFECYCLE_CONCURRENCY_ROOT: root,
        LIFECYCLE_CONCURRENCY_SCRIPT_PATH: path.join(import.meta.dir, '..', 'lifecycle.ts'),
        LIFECYCLE_CONCURRENCY_HOOK_DIR: hookDir,
        LIFECYCLE_CONCURRENCY_FIRST_TAG: 'first',
        LIFECYCLE_CONCURRENCY_SECOND_TAG: 'second',
        LIFECYCLE_CONCURRENCY_FIRST_COMMAND: JSON.stringify(firstCommand),
        LIFECYCLE_CONCURRENCY_SECOND_COMMAND: JSON.stringify(secondCommand)
      }
    });
  } finally {
    fs.rmSync(hookDir, { recursive: true, force: true });
  }
}

export function runRunStatusConcurrencySelfTests(recordVerdictFixture: FixtureRepo): void {
  assert(
    !RUN_STATUS_CONCURRENCY_DRIVER.includes("require('child_process')") &&
      !RUN_STATUS_CONCURRENCY_DRIVER.includes("require('node:child_process')"),
    'concurrency driver must not use bare child_process'
  );
  createIssueState(recordVerdictFixture.root, 'locked-record-verdict', recordVerdictFixture.created);
  advanceIssueToReady(recordVerdictFixture.root, 'locked-record-verdict');
  writeIssuePhase(recordVerdictFixture.root, 'locked-record-verdict', 'C-ready');
  writeRunStatusNextStep({
    execRoot: recordVerdictFixture.root,
    locator: { target: 'issue', slug: 'locked-record-verdict' },
    nextStep: 'repair.execute'
  });
  writeRunStatusRecord({
    execRoot: recordVerdictFixture.root,
    locator: { target: 'issue', slug: 'locked-record-verdict' },
    recordKey: 'repair.execute',
    recordValue: 'complete',
    nextStep: 'check.review'
  });
  writeRunStatusMergeVerdict({
    execRoot: recordVerdictFixture.root,
    locator: { target: 'issue', slug: 'locked-record-verdict' },
    slot: 'a',
    verdict: 'merge-ready'
  });
  execGit(recordVerdictFixture.root, ['branch', 'worktree-locked-record-verdict', 'HEAD']);
  runConcurrentRunStatusCliCommands(
    recordVerdictFixture.root,
    { args: ['status-verdict', 'locked-record-verdict', 'b', 'merge-ready'], stage: 'after-read', expectExitCode: 0 },
    {
      args: ['status-record', 'locked-record-verdict', 'repair.execute', 'complete', 'check.review'],
      stage: 'after-read',
      expectExitCode: 1
    }
  );
  const recordVerdictStatus = asPresentRunStatusRead(readRunStatus(recordVerdictFixture.root, 'locked-record-verdict'));
  assert(
    recordVerdictStatus.phase === 'D-merge',
    'expected the completing record/verdict race to advance phase under the lock'
  );
  assertVersionedStatus(
    recordVerdictStatus.status,
    'merge.park',
    { 'repair.execute': 'complete' },
    { a: 'merge-ready', b: 'merge-ready' }
  );

  const staleCandidateFixture = recordVerdictFixture;
  createIssueState(staleCandidateFixture.root, 'locked-stale-record', staleCandidateFixture.created);
  runConcurrentRunStatusCliCommands(
    staleCandidateFixture.root,
    {
      args: ['status-record', 'locked-stale-record', 'planning.position.a', 'complete', 'planning.position.b'],
      stage: 'after-read',
      expectExitCode: 0
    },
    {
      args: ['status-record', 'locked-stale-record', 'planning.position.b', 'complete', 'planning.position.a'],
      stage: 'after-read',
      expectExitCode: 0
    }
  );
  const staleCandidateStatus = asPresentRunStatusRead(readRunStatus(staleCandidateFixture.root, 'locked-stale-record'));
  assertVersionedStatus(staleCandidateStatus.status, 'planning.align', {
    'planning.position.a': 'complete',
    'planning.position.b': 'complete'
  });
}
