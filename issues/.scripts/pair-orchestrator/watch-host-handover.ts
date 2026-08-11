import * as path from 'path';
import { WATCH_POLL_MS, type HandoverDiagnosticsRecord } from './driver-model';
import {
  SessionLockProtocolError,
  handoverStallDue,
  type CurrentLockOwner,
  type HandoverContender,
  type LockOwner,
  type SessionLockAttemptResult,
  type SessionLockHandle,
  type StoredPairHandoverRequest,
  type StoredPairPendingRequest
} from './session-lock-contract';

interface PairHandoverWaitEffects {
  fileExists(filePath: string): Promise<boolean>;
  now(): string;
  readText(filePath: string): Promise<string>;
  sleep(milliseconds: number): Promise<void>;
}

export interface PairHandoverProtocol {
  acquire(currentSessionId: string): Promise<SessionLockAttemptResult>;
  cleanup(stored: StoredPairHandoverRequest): Promise<void>;
  publish(
    lockDirectory: string,
    request: { contender: CurrentLockOwner; incumbentOwnerRaw: string }
  ): Promise<StoredPairHandoverRequest>;
  read(lockDirectory: string): Promise<readonly StoredPairPendingRequest[]>;
  validate(contender: HandoverContender, currentSessionId: string): Promise<void>;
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
  { kind: 'waiting'; acknowledged: boolean } | { kind: 'acquired'; handle: SessionLockHandle };

async function observePairHandoverWait(request: {
  attempt: Extract<SessionLockAttemptResult, { kind: 'handover' }>;
  stored: StoredPairHandoverRequest;
  currentSessionId: string;
  lockDirectory: string;
  protocol: PairHandoverProtocol;
  effects: PairHandoverWaitEffects;
}): Promise<PairHandoverWaitObservation> {
  const { attempt, stored, currentSessionId, lockDirectory, protocol, effects } = request;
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
    if (ownerRaw !== attempt.incumbentRaw) {
      throw new SessionLockProtocolError('Pair session handover owner drifted while waiting', {
        ownerPath,
        expectedOwnerRaw: attempt.incumbentRaw,
        observedOwnerRaw: ownerRaw
      });
    }
    return { kind: 'waiting', acknowledged: claims.length === 0 };
  }
  const acquired = await protocol.acquire(currentSessionId);
  if (acquired.kind !== 'acquired') {
    throw new SessionLockProtocolError('Pair session handover did not reach ordinary acquisition', {
      lockDirectory
    });
  }
  return { kind: 'acquired', handle: acquired.handle };
}

export async function waitForPairHandover(request: {
  attempt: Extract<SessionLockAttemptResult, { kind: 'handover' }>;
  lockDirectory: string;
  effects: PairHandoverWaitEffects;
  protocol: PairHandoverProtocol;
  readCurrentSessionId: () => Promise<string>;
  persistDiagnostics: (record: HandoverDiagnosticsRecord) => Promise<void>;
}): Promise<SessionLockHandle> {
  const { attempt, lockDirectory, effects, protocol, readCurrentSessionId, persistDiagnostics } = request;
  const stored = await protocol.publish(lockDirectory, {
    contender: attempt.contender,
    incumbentOwnerRaw: attempt.incumbentRaw
  });
  const publishedAtMs = Date.parse(stored.request.publishedAt);
  let lastStallAtMs: number | null = null;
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
      await effects.sleep(WATCH_POLL_MS);
      const currentSessionId = await readCurrentSessionId();
      const observation = await observePairHandoverWait({
        attempt,
        stored,
        currentSessionId,
        lockDirectory,
        protocol,
        effects
      });
      if (observation.kind === 'acquired') {
        await protocol.cleanup(stored);
        return observation.handle;
      }
      const now = effects.now();
      const nowMs = Date.parse(now);
      if (handoverStallDue(publishedAtMs, lastStallAtMs, nowMs)) {
        await persistDiagnostics(
          handoverDiagnosticsRecord(stored, attempt.incumbent, {
            kind: 'handover-stalled',
            classification: observation.acknowledged ? 'acknowledged-draining' : 'unacknowledged',
            latestValidation: observation.acknowledged ? 'request-consumed' : 'live-current',
            requestAgeMs: nowMs - publishedAtMs,
            timestamp: now
          })
        );
        lastStallAtMs = nowMs;
      }
    }
  } catch (error) {
    await protocol.cleanup(stored);
    throw error;
  }
}
