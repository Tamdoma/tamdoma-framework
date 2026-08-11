#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { sessionLockIdentity } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type { CommandRequest } from './command-boundaries';
import { BoundaryParseError, CommandExecutionError, asArray, asObject, required } from './command-boundaries';
import type { HostEffects } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { diagnosticsRunDirectory } from './diagnostics-rendering';
import type { Slot } from './driver-model';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import type { PairPane } from './pair-discovery';
import { discoverPairs, parseSnapshotEnvelope } from './pair-discovery';
import { pauseWithFlag, readPauseFlag, resumeWithFlag } from './reconciliation-scheduler';
import { cloneFixture, fixtureSnapshotRecord, snapshotFixture, templateConfig } from './self-test-fixtures';
import { pendingWakeDirectory } from './session-lock';
import {
  runStaleWakeHostSelfTest,
  runWakeMigrationFailureSelfTest,
  wakeHostSnapshotRaw
} from './session-lock-self-test';
import { assert } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { runWakeHost, watchLifecyclePath, watchMergeDrainPath } from './wake-actions';

function requestMatches(request: CommandRequest, command: string, args: readonly string[]): boolean {
  return request.command === command && args.every((arg) => request.args.includes(arg));
}

function seedWakeRequest(store: MemoryLockStore, lockDirectory: string): void {
  const directory = pendingWakeDirectory(lockDirectory);
  store.directories.add(directory);
  store.files.set(path.join(directory, 'wake.json'), '{"kind":"wake"}\n');
}

export async function runRepeatedWakePassSelfTest(root: string, pausePath: string): Promise<void> {
  await runRepeatedWakePasses(root, pausePath);
  await runWakeCommandFailureSelfTest(root, pausePath);
  await runWakeTailFlushSelfTest(root, pausePath);
}

async function runRepeatedWakePasses(root: string, pausePath: string): Promise<void> {
  const badRoot = path.join(root, 'a-bad-repo');
  const goodRoot = path.join(root, 'b-good-repo');
  const rawSnapshot = wakeHostSnapshotRaw(badRoot, goodRoot);
  const wakeStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[802, 'start-802']])
  };
  const baseWakeEffects = memoryLockEffects(root, 802, wakeStore);
  wakeStore.files.set(PAIR_ORCHESTRATOR_ENTRY_PATH, 'driver-stable');
  wakeStore.files.set(watchLifecyclePath(), 'lifecycle-stable');
  wakeStore.files.set(watchMergeDrainPath(), 'merge-drain-stable');
  const configReads: string[] = [];
  const notifications: string[] = [];
  let wakeSnapshots = 0;
  let migrationCalls = 0;
  let reconciliationCalls = 0;
  const wakeIdentity = sessionLockIdentity(
    baseWakeEffects.socketPath,
    baseWakeEffects.temporaryDirectory,
    baseWakeEffects.workspaceId
  );
  const configPaths = new Set([badRoot, goodRoot].map((repoRoot) => path.join(repoRoot, 'issues', 'config.yaml')));
  await runWakeHost(
    { execRoot: root, workspaceId: 'workspace-1', once: true, pauseFilePath: pausePath },
    {
      ...baseWakeEffects,
      fileExists: (filePath): Promise<boolean> =>
        Promise.resolve().then(() => configPaths.has(filePath) || baseWakeEffects.fileExists(filePath)),
      readOrchestratorConfig: (repoRoot): Promise<IssuesOrchestrator | undefined> =>
        Promise.resolve().then(() => {
          configReads.push(repoRoot);
          if (repoRoot === badRoot) throw new BoundaryParseError('config', repoRoot, 'malformed fixture');
          return templateConfig();
        }),
      execute: (request): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (requestMatches(request, 'bun', ['pair-targets'])) return { exitStatus: 0, stdout: '[]', stderr: '' };
          if (requestMatches(request, request.command, ['api', 'snapshot'])) {
            wakeSnapshots += 1;
            if (wakeSnapshots === 1) seedWakeRequest(wakeStore, wakeIdentity.directory);
            return { exitStatus: 0, stdout: rawSnapshot, stderr: '' };
          }
          if (requestMatches(request, request.command, ['notification', 'show'])) {
            notifications.push(request.args.join(' '));
            return { exitStatus: 0, stdout: '', stderr: '' };
          }
          if (request.args.includes('status-migrate-all')) {
            migrationCalls += 1;
            return { exitStatus: 0, stdout: JSON.stringify({ results: [] }), stderr: '' };
          }
          if (requestMatches(request, 'git', ['worktree', 'list', '--porcelain'])) {
            reconciliationCalls += 1;
            return { exitStatus: 0, stdout: `worktree ${goodRoot}\nHEAD ${'a'.repeat(40)}\n`, stderr: '' };
          }
          if (requestMatches(request, 'git', ['rev-parse', 'HEAD'])) {
            return { exitStatus: 0, stdout: `${'a'.repeat(40)}\n`, stderr: '' };
          }
          if (requestMatches(request, 'bun', ['pair-targets'])) return { exitStatus: 0, stdout: '[]', stderr: '' };
          throw new Error(`unexpected wake command ${JSON.stringify(request)}`);
        })
    }
  );
  assertRepeatedWakeResults({
    badRoot,
    goodRoot,
    configReads,
    notifications,
    wakeSnapshots,
    migrationCalls,
    reconciliationCalls
  });
}

