#!/usr/bin/env bun

import { createManualTriggerSource, type SupervisionTrigger, type SupervisionTriggerSource } from '../../../pair-orchestrator';
import { assert } from '../watchdog-contract';
import type { TransportDependencies, WatchdogWarningRecord } from '../watchdog-contract';
import { watchdogHandoverDirectory } from '../watchdog-infrastructure';
import { runWatchdogLoop } from '../watchdog-loop-api';
import { WATCHDOG_CYCLE_FAILURE_CAP, WATCHDOG_CYCLE_FAILURE_PACING_MS } from '../watchdog-loop-runtime';
import { watchdogLaunchScope, watchdogSessionDeclaration } from './lock-fixture';
import type { WatchdogSelfTestContext } from './self-test-context';

interface CycleWarning {
  consecutive: number;
  message: string;
}

interface CycleProbe {
  cycleWarnings: CycleWarning[];
  gapReads(): number;
  observations(): number;
  sleeps: number[];
  transport: TransportDependencies;
}

function lockFixture(context: WatchdogSelfTestContext): ReturnType<WatchdogSelfTestContext['createLockFixture']> {
  return context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
}

// One shared rig for every case below. The loop observes, fails exactly where the request says, and
// always ends by advancing the watchdog source snapshot so the run resolves `reload`: a thrown
// sentinel would be swallowed by the very guard these cases exist to prove.
function createCycleProbe(
  context: WatchdogSelfTestContext,
  request: {
    failGapReads: ReadonlySet<number>;
    failObservations: ReadonlySet<number>;
    stopAfterGapRead: number;
  }
): CycleProbe {
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  const cycleWarnings: CycleWarning[] = [];
  const sleeps: number[] = [];
  let observations = 0;
  let gapReads = 0;
  let stopping = false;
  const source: SupervisionTriggerSource = {
    ...createManualTriggerSource(),
    next: (): Promise<SupervisionTrigger> => {
      gapReads += 1;
      if (request.failGapReads.has(gapReads)) throw new Error(`gap-failure-${gapReads}`);
      if (gapReads >= request.stopAfterGapRead) {
        stopping = true;
        return Promise.resolve({ kind: 'source-change' });
      }
      return Promise.resolve({ kind: 'deadman' });
    }
  };
  return {
    cycleWarnings,
    gapReads: (): number => gapReads,
    observations: (): number => observations,
    sleeps,
    transport: {
      ...poll.dependencies,
      observe: (scope, previous) => {
        observations += 1;
        if (request.failObservations.has(observations)) throw new Error(`observe-failure-${observations}`);
        return poll.dependencies.observe(scope, previous);
      },
      sessionRegistryVerdict: () => ({ kind: 'selected', declaration: watchdogSessionDeclaration('session-old') }),
      openLoopTriggerSource: (): SupervisionTriggerSource => source,
      sleep: (milliseconds: number): Promise<void> => {
        sleeps.push(milliseconds);
        return poll.dependencies.sleep(milliseconds);
      },
      warn: (record: WatchdogWarningRecord): void => {
        if ('boundary' in record && record.boundary === 'poll-cycle')
          cycleWarnings.push({ consecutive: record.consecutive, message: record.message });
      },
      watchdogSourceSnapshot: () =>
        stopping ? { files: [{ filePath: 'issue-master-watchdog.ts', sourceText: 'advanced' }] } : { files: [] }
    }
  };
}

async function assertPollFailureSkipsAndPaces(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = lockFixture(context);
  const probe = createCycleProbe(context, {
    failGapReads: new Set(),
    failObservations: new Set([1]),
    stopAfterGapRead: 1
  });
  const outcome = await runWatchdogLoop(watchdogLaunchScope(context, 'session-old'), false, {
    lock: fixture.dependencies,
    transport: probe.transport
  });
  assert(outcome === 'reload', `expected the contained-failure run to end on the stop snapshot, got ${outcome}`);
  assert(
    probe.observations() === 2,
    `expected the loop to survive a failed poll and poll again, got ${probe.observations()}`
  );
  assert(
    probe.cycleWarnings.length === 1 && probe.cycleWarnings[0]?.consecutive === 1,
    `expected one cycle warning carrying consecutive 1, got ${JSON.stringify(probe.cycleWarnings)}`
  );
  assert(
    JSON.stringify(probe.sleeps) === JSON.stringify([WATCHDOG_CYCLE_FAILURE_PACING_MS]),
    `expected exactly one pacing sleep on the failure path, got ${JSON.stringify(probe.sleeps)}`
  );
  assert(fixture.removed() === 1, `expected exactly one lock release, got ${fixture.removed()}`);
}

