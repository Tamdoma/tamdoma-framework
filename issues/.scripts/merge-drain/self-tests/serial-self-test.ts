#!/usr/bin/env bun

import type { MergeDrainNarrationEvent } from '../herdr-boundaries';
import { compareLaneRestoration, drainMergeLane } from '../merge-lane';
import { fakeDrainEffects, fixtureDrainRequest } from '../merge-drain-fixtures';
import { assert, assertRejects, baseEvidence, fixtureSeries, fixtureStandalone } from '../repository-effects';

async function runSuccessfulSerialSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);
  const serial = fakeDrainEffects(root, [first, second]);
  serial.connector.onClear = () => {
    serial.connector.snapshotState = {
      ...serial.connector.snapshotState,
      agents: [{ ...serial.connector.snapshotState.agents[0], sessionId: 'fixture-session-after-clear' }]
    };
  };
  const narration: MergeDrainNarrationEvent[] = [];
  serial.effects.narrate = (event) => narration.push(event);
  const result = await drainMergeLane(fixtureDrainRequest('serial'), serial.effects);
  assert(
    result.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') ===
      'merged:issue:first|merged:issue:second',
    'expected serial drain completion'
  );
  assert(
    narration.map((event) => event.event).join('|') ===
      'frozen-manifest|merger-identity|target-start|target-outcome|target-reap|target-start|target-outcome|target-reap|final-report',
    'expected typed narration order with final report'
  );
  const firstComplete = serial.connector.events.indexOf('complete:issue:first');
  const secondPrompt = serial.connector.events.findIndex((event) => event.includes('issues/open/second'));
  assert(firstComplete !== -1 && secondPrompt > firstComplete, 'expected second prompt only after first completion');
  assert(
    serial.connector.events.filter((event) => event === 'clear').length === 2,
    'expected clear after every completed target including the final one'
  );
  assert(
    serial.fakeEvents.filter((event) => event.startsWith('reap:')).join('|') === 'reap:issue:first|reap:issue:second',
    'expected each merged outcome to be recorded before target reap and clear'
  );
  assert(
    serial.connector.snapshotState.agents[0].sessionId === 'fixture-session-after-clear' &&
      serial.connector.promptTargets.join('|') === 'm|m',
    'expected clear session rollover to retain one validated pane for the full release'
  );
  assert(
    serial.connector.events.every(
      (event, index) => event !== 'wait' || serial.connector.events[index + 1] === 'snapshot'
    ),
    'expected a fresh authoritative snapshot immediately after every settle wait'
  );
  assert(serial.lockOwners()[0].mergerId === 'm', 'expected explicit selection in lock metadata');
  assert(serial.released(), 'expected lock release after completed drain');
}

async function runRestorationMismatchSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);
  const fixture = fakeDrainEffects(root, [first, second]);
  fixture.effects.checkRestoration = (target, baseline) =>
    compareLaneRestoration(baseline, { ...baseline, head: 'advanced', stagedDiff: 'foreign change' });
  await assertRejects(
    () => drainMergeLane(fixtureDrainRequest('merged-foreign-mismatch'), fixture.effects).then(() => undefined),
    'restoration-failed'
  );
  assert(
    fixture.connector.events.filter((event) => event.startsWith('prompt:')).length === 1 &&
      !fixture.connector.events.some((event) => event.includes('issues/open/second')),
    'expected changed foreign dirt to stop before the next prompt'
  );
  assert(
    fixture.fakeEvents.every((event) => !event.startsWith('reap:')),
    'expected restoration failure to invoke no target reap'
  );
}

async function runDriftAbsorptionSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);
  const drift = fakeDrainEffects(root, [first, second]);
  drift.mergedTargets.add(first.target.identity);
  const result = await drainMergeLane(fixtureDrainRequest('drift'), drift.effects);
  assert(
    result.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') ===
      'absorbed:issue:first|merged:issue:second',
    'expected proven drift absorption without re-dispatch'
  );
  assert(
    drift.connector.events.filter((event) => event.startsWith('prompt:')).length === 1,
    'expected absorbed target never to be prompted'
  );
  assert(
    drift.fakeEvents.filter((event) => event.startsWith('reap:')).join('|') === 'reap:issue:first|reap:issue:second' &&
      !drift.fakeEvents.includes('restoration-check:issue:first'),
    'expected absorbed success to reap without restoration and dispatched success to reap once'
  );
}

