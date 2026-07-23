/**
 * HOOK STATE CORE
 *
 * State primitives shared by the hook-state modules: the HookStateData shape,
 * workspace-aware state file paths, locking, cached read/write, and notice
 * rate limiting. Sibling modules (hook-state-gates, hook-state-tracking,
 * hook-state-checkpoint) import from here, never from the './hook-state'
 * facade.
 */

import * as fs from 'fs';
import * as path from 'path';
import { specPath, normalizePath } from './paths';
import { emit } from './hook-logger';


// ============================================================================
// Internal Types
// ============================================================================

export interface PendingLogReadState {
  path: string;
  set_at: number;
  tool_calls_since: number;
}

interface NoticeEntry {
  last: number;
  count: number;
}

class HookStateWriteError extends Error {
  readonly statePath: string;

  constructor(statePath: string, cause: unknown, cleanupError: unknown | null = null) {
    const causeMessage = cause instanceof Error ? cause.message : String(cause);
    const cleanupMessage = cleanupError === null
      ? ''
      : `; temporary-file cleanup failed: ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}`;
    super(`Could not persist hook state at ${statePath}: ${causeMessage}${cleanupMessage}`);
    this.name = 'HookStateWriteError';
    this.statePath = statePath;
  }
}

export interface SpawnGateState {
  skill: string;
  awaitingProceed: boolean;
  createdAt: number;
  proceedConfirmedAt: number | null;
  reason: string;
}

export interface IntentGateState {
  id: string;
  type: string;
  kind: string;
  alias: string | null;
  scope: { skill?: string; batchId?: string | null; handoffId?: string; scopeKey: string };
  createdAt: number;
  confirmedAt: number | null;
  consumedAt: number | null;
  consumeCount: number;
  consumeLimit: number;
  lastConsumedFor?: string;
  lastConsumedAt?: number;
}

export interface CheckpointGateState {
  blueprint: string;
  phase: string;
  phaseIndex: number;
  skill: string;
  scope?: string | null;
  status: string;
  createdAt: number;
  resolvedAt: number | null;
  override?: string | null;
  overrideAt?: number;
}

export interface PendingHaltState {
  skill: string;
  missingInputs: string[];
  reason: string;
  timestamp: number;
}

export interface ParallelOverrideState {
  type: string;
  createdAt: number;
}

export interface SpawnOverrideState {
  type: string;
  createdAt: number;
}

export type SpawnAuthorizationSource =
  | 'confirmed-gate'
  | 'blueprint-continuation'
  | 'authorized-delta'
  | 'session-grant'
  | 'utility-allowlist'
  | 'active-blueprint-context'
  | 'spawn-override';

export interface SpawnAuthorizationRecord {
  source: SpawnAuthorizationSource;
  parentHandoffId?: string;
  authorizedAt: number;
  sessionId?: string;
}

export interface ProvisionalSpawnAdmissionRecord {
  source: SpawnAuthorizationSource;
  parentHandoffId?: string;
  admittedAt: number;
  sessionId?: string;
}

export interface SpawnGrantState {
  sessionId: string;
  grantedAt: number;
}

export interface PendingVerificationGateState {
  skill: string;
  gateId: string;
  script: string;
  phase: string;
  output: string;     // stderr/stdout from failed script
  set_at: number;
}

export interface ParallelPhaseTracker {
  phase: string;
  expected: number;   // total workers spawned
  completed: number;  // workers that have finished
  set_at: number;
}

export interface CohortTracker {
  slotIndex: number;
  phases: string[];       // all phase names in the parallel-with cohort
  completed: string[];    // phase names that have completed
  blueprint: string;
  set_at: number;
}

export interface DeclaredOutputWindow {
  handoff_path: string;
  exact_paths: string[];
  directory_roots: string[];
  opened_at: number;
  expires_at: number;
}

