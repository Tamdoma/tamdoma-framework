#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { WatchControls } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import { persistRequiredOutcome, type HostEffects, type OperationalState } from './connector-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import { parseDiagnosticsRecord, type CommandResult } from './diagnostics-rendering';
import { emptySessionSnapshotRaw } from './discovery-isolation-self-test';
import type { DecisionOutcomeDiagnosticsRecord, PassBoundaryDiagnosticsRecord } from './driver-model';
import { parseSnapshotEnvelope } from './pair-discovery';
import type { WatchHostOutcome, WatchWorkerOptions } from './reconciliation-contract';
import { createOperationalState } from './reconciliation-scheduler';
import { templateConfig } from './self-test-fixtures';
import { acquireSessionLock, releaseSessionLock, SessionLockRefusalError } from './session-lock';
import { runWatchWorker } from './node-runtime';
import { assert, createTestConnector, watchSourceSnapshotFixture } from './test-harness';
import { runWatchHost, runWatchHostWithConnector } from './watch-supervisor';

type BoundaryMode = 'completed' | 'stop-abort' | 'required-append-failure' | 'disabled' | 'dual-failure';

interface BoundaryFixtureResult {
  outcome?: WatchHostOutcome;
  error?: Error;
  records: readonly PassBoundaryDiagnosticsRecord[];
}

function boundaryRecords(store: MemoryLockStore, filePath: string): readonly PassBoundaryDiagnosticsRecord[] {
  return (store.files.get(filePath) ?? '')
    .trim()
    .split('\n')
    .filter((line) => line.length > 0)
    .map((line) => parseDiagnosticsRecord(line, filePath))
    .map((record) => {
      assert(
        'kind' in record && record.kind === 'pass-boundary',
        `expected pass-boundary record, got ${JSON.stringify(record)}`
      );
      return record;
    });
}

function fixtureOptions(root: string, filePath: string): WatchWorkerOptions {
  return {
    execRoot: root,
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: path.join(root, 'pause.flag'),
    diagnostics: { run: { runId: '20260730T000000000Z', filePath }, available: true, firstWorker: true }
  };
}

function snapshotForMode(
  mode: BoundaryMode,
  controls: WatchControls | undefined,
  root: string
): never | ReturnType<typeof parseSnapshotEnvelope> {
  if (mode === 'stop-abort') {
    controls?.quit();
    throw new CommandAbortedError({ command: 'herdr', args: ['api', 'snapshot'], cwd: root, timeoutMs: 1 }, '', '');
  }
  if (mode === 'dual-failure') throw new Error('unrelated runtime failure');
  return parseSnapshotEnvelope(emptySessionSnapshotRaw());
}

function requiredOutcomeFixture(): DecisionOutcomeDiagnosticsRecord {
  return {
    reference: 'pending',
    kind: 'decision-outcome',
    timestamp: '2026-07-30T00:00:00.000Z',
    pair: 'fixture',
    tabId: 'tab-1',
    target: 'issue:fixture',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    exitClass: 'owned-pending',
    repeatCount: 1,
    outcome: 'suppressed',
    reason: 'owned-pending',
    classification: 'idle'
  };
}

async function boundarySnapshot(request: {
  mode: BoundaryMode;
  controls: WatchControls | undefined;
  root: string;
  operational: OperationalState;
  effects: HostEffects;
}): Promise<ReturnType<typeof parseSnapshotEnvelope>> {
  if (request.mode === 'required-append-failure')
    await persistRequiredOutcome(request.operational, request.effects, requiredOutcomeFixture());
  return snapshotForMode(request.mode, request.controls, request.root);
}

