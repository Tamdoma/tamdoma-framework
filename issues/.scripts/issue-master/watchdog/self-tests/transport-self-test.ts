#!/usr/bin/env bun

import {
  parseLivenessState,
  renderLivenessState,
  withCommittedTransport,
  type BoardObservation,
  type LivenessState
} from '../../../issue-master-liveness';
import { nextState } from '../../liveness-policy';
import {
  classifyMonitorWatcher,
  laneBindingKey,
  laneWakeWatcherKey,
  monitorBinding,
  parseIssueMasterMonitorEpochState
} from '../../monitor-epochs';
import { CommandExecutionError, assert, herdrRequest } from '../watchdog-contract';
import { bindLaneWakeMonitor, isWakeStarved, retireStaleLaneMonitors } from '../monitor-epoch-policy';
import { pollWatchdogOnce } from '../poll-cycle-api';
import { runCheckpointConsumerSelfTests } from './checkpoint/checkpoint-consumer-self-test';
import type { WatchdogDeliverySelfTestContext } from './delivery-self-test';
import type { WatchdogSelfTestContext } from './self-test-context';

async function assertSurfaceRefusals(context: WatchdogSelfTestContext): Promise<void> {
  const occupied = context.createPollFixture({
    previous: null,
    readSurface: () => ({ body: 'busy', kind: 'occupied-input' }),
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      throw new Error(`unexpected command ${args.join(' ')}`);
    }
  });
  const occupiedState = await pollWatchdogOnce(context.scope, occupied.dependencies);
  assert(
    occupiedState.lanes.ws.transport.kind === 'idle' && occupied.writes.length === 1,
    'expected occupied composer quiet state write'
  );
  for (const reason of ['unrecognized-surface', 'unsettled-pane'] as const) {
    const fixture = context.createPollFixture({
      previous: null,
      readSurface: () => ({ kind: 'non-input', reason }),
      runHerdr: (args: readonly string[]): string => {
        if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
        throw new Error(`unexpected command ${args.join(' ')}`);
      }
    });
    const state = await pollWatchdogOnce(context.scope, fixture.dependencies);
    assert(
      state.lanes.ws.transport.kind === 'idle' && fixture.sendTextCount() === 0 && fixture.writes.length === 1,
      `expected ${reason} composer refusal`
    );
  }
}

async function assertCommittedBoundary(context: WatchdogSelfTestContext): Promise<void> {
  let surfaceReads = 0;
  const fixture = context.createPollFixture({
    previous: null,
    readSurface: () => {
      surfaceReads += 1;
      return { kind: 'empty-input' };
    },
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt')
        throw new CommandExecutionError(
          herdrRequest(context.root, args),
          1,
          '',
          '{"code":"agent_prompt_stalled"}',
          'agent prompt stalled',
          null
        );
      throw new Error(`unexpected command ${args.join(' ')}`);
    }
  });
  const delivered = await pollWatchdogOnce(context.scope, fixture.dependencies);
  const state = parseLivenessState(renderLivenessState(delivered), 'stalled committed delivery');
  assert(
    state.lanes.ws.transport.kind === 'committed' &&
      fixture.agentPromptCount() === 1 &&
      fixture.warnings.length === 1 &&
      surfaceReads === 2 &&
      JSON.stringify(fixture.warnings[0]).includes('"staged":{"kind":"empty-input"}') &&
      JSON.stringify(fixture.warnings[0]).includes('"working"'),
    'expected stalled agent prompt to preserve and report the committed boundary'
  );
}