async function runSuccessShapeRoutingSelfTests(root: string): Promise<void> {
  const cases = [
    { shape: 'standalone' as const, queued: fixtureStandalone('shape-standalone', 1_000) },
    { shape: 'series-retained' as const, queued: fixtureSeries('suite', 'shape-retained', 0, 1_000) },
    { shape: 'series-retired' as const, queued: fixtureSeries('suite', 'shape-retired', 1, 1_000) }
  ];
  for (const route of ['dispatched', 'absorbed'] as const) {
    for (const item of cases) {
      const fixture = fakeDrainEffects(root, [item.queued]);
      fixture.effects.classify = (target) =>
        fixture.mergedTargets.has(target.identity)
          ? { outcome: 'success', shape: item.shape, evidence: baseEvidence() }
          : { outcome: 'unproven', shape: 'partial', evidence: baseEvidence() };
      if (route === 'absorbed') fixture.mergedTargets.add(item.queued.target.identity);
      const result = await drainMergeLane(fixtureDrainRequest(`${route}-${item.shape}`), fixture.effects);
      assert(
        result.outcomes[0]?.outcome === (route === 'absorbed' ? 'absorbed' : 'merged') &&
          fixture.fakeEvents.filter((event) => event === `reap:${item.queued.target.identity}`).length === 1,
        `expected ${route} ${item.shape} success to invoke target reap exactly once`
      );
    }
  }
}

async function runTargetReapOutcomeSelfTests(root: string): Promise<void> {
  const target = fixtureStandalone('reap-veto', 1_000);
  const veto = fakeDrainEffects(root, [target]);
  veto.effects.reapTarget = () => ({
    outcome: 'retained',
    target: { target: 'issue', slug: 'reap-veto' },
    reason: 'caller-self-reference'
  });
  const result = await drainMergeLane(fixtureDrainRequest('reap-veto'), veto.effects);
  assert(result.outcomes[0]?.outcome === 'merged', 'expected a typed target reap veto to preserve merged outcome');

  const failure = fakeDrainEffects(root, [fixtureStandalone('reap-failure', 1_000)]);
  const narration: MergeDrainNarrationEvent[] = [];
  failure.effects.narrate = (event) => narration.push(event);
  failure.effects.reapTarget = () => {
    throw new Error('close boundary status=7 stdout=out stderr=err');
  };
  await assertRejects(
    () => drainMergeLane(fixtureDrainRequest('reap-failure'), failure.effects).then(() => undefined),
    'close boundary status=7 stdout=out stderr=err'
  );
  assert(
    narration.some((event) => event.event === 'target-outcome' && event.outcome.outcome === 'merged') &&
      !failure.connector.events.includes('clear'),
    'expected boundary failure to propagate after the merged outcome was recorded and before clear'
  );
}

async function runRetrySelfTests(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const retry = fakeDrainEffects(root, [first]);
  retry.connector.promptFailures = 1;
  const result = await drainMergeLane(fixtureDrainRequest('retry'), retry.effects);
  assert(
    result.outcomes.length === 1 && result.outcomes[0].outcome === 'merged' && retry.warnings.length === 1,
    'expected one structured retry warning then success'
  );
  assert(
    retry.connector.events.filter((event) => event.startsWith('prompt:')).length === 2,
    'expected transport retry exactly once'
  );
  const failure = fakeDrainEffects(root, [first]);
  failure.connector.promptFailures = 2;
  await assertRejects(
    () => drainMergeLane(fixtureDrainRequest('retry-failure'), failure.effects).then(() => undefined),
    'Herdr transport failed'
  );
  assert(
    failure.warnings.length === 1 &&
      failure.connector.events.filter((event) => event.startsWith('prompt:')).length === 2,
    'expected retry once then raise the last full-context transport error'
  );
  assert(failure.released(), 'expected lock release after transport failure');
}

async function runFreshnessMismatchSelfTest(root: string): Promise<void> {
  const mismatch = fakeDrainEffects(root, [fixtureStandalone('first', 1_000)]);
  mismatch.effects.readFresh = () => ({
    phase: 'C-fix',
    mergeHold: 'no',
    runStatus: { kind: 'absent' },
    worktree: null
  });
  const result = await drainMergeLane(fixtureDrainRequest('mismatch'), mismatch.effects);
  assert(
    result.outcomes.map((outcome) => outcome.outcome).join('|') === 'failed' &&
      mismatch.connector.events.every((event) => !event.startsWith('prompt:')) &&
      mismatch.released(),
    'expected mismatch to fail target-local without prompt'
  );
  assert(
    mismatch.fakeEvents.every((event) => !event.startsWith('reap:')),
    'expected failed freshness classification to invoke no target reap'
  );
}

export async function runSerialSelfTests(root: string): Promise<void> {
  await runSuccessfulSerialSelfTest(root);
  await runRestorationMismatchSelfTest(root);
  await runDriftAbsorptionSelfTest(root);
  await runSuccessShapeRoutingSelfTests(root);
  await runTargetReapOutcomeSelfTests(root);
  await runRetrySelfTests(root);
  await runFreshnessMismatchSelfTest(root);
}
