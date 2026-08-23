#!/usr/bin/env bun
/* eslint-disable max-lines -- this aggregate self-test owns the scheduler packet coverage. */

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus, CommandRequest, SessionSnapshot } from './command-boundaries';
import { OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import type { CommandResult } from './diagnostics-rendering';
import {
  BENCH_RETRY_COOLDOWN_MS,
  RETRY_BACKOFF_MS,
  SUPERVISION_DEADMAN_MS,
  TRANSPORT_REPROBE_LIMIT
} from './driver-model';
import { watchHostSessionSnapshot } from './endpoint-self-test-fixtures';
import { benchOnError, errorBenchHolds } from './failure-recovery';
import type { PairPane } from './pair-discovery';
import type { BenchRecord, StartedDelivery } from './postcondition-policy';
import { retryableTransportError } from './prompt-surface-self-test';
import { normalizedPromptHead } from './prompt-templates';
import { createOperationalState } from './reconciliation-scheduler';
import { statusFixture, templateConfig } from './self-test-fixtures';
import { runSourceDrainCriticalWindowSelfTest, runWatchHostNoEventSelfTest } from './source-drain-self-test';
import type { SupervisionTriggerSource } from './supervision-trigger-source';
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

function isSupervisionReconcileRequest(request: CommandRequest): boolean {
  const expectedArgs = [
    path.join(request.cwd, 'issues', '.scripts', 'issue-master-liveness.ts'),
    'reconcile-lanes',
    '--continuous'
  ];
  return (
    request.command === process.execPath &&
    request.args.length === expectedArgs.length &&
    request.args.every((argument, index) => argument === expectedArgs[index])
  );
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
  await runPairCountErrorBenchSelfTest(root, harness);
  await runNonReprobeErrorBenchSelfTest(root, harness);
  await runSupervisionProbeInvocationSelfTest(path.join(root, 'supervision-probe'));
  await runSupervisionProbeDeadlineSelfTest(path.join(root, 'supervision-deadline'));
  await runErrorBenchRetryDeadlineSelfTest(path.join(root, 'retry-deadline'));
  const emptyRetryRoot = path.join(root, 'empty-retry');
  await runUndiscoverableErrorBenchRetrySelfTest(
    emptyRetryRoot,
    'empty snapshot',
    watchHostSessionSnapshot(emptyRetryRoot, [])
  );
  const agentlessRetryRoot = path.join(root, 'agentless-retry');
  await runUndiscoverableErrorBenchRetrySelfTest(agentlessRetryRoot, 'agent-less snapshot', {
    ...watchHostSessionSnapshot(agentlessRetryRoot, [
      { tabId: 'undiscovered', label: 'undiscovered', leftPaneId: 'agentless-a', rightPaneId: 'agentless-b' }
    ]),
    agents: []
  });
  await runReleasedPairCountBenchDeadlineSelfTest(path.join(root, 'released-pair-count'));
  await runWatchHostNoEventSelfTest(path.join(root, 'no-event'));
  await runLiveLoopRetryBudgetOwnershipSelfTest(path.join(root, 'retry-budget'));
  await runSourceDrainCriticalWindowSelfTest();
}

interface SupervisionProbeInvocationCase {
  root: string;
  label: string;
  paused: boolean;
}

async function runSupervisionProbeInvocationCase(request: SupervisionProbeInvocationCase): Promise<void> {
  const pauseFilePath = path.join(request.root, 'pause.flag');
  const harness = createWatchHostSchedulerHarness({
    root: request.root,
    pauseFilePath,
    lifecycleStates: {}
  });
  if (request.paused) await harness.effects.createTextExclusive(pauseFilePath, '');
  const probeRequests: CommandRequest[] = [];
  const effects: HostEffects = {
    ...harness.effects,
    execute: (command: CommandRequest): Promise<CommandResult> => {
      if (isSupervisionReconcileRequest(command)) probeRequests.push(command);
      return harness.effects.execute(command);
    }
  };
  const connector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve(watchHostSessionSnapshot(request.root, [])),
    notify: (): Promise<void> => Promise.resolve()
  });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(request.root, pauseFilePath, true),
    effects,
    connector,
    harness.operational
  );
  const expectedCalls = request.paused ? 0 : 1;
  assert(outcome === 'completed', `expected ${request.label} invocation fixture to complete, got ${outcome}`);
  assert(
    probeRequests.length === expectedCalls,
    `expected ${request.label} to invoke reconcile-lanes ${expectedCalls} time(s), got ${probeRequests.length}`
  );
}

