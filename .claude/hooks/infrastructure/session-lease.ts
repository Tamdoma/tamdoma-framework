/**
 * SESSION LEASE
 *
 * One orchestration lease per checkout, kept in the root control plane at
 * rootSpecPath('orchestrator', 'session-lease.json'). The file holds
 * {session_id, last_seen}; the lock is the lease path plus '.lock' using the
 * same O_EXCL pattern as hook-state-core.
 *
 * Lock order: lease lock -> hook-state lock, never reverse.
 *
 * No caching: every check reads the lease file from disk so separate hook
 * processes see takes and releases immediately. An unparsable file is treated
 * as absent with one WARN. The owner's hook events refresh last_seen; the
 * lease frees when now - last_seen exceeds LEASE_IDLE_MS.
 */

import * as fs from 'fs';
import * as path from 'path';
import { rootSpecPath } from './paths';
import { emit } from './hook-logger';
import { isSlotSkillName } from './hook-state-tracking';
import { getSkillByName } from './skill-registry';

// ============================================================================
// Constants and Types
// ============================================================================

// 31 minutes: 30 idle minutes plus the 60s refresh throttle, so a throttled
// last_seen never frees the lease before 30 real idle minutes.
export const LEASE_IDLE_MS = 31 * 60 * 1000;
export const LEASE_REFRESH_THROTTLE_MS = 60 * 1000;

const LEASE_LOCK_TIMEOUT_MS = 5000;
const LEASE_LOCK_RETRY_MS = 50;
const LEASE_LOCK_STALE_MS = 10000;

export interface HeldLease {
  lease_path: string;
  active: boolean;
}

export type AdmissionOutcome =
  | { decision: 'allow' }
  | { decision: 'block'; message: string; rule: string; code: string; file: string | null; diagnostic: string };

export type LeaseResult<Result> =
  | { status: 'owner'; value: Result }
  | { status: 'refused'; reason: 'owned-by-other'; owner: string; last_seen: number }
  | { status: 'refused'; reason: 'unowned' };

interface LeaseFile {
  session_id: string;
  last_seen: number;
}

// ============================================================================
// Paths, Clock, and File IO
// ============================================================================

export function leasePath(): string {
  return rootSpecPath('orchestrator', 'session-lease.json');
}

function leaseLockPath(): string {
  return `${leasePath()}.lock`;
}

/**
 * Current time in epoch ms. TAMDOMA_TEST_NOW_MS overrides it for spawned
 * replay tests when set to a finite number; anything else falls back to
 * Date.now().
 */
export function leaseNow(): number {
  const raw = process.env.TAMDOMA_TEST_NOW_MS;
  if (raw !== undefined) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return Date.now();
}

/**
 * Read the lease file. Absent and unparsable files both return null; the
 * unparsable case emits one WARN.
 */
export function readLeaseFile(): LeaseFile | null {
  const filePath = leasePath();
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (
      typeof parsed !== 'object'
      || parsed === null
      || typeof (parsed as LeaseFile).session_id !== 'string'
      || typeof (parsed as LeaseFile).last_seen !== 'number'
    ) {
      throw new Error('Invalid lease structure');
    }
    return parsed as LeaseFile;
  } catch (error) {
    emit('WARN', 'session-lease-unparsable', 'Could not parse session lease file; treating as absent', {
      path: filePath,
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  }
}

// Callers hold the lease lock; the write is temp-file plus rename so a
// concurrent unlocked reader never sees a torn lease.
function writeLeaseFile(lease: LeaseFile): void {
  const filePath = leasePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(lease));
  fs.renameSync(tempPath, filePath);
}

// ============================================================================
// Lock (O_EXCL pattern from hook-state-core)
// ============================================================================

