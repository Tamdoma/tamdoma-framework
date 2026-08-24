#!/usr/bin/env bun

import path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { VERIFICATION_DIRECTORY, verificationTargetSegment } from '../verification/verification-model';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import { loadPersistedOwnedBenches, persistOwnedBenches } from './bench-owner-store';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import { asArray, asObject, asString, parseJson, required } from './command-boundaries';
import type { HostEffects } from './connector-contract';
import { parseDiagnosticsRecord } from './diagnostics-rendering';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import type { DiagnosticsRun } from './driver-model';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { WatchHostOptions } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { parseSnapshotEnvelope } from './pair-discovery';
import { targetKey } from './lifecycle-boundary-codec';
import { runPairIteration } from './pair-iteration';
import { OWNED_BENCH_REOBSERVE_LIMIT } from './bench-owner-reobservation';
import type {
  BenchActionRef,
  BenchOwnerDelivery,
  BenchRecord,
  StartedDelivery,
  StartEvidence
} from './postcondition-policy';
import {
  benchActionRef,
  benchOwnerDelivery,
  benchResumeFingerprintFromAdopted,
  benchStateKey
} from './postcondition-policy';
import type { TranscriptBaseline } from './prompt-templates';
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
  files: Map<string, string>;
  directories: Map<string, readonly string[]>;
  warnings: string[];
  notifications: string[];
  effects: HostEffects;
  submitCount: () => number;
  observeEndCount: () => number;
  adopted: ReturnType<typeof adoptedPairFixture>;
  operational: ReturnType<typeof createOperationalState>;
  options: WatchHostOptions;
  run: () => Promise<string>;
};

type OwnedBenchFixture = BenchRecord & { owner: BenchActionRef };

type ReproductionCounters = { submits: number; endObservations: number };

function endedObservation(started: StartedDelivery): EndObservation {
  return { kind: 'ended', ended: observedEndFixture(started) };
}

function dispatchReproductionConnector(request: {
  counters: ReproductionCounters;
  notifications: string[];
  observeDeliveryEnd: (started: StartedDelivery) => EndObservation;
}): ReturnType<typeof createTestConnector> {
  const { counters, notifications, observeDeliveryEnd } = request;
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve(parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve('idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> => {
      counters.submits += 1;
      return Promise.resolve(submittedPromptFixture(pane, text));
    },
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve({ kind: 'started', started: startedDeliveryFixture(pending) }),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> => {
      counters.endObservations += 1;
      return Promise.resolve(observeDeliveryEnd(started));
    },
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push(`${title}|${body}`);
      })
  });
}

