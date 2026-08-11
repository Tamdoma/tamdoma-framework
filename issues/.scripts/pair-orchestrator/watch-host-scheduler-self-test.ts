#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector, OperationalState } from './connector-contract';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import { BENCH_RETRY_COOLDOWN_MS } from './driver-model';
import { watchHostSessionSnapshot } from './endpoint-self-test-fixtures';
import { benchOnError } from './failure-recovery';
import type { PairPane } from './pair-discovery';
import type { StartedDelivery } from './postcondition-policy';
import { retryableTransportError } from './prompt-surface-self-test';
import { normalizedPromptHead } from './prompt-templates';
import { statusFixture, templateConfig } from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';
import { createWatchHostSchedulerHarness, detachedOnAbort, watchWorkerFixtureOptions } from './watch-host-test-harness';
import { runWatchHostWithConnector } from './watch-supervisor';

const SCHEDULER_PANE_LABELS = new Map<string, string>([
  ['pane-fast-a', 'fast'],
  ['pane-fast-b', 'fast'],
  ['pane-slow-a', 'slow'],
  ['pane-slow-b', 'slow'],
  ['pane-new-a', 'new'],
  ['pane-new-b', 'new']
]);

interface SchedulerExecutionResult {
  outcome: Awaited<ReturnType<typeof runWatchHostWithConnector>>;
  events: string[];
  fastSecondWhileSlowPending: boolean;
  slowDetached: boolean;
}

export async function runWatchHostSchedulerSelfTest(root: string): Promise<void> {
  const pauseFilePath = path.join(root, 'pause.flag');
  const currentSnapshot = watchHostSessionSnapshot(root, [
    { tabId: 'tab-fast', label: 'fast', leftPaneId: 'pane-fast-a', rightPaneId: 'pane-fast-b' },
    { tabId: 'tab-slow', label: 'slow', leftPaneId: 'pane-slow-a', rightPaneId: 'pane-slow-b' }
  ]);
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath,
    lifecycleStates: {
      fast: [
        { phase: 'I-ready', status: statusFixture('implementation.execute') },
        { phase: 'C-ready', status: statusFixture('check.review', { a: 'merge-ready' }) }
      ],
      slow: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }],
      new: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }]
    },
    sleep: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const execution = await runSchedulerExecution(root, pauseFilePath, currentSnapshot, harness);
  assertSchedulerExecution(execution);
  await runLiveLoopRetryBudgetOwnershipSelfTest(path.join(root, 'retry-budget'));
}

async function runSchedulerExecution(
  root: string,
  pauseFilePath: string,
  currentSnapshot: SessionSnapshot,
  harness: ReturnType<typeof createWatchHostSchedulerHarness>
): Promise<SchedulerExecutionResult> {
  const submitCounts = new Map<string, number>();
  const events: string[] = [];
  let slowPending = false;
  let fastSecondWhileSlowPending = false;
  let quitRequested = false;
  let slowDetached = false;
  const maybeQuit = (): void => {
    if (quitRequested || !events.includes('submit:fast:2') || !events.includes('submit:new:1')) return;
    quitRequested = true;
    harness.controls().quit();
  };
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => currentSnapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        const head = normalizedPromptHead(text);
        if (head === '/clear' || head === '/new') return submittedPromptFixture(pane, text);
        const label = SCHEDULER_PANE_LABELS.get(pane.paneId);
        if (label === undefined) throw new Error(`Unexpected pane ${pane.paneId}`);
        const cycle = (submitCounts.get(label) ?? 0) + 1;
        submitCounts.set(label, cycle);
        events.push(`submit:${label}:${cycle}`);
        if (label === 'fast' && cycle === 2) fastSecondWhileSlowPending = slowPending;
        maybeQuit();
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: startedDeliveryFixture(pending)
      })),
    observeEnd: async (started: StartedDelivery, signal?: AbortSignal): Promise<EndObservation> => {
      const label = SCHEDULER_PANE_LABELS.get(started.submission.pane.paneId);
      const cycle = submitCounts.get(label ?? '');
      if (label === undefined || cycle === undefined)
        throw new Error(`Missing observeEnd fixture state for ${started.submission.pane.paneId}`);
      if (label === 'slow') {
        slowPending = true;
        const detached = await detachedOnAbort(started, signal);
        slowDetached = true;
        slowPending = false;
        return detached;
      }
      if (label === 'fast' && cycle === 1) {
        events.push('end:fast:1');
        harness.completions.set('fast', 1);
        currentSnapshot = watchHostSessionSnapshot(root, [
          { tabId: 'tab-fast', label: 'fast', leftPaneId: 'pane-fast-a', rightPaneId: 'pane-fast-b' },
          { tabId: 'tab-slow', label: 'slow', leftPaneId: 'pane-slow-a', rightPaneId: 'pane-slow-b' },
          { tabId: 'tab-new', label: 'new', leftPaneId: 'pane-new-a', rightPaneId: 'pane-new-b' }
        ]);
        return { kind: 'ended', ended: observedEndFixture(started) };
      }
      return detachedOnAbort(started, signal);
    },
    notify: (title: string): Promise<void> =>
      Promise.resolve().then(() => {
        harness.notifications.push(title);
      })
  });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, false),
    harness.effects,
    connector,
    harness.operational
  );
  return { outcome, events, fastSecondWhileSlowPending, slowDetached };
}

