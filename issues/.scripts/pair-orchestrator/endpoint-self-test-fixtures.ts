#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector, InFlightDescriptor } from './connector-contract';
import { inFlightEndpoint } from './delivery-context';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import type { DriveActionId } from './diagnostics-boundaries';
import { CommandAbortedError } from './diagnostics-boundaries';
import { dispatchAction, dispatchAttempt } from './dispatch';
import type { Slot } from './driver-model';
import { BENCH_RETRY_COOLDOWN_MS } from './driver-model';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { InFlightEndpoint, PairIterationResult, WatchHostOptions } from './iteration-context';
import { inFlightKey } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import { logDetachedHandoffs } from './pair-binding';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { parseSnapshotEnvelope } from './pair-discovery';
import { runPairIteration } from './pair-iteration';
import type { StartedDelivery } from './postcondition-policy';
import { benchResumeFingerprintFromAdopted } from './postcondition-policy';
import { transcriptStartedDeliveryFixture } from './prompt-surface-self-test';
import { retryableTransportError } from './prompt-surface-self-test';
import { normalizedPromptHead, validateTemplates } from './prompt-templates';
import { createOperationalState } from './reconciliation-scheduler';
import type { DriveAction } from './reducer-model';
import {
  baseArtifactSources,
  completeArtifactSources,
  snapshotFixture,
  statusFixture,
  templateConfig
} from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

export async function runProgressOnlyFastCompletionCase(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  action: DriveAction
): Promise<void> {
  const state: DeliveryFixtureState = {
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: baseArtifactSources()
  };
  let submitCount = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'done'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        submitCount += 1;
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: transcriptStartedDeliveryFixture(pending)
      })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        state.artifacts = { ...baseArtifactSources(), planningA: completeArtifactSources().planningA };
        return { kind: 'unobserved', started, settledStatus: 'done' };
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const adopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const operational = createOperationalState();
  const result = await dispatchAction({
    adopted,
    action,
    context: {
      config,
      execRoot: 'D:\\repo',
      connector,
      effects: deliveryFixtureEffects(state, config),
      operational,
      invariantState: { resume: benchResumeFingerprintFromAdopted(adopted) }
    },
    ownedKeys: new Set<string>()
  });
  assert(
    result.kind === 'decision' && result.decision.kind === 'success' && result.decision.reason === 'artifact-advance',
    `expected progress-only fast completion to settle as verified success, got ${JSON.stringify(result)}`
  );
  assert(
    submitCount === 1,
    `expected no redelivery after a progress-backed unobserved end, got ${submitCount} submits`
  );
}

export async function runMixedSiblingOutcomeCase(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  failureMode: 'undelivered-final' | 'end-unobserved'
): Promise<void> {
  const state: DeliveryFixtureState = {
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: baseArtifactSources()
  };
  const submits: string[] = [];
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        submits.push(pane.paneId);
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => {
        if (pending.submission.pane.paneId !== 'pane-a')
          return { kind: 'started', started: startedDeliveryFixture(pending) };
        return failureMode === 'undelivered-final'
          ? { kind: 'expired', pending }
          : { kind: 'started', started: transcriptStartedDeliveryFixture(pending) };
      }),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        if (started.submission.pane.paneId !== 'pane-a') {
          state.artifacts = { ...baseArtifactSources(), planningB: completeArtifactSources().planningB };
          return { kind: 'ended', ended: observedEndFixture(started) };
        }
        return { kind: 'unobserved', started, settledStatus: 'idle' };
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const effects = deliveryFixtureEffects(state, config);
  const operational = createOperationalState();
  const adopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const options: WatchHostOptions = {
    execRoot: 'D:\\repo',
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'pause.flag'
  };
  const validation = validateTemplates(config);
  const first = await runPairIteration(adopted, config, validation, options, connector, effects, operational);
  assert(first === 'stop', `expected the mixed ${failureMode} cycle to bench, got ${first}`);
  const ownedBench = operational.benched.get(pair.tabId);
  assert(
    ownedBench?.owner?.id === 'planning-position-a' && ownedBench.owner.slot === 'a',
    `expected the mixed ${failureMode} bench to remain owned by the lost action, got ${JSON.stringify(ownedBench)}`
  );
  const submitsAfterLoss = submits.length;
  const second = await runPairIteration(adopted, config, validation, options, connector, effects, operational);
  assert(second === 'idle', `expected the benched pair to hold after a sibling success, got ${second}`);
  assert(
    submits.length === submitsAfterLoss,
    `expected no redispatch of the lost action past its one-redelivery allowance after a sibling success, got ${submits.slice(submitsAfterLoss).join('|')}`
  );
}

function commandTransportFailureConnector(attempts: { count: number }): HerdrConnector {
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        attempts.count += 1;
        throw retryableTransportError(pane.paneId, attempts.count);
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
}

