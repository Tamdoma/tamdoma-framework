#!/usr/bin/env bun

import { EventEmitter } from 'events';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { type MergeQueueSummary } from '../merge-drain';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import { renderHelp } from './cli-help';
import type { AgentStatus, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector } from './connector-contract';
import type { StagedDeliveryCompletion } from './delivery-contract';
import type { DiagnosticsRun } from './driver-model';
import {
  MERGE_RELEASE_SCRIPT_PATH,
  WATCH_RELOAD_DIAGNOSTICS_UNAVAILABLE_EXIT_CODE,
  WATCH_RELOAD_EXIT_CODE,
  WATCH_WORKER_VERB
} from './driver-model';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import type { ReleaseChild } from './node-runtime';
import { spawnReleaseProcess } from './node-runtime';
import type { WatchWorkerSpawnRequest, WatchWorkerSpawnResult } from './reconciliation-contract';
import { WatchWorkerLaunchError, buildReleaseSpawnRequest } from './reconciliation-contract';
import { assert, assertRejects } from './test-harness';
import type { HostDeathRecord } from './host-death-log';
import { runWatchSupervisor, watchWorkerStderrPath } from './watch-supervisor';

function diagnosticsRunFixture(root: string): DiagnosticsRun {
  return {
    runId: '20260730T000000000Z',
    filePath: path.join(root, 'issues', 'run', 'pair-orchestrator', '20260730T000000000Z.jsonl')
  };
}

function watchOptions(root: string, once: boolean) {
  return {
    execRoot: root,
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'session-owned' as const, sessionId: 'session-pinned' },
    once,
    pauseFilePath: path.join(root, 'pause.flag')
  };
}

function runReloadSupervisor(
  root: string,
  diagnosticsRun: DiagnosticsRun
): {
  exitCode: number;
  maximumWorkers: number;
  requestLog: readonly WatchWorkerSpawnRequest[];
} {
  const requestLog: WatchWorkerSpawnRequest[] = [];
  let activeWorkers = 0;
  let maximumWorkers = 0;
  const deathLog: HostDeathRecord[] = [];
  const exitCode = runWatchSupervisor(watchOptions(root, false), {
    initializeDiagnosticsRun: (): DiagnosticsRun => diagnosticsRun,
    spawnWatchWorker: (request): WatchWorkerSpawnResult => {
      requestLog.push(request);
      activeWorkers += 1;
      maximumWorkers = Math.max(maximumWorkers, activeWorkers);
      activeWorkers -= 1;
      return requestLog.length < 3 ? { kind: 'status', status: WATCH_RELOAD_EXIT_CODE } : { kind: 'status', status: 0 };
    },
    recordWorkerDeath: (_execRoot, record): void => {
      deathLog.push(record);
    }
  });
  assert(deathLog.length === 0, 'expected reload and clean exits to record no worker death');
  return { exitCode, maximumWorkers, requestLog };
}

function runReloadSupervisorSelfTest(root: string): void {
  const diagnosticsRun = diagnosticsRunFixture(root);
  const { exitCode, maximumWorkers, requestLog } = runReloadSupervisor(root, diagnosticsRun);
  assert(exitCode === 0, `expected reserved reload loop to finish cleanly, got ${exitCode}`);
  assert(maximumWorkers === 1, `expected one sequential worker at a time, got ${maximumWorkers}`);
  assert(requestLog.length === 3, `expected reload supervisor to launch three workers, got ${requestLog.length}`);
  assert(
    requestLog.every(
      (request) => request.command === process.execPath && request.cwd === root && request.stdio === 'inherit'
    ),
    'expected inherited-stdio worker launch requests'
  );
  assert(
    requestLog[0].argv.join('|') ===
      [
        PAIR_ORCHESTRATOR_ENTRY_PATH,
        WATCH_WORKER_VERB,
        '--pause-file',
        path.join(root, 'pause.flag'),
        '--diagnostics-run-id',
        diagnosticsRun.runId,
        '--diagnostics-path',
        diagnosticsRun.filePath,
        '--diagnostics-available',
        'yes',
        '--first-worker',
        'yes',
        '--pinned-owner-binding',
        '{"kind":"session-owned","sessionId":"session-pinned"}'
      ].join('|'),
    `unexpected first worker argv ${requestLog[0].argv.join('|')}`
  );
  assert(
    requestLog[1].argv.join('|') ===
      [
        PAIR_ORCHESTRATOR_ENTRY_PATH,
        WATCH_WORKER_VERB,
        '--pause-file',
        path.join(root, 'pause.flag'),
        '--diagnostics-run-id',
        diagnosticsRun.runId,
        '--diagnostics-path',
        diagnosticsRun.filePath,
        '--diagnostics-available',
        'yes',
        '--first-worker',
        'no',
        '--pinned-owner-binding',
        '{"kind":"session-owned","sessionId":"session-pinned"}'
      ].join('|'),
    `unexpected second worker argv ${requestLog[1].argv.join('|')}`
  );
  assert(
    requestLog[2].argv.join('|') ===
      [
        PAIR_ORCHESTRATOR_ENTRY_PATH,
        WATCH_WORKER_VERB,
        '--pause-file',
        path.join(root, 'pause.flag'),
        '--diagnostics-run-id',
        diagnosticsRun.runId,
        '--diagnostics-path',
        diagnosticsRun.filePath,
        '--diagnostics-available',
        'yes',
        '--first-worker',
        'no',
        '--pinned-owner-binding',
        '{"kind":"session-owned","sessionId":"session-pinned"}'
      ].join('|'),
    `unexpected third worker argv ${requestLog[2].argv.join('|')}`
  );
  assert(!renderHelp().includes(WATCH_WORKER_VERB), 'expected the private worker verb to stay out of public help');
}

