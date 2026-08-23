#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector, HostEffects, InFlightDescriptor } from './connector-contract';
import { inFlightEndpoint, setInFlightDescriptor } from './delivery-context';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import { dispatchActions } from './dispatch';
import type { Slot } from './driver-model';
import {
  inFlightDescriptorFixture,
  pairSnapshotFixture,
  parseStaleDeliveryWarning
} from './endpoint-self-test-fixtures';
import { adoptedPairFixture, piTranscriptFixture } from './historical-bootstrap-fixtures';
import type { InFlightEndpoint } from './iteration-context';
import { inFlightKey } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import { claudeTranscriptFixture } from './pair-binding-self-test';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { benchResumeFingerprintFromAdopted } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import type { DriveAction } from './reducer-model';
import {
  baseArtifactSources,
  completeArtifactSources,
  emptyComposerFixture,
  statusFixture
} from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';
import type { TranscriptSource } from './transcript-policy';

interface StaleEndpointRequest {
  pair: DiscoveredPair;
  action: DriveAction;
  config: IssuesOrchestrator;
  staleEndpoint: InFlightEndpoint;
  expectedOldEndpoint: readonly [string, Slot, string, string];
  expectedNewEndpoint: readonly [string, Slot, string, string];
}

function assertStaleWarning(
  warning: ReturnType<typeof parseStaleDeliveryWarning>,
  request: StaleEndpointRequest
): void {
  assert(
    warning.event === 'pair-orchestrator-stale-delivery',
    `expected one structured stale warning, got ${JSON.stringify(warning)}`
  );
  assert(
    JSON.stringify(warning.oldEndpoint) === JSON.stringify(request.expectedOldEndpoint),
    `expected old endpoint ${JSON.stringify(request.expectedOldEndpoint)}, got ${JSON.stringify(warning.oldEndpoint)}`
  );
  assert(
    JSON.stringify(warning.newEndpoint) === JSON.stringify(request.expectedNewEndpoint),
    `expected new endpoint ${JSON.stringify(request.expectedNewEndpoint)}, got ${JSON.stringify(warning.newEndpoint)}`
  );
  assert(
    [
      warning.label === 'sample',
      warning.deliveryId === 'issue:sample|planning-position-a',
      warning.action === 'planning-position-a',
      warning.promptHead === '/consult-issue sample',
      warning.phase === 'pending-start',
      warning.attempt === 1,
      warning.submittedAt === '2026-07-28T12:00:00.000Z'
    ].every(Boolean),
    `expected stale warning to retain handoff context, got ${JSON.stringify(warning)}`
  );
}

export async function assertStaleEndpointReconciles(request: StaleEndpointRequest): Promise<void> {
  const operational = createOperationalState();
  const adopted = adoptedPairFixture(request.pair, 'P-draft', statusFixture('planning.position.a'));
  setInFlightDescriptor(operational, inFlightDescriptorFixture(request.staleEndpoint));
  const warnings: string[] = [];
  let submits = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => pairSnapshotFixture(request.pair)),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        submits += 1;
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({ kind: 'detached', pending })),
    observeEnd: (): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        throw new Error('stale endpoint fixture must not observe end');
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const result = await dispatchActions({
    adopted,
    actions: [request.action],
    context: {
      config: request.config,
      execRoot: 'D:\\repo',
      connector,
      effects: {
        ...deliveryFixtureEffects(
          { phase: 'P-draft', status: statusFixture('planning.position.a'), artifacts: baseArtifactSources() },
          request.config
        ),
        warn: (message): void => {
          warnings.push(message);
        }
      },
      operational,
      invariantState: { resume: benchResumeFingerprintFromAdopted(adopted) }
    }
  });
  const warning = warnings.map(parseStaleDeliveryWarning)[0];
  assert(
    result === 'detached' && submits === 1,
    `expected stale endpoint to reconcile before dispatch, got result=${JSON.stringify(result)} submits=${submits}`
  );
  assert(warnings.length === 1, `expected one structured stale warning, got ${warnings.join('|')}`);
  assertStaleWarning(warning, request);
  assert(
    operational.inFlight.size === 0,
    `expected stale and owned endpoint descriptors to be retired, got ${JSON.stringify([...operational.inFlight.keys()])}`
  );
}

interface ClearEndpointState {
  cleared: boolean;
  ownedAttempts: number[];
  promptSessions: string[];
  submits: number;
}

