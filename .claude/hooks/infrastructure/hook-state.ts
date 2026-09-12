/**
 * HOOK STATE MANAGEMENT
 *
 * Persistent state tracking across hook invocations for the orchestrator.
 * Tracks pending log reads and recent Agent outputs to enforce skill workflow.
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
 *   last_task_time: number,      // When last Agent completed
 *   notices: {                   // Rate limiting for hook notices (R2)
 *     [code: string]: {
 *       last: number,            // Timestamp of last emission
 *       count: number            // Total emissions
 *     }
 *   },
 *   checkpoint_gate: {           // Post-phase checkpoint enforcement (no TTL)
 *     blueprint: string,         // Active blueprint name
 *     phase: string,             // Phase that completed
 *     phaseIndex: number,        // Index in the effective phase sequence
 *     skill: string,             // Skill that completed
 *     status: string,            // awaiting_user|reviewing|changes_requested|approved|stopped
 *     createdAt: number,         // When gate was set
 *     resolvedAt: number         // When user responded (null if pending)
 *   }
 *   active_declared_output_windows: { // 60-minute absolute path authority
 *     [normalizedHandoffPath: string]: DeclaredOutputWindow
 *   }
 * }
 */

export { STATE_PATH, CACHE_TTL_MS, readHookState, writeHookState, withState, updateToolCallCount, resetState, invalidateCache, shouldEmitNotice, getNoticeStats } from './hook-state-core';
export type {
  DeclaredOutputWindow,
  HookStateData,
  ProvisionalSpawnAdmissionRecord,
  SpawnAuthorizationRecord,
  SpawnAuthorizationSource,
  SpawnGrantState
} from './hook-state-core';

export {
  SPAWN_GATE_TTL_MS,
  PENDING_HALT_TTL_MS,
  setSpawnGate,
  confirmSpawnProceed,
  getSpawnGate,
  clearSpawnGate,
  issueIntentGate,
  confirmIntentGate,
  consumeIntentGateAndAuthorize,
  getPendingIntentGate,
  getDefaultPendingIntentGate,
  cleanupPendingIntentGates,
  getAuthorizedHandoff,
  getAuthorizedHandoffCount,
  getProvisionalSpawnAdmission,
  recordProvisionalSpawnAdmission,
  reclaimProvisionalSpawnAdmission,
  finalizeProvisionalSpawnAdmission,
  rearmPendingSpawnGate,
  setSpawnGrant,
  clearSpawnGrant,
  getSpawnGrantForSession,
  setPendingHalt,
  getPendingHalt,
  clearPendingHalt,
  PARALLEL_OVERRIDE_TTL_MS,
  setParallelOverride,
  getParallelOverride,
  clearParallelOverride,
  setSpawnOverride,
  getSpawnOverride,
  clearSpawnOverride,
  consumeSpawnOverrideAndAuthorize
} from './hook-state-gates';
export type { SpawnAdmissionResult } from './hook-state-gates';

export {
  setPendingLogRead,
  clearPendingLogRead,
  getPendingLogRead,
  getAllPendingLogReads,
  reconcilePendingLogReads,
  hasPendingLogReads,
  findMatchingPendingLogPath,
  isMatchingPendingLog,
  initParallelPhaseTracker,
  recordParallelWorkerCompletion,
  getParallelPhaseTracker,
  initCohortTracker,
  recordCohortPhaseCompletion,
  getCohortTracker,
  setPendingVerificationGate,
  getPendingVerificationGate,
  resolveVerificationGate,
  setLastTaskArtifact,
  getLastTaskArtifact,
  DECLARED_OUTPUT_WINDOW_TTL_MS,
  openDeclaredOutputWindow,
  closeDeclaredOutputWindow,
  matchDeclaredOutputWindow
} from './hook-state-tracking';

export {
  setCheckpointGate,
  getCheckpointGate,
  resolveCheckpointGate,
  clearCheckpointGate,
  setCheckpointOverride,
  resumeCheckpoint,
  advancePhaseFromSnapshot,
  advancePhase
} from './hook-state-checkpoint';