function assertRepeatedWakeResults(result: {
  badRoot: string;
  goodRoot: string;
  configReads: string[];
  notifications: string[];
  wakeSnapshots: number;
  migrationCalls: number;
  reconciliationCalls: number;
}): void {
  const { badRoot, goodRoot, configReads, notifications, wakeSnapshots, migrationCalls, reconciliationCalls } = result;
  assert(
    configReads.join('|') === [badRoot, goodRoot, badRoot, goodRoot].join('|'),
    `expected deterministic serial config reads on both wake passes, got ${configReads.join('|')}`
  );
  assert(
    wakeSnapshots === 2 && reconciliationCalls === 2,
    `expected two wake reconciliation passes, got ${wakeSnapshots} snapshots and ${reconciliationCalls} reconciliations`
  );
  assert(
    migrationCalls === 1,
    `expected one migration for the eligible root across repeated wake passes, got ${migrationCalls}`
  );
  assert(
    notifications.some((message) => message.includes('Pair wake failed') && message.includes(badRoot)),
    'expected malformed repo failure to be named and notified'
  );
  assert(
    notifications.some((message) => message.includes('Pair benched') && message.includes('good')),
    'expected reconciliation to continue after a malformed repo'
  );
}

async function runWakeCommandFailureSelfTest(root: string, pausePath: string): Promise<void> {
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
          if (request.args.includes('resolve')) {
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

async function runWakeTailFlushSelfTest(root: string, pausePath: string): Promise<void> {
  const badRoot = path.join(root, 'a-bad-repo');
  const goodRoot = path.join(root, 'b-good-repo');
  const rawSnapshot = wakeHostSnapshotRaw(badRoot, goodRoot);
  const configPaths = new Set([badRoot, goodRoot].map((repoRoot) => path.join(repoRoot, 'issues', 'config.yaml')));
  const tailStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[804, 'start-804']])
  };
  tailStore.files.set(PAIR_ORCHESTRATOR_ENTRY_PATH, 'driver-stable');
  tailStore.files.set(watchLifecyclePath(), 'lifecycle-stable');
  tailStore.files.set(watchMergeDrainPath(), 'merge-drain-stable');
  const baseTailEffects = memoryLockEffects(root, 804, tailStore);
  const tailNarrations: string[] = [];
  await runWakeHost(
    { execRoot: root, workspaceId: 'workspace-1', once: true, pauseFilePath: pausePath },
    {
      ...baseTailEffects,
      fileExists: (filePath): Promise<boolean> =>
        Promise.resolve().then(() => configPaths.has(filePath) || baseTailEffects.fileExists(filePath)),
      readOrchestratorConfig: (): Promise<IssuesOrchestrator> => Promise.resolve().then(() => templateConfig()),
      execute: (request): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[0] === 'api' && request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: rawSnapshot, stderr: '' };
          if (request.args.includes('status-migrate-all'))
            return { exitStatus: 0, stdout: JSON.stringify({ results: [] }), stderr: '' };
          if (request.args[0] === 'notification' && request.args[1] === 'show')
            return { exitStatus: 0, stdout: '', stderr: '' };
          if (request.command === 'git' && request.args.join(' ') === 'worktree list --porcelain') {
            throw new CommandExecutionError(request, 'nonzero-exit', 2, '', 'git failed', 'Command failed');
          }
          if (request.command === 'bun' && request.args.includes('pair-targets'))
            return { exitStatus: 0, stdout: '[]', stderr: '' };
          throw new Error(`unexpected tail-flush wake command ${JSON.stringify(request)}`);
        }),
      log: (message): void => {
        tailNarrations.push(message);
      },
      warn: (message): void => {
        tailNarrations.push(message);
      }
    }
  );
  const tailDiagnosticsPath = path.join(
    diagnosticsRunDirectory(root, 'workspace-1'),
    '20260728T000000000Z-0000000804.jsonl'
  );
  const tailRecords = tailStore.files.get(tailDiagnosticsPath) ?? '';
  assert(
    tailRecords.startsWith('{"reference":"d1"') && tailRecords.includes('\n{"reference":"d2"'),
    `expected matching wake failures to persist d1 and d2, got ${tailRecords}`
  );
  assert(
    tailNarrations.filter((message) => message.includes('bench watch') && message.endsWith('diag=d2')).length === 1,
    `expected one final wake tail flush for d2, got ${tailNarrations.join('|')}`
  );
  assert(
    tailNarrations.at(-1)?.endsWith('diag=d2') === true,
    `expected wake tail flush to be the final orderly-exit narration, got ${tailNarrations.join('|')}`
  );
}