function assertSchedulerExecution(execution: SchedulerExecutionResult): void {
  const { outcome, events, fastSecondWhileSlowPending, slowDetached } = execution;
  assert(outcome === 'completed', `expected scheduler self-test to stop via quit, got ${outcome}`);
  assert(
    fastSecondWhileSlowPending,
    `expected a fast pair second cycle while slow was still settling, got ${events.join('|')}`
  );
  assert(events.includes('submit:new:1'), `expected newly discovered pair to start, got ${events.join('|')}`);
  assert(
    events.indexOf('end:fast:1') >= 0 && events.indexOf('submit:fast:2') > events.indexOf('end:fast:1'),
    `expected same-pair serialization, got ${events.join('|')}`
  );
  assert(slowDetached, 'expected quit to detach the slow in-flight pair loop');
}

interface RetryBudgetCoordination {
  currentTime: number;
  hostSleepRelease: (() => void) | undefined;
  retrySleepRelease: (() => void) | undefined;
  failInitialAttempt: (() => void) | undefined;
  attempts: number;
}

function createRetryBudgetSleep(
  state: RetryBudgetCoordination,
  operational: () => OperationalState,
  benchOuterError: () => Promise<'stop'>
): () => Promise<void> {
  return (): Promise<void> =>
    new Promise((resolve, reject) => {
      const record = operational().benched.get('tab-1');
      if (record === undefined) {
        state.hostSleepRelease = resolve;
        state.failInitialAttempt?.();
        return;
      }
      if (state.retrySleepRelease === undefined) {
        void benchOuterError().then(() => {
          const directBench = operational().benched.get('tab-1');
          assert(
            directBench?.kind === 'error' && directBench.retryable && directBench.retries === 0,
            'expected benchOnError to construct a direct unspent retryable error bench'
          );
          state.currentTime += BENCH_RETRY_COOLDOWN_MS;
          state.retrySleepRelease = resolve;
          state.hostSleepRelease?.();
        }, reject);
        return;
      }
      assert(
        record.kind === 'error' && record.retries === 0,
        'expected host discovery to leave the live pair loop error retry unspent'
      );
      state.retrySleepRelease();
    });
}

function createRetryBudgetConnector(request: {
  readonly snapshot: SessionSnapshot;
  readonly state: RetryBudgetCoordination;
  readonly harness: ReturnType<typeof createWatchHostSchedulerHarness>;
}): HerdrConnector {
  const { snapshot, state, harness } = request;
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> => {
      const head = normalizedPromptHead(text);
      if (head === '/clear' || head === '/new') return Promise.resolve(submittedPromptFixture(pane, text));
      state.attempts += 1;
      if (state.attempts === 1) {
        return new Promise((_resolve, reject) => {
          state.failInitialAttempt = (): void => {
            reject(retryableTransportError(pane.paneId, 1));
          };
          if (state.hostSleepRelease !== undefined) state.failInitialAttempt();
        });
      }
      // The loop spends the retry inside errorBenchHolds and the iteration's resume then consumes
      // the released record before redispatching. The head is pinned, so a second attempt can only
      // be reached through that spend — a host-side spend instead trips the sleep-branch assertion.
      assert(
        harness.operational.benched.get('tab-1') === undefined,
        'expected the spent error bench to be consumed by the authorized retry attempt'
      );
      harness.controls().quit();
      return Promise.resolve(submittedPromptFixture(pane, text));
    },
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({ kind: 'started', started: startedDeliveryFixture(pending) })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => ({ kind: 'ended', ended: observedEndFixture(started) })),
    notify: (title: string): Promise<void> =>
      Promise.resolve().then(() => {
        harness.notifications.push(title);
      })
  });
}

