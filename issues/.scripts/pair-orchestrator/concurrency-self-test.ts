#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import { asArray, required } from './command-boundaries';
import type { HerdrConnector, HostEffects } from './connector-contract';
import { appendSnapshotPair } from './delivery-repair-self-test';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import { dispatchActions } from './dispatch';
import type { DiagnosticsRun } from './driver-model';
import { pairSnapshotFixture, watchHostSessionSnapshot } from './endpoint-self-test-fixtures';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import { createSharedSnapshotReader } from './pair-binding';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { parseSnapshotEnvelope } from './pair-discovery';
import type { StartedDelivery } from './postcondition-policy';
import { benchResumeFingerprintFromAdopted } from './postcondition-policy';
import { retryableTransportError } from './prompt-surface-self-test';
import { validateTemplates } from './prompt-templates';
import {
  createOperationalState,
  createPairReconciliationScheduler,
  drainPairReconciliations,
  schedulePairReconciliations
} from './reconciliation-scheduler';
import { standardAction } from './reducer-model';
import {
  baseArtifactSources,
  completeArtifactSources,
  fixtureSnapshotRecord,
  snapshotFixture,
  statusFixture,
  templateConfig
} from './self-test-fixtures';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, createTestConnector } from './test-harness';

export async function runSharedSnapshotReaderSelfTest(root: string): Promise<void> {
  let snapshotCalls = 0;
  let releaseFirst: (() => void) | undefined;
  const firstBarrier = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });
  const reader = createSharedSnapshotReader({
    snapshot: async (): Promise<SessionSnapshot> => {
      snapshotCalls += 1;
      if (snapshotCalls === 1) {
        await firstBarrier;
        return watchHostSessionSnapshot(root, [
          { tabId: 'tab-1', label: 'sample', leftPaneId: 'pane-a', rightPaneId: 'pane-b' }
        ]);
      }
      return watchHostSessionSnapshot(root, [
        { tabId: 'tab-2', label: 'fresh', leftPaneId: 'pane-c', rightPaneId: 'pane-d' }
      ]);
    }
  });
  const first = reader.read();
  const second = reader.read();
  assert(first === second, 'expected concurrent shared snapshot reads to coalesce to the same in-flight promise');
  releaseFirst?.();
  const initial = await first;
  assert(
    snapshotCalls === 1 && initial.tabs[0].tabId === 'tab-1',
    `expected one shared snapshot call, got ${snapshotCalls}`
  );
  const fresh = await reader.read();
  assert(
    Number(snapshotCalls) === 2 && fresh.tabs[0].tabId === 'tab-2',
    `expected the next shared snapshot read to be fresh, got calls=${snapshotCalls} tab=${fresh.tabs[0].tabId}`
  );
}

function concurrencySnapshotRaw(): string {
  const fixture = snapshotFixture();
  const record = fixtureSnapshotRecord(fixture);
  asArray(required(record, 'agents', 'snapshot'), 'agents').push(
    {
      agent: 'claude',
      agent_session: { value: 'single-session' },
      agent_status: 'idle',
      cwd: 'D:\\repo\\',
      pane_id: 'pane-c',
      tab_id: 'tab-2',
      workspace_id: 'workspace-1',
      revision: 500,
      state_change_seq: 600
    },
    {
      agent: 'claude',
      agent_session: { value: 'claude-session' },
      agent_status: 'idle',
      cwd: 'D:\\repo\\',
      pane_id: 'pane-d',
      tab_id: 'tab-3',
      workspace_id: 'workspace-1',
      revision: 501,
      state_change_seq: 601
    },
    {
      agent: 'pi',
      agent_session: { value: 'pi-session' },
      agent_status: 'done',
      cwd: 'D:\\repo\\',
      pane_id: 'pane-e',
      tab_id: 'tab-3',
      workspace_id: 'workspace-1',
      revision: 502,
      state_change_seq: 602
    }
  );
  asArray(required(record, 'tabs', 'snapshot'), 'tabs').push(
    { tab_id: 'tab-2', workspace_id: 'workspace-1', label: 'single' },
    { tab_id: 'tab-3', workspace_id: 'workspace-1', label: 'second' }
  );
  asArray(required(record, 'layouts', 'snapshot'), 'layouts').push(
    {
      tab_id: 'tab-2',
      workspace_id: 'workspace-1',
      panes: [{ pane_id: 'pane-c', rect: { x: 18, y: 1, width: 65, height: 38 } }]
    },
    {
      tab_id: 'tab-3',
      workspace_id: 'workspace-1',
      panes: [
        { pane_id: 'pane-d', rect: { x: 18, y: 1, width: 65, height: 38 } },
        { pane_id: 'pane-e', rect: { x: 83, y: 1, width: 64, height: 38 } }
      ]
    }
  );
  return JSON.stringify(fixture);
}