function runOnceSupervisorSelfTest(root: string): void {
  const diagnosticsRun = diagnosticsRunFixture(root);
  const onceRequest: WatchWorkerSpawnRequest[] = [];
  runWatchSupervisor(watchOptions(root, true), {
    initializeDiagnosticsRun: (): DiagnosticsRun => diagnosticsRun,
    spawnWatchWorker: (request): WatchWorkerSpawnResult => {
      onceRequest.push(request);
      return { kind: 'status', status: 0 };
    },
    recordWorkerDeath: (): void => {
      throw new Error('unexpected worker-death record for a clean once pass');
    }
  });
  assert(
    onceRequest.length === 1 &&
      onceRequest[0].argv.join('|') ===
        [
          PAIR_ORCHESTRATOR_ENTRY_PATH,
          WATCH_WORKER_VERB,
          '--once',
          '--pause-file',
          path.join(root, 'pause.flag'),
          '--diagnostics-run-id',
          diagnosticsRun.runId,
          '--diagnostics-path',
          diagnosticsRun.filePath,
          '--diagnostics-available',
          'yes',
          '--first-worker',
          'yes',
          '--pinned-owner-binding',
          '{"kind":"session-owned","sessionId":"session-pinned"}'
        ].join('|'),
    `expected --once to route through the same private worker path, got ${onceRequest.map((request) => request.argv.join('|')).join(' / ')}`
  );
}

function runDegradedSupervisorSelfTest(root: string): void {
  const diagnosticsRun = diagnosticsRunFixture(root);
  const degradedRequests: WatchWorkerSpawnRequest[] = [];
  runWatchSupervisor(watchOptions(root, false), {
    initializeDiagnosticsRun: (): DiagnosticsRun => diagnosticsRun,
    spawnWatchWorker: (request): WatchWorkerSpawnResult => {
      degradedRequests.push(request);
      return degradedRequests.length === 1
        ? { kind: 'status', status: WATCH_RELOAD_DIAGNOSTICS_UNAVAILABLE_EXIT_CODE }
        : { kind: 'status', status: 0 };
    },
    recordWorkerDeath: (): void => {
      throw new Error('unexpected worker-death record for a degraded reload handoff');
    }
  });
  assert(
    degradedRequests[1]?.argv.join('|') ===
      [
        PAIR_ORCHESTRATOR_ENTRY_PATH,
        WATCH_WORKER_VERB,
        '--pause-file',
        path.join(root, 'pause.flag'),
        '--diagnostics-run-id',
        diagnosticsRun.runId,
        '--diagnostics-path',
        diagnosticsRun.filePath,
        '--diagnostics-available',
        'no',
        '--first-worker',
        'no',
        '--pinned-owner-binding',
        '{"kind":"session-owned","sessionId":"session-pinned"}'
      ].join('|'),
    `expected degraded reload handoff to latch diagnostics unavailable, got ${degradedRequests.map((request) => request.argv.join('|')).join(' / ')}`
  );
}

