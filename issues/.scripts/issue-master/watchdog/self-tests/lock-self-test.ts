import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  acknowledgeWatchdogHandoverRequest,
  acquireLock,
  lockDirectory,
  ownerPath,
  releaseLock,
  watchdogHandoverDirectory
} from '../watchdog-infrastructure';
import { assert } from '../watchdog-contract';
import type { SessionRegistryVerdict } from '../../session-registry-model';
import {
  createFilteredFilesystemTriggerSource,
  createManualTriggerSource,
  createSelfWriteFileChangeFilter,
  parseLockOwner,
  type LockOwner
} from '../../../pair-orchestrator';
import type { SupervisionTrigger, SupervisionTriggerSource } from '../../../pair-orchestrator';
import { runWatchdogLoop } from '../watchdog-loop-api';
import { parseWatchdogOwnershipMode } from '../cli';
import { nextState } from '../../liveness-policy';
import { issueMasterWorkspaceDirectory } from '../../../issue-master-liveness';
import { persistWatchdogLivenessState } from '../event-source-observation';
import type { TransportDependencies, WatchdogHandoverWarningRecord, WatchdogWarningRecord } from '../watchdog-contract';
import type { WatchdogSelfTestContext } from './self-test-context';
import { watchdogLaunchScope as launchScope, watchdogSessionDeclaration as declaration } from './lock-fixture';
import { runWatchdogSourceReloadSelfTests } from './source-reload-self-test';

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
    pairHostKind: null,
    paneId: 'pane-watchdog',
    ownership: { kind: 'session-owned', sessionId }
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
    openLoopTriggerSource: () => {
      const source = createManualTriggerSource();
      source.next = (): Promise<{ kind: 'handover' }> => {
        events.push('loop-gap');
        currentSessionId = 'session-new';
        const attempt = acquireLock(launchScope(context, currentSessionId), currentSessionId, fixture.dependencies);
        assert(attempt.kind === 'handover', 'expected loop-gap contender publication');
        return Promise.resolve({ kind: 'handover' });
      };
      return source;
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
    openLoopTriggerSource: () => {
      const source = createManualTriggerSource();
      source.next = (): Promise<SupervisionTrigger> => {
        gapWakes += 1;
        if (gapWakes > 1) return Promise.resolve({ kind: 'source-change' });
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
        return Promise.resolve({ kind: 'file-change' });
      };
      return source;
    },
    warn: (record: WatchdogWarningRecord): void => {
      if ('kind' in record && record.kind === 'handover-refused') refusals += 1;
      poll.dependencies.warn(record);
    }
  };
  const outcome = await runWatchdogLoop(scope, false, {
    lock: fixture.dependencies,
    transport: {
      ...transport,
      watchdogSourceSnapshot: () =>
        gapWakes > 1 ? { files: [{ filePath: 'issue-master-watchdog.ts', sourceText: 'advanced' }] } : { files: [] }
    }
  });
  assert(outcome === 'reload', 'expected the refused-wake fixture to end at the second loop gap');
  assert(refusals > 0, 'expected the dead-contender request to be refused at the boundary');
  assert(gapWakes === 2, `expected the refused request not to re-arm the source, got ${gapWakes} source reads`);
  assert(observations === 2, `expected no immediate re-poll after the refused wake, got ${observations}`);
  assert(fixture.removed() === 1, `expected exactly one lock release, got ${fixture.removed()}`);
}

async function runWatchdogTriggerOpenFailureSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  let rejected = false;
  try {
    await runWatchdogLoop(launchScope(context, 'session-old'), true, {
      lock: fixture.dependencies,
      transport: {
        ...poll.dependencies,
        sessionRegistryVerdict: () => ({ kind: 'selected', declaration: declaration('session-old') }),
        openLoopTriggerSource: (): never => {
          throw new Error('trigger-open-failed');
        }
      }
    });
  } catch (error) {
    rejected = error instanceof Error && error.message === 'trigger-open-failed';
  }
  assert(rejected, 'expected trigger-source open failure to propagate');
  assert(fixture.removed() === 1, `expected trigger-source open failure to release the lock, got ${fixture.removed()}`);
}

async function runWatchdogNoEventNoEvaluationSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  let observations = 0;
  let stopWait: ((trigger: SupervisionTrigger) => void) | undefined;
  let sourceAdvanced = false;
  const source: SupervisionTriggerSource = {
    close: (): void => undefined,
    next: (): Promise<SupervisionTrigger> =>
      new Promise((resolve) => {
        stopWait = resolve;
      }),
    push: (): void => undefined
  };
  const running = runWatchdogLoop(launchScope(context, 'session-old'), false, {
    lock: fixture.dependencies,
    transport: {
      ...poll.dependencies,
      observe: (scope, previous) => {
        observations += 1;
        return poll.dependencies.observe(scope, previous);
      },
      sessionRegistryVerdict: () => ({ kind: 'selected', declaration: declaration('session-old') }),
      openLoopTriggerSource: (): SupervisionTriggerSource => source,
      watchdogSourceSnapshot: () =>
        sourceAdvanced ? { files: [{ filePath: 'issue-master-watchdog.ts', sourceText: 'advanced' }] } : { files: [] }
    }
  });
  for (let attempt = 0; attempt < 20 && stopWait === undefined; attempt += 1) await Promise.resolve();
  await poll.dependencies.sleep(60_000);
  await Promise.resolve();
  assert(observations === 1, 'expected runWatchdogLoop not to evaluate while fake time advances without an event');
  sourceAdvanced = true;
  stopWait?.({ kind: 'source-change' });
  assert((await running) === 'reload', 'expected the no-event watchdog fixture to stop at its explicit test boundary');
}

