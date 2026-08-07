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
  merge_candidate?: MergeCandidateEvidence;
}

export interface SeriesLeafState {
  phase: IssuePhase;
  // First tracked introduction of the current representative path, not issue conception.
  created: string;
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

export type OrchestratorParkAfterScaffoldGate = 'operator';

export type OrchestratorPlanningSynthGate = 'operator';

export type OrchestratorImplementationSynthGate = 'operator' | 'auto';

export type OrchestratorMergeGate = 'operator-release' | 'auto-drain';

export interface IssuesOrchestratorGates {
  park_after_scaffold?: OrchestratorParkAfterScaffoldGate;
  planning_synth?: OrchestratorPlanningSynthGate;
  implementation_synth?: OrchestratorImplementationSynthGate;
  merge?: OrchestratorMergeGate;
}

export interface IssuesOrchestratorGrammar {
  invocation: string;
  clear_command: string;
}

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

export interface IssuesOrchestratorEscalation {
  hold_minutes: number;
  repeat_minutes: number;
}

export interface IssuesOrchestrator {
  enabled?: boolean;
  rebuttal_rounds?: OrchestratorRebuttalRounds;
  gates?: IssuesOrchestratorGates;
  prompts?: Record<string, string>;
  grammar?: Record<string, IssuesOrchestratorGrammar>;
  slots?: IssuesOrchestratorSlots;
  issue_master_context_threshold: number;
  checkpoint_context_threshold: IssuesOrchestratorCheckpointContextThreshold;
  context_ceiling?: Record<string, number | 'auto'>;
  c_fix_loop_cap?: number;
  escalation?: IssuesOrchestratorEscalation;
}

export const RUN_STATUS_TOKENS = [
  'park.hold',
  'park.release',
  'operator.answers.wait',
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

export type RunStatusProtocol = typeof RUN_STATUS_PROTOCOL_V2 | typeof RUN_STATUS_PROTOCOL_V3;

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
