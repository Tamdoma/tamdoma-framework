#!/usr/bin/env bun

import { isActionTelemetryFilePath } from './action-telemetry-model';
import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import { renderPairFile } from './adoption-lock-policy';
import type { AgentStatus, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from './command-boundaries';
import { asObject, parseJson } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { inFlightEndpoint, setInFlightDescriptor } from './delivery-context';
import { appendSnapshotPair, sampleSeriesPairTarget } from './delivery-repair-self-test';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import {
  PAIR_INVARIANT_DIAGNOSTICS_KEYS,
  assertPairInvariantDiagnostics,
  assertSinglePairInvariantBench,
  pairInvariantErrorFixture,
  parsePairInvariantRecord
} from './diagnostics-self-test-fixtures';
import type { PairInvariantBoundary, SuppressedDiagnosticsRecord } from './driver-model';
import { inFlightDescriptorFixture } from './endpoint-self-test-fixtures';
import { runDeclaredPairIteration } from './failure-recovery';
import {
  boundLayoutFixture,
  boundPairFileFixture,
  emptyComposerFixture,
  paneListFixture
} from './pair-binding-self-test';
import type { PairPane } from './pair-discovery';
import { discoverPairs, parseSnapshotEnvelope } from './pair-discovery';
import { runAutomaticAdoption } from './reconciliation-contract';
import {
  createPairReconciliationScheduler,
  drainPairReconciliations,
  schedulePairReconciliations
} from './reconciliation-scheduler';
import { fixtureSnapshotRecord, snapshotFixture } from './self-test-fixtures';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, createTestConnector } from './test-harness';

function enableInvariantDiagnostics(operational: OperationalState, suffix: string): void {
  operational.narration.diagnostics = {
    kind: 'available',
    run: {
      runId: `20260731T120000000Z-${suffix}`,
      filePath: `D:\\repo\\issues\\run\\pair-orchestrator\\${suffix}.jsonl`
    },
    nextReferenceNumber: 1
  };
}

function invariantCaptureEffects(effects: HostEffects, appends: string[], narrations: string[]): HostEffects {
  return {
    ...effects,
    // Diagnostics records only; the token ledger and action telemetry appends are separate
    // instrumentation.
    appendText: (filePath, content): Promise<void> =>
      Promise.resolve().then(() => {
        if (filePath.endsWith('.jsonl') && !isActionTelemetryFilePath(filePath)) appends.push(content.trim());
      }),
    log: (message): void => {
      narrations.push(message);
    },
    warn: (message): void => {
      narrations.push(message);
    }
  };
}

export function assertPairInvariantBoundaryEvents(request: {
  appends: readonly string[];
  narrations: readonly string[];
  boundary: PairInvariantBoundary;
  message: string;
  tabId: string;
  target: string;
}): void {
  const invariantAppends = request.appends.filter((entry) => entry.includes('"pair-invariant"'));
  assert(invariantAppends.length === 1, `expected one invariant diagnostics append, got ${request.appends.join('|')}`);
  const keys = Object.keys(asObject(parseJson(invariantAppends[0], 'invariant diagnostics'), 'invariant diagnostics'));
  assert(
    keys.join('|') === PAIR_INVARIANT_DIAGNOSTICS_KEYS.join('|'),
    `expected invariant diagnostics exact keys, got ${keys.join('|')}`
  );
  const invariantRecord = parsePairInvariantRecord(invariantAppends[0], 'invariant diagnostics');
  assertPairInvariantDiagnostics(invariantRecord, request);
  assert(
    request.narrations.some(
      (entry) =>
        entry.includes('pair-invariant') &&
        entry.includes(request.boundary) &&
        entry.includes(request.message) &&
        entry.includes(`diag=${invariantRecord.reference}`)
    ),
    `expected invariant narration with boundary, original message, and diagnostics reference, got ${request.narrations.join('|')}`
  );
}

