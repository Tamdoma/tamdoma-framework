#!/usr/bin/env bun

import { type RunStatusVerdict } from '../../lifecycle.ts';
import type { MergeDrainNarrationEvent } from '../herdr-boundaries';
import { compareLaneRestoration, drainMergeLane } from '../merge-lane';
import { assert, assertRejects, baseEvidence, fixtureStandalone, narratedLaneStop } from '../repository-effects';
import { fakeDrainEffects, fixtureDrainRequest } from '../merge-drain-fixtures';

function nonCurrentVerdict(): Exclude<RunStatusVerdict, { verdict: 'current' }> {
  return {
    verdict: 'malformed',
    drivable: false,
    remedy: { action: 'halt-and-escalate' },
    diagnostic: {
      runStatusFilePath: 'issues/open/first/run-status.yaml',
      stateFilePath: 'issues/open/first/state.yaml',
      phase: 'D-merge',
      field: 'records',
      message: 'bad records'
    }
  };
}

async function runPreDispatchHoldSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);

  const preDispatchHold = fakeDrainEffects(root, [first, second]);

  const preDispatchHoldNarration: MergeDrainNarrationEvent[] = [];

  preDispatchHold.effects.narrate = (event) => {
    preDispatchHoldNarration.push(event);
  };

  preDispatchHold.effects.readFresh = (target) => ({
    phase: 'D-merge',
    mergeHold: 'no',
    runStatus: {
      kind: 'current',
      nextStep: 'merge.shared-logic-hold',
      mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' }
    },
    worktree: { name: target.worktreeName, path: target.worktreePath, branch: target.branch }
  });

  preDispatchHold.effects.classify = () => ({
    outcome: 'hold',
    shape: 'shared-logic',
    evidence: baseEvidence({
      runStatus: { kind: 'current', nextStep: 'merge.shared-logic-hold' },
      planHasBlockedStatus: true,
      planHasBlockedBy: true,
      planHasUnblocksWhen: true,
      planHasWrittenProposal: true
    })
  });

  const preDispatchHoldResult = await drainMergeLane(fixtureDrainRequest('pre-dispatch-hold'), preDispatchHold.effects);

  assert(
    preDispatchHoldResult.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') ===
      'failed:issue:first|failed:issue:second' &&
      preDispatchHold.connector.events.every((event) => !event.startsWith('prompt:')),
    'expected pre-dispatch hold to fail target-local without a prompt'
  );

  assert(
    preDispatchHoldNarration.map((event) => event.event).join('|') ===
      'frozen-manifest|merger-identity|target-outcome|target-outcome|final-report',
    'expected pre-dispatch hold narration to continue through the frozen queue'
  );

  assert(
    !preDispatchHold.connector.events.includes('notify') && preDispatchHold.released(),
    'expected pre-dispatch hold without hold notification'
  );
  assert(
    preDispatchHold.fakeEvents.every((event) => !event.startsWith('reap:')),
    'expected pre-dispatch hold failures to invoke no target reap'
  );
}

async function runPreDispatchNonCurrentSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);
  const third = fixtureStandalone('third', 3_000);
  const verdict = nonCurrentVerdict();
  const preDispatchNonCurrent = fakeDrainEffects(root, [first, second, third]);

  const preDispatchNonCurrentNarration: MergeDrainNarrationEvent[] = [];

  preDispatchNonCurrent.effects.narrate = (event) => {
    preDispatchNonCurrentNarration.push(event);
  };

  preDispatchNonCurrent.effects.readFresh = (target) =>
    target.identity === second.target.identity
      ? {
          phase: 'D-merge',
          mergeHold: 'no',
          runStatus: { kind: 'non-current', verdict },
          worktree: { name: target.worktreeName, path: target.worktreePath, branch: target.branch }
        }
      : {
          phase: 'D-merge',
          mergeHold: 'no',
          runStatus: {
            kind: 'current',
            nextStep: 'merge.execute',
            mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' }
          },
          worktree: { name: target.worktreeName, path: target.worktreePath, branch: target.branch }
        };

  preDispatchNonCurrent.effects.classify = () => ({
    outcome: 'success',
    shape: 'standalone',
    evidence: baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
  });

  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('pre-dispatch-non-current'), preDispatchNonCurrent.effects);
  }, 'pre-dispatch-non-current');

  assert(
    preDispatchNonCurrent.connector.events.filter((event) => event.startsWith('prompt:')).length === 1,
    'expected predispatch non-current to stop without prompting the stale target'
  );

  const preDispatchStop = narratedLaneStop(preDispatchNonCurrentNarration);

  assert(
    preDispatchStop.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') ===
      'merged:issue:first' && preDispatchStop.unattempted.join('|') === 'issue:second|issue:third',
    'expected predispatch lane stop to carry prior outcomes and retain the current target in the unattempted remainder'
  );
  assert(
    preDispatchNonCurrent.fakeEvents.filter((event) => event.startsWith('reap:')).join('|') === 'reap:issue:first',
    'expected predispatch lane stop to reap only the prior successful target'
  );
}

async function runPostDispatchNonCurrentSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);
  const third = fixtureStandalone('third', 3_000);
  const verdict = nonCurrentVerdict();
  const postDispatchNonCurrent = fakeDrainEffects(root, [first, second, third]);

  const postDispatchNonCurrentNarration: MergeDrainNarrationEvent[] = [];

  postDispatchNonCurrent.effects.narrate = (event) => {
    postDispatchNonCurrentNarration.push(event);
  };

  postDispatchNonCurrent.effects.classify = (target) =>
    target.identity === second.target.identity && postDispatchNonCurrent.mergedTargets.has(target.identity)
      ? {
          outcome: 'success',
          shape: 'standalone',
          evidence: baseEvidence({
            worktreePresent: false,
            branch: 'merged',
            issueRootPresent: false,
            runStatus: { kind: 'non-current', verdict }
          })
        }
      : postDispatchNonCurrent.mergedTargets.has(target.identity)
        ? {
            outcome: 'success',
            shape: 'standalone',
            evidence: baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
          }
        : { outcome: 'unproven', shape: 'partial', evidence: baseEvidence() };

  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('post-dispatch-non-current'), postDispatchNonCurrent.effects);
  }, 'post-dispatch-non-current');

  assert(
    postDispatchNonCurrent.connector.events.filter((event) => event.startsWith('prompt:')).length === 2 &&
      !postDispatchNonCurrent.connector.events.some((event) => event.includes('issues/open/third')),
    'expected postdispatch non-current to stop before the next prompt'
  );

  const postDispatchStop = narratedLaneStop(postDispatchNonCurrentNarration);

  assert(
    postDispatchStop.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') ===
      'merged:issue:first' && postDispatchStop.unattempted.join('|') === 'issue:third',
    'expected postdispatch lane stop to carry prior outcomes and exclude the attempted current target from the unattempted remainder'
  );
  assert(
    postDispatchNonCurrent.fakeEvents.filter((event) => event.startsWith('reap:')).join('|') === 'reap:issue:first',
    'expected postdispatch lane stop to reap only the prior successful target'
  );
}

async function runUnprovenRestorationSelfTests(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const second = fixtureStandalone('second', 2_000);
  const third = fixtureStandalone('third', 3_000);
  const unproven = fakeDrainEffects(root, [first]);

  unproven.effects.classify = () => ({ outcome: 'unproven', shape: 'partial', evidence: baseEvidence() });

  const unprovenResult = await drainMergeLane(fixtureDrainRequest('unproven'), unproven.effects);

  assert(
    unprovenResult.outcomes.map((outcome) => outcome.outcome).join('|') === 'failed',
    'expected restored unproven postcondition to become target-local failed'
  );

  assert(
    unproven.connector.events.filter((event) => event.startsWith('prompt:')).length === 1,
    'expected a completed prompt with failed postcondition never to be resent'
  );
  assert(
    unproven.fakeEvents.every((event) => !event.startsWith('reap:')),
    'expected unproven postcondition failure to invoke no target reap'
  );

  const unprovenMismatch = fakeDrainEffects(root, [first, second, third]);

  const unprovenMismatchNarration: MergeDrainNarrationEvent[] = [];

  unprovenMismatch.effects.narrate = (event) => {
    unprovenMismatchNarration.push(event);
  };

  unprovenMismatch.effects.classify = (target) =>
    target.identity === first.target.identity && unprovenMismatch.mergedTargets.has(target.identity)
      ? {
          outcome: 'success',
          shape: 'standalone',
          evidence: baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
        }
      : { outcome: 'unproven', shape: 'partial', evidence: baseEvidence() };

  unprovenMismatch.effects.checkRestoration = (target, baseline) =>
    compareLaneRestoration(
      baseline,
      target.identity === second.target.identity ? { ...baseline, worktreeDiff: 'foreign change' } : baseline
    );

  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('unproven-mismatch'), unprovenMismatch.effects);
  }, 'restoration-failed');

  assert(
    unprovenMismatch.connector.events.filter((event) => event.startsWith('prompt:')).length === 2 &&
      !unprovenMismatch.connector.events.some((event) => event.includes('issues/open/third')),
    'expected baseline mismatch to stop before the next prompt'
  );

  const restorationStop = narratedLaneStop(unprovenMismatchNarration);

  assert(
    restorationStop.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') ===
      'merged:issue:first' && restorationStop.unattempted.join('|') === 'issue:third',
    'expected restoration lane stop to carry prior outcomes and the frozen unattempted remainder'
  );
  assert(
    unprovenMismatch.fakeEvents.filter((event) => event.startsWith('reap:')).join('|') === 'reap:issue:first',
    'expected restoration lane stop to reap only the prior successful target'
  );
}

function absentOwnership() {
  return {
    kind: 'no-owner' as const,
    reason: { kind: 'topology' as const, selections: ['absent' as const] }
  };
}

