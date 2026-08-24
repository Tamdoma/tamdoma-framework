#!/usr/bin/env bun

import { parseLivenessState, renderLivenessState, type BoardObservation } from '../../../issue-master-liveness';
import { nextState } from '../../liveness-policy';
import { CommandExecutionError, assert, herdrRequest } from '../watchdog-contract';
import { deliverRotationCommand, deliverRotationPrompt } from '../watchdog-infrastructure';
import { pollWatchdogOnce } from '../poll-cycle-api';
import type { WatchdogDeliverySelfTestContext } from './delivery-self-test';
import type { WatchdogSelfTestContext } from './self-test-context';
import {
  assertNonStalledClearReplacement,
  assertRotationWakeStarvationCases,
  assertWorkspaceIsolationCase,
  assertWakeStarvationPolicyBoundaries,
  failedReplacementState,
  stalledPrompt,
  twoWorkspaceObservation,
  twoWorkspaceSnapshot
} from './rotation-self-test-fixtures';

async function assertClearDeliveryOutcomes(context: WatchdogSelfTestContext): Promise<void> {
  const request = {
    scope: context.scope,
    session: {
      paneId: 'pane-im',
      revision: 1,
      sessionId: 'session-im',
      stateChangeSeq: 1,
      status: 'idle',
      workspaceId: 'ws'
    } as const,
    text: '/clear'
  };
  let laterReads = 0;
  for (const [name, snapshot] of [
    [
      'changed-first',
      (): string => context.snapshotRaw({ cwd: context.root, sessionId: 'session-new', status: 'idle' })
    ],
    [
      'changed-later',
      (): string =>
        context.snapshotRaw({
          cwd: context.root,
          sessionId: ++laterReads === 1 ? 'session-im' : 'session-new',
          status: 'idle'
        })
    ],
    ['blocked', (): string => context.snapshotRaw({ cwd: context.root, status: 'blocked' })]
  ] as const) {
    const fixture = context.createPollFixture({
      previous: null,
      runHerdr: (args: readonly string[]): string => {
        if (args[0] === 'agent' && args[1] === 'prompt') throw stalledPrompt(context, args);
        if (args.join(' ') === 'api snapshot') return snapshot();
        throw new Error(`unexpected ${name} clear command ${args.join(' ')}`);
      }
    });
    const outcome = await deliverRotationCommand(fixture.dependencies, request);
    assert(
      outcome.kind === (name === 'blocked' ? 'blocked' : 'cleared') && fixture.agentPromptCount() === 1,
      `expected ${name} stalled clear outcome`
    );
  }
  const unchanged = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt') throw stalledPrompt(context, args);
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      throw new Error(`unexpected unchanged clear command ${args.join(' ')}`);
    }
  });
  const failed = await deliverRotationCommand(unchanged.dependencies, request);
  assert(
    failed.kind === 'failed-delivery' && failed.action === 'rotation-command' && unchanged.agentPromptCount() === 1,
    'expected unchanged clear session at deadline to retain structured command evidence'
  );
  await assertNonStalledClearReplacement(context, request);
  await assertZeroExitClearOutcomes(context, request);
}

async function assertZeroExitClearOutcomes(
  context: WatchdogSelfTestContext,
  request: Parameters<typeof deliverRotationCommand>[1]
): Promise<void> {
  const zeroExitChanged = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('done');
      if (args.join(' ') === 'api snapshot')
        return context.snapshotRaw({ cwd: context.root, sessionId: 'session-new', status: 'idle' });
      throw new Error(`unexpected zero-exit changed clear command ${args.join(' ')}`);
    }
  });
  const zeroExitDelivered = await deliverRotationCommand(zeroExitChanged.dependencies, request);
  assert(zeroExitDelivered.kind === 'cleared', 'expected zero-exit clear to require and accept session replacement');
  const zeroExitUnchanged = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('done');
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      throw new Error(`unexpected zero-exit unchanged clear command ${args.join(' ')}`);
    }
  });
  const zeroExitFailed = await deliverRotationCommand(zeroExitUnchanged.dependencies, request);
  assert(
    zeroExitFailed.kind === 'failed-delivery' &&
      zeroExitFailed.command.status === 0 &&
      zeroExitFailed.command.args.join('|') ===
        'agent|prompt|pane-im|/clear|--wait|--until|idle|--until|done|--until|blocked|--timeout|10000',
    'expected zero-exit unchanged clear to fail with settled argv evidence'
  );
}

