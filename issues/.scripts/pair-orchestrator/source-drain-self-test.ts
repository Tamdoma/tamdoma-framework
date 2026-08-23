#!/usr/bin/env bun

import * as path from 'path';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { HerdrConnector, InFlightDescriptor } from './connector-contract';
import { submitAndObserveDelivery } from './delivery-attempt-core';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import { PROMPT_TIMEOUT_MS, SOURCE_DRAIN_BOUND_MS } from './driver-model';
import { watchHostSessionSnapshot } from './endpoint-self-test-fixtures';
import type { PairPane } from './pair-discovery';
import type { StartedDelivery } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { statusFixture } from './self-test-fixtures';
import {
  createManualTriggerSource,
  type SupervisionTrigger,
  type SupervisionTriggerSource
} from './supervision-trigger-source';
import { assert, createTestConnector } from './test-harness';
import { createWatchHostSchedulerHarness, detachedOnAbort, watchWorkerFixtureOptions } from './watch-host-test-harness';
import { dispatchCriticalWindowHolds, drainThenAbortOutsideDispatchCriticalWindow } from './watch-host-runtime';
import { runWatchHostWithConnector } from './watch-supervisor';

function inFlightFixture(phase: InFlightDescriptor['phase']): Map<string, InFlightDescriptor> {
  const descriptor: InFlightDescriptor = {
    key: `pane-fast-b|${phase}`,
    deliveryId: 'issue:fast|implementation-execute',
    tabId: 'tab-fast',
    label: 'fast',
    slot: 'b',
    paneId: 'pane-fast-b',
    sessionId: 'session-fast-b',
    actionId: 'implementation-execute',
    promptHead: 'implement-issue fast',
    submittedAt: '2026-08-12T00:00:00.000Z',
    phase,
    attempt: 1
  };
  return new Map([[descriptor.key, descriptor]]);
}

export async function runSourceDrainCriticalWindowSelfTest(): Promise<void> {
  assert(
    !dispatchCriticalWindowHolds({ inFlight: new Map() }),
    'expected an empty in-flight map to release the source-drain abort'
  );
  for (const phase of ['submitting', 'pending-start'] as const)
    assert(
      dispatchCriticalWindowHolds({ inFlight: inFlightFixture(phase) }),
      `expected phase ${phase} to hold the source-drain abort inside the submit-to-observed-start window`
    );
  for (const phase of ['started', 'settling'] as const)
    assert(
      !dispatchCriticalWindowHolds({ inFlight: inFlightFixture(phase) }),
      `expected phase ${phase} to release the source-drain abort for settlement-evidence recovery`
    );
  await assertBoundedLongWaitDrain();
  await assertCriticalWindowPreserved();
  await assertUnresolvedCriticalWindowFailsAndAborts();
  await assertStartedOutcomeFailureReleasesCriticalWindow();
  await assertHostSourceDrainBound();
  await assertHostSourceDrainTimeoutPreservesReload();
}

export async function runWatchHostNoEventSelfTest(root: string): Promise<void> {
  const pauseFilePath = path.join(root, 'pause.flag');
  const harness = createWatchHostSchedulerHarness({ root, pauseFilePath, lifecycleStates: {} });
  let releaseWait: ((trigger: SupervisionTrigger) => void) | undefined;
  const source: SupervisionTriggerSource = {
    close: (): void => undefined,
    next: (): Promise<SupervisionTrigger> =>
      new Promise((resolve) => {
        releaseWait = resolve;
      }),
    push: (trigger): void => releaseWait?.(trigger)
  };
  let evaluations = 0;
  let nowMs = Date.parse('2026-08-12T00:00:00.000Z');
  const connector = createTestConnector({
    notify: (): Promise<void> => Promise.resolve(),
    snapshot: () =>
      Promise.resolve().then(() => {
        evaluations += 1;
        return watchHostSessionSnapshot(root, []);
      })
  });
  const running = runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, false),
    {
      ...harness.effects,
      now: (): string => new Date(nowMs).toISOString(),
      openTriggerSource: (): SupervisionTriggerSource => source
    },
    connector,
    harness.operational
  );
  for (let attempt = 0; attempt < 20 && releaseWait === undefined; attempt += 1) await Promise.resolve();
  const beforeAdvance = evaluations;
  nowMs += 60_000;
  await Promise.resolve();
  await Promise.resolve();
  assert(
    evaluations === beforeAdvance,
    'expected runWatchCycle not to evaluate while fake time advances without an event'
  );
  harness.controls().quit();
  source.push({ kind: 'stop' });
  assert((await running) === 'completed', 'expected the no-event host fixture to stop through its control path');
}

