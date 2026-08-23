import * as path from 'path';
import { CommandExecutionError, selectSnapshotSession } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { RETRY_BACKOFF_MS, type HandoverDiagnosticsRecord } from './driver-model';
import type { WatchWorkerOptions } from './reconciliation-contract';
import { persistHandoverDiagnostics } from './narration';
import {
  DEAD_INCUMBENT_PROBE_CONFIRMATIONS,
  HANDOVER_LIVENESS_PROBE_MS,
  SessionLockProtocolError,
  SessionLockReclaimRaceError,
  handoverStallDue,
  type CurrentLockOwner,
  type HandoverContender,
  type LockOwner,
  type SessionLockAttemptResult,
  type SessionLockHandle,
  type StoredPairHandoverRequest,
  type StoredPairPendingRequest
} from './session-lock-contract';
import {
  acquireSessionLock,
  cleanupPairHandoverRequest,
  currentSessionLockDirectory,
  ownerIsLive,
  publishPairHandoverRequest,
  readPendingPairRequests,
  validateHandoverContender
} from './session-lock';

interface PairHandoverWaitEffects {
  fileExists(filePath: string): Promise<boolean>;
  now(): string;
  readText(filePath: string): Promise<string>;
  sleep(milliseconds: number): Promise<void>;
}

export interface PairHandoverProtocol {
  acquire(currentSessionId: string): Promise<SessionLockAttemptResult>;
  cleanup(stored: StoredPairHandoverRequest): Promise<void>;
  incumbentLive(owner: LockOwner): Promise<boolean>;
  publish(
    lockDirectory: string,
    request: { contender: CurrentLockOwner; incumbentOwnerRaw: string }
  ): Promise<StoredPairHandoverRequest>;
  read(lockDirectory: string): Promise<readonly StoredPairPendingRequest[]>;
  validate(contender: HandoverContender, currentSessionId: string): Promise<void>;
}

async function currentPairSession(options: WatchWorkerOptions, connector: HerdrConnector): Promise<string> {
  return selectSnapshotSession(await connector.snapshot(), options.workspaceId, options.paneId);
}

function createPairHandoverProtocol(workerOptions: WatchWorkerOptions, effects: HostEffects): PairHandoverProtocol {
  return {
    acquire: (currentSessionId): ReturnType<typeof acquireSessionLock> =>
      acquireSessionLock(effects, {
        currentSessionId,
        diagnosticsRunId: workerOptions.diagnostics.available ? workerOptions.diagnostics.run.runId : null,
        launchOwner: workerOptions.launchOwner,
        pairHostKind: 'watch',
        paneId: workerOptions.paneId
      }),
    cleanup: (stored): ReturnType<typeof cleanupPairHandoverRequest> => cleanupPairHandoverRequest(stored, effects),
    incumbentLive: (owner): Promise<boolean> =>
      tolerantIncumbentProbe(
        () => ownerIsLive(owner, effects),
        (message) => effects.warn(message)
      ),
    publish: (lockDirectory, request): ReturnType<typeof publishPairHandoverRequest> =>
      publishPairHandoverRequest(lockDirectory, request, effects),
    read: (lockDirectory): ReturnType<typeof readPendingPairRequests> =>
      readPendingPairRequests(lockDirectory, effects),
    validate: (contender, currentSessionId): ReturnType<typeof validateHandoverContender> =>
      validateHandoverContender(contender, currentSessionId, effects)
  };
}

export async function acquireWatchSessionLock(request: {
  workerOptions: WatchWorkerOptions;
  effects: HostEffects;
  connector: HerdrConnector;
  operational: OperationalState;
}): Promise<SessionLockHandle> {
  const { workerOptions, effects, connector, operational } = request;
  const currentSessionId =
    workerOptions.launchOwner.kind === 'session-owned' ? await currentPairSession(workerOptions, connector) : null;
  const attempt = await acquireSessionLock(effects, {
    currentSessionId,
    diagnosticsRunId: workerOptions.diagnostics.available ? workerOptions.diagnostics.run.runId : null,
    launchOwner: workerOptions.launchOwner,
    pairHostKind: 'watch',
    paneId: workerOptions.paneId
  });
  return attempt.kind === 'acquired'
    ? attempt.handle
    : waitForPairHandover({
        attempt,
        lockDirectory: currentSessionLockDirectory(effects),
        effects,
        protocol: createPairHandoverProtocol(workerOptions, effects),
        readCurrentSessionId: (): Promise<string> => currentPairSession(workerOptions, connector),
        persistDiagnostics: (record): Promise<void> => persistHandoverDiagnostics(operational, effects, record)
      });
}

