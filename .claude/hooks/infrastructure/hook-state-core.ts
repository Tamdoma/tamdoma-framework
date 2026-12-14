/**
 * HOOK STATE CORE
 *
 * State primitives shared by the hook-state modules: the HookStateData shape,
 * workspace-aware state file paths, locking, cached read/write, and notice
 * rate limiting. Sibling modules (hook-state-gates, hook-state-tracking,
 * hook-state-checkpoint) import from here, never from the './hook-state'
 * facade.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { specPath } from './paths';
import { emit } from './hook-logger';


// ============================================================================
// Internal Types
// ============================================================================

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

// A byte position bound to one transcript file by device and inode
// (transcript-positions leaf): readers resume at `byte` only while the file
// at `path` is still the same inode and still reaches the offset.
export interface TranscriptPosition {
  path: string;
  byte: number;
  dev: number;
  ino: number;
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
  /** state.md phase_entered_at the gate was armed under; SKIP refuses a gate armed under a different entry */
  phase_entered_at?: number | null;
  /** skill that owns this checkpoint's approval; absent on gates armed before the field existed */
  approval_skill?: string;
  /** verbatim operator prompt stamped onto the gate while it awaits; copied onto the outcome when the gate resolves */
  prompt_stamp?: { key: string; at: number; text: string };
}

export interface CheckpointOutcome {
  quote_id?: string;
  blueprint: string;
  phase: string;
  phaseIndex: number;
  outcome: 'approved' | 'skipped';
  /** caller that resolved the gate: 'approve-checkpoint', 'user-command', or the owning skill */
  origin: string;
  resolvedAt: number;
  prompt_stamp?: { key: string; at: number; text: string };
  recorded_intent?: { recorded_at: string };
}

export interface ParallelOverrideState {
  type: string;
  createdAt: number;
}

export interface PendingVerificationGateState {
  skill: string;
  gateId: string;
  script: string;
  phase: string;
  output: string;     // stderr/stdout from failed script
  set_at: number;
  origin?: SignalOrigin;
}

// Attribution for a HALT/verification/effort/deferred signal. dispatch_id is
// the dispatch window key, which is the normalized handoff path for handoff
// dispatches; unit_id is the handoff's single unit id, or '' when the
// handoff holds zero or many units.
export interface SignalOrigin {
  dispatch_id: string;
  unit_id: string;
}

export interface RetiredSignal {
  kind: 'halt' | 'verification' | 'effort' | 'deferred';
  skill: string;
  reason: string;
  origin: SignalOrigin | null;
  retired_at: string;
  // Retirement detail for verification signals: the gate and the finding
  // ids the same-work rerun retired.
  gate_id?: string;
  finding_ids?: string[];
}

export function appendRetiredSignal(state: HookStateData, signal: RetiredSignal): void {
  state.retired_signals = state.retired_signals || [];
  state.retired_signals.push(signal);
}

export interface FindingGate {
  origin?: SignalOrigin | null;
  skill: string;
  gateId: string;
  finding_id: string;
  script: string;
  phase: string;
  output: string;
  set_at: number;
  // Unit scope of the run that produced the finding: null/absent means the
  // finding could not be attributed to a unit set (stays live under a
  // unit-scoped rerun). Sorted unit ids otherwise.
  unit_ids?: string[] | null;
}

export const DEFAULT_FINDING_ID = 'default';

export const BUSINESS_RECORD_LANE_SKILL = 'admin-add-business-records';
export const BUSINESS_RECORD_AMEND_SKILL = 'admin-amend-business-records';

export function verificationGateKey(gateId: string, findingId: string): string {
  return `${gateId}::${findingId}`;
}

// The selector triple identifying one dispatch attempt: a live record's
// session, window and admission time, or a retained triple for recordless
// completions. Gate runs stamp it so a completion consumes only its own
// attempt's evidence.
export interface GateAttempt {
  session: string;
  window_key: string;
  opened_at: number;
}

export interface GateInput {
  path: string;
  excludes: string[];
  revision: string | null;
}