async function runLiveLoopRetryBudgetOwnershipSelfTest(root: string): Promise<void> {
  const snapshot = watchHostSessionSnapshot(root, [
    { tabId: 'tab-1', label: 'sample', leftPaneId: 'pane-a', rightPaneId: 'pane-b' }
  ]);
  const state: RetryBudgetCoordination = {
    currentTime: Date.parse('2026-07-28T12:00:00.000Z'),
    hostSleepRelease: undefined,
    retrySleepRelease: undefined,
    failInitialAttempt: undefined,
    attempts: 0
  };
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath: path.join(root, 'pause.flag'),
    lifecycleStates: { sample: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }] },
    sleep: createRetryBudgetSleep(
      state,
      (): OperationalState => harness.operational,
      () =>
        benchOnError(
          'tab-1',
          'sample',
          retryableTransportError('pane-a', 1),
          root,
          connector,
          harness.effects,
          harness.operational
        )
    )
  });
  const connector = createRetryBudgetConnector({ snapshot, state, harness });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, path.join(root, 'pause.flag'), false),
    { ...harness.effects, now: (): string => new Date(state.currentTime).toISOString() },
    connector,
    harness.operational
  );
  assert(outcome === 'completed', `expected retry ownership fixture to stop via quit, got ${outcome}`);
  assert(state.attempts === 2, `expected one initial failure and one authorized retry attempt, got ${state.attempts}`);
}

export async function runWatchHostRemovalRetirementSelfTest(root: string): Promise<void> {
  const pauseFilePath = path.join(root, 'pause.flag');
  let currentSnapshot = watchHostSessionSnapshot(root, [
    { tabId: 'tab-1', label: 'sample', leftPaneId: 'pane-a', rightPaneId: 'pane-b' }
  ]);
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath,
    lifecycleStates: { sample: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }] }
  });
  let submitCount = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => currentSnapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        const head = normalizedPromptHead(text);
        if (head !== '/clear' && head !== '/new') submitCount += 1;
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: startedDeliveryFixture(pending)
      })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        currentSnapshot = watchHostSessionSnapshot(root, []);
        return { kind: 'ended', ended: observedEndFixture(started) };
      }),
    notify: (title: string): Promise<void> =>
      Promise.resolve().then(() => {
        harness.notifications.push(title);
      })
  });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, true),
    harness.effects,
    connector,
    harness.operational
  );
  assert(
    outcome === 'completed' && submitCount === 1,
    `expected one-cycle removal retirement, got outcome=${outcome} submits=${submitCount}`
  );
  assert(
    !harness.notifications.some((title) => title.startsWith('Pair benched:')),
    `expected removed pair retirement without bench, got ${harness.notifications.join('|')}`
  );
}

export async function runWatchHostIdentityRetirementSelfTest(root: string): Promise<void> {
  const pauseFilePath = path.join(root, 'pause.flag');
  const initial = watchHostSessionSnapshot(root, [
    { tabId: 'tab-1', label: 'sample', leftPaneId: 'pane-a', rightPaneId: 'pane-b' }
  ]);
  // The rotation is on the claude (left) pane: a pi registry session change is not identity
  // evidence (pi session identity is transcript-owned) and no longer retires the pair.
  const changed = watchHostSessionSnapshot(root, [
    { tabId: 'tab-1', label: 'sample', leftPaneId: 'pane-a', rightPaneId: 'pane-b', leftSessionId: 'rebuilt-session' }
  ]);
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath,
    lifecycleStates: { sample: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }] }
  });
  let snapshotCalls = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => {
        snapshotCalls += 1;
        return snapshotCalls === 1 ? initial : changed;
      }),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        throw new Error('identity retirement should happen before dispatch');
      }),
    observeStart: (): Promise<StartObservation> =>
      Promise.resolve().then(() => {
        throw new Error('identity retirement should happen before observeStart');
      }),
    observeEnd: (): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        throw new Error('identity retirement should happen before observeEnd');
      }),
    notify: (title: string): Promise<void> =>
      Promise.resolve().then(() => {
        harness.notifications.push(title);
      })
  });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, true),
    harness.effects,
    connector,
    harness.operational
  );
  assert(
    outcome === 'completed' && snapshotCalls === 2,
    `expected pair-identity retirement after fresh capture, got outcome=${outcome} snapshots=${snapshotCalls}`
  );
  assert(
    !harness.notifications.some((title) => title.startsWith('Pair benched:')),
    `expected identity-changed retirement without bench, got ${harness.notifications.join('|')}`
  );
}

