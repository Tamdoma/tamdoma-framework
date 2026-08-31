#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { parseUserRenderer } from '../../issue-master-context-statusline';
import { DEADMAN_MS, nextWatchdogDeadline } from '../../issue-master-liveness';
import {
  BoundaryParseError,
  handoverStallDue,
  parseLockOwner,
  sameWatchSourceSnapshot,
  type HandoverContender,
  type LockOwner,
  type SupervisionTriggerSource,
  type WatchSourceSnapshot
} from '../../pair-orchestrator';
import type {
  LockDependencies,
  StoredWatchdogHandoverRequest,
  TransportDependencies,
  WatchdogHandoverWarningRecord,
  WatchdogLaunchScope,
  WatchdogLockHandle,
  WatchdogScope
} from './watchdog-contract';
import {
  WatchdogHandoverProtocolError,
  acknowledgeWatchdogHandoverRequest,
  acquireLock,
  cleanupWatchdogHandoverRequest,
  defaultDependencies,
  defaultLockDependencies,
  ownerPath,
  readLockOwnerRaw,
  readWatchdogHandoverRequests,
  releaseLock
} from './watchdog-infrastructure';
import { pollWatchdogCycle } from './poll-cycle-runtime';

const HANDOVER_WAIT_POLL_MS = 500;

export interface WatchdogLoopDependencies {
  lock: LockDependencies;
  transport: TransportDependencies;
}

function selectedRegistrySession(scope: WatchdogLaunchScope, dependencies: TransportDependencies): string {
  const verdict = dependencies.sessionRegistryVerdict(scope);
  if (verdict.kind !== 'selected') {
    throw new WatchdogHandoverProtocolError('Watchdog current session evidence is not selected', {
      workspaceId: scope.workspaceId,
      paneId: scope.paneId,
      verdict: verdict.kind
    });
  }
  return verdict.declaration.sessionId;
}

function launchSessionEvidence(scope: WatchdogLaunchScope, dependencies: TransportDependencies): string | null {
  if (scope.launchOwner.kind === 'operator-shell-owned') return null;
  const current = selectedRegistrySession(scope, dependencies);
  if (current !== scope.launchOwner.sessionId) {
    throw new WatchdogHandoverProtocolError('Watchdog launch session is no longer current', {
      workspaceId: scope.workspaceId,
      paneId: scope.paneId,
      launchSessionId: scope.launchOwner.sessionId,
      currentSessionId: current
    });
  }
  return current;
}

function handoverWarning(evidence: {
  kind: WatchdogHandoverWarningRecord['kind'];
  request: StoredWatchdogHandoverRequest;
  incumbent: LockOwner;
  nowMs: number;
  acknowledged: boolean;
}): WatchdogHandoverWarningRecord {
  const { kind, request, incumbent, nowMs, acknowledged } = evidence;
  return {
    kind,
    lane: 'watchdog',
    workspaceId: request.request.contender.workspaceId,
    paneId: request.request.contender.paneId,
    contenderSessionId: request.request.contender.sessionId,
    contenderPid: request.request.contender.pid,
    contenderStartedAt: request.request.contender.startedAt,
    incumbentPid: incumbent.pid,
    incumbentStartedAt: incumbent.startedAt,
    requestAgeMs: Math.max(0, nowMs - Date.parse(request.request.publishedAt)),
    classification: acknowledged ? 'acknowledged-draining' : 'unacknowledged',
    latestValidation: acknowledged ? 'request-consumed' : 'live-current'
  };
}

function validateWaitingContender(
  contender: HandoverContender,
  currentSessionId: string,
  dependencies: LockDependencies
): void {
  const startedAt = dependencies.processStartedAt(contender.pid);
  if (startedAt !== contender.startedAt || currentSessionId !== contender.sessionId) {
    throw new WatchdogHandoverProtocolError('Watchdog waiting contender validation failed', {
      contender: JSON.stringify(contender),
      observedStartedAt: startedAt ?? null,
      currentSessionId
    });
  }
}

function ownHandoverRequest(
  scope: WatchdogScope,
  incumbentRaw: string,
  dependencies: LockDependencies
): StoredWatchdogHandoverRequest | null {
  const requests = readWatchdogHandoverRequests(scope, dependencies);
  if (requests.length > 1)
    throw new WatchdogHandoverProtocolError('Conflicting watchdog handover claims', {
      requestCount: requests.length
    });
  const request = requests[0];
  if (request !== undefined && request.request.incumbentOwnerRaw !== incumbentRaw) {
    throw new WatchdogHandoverProtocolError('Watchdog handover request owner binding drifted', {
      filePath: request.filePath,
      expectedOwnerRaw: incumbentRaw,
      requestOwnerRaw: request.request.incumbentOwnerRaw
    });
  }
  return request ?? null;
}

