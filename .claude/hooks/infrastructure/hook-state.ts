/**
 * HOOK STATE MANAGEMENT
 *
 * Persistent state tracking across hook invocations for the orchestrator.
 * Tracks pending log reads and recent Task outputs to enforce skill workflow.
 *
 * State file: /.spec/orchestrator/.hook-state.json
 *
 * Structure:
 * {
 *   pending_log_reads: {       // Map keyed by normalized log path
 *     [key: string]: {
 *       path: string,           // Expected log path to be read
 *       set_at: number,         // Timestamp when set
 *       tool_calls_since: number // Counter for enforcement
 *     }
 *   },
 *   last_task_artifact: string,  // Path to last artifact (for read warnings)
 *   last_task_time: number,      // When last Task completed
 *   notices: {                   // Rate limiting for hook notices (R2)
 *     [code: string]: {
 *       last: number,            // Timestamp of last emission
 *       count: number            // Total emissions
 *     }
 *   },
 *   checkpoint_gate: {           // Post-phase checkpoint enforcement (no TTL)
 *     blueprint: string,         // Active blueprint name
 *     phase: string,             // Phase that completed
 *     phaseIndex: number,        // Index in blueprint.phases
 *     skill: string,             // Skill that completed
 *     status: string,            // awaiting_user|reviewing|changes_requested|approved|stopped
 *     createdAt: number,         // When gate was set
 *     resolvedAt: number         // When user responded (null if pending)
 *   }
 * }
 */

import * as fs from 'fs';
import * as path from 'path';
import { normalizeNewlines } from './frontmatter-utils';
import * as gates from './gates';
import { specPath, normalizePath } from './paths';
import { parseBlueprintPhases } from './phase-actor';
import { emit } from './hook-logger';

// ============================================================================
// Internal Types
// ============================================================================

interface PendingLogReadState {
  path: string;
  set_at: number;
  tool_calls_since: number;
}

interface NoticeEntry {
  last: number;
  count: number;
}

interface SpawnGateState {
  skill: string;
  awaitingProceed: boolean;
  createdAt: number;
  proceedConfirmedAt: number | null;
  reason: string;
}

interface IntentGateState {
  id: string;
  type: string;
  kind: string;
  alias: string | null;
  scope: { skill?: string; batchId?: string | null; handoffIds?: string[] };
  createdAt: number;
  expiresAt: number;
  confirmedAt: number | null;
  consumedAt: number | null;
  consumeCount: number;
  consumeLimit: number;
  lastConsumedFor?: string;
  lastConsumedAt?: number;
}