export interface HookStateData {
  pending_log_reads?: Record<string, PendingLogReadState>;
  /** @deprecated Use pending_log_reads instead. Migrated on read. */
  pending_log_read?: PendingLogReadState;
  last_task_artifact?: string;
  last_task_time?: number;
  notices?: Record<string, NoticeEntry>;
  spawn_gate?: SpawnGateState;
  /** Strict-owned spawn authority state; mutate only through hook-state-gates helpers. */
  intent_gates?: Record<string, IntentGateState>;
  /** Strict-owned spawn authority state; mutate only through hook-state-gates helpers. */
  pending_spawn_gate_id?: string;
  /** Strict-owned spawn authority state; mutate only through hook-state-gates helpers. */
  batch_alias_counter?: number;
  checkpoint_gate?: CheckpointGateState;
  pending_halt?: PendingHaltState;
  parallel_override?: ParallelOverrideState;
  /** Strict-owned spawn authority state; mutate only through hook-state-gates helpers. */
  spawn_override?: SpawnOverrideState;
  /** Strict-owned spawn authority state; mutate only through hook-state-gates helpers. */
  authorized_handoffs?: Record<string, SpawnAuthorizationRecord>;
  /** Strict-owned spawn authority state; mutate only through hook-state-gates helpers. */
  provisional_spawn_admissions?: Record<string, ProvisionalSpawnAdmissionRecord>;
  spawn_grant?: SpawnGrantState;
  parallel_phase_tracker?: ParallelPhaseTracker;
  cohort_tracker?: CohortTracker;
  active_declared_output_windows?: Record<string, DeclaredOutputWindow>;
  pending_verification_gate?: PendingVerificationGateState;
  last_fulfilled_skill?: string;
  last_fulfilled_at?: number;
  git_state?: import('./git-signals').GitState;
  git_queue?: import('./git-signals').GitSignal[];
  [key: string]: unknown;
}

const ENFORCEMENT_DEFAULTS: Record<string, number> = {
  lock_stale_threshold_ms: 10000
};

function getEnforcement(key: string): number {
  return ENFORCEMENT_DEFAULTS[key] || 0;
}

// Logical state file location for compatibility; actual resolution is workspace-aware.
export const STATE_PATH = path.join('.spec', 'orchestrator', '.hook-state.json');

function getStatePath(): string {
  return specPath('orchestrator', '.hook-state.json');
}

// Workspace execution state: distinct from the root bootstrap sentinel used by activeWorkspace().
export function getStateMdPath(): string {
  return specPath('orchestrator', 'state.md');
}

function getLockPath(): string {
  return `${getStatePath()}.lock`;
}

function getBackupPath(): string {
  return `${getStatePath()}.bak`;
}

function getTempPath(): string {
  return `${getStatePath()}.tmp`;
}
const LOCK_TIMEOUT = 5000; // 5 seconds max wait for lock
const LOCK_RETRY_INTERVAL = 50; // 50ms between retries
const LOCK_STALE_THRESHOLD = getEnforcement('lock_stale_threshold_ms') || 10000;

// PE3: State file read caching (hook-parallel-execution-review.md)
// Reduces 5 parallel reads to 1 actual read (400ms → 80ms)
let cachedState: HookStateData | null = null;
let lastCacheRead = 0;
let cachedStatePath: string | null = null;
export const CACHE_TTL_MS = 1000; // 1 second cache TTL

function cacheState(state: HookStateData, statePath: string, readAt: number): HookStateData {
  cachedState = state;
  cachedStatePath = statePath;
  lastCacheRead = readAt;
  return state;
}

function normalizeHookState(state: HookStateData): HookStateData {
  if (state.pending_log_read && !state.pending_log_reads) {
    const key = normalizePath(state.pending_log_read.path);
    state.pending_log_reads = { [key]: state.pending_log_read };
    delete state.pending_log_read;
  }
  normalizeIntentGates(state);
  normalizeAuthorizedHandoffs(state);
  normalizeProvisionalSpawnAdmissions(state);
  delete state.last_routing_decision;
  delete state.routing_decision_events;
  return state;
}

function normalizeIntentGates(state: HookStateData): void {
  for (const [gateId, gate] of Object.entries(state.intent_gates || {})) {
    delete (gate as IntentGateState & { expiresAt?: number }).expiresAt;
    if (!gate.scope.scopeKey) {
      if (!gate.scope.batchId && !gate.scope.handoffId) {
        delete state.intent_gates![gateId];
        if (state.pending_spawn_gate_id === gateId) {
          delete state.pending_spawn_gate_id;
        }
        continue;
      }
      gate.scope.scopeKey = JSON.stringify([
        (gate.scope.skill || '').toLowerCase(),
        gate.scope.batchId ? `batch:${gate.scope.batchId}` : `handoff:${gate.scope.handoffId}`
      ]);
    }
  }
}

