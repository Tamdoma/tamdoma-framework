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
  inspector_2?: IssueInspectorRole;
  merge_hold?: IssueMergeHold;
  merge_candidate?: MergeCandidateEvidence;
  drill?: true;
  // Open-issue slugs whose merge must precede this issue's implementation dispatch. Absent means
  // none, which is what every issue written before the key existed already meant.
  depends_on?: readonly string[];
  // Absence means the pre-granularity generation; the lifecycle transition is this key's only writer.
  packet_contract?: ExecutionPacketContractGeneration;
  // Completed broad-review rounds that bounced to repair; `C-ready -> C-fix` is the only incrementer.
  review_rounds?: number;
}

export interface SeriesLeafState {
  phase: IssuePhase;
  // First tracked introduction of the current representative path, not issue conception.
  created: string;
  // Absence means the pre-granularity generation; the lifecycle transition is this key's only writer.
  packet_contract?: ExecutionPacketContractGeneration;
  phases?: IssuePhaseDepth;
  inspector_2?: IssueInspectorRole;
  merge_hold?: IssueMergeHold;
  merge_candidate?: MergeCandidateEvidence;
  drill?: true;
  // Completed broad-review rounds that bounced to repair; `C-ready -> C-fix` is the only incrementer.
  review_rounds?: number;
}

export interface SeriesState {
  series: string;
  created: string;
  seed_path?: string;
  leaves: Record<string, SeriesLeafState>;
}

// `inspector_2` rides the phase read because the check phase's staffing is a property of the issue,
// and the driver's dispatch decision has no other fresh view of `state.yaml`. Absent means a legacy
// state that predates the field; every reader resolves absence to the strict posture.
export interface IssuePhaseRead {
  target: 'issue';
  slug: string;
  phase: IssuePhase;
  stateFilePath: string;
  inspector_2?: IssueInspectorRole;
  drill?: true;
  // Rides the read for the same reason `inspector_2` does: the check packet surfaces the bounce
  // count to the reviewer (O1), and the packet builder has no other fresh view of `state.yaml`.
  review_rounds?: number;
}

export interface SeriesLeafPhaseRead {
  target: 'series';
  series: string;
  leaf: string;
  phase: IssuePhase;
  stateFilePath: string;
  inspector_2?: IssueInspectorRole;
  drill?: true;
  review_rounds?: number;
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
  quality?: IssuesQuality;
  broadcast?: IssuesBroadcast;
  orchestrator?: IssuesOrchestrator;
}

export interface IssuesQuality {
  analyzed_scopes: string[];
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

// The risk posture the grill locks at creation (W4). It names the ROLE the second inspector runs at,
// never a model — the binding is `orchestrator.model_roles`. The check phase does not consume it
// until W5; until then it parses, defaults, and round-trips, and nothing reads it.
export const ISSUE_INSPECTOR_ROLES = ['implementer', 'judge'] as const;

export type IssueInspectorRole = (typeof ISSUE_INSPECTOR_ROLES)[number];

// The second half of the risk posture: whether the merge waits for the operator once both verdicts
// land. Spelled as the grill spells it. js-yaml's core schema keeps `yes`/`no` as strings, so this is
// a closed string rather than a boolean, and the file reads the way the answer was given.
export const ISSUE_MERGE_HOLDS = ['yes', 'no'] as const;

export type IssueMergeHold = (typeof ISSUE_MERGE_HOLDS)[number];

// The execution-packet contract generation a plan was accepted under. Absence in a state file means
// the pre-granularity generation; the lifecycle transition into `I-ready` is this key's only writer.
export const EXECUTION_PACKET_CONTRACT_GENERATIONS = ['execution-packets/v1', 'execution-packets/v2'] as const;
export const EXECUTION_PACKET_CONTRACT_CURRENT = 'execution-packets/v2';

export type ExecutionPacketContractGeneration = (typeof EXECUTION_PACKET_CONTRACT_GENERATIONS)[number];

export type OrchestratorParkAfterScaffoldGate = 'operator';

// `auto` is the default and the shipped posture (W3): the judge's rulings are audited after, never
// approved before, so a planning synthesis routes straight into the implementation phase. `operator`
// is the per-issue opt-back-in, and an absent key means `auto`.
export type OrchestratorPlanningSynthGate = 'operator' | 'auto';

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
  // The same two values as launch flags, because a runtime's command-line vocabulary is its own and
  // does not follow from its in-session vocabulary (one runtime spells reasoning effort `--effort`,
  // another `--thinking`). Pair creation substitutes the bound staffing into these, so a pane never
  // starts on the runtime's own global default.
  model_flag?: string;
  effort_flag?: string;
}

