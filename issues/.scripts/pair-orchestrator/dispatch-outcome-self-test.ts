#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import { parseDiagnosticsRecord } from './diagnostics-rendering';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import type { DiagnosticsRun } from './driver-model';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { WatchHostOptions } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { parseSnapshotEnvelope } from './pair-discovery';
import { runPairIteration } from './pair-iteration';
import type { BenchRecord, StartedDelivery } from './postcondition-policy';
import { benchResumeFingerprintFromAdopted, benchStateKey } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import type { DriveAction } from './reducer-model';
import { parseArtifactState } from './reducer-model';
import {
  baseArtifactSources,
  completeArtifactSources,
  snapshotFixture,
  statusFixture,
  templateConfig
} from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

type DispatchReproductionFixture = {
  config: IssuesOrchestrator;
  state: DeliveryFixtureState;
  diagnostics: DiagnosticsRun;
  records: string[];
  submitCount: () => number;
  adopted: ReturnType<typeof adoptedPairFixture>;
  operational: ReturnType<typeof createOperationalState>;
  options: WatchHostOptions;
  run: () => Promise<string>;
};

function dispatchReproductionFixture(pair: DiscoveredPair): DispatchReproductionFixture {
  const config = templateConfig();
  const status = statusFixture('implementation.execute', undefined, {
    'implementation.position.a': 'complete',
    'implementation.position.b': 'complete',
    'implementation.rebuttal.round1.a': 'complete',
    'implementation.rebuttal.round1.b': 'complete',
    'implementation.synthesize': 'complete'
  });
  const state: DeliveryFixtureState = { phase: 'I-ready', status, artifacts: completeArtifactSources() };
  const diagnostics: DiagnosticsRun = { runId: 'dispatch-run', filePath: 'dispatch.jsonl' };
  const records: string[] = [];
  let submits = 0;
  const connector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve(parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve('idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> => {
      submits += 1;
      return Promise.resolve(submittedPromptFixture(pane, text));
    },
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve({ kind: 'started', started: startedDeliveryFixture(pending) }),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve({ kind: 'ended', ended: observedEndFixture(started) }),
    notify: (): Promise<void> => Promise.resolve()
  });
  const baseEffects = deliveryFixtureEffects(state, config);
  const effects = {
    ...baseEffects,
    // The driver also appends completion-ledger rows through the same effect; only the
    // diagnostics run file carries the decision-outcome records this fixture asserts on.
    appendText: (filePath: string, content: string): Promise<void> => {
      if (filePath === diagnostics.filePath) records.push(content.trim());
      return Promise.resolve();
    }
  };
  const adopted = adoptedPairFixture(pair, 'I-ready', status);
  const operational = createOperationalState({ kind: 'available', run: diagnostics, nextReferenceNumber: 1 });
  const options: WatchHostOptions = {
    execRoot: 'D:\\repo',
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'pause.flag'
  };
  return {
    config,
    state,
    diagnostics,
    records,
    submitCount: () => submits,
    adopted,
    operational,
    options,
    run: () => runPairIteration(adopted, config, options, connector, effects, operational)
  };
}

// W6: the incident-shaped reproduction runs one full implementation.synthesize -> execution
// iteration with settled panes and asserts a truthful dispatch-started record, then replays it
// with the incident's owned bench and asserts the owned-pending suppression evidence. The incident
// was observed on `fidelity.audit`; that step is retired from dispatch (W3), so the same shape — a
// single-action serial step reached straight from the synthesis — is reproduced on the execution.
export async function runDispatchOutcomeReproduction(pair: DiscoveredPair): Promise<void> {
  const fixture = dispatchReproductionFixture(pair);
  await fixture.run();
  const outcomes = fixture.records
    .map((raw) => parseDiagnosticsRecord(raw, fixture.diagnostics.filePath))
    .filter((record) => 'kind' in record && record.kind === 'decision-outcome');
  assert(
    outcomes.some(
      (record) =>
        record.kind === 'decision-outcome' &&
        record.outcome === 'dispatch-started' &&
        record.actionId === 'implementation-execute'
    ),
    `expected the full implementation.synthesize to execution iteration to emit a truthful start, got ${fixture.records.join('|')}`
  );

  const action: DriveAction = {
    kind: 'standard',
    id: 'implementation-execute',
    slot: 'b',
    semanticKey: 'implementation_execute'
  };
  const key = benchStateKey({
    phase: fixture.state.phase,
    status: fixture.state.status,
    artifacts: parseArtifactState(fixture.state.artifacts, fixture.state.status),
    pair
  });
  const ownedBench: BenchRecord = {
    key,
    recordReason: 'owned fidelity audit',
    resume: benchResumeFingerprintFromAdopted(fixture.adopted),
    kind: 'state',
    headAtBench: 'ab'.repeat(20),
    retryable: false,
    benchedAt: 0,
    retries: 0,
    owner: action
  };
  fixture.operational.benched.set(pair.tabId, ownedBench);
  const beforeHoldSubmits = fixture.submitCount();
  const holdResult = await fixture.run();
  const holdOutcome = fixture.records
    .map((raw) => parseDiagnosticsRecord(raw, fixture.diagnostics.filePath))
    .find(
      (record) =>
        'kind' in record &&
        record.kind === 'decision-outcome' &&
        record.outcome === 'suppressed' &&
        record.exitClass === 'owned-pending'
    );
  assert(
    holdResult === 'idle' && fixture.submitCount() === beforeHoldSubmits && holdOutcome !== undefined,
    `expected the incident-shaped owned bench to suppress the execution with evidence, got ${holdResult}`
  );
  fixture.operational.benched.set(pair.tabId, { ...ownedBench, owner: undefined });
  assert((await fixture.run()) === 'idle', 'expected a non-retryable bench to terminalize as unavailable');
  for (let index = 0; index < 20; index += 1) assert((await fixture.run()) === 'idle', 'expected terminal hold');
  const unavailableOutcomes = fixture.records
    .map((raw) => parseDiagnosticsRecord(raw, fixture.diagnostics.filePath))
    .filter(
      (record) =>
        'kind' in record &&
        record.kind === 'decision-outcome' &&
        record.outcome === 'suppressed' &&
        record.exitClass === 'retry-unavailable'
    );
  assert(
    unavailableOutcomes.length === 1,
    `expected one retry-unavailable outcome across unchanged polls, got ${unavailableOutcomes.length}`
  );
}