async function runSupervisionProbeInvocationSelfTest(root: string): Promise<void> {
  await runSupervisionProbeInvocationCase({
    root: path.join(root, 'unpaused'),
    label: 'unpaused watch cycle',
    paused: false
  });
  await runSupervisionProbeInvocationCase({
    root: path.join(root, 'paused'),
    label: 'paused watch cycle',
    paused: true
  });
}

interface SupervisionProbeDeadlineCase {
  root: string;
  label: string;
  nowMs: number;
  probeResult: CommandResult;
  expectedDeadline: number;
  advanceDuringProbeMs?: number;
}

async function runSupervisionProbeDeadlineCase(request: SupervisionProbeDeadlineCase): Promise<void> {
  const pauseFilePath = path.join(request.root, 'pause.flag');
  const harness = createWatchHostSchedulerHarness({
    root: request.root,
    pauseFilePath,
    lifecycleStates: {}
  });
  let currentNowMs = request.nowMs;
  let observedDeadline: number | undefined;
  const source: SupervisionTriggerSource = {
    close: (): void => undefined,
    next: (deadline): Promise<{ kind: 'stop' }> => {
      observedDeadline = deadline?.atMs;
      harness.controls().quit();
      return Promise.resolve({ kind: 'stop' });
    },
    push: (): void => undefined
  };
  const probeRequests: CommandRequest[] = [];
  const effects: HostEffects = {
    ...harness.effects,
    openTriggerSource: (): SupervisionTriggerSource => source,
    now: (): string => new Date(currentNowMs).toISOString(),
    execute: (command: CommandRequest): Promise<CommandResult> => {
      if (isSupervisionReconcileRequest(command)) {
        probeRequests.push(command);
        currentNowMs += request.advanceDuringProbeMs ?? 0;
        return Promise.resolve(request.probeResult);
      }
      return harness.effects.execute(command);
    }
  };
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(request.root, pauseFilePath, false),
    effects,
    createTestConnector({
      snapshot: (): Promise<SessionSnapshot> => Promise.resolve(watchHostSessionSnapshot(request.root, [])),
      notify: (): Promise<void> => Promise.resolve()
    }),
    harness.operational
  );
  assert(outcome === 'completed', `expected ${request.label} deadline fixture to complete, got ${outcome}`);
  assert(probeRequests.length === 1, `expected ${request.label} to invoke reconcile-lanes once`);
  assert(
    observedDeadline === request.expectedDeadline,
    `expected ${request.label} deadline ${request.expectedDeadline}, got ${String(observedDeadline)}`
  );
}

async function runSupervisionProbeDeadlineSelfTest(root: string): Promise<void> {
  const nowMs = Date.parse('2026-07-28T12:00:00.000Z');
  await runSupervisionProbeDeadlineCase({
    root: path.join(root, 'earlier'),
    label: 'earlier lane deadline',
    nowMs,
    probeResult: {
      exitStatus: 0,
      stdout: `Supervision lanes: next-deadline-at ${new Date(nowMs + 60_000).toISOString()}\n`,
      stderr: ''
    },
    expectedDeadline: nowMs + 60_000
  });
  await runSupervisionProbeDeadlineCase({
    root: path.join(root, 'future-after-elapsed-sibling'),
    label: 'future lane deadline after elapsed sibling',
    nowMs,
    probeResult: {
      exitStatus: 0,
      stdout: `Supervision lanes: next-deadline-at ${new Date(nowMs + 90_000).toISOString()}\n`,
      stderr: ''
    },
    expectedDeadline: nowMs + 90_000
  });
  await runSupervisionProbeDeadlineCase({
    root: path.join(root, 'expires-during-probe'),
    label: 'lane deadline expiring during probe',
    nowMs,
    probeResult: {
      exitStatus: 0,
      stdout: `Supervision lanes: next-deadline-at ${new Date(nowMs + 60_000).toISOString()}\n`,
      stderr: ''
    },
    advanceDuringProbeMs: 120_000,
    expectedDeadline: nowMs + 120_000 + RETRY_BACKOFF_MS
  });
  const deadmanDeadline = nowMs + SUPERVISION_DEADMAN_MS;
  await runSupervisionProbeDeadlineCase({
    root: path.join(root, 'elapsed'),
    label: 'elapsed lane deadline',
    nowMs,
    probeResult: {
      exitStatus: 0,
      stdout: `Supervision lanes: next-deadline-at ${new Date(nowMs - 60_000).toISOString()}\n`,
      stderr: ''
    },
    expectedDeadline: deadmanDeadline
  });
  await runSupervisionProbeDeadlineCase({
    root: path.join(root, 'none'),
    label: 'none lane deadline',
    nowMs,
    probeResult: {
      exitStatus: 0,
      stdout: 'Supervision lanes: next-deadline-at none\n',
      stderr: ''
    },
    expectedDeadline: deadmanDeadline
  });
  await runSupervisionProbeDeadlineCase({
    root: path.join(root, 'nonzero'),
    label: 'non-zero lane probe',
    nowMs,
    probeResult: { exitStatus: 1, stdout: '', stderr: 'probe failed' },
    expectedDeadline: deadmanDeadline
  });
  await runSupervisionProbeDeadlineCase({
    root: path.join(root, 'unparseable'),
    label: 'unparseable lane deadline',
    nowMs,
    probeResult: {
      exitStatus: 0,
      stdout: 'Supervision lanes: next-deadline-at not-a-date\n',
      stderr: ''
    },
    expectedDeadline: deadmanDeadline
  });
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
  directBenchChecked: boolean;
  attempts: number;
}