async function assertChangedBlockedClearOutcomes(context: WatchdogSelfTestContext): Promise<void> {
  const request = {
    scope: context.scope,
    session: {
      paneId: 'pane-im',
      revision: 1,
      sessionId: 'session-im',
      stateChangeSeq: 1,
      status: 'idle',
      workspaceId: 'ws'
    } as const,
    text: '/clear'
  };
  for (const commandOutcome of ['error', 'zero-exit'] as const) {
    const fixture = context.createPollFixture({
      previous: null,
      runHerdr: (args: readonly string[]): string => {
        if (args[0] === 'agent' && args[1] === 'prompt') {
          if (commandOutcome === 'error') throw stalledPrompt(context, args);
          return context.agentResultRaw('done');
        }
        if (args.join(' ') === 'api snapshot')
          return context.snapshotRaw({ cwd: context.root, sessionId: 'session-new', status: 'blocked' });
        throw new Error(`unexpected changed-blocked ${commandOutcome} command ${args.join(' ')}`);
      }
    });
    const outcome = await deliverRotationCommand(fixture.dependencies, request);
    assert(
      outcome.kind === 'cleared' && fixture.agentPromptCount() === 1,
      `expected changed blocked session to prove ${commandOutcome} clear delivery`
    );
  }
}

async function assertMalformedClearObservation(context: WatchdogSelfTestContext): Promise<void> {
  const malformedOutput = 'malformed-clear-snapshot';
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('done');
      if (args.join(' ') === 'api snapshot') return malformedOutput;
      throw new Error(`unexpected malformed clear observation command ${args.join(' ')}`);
    }
  });
  const outcome = await deliverRotationCommand(fixture.dependencies, {
    scope: context.scope,
    session: {
      paneId: 'pane-im',
      revision: 1,
      sessionId: 'session-im',
      stateChangeSeq: 1,
      status: 'idle',
      workspaceId: 'ws'
    },
    text: '/clear'
  });
  assert(
    outcome.kind === 'failed-delivery' &&
      outcome.action === 'rotation-command' &&
      outcome.command.args.join('|') === 'api|snapshot' &&
      outcome.command.status === 0 &&
      outcome.command.stdout === malformedOutput &&
      outcome.command.stderr === '',
    'expected malformed clear observation to retain complete snapshot command evidence'
  );
}

async function assertFastSettledRotationPrompt(context: WatchdogSelfTestContext): Promise<void> {
  let snapshotCalls = 0;
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      if (args.join(' ') === 'api snapshot') {
        snapshotCalls += 1;
        return context.snapshotRaw({ cwd: context.root, status: 'done' });
      }
      throw new Error(`unexpected fast-settled rotation prompt command ${args.join(' ')}`);
    }
  });
  const outcome = await deliverRotationPrompt(fixture.dependencies, {
    scope: context.scope,
    session: {
      paneId: 'pane-im',
      revision: 1,
      sessionId: 'session-im',
      stateChangeSeq: 1,
      status: 'idle',
      workspaceId: 'ws'
    },
    text: 'handoff prompt'
  });
  assert(
    outcome.kind === 'delivered' && fixture.agentPromptCount() === 1 && snapshotCalls === 0,
    'expected returned working to deliver without a follow-up snapshot that could already observe done'
  );
}

