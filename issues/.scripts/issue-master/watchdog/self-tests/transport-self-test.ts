#!/usr/bin/env bun

import { parseLivenessState, renderLivenessState } from '../../../issue-master-liveness';
import {
  laneBindingKey,
  laneWakeWatcherKey,
  monitorBinding,
  parseIssueMasterMonitorEpochState
} from '../../monitor-epochs';
import { CommandExecutionError, assert, herdrRequest } from '../watchdog-contract';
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
          'agent prompt stalled'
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
          'timed out'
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

export async function runWatchdogTransportSelfTests(
  context: WatchdogSelfTestContext,
  delivery: WatchdogDeliverySelfTestContext
): Promise<void> {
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