function assertCommittedWakeStarvationBoundary(context: WatchdogSelfTestContext): void {
  const current = nextState(null, {
    ...context.wakeObservation(),
    observedAt: '2026-08-01T00:30:00.000Z'
  });
  const actionFingerprint = current.authorizedActionFingerprint;
  if (actionFingerprint === null) throw new Error('expected an authorized fixture action');
  const matching = withCommittedTransport(current, {
    actionFingerprint,
    committedAt: '2026-08-01T00:00:00.000Z',
    prompt: 'matching wake',
    reason: 'run-status',
    workspaceId: 'ws'
  });
  const belowThreshold = withCommittedTransport(
    { ...current, observedAt: '2026-08-01T00:29:59.999Z' },
    {
      actionFingerprint: 'predecessor-action',
      committedAt: '2026-08-01T00:00:00.000Z',
      prompt: 'predecessor wake',
      reason: 'run-status',
      workspaceId: 'ws'
    }
  );
  assert(
    !isWakeStarved(matching, matching.lanes.ws) &&
      retireStaleLaneMonitors(matching).lanes.ws.transport.kind === 'committed' &&
      !isWakeStarved(belowThreshold, belowThreshold.lanes.ws) &&
      retireStaleLaneMonitors(belowThreshold).lanes.ws.transport.kind === 'committed',
    'expected matching or below-threshold committed wakes to remain live'
  );
}

async function assertAgentPromptStart(context: WatchdogSelfTestContext): Promise<void> {
  let snapshotCalls = 0;
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') {
        snapshotCalls += 1;
        return context.snapshotRaw({ cwd: context.root, status: snapshotCalls >= 2 ? 'working' : 'idle' });
      }
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected command ${args.join(' ')}`);
    }
  });
  const state = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    state.lanes.ws.transport.kind === 'delivered' && fixture.agentPromptCount() === 1 && fixture.warnings.length === 0,
    'expected one working-observed agent prompt'
  );
}

async function assertAgentPromptFailure(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt')
        throw new CommandExecutionError(
          herdrRequest(context.root, args),
          124,
          'stdout timeout',
          'stderr timeout',
          'timed out',
          null
        );
      throw new Error(`unexpected command ${args.join(' ')}`);
    }
  });
  const state = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    fixture.warnings.length === 1 && fixture.writes.at(-1)?.lanes.ws.transport.kind === 'committed',
    'expected agent prompt failure after the committed write'
  );
  assert(
    state.lanes.ws.transport.kind === 'committed' &&
      JSON.stringify(fixture.warnings[0]).includes('stdout timeout') &&
      JSON.stringify(fixture.warnings[0]).includes('stderr timeout'),
    'expected contextual agent prompt failure evidence'
  );
}

async function assertMalformedResult(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt') return '{}';
      throw new Error(`unexpected malformed-result command ${args.join(' ')}`);
    }
  });
  const state = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    state.lanes.ws.transport.kind === 'committed' && fixture.agentPromptCount() === 1 && fixture.warnings.length === 1,
    'expected malformed prompt result to retain committed without duplicate send'
  );
}

async function assertDoneResult(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('done');
      throw new Error(`unexpected done-result command ${args.join(' ')}`);
    }
  });
  const state = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    fixture.agentPromptCount() === 1 && fixture.writes.at(-1)?.lanes.ws.transport.kind === 'committed',
    'expected committed boundary before done-result failure'
  );
  assert(
    state.lanes.ws.transport.kind === 'committed' &&
      fixture.warnings.length === 1 &&
      JSON.stringify(fixture.warnings.at(-1)).includes('done'),
    'expected contextual done-result failure'
  );
}

async function assertBlockedResult(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('blocked');
      throw new Error(`unexpected command ${args.join(' ')}`);
    }
  });
  const state = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    state.lanes.ws.transport.kind === 'committed' &&
      fixture.agentPromptCount() === 1 &&
      fixture.sendTextCount() === 0 &&
      fixture.sendKeysCount() === 0,
    'expected committed boundary on blocked prompt result'
  );
}

async function assertRestartBoundaries(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  for (const [name, previous] of [
    ['committed', delivery.committedPrevious],
    ['delivered', delivery.deliveredPrevious]
  ] as const) {
    const fixture = context.createPollFixture({
      previous,
      runHerdr: (args: readonly string[]): string => {
        throw new Error(`unexpected restart command ${args.join(' ')}`);
      }
    });
    const state = await pollWatchdogOnce(context.scope, fixture.dependencies);
    assert(
      state.lanes.ws.transport.kind === name && fixture.agentPromptCount() === 0,
      `expected ${name} restart without duplicate send`
    );
  }
  let snapshotCalls = 0;
  const deadman = context.createPollFixture({
    observe: () => context.quietObservation(),
    previous: delivery.deadmanPrevious,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') {
        snapshotCalls += 1;
        return context.snapshotRaw({ cwd: context.root, status: snapshotCalls >= 2 ? 'working' : 'idle' });
      }
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected command ${args.join(' ')}`);
    },
    startMs: Date.parse('2026-08-01T00:31:00.000Z')
  });
  const state = await pollWatchdogOnce(context.scope, deadman.dependencies);
  assert(
    state.lanes.ws.transport.kind === 'delivered' && deadman.agentPromptCount() === 1,
    'expected deadman restart wake'
  );
}