// The trigger-based host invokes this once per trigger wait (and on any settle-path wait), so
// the script is sequential: pass through until the live loop's bench lands, verify the unspent
// retry once, then advance past the cooldown so the next cycle authorizes the retry.
function createRetryBudgetSleep(
  state: RetryBudgetCoordination,
  operational: () => OperationalState,
  benchOuterError: () => Promise<'stop'>
): () => Promise<void> {
  return async (): Promise<void> => {
    const record = operational().benched.get('tab-1');
    if (record === undefined || state.directBenchChecked) return;
    state.directBenchChecked = true;
    assert(
      record.retryable && record.retries === 0,
      'expected host discovery to leave the live pair loop retry unspent'
    );
    await benchOuterError();
    const directBench = operational().benched.get('tab-1');
    assert(
      directBench?.kind === 'error' && directBench.retryable && directBench.retries === 0,
      'expected benchOnError to construct a direct unspent retryable error bench'
    );
    state.currentTime += BENCH_RETRY_COOLDOWN_MS;
  };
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
      if (state.attempts === 1) return Promise.reject(retryableTransportError(pane.paneId, 1));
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
    directBenchChecked: false,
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

async function runPairCountErrorBenchSelfTest(
  root: string,
  harness: ReturnType<typeof createWatchHostSchedulerHarness>
): Promise<void> {
  let nowMs = 0;
  const effects = { ...harness.effects, now: (): string => new Date(nowMs).toISOString() };
  const operational = createOperationalState();
  const connector = createTestConnector({ notify: (): Promise<void> => Promise.resolve() });
  const bench = (agentCount: number): Promise<'stop'> =>
    benchOnError(
      'tab-pair-count',
      'pair-count',
      new OrchestratorRefusalError(
        'pair-count',
        `Expected exactly two agents in tab tab-pair-count, got ${agentCount}`
      ),
      root,
      connector,
      effects,
      operational
    );

  await bench(1);
  assert(
    operational.benched.get('tab-pair-count')?.retryable === true &&
      operational.benched.get('tab-pair-count')?.reprobe === true,
    'expected a pair-count bench to be retryable and re-probing'
  );
  nowMs = BENCH_RETRY_COOLDOWN_MS - 1;
  assert(
    await errorBenchHolds('tab-pair-count', root, effects, operational),
    'expected a pair-count bench to hold before cooldown'
  );
  for (let retry = 1; retry <= TRANSPORT_REPROBE_LIMIT; retry += 1) {
    nowMs = retry * BENCH_RETRY_COOLDOWN_MS;
    assert(
      !(await errorBenchHolds('tab-pair-count', root, effects, operational)) &&
        operational.benched.get('tab-pair-count')?.retries === retry,
      `expected pair-count re-probe ${retry}/${TRANSPORT_REPROBE_LIMIT} to release once per cooldown`
    );
    await bench(retry % 2);
    assert(
      await errorBenchHolds('tab-pair-count', root, effects, operational),
      'expected a re-benched alternating pair-count refusal to hold'
    );
    assert(
      operational.benched.get('tab-pair-count')?.retries === retry,
      'expected alternating pair-count messages to preserve the retry budget'
    );
  }
  assert(
    operational.benched.get('tab-pair-count')?.retryTerminal === 'retry-exhausted',
    'expected the sixth pair-count evaluation to hold with retry exhaustion recorded'
  );
}

async function runNonReprobeErrorBenchSelfTest(
  root: string,
  harness: ReturnType<typeof createWatchHostSchedulerHarness>
): Promise<void> {
  let nowMs = 0;
  const effects = { ...harness.effects, now: (): string => new Date(nowMs).toISOString() };
  const operational = createOperationalState();
  const connector = createTestConnector({ notify: (): Promise<void> => Promise.resolve() });
  const refusal = new OrchestratorRefusalError(
    'pair-evidence-absent',
    'Expected exactly one registry-visible claude pane for declared slot a, got 0'
  );
  await benchOnError('tab-evidence', 'pair-evidence', refusal, root, connector, effects, operational);
  assert(
    operational.benched.get('tab-evidence')?.retryable === true &&
      operational.benched.get('tab-evidence')?.reprobe === undefined,
    'expected pair-evidence-absent to keep the non-reprobe retry budget'
  );
  nowMs = BENCH_RETRY_COOLDOWN_MS - 1;
  assert(
    await errorBenchHolds('tab-evidence', root, effects, operational),
    'expected a non-reprobe retryable error bench to hold before cooldown'
  );
  nowMs = BENCH_RETRY_COOLDOWN_MS;
  assert(
    !(await errorBenchHolds('tab-evidence', root, effects, operational)) &&
      operational.benched.get('tab-evidence')?.retries === 1,
    'expected a non-reprobe retryable error bench to release once'
  );
  assert(
    (await errorBenchHolds('tab-evidence', root, effects, operational)) &&
      operational.benched.get('tab-evidence')?.retries === 1 &&
      operational.benched.get('tab-evidence')?.retryTerminal === undefined,
    'expected a non-reprobe retryable error bench to hold after its single retry'
  );
}

function singleAgentWatchHostSnapshot(root: string, tabId: string): SessionSnapshot {
  const snapshot = watchHostSessionSnapshot(root, [
    { tabId, label: tabId, leftPaneId: `${tabId}-a`, rightPaneId: `${tabId}-b` }
  ]);
  return { ...snapshot, agents: snapshot.agents.slice(0, 1) };
}

interface ErrorBenchRetryDeadlineCase {
  root: string;
  label: string;
  nowMs: number;
  benched: ReadonlyMap<string, BenchRecord>;
  snapshot: SessionSnapshot;
  expectedDeadline: number;
  paused?: boolean;
}

async function runErrorBenchRetryDeadlineCase(request: ErrorBenchRetryDeadlineCase): Promise<void> {
  const pauseFilePath = path.join(request.root, 'pause.flag');
  const harness = createWatchHostSchedulerHarness({ root: request.root, pauseFilePath, lifecycleStates: {} });
  harness.operational.benched = new Map(request.benched);
  let observedDeadline: number | undefined;
  const source: SupervisionTriggerSource = {
    close: (): void => undefined,
    next: (deadline): Promise<{ kind: 'stop' }> => {
      observedDeadline = deadline?.atMs;
      harness.controls().quit();
      return Promise.resolve({ kind: 'stop' });
    },
    push: (): void => undefined
  };
  const effects = {
    ...harness.effects,
    now: (): string => new Date(request.nowMs).toISOString(),
    openTriggerSource: (): SupervisionTriggerSource => source,
    ...(request.paused
      ? {
          fileExists: async (filePath: string): Promise<boolean> =>
            filePath === pauseFilePath || (await harness.effects.fileExists(filePath))
        }
      : {})
  };
  const connector = createTestConnector({
    notify: (): Promise<void> => Promise.resolve(),
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve(request.snapshot)
  });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(request.root, pauseFilePath, false),
    effects,
    connector,
    harness.operational
  );
  assert(outcome === 'completed', `expected ${request.label} deadline fixture to complete, got ${outcome}`);
  assert(
    observedDeadline === request.expectedDeadline,
    `expected ${request.label} deadline ${request.expectedDeadline}, got ${String(observedDeadline)}`
  );
}

