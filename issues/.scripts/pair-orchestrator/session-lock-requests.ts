import * as path from 'path';
import { ISSUE_PHASES } from '../lifecycle';
import {
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  parseHandoverContender,
  optional,
  parseJson,
  required
} from './command-boundaries';
import {
  SessionLockProtocolError,
  type BlockCapReleaseRequest,
  type BlockCapRevokeRequest,
  type CurrentLockOwner,
  type HandoverContender,
  type PairHandoverRequest,
  type PairPendingConsumption,
  type PairPendingRequest,
  type SessionLockRequestEffects,
  type SessionLockHandle,
  type StoredPairHandoverRequest,
  type StoredPairPendingRequest
} from './session-lock-contract';
import { authorizationScopeOrLegacy } from './authorization-scope';
import { stableHash } from './stable-hash';

export function pendingWakeDirectory(lockDirectory: string): string {
  return `${lockDirectory}.pending-wake`;
}

function parseBlockCapReleaseRequest(record: ReturnType<typeof asObject>, source: string): BlockCapReleaseRequest {
  assertExactKeys(record, ['kind', 'controlRoot', 'targetKey', 'scope', 'phase'], source);
  const scope = authorizationScopeOrLegacy(
    optional(record, 'scope') === undefined ? undefined : asString(record.scope, `${source}.scope`),
    `${source}.scope`
  );
  const phaseRaw = optional(record, 'phase');
  const phase =
    phaseRaw === undefined
      ? undefined
      : assertOneOf(asString(phaseRaw, `${source}.phase`), ISSUE_PHASES, `${source}.phase`);
  if (scope === 'phase' && phase === undefined)
    throw new SessionLockProtocolError('Phase-scoped block-cap release requires its grant phase', { source });
  if (scope !== 'phase' && phase !== undefined)
    throw new SessionLockProtocolError('Only a phase-scoped block-cap release may carry a phase', { source });
  return {
    kind: 'block-cap-release',
    controlRoot: asString(required(record, 'controlRoot', source), `${source}.controlRoot`),
    targetKey: asString(required(record, 'targetKey', source), `${source}.targetKey`),
    scope,
    ...(phase === undefined ? {} : { phase })
  };
}

function parseBlockCapRevokeRequest(record: ReturnType<typeof asObject>, source: string): BlockCapRevokeRequest {
  assertExactKeys(record, ['kind', 'controlRoot', 'targetKey'], source);
  return {
    kind: 'block-cap-revoke',
    controlRoot: asString(required(record, 'controlRoot', source), `${source}.controlRoot`),
    targetKey: asString(required(record, 'targetKey', source), `${source}.targetKey`)
  };
}

function parsePairPendingRequest(raw: string, source: string): PairPendingRequest {
  const record = asObject(parseJson(raw, source), source);
  const kind = assertOneOf(
    asString(required(record, 'kind', source), `${source}.kind`),
    ['wake', 'block-cap-release', 'block-cap-revoke', 'session-handover'] as const,
    `${source}.kind`
  );
  if (kind === 'block-cap-release') return parseBlockCapReleaseRequest(record, source);
  if (kind === 'block-cap-revoke') return parseBlockCapRevokeRequest(record, source);
  if (kind === 'wake') {
    assertExactKeys(record, ['kind'], source);
    return { kind };
  }
  assertExactKeys(record, ['kind', 'contender', 'incumbentOwnerRaw', 'publishedAt'], source);
  return {
    kind,
    contender: parseHandoverContender(required(record, 'contender', source), `${source}.contender`),
    incumbentOwnerRaw: asString(required(record, 'incumbentOwnerRaw', source), `${source}.incumbentOwnerRaw`),
    publishedAt: asString(required(record, 'publishedAt', source), `${source}.publishedAt`)
  };
}

// A concurrent owner consumes pending entries between the directory listing and the per-entry read
// or removal; the resulting ENOENT is that consumption, not corruption — the entry is simply no
// longer pending. Anything else still raises.
function isVanishedEntryError(error: unknown): boolean {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT';
}

export async function readPendingPairRequests(
  lockDirectory: string,
  effects: Pick<SessionLockRequestEffects, 'fileExists' | 'listDirectory' | 'readText'>
): Promise<readonly StoredPairPendingRequest[]> {
  const directory = pendingWakeDirectory(lockDirectory);
  if (!(await effects.fileExists(directory))) return [];
  const entries = await effects.listDirectory(directory);
  const stored = await Promise.all(
    [...entries].sort().map(async (entry): Promise<StoredPairPendingRequest | null> => {
      const filePath = path.join(directory, entry);
      let raw: string;
      try {
        raw = await effects.readText(filePath);
      } catch (error) {
        if (isVanishedEntryError(error)) return null;
        throw error;
      }
      return { filePath, raw, request: parsePairPendingRequest(raw, filePath) };
    })
  );
  return stored.filter((entry): entry is StoredPairPendingRequest => entry !== null);
}