function assertCommandTransportRetryOutcome(request: {
  readonly third: PairIterationResult;
  readonly attempts: number;
  readonly state: DeliveryFixtureState;
  readonly pair: DiscoveredPair;
  readonly narrations: readonly string[];
}): void {
  const { third, attempts, state, pair, narrations } = request;
  assert(third === 'idle', `expected the spent same-key bench to hold, got ${third}`);
  assert(attempts === 2, `expected exactly two command submission attempts, got ${attempts}`);
  assert(
    state.phase === 'I-ready' &&
      state.status.next_step === 'implementation.execute' &&
      Object.values(pair.slots).every((slot) => slot.status === 'idle' || slot.status === 'done'),
    'expected lifecycle state and settled pane statuses to remain constant across the retry flow'
  );
  assert(
    narrations.some(
      (message) => message.includes('command transport failure') && message.includes('after one settled-pane retry')
    ),
    `expected the existing settled-pane retry narration, got ${narrations.join('|')}`
  );
}

export async function runCommandTransportBenchRetryCase(
  pair: DiscoveredPair,
  config: IssuesOrchestrator
): Promise<void> {
  const state: DeliveryFixtureState = {
    phase: 'I-ready',
    status: statusFixture('implementation.execute'),
    artifacts: baseArtifactSources()
  };
  let nowMs = Date.parse('2026-07-28T12:00:00.000Z');
  const attempts = { count: 0 };
  const narrations: string[] = [];
  const connector = commandTransportFailureConnector(attempts);
  const baseEffects = deliveryFixtureEffects(state, config);
  const effects = {
    ...baseEffects,
    now: (): string => new Date(nowMs).toISOString(),
    log: (message: string): void => {
      narrations.push(message);
    }
  };
  const operational = createOperationalState();
  const adopted = adoptedPairFixture(pair, state.phase, state.status);
  const options: WatchHostOptions = {
    execRoot: 'D:\\repo',
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'pause.flag'
  };
  const validation = validateTemplates(config);
  const first = await runPairIteration(adopted, config, validation, options, connector, effects, operational);
  const firstBench = operational.benched.get(pair.tabId);
  assert(first === 'stop', `expected initial command transport failure to bench, got ${first}`);
  assert(
    firstBench?.retryable === true && firstBench.retries === 0,
    `expected an unspent retryable command transport bench, got ${JSON.stringify(firstBench)}`
  );
  const headAtBench = firstBench.headAtBench;
  nowMs += BENCH_RETRY_COOLDOWN_MS;
  const second = await runPairIteration(adopted, config, validation, options, connector, effects, operational);
  const secondBench = operational.benched.get(pair.tabId);
  assert(second === 'stop', `expected the cooldown redispatch to re-bench on failure, got ${second}`);
  assert(
    secondBench?.retries === 1 && secondBench.headAtBench === headAtBench,
    `expected the spent budget and unchanged control head to survive re-bench, got ${JSON.stringify(secondBench)}`
  );

  const third = await runPairIteration(adopted, config, validation, options, connector, effects, operational);
  assertCommandTransportRetryOutcome({ third, attempts: attempts.count, state, pair, narrations });
}

export async function runClearDetachmentDescriptorCase(pair: DiscoveredPair, action: DriveAction): Promise<void> {
  const clearConfig: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1, pi: 1 } };
  const state: DeliveryFixtureState = {
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: baseArtifactSources()
  };
  const operational = createOperationalState();
  let clearSubmitted = false;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => {
        if (clearSubmitted)
          throw new CommandAbortedError(
            { command: 'herdr', args: ['api', 'snapshot'], cwd: 'D:\\repo', timeoutMs: 1 },
            '',
            ''
          );
        return parseSnapshotEnvelope(JSON.stringify(snapshotFixture()));
      }),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        clearSubmitted = clearSubmitted || normalizedPromptHead(text) === '/clear';
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (): Promise<StartObservation> =>
      Promise.resolve().then(() => {
        throw new Error('detached clear must not observe start');
      }),
    observeEnd: (): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        throw new Error('detached clear must not observe end');
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const adopted = adoptedPairFixture(pair, 'P-draft', statusFixture('planning.position.a'));
  const result = await dispatchAttempt({
    adopted,
    action,
    context: {
      config: clearConfig,
      execRoot: 'D:\\repo',
      connector,
      effects: deliveryFixtureEffects(state, clearConfig),
      operational,
      invariantState: { resume: benchResumeFingerprintFromAdopted(adopted) }
    },
    ownedKeys: new Set<string>(),
    attempt: 1
  });
  assert(result.kind === 'detached', `expected stop during the clear prompt to detach, got ${result.kind}`);
  const descriptor = operational.inFlight.get(inFlightKey(inFlightEndpoint('a', pair.slots.a)));
  assert(
    descriptor !== undefined &&
      descriptor.promptHead === normalizedPromptHead('/clear') &&
      descriptor.phase === 'pending-start' &&
      descriptor.actionId === 'planning-position-a',
    `expected the clear prompt to be tracked as an in-flight descriptor, got ${JSON.stringify(descriptor)}`
  );
  const handoffLogs: string[] = [];
  logDetachedHandoffs(
    operational,
    {
      log: (message: string): void => {
        handoffLogs.push(message);
      }
    },
    'source-reload'
  );
  assert(
    handoffLogs.length === 1 &&
      handoffLogs[0].includes('"promptHead":"/clear"') &&
      handoffLogs[0].includes('"reason":"source-reload"'),
    `expected a structured handoff for the detached clear prompt, got ${handoffLogs.join('|')}`
  );
}

