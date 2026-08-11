import * as path from 'path';
import { POLL_MS } from '../../../issue-master-liveness';
import {
  acknowledgeWatchdogHandoverRequest,
  acquireLock,
  lockDirectory,
  ownerPath,
  releaseLock,
  watchdogHandoverDirectory
} from '../watchdog-infrastructure';
import { assert } from '../watchdog-contract';
import type { SessionDeclaration, SessionRegistryVerdict } from '../../session-registry-model';
import { parseLockOwner, type LockOwner } from '../../../pair-orchestrator';
import { runWatchdogLoop } from '../watchdog-loop-api';
import { parseWatchdogOwnershipMode } from '../cli';
import type {
  TransportDependencies,
  WatchdogHandoverWarningRecord,
  WatchdogLaunchScope,
  WatchdogWarningRecord
} from '../watchdog-contract';
import type { WatchdogSelfTestContext } from './self-test-context';

function ownerRaw(owner: LockOwner): string {
  return `${JSON.stringify(owner)}\n`;
}

function sessionOwner(sessionId: string, pid: number, startedAt: string): LockOwner {
  return {
    pid,
    startedAt,
    sessionName: 'issue-master-watchdog',
    socketPath: 'issue-master-watchdog',
    workspaceId: 'ws',
    execRoot: 'D:/repo',
    diagnosticsRunId: null,
    paneId: 'pane-watchdog',
    ownership: { kind: 'session-owned', sessionId }
  };
}

function launchScope(context: WatchdogSelfTestContext, sessionId: string): WatchdogLaunchScope {
  return { ...context.scope, launchOwner: { kind: 'session-owned', sessionId } };
}

function declaration(sessionId: string): SessionDeclaration {
  return {
    claimantExecutable: 'claude',
    claimantPid: process.pid,
    claimantStartedAt: 'self-started',
    cwd: 'D:/repo',
    declaredAt: '2026-08-01T00:00:00.000Z',
    paneId: 'pane-watchdog',
    sessionId,
    workspaceId: 'ws'
  };
}

function isHandoverWarning(record: WatchdogWarningRecord): record is WatchdogHandoverWarningRecord {
  return (
    'kind' in record &&
    (record.kind === 'handover-waiting' ||
      record.kind === 'handover-acknowledged' ||
      record.kind === 'handover-stalled')
  );
}

function runWatchdogLockPolicySelfTests(context: WatchdogSelfTestContext): void {
  assert(
    parseWatchdogOwnershipMode([]) === 'operator-shell-owned' &&
      parseWatchdogOwnershipMode(['--operator-shell-owner']) === 'operator-shell-owned' &&
      parseWatchdogOwnershipMode(['--session-owner']) === 'session-owned',
    'expected watchdog bare, explicit operator, and explicit session ownership parsing'
  );
  let mixedOwnershipRejected = false;
  try {
    parseWatchdogOwnershipMode(['--session-owner', '--operator-shell-owner']);
  } catch (error) {
    mixedOwnershipRejected = error instanceof Error && error.message.includes('at most one');
  }
  assert(mixedOwnershipRejected, 'expected watchdog mixed ownership modes to reject');
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const acquired = acquireLock(context.scope, null, fixture.dependencies);
  if (acquired.kind !== 'acquired') throw new Error('Expected watchdog fixture lock acquisition');
  const handle = acquired.handle;
  assert(handle.directory.includes('watchdog.lock'), 'expected watchdog lock');
  releaseLock(handle, fixture.dependencies);

  const incumbent = sessionOwner('session-old', 1401, 'start-1401');
  const succession = context.createLockFixture({
    existingOwnerRaw: ownerRaw(incumbent),
    processStartedAtByPid: new Map([
      [1401, 'start-1401'],
      [process.pid, 'self-started']
    ])
  });
  const attempt = acquireLock(launchScope(context, 'session-new'), 'session-new', succession.dependencies);
  assert(attempt.kind === 'handover', 'expected watchdog lock acquisition to publish verified succession');
  if (attempt.kind !== 'handover') return;
  const incumbentHandle = {
    directory: lockDirectory(context.scope),
    ownerPath: ownerPath(context.scope),
    ownerRaw: ownerRaw(incumbent)
  };
  const acknowledged = acknowledgeWatchdogHandoverRequest(
    context.scope,
    { handle: incumbentHandle, currentSessionId: 'session-new' },
    succession.dependencies
  );
  assert(acknowledged !== null, 'expected watchdog incumbent to acknowledge its exact successor request');
  assert(
    succession.dependencies.readText(incumbentHandle.ownerPath) === incumbentHandle.ownerRaw,
    'expected acknowledgement to retain watchdog ownership until retirement'
  );
  releaseLock(incumbentHandle, succession.dependencies);
  const successor = acquireLock(launchScope(context, 'session-new'), 'session-new', succession.dependencies);
  assert(successor.kind === 'acquired', 'expected watchdog successor to acquire through the ordinary lock path');
  if (successor.kind === 'acquired') {
    const successorOwner = parseLockOwner(successor.handle.ownerRaw, successor.handle.ownerPath);
    assert(
      successorOwner.ownership.kind === 'session-owned' && successorOwner.ownership.sessionId === 'session-new',
      `expected watchdog successor owner bytes to carry the pinned session, got ${successor.handle.ownerRaw}`
    );
    releaseLock(successor.handle, succession.dependencies);
  }
}

async function runWatchdogSessionResolutionRefusalSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const refusedVerdicts: readonly SessionRegistryVerdict[] = [
    { kind: 'absent' },
    { kind: 'claimant-mismatch' },
    { kind: 'ambiguous-claimant', candidates: [declaration('session-a'), declaration('session-b')] }
  ];
  for (const verdict of refusedVerdicts) {
    const fixture = context.createLockFixture({
      existingOwnerRaw: null,
      processStartedAtByPid: new Map([[process.pid, 'self-started']])
    });
    const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
    let rejected = false;
    try {
      await runWatchdogLoop(launchScope(context, 'session-new'), true, {
        lock: fixture.dependencies,
        transport: { ...poll.dependencies, sessionRegistryVerdict: () => verdict }
      });
    } catch (error) {
      rejected = error instanceof Error && error.message.includes(`"verdict":"${verdict.kind}"`);
    }
    assert(rejected, `expected explicit watchdog session ownership to reject ${verdict.kind} registry evidence`);
    assert(fixture.removed() === 0, `expected ${verdict.kind} resolution failure before watchdog lock ownership`);
  }
}

async function runWatchdogBoundaryHandoverSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  const events: string[] = [];
  let currentSessionId = 'session-old';
  let observations = 0;
  const transport: TransportDependencies = {
    ...poll.dependencies,
    observe: (scope, previous) => {
      observations += 1;
      return poll.dependencies.observe(scope, previous);
    },
    sessionRegistryVerdict: () => ({ kind: 'selected' as const, declaration: declaration(currentSessionId) }),
    waitForLoopGap: (): Promise<'handover'> => {
      events.push('loop-gap');
      currentSessionId = 'session-new';
      const attempt = acquireLock(launchScope(context, currentSessionId), currentSessionId, fixture.dependencies);
      assert(attempt.kind === 'handover', 'expected loop-gap contender publication');
      return Promise.resolve('handover');
    },
    warn: (record: WatchdogWarningRecord): void => {
      if (isHandoverWarning(record) && record.kind === 'handover-acknowledged') events.push('handover-acknowledged');
      poll.dependencies.warn(record);
    },
    writeState: (scope, state): void => {
      events.push('poll-settled');
      poll.dependencies.writeState(scope, state);
    }
  };
  await runWatchdogLoop(launchScope(context, 'session-old'), false, { lock: fixture.dependencies, transport });
  assert(
    events.indexOf('poll-settled') < events.indexOf('loop-gap') &&
      events.indexOf('loop-gap') < events.indexOf('handover-acknowledged'),
    `expected poll settlement before boundary retirement, got ${events.join('|')}`
  );
  assert(observations === 1, `expected terminal handover retirement without another poll, got ${observations}`);
  assert(fixture.removed() === 1, `expected exactly one incumbent lock release, got ${fixture.removed()}`);
}

