import {
  WATCH_RELOAD_EXIT_CODE,
  createManualTriggerSource,
  type SupervisionTrigger,
  type SupervisionTriggerSource
} from '../../../pair-orchestrator';
import {
  runWatchdogSupervisor,
  WATCHDOG_CRASH_RESPAWN_CAP,
  WATCHDOG_HEALTHY_UPTIME_MS,
  WATCHDOG_RETIRE_EXIT_CODE,
  WATCHDOG_WORKER_FLAG,
  type WatchdogDeathRecord,
  type WatchdogSupervisorEffects,
  type WatchdogWorkerSpawnRequest
} from '../cli';
import { runWatchdogLoop } from '../watchdog-loop-api';
import { assert } from '../watchdog-contract';
import { watchdogLaunchScope, watchdogSessionDeclaration } from './lock-fixture';
import type { WatchdogSelfTestContext } from './self-test-context';

async function runWatchdogSourceReloadSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  let observations = 0;
  let snapshotReads = 0;
  const outcome = await runWatchdogLoop(watchdogLaunchScope(context, 'session-old'), false, {
    lock: fixture.dependencies,
    transport: {
      ...poll.dependencies,
      observe: (scope, previous) => {
        observations += 1;
        return poll.dependencies.observe(scope, previous);
      },
      sessionRegistryVerdict: () => ({ kind: 'selected', declaration: watchdogSessionDeclaration('session-old') }),
      openLoopTriggerSource: (): SupervisionTriggerSource => createManualTriggerSource([{ kind: 'source-change' }]),
      watchdogSourceSnapshot: () => {
        snapshotReads += 1;
        return snapshotReads === 1
          ? { files: [] }
          : { files: [{ filePath: 'issue-master-watchdog.ts', sourceText: 'advanced' }] };
      }
    }
  });
  assert(outcome === 'reload', `expected a source advance to end the loop with a reload outcome, got ${outcome}`);
  assert(observations === 1, `expected no extra poll before the reload exit, got ${observations}`);
  assert(fixture.removed() === 1, `expected the reloading worker to release its lock, got ${fixture.removed()}`);
}

async function runWatchdogSpuriousSourceChangeSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  let observations = 0;
  let gapReads = 0;
  const inner = createManualTriggerSource();
  const source: SupervisionTriggerSource = {
    ...inner,
    next: (): Promise<SupervisionTrigger> => {
      gapReads += 1;
      if (gapReads === 1) return Promise.resolve({ kind: 'source-change' });
      throw new Error('watchdog-spurious-stop');
    }
  };
  let stopped = false;
  try {
    await runWatchdogLoop(watchdogLaunchScope(context, 'session-old'), false, {
      lock: fixture.dependencies,
      transport: {
        ...poll.dependencies,
        observe: (scope, previous) => {
          observations += 1;
          return poll.dependencies.observe(scope, previous);
        },
        sessionRegistryVerdict: () => ({ kind: 'selected', declaration: watchdogSessionDeclaration('session-old') }),
        openLoopTriggerSource: (): SupervisionTriggerSource => source
      }
    });
  } catch (error) {
    stopped = error instanceof Error && error.message === 'watchdog-spurious-stop';
  }
  assert(stopped, 'expected the spurious source-change fixture to end at the second gap read');
  assert(gapReads === 2, `expected an unchanged snapshot to keep waiting in the gap, got ${gapReads} reads`);
  assert(observations === 1, `expected no reload and no re-poll on an unchanged snapshot, got ${observations}`);
  assert(fixture.removed() === 1, `expected exactly one lock release, got ${fixture.removed()}`);
}

async function runWatchdogDegradedCycleSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  let observations = 0;
  const cycleWarnings: string[] = [];
  let gapReads = 0;
  const inner = createManualTriggerSource();
  const source: SupervisionTriggerSource = {
    ...inner,
    next: (): Promise<SupervisionTrigger> => {
      gapReads += 1;
      if (gapReads === 1) return Promise.resolve({ kind: 'deadman' });
      throw new Error('watchdog-degraded-stop');
    }
  };
  let stopped = false;
  try {
    await runWatchdogLoop(watchdogLaunchScope(context, 'session-old'), false, {
      lock: fixture.dependencies,
      transport: {
        ...poll.dependencies,
        observe: (scope, previous) => {
          observations += 1;
          if (observations === 1) throw new Error('watchdog-degraded-cycle');
          return poll.dependencies.observe(scope, previous);
        },
        warn: (record): void => {
          if ('boundary' in record && record.boundary === 'poll-cycle') cycleWarnings.push(record.message);
        },
        sessionRegistryVerdict: () => ({ kind: 'selected', declaration: watchdogSessionDeclaration('session-old') }),
        openLoopTriggerSource: (): SupervisionTriggerSource => source
      }
    });
  } catch (error) {
    stopped = error instanceof Error && error.message === 'watchdog-degraded-stop';
  }
  assert(stopped, 'expected the degraded-cycle fixture to end at the second gap read');
  assert(observations === 2, `expected the loop to survive a failed cycle and poll again, got ${observations}`);
  assert(
    JSON.stringify(cycleWarnings) === '["watchdog-degraded-cycle"]',
    `expected one poll-cycle warning carrying the cycle failure, got ${JSON.stringify(cycleWarnings)}`
  );
  assert(fixture.removed() === 1, `expected exactly one lock release, got ${fixture.removed()}`);
}