export async function runDeclaredPairInvariantSelfTest(): Promise<void> {
  const target = sampleSeriesPairTarget();
  const pairFile = boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });
  const pairPath = path.join(target.controlRoot, target.pairFilePath);
  const harness = createRunIterationHarness();
  const appends: string[] = [];
  const narrations: string[] = [];
  const effects: HostEffects = {
    ...invariantCaptureEffects(harness.effects, appends, narrations),
    readText: (filePath): Promise<string> =>
      Promise.resolve().then(() =>
        filePath === pairPath ? renderPairFile(pairFile) : harness.effects.readText(filePath)
      ),
    fileExists: (filePath): Promise<boolean> =>
      Promise.resolve().then(() => filePath === pairPath || harness.effects.fileExists(filePath)),
    writeTextAtomic: (): Promise<void> => Promise.resolve().then(() => undefined)
  };
  enableInvariantDiagnostics(harness.operational, 'declared');
  const invariant = pairInvariantErrorFixture('declared invariant exploded');
  let submits = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() => paneListFixture({ pairFile, execRoot: 'D:\\repo' })),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => boundLayoutFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' })),
    readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
    sendText: (): Promise<void> => Promise.resolve().then(() => undefined),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        submits += 1;
        throw invariant;
      }),
    observeStart: (): Promise<StartObservation> =>
      Promise.resolve().then(() => {
        throw new Error('declared invariant must not observe start');
      }),
    observeEnd: (): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        throw new Error('declared invariant must not observe end');
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const result = await runDeclaredPairIteration({
    target,
    pairPath,
    pairFile,
    panes: paneListFixture({ pairFile, execRoot: 'D:\\repo' }),
    layouts: new Map([['tab-1', boundLayoutFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' })]]),
    config: harness.config,
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational
  });
  assert(
    result === 'stop' && submits === 1,
    `expected declared invariant containment, got result=${result} submits=${submits}`
  );
  assertSinglePairInvariantBench(harness.operational, {
    tabId: 'tab-1',
    boundary: 'runDeclaredPairIteration',
    message: invariant.message
  });
  assertPairInvariantBoundaryEvents({
    appends,
    narrations,
    boundary: 'runDeclaredPairIteration',
    message: invariant.message,
    tabId: 'tab-1',
    target: 'series:series:sample'
  });
}

export async function runAutomaticAdoptionInvariantSelfTest(): Promise<void> {
  const snapshot = parseSnapshotEnvelope(JSON.stringify(snapshotFixture()));
  const harness = createRunIterationHarness();
  enableInvariantDiagnostics(harness.operational, 'auto');
  const appends: string[] = [];
  const narrations: string[] = [];
  const effects = invariantCaptureEffects(harness.effects, appends, narrations);
  const invariant = pairInvariantErrorFixture('automatic invariant exploded');
  let submits = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        submits += 1;
        throw invariant;
      }),
    observeStart: (): Promise<StartObservation> =>
      Promise.resolve().then(() => {
        throw new Error('automatic invariant must not observe start');
      }),
    observeEnd: (): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        throw new Error('automatic invariant must not observe end');
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const request = {
    config: harness.config,
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational,
    snapshot,
    excludedTabIds: new Set<string>()
  };
  const outcome = await runAutomaticAdoption(request);
  assert(
    outcome === 'stop' && submits === 1,
    `expected automatic invariant containment, got outcome=${outcome} submits=${submits}`
  );
  const firstBench = assertSinglePairInvariantBench(harness.operational, {
    tabId: 'tab-1',
    boundary: 'runAutomaticAdoption',
    message: invariant.message
  });
  assertPairInvariantBoundaryEvents({
    appends,
    narrations,
    boundary: 'runAutomaticAdoption',
    message: invariant.message,
    tabId: 'tab-1',
    target: 'series:series:sample'
  });
  const latched = await runAutomaticAdoption(request);
  assert(
    latched === 'idle' && submits === 1 && appends.length === 1,
    `expected unchanged invariant bench to stay latched, got outcome=${latched} submits=${submits} appends=${appends.length}`
  );
  assert(
    harness.operational.benched.get('tab-1') === firstBench,
    'expected unchanged invariant state to preserve the original latched bench record'
  );
}

