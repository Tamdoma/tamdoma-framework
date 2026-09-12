/**
 * HOOK STATE TRACKING
 *
 * Pending log reads, parallel phase and cohort trackers, verification gates,
 * and last Agent artifact tracking. Private module behind the './hook-state'
 * facade.
 */

import * as fs from 'fs';
import { normalizePath, normalizeRepoRelative, resolveRepoPathField } from './paths';
import { emit } from './hook-logger';
import { mutateHookStateStrict, readHookState, writeHookState } from './hook-state-core';
import type {
  DeclaredOutputWindow,
  PendingLogReadState,
  ParallelPhaseTracker,
  CohortTracker,
  PendingVerificationGateState
} from './hook-state-core';

export const DECLARED_OUTPUT_WINDOW_TTL_MS = 3_600_000;

type DeclaredOutputAuthority = Pick<DeclaredOutputWindow, 'handoff_path' | 'exact_paths' | 'directory_roots'>;

export function openDeclaredOutputWindow(
  normalizedHandoffPath: string,
  authority: DeclaredOutputAuthority,
  now: number = Date.now()
): void {
  mutateHookStateStrict((state) => {
    state.active_declared_output_windows = state.active_declared_output_windows || {};
    state.active_declared_output_windows[normalizedHandoffPath] = {
      ...authority,
      opened_at: now,
      expires_at: now + DECLARED_OUTPUT_WINDOW_TTL_MS
    };
  });
}

export function closeDeclaredOutputWindow(normalizedHandoffPath: string): void {
  mutateHookStateStrict((state) => {
    if (!state.active_declared_output_windows) return;
    delete state.active_declared_output_windows[normalizedHandoffPath];
    if (Object.keys(state.active_declared_output_windows).length === 0) {
      delete state.active_declared_output_windows;
    }
  });
}

export function pruneExpiredDeclaredOutputWindows(observedKeys: string[], now: number): void {
  mutateHookStateStrict((state) => {
    if (!state.active_declared_output_windows) return;
    for (const key of observedKeys) {
      const current = state.active_declared_output_windows[key];
      if (current && current.expires_at <= now) {
        delete state.active_declared_output_windows[key];
      }
    }
    if (Object.keys(state.active_declared_output_windows).length === 0) {
      delete state.active_declared_output_windows;
    }
  });
}

export function matchDeclaredOutputWindow(normalizedPath: string, now: number = Date.now()): boolean {
  const windows = readHookState(true).active_declared_output_windows || {};
  const expiredKeys: string[] = [];
  let matched = false;

  for (const [key, window] of Object.entries(windows)) {
    if (window.expires_at <= now) {
      expiredKeys.push(key);
      continue;
    }
    if (
      window.exact_paths.includes(normalizedPath)
      || window.directory_roots.some(
        (root) => normalizedPath === root || normalizedPath.startsWith(`${root}/`)
      )
    ) {
      matched = true;
    }
  }

  if (expiredKeys.length > 0) {
    pruneExpiredDeclaredOutputWindows(expiredKeys, now);
  }
  return matched;
}

/**
 * Set pending log read after Agent/Skill returns.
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
 * Reconcile pending log reads against the filesystem and live declared-output windows.
 * - Log file exists -> reported (returned for warn/block counting)
 * - Log missing + live declared-output window covers the path -> in-flight (kept, exempt)
 * - Log missing + no live window -> dead (deleted)
 * Returns the reported entries.
 */
export function reconcilePendingLogReads(now: number = Date.now()): PendingLogReadState[] {
  const pending = readHookState(true).pending_log_reads || {};
  const reported: PendingLogReadState[] = [];
  const deadKeys: string[] = [];

  for (const [key, entry] of Object.entries(pending)) {
    if (fs.existsSync(resolveRepoPathField(entry.path))) {
      reported.push(entry);
    } else if (!matchDeclaredOutputWindow(normalizeRepoRelative(entry.path), now)) {
      deadKeys.push(key);
    }
  }

  if (deadKeys.length > 0) {
    mutateHookStateStrict((state) => {
      if (!state.pending_log_reads) return;
      for (const key of deadKeys) {
        delete state.pending_log_reads[key];
      }
      if (Object.keys(state.pending_log_reads).length === 0) {
        delete state.pending_log_reads;
      }
    });
  }

  return reported;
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
 * Record last Agent artifact for read warnings
 */
export function setLastTaskArtifact(artifactPath: string): void {
  const state = readHookState();
  state.last_task_artifact = artifactPath;
  state.last_task_time = Date.now();
  writeHookState(state);
}

/**
 * Get last Agent artifact info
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
  const normalizedFile = normalizeRepoRelative(filePath);
  for (const key of Object.keys(state.pending_log_reads)) {
    if (normalizeRepoRelative(key) === normalizedFile) {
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