function dispatchReproductionFixture(
  pair: DiscoveredPair,
  observeDeliveryEnd: (started: StartedDelivery) => EndObservation = endedObservation
): DispatchReproductionFixture {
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
  const notifications: string[] = [];
  const counters: ReproductionCounters = { submits: 0, endObservations: 0 };
  const connector = dispatchReproductionConnector({ counters, notifications, observeDeliveryEnd });
  const baseEffects = deliveryFixtureEffects(state, config);
  const files = new Map<string, string>();
  // The base fixture has no directory surface at all — every path is either an artifact file or
  // absent — so a listing is always empty and always exists nowhere. The dispatch heartbeat reads a
  // directory, so a fixture that cannot hold one can only ever reproduce the absent case.
  const directories = new Map<string, readonly string[]>();
  const warnings: string[] = [];
  // The bench-owner store is written and re-read through these effects, so the fixture keeps a
  // file surface rather than discarding writes: a persisted store can be handed to the next
  // fixture the way a fresh driver run inherits it from disk.
  const effects: HostEffects = {
    ...baseEffects,
    // The driver also appends completion-ledger rows through the same effect; only the
    // diagnostics run file carries the decision-outcome records this fixture asserts on.
    appendText: (filePath: string, content: string): Promise<void> => {
      if (filePath === diagnostics.filePath) records.push(content.trim());
      return Promise.resolve();
    },
    readText: (filePath: string): Promise<string> => {
      const written = files.get(filePath);
      return written === undefined ? baseEffects.readText(filePath) : Promise.resolve(written);
    },
    fileExists: (filePath: string): Promise<boolean> =>
      files.has(filePath) || directories.has(filePath) ? Promise.resolve(true) : baseEffects.fileExists(filePath),
    listDirectory: (filePath: string): Promise<readonly string[]> => {
      const entries = directories.get(filePath);
      return entries === undefined ? baseEffects.listDirectory(filePath) : Promise.resolve(entries);
    },
    writeTextAtomic: (filePath: string, content: string): Promise<void> =>
      Promise.resolve().then(() => {
        files.set(filePath, content);
      }),
    warn: (message: string): void => {
      warnings.push(message);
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
    files,
    directories,
    warnings,
    notifications,
    effects,
    submitCount: () => counters.submits,
    observeEndCount: () => counters.endObservations,
    adopted,
    operational,
    options,
    run: () => runPairIteration(adopted, config, options, connector, effects, operational)
  };
}

function ownedBenchFixture(
  pair: DiscoveredPair,
  fixture: DispatchReproductionFixture
): BenchRecord & { owner: BenchActionRef } {
  const action: DriveAction = {
    kind: 'standard',
    id: 'implementation-execute',
    slot: 'b',
    semanticKey: 'implementation_execute'
  };
  return {
    key: benchStateKey({
      phase: fixture.state.phase,
      status: fixture.state.status,
      artifacts: parseArtifactState(fixture.state.artifacts, fixture.state.status),
      pair
    }),
    recordReason: 'owned fidelity audit',
    resume: benchResumeFingerprintFromAdopted(fixture.adopted),
    kind: 'state',
    headAtBench: 'ab'.repeat(20),
    retryable: false,
    benchedAt: 0,
    retries: 0,
    owner: benchActionRef(action),
    ownerSessionId: pair.slots.b.sessionId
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

  const ownedBench = ownedBenchFixture(pair, fixture);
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

  // P17: an owned bench whose dispatched session is gone must release — the dead session can never
  // retire the action — and re-dispatch to the slot's current session.
  fixture.operational.benched.set(pair.tabId, { ...ownedBench, ownerSessionId: 'session-replaced' });
  const beforeDeadOwnerSubmits = fixture.submitCount();
  await fixture.run();
  assert(
    fixture.submitCount() > beforeDeadOwnerSubmits,
    'expected a dead-owner bench to release and re-dispatch to the current session'
  );
}

function benchOwnerStorePath(fixture: DispatchReproductionFixture): string {
  return path.join(fixture.options.execRoot, 'issues', 'run', 'pair-orchestrator', 'benched-owners.json');
}

function readBenchOwnerStore(fixture: DispatchReproductionFixture): string {
  const raw = fixture.files.get(benchOwnerStorePath(fixture));
  assert(raw !== undefined, 'expected the owned-bench transition to write the store');
  return raw;
}

function persistedOwnerTabIds(fixture: DispatchReproductionFixture): readonly string[] {
  const storePath = benchOwnerStorePath(fixture);
  const store = asObject(parseJson(readBenchOwnerStore(fixture), storePath), storePath);
  return asArray(required(store, 'records', storePath), `${storePath}.records`).map((record, index) => {
    const field = `${storePath}.records[${index}]`;
    return asString(required(asObject(record, field), 'tabId', field), `${field}.tabId`);
  });
}

// A driver run that dies holding an owned bench must hand that memory to its successor, which is
// the whole double-dispatch cure: the successor recognizes the outstanding dispatch and holds
// instead of sending a second copy.
async function runInheritedOwnedBenchCase(
  pair: DiscoveredPair,
  source: DispatchReproductionFixture,
  ownedBench: BenchRecord & { owner: BenchActionRef }
): Promise<void> {
  const inherited = dispatchReproductionFixture(pair);
  inherited.files.set(benchOwnerStorePath(inherited), readBenchOwnerStore(source));
  await loadPersistedOwnedBenches(inherited.options.execRoot, inherited.effects, inherited.operational);
  const rehydrated = inherited.operational.benched.get(pair.tabId);
  assert(
    JSON.stringify(rehydrated) === JSON.stringify(ownedBench) && !inherited.operational.benched.has('tab-unowned'),
    `expected a fresh run to inherit exactly the owned bench, got ${JSON.stringify(rehydrated)}`
  );
  const beforeSubmits = inherited.submitCount();
  const result = await inherited.run();
  assert(
    result === 'idle' && inherited.submitCount() === beforeSubmits,
    `expected the inherited bench to suppress the re-dispatch, got ${result}`
  );
}

// A store the successor cannot read is discarded rather than trusted: inheriting a partially
// understood bench would hold a pair on a record no resume check can evaluate.
async function runUnreadableOwnerStoreCase(pair: DiscoveredPair, contents: string): Promise<void> {
  const fixture = dispatchReproductionFixture(pair);
  fixture.files.set(benchOwnerStorePath(fixture), contents);
  await loadPersistedOwnedBenches(fixture.options.execRoot, fixture.effects, fixture.operational);
  assert(
    fixture.operational.benched.size === 0 &&
      fixture.warnings.some((warning) => warning.includes('bench-owner-store-discarded')),
    `expected an unreadable store to warn and inherit nothing, got ${fixture.warnings.join('|')}`
  );
}

// An inherited bench naming a session the successor no longer has can never see its action retire,
// so it releases and re-dispatches instead of holding the pair for the rest of the run.
async function runInheritedReplacedSessionCase(
  pair: DiscoveredPair,
  ownedBench: BenchRecord & { owner: BenchActionRef }
): Promise<void> {
  const source = dispatchReproductionFixture(pair);
  source.operational.benched.set(pair.tabId, { ...ownedBench, ownerSessionId: 'session-replaced' });
  await persistOwnedBenches(source.options.execRoot, source.effects, source.operational);
  const replaced = dispatchReproductionFixture(pair);
  replaced.files.set(benchOwnerStorePath(replaced), readBenchOwnerStore(source));
  await loadPersistedOwnedBenches(replaced.options.execRoot, replaced.effects, replaced.operational);
  const beforeSubmits = replaced.submitCount();
  await replaced.run();
  assert(
    replaced.submitCount() > beforeSubmits && persistedOwnerTabIds(replaced).length === 0,
    'expected an inherited bench whose owner session was replaced to release, re-dispatch and clear the store'
  );
}

function ownerDeliveryFixture(
  pane: PairPane,
  startEvidence: StartEvidence,
  transcriptBaseline?: TranscriptBaseline
): BenchOwnerDelivery {
  return benchOwnerDelivery({
    kind: 'started',
    submission: { ...submittedPromptFixture(pane, 'implementation execute prompt').submission, transcriptBaseline },
    startEvidence
  });
}

// Every start evidence a dispatch can carry has to survive the store byte for byte, because the
// resume hands it straight back to `observeEnd`: a writer and parser that disagree on one variant
// makes that bench permanently inconclusive and its hold never ends.
async function runOwnerDeliveryRoundTripCase(pair: DiscoveredPair, ownedBench: OwnedBenchFixture): Promise<void> {
  const deliveries: readonly BenchOwnerDelivery[] = [
    ownerDeliveryFixture(pair.slots.b, { kind: 'pane-working' }),
    ownerDeliveryFixture(pair.slots.b, {
      kind: 'transcript-turn',
      turn: { sourcePath: 'transcript.jsonl', userLine: 12 }
    }),
    ownerDeliveryFixture(
      pair.slots.b,
      { kind: 'durable-outcome', reason: 'record-advance' },
      {
        sourcePath: 'transcript.jsonl',
        recordCount: 7
      }
    )
  ];
  const expected = deliveries.map((ownerDelivery, index) => ({
    ...ownedBench,
    ownerDelivery,
    ownerReobservations: index
  }));
  const source = dispatchReproductionFixture(pair);
  expected.forEach((record, index) => source.operational.benched.set(`tab-delivery-${index}`, record));
  await persistOwnedBenches(source.options.execRoot, source.effects, source.operational);
  const inherited = dispatchReproductionFixture(pair);
  inherited.files.set(benchOwnerStorePath(inherited), readBenchOwnerStore(source));
  await loadPersistedOwnedBenches(inherited.options.execRoot, inherited.effects, inherited.operational);
  expected.forEach((record, index) => {
    const loaded = inherited.operational.benched.get(`tab-delivery-${index}`);
    assert(
      JSON.stringify(loaded) === JSON.stringify(record),
      `expected ${record.ownerDelivery.startEvidence.kind} delivery to round-trip, got ${JSON.stringify(loaded)}`
    );
  });
  assert(inherited.warnings.length === 0, `expected no discard warning, got ${inherited.warnings.join('|')}`);
}

// The release ask 3 exists for: the dispatched pass is over, it recorded nothing, so the action is
// still pending in a live session and the hold would otherwise never end. Only the dispatch's own
// end observation can say so.
async function runReobservedEndReleasesCase(pair: DiscoveredPair, ownedBench: OwnedBenchFixture): Promise<void> {
  const fixture = dispatchReproductionFixture(pair);
  fixture.operational.benched.set(pair.tabId, {
    ...ownedBench,
    ownerDelivery: ownerDeliveryFixture(pair.slots.b, { kind: 'pane-working' })
  });
  const beforeSubmits = fixture.submitCount();
  await fixture.run();
  assert(
    fixture.submitCount() > beforeSubmits,
    'expected a re-observed end to release the owned bench and re-dispatch the pending action'
  );
}

// The exit class of every suppression emitted from `from` onward. A hold past the spent budget is
// otherwise indistinguishable from one still spending it — both idle, both re-bench, both take no
// reading — so the emitted rows are the only place the difference is observable.
function suppressedExitClasses(fixture: DispatchReproductionFixture, from: number): string[] {
  return fixture.records
    .slice(from)
    .map((raw) => parseDiagnosticsRecord(raw, fixture.diagnostics.filePath))
    .flatMap((record) =>
      'kind' in record && record.kind === 'decision-outcome' && record.outcome === 'suppressed'
        ? [record.exitClass]
        : []
    );
}

// The fail-closed half. An end that re-reads as unobserved proves nothing, so the bench holds, the
// attempt is spent, and the spent count reaches the store — a successor that restarted the budget
// would re-observe forever. Once the budget is spent the hold can no longer end on its own, so it
// has to stop reporting as ordinary waiting: the watchdog treats `owned-pending` repeats as benign.
async function runReobservedStallHoldsCase(pair: DiscoveredPair, ownedBench: OwnedBenchFixture): Promise<void> {
  const fixture = dispatchReproductionFixture(pair, (started) => ({
    kind: 'unobserved',
    started,
    settledStatus: 'idle'
  }));
  fixture.operational.benched.set(pair.tabId, {
    ...ownedBench,
    ownerDelivery: ownerDeliveryFixture(pair.slots.b, { kind: 'pane-working' })
  });
  const beforeSubmits = fixture.submitCount();
  assert((await fixture.run()) === 'idle', 'expected an unobserved re-observation to hold the bench');
  assert(
    fixture.operational.benched.get(pair.tabId)?.ownerReobservations === 1,
    'expected an inconclusive re-observation to spend exactly one attempt'
  );
  for (let spent = 1; spent < OWNED_BENCH_REOBSERVE_LIMIT; spent += 1) await fixture.run();
  const exhausted = fixture.observeEndCount();
  const spendingHolds = suppressedExitClasses(fixture, 0);
  const spentRecords = fixture.records.length;
  await fixture.run();
  assert(
    fixture.observeEndCount() === exhausted && fixture.submitCount() === beforeSubmits,
    'expected the spent budget to stop re-observing without ever re-dispatching'
  );
  assert(
    spendingHolds.length > 0 && spendingHolds.every((exitClass) => exitClass === 'owned-pending'),
    `expected every budget-spending hold to report owned-pending, got ${spendingHolds.join('|')}`
  );
  const exhaustedHolds = suppressedExitClasses(fixture, spentRecords);
  assert(
    exhaustedHolds.length === 1 && exhaustedHolds[0] === 'owned-unresolved',
    `expected the hold past the spent budget to report owned-unresolved, got ${exhaustedHolds.join('|')}`
  );
  assert(
    fixture.notifications.filter((entry) => entry.startsWith('Owned dispatch unresolved:')).length === 1,
    `expected exactly one unresolved-hold notification, got ${fixture.notifications.join('|')}`
  );
  const inherited = dispatchReproductionFixture(pair);
  inherited.files.set(benchOwnerStorePath(inherited), readBenchOwnerStore(fixture));
  await loadPersistedOwnedBenches(inherited.options.execRoot, inherited.effects, inherited.operational);
  assert(
    inherited.operational.benched.get(pair.tabId)?.ownerReobservations === OWNED_BENCH_REOBSERVE_LIMIT,
    'expected the spent re-observation budget to survive the run boundary'
  );
}

// Composed from the same primitives the driver composes it from rather than shared with it: a test
// that asks production where it looked cannot notice production looking in the wrong place.
function verificationDirectoryPath(fixture: DispatchReproductionFixture): string {
  return path.join(
    fixture.options.execRoot,
    ...VERIFICATION_DIRECTORY.split('/'),
    verificationTargetSegment(targetKey(fixture.adopted.target))
  );
}

// Every heartbeat case needs the same bench: dispatched, still pending, and an end observation that
// re-reads as unobserved forever. Without that the reading would resolve on its own and the
// heartbeat would never be consulted.
function unresolvableOwnedBenchFixture(
  pair: DiscoveredPair,
  ownedBench: OwnedBenchFixture
): DispatchReproductionFixture {
  const fixture = dispatchReproductionFixture(pair, (started) => ({
    kind: 'unobserved',
    started,
    settledStatus: 'idle'
  }));
  fixture.operational.benched.set(pair.tabId, {
    ...ownedBench,
    ownerDelivery: ownerDeliveryFixture(pair.slots.b, { kind: 'pane-working' })
  });
  return fixture;
}

// #32: a lane recording verifications is running, and the end observation cannot see that. t4K spent
// 90 minutes reported `owned-unresolved` while its pane wrote V-171 through V-176 — the directory
// listing the driver already takes was moving the whole time it was calling the dispatch dead.
async function runBeatingHeartbeatHoldsCase(pair: DiscoveredPair, ownedBench: OwnedBenchFixture): Promise<void> {
  const fixture = unresolvableOwnedBenchFixture(pair, ownedBench);
  const directory = verificationDirectoryPath(fixture);
  fixture.directories.set(directory, ['V-1.log']);
  // The first reading has nothing to compare against, so it records a count and still pays for an
  // end observation. That spent attempt is what makes the hold below mean something: an assertion
  // that the budget did not climb proves nothing unless this same bench just proved it could.
  assert((await fixture.run()) === 'idle', 'expected a baseline heartbeat reading to hold the bench');
  const baselineEnds = fixture.observeEndCount();
  const baseline = fixture.operational.benched.get(pair.tabId);
  assert(
    baseline?.ownerReobservations === 1 && baselineEnds > 0 && baseline.ownerHeartbeat === 1,
    `expected the first reading to record a baseline count and still spend an attempt, got ${JSON.stringify(baseline)}`
  );
  fixture.directories.set(directory, ['V-1.log', 'V-2.log']);
  assert((await fixture.run()) === 'idle', 'expected a beating heartbeat to hold the bench');
  const held = fixture.operational.benched.get(pair.tabId);
  assert(
    held?.ownerReobservations === 1 && fixture.observeEndCount() === baselineEnds,
    `expected a moved verification count to hold without spending a reading, got ${JSON.stringify(held)}`
  );
  assert(
    held?.ownerHeartbeat === 2,
    `expected the hold to carry the count it read into the store, got ${JSON.stringify(held)}`
  );
  // Movement, not growth. The journal reaper retires logs, so a shrinking directory is still the
  // tree changing under a live lane; reading that as silence would spend the budget on a working
  // pass, which is the failure this whole reading exists to stop.
  fixture.directories.set(directory, ['V-2.log']);
  assert((await fixture.run()) === 'idle', 'expected a shrinking verification directory to hold the bench');
  const shrunk = fixture.operational.benched.get(pair.tabId);
  assert(
    shrunk?.ownerReobservations === 1 && fixture.observeEndCount() === baselineEnds,
    `expected a shrinking verification count to count as beating, got ${JSON.stringify(shrunk)}`
  );
}

// The release `exhausted` could never make. A target that recorded nothing across the whole budget
// while its end stayed unobservable is not running, and that is positive evidence of death rather
// than the absence of evidence the fail-closed hold stands on.
async function runSilentHeartbeatReleasesCase(pair: DiscoveredPair, ownedBench: OwnedBenchFixture): Promise<void> {
  const fixture = unresolvableOwnedBenchFixture(pair, ownedBench);
  fixture.directories.set(verificationDirectoryPath(fixture), ['V-1.log']);
  const beforeSubmits = fixture.submitCount();
  for (let spent = 0; spent < OWNED_BENCH_REOBSERVE_LIMIT; spent += 1) await fixture.run();
  assert(
    fixture.submitCount() === beforeSubmits &&
      fixture.operational.benched.get(pair.tabId)?.ownerReobservations === OWNED_BENCH_REOBSERVE_LIMIT,
    'expected a silent heartbeat to spend the whole budget before releasing anything'
  );
  await fixture.run();
  assert(
    fixture.submitCount() > beforeSubmits,
    'expected an unchanged verification count across the whole budget to release and re-dispatch'
  );
}

// The contrast that makes the release safe: an absent directory is not a silent one. Reading "no
// evidence of life" as "evidence of death" would re-dispatch over live work an operator cannot get
// back, so the same run count with no directory at all must still reach the fail-closed hold.
async function runUnreadableHeartbeatHoldsCase(pair: DiscoveredPair, ownedBench: OwnedBenchFixture): Promise<void> {
  const fixture = unresolvableOwnedBenchFixture(pair, ownedBench);
  const beforeSubmits = fixture.submitCount();
  for (let spent = 0; spent < OWNED_BENCH_REOBSERVE_LIMIT; spent += 1) await fixture.run();
  const spentRecords = fixture.records.length;
  await fixture.run();
  const exhaustedHolds = suppressedExitClasses(fixture, spentRecords);
  assert(
    fixture.submitCount() === beforeSubmits,
    'expected an absent verification directory to hold rather than release on absence of evidence'
  );
  assert(
    exhaustedHolds.length === 1 && exhaustedHolds[0] === 'owned-unresolved',
    `expected the absent-directory hold past the budget to report owned-unresolved, got ${exhaustedHolds.join('|')}`
  );
}

// Measured on wR:p6D: a pi host was replaced in place, same pane id, fresh session at $0. That
// session's empty transcript re-observes as a completed turn, so identity — not the reading — has to
// be what refuses, or the bench releases onto a pass nobody has resumed yet.
async function runReplacedDeliverySessionHoldsCase(pair: DiscoveredPair, ownedBench: OwnedBenchFixture): Promise<void> {
  const fixture = dispatchReproductionFixture(pair);
  fixture.operational.benched.set(pair.tabId, {
    ...ownedBench,
    ownerDelivery: {
      ...ownerDeliveryFixture(pair.slots.b, { kind: 'pane-working' }),
      sessionId: 'delivery-session-replaced'
    }
  });
  const beforeSubmits = fixture.submitCount();
  const beforeEnds = fixture.observeEndCount();
  const result = await fixture.run();
  assert(
    result === 'idle' && fixture.submitCount() === beforeSubmits && fixture.observeEndCount() === beforeEnds,
    `expected a delivery naming a replaced session to hold without re-observing, got ${result}`
  );
}

export async function runBenchOwnerStorePersistenceCase(pair: DiscoveredPair): Promise<void> {
  const source = dispatchReproductionFixture(pair);
  const ownedBench = ownedBenchFixture(pair, source);
  source.operational.benched.set(pair.tabId, ownedBench);
  source.operational.benched.set('tab-unowned', { ...ownedBench, owner: undefined });
  await persistOwnedBenches(source.options.execRoot, source.effects, source.operational);
  const written = persistedOwnerTabIds(source);
  assert(
    written.length === 1 && written[0] === pair.tabId,
    `expected only the owned bench to persist, got ${written.join('|')}`
  );
  await runInheritedOwnedBenchCase(pair, source, ownedBench);
  await runUnreadableOwnerStoreCase(
    pair,
    JSON.stringify({ version: 1, records: [{ tabId: pair.tabId, key: ownedBench.key }] })
  );
  await runUnreadableOwnerStoreCase(pair, JSON.stringify({ version: 2, records: [] }));
  await runInheritedReplacedSessionCase(pair, ownedBench);
  await runOwnerDeliveryRoundTripCase(pair, ownedBench);
  await runReobservedEndReleasesCase(pair, ownedBench);
  await runReobservedStallHoldsCase(pair, ownedBench);
  await runBeatingHeartbeatHoldsCase(pair, ownedBench);
  await runSilentHeartbeatReleasesCase(pair, ownedBench);
  await runUnreadableHeartbeatHoldsCase(pair, ownedBench);
  await runReplacedDeliverySessionHoldsCase(pair, ownedBench);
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