export interface GateRun {
  skill: string;
  gateId: string;
  phase: string;
  at: number;
  artifacts: Record<string, string>;
  inputs?: GateInput[];
  build?: TriageBuildBinding;
  // state.md phase_entered_at the run executed under; absent on records
  // written before residue-verdicts.
  entered_at?: number | null;
  // Sorted unit ids the run covered; null/absent means a phase-scoped run.
  unit_ids?: string[] | null;
  // Attempt identity stamped at execution; absent on records written
  // before gate-runs-outside-hooks.
  session?: string;
  window_key?: string;
  opened_at?: number;
  // The executor's verdict for this run; absent on records written before
  // gate-runs-outside-hooks.
  outcome?: { kind: 'passed' } | { kind: 'failed'; output: string };
}

export function gateRunKey(
  skill: string,
  gateId: string,
  phase: string,
  unitIds?: string[] | null,
  attempt?: GateAttempt
): string {
  const scope = unitIds !== undefined && unitIds !== null && unitIds.length > 0
    ? `::${[...unitIds].sort().join(',')}`
    : '';
  const bound = attempt !== undefined ? `::${attempt.session}:${attempt.opened_at}` : '';
  return `${skill.toLowerCase()}::${gateId}::${phase}${scope}${bound}`;
}

export type HardBreakBoundary = 'contract-input' | 'context-delivery' | 'execution' | 'effort';

export interface HardBreakFact {
  boundary: HardBreakBoundary;
  category: string;
  detail: string;
  phase: string;
  dispatch: string | null;
  recorded_at: number;
}

export type TriageProblemKind = 'leftover' | 'checker' | 'unknown' | 'hard-break';
export type TriageRecommendation = 'fix' | 'harmless';
export type TriageAnswer = 'good enough' | 'fix';

export interface TriageBuildBinding {
  project_path: string;
  root: string;
  tree_sha: string;
  build_id: string;
  built_at: string;
}

export interface TriageEvaluatorScope {
  manifest_path: string;
  request_id: string;
  unit_ids: string[];
  unit_revisions?: Record<string, { attempt_id: string; input_revision: string }>;
}

export interface TriageBindings {
  artifacts: Record<string, string>;
  dispatch?: GateAttempt;
  manifest?: { path: string; sha: string };
  attempt?: { path: string | null; id: string; inputs_sha: string };
  evaluator?: TriageEvaluatorScope;
  build?: TriageBuildBinding;
}

export interface TriageProblem {
  problem_id: string;
  kind: TriageProblemKind;
  location: string;
  obligation: string;
  phase: string;
  skill?: string;
  dispatch?: string | null;
  bindings?: TriageBindings;
  gate_attempt?: GateAttempt;
  effect: string;
  recommendation: TriageRecommendation;
  evidence: string;
  uncertainty: string;
  evidence_revision: string;
  scope: { obligations: string[]; artifact_revision: string };
  acceptable: boolean;
  answer?: TriageAnswer;
  answered_by?: string;
  date?: string;
  // Stamped when a later finished run of the same gate for the same work
  // retired the finding: the problem stays readable as history but blocks
  // nothing and leaves the active report.
  retired_at?: number;
}

export interface ResidueAcceptance {
  bindings_sha?: string;
  problem_id: string;
  operator_words: string;
  recommendation: TriageRecommendation;
  evidence_revision: string;
  operator: string;
  date: string;
  phase: string;
  entered_at: number | null;
}

export function hardBreakKey(boundary: HardBreakBoundary, phase: string, dispatch: string | null, detail: string): string {
  return crypto.createHash('sha256').update([boundary, phase, dispatch ?? '', detail].join('|')).digest('hex').slice(0, 16);
}

export function triageProblemId(kind: TriageProblemKind, location: string, obligation: string, evidenceRevision: string): string {
  return crypto.createHash('sha256').update([kind, location, obligation, evidenceRevision].join('|')).digest('hex').slice(0, 16);
}

/** Reproduce a checker finding's problem id without reading triage state. */
export function checkerProblemId(gateId: string, findingId: string, phase: string): string {
  return triageProblemId('checker', `checker:${gateId}:${findingId}`, phase, findingId);
}

export function applyTriageProblems(state: HookStateData, problems: TriageProblem[]): void {
  state.triage_problems = state.triage_problems || {};
  for (const problem of problems) {
    const existing: TriageProblem | undefined = state.triage_problems[problem.problem_id];
    state.triage_problems[problem.problem_id] = existing === undefined
      ? problem
      : { ...problem, answer: existing.answer, answered_by: existing.answered_by, date: existing.date };
  }
}

