#!/usr/bin/env bun

export const ISSUE_PHASES = [
  'P-draft',
  'P-synth',
  'I-draft',
  'I-synth',
  'I-ready',
  'C-ready',
  'C-fix',
  'D-merge'
] as const;

export type IssuePhase = (typeof ISSUE_PHASES)[number];

export interface IssueRootName {
  state: IssuePhase;
  slug: string;
}

export interface IssueState {
  slug: string;
  phase: IssuePhase;
  // First tracked introduction of the current representative path, not issue conception.
  created: string;
  seed_path?: string;
  phases?: IssuePhaseDepth;
  merge_candidate?: MergeCandidateEvidence;
}

export interface SeriesLeafState {
  phase: IssuePhase;
  // First tracked introduction of the current representative path, not issue conception.
  created: string;
  phases?: IssuePhaseDepth;
  merge_candidate?: MergeCandidateEvidence;
}

export interface SeriesState {
  series: string;
  created: string;
  seed_path?: string;
  leaves: Record<string, SeriesLeafState>;
}

export interface IssuePhaseRead {
  target: 'issue';
  slug: string;
  phase: IssuePhase;
  stateFilePath: string;
}

export interface SeriesLeafPhaseRead {
  target: 'series';
  series: string;
  leaf: string;
  phase: IssuePhase;
  stateFilePath: string;
}

export type PairTarget =
  | {
      target: 'issue';
      slug: string;
      phase: IssuePhase;
      stateFilePath: string;
      controlRoot: string;
      pairRoot: string;
      pairFilePath: string;
      artifactRoot: string;
      sharedArtifactPaths: readonly [];
    }
  | {
      target: 'series';
      series: string;
      leaf: string;
      phase: IssuePhase;
      stateFilePath: string;
      controlRoot: string;
      pairRoot: string;
      pairFilePath: string;
      artifactRoot: string;
      sharedArtifactPaths: readonly [string, string];
    };

export type ActivePairTarget = PairTarget;

export type IssueArtifactOwnership =
  | {
      kind: 'standalone';
      slug: string;
      artifactRoot: string;
      sharedArtifactPaths: readonly [];
    }
  | {
      kind: 'series-leaf';
      slug: string;
      series: string;
      seriesRoot: string;
      artifactRoot: string;
      sharedArtifactPaths: readonly [string, string];
    };

export interface IssuesConfig {
  issues_root: string;
  scripts_dir: string;
  worktree_root: string;
  branch_prefix: string;
  grounding: IssuesGrounding;
  broadcast?: IssuesBroadcast;
  orchestrator?: IssuesOrchestrator;
}

export interface IssuesBroadcast {
  discord: IssuesBroadcastDiscord;
}

export interface IssuesBroadcastDiscord {
  webhook_env: string[];
}

export type IssuesGrounding = 'none' | IssuesGroundingPaths;

export interface IssuesGroundingPaths {
  index?: string;
  indexed_scopes?: string[];
  docs?: string[];
  surfaces?: string[];
}

export type OrchestratorRebuttalRounds = 1 | 2 | 'auto';

// How deep a debate an issue gets. `unified` runs one combined position/rebuttal/synthesis pass set
// and writes the single execution brief; `split` runs the planning and implementation debates the
// lifecycle has always run; `auto` starts unified and escalates to split when the debate records a
// decision-level fork.
export const ORCHESTRATOR_PHASE_DEPTHS = ['auto', 'unified', 'split'] as const;

export type OrchestratorPhaseDepth = (typeof ORCHESTRATOR_PHASE_DEPTHS)[number];

// The per-issue posture an operator may fix at create or import. `auto` is a repository default, not
// an issue property: an issue that has been given a posture has had the choice made for it.
export const ISSUE_PHASE_DEPTHS = ['unified', 'split'] as const;

export type IssuePhaseDepth = (typeof ISSUE_PHASE_DEPTHS)[number];

export type OrchestratorParkAfterScaffoldGate = 'operator';

export type OrchestratorPlanningSynthGate = 'operator';

export type OrchestratorImplementationSynthGate = 'operator' | 'auto';

export type OrchestratorMergeGate = 'operator-release' | 'auto-drain';

// `always` runs the implementation rebuttal round unconditionally, which is the shipped behaviour.
// `auto` inserts the convergence classification after the two independent positions and skips the
// round when it records no fork. A recorded fork always gets its round under either value.
export type OrchestratorImplementationRebuttalGate = 'always' | 'auto';

export interface IssuesOrchestratorGates {
  park_after_scaffold?: OrchestratorParkAfterScaffoldGate;
  planning_synth?: OrchestratorPlanningSynthGate;
  implementation_synth?: OrchestratorImplementationSynthGate;
  implementation_rebuttal?: OrchestratorImplementationRebuttalGate;
  merge?: OrchestratorMergeGate;
}

export interface IssuesOrchestratorGrammar {
  invocation: string;
  clear_command: string;
  // Each runtime names its own model and reasoning-effort switch syntax. Absent means the runtime
  // cannot be routed: a dispatch that would have to switch it refuses instead of guessing.
  model_command?: string;
  effort_command?: string;
}