function clearEndpointConnector(
  pair: DiscoveredPair,
  clearedPair: DiscoveredPair,
  operational: ReturnType<typeof createOperationalState>,
  state: DeliveryFixtureState & ClearEndpointState
): HerdrConnector {
  const oldKey = inFlightKey(inFlightEndpoint('a', pair.slots.a));
  const newKey = inFlightKey(inFlightEndpoint('a', clearedPair.slots.a));
  return createTestConnector({
    snapshot: () => Promise.resolve(pairSnapshotFixture(state.cleared ? clearedPair : pair)),
    waitForSettled: () => Promise.resolve('idle'),
    submitPrompt: (pane, text) =>
      Promise.resolve().then(() => {
        state.submits += 1;
        if (text === '/clear') state.cleared = true;
        else {
          state.promptSessions.push(pane.sessionId);
          if (operational.inFlight.has(oldKey) && operational.inFlight.has(newKey))
            state.ownedAttempts.push(state.submits);
        }
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending) =>
      Promise.resolve(
        state.submits === 2
          ? { kind: 'expired', pending }
          : { kind: 'started', started: startedDeliveryFixture(pending) }
      ),
    observeEnd: (started) =>
      Promise.resolve().then(() => {
        state.artifacts = { ...baseArtifactSources(), planningA: completeArtifactSources().planningA };
        return { kind: 'ended', ended: observedEndFixture(started) };
      }),
    notify: () => Promise.resolve()
  });
}

export async function runClearEndpointOwnershipSelfTest(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  action: DriveAction
): Promise<void> {
  const clearConfig: IssuesOrchestrator = { ...config, context_ceiling: { claude: 1, pi: 1 } };
  const state: DeliveryFixtureState & ClearEndpointState = {
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: baseArtifactSources(),
    cleared: false,
    ownedAttempts: [],
    promptSessions: [],
    submits: 0
  };
  const operational = createOperationalState();
  const adopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const clearedPair: DiscoveredPair = {
    ...pair,
    slots: { ...pair.slots, a: { ...pair.slots.a, sessionId: 'claude-session-cleared' } }
  };
  const effects: HostEffects = {
    ...deliveryFixtureEffects(state, clearConfig),
    findTranscript: (runtime, sessionId): Promise<TranscriptSource> =>
      Promise.resolve().then(() =>
        runtime === 'claude'
          ? {
              sourcePath: `${sessionId}.jsonl`,
              raw:
                sessionId === clearedPair.slots.a.sessionId
                  ? claudeTranscriptFixture(sessionId, {
                      inputTokens: 0,
                      cacheCreationInputTokens: 0,
                      cacheReadInputTokens: 0
                    })
                  : claudeTranscriptFixture(sessionId)
            }
          : { sourcePath: `${sessionId}.jsonl`, raw: piTranscriptFixture(sessionId) }
      )
  };
  const connector = clearEndpointConnector(pair, clearedPair, operational, state);
  const result = await dispatchActions({
    adopted,
    actions: [action],
    context: {
      config: clearConfig,
      execRoot: 'D:\\repo',
      connector,
      effects,
      operational,
      invariantState: { resume: benchResumeFingerprintFromAdopted(adopted) }
    }
  });
  assert(
    result === 'progress' && state.submits === 3,
    `expected clear, one undelivered successor prompt, and one retry to complete, got result=${JSON.stringify(result)} submits=${state.submits}`
  );
  assert(
    state.promptSessions.join('|') === 'claude-session-cleared|claude-session-cleared',
    `expected both post-clear deliveries to target the successor session, got ${state.promptSessions.join('|')}`
  );
  assert(
    state.ownedAttempts.join('|') === '2|3',
    `expected one clear-flow action-owned key set to cover both post-clear attempts, got ${state.ownedAttempts.join('|')}`
  );
  assert(
    operational.inFlight.size === 0,
    `expected clear-flow cleanup to retire both owned endpoint keys, got ${JSON.stringify([...operational.inFlight.keys()])}`
  );
}

interface LateCleanupConnectorRequest {
  complete: boolean;
  pair: DiscoveredPair;
  release: Promise<void>;
  stamp: (() => void) | undefined;
  state: DeliveryFixtureState;
}

function lateCleanupConnector(request: LateCleanupConnectorRequest): HerdrConnector {
  return createTestConnector({
    snapshot: () => Promise.resolve(pairSnapshotFixture(request.pair)),
    waitForSettled: () => Promise.resolve('idle'),
    submitPrompt: (pane, text) =>
      Promise.resolve().then(() => {
        request.stamp?.();
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending) => Promise.resolve({ kind: 'started', started: startedDeliveryFixture(pending) }),
    observeEnd: async (started) => {
      await request.release;
      if (request.complete) {
        request.state.artifacts = { ...baseArtifactSources(), planningA: completeArtifactSources().planningA };
      }
      return { kind: 'ended', ended: observedEndFixture(started, request.complete ? 'done' : 'idle') };
    },
    notify: () => Promise.resolve()
  });
}

interface LateCleanupDispatchRequest {
  action: DriveAction;
  adopted: ReturnType<typeof adoptedPairFixture>;
  config: IssuesOrchestrator;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: ReturnType<typeof createOperationalState>;
}

function dispatchLateCleanup(request: LateCleanupDispatchRequest): ReturnType<typeof dispatchActions> {
  return dispatchActions({
    adopted: request.adopted,
    actions: [request.action],
    context: {
      config: request.config,
      execRoot: 'D:\\repo',
      connector: request.connector,
      effects: request.effects,
      operational: request.operational,
      invariantState: { resume: benchResumeFingerprintFromAdopted(request.adopted) }
    }
  });
}

function lateCleanupFixture(pair: DiscoveredPair, config: IssuesOrchestrator) {
  const operational = createOperationalState();
  const state: DeliveryFixtureState = {
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: baseArtifactSources()
  };
  const effects: HostEffects = {
    ...deliveryFixtureEffects(state, config),
    findTranscript: (runtime, sessionId) =>
      Promise.resolve(
        runtime === 'claude'
          ? { sourcePath: 'claude.jsonl', raw: claudeTranscriptFixture(sessionId) }
          : { sourcePath: 'pi.jsonl', raw: piTranscriptFixture(sessionId) }
      )
  };
  const oldAdopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const successorPair: DiscoveredPair = {
    ...pair,
    slots: { ...pair.slots, a: { ...pair.slots.a, sessionId: 'claude-session-successor' } }
  };
  const successorAdopted = adoptedPairFixture(successorPair, 'P-draft', statusFixture('planning.position.a'));
  return { effects, oldAdopted, operational, state, successorAdopted, successorPair };
}

export async function runLateCleanupPreservesSuccessorSelfTest(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  action: DriveAction
): Promise<void> {
  const { effects, oldAdopted, operational, state, successorAdopted, successorPair } = lateCleanupFixture(pair, config);
  let releaseOld: (() => void) | undefined;
  let releaseSuccessor: (() => void) | undefined;
  let oldStamped: (() => void) | undefined;
  let successorStamped: (() => void) | undefined;
  const oldRelease = new Promise<void>((resolve) => {
    releaseOld = resolve;
  });
  const successorRelease = new Promise<void>((resolve) => {
    releaseSuccessor = resolve;
  });
  const oldStamp = new Promise<void>((resolve) => {
    oldStamped = resolve;
  });
  const successorStamp = new Promise<void>((resolve) => {
    successorStamped = resolve;
  });
  const oldConnector = lateCleanupConnector({ complete: false, pair, release: oldRelease, stamp: oldStamped, state });
  const successorConnector = lateCleanupConnector({
    complete: true,
    pair: successorPair,
    release: successorRelease,
    stamp: successorStamped,
    state
  });
  const oldPromise = dispatchLateCleanup({
    action,
    adopted: oldAdopted,
    config,
    connector: oldConnector,
    effects,
    operational
  });
  await oldStamp;
  const successorWarnings: string[] = [];
  const successorEffects: HostEffects = {
    ...effects,
    warn: (message): void => {
      successorWarnings.push(message);
    }
  };
  const successorPromise = dispatchLateCleanup({
    action,
    adopted: successorAdopted,
    config,
    connector: successorConnector,
    effects: successorEffects,
    operational
  });
  await successorStamp;
  const successorKey = inFlightKey(inFlightEndpoint('a', successorPair.slots.a));
  assert(
    successorWarnings.length === 1 && operational.inFlight.has(successorKey),
    `expected successor dispatch to remove only the stale descriptor and own ${successorKey}`
  );
  releaseOld?.();
  await oldPromise;
  assert(
    operational.inFlight.has(successorKey),
    'expected late old cleanup not to delete the successor endpoint descriptor'
  );
  releaseSuccessor?.();
  const successorResult = await successorPromise;
  assert(
    successorResult === 'progress' && operational.inFlight.size === 0,
    `expected successor cleanup to retire its own descriptor, got result=${JSON.stringify(successorResult)} inFlight=${JSON.stringify([...operational.inFlight.keys()])}`
  );
}

function siblingAction(): DriveAction {
  return { kind: 'standard', id: 'planning-position-b', slot: 'b', semanticKey: 'planning_position' };
}

interface ConcurrentClearConnectorRequest {
  clearRelease: Promise<void>;
  markClearRead: () => void;
  markSiblingRejected: () => void;
  pair: DiscoveredPair;
  siblingError: Error;
}

function concurrentClearConnector(request: ConcurrentClearConnectorRequest): HerdrConnector {
  return createTestConnector({
    snapshot: () => Promise.resolve(pairSnapshotFixture(request.pair)),
    waitForSettled: () => Promise.resolve('idle'),
    submitPrompt: (pane, text) =>
      Promise.resolve().then(() => {
        if (pane.runtime === 'claude') {
          request.markSiblingRejected();
          throw request.siblingError;
        }
        return submittedPromptFixture(pane, text);
      }),
    readPane: async () => {
      request.markClearRead();
      await request.clearRelease;
      return emptyComposerFixture();
    },
    observeStart: (pending) => Promise.resolve({ kind: 'detached', pending }),
    observeEnd: () => Promise.reject(new Error('detached delivery must not observe end')),
    notify: () => Promise.resolve()
  });
}

function observeClearStamp(operational: ReturnType<typeof createOperationalState>, onStamp: () => void): void {
  const setInFlight = operational.inFlight.set.bind(operational.inFlight);
  operational.inFlight.set = (key: string, descriptor: InFlightDescriptor): Map<string, InFlightDescriptor> => {
    const inFlight = setInFlight(key, descriptor);
    if (descriptor.slot === 'b' && descriptor.phase === 'settling') onStamp();
    return inFlight;
  };
}

export async function runConcurrentClearSettlementSelfTest(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  action: DriveAction
): Promise<void> {
  const clearConfig: IssuesOrchestrator = { ...config, context_ceiling: { claude: 1_000_000, pi: 1 } };
  const operational = createOperationalState();
  const adopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const state: DeliveryFixtureState = {
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: baseArtifactSources()
  };
  let releaseClear: (() => void) | undefined;
  let markClearRead: (() => void) | undefined;
  let markClearStamped: (() => void) | undefined;
  let markSiblingRejected: (() => void) | undefined;
  const clearRelease = new Promise<void>((resolve) => {
    releaseClear = resolve;
  });
  const clearRead = new Promise<void>((resolve) => {
    markClearRead = resolve;
  });
  const clearStamped = new Promise<void>((resolve) => {
    markClearStamped = resolve;
  });
  const siblingRejected = new Promise<void>((resolve) => {
    markSiblingRejected = resolve;
  });
  observeClearStamp(operational, () => markClearStamped?.());
  const siblingError = new Error('sibling dispatch failed while pi clear was pending');
  const connector = concurrentClearConnector({
    clearRelease,
    markClearRead: () => markClearRead?.(),
    markSiblingRejected: () => markSiblingRejected?.(),
    pair,
    siblingError
  });
  let caught: Error | undefined,
    settled = false;
  const dispatch = dispatchActions({
    adopted,
    actions: [action, siblingAction()],
    context: {
      config: clearConfig,
      execRoot: 'D:\\repo',
      connector,
      effects: deliveryFixtureEffects(state, clearConfig),
      operational,
      invariantState: { resume: benchResumeFingerprintFromAdopted(adopted) }
    }
  })
    .catch((error: Error): void => {
      caught = error;
    })
    .finally(() => {
      settled = true;
    });
  try {
    await clearRead;
    await siblingRejected;
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const settledBeforeClear = settled;
    releaseClear?.();
    await dispatch;
    await clearStamped;
    assert(
      operational.inFlight.size === 0,
      `expected post-clear onStarted stamp to be retired after all actions settle, got inFlight=${operational.inFlight.size}`
    );
    assert(!settledBeforeClear, 'expected sibling rejection to wait for the pending pi clear action');
  } finally {
    releaseClear?.();
  }
  assert(caught === siblingError, `expected the sibling error after all actions settled, got ${String(caught)}`);
}
