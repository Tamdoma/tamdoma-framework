#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart } from './adoption-lock-policy';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector } from './connector-contract';
import type { StagedDeliveryCompletion } from './delivery-contract';
import { BENCH_RETRY_COOLDOWN_MS, TRANSPORT_REPROBE_LIMIT } from './driver-model';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { PairIterationResult, WatchHostOptions } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { parseSnapshotEnvelope } from './pair-discovery';
import { runPairIteration } from './pair-iteration';
import { retryableTransportError } from './prompt-surface-self-test';
import { createOperationalState } from './reconciliation-scheduler';
import { baseArtifactSources, completeArtifactSources, snapshotFixture, statusFixture } from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

function commandTransportFailureConnector(attempts: { count: number }, notifications: string[]): HerdrConnector {
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        attempts.count += 1;
        throw retryableTransportError(pane.paneId, attempts.count);
      }),
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push(`${title}|${body}`);
      })
  });
}

async function assertCommandTransportTerminalSequence(request: {
  readonly run: () => Promise<PairIterationResult>;
  readonly advanceCooldown: () => void;
  readonly attempts: { readonly count: number };
  readonly state: DeliveryFixtureState;
  readonly pair: DiscoveredPair;
  readonly narrations: readonly string[];
  readonly notifications: readonly string[];
  readonly outcomes: readonly string[];
  readonly operational: ReturnType<typeof createOperationalState>;
}): Promise<void> {
  assert((await request.run()) === 'idle' && request.attempts.count === 2, 'expected cooldown wait');
  assert(request.operational.benched.get(request.pair.tabId)?.retryTerminal === undefined, 'expected cooldown wait');
  // A transport failure clears in the connector, not in the pair, so no pair-state change signals it
  // and one settled-pane retry parks a ready lane for good. The bench re-probes once per cooldown, at
  // whatever sweep the reconciler next runs, up to its bounded budget.
  for (let probe = 2; probe <= TRANSPORT_REPROBE_LIMIT; probe += 1) {
    request.advanceCooldown();
    const probed = await request.run();
    assert(
      [probed === 'stop', Number(request.attempts.count) === probe + 1].every(Boolean),
      `expected re-probe ${probe} to redispatch, got ${probed} after ${request.attempts.count} attempts`
    );
  }
  request.advanceCooldown();
  const spent = await request.run();
  assert(
    [spent === 'idle', Number(request.attempts.count) === TRANSPORT_REPROBE_LIMIT + 1].every(Boolean),
    `expected the spent re-probe budget to hold, got ${spent} after ${request.attempts.count} attempts`
  );
  assert(
    request.narrations.some((message) =>
      [
        message.includes('command transport failure'),
        message.includes(`re-probes on cooldown up to ${TRANSPORT_REPROBE_LIMIT} times`)
      ].every(Boolean)
    ),
    'expected transport re-probe bench narration'
  );
  assert(
    request.narrations.some((message) =>
      message.includes(`re-probing benched transport ${TRANSPORT_REPROBE_LIMIT}/${TRANSPORT_REPROBE_LIMIT}`)
    ),
    'expected the last re-probe to narrate its bounded budget'
  );
  assert(
    request.operational.benched.get(request.pair.tabId)?.retryTerminal === 'retry-exhausted' &&
      Object.values(request.pair.slots).every((slot) => slot.status === 'idle' || slot.status === 'done'),
    'expected the poll past the re-probe budget to terminalize it with settled pane statuses unchanged'
  );
  assert(
    [
      request.outcomes.filter((entry) => entry.includes('retry-exhausted')).length === 1,
      request.notifications.filter((entry) => entry.includes('Pair retry exhausted:')).length === 1
    ].every(Boolean),
    'expected one exhaustion outcome and notice'
  );
  for (let index = 0; index < 20; index += 1) assert((await request.run()) === 'idle', 'expected terminal idle');
  assert(
    [
      request.outcomes.filter((entry) => entry.includes('retry-exhausted')).length === 1,
      request.notifications.filter((entry) => entry.includes('Pair retry exhausted:')).length === 1
    ].every(Boolean),
    'expected unchanged terminal polls to stay silent'
  );
  request.state.artifacts = {
    ...request.state.artifacts,
    implementationB: completeArtifactSources().implementationB
  };
  const resumed = await request.run();
  const resumedBench = request.operational.benched.get(request.pair.tabId);
  assert(
    [
      resumed === 'stop',
      Number(request.attempts.count) === TRANSPORT_REPROBE_LIMIT + 2,
      resumedBench?.retries === 0,
      resumedBench?.retryTerminal === undefined
    ].every(Boolean),
    `expected changed evidence to dispatch and create a fresh non-terminal bench, got ${resumed}/${JSON.stringify(resumedBench)}`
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
  const clock = { nowMs: Date.parse('2026-07-28T12:00:00.000Z') };
  const attempts = { count: 0 };
  const narrations: string[] = [];
  const notifications: string[] = [];
  const outcomes: string[] = [];
  const connector = commandTransportFailureConnector(attempts, notifications);
  const effects = {
    ...deliveryFixtureEffects(state, config),
    now: (): string => new Date(clock.nowMs).toISOString(),
    appendText: (_filePath: string, content: string): Promise<void> =>
      Promise.resolve().then(() => {
        outcomes.push(content);
      }),
    log: (message: string): void => {
      narrations.push(message);
    }
  };
  const operational = createOperationalState({
    kind: 'available',
    run: { runId: 'command-transport-retry', filePath: 'command-transport-retry.jsonl' },
    nextReferenceNumber: 1
  });
  const adopted = adoptedPairFixture(pair, state.phase, state.status);
  const options: WatchHostOptions = {
    execRoot: 'D:\\repo',
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'pause.flag'
  };
  const first = await runPairIteration(adopted, config, options, connector, effects, operational);
  const firstBench = operational.benched.get(pair.tabId);
  assert(first === 'stop', `expected initial command transport failure to bench, got ${first}`);
  assert(
    firstBench?.retryable === true && firstBench.retries === 0,
    `expected an unspent retryable command transport bench, got ${JSON.stringify(firstBench)}`
  );
  const headAtBench = firstBench.headAtBench;
  clock.nowMs += BENCH_RETRY_COOLDOWN_MS;
  const second = await runPairIteration(adopted, config, options, connector, effects, operational);
  const secondBench = operational.benched.get(pair.tabId);
  assert(second === 'stop', `expected the cooldown redispatch to re-bench on failure, got ${second}`);
  assert(
    secondBench?.retries === 1 &&
      secondBench.headAtBench === headAtBench &&
      secondBench.recordReason === 'command transport failure' &&
      secondBench.retryTerminal === undefined,
    `expected the spent budget and unchanged control head to survive re-bench, got ${JSON.stringify(secondBench)}`
  );
  const run = (): Promise<PairIterationResult> =>
    runPairIteration(adopted, config, options, connector, effects, operational);
  await assertCommandTransportTerminalSequence({
    run,
    advanceCooldown: (): void => {
      clock.nowMs += BENCH_RETRY_COOLDOWN_MS;
    },
    attempts,
    state,
    pair,
    narrations,
    notifications,
    outcomes,
    operational
  });
  await assertStagedDeliveryCompletesSpentBench(pair, config);
}

// The spent bench above is the livelock: the pane never started a turn because the driver's own
// prompt is still staged in its composer, so nothing will ever change the state the bench waits on.
// A connector that can name that staged text completes the delivery at the budget-spent decision,
// releasing the bench instead of terminalizing it as `retry-exhausted`.
async function assertStagedDeliveryCompletesSpentBench(
  pair: DiscoveredPair,
  config: IssuesOrchestrator
): Promise<void> {
  const state: DeliveryFixtureState = {
    phase: 'I-ready',
    status: statusFixture('implementation.execute'),
    artifacts: baseArtifactSources()
  };
  const clock = { nowMs: Date.parse('2026-07-28T12:00:00.000Z') };
  const attempts = { count: 0 };
  const narrations: string[] = [];
  const notifications: string[] = [];
  const outcomes: string[] = [];
  const completions: string[] = [];
  const connector = createTestConnector({
    ...commandTransportFailureConnector(attempts, notifications),
    completeStagedDelivery: (pane: PairPane): Promise<StagedDeliveryCompletion> =>
      Promise.resolve().then(() => {
        completions.push(pane.paneId);
        return pane.slot === 'b'
          ? { kind: 'submitted', action: 'implementation-execute', promptHead: '/consult-issue …' }
          : { kind: 'no-claim' };
      })
  });
  const effects = {
    ...deliveryFixtureEffects(state, config),
    now: (): string => new Date(clock.nowMs).toISOString(),
    appendText: (_filePath: string, content: string): Promise<void> =>
      Promise.resolve().then(() => {
        outcomes.push(content);
      }),
    log: (message: string): void => {
      narrations.push(message);
    }
  };
  const operational = createOperationalState({
    kind: 'available',
    run: { runId: 'staged-delivery-completion', filePath: 'staged-delivery-completion.jsonl' },
    nextReferenceNumber: 1
  });
  const adopted = adoptedPairFixture(pair, state.phase, state.status);
  const options: WatchHostOptions = {
    execRoot: 'D:\\repo',
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'pause.flag'
  };
  const run = (): Promise<PairIterationResult> =>
    runPairIteration(adopted, config, options, connector, effects, operational);
  assert((await run()) === 'stop', 'expected the initial transport failure to bench');
  for (let probe = 1; probe <= TRANSPORT_REPROBE_LIMIT; probe += 1) {
    clock.nowMs += BENCH_RETRY_COOLDOWN_MS;
    assert((await run()) === 'stop', `expected re-probe ${probe} to fail and re-bench`);
  }
  clock.nowMs += BENCH_RETRY_COOLDOWN_MS;
  const completed = await run();
  assert(completed === 'idle', `expected the staged-delivery completion pass to yield to the pane, got ${completed}`);
  assertStagedCompletionEvidence({ pair, operational, completions, outcomes, notifications, narrations });
}

function assertStagedCompletionEvidence(request: {
  readonly pair: DiscoveredPair;
  readonly operational: ReturnType<typeof createOperationalState>;
  readonly completions: readonly string[];
  readonly outcomes: readonly string[];
  readonly notifications: readonly string[];
  readonly narrations: readonly string[];
}): void {
  assert(request.completions.length > 0, 'expected the budget-spent decision to attempt staged-delivery completion');
  assert(
    request.operational.benched.get(request.pair.tabId) === undefined,
    'expected completing the staged delivery to release the spent bench'
  );
  assert(
    [
      request.outcomes.every((entry) => !entry.includes('retry-exhausted')),
      request.notifications.every((entry) => !entry.includes('Pair retry exhausted:'))
    ].every(Boolean),
    'expected the staged completion to replace the terminal retry-exhausted outcome'
  );
  assert(
    request.narrations.some(
      (message) =>
        message.includes('submitted staged implementation-execute text on slot b') &&
        message.includes('delivery completed after transport failure')
    ),
    `expected the staged-delivery completion to narrate its boundary, got ${request.narrations.join('|')}`
  );
}