function normalizeAuthorizedHandoffs(state: HookStateData): void {
  if (!state.authorized_handoffs) {
    return;
  }
  const records: Record<string, SpawnAuthorizationRecord> = Object.create(null);
  for (const [handoffId, record] of Object.entries(state.authorized_handoffs)) {
    records[handoffId] = record;
  }
  state.authorized_handoffs = records;
}

function normalizeProvisionalSpawnAdmissions(state: HookStateData): void {
  if (!state.provisional_spawn_admissions) {
    return;
  }
  const records: Record<string, ProvisionalSpawnAdmissionRecord> = Object.create(null);
  for (const [handoffId, record] of Object.entries(state.provisional_spawn_admissions)) {
    records[handoffId] = record;
  }
  state.provisional_spawn_admissions = records;
}

/**
 * Acquire exclusive lock for state file operations
 * Uses O_EXCL flag to atomically create lock file
 */
function acquireLock(): boolean {
  const start = Date.now();
  const lockPath = getLockPath();
  while (Date.now() - start < LOCK_TIMEOUT) {
    try {
      // O_EXCL flag fails if file exists - atomic check-and-create
      fs.writeFileSync(lockPath, process.pid.toString(), { flag: 'wx' });
      return true;
    } catch (e: any) {
      if (e.code !== 'EEXIST') {
        // Unexpected error - log and retry (use stdout to avoid "hook error" label)
        console.log(`[hook-state] Lock error: ${e.message}`);
      }
      // Check if lock is stale (process died without releasing)
      try {
        const stat = fs.statSync(lockPath);
        if (Date.now() - stat.mtimeMs > LOCK_STALE_THRESHOLD) {
          // Lock is stale, remove it and retry
          console.log('[hook-state] Removing stale lock file');
          fs.unlinkSync(lockPath);
          continue;
        }
      } catch (statErr) {
        // Lock file disappeared, retry
        continue;
      }
      // Yield CPU while waiting for lock using Atomics.wait on a SharedArrayBuffer.
      // This blocks the thread for LOCK_RETRY_INTERVAL ms without spinning the CPU.
      const waitBuf = new Int32Array(new SharedArrayBuffer(4));
      Atomics.wait(waitBuf, 0, 0, LOCK_RETRY_INTERVAL);
    }
  }
  console.log('[hook-state] Failed to acquire lock within timeout');
  return false;
}

/**
 * Release exclusive lock (only if current process is the owner)
 */
function releaseLock(): void {
  const lockPath = getLockPath();
  try {
    // Verify ownership before deleting: only the process that acquired the lock should release it
    const lockContent = fs.readFileSync(lockPath, 'utf8');
    if (lockContent.trim() !== process.pid.toString()) {
      console.log(`[hook-state] Lock owned by PID ${lockContent.trim()}, not releasing (we are PID ${process.pid})`);
      return;
    }
    fs.unlinkSync(lockPath);
  } catch (e) {
    // Lock already released or never acquired - safe to ignore
  }
}

/**
 * Read hook state from disk with backup recovery and caching
 * PE3: Caching reduces 5 parallel reads to 1 actual read
 */
export function readHookState(bypassCache = false): HookStateData {
  const readAt = Date.now();
  const statePath = getStatePath();
  if (!bypassCache && cachedState && cachedStatePath === statePath && readAt - lastCacheRead < CACHE_TTL_MS) {
    return cachedState;
  }
  const diskRead = readHookStateFromDisk();
  if (diskRead.recoveredFromBackup) {
    try {
      writeHookState(diskRead.state);
      return cacheState(diskRead.state, statePath, readAt);
    } catch (error) {
      console.log(`[hook-state] Backup recovery failed: ${error instanceof Error ? error.message : String(error)}`);
      console.log('[hook-state] State corrupted and unrecoverable, resetting to empty');
      return cacheState({}, statePath, readAt);
    }
  }
  return cacheState(diskRead.state, statePath, readAt);
}

