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
import { validateTemplates } from './prompt-templates';
import { createOperationalState } from './reconciliation-scheduler';
import type { DriveAction } from './reducer-model';
import { parseArtifactState } from './reducer-model';
import { completeArtifactSources, snapshotFixture, statusFixture, templateConfig } from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

type FidelityReproductionFixture = {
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

function fidelityReproductionFixture(pair: DiscoveredPair): FidelityReproductionFixture {
  const config = templateConfig();
  const status = statusFixture('fidelity.audit', undefined, {
    'implementation.position.a': 'complete',
    'implementation.position.b': 'complete',
    'implementation.rebuttal.round1.a': 'complete',
    'implementation.rebuttal.round1.b': 'complete',
    'implementation.synthesize': 'complete'
  });
  const state: DeliveryFixtureState = { phase: 'I-ready', status, artifacts: completeArtifactSources() };
  const diagnostics: DiagnosticsRun = { runId: 'fidelity-run', filePath: 'fidelity.jsonl' };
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
    run: () => runPairIteration(adopted, config, validateTemplates(config), options, connector, effects, operational)
  };
}

// W6: the incident-shaped reproduction runs one full implementation.synthesize -> fidelity.audit
// iteration with settled panes and asserts a truthful dispatch-started record, then replays it
// with the incident's owned bench and asserts the owned-pending suppression evidence.
export async function runFidelityAuditOutcomeReproduction(pair: DiscoveredPair): Promise<void> {
  const fixture = fidelityReproductionFixture(pair);
  await fixture.run();
  const outcomes = fixture.records
    .map((raw) => parseDiagnosticsRecord(raw, fixture.diagnostics.filePath))
    .filter((record) => 'kind' in record && record.kind === 'decision-outcome');
  assert(
    outcomes.some(
      (record) =>
        record.kind === 'decision-outcome' &&
        record.outcome === 'dispatch-started' &&
        record.actionId === 'fidelity-audit'
    ),
    `expected the full implementation.synthesize to fidelity.audit iteration to emit a truthful start, got ${fixture.records.join('|')}`
  );

  const action: DriveAction = {
    kind: 'standard',
    id: 'fidelity-audit',
    slot: 'a',
    semanticKey: 'fidelity_audit'
  };
  const key = benchStateKey({
    phase: fixture.state.phase,
    status: fixture.state.status,
    artifacts: parseArtifactState(fixture.state.artifacts, fixture.state.status),
    pair
  });
  const ownedBench: BenchRecord = {
    key,
    resume: benchResumeFingerprintFromAdopted(fixture.adopted),
    kind: 'state',
    headAtBench: 'a'.repeat(40),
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
    `expected the incident-shaped owned bench to suppress fidelity.audit with evidence, got ${holdResult}`
  );
}