async function assertBoundedLongWaitDrain(): Promise<void> {
  const controller = new AbortController();
  const waits: number[] = [];
  const operational = createOperationalState();
  operational.inFlight = inFlightFixture('settling');
  await drainThenAbortOutsideDispatchCriticalWindow(
    operational,
    {
      appendText: (): Promise<void> => Promise.resolve(),
      execRoot: 'D:/fixture',
      log: (): void => undefined,
      now: (): string => '2026-08-12T00:00:01.000Z',
      sleep: (milliseconds): Promise<void> =>
        Promise.resolve()
          .then(() => waits.push(milliseconds))
          .then(() => undefined),
      warn: (): void => undefined
    },
    controller
  );
  assert(controller.signal.aborted, 'expected a long settlement wait to abort at the source-drain bound');
  assert(waits.length === 0, `expected settlement work to abort immediately, got waits ${waits.join(',')}`);
}

async function assertCriticalWindowPreserved(): Promise<void> {
  const controller = new AbortController();
  const operational = createOperationalState({
    kind: 'available',
    run: { runId: 'source-drain', filePath: 'D:/fixture/source-drain.jsonl' },
    nextReferenceNumber: 1
  });
  operational.inFlight = inFlightFixture('pending-start');
  const waits: number[] = [];
  await drainThenAbortOutsideDispatchCriticalWindow(
    operational,
    {
      appendText: (): Promise<void> => Promise.resolve(),
      execRoot: 'D:/fixture',
      log: (): void => undefined,
      now: (): string => '2026-08-12T00:00:01.000Z',
      sleep: (milliseconds): Promise<void> =>
        Promise.resolve().then(() => {
          waits.push(milliseconds);
          if (waits.reduce((sum, wait) => sum + wait, 0) === SOURCE_DRAIN_BOUND_MS / 2)
            operational.inFlight = inFlightFixture('started');
        }),
      warn: (): void => undefined
    },
    controller
  );
  assert(controller.signal.aborted, 'expected a stranded critical window to abort at the declared maximum');
  assert(
    waits.reduce((sum, wait) => sum + wait, 0) === SOURCE_DRAIN_BOUND_MS / 2,
    `expected the drain to stop when the delivery start became durable, got ${waits.join(',')}`
  );
  assert(
    [...operational.inFlight.values()].every((descriptor) => descriptor.phase === 'started'),
    'expected source drain to preserve the delivery descriptor after its start became durable'
  );
}

async function assertUnresolvedCriticalWindowFailsAndAborts(): Promise<void> {
  const controller = new AbortController();
  const operational = createOperationalState({
    kind: 'available',
    run: { runId: 'source-drain-failure', filePath: 'D:/fixture/source-drain-failure.jsonl' },
    nextReferenceNumber: 1
  });
  operational.inFlight = inFlightFixture('pending-start');
  let failure = '';
  try {
    await drainThenAbortOutsideDispatchCriticalWindow(
      operational,
      {
        appendText: (): Promise<void> => Promise.resolve(),
        execRoot: 'D:/fixture',
        log: (): void => undefined,
        now: (): string => '2026-08-12T00:00:01.000Z',
        sleep: (): Promise<void> => Promise.resolve(),
        warn: (): void => undefined
      },
      controller
    );
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error);
  }
  assert(failure.includes(String(SOURCE_DRAIN_BOUND_MS)), `expected contextual drain failure, got ${failure}`);
  assert(controller.signal.aborted, 'expected an unresolved dispatch-critical window to abort at the declared bound');
  assert(operational.inFlight.size === 1, 'expected drain failure not to discard the unresolved descriptor');
}