async function runWatchdogExternalLivenessChangeSelfTest(context: WatchdogSelfTestContext): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'watchdog-liveness-trigger-'));
  const livenessPath = path.join(root, 'liveness.json');
  fs.writeFileSync(livenessPath, 'initial\n');
  const filter = createSelfWriteFileChangeFilter((filePath): string => fs.readFileSync(filePath, 'utf8'));
  const filesystemSource = createFilteredFilesystemTriggerSource([livenessPath], [], (filePath): boolean =>
    filter.accept(filePath)
  );
  let observations = 0;
  const observationCount = (): number => observations;
  // The loop degrades a failed cycle instead of dying on it, so the fixture stops at the gap
  // read after the second evaluation rather than by throwing from observe.
  const source: SupervisionTriggerSource = {
    ...filesystemSource,
    next: (_deadline, signal): Promise<SupervisionTrigger> => {
      if (observationCount() >= 2) return Promise.resolve({ kind: 'source-change' });
      return filesystemSource.next(undefined, signal);
    }
  };
  const fixture = context.createLockFixture({
    existingOwnerRaw: null,
    processStartedAtByPid: new Map([[process.pid, 'self-started']])
  });
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  const running = runWatchdogLoop(launchScope(context, 'session-old'), false, {
    lock: fixture.dependencies,
    transport: {
      ...poll.dependencies,
      observe: (scope, previous) => {
        observations += 1;
        if (observations === 2) throw new Error('external-liveness-evaluated');
        return poll.dependencies.observe(scope, previous);
      },
      sessionRegistryVerdict: () => ({ kind: 'selected', declaration: declaration('session-old') }),
      openLoopTriggerSource: (): SupervisionTriggerSource => source,
      watchdogSourceSnapshot: () =>
        observationCount() >= 2
          ? { files: [{ filePath: 'issue-master-watchdog.ts', sourceText: 'advanced' }] }
          : { files: [] },
      writeState: (_scope, state): void => {
        const content = JSON.stringify(state);
        filter.record(livenessPath, content);
        fs.writeFileSync(`${livenessPath}.tmp`, content);
        fs.renameSync(`${livenessPath}.tmp`, livenessPath);
      }
    }
  });
  const observed = running.then(
    (outcome): boolean => outcome === 'reload',
    () => false
  );
  await Bun.sleep(50);
  assert(
    observationCount() === 1,
    `expected the watchdog's own liveness write to stay silent, got ${observationCount()} polls`
  );
  fs.writeFileSync(`${livenessPath}.tmp`, 'external-change\n');
  fs.renameSync(`${livenessPath}.tmp`, livenessPath);
  try {
    assert(await observed, 'expected an external liveness write to trigger one fresh watchdog evaluation');
  } finally {
    fs.rmSync(root, { recursive: true });
  }
  assert(
    observationCount() >= 2,
    `expected at least one evaluation after the external liveness write, got ${observationCount()}`
  );
}

function runWatchdogPersistedSelfWriteSelfTest(context: WatchdogSelfTestContext): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'watchdog-persisted-self-write-'));
  const scope = { controlRoot: root, workspaceId: context.scope.workspaceId };
  const livenessPath = path.join(issueMasterWorkspaceDirectory(root, scope.workspaceId), 'liveness.json');
  const filter = createSelfWriteFileChangeFilter((filePath): string | null =>
    fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null
  );
  const poll = context.createPollFixture({ previous: null, runHerdr: () => context.agentResultRaw('idle') });
  const state = nextState(null, poll.dependencies.observe(context.scope, null));
  persistWatchdogLivenessState({ scope, state, record: (filePath, content): void => filter.record(filePath, content) });
  assert(!filter.accept(livenessPath), 'expected the real persisted liveness bytes to match the self-write marker');
  fs.rmSync(root, { recursive: true });
}

export async function runWatchdogLockSelfTests(context: WatchdogSelfTestContext): Promise<void> {
  runWatchdogLockPolicySelfTests(context);
  await runWatchdogSessionResolutionRefusalSelfTest(context);
  await runWatchdogBoundaryHandoverSelfTest(context);
  await runWatchdogRefusedWakeGapSelfTest(context);
  await runWatchdogNoEventNoEvaluationSelfTest(context);
  runWatchdogPersistedSelfWriteSelfTest(context);
  await runWatchdogExternalLivenessChangeSelfTest(context);
  await runWatchdogTriggerOpenFailureSelfTest(context);
  await runWatchdogStallSelfTest(context);
  await runWatchdogSourceReloadSelfTests(context);
}