async function runErrorBenchRetryDeadlineSelfTest(root: string): Promise<void> {
  const nowMs = Date.parse('2026-08-12T00:00:00.000Z');
  const unspentBenchedAt = nowMs - 60_000;
  const baseRecord: BenchRecord = {
    key: 'error|transport',
    recordReason: 'command-transport',
    resume: { kind: 'pair-context', value: 'error|transport' },
    kind: 'error',
    headAtBench: 'a'.repeat(40),
    retryable: true,
    benchedAt: unspentBenchedAt,
    retries: 0
  };
  await runErrorBenchRetryDeadlineCase({
    root,
    label: 'unspent retryable error bench',
    nowMs,
    benched: new Map([['unspent', baseRecord]]),
    snapshot: singleAgentWatchHostSnapshot(root, 'unspent'),
    expectedDeadline: unspentBenchedAt + BENCH_RETRY_COOLDOWN_MS
  });
  await runErrorBenchRetryDeadlineCase({
    root: path.join(root, 'none'),
    label: 'no error benches',
    nowMs,
    benched: new Map(),
    snapshot: watchHostSessionSnapshot(root, []),
    expectedDeadline: nowMs + SUPERVISION_DEADMAN_MS
  });
  await runErrorBenchRetryDeadlineCase({
    root: path.join(root, 'empty-snapshot'),
    label: 'error bench retained through an empty snapshot',
    nowMs,
    benched: new Map([['absent', baseRecord]]),
    snapshot: watchHostSessionSnapshot(root, []),
    expectedDeadline: unspentBenchedAt + BENCH_RETRY_COOLDOWN_MS
  });
  await runErrorBenchRetryDeadlineCase({
    root: path.join(root, 'spent-or-terminal'),
    label: 'spent or terminalized error benches',
    nowMs,
    benched: new Map([
      ['spent', { ...baseRecord, retries: 1 }],
      ['terminalized', { ...baseRecord, retryTerminal: 'retry-exhausted' }]
    ]),
    snapshot: watchHostSessionSnapshot(root, []),
    expectedDeadline: nowMs + SUPERVISION_DEADMAN_MS
  });
  await runErrorBenchRetryDeadlineCase({
    root: path.join(root, 'disappeared'),
    label: 'disappeared error bench',
    nowMs,
    benched: new Map([['disappeared', baseRecord]]),
    snapshot: {
      ...watchHostSessionSnapshot(root, [
        { tabId: 'gone', label: 'gone', leftPaneId: 'gone-a', rightPaneId: 'gone-b' }
      ]),
      agents: []
    },
    expectedDeadline: nowMs + SUPERVISION_DEADMAN_MS
  });
  await runErrorBenchRetryDeadlineCase({
    root: path.join(root, 'paused'),
    label: 'paused retryable error bench',
    nowMs,
    benched: new Map([['paused', baseRecord]]),
    snapshot: singleAgentWatchHostSnapshot(root, 'paused'),
    expectedDeadline: nowMs + SUPERVISION_DEADMAN_MS,
    paused: true
  });
}