async function assertPendingTransportBlocksRotation(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  const committedState = parseLivenessState(
    renderLivenessState({ ...delivery.committedPrevious, extensions: delivery.thresholdState.extensions }),
    'committed threshold state'
  );
  const committed = context.createPollFixture({
    previous: committedState,
    readContextSidecar: () => delivery.thresholdMetric,
    runHerdr: (args: readonly string[]): string => {
      throw new Error(`unexpected committed rotation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, committed.dependencies);
  assert(
    result.lanes.ws.rotation.kind === 'monitoring' && committed.agentPromptCount() === 0,
    'expected committed pending transport to block rotation'
  );
}

async function assertLatchedDeadmanAllowsRotation(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  const deadmanState = parseLivenessState(
    renderLivenessState({ ...delivery.deadmanPrevious, extensions: delivery.thresholdState.extensions }),
    'deadman threshold state'
  );
  const fixture = context.createPollFixture({
    previous: deadmanState,
    readContextSidecar: () => delivery.thresholdMetric,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'working' });
      if (args[0] === 'agent' && args[1] === 'prompt') {
        assert(
          args.slice(-5).join('|') === '--wait|--until|working|--timeout|10000',
          'expected rotation prompt working-observed argv'
        );
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected latched-deadman rotation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    result.lanes.ws.rotation.kind === 'handoff-requested' && fixture.agentPromptCount() === 1,
    `expected a latched deadman to allow threshold rotation ${JSON.stringify({ rotation: result.lanes.ws.rotation.kind, agentPrompt: fixture.agentPromptCount() })}`
  );
}

async function assertRotationDelivery(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  const fixture = context.createPollFixture({
    previous: delivery.thresholdState,
    readContextSidecar: () => delivery.thresholdMetric,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'working' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected rotation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    result.lanes.ws.rotation.kind === 'handoff-requested' && fixture.agentPromptCount() === 1,
    'expected one threshold handoff request after persisted evidence'
  );
}

async function assertPromptStartFailure(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  const fixture = context.createPollFixture({
    previous: delivery.thresholdState,
    readContextSidecar: () => delivery.thresholdMetric,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('idle');
      throw new Error(`unexpected prompt-start fixture command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    result.lanes.ws.rotation.kind === 'failed' &&
      fixture.agentPromptCount() === 1 &&
      fixture.rotationWarnings[0]?.rotationState === 'handoff-requested' &&
      fixture.rotationWarnings[0]?.observedStatus === 'idle',
    'expected non-working prompt result to fail once with structured warning evidence'
  );
}

async function assertAmbiguousTransport(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  const fixture = context.createPollFixture({
    previous: delivery.thresholdState,
    readContextSidecar: () => delivery.thresholdMetric,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt')
        throw new CommandExecutionError(
          herdrRequest(context.root, args),
          1,
          '',
          'ambiguous rotation fixture',
          'ambiguous rotation fixture',
          null
        );
      throw new Error(`unexpected ambiguous rotation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    result.lanes.ws.rotation.kind === 'failed' &&
      fixture.agentPromptCount() === 1 &&
      fixture.rotationWarnings[0]?.rotationState === 'handoff-requested',
    'expected ambiguous rotation transport to fail without resend'
  );
}

async function assertRotationPreconditions(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  const existing = context.createPollFixture({
    previous: delivery.thresholdState,
    readContextSidecar: () => delivery.thresholdMetric,
    runHerdr: (args: readonly string[]): string => {
      throw new Error(`unexpected existing-successor command ${args.join(' ')}`);
    }
  });
  existing.dependencies.pathExists = (): boolean => true;
  const existingResult = await pollWatchdogOnce(context.scope, existing.dependencies);
  assert(
    existingResult.lanes.ws.rotation.kind === 'failed' && existing.agentPromptCount() === 0,
    'expected existing successor to fail closed before delivery'
  );
  // A control root with no root handoff is the bootstrap case, not a failure: the
  // first rotation requests a session-one handoff with no predecessor to supersede.
  const missing = context.createPollFixture({
    previous: delivery.thresholdState,
    readContextSidecar: () => delivery.thresholdMetric,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected missing-predecessor command ${args.join(' ')}`);
    }
  });
  missing.dependencies.listRootFiles = (): readonly string[] => [];
  const missingResult = await pollWatchdogOnce(context.scope, missing.dependencies);
  const missingRotation = missingResult.lanes.ws.rotation;
  assert(
    missingRotation.kind === 'handoff-requested' &&
      missingRotation.expectedPath === 'HANDOFF-2026-08-01-session1.md' &&
      missingRotation.predecessorPath === null &&
      missing.agentPromptCount() === 1,
    'expected an empty control root to bootstrap a session-one rotation instead of latching failure'
  );
}

async function assertReplacementRecovery(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  const failedState = failedReplacementState(context);
  let snapshotCalls = 0;
  const resumePrompts: string[] = [];
  const fixture = context.createPollFixture({
    previous: failedState,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') {
        snapshotCalls += 1;
        return context.snapshotRaw({ cwd: context.root, status: snapshotCalls >= 2 ? 'working' : 'idle' });
      }
      if (args[0] === 'agent' && args[1] === 'prompt') {
        resumePrompts.push(args.join(' '));
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected failed-replacement command ${args.join(' ')}`);
    }
  });
  const recovered = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    recovered.lanes.ws.rotation.kind === 'monitoring' &&
      resumePrompts.length === 1 &&
      resumePrompts[0].includes('Read the latest handoff HANDOFF-2026-08-01-session1.md'),
    'expected a settled replacement session to receive the resume prompt and clear the source failure latch'
  );
  const deliveredState = parseLivenessState(
    renderLivenessState({
      ...delivery.deliveredPrevious,
      lanes: {
        ...delivery.deliveredPrevious.lanes,
        ws: { ...delivery.deliveredPrevious.lanes.ws, rotation: failedState.lanes.ws.rotation }
      }
    }),
    'delivered failed replacement state'
  );
  const deliveredFixture = context.createPollFixture({
    previous: deliveredState,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected delivered failed-replacement command ${args.join(' ')}`);
    }
  });
  const deliveredResult = await pollWatchdogOnce(context.scope, deliveredFixture.dependencies);
  assert(
    deliveredResult.lanes.ws.rotation.kind === 'monitoring',
    'expected historical delivered transport to allow replacement-session failure-latch reset'
  );
}

