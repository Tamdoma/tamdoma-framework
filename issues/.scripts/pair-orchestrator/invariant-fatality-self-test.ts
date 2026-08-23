#!/usr/bin/env bun

import { isActionTelemetryFilePath } from './action-telemetry-model';
import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector, HostEffects } from './connector-contract';
import { appendSnapshotPair } from './delivery-repair-self-test';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import { assertSinglePairInvariantBench, pairInvariantErrorFixture } from './diagnostics-self-test-fixtures';
import { emptySessionSnapshotRaw } from './discovery-isolation-self-test';
import { dispatchActions } from './dispatch';
import type { DiagnosticsRun } from './driver-model';
import { watchHostSessionSnapshot } from './endpoint-self-test-fixtures';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import {
  assertPairInvariantBoundaryEvents,
  runAutomaticAdmissionHoldSelfTest,
  runAutomaticAdoptionInvariantSelfTest,
  runDeclaredAdmissionHoldSelfTest,
  runDeclaredPairInvariantSelfTest,
  runWakeSchedulerInvariantSelfTest
} from './invariant-boundary-self-test';
import type { PairPane } from './pair-discovery';
import { discoverPairs, parseSnapshotEnvelope } from './pair-discovery';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { StartedDelivery } from './postcondition-policy';
import { benchResumeFingerprintFromAdopted } from './postcondition-policy';
import type { RepositoryReconciliationRequest } from './reconciliation-contract';
import { runAutomaticAdoption } from './reconciliation-contract';
import {
  createPairReconciliationScheduler,
  createOperationalState,
  drainPairReconciliations,
  schedulePairReconciliations
} from './reconciliation-scheduler';
import { baseArtifactSources, fixtureSnapshotRecord, snapshotFixture, statusFixture } from './self-test-fixtures';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, assertRejects, createTestConnector } from './test-harness';
import { runWakeHost } from './wake-actions';
import { createWatchHostSchedulerHarness, watchWorkerFixtureOptions } from './watch-host-test-harness';
import { runWatchHostWithConnector } from './watch-supervisor';

export async function runWatchHostInvariantSelfTest(root: string): Promise<void> {
  const pauseFilePath = path.join(root, 'pause.flag');
  const snapshot = watchHostSessionSnapshot(root, [
    { tabId: 'tab-fault', label: 'fault', leftPaneId: 'pane-fault-a', rightPaneId: 'pane-fault-b' },
    { tabId: 'tab-healthy', label: 'healthy', leftPaneId: 'pane-healthy-a', rightPaneId: 'pane-healthy-b' }
  ]);
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath,
    lifecycleStates: {
      fault: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }],
      healthy: [
        { phase: 'I-ready', status: statusFixture('implementation.execute') },
        { phase: 'C-ready', status: statusFixture('check.review', { a: 'merge-ready' }) }
      ]
    }
  });
  const appends: string[] = [];
  const effects: HostEffects = {
    ...harness.effects,
    // Diagnostics records only; the token ledger and action telemetry appends are separate
    // instrumentation.
    appendText: (filePath, content): Promise<void> =>
      Promise.resolve().then(() => {
        if (filePath.endsWith('.jsonl') && !isActionTelemetryFilePath(filePath)) appends.push(content.trim());
      })
  };
  const invariant = pairInvariantErrorFixture('watch invariant exploded');
  let healthySubmits = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        if (pane.paneId === 'pane-fault-b') throw invariant;
        if (pane.paneId === 'pane-healthy-b') healthySubmits += 1;
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: startedDeliveryFixture(pending)
      })),
    observeEnd: (started): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        if (started.submission.pane.paneId === 'pane-healthy-b') harness.completions.set('healthy', 1);
        return { kind: 'ended', ended: observedEndFixture(started) };
      }),
    notify: (title): Promise<void> =>
      Promise.resolve().then(() => {
        harness.notifications.push(title);
      })
  });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, true),
    effects,
    connector,
    harness.operational
  );
  assert(
    outcome === 'completed' && healthySubmits === 2,
    `expected watch host sibling clear plus dispatch after invariant containment, got outcome=${outcome} healthySubmits=${healthySubmits}`
  );
  assertSinglePairInvariantBench(harness.operational, {
    tabId: 'tab-fault',
    boundary: 'runWatchHostWithConnector',
    message: invariant.message
  });
  assert(!harness.operational.benched.has('tab-healthy'), 'expected healthy watch sibling not to be benched');
  assertPairInvariantBoundaryEvents({
    appends,
    narrations: harness.logs,
    boundary: 'runWatchHostWithConnector',
    message: invariant.message,
    tabId: 'tab-fault',
    target: 'issue:fault'
  });
}

function nonErrorRejection<T>(reason: string): Promise<T> {
  return new Promise((_resolve, reject) => {
    Reflect.apply(reject, undefined, [reason]);
  });
}

