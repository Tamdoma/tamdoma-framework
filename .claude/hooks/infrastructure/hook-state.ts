/**
 * HOOK STATE MANAGEMENT
 *
 * Persistent state tracking across hook invocations for the orchestrator.
 *
 * State file: /.spec/orchestrator/.hook-state.json
 *
 * Structure:
 * {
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
 *     status: string,            // awaiting_user|approved|skipped|stopped
 *     createdAt: number,         // When gate was set
 *     resolvedAt: number         // When user responded (null if pending)
 *   }
 *   active_declared_output_windows: { // 60-minute absolute path authority
 *     [normalizedHandoffPath: string]: DeclaredOutputWindow
 *   }
 * }
 */

export { CACHE_TTL_MS, BUSINESS_RECORD_LANE_SKILL, BUSINESS_RECORD_AMEND_SKILL, readHookState, writeHookState, mutateHookStateStrict, resetState, invalidateCache, shouldEmitNotice, getNoticeStats, appendRetiredSignal } from './hook-state-core';
export type {
  AttemptRecord,
  DeclaredOutputWindow,
  ConfirmedTermination,
  DeferredProgression,
  RetiredSignal,
  SignalOrigin,
  EffortFailure,
  ExpectedPin,
  GateAttempt,
  GateRun,
  HookStateData,
  PendingInlineCompletion,
  PendingSkillStop,
  SkillDispatch,
  TerminalOutputSnapshot,
  WorkIdentity
} from './hook-state-core';

export {
  PARALLEL_OVERRIDE_TTL_MS,
  setParallelOverride,
  getParallelOverride,
  clearParallelOverride
} from './hook-state-gates';