// The one narrowing point for stored pending entries: everything downstream of a
// session-handover filter carries the narrowed request instead of re-guarding the union.
function isStoredHandoverRequest(entry: StoredPairPendingRequest): entry is StoredPairHandoverRequest {
  return entry.request.kind === 'session-handover';
}

export async function consumePendingWakeToken(
  lockDirectory: string,
  effects: SessionLockRequestEffects
): Promise<PairPendingConsumption> {
  const entries = await readPendingPairRequests(lockDirectory, effects);
  const wake = entries.filter((entry) => entry.request.kind === 'wake');
  const releases = entries.filter((entry) => entry.request.kind === 'block-cap-release');
  const revocations = entries.filter((entry) => entry.request.kind === 'block-cap-revoke');
  const handovers = entries.filter(isStoredHandoverRequest);
  await Promise.all(
    [...wake, ...releases, ...revocations].map(async (entry) => {
      try {
        await effects.removeFile(entry.filePath);
      } catch (error) {
        if (!isVanishedEntryError(error)) throw error;
      }
    })
  );
  const blockCapReleases = entries.flatMap((entry) =>
    entry.request.kind === 'block-cap-release' ? [entry.request] : []
  );
  const blockCapRevocations = entries.flatMap((entry) =>
    entry.request.kind === 'block-cap-revoke' ? [entry.request] : []
  );
  if (wake.length === 0)
    return handovers.length === 0
      ? { kind: 'none', blockCapReleases, blockCapRevocations }
      : { kind: 'handover', requests: handovers, blockCapReleases, blockCapRevocations };
  return handovers.length === 0
    ? { kind: 'wake', blockCapReleases, blockCapRevocations }
    : { kind: 'wake-and-handover', requests: handovers, blockCapReleases, blockCapRevocations };
}

export function ordinaryWakeRequested(consumption: PairPendingConsumption): boolean {
  switch (consumption.kind) {
    case 'none':
    case 'handover':
      return false;
    case 'wake':
    case 'wake-and-handover':
      return true;
  }
}

export async function createPendingWakeToken(
  lockDirectory: string,
  effects: Pick<SessionLockRequestEffects, 'createTextExclusive'>
): Promise<void> {
  await effects.createTextExclusive(path.join(pendingWakeDirectory(lockDirectory), 'wake.json'), '{"kind":"wake"}\n');
}

export async function publishBlockCapReleaseRequest(
  lockDirectory: string,
  request: Omit<BlockCapReleaseRequest, 'kind'>,
  effects: Pick<SessionLockRequestEffects, 'createTextExclusive'>
): Promise<boolean> {
  const filePath = path.join(
    pendingWakeDirectory(lockDirectory),
    `block-cap-release-${stableHash(JSON.stringify(request))}.json`
  );
  return effects.createTextExclusive(filePath, `${JSON.stringify({ kind: 'block-cap-release', ...request })}\n`);
}

export async function publishBlockCapRevokeRequest(
  lockDirectory: string,
  request: Omit<BlockCapRevokeRequest, 'kind'>,
  effects: Pick<SessionLockRequestEffects, 'createTextExclusive'>
): Promise<boolean> {
  const filePath = path.join(
    pendingWakeDirectory(lockDirectory),
    `block-cap-revoke-${stableHash(JSON.stringify(request))}.json`
  );
  return effects.createTextExclusive(filePath, `${JSON.stringify({ kind: 'block-cap-revoke', ...request })}\n`);
}

function handoverContenderFromOwner(owner: CurrentLockOwner): HandoverContender {
  if (owner.ownership.kind !== 'session-owned') {
    throw new SessionLockProtocolError('Session handover requires a session-owned contender', {
      owner: JSON.stringify(owner)
    });
  }
  return {
    sessionId: owner.ownership.sessionId,
    pid: owner.pid,
    startedAt: owner.startedAt,
    workspaceId: owner.workspaceId,
    paneId: owner.paneId
  };
}

function pairHandoverRequestPath(lockDirectory: string, contender: HandoverContender): string {
  return path.join(pendingWakeDirectory(lockDirectory), `handover-${stableHash(JSON.stringify(contender))}.json`);
}