/** Reproduce an effort failure's problem id without reading triage state. */
export function effortProblemId(dispatchId: string, failure: { skill: string; phase: string; record_id: string }): string {
  const key = hardBreakKey('effort', failure.phase, dispatchId, `${failure.skill} ${failure.phase}`);
  return triageProblemId('hard-break', `hard-break:effort:${failure.phase}`, 'effort-veto', key);
}

export function hardBreakProblem(
  boundary: HardBreakBoundary,
  fact: { category: string; detail: string; phase: string; dispatch: string | null },
  factKey: string
): TriageProblem {
  const location = `hard-break:${boundary}:${fact.phase}`;
  return {
    problem_id: triageProblemId('hard-break', location, fact.category, factKey),
    kind: 'hard-break',
    location,
    dispatch: fact.dispatch,
    obligation: fact.category,
    phase: fact.phase,
    effect: `${fact.category} blocks the step; it must be resolved and is never acceptable`,
    recommendation: 'fix',
    evidence: fact.detail,
    uncertainty: 'none: hard break',
    evidence_revision: factKey,
    scope: { obligations: [fact.category], artifact_revision: factKey },
    acceptable: false
  };
}

/** Idempotent fact write for use inside an existing state mutation. */
export function writeHardBreakFact(
  state: HookStateData,
  boundary: HardBreakBoundary,
  fact: { category: string; detail: string; phase: string; dispatch: string | null }
): string {
  state.hard_breaks = state.hard_breaks || {};
  const key = hardBreakKey(boundary, fact.phase, fact.dispatch, fact.detail);
  if (!state.hard_breaks[key]) {
    state.hard_breaks[key] = { boundary, ...fact, recorded_at: Date.now() };
  }
  return key;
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
  business_paths?: string[];
  create_only_business_paths?: string[];
  amend_business_paths?: string[];
  claimed_business_paths?: string[];
  read_business_paths?: string[];
  opened_at: number;
  expires_at: number;
}

export interface ExpectedPin {
  model: string;
  effort: string;
}

export interface PendingInlineCompletion {
  session_id: string;
  skill: string;
  start_tool_use_id: string;
  transcript_path: string;
  // The dispatch record's admission stamp, copied at deferral (never the
  // record's advancing scan watermark): the interval locate resumes there.
  // Explicitly null for record-less dispatches.
  start_position?: TranscriptPosition | null;
  expected: ExpectedPin;
  ctx: { skillName: string; argsPath: string; toolOutput?: string; opened_at?: number };
  // Gate-attempt identity retained at deferral: the record's own attempt,
  // or a fabricated selector ({session, window_key: handoff path,
  // opened_at: defer time}) for recordless deferrals.
  gate_attempt?: GateAttempt;
}

export interface EffortFailure {
  skill: string;
  phase: string;
  handoff_path: string | null;
  status: 'mismatch' | 'unverified';
  record_id: string;
  origin?: SignalOrigin;
}

export interface DeferredProgression {
  skillName: string;
  logPath: string;
  handoff_path: string | null;
  origin?: SignalOrigin;
  // Session of the completing dispatch that wrote the entry; legacy
  // entries lack it and fall back to the dispatchId first-colon prefix.
  session_id?: string;
  // Entries written before the checked-progression leaf lack opened_at; no
  // admission time is invented for them. Such an entry can never pass the
  // checked completion and must drain (be deleted) before the phase closes.
  opened_at: number;
  // The stop's last_assistant_message the deferral carried: the re-read
  // judges a plain-text tail against it when the transcript ends without
  // the handback result pair. Entries written before mismatch deferrals
  // existed lack it and rebuild without it.
  last_assistant_message?: string | null;
}

// Non-clean worktree state for one path under the declared roots at
// dispatch admission. sha256 is null when the file had no bytes to hash
// (deleted at baseline, or unreadable).
export interface StepBaselineEntry {
  status: 'dirty-tracked' | 'untracked' | 'deleted';
  sha256: string | null;
}

// Dispatch-admission snapshot of the step's declared output roots. Only
// non-clean paths are recorded; a path absent from entries was clean tracked
// or did not exist at capture. error records a capture failure (git or file
// read); the dispatch is still admitted and its files hold at commit time.
export interface StepBaseline {
  roots: string[];
  captured_at: number;
  entries: Record<string, StepBaselineEntry>;
  error?: string;
}