export async function runIterationConcurrencySelfTest(): Promise<void> {
  const snapshotRaw = concurrencySnapshotRaw();

  const promptReleases: Array<() => void> = [];
  let benchObserved = false;
  let overlapObserved = false;
  const maybeRelease = (): void => {
    if (benchObserved && promptReleases.length === 2) {
      overlapObserved = true;
      for (const release of promptReleases.splice(0)) release();
    }
  };
  const harness = createRunIterationHarness((message): void => {
    if (message.includes('bench single -')) {
      benchObserved = true;
      maybeRelease();
    }
  });
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => parseSnapshotEnvelope(snapshotRaw)),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      new Promise((resolve, reject) => {
        const failsafe = setTimeout(() => {
          reject(new Error('cross-pair starvation or in-flight collision: both pair dispatches never overlapped'));
        }, 3_000);
        promptReleases.push((): void => {
          clearTimeout(failsafe);
          resolve(submittedPromptFixture(pane, text));
        });
        maybeRelease();
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: startedDeliveryFixture(pending)
      })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => ({
        kind: 'ended',
        ended: observedEndFixture(started)
      })),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const scheduler = createPairReconciliationScheduler();
  schedulePairReconciliations(
    {
      config: harness.config,
      validation: validateTemplates(harness.config),
      options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      connector,
      effects: harness.effects,
      operational: harness.operational,
      snapshot: await connector.snapshot()
    },
    scheduler
  );
  await drainPairReconciliations(scheduler);
  assert(overlapObserved, 'expected the single-agent tab to bench while the first pair dispatch was still in flight');
  assert(harness.operational.benched.has('tab-2'), 'expected tab-2 to carry an error bench record');
}