// The capability vocabulary is abstract and closed at three. A concrete model is named only by
// `model_classes`, which is configuration; no domain module resolves a class to a vendor.
export const MODEL_CLASSES = ['critical', 'standard', 'mechanical'] as const;

export type ModelClass = (typeof MODEL_CLASSES)[number];

export const MODEL_EFFORTS = ['low', 'medium', 'high'] as const;

export type ModelEffort = (typeof MODEL_EFFORTS)[number];

// The staged rollout, in order. `shadow` routes nothing and only records what it would have done;
// each later tier additionally routes every class at or below itself in the same order.
export const MODEL_ROUTING_TIERS = ['shadow', 'mechanical', 'standard', 'all'] as const;

export type ModelRoutingTier = (typeof MODEL_ROUTING_TIERS)[number];

// One runtime's class-to-model adapter. `family` is the operator's own name for the vendor behind
// this runtime; the cross-vendor guard compares families and never inspects the model strings.
export interface IssuesOrchestratorModelClasses {
  family: string;
  critical: string;
  standard: string;
  mechanical: string;
}

export interface IssuesOrchestratorStepSlotOverride {
  model_class?: ModelClass;
  effort?: ModelEffort;
}

export type IssuesOrchestratorStepOverride = Partial<Record<RunStatusSlot, IssuesOrchestratorStepSlotOverride>>;

export type OrchestratorSlotRuntime = 'claude' | 'pi';

export interface IssuesOrchestratorSlot {
  runtime: OrchestratorSlotRuntime;
  model?: string;
}

// Required pair composition: slot a is the strategist pane, slot b the implementer pane.
// Pair construction reads this instead of choosing runtimes ad hoc.
export interface IssuesOrchestratorSlots {
  a: IssuesOrchestratorSlot;
  b: IssuesOrchestratorSlot;
}

export interface IssuesOrchestratorCheckpointContextThreshold {
  claude: number;
}

// How aggressively a pane resets its context between dispatches. `ceiling-only` keeps the historic
// behaviour (reset only when the ceiling is exceeded); `per-phase` also resets at every durable
// lifecycle boundary; `per-step` resets before every dispatch.
export const ORCHESTRATOR_CONTEXT_POLICIES = ['per-step', 'per-phase', 'ceiling-only'] as const;

export type OrchestratorContextPolicy = (typeof ORCHESTRATOR_CONTEXT_POLICIES)[number];

export interface IssuesOrchestratorEscalation {
  hold_minutes: number;
  repeat_minutes: number;
}

export interface IssuesOrchestrator {
  enabled?: boolean;
  rebuttal_rounds?: OrchestratorRebuttalRounds;
  phases?: OrchestratorPhaseDepth;
  gates?: IssuesOrchestratorGates;
  prompts?: Record<string, string>;
  grammar?: Record<string, IssuesOrchestratorGrammar>;
  slots?: IssuesOrchestratorSlots;
  // Per-semantic-step, per-slot capability overrides. Keyed by the configured prompt key space, so
  // an unknown step name is a parse error rather than a silently ignored map entry.
  steps?: Record<string, IssuesOrchestratorStepOverride>;
  model_classes?: Record<string, IssuesOrchestratorModelClasses>;
  model_routing?: ModelRoutingTier;
  issue_master_context_threshold: number;
  checkpoint_context_threshold: IssuesOrchestratorCheckpointContextThreshold;
  context_ceiling?: Record<string, number | 'auto'>;
  context_policy?: OrchestratorContextPolicy;
  c_fix_loop_cap?: number;
  escalation?: IssuesOrchestratorEscalation;
}

export const RUN_STATUS_TOKENS = [
  'park.hold',
  'park.release',
  'operator.answers.wait',
  'unified.position.a',
  'unified.position.b',
  'unified.rebuttal.a',
  'unified.rebuttal.b',
  'unified.escalation.classify',
  'unified.synthesize',
  'planning.position.a',
  'planning.position.b',
  'planning.rebuttal.round1.a',
  'planning.rebuttal.round1.b',
  'planning.rebuttal.round2.classify',
  'planning.rebuttal.round2.a',
  'planning.rebuttal.round2.b',
  'planning.synthesize',
  'planning.approve',
  'implementation.position.a',
  'implementation.position.b',
  'implementation.rebuttal.round1.classify',
  'implementation.rebuttal.round1.a',
  'implementation.rebuttal.round1.b',
  'implementation.rebuttal.round2.classify',
  'implementation.rebuttal.round2.a',
  'implementation.rebuttal.round2.b',
  'implementation.synthesize',
  'implementation.approve',
  'fidelity.audit',
  'fidelity.repair',
  'fidelity.operator-direction',
  'implementation.execute',
  'check.review',
  'repair.execute',
  'block.resolve',
  'merge.approve',
  'merge.park',
  'merge.execute',
  'merge.shared-logic-hold'
] as const;

export type RunStatusToken = (typeof RUN_STATUS_TOKENS)[number];

export type RunStatusSlot = 'a' | 'b';