interface CheckpointGateState {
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

interface PendingHaltState {
  skill: string;
  missingInputs: string[];
  reason: string;
  timestamp: number;
}

interface ParallelOverrideState {
  type: string;
  createdAt: number;
}

interface SpawnOverrideState {
  type: string;
  createdAt: number;
}

interface PendingVerificationGateState {
  skill: string;
  gateId: string;
  script: string;
  phase: string;
  output: string;     // stderr/stdout from failed script
  set_at: number;
}

interface ParallelPhaseTracker {
  phase: string;
  expected: number;   // total workers spawned
  completed: number;  // workers that have finished
  set_at: number;
}

interface CohortTracker {
  slotIndex: number;
  phases: string[];       // all phase names in the parallel-with cohort
  completed: string[];    // phase names that have completed
  blueprint: string;
  set_at: number;
}

export interface HookStateData {
  pending_log_reads?: Record<string, PendingLogReadState>;
  /** @deprecated Use pending_log_reads instead. Migrated on read. */
  pending_log_read?: PendingLogReadState;
  last_task_artifact?: string;
  last_task_time?: number;
  notices?: Record<string, NoticeEntry>;
  spawn_gate?: SpawnGateState;
  intent_gates?: Record<string, IntentGateState>;
  pending_spawn_gate_id?: string;
  batch_alias_counter?: number;
  checkpoint_gate?: CheckpointGateState;
  pending_halt?: PendingHaltState;
  parallel_override?: ParallelOverrideState;
  spawn_override?: SpawnOverrideState;
  parallel_phase_tracker?: ParallelPhaseTracker;
  cohort_tracker?: CohortTracker;
  pending_verification_gate?: PendingVerificationGateState;
  last_fulfilled_skill?: string;
  last_fulfilled_at?: number;
  git_state?: import('./git-signals').GitState;
  git_queue?: import('./git-signals').GitSignal[];
  [key: string]: unknown;
}

const TIMING_DEFAULTS: Record<string, number> = {
  spawn_gate_ttl_ms: 300000,
  pending_halt_ttl_ms: 1800000,
  intent_gate_ttl_ms: 300000,
  parallel_override_ttl_ms: 300000
};

const ENFORCEMENT_DEFAULTS: Record<string, number> = {
  lock_stale_threshold_ms: 10000
};

function getTiming(key: string): number {
  return TIMING_DEFAULTS[key] || 0;
}

function getEnforcement(key: string): number {
  return ENFORCEMENT_DEFAULTS[key] || 0;
}

// Logical state file location for compatibility; actual resolution is workspace-aware.
export const STATE_PATH = path.join('.spec', 'orchestrator', '.hook-state.json');

function getStatePath(): string {
  return specPath('orchestrator', '.hook-state.json');
}

// Workspace execution state: distinct from the root bootstrap sentinel used by activeWorkspace().
function getStateMdPath(): string {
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
  // PE3: Return cached state if within TTL and not bypassing
  const now = Date.now();
  const statePath = getStatePath();
  if (!bypassCache &&
      cachedState &&
      cachedStatePath === statePath &&
      (now - lastCacheRead) < CACHE_TTL_MS) {
    return cachedState;
  }

  try {
    if (fs.existsSync(statePath)) {
      const content = fs.readFileSync(statePath, 'utf8');
      const state = JSON.parse(content) as HookStateData;
      // Validate state structure
      if (typeof state !== 'object' || state === null) {
        throw new Error('Invalid state structure');
      }
      // Migrate legacy singleton pending_log_read → pending_log_reads map
      if (state.pending_log_read && !state.pending_log_reads) {
        const key = normalizePath(state.pending_log_read.path);
        state.pending_log_reads = { [key]: state.pending_log_read };
        delete state.pending_log_read;
      }
      delete state.last_routing_decision;
      delete state.routing_decision_events;
      // PE3: Update cache
      cachedState = state;
      cachedStatePath = statePath;
      lastCacheRead = now;
      return state;
    }
  } catch (e: any) {
    // Primary state file corrupted or unreadable - try backup recovery
    console.log(`[hook-state] Warning: Could not read state file: ${e.message}`);
    try {
      const backupPath = getBackupPath();
      if (fs.existsSync(backupPath)) {
        console.log('[hook-state] Attempting recovery from backup...');
        const backupContent = fs.readFileSync(backupPath, 'utf8');
        const backupState = JSON.parse(backupContent) as HookStateData;
        if (typeof backupState === 'object' && backupState !== null) {
          // Backup is valid - restore it
          console.log('[hook-state] Recovery successful, restoring from backup');
          // Write recovered state back (will create new backup of corrupted file)
          writeHookState(backupState);
          return backupState;
        }
      }
    } catch (backupErr: any) {
      console.log(`[hook-state] Backup recovery failed: ${backupErr.message}`);
    }
    console.log('[hook-state] State corrupted and unrecoverable, resetting to empty');
  }
  // PE3: Cache empty state too
  cachedState = {};
  cachedStatePath = statePath;
  lastCacheRead = now;
  return {};
}

/**
 * Write hook state to disk with locking, backup, and atomic write
 * PE3: Invalidates cache on write
 */
export function writeHookState(state: HookStateData): void {
  // PE3: Invalidate cache before write
  cachedState = null;
  cachedStatePath = null;
  lastCacheRead = 0;

  delete state.last_routing_decision;
  delete state.routing_decision_events;

  // Acquire exclusive lock before any file operations
  const lockAcquired = acquireLock();
  if (!lockAcquired) {
    emit('ERROR', 'hook-state', 'Could not acquire lock for write, aborting write to prevent corruption');
    throw new Error('[hook-state] Write lock acquisition failed — state not persisted');
  }

  const statePath = getStatePath();
  const backupPath = getBackupPath();
  const tempPath = getTempPath();

  try {
    // Ensure directory exists
    const dir = path.dirname(statePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Step 1: Backup existing state before overwriting
    if (fs.existsSync(statePath)) {
      try {
        fs.copyFileSync(statePath, backupPath);
      } catch (backupErr: any) {
        // Non-fatal - continue with write even if backup fails
        console.log(`[hook-state] Warning: Could not create backup: ${backupErr.message}`);
      }
    }

    // Step 2: Write to temp file first (atomic preparation)
    const content = JSON.stringify(state, null, 2);
    fs.writeFileSync(tempPath, content);

    // Step 3: Atomic rename - replaces state file in single operation
    fs.renameSync(tempPath, statePath);

  } catch (e: any) {
    // Best effort - don't block on state write failure
    console.log(`[hook-state] Warning: Could not write state file: ${e.message}`);
    // Clean up temp file if it exists
    try {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    } catch (cleanupErr) {
      // Ignore cleanup errors
    }
  } finally {
    // Only release lock if we acquired it
    if (lockAcquired) {
      releaseLock();
    }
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
 * Set pending log read after Task/Skill returns.
 * Stores into map keyed by normalized path — concurrent workers each get their own entry.
 */
export function setPendingLogRead(logPath: string): void {
  const state = readHookState();
  const key = normalizePath(logPath);

  if (!state.pending_log_reads) {
    state.pending_log_reads = {};
  }

  state.pending_log_reads[key] = {
    path: logPath,
    set_at: Date.now(),
    tool_calls_since: 0
  };

  writeHookState(state);
}

/**
 * Clear pending log read by specific path, or clear the oldest entry if no path given.
 */
export function clearPendingLogRead(logPath?: string): void {
  const state = readHookState();
  if (!state.pending_log_reads) return;

  if (logPath) {
    const key = normalizePath(logPath);
    delete state.pending_log_reads[key];
  } else {
    // Clear oldest entry by set_at
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    for (const [key, entry] of Object.entries(state.pending_log_reads)) {
      if (entry.set_at < oldestTime) {
        oldestTime = entry.set_at;
        oldestKey = key;
      }
    }
    if (oldestKey) {
      delete state.pending_log_reads[oldestKey];
    }
  }

  // Clean up empty map
  if (Object.keys(state.pending_log_reads).length === 0) {
    delete state.pending_log_reads;
  }

  writeHookState(state);
}

/**
 * Get the oldest pending log read entry (backward-compatible single-entry API).
 */
export function getPendingLogRead(): PendingLogReadState | null {
  const state = readHookState();
  if (!state.pending_log_reads) return null;
  const entries = Object.values(state.pending_log_reads);
  if (entries.length === 0) return null;
  // Return oldest by set_at
  return entries.reduce((oldest, entry) => entry.set_at < oldest.set_at ? entry : oldest);
}

/**
 * Get ALL pending log read entries (for enforcement rules checking concurrent workers).
 */
export function getAllPendingLogReads(): PendingLogReadState[] {
  const state = readHookState();
  if (!state.pending_log_reads) return [];
  return Object.values(state.pending_log_reads);
}

/**
 * Quick check if any pending log reads exist.
 */
export function hasPendingLogReads(): boolean {
  const state = readHookState();
  return !!(state.pending_log_reads && Object.keys(state.pending_log_reads).length > 0);
}

/**
 * Initialize parallel phase tracker when orchestrator spawns workers for a parallelizable phase.
 * Called by the orchestrator (or detected from handoff metadata) before spawning parallel tasks.
 */
export function initParallelPhaseTracker(phase: string, expectedWorkers: number): void {
  const state = readHookState();
  state.parallel_phase_tracker = {
    phase,
    expected: expectedWorkers,
    completed: 0,
    set_at: Date.now()
  };
  writeHookState(state);
}

/**
 * Record one parallel worker completion. Returns true if all workers are now done.
 * FAIL-CLOSED: If no tracker exists for a parallel phase, does NOT auto-advance.
 * The orchestrator must call initParallelPhaseTracker() before workers can advance.
 */
export function recordParallelWorkerCompletion(phase: string): boolean {
  const state = readHookState();
  if (!state.parallel_phase_tracker || state.parallel_phase_tracker.phase !== phase) {
    // FAIL-CLOSED: Do not auto-advance parallel phases without tracker.
    // Emit warning so orchestrator knows to initialize tracker.
    emit('WARN', 'parallel-no-tracker',
      `No parallel phase tracker for "${phase}" — refusing to auto-advance. Call initParallelPhaseTracker() first.`);
    return false;
  }
  state.parallel_phase_tracker.completed++;
  const allDone = state.parallel_phase_tracker.completed >= state.parallel_phase_tracker.expected;
  if (allDone) {
    delete state.parallel_phase_tracker;
  }
  writeHookState(state);
  return allDone;
}

/**
 * Check if a parallel phase tracker is active for the given phase.
 */
export function getParallelPhaseTracker(): ParallelPhaseTracker | null {
  const state = readHookState();
  return state.parallel_phase_tracker || null;
}

// ============================================================================
// COHORT TRACKER (parallel-with phase groups)
// ============================================================================

/**
 * Initialize a cohort tracker for a parallel-with phase group.
 * Called when the first phase in a cohort completes.
 */
export function initCohortTracker(slotIndex: number, phaseNames: string[], blueprint: string): void {
  const state = readHookState();
  state.cohort_tracker = {
    slotIndex,
    phases: phaseNames,
    completed: [],
    blueprint,
    set_at: Date.now()
  };
  writeHookState(state);
}

/**
 * Record a cohort member phase completion. Returns true if all cohort members are done.
 * FAIL-CLOSED: If no cohort tracker exists for this phase, returns false.
 */
export function recordCohortPhaseCompletion(phaseName: string): boolean {
  const state = readHookState();
  if (!state.cohort_tracker || !state.cohort_tracker.phases.includes(phaseName)) {
    emit('WARN', 'cohort-no-tracker',
      `No cohort tracker for "${phaseName}" — refusing to auto-advance.`);
    return false;
  }

  if (!state.cohort_tracker.completed.includes(phaseName)) {
    state.cohort_tracker.completed.push(phaseName);
  }

  const allDone = state.cohort_tracker.completed.length >= state.cohort_tracker.phases.length;
  if (allDone) {
    delete state.cohort_tracker;
  }
  writeHookState(state);
  return allDone;
}

/**
 * Get the active cohort tracker (if any).
 */
export function getCohortTracker(): CohortTracker | null {
  const state = readHookState();
  return state.cohort_tracker || null;
}

// ============================================================================
// VERIFICATION GATE STATE
// ============================================================================

/**
 * Set a pending verification gate failure.
 * Blocks further spawns until the gate is resolved.
 */
export function setPendingVerificationGate(gate: {
  skill: string;
  gateId: string;
  script: string;
  phase: string;
  output: string;
}): void {
  const state = readHookState();
  state.pending_verification_gate = {
    ...gate,
    set_at: Date.now()
  };
  writeHookState(state);
}

/**
 * Get current pending verification gate state.
 */
export function getPendingVerificationGate(): PendingVerificationGateState | null {
  const state = readHookState();
  return state.pending_verification_gate || null;
}

/**
 * Resolve (clear) the pending verification gate.
 */
export function resolveVerificationGate(): void {
  const state = readHookState();
  delete state.pending_verification_gate;
  writeHookState(state);
}

/**
 * Record last Task artifact for read warnings
 */
export function setLastTaskArtifact(artifactPath: string): void {
  const state = readHookState();
  state.last_task_artifact = artifactPath;
  state.last_task_time = Date.now();
  writeHookState(state);
}

/**
 * Get last Task artifact info
 */
export function getLastTaskArtifact(): { path: string; time: number } | null {
  const state = readHookState();
  if (state.last_task_artifact && state.last_task_time) {
    return {
      path: state.last_task_artifact,
      time: state.last_task_time
    };
  }
  return null;
}

/**
 * Check if a path matches any pending log read entry (strict equality).
 * Returns the matching key for use with clearPendingLogRead, or null.
 */
export function findMatchingPendingLogPath(filePath: string): string | null {
  const state = readHookState();
  if (!state.pending_log_reads) return null;
  const normalizedFile = normalizePath(filePath);
  for (const key of Object.keys(state.pending_log_reads)) {
    if (normalizePath(key) === normalizedFile) {
      return state.pending_log_reads[key].path;
    }
  }
  return null;
}

/**
 * Check if a path matches any pending log read entry (strict equality).
 */
export function isMatchingPendingLog(filePath: string): boolean {
  return findMatchingPendingLogPath(filePath) !== null;
}

/**
 * Reset all state (escape hatch)
 */
export function resetState(): void {
  // PE3: Invalidate cache on reset
  cachedState = null;
  cachedStatePath = null;
  lastCacheRead = 0;

  try {
    const statePath = getStatePath();
    if (fs.existsSync(statePath)) {
      fs.unlinkSync(statePath);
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
  cachedState = null;
  cachedStatePath = null;
  lastCacheRead = 0;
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

export const SPAWN_GATE_TTL_MS = getTiming('spawn_gate_ttl_ms');
export const PENDING_HALT_TTL_MS = getTiming('pending_halt_ttl_ms');

// ============================================================================
// SPAWN GATE STATE (Input Validation Enforcement)
// ============================================================================

/**
 * Set spawn gate when inputs are missing/unclear
 * Forces orchestrator to wait for user PROCEED before spawning
 */
export function setSpawnGate(skill: string, reason: string): void {
  const state = readHookState();
  state.spawn_gate = {
    skill,
    awaitingProceed: true,
    createdAt: Date.now(),
    proceedConfirmedAt: null,
    reason
  };
  writeHookState(state);
}

/**
 * Confirm spawn gate when user types PROCEED
 */
export function confirmSpawnProceed(skill: string): boolean {
  const state = readHookState();
  if (!state.spawn_gate) return false;

  // Check TTL
  if (Date.now() - state.spawn_gate.createdAt > SPAWN_GATE_TTL_MS) {
    delete state.spawn_gate;
    writeHookState(state);
    return false;
  }

  // Skill match is optional for confirmation (user typed PROCEED)
  state.spawn_gate.awaitingProceed = false;
  state.spawn_gate.proceedConfirmedAt = Date.now();
  writeHookState(state);
  return true;
}

/**
 * Get current spawn gate state
 * Uses gates.js for expiry checking
 */
export function getSpawnGate(): SpawnGateState | null {
  const state = readHookState();
  const legacyGate = state.spawn_gate;

  if (!legacyGate) return null;

  // Use gates.js to check if gate is still active
  const gate = gates.fromLegacyFormat('spawn_gate', legacyGate as unknown as Record<string, unknown>);
  if (!gate || !gates.isGateActive(gate)) {
    return null;
  }

  return legacyGate;
}

/**
 * Clear spawn gate after successful spawn or expiry
 */
export function clearSpawnGate(): void {
  const state = readHookState();
  delete state.spawn_gate;
  writeHookState(state);
}

// ============================================================================
// INTENT GATE STATE (Deterministic User Confirmation)
// ============================================================================
//
// Intent gates provide unforgeable user confirmation for spawns (and future
// operations like deletes, publishes). Unlike the handoff's `proceed: true`
// field which can be written by the orchestrator, intent gates can only be
// confirmed by UserPromptSubmit observing the user's actual PROCEED input.
//
// Flow:
// 1. spawn-gate issues an intent gate when spawn is attempted
// 2. User types PROCEED (or PROCEED B1 for batch)
// 3. UserPromptSubmit confirms the gate
// 4. spawn-gate consumes the gate and allows spawn
//
// Security: Gate IDs are unguessable (timestamp + random). Confirmation can
// only be set by the UserPromptSubmit hook, not by orchestrator file writes.
// ============================================================================

export const INTENT_GATE_TTL_MS = getTiming('intent_gate_ttl_ms') || 300000; // 5 min default

/**
 * Issue a new intent gate for spawn confirmation
 */
export function issueIntentGate({ kind, scope, consumeLimit = 1 }: {
  kind: string;
  scope: { skill?: string; batchId?: string | null; handoffIds?: string[] };
  consumeLimit?: number;
}): IntentGateState {
  const state = readHookState(true); // bypass cache for atomic read-modify-write
  state.intent_gates = state.intent_gates || {};

  // Generate unguessable ID
  const id = `ig_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();

  // Generate human-friendly alias for batch spawns (B1, B2, etc.)
  let alias: string | null = null;
  if (scope.batchId || consumeLimit > 1) {
    state.batch_alias_counter = (state.batch_alias_counter || 0) + 1;
    alias = `B${state.batch_alias_counter}`;
  }

  const gate: IntentGateState = {
    id,
    type: 'intent_gate',
    kind,
    alias,
    scope,
    createdAt: now,
    expiresAt: now + INTENT_GATE_TTL_MS,
    confirmedAt: null,
    consumedAt: null,
    consumeCount: 0,
    consumeLimit
  };

  state.intent_gates[id] = gate;

  // For single spawns (no alias), track as pending for implicit PROCEED matching
  if (!alias) {
    state.pending_spawn_gate_id = id;
  }

  writeHookState(state);
  return gate;
}

/**
 * Confirm an intent gate (called by UserPromptSubmit when user types PROCEED)
 */
export function confirmIntentGate({ id, alias }: {
  id?: string;
  alias?: string;
} = {}): { ok: boolean; reason?: string; gate?: IntentGateState } {
  const state = readHookState(true); // bypass cache
  state.intent_gates = state.intent_gates || {};

  let gate: IntentGateState | null = null;

  if (id) {
    // Explicit ID confirmation
    gate = state.intent_gates[id] || null;
  } else if (alias) {
    // Find by batch alias (case-insensitive)
    gate = Object.values(state.intent_gates).find(
      (g: IntentGateState) => g.alias?.toLowerCase() === alias.toLowerCase() && !g.confirmedAt
    ) || null;
  } else {
    // Implicit: use pending_spawn_gate_id for single spawns
    const pendingId = state.pending_spawn_gate_id;
    if (pendingId) {
      gate = state.intent_gates[pendingId] || null;
    }
  }

  if (!gate) {
    return { ok: false, reason: 'no_pending_gate' };
  }

  // Check expiry
  if (Date.now() > gate.expiresAt) {
    delete state.intent_gates[gate.id];
    if (state.pending_spawn_gate_id === gate.id) {
      delete state.pending_spawn_gate_id;
    }
    writeHookState(state);
    return { ok: false, reason: 'expired' };
  }

  // Already confirmed is idempotent success
  if (gate.confirmedAt) {
    return { ok: true, gate };
  }

  // Confirm the gate
  gate.confirmedAt = Date.now();
  state.intent_gates[gate.id] = gate;
  writeHookState(state);

  return { ok: true, gate };
}

/**
 * Consume an intent gate (called by spawn-gate when spawn is allowed)
 */
export function consumeIntentGate({ skill, batchId }: {
  skill: string;
  batchId?: string | null;
}): { ok: boolean; reason?: string; gate?: IntentGateState } {
  const state = readHookState(true); // bypass cache
  state.intent_gates = state.intent_gates || {};

  // Find matching confirmed gate
  let gate: IntentGateState | null = null;

  // First try pending_spawn_gate_id for single spawns
  const pendingId = state.pending_spawn_gate_id;
  if (pendingId && state.intent_gates[pendingId]) {
    const pending = state.intent_gates[pendingId];
    // Require BOTH skill match AND batchId match (when gate has batchId)
    if (pending.confirmedAt &&
        pending.scope.skill?.toLowerCase() === skill?.toLowerCase() &&
        (!pending.scope.batchId || pending.scope.batchId === batchId)) {
      gate = pending;
    }
  }

  // If not found, search by batchId + skill match
  if (!gate && batchId) {
    gate = Object.values(state.intent_gates).find(
      (g: IntentGateState) => g.confirmedAt &&
           g.scope.batchId === batchId &&
           g.scope.skill?.toLowerCase() === skill?.toLowerCase() &&
           g.consumeCount < g.consumeLimit
    ) || null;
  }

  // If still not found, search by skill name (only for non-batch flows)
  // Restrict to gates without batchId to prevent cross-batch consumption
  if (!gate && !batchId) {
    gate = Object.values(state.intent_gates).find(
      (g: IntentGateState) => g.confirmedAt &&
           !g.scope.batchId &&
           g.scope.skill?.toLowerCase() === skill?.toLowerCase() &&
           g.consumeCount < g.consumeLimit
    ) || null;
  }

  if (!gate) {
    return { ok: false, reason: 'not_confirmed' };
  }

  // Check expiry
  if (Date.now() > gate.expiresAt) {
    delete state.intent_gates[gate.id];
    if (state.pending_spawn_gate_id === gate.id) {
      delete state.pending_spawn_gate_id;
    }
    writeHookState(state);
    return { ok: false, reason: 'expired' };
  }

  // Check if already fully consumed
  if (gate.consumedAt && gate.consumeCount >= gate.consumeLimit) {
    return { ok: false, reason: 'already_consumed' };
  }

  // Consume one use
  gate.consumeCount++;
  gate.lastConsumedFor = skill;
  gate.lastConsumedAt = Date.now();

  if (gate.consumeCount >= gate.consumeLimit) {
    gate.consumedAt = Date.now();
    // Clear from pending
    if (state.pending_spawn_gate_id === gate.id) {
      delete state.pending_spawn_gate_id;
    }
    // Keep gate for audit trail, will be cleaned by TTL
  }

  state.intent_gates[gate.id] = gate;
  writeHookState(state);

  return { ok: true, gate };
}

/**
 * Get pending intent gate for current spawn (if any)
 */
export function getPendingIntentGate(): IntentGateState | null {
  const state = readHookState();
  if (!state.pending_spawn_gate_id) return null;

  const gate = state.intent_gates?.[state.pending_spawn_gate_id];
  if (!gate) return null;

  // Check expiry
  if (Date.now() > gate.expiresAt) return null;

  return gate;
}

/**
 * Clear all unconfirmed intent gates.
 * Useful when stale pending confirmations need to be discarded.
 */
export function cleanupPendingIntentGates(): void {
  const state = readHookState(true);
  if (!state.intent_gates) return;
  let changed = false;
  for (const id of Object.keys(state.intent_gates)) {
    if (!state.intent_gates[id].confirmedAt) {
      delete state.intent_gates[id];
      changed = true;
    }
  }
  if (state.pending_spawn_gate_id) {
    delete state.pending_spawn_gate_id;
    changed = true;
  }
  if (changed) writeHookState(state);
}

/**
 * Clear all expired intent gates (housekeeping)
 * Called periodically to prevent state bloat
 */
export function cleanupExpiredIntentGates(): void {
  const state = readHookState(true);
  if (!state.intent_gates) return;

  const now = Date.now();
  let changed = false;

  for (const id of Object.keys(state.intent_gates)) {
    if (now > state.intent_gates[id].expiresAt) {
      delete state.intent_gates[id];
      if (state.pending_spawn_gate_id === id) {
        delete state.pending_spawn_gate_id;
      }
      changed = true;
    }
  }

  if (changed) {
    writeHookState(state);
  }
}

// ============================================================================
// CHECKPOINT GATE STATE (Post-Phase Checkpoint Enforcement)
// ============================================================================

/**
 * Sync pending_checkpoint in state.md with checkpoint_gate
 * This provides resume UI coherence - state.md reflects hook-state gate
 */
function syncPendingCheckpointToStateMd(gate: CheckpointGateState | null, status?: string): void {
  try {
    const stateMdPath = getStateMdPath();
    if (!fs.existsSync(stateMdPath)) return;

    let content = fs.readFileSync(stateMdPath, 'utf8');
    // Normalize line endings for consistent parsing
    content = normalizeNewlines(content);

    // Extract frontmatter
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
    if (!frontmatterMatch) return;

    const frontmatter = frontmatterMatch[1];
    const afterFrontmatter = content.slice(frontmatterMatch[0].length);

    if (gate === null) {
      // Clear pending_checkpoint - remove the YAML block if present
      const pendingCheckpointPattern = /\n## Pending Checkpoint[\s\S]*?```yaml\n# Remove this block.*?```/;
      if (pendingCheckpointPattern.test(afterFrontmatter)) {
        const newAfter = afterFrontmatter.replace(pendingCheckpointPattern,
          '\n## Pending Checkpoint\n\nNone - checkpoint resolved.');
        content = `---\n${frontmatter}\n---${newAfter}`;
        fs.writeFileSync(stateMdPath, content);
      }
    } else {
      // Set pending_checkpoint
      const timestamp = new Date().toISOString();
      const pendingYaml = `\`\`\`yaml
# Remove this block when checkpoint is resolved
pending_checkpoint:
  type: post_phase
  severity: standard
  phase: ${gate.phase}
  status: ${status || gate.status}
  context: "Checkpoint for phase ${gate.phase} (skill: ${gate.skill})"
  deliverables: []
  asked_at: ${timestamp}
  resolved_at: null
\`\`\``;

      // Replace existing pending checkpoint section or append
      const pendingSection = `\n## Pending Checkpoint\n\n${pendingYaml}`;
      const pendingPattern = /\n## Pending Checkpoint[\s\S]*?(?=\n## |$)/;

      if (pendingPattern.test(afterFrontmatter)) {
        const newAfter = afterFrontmatter.replace(pendingPattern, pendingSection);
        content = `---\n${frontmatter}\n---${newAfter}`;
      } else {
        // Append before Next Action or at end
        const nextActionPattern = /\n## Next Action/;
        if (nextActionPattern.test(afterFrontmatter)) {
          const newAfter = afterFrontmatter.replace(nextActionPattern, `${pendingSection}\n\n## Next Action`);
          content = `---\n${frontmatter}\n---${newAfter}`;
        }
      }
      fs.writeFileSync(stateMdPath, content);
    }
  } catch (e: any) {
    // Non-fatal: state.md sync is for UX, hook-state is authoritative
    // Use stdout to avoid "hook error" label
    console.log(`[hook-state] pending_checkpoint sync warning: ${e.message}`);
  }
}

/**
 * Set checkpoint gate after a phase with checkpoint:true completes
 * Forces orchestrator to wait for explicit user approval before next phase
 * NO TTL - checkpoint gates persist until user resolves
 */
export function setCheckpointGate({ blueprint, phase, phaseIndex, skill, scope }: {
  blueprint: string;
  phase: string;
  phaseIndex: number;
  skill: string;
  scope?: string;
}): void {
  const state = readHookState();
  state.checkpoint_gate = {
    blueprint,
    phase,
    phaseIndex,
    skill,
    scope: scope || null,  // For duplicate-skill disambiguation
    status: 'awaiting_user', // awaiting_user | reviewing | changes_requested | approved | stopped
    createdAt: Date.now(),
    resolvedAt: null,
    override: null  // Set by UserPromptSubmit when user explicitly overrides
  };
  writeHookState(state);

  // Sync to state.md for resume UI coherence
  syncPendingCheckpointToStateMd(state.checkpoint_gate);
}

/**
 * Get current checkpoint gate state (no TTL - persists until resolved)
 */
export function getCheckpointGate(): CheckpointGateState | null {
  const state = readHookState();
  return state.checkpoint_gate || null;
}

/**
 * Update checkpoint gate status based on user action
 */
export function resolveCheckpointGate({ action }: {
  action: string;
}): CheckpointGateState | null {
  const state = readHookState();
  const gate = state.checkpoint_gate;

  if (!gate) return null;

  const actionMap: Record<string, string> = {
    'approve': 'approved',
    'review': 'reviewing',
    'changes': 'changes_requested',
    'stop': 'stopped'
  };

  gate.status = actionMap[action] || gate.status;
  gate.resolvedAt = Date.now();

  // Only clear gate on approval - other states keep it active
  if (action === 'approve') {
    delete state.checkpoint_gate;
    // Sync to state.md - clear pending_checkpoint
    syncPendingCheckpointToStateMd(null);

    // Git: emit commit signal for checkpoint phase completion + merge if final
    try {
      const { emitGitCommitSignal, enqueueGitSignal } = require('./git-signals');
      emitGitCommitSignal({ phase: gate.phase, skill: gate.skill, blueprint: gate.blueprint });

      // Check if this is the final phase — if so, enqueue merge
      const phases = parseBlueprintPhases(gate.blueprint);
      if (phases && gate.phaseIndex + 1 >= phases.length) {
        enqueueGitSignal({ action: 'merge', blueprint: gate.blueprint });
      }
    } catch (gitE) {
      // Non-fatal: git signal emission should never block checkpoint resolution
      console.log(`[hook-state] Git signal warning: ${(gitE as Error).message}`);
    }

    // Deterministic phase advancement: advance frontmatter now that checkpoint is approved
    advancePhase();
  } else {
    state.checkpoint_gate = gate;
    // Sync to state.md - update status
    syncPendingCheckpointToStateMd(gate, actionMap[action]);
  }

  writeHookState(state);
  return gate;
}

/**
 * Clear checkpoint gate (force clear, e.g., for override flows)
 */
export function clearCheckpointGate(): void {
  const state = readHookState();
  delete state.checkpoint_gate;
  writeHookState(state);

  // Sync to state.md - clear pending_checkpoint
  syncPendingCheckpointToStateMd(null);
}

/**
 * Set checkpoint override from explicit user command
 * ONLY accept overrides from UserPromptSubmit, not from Task prompts
 */
export function setCheckpointOverride(overrideType: string): CheckpointGateState | null {
  const state = readHookState();
  if (!state.checkpoint_gate) return null;

  state.checkpoint_gate.override = overrideType;
  state.checkpoint_gate.overrideAt = Date.now();
  writeHookState(state);
  return state.checkpoint_gate;
}

/**
 * Resume from stopped checkpoint state
 * Clears the stopped status and allows workflow to continue
 */
export function resumeCheckpoint(): { resumed: boolean } | null {
  const state = readHookState();
  if (!state.checkpoint_gate) return null;

  if (state.checkpoint_gate.status === 'stopped') {
    // Clear the gate entirely on resume
    delete state.checkpoint_gate;
    writeHookState(state);

    // Sync to state.md - clear pending_checkpoint
    syncPendingCheckpointToStateMd(null);

    return { resumed: true };
  }
  return null;
}

// ============================================================================
// PENDING HALT STATE (HALT-aware locking)
// ============================================================================

/**
 * Set pending halt state when skill returns HALT: MISSING_INPUT
 */
export function setPendingHalt({ skill, missingInputs, reason }: {
  skill: string;
  missingInputs: string[];
  reason: string;
}): void {
  const state = readHookState();
  state.pending_halt = {
    skill,
    missingInputs,
    reason,
    timestamp: Date.now()
  };
  writeHookState(state);
}

/**
 * Get pending halt state
 * Uses gates.js for expiry checking
 */
export function getPendingHalt(): PendingHaltState | null {
  const state = readHookState();
  const halt = state.pending_halt;

  if (!halt) return null;

  // Use gates.js to check if gate is still active
  const gate = gates.fromLegacyFormat('pending_halt', halt as unknown as Record<string, unknown>);
  if (!gate || !gates.isGateActive(gate)) {
    return null;
  }

  return halt;
}

/**
 * Clear pending halt after inputs resolved
 */
export function clearPendingHalt(): void {
  const state = readHookState();
  delete state.pending_halt;
  writeHookState(state);
}

// ============================================================================
// DETERMINISTIC PHASE ADVANCEMENT
// ============================================================================

/**
 * Advance state.md frontmatter to the next phase after completion.
 *
 * Idempotency: only advances if state.phase matches phases[current_phase_index].name.
 * If they disagree (already advanced, or index is stale), returns null (no-op).
 *
 * Called from:
 * - resolveCheckpointGate('approve') — checkpoint phases (7/11 in current blueprint)
 * - posttool hooks — non-checkpoint phases (3/11 in current blueprint)
 */
export function advancePhase(): { advanced: boolean; from: string; to: string } | null {
  const stateMdPath = getStateMdPath();
  if (!fs.existsSync(stateMdPath)) return null;

  const content = normalizeNewlines(fs.readFileSync(stateMdPath, 'utf8'));
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) return null;

  const fm = fmMatch[1];
  const mode = fm.match(/mode:\s*(\S+)/)?.[1];
  const blueprint = fm.match(/blueprint:\s*(\S+)/)?.[1];
  const phase = fm.match(/phase:\s*(\S+)/)?.[1];
  const indexStr = fm.match(/current_phase_index:\s*(\d+)/)?.[1];
  if (mode !== 'blueprint' || !blueprint || !phase || !indexStr) return null;

  const phases = parseBlueprintPhases(blueprint);
  if (!phases) return null;

  const idx = parseInt(indexStr, 10);

  // Idempotency: current phase must be in valid range
  if (idx >= phases.length) return null;

  // Slot-aware advancement: skip past all cohort members to the next slot
  const { computePhaseSlots, getSlotForPhaseIndex } = require('./phase-actor');
  const slots = computePhaseSlots(phases);
  const currentSlot = getSlotForPhaseIndex(slots, idx);

  // Verify current phase is in this slot
  if (!currentSlot || phases[idx].name !== phase) return null;

  // Advance to the first phase of the next slot
  const nextSlot = slots.find((s: { index: number }) => s.index === currentSlot.index + 1);
  const nextIdx = nextSlot ? Math.min(...(nextSlot as { phaseIndices: number[] }).phaseIndices) : phases.length;
  const nextPhase = nextIdx < phases.length ? phases[nextIdx].name : 'completed';

  // Atomic: update all fields in one frontmatter rewrite
  let newFm = fm
    .replace(/current_phase_index:\s*\d+/, `current_phase_index: ${nextIdx}`)
    .replace(/phase:\s*\S+/, `phase: ${nextPhase}`);
  if (/active_skill:/.test(newFm)) {
    newFm = newFm.replace(/active_skill:\s*\S*/, 'active_skill:');
  }

  const newContent = content.replace(fmMatch[0], `---\n${newFm}\n---`);
  fs.writeFileSync(stateMdPath, newContent, 'utf8');

  return { advanced: true, from: phase, to: nextPhase };
}

// ============================================================================
// PARALLEL OVERRIDE STATE (Parallel Execution Enforcement)
// ============================================================================

export const PARALLEL_OVERRIDE_TTL_MS = getTiming('parallel_override_ttl_ms');

/**
 * Set parallel override from explicit user command
 * ONLY accept overrides from UserPromptSubmit, not from Task prompts
 */
export function setParallelOverride(type: string): ParallelOverrideState {
  const state = readHookState();
  state.parallel_override = {
    type,
    createdAt: Date.now()
  };
  writeHookState(state);
  return state.parallel_override;
}

/**
 * Get parallel override (if not expired)
 * Uses gates.js for expiry checking
 */
export function getParallelOverride(): ParallelOverrideState | null {
  const state = readHookState();
  const override = state.parallel_override;

  if (!override) return null;

  // Use gates.js to check if gate is still active
  const gate = gates.fromLegacyFormat('parallel_override', override as unknown as Record<string, unknown>);
  if (!gate || !gates.isGateActive(gate)) {
    return null;
  }

  return override;
}

/**
 * Clear parallel override
 */
export function clearParallelOverride(): void {
  const state = readHookState();
  delete state.parallel_override;
  writeHookState(state);
}

// ============================================================================
// SPAWN OVERRIDE STATE (User-Only Spawn Bypass)
// ============================================================================
//
// Spawn override allows bypassing spawn confirmation for the next spawn.
// SECURITY: Can ONLY be set by UserPromptSubmit (user types SPAWN OVERRIDE).
// Task prompt content scanning is NOT accepted — prevents LLM self-bypass.
// One-shot: consumed on first use (cleared after next spawn).
// ============================================================================

/**
 * Set spawn override from explicit user command
 * ONLY accept from UserPromptSubmit, not from Task prompts
 */
export function setSpawnOverride(type: string): SpawnOverrideState {
  const state = readHookState();
  state.spawn_override = {
    type,
    createdAt: Date.now()
  };
  writeHookState(state);
  return state.spawn_override;
}

/**
 * Get spawn override (if not expired)
 * Uses gates.js for expiry checking (same TTL as spawn gate)
 */
export function getSpawnOverride(): SpawnOverrideState | null {
  const state = readHookState();
  const override = state.spawn_override;

  if (!override) return null;

  // Use gates.js to check if gate is still active
  const gate = gates.fromLegacyFormat('spawn_gate', override as unknown as Record<string, unknown>);
  if (!gate || !gates.isGateActive(gate)) {
    return null;
  }

  return override;
}

/**
 * Clear spawn override (one-shot: consumed after use)
 */
export function clearSpawnOverride(): void {
  const state = readHookState();
  delete state.spawn_override;
  writeHookState(state);
}