async function runUndiscoverableErrorBenchRetrySelfTest(
  root: string,
  label: string,
  snapshot: SessionSnapshot
): Promise<void> {
  const startMs = Date.parse('2026-08-12T00:00:00.000Z');
  let nowMs = startMs;
  const pauseFilePath = path.join(root, 'pause.flag');
  const harness = createWatchHostSchedulerHarness({ root, pauseFilePath, lifecycleStates: {} });
  harness.operational.benched.set('undiscovered', {
    key: 'error|pair-count',
    recordReason: 'pair-count',
    resume: { kind: 'pair-context', value: 'error|pair-count' },
    kind: 'error',
    headAtBench: 'a'.repeat(40),
    retryable: true,
    reprobe: true,
    benchedAt: startMs - BENCH_RETRY_COOLDOWN_MS,
    retries: 0
  });
  const deadlines: number[] = [];
  const source: SupervisionTriggerSource = {
    close: (): void => undefined,
    next: (deadline): Promise<{ kind: 'pane-status' } | { kind: 'stop' }> => {
      deadlines.push(deadline?.atMs ?? Number.NaN);
      if (deadlines.length === TRANSPORT_REPROBE_LIMIT + 1) {
        harness.controls().quit();
        return Promise.resolve({ kind: 'stop' });
      }
      nowMs = deadline?.atMs ?? nowMs;
      return Promise.resolve({ kind: 'pane-status' });
    },
    push: (): void => undefined
  };
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, false),
    {
      ...harness.effects,
      now: (): string => new Date(nowMs).toISOString(),
      openTriggerSource: (): SupervisionTriggerSource => source
    },
    createTestConnector({
      notify: (): Promise<void> => Promise.resolve(),
      snapshot: (): Promise<SessionSnapshot> => Promise.resolve(snapshot)
    }),
    harness.operational
  );
  const cooldownDeadlines = deadlines.slice(0, TRANSPORT_REPROBE_LIMIT - 1);
  const firstDeadman = startMs + (TRANSPORT_REPROBE_LIMIT - 1) * BENCH_RETRY_COOLDOWN_MS + SUPERVISION_DEADMAN_MS;
  assert(outcome === 'completed', `expected ${label} retry fixture to complete, got ${outcome}`);
  assert(
    cooldownDeadlines.every((deadline, index) => deadline === startMs + (index + 1) * BENCH_RETRY_COOLDOWN_MS) &&
      deadlines[TRANSPORT_REPROBE_LIMIT - 1] === firstDeadman &&
      deadlines[TRANSPORT_REPROBE_LIMIT] === firstDeadman + SUPERVISION_DEADMAN_MS,
    `expected ${label} retries to advance from cooldowns to deadman waits, got ${deadlines.join('|')}`
  );
  const record = harness.operational.benched.get('undiscovered');
  assert(
    record?.retries === TRANSPORT_REPROBE_LIMIT && record.retryTerminal === 'retry-exhausted',
    `expected ${label} retry budget to terminalize after ${TRANSPORT_REPROBE_LIMIT} probes`
  );
}

