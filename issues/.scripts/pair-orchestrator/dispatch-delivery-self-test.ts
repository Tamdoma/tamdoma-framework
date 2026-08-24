#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation, WatchControls } from './adoption-lock-policy';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector, InFlightDescriptor } from './connector-contract';
import { inFlightEndpoint, setInFlightDescriptor } from './delivery-context';
import { submittedPromptFixture } from './delivery-self-test-fixtures';
import type { ArtifactAction } from './diagnostics-boundaries';
import { DiagnosticsOperationError } from './diagnostics-boundaries';
import { dispatchAction, dispatchActions } from './dispatch';
import type { JsonObject, Slot, SuppressedDiagnosticsRecord } from './driver-model';
import {
  assertStaleEndpointReconciles,
  runClearEndpointOwnershipSelfTest,
  runConcurrentClearSettlementSelfTest,
  runLateCleanupPreservesSuccessorSelfTest
} from './endpoint-ownership-self-test';
import { runCommandTransportBenchRetryCase } from './command-transport-retry-fixtures';
import {
  inFlightDescriptorFixture,
  runClearDetachmentDescriptorCase,
  runMixedSiblingOutcomeCase,
  runProgressOnlyFastCompletionCase
} from './endpoint-self-test-fixtures';
import {
  runBenchOwnerStorePersistenceCase,
  runDispatchBlockedNotificationCase,
  runDispatchOutcomeReproduction
} from './dispatch-outcome-self-test';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import { inFlightKey, renderInFlightEndpoint } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import { logDetachedHandoffs } from './pair-binding';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { parseSnapshotEnvelope } from './pair-discovery';
import { benchResumeFingerprintFromAdopted } from './postcondition-policy';
import { sortedBlockedActionIds } from './pair-iteration-dispatch';
import type { WatchHostOutcome } from './reconciliation-contract';
import { createOperationalState } from './reconciliation-scheduler';
import type { DriveAction } from './reducer-model';
import {
  baseArtifactSources,
  completeArtifactSources,
  snapshotFixture,
  statusFixture,
  templateConfig
} from './self-test-fixtures';
import { assert, assertRefusalAsync, createTestConnector } from './test-harness';

interface ExpiryCaseState extends DeliveryFixtureState {
  caseKind: 'artifact' | 'phase' | 'gate' | 'unchanged';
  endCount: number;
  submitCount: number;
}