async function assertStartedOutcomeFailureReleasesCriticalWindow(): Promise<void> {
  const pane: PairPane = {
    slot: 'b',
    runtime: 'pi',
    paneId: 'pane-fast-b',
    sessionId: 'session-fast-b',
    status: 'idle',
    tabId: 'tab-fast',
    workspaceId: 'workspace-1',
    cwd: 'D:/fixture',
    rect: { x: 0, y: 0, width: 80, height: 24 }
  };
  const state: { phase: InFlightDescriptor['phase'] } = { phase: 'submitting' };
  let failure = '';
  try {
    await submitAndObserveDelivery({
      connector: createTestConnector({
        submitPrompt: (_pane, text): Promise<DeliveredPendingStart> =>
          Promise.resolve(submittedPromptFixture(pane, text)),
        observeStart: (pending): Promise<StartObservation> =>
          Promise.resolve({ kind: 'started', started: startedDeliveryFixture(pending) }),
        observeEnd: (started): Promise<EndObservation> =>
          Promise.resolve({ kind: 'ended', ended: observedEndFixture(started) })
      }),
      narration: { pair: 'fast', slot: 'b', target: 'pane-fast-b', action: 'implementation-execute' },
      onPhase: (next): void => {
        state.phase = next;
      },
      onStarted: (): Promise<void> => Promise.reject(new Error('disk full')),
      pane,
      prompt: '/implement-issue fast'
    });
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error);
  }
  assert(failure === 'disk full', `expected the start-outcome persistence failure to propagate, got ${failure}`);
  assert(state.phase === 'started', `expected observed start to release the critical window, got ${state.phase}`);
  assert(
    !dispatchCriticalWindowHolds({ inFlight: inFlightFixture(state.phase) }),
    'expected started delivery to be abort-safe'
  );
}

async function assertHostSourceDrainBound(): Promise<void> {
  const root = 'D:/fixture/source-drain-host';
  const pauseFilePath = path.join(root, 'pause.flag');
  const source = createManualTriggerSource();
  let sourceAdvanced = false;
  let elapsedMs = 0;
  let releaseStart: ((observation: StartObservation) => void) | undefined;
  let startedPending: DeliveredPendingStart | undefined;
  let detached = false;
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath,
    lifecycleStates: { fast: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }] },
    readDriverText: (): string => (sourceAdvanced ? 'driver-b' : 'driver-a'),
    sleep: (milliseconds?: number): Promise<void> =>
      Promise.resolve().then(() => {
        elapsedMs += milliseconds ?? 0;
        if (elapsedMs >= SOURCE_DRAIN_BOUND_MS / 2 && startedPending !== undefined)
          releaseStart?.({ kind: 'started', started: startedDeliveryFixture(startedPending) });
      })
  });
  const snapshot = watchHostSessionSnapshot(root, [
    { tabId: 'tab-fast', label: 'fast', leftPaneId: 'pane-fast-a', rightPaneId: 'pane-fast-b' }
  ]);
  const connector: HerdrConnector = createTestConnector({
    snapshot: () => Promise.resolve(snapshot),
    waitForSettled: () => Promise.resolve('idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => submittedPromptFixture(pane, text)),
    observeStart: (pending): Promise<StartObservation> => {
      startedPending = pending;
      return new Promise((resolve) => {
        releaseStart = resolve;
      });
    },
    observeEnd: async (started: StartedDelivery, signal?: AbortSignal): Promise<EndObservation> => {
      const result = await detachedOnAbort(started, signal);
      detached = true;
      return result;
    },
    notify: () => Promise.resolve()
  });
  const running = runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, false),
    { ...harness.effects, openTriggerSource: (): SupervisionTriggerSource => source },
    connector,
    harness.operational
  );
  for (let attempt = 0; attempt < 100 && startedPending === undefined; attempt += 1) await Bun.sleep(1);
  assert(startedPending !== undefined, 'expected the host fixture to park inside start observation');
  sourceAdvanced = true;
  source.push({ kind: 'source-change' });
  const outcome = await running;
  assert(outcome === 'reload', `expected bounded source drain to preserve reload outcome, got ${outcome}`);
  assert(detached, 'expected the bounded source drain to abort the long settlement wait');
  assert(
    elapsedMs === SOURCE_DRAIN_BOUND_MS / 2 && elapsedMs < PROMPT_TIMEOUT_MS,
    `expected host exit before the prompt timeout within ${SOURCE_DRAIN_BOUND_MS} ms, got ${elapsedMs}`
  );
}