async function assertTwoWorkspaceIsolation(context: WatchdogSelfTestContext): Promise<void> {
  await assertWorkspaceIsolationCase(context, 'workspace-b', 'workspace-a');
  await assertWorkspaceIsolationCase(context, 'workspace-a', 'workspace-b');
}

async function assertBlockedRotationDoesNotStarveOtherWorkspace(context: WatchdogSelfTestContext): Promise<void> {
  const initialObservation = twoWorkspaceObservation(context);
  const initial = nextState(null, initialObservation);
  const previous = parseLivenessState(
    renderLivenessState({
      ...initial,
      lanes: {
        ...initial.lanes,
        'workspace-a': {
          ...initial.lanes['workspace-a'],
          rotation: {
            baselineHead: 'base',
            expectedPath: 'HANDOFF-2026-08-01-session2.md',
            failedAt: '2026-08-01T00:00:00.000Z',
            kind: 'failed',
            observedHead: null,
            reason: 'fixture failure',
            sourceSessionId: 'session-a'
          }
        }
      }
    }),
    'blocked workspace wake state'
  );
  const observation = { ...initialObservation, observedAt: '2026-08-01T00:31:00.000Z' };
  const paneTargets: string[] = [];
  const fixture = context.createPollFixture({
    observe: (): BoardObservation => observation,
    previous,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return twoWorkspaceSnapshot('workspace-b');
      if (args[0] === 'agent' && args[1] === 'prompt') {
        paneTargets.push(args[2]);
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected blocked-workspace command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    result.lanes['workspace-a'].rotation.kind === 'failed' &&
      result.lanes['workspace-b'].transport.kind === 'delivered' &&
      paneTargets.length === 1 &&
      paneTargets.every((paneId) => paneId === 'pane-b'),
    'expected a rotation-blocked earlier workspace not to starve another eligible wake'
  );
}
export async function runWatchdogRotationSelfTests(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  assertWakeStarvationPolicyBoundaries(context);
  await assertClearDeliveryOutcomes(context);
  await assertChangedBlockedClearOutcomes(context);
  await assertMalformedClearObservation(context);
  await assertFastSettledRotationPrompt(context);
  await assertPendingTransportBlocksRotation(context, delivery);
  await assertLatchedDeadmanAllowsRotation(context, delivery);
  await assertRotationDelivery(context, delivery);
  await assertPromptStartFailure(context, delivery);
  await assertAmbiguousTransport(context, delivery);
  await assertRotationPreconditions(context, delivery);
  await assertReplacementRecovery(context, delivery);
  await assertTwoWorkspaceIsolation(context);
  await assertBlockedRotationDoesNotStarveOtherWorkspace(context);
  await assertRotationWakeStarvationCases(context);
}