function expiryCaseConnector(state: ExpiryCaseState): HerdrConnector {
  return createTestConnector({
    snapshot: () => Promise.resolve(parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    waitForSettled: () => Promise.resolve('idle'),
    submitPrompt: (pane, text) =>
      Promise.resolve().then(() => {
        state.submitCount += 1;
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending) =>
      Promise.resolve().then(() => {
        if (state.submitCount === 1) {
          if (state.caseKind === 'artifact') state.artifacts = completeArtifactSources();
          if (state.caseKind === 'phase') state.phase = 'P-synth';
          if (state.caseKind === 'gate') state.status = statusFixture('planning.approve');
        }
        return { kind: 'expired', pending };
      }),
    observeEnd: (started) =>
      Promise.resolve().then(() => {
        state.endCount += 1;
        assert(
          started.startEvidence.kind === 'durable-outcome',
          'expected expiry upgrade to synthesize durable-outcome start evidence'
        );
        return {
          kind: 'ended',
          ended: {
            started,
            settledStatus: 'done',
            endEvidence: { kind: 'durable-outcome-settled', reason: started.startEvidence.reason }
          }
        };
      }),
    notify: () => Promise.resolve()
  });
}

async function runExpiryCase(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  action: DriveAction,
  caseKind: 'artifact' | 'phase' | 'gate' | 'unchanged'
): Promise<void> {
  const state: ExpiryCaseState = {
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: baseArtifactSources(),
    caseKind,
    endCount: 0,
    submitCount: 0
  };
  const connector = expiryCaseConnector(state);
  const effects = deliveryFixtureEffects(state, config);
  const adopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const operational = createOperationalState();
  const result = await dispatchAction({
    adopted,
    action,
    context: {
      config,
      execRoot: 'D:\\repo',
      connector,
      effects,
      operational,
      invariantState: { resume: benchResumeFingerprintFromAdopted(adopted) }
    },
    ownedKeys: new Set<string>()
  });
  if (caseKind === 'unchanged') {
    assert(
      result.kind === 'undelivered-final',
      `expected unchanged expiry to exhaust one redelivery, got ${result.kind}`
    );
    assert(
      state.submitCount === 2 && state.endCount === 0,
      `expected exactly one redelivery and no settle evaluation for unchanged expiry, got submits=${state.submitCount} settles=${state.endCount}`
    );
    return;
  }
  assert(
    result.kind === 'decision' && result.decision.kind === 'success',
    `expected durable expiry upgrade success for ${caseKind}, got ${result.kind}`
  );
  const expectedReason =
    caseKind === 'artifact'
      ? 'artifact-advance'
      : caseKind === 'phase'
        ? 'phase-progress'
        : 'gate-or-terminal-successor';
  assert(
    result.decision.reason === expectedReason,
    `expected ${caseKind} expiry upgrade reason ${expectedReason}, got ${result.decision.reason}`
  );
  assert(
    state.submitCount === 1 && state.endCount === 1,
    `expected expiry upgrade ${caseKind} to avoid redelivery, got submits=${state.submitCount} settles=${state.endCount}`
  );
}

async function runExpiryCases(pair: DiscoveredPair, config: IssuesOrchestrator, action: DriveAction): Promise<void> {
  await runExpiryCase(pair, config, action, 'artifact');
  await runExpiryCase(pair, config, action, 'phase');
  await runExpiryCase(pair, config, action, 'gate');
  await runExpiryCase(pair, config, action, 'unchanged');
}

async function runDetachedDispatchSelfTest(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  action: DriveAction
): Promise<void> {
  const detachedOperational = createOperationalState();
  const detachedAdopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const detachedConnector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => submittedPromptFixture(pane, text)),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({ kind: 'detached', pending })),
    observeEnd: (): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        throw new Error('detached start must not observe end');
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const detachedResult = await dispatchActions({
    adopted: detachedAdopted,
    actions: [action],
    context: {
      config,
      execRoot: 'D:\\repo',
      connector: detachedConnector,
      effects: deliveryFixtureEffects(
        { phase: 'P-draft', status: statusFixture('planning.position.a'), artifacts: baseArtifactSources() },
        config
      ),
      operational: detachedOperational,
      invariantState: { resume: benchResumeFingerprintFromAdopted(detachedAdopted) }
    }
  });
  assert(detachedResult === 'detached', `expected detached dispatch result, got ${JSON.stringify(detachedResult)}`);
  assert(
    detachedOperational.inFlight.size === 0 && detachedOperational.benched.size === 0,
    'expected detached dispatch cleanup without bench mutation'
  );
}

function runDetachedHandoffSelfTest(): void {
  assert(
    sortedBlockedActionIds([
      { kind: 'standard', id: 'planning-position-b', slot: 'b', semanticKey: 'planning_position' },
      { kind: 'standard', id: 'planning-position-a', slot: 'a', semanticKey: 'planning_position' }
    ]).join(',') === 'planning-position-a,planning-position-b',
    'expected blocked action ids to sort deterministically'
  );
  const descriptorOperational = createOperationalState();
  setInFlightDescriptor(descriptorOperational, {
    key: inFlightKey({ tabId: 'tab-1', slot: 'a', paneId: 'pane-a', sessionId: 'session-a' }),
    deliveryId: 'issue:sample|planning-position-a',
    tabId: 'tab-1',
    label: 'sample',
    slot: 'a',
    paneId: 'pane-a',
    sessionId: 'session-a',
    actionId: 'planning-position-a',
    promptHead: '/consult-issue series/sample',
    submittedAt: '2026-07-28T12:00:00.000Z',
    phase: 'pending-start',
    attempt: 1
  });
  setInFlightDescriptor(descriptorOperational, {
    key: inFlightKey({ tabId: 'tab-2', slot: 'a', paneId: 'pane-c', sessionId: 'session-c' }),
    deliveryId: 'issue:other|planning-position-a',
    tabId: 'tab-2',
    label: 'other',
    slot: 'a',
    paneId: 'pane-c',
    sessionId: 'session-c',
    actionId: 'planning-position-a',
    promptHead: '/consult-issue other',
    submittedAt: '2026-07-28T12:01:00.000Z',
    phase: 'settling',
    attempt: 2
  });
  assert(
    descriptorOperational.inFlight.size === 2,
    'expected tab-qualified in-flight descriptor keys to coexist across pairs'
  );
  const handoffLogs: string[] = [];
  logDetachedHandoffs(
    descriptorOperational,
    {
      log: (message: string): void => {
        handoffLogs.push(message);
      }
    },
    'operator-stop'
  );
  const handoffs = handoffLogs.map(
    (message) =>
      JSON.parse(message) as {
        event: string;
        reason: string;
        tabId: string;
        slot: Slot;
        action: ArtifactAction;
        phase: InFlightDescriptor['phase'];
        attempt: number;
        submittedAt: string;
      }
  );
  assert(
    handoffs.length === 2 &&
      handoffs.every((entry) => entry.event === 'pair-orchestrator-handoff' && entry.reason === 'operator-stop') &&
      handoffs.some(
        (entry) =>
          entry.tabId === 'tab-1' &&
          entry.slot === 'a' &&
          entry.action === 'planning-position-a' &&
          entry.phase === 'pending-start' &&
          entry.attempt === 1 &&
          entry.submittedAt === '2026-07-28T12:00:00.000Z'
      ) &&
      handoffs.some((entry) => entry.tabId === 'tab-2' && entry.phase === 'settling' && entry.attempt === 2),
    `expected structured detached handoff descriptors, got ${handoffLogs.join('|')}`
  );
}