// The staffing vocabulary is abstract and closed at three. A concrete model is named only by
// `model_roles`, which is configuration; no domain module resolves a role to a vendor.
export const MODEL_ROLES = ['judge', 'consultant', 'implementer'] as const;

export type ModelRole = (typeof MODEL_ROLES)[number];

export const MODEL_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;

export type ModelEffort = (typeof MODEL_EFFORTS)[number];

// The staged rollout, in order. `shadow` routes nothing and only records what it would have done;
// each later tier additionally routes every role at or below itself in the same order.
export const MODEL_ROUTING_TIERS = ['shadow', 'implementer', 'consultant', 'all'] as const;

export type ModelRoutingTier = (typeof MODEL_ROUTING_TIERS)[number];

// What one role costs to staff on one runtime. `effort` is a property of the bound model, not of the
// role, so it moves with the binding when models change; omitting it falls back to the in-code
// per-role default table.
export interface IssuesOrchestratorModelRoleBinding {
  model: string;
  effort?: ModelEffort;
}

// The optional cheap child seats a runtime may bind for the bounded children a step spawns: the
// docs-freshness lens, the delta verifier, and utility work (seed filing, format repairs). A seat
// left absent means those children ride their step's seat — today's behavior. Pane dispatch, the
// promotion ladder, and merge mechanics never read these; they travel only in the dispatch prompt
// for the child spawn.
export const CHILD_MODEL_SEATS = ['docs_lens', 'delta_verifier', 'utility'] as const;

export type ChildModelSeat = (typeof CHILD_MODEL_SEATS)[number];

// One runtime's role-to-binding adapter. Every pane role is bound, so a routed dispatch never falls
// back to the pane's current model; the child seats are optional and only ever staff child spawns.
// `merger` staffs the on-demand dedicated merger host: absent means that runtime cannot provision
// one, and merge-drain refuses the launch naming this key instead of falling back to a constant.
export interface IssuesOrchestratorModelRoles {
  judge: IssuesOrchestratorModelRoleBinding;
  consultant: IssuesOrchestratorModelRoleBinding;
  implementer: IssuesOrchestratorModelRoleBinding;
  docs_lens?: IssuesOrchestratorModelRoleBinding;
  delta_verifier?: IssuesOrchestratorModelRoleBinding;
  utility?: IssuesOrchestratorModelRoleBinding;
  merger?: IssuesOrchestratorModelRoleBinding;
}

// The effort a same-role escalation runs at on one runtime. It is deliberately not part of the role
// binding: the binding states what the role costs on the happy path, and this states the one tier
// the risk ladder is allowed to buy above it before it leaves the role entirely. Roles and tiers
// only — the model stays whatever `model_roles` bound the role to.
export interface IssuesOrchestratorModelEscalation {
  effort: ModelEffort;
}

export interface IssuesOrchestratorStepSlotOverride {
  model_role?: ModelRole;
  effort?: ModelEffort;
}

export type IssuesOrchestratorStepOverride = Partial<Record<RunStatusSlot, IssuesOrchestratorStepSlotOverride>>;

export type OrchestratorSlotRuntime = 'claude' | 'pi';

