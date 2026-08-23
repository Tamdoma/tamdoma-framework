import * as path from 'path';
import { type ActivePairTarget, type IssuePhase, type PresentRunStatusRead } from '../lifecycle';
import {
  type AgentStatus,
  type BenchResumePolicy,
  type DriverRunStatusToken,
  type NonCurrentRunStatusRead,
  type PromptSurface,
  type Slot,
  type VersionedParsedRunStatus
} from '../pair-orchestrator';
import { BENCH_RESUME_POLICIES } from '../pair-orchestrator/driver-model';
import type { DeadPaneDeclaration } from './liveness-reconcile-facts';
import type {
  SessionDeclaration,
  SessionRegistryVerdict,
  SessionTuple,
  ClaimantProcess
} from './session-registry-model';
import type { RotationState } from './session-rotation-model';

export type JsonPrimitive = boolean | null | number | string;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export type JsonObject = { [key: string]: JsonValue };

export const HERDR_TIMEOUT_MS = 10_000;
export const GIT_TIMEOUT_MS = 10_000;
export const LIFECYCLE_TIMEOUT_MS = 15_000;
export const CURRENT_RUN_DIAGNOSTICS_BYTE_LIMIT = 4 * 1_024 * 1_024;
export const STATE_UPDATE_LOCK_ATTEMPTS = 100;
export const STATE_UPDATE_LOCK_WAIT_MS = 10;
export const DEADMAN_MS = 1_800_000;
export const LIVENESS_PROTOCOL_V1 = 'issue-master-liveness/v1';
export const LIVENESS_PROTOCOL_V2 = 'issue-master-liveness/v2';
// v3 keeps v2's shape and widens one closed list: a wake reason now names the observable that
// changed rather than the single `digest` bucket. A v2 reader hitting a v3 token would answer
// `malformed` where it must answer `unsupported-future`, so the vocabulary change is normally a
// version. pane-question-wake is an operator-locked exception: stale stamped consumers are
// redeployed instead of receiving a migration.
export const LIVENESS_PROTOCOL_V3 = 'issue-master-liveness/v3';
// v4 adds the driver's per-target decision outcomes. Every earlier protocol parses with outcomes
// empty until the next current observation supplies real evidence.
export const LIVENESS_PROTOCOL_V4 = 'issue-master-liveness/v4';
// v5 keeps v6's shape and one narrower closed list: `reconcile` joined the wake vocabulary when the
// level-triggered reconciler became a wake source, so a v5 reader hitting a v6 token would answer
// `malformed` where it must answer `unsupported-future`.
export const LIVENESS_PROTOCOL_V5 = 'issue-master-liveness/v5';
export const LIVENESS_PROTOCOL = 'issue-master-liveness/v6';
export const ISSUE_MASTER_RUN_DIRECTORY = path.join('issues', 'run', 'issue-master');
export const BOUND_REASON_LIMIT = 240;

export const RESUME_POLICIES: readonly BenchResumePolicy[] = BENCH_RESUME_POLICIES;
export const ACTIONABLE_SURFACES: readonly PromptSurface['kind'][] = ['empty-input', 'occupied-input', 'non-input'];
export const AGENT_STATUSES: readonly AgentStatus[] = ['idle', 'working', 'blocked', 'done', 'unknown'];

export type ObservedPresentRunStatusRead = Omit<PresentRunStatusRead, 'status'> & {
  status: VersionedParsedRunStatus;
};

export type ObservedTargetStatusRead = ObservedPresentRunStatusRead | NonCurrentRunStatusRead | null;

export type TargetContainment =
  | {
      kind: 'run-status';
      verdict: NonCurrentRunStatusRead['verdict'];
      remedy: JsonObject;
      diagnostic: JsonObject;
    }
  | { kind: 'artifact-read'; path: string; code: 'EACCES' | 'ENOENT' | 'EPERM'; message: string }
  | { kind: 'pair-file-parse'; path: string; message: string };

// Every reason except `deadman` names the observable whose change authorized the wake, so the
// issue-master is told what moved instead of being told that something did. `deadman` stays
// timer-based on purpose: it is the fail-safe that fires when nothing was observed at all, and an
// event cannot announce its own absence.
export const WAKE_REASONS = [
  'agent-settled',
  'deadman',
  'file-change',
  'input-wait',
  'lifecycle',
  'merger-attention',
  'reconcile',
  'run-status',
  'staleness'
] as const;

export type WakeReason = (typeof WAKE_REASONS)[number];

// v2 wrote one bucket for every observed change. It maps to `run-status` because that is what the
// bucket meant: the authorized action set moved while the board was being polled.
export const LEGACY_DIGEST_WAKE_REASON = 'digest';

export interface AuthorizedActionSummary {
  targetKey: string;
  targetPath: string;
  phase: IssuePhase | 'bootstrap';
  actionId: string;
  slot: Slot;
  semanticKey: string;
  prompt: string;
  class: 'supervision-residue' | 'supervision-work';
  fingerprint: string;
}