async function runWatchdogStallSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const incumbent = sessionOwner('session-old', 1501, 'start-1501');
  const fixture = context.createLockFixture({
    existingOwnerRaw: ownerRaw(incumbent),
    processStartedAtByPid: new Map([
      [1501, 'start-1501'],
      [process.pid, 'self-started']
    ])
  });
  const poll = context.createPollFixture({
    previous: null,
    runHerdr: () => context.agentResultRaw('idle'),
    startMs: Date.parse('2026-08-01T00:00:00.000Z')
  });
  const warnings: WatchdogWarningRecord[] = [];
  let nowMs = Date.parse('2026-08-01T00:00:00.000Z');
  let acknowledged = false;
  let released = false;
  const incumbentHandle = {
    directory: lockDirectory(context.scope),
    ownerPath: ownerPath(context.scope),
    ownerRaw: ownerRaw(incumbent)
  };
  const transport: TransportDependencies = {
    ...poll.dependencies,
    nowMs: (): number => nowMs,
    sessionRegistryVerdict: () => ({ kind: 'selected' as const, declaration: declaration('session-new') }),
    sleep: (milliseconds: number): Promise<void> => {
      nowMs += milliseconds;
      if (!acknowledged && nowMs >= Date.parse('2026-08-01T00:02:40.000Z')) {
        acknowledged = true;
        acknowledgeWatchdogHandoverRequest(
          context.scope,
          { handle: incumbentHandle, currentSessionId: 'session-new' },
          fixture.dependencies
        );
      }
      if (!released && nowMs >= Date.parse('2026-08-01T00:03:30.500Z')) {
        released = true;
        fixture.dependencies.removeDirectory(incumbentHandle.directory);
      }
      return Promise.resolve();
    },
    warn: (record: WatchdogWarningRecord): void => {
      warnings.push(record);
    }
  };
  await runWatchdogLoop(launchScope(context, 'session-new'), true, { lock: fixture.dependencies, transport });
  const handover = warnings.filter(
    (record): record is WatchdogHandoverWarningRecord =>
      isHandoverWarning(record) && record.kind !== 'handover-acknowledged'
  );
  assert(
    handover[0]?.kind === 'handover-waiting' &&
      handover[1]?.kind === 'handover-stalled' &&
      handover[1].requestAgeMs === 150_000 &&
      handover[1].classification === 'unacknowledged',
    `expected initial 150-second virtual stall evidence, got ${JSON.stringify(handover)}`
  );
  assert(
    handover[2]?.kind === 'handover-stalled' &&
      handover[2].requestAgeMs === 210_000 &&
      handover[2].classification === 'acknowledged-draining',
    `expected repeated 60-second virtual stall evidence, got ${JSON.stringify(handover)}`
  );
  assert(acknowledged, 'expected the simulated incumbent to acknowledge and drain');
  assert(released, 'expected the simulated incumbent to release');
  assert(fixture.removed() === 2, `expected incumbent and successor releases only, got ${fixture.removed()}`);
}

// A leftover request only its dead contender may remove must not collapse the poll cadence:
// the refused wake spends the remaining gap as a plain sleep instead of re-polling immediately.
async function runWatchdogRefusedWakeGapSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  const scope = launchScope(context, 'session-old');
  const gapSleeps: number[] = [];
  let refusals = 0;
  let observations = 0;
  let gapWakes = 0;
  const transport: TransportDependencies = {
    ...poll.dependencies,
    observe: (observedScope, previous) => {
      observations += 1;
      return poll.dependencies.observe(observedScope, previous);
    },
    sessionRegistryVerdict: () => ({ kind: 'selected' as const, declaration: declaration('session-old') }),
    sleep: (milliseconds: number): Promise<void> => {
      gapSleeps.push(milliseconds);
      return Promise.resolve();
    },
    waitForLoopGap: (): Promise<'handover'> => {
      gapWakes += 1;
      if (gapWakes > 1) throw new Error('watchdog-gap-stop');
      const deadContenderRequest = {
        kind: 'session-handover',
        contender: {
          sessionId: 'session-dead',
          pid: 424242,
          startedAt: 'gone',
          workspaceId: 'ws',
          paneId: 'pane-watchdog'
        },
        incumbentOwnerRaw: fixture.dependencies.readText('owner.json'),
        publishedAt: '2026-08-01T00:00:00.000Z'
      };
      fixture.dependencies.createExclusive(
        path.join(watchdogHandoverDirectory(scope), 'handover-dead.json'),
        `${JSON.stringify(deadContenderRequest)}\n`
      );
      return Promise.resolve('handover');
    },
    warn: (record: WatchdogWarningRecord): void => {
      if ('kind' in record && record.kind === 'handover-refused') refusals += 1;
      poll.dependencies.warn(record);
    }
  };
  let stopped = false;
  try {
    await runWatchdogLoop(scope, false, { lock: fixture.dependencies, transport });
  } catch (error) {
    stopped = error instanceof Error && error.message === 'watchdog-gap-stop';
  }
  assert(stopped, 'expected the refused-wake fixture to end at the second loop gap');
  assert(refusals > 0, 'expected the dead-contender request to be refused at the boundary');
  assert(
    gapSleeps.length === 1 && gapSleeps[0] === POLL_MS,
    `expected one remaining-gap sleep of ${POLL_MS} ms after the refused wake, got ${JSON.stringify(gapSleeps)}`
  );
  assert(observations === 2, `expected no immediate re-poll after the refused wake, got ${observations}`);
  assert(fixture.removed() === 1, `expected exactly one lock release, got ${fixture.removed()}`);
}

export async function runWatchdogLockSelfTests(context: WatchdogSelfTestContext): Promise<void> {
  runWatchdogLockPolicySelfTests(context);
  await runWatchdogSessionResolutionRefusalSelfTest(context);
  await runWatchdogBoundaryHandoverSelfTest(context);
  await runWatchdogRefusedWakeGapSelfTest(context);
  await runWatchdogStallSelfTest(context);
}
