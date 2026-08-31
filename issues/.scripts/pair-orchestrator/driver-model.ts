#!/usr/bin/env bun

import type { OrchestratorContextPolicy } from '../lifecycle';
import {
  RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS,
  RUN_STATUS_TOKENS
} from '../lifecycle';
import type { LockOwner } from './session-lock-contract';

export type Slot = 'a' | 'b';

export type RuntimeKind = 'claude' | 'pi';

export type JsonPrimitive = string | number | boolean | null;

export type JsonValue = JsonPrimitive | JsonValue[] | JsonObject;

export type JsonObject = { [key: string]: JsonValue };

export const DRIVER_RUN_STATUS_TOKENS = RUN_STATUS_TOKENS;

export const BLOCK_ROUTE_TARGETS = ['planning', 'implementation'] as const;

export const BLOCK_SOURCE_STEPS = ['implementation.execute', 'repair.execute', 'check.review'] as const;

export const BLOCK_RESOLUTION_ACTIONS = [
  'resume-source',
  'implementation-plan-amended',
  'implementation-plan-amended-mechanical',
  'planning-plan-amended',
  'house-rule-debt',
  'environmental-preflight-cleared',
  'prior-packet-fence-exempted'
] as const;

export const BLOCK_RESUME_STEPS = [
  'implementation.execute',
  'repair.execute',
  'check.review',
  'implementation.synthesize',
  'fidelity.audit'
] as const;

export const RECOVERY_TEMPLATE_PLACEHOLDER = 'block_id' as const;

export const OPERATOR_DECISION_NECESSITY_STANDARD =
  'legal only when no validated automatic recovery action can settle the block and the surviving choice changes operator intent, scope, acceptance criteria, security/risk posture, or an operator-owned gate';

// W4: the two routes with no automatic recovery are decided by `orchestrator.house_rules` at
// `open-block` time. An unlisted kind parks, which is why `operator-decision` no longer asks
// mid-flight: with no rule covering it, the target benches and the board shows it parked.
export const HOUSE_RULE_ROUTE_STANDARD =
  'no automatic recovery; decided by orchestrator.house_rules at open-block time — record-debt-and-proceed closes the block in the same write, and an unlisted kind parks the target';

export const MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS = Math.floor(
  (BLOCK_NOTIFICATION_MAX_CODEPOINTS - Array.from('target=; block_id=; diagnostic=').length) / 3
);

export type DriverRunStatusToken = (typeof DRIVER_RUN_STATUS_TOKENS)[number];

// Every protocol the lifecycle may hand the driver. The driver reads a validated `status-read`, so
// what it needs from the version is one thing only: whether the records carry a blocked ledger. The
// lifecycle CLI is the currency gatekeeper — any completion-records version it prints as present is
// accepted here, so a protocol bump never strands this consumer behind a pinned list. The v2-never /
// v3-always ledger invariants are enforced at parse rather than in the type.
export type DriverRunStatusProtocol = `completion-records/v${number}`;

export type DriverBlockedRunStatusProtocol = DriverRunStatusProtocol;

export type DriverUnblockedRunStatusProtocol = DriverRunStatusProtocol;

export type BlockRouteTarget = (typeof BLOCK_ROUTE_TARGETS)[number];

export type BlockSourceStep = (typeof BLOCK_SOURCE_STEPS)[number];

export type BlockResolutionAction = (typeof BLOCK_RESOLUTION_ACTIONS)[number];

export type BlockResumeStep = (typeof BLOCK_RESUME_STEPS)[number];

export const IMPLEMENTATION_SYNTHESIS_AUTHORIZATION = 'Authorize faithful implementation synthesis for execution.';

export const PLANNING_SYNTHESIS_AUTHORIZATION = 'approved, move the issue';

export const RETIRED_MERGE_RELEASE_AUTHORIZATION = 'Authorize reviewed issue release into the merge workflow.';

export const PARK_RELEASE_FORM = 'release park and continue';

export const DEFAULT_C_FIX_LOOP_CAP = 3;