async function runNonErrorFatalitySelfTests(): Promise<void> {
  const snapshot = parseSnapshotEnvelope(JSON.stringify(snapshotFixture()));
  const harness = createRunIterationHarness();
  const nonErrorConnector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (): Promise<DeliveredPendingStart> => nonErrorRejection('non-error invariant throw'),
    observeStart: (): Promise<StartObservation> =>
      Promise.resolve().then(() => {
        throw new Error('non-error fixture must not observe start');
      }),
    observeEnd: (): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        throw new Error('non-error fixture must not observe end');
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  await assertRejects(async (): Promise<void> => {
    await runAutomaticAdoption({
      config: harness.config,
      options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      connector: nonErrorConnector,
      effects: harness.effects,
      operational: harness.operational,
      snapshot,
      excludedTabIds: new Set()
    });
  }, 'non-error invariant throw');

  const schedulerHarness = createRunIterationHarness();
  const scheduler = createPairReconciliationScheduler();
  schedulePairReconciliations(
    {
      config: schedulerHarness.config,
      options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      connector: {
        ...nonErrorConnector,
        submitPrompt: (): Promise<DeliveredPendingStart> => nonErrorRejection('non-error scheduler throw')
      },
      effects: schedulerHarness.effects,
      operational: schedulerHarness.operational,
      snapshot
    },
    scheduler
  );
  await assertRejects(async (): Promise<void> => {
    await drainPairReconciliations(scheduler);
  }, 'non-error scheduler throw');
  assert(
    schedulerHarness.operational.benched.size === 0,
    'expected non-Error scheduler throw to remain fatal without benching'
  );
}

async function runWatchSetupFatalitySelfTest(root: string): Promise<void> {
  const watchHarness = createWatchHostSchedulerHarness({
    root: path.join(root, 'watch-setup'),
    pauseFilePath: path.join(root, 'watch-setup', 'pause.flag'),
    lifecycleStates: {}
  });
  await assertRejects(async (): Promise<void> => {
    await runWatchHostWithConnector(
      watchWorkerFixtureOptions(path.join(root, 'watch-setup'), path.join(root, 'watch-setup', 'pause.flag'), true),
      {
        ...watchHarness.effects,
        readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> =>
          Promise.resolve().then(() => {
            throw new Error('watch setup exploded');
          })
      },
      createTestConnector({
        snapshot: (): Promise<SessionSnapshot> =>
          Promise.resolve().then(() => parseSnapshotEnvelope(emptySessionSnapshotRaw())),
        waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
        submitPrompt: (): Promise<DeliveredPendingStart> =>
          Promise.resolve().then(() => {
            throw new Error('watch setup must fail before submit');
          }),
        observeStart: (): Promise<StartObservation> =>
          Promise.resolve().then(() => {
            throw new Error('watch setup must fail before observeStart');
          }),
        observeEnd: (): Promise<EndObservation> =>
          Promise.resolve().then(() => {
            throw new Error('watch setup must fail before observeEnd');
          }),
        notify: (): Promise<void> => Promise.resolve().then(() => undefined)
      }),
      watchHarness.operational
    );
  }, 'watch setup exploded');
}

async function runWakeSetupFatalitySelfTest(root: string): Promise<void> {
  const wakeStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[907, 'start-907']])
  };
  const wakeRoot = path.join(root, 'wake-setup');
  const wakeEffects: HostEffects = {
    ...memoryLockEffects(wakeRoot, 907, wakeStore),
    initializeDiagnosticsRun: (): DiagnosticsRun => ({
      runId: '20260731T120000000Z-wake-setup',
      filePath: path.join(wakeRoot, 'diag.jsonl')
    }),
    readUncommittedSourcePaths: (): Promise<readonly string[]> => Promise.resolve([]),
    readWatchSources: () =>
      Promise.resolve().then(() => {
        throw new Error('wake setup exploded');
      })
  };
  await assertRejects(async (): Promise<void> => {
    await runWakeHost(
      { execRoot: wakeRoot, workspaceId: 'workspace-1', once: true, pauseFilePath: path.join(wakeRoot, 'pause.flag') },
      wakeEffects
    );
  }, 'wake setup exploded');
}

export async function runPairInvariantFatalitySelfTests(root: string): Promise<void> {
  await runNonErrorFatalitySelfTests();
  await runWatchSetupFatalitySelfTest(root);
  await runWakeSetupFatalitySelfTest(root);
}