export {
  initCohortTracker,
  recordCohortPhaseCompletion,
  getCohortTracker,
  setPendingVerificationGate,
  getPendingVerificationGate,
  listPendingVerificationGates,
  recordGateRun,
  consumeGateRunSideEffects,
  resolveVerificationGate,
  DECLARED_OUTPUT_WINDOW_TTL_MS,
  buildDeclaredOutputAuthority,
  openDeclaredOutputWindow,
  closeDeclaredOutputWindow,
  abandonDeclaredOutputWindow,
  matchDeclaredOutputWindow,
  matchDeclaredBusinessOutput,
  matchCreateOnlyBusinessOutput,
  matchAmendBusinessOutput,
  claimCreateOnlyBusinessOutput,
  businessReadDecision,
  declaredOutputWindowKeysForPath,
  listDeclaredOutputWindowHandoffPaths,
  bindDispatchAgent,
  bindDispatchAgentInState,
  bindAndClaimDispatchAttempt,
  setBindClaimProbe,
  setClaimVisibleProbe,
  persistForkedSkillReceipt,
  claimDispatch,
  tryIncrementExitRefusal,
  finalizeDispatch,
  takeCompletionNotices,
  completionNoticeRecords,
  preserveAttemptRecord,
  recordDispatchFailure,
  resolveDispatchByWindowKey,
  resolveDispatchByAgent,
  resolveDispatchByToolUse,
  resolveDispatchByTaskId,
  DENIED_DISPATCH_KINDS,
  deriveAgentTranscriptPath,
  deriveSiblingAgentTranscriptPath,
  collectDeniedDispatches,
  dispatchMatchesSnapshot,
  slotDispatchMatchesSnapshot,
  reconcileDeniedDispatchesInState,
  reconcileDeniedDispatches,
  callingTranscriptPath,
  recordTranscriptPath,
  recordNeedsPositionReconcile,
  parseTranscriptLine,
  hasToolResultFor,
  denialHits,
  TRANSCRIPT_RECONCILE_COMMAND,
  stampDispatchForked,
  isNeverForked,
  handoffWritePaths,
  handoffUnitIds,
  buildSignalOrigin,
  signalOriginRetired,
  dispatchWritesRetired,
  recordTermination,
  getTerminationRecord,
  terminationForAttempt,
  terminationBlocking,
  terminationBlockForPath,
  closeSessionEndedAttempt,
  recoverForkedReceipt,
  pendingSkillStopKey,
  lifecycleKey,
  lifecycleEventPosition,
  holdPendingStop,
  drainPendingStop,
  ledgerView,
  readLedgerEntry,
  recordAgentLaunch,
  recordShellLaunch,
  recordHandback,
  recordAgentStart,
  recordAgentStop,
  evaluateAgentStop,
  evaluateAgentStopBefore,
  replayCommand,
  noStartAfterStop,
  recordSuspendedStop,
  queueShellStallNotice,
  queueSuspensionNotice,
  openPendingInlineCompletion,
  takePendingInlineCompletion,
  setEffortFailure,
  clearEffortFailure,
  effortFailureRerunMatch,
  clearMatchingEffortFailures,
  listEffortFailures,
  putDeferredProgression,
  takeDeferredProgression,
  takeDeferredProgressionsForRerun,
  SLOT_SKILL_PATTERN,
  isSlotSkillName,
  claimSlotDispatch,
  releaseSlotDispatch,
  resolveDispatchIdentity,
  recordDeclaredRoots,
  tryMarkStepCommitted
} from './hook-state-tracking';
export {
  LEDGER_DIR_NAME,
  ledgerDir,
  ledgerSessionsDir,
  ledgerSessionDir,
  ledgerAgentDir,
  ledgerHintPath,
  ledgerHintExists,
  createLedgerHint,
  ledgerFilePositions,
  ledgerPositionFileName,
  encLedgerId,
  decLedgerId,
  publishLedgerFile,
  mkdirLedgerDir,
  readLedgerMap,
  readLedgerFilesEntry,
  ledgerModeInState,
  countingProcessExists,
  listLedgerProcesses,
  setLedgerProcessLister,
  setLedgerGraceMs,
  ledgerGraceMs,
  maybeCleanupTurn,
  sweepLedgerSessions
} from './agent-ledger';
export type { AgentLifecycleEntry, AgentLifecycleEvent, AgentLifecycleHandback, BackgroundTaskSnapshot, StopCondition, StopConditionKind, SuspendedStop } from './hook-state-core';
export type {
  AgentStopInput,
  AgentStopVerdict,
  BindClaimResult,
  DenialHit,
  DenialKind,
  DeniedCollect,
  DeniedDispatchInput,
  DeniedDispatchReport,
  DispatchIdentity,
  ForkedReceiptWrite,
  GateRunWork,
  RecordedStop,
  SessionEndedCloseResult,
  SignalWriteOptions
} from './hook-state-tracking';

export {
  setCheckpointGate,
  armManualCheckpointGate,
  sameCheckpointGateEntry,
  getCheckpointGate,
  unrunCheckpointSkipTarget,
  resolveCheckpointGate,
  clearCheckpointGate,
  resumeCheckpoint,
  advancePhaseFromSnapshot,
  advancePhase,
  withProgression,
  advanceFromChecked,
  missingEntryTimeStop,
  enterBlueprintChecked,
  reconcileChecked,
  rewindChecked,
  deleteBlueprintPhaseRecords,
  collectClosingRoots,
  applyPendingCheckpointToStateContent,
  clearPendingCheckpointFromStateContent,
  formatCheckpointApprovalCommand
} from './hook-state-checkpoint';
export type {
  BlueprintEntryInput,
  BlueprintEntryResult,
  CheckedAdvanceResult,
  CheckpointResolutionResult,
  GateApprovalProof,
  PhaseAdvanceResult,
  ProgressionOutcome,
  ReconcilePhaseResult,
  RewindResult,
  StampedCheckpointGate
} from './hook-state-checkpoint';

export { readLiveHeldFiles, renderHeldPrint } from './step-commit';
export type { HeldEntryInput, LiveHeldEntry } from './step-commit';