export function handoverDiagnosticsRecord(
  request: StoredPairHandoverRequest,
  incumbent: LockOwner,
  evidence: {
    classification: HandoverDiagnosticsRecord['classification'];
    kind: HandoverDiagnosticsRecord['kind'];
    latestValidation: HandoverDiagnosticsRecord['latestValidation'];
    requestAgeMs: number;
    timestamp: string;
  }
): HandoverDiagnosticsRecord {
  return {
    reference: 'pending',
    kind: evidence.kind,
    timestamp: evidence.timestamp,
    lane: 'pair',
    workspaceId: request.request.contender.workspaceId,
    paneId: request.request.contender.paneId,
    contenderSessionId: request.request.contender.sessionId,
    contenderPid: request.request.contender.pid,
    contenderStartedAt: request.request.contender.startedAt,
    incumbentPid: incumbent.pid,
    incumbentStartedAt: incumbent.startedAt,
    requestAgeMs: evidence.requestAgeMs,
    classification: evidence.classification,
    latestValidation: evidence.latestValidation
  };
}

type PairHandoverWaitObservation =
  | { kind: 'waiting'; acknowledged: boolean; incumbentAlive: boolean | null }
  | { kind: 'acquired'; handle: SessionLockHandle }
  | { kind: 'owner-changed' };

// A liveness probe that cannot answer must never justify stealing a lock: a failed subprocess query
// reads as a live incumbent, and a later probe settles the question.
export async function tolerantIncumbentProbe(
  probe: () => Promise<boolean>,
  warn: (message: string) => void
): Promise<boolean> {
  try {
    return await probe();
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    warn(JSON.stringify({ kind: 'incumbent-probe-failed', message: error.message }));
    return true;
  }
}

async function acquireSurvivingReclaimRace(
  protocol: PairHandoverProtocol,
  currentSessionId: string
): Promise<SessionLockAttemptResult | { kind: 'owner-changed' }> {
  try {
    return await protocol.acquire(currentSessionId);
  } catch (error) {
    if (!(error instanceof SessionLockReclaimRaceError)) throw error;
    return { kind: 'owner-changed' };
  }
}

async function observePairHandoverWait(request: {
  attempt: Extract<SessionLockAttemptResult, { kind: 'handover' }>;
  stored: StoredPairHandoverRequest;
  currentSessionId: string;
  lockDirectory: string;
  protocol: PairHandoverProtocol;
  effects: PairHandoverWaitEffects;
  probeIncumbent: boolean;
}): Promise<PairHandoverWaitObservation> {
  const { attempt, stored, currentSessionId, lockDirectory, protocol, effects, probeIncumbent } = request;
  await protocol.validate(stored.request.contender, currentSessionId);
  const claims = (await protocol.read(lockDirectory)).filter((entry) => entry.request.kind === 'session-handover');
  if (claims.length > 1 || (claims.length === 1 && claims[0].raw !== stored.raw)) {
    throw new SessionLockProtocolError('Pair session handover request identity drifted', {
      filePath: stored.filePath,
      claimCount: claims.length
    });
  }
  const ownerPath = path.join(lockDirectory, 'owner.json');
  if (await effects.fileExists(ownerPath)) {
    const ownerRaw = await effects.readText(ownerPath);
    if (ownerRaw !== attempt.incumbentRaw) return { kind: 'owner-changed' };
    return {
      kind: 'waiting',
      acknowledged: claims.length === 0,
      incumbentAlive: probeIncumbent ? await protocol.incumbentLive(attempt.incumbent) : null
    };
  }
  const acquired = await acquireSurvivingReclaimRace(protocol, currentSessionId);
  if (acquired.kind === 'acquired') return { kind: 'acquired', handle: acquired.handle };
  return { kind: 'owner-changed' };
}

type PairHandoverWaitOutcome = { kind: 'acquired'; handle: SessionLockHandle } | { kind: 'owner-changed' };

interface PairHandoverLoopState {
  consecutiveDeadProbes: number;
  lastProbeAtMs: number | null;
  lastStallAtMs: number | null;
}

type PairHandoverStepOutcome = PairHandoverWaitOutcome | { kind: 'waiting'; state: PairHandoverLoopState };

async function settlePairHandoverObservation(
  observation: PairHandoverWaitObservation,
  protocol: PairHandoverProtocol,
  stored: StoredPairHandoverRequest
): Promise<
  PairHandoverWaitOutcome | { kind: 'waiting'; observation: Extract<PairHandoverWaitObservation, { kind: 'waiting' }> }
> {
  if (observation.kind === 'waiting') return { kind: 'waiting', observation };
  await protocol.cleanup(stored);
  return observation.kind === 'acquired' ? { kind: 'acquired', handle: observation.handle } : { kind: 'owner-changed' };
}

function deadProbeCount(previous: number, incumbentAlive: boolean | null): number {
  if (incumbentAlive === null) return previous;
  return incumbentAlive ? 0 : previous + 1;
}