async function waitForWatchdogHandover(
  scope: WatchdogLaunchScope,
  attempt: Extract<ReturnType<typeof acquireLock>, { kind: 'handover' }>,
  dependencies: WatchdogLoopDependencies
): Promise<WatchdogLockHandle> {
  const stored = ownHandoverRequest(scope, attempt.incumbentRaw, dependencies.lock);
  if (stored === null)
    throw new WatchdogHandoverProtocolError('Published watchdog handover request is missing', {
      workspaceId: scope.workspaceId,
      paneId: scope.paneId
    });
  const publishedAtMs = Date.parse(stored.request.publishedAt);
  let lastStallAtMs: number | null = null;
  dependencies.transport.warn(
    handoverWarning({
      kind: 'handover-waiting',
      request: stored,
      incumbent: attempt.incumbent,
      nowMs: dependencies.transport.nowMs(),
      acknowledged: false
    })
  );
  try {
    for (;;) {
      await dependencies.transport.sleep(HANDOVER_WAIT_POLL_MS);
      const currentSessionId = launchSessionEvidence(scope, dependencies.transport);
      if (currentSessionId === null) throw new Error('Session handover contender cannot be operator-owned');
      validateWaitingContender(stored.request.contender, currentSessionId, dependencies.lock);
      const request = ownHandoverRequest(scope, attempt.incumbentRaw, dependencies.lock);
      const currentOwnerRaw = readLockOwnerRaw(ownerPath(scope), dependencies.lock);
      if (currentOwnerRaw === null) {
        const acquired = acquireLock(scope, currentSessionId, dependencies.lock);
        if (acquired.kind !== 'acquired')
          throw new WatchdogHandoverProtocolError('Watchdog handover did not reach ordinary acquisition', {
            workspaceId: scope.workspaceId,
            paneId: scope.paneId
          });
        cleanupWatchdogHandoverRequest(scope, attempt.contender, dependencies.lock);
        return acquired.handle;
      }
      if (currentOwnerRaw !== attempt.incumbentRaw) {
        throw new WatchdogHandoverProtocolError('Watchdog owner drifted while contender waited', {
          expectedOwnerRaw: attempt.incumbentRaw,
          observedOwnerRaw: currentOwnerRaw
        });
      }
      const nowMs = dependencies.transport.nowMs();
      if (handoverStallDue(publishedAtMs, lastStallAtMs, nowMs)) {
        dependencies.transport.warn(
          handoverWarning({
            kind: 'handover-stalled',
            request: stored,
            incumbent: attempt.incumbent,
            nowMs,
            acknowledged: request === null
          })
        );
        lastStallAtMs = nowMs;
      }
    }
  } catch (error) {
    cleanupWatchdogHandoverRequest(scope, attempt.contender, dependencies.lock);
    throw error;
  }
}

async function acquireWatchdogLoopLock(
  scope: WatchdogLaunchScope,
  dependencies: WatchdogLoopDependencies
): Promise<WatchdogLockHandle> {
  const attempt = acquireLock(scope, launchSessionEvidence(scope, dependencies.transport), dependencies.lock);
  return attempt.kind === 'acquired' ? attempt.handle : waitForWatchdogHandover(scope, attempt, dependencies);
}

function acceptHandoverAtBoundary(
  scope: WatchdogLaunchScope,
  handle: WatchdogLockHandle,
  dependencies: WatchdogLoopDependencies
): boolean {
  try {
    const requests = readWatchdogHandoverRequests(scope, dependencies.lock);
    if (requests.length === 0) return false;
    const currentSessionId = selectedRegistrySession(scope, dependencies.transport);
    const acknowledged = acknowledgeWatchdogHandoverRequest(scope, { handle, currentSessionId }, dependencies.lock);
    if (acknowledged === null) return false;
    const incumbent = parseLockOwner(handle.ownerRaw, handle.ownerPath);
    dependencies.transport.warn(
      handoverWarning({
        kind: 'handover-acknowledged',
        request: acknowledged,
        incumbent,
        nowMs: dependencies.transport.nowMs(),
        acknowledged: true
      })
    );
    return true;
  } catch (error) {
    if (!(error instanceof WatchdogHandoverProtocolError || error instanceof BoundaryParseError)) throw error;
    dependencies.transport.warn({
      kind: 'handover-refused',
      lane: 'watchdog',
      workspaceId: scope.workspaceId,
      paneId: scope.paneId,
      reason: error.message
    });
    return false;
  }
}

