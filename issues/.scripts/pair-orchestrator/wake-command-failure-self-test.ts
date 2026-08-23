#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import { BoundaryParseError, CommandExecutionError, asArray, asObject, required } from './command-boundaries';
import { DiagnosticsOperationError } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { diagnosticsRunDirectory, parseDiagnosticsRecord } from './diagnostics-rendering';
import type { PassBoundaryDiagnosticsRecord } from './driver-model';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import { cloneFixture, fixtureSnapshotRecord, requestMatches, templateConfig } from './self-test-fixtures';
import { assert } from './test-harness';
import { runWakeHost, watchLifecyclePath, watchMergeDrainPath } from './wake-actions';

export async function runWakeCommandFailureSelfTest(root: string, pausePath: string): Promise<void> {
  await runHandledWakeCommandFailureSelfTest(root, pausePath);
  await runThrownWakeBoundarySelfTest(path.join(root, 'thrown-wake'), pausePath);
  await runWakeBoundaryDualFailureSelfTest(path.join(root, 'dual-failure'), pausePath);
}

async function runHandledWakeCommandFailureSelfTest(root: string, pausePath: string): Promise<void> {
  const failureRoot = path.join(root, 'c-command-failure-repo');
  const failureSnapshot = cloneFixture();
  asArray(required(fixtureSnapshotRecord(failureSnapshot), 'agents', 'snapshot'), 'snapshot.agents').forEach(
    (agent) => {
      asObject(agent, 'snapshot.agent').cwd = failureRoot;
    }
  );
  const failureStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[803, 'start-803']])
  };
  failureStore.files.set(PAIR_ORCHESTRATOR_ENTRY_PATH, 'driver-stable');
  failureStore.files.set(watchLifecyclePath(), 'lifecycle-stable');
  failureStore.files.set(watchMergeDrainPath(), 'merge-drain-stable');
  const baseFailureEffects = memoryLockEffects(root, 803, failureStore);
  const failureNotifications: string[] = [];
  const failureNarrations: string[] = [];
  await runWakeHost(
    { execRoot: root, workspaceId: 'workspace-1', once: true, pauseFilePath: pausePath },
    {
      ...baseFailureEffects,
      fileExists: (filePath): Promise<boolean> =>
        Promise.resolve().then(
          () => filePath === path.join(failureRoot, 'issues', 'config.yaml') || baseFailureEffects.fileExists(filePath)
        ),
      readOrchestratorConfig: (): Promise<IssuesOrchestrator> => Promise.resolve().then(() => templateConfig()),
      execute: (request): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (requestMatches(request, request.command, ['api', 'snapshot']))
            return { exitStatus: 0, stdout: JSON.stringify(failureSnapshot), stderr: '' };
          if (request.args.includes('status-migrate-all'))
            return { exitStatus: 0, stdout: JSON.stringify({ results: [] }), stderr: '' };
          if (request.args.includes('resolve') || request.args.includes('resolve-bootstrap')) {
            throw new CommandExecutionError(
              request,
              'nonzero-exit',
              1,
              '{"raw":"stdout"}',
              'Expected sample at x or as a leaf in y {"raw":"stderr"}',
              'Command failed'
            );
          }
          if (requestMatches(request, request.command, ['notification', 'show'])) {
            failureNotifications.push(request.args.join(' '));
            return { exitStatus: 0, stdout: '', stderr: '' };
          }
          if (requestMatches(request, 'git', ['worktree', 'list', '--porcelain'])) {
            throw new CommandExecutionError(
              request,
              'nonzero-exit',
              2,
              '{"raw":"git-stdout"}',
              '{"raw":"git-stderr"}',
              'Command failed'
            );
          }
          if (requestMatches(request, 'bun', ['pair-targets'])) return { exitStatus: 0, stdout: '[]', stderr: '' };
          throw new Error(`unexpected failing wake command ${JSON.stringify(request)}`);
        }),
      log: (message): void => {
        failureNarrations.push(message);
      },
      warn: (message): void => {
        failureNarrations.push(message);
      }
    }
  );
  const failureDiagnosticsPath = path.join(
    diagnosticsRunDirectory(root, 'workspace-1'),
    '20260728T000000000Z-0000000803.jsonl'
  );
  const failureRecords = failureStore.files.get(failureDiagnosticsPath) ?? '';
  assertWakeCommandFailureResults(failureRecords, failureNarrations, failureNotifications);
}