function runSupervisorFailureSelfTests(root: string): void {
  const diagnosticsRun = diagnosticsRunFixture(root);
  const deaths: HostDeathRecord[] = [];
  const recordWorkerDeath = (execRoot: string, record: HostDeathRecord): void => {
    assert(execRoot === root, `expected worker-death records against the exec root, got ${execRoot}`);
    deaths.push(record);
  };
  assert(
    runWatchSupervisor(watchOptions(root, false), {
      initializeDiagnosticsRun: (): DiagnosticsRun => diagnosticsRun,
      spawnWatchWorker: (): WatchWorkerSpawnResult => ({ kind: 'status', status: 9 }),
      recordWorkerDeath
    }) === 9,
    'expected non-reload status propagation'
  );
  assert(
    runWatchSupervisor(watchOptions(root, false), {
      initializeDiagnosticsRun: (): DiagnosticsRun => diagnosticsRun,
      spawnWatchWorker: (): WatchWorkerSpawnResult => ({ kind: 'signal', status: null, signal: 'SIGTERM' }),
      recordWorkerDeath
    }) === 1,
    'expected signal exits to take the existing non-reload failure result'
  );
  assert(
    runWatchSupervisor(watchOptions(root, false), {
      initializeDiagnosticsRun: (): DiagnosticsRun => diagnosticsRun,
      spawnWatchWorker: (): WatchWorkerSpawnResult => ({ kind: 'null-status', status: null, signal: null }),
      recordWorkerDeath
    }) === 1,
    'expected null-status exits to take the existing non-reload failure result'
  );
  assert(
    deaths.map((record) => `${record.kind}:${record.status}:${record.signal}`).join('|') ===
      'worker-exit:9:null|worker-exit:null:SIGTERM|worker-exit:null:null',
    `expected one durable death record per fatal worker exit, got ${JSON.stringify(deaths)}`
  );
  assert(
    deaths.every(
      (record) =>
        record.role === 'watch-supervisor' &&
        record.runId === diagnosticsRun.runId &&
        record.stderrPath === watchWorkerStderrPath(diagnosticsRun.filePath)
    ),
    'expected death records to carry the run id and the worker stderr path'
  );
  runSupervisorLaunchErrorSelfTest(root, diagnosticsRun, recordWorkerDeath);
}

function runSupervisorLaunchErrorSelfTest(
  root: string,
  diagnosticsRun: DiagnosticsRun,
  recordWorkerDeath: (execRoot: string, record: HostDeathRecord) => void
): void {
  try {
    runWatchSupervisor(watchOptions(root, false), {
      initializeDiagnosticsRun: (): DiagnosticsRun => diagnosticsRun,
      spawnWatchWorker: (): WatchWorkerSpawnResult => ({
        kind: 'launch-error',
        status: null,
        signal: null,
        cause: new Error('spawn failed')
      }),
      recordWorkerDeath
    });
    throw new Error('Expected launch failure');
  } catch (error) {
    assert(
      error instanceof WatchWorkerLaunchError,
      `expected WatchWorkerLaunchError, got ${error instanceof Error ? error.name : typeof error}`
    );
    assert(error.request.command === process.execPath, 'expected launch error to capture the worker command');
    assert(
      error.request.argv.join('|') ===
        [
          PAIR_ORCHESTRATOR_ENTRY_PATH,
          WATCH_WORKER_VERB,
          '--pause-file',
          path.join(root, 'pause.flag'),
          '--diagnostics-run-id',
          diagnosticsRun.runId,
          '--diagnostics-path',
          diagnosticsRun.filePath,
          '--diagnostics-available',
          'yes',
          '--first-worker',
          'yes',
          '--pinned-owner-binding',
          '{"kind":"session-owned","sessionId":"session-pinned"}'
        ].join('|'),
      `unexpected launch-error argv ${error.request.argv.join('|')}`
    );
    assert(error.request.cwd === root && error.request.stdio === 'inherit', 'expected launch error request context');
    assert(error.status === null && error.signal === null, 'expected launch error to expose returned status/signal');
    assert(error.cause.message === 'spawn failed', `unexpected launch error cause ${error.cause.message}`);
  }
}

export function runWatchSupervisorSelfTests(root: string): void {
  runReloadSupervisorSelfTest(root);
  runOnceSupervisorSelfTest(root);
  runDegradedSupervisorSelfTest(root);
  runSupervisorFailureSelfTests(root);
}

export function mergeQueueSummaryFixture(signature: string, ...eligibleIdentities: string[]): MergeQueueSummary {
  return { eligibleIdentities, eligibleCount: eligibleIdentities.length, signature, heldExclusions: [] };
}