interface HookStateDiskRead {
  state: HookStateData;
  recoveredFromBackup: boolean;
}

function parseStateFile(filePath: string): HookStateData {
  const state = JSON.parse(fs.readFileSync(filePath, 'utf8')) as HookStateData;
  if (typeof state !== 'object' || state === null) {
    throw new Error('Invalid state structure');
  }
  return normalizeHookState(state);
}

function readHookStateFromDisk(): HookStateDiskRead {
  const statePath = getStatePath();
  if (!fs.existsSync(statePath)) {
    return { state: {}, recoveredFromBackup: false };
  }

  try {
    return { state: parseStateFile(statePath), recoveredFromBackup: false };
  } catch (error) {
    console.log(`[hook-state] Warning: Could not read state file: ${(error as Error).message}`);
  }

  const backupPath = getBackupPath();
  if (fs.existsSync(backupPath)) {
    console.log('[hook-state] Attempting recovery from backup...');
    try {
      const state = parseStateFile(backupPath);
      console.log('[hook-state] Recovery successful, restoring from backup');
      return { state, recoveredFromBackup: true };
    } catch (error) {
      console.log(`[hook-state] Backup recovery failed: ${(error as Error).message}`);
    }
  }

  console.log('[hook-state] State corrupted and unrecoverable, resetting to empty');
  return { state: {}, recoveredFromBackup: false };
}

function invalidateStateCache(): void {
  cachedState = null;
  cachedStatePath = null;
  lastCacheRead = 0;
}