function throwingWakeFixture(
  root: string,
  pid: number
): {
  store: MemoryLockStore;
  base: ReturnType<typeof memoryLockEffects>;
  expectedFailure: BoundaryParseError;
} {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[pid, `start-${pid}`]])
  };
  const base = memoryLockEffects(root, pid, store);
  store.files.set(PAIR_ORCHESTRATOR_ENTRY_PATH, 'driver-stable');
  store.files.set(watchLifecyclePath(), 'lifecycle-stable');
  store.files.set(watchMergeDrainPath(), 'merge-drain-stable');
  return { store, base, expectedFailure: new BoundaryParseError('snapshot', root, 'throwing wake fixture') };
}

async function runThrownWakeBoundarySelfTest(root: string, pausePath: string): Promise<void> {
  const { store, base, expectedFailure } = throwingWakeFixture(root, 804);
  let failure: BoundaryParseError | undefined;
  try {
    await runWakeHost(
      { execRoot: root, workspaceId: 'workspace-1', once: true, pauseFilePath: pausePath },
      { ...base, execute: (): Promise<CommandResult> => Promise.reject(expectedFailure) }
    );
  } catch (error) {
    if (!(error instanceof BoundaryParseError)) throw error;
    failure = error;
  }
  assert(failure === expectedFailure, `expected original wake failure, got ${String(failure)}`);
  const records = [...store.files.entries()]
    .filter(([filePath]) => filePath.startsWith(`${diagnosticsRunDirectory(root, 'workspace-1')}${path.sep}`))
    .flatMap(([filePath, raw]) =>
      raw
        .trim()
        .split('\n')
        .filter((line) => line.length > 0)
        .map((line) => parseDiagnosticsRecord(line, filePath))
    )
    .filter((record): record is PassBoundaryDiagnosticsRecord => 'kind' in record && record.kind === 'pass-boundary');
  assert(
    records.length === 1 && records[0].host === 'wake' && records[0].outcome === 'failed',
    `expected one failed wake boundary, got ${JSON.stringify(records)}`
  );
}

async function runWakeBoundaryDualFailureSelfTest(root: string, pausePath: string): Promise<void> {
  const { base, expectedFailure } = throwingWakeFixture(root, 805);
  const boundaryFailure = new Error('wake boundary append failure');
  let failure: AggregateError | undefined;
  try {
    await runWakeHost(
      { execRoot: root, workspaceId: 'workspace-1', once: true, pauseFilePath: pausePath },
      {
        ...base,
        execute: (): Promise<CommandResult> => Promise.reject(expectedFailure),
        appendText: (): Promise<void> => Promise.reject(boundaryFailure)
      }
    );
  } catch (error) {
    if (!(error instanceof AggregateError)) throw error;
    failure = error;
  }
  assert(
    failure?.errors.includes(expectedFailure) === true &&
      failure.errors.some((error) => error instanceof DiagnosticsOperationError && error.cause === boundaryFailure),
    `expected wake runtime and boundary failures, got ${failure?.errors.map((error) => String(error)).join('|')}`
  );
}

function assertWakeCommandFailureResults(
  failureRecords: string,
  failureNarrations: string[],
  failureNotifications: string[]
): void {
  assert(
    failureRecords.startsWith('{"reference":"d1"') && failureRecords.includes('\n{"reference":"d2"'),
    `expected one-shot wake diagnostics d1 and d2, got ${failureRecords}`
  );
  assert(
    failureNarrations.some((message) => message.includes('bench watch') && message.endsWith('diag=d2')),
    `expected wake catch narration linked to d2, got ${failureNarrations.join('|')}`
  );
  assert(
    failureNotifications.some((message) => message.includes('wake pass git exited with status 2; root skipped')),
    `expected typed wake catch notification, got ${failureNotifications.join('|')}`
  );
  assert(
    failureNotifications.every(
      (message) => !message.includes('{') && !message.includes('stdout') && !message.includes('stderr')
    ),
    `expected blob-free wake notifications, got ${failureNotifications.join('|')}`
  );
}
