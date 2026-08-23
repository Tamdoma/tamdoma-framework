#!/usr/bin/env bun

import type { MergeDrainNarrationEvent } from '../herdr-boundaries';
import { drainMergeLane } from '../merge-lane';
import { assert, assertRejects, baseEvidence, fixtureStandalone } from '../repository-effects';
import { fakeDrainEffects, fixtureDrainRequest, runMarkerSeriesHoldSelfTest } from '../merge-drain-fixtures';

type DrainFixture = ReturnType<typeof fakeDrainEffects>;

function configureHoldClassification(fixture: DrainFixture, heldIdentity: string): void {
  fixture.effects.classify = (target) =>
    target.identity === heldIdentity && fixture.mergedTargets.has(target.identity)
      ? {
          outcome: 'hold',
          shape: 'shared-logic',
          evidence: baseEvidence({
            mergeHeadPresent: true,
            runStatus: { kind: 'current', nextStep: 'merge.shared-logic-hold' },
            planHasBlockedStatus: true,
            planHasBlockedBy: true,
            planHasUnblocksWhen: true,
            planHasWrittenProposal: true
          })
        }
      : fixture.mergedTargets.has(target.identity)
        ? {
            outcome: 'success',
            shape: 'standalone',
            evidence: baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
          }
        : { outcome: 'unproven', shape: 'partial', evidence: baseEvidence() };
}

async function runContinuedHoldSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);
  const third = fixtureStandalone('third', 3_000);
  const hold = fakeDrainEffects(root, [first, second, third]);
  const holdNarration: MergeDrainNarrationEvent[] = [];
  hold.effects.narrate = (event) => holdNarration.push(event);
  configureHoldClassification(hold, second.target.identity);
  const holdResult = await drainMergeLane(fixtureDrainRequest('hold'), hold.effects);
  assert(
    holdResult.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') ===
      'merged:issue:first|held:issue:second|merged:issue:third',
    'expected explicit merge-hold-merge continuation across the frozen queue'
  );
  assert(
    hold.fakeEvents.filter((event) => event.startsWith('reap:')).join('|') === 'reap:issue:first|reap:issue:third',
    'expected held target to invoke no target reap'
  );

  assert(
    hold.fakeEvents
      .join('|')
      .includes('evidence-confirmed:issue:second|abort:issue:second|restoration-check:issue:second') &&
      holdNarration[holdNarration.length - 1]?.event === 'final-report',
    'expected hold evidence, abort, restoration, and final report'
  );

  assert(
    hold.fakeEvents.includes('release-park:issue:first'),
    'expected every dispatched target to pass the park release before its merge prompt'
  );

  assert(
    hold.connector.events.includes('notify') && hold.released(),
    'expected controlled hold notification and lock release'
  );
}

async function runAbortFailureSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);
  const abortFailure = fakeDrainEffects(root, [first, second]);
  configureHoldClassification(abortFailure, first.target.identity);
  abortFailure.effects.abortMerge = () => ({ status: 1, stdout: '', stderr: 'abort failed' });
  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('abort-failure'), abortFailure.effects);
  }, 'abort-failed');

  assert(
    !abortFailure.connector.events.some((event) => event.includes('issues/open/second')),
    'expected abort failure to stop before the next prompt'
  );
}

async function runResumeAndEntryGuardSelfTests(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);
  const resumed = fakeDrainEffects(root, [first, second]);
  resumed.mergedTargets.add(first.target.identity);
  const resumedResult = await drainMergeLane(fixtureDrainRequest('resumed'), resumed.effects);
  assert(
    resumedResult.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') ===
      'absorbed:issue:first|merged:issue:second',
    'expected re-release after resolved hold to drain the remainder'
  );
  const entryGuard = fakeDrainEffects(root, [first]);
  entryGuard.effects.mergeHeadPresent = () => true;
  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('entry-guard'), entryGuard.effects);
  }, 'MERGE_HEAD exists');

  assert(
    entryGuard.released() && entryGuard.lockAcquisitions() === 1 && entryGuard.lockReleases() === 1,
    'expected MERGE_HEAD refusal under the lock with exact release'
  );
}

async function runTemplateGuardSelfTests(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const invalidTemplate = fakeDrainEffects(root, [first]);
  invalidTemplate.effects.templates = {
    mergeExecute: 'Run merge-issue for {target} and {target}.',
    sharedLogicHold: 'Target held for {target}: {reason}'
  };

  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('invalid-template'), invalidTemplate.effects);
  }, 'exactly one {target}');

  assert(
    invalidTemplate.connector.events.length === 0 && invalidTemplate.released(),
    'expected template refusal before lock acquisition or live connector use'
  );
  const multiTargetTemplate = fakeDrainEffects(root, [first]);
  multiTargetTemplate.effects.templates = {
    mergeExecute: '/merge-issue {target}; /merge-issue issues/open/other',
    sharedLogicHold: 'Target held for {target}: {reason}'
  };

  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('multi-target-template'), multiTargetTemplate.effects);
  }, 'to equal /merge-issue {target}');

  assert(
    multiTargetTemplate.connector.events.length === 0 && multiTargetTemplate.released(),
    'expected multi-target template refusal before lock acquisition or live connector use'
  );
}

async function runEmptyQueueSelfTest(root: string): Promise<void> {
  const empty = fakeDrainEffects(root, []);
  const emptyResult = await drainMergeLane(fixtureDrainRequest('empty'), empty.effects);
  assert(
    emptyResult.snapshotSize === 0 && emptyResult.outcomes.length === 0 && empty.released(),
    'expected empty frozen pool to complete without prompts'
  );
}

export async function runHoldSelfTests(root: string): Promise<void> {
  await runContinuedHoldSelfTest(root);
  await runAbortFailureSelfTest(root);
  await runResumeAndEntryGuardSelfTests(root);
  await runTemplateGuardSelfTests(root);
  await runEmptyQueueSelfTest(root);
  await runMarkerSeriesHoldSelfTest(root);
}