export async function validateHandoverContender(
  contender: HandoverContender,
  currentSessionId: string,
  effects: Pick<SessionLockRequestEffects, 'processStartedAt'>
): Promise<void> {
  const startedAt = await effects.processStartedAt(contender.pid);
  if (startedAt !== contender.startedAt || currentSessionId !== contender.sessionId) {
    throw new SessionLockProtocolError('Session handover contender validation failed', {
      contender: JSON.stringify(contender),
      observedStartedAt: startedAt ?? null,
      currentSessionId
    });
  }
}

export async function publishPairHandoverRequest(
  lockDirectory: string,
  request: { contender: CurrentLockOwner; incumbentOwnerRaw: string },
  effects: SessionLockRequestEffects
): Promise<StoredPairHandoverRequest> {
  const contender = handoverContenderFromOwner(request.contender);
  await validateHandoverContender(contender, contender.sessionId, effects);
  const existing = await readPendingPairRequests(lockDirectory, effects);
  if (existing.some((entry) => entry.request.kind === 'session-handover')) {
    throw new SessionLockProtocolError('Conflicting pair session handover request', {
      contender: JSON.stringify(contender),
      lockDirectory
    });
  }
  const pending: PairHandoverRequest = {
    kind: 'session-handover',
    contender,
    incumbentOwnerRaw: request.incumbentOwnerRaw,
    publishedAt: effects.now()
  };
  const raw = JSON.stringify(pending) + '\n';
  const filePath = pairHandoverRequestPath(lockDirectory, contender);
  if (!(await effects.createTextExclusive(filePath, raw))) {
    throw new SessionLockProtocolError('Pair session handover request already exists', {
      contender: JSON.stringify(contender),
      filePath
    });
  }
  const claims = (await readPendingPairRequests(lockDirectory, effects)).filter(
    (entry) => entry.request.kind === 'session-handover'
  );
  if (claims.length !== 1 || claims[0].filePath !== filePath || claims[0].raw !== raw) {
    await effects.removeFile(filePath);
    throw new SessionLockProtocolError('Conflicting pair session handover claims', {
      contender: JSON.stringify(contender),
      filePath,
      claimCount: claims.length
    });
  }
  return { filePath, raw, request: pending };
}

export async function acknowledgePairHandoverRequest(
  handle: SessionLockHandle,
  currentSessionId: string,
  effects: SessionLockRequestEffects
): Promise<StoredPairHandoverRequest | null> {
  const ownerRaw = await effects.readText(path.join(handle.directory, 'owner.json'));
  if (ownerRaw !== handle.ownerRaw) {
    throw new SessionLockProtocolError('Pair session lock owner drifted before handover acknowledgement', {
      lockDirectory: handle.directory,
      expectedOwnerRaw: handle.ownerRaw,
      observedOwnerRaw: ownerRaw
    });
  }
  const handovers = (await readPendingPairRequests(handle.directory, effects)).filter(isStoredHandoverRequest);
  if (handovers.length === 0) return null;
  if (handovers.length !== 1) {
    throw new SessionLockProtocolError('Conflicting pair session handover claims', {
      lockDirectory: handle.directory,
      claimCount: handovers.length
    });
  }
  const stored = handovers[0];
  if (stored.request.incumbentOwnerRaw !== handle.ownerRaw) {
    throw new SessionLockProtocolError('Pair session handover request owner binding drifted', {
      filePath: stored.filePath,
      expectedOwnerRaw: handle.ownerRaw,
      requestOwnerRaw: stored.request.incumbentOwnerRaw
    });
  }
  if (
    handle.owner.ownership.kind !== 'session-owned' ||
    stored.request.contender.workspaceId !== handle.owner.workspaceId ||
    stored.request.contender.paneId !== handle.owner.paneId ||
    stored.request.contender.sessionId === handle.owner.ownership.sessionId
  ) {
    throw new SessionLockProtocolError('Pair session handover contender identity does not succeed incumbent', {
      filePath: stored.filePath,
      contender: JSON.stringify(stored.request.contender),
      incumbent: JSON.stringify(handle.owner)
    });
  }
  await validateHandoverContender(stored.request.contender, currentSessionId, effects);
  await effects.removeFile(stored.filePath);
  return stored;
}

export async function cleanupPairHandoverRequest(
  stored: StoredPairPendingRequest,
  effects: Pick<SessionLockRequestEffects, 'fileExists' | 'removeFile'>
): Promise<void> {
  if (await effects.fileExists(stored.filePath)) await effects.removeFile(stored.filePath);
}