async function advancePairHandoverWait(request: {
  attempt: Extract<SessionLockAttemptResult, { kind: 'handover' }>;
  effects: PairHandoverWaitEffects;
  lockDirectory: string;
  persistDiagnostics: (record: HandoverDiagnosticsRecord) => Promise<void>;
  protocol: PairHandoverProtocol;
  publishedAtMs: number;
  readCurrentSessionId: () => Promise<string>;
  state: PairHandoverLoopState;
  stored: StoredPairHandoverRequest;
}): Promise<PairHandoverStepOutcome> {
  const { attempt, effects, lockDirectory, persistDiagnostics, protocol, publishedAtMs, stored } = request;
  await effects.sleep(RETRY_BACKOFF_MS);
  const currentSessionId = await request.readCurrentSessionId();
  const probeAtMs = Date.parse(effects.now());
  const probeIncumbent =
    request.state.lastProbeAtMs === null || probeAtMs - request.state.lastProbeAtMs >= HANDOVER_LIVENESS_PROBE_MS;
  const observation = await observePairHandoverWait({
    attempt,
    stored,
    currentSessionId,
    lockDirectory,
    protocol,
    effects,
    probeIncumbent
  });
  const settled = await settlePairHandoverObservation(observation, protocol, stored);
  if (settled.kind !== 'waiting') return settled;
  const waiting = settled.observation;
  const consecutiveDeadProbes = deadProbeCount(request.state.consecutiveDeadProbes, waiting.incumbentAlive);
  if (consecutiveDeadProbes >= DEAD_INCUMBENT_PROBE_CONFIRMATIONS) {
    const reclaimed = await acquireSurvivingReclaimRace(protocol, currentSessionId);
    await protocol.cleanup(stored);
    return reclaimed.kind === 'acquired' ? { kind: 'acquired', handle: reclaimed.handle } : { kind: 'owner-changed' };
  }
  const now = effects.now();
  const nowMs = Date.parse(now);
  const stallDue = handoverStallDue(publishedAtMs, request.state.lastStallAtMs, nowMs);
  if (stallDue) {
    await persistDiagnostics(
      handoverDiagnosticsRecord(stored, attempt.incumbent, {
        kind: 'handover-stalled',
        classification: waiting.acknowledged ? 'acknowledged-draining' : 'unacknowledged',
        latestValidation: waiting.acknowledged ? 'request-consumed' : 'live-current',
        requestAgeMs: nowMs - publishedAtMs,
        timestamp: now
      })
    );
  }
  return {
    kind: 'waiting',
    state: {
      consecutiveDeadProbes,
      lastProbeAtMs: probeIncumbent ? probeAtMs : request.state.lastProbeAtMs,
      lastStallAtMs: stallDue ? nowMs : request.state.lastStallAtMs
    }
  };
}

async function waitForIncumbentRelease(request: {
  attempt: Extract<SessionLockAttemptResult, { kind: 'handover' }>;
  lockDirectory: string;
  effects: PairHandoverWaitEffects;
  protocol: PairHandoverProtocol;
  readCurrentSessionId: () => Promise<string>;
  persistDiagnostics: (record: HandoverDiagnosticsRecord) => Promise<void>;
}): Promise<PairHandoverWaitOutcome> {
  const { attempt, lockDirectory, effects, protocol, readCurrentSessionId, persistDiagnostics } = request;
  const stored = await protocol.publish(lockDirectory, {
    contender: attempt.contender,
    incumbentOwnerRaw: attempt.incumbentRaw
  });
  const publishedAtMs = Date.parse(stored.request.publishedAt);
  let state: PairHandoverLoopState = { consecutiveDeadProbes: 0, lastProbeAtMs: null, lastStallAtMs: null };
  await persistDiagnostics(
    handoverDiagnosticsRecord(stored, attempt.incumbent, {
      kind: 'handover-waiting',
      classification: 'unacknowledged',
      latestValidation: 'live-current',
      requestAgeMs: 0,
      timestamp: effects.now()
    })
  );
  try {
    for (;;) {
      const outcome = await advancePairHandoverWait({
        attempt,
        effects,
        lockDirectory,
        persistDiagnostics,
        protocol,
        publishedAtMs,
        readCurrentSessionId,
        state,
        stored
      });
      if (outcome.kind !== 'waiting') return outcome;
      state = outcome.state;
    }
  } catch (error) {
    await protocol.cleanup(stored);
    throw error;
  }
}

export async function waitForPairHandover(request: {
  attempt: Extract<SessionLockAttemptResult, { kind: 'handover' }>;
  lockDirectory: string;
  effects: PairHandoverWaitEffects;
  protocol: PairHandoverProtocol;
  readCurrentSessionId: () => Promise<string>;
  persistDiagnostics: (record: HandoverDiagnosticsRecord) => Promise<void>;
}): Promise<SessionLockHandle> {
  let attempt = request.attempt;
  for (;;) {
    const outcome = await waitForIncumbentRelease({ ...request, attempt });
    if (outcome.kind === 'acquired') return outcome.handle;
    // The incumbent died or was replaced mid-handshake. Re-enter ordinary acquisition instead of
    // crashing: a freed or stale lock is claimed, a live successor becomes the next incumbent to
    // wait on, and a duplicate of a live owner retires through the ordinary refusal path. Losing
    // a reclaim race simply means someone else just became the owner — acquire again.
    for (;;) {
      const next = await acquireSurvivingReclaimRace(request.protocol, await request.readCurrentSessionId());
      if (next.kind === 'acquired') return next.handle;
      if (next.kind === 'handover') {
        attempt = next;
        break;
      }
    }
  }
}