// A committed wake is the lane's predecessor monitor. Once the session it was bound to has
// rotated away, re-driving it would narrate at a dead context, so it retires to idle and
// the lane becomes wakeable again instead of latching on the unconfirmed send forever.
async function assertRotatedLaneRetiresCommittedWake(context: WatchdogSelfTestContext): Promise<void> {
  const blocked = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('blocked');
      throw new Error(`unexpected command ${args.join(' ')}`);
    }
  });
  const committed = await pollWatchdogOnce(context.scope, blocked.dependencies);
  assert(committed.lanes.ws.transport.kind === 'committed', 'expected a committed wake monitor fixture');
  const rotated = context.createPollFixture({
    observe: () => context.rotatedSessionObservation(),
    previous: parseLivenessState(renderLivenessState(committed), 'committed wake monitor'),
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('blocked');
      throw new Error(`unexpected command ${args.join(' ')}`);
    }
  });
  const state = await pollWatchdogOnce(context.scope, rotated.dependencies);
  const epochs = parseIssueMasterMonitorEpochState(state.extensions);
  const binding = monitorBinding(epochs, laneBindingKey('ws'));
  const watcher = epochs.watchers.find((entry) => entry.watcher_key === laneWakeWatcherKey('ws'));
  assert(
    rotated.agentPromptCount() === 1 &&
      binding?.epoch === 2 &&
      binding.session_id === 'session-im-2' &&
      watcher?.session_id === 'session-im-2',
    `expected a rotated session to retire its predecessor wake monitor and rebind: ${JSON.stringify({ prompts: rotated.agentPromptCount(), binding, watcher })}`
  );
}

function successorWakeObservation(context: WatchdogSelfTestContext): BoardObservation {
  const observation = context.wakeObservation();
  const identity = observation.lanes.ws.identity;
  if (identity.kind !== 'selected') throw new Error('expected selected successor wake identity');
  return {
    ...observation,
    observedAt: '2026-08-01T00:02:00.000Z',
    lanes: {
      ws: {
        ...observation.lanes.ws,
        identity: { kind: 'selected', declaration: { ...identity.declaration, sessionId: 'session-successor' } },
        issueMaster: { ...observation.lanes.ws.issueMaster, sessionId: 'session-successor' }
      }
    },
    targets: observation.targets.map((target) => ({ ...target, targetFingerprint: 'successor-target' }))
  };
}