async function assertGapFailureIsContained(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = lockFixture(context);
  const probe = createCycleProbe(context, {
    failGapReads: new Set([1]),
    failObservations: new Set(),
    stopAfterGapRead: 2
  });
  const outcome = await runWatchdogLoop(watchdogLaunchScope(context, 'session-old'), false, {
    lock: fixture.dependencies,
    transport: probe.transport
  });
  assert(outcome === 'reload', `expected a contained gap failure to leave the loop running, got ${outcome}`);
  assert(probe.observations() === 2, `expected another poll after the failed gap, got ${probe.observations()}`);
  assert(
    probe.cycleWarnings.length === 1 && probe.cycleWarnings[0]?.message === 'gap-failure-1',
    `expected the gap failure to warn through the cycle boundary, got ${JSON.stringify(probe.cycleWarnings)}`
  );
  assert(
    JSON.stringify(probe.sleeps) === JSON.stringify([WATCHDOG_CYCLE_FAILURE_PACING_MS]),
    `expected the gap failure path to pace, got ${JSON.stringify(probe.sleeps)}`
  );
  assert(fixture.removed() === 1, `expected exactly one lock release, got ${fixture.removed()}`);
}

async function assertStreakResetsAfterCleanIteration(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = lockFixture(context);
  const probe = createCycleProbe(context, {
    failGapReads: new Set(),
    failObservations: new Set([1, 2, 4]),
    stopAfterGapRead: 2
  });
  const outcome = await runWatchdogLoop(watchdogLaunchScope(context, 'session-old'), false, {
    lock: fixture.dependencies,
    transport: probe.transport
  });
  assert(outcome === 'reload', `expected the streak-reset run to end on the stop snapshot, got ${outcome}`);
  assert(
    JSON.stringify(probe.cycleWarnings.map((warning) => warning.consecutive)) === JSON.stringify([1, 2, 1]),
    `expected an error-free iteration to reset the streak, got ${JSON.stringify(probe.cycleWarnings)}`
  );
  assert(probe.sleeps.length === 3, `expected one pacing sleep per contained failure, got ${probe.sleeps.length}`);
  assert(fixture.removed() === 1, `expected exactly one lock release, got ${fixture.removed()}`);
}

async function assertCapWarnsThenRaises(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = lockFixture(context);
  const probe = createCycleProbe(context, {
    failGapReads: new Set(),
    failObservations: new Set(Array.from({ length: WATCHDOG_CYCLE_FAILURE_CAP }, (_value, index) => index + 1)),
    stopAfterGapRead: Number.MAX_SAFE_INTEGER
  });
  let raised: string | null = null;
  try {
    await runWatchdogLoop(watchdogLaunchScope(context, 'session-old'), false, {
      lock: fixture.dependencies,
      transport: probe.transport
    });
  } catch (error) {
    raised = error instanceof Error ? error.message : String(error);
  }
  assert(
    raised === `observe-failure-${WATCHDOG_CYCLE_FAILURE_CAP}`,
    `expected the capped failure to rethrow the original error, got ${raised}`
  );
  assert(
    probe.observations() === WATCHDOG_CYCLE_FAILURE_CAP,
    `expected the streak to end exactly at the cap, got ${probe.observations()}`
  );
  assert(
    probe.cycleWarnings.length === WATCHDOG_CYCLE_FAILURE_CAP &&
      probe.cycleWarnings[WATCHDOG_CYCLE_FAILURE_CAP - 1]?.consecutive === WATCHDOG_CYCLE_FAILURE_CAP,
    `expected the capped failure to warn with its streak before rethrowing, got ${JSON.stringify(probe.cycleWarnings)}`
  );
  assert(
    probe.sleeps.length === WATCHDOG_CYCLE_FAILURE_CAP - 1,
    `expected no pacing sleep on the raising failure, got ${probe.sleeps.length}`
  );
  assert(fixture.removed() === 1, `expected the capped worker to release its lock, got ${fixture.removed()}`);
}