// Stage 1 of the staged context rollout: reset at every durable lifecycle boundary, ceiling
// unchanged. `per-step` becomes the default only on an operator flip backed by ledger evidence.
export const DEFAULT_CONTEXT_POLICY: OrchestratorContextPolicy = 'per-phase';

export const SNAPSHOT_TIMEOUT_MS = 10_000;

export const LIFECYCLE_TIMEOUT_MS = 15_000;

export const RETRY_BACKOFF_MS = 1_000;

// The settle windows themselves live in `settle-policy.ts`, one named class per question the driver
// is actually asking. The debounce is not one of them: it is the re-sample interval every class
// shares, not a ceiling on any wait.
export const SETTLE_DEBOUNCE_MS = 10_000;

// A wake host holds the per-workspace session lock at most this long once its only remaining work
// is waiting for in-flight reconciliations to settle. Delivered/WIP state is durable before any
// settle wait, so the next event wake resumes the pending owner; holding the lock through an
// open-ended settle starves every other wake (no adoption, no dispatch) for the whole pass.
export const WAKE_SETTLE_BUDGET_MS = 300_000;

export const CLEAR_ACKNOWLEDGEMENT_TIMEOUT_MS = 30_000;

export const BENCH_RETRY_COOLDOWN_MS = 120_000;

// How many times a transport-class bench re-probes, one probe per cooldown, before it terminalizes.
// Bounded rather than endless, and evaluated only where the reconciler already runs: no timer.
export const TRANSPORT_REPROBE_LIMIT = 5;

// Identical re-dispatches of one step at one unmet postcondition surface. The step's original
// dispatch plus this many re-sends is the whole budget; past it the driver opens a named block
// instead of paying another model turn for a prompt that has already failed to move the surface.
export const NO_PROGRESS_DISPATCH_CAP = 2;

// The stale-suppression counter is process-local, so a driver restart resets it. Keep its cap
// separate from the no-progress dispatch cap.
export const STALE_SUPPRESSION_CAP = 3;

export const WATCH_RELOAD_EXIT_CODE = 75;

export const WATCH_RELOAD_DIAGNOSTICS_UNAVAILABLE_EXIT_CODE = 76;

export const WATCH_WORKER_VERB = '__watch-worker';

export const MERGE_RELEASE_SCRIPT_PATH = 'issues/.scripts/merge-drain.ts';

export const MERGE_RELEASE_COMMAND = `bun ${MERGE_RELEASE_SCRIPT_PATH} release`;

export const OPERATOR_RELEASE_NOTICE_TITLE = 'Operator release ready';

export const FAILURE_COALESCE_WINDOW_MS = 30_000;

export const DIAGNOSTICS_RUN_FILE_LIMIT = 10;

export const DIAGNOSTICS_RUN_FILE_PATTERN = /^\d{8}T\d{9}Z-\d{10}\.jsonl$/;

// Pi compacts around 210k of a 272k window, so 75% (204k) clears before native compaction.
// Claude's runtime-owned sidecar reports the full usable window and retains the established 85% calibration.
export const AUTO_CONTEXT_FRACTIONS: Readonly<Record<RuntimeKind, number>> = { claude: 0.85, pi: 0.75 };

export const PROMPT_TIMEOUT_MS = 1_800_000;

// The delivery-acknowledgement window is 15 seconds. A source drain allows one further window for
// the attempt to record its bounded start outcome before aborting settlement work or, at expiry,
// detaching an unresolved delivery with handoff and timeout evidence.
export const SOURCE_DRAIN_BOUND_MS = 30_000;

export const SUPERVISION_DEADMAN_MS = 1_800_000;

export type NarrationSink = Pick<Console, 'log' | 'warn'>;

export type NarrationChannel = 'log' | 'warn';

export type NarrationKind =
  'driver' | 'dispatch' | 'settle' | 'retry' | 'bench' | 'resume' | 'gate' | 'state' | 'telemetry';

// `agent-not-working` is the one class that does not describe a failed command: the invocation
// exited 0 and delivered the prompt, and only the observed agent status missed the postcondition.
// It is separate from `nonzero-exit` so a delivery that landed is never recorded as one that did not.
export type CommandFailureClass = 'spawn' | 'timeout' | 'nonzero-exit' | 'malformed-output' | 'agent-not-working';