// One frozen commit candidate: commit what was proven at completion, hold
// what was not. sha256 null means the file was absent at freeze (deletion
// candidate or a hold whose bytes could not be read).
export interface FrozenStepFile {
  path: string;
  sha256: string | null;
  state: 'commit' | 'hold';
  reason?: string;
}

// Work identity fixed at admission: a retry transfers predecessor pages only
// when the seven ownership fields (skill, handoff_path, blueprint, bindings,
// phase, phase_entered_at, units) are all equal, so a reused handoff path
// under another skill, phase entry or workspace walk claims nothing. units is
// the sorted unit-id set of the handoff's work.items at admission. The
// optional fields after it are handoff facts stored for close-time record
// resolution (mode is the new-shape marker); they sit outside equality so a
// pre-change attempt record still matches a post-change retry.
export interface WorkIdentity {
  skill: string;
  handoff_path: string;
  blueprint: string | null;
  bindings: Record<string, string>;
  phase: string | null;
  phase_entered_at: number | null;
  units: string[];
  handoff_id?: string;
  worker_skill?: string;
  mode?: 'blueprint' | 'direct';
  route?: string;
  manifest_path?: string;
  unit_dispatch?: boolean;
  step_outputs?: string[];
  scratch_dir?: string;
}

// Output bytes under the declared roots at the terminal stop that ended the
// completion blocked: per git-reported path, its sha256 (null when absent or
// unreadable). error means no usable snapshot; the attempt is never an
// eligible claimant for a retry.
export interface TerminalOutputSnapshot {
  at: number;
  entries: Record<string, string | null>;
  error?: string;
}

export interface SkillDispatch {
  session_id: string;
  tool_use_id?: string;
  skill: string;
  handoff_path: string;
  log_path: string;
  window_key: string;
  agent_id?: string;
  task_id?: string;
  // The caller of the Skill call, kept apart from agent_id (the worker the
  // receipt binds): a nested denial corroborates through these.
  caller_agent_id?: string;
  caller_transcript_path?: string;
  // Stamped by posttool from the Skill response receipt: true when the
  // harness forked a worker, false when the response carried no receipt.
  // Absent on records written before the stamp or when no response ran.
  forked?: boolean;
  // Receipt identity kept when the bind was refused or lost: real harness
  // ids a later stop promotes to agent_id/task_id. Never invented.
  unbound_agent_id?: string;
  unbound_task_id?: string;
  expected_pin?: ExpectedPin;
  // Transcript positions (transcript-positions leaf): the resolved transcript
  // whose tool_result decides this call, the admission-time stamp, the byte
  // the denial reconcile resumes from, and the byte of the deny that retired
  // it. transcript_unavailable marks a record whose transcript was never
  // resolvable; it keeps the pre-position verdicts forever.
  transcript_path?: string | null;
  admission_position?: TranscriptPosition;
  scan_position?: TranscriptPosition;
  denied_position?: TranscriptPosition;
  denial_kind?: string;
  transcript_unavailable?: boolean;
  // Step-commit ownership: baseline captured at admission, intersection
  // roots stamped against every other uncompleted dispatch, and the
  // completion-frozen candidate list. All absent on records that bypassed
  // admission; such records hold at commit time.
  baseline?: StepBaseline;
  overlap_roots?: string[];
  frozen?: FrozenStepFile[];
  frozen_error?: string;
  // Admission-fixed identity and the terminal output snapshot a blocked
  // completion leaves for a later retry's ownership transfer.
  work_identity?: WorkIdentity;
  terminal_snapshot?: TerminalOutputSnapshot;
  // Unit ids whose log-facts result was 'done' in the verified completion;
  // the coverage a retry transfer checks per predecessor page.
  verified_units?: string[];
  opened_at: number;
  claimed_at?: number;
  completed_at?: number;
  // Exit refusals counted against this record across the stop and handback
  // exits (cap two); absent until the first refusal. Never copied into a
  // retry record, so a retry starts at zero.
  exit_refusals?: number;
  // Stamped at finalize: 'passed' only when the completion reached a
  // non-blocked verification disposition; a later recheck refuses on it.
  completion_outcome?: 'passed' | 'blocked';
  failure_evidence?: string;
  notice_pending?: boolean;
  notice_line?: string;
  notice_emitted?: boolean;
  // Dedup key of the queued suspension notice; unchanged conditions requeue nothing.
  suspension_notice_key?: string;
  // Latest suspended SubagentStop judged against the terminal rule: the
  // stop's own fields plus every failed condition. Kept after completion as
  // the last suspension the record saw; replay readers own its meaning.
  suspended_stop?: SuspendedStop;
}