export async function runDispatchBlockedNotificationCase(
  pair: DiscoveredPair,
  config: IssuesOrchestrator
): Promise<void> {
  const state: DeliveryFixtureState = {
    phase: 'I-ready',
    status: statusFixture('implementation.execute'),
    artifacts: baseArtifactSources()
  };
  const notifications: string[] = [];
  const outcomes: string[] = [];
  const connector = createTestConnector({
    snapshot: () => Promise.resolve(parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    waitForSettled: () => Promise.resolve('blocked'),
    submitPrompt: (pane, text) => Promise.resolve(submittedPromptFixture(pane, text)),
    observeStart: (pending) => Promise.resolve({ kind: 'started', started: startedDeliveryFixture(pending) }),
    observeEnd: (started) =>
      Promise.resolve({ kind: 'ended', ended: { ...observedEndFixture(started), settledStatus: 'blocked' } }),
    notify: (title, body) =>
      Promise.resolve().then(() => {
        notifications.push(`${title}|${body}`);
      })
  });
  const operational = createOperationalState({
    kind: 'available',
    run: { runId: 'dispatch-blocked', filePath: 'dispatch-blocked.jsonl' },
    nextReferenceNumber: 1
  });
  const adopted = adoptedPairFixture(pair, state.phase, state.status);
  const baseEffects = deliveryFixtureEffects(state, config);
  const controlHead = { value: 'ab'.repeat(20) };
  const effects = {
    ...baseEffects,
    execute: (request: Parameters<typeof baseEffects.execute>[0]) => {
      if (request.command === 'git' && request.args[0] === 'rev-parse')
        return Promise.resolve({ exitStatus: 0, stdout: `${controlHead.value}\n`, stderr: '' });
      if (request.command === 'git' && request.args[0] === 'diff')
        return Promise.resolve({
          exitStatus: 0,
          stdout: 'issues/.scripts/pair-orchestrator/pair-iteration-bench.ts\n',
          stderr: ''
        });
      return baseEffects.execute(request);
    },
    appendText: (_filePath: string, content: string): Promise<void> =>
      Promise.resolve().then(() => {
        outcomes.push(content);
      })
  };
  const options = {
    execRoot: 'D:\\repo',
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' as const },
    once: true,
    pauseFilePath: 'pause.flag'
  };
  const run = () => runPairIteration(adopted, config, options, connector, effects, operational);
  assert((await run()) === 'stop', 'blocked bench');
  for (let index = 0; index < 21; index += 1) assert((await run()) === 'idle', 'blocked hold');
  assert(outcomes.filter((entry) => entry.includes('retry-unavailable')).length === 1, 'one unavailable outcome');
  assert(
    notifications.filter((entry) => entry.startsWith('Pair retry unavailable:')).length === 1,
    'one retry-unavailable notification'
  );
  controlHead.value = 'cd'.repeat(20);
  assert((await run()) === 'stop', 'expected control-head advance to reverify and re-bench');
  const reverifiedBench = operational.benched.get(pair.tabId);
  assert(
    reverifiedBench?.recordReason === 'dispatch blocked' && reverifiedBench.retryTerminal === undefined,
    `expected same-key re-bench to retain reason and reset terminal disposition, got ${JSON.stringify(reverifiedBench)}`
  );
  state.artifacts = { ...state.artifacts, implementationB: completeArtifactSources().implementationB };
  assert((await run()) === 'stop', 'blocked retry');
  const notices = notifications.filter((entry) => entry.includes('Pair dispatch blocked:'));
  assert(
    notices.length === 2 && notices.every((entry) => entry.includes('implementation-execute')),
    `expected one blocked notice per state key with sorted action ids, got ${notices.join('|')}`
  );
}
