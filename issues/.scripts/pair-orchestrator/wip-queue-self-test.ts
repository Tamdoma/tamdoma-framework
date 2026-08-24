#!/usr/bin/env bun

import * as fs from 'fs';
import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector, HostEffects } from './connector-contract';
import { parseDiagnosticsRecord } from './diagnostics-rendering';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import type { DiagnosticsRun } from './driver-model';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { WatchHostOptions } from './iteration-context';
import { implementationFootprint } from './implementation-footprint';
import { releaseImplementationFootprint, writeImplementationFootprint } from './implementation-footprint-store';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { pairSnapshotFixture } from './endpoint-self-test-fixtures';
import { runPairIteration } from './pair-iteration';
import type { StartedDelivery } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { completeArtifactSources, statusFixture, templateConfig } from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

// Two issues whose implementations overlap. The owner is already repairing inside
// `pair-orchestrator`; the second issue reaches `implementation.execute` and must queue behind it
// with the narration the plan states, then dispatch once the owner's footprint is released.

const OWNER_TARGET = 'issue:owner';

const CONTESTED_PATH = 'issues/.scripts/pair-orchestrator/dispatch.ts';

const OVERLAPPING_PLAN = [
  '# Implementation Plan',
  '',
  '## Concrete Target Surfaces',
  '',
  `- \`${CONTESTED_PATH}\` - the dispatch path both issues edit.`,
  ''
].join('\n');

const EXECUTE_RECORDS = {
  'implementation.position.a': 'complete',
  'implementation.position.b': 'complete',
  'implementation.synthesize': 'complete'
} as const;

function fixtureEffects(state: DeliveryFixtureState, config: IssuesOrchestrator): HostEffects {
  const base = deliveryFixtureEffects(state, config);
  return {
    ...base,
    // The fixture repository holds the plan and the surface it names; nothing else resolves, which
    // is what keeps the derivation honest about what exists.
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve(filePath.endsWith('.md') || filePath.replace(/\\/g, '/').endsWith(CONTESTED_PATH))
  };
}

export function createDispatchingIterationConnector(
  pair: DiscoveredPair,
  submits: string[],
  notifications: string[] = []
): HerdrConnector {
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => pairSnapshotFixture(pair)),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        submits.push(pane.paneId);
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({ kind: 'started', started: startedDeliveryFixture(pending) })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => ({ kind: 'ended', ended: observedEndFixture(started) })),
    notify: (title: string): Promise<void> => Promise.resolve().then(() => void notifications.push(title))
  });
}

function submitCount(submits: readonly string[]): number {
  return submits.length;
}

export async function runWipQueueIterationSelfTest(root: string, pair: DiscoveredPair): Promise<void> {
  const cycle = createWipIterationFixture({ root, pair, ownerNextStep: 'repair.execute', runId: 'wip-cycle' });
  await assertCycleQueue(cycle, pair);
  releaseImplementationFootprint({
    controlRoot: root,
    targetKey: OWNER_TARGET,
    scope: 'standing',
    now: '2026-08-10T01:00:00.000Z'
  });
  await assertReleasedQueue(cycle, pair);
  await assertOrdinaryQueueHold(`${root}-ordinary`, pair);
  await assertParkedOwnerPassesThrough(`${root}-parked`, pair);
}

// The parked-owner deadlock: an issue parked pending an operator decision kept holding its
// footprint, so every waiter queued behind work that was by definition not running and the board
// reduced to one lane. A park releases the claim, so the waiter dispatches on its own pass.
async function assertParkedOwnerPassesThrough(root: string, pair: DiscoveredPair): Promise<void> {
  const fixture = createWipIterationFixture({
    root,
    pair,
    ownerNextStep: 'repair.execute',
    runId: 'wip-parked-owner',
    ownerParked: true
  });
  const dispatched = await fixture.run();
  assert(submitCount(fixture.submits) > 0, 'expected a waiter behind a parked owner to reach its pane');
  assert(
    fixture.operational.benched.get(pair.tabId)?.wipOwner === undefined,
    `expected no footprint queue behind a parked owner, got ${dispatched}`
  );
  assert(
    fixture.logs.every((message) => !message.includes('cycle-pending') && !message.includes('queued: shared')),
    `expected no queue narration behind a parked owner, got ${fixture.logs.join('|')}`
  );
}

type WipIterationFixture = {
  diagnostics: DiagnosticsRun;
  logs: string[];
  operational: ReturnType<typeof createOperationalState>;
  records: string[];
  run: () => Promise<string>;
  submits: string[];
};