export function pairSnapshotFixture(pair: DiscoveredPair): SessionSnapshot {
  return watchHostSessionSnapshot('D:\\repo', [
    {
      tabId: pair.tabId,
      label: pair.label,
      leftPaneId: pair.slots.a.paneId,
      rightPaneId: pair.slots.b.paneId,
      leftSessionId: pair.slots.a.sessionId,
      rightSessionId: pair.slots.b.sessionId,
      rightStatus: pair.slots.b.status
    }
  ]);
}

export function inFlightDescriptorFixture(endpoint: InFlightEndpoint, label = 'sample'): InFlightDescriptor {
  return {
    key: inFlightKey(endpoint),
    deliveryId: `issue:${label}|planning-position-a`,
    tabId: endpoint.tabId,
    label,
    slot: endpoint.slot,
    paneId: endpoint.paneId,
    sessionId: endpoint.sessionId,
    actionId: 'planning-position-a',
    promptHead: '/consult-issue sample',
    submittedAt: '2026-07-28T12:00:00.000Z',
    phase: 'pending-start',
    attempt: 1
  };
}

export function parseStaleDeliveryWarning(raw: string): {
  event: string;
  label: string;
  deliveryId: string;
  tabId: string;
  slot: Slot;
  paneId: string;
  sessionId: string;
  action: DriveActionId;
  promptHead: string;
  phase: InFlightDescriptor['phase'];
  attempt: number;
  submittedAt: string;
  oldEndpoint: readonly [string, Slot, string, string];
  newEndpoint: readonly [string, Slot, string, string];
} {
  return JSON.parse(raw) as {
    event: string;
    label: string;
    deliveryId: string;
    tabId: string;
    slot: Slot;
    paneId: string;
    sessionId: string;
    action: DriveActionId;
    promptHead: string;
    phase: InFlightDescriptor['phase'];
    attempt: number;
    submittedAt: string;
    oldEndpoint: readonly [string, Slot, string, string];
    newEndpoint: readonly [string, Slot, string, string];
  };
}

export interface WatchHostSnapshotPairSpec {
  tabId: string;
  label: string;
  leftPaneId: string;
  rightPaneId: string;
  leftSessionId?: string;
  rightSessionId?: string;
  rightStatus?: AgentStatus;
}

export function watchHostSessionSnapshot(root: string, pairs: readonly WatchHostSnapshotPairSpec[]): SessionSnapshot {
  return parseSnapshotEnvelope(
    JSON.stringify({
      id: 'watch-scheduler-fixture',
      result: {
        type: 'session_snapshot',
        snapshot: {
          agents: pairs.flatMap((pair) => [
            {
              agent: 'claude',
              agent_session: { value: pair.leftSessionId ?? 'claude-session' },
              agent_status: 'idle',
              cwd: root,
              pane_id: pair.leftPaneId,
              tab_id: pair.tabId,
              workspace_id: 'workspace-1',
              revision: 300,
              state_change_seq: 400
            },
            {
              agent: 'pi',
              agent_session: { value: pair.rightSessionId ?? 'pi-session' },
              agent_status: pair.rightStatus ?? 'done',
              cwd: root,
              pane_id: pair.rightPaneId,
              tab_id: pair.tabId,
              workspace_id: 'workspace-1',
              revision: 301,
              state_change_seq: 401
            }
          ]),
          tabs: pairs.map((pair) => ({ tab_id: pair.tabId, workspace_id: 'workspace-1', label: pair.label })),
          layouts: pairs.map((pair) => ({
            tab_id: pair.tabId,
            workspace_id: 'workspace-1',
            panes: [
              { pane_id: pair.leftPaneId, rect: { x: 18, y: 1, width: 65, height: 38 } },
              { pane_id: pair.rightPaneId, rect: { x: 83, y: 1, width: 64, height: 38 } }
            ]
          })),
          panes: pairs.flatMap((pair) => [{ pane_id: pair.leftPaneId }, { pane_id: pair.rightPaneId }]),
          protocol: 17,
          version: 'watch-scheduler-fixture'
        }
      }
    })
  );
}