export type StopConditionKind = 'missing-handback' | 'shell-running' | 'child-not-terminal' | 'offer-unknown';

export interface StopCondition {
  kind: StopConditionKind;
  id?: string;
  detail: string;
}

// Transcript proof that one launched child the ledger cannot prove
// terminal (pruned, or retained without a terminal stop) reached its
// terminal entry before the worker stop it was judged against: the child's
// own file, its bytes' digest, the accepted terminal entry's stamp and
// which terminal shape was accepted — the correlated successful handback
// result, a final end_turn reply, or a harness-ended reply recorded as
// `failed-terminal` so residue reports show a failed child, not a success.
// `handback_timestamp` keeps its key and means the accepted terminal
// entry's stamp, whichever shape was taken. Written onto the replay's
// effort-evidence record; never onto the ledger.
export interface RecoveredChildProof {
  agent_id: string;
  transcript_path: string;
  transcript_sha256: string;
  handback_timestamp: string;
  terminal: 'handback' | 'final-reply' | 'failed-terminal';
}

export interface BackgroundTaskSnapshot {
  id?: string;
  type?: string;
  status?: string;
  description?: string;
}

export interface SuspendedStop {
  at: number;
  agent_transcript_path?: string;
  last_assistant_message?: string;
  background_tasks?: BackgroundTaskSnapshot[];
  permission_mode?: string;
  conditions: StopCondition[];
}

export type CompletionNoticeState = Pick<SkillDispatch,
  'session_id' | 'window_key' | 'log_path' | 'opened_at' | 'completed_at' |
  'notice_pending' | 'notice_line' | 'notice_emitted'>;

export interface PendingSkillStop {
  session_id: string;
  agent_id: string;
  received_at: number;
  last_assistant_message?: string;
  agent_transcript_path?: string;
  // The terminal-rule verdict computed when the stop arrived, judged again
  // by the drain when the receipt binds its agent.
  rule_outcome?: 'terminal' | 'suspended';
  stop_event_index?: number;
  conditions?: StopCondition[];
  // The ledger handback read under the held stop's own judgment lock: the
  // drain's shell-notice gate reads this frozen fact, never a later write.
  handed_back?: boolean;
  permission_mode?: string;
  background_tasks?: BackgroundTaskSnapshot[];
}

// Lifecycle ledger: one entry per session+agent, fed by launch receipts,
// handback receipts, SubagentStart and SubagentStop in their write order.
// The terminal-stop rule reads this ledger; a child's latest stop event
// carries the outcome the parent's rule consumes.
export interface AgentLifecycleEvent {
  kind: 'start' | 'stop';
  at: number;
  outcome?: 'terminal' | 'suspended';
  // The handback-offer resolution at judgment time: the replay and the
  // held-stop drain consume this frozen snapshot, never a re-read of a
  // transcript that may have grown since the stop.
  offer?: { state: 'offered' | 'not-offered' | 'unknown'; detail: string | null };
  // The worker's last assistant message the judged stop carried; replay
  // feeds a not-offered worker's terminal evidence from it.
  message?: string;
  // A stop's frozen child cut: for each child its agent had launched, the
  // ledger position of that child's last event the judgment counted (-1
  // when it counted none). Re-judging the stop counts exactly those child
  // events, so ledger order decides and coinciding timestamps never do.
  child_positions?: Record<string, number>;
}

export interface AgentLifecycleHandback {
  tool_use_id: string;
  message: string;
  at: number;
}

export interface AgentLifecycleEntry {
  session_id: string;
  agent_id: string;
  launched_agents: string[];
  launched_shells: string[];
  // First successful SubagentHandback only; a later refused or successful
  // handback never replaces it.
  handback?: AgentLifecycleHandback;
  events: AgentLifecycleEvent[];
  event_positions?: number[];
  updated_at: number;
}