// A slot names its runtime and nothing else. What the pane launches on is the runtime's own
// `model_roles` binding, so there is exactly one place a model name is written and a slot can never
// disagree with the role table the driver routes against.
export interface IssuesOrchestratorSlot {
  runtime: OrchestratorSlotRuntime;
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

export interface IssuesOrchestratorBoardPush {
  threshold?: number;
  age_floor_minutes?: number;
  phase_weight?: number;
  next_step_weight?: number;
  slot_weight?: number;
  queue_weight?: number;
}

// What a house rule does with a block whose route has no automatic recovery (W4). `park` is the
// absent-key answer, so the table is closed in both directions: only a rule the operator wrote lets
// a block through, and only the two actions below exist.
export const ORCHESTRATOR_HOUSE_RULE_ACTIONS = ['record-debt-and-proceed', 'park'] as const;

export type OrchestratorHouseRuleAction = (typeof ORCHESTRATOR_HOUSE_RULE_ACTIONS)[number];

// The closed house-rule table: one action per block-route kind that would otherwise stop the
// pipeline. Keys are exactly `RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS`; there is no wildcard entry
// and no free-text action.
export type IssuesOrchestratorHouseRules = Partial<
  Record<RunStatusBlockHouseRuleRouteKind, OrchestratorHouseRuleAction>
>;

export interface IssuesOrchestratorDrill {
  enabled?: boolean;
  window?: number;
  floor?: number;
}

export interface IssuesOrchestrator {
  enabled?: boolean;
  drill?: IssuesOrchestratorDrill;
  house_rules?: IssuesOrchestratorHouseRules;
  rebuttal_rounds?: OrchestratorRebuttalRounds;
  phases?: OrchestratorPhaseDepth;
  gates?: IssuesOrchestratorGates;
  prompts?: Record<string, string>;
  grammar?: Record<string, IssuesOrchestratorGrammar>;
  slots?: IssuesOrchestratorSlots;
  // Per-semantic-step, per-slot staffing overrides. Keyed by the configured prompt key space, so
  // an unknown step name is a parse error rather than a silently ignored map entry.
  steps?: Record<string, IssuesOrchestratorStepOverride>;
  model_roles?: Record<string, IssuesOrchestratorModelRoles>;
  model_escalation?: Record<string, IssuesOrchestratorModelEscalation>;
  model_routing?: ModelRoutingTier;
  issue_master_context_threshold: number;
  checkpoint_context_threshold: IssuesOrchestratorCheckpointContextThreshold;
  context_ceiling?: Record<string, number | 'auto'>;
  context_policy?: OrchestratorContextPolicy;
  c_fix_loop_cap?: number;
  escalation?: IssuesOrchestratorEscalation;
  board_push?: IssuesOrchestratorBoardPush;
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
  'unified.align',
  'unified.synthesize',
  'planning.position.a',
  'planning.position.b',
  'planning.align',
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

// v6 carries the alignment vocabulary (W2): the mechanical matcher's verdict replaces the paid
// escalation gate, and the gate's own key stays parseable so statuses that already record it keep
// reading. Same contract as v4 and v5 — a feature marker, not a counter — so a target reaches v6
// only by recording an alignment verdict, and a v5 reader meeting one must answer
// `unsupported-future` (redeploy) rather than `malformed` (halt and escalate).
export const RUN_STATUS_PROTOCOL_V6 = 'completion-records/v6';

// v7 carries the environmental-block vocabulary: the `environmental` route kind and the
// `environmental-preflight-cleared` resolution action. Same contract as v4/v5/v6 — a feature marker,
// not a counter. It adds no record keys; a target reaches v7 only when its blocked ledger carries a
// v7 word, and a v6 reader meeting one must answer `unsupported-future` (redeploy) rather than
// `malformed` (halt and escalate).
export const RUN_STATUS_PROTOCOL_V7 = 'completion-records/v7';

// v8 carries the mechanical-amendment vocabulary: the `implementation-plan-amended-mechanical`
// resolution action, which resumes at the synthesis like the substantive amendment but keeps the
// synthesize record so the driver derives the completion without a model turn. Same contract as
// v4-v7 — a feature marker, not a counter — and a v7 reader meeting one must answer
// `unsupported-future` (redeploy) rather than `malformed` (halt and escalate).
export const RUN_STATUS_PROTOCOL_V8 = 'completion-records/v8';

// v9 carries the accepted prior-packet fence-exemption vocabulary: the `prior-packet-fence-exempted`
// resolution action, which closes a fence-class block where it opened — the packets' own exemption
// line authorizes the gate-mandated repair, so nothing re-synthesizes and the pass resumes at its
// source step. Same contract as v4-v8 — a feature marker, not a counter — and a v8 reader meeting
// one must answer `unsupported-future` (redeploy) rather than `malformed` (halt and escalate).
export const RUN_STATUS_PROTOCOL_V9 = 'completion-records/v9';

export type RunStatusProtocol =
  | typeof RUN_STATUS_PROTOCOL_V2
  | typeof RUN_STATUS_PROTOCOL_V3
  | typeof RUN_STATUS_PROTOCOL_V4
  | typeof RUN_STATUS_PROTOCOL_V5
  | typeof RUN_STATUS_PROTOCOL_V6
  | typeof RUN_STATUS_PROTOCOL_V7
  | typeof RUN_STATUS_PROTOCOL_V8
  | typeof RUN_STATUS_PROTOCOL_V9;

export const RUN_STATUS_PROTOCOL = RUN_STATUS_PROTOCOL_V2;

export const RUN_STATUS_PREDECESSOR_PROTOCOL = RUN_STATUS_PROTOCOL_V1;

export type MergeCandidateEvidence =
  { status: 'recorded'; commit: string } | { status: 'unverifiable'; reason: 'branch-ref-missing' };

export const RUN_STATUS_BLOCK_SOURCE_STEPS = ['implementation.execute', 'repair.execute', 'check.review'] as const;

// The routes that dispatch their own recovery pass: each names a phase folder, and the driver drives
// them without an operator.
export const RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS = ['consult-round', 'plan-amendment'] as const;

// The routes that have no automatic recovery, and so are decided by the closed `orchestrator.house_rules`
// table (W4). `operator-decision` is retired from mid-flight: with no rule covering it, it parks.
// `pre-existing-quality-failure` is the first shipped rule's key — a quality gate that was already
// red outside the issue's diff scope, which records debt and proceeds.
export const RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS = ['operator-decision', 'pre-existing-quality-failure'] as const;

// The routes whose cause lives outside the plan text (repo or host state). They always park — no
// recovery dispatch, no house-rule override — and re-dispatch is gated on the scripted preflight
// verb re-running the recorded failing check.
export const RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS = ['environmental'] as const;

export const RUN_STATUS_BLOCK_ROUTE_KINDS = [
  ...RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS,
  ...RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS,
  ...RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS
] as const;

export const RUN_STATUS_BLOCK_ROUTE_TARGETS = ['planning', 'implementation'] as const;

export const RUN_STATUS_BLOCK_RESOLUTION_ACTIONS = [
  'resume-source',
  'implementation-plan-amended',
  'implementation-plan-amended-mechanical',
  'planning-plan-amended',
  'house-rule-debt',
  'environmental-preflight-cleared',
  'prior-packet-fence-exempted'
] as const;

// The blocked-ledger vocabulary W4 opens. Its presence is what lifts a status to v6, and its absence
// from the pre-v6 lists is what stops it riding a v3/v4/v5 file: a stale reader meets an unknown
// `protocol` scalar and answers `unsupported-future`, never `malformed`.
export const RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS = ['pre-existing-quality-failure'] as const;

export const RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS = ['house-rule-debt'] as const;

// The blocked-ledger vocabulary the environmental-block kind opens. Its presence lifts a status to
// v7 on the same terms the v6-only lists lift one to v6.
export const RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS = ['environmental'] as const;

export const RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS = ['environmental-preflight-cleared'] as const;

// The blocked-ledger vocabulary the mechanical amendment opens. Its presence lifts a status to v8 on
// the same terms the v6/v7-only lists lift one to v6/v7. It opens no route kinds of its own.
export const RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS = ['implementation-plan-amended-mechanical'] as const;

// The blocked-ledger vocabulary the fence exemption opens. Its presence lifts a status to v9 on the
// same terms the v6/v7/v8-only lists lift one to v6/v7/v8. It opens no route kinds of its own.
export const RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS = ['prior-packet-fence-exempted'] as const;

type PreV9ResolutionAction = Exclude<RunStatusBlockResolutionAction, RunStatusBlockV9OnlyResolutionAction>;
type PreV8ResolutionAction = Exclude<PreV9ResolutionAction, RunStatusBlockV8OnlyResolutionAction>;
type PreV7ResolutionAction = Exclude<PreV8ResolutionAction, RunStatusBlockV7OnlyResolutionAction>;
type PreV6ResolutionAction = Exclude<PreV7ResolutionAction, RunStatusBlockV6OnlyResolutionAction>;

export const RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_RESOLUTION_ACTIONS.filter(
  (action): action is PreV9ResolutionAction =>
    !(RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS as readonly string[]).includes(action)
);

export const RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS.filter(
  (action): action is PreV8ResolutionAction =>
    !(RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS as readonly string[]).includes(action)
);

export const RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS = RUN_STATUS_BLOCK_ROUTE_KINDS.filter(
  (kind): kind is Exclude<RunStatusBlockRouteKind, RunStatusBlockV7OnlyRouteKind> =>
    !(RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS as readonly string[]).includes(kind)
);

export const RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS.filter(
  (action): action is PreV7ResolutionAction =>
    !(RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS as readonly string[]).includes(action)
);

export const RUN_STATUS_BLOCK_PRE_V6_ROUTE_KINDS = RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS.filter(
  (kind): kind is Exclude<RunStatusBlockRouteKind, RunStatusBlockV6OnlyRouteKind | RunStatusBlockV7OnlyRouteKind> =>
    !(RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS as readonly string[]).includes(kind)
);

export const RUN_STATUS_BLOCK_PRE_V6_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS.filter(
  (action): action is PreV6ResolutionAction =>
    !(RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS as readonly string[]).includes(action)
);

export const RUN_STATUS_BLOCK_RECOVERY_STEPS = ['fidelity.audit', 'implementation.synthesize'] as const;

export const RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS = 2_000;

export const RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS = 300;

export type RunStatusBlockSourceStep = (typeof RUN_STATUS_BLOCK_SOURCE_STEPS)[number];

export type RunStatusBlockRouteKind = (typeof RUN_STATUS_BLOCK_ROUTE_KINDS)[number];

export type RunStatusBlockRecoveryRouteKind = (typeof RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS)[number];

export type RunStatusBlockHouseRuleRouteKind = (typeof RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS)[number];

export type RunStatusBlockV6OnlyRouteKind = (typeof RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS)[number];

export type RunStatusBlockV6OnlyResolutionAction = (typeof RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS)[number];

export type RunStatusBlockV7OnlyRouteKind = (typeof RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS)[number];

export type RunStatusBlockV7OnlyResolutionAction = (typeof RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS)[number];

export type RunStatusBlockV8OnlyResolutionAction = (typeof RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS)[number];

export type RunStatusBlockV9OnlyResolutionAction = (typeof RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS)[number];

// Which blocked-ledger words a given protocol version may carry. Passed to the ledger parser the way
// the record-key ladder is passed to the records parser, so a v6 word inside a v5 file is refused
// rather than silently accepted.
export interface RunStatusBlockVocabulary {
  routeKinds: readonly RunStatusBlockRouteKind[];
  resolutionActions: readonly RunStatusBlockResolutionAction[];
}

export const RUN_STATUS_BLOCK_VOCABULARY_V9: RunStatusBlockVocabulary = {
  routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
  resolutionActions: RUN_STATUS_BLOCK_RESOLUTION_ACTIONS
};

export const RUN_STATUS_BLOCK_VOCABULARY_V8: RunStatusBlockVocabulary = {
  routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
  resolutionActions: RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS
};

export const RUN_STATUS_BLOCK_VOCABULARY_V7: RunStatusBlockVocabulary = {
  routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
  resolutionActions: RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS
};

export const RUN_STATUS_BLOCK_VOCABULARY_V6: RunStatusBlockVocabulary = {
  routeKinds: RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS,
  resolutionActions: RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS
};

export const RUN_STATUS_BLOCK_VOCABULARY_PRE_V6: RunStatusBlockVocabulary = {
  routeKinds: RUN_STATUS_BLOCK_PRE_V6_ROUTE_KINDS,
  resolutionActions: RUN_STATUS_BLOCK_PRE_V6_RESOLUTION_ACTIONS
};

export function carriesRunStatusBlockV6Vocabulary(blocked: RunStatusBlockedLedger | undefined): boolean {
  return (blocked?.events ?? []).some((event) =>
    event.event === 'opened'
      ? (RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS as readonly string[]).includes(event.route.kind)
      : (RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS as readonly string[]).includes(event.resolution_action)
  );
}

export function carriesRunStatusBlockV7Vocabulary(blocked: RunStatusBlockedLedger | undefined): boolean {
  return (blocked?.events ?? []).some((event) =>
    event.event === 'opened'
      ? (RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS as readonly string[]).includes(event.route.kind)
      : (RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS as readonly string[]).includes(event.resolution_action)
  );
}

export function carriesRunStatusBlockV8Vocabulary(blocked: RunStatusBlockedLedger | undefined): boolean {
  return (blocked?.events ?? []).some(
    (event) =>
      event.event === 'resolved' &&
      (RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS as readonly string[]).includes(event.resolution_action)
  );
}

export function carriesRunStatusBlockV9Vocabulary(blocked: RunStatusBlockedLedger | undefined): boolean {
  return (blocked?.events ?? []).some(
    (event) =>
      event.event === 'resolved' &&
      (RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS as readonly string[]).includes(event.resolution_action)
  );
}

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
    }
  // The blocking clause and evidence already say what failed and where; the route carries no second
  // copy of it, so this kind is its `kind` alone.
  | {
      kind: 'pre-existing-quality-failure';
    }
  // `failing_check` is the exact command the preflight verb re-runs; `wall` names the environmental
  // condition it proves gone. `probe` carries the open-time measurement that admitted the route:
  // both figures are numbers so a reader can audit the claim instead of taking prose for it.
  // Recorded on every route this machinery opens, absent on ledgers written before it existed.
  | {
      kind: 'environmental';
      wall: string;
      failing_check: string;
      probe?: RunStatusBlockEnvironmentalProbe;
    };

export interface RunStatusBlockEnvironmentalProbe {
  duration_seconds: number;
  cutoff_seconds: number;
}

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