export type RunStatusMergeVerdict = 'merge-ready' | 'not-yet-merge-ready';

export const RUN_STATUS_PROTOCOL_V1 = 'completion-records/v1';

export const RUN_STATUS_PROTOCOL_V2 = 'completion-records/v2';

export const RUN_STATUS_PROTOCOL_V3 = 'completion-records/v3';

// v4 is the first version whose record vocabulary a v2/v3 reader cannot parse: it carries the
// implementation rebuttal gate's classification record. The version exists so a stale deployed
// payload answers such a file with `unsupported-future` (remedy: redeploy) rather than `malformed`
// (remedy: halt and escalate). It supersedes both predecessors — a v4 status carries the blocked
// ledger only when the target actually has one, so no target has to pick between the two axes.
export const RUN_STATUS_PROTOCOL_V4 = 'completion-records/v4';

// v5 carries the unified-lane record vocabulary (W8). It exists for the same reason v4 does and on
// the same terms: record-key validation is exact-key, so a v4 reader meeting `unified.position.a`
// would answer `malformed` (remedy: halt and escalate) where it must answer `unsupported-future`
// (remedy: redeploy). Nothing was or could be reserved for it in v4 — an unknown key is malformed
// whatever the version claims. A split-lane target never writes a v5-only key and so never leaves
// v4/v3/v2.
export const RUN_STATUS_PROTOCOL_V5 = 'completion-records/v5';

export type RunStatusProtocol =
  | typeof RUN_STATUS_PROTOCOL_V2
  | typeof RUN_STATUS_PROTOCOL_V3
  | typeof RUN_STATUS_PROTOCOL_V4
  | typeof RUN_STATUS_PROTOCOL_V5;

export const RUN_STATUS_PROTOCOL = RUN_STATUS_PROTOCOL_V2;

export const RUN_STATUS_PREDECESSOR_PROTOCOL = RUN_STATUS_PROTOCOL_V1;

export type MergeCandidateEvidence =
  { status: 'recorded'; commit: string } | { status: 'unverifiable'; reason: 'branch-ref-missing' };

export const RUN_STATUS_BLOCK_SOURCE_STEPS = ['implementation.execute', 'repair.execute', 'check.review'] as const;

export const RUN_STATUS_BLOCK_ROUTE_KINDS = ['consult-round', 'plan-amendment', 'operator-decision'] as const;

export const RUN_STATUS_BLOCK_ROUTE_TARGETS = ['planning', 'implementation'] as const;

export const RUN_STATUS_BLOCK_RESOLUTION_ACTIONS = [
  'resume-source',
  'implementation-plan-amended',
  'planning-plan-amended'
] as const;

export const RUN_STATUS_BLOCK_RECOVERY_STEPS = ['fidelity.audit', 'implementation.synthesize'] as const;

export const RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS = 2_000;

export const RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS = 300;

export type RunStatusBlockSourceStep = (typeof RUN_STATUS_BLOCK_SOURCE_STEPS)[number];

export type RunStatusBlockRouteKind = (typeof RUN_STATUS_BLOCK_ROUTE_KINDS)[number];

export type RunStatusBlockRouteTarget = (typeof RUN_STATUS_BLOCK_ROUTE_TARGETS)[number];

export type RunStatusBlockResolutionAction = (typeof RUN_STATUS_BLOCK_RESOLUTION_ACTIONS)[number];

export type RunStatusBlockRecoveryStep = (typeof RUN_STATUS_BLOCK_RECOVERY_STEPS)[number];

export type RunStatusBlockResumeStep = RunStatusBlockSourceStep | RunStatusBlockRecoveryStep;

export type RunStatusBlockRoute =
  | {
      kind: 'consult-round';
      route_target: RunStatusBlockRouteTarget;
    }
  | {
      kind: 'plan-amendment';
      route_target: RunStatusBlockRouteTarget;
    }
  | {
      kind: 'operator-decision';
      necessity: string;
    };

export interface OpenedRunStatusBlockEvent {
  event: 'opened';
  block_id: string;
  source_step: RunStatusBlockSourceStep;
  slot: RunStatusSlot;
  recorded_at: string;
  blocking_clause: string;
  evidence: string;
  route: RunStatusBlockRoute;
}

export interface ResolvedRunStatusBlockEvent {
  event: 'resolved';
  block_id: string;
  slot: RunStatusSlot;
  recorded_at: string;
  resolution_action: RunStatusBlockResolutionAction;
  resume_step: RunStatusBlockResumeStep;
}

export type RunStatusBlockEvent = OpenedRunStatusBlockEvent | ResolvedRunStatusBlockEvent;

export interface RunStatusBlockedLedger {
  events: RunStatusBlockEvent[];
}

export const RUN_STATUS_STATUS_ONLY_TOKENS = [
  'park.hold',
  'park.release',
  'operator.answers.wait',
  'planning.approve',
  'implementation.approve',
  'fidelity.operator-direction',
  'merge.approve',
  'merge.park',
  'merge.execute',
  'merge.shared-logic-hold'
] as const;