function wakeIndependenceStaticResult(
  request: CommandRequest,
  fastRoot: string,
  slowRoot: string
): CommandResult | undefined {
  if (requestMatches(request, request.command, ['api', 'snapshot'])) {
    return { exitStatus: 0, stdout: wakeHostSnapshotRaw(fastRoot, slowRoot), stderr: '' };
  }
  if (requestMatches(request, request.command, ['notification', 'show']))
    return { exitStatus: 0, stdout: '', stderr: '' };
  if (request.args.includes('status-migrate-all'))
    return { exitStatus: 0, stdout: JSON.stringify({ results: [] }), stderr: '' };
  if (requestMatches(request, 'bun', ['pair-targets'])) return { exitStatus: 0, stdout: '[]', stderr: '' };
  return undefined;
}

export async function runWakePairIndependenceSelfTest(root: string, pausePath: string): Promise<void> {
  const fastRoot = path.join(root, 'a-fast-repo');
  const slowRoot = path.join(root, 'b-slow-repo');
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[805, 'start-805']])
  };
  const base = memoryLockEffects(root, 805, store);
  store.files.set(PAIR_ORCHESTRATOR_ENTRY_PATH, 'driver-stable');
  store.files.set(watchLifecyclePath(), 'lifecycle-stable');
  store.files.set(watchMergeDrainPath(), 'merge-drain-stable');
  const identity = sessionLockIdentity(base.socketPath, base.temporaryDirectory, base.workspaceId);
  const configPaths = new Set([fastRoot, slowRoot].map((repoRoot) => path.join(repoRoot, 'issues', 'config.yaml')));
  let fastReconciliations = 0;
  let slowPending = false;
  let fastRepeatedWhileSlowPending = false;
  let releaseSlow: (() => void) | undefined;
  await runWakeHost(
    { execRoot: root, workspaceId: 'workspace-1', once: true, pauseFilePath: pausePath },
    {
      ...base,
      fileExists: (filePath): Promise<boolean> =>
        Promise.resolve().then(() => configPaths.has(filePath) || base.fileExists(filePath)),
      readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> =>
        Promise.resolve().then(() => templateConfig()),
      execute: async (request): Promise<CommandResult> => {
        const staticResult = wakeIndependenceStaticResult(request, fastRoot, slowRoot);
        if (staticResult !== undefined) return staticResult;
        if (requestMatches(request, 'git', ['worktree', 'list', '--porcelain'])) {
          if (request.cwd === slowRoot) {
            slowPending = true;
            return await new Promise<CommandResult>((resolve) => {
              releaseSlow = (): void => {
                slowPending = false;
                resolve({ exitStatus: 0, stdout: `worktree ${slowRoot}\n`, stderr: '' });
              };
            });
          }
          fastReconciliations += 1;
          if (fastReconciliations === 2) {
            fastRepeatedWhileSlowPending = slowPending;
            releaseSlow?.();
          }
          return { exitStatus: 0, stdout: `worktree ${fastRoot}\n`, stderr: '' };
        }
        if (requestMatches(request, 'git', ['rev-parse', 'HEAD'])) {
          if ([request.cwd === fastRoot, fastReconciliations === 1].every(Boolean))
            seedWakeRequest(store, identity.directory);
          return { exitStatus: 0, stdout: `${'a'.repeat(40)}\n`, stderr: '' };
        }
        throw new Error(`unexpected wake independence command ${JSON.stringify(request)}`);
      }
    }
  );
  assert(
    fastReconciliations === 2 && fastRepeatedWhileSlowPending,
    `expected the fast wake pair to reconcile twice while the slow pair stayed in flight, got fast=${fastReconciliations} slowPending=${slowPending}`
  );
}

