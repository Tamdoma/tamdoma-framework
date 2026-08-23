export type LaunchOwnerBinding = { kind: 'session-owned'; sessionId: string } | { kind: 'operator-shell-owned' };

export type ParsedOwnerBinding = LaunchOwnerBinding | { kind: 'legacy' };

export type PairHostKind = 'watch' | 'wake';

export interface LockOwner {
  pid: number;
  startedAt: string;
  sessionName: string;
  socketPath: string;
  // Locks written before exec-root and workspace attribution landed carry neither field; they
  // parse as null so an incumbent pre-deploy lock still refuses or reclaims instead of failing
  // at the acquire site.
  workspaceId: string | null;
  execRoot: string | null;
  // The diagnostics journal is named by the supervisor's pid while the lock is owned by the
  // worker's pid, so the owner declares its journal run id directly. Locks written before this
  // attribution (and non-watch lock holders) parse as null and fall back to pid matching.
  diagnosticsRunId: string | null;
  // A lock written before this field and every non-pair lock holder such as the watchdog lane parses as null and is treated as unproven rather than as a wake pass.
  pairHostKind: PairHostKind | null;
  paneId: string | null;
  ownership: ParsedOwnerBinding;
}

export interface CurrentLockOwner extends LockOwner {
  workspaceId: string;
  paneId: string;
  ownership: LaunchOwnerBinding;
}

export interface HandoverContender {
  sessionId: string;
  pid: number;
  startedAt: string;
  workspaceId: string;
  paneId: string;
}

export interface SessionLockHandle {
  directory: string;
  pendingWakeDirectory: string;
  owner: CurrentLockOwner;
  ownerRaw: string;
}

export type SessionLockAttemptResult =
  | { kind: 'acquired'; handle: SessionLockHandle }
  | { kind: 'handover'; incumbent: LockOwner; incumbentRaw: string; contender: CurrentLockOwner };

import type { IssuePhase } from '../lifecycle';
import type { AuthorizationScope } from './authorization-scope';

export interface PairHandoverRequest {
  kind: 'session-handover';
  contender: HandoverContender;
  incumbentOwnerRaw: string;
  publishedAt: string;
}

export interface BlockCapReleaseRequest {
  kind: 'block-cap-release';
  controlRoot: string;
  targetKey: string;
  // Absent on a token published before the scope vocabulary existed; such a token keeps the
  // level-triggered meaning it was written with rather than silently narrowing to `once`.
  scope?: AuthorizationScope;
  phase?: IssuePhase;
}

export interface BlockCapRevokeRequest {
  kind: 'block-cap-revoke';
  controlRoot: string;
  targetKey: string;
}

export type PairPendingRequest =
  { kind: 'wake' } | BlockCapReleaseRequest | BlockCapRevokeRequest | PairHandoverRequest;

export interface StoredPairPendingRequest<Request extends PairPendingRequest = PairPendingRequest> {
  filePath: string;
  raw: string;
  request: Request;
}

export type StoredPairHandoverRequest = StoredPairPendingRequest<PairHandoverRequest>;

export type PairPendingConsumption =
  | {
      kind: 'none';
      blockCapReleases: readonly BlockCapReleaseRequest[];
      blockCapRevocations: readonly BlockCapRevokeRequest[];
    }
  | {
      kind: 'wake';
      blockCapReleases: readonly BlockCapReleaseRequest[];
      blockCapRevocations: readonly BlockCapRevokeRequest[];
    }
  | {
      kind: 'handover';
      requests: readonly StoredPairHandoverRequest[];
      blockCapReleases: readonly BlockCapReleaseRequest[];
      blockCapRevocations: readonly BlockCapRevokeRequest[];
    }
  | {
      kind: 'wake-and-handover';
      requests: readonly StoredPairHandoverRequest[];
      blockCapReleases: readonly BlockCapReleaseRequest[];
      blockCapRevocations: readonly BlockCapRevokeRequest[];
    };

export interface SessionLockRequestEffects {
  createTextExclusive(filePath: string, content: string): Promise<boolean>;
  fileExists(filePath: string): Promise<boolean>;
  listDirectory(directory: string): Promise<readonly string[]>;
  now(): string;
  processStartedAt(pid: number): Promise<string | undefined>;
  readText(filePath: string): Promise<string>;
  removeFile(filePath: string): Promise<void>;
}

export const HANDOVER_STALL_AFTER_MS = 150_000;
export const HANDOVER_STALL_REPEAT_MS = 60_000;
// Incumbent-death probing while a contender waits: the liveness query spawns a subprocess, so it
// runs on this cadence rather than on every wait tick.
export const HANDOVER_LIVENESS_PROBE_MS = 5_000;
// Reclaiming destroys the incumbent's lock, and a single probe can misread a live process during a
// transient process-table outage (Windows CIM answers "no such process" with exit 0). Only this many
// consecutive dead probes, each a full probe interval apart, authorize the reclaim.
export const DEAD_INCUMBENT_PROBE_CONFIRMATIONS = 3;

export class SessionLockProtocolError extends Error {
  constructor(message: string, context: Readonly<Record<string, string | number | null>>) {
    super(`${message}: ${JSON.stringify(context)}`);
    this.name = 'SessionLockProtocolError';
  }
}

export class SessionLockReclaimRaceError extends Error {
  constructor(sessionName: string) {
    super(`Pair orchestrator lock was reacquired concurrently for Herdr session ${sessionName}`);
    this.name = 'SessionLockReclaimRaceError';
  }
}

export function handoverStallDue(publishedAtMs: number, lastStallAtMs: number | null, nowMs: number): boolean {
  return (
    nowMs - publishedAtMs >= HANDOVER_STALL_AFTER_MS &&
    (lastStallAtMs === null || nowMs - lastStallAtMs >= HANDOVER_STALL_REPEAT_MS)
  );
}