export interface ConfirmedTermination {
  dispatch_id: string;
  task_id: string;
  stopped_at: string;
  confirmed: true;
  // The dispatch attempt this termination was confirmed against: a later
  // retry on the same window key must never inherit it. Absent on records
  // written before attempt-binding; readers fall back to the stopped_at
  // horizon for those.
  attempt?: { session_id: string; opened_at: number; tool_use_id?: string };
}

// Durable copy of a dispatch attempt, written before the hot registry
// (skill_dispatches) deletes the record. Append-only: entries are keyed
// `window_key:opened_at` and never updated or deleted in place.
export interface AttemptRecord {
  dispatch_id: string;
  handoff_path: string;
  units: string[];
  opened_at: number;
  completed_at?: number;
  failure_evidence?: string;
  // The host denied the call before the tool ran: evidence only, never
  // completed work.
  not_started?: 'denied';
  denial_kind?: string;
  termination: ConfirmedTermination | null;
  preserved_at: number;
  // Ownership evidence copied off the dispatch record before replacement or
  // expiry: absent on attempts preserved before retry-ownership.
  baseline?: StepBaseline;
  terminal_snapshot?: TerminalOutputSnapshot;
  work_identity?: WorkIdentity;
  completion_outcome?: 'passed' | 'blocked';
  // Copied from the record so hard-break replacement can attribute the
  // attempt when the handoff file it names is gone; absent on entries
  // preserved before residue-verdicts.
  skill?: string;
  log_path?: string;
}

export interface SlotDispatch {
  session_id: string;
  slot: string;
  handoff_path: string;
  tool_use_id?: string;
  claimed_at: number;
  // The transcript this claim's collision check reads (the calling lane's at
  // claim time, explicitly null when the admission carried none) and the
  // byte the check resumes from, stamped at claim.
  transcript_path?: string | null;
  scan_position?: TranscriptPosition;
}

// One open hold on the strict-owned held_files map: kind 'file' is a
// held path, kind 'root' an unproven or unenumerable declared root; missing_at
// is the reader's shown-once flag (first read marks, second prunes).
export interface HeldFileEntry {
  kind: 'file' | 'root';
  reason: string;
  step: string;
  skill: string;
  commit_key: string;
  held_at: number;
  missing_at?: number;
}

export interface HookStateData {
  notices?: Record<string, NoticeEntry>;
  checkpoint_gate?: CheckpointGateState;
  checkpoint_outcomes?: Record<string, CheckpointOutcome>;
  parallel_override?: ParallelOverrideState;
  cohort_tracker?: CohortTracker;
  active_declared_output_windows?: Record<string, DeclaredOutputWindow>;
  skill_dispatches?: Record<string, SkillDispatch>;
  retired_completion_notices?: Record<string, CompletionNoticeState>;
  attempt_records?: Record<string, AttemptRecord>;
  slot_dispatches?: Record<string, SlotDispatch>;
  pending_skill_stops?: Record<string, PendingSkillStop>;
  agent_lifecycle?: Record<string, AgentLifecycleEntry>;
  // Set by the first ledger write past the hook-timeout grace with no
  // pre-stamp checkout process alive (agent-ledger.ts); a state write that
  // finds it deletes agent_lifecycle instead of preserving it.
  agent_ledger_converted?: true;
  // The first-touch stamp the conversion gate compares against: this boot
  // and the host uptime in ms at stamp time, the same clock /proc process
  // start times read.
  agent_ledger_transition?: { boot_id: string; cutoff_ms: number };
  termination_records?: Record<string, ConfirmedTermination>;
  retired_signals?: RetiredSignal[];
  pending_inline_completions?: Record<string, PendingInlineCompletion>;
  effort_failures?: Record<string, EffortFailure>;
  deferred_progressions?: Record<string, DeferredProgression>;
  step_commits?: string[];
  held_files?: Record<string, HeldFileEntry>;
  pending_verification_gate?: PendingVerificationGateState;
  pending_verification_gates?: Record<string, FindingGate>;
  gate_runs?: Record<string, GateRun>;
  triage_problems?: Record<string, TriageProblem>;
  residue_acceptances?: Record<string, ResidueAcceptance>;
  hard_breaks?: Record<string, HardBreakFact>;
  last_fulfilled_skill?: string;
  last_fulfilled_at?: number;
  [key: string]: unknown;
}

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
const LOCK_STALE_THRESHOLD_MS = 10000;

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
  if (state.pending_verification_gate) {
    const legacy = state.pending_verification_gate;
    if (!state.pending_verification_gates) {
      state.pending_verification_gates = {
        [verificationGateKey(legacy.gateId, DEFAULT_FINDING_ID)]: { ...legacy, finding_id: DEFAULT_FINDING_ID }
      };
    }
    delete state.pending_verification_gate;
  }
  delete state.last_routing_decision;
  delete state.routing_decision_events;
  delete state.pending_log_reads;
  delete state.pending_log_read;
  delete state.read_acknowledgments;
  return state;
}