function createWipIterationFixture(request: {
  root: string;
  pair: DiscoveredPair;
  ownerNextStep: 'repair.execute' | 'fidelity.audit';
  runId: string;
  ownerParked?: boolean;
}): WipIterationFixture {
  const { root, pair, ownerNextStep, runId } = request;
  writeOwnerFootprint(root, ownerNextStep, request.ownerParked ?? false);
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const status = statusFixture('implementation.execute', undefined, EXECUTE_RECORDS);
  const state: DeliveryFixtureState = {
    phase: 'I-ready',
    status,
    artifacts: { ...completeArtifactSources(), implementationPlan: OVERLAPPING_PLAN }
  };
  const submits: string[] = [];
  const logs: string[] = [];
  const records: string[] = [];
  const diagnostics: DiagnosticsRun = { runId, filePath: `${runId}.jsonl` };
  const effects = {
    ...fixtureEffects(state, config),
    appendText: (filePath: string, content: string): Promise<void> => {
      if (filePath === diagnostics.filePath) records.push(content.trim());
      return Promise.resolve();
    }
  };
  const operational = createOperationalState({ kind: 'available', run: diagnostics, nextReferenceNumber: 1 });
  const options: WatchHostOptions = {
    execRoot: root,
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'p.flag'
  };
  const adopted = adoptedPairFixture(pair, 'I-ready', status);
  const run = (): Promise<string> =>
    runPairIteration(
      adopted,
      config,
      options,
      createDispatchingIterationConnector(pair, submits),
      { ...effects, log: (message: string): void => void logs.push(message) },
      operational
    );
  return { diagnostics, logs, operational, records, run, submits };
}

function writeOwnerFootprint(root: string, nextStep: 'repair.execute' | 'fidelity.audit', parked: boolean): void {
  fs.mkdirSync(root, { recursive: true });
  writeImplementationFootprint({
    controlRoot: root,
    footprint: implementationFootprint({
      targetKey: OWNER_TARGET,
      origin: 'worktree-diff',
      planFingerprint: 'owner-plan',
      phase: 'C-fix',
      nextStep,
      parked,
      paths: [CONTESTED_PATH],
      separations: [],
      recordedAt: '2026-08-10T00:00:00.000Z'
    })
  });
}

async function assertCycleQueue(fixture: WipIterationFixture, pair: DiscoveredPair): Promise<void> {
  const queued = await fixture.run();
  assert(queued === 'stop', `expected the overlapping execute to queue, got ${queued}`);
  assert(submitCount(fixture.submits) === 0, 'expected a queued pass to touch no pane');
  const bench = fixture.operational.benched.get(pair.tabId);
  assert(bench?.wipOwner === OWNER_TARGET, `expected the bench to name the owner, got ${JSON.stringify(bench)}`);
  assert(
    fixture.logs.some((message) =>
      message.includes(
        `implementation cycle-pending: shared pair-orchestrator footprint is active in ${OWNER_TARGET} on ${CONTESTED_PATH}; cycle members:`
      )
    ),
    `expected cycle narration naming the owner and members, got ${fixture.logs.join('|')}`
  );
  assert(
    fixture.logs.some((message) => message.includes(`resumes when ${OWNER_TARGET} releases its footprint`)),
    'expected the bench to state a resume condition tied to the owner release'
  );
  const held = await fixture.run();
  const heldAgain = await fixture.run();
  assert(
    held === 'idle' && heldAgain === 'idle' && submitCount(fixture.submits) === 0,
    `expected the cycle queue to hold across repeat polls, got ${held}/${heldAgain}`
  );
  const cycleOutcomes = fixture.records
    .map((raw) => parseDiagnosticsRecord(raw, fixture.diagnostics.filePath))
    .filter((record) => 'kind' in record && record.kind === 'decision-outcome' && record.outcome === 'suppressed');
  assert(
    cycleOutcomes.length === 3 &&
      cycleOutcomes.every((record) => record.exitClass === 'cycle-pending' && record.reason === 'cycle-pending'),
    `expected every cycle poll to emit cycle-pending, got ${fixture.records.join('|')}`
  );
}

async function assertReleasedQueue(fixture: WipIterationFixture, pair: DiscoveredPair): Promise<void> {
  await fixture.run();
  assert(
    fixture.logs.some((message) => message.includes(`${OWNER_TARGET} released its footprint; resuming`)),
    'expected the release to narrate a resume'
  );
  assert(submitCount(fixture.submits) > 0, 'expected the released queue to reach the pane it was holding off');
  assert(
    fixture.operational.benched.get(pair.tabId)?.wipOwner === undefined,
    'expected the queued bench record to be retired on release'
  );
}

async function assertOrdinaryQueueHold(root: string, pair: DiscoveredPair): Promise<void> {
  const fixture = createWipIterationFixture({ root, pair, ownerNextStep: 'fidelity.audit', runId: 'wip-ordinary' });
  await fixture.run();
  await fixture.run();
  const outcomes = fixture.records
    .map((raw) => parseDiagnosticsRecord(raw, fixture.diagnostics.filePath))
    .filter((record) => 'kind' in record && record.kind === 'decision-outcome' && record.outcome === 'suppressed');
  assert(
    outcomes.length === 2 &&
      outcomes[0]?.exitClass === 'wip-queued' &&
      outcomes[0].reason.includes('shared pair-orchestrator footprint is active') &&
      outcomes[1]?.exitClass === 'wip-queued' &&
      outcomes[1].reason === 'wip-queued',
    `expected an ordinary WIP queue to keep reporting wip-queued on its repeat poll, got ${fixture.records.join('|')}`
  );
}