async function assertSuccessorWakeAfterPredecessorAdoption(
  context: WatchdogSelfTestContext,
  adopted: LivenessState
): Promise<void> {
  const paneTargets: string[] = [];
  const fixture = context.createPollFixture({
    observe: (): BoardObservation => successorWakeObservation(context),
    previous: adopted,
    readContextSidecar: () => null,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt') {
        paneTargets.push(args[2]);
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected predecessor-adopted wake command ${args.join(' ')}`);
    }
  });
  const woken = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    woken.lanes.ws.transport.kind === 'delivered' &&
      paneTargets.join('|') === 'pane-im' &&
      fixture.agentPromptCount() === 1,
    'expected the predecessor-observed adoption to wake the successor once on the existing pane'
  );
}

function predecessorObservedRotationState(observation: BoardObservation): LivenessState {
  const initial = nextState(null, observation);
  return bindLaneWakeMonitor(
    {
      ...initial,
      lanes: {
        ws: {
          ...initial.lanes.ws,
          rotation: {
            addingCommit: 'adding-commit',
            baselineHead: 'base',
            deadlineAt: '2026-08-01T00:20:00.000Z',
            heldEvaluations: 0,
            expectedPath: 'HANDOFF-2026-08-01-session1.md',
            kind: 'handoff-verified',
            observedHead: 'head',
            predecessorPath: null,
            requestedAt: '2026-08-01T00:00:00.000Z',
            sourcePaneId: 'pane-im',
            sourceSessionId: 'session-im',
            verifiedAt: '2026-08-01T00:00:40.000Z'
          }
        }
      }
    },
    {
      at: '2026-08-01T00:00:00.000Z',
      expectedAction: 'predecessor-action',
      paneId: 'pane-im',
      sessionId: 'session-im',
      workspaceId: 'ws'
    }
  );
}

async function assertPredecessorObservedSuccessorAdoptionCase(context: WatchdogSelfTestContext): Promise<void> {
  const observation = context.wakeObservation();
  const previous = predecessorObservedRotationState(observation);
  const fixture = context.createPollFixture({
    observe: () => ({ ...observation, observedAt: '2026-08-01T00:01:00.000Z' }),
    previous,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot')
        return context.snapshotRaw({ cwd: context.root, sessionId: 'session-successor', status: 'idle' });
      if (args[0] === 'agent' && args[1] === 'prompt')
        return context.agentResultRaw(args[3] === '/fixture-clear' ? 'done' : 'working');
      throw new Error(`unexpected predecessor-observed adoption command ${args.join(' ')}`);
    }
  });
  const resumeRequested = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    resumeRequested.lanes.ws.rotation.kind === 'resume-requested' &&
      resumeRequested.lanes.ws.rotation.replacementSessionId === 'session-successor',
    'expected the predecessor-observed clear to hold resume-requested pending verification'
  );
  const verificationFixture = context.createPollFixture({
    observe: (): BoardObservation => {
      const successor = successorWakeObservation(context);
      return {
        ...successor,
        observedAt: '2026-08-01T00:01:30.000Z',
        lanes: {
          ws: {
            ...successor.lanes.ws,
            issueMaster: { ...successor.lanes.ws.issueMaster, status: 'working', stateChangeSeq: 2 }
          }
        }
      };
    },
    previous: resumeRequested,
    readContextSidecar: () => null,
    runHerdr: (args: readonly string[]): string => {
      throw new Error(`unexpected resume verification command ${args.join(' ')}`);
    }
  });
  const adopted = await pollWatchdogOnce(context.scope, verificationFixture.dependencies);
  const epochs = parseIssueMasterMonitorEpochState(adopted.extensions);
  const binding = monitorBinding(epochs, laneBindingKey('ws'));
  assert(
    adopted.lanes.ws.rotation.kind === 'monitoring' &&
      adopted.lanes.ws.rotation.sessionId === 'session-successor' &&
      binding?.epoch === 2 &&
      binding.session_id === 'session-successor' &&
      classifyMonitorWatcher(epochs, laneWakeWatcherKey('ws')).kind === 'retired',
    'expected adoption to advance the successor epoch while observation remains on the predecessor'
  );
  await assertSuccessorWakeAfterPredecessorAdoption(context, adopted);
}

export async function runWatchdogTransportSelfTests(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
  await assertPredecessorObservedSuccessorAdoptionCase(context);
  assertCommittedWakeStarvationBoundary(context);
  await assertSurfaceRefusals(context);
  await assertCommittedBoundary(context);
  await assertAgentPromptStart(context);
  await assertAgentPromptFailure(context);
  await assertMalformedResult(context);
  await assertDoneResult(context);
  await assertBlockedResult(context);
  await assertRestartBoundaries(context, delivery);
  await assertRotatedLaneRetiresCommittedWake(context);
  await runCheckpointConsumerSelfTests(context.root);
}
