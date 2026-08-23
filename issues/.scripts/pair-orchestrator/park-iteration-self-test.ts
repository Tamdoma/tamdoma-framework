#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import { parseDiagnosticsRecord, renderNarration } from './diagnostics-rendering';
import type { DiagnosticsRun } from './driver-model';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { SessionSnapshot } from './command-boundaries';
import type { WatchHostOptions } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { DiscoveredPair } from './pair-discovery';
import { pairSnapshotFixture } from './endpoint-self-test-fixtures';
import { runPairIteration } from './pair-iteration';
import type { PairIterationResult } from './iteration-context';
import { createOperationalState } from './reconciliation-scheduler';
import {
  completeArtifactSources,
  completeRecords,
  openedBlockFixture,
  statusFixtureV3,
  templateConfig
} from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

function parkedGateNarration(pair: DiscoveredPair): string {
  return renderNarration({
    channel: 'log',
    kind: 'gate',
    target: pair.label,
    reason: 'parked: operator scope'
  });
}

function countParkedOutcomes(records: readonly string[], filePath: string): number {
  return records
    .map((raw) => parseDiagnosticsRecord(raw, filePath))
    .filter(
      (record) =>
        'kind' in record &&
        record.kind === 'decision-outcome' &&
        record.exitClass === 'parked' &&
        record.outcome === 'suppressed'
    ).length;
}

export async function runParkIterationSelfTest(pair: DiscoveredPair): Promise<void> {
  const config: IssuesOrchestrator = templateConfig();
  const status = statusFixtureV3(
    'block.resolve',
    [
      openedBlockFixture(
        'park-block',
        { kind: 'operator-decision', necessity: 'operator scope' },
        'implementation.execute',
        'b'
      )
    ],
    undefined,
    completeRecords()
  );
  const state: DeliveryFixtureState = { phase: 'I-ready', status, artifacts: completeArtifactSources() };
  const diagnostics: DiagnosticsRun = { runId: 'park-run', filePath: 'park.jsonl' };
  const records: string[] = [];
  const narrations: string[] = [];
  let notifications = 0;
  const baseEffects = deliveryFixtureEffects(state, config);
  const effects = {
    ...baseEffects,
    appendText: (filePath: string, content: string): Promise<void> => {
      if (filePath === diagnostics.filePath) records.push(content.trim());
      return Promise.resolve();
    },
    log: (message: string): void => void narrations.push(message),
    warn: (message: string): void => void narrations.push(message)
  };
  const connector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve(pairSnapshotFixture(pair)),
    notify: (): Promise<void> => {
      notifications += 1;
      return Promise.resolve();
    }
  });
  const adopted = adoptedPairFixture(pair, 'I-ready', status);
  const operational = createOperationalState({ kind: 'available', run: diagnostics, nextReferenceNumber: 1 });
  const options: WatchHostOptions = {
    execRoot: 'D:/repo',
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'pause.flag'
  };
  const run = (): Promise<PairIterationResult> =>
    runPairIteration(adopted, config, options, connector, effects, operational);

  assert((await run()) === 'stop', 'expected the integrated park resolution path to stop');
  const firstBench = operational.benched.get(pair.tabId);
  assert(firstBench !== undefined, 'expected the parked target to retain its bench record');
  assert(
    narrations.length === 1 && narrations[0] === parkedGateNarration(pair),
    `expected the one park narration to be the notifyOnce gate narration, got ${JSON.stringify(narrations)}`
  );
  assert(notifications === 1, `expected one park notification, got ${notifications}`);
  assert(
    firstBench.retryable === false && [...operational.benched.values()].every((record) => record.retryable === false),
    'expected the parked bench to remain non-retryable'
  );
  assert(
    countParkedOutcomes(records, diagnostics.filePath) === 1,
    `expected one parked suppressed outcome, got ${records.join('|')}`
  );

  assert((await run()) === 'idle', 'expected repeated parked evaluation to remain benched');
  assert(notifications === 1, `expected repeated park evaluation not to notify again, got ${notifications}`);
  assert(narrations.length === 1, `expected repeated park evaluation not to narrate again, got ${narrations.length}`);
  assert(
    countParkedOutcomes(records, diagnostics.filePath) === 1,
    'expected repeated parked evaluation not to duplicate the parked outcome'
  );
}