function assertAdmissionHoldRoute(request: {
  appends: readonly string[];
  notifications: number;
  operational: OperationalState;
  outcomes: readonly string[];
  route: 'automatic' | 'declared';
}): void {
  const records = request.appends
    .map((entry) => JSON.parse(entry) as SuppressedDiagnosticsRecord)
    .filter((record) => record.kind === 'decision-outcome' && record.classification === 'pair-evidence-absent');
  assert(
    request.outcomes.join('|') === 'idle|idle',
    `expected repeated ${request.route} admission holds to return idle, got ${request.outcomes.join('|')}`
  );
  assert(
    records.length === 2 && records.map((record) => record.repeatCount).join('|') === '1|2',
    `expected ${request.route} admission records with counts 1 then 2, got ${request.appends.join('|')}`
  );
  assert(
    records.every((record) => record.exitClass === 'auto-hold' && record.classification === 'pair-evidence-absent'),
    `expected ${request.route} admission records to retain auto-hold classification`
  );
  assert(
    request.notifications === 1 && request.operational.benched.size === 0,
    `expected ${request.route} notify-once without benching, got notifications=${request.notifications} benches=${request.operational.benched.size}`
  );
}

export async function runAutomaticAdmissionHoldSelfTest(): Promise<void> {
  const snapshot = parseSnapshotEnvelope(JSON.stringify(snapshotFixture()));
  const pair = discoverPairs(snapshot, 'D:\\repo', 'workspace-1')[0];
  const harness = createRunIterationHarness();
  enableInvariantDiagnostics(harness.operational, 'automatic-admission-hold');
  setInFlightDescriptor(harness.operational, inFlightDescriptorFixture(inFlightEndpoint('b', pair.slots.b)));
  const appends: string[] = [];
  const narrations: string[] = [];
  const effects = invariantCaptureEffects(harness.effects, appends, narrations);
  let notifications = 0;
  const connector = createTestConnector({
    snapshot: () => Promise.resolve(snapshot),
    waitForSettled: () => Promise.resolve('idle'),
    submitPrompt: () => Promise.reject(new Error('admission hold must refuse before submit')),
    observeStart: () => Promise.reject(new Error('admission hold must refuse before observeStart')),
    observeEnd: () => Promise.reject(new Error('admission hold must refuse before observeEnd')),
    notify: () =>
      Promise.resolve().then(() => {
        notifications += 1;
      })
  });
  const request = {
    config: harness.config,
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational,
    snapshot,
    excludedTabIds: new Set<string>()
  };
  const outcomes = [await runAutomaticAdoption(request), await runAutomaticAdoption(request)];
  assertAdmissionHoldRoute({ appends, notifications, operational: harness.operational, outcomes, route: 'automatic' });
}