/**
 * Acquire exclusive lock for state file operations
 * Uses O_EXCL flag to atomically create lock file
 */
function acquireLock(): boolean {
  const start = Date.now();
  const lockPath = getLockPath();
  const waitBuf = new Int32Array(new SharedArrayBuffer(4));
  while (Date.now() - start < LOCK_TIMEOUT) {
    try {
      // O_EXCL flag fails if file exists - atomic check-and-create
      fs.writeFileSync(lockPath, process.pid.toString(), { flag: 'wx' });
      return true;
    } catch (e: any) {
      if (e.code !== 'EEXIST') {
        // Unexpected error - log and retry (use stdout to avoid "hook error" label)
        console.error(`[hook-state] Lock error: ${e.message}`);
      }
      // Check if lock is stale (process died without releasing)
      try {
        const stat = fs.statSync(lockPath);
        if (Date.now() - stat.mtimeMs > LOCK_STALE_THRESHOLD_MS) {
          // Lock is stale, remove it and retry
          console.error('[hook-state] Removing stale lock file');
          fs.unlinkSync(lockPath);
          continue;
        }
      } catch (statErr) {
        // Lock file disappeared, retry
        continue;
      }
      // Yield CPU while waiting for lock using Atomics.wait on a SharedArrayBuffer.
      // This blocks the thread for LOCK_RETRY_INTERVAL ms without spinning the CPU.
      Atomics.wait(waitBuf, 0, 0, LOCK_RETRY_INTERVAL);
    }
  }
  // Name the state file's size and its three largest keys so the ledger's
  // growth is visible the moment a write stalls on the lock.
  let breakdown = 'none';
  try {
    const size = fs.statSync(getStatePath()).size;
    const keys = Object.entries(JSON.parse(fs.readFileSync(getStatePath(), 'utf8')) as Record<string, unknown>)
      .map(([key, value]) => ({ key, bytes: Buffer.byteLength(JSON.stringify(value)) }))
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 3)
      .map((entry) => `${entry.key} ${entry.bytes}b`)
      .join(', ');
    breakdown = `state file ${size} bytes; largest keys: ${keys || 'none'}`;
  } catch {
    // Missing or unparseable file: 'none' stands for the breakdown.
  }
  console.error(`[hook-state] Failed to acquire lock within timeout; ${breakdown}`);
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
      console.error(`[hook-state] Lock owned by PID ${lockContent.trim()}, not releasing (we are PID ${process.pid})`);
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
      console.error(`[hook-state] Backup recovery failed: ${error instanceof Error ? error.message : String(error)}`);
      console.error('[hook-state] State corrupted and unrecoverable, resetting to empty');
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