export interface DriverCoverageSummary {
  targetKey: string;
  benchStateKeyFingerprint: string;
  reference: string;
  resumePolicy: BenchResumePolicy;
}

interface DriverOutcomeSummaryBase {
  targetKey: string;
  phase: string;
  nextStep: DriverRunStatusToken;
  exitClass: string;
  reference: string;
  repeatCount: number;
  // ISO timestamp of the journal record this summary came from; '' when the summary was persisted
  // before the field existed, which the coverage classifier treats as age-unknown.
  observedAt: string;
}

export type DriverOutcomeSummary =
  | (DriverOutcomeSummaryBase & {
      outcome: 'dispatch-started';
      startEvidence: 'observed-start' | 'durable-progress';
    })
  | (DriverOutcomeSummaryBase & { outcome: 'suppressed'; reason: string });

export type DriverObservation =
  | {
      kind: 'absent';
      coverage: readonly DriverCoverageSummary[];
      outcomes: readonly DriverOutcomeSummary[];
      cursor: string | null;
      pid: null;
      reason: 'watch-process-missing';
      runId: null;
    }
  | {
      kind: 'degraded';
      coverage: readonly DriverCoverageSummary[];
      outcomes: readonly DriverOutcomeSummary[];
      cursor: string | null;
      pid: number | null;
      reason: string;
      runId: string | null;
    }
  | {
      kind: 'live';
      coverage: readonly DriverCoverageSummary[];
      outcomes: readonly DriverOutcomeSummary[];
      cursor: string | null;
      pid: number;
      runId: string;
    };

// Root ownership evidence for a refused or inconclusive lane: the process working
// directory that was compared (null when the process query was unavailable) and the
// control root it failed against, persisted so an operator can distinguish a genuine
// wrong-repository agent from an evidence problem without re-querying the multiplexer.
export interface RootOwnershipRefusal {
  controlRoot: string;
  processCwd: string | null;
}

export interface IssueMasterObservation {
  // 'root-inconclusive': the agent pane resolved but the per-pane process query
  // could not supply a working directory; deliberately not a confident 'wrong-root'
  // because a false negative disables supervision permanently.
  selection:
    | 'absent'
    | 'duplicate-agents'
    | 'duplicate-panes'
    | 'duplicate-tabs'
    | 'matched'
    | 'root-inconclusive'
    | 'wrong-root'
    | 'wrong-runtime';
  paneId: string | null;
  revision: number | null;
  rootRefusal: RootOwnershipRefusal | null;
  sessionId: string | null;
  stateChangeSeq: number | null;
  status: AgentStatus | null;
  tabId: string | null;
}

export interface WorkspaceIssueMasterLane {
  activityFingerprint: string | null;
  degradedReasons: readonly string[];
  health: HealthState;
  identity: SessionRegistryVerdict;
  issueMaster: IssueMasterObservation;
  lastActivityAt: string | null;
  lastSuccessfullyDeliveredActionFingerprint: string | null;
  lastWake: LastWakeState | null;
  rotation: RotationState;
  transport: TransportState;
}

export type HealthState =
  | { kind: 'ok'; reasons: readonly [] }
  | { kind: 'ambiguous'; reasons: readonly string[] }
  | { kind: 'dead'; reasons: readonly string[] }
  | { kind: 'degraded'; reasons: readonly string[] };

export type TransportState =
  | { kind: 'idle' }
  | { dueAt: string; kind: 'latched-deadman'; sessionId: string }
  | { actionFingerprint: string; committedAt: string; kind: 'committed'; prompt: string; reason: WakeReason }
  | {
      actionFingerprint: string;
      committedAt: string;
      deliveredAt: string;
      kind: 'delivered';
      prompt: string;
      reason: WakeReason;
    };

export interface LastWakeState {
  actionFingerprint: string;
  changedSlugs: readonly string[];
  prompt: string;
  reason: WakeReason;
  sentAt: string;
}

export interface LivenessState {
  protocol: typeof LIVENESS_PROTOCOL;
  observedAt: string;
  targetFingerprints: Readonly<Record<string, string>>;
  boardFingerprint: string;
  changedSlugs: readonly string[];
  authorizedActions: readonly AuthorizedActionSummary[];
  authorizedActionFingerprint: string | null;
  driver: DriverObservation;
  health: HealthState;
  lanes: Readonly<Record<string, WorkspaceIssueMasterLane>>;
  extensions: Readonly<Record<string, JsonValue>>;
}

export interface ActionObservation {
  actionId: string;
  fingerprint: string;
  outcome:
    | 'authorized'
    | 'covered-by-driver'
    | 'degraded-driver'
    | 'occupied-input'
    | 'state-change-residue'
    | 'target-unsettled'
    | 'unrecognized-surface';
  prompt: string;
  semanticKey: string;
  slot: Slot;
}

export type DriverCoverageClass = 'covered' | 'degraded' | 'failing' | 'residue' | 'suppressed' | 'uncovered';