export async function runWatchHostPauseSelfTest(root: string): Promise<void> {
  const pauseFilePath = path.join(root, 'pause.flag');
  let pauseSeen = false;
  let pausedSleeps = 0;
  let releasePauseSeen: (() => void) | undefined;
  const pauseVisible = new Promise<void>((resolve) => {
    releasePauseSeen = resolve;
  });
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath,
    lifecycleStates: {
      sample: [
        { phase: 'I-ready', status: statusFixture('implementation.execute') },
        { phase: 'C-ready', status: statusFixture('check.review', { a: 'merge-ready' }) }
      ]
    },
    onPauseVisible: (): void => {
      if (pauseSeen) return;
      pauseSeen = true;
      releasePauseSeen?.();
    },
    sleep: (): Promise<void> =>
      Promise.resolve().then(() => {
        if (!pauseSeen || harness.completions.get('sample') !== 1) return;
        pausedSleeps += 1;
        if (pausedSleeps >= 3) harness.controls().quit();
      })
  });
  let submitCount = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() =>
        watchHostSessionSnapshot(root, [
          { tabId: 'tab-1', label: 'sample', leftPaneId: 'pane-a', rightPaneId: 'pane-b' }
        ])
      ),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        const head = normalizedPromptHead(text);
        if (head === '/clear' || head === '/new') return submittedPromptFixture(pane, text);
        submitCount += 1;
        if (submitCount === 1) harness.controls().pause();
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: startedDeliveryFixture(pending)
      })),
    observeEnd: async (started: StartedDelivery): Promise<EndObservation> => {
      await pauseVisible;
      harness.completions.set('sample', 1);
      return { kind: 'ended', ended: observedEndFixture(started) };
    },
    notify: (title: string): Promise<void> =>
      Promise.resolve().then(() => {
        harness.notifications.push(title);
      })
  });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, false),
    harness.effects,
    connector,
    harness.operational
  );
  assert(outcome === 'completed', `expected pause self-test to end via quit, got ${outcome}`);
  assert(submitCount === 1, `expected pause generation to prevent a second dispatch, got ${submitCount}`);
}

export async function runWatchHostDetachmentSelfTest(
  root: string,
  stopMode: 'quit' | 'config-disabled' | 'reload'
): Promise<void> {
  const pauseFilePath = path.join(root, `pause-${stopMode}.flag`);
  let submitted = false;
  let detached = false;
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath,
    lifecycleStates: { sample: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }] },
    readConfig: (): IssuesOrchestrator | undefined => {
      if (stopMode === 'config-disabled' && submitted) return { ...templateConfig(), enabled: false };
      return templateConfig();
    },
    readDriverText: (): string => (stopMode === 'reload' && submitted ? 'driver-b' : 'driver-a'),
    readLifecycleText: (): string => 'lifecycle-a',
    sleep: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  let submitCount = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() =>
        watchHostSessionSnapshot(root, [
          { tabId: 'tab-1', label: 'sample', leftPaneId: 'pane-a', rightPaneId: 'pane-b' }
        ])
      ),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        const head = normalizedPromptHead(text);
        if (head === '/clear' || head === '/new') return submittedPromptFixture(pane, text);
        submitCount += 1;
        submitted = true;
        if (stopMode === 'quit') queueMicrotask(() => harness.controls().quit());
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: startedDeliveryFixture(pending)
      })),
    observeEnd: async (started: StartedDelivery, signal?: AbortSignal): Promise<EndObservation> => {
      const detachedResult = await detachedOnAbort(started, signal);
      detached = true;
      return detachedResult;
    },
    notify: (title: string): Promise<void> =>
      Promise.resolve().then(() => {
        harness.notifications.push(title);
      })
  });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, false),
    harness.effects,
    connector,
    harness.operational
  );
  const expectedOutcome = stopMode === 'reload' ? 'reload' : 'completed';
  assert(outcome === expectedOutcome, `expected ${stopMode} to produce ${expectedOutcome}, got ${outcome}`);
  assert(
    submitCount === 1 && detached,
    `expected ${stopMode} to block new dispatch and detach the live loop, got submits=${submitCount} detached=${detached}`
  );
}