async function assertHostSourceDrainTimeoutPreservesReload(): Promise<void> {
  const root = 'D:/fixture/source-drain-timeout-host';
  const pauseFilePath = path.join(root, 'pause.flag');
  const source = createManualTriggerSource();
  let sourceAdvanced = false;
  let elapsedMs = 0;
  let startedPending: DeliveredPendingStart | undefined;
  let startAborted = false;
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath,
    lifecycleStates: { fast: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }] },
    readDriverText: (): string => (sourceAdvanced ? 'driver-b' : 'driver-a'),
    sleep: (milliseconds?: number): Promise<void> =>
      Promise.resolve().then(() => {
        elapsedMs += milliseconds ?? 0;
      })
  });
  const connector = createTestConnector({
    snapshot: () =>
      Promise.resolve(
        watchHostSessionSnapshot(root, [
          { tabId: 'tab-fast', label: 'fast', leftPaneId: 'pane-fast-a', rightPaneId: 'pane-fast-b' }
        ])
      ),
    waitForSettled: () => Promise.resolve('idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve(submittedPromptFixture(pane, text)),
    observeStart: (pending, signal): Promise<StartObservation> => {
      startedPending = pending;
      if (signal === undefined) throw new Error('expected source-drain host to supply an abort signal');
      return new Promise((resolve) => {
        signal.addEventListener(
          'abort',
          () => {
            startAborted = true;
            resolve({ kind: 'detached', pending });
          },
          { once: true }
        );
      });
    },
    notify: () => Promise.resolve()
  });
  const running = runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, false),
    { ...harness.effects, openTriggerSource: (): SupervisionTriggerSource => source },
    connector,
    harness.operational
  );
  for (let attempt = 0; attempt < 100 && startedPending === undefined; attempt += 1) await Bun.sleep(1);
  assert(startedPending !== undefined, 'expected the timeout fixture to park inside start observation');
  sourceAdvanced = true;
  source.push({ kind: 'source-change' });
  const outcome = await running;
  assert(outcome === 'reload', `expected source-drain timeout to preserve reload outcome, got ${outcome}`);
  assert(startAborted, 'expected source-drain timeout to abort the unresolved start observation');
  assert(elapsedMs === SOURCE_DRAIN_BOUND_MS, `expected timeout at ${SOURCE_DRAIN_BOUND_MS} ms, got ${elapsedMs}`);
  assert(
    harness.logs.includes(
      JSON.stringify({
        kind: 'source-drain-timeout',
        timeoutMs: SOURCE_DRAIN_BOUND_MS,
        unresolvedDeliveries: 1
      })
    ),
    `expected structured source-drain-timeout warning, got ${JSON.stringify(harness.logs)}`
  );
}