export type WatchdogLoopOutcome = 'completed' | 'reload';

// The whole active iteration shares one failure streak. An error-free iteration resets it.
export const WATCHDOG_CYCLE_FAILURE_CAP = 10;
// Match WATCHDOG_HEALTHY_UPTIME_MS: one thirtieth of DEADMAN_MS, giving the cap a nine-minute floor.
export const WATCHDOG_CYCLE_FAILURE_PACING_MS = 60_000;

export function watchdogCycleDisposition(consecutiveFailures: number): 'skip' | 'raise' {
  return consecutiveFailures >= WATCHDOG_CYCLE_FAILURE_CAP ? 'raise' : 'skip';
}

// A handover wake is accepted at this boundary, while a refused request that stays on disk must
// not re-arm the trigger or collapse the event-driven loop into a busy loop.
async function spendLoopGap(
  scope: WatchdogLaunchScope,
  lock: WatchdogLockHandle,
  dependencies: WatchdogLoopDependencies,
  wait: {
    readonly triggers: SupervisionTriggerSource;
    readonly blockedWorkspaceIds: ReadonlySet<string>;
    readonly sourceAtLaunch: WatchSourceSnapshot;
  }
): Promise<'continue' | 'retire' | 'reload'> {
  for (;;) {
    const state = dependencies.transport.readState(scope);
    const deadline =
      state === null
        ? { atMs: dependencies.transport.nowMs() + DEADMAN_MS, kind: 'deadman' as const }
        : nextWatchdogDeadline(state, dependencies.transport.nowMs(), wait.blockedWorkspaceIds);
    const trigger = await wait.triggers.next(deadline);
    if (trigger.kind === 'source-change') {
      if (!sameWatchSourceSnapshot(wait.sourceAtLaunch, dependencies.transport.watchdogSourceSnapshot()))
        return 'reload';
      continue;
    }
    if (trigger.kind !== 'handover') return 'continue';
    if (acceptHandoverAtBoundary(scope, lock, dependencies)) return 'retire';
  }
}

export async function runWatchdogLoop(
  scope: WatchdogLaunchScope,
  once: boolean,
  dependencies: WatchdogLoopDependencies
): Promise<WatchdogLoopOutcome> {
  const lock = await acquireWatchdogLoopLock(scope, dependencies);
  let outcome: WatchdogLoopOutcome = 'completed';
  try {
    const sourceAtLaunch = dependencies.transport.watchdogSourceSnapshot();
    const triggers = dependencies.transport.openLoopTriggerSource(scope, lock.ownerRaw);
    try {
      let running = true;
      let cycleFailures = 0;
      while (running) {
        try {
          if (acceptHandoverAtBoundary(scope, lock, dependencies)) break;
          const cycle = await pollWatchdogCycle(scope, dependencies.transport);
          if (acceptHandoverAtBoundary(scope, lock, dependencies)) break;
          running = !once;
          if (running) {
            const gap = await spendLoopGap(scope, lock, dependencies, {
              triggers,
              blockedWorkspaceIds: cycle.blockedWorkspaceIds,
              sourceAtLaunch
            });
            if (gap === 'retire') break;
            if (gap === 'reload') {
              outcome = 'reload';
              break;
            }
          }
          cycleFailures = 0;
        } catch (error) {
          const failures = cycleFailures + 1;
          const message = error instanceof Error ? error.message : String(error);
          const stack = error instanceof Error ? (error.stack ?? null) : null;
          dependencies.transport.warn({
            boundary: 'poll-cycle',
            consecutive: failures,
            workspaceId: scope.workspaceId,
            message,
            stack
          });
          if (watchdogCycleDisposition(failures) === 'raise') throw error;
          cycleFailures = failures;
          if (once) {
            running = false;
          } else {
            await dependencies.transport.sleep(WATCHDOG_CYCLE_FAILURE_PACING_MS);
          }
        }
      }
    } finally {
      triggers.close();
    }
  } finally {
    releaseLock(lock, dependencies.lock);
  }
  return outcome;
}

export async function runLoop(scope: WatchdogLaunchScope, once: boolean): Promise<WatchdogLoopOutcome> {
  const home = process.env.HOME ?? process.env.USERPROFILE;
  if (home === undefined || home.trim().length === 0)
    throw new Error('Issue-master watchdog requires HOME or USERPROFILE to validate the user statusline renderer');
  parseUserRenderer(fs.readFileSync(path.join(home, '.claude', 'settings.json'), 'utf8'));
  return runWatchdogLoop(scope, once, { transport: defaultDependencies(), lock: defaultLockDependencies() });
}