async function runTemporalFirstRejectionSelfTest(): Promise<void> {
  const snapshot = parseSnapshotEnvelope(JSON.stringify(snapshotFixture()));
  const pair = discoverPairs(snapshot, 'D:\\repo', 'workspace-1')[0];
  const config = createRunIterationHarness().config;
  const adopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const firstError = new Error('higher-index action rejected first');
  const laterError = new Error('lower-index action rejected later');
  let releaseLater: (() => void) | undefined;
  let markFirst: (() => void) | undefined;
  const laterRelease = new Promise<void>((resolve) => {
    releaseLater = resolve;
  });
  const firstObserved = new Promise<void>((resolve) => {
    markFirst = resolve;
  });
  const connector = createTestConnector({
    snapshot: () => Promise.resolve(snapshot),
    waitForSettled: () => Promise.resolve('idle'),
    submitPrompt: async (pane) => {
      if (pane.runtime === 'pi') {
        markFirst?.();
        throw firstError;
      }
      await laterRelease;
      throw laterError;
    },
    observeStart: () => Promise.reject(new Error('rejection fixture must not observe start')),
    observeEnd: () => Promise.reject(new Error('rejection fixture must not observe end')),
    notify: () => Promise.resolve()
  });
  let caught: Error | undefined;
  try {
    const dispatch = dispatchActions({
      adopted,
      actions: [
        { kind: 'standard', id: 'planning-position-a', slot: 'a', semanticKey: 'planning_position' },
        { kind: 'standard', id: 'planning-position-b', slot: 'b', semanticKey: 'planning_position' }
      ],
      context: {
        config,
        execRoot: 'D:\\repo',
        connector,
        effects: deliveryFixtureEffects(
          { phase: 'P-draft', status: statusFixture('planning.position.a'), artifacts: baseArtifactSources() },
          config
        ),
        operational: createOperationalState(),
        invariantState: { resume: benchResumeFingerprintFromAdopted(adopted) }
      }
    });
    await firstObserved;
    releaseLater?.();
    await dispatch;
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    caught = error;
  } finally {
    releaseLater?.();
  }
  assert(caught === firstError, `expected first-observed higher-index rejection, got ${String(caught)}`);
}

export async function runIterationUnexpectedErrorSelfTest(root: string): Promise<void> {
  await runTemporalFirstRejectionSelfTest();
  await runDeclaredPairInvariantSelfTest();
  await runAutomaticAdoptionInvariantSelfTest();
  await runDeclaredAdmissionHoldSelfTest();
  await runAutomaticAdmissionHoldSelfTest();
  await runWakeSchedulerInvariantSelfTest();
  await runWatchHostInvariantSelfTest(path.join(root, 'watch-invariant'));
  await runPairInvariantFatalitySelfTests(path.join(root, 'fatality'));
}

function twoPairSchedulerSnapshot(): SessionSnapshot {
  const fixture = snapshotFixture();
  appendSnapshotPair({
    record: fixtureSnapshotRecord(fixture),
    tabId: 'tab-3',
    label: 'second',
    left: { paneId: 'pane-d', runtime: 'claude' },
    right: { paneId: 'pane-e', runtime: 'pi', status: 'done' }
  });
  return parseSnapshotEnvelope(JSON.stringify(fixture));
}

export async function runWakeSchedulerIndependenceSelfTest(): Promise<void> {
  const snapshot = twoPairSchedulerSnapshot();
  let releaseSlow: (() => void) | undefined;
  let slowCompleted = false;
  let fastCompleted = false;
  let fastSubmits = 0;
  const harness = createRunIterationHarness(undefined, (): boolean => fastCompleted);
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        if (pane.paneId === 'pane-d' || pane.paneId === 'pane-e') fastSubmits += 1;
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: startedDeliveryFixture(pending)
      })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        if (started.submission.pane.paneId === 'pane-b') {
          return new Promise((resolve) => {
            releaseSlow = (): void => {
              slowCompleted = true;
              resolve({ kind: 'ended', ended: observedEndFixture(started) });
            };
          });
        }
        if (started.submission.pane.paneId === 'pane-e') fastCompleted = true;
        return { kind: 'ended', ended: observedEndFixture(started) };
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const request: RepositoryReconciliationRequest & { readonly snapshot: SessionSnapshot } = {
    config: harness.config,
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects: harness.effects,
    operational: harness.operational,
    snapshot
  };
  const scheduler = createPairReconciliationScheduler();
  schedulePairReconciliations(request, scheduler);
  const firstFast = scheduler.registry.get('tab-3');
  assert(firstFast !== undefined, 'expected the fast pair loop to start on the first wake cycle');
  await firstFast;
  assert(
    fastSubmits === 2 && fastCompleted && !slowCompleted,
    'expected the fast pair to clear, dispatch, and finish its first cycle while the slow pair was still settling'
  );
  schedulePairReconciliations(request, scheduler);
  const secondFast = scheduler.registry.get('tab-3');
  assert(
    secondFast !== undefined,
    'expected a later wake cycle to restart the fast pair while the slow pair was still in flight'
  );
  await secondFast;
  assert(
    fastSubmits >= 2 && !slowCompleted,
    'expected the fast pair to advance a second cycle without waiting for the slow pair'
  );
  assert(scheduler.registry.has('tab-1'), 'expected the slow pair loop to stay in flight across wake cycles');
  for (let spins = 0; releaseSlow === undefined && spins < 1_000; spins += 1) await Promise.resolve();
  assert(releaseSlow !== undefined, 'expected the slow pair to reach its end observation');
  releaseSlow();
  const outcome = await drainPairReconciliations(scheduler);
  assert(
    slowCompleted && outcome === 'progress',
    `expected the drained wake pass to complete the slow pair, got ${outcome}`
  );
}