/** Read the primary or backup without attempting to restore it on disk. */
export function readHookStateFromDisk(): HookStateDiskRead {
  const statePath = getStatePath();
  if (!fs.existsSync(statePath)) {
    return { state: {}, recoveredFromBackup: false };
  }

  try {
    return { state: parseStateFile(statePath), recoveredFromBackup: false };
  } catch (error) {
    console.error(`[hook-state] Warning: Could not read state file: ${(error as Error).message}`);
  }

  const backupPath = getBackupPath();
  if (fs.existsSync(backupPath)) {
    console.error('[hook-state] Attempting recovery from backup...');
    try {
      const state = parseStateFile(backupPath);
      console.error('[hook-state] Read hook state from backup');
      return { state, recoveredFromBackup: true };
    } catch (error) {
      console.error(`[hook-state] Backup recovery failed: ${(error as Error).message}`);
    }
  }

  console.error('[hook-state] State corrupted and unrecoverable, resetting to empty');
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
  delete state.pending_log_reads;
  delete state.pending_log_read;
  delete state.read_acknowledgments;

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
  if (currentState.skill_dispatches !== undefined) {
    mergedState.skill_dispatches = currentState.skill_dispatches;
  } else {
    delete mergedState.skill_dispatches;
  }
  if (currentState.retired_completion_notices !== undefined) {
    mergedState.retired_completion_notices = currentState.retired_completion_notices;
  } else {
    delete mergedState.retired_completion_notices;
  }
  if (currentState.slot_dispatches !== undefined) {
    mergedState.slot_dispatches = currentState.slot_dispatches;
  } else {
    delete mergedState.slot_dispatches;
  }
  if (currentState.pending_skill_stops !== undefined) {
    mergedState.pending_skill_stops = currentState.pending_skill_stops;
  } else {
    delete mergedState.pending_skill_stops;
  }
  if (currentState.agent_lifecycle !== undefined) {
    mergedState.agent_lifecycle = currentState.agent_lifecycle;
  } else {
    delete mergedState.agent_lifecycle;
  }
  if (currentState.agent_ledger_converted !== undefined) {
    mergedState.agent_ledger_converted = currentState.agent_ledger_converted;
  } else {
    delete mergedState.agent_ledger_converted;
  }
  if (currentState.agent_ledger_transition !== undefined) {
    mergedState.agent_ledger_transition = currentState.agent_ledger_transition;
  } else {
    delete mergedState.agent_ledger_transition;
  }
  // A converted spec root's ledger lives in fact files: a state write
  // that finds the flag deletes the key instead of keeping a stale copy,
  // and a snapshot write from before the conversion can never resurrect
  // the key or erase the flag and stamp.
  if (mergedState.agent_ledger_converted === true) {
    delete mergedState.agent_lifecycle;
  }
  if (currentState.pending_inline_completions !== undefined) {
    mergedState.pending_inline_completions = currentState.pending_inline_completions;
  } else {
    delete mergedState.pending_inline_completions;
  }
  if (currentState.effort_failures !== undefined) {
    mergedState.effort_failures = currentState.effort_failures;
  } else {
    delete mergedState.effort_failures;
  }
  if (currentState.deferred_progressions !== undefined) {
    mergedState.deferred_progressions = currentState.deferred_progressions;
  } else {
    delete mergedState.deferred_progressions;
  }
  if (currentState.step_commits !== undefined) {
    mergedState.step_commits = currentState.step_commits;
  } else {
    delete mergedState.step_commits;
  }
  if (currentState.held_files !== undefined) {
    mergedState.held_files = currentState.held_files;
  } else {
    delete mergedState.held_files;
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
 *
 * `hold` wraps fn and the persist inside the state lock so a caller can
 * extend the atomic section to a second resource — the ledger append
 * lock — while it waits on nothing else. The state lock is acquired
 * first, so a caller blocked in acquireLock holds no other lock and a
 * ledger append is never queued behind a waiting claimant (#865 F1/F7).
 */
export function mutateHookStateStrict<Result>(
  fn: (state: HookStateData) => Result,
  hold: <T>(inner: () => T) => T = (inner) => inner()
): Result {
  const stateDirectory = path.dirname(getStatePath());
  if (!fs.existsSync(stateDirectory)) {
    fs.mkdirSync(stateDirectory, { recursive: true });
  }
  if (!acquireLock()) {
    throw new Error('[hook-state] Strict mutation lock acquisition failed - state not persisted');
  }

  try {
    const state = readHookStateFromDisk().state;
    return hold(() => {
      const result = fn(state);
      persistHookStateUnlocked(state);
      return result;
    });
  } finally {
    releaseLock();
  }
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
    // The file ledger beside the state file goes with it (literal name:
    // agent-ledger.ts imports paths, not this module, so no cycle).
    fs.rmSync(path.join(path.dirname(getStatePath()), 'agent-ledger'), { recursive: true, force: true });
  } catch (e: any) {
    console.error(`[hook-state] Warning: Could not reset state: ${e.message}`);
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
  return mutateHookStateStrict((state) => {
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
      return true;
    }

    // Rate limited - don't emit
    return false;
  });
}

/**
 * Get notice emission stats for a code
 */
export function getNoticeStats(code: string): NoticeEntry {
  const state = readHookState();
  return state.notices?.[code] || { last: 0, count: 0 };
}