function backupStateFile(statePath: string, backupPath: string): void {
  if (!fs.existsSync(statePath)) {
    return;
  }
  try {
    fs.copyFileSync(statePath, backupPath);
  } catch (error) {
    emit('WARN', 'hook-state-backup', 'Could not create hook state backup', {
      backupPath,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

function removeTemporaryState(tempPath: string): unknown | null {
  try {
    if (fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath);
    }
    return null;
  } catch (error) {
    return error;
  }
}

function persistHookStateUnlocked(state: HookStateData): void {
  invalidateStateCache();
  delete state.last_routing_decision;
  delete state.routing_decision_events;

  const statePath = getStatePath();
  const backupPath = getBackupPath();
  const tempPath = getTempPath();
  const dir = path.dirname(statePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  backupStateFile(statePath, backupPath);
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2));
  fs.renameSync(tempPath, statePath);
}

function preserveStrictOwnedState(
  state: HookStateData,
  currentState: HookStateData
): HookStateData {
  const mergedState: HookStateData = { ...state };
  if (currentState.active_declared_output_windows !== undefined) {
    mergedState.active_declared_output_windows = currentState.active_declared_output_windows;
  } else {
    delete mergedState.active_declared_output_windows;
  }
  if (currentState.provisional_spawn_admissions !== undefined) {
    mergedState.provisional_spawn_admissions = currentState.provisional_spawn_admissions;
  } else {
    delete mergedState.provisional_spawn_admissions;
  }
  if (currentState.authorized_handoffs !== undefined) {
    mergedState.authorized_handoffs = currentState.authorized_handoffs;
  } else {
    delete mergedState.authorized_handoffs;
  }
  if (currentState.intent_gates !== undefined) {
    mergedState.intent_gates = currentState.intent_gates;
  } else {
    delete mergedState.intent_gates;
  }
  if (currentState.pending_spawn_gate_id !== undefined) {
    mergedState.pending_spawn_gate_id = currentState.pending_spawn_gate_id;
  } else {
    delete mergedState.pending_spawn_gate_id;
  }
  if (currentState.batch_alias_counter !== undefined) {
    mergedState.batch_alias_counter = currentState.batch_alias_counter;
  } else {
    delete mergedState.batch_alias_counter;
  }
  if (currentState.spawn_override !== undefined) {
    mergedState.spawn_override = currentState.spawn_override;
  } else {
    delete mergedState.spawn_override;
  }
  return mergedState;
}

/**
 * Write hook state to disk with locking, backup, and atomic write
 * PE3: Invalidates cache on write
 */
export function writeHookState(state: HookStateData): void {
  invalidateStateCache();
  const statePath = getStatePath();
  const stateDirectory = path.dirname(statePath);
  if (!fs.existsSync(stateDirectory)) {
    fs.mkdirSync(stateDirectory, { recursive: true });
  }
  const lockAcquired = acquireLock();
  if (!lockAcquired) {
    const error = new HookStateWriteError(statePath, new Error('write lock acquisition failed'));
    emit('ERROR', 'hook-state', 'Could not acquire lock for state write', {
      statePath,
      error: error.message
    });
    throw error;
  }
  const tempPath = getTempPath();
  try {
    const currentState = readHookStateFromDisk().state;
    persistHookStateUnlocked(preserveStrictOwnedState(state, currentState));
  } catch (error) {
    const cleanupError = removeTemporaryState(tempPath);
    const writeError = new HookStateWriteError(statePath, error, cleanupError);
    emit('ERROR', 'hook-state', 'Hook state persistence failed', {
      statePath,
      tempPath,
      error: writeError.message
    });
    throw writeError;
  } finally {
    releaseLock();
  }
}

/**
 * Strict lock-covered mutation for strict-owned hook state.
 * Unlike legacy state writes, lock and persistence failures propagate.
 */
export function mutateHookStateStrict<Result>(fn: (state: HookStateData) => Result): Result {
  const stateDirectory = path.dirname(getStatePath());
  if (!fs.existsSync(stateDirectory)) {
    fs.mkdirSync(stateDirectory, { recursive: true });
  }
  if (!acquireLock()) {
    throw new Error('[hook-state] Strict mutation lock acquisition failed - state not persisted');
  }

  try {
    const state = readHookStateFromDisk().state;
    const result = fn(state);
    persistHookStateUnlocked(state);
    return result;
  } finally {
    releaseLock();
  }
}

export function withState(fn: (state: HookStateData) => void): void {
  const state = readHookState(true);
  fn(state);
  writeHookState(state);
}

/**
 * Increment tool call counter for ALL pending log reads.
 * Returns the highest tool_calls_since across all entries.
 */
export function updateToolCallCount(): number {
  const state = readHookState();

  if (!state.pending_log_reads || Object.keys(state.pending_log_reads).length === 0) {
    return 0;
  }

  let maxCount = 0;
  for (const key of Object.keys(state.pending_log_reads)) {
    state.pending_log_reads[key].tool_calls_since++;
    if (state.pending_log_reads[key].tool_calls_since > maxCount) {
      maxCount = state.pending_log_reads[key].tool_calls_since;
    }
  }

  writeHookState(state);
  return maxCount;
}

/**
 * Reset all state (escape hatch)
 */
export function resetState(): void {
  invalidateStateCache();

  try {
    for (const statePath of [getStatePath(), getBackupPath(), getTempPath(), getLockPath()]) {
      if (fs.existsSync(statePath)) {
        fs.unlinkSync(statePath);
      }
    }
  } catch (e: any) {
    console.log(`[hook-state] Warning: Could not reset state: ${e.message}`);
  }
}

/**
 * PE3: Invalidate the state cache
 * Call this when external changes to state file are expected
 */
export function invalidateCache(): void {
  invalidateStateCache();
}

/**
 * R2: Check if a notice should be emitted based on rate limiting
 * BLOCK messages should always emit (pass code starting with 'BLOCK-' to bypass)
 */
export function shouldEmitNotice(code: string, minIntervalMs = 30000): boolean {
  const state = readHookState();
  state.notices = state.notices || {};

  const notice = state.notices[code] || { last: 0, count: 0 };
  const now = Date.now();
  const elapsed = now - notice.last;

  if (elapsed >= minIntervalMs) {
    // Enough time has passed - allow emission and update state
    state.notices[code] = {
      last: now,
      count: notice.count + 1
    };
    writeHookState(state);
    return true;
  }

  // Rate limited - don't emit
  return false;
}

/**
 * Get notice emission stats for a code
 */
export function getNoticeStats(code: string): NoticeEntry {
  const state = readHookState();
  return state.notices?.[code] || { last: 0, count: 0 };
}