export async function runDispatchDeliverySelfTests(pair: DiscoveredPair): Promise<void> {
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const action: DriveAction = {
    kind: 'standard',
    id: 'planning-position-a',
    slot: 'a',
    semanticKey: 'planning_position'
  };
  await runExpiryCases(pair, config, action);
  await runDetachedDispatchSelfTest(pair, config, action);
  runDetachedHandoffSelfTest();
  await runProgressOnlyFastCompletionCase(pair, config, action);
  await runCommandTransportBenchRetryCase(pair, config);
  await runDispatchBlockedNotificationCase(pair, config);
  await runMixedSiblingOutcomeCase(pair, config, 'undelivered-final');
  await runMixedSiblingOutcomeCase(pair, config, 'end-unobserved');
  await runDispatchOutcomeReproduction(pair);
  await runBenchOwnerStorePersistenceCase(pair);
  await runClearDetachmentDescriptorCase(pair, action);
  await runEndpointOwnershipSelfTests(pair, config, action);
}

function refusingCollisionConnector(): HerdrConnector {
  return createTestConnector({
    snapshot: () => Promise.reject(new Error('exact collision must refuse before snapshot')),
    waitForSettled: () => Promise.reject(new Error('exact collision must refuse before wait')),
    submitPrompt: () => Promise.reject(new Error('exact collision must refuse before submit')),
    observeStart: () => Promise.reject(new Error('exact collision must refuse before observeStart')),
    observeEnd: () => Promise.reject(new Error('exact collision must refuse before observeEnd')),
    notify: () => Promise.resolve()
  });
}

async function dispatchCollision(request: {
  adopted: ReturnType<typeof adoptedPairFixture>;
  action: DriveAction;
  config: IssuesOrchestrator;
  operational: ReturnType<typeof createOperationalState>;
  effects: ReturnType<typeof deliveryFixtureEffects>;
}): Promise<void> {
  await assertRefusalAsync(
    async (): Promise<void> => {
      await dispatchActions({
        adopted: request.adopted,
        actions: [request.action],
        context: {
          config: request.config,
          execRoot: 'D:\\repo',
          connector: refusingCollisionConnector(),
          effects: request.effects,
          operational: request.operational,
          invariantState: { resume: benchResumeFingerprintFromAdopted(request.adopted) }
        }
      });
    },
    'pair-evidence-absent',
    'already has an in-flight action'
  );
}