async function runBoundaryFixture(root: string, mode: BoundaryMode, pid: number): Promise<BoundaryFixtureResult> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[pid, `start-${pid}`]])
  };
  const base = memoryLockEffects(root, pid, store);
  const diagnostics = base.initializeDiagnosticsRun(root);
  const operational = createOperationalState({ kind: 'available', run: diagnostics, nextReferenceNumber: 1 });
  let controls: WatchControls | undefined;
  const effects: HostEffects = {
    ...base,
    appendText:
      mode === 'dual-failure' || mode === 'required-append-failure'
        ? (): Promise<void> => Promise.reject(new Error('boundary append failure'))
        : (filePath: string, content: string): Promise<void> => base.appendText(filePath, content),
    execute: (request: Parameters<typeof base.execute>[0]): Promise<CommandResult> =>
      request.args.includes('status-migrate-all')
        ? Promise.resolve({ exitStatus: 0, stdout: JSON.stringify({ results: [] }), stderr: '' })
        : Promise.reject(new Error(`unexpected boundary fixture command ${JSON.stringify(request)}`)),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator> =>
      Promise.resolve({ ...templateConfig(), enabled: mode !== 'disabled' }),
    readWatchSources: (): Promise<ReturnType<typeof watchSourceSnapshotFixture>> =>
      Promise.resolve(
        watchSourceSnapshotFixture({ driverText: 'driver-a', lifecycleText: 'lifecycle-a', mergeDrainText: 'merge-a' })
      ),
    subscribeControls: (next: WatchControls): (() => void) => {
      controls = next;
      return (): void => undefined;
    }
  };
  let outcome: WatchHostOutcome | undefined;
  let error: Error | undefined;
  try {
    outcome = await runWatchHostWithConnector(
      fixtureOptions(root, diagnostics.filePath),
      effects,
      createTestConnector({
        snapshot: (): Promise<ReturnType<typeof parseSnapshotEnvelope>> =>
          boundarySnapshot({ mode, controls, root, operational, effects }),
        notify: (): Promise<void> => Promise.resolve()
      }),
      operational
    );
  } catch (caught) {
    if (!(caught instanceof Error)) throw caught;
    error = caught;
  }
  return {
    ...(outcome === undefined ? {} : { outcome }),
    ...(error === undefined ? {} : { error }),
    records: boundaryRecords(store, diagnostics.filePath)
  };
}

function assertSingleBoundary(result: BoundaryFixtureResult, outcome: string): void {
  assert(result.records.length === 1, `expected one ${outcome} boundary record, got ${result.records.length}`);
  const record = result.records[0];
  assert(
    record.host === 'watch' && record.outcome === outcome,
    `expected watch/${outcome}, got ${record.host}/${record.outcome}`
  );
}

async function runWatchBoundaryOutcomeSelfTests(root: string): Promise<void> {
  const completed = await runBoundaryFixture(path.join(root, 'completed'), 'completed', 911);
  assert(completed.outcome === 'completed', `expected ordinary completion, got ${completed.outcome}`);
  assertSingleBoundary(completed, 'completed');

  const stopped = await runBoundaryFixture(path.join(root, 'stopped'), 'stop-abort', 912);
  assert(stopped.outcome === 'completed', `expected stop-kind completion, got ${stopped.outcome}`);
  assertSingleBoundary(stopped, 'completed');

  const unavailable = await runBoundaryFixture(path.join(root, 'unavailable'), 'required-append-failure', 913);
  assert(
    unavailable.outcome === 'reload-diagnostics-unavailable',
    `expected reload-diagnostics-unavailable, got ${unavailable.outcome}`
  );
  assert(
    unavailable.records.length === 0,
    `expected failed required append to disable the boundary append, got ${JSON.stringify(unavailable.records)}`
  );

  const disabled = await runBoundaryFixture(path.join(root, 'disabled'), 'disabled', 914);
  assert(disabled.outcome === 'completed', `expected disabled completion, got ${disabled.outcome}`);
  assertSingleBoundary(disabled, 'disabled');
}

async function runDualFailureSelfTest(root: string): Promise<void> {
  const result = await runBoundaryFixture(root, 'dual-failure', 915);
  assert(result.error instanceof AggregateError, `expected AggregateError, got ${result.error?.name ?? 'none'}`);
  const messages = result.error.errors.map((error) => (error instanceof Error ? error.message : String(error)));
  assert(
    messages.some((message) => message.includes('unrelated runtime failure')) &&
      messages.some((message) => message.includes('boundary append failure')),
    `expected both runtime and append failures, got ${messages.join('|')}`
  );
}