export interface NarrationEvent {
  channel: NarrationChannel;
  kind: NarrationKind;
  target: string;
  reason: string;
}

export interface DiagnosticsRun {
  runId: string;
  filePath: string;
}

export interface CommandDiagnosticsRecord {
  reference: string;
  timestamp: string;
  narrationKind: NarrationKind;
  pair: string;
  slot: Slot | null;
  action: string;
  argv: readonly string[];
  cwd: string;
  timeoutMs: number;
  failureClass: CommandFailureClass;
  exitStatus: number | null;
  stdout: string;
  stderr: string;
}

export type PairInvariantBoundary =
  'runDeclaredPairIteration' | 'runAutomaticAdoption' | 'schedulePairReconciliations' | 'runWatchHostWithConnector';

export interface PairInvariantDiagnosticsRecord {
  reference: string;
  kind: 'pair-invariant';
  timestamp: string;
  narrationKind: 'bench';
  pair: string;
  tabId: string;
  target: string;
  boundary: PairInvariantBoundary;
  errorName: string;
  errorMessage: string;
  errorStack: string | null;
}

export const CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT = 512;

export const BENCH_RESUME_POLICIES = [
  'cooldown-retry',
  'pending-owner',
  'postcondition-surface',
  'state-change-only'
] as const;

export type BenchResumePolicy = (typeof BENCH_RESUME_POLICIES)[number];

export interface BenchCoverageDiagnosticsRecordBase {
  reference: string;
  kind: 'bench' | 'resume';
  timestamp: string;
  pair: string;
  tabId: string;
  target: string;
  benchStateKeyFingerprint: string;
  resumePolicy: BenchResumePolicy;
}

export interface BenchCoverageBenchDiagnosticsRecord extends BenchCoverageDiagnosticsRecordBase {
  kind: 'bench';
}

export interface BenchCoverageResumeDiagnosticsRecord extends BenchCoverageDiagnosticsRecordBase {
  kind: 'resume';
}

export type BenchCoverageDiagnosticsRecord = BenchCoverageBenchDiagnosticsRecord | BenchCoverageResumeDiagnosticsRecord;

export interface HandoverDiagnosticsRecord {
  reference: string;
  kind: 'handover-waiting' | 'handover-acknowledged' | 'handover-stalled';
  timestamp: string;
  lane: 'pair';
  workspaceId: string;
  paneId: string;
  contenderSessionId: string;
  contenderPid: number;
  contenderStartedAt: string;
  incumbentPid: number;
  incumbentStartedAt: string;
  requestAgeMs: number;
  classification: 'unacknowledged' | 'acknowledged-draining';
  latestValidation: 'live-current' | 'request-consumed';
}

export interface PassBoundaryCounts {
  targetsEvaluated: number;
  actionsAuthorized: number;
  dispatchesMade: number;
  suppressions: number;
}

export interface PassBoundaryBlocker {
  pid: number;
  startedAt: string;
  sessionName: string;
  workspaceId: string | null;
  execRoot: string | null;
  paneId: string | null;
}

export function passBoundaryBlockerFromLockOwner(owner: LockOwner): PassBoundaryBlocker {
  return {
    pid: owner.pid,
    startedAt: owner.startedAt,
    sessionName: owner.sessionName,
    workspaceId: owner.workspaceId,
    execRoot: owner.execRoot,
    paneId: owner.paneId
  };
}

export interface PassBoundaryDiagnosticsRecord {
  reference: string;
  kind: 'pass-boundary';
  timestamp: string;
  host: 'wake' | 'watch';
  outcome: string;
  counts: PassBoundaryCounts;
  blocker?: PassBoundaryBlocker;
}

export interface DecisionOutcomeDiagnosticsRecordBase {
  reference: string;
  kind: 'decision-outcome';
  timestamp: string;
  pair: string;
  tabId: string;
  target: string;
  phase: string;
  nextStep: DriverRunStatusToken;
  exitClass: string;
  repeatCount: number;
}

export interface DispatchStartedDiagnosticsRecord extends DecisionOutcomeDiagnosticsRecordBase {
  outcome: 'dispatch-started';
  actionId: string;
  slot: Slot;
  semanticKey: string;
  startEvidence: 'observed-start' | 'durable-progress';
}