async function runOwnershipLossBeforeDispatchSelfTest(root: string): Promise<void> {
  const fixture = fakeDrainEffects(root, [fixtureStandalone('first', 1_000)]);
  const narration: MergeDrainNarrationEvent[] = [];
  fixture.effects.mergerOwnership = () => Promise.resolve(absentOwnership());
  fixture.effects.narrate = (event) => narration.push(event);
  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('ownership-before'), fixture.effects);
  }, 'ownership-lost');
  const stop = narratedLaneStop(narration);
  assert(
    stop.outcomes.length === 0 &&
      stop.unattempted.join('|') === 'issue:first' &&
      fixture.connector.events.includes('close-tab:tab-merge') &&
      !fixture.connector.events.some((event) => event.startsWith('prompt:')),
    'expected ownership loss before target one to retire the merger without dispatch'
  );
}

async function runOwnershipLossBetweenTargetsSelfTest(root: string): Promise<void> {
  const fixture = fakeDrainEffects(root, [fixtureStandalone('first', 1_000), fixtureStandalone('second', 2_000)]);
  const narration: MergeDrainNarrationEvent[] = [];
  let owns = true;
  fixture.effects.mergerOwnership = () =>
    Promise.resolve(owns ? { kind: 'owner', workspaceId: fixture.connector.workspaceId } : absentOwnership());
  fixture.connector.onClear = () => {
    owns = false;
  };
  fixture.effects.narrate = (event) => narration.push(event);
  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('ownership-between'), fixture.effects);
  }, 'ownership-lost');
  const stop = narratedLaneStop(narration);
  assert(
    stop.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') === 'merged:issue:first' &&
      stop.unattempted.join('|') === 'issue:second' &&
      fixture.connector.events.filter((event) => event.startsWith('prompt:')).length === 1 &&
      fixture.connector.events.includes('close-tab:tab-merge'),
    'expected target one to settle before ownership loss stops target two and retires the merger'
  );
}

async function runOwnershipLossAfterFinalTargetSelfTest(root: string): Promise<void> {
  const target = fixtureStandalone('first', 1_000);
  const fixture = fakeDrainEffects(root, [target]);
  const narration: MergeDrainNarrationEvent[] = [];
  let owns = true;
  fixture.effects.mergerOwnership = () =>
    Promise.resolve(owns ? { kind: 'owner', workspaceId: fixture.connector.workspaceId } : absentOwnership());
  const prompt = fixture.connector.onPrompt;
  fixture.connector.onPrompt = (text) => {
    prompt(text);
    owns = false;
  };
  fixture.effects.narrate = (event) => narration.push(event);
  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('ownership-after-final'), fixture.effects);
  }, 'ownership-lost');
  const stop = narratedLaneStop(narration);
  const completed = fixture.connector.events.indexOf(`complete:${target.target.identity}`);
  const retired = fixture.connector.events.indexOf('close-tab:tab-merge');
  assert(
    stop.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') === 'merged:issue:first' &&
      stop.unattempted.length === 0 &&
      fixture.connector.events.filter((event) => event.startsWith('prompt:')).length === 1 &&
      completed !== -1 &&
      retired > completed,
    'expected final target completion before ownership loss stops the lane and retires the merger'
  );
}

async function runOwnershipTransferAndRotationSelfTest(root: string): Promise<void> {
  const transferred = fakeDrainEffects(root, [fixtureStandalone('first', 1_000)]);
  const transferNarration: MergeDrainNarrationEvent[] = [];
  transferred.effects.mergerOwnership = () => Promise.resolve({ kind: 'owner', workspaceId: 'workspace-other' });
  transferred.effects.narrate = (event) => transferNarration.push(event);
  await assertRejects(async () => {
    await drainMergeLane(fixtureDrainRequest('ownership-transfer'), transferred.effects);
  }, 'ownership-lost');
  const transferStop = narratedLaneStop(transferNarration);
  assert(
    transferStop.reason.kind === 'ownership-lost' && transferStop.reason.ownerWorkspaceId === 'workspace-other',
    'expected transfer to report the new owner workspace'
  );

  const rotated = fakeDrainEffects(root, [fixtureStandalone('first', 1_000), fixtureStandalone('second', 2_000)]);
  rotated.effects.mergerOwnership = () =>
    Promise.resolve({ kind: 'owner', workspaceId: rotated.connector.workspaceId });
  const result = await drainMergeLane(fixtureDrainRequest('ownership-rotation'), rotated.effects);
  assert(
    result.outcomes.map((outcome) => outcome.outcome).join('|') === 'merged|merged' &&
      rotated.connector.events.filter((event) => event.startsWith('prompt:')).length === 2,
    'expected same-workspace session rotation to retain the lease across the batch'
  );
}

export async function runStopSelfTests(root: string): Promise<void> {
  await runPreDispatchHoldSelfTest(root);
  await runPreDispatchNonCurrentSelfTest(root);
  await runPostDispatchNonCurrentSelfTest(root);
  await runUnprovenRestorationSelfTests(root);
  await runOwnershipLossBeforeDispatchSelfTest(root);
  await runOwnershipLossBetweenTargetsSelfTest(root);
  await runOwnershipLossAfterFinalTargetSelfTest(root);
  await runOwnershipTransferAndRotationSelfTest(root);
}
