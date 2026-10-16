/**
 * HOOK STATE MANAGEMENT
 *
 * Persistent state tracking across hook invocations for the orchestrator.
 * Tracks pending log reads to enforce skill workflow.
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
 *     status: string,            // awaiting_user|reviewing|changes_requested|approved|skipped|stopped
 *     createdAt: number,         // When gate was set
 *     resolvedAt: number         // When user responded (null if pending)
 *   }
 *   active_declared_output_windows: { // 60-minute absolute path authority
 *     [normalizedHandoffPath: string]: DeclaredOutputWindow
 *   }
 *   read_acknowledgments: {      // Map keyed by normalized repo-relative path to sha256
 *     [key: string]: string
 *   }
 * }
 */

export { CACHE_TTL_MS, readHookState, writeHookState, mutateHookStateStrict, updateToolCallCount, resetState, invalidateCache, shouldEmitNotice, getNoticeStats, appendRetiredSignal } from './hook-state-core';
export type {
  AttemptRecord,
  DeclaredOutputWindow,
  ConfirmedTermination,
  DeferredProgression,
  RetiredSignal,
  SignalOrigin,
  EffortFailure,
  ExpectedPin,
  HookStateData,
  PendingInlineCompletion,
  PendingSkillStop,
  SkillDispatch
} from './hook-state-core';

export {
  PENDING_HALT_TTL_MS,
  setPendingHalt,
  getPendingHalt,
  clearPendingHalt,
  PARALLEL_OVERRIDE_TTL_MS,
  setParallelOverride,
  getParallelOverride,
  clearParallelOverride
} from './hook-state-gates';

export {
  setPendingLogRead,
  recordReadAcknowledgment,
  setPendingLogReadUnlessAcknowledged,
  clearPendingLogRead,
  getPendingLogRead,
  getAllPendingLogReads,
  reconcilePendingLogReads,
  hasPendingLogReads,
  findMatchingPendingLogPath,
  isMatchingPendingLog,
  initCohortTracker,
  recordCohortPhaseCompletion,
  getCohortTracker,
  setPendingVerificationGate,
  getPendingVerificationGate,
  listPendingVerificationGates,
  clearGateFindings,
  recordGateRun,
  resolveVerificationGate,
  DECLARED_OUTPUT_WINDOW_TTL_MS,
  buildDeclaredOutputAuthority,
  openDeclaredOutputWindow,
  closeDeclaredOutputWindow,
  abandonDeclaredOutputWindow,
  matchDeclaredOutputWindow,
  matchDeclaredBusinessOutput,
  businessReadDecision,
  listDeclaredOutputWindowHandoffPaths,
  bindDispatchAgent,
  claimDispatch,
  finalizeDispatch,
  takeCompletionNotices,
  preserveAttemptRecord,
  recordDispatchFailure,
  resolveDispatchByWindowKey,
  resolveDispatchByAgent,
  resolveDispatchByToolUse,
  resolveDispatchByTaskId,
  stampDispatchForked,
  isNeverForked,
  handoffWritePaths,
  handoffUnitIds,
  buildSignalOrigin,
  signalOriginRetired,
  dispatchWritesRetired,
  recordTermination,
  getTerminationRecord,
  terminationBlocking,
  terminationBlockForPath,
  pendingSkillStopKey,
  holdPendingStop,
  drainPendingStop,
  openPendingInlineCompletion,
  takePendingInlineCompletion,
  setEffortFailure,
  clearEffortFailure,
  listEffortFailures,
  putDeferredProgression,
  takeDeferredProgression,
  takeDeferredProgressionsForRerun,
  SLOT_SKILL_PATTERN,
  isSlotSkillName,
  claimSlotDispatch,
  releaseSlotDispatch,
  resolveDispatchIdentity,
  tryMarkStepCommitted
} from './hook-state-tracking';
export type { DispatchIdentity, SignalWriteOptions } from './hook-state-tracking';

export {
  setCheckpointGate,
  armManualCheckpointGate,
  getCheckpointGate,
  resolveCheckpointGate,
  clearCheckpointGate,
  resumeCheckpoint,
  advancePhaseFromSnapshot,
  advancePhase,
  withProgression,
  advanceFromChecked,
  missingEntryTimeStop,
  enterBlueprintChecked,
  deleteBlueprintPhaseRecords,
  applyPendingCheckpointToStateContent,
  clearPendingCheckpointFromStateContent
} from './hook-state-checkpoint';
export type {
  BlueprintEntryInput,
  BlueprintEntryResult,
  CheckedAdvanceResult,
  CheckpointResolutionResult,
  PhaseAdvanceResult,
  ProgressionOutcome
} from './hook-state-checkpoint';