export async function runDeclaredAdmissionHoldSelfTest(): Promise<void> {
  const target = sampleSeriesPairTarget();
  const pairFile = boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });
  const pairPath = path.join(target.controlRoot, target.pairFilePath);
  const snapshot = parseSnapshotEnvelope(JSON.stringify(snapshotFixture()));
  const pair = discoverPairs(snapshot, 'D:\\repo', 'workspace-1')[0];
  const harness = createRunIterationHarness();
  enableInvariantDiagnostics(harness.operational, 'declared-admission-hold');
  setInFlightDescriptor(harness.operational, inFlightDescriptorFixture(inFlightEndpoint('b', pair.slots.b)));
  const appends: string[] = [];
  const narrations: string[] = [];
  const effects: HostEffects = {
    ...invariantCaptureEffects(harness.effects, appends, narrations),
    readText: (filePath) =>
      Promise.resolve().then(() =>
        filePath === pairPath ? renderPairFile(pairFile) : harness.effects.readText(filePath)
      ),
    fileExists: (filePath) =>
      Promise.resolve().then(() => filePath === pairPath || harness.effects.fileExists(filePath)),
    writeTextAtomic: () => Promise.resolve()
  };
  let notifications = 0;
  const connector = createTestConnector({
    snapshot: () => Promise.resolve(snapshot),
    listPanes: () => Promise.resolve(paneListFixture({ pairFile, execRoot: 'D:\\repo' })),
    layout: () => Promise.resolve(boundLayoutFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' })),
    readPane: () => Promise.resolve(emptyComposerFixture()),
    sendText: () => Promise.resolve(),
    sendKeys: () => Promise.resolve(),
    waitForSettled: () => Promise.resolve('idle'),
    submitPrompt: () => Promise.reject(new Error('admission hold must refuse before submit')),
    observeStart: () => Promise.reject(new Error('admission hold must refuse before observeStart')),
    observeEnd: () => Promise.reject(new Error('admission hold must refuse before observeEnd')),
    notify: () =>
      Promise.resolve().then(() => {
        notifications += 1;
      })
  });
  const request = {
    target,
    pairPath,
    pairFile,
    panes: paneListFixture({ pairFile, execRoot: 'D:\\repo' }),
    layouts: new Map([['tab-1', boundLayoutFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' })]]),
    config: harness.config,
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational
  };
  const outcomes = [await runDeclaredPairIteration(request), await runDeclaredPairIteration(request)];
  assertAdmissionHoldRoute({ appends, notifications, operational: harness.operational, outcomes, route: 'declared' });
}

export async function runWakeSchedulerInvariantSelfTest(): Promise<void> {
  const fixture = snapshotFixture();
  appendSnapshotPair({
    record: fixtureSnapshotRecord(fixture),
    tabId: 'tab-3',
    label: 'second',
    left: { paneId: 'pane-d', runtime: 'claude' },
    right: { paneId: 'pane-e', runtime: 'pi', status: 'done' }
  });
  const snapshot = parseSnapshotEnvelope(JSON.stringify(fixture));
  let siblingCompleted = false;
  const harness = createRunIterationHarness(undefined, (): boolean => siblingCompleted);
  const config: IssuesOrchestrator = { ...harness.config, context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  enableInvariantDiagnostics(harness.operational, 'wake');
  const appends: string[] = [];
  const narrations: string[] = [];
  const effects = invariantCaptureEffects(harness.effects, appends, narrations);
  const invariant = pairInvariantErrorFixture('wake invariant exploded');
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        if (pane.paneId === 'pane-b') throw invariant;
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: startedDeliveryFixture(pending)
      })),
    observeEnd: (started): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        if (started.submission.pane.paneId === 'pane-e') siblingCompleted = true;
        return { kind: 'ended', ended: observedEndFixture(started) };
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const scheduler = createPairReconciliationScheduler();
  schedulePairReconciliations(
    {
      config,
      options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      connector,
      effects,
      operational: harness.operational,
      snapshot
    },
    scheduler
  );
  const outcome = await drainPairReconciliations(scheduler);
  assert(
    outcome === 'progress' && siblingCompleted,
    `expected wake scheduler sibling progress after invariant containment, got outcome=${outcome} sibling=${siblingCompleted}`
  );
  assertSinglePairInvariantBench(harness.operational, {
    tabId: 'tab-1',
    boundary: 'schedulePairReconciliations',
    message: invariant.message
  });
  assert(!harness.operational.benched.has('tab-3'), 'expected healthy wake sibling not to be benched');
  assertPairInvariantBoundaryEvents({
    appends,
    narrations,
    boundary: 'schedulePairReconciliations',
    message: invariant.message,
    tabId: 'tab-1',
    target: 'series:series:sample'
  });
}