async function assertRefusedWatchAppendFailure(root: string, store: MemoryLockStore): Promise<void> {
  const effects = memoryLockEffects(root, 903, store);
  const diagnostics = effects.initializeDiagnosticsRun(root);
  let failure: AggregateError | undefined;
  try {
    await runWatchHost(fixtureOptions(root, diagnostics.filePath), {
      ...effects,
      appendText: (): Promise<void> => Promise.reject(new Error('lock-refused append failure')),
      readOrchestratorConfig: (): Promise<IssuesOrchestrator> => Promise.resolve(templateConfig())
    });
  } catch (error) {
    if (!(error instanceof AggregateError)) throw error;
    failure = error;
  }
  assert(failure !== undefined, 'expected refused watch append failure to raise AggregateError');
  assert(
    failure.errors.some((error) => error instanceof SessionLockRefusalError) &&
      failure.errors.some((error) => error instanceof Error && error.message.includes('lock-refused append failure')),
    `expected lock refusal and append errors, got ${failure.errors.map((error) => String(error)).join('|')}`
  );
}

async function runRefusedWatchLockSelfTest(root: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([
      [901, 'start-901'],
      [902, 'start-902'],
      [903, 'start-903']
    ])
  };
  const incumbentEffects = memoryLockEffects(root, 901, store);
  const incumbentAttempt = await acquireSessionLock(incumbentEffects, {
    currentSessionId: null,
    diagnosticsRunId: null,
    launchOwner: { kind: 'operator-shell-owned' },
    pairHostKind: 'watch',
    paneId: incumbentEffects.paneId
  });
  assert(incumbentAttempt.kind === 'acquired', 'expected incumbent watch fixture lock acquisition');
  const incumbent = incumbentAttempt.handle;
  const contenderEffects = memoryLockEffects(root, 902, store);
  const diagnostics = contenderEffects.initializeDiagnosticsRun(root);
  let refusal: SessionLockRefusalError | undefined;
  try {
    await runWatchHost(fixtureOptions(root, diagnostics.filePath), {
      ...contenderEffects,
      readOrchestratorConfig: (): Promise<IssuesOrchestrator> => Promise.resolve(templateConfig())
    });
  } catch (error) {
    if (!(error instanceof SessionLockRefusalError)) throw error;
    refusal = error;
  }
  assert(refusal !== undefined, 'expected refused watch to raise SessionLockRefusalError');
  const records = boundaryRecords(store, diagnostics.filePath);
  assert(records.length === 1, `expected one refused-watch diagnostics record, got ${records.length}`);
  const record = records[0];
  assert(
    record.host === 'watch' &&
      record.outcome === 'lock-refused' &&
      record.blocker?.pid === incumbent.owner.pid &&
      record.blocker.startedAt === incumbent.owner.startedAt &&
      record.blocker.sessionName === incumbent.owner.sessionName,
    `expected refused watch boundary to name incumbent, got ${JSON.stringify(record)}`
  );
  await assertContendedWorkerNarration(root, store, incumbent.owner.pid);
  await assertRefusedWatchAppendFailure(root, store);
  await releaseSessionLock(incumbent, incumbentEffects);
}

// The supervisor treats a zero worker exit as clean, so the worker itself must narrate why it
// yielded; otherwise a live incumbent makes the whole watch stack disappear without a trace.
async function assertContendedWorkerNarration(
  root: string,
  store: MemoryLockStore,
  incumbentPid: number
): Promise<void> {
  const workerEffects = memoryLockEffects(root, 903, store);
  const diagnostics = workerEffects.initializeDiagnosticsRun(root);
  const workerLogs: string[] = [];
  const exitCode = await runWatchWorker(fixtureOptions(root, diagnostics.filePath), {
    ...workerEffects,
    readOrchestratorConfig: (): Promise<IssuesOrchestrator> => Promise.resolve(templateConfig()),
    log: (message: string): void => {
      workerLogs.push(message);
    }
  });
  assert(exitCode === 0, `expected contended watch worker to exit 0, got ${exitCode}`);
  assert(
    workerLogs.some((line) => line.includes('driver watch') && line.includes(String(incumbentPid))),
    `expected contended watch worker to narrate the live incumbent, got ${workerLogs.join('|')}`
  );
}

export async function runWatchPassBoundarySelfTests(root: string): Promise<void> {
  await runWatchBoundaryOutcomeSelfTests(root);
  await runDualFailureSelfTest(path.join(root, 'dual-failure'));
  await runRefusedWatchLockSelfTest(path.join(root, 'lock-refused'));
}