// A parallel stage is dispatched to both slots at once, not one slot after the other: the pair's two
// prompts share a skill preamble, and sending them back-to-back is what keeps that prefix cached
// across the pair. Both submissions are held open until the second arrives, so a serialized dispatch
// deadlocks into the failsafe instead of passing.
export async function runParallelStageDispatchSelfTest(pair: DiscoveredPair): Promise<void> {
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const state: DeliveryFixtureState = {
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: baseArtifactSources()
  };
  const adopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const releases: Array<() => void> = [];
  const submittedPanes: string[] = [];
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => pairSnapshotFixture(pair)),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      new Promise((resolve, reject) => {
        submittedPanes.push(pane.paneId);
        const failsafe = setTimeout(
          () => reject(new Error('parallel stage serialized: both slots never overlapped')),
          3_000
        );
        releases.push((): void => {
          clearTimeout(failsafe);
          resolve(submittedPromptFixture(pane, text));
        });
        if (releases.length === 2) for (const release of releases.splice(0)) release();
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({ kind: 'started', started: startedDeliveryFixture(pending) })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        state.artifacts = completeArtifactSources();
        return { kind: 'ended', ended: observedEndFixture(started) };
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const result = await dispatchActions({
    adopted,
    actions: [
      standardAction('planning-position-a', 'a', 'planning_position'),
      standardAction('planning-position-b', 'b', 'planning_position')
    ],
    context: {
      config,
      execRoot: 'D:\\repo',
      connector,
      effects: deliveryFixtureEffects(state, config),
      operational: createOperationalState(),
      invariantState: { resume: benchResumeFingerprintFromAdopted(adopted) }
    }
  });
  assert(
    result === 'progress' && submittedPanes.length === 2,
    `expected both parallel-stage slots to dispatch, got result=${JSON.stringify(result)} submits=${submittedPanes.join('|')}`
  );
}

interface TransportIsolationState {
  appendAttempts: number;
  degradationEvents: string[];
  failingAttempts: number;
  releaseSibling: (() => void) | undefined;
  resolveSiblingSettling: (() => void) | undefined;
  resolveSiblingStarted: (() => void) | undefined;
  siblingCompleted: boolean;
  siblingSettling: Promise<void>;
  siblingStarted: Promise<void>;
  submitCalls: string[];
}

function createTransportIsolationConnector(snapshot: SessionSnapshot, state: TransportIsolationState): HerdrConnector {
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: async (pane: PairPane, text: string): Promise<DeliveredPendingStart> => {
      if (text === '/clear' || text === '/new') return submittedPromptFixture(pane, text);
      state.submitCalls.push(pane.paneId);
      if (pane.paneId === 'pane-e') {
        state.resolveSiblingStarted?.();
        return submittedPromptFixture(pane, text);
      }
      if (pane.paneId === 'pane-b') {
        state.failingAttempts += 1;
        await state.siblingStarted;
        await state.siblingSettling;
        state.releaseSibling?.();
        throw retryableTransportError(pane.paneId, state.failingAttempts);
      }
      throw new Error(`Unexpected pane ${pane.paneId}`);
    },
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({ kind: 'started', started: startedDeliveryFixture(pending) })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        if (started.submission.pane.paneId === 'pane-e') {
          return new Promise((resolve) => {
            state.releaseSibling = (): void => {
              state.siblingCompleted = true;
              resolve({ kind: 'ended', ended: observedEndFixture(started) });
            };
            state.resolveSiblingSettling?.();
          });
        }
        throw new Error(`Unexpected end observation pane ${started.submission.pane.paneId}`);
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
}

function assertTransportIsolationOutcome(
  outcome: string,
  state: TransportIsolationState,
  harness: ReturnType<typeof createRunIterationHarness>
): void {
  assert(outcome === 'progress', `expected sibling progress during transport bench, got ${outcome}`);
  assert(state.siblingCompleted, 'expected the sibling pair to complete in the same reconciliation round');
  assert(
    state.failingAttempts === 1,
    `expected prompt transport to bench without resubmission, got ${state.failingAttempts} attempts`
  );
  assert(
    state.submitCalls.join('|') === 'pane-e|pane-b' || state.submitCalls.join('|') === 'pane-b|pane-e',
    `unexpected transport prompt order ${state.submitCalls.join('|')}`
  );
  assert(harness.operational.benched.has('tab-1'), 'expected the failing pair to be benched');
  assert(!harness.operational.benched.has('tab-3'), 'expected the sibling pair not to be benched');
  assert(harness.operational.inFlight.size === 0, 'expected inFlight cleanup after handled transport failure');
  assert(
    state.appendAttempts === 1,
    `expected append degradation to latch without interrupting sibling dispatch, got ${state.appendAttempts} attempts`
  );
  assert(
    state.degradationEvents.filter((entry) => entry.includes('diagnostics append failed')).length === 1,
    `expected one dispatch degradation announcement, got ${state.degradationEvents.join('|')}`
  );
  assert(
    state.degradationEvents.some((entry) => entry.includes('diag=unavailable')),
    `expected later dispatch failure narration to retain visible unavailable diagnostics, got ${state.degradationEvents.join('|')}`
  );
}

export async function runIterationTransportIsolationSelfTest(): Promise<void> {
  const fixture = snapshotFixture();
  appendSnapshotPair({
    record: fixtureSnapshotRecord(fixture),
    tabId: 'tab-3',
    label: 'second',
    left: { paneId: 'pane-d', runtime: 'claude' },
    right: { paneId: 'pane-e', runtime: 'pi', status: 'done' }
  });
  const snapshot = parseSnapshotEnvelope(JSON.stringify(fixture));
  let resolveSiblingStarted: (() => void) | undefined;
  const siblingStarted = new Promise<void>((resolve) => {
    resolveSiblingStarted = resolve;
  });
  let resolveSiblingSettling: (() => void) | undefined;
  const siblingSettling = new Promise<void>((resolve) => {
    resolveSiblingSettling = resolve;
  });
  const state: TransportIsolationState = {
    appendAttempts: 0,
    degradationEvents: [],
    failingAttempts: 0,
    releaseSibling: undefined,
    resolveSiblingSettling,
    resolveSiblingStarted,
    siblingCompleted: false,
    siblingSettling,
    siblingStarted,
    submitCalls: []
  };
  const harness = createRunIterationHarness(undefined, (): boolean => state.siblingCompleted);
  const config: IssuesOrchestrator = { ...harness.config, context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const diagnosticsRun: DiagnosticsRun = {
    runId: '20260730T000000000Z',
    filePath: 'D:\\repo\\issues\\run\\pair-orchestrator\\transport.jsonl'
  };
  harness.operational.narration.diagnostics = { kind: 'available', run: diagnosticsRun, nextReferenceNumber: 1 };
  const effects: HostEffects = {
    ...harness.effects,
    // Only the diagnostics append is under test here; the token ledger append is separate
    // instrumentation and must not be counted as a diagnostics degradation attempt. A failed
    // decision-outcome append is required persistence and raises instead of latching, so this
    // advisory-latch fixture fails only the advisory records.
    appendText: (filePath, content): Promise<void> =>
      Promise.resolve().then(() => {
        if (filePath !== diagnosticsRun.filePath) return;
        if (content.includes('"decision-outcome"')) return;
        state.appendAttempts += 1;
        throw new Error('disk full');
      }),
    log: (message): void => {
      state.degradationEvents.push(message);
    },
    warn: (message): void => {
      state.degradationEvents.push(message);
    }
  };
  const connector = createTransportIsolationConnector(snapshot, state);
  const scheduler = createPairReconciliationScheduler();
  schedulePairReconciliations(
    {
      config,
      validation: validateTemplates(config),
      options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      connector,
      effects,
      operational: harness.operational,
      snapshot
    },
    scheduler
  );
  const outcome = await drainPairReconciliations(scheduler);
  assertTransportIsolationOutcome(outcome, state, harness);
  const finalFailure = retryableTransportError('pane-b', 1);
  assert(
    harness.operational.gateKeys.get('Pair benched: sample') ===
      `series:series:sample|transport|${finalFailure.message}`,
    'expected command-failure notification dedup identity to preserve the complete existing error message key'
  );
}