interface SupervisorFixture {
  crashes: WatchdogDeathRecord[];
  effects: WatchdogSupervisorEffects;
  requests: WatchdogWorkerSpawnRequest[];
  sleeps: number[];
}

function createSupervisorFixture(statuses: readonly number[], uptimeMsPerSpawn: number): SupervisorFixture {
  const crashes: WatchdogDeathRecord[] = [];
  const requests: WatchdogWorkerSpawnRequest[] = [];
  const sleeps: number[] = [];
  let clock = 0;
  return {
    crashes,
    requests,
    sleeps,
    effects: {
      nowMs: () => clock,
      recordCrash: (record): void => {
        crashes.push(record);
      },
      sleepMs: (durationMs): void => {
        sleeps.push(durationMs);
      },
      spawnWorker: (request): number => {
        requests.push(request);
        clock += uptimeMsPerSpawn;
        const status = statuses[requests.length - 1];
        assert(status !== undefined, `supervisor fixture ran out of scripted statuses after ${requests.length} spawns`);
        return status;
      }
    }
  };
}

function runWatchdogSupervisorSelfTest(): void {
  const fixture = createSupervisorFixture([WATCH_RELOAD_EXIT_CODE, 1, 0], 0);
  const status = runWatchdogSupervisor(['--session-owner'], fixture.effects);
  assert(status === 0, `expected the supervisor to return the final worker status, got ${status}`);
  assert(
    fixture.requests.length === 3,
    `expected respawns after both the reload and the crash, got ${fixture.requests.length} spawns`
  );
  assert(
    fixture.crashes.length === 1 && JSON.stringify(fixture.crashes[0]?.cause) === '{"workerStatus":1}',
    `expected one crash record with the worker status, got ${JSON.stringify(fixture.crashes)}`
  );
  assert(
    JSON.stringify(fixture.sleeps) === '[1000]',
    `expected one base backoff, got ${JSON.stringify(fixture.sleeps)}`
  );
  assert(
    fixture.requests.every(
      (request) =>
        request.args[0]?.endsWith('issue-master-watchdog.ts') === true &&
        request.args.includes('--session-owner') &&
        request.args[request.args.length - 1] === WATCHDOG_WORKER_FLAG
    ),
    `expected each spawn to relaunch the watchdog entry with the worker flag, got ${JSON.stringify(fixture.requests)}`
  );
}

function runWatchdogSupervisorCrashCapSelfTest(): void {
  const fixture = createSupervisorFixture(
    Array.from({ length: WATCHDOG_CRASH_RESPAWN_CAP }, () => 1),
    0
  );
  const status = runWatchdogSupervisor([], fixture.effects);
  assert(status === 1, `expected the capped supervisor to surface the crash status, got ${status}`);
  assert(
    fixture.requests.length === WATCHDOG_CRASH_RESPAWN_CAP,
    `expected the cap to stop respawns at ${WATCHDOG_CRASH_RESPAWN_CAP}, got ${fixture.requests.length}`
  );
  assert(
    JSON.stringify(fixture.sleeps) === '[1000,2000,4000,8000]',
    `expected exponential backoff between crash respawns, got ${JSON.stringify(fixture.sleeps)}`
  );
}

function runWatchdogSupervisorHealthyResetSelfTest(): void {
  const fixture = createSupervisorFixture(
    [...Array.from({ length: WATCHDOG_CRASH_RESPAWN_CAP + 2 }, () => 1), 0],
    WATCHDOG_HEALTHY_UPTIME_MS
  );
  const status = runWatchdogSupervisor([], fixture.effects);
  assert(status === 0, `expected healthy uptime to reset the crash streak and outlast the cap, got status ${status}`);
  assert(
    fixture.sleeps.every((durationMs) => durationMs === 1000),
    `expected every backoff at base after streak resets, got ${JSON.stringify(fixture.sleeps)}`
  );
}

function runWatchdogSupervisorRetireSelfTest(): void {
  const fixture = createSupervisorFixture([WATCHDOG_RETIRE_EXIT_CODE], 0);
  const status = runWatchdogSupervisor([], fixture.effects);
  assert(status === 0, `expected a retired worker to end the supervisor cleanly, got ${status}`);
  assert(
    fixture.requests.length === 1 && fixture.crashes.length === 0,
    `expected no respawn and no crash record after a retire exit, got ${JSON.stringify(fixture)}`
  );
}

export async function runWatchdogSourceReloadSelfTests(context: WatchdogSelfTestContext): Promise<void> {
  await runWatchdogSourceReloadSelfTest(context);
  await runWatchdogSpuriousSourceChangeSelfTest(context);
  await runWatchdogDegradedCycleSelfTest(context);
  runWatchdogSupervisorSelfTest();
  runWatchdogSupervisorCrashCapSelfTest();
  runWatchdogSupervisorHealthyResetSelfTest();
  runWatchdogSupervisorRetireSelfTest();
}