function acquireLeaseLock(): boolean {
  const lockPath = leaseLockPath();
  const dir = path.dirname(lockPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const start = Date.now();
  const waitBuf = new Int32Array(new SharedArrayBuffer(4));
  while (Date.now() - start < LEASE_LOCK_TIMEOUT_MS) {
    try {
      fs.writeFileSync(lockPath, process.pid.toString(), { flag: 'wx' });
      return true;
    } catch (e: any) {
      if (e.code !== 'EEXIST') {
        console.log(`[session-lease] Lock error: ${e.message}`);
      }
      try {
        const stat = fs.statSync(lockPath);
        if (Date.now() - stat.mtimeMs > LEASE_LOCK_STALE_MS) {
          console.log('[session-lease] Removing stale lock file');
          fs.unlinkSync(lockPath);
          continue;
        }
      } catch {
        continue;
      }
      Atomics.wait(waitBuf, 0, 0, LEASE_LOCK_RETRY_MS);
    }
  }
  console.log('[session-lease] Failed to acquire lock within timeout');
  return false;
}

function releaseLeaseLock(): void {
  const lockPath = leaseLockPath();
  try {
    const lockContent = fs.readFileSync(lockPath, 'utf8');
    if (lockContent.trim() !== process.pid.toString()) {
      console.log(`[session-lease] Lock owned by PID ${lockContent.trim()}, not releasing (we are PID ${process.pid})`);
      return;
    }
    fs.unlinkSync(lockPath);
  } catch {
    // Lock already released or never acquired - safe to ignore
  }
}

// ============================================================================
// Lease Scope
// ============================================================================

/**
 * Whether dispatching this skill requires holding the session lease. Pure:
 * slot skills always, handoff-argument skills only when a handoff is present,
 * admin-activate-workspace always.
 */
export function isLeaseScoped(skillName: string, hasHandoff: boolean): boolean {
  if (isSlotSkillName(skillName)) {
    return true;
  }
  if (getSkillByName(skillName)?.argumentKind === 'handoff' && hasHandoff) {
    return true;
  }
  return skillName === 'admin-activate-workspace';
}

// ============================================================================
// Held Context
// ============================================================================

/**
 * A HeldLease proves the lease lock is held by this process. Nested calls
 * receiving it run under that lock; anything else means a caller broke the
 * chain, so it throws rather than locking over itself.
 */
function validateHeld(held: HeldLease): void {
  if (!held.active || held.lease_path !== leasePath()) {
    throw new Error(
      `Held lease is inactive or names a different lease path: active=${held.active} lease_path=${held.lease_path}`
    );
  }
}

function runWithOwnedLock<Result>(fn: (held: HeldLease) => Result): Result {
  if (!acquireLeaseLock()) {
    throw new Error('[session-lease] Lock acquisition failed within timeout');
  }
  const held: HeldLease = { lease_path: leasePath(), active: true };
  try {
    return fn(held);
  } finally {
    held.active = false;
    releaseLeaseLock();
  }
}

// ============================================================================
// Wrappers
// ============================================================================

/**
 * Admission: take the lease lock, take the free-or-owned lease, run fn, then
 * deactivate and release on allow, block, and exception. A live lease owned
 * by another session returns the owned-by-other refusal without running fn.
 * Taking over an expired lease emits one INFO naming the previous owner.
 */
export async function withLeaseAdmission(
  sessionId: string,
  now: number,
  fn: (held: HeldLease) => Promise<AdmissionOutcome>
): Promise<LeaseResult<AdmissionOutcome>> {
  if (!acquireLeaseLock()) {
    throw new Error('[session-lease] Lock acquisition failed within timeout');
  }
  const held: HeldLease = { lease_path: leasePath(), active: true };
  try {
    const current = readLeaseFile();
    if (current !== null && current.session_id !== sessionId && now - current.last_seen <= LEASE_IDLE_MS) {
      return {
        status: 'refused',
        reason: 'owned-by-other',
        owner: current.session_id,
        last_seen: current.last_seen
      };
    }
    if (current !== null && current.session_id !== sessionId) {
      emit('INFO', 'session-lease-takeover', 'Session lease taken over from previous owner', {
        previous_owner: current.session_id,
        previous_last_seen: current.last_seen,
        new_owner: sessionId
      });
    }
    writeLeaseFile({ session_id: sessionId, last_seen: now });
    return { status: 'owner', value: await fn(held) };
  } finally {
    held.active = false;
    releaseLeaseLock();
  }
}

/**
 * Run fn only when sessionId owns the lease at now. Never takes or renews:
 * absent or expired files return unowned with zero callback runs. held:null
 * acquires the lock outermost; a given held validates under the held lock.
 */
export function withLeaseOwner<Result>(
  sessionId: string,
  now: number,
  held: HeldLease | null,
  fn: (held: HeldLease) => Result
): LeaseResult<Result> {
  const body = (activeHeld: HeldLease): LeaseResult<Result> => {
    const current = readLeaseFile();
    if (current === null || now - current.last_seen > LEASE_IDLE_MS) {
      return { status: 'refused', reason: 'unowned' };
    }
    if (current.session_id !== sessionId) {
      return {
        status: 'refused',
        reason: 'owned-by-other',
        owner: current.session_id,
        last_seen: current.last_seen
      };
    }
    return { status: 'owner', value: fn(activeHeld) };
  };
  if (held !== null) {
    validateHeld(held);
    return body(held);
  }
  return runWithOwnedLock(body);
}

/**
 * Run fn under the lease lock with no ownership check: used by CLI and
 * checkpoint approval paths that carry no session identity.
 */
export function withLeaseLock<Result>(
  held: HeldLease | null,
  fn: (held: HeldLease) => Result
): Result {
  if (held !== null) {
    validateHeld(held);
    return fn(held);
  }
  return runWithOwnedLock(fn);
}

// ============================================================================
// Refresh
// ============================================================================

/**
 * Refresh the owner's last_seen. Never throws and never creates the lease:
 * an unlocked read skips on absent, unparsable, non-owner, or a last_seen
 * under the refresh throttle; otherwise it locks, re-reads, and writes only
 * if the caller still owns the lease.
 */
export function refreshLease(sessionId: string, now: number): void {
  try {
    const current = readLeaseFile();
    if (
      current === null
      || current.session_id !== sessionId
      || now - current.last_seen < LEASE_REFRESH_THROTTLE_MS
    ) {
      return;
    }
    if (!acquireLeaseLock()) {
      emit('WARN', 'session-lease-refresh', 'Skipped lease refresh: lock acquisition timed out', {
        session_id: sessionId
      });
      return;
    }
    try {
      const recheck = readLeaseFile();
      if (recheck === null || recheck.session_id !== sessionId) {
        return;
      }
      writeLeaseFile({ session_id: sessionId, last_seen: now });
    } finally {
      releaseLeaseLock();
    }
  } catch (error) {
    emit('WARN', 'session-lease-refresh', 'Skipped lease refresh after error', {
      session_id: sessionId,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}