async function runCollisionDiagnosticsSelfTest(
  adopted: ReturnType<typeof adoptedPairFixture>,
  action: DriveAction,
  config: IssuesOrchestrator
): Promise<void> {
  const endpoint = inFlightEndpoint(action.slot, adopted.pair.slots[action.slot]);
  const diagnostics = { runId: 'collision', filePath: 'D:\\repo\\issues\\run\\collision.jsonl' };
  const appends: string[] = [];
  const operational = createOperationalState({ kind: 'available', run: diagnostics, nextReferenceNumber: 1 });
  setInFlightDescriptor(operational, inFlightDescriptorFixture(endpoint));
  const effects = {
    ...deliveryFixtureEffects(
      { phase: 'P-draft', status: statusFixture('planning.position.a'), artifacts: baseArtifactSources() },
      config
    ),
    appendText: (filePath: string, content: string): Promise<void> =>
      Promise.resolve().then(() => {
        if (filePath === diagnostics.filePath) appends.push(content.trim());
      })
  };
  await dispatchCollision({ adopted, action, config, operational, effects });
  await dispatchCollision({ adopted, action, config, operational, effects });
  await dispatchCollision({ adopted, action, config, operational, effects });
  const changedAdopted = adoptedPairFixture(adopted.pair, 'P-draft', statusFixture('planning.position.b'));
  await dispatchCollision({ adopted: changedAdopted, action, config, operational, effects });
  const records = appends.map((entry) => JSON.parse(entry) as SuppressedDiagnosticsRecord);
  assert(
    records.length === 3 && records.map((record) => record.repeatCount).join('|') === '1|2|1',
    `expected collision repeat counts 1, 2, suppressed 3, then reset 1, got ${appends.join('|')}`
  );
  const first = records[0];
  assert(
    first.exitClass === 'auto-hold' &&
      first.classification === 'pair-evidence-absent' &&
      first.phase === adopted.status.phase &&
      first.nextStep === adopted.status.status.next_step &&
      first.reason === `Slot ${action.slot} of ${adopted.pair.label} already has an in-flight action`,
    `expected exact collision suppression fields, got ${JSON.stringify(first)}`
  );
  assert(operational.inFlight.has(inFlightKey(endpoint)), 'expected diagnostics collisions to retain the descriptor');

  const failedOperational = createOperationalState({ kind: 'available', run: diagnostics, nextReferenceNumber: 1 });
  setInFlightDescriptor(failedOperational, inFlightDescriptorFixture(endpoint));
  let failed: Error | undefined;
  try {
    await dispatchCollision({
      adopted,
      action,
      config,
      operational: failedOperational,
      effects: { ...effects, appendText: () => Promise.reject(new Error('disk full')) }
    });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    failed = error;
  }
  assert(
    failed instanceof DiagnosticsOperationError && failed.cause.message === 'disk full',
    `expected required collision diagnostics failure, got ${String(failed)}`
  );
}

export async function runEndpointOwnershipSelfTests(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  action: DriveAction
): Promise<void> {
  const adopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const endpoint = inFlightEndpoint(action.slot, adopted.pair.slots[action.slot]);
  assert(
    inFlightKey(endpoint) === inFlightKey({ ...endpoint }),
    'expected identical endpoints to reproduce the same in-flight key'
  );
  assert(
    inFlightKey(endpoint) !== inFlightKey({ ...endpoint, paneId: 'pane-successor' }),
    'expected same tab/slot with a different pane to produce a different in-flight key'
  );
  assert(
    inFlightKey(endpoint) !== inFlightKey({ ...endpoint, sessionId: 'session-successor' }),
    'expected same tab/slot/pane with a different session to produce a different in-flight key'
  );

  const collisionOperational = createOperationalState();
  setInFlightDescriptor(collisionOperational, inFlightDescriptorFixture(endpoint));
  await dispatchCollision({
    adopted,
    action,
    config,
    operational: collisionOperational,
    effects: deliveryFixtureEffects(
      { phase: 'P-draft', status: statusFixture('planning.position.a'), artifacts: baseArtifactSources() },
      config
    )
  });
  assert(
    collisionOperational.inFlight.has(inFlightKey(endpoint)),
    'expected exact collision refusal to leave the current descriptor in place'
  );

  await assertStaleEndpointReconciles({
    pair,
    action,
    config,
    staleEndpoint: { ...endpoint, paneId: 'pane-stale', sessionId: 'session-stale' },
    expectedOldEndpoint: [endpoint.tabId, endpoint.slot, 'pane-stale', 'session-stale'],
    expectedNewEndpoint: renderInFlightEndpoint(endpoint)
  });
  await assertStaleEndpointReconciles({
    pair,
    action,
    config,
    staleEndpoint: { ...endpoint, sessionId: 'session-stale' },
    expectedOldEndpoint: [endpoint.tabId, endpoint.slot, endpoint.paneId, 'session-stale'],
    expectedNewEndpoint: renderInFlightEndpoint(endpoint)
  });
  await runClearEndpointOwnershipSelfTest(pair, config, action);
  await runLateCleanupPreservesSuccessorSelfTest(pair, config, action);
  await runConcurrentClearSettlementSelfTest(pair, config, action);
  await runCollisionDiagnosticsSelfTest(adopted, action, config);
}

export interface WatchHostFixtureOptions {
  once: boolean;
  driverSnapshots: readonly string[];
  lifecycleSnapshots: readonly string[];
  mergeDrainSnapshots: readonly string[];
  configs?: readonly IssuesOrchestrator[];
  migrationFailure?: boolean;
  migrationResults?: JsonObject;
  onSubscribe?(controls: WatchControls): void;
  onSnapshot?(): void;
}

export interface WatchHostFixtureResult {
  outcome: WatchHostOutcome;
  sourceReads: readonly string[];
  commands: readonly string[];
  sleepCalls: number;
}