async function runReleasedPairCountBenchDeadlineSelfTest(root: string): Promise<void> {
  const pauseFilePath = path.join(root, 'pause.flag');
  const nowMs = Date.parse('2026-08-12T00:00:00.000Z');
  const snapshot = watchHostSessionSnapshot(root, [
    { tabId: 'tab-1', label: 'sample', leftPaneId: 'pane-a', rightPaneId: 'pane-b' }
  ]);
  const harness = createWatchHostSchedulerHarness({
    root,
    pauseFilePath,
    lifecycleStates: { sample: [{ phase: 'I-ready', status: statusFixture('implementation.execute') }] }
  });
  harness.operational.benched.set('tab-1', {
    key: 'error|pair-count',
    recordReason: 'pair-count',
    resume: { kind: 'pair-context', value: 'error|pair-count' },
    kind: 'error',
    headAtBench: 'a'.repeat(40),
    retryable: true,
    reprobe: true,
    benchedAt: nowMs - BENCH_RETRY_COOLDOWN_MS,
    retries: 0
  });
  const deadlines: number[] = [];
  const source: SupervisionTriggerSource = {
    close: (): void => undefined,
    next: (deadline): Promise<{ kind: 'pane-status' } | { kind: 'stop' }> => {
      deadlines.push(deadline?.atMs ?? Number.NaN);
      if (deadlines.length === 1) return Promise.resolve({ kind: 'pane-status' });
      harness.controls().quit();
      return Promise.resolve({ kind: 'stop' });
    },
    push: (): void => undefined
  };
  const connector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve(snapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve('idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve(submittedPromptFixture(pane, text)),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve({ kind: 'started', started: startedDeliveryFixture(pending) }),
    observeEnd: (started: StartedDelivery, signal?: AbortSignal): Promise<EndObservation> =>
      detachedOnAbort(started, signal),
    notify: (): Promise<void> => Promise.resolve()
  });
  const outcome = await runWatchHostWithConnector(
    watchWorkerFixtureOptions(root, pauseFilePath, false),
    {
      ...harness.effects,
      now: (): string => new Date(nowMs).toISOString(),
      openTriggerSource: (): SupervisionTriggerSource => source
    },
    connector,
    harness.operational
  );
  assert(outcome === 'completed', `expected released pair-count deadline fixture to complete, got ${outcome}`);
  assert(
    deadlines.length === 2 && deadlines.every((deadline) => deadline === nowMs + SUPERVISION_DEADMAN_MS),
    `expected a released pair-count bench with a live loop to restore deadman deadlines, got ${deadlines.join('|')}`
  );
  assert(harness.operational.benched.get('tab-1') === undefined, 'expected the resolved error bench to be cleared');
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