async function assertOnceModeContainsWithoutPacing(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = lockFixture(context);
  const probe = createCycleProbe(context, {
    failGapReads: new Set(),
    failObservations: new Set([1]),
    stopAfterGapRead: 1
  });
  const outcome = await runWatchdogLoop(watchdogLaunchScope(context, 'session-old'), true, {
    lock: fixture.dependencies,
    transport: probe.transport
  });
  assert(outcome === 'completed', `expected a contained --once failure to complete, got ${outcome}`);
  assert(probe.observations() === 1, `expected --once to poll exactly once, got ${probe.observations()}`);
  assert(probe.gapReads() === 0, `expected --once to reach no loop gap, got ${probe.gapReads()}`);
  assert(probe.sleeps.length === 0, `expected --once to take no pacing sleep, got ${JSON.stringify(probe.sleeps)}`);
  assert(fixture.removed() === 1, `expected exactly one lock release, got ${fixture.removed()}`);
}

// The pre-poll handover boundary is inside the guard: a non-protocol failure raised while reading
// the handover directory skips the iteration instead of killing the worker. Typed refusal behaviour
// is unchanged and stays proved by `lock-self-test.ts:runWatchdogRefusedWakeGapSelfTest`.
async function assertHandoverBoundaryFailureIsContained(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = lockFixture(context);
  const probe = createCycleProbe(context, {
    failGapReads: new Set(),
    failObservations: new Set(),
    stopAfterGapRead: 1
  });
  const handoverDirectory = watchdogHandoverDirectory(context.scope);
  let armed = false;
  let thrown = false;
  const transport: TransportDependencies = {
    ...probe.transport,
    watchdogSourceSnapshot: () => {
      armed = true;
      return probe.transport.watchdogSourceSnapshot();
    }
  };
  const lock = {
    ...fixture.dependencies,
    listDirectory: (directory: string): readonly string[] => {
      if (armed && !thrown && directory === handoverDirectory) {
        thrown = true;
        throw new Error('handover-boundary-failure');
      }
      return fixture.dependencies.listDirectory(directory);
    }
  };
  const outcome = await runWatchdogLoop(watchdogLaunchScope(context, 'session-old'), false, { lock, transport });
  assert(outcome === 'reload', `expected a contained boundary failure to leave the loop running, got ${outcome}`);
  assert(thrown, 'expected the fixture to raise one handover-boundary failure inside the guard');
  assert(
    probe.cycleWarnings.length === 1 &&
      probe.cycleWarnings[0]?.message === 'handover-boundary-failure' &&
      probe.cycleWarnings[0]?.consecutive === 1,
    `expected one contained boundary warning, got ${JSON.stringify(probe.cycleWarnings)}`
  );
  assert(
    JSON.stringify(probe.sleeps) === JSON.stringify([WATCHDOG_CYCLE_FAILURE_PACING_MS]),
    `expected the boundary failure path to pace, got ${JSON.stringify(probe.sleeps)}`
  );
  assert(fixture.removed() === 1, `expected exactly one lock release, got ${fixture.removed()}`);
}

export async function runWatchdogCycleContainmentSelfTests(context: WatchdogSelfTestContext): Promise<void> {
  await assertPollFailureSkipsAndPaces(context);
  await assertGapFailureIsContained(context);
  await assertStreakResetsAfterCleanIteration(context);
  await assertCapWarnsThenRaises(context);
  await assertOnceModeContainsWithoutPacing(context);
  await assertHandoverBoundaryFailureIsContained(context);
}