export interface SuppressedDiagnosticsRecord extends DecisionOutcomeDiagnosticsRecordBase {
  outcome: 'suppressed';
  reason: string;
  classification: string;
  reducerDecisionKind?: string;
}

export type DecisionOutcomeDiagnosticsRecord = DispatchStartedDiagnosticsRecord | SuppressedDiagnosticsRecord;

export type DiagnosticsRecord =
  | CommandDiagnosticsRecord
  | PairInvariantDiagnosticsRecord
  | BenchCoverageDiagnosticsRecord
  | HandoverDiagnosticsRecord
  | DecisionOutcomeDiagnosticsRecord
  | PassBoundaryDiagnosticsRecord;

export interface CurrentDiagnosticsRunMatch {
  pid: number;
  runId: string;
  filePath: string;
}

export type CurrentDiagnosticsRunSelection =
  | { kind: 'matched'; match: CurrentDiagnosticsRunMatch }
  | {
      kind: 'degraded';
      reason:
        | 'watch-process-missing'
        | 'diagnostics-run-missing'
        | 'diagnostics-run-duplicate'
        | 'diagnostics-run-start-mismatch'
        | 'diagnostics-run-pid-mismatch';
    };

export interface DiagnosticsRunCandidate {
  pid: number;
  runId: string;
  filePath: string;
  startedAtMs: number;
}

export type CurrentDiagnosticsRunEvidence =
  | { kind: 'records'; match: CurrentDiagnosticsRunMatch; records: readonly DiagnosticsRecord[] }
  | {
      kind: 'degraded';
      match: CurrentDiagnosticsRunMatch;
      reason: 'diagnostics-unavailable' | 'diagnostics-overflow' | 'diagnostics-malformed';
    };

export interface CommandFailureNarrationContext {
  channel: NarrationChannel;
  kind: Extract<NarrationKind, 'retry' | 'bench'>;
  target: string;
  pair: string;
  slot: Slot | null;
  action: string;
  subject: string;
  disposition: string;
}

export interface NotificationRequest {
  key: string;
  title: string;
  body: string;
}

export interface NarratedNotificationRequest extends NotificationRequest {
  pair: string;
  event: NarrationEvent;
}

export interface CommandFailureNarrationTail {
  context: CommandFailureNarrationContext;
  failureClass: CommandFailureClass;
  summary: string;
  count: number;
  displayedCount: number;
  firstReference: string;
  firstUndisplayedReference: string | null;
  latestReference: string;
  lastDisplayAtMs: number;
}

export type DiagnosticsState =
  | { kind: 'available'; run: DiagnosticsRun; nextReferenceNumber: number }
  | { kind: 'unavailable'; run: DiagnosticsRun | null };

export interface DriverNarrationState {
  diagnostics: DiagnosticsState;
  failureTails: Map<string, CommandFailureNarrationTail>;
  failureSequence: Promise<void>;
  // Pair label -> the last operational narration emitted for it and how many byte-identical repeats
  // have been withheld since. Narration is state-change driven: an unchanged board says nothing, and
  // the count is flushed onto the next line that does change so nothing is lost, only compressed.
  repeats: Map<string, NarrationRepeat>;
}

export interface NarrationRepeat {
  event: NarrationEvent;
  suppressed: number;
}

export interface WatchDiagnosticsWorkerOptions {
  run: DiagnosticsRun;
  available: boolean;
  firstWorker: boolean;
}

export interface DiagnosticsDirectoryEntry {
  readonly name: string;
  isFile(): boolean;
}

export interface DiagnosticsRunFilesystem {
  mkdirSync(targetPath: string, options: { recursive: true }): void;
  readdirSync(targetPath: string, options: { withFileTypes: true }): readonly DiagnosticsDirectoryEntry[];
  renameSync(oldPath: string, newPath: string): void;
  existsSync(targetPath: string): boolean;
  openSync(targetPath: string, flags: string): number;
  closeSync(fd: number): void;
}

export const NARRATION_PREFIX = 'pair-orchestrator:';