export class FakeReleaseChild extends EventEmitter implements ReleaseChild {
  pid: number | undefined;
  unrefCalled = false;

  constructor(pid: number | undefined) {
    super();
    this.pid = pid;
  }

  unref(): void {
    this.unrefCalled = true;
  }
}

export async function runWindowsReleaseLaunchFixture(): Promise<void> {
  if (process.platform !== 'win32') return;
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pair-release-launch-'));
  const markerPath = path.join(fixtureRoot, 'release.marker');
  const scriptPath = path.join(fixtureRoot, MERGE_RELEASE_SCRIPT_PATH);
  fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
  fs.writeFileSync(
    scriptPath,
    `import { rename } from 'node:fs/promises'; await Bun.sleep(150); console.log('release-launch-marker'); const temporaryMarker = ${JSON.stringify(`${markerPath}.tmp`)}; await Bun.write(temporaryMarker, 'complete'); await rename(temporaryMarker, ${JSON.stringify(markerPath)});
`,
    'utf8'
  );
  const startedAt = Date.now();
  await spawnReleaseProcess(buildReleaseSpawnRequest(fixtureRoot));
  const launchElapsedMs = Date.now() - startedAt;
  const deadline = Date.now() + 5_000;
  while (!fs.existsSync(markerPath) && Date.now() < deadline) await Bun.sleep(25);
  assert(
    launchElapsedMs < 1_000,
    `expected release launch to resolve before child completion, got ${launchElapsedMs}ms`
  );
  assert(fs.readFileSync(markerPath, 'utf8') === 'complete', 'expected delayed detached release marker');
  // The detached child holds the fixture directory until its process exits, which is unbounded
  // under load and surfaces as EBUSY on Windows; retry the removal until the child releases it.
  const removalDeadline = Date.now() + 30_000;
  for (;;) {
    try {
      fs.rmSync(fixtureRoot, { recursive: true, force: true });
      break;
    } catch (error) {
      const busy = error instanceof Error && (error as NodeJS.ErrnoException).code === 'EBUSY';
      if (!busy || Date.now() >= removalDeadline) throw error;
      await Bun.sleep(200);
    }
  }
}

export async function runReleaseLaunchSelfTests(): Promise<void> {
  const request = buildReleaseSpawnRequest('D:\\repo');
  const child = new FakeReleaseChild(4321);
  const launchPromise = spawnReleaseProcess(request, (command, args, options) => {
    assert(command === 'bun', `expected bun release command, got ${command}`);
    assert(
      args.join('|') === ['issues/.scripts/merge-drain.ts', 'release'].join('|'),
      `unexpected release argv ${args.join('|')}`
    );
    assert(options.cwd === 'D:\\repo', `unexpected release cwd ${options.cwd}`);
    assert(options.detached && options.windowsHide, 'expected detached hidden release launch');
    assert(
      options.stdio.join('|') === ['ignore', 'inherit', 'inherit'].join('|'),
      `unexpected release stdio ${options.stdio.join('|')}`
    );
    return child;
  });
  assert(child.listenerCount('close') === 0, 'expected launch-only release spawner not to subscribe to close');
  child.emit('spawn');
  const launch = await launchPromise;
  assert(launch.pid === 4321 && child.unrefCalled, 'expected release launch to resolve on spawn and unref the child');
  child.emit('close');

  const launchError = spawnReleaseProcess(request, () => {
    const failingChild = new FakeReleaseChild(undefined);
    queueMicrotask(() => failingChild.emit('error', new Error('spawn failed')));
    return failingChild;
  });
  await assertRejects(async (): Promise<void> => {
    await launchError;
  }, 'spawn failed');
  await runWindowsReleaseLaunchFixture();
}

export function mergeReleaseConnectorFixture(
  snapshot: SessionSnapshot,
  notify: HerdrConnector['notify']
): HerdrConnector {
  return {
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release fixture pane list');
      }),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release fixture layout');
      }),
    readPane: (): Promise<string> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release fixture pane read');
      }),
    sendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release fixture text send');
      }),
    sendKeys: (): Promise<void> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release fixture key send');
      }),
    waitForSettled: (): Promise<AgentStatus> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release fixture wait');
      }),
    submitPrompt: (): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release fixture prompt');
      }),
    completeStagedDelivery: (): Promise<StagedDeliveryCompletion> => Promise.resolve({ kind: 'no-claim' }),
    observeStart: (): Promise<StartObservation> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release fixture start observation');
      }),
    observeEnd: (): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release fixture end observation');
      }),
    notify
  };
}