export async function runWakeHostSelfTests(root: string): Promise<void> {
  const pauseStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[801, 'start-801']])
  };
  const pauseEffects = memoryLockEffects(root, 801, pauseStore);
  const pausePath = path.join(root, 'pause.flag');
  pauseStore.files.set(PAIR_ORCHESTRATOR_ENTRY_PATH, 'driver-stable');
  pauseStore.files.set(watchLifecyclePath(), 'lifecycle-stable');
  pauseStore.files.set(watchMergeDrainPath(), 'merge-drain-stable');
  assert(
    (await pauseWithFlag(pausePath, pauseEffects)) === 'paused' && (await readPauseFlag(pausePath, pauseEffects)),
    'expected the shared pause flag to become visible'
  );
  let pausedCommands = 0;
  await runWakeHost(
    { execRoot: root, workspaceId: 'workspace-1', once: true, pauseFilePath: pausePath },
    {
      ...pauseEffects,
      execute: (): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          pausedCommands += 1;
          throw new Error('paused wake must not execute a Herdr command');
        })
    }
  );
  assert(pausedCommands === 0, 'expected a paused event wake to perform no snapshot or reconciliation work');
  assert(
    (await resumeWithFlag(pausePath, pauseEffects)) === 'resumed' && !(await readPauseFlag(pausePath, pauseEffects)),
    'expected resume to remove the shared pause flag'
  );
  await runStaleWakeHostSelfTest(root, pausePath);
  await runWakeMigrationFailureSelfTest(root, pausePath);
  await runRepeatedWakePassSelfTest(root, pausePath);
  await runWakePairIndependenceSelfTest(root, pausePath);
}

export function connectorTestPane(slot: Slot): PairPane {
  return discoverPairs(parseSnapshotEnvelope(JSON.stringify(snapshotFixture())), 'D:\\repo', 'workspace-1')[0].slots[
    slot
  ];
}

export function connectorTestEffects(
  execute: (request: CommandRequest) => Promise<CommandResult>,
  warn: HostEffects['warn'] = (): void => undefined
): Pick<HostEffects, 'appendText' | 'execute' | 'log' | 'warn' | 'now' | 'sleep' | 'findTranscript'> {
  return {
    appendText: (): Promise<void> => Promise.resolve().then(() => undefined),
    execute,
    log: (): void => undefined,
    warn,
    now: (): string => '2026-07-31T12:00:00.000Z',
    sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
    findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
  };
}