// The reconciler's actual-state read for one target, carried on the observation instead of
// re-derived: what disk says is owed (`nextStep`), whether the driver's journal acknowledged that
// exact step, why the driver is failing it, and which declared panes herdr no longer lists. These
// are observation facts only — they never enter `targetFingerprint`, which stays the board-change
// digest it already was.
export interface TargetReconcileFacts {
  acknowledged: boolean;
  coverage: DriverCoverageClass | null;
  deadPanes: readonly DeadPaneDeclaration[];
  failureReason: string | null;
  nextStep: string | null;
  paneBlocked: boolean;
}

export function emptyTargetReconcileFacts(): TargetReconcileFacts {
  return {
    acknowledged: false,
    coverage: null,
    deadPanes: [],
    failureReason: null,
    nextStep: null,
    paneBlocked: false
  };
}

export interface TargetObservation {
  actionObservations: readonly ActionObservation[];
  authorizedActions: readonly AuthorizedActionSummary[];
  benchStateKeyFingerprint: string | null;
  containment: TargetContainment | null;
  inputWaitKeys: readonly string[];
  phase: IssuePhase;
  quietReason: string | null;
  reconcile: TargetReconcileFacts;
  targetFingerprint: string;
  targetKey: string;
  targetPath: string;
}

export interface ProvisionalPairObservation {
  actionId: 'seed-import';
  pairIdentity: string;
  prompt: string;
  quietReason: string | null;
  semanticKey: 'seed_import';
  slot: 'a';
  targetFingerprint: string;
  targetKey: string;
  targetPath: string;
}

export interface BoardObservation {
  observedAt: string;
  currentObservationExtensions: Readonly<Record<string, JsonValue>>;
  targets: readonly TargetObservation[];
  provisionalPairs?: readonly ProvisionalPairObservation[];
  lanes: Readonly<Record<string, ObservedWorkspaceIssueMasterLane>>;
  driver: DriverObservation;
  health: HealthState;
}

export type ObservedWorkspaceIssueMasterLane = Omit<
  WorkspaceIssueMasterLane,
  | 'activityFingerprint'
  | 'lastActivityAt'
  | 'lastSuccessfullyDeliveredActionFingerprint'
  | 'lastWake'
  | 'rotation'
  | 'transport'
>;

export type StopEvaluation =
  { kind: 'block-stop'; nextState: LivenessState; reason: string } | { kind: 'quiet'; nextState: LivenessState };

export type WatchdogEvaluation =
  | { kind: 'quiet'; nextState: LivenessState }
  | { kind: 'record-dead'; nextState: LivenessState }
  | {
      actionFingerprint: string;
      changedSlugs: readonly string[];
      nextState: LivenessState;
      prompt: string;
      reason: WakeReason;
      kind: 'wake-pane';
      workspaceId: string;
    };

export interface CommandRequest {
  args: readonly string[];
  command: string;
  cwd: string;
  timeoutMs: number;
}

export class CommandExecutionError extends Error {
  readonly request: CommandRequest;
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;

  constructor(...args: [CommandRequest, number | null, string, string, string]) {
    const [request, status, stdout, stderr, message] = args;
    super(
      `${message}: ${JSON.stringify({ command: request.command, args: request.args, cwd: request.cwd, timeoutMs: request.timeoutMs, status, stdout, stderr })}`
    );
    this.name = 'CommandExecutionError';
    this.request = request;
    this.status = status;
    this.stdout = stdout;
    this.stderr = stderr;
  }
}

export { BoundaryParseError } from '../lifecycle/boundary-error';

export interface ObservationEffects {
  now(): string;
  observeClaimantProcesses(): readonly ClaimantProcess[];
  readSessionDeclarations(tuple: SessionTuple): readonly SessionDeclaration[];
  readText(filePath: string): string;
  readTargetStatus(target: ActivePairTarget): ObservedTargetStatusRead;
  resolveGitRoot(cwd: string): string | null;
  // Live foreground-process working directory for a pane, from the multiplexer's
  // per-pane process query; null when unavailable or inconclusive. The snapshot's
  // per-agent cwd is pane provenance (the shell's opening directory), not process
  // state, and must not be used for root-ownership decisions.
  resolveProcessCwd(paneId: string): string | null;
  runHerdr(args: readonly string[]): string;
}

export interface DiagnosticsCoverageEntry {
  benchStateKeyFingerprint: string;
  kind: 'bench' | 'resume';
  reference: string;
  resumePolicy: BenchResumePolicy;
  targetKey: string;
}

export interface DiagnosticsReadResult {
  kind: 'available' | 'overflow' | 'unavailable';
  raw: string | null;
}

export interface WarningRecord {
  args: readonly string[];
  boundary: 'git' | 'herdr' | 'lifecycle' | 'process';
  command: string;
  cwd: string;
  status: number | null;
  stderr: string;
  stdout: string;
  timeoutMs: number;
}

export type CommandExecutor = (request: CommandRequest) => string;
export type WarningSink = (record: WarningRecord) => void;
