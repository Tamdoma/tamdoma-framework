#!/usr/bin/env bun

import type {
  IssueInspectorRole,
  IssuePhase,
  IssuesOrchestrator,
  ModelRole,
  OrchestratorImplementationRebuttalGate,
  OrchestratorMergeGate,
  RunStatusRecordKey,
  RunStatusRecords
} from '../lifecycle';
import type { RefusalClass } from './command-boundaries';
import type {
  ActionSpec,
  ArtifactAction,
  ConfiguredPromptKey,
  RecoveryActionId,
  RecoveryActionSpec,
  RecoverySemanticPromptKey,
  SemanticPromptKey
} from './diagnostics-boundaries';
import { RECOVERY_ACTION_SPECS } from './diagnostics-boundaries';
import type { BlockRouteTarget, DriverRunStatusToken, Slot } from './driver-model';
import type { BlockRoute, VersionedParsedRunStatus } from './lifecycle-boundary-model';
import type { AlignmentState } from './reducer-alignment';
import { parseAlignmentState } from './reducer-alignment';
import { stableHash } from './stable-hash';

export { ALIGNMENT_ARTIFACT_LABEL, parseAlignmentState } from './reducer-alignment';
export type { AlignmentState } from './reducer-alignment';

export const ACTION_SPECS: Readonly<Record<SemanticPromptKey, ActionSpec>> = {
  unified_position: {
    semanticKey: 'unified_position',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'both'
  },
  unified_rebuttal: {
    semanticKey: 'unified_rebuttal',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'both'
  },
  unified_escalation_classify: {
    semanticKey: 'unified_escalation_classify',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'a'
  },
  unified_align: {
    semanticKey: 'unified_align',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'a'
  },
  unified_synthesize: {
    semanticKey: 'unified_synthesize',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'a'
  },
  planning_position: {
    semanticKey: 'planning_position',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'both'
  },
  planning_align: {
    semanticKey: 'planning_align',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'a'
  },
  planning_rebuttal_round1: {
    semanticKey: 'planning_rebuttal_round1',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'both'
  },
  planning_rebuttal_round2_classify: {
    semanticKey: 'planning_rebuttal_round2_classify',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'a'
  },
  planning_rebuttal_round2: {
    semanticKey: 'planning_rebuttal_round2',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'both'
  },
  planning_synthesize: {
    semanticKey: 'planning_synthesize',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'a'
  },
  implementation_position: {
    semanticKey: 'implementation_position',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    owner: 'both'
  },
  implementation_rebuttal_round1_classify: {
    semanticKey: 'implementation_rebuttal_round1_classify',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    owner: 'b'
  },
  implementation_rebuttal_round1: {
    semanticKey: 'implementation_rebuttal_round1',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    owner: 'both'
  },
  implementation_rebuttal_round2_classify: {
    semanticKey: 'implementation_rebuttal_round2_classify',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    owner: 'b'
  },
  implementation_rebuttal_round2: {
    semanticKey: 'implementation_rebuttal_round2',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    owner: 'both'
  },
  implementation_synthesize: {
    semanticKey: 'implementation_synthesize',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    owner: 'b'
  },
  implementation_approve: {
    semanticKey: 'implementation_approve',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    owner: 'b'
  },
  fidelity_audit: { semanticKey: 'fidelity_audit', skill: 'consult-issue', phaseFolder: 'implementation', owner: 'a' },
  fidelity_repair: {
    semanticKey: 'fidelity_repair',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    owner: 'b'
  },
  implementation_execute: {
    semanticKey: 'implementation_execute',
    skill: 'implement-issue',
    phaseFolder: 'implementation',
    owner: 'b'
  },
  check_review: {
    semanticKey: 'check_review',
    skill: 'check-issue',
    phaseFolder: 'implementation',
    owner: 'review-sequence'
  },
  repair_execute: { semanticKey: 'repair_execute', skill: 'implement-issue', phaseFolder: 'implementation', owner: 'b' }
};

export type ActionClass =
  | { kind: 'driveable'; semanticKey: SemanticPromptKey }
  | { kind: 'recovery' }
  | { kind: 'operator-gate'; reason: string }
  | { kind: 'terminal'; reason: string }
  | { kind: 'invalid-for-orchestrator'; reason: string };

export const ACTION_CLASSIFICATION: Readonly<Record<DriverRunStatusToken, ActionClass>> = {
  'park.hold': { kind: 'operator-gate', reason: 'park release is operator-owned' },
  'park.release': { kind: 'operator-gate', reason: 'operator release is being handled in the adopted pane' },
  'operator.answers.wait': { kind: 'operator-gate', reason: 'operator answers are required' },
  'unified.position.a': { kind: 'driveable', semanticKey: 'unified_position' },
  'unified.position.b': { kind: 'driveable', semanticKey: 'unified_position' },
  'unified.rebuttal.a': { kind: 'driveable', semanticKey: 'unified_rebuttal' },
  'unified.rebuttal.b': { kind: 'driveable', semanticKey: 'unified_rebuttal' },
  'unified.escalation.classify': { kind: 'driveable', semanticKey: 'unified_escalation_classify' },
  'unified.align': { kind: 'driveable', semanticKey: 'unified_align' },
  'unified.synthesize': { kind: 'driveable', semanticKey: 'unified_synthesize' },
  'planning.position.a': { kind: 'driveable', semanticKey: 'planning_position' },
  'planning.position.b': { kind: 'driveable', semanticKey: 'planning_position' },
  'planning.align': { kind: 'driveable', semanticKey: 'planning_align' },
  'planning.rebuttal.round1.a': { kind: 'driveable', semanticKey: 'planning_rebuttal_round1' },
  'planning.rebuttal.round1.b': { kind: 'driveable', semanticKey: 'planning_rebuttal_round1' },
  'planning.rebuttal.round2.classify': { kind: 'driveable', semanticKey: 'planning_rebuttal_round2_classify' },
  'planning.rebuttal.round2.a': { kind: 'driveable', semanticKey: 'planning_rebuttal_round2' },
  'planning.rebuttal.round2.b': { kind: 'driveable', semanticKey: 'planning_rebuttal_round2' },
  'planning.synthesize': { kind: 'driveable', semanticKey: 'planning_synthesize' },
  'planning.approve': { kind: 'operator-gate', reason: 'planning approval is operator-owned' },
  'implementation.position.a': { kind: 'driveable', semanticKey: 'implementation_position' },
  'implementation.position.b': { kind: 'driveable', semanticKey: 'implementation_position' },
  'implementation.rebuttal.round1.classify': {
    kind: 'driveable',
    semanticKey: 'implementation_rebuttal_round1_classify'
  },
  'implementation.rebuttal.round1.a': { kind: 'driveable', semanticKey: 'implementation_rebuttal_round1' },
  'implementation.rebuttal.round1.b': { kind: 'driveable', semanticKey: 'implementation_rebuttal_round1' },
  'implementation.rebuttal.round2.classify': {
    kind: 'driveable',
    semanticKey: 'implementation_rebuttal_round2_classify'
  },
  'implementation.rebuttal.round2.a': { kind: 'driveable', semanticKey: 'implementation_rebuttal_round2' },
  'implementation.rebuttal.round2.b': { kind: 'driveable', semanticKey: 'implementation_rebuttal_round2' },
  'implementation.synthesize': { kind: 'driveable', semanticKey: 'implementation_synthesize' },
  'implementation.approve': {
    kind: 'operator-gate',
    reason: 'implementation approval is held by the configured implementation-synthesis gate'
  },
  'fidelity.audit': { kind: 'driveable', semanticKey: 'fidelity_audit' },
  'fidelity.repair': { kind: 'driveable', semanticKey: 'fidelity_repair' },
  'fidelity.operator-direction': { kind: 'operator-gate', reason: 'fidelity repair direction is operator-owned' },
  'implementation.execute': { kind: 'driveable', semanticKey: 'implementation_execute' },
  'check.review': { kind: 'driveable', semanticKey: 'check_review' },
  'repair.execute': { kind: 'driveable', semanticKey: 'repair_execute' },
  'block.resolve': { kind: 'recovery' },
  'merge.approve': { kind: 'operator-gate', reason: 'merge approval is operator-owned' },
  'merge.park': { kind: 'operator-gate', reason: 'merge release from park is merge-drain-owned' },
  'merge.execute': { kind: 'invalid-for-orchestrator', reason: 'merge execution belongs to the merge lane' },
  'merge.shared-logic-hold': { kind: 'operator-gate', reason: 'shared-logic resolution is operator-owned' }
};

export interface FidelityState {
  verdict: 'faithful' | 'drift' | 'absent';
  fresh: boolean;
  entryIndex: number;
  // A complete fidelity.repair record means the lifecycle re-pointed next_step at
  // implementation.synthesize while retaining the pre-repair synthesize record, so a
  // pending re-synthesis must not read as already substantive.
  repaired: boolean;
}

export interface ArtifactSources {
  planningA: string;
  planningB: string;
  planningPlan: string;
  // Both lanes debate in `planning/`, so one alignment artifact serves the unified and split
  // matchers. Empty when it has not been written.
  planningAlignment: string;
  implementationA: string;
  implementationB: string;
  implementationPlan: string;
}

export interface ArtifactState {
  unified: {
    positions: Readonly<Record<Slot, boolean>>;
    // The matcher has recorded, the two tables agree on every row, and the round is owed. `agreed`
    // is the one positive record that buys the skip, so `contested` stands wherever the artifact and
    // its record do not both say `agree`.
    aligned: boolean;
    agreed: boolean;
    contested: boolean;
    rebuttal: Readonly<Record<Slot, boolean>>;
    escalationRecorded: boolean;
    escalated: boolean;
    synthesized: boolean;
  };
  planning: {
    positions: Readonly<Record<Slot, boolean>>;
    aligned: boolean;
    agreed: boolean;
    contested: boolean;
    rebuttalRound1: Readonly<Record<Slot, boolean>>;
    classificationRecorded: boolean;
    requiresRoundTwo: boolean;
    rebuttalRound2: Readonly<Record<Slot, boolean>>;
    synthesized: boolean;
  };
  implementation: {
    positions: Readonly<Record<Slot, boolean>>;
    rebuttalGateRecorded: boolean;
    requiresRoundOne: boolean;
    rebuttalRound1: Readonly<Record<Slot, boolean>>;
    classificationRecorded: boolean;
    requiresRoundTwo: boolean;
    rebuttalRound2: Readonly<Record<Slot, boolean>>;
    synthesized: boolean;
    executed: boolean;
    repaired: boolean;
  };
  alignment: AlignmentState;
  fidelity: FidelityState;
  reviews: Readonly<Record<Slot, boolean>>;
  fingerprints: {
    planningA: string;
    planningB: string;
    planningPlan: string;
    planningAlignment: string;
    implementationA: string;
    implementationB: string;
    implementationPlan: string;
  };
}

export function recordComplete(records: RunStatusRecords, key: RunStatusRecordKey): boolean {
  return records[key] === 'complete';
}

export function recordVerdict(
  records: RunStatusRecords,
  key:
    | 'unified.escalation.classify'
    | 'planning.rebuttal.round2.classify'
    | 'implementation.rebuttal.round1.classify'
    | 'implementation.rebuttal.round2.classify'
): 'required' | 'not-required' | undefined {
  const value = records[key];
  return value === undefined ? undefined : value;
}

// The gate is the record AND the artifact: a recorded `agree` over an absent or refused
// `alignment.yaml` is not evidence of agreement, and neither is an agreeing artifact the matcher
// never recorded. Anything short of both skips nothing.
function alignmentGate(
  recorded: 'agree' | 'contested' | 'split' | undefined,
  alignment: AlignmentState,
  escalated: boolean
): { aligned: boolean; agreed: boolean; contested: boolean } {
  const aligned = recorded !== undefined || escalated;
  const agreed = !escalated && recorded === 'agree' && alignment.verdict === 'agree';
  // An escalated debate owes its round to the lane it escalated into, never to the one it left.
  return { aligned, agreed, contested: aligned && !agreed && !escalated };
}

export function fidelityState(records: RunStatusRecords): FidelityState {
  const verdict = records['fidelity.audit'];
  const repaired = recordComplete(records, 'fidelity.repair');
  return verdict === undefined
    ? { verdict: 'absent', fresh: true, entryIndex: -1, repaired }
    : { verdict, fresh: true, entryIndex: 0, repaired };
}

// A non-escalated unified debate IS the implementation debate as well: its combined synthesis
// wrote `implementation/plan.md`, so a post-repair re-point at `implementation.synthesize` joins on
// the unified records. An escalated debate ran the split implementation lane on real
// `implementation.*` records, and a split issue carries no `unified.*` record, so the substitution
// is invisible to both.
function unifiedSubstituted(
  records: RunStatusRecords,
  key: RunStatusRecordKey,
  unifiedKey: RunStatusRecordKey,
  converged: boolean
): boolean {
  return recordComplete(records, key) || (converged && recordComplete(records, unifiedKey));
}

function implementationArtifacts(
  records: RunStatusRecords,
  unifiedEscalated: boolean
): ArtifactState['implementation'] {
  const roundTwo = recordVerdict(records, 'implementation.rebuttal.round2.classify');
  const rebuttalGate = recordVerdict(records, 'implementation.rebuttal.round1.classify');
  // A unified debate that reached its own synthesis without escalating IS the implementation debate,
  // whether the matcher or the retired gate is what let it through.
  const converged =
    !unifiedEscalated &&
    (records['unified.align'] !== undefined ||
      recordVerdict(records, 'unified.escalation.classify') === 'not-required');
  return {
    positions: {
      a: unifiedSubstituted(records, 'implementation.position.a', 'unified.position.a', converged),
      b: unifiedSubstituted(records, 'implementation.position.b', 'unified.position.b', converged)
    },
    rebuttalGateRecorded: rebuttalGate !== undefined,
    requiresRoundOne: rebuttalGate === 'required',
    rebuttalRound1: {
      a: unifiedSubstituted(records, 'implementation.rebuttal.round1.a', 'unified.rebuttal.a', converged),
      b: unifiedSubstituted(records, 'implementation.rebuttal.round1.b', 'unified.rebuttal.b', converged)
    },
    classificationRecorded: roundTwo !== undefined,
    requiresRoundTwo: roundTwo === 'required',
    rebuttalRound2: {
      a: recordComplete(records, 'implementation.rebuttal.round2.a'),
      b: recordComplete(records, 'implementation.rebuttal.round2.b')
    },
    synthesized: unifiedSubstituted(records, 'implementation.synthesize', 'unified.synthesize', converged),
    executed: recordComplete(records, 'implementation.execute'),
    repaired: recordComplete(records, 'repair.execute')
  };
}

export function parseArtifactState(sources: ArtifactSources, status: VersionedParsedRunStatus): ArtifactState {
  const records = status.records;
  const planningRoundTwo = recordVerdict(records, 'planning.rebuttal.round2.classify');
  const unifiedEscalation = recordVerdict(records, 'unified.escalation.classify');
  const alignment = parseAlignmentState(sources.planningAlignment, sources.planningA, sources.planningB);
  const unifiedEscalated = unifiedEscalation === 'required' || records['unified.align'] === 'split';
  return {
    unified: {
      positions: {
        a: recordComplete(records, 'unified.position.a'),
        b: recordComplete(records, 'unified.position.b')
      },
      rebuttal: {
        a: recordComplete(records, 'unified.rebuttal.a'),
        b: recordComplete(records, 'unified.rebuttal.b')
      },
      ...alignmentGate(records['unified.align'], alignment, unifiedEscalated),
      escalationRecorded: unifiedEscalation !== undefined,
      escalated: unifiedEscalated,
      synthesized: recordComplete(records, 'unified.synthesize')
    },
    // An escalated unified debate IS the planning debate: the unified lane writes the same
    // `planning/a.md` and `planning/b.md` a split issue's positions and round-1 rebuttals write, so
    // the split lane resumes on them rather than re-running two passes to produce the same files.
    // A split issue carries no `unified.*` record, so the substitution is invisible to it.
    planning: {
      positions: {
        a: recordComplete(records, 'planning.position.a') || recordComplete(records, 'unified.position.a'),
        b: recordComplete(records, 'planning.position.b') || recordComplete(records, 'unified.position.b')
      },
      rebuttalRound1: {
        a: recordComplete(records, 'planning.rebuttal.round1.a') || recordComplete(records, 'unified.rebuttal.a'),
        b: recordComplete(records, 'planning.rebuttal.round1.b') || recordComplete(records, 'unified.rebuttal.b')
      },
      // An escalated unified debate carries its own alignment into the split lane, and escalation is
      // always contested: the round the escalation bought is the round the split lane owes.
      ...alignmentGate(unifiedEscalated ? 'contested' : records['planning.align'], alignment, false),
      classificationRecorded: planningRoundTwo !== undefined,
      requiresRoundTwo: planningRoundTwo === 'required',
      rebuttalRound2: {
        a: recordComplete(records, 'planning.rebuttal.round2.a'),
        b: recordComplete(records, 'planning.rebuttal.round2.b')
      },
      synthesized: recordComplete(records, 'planning.synthesize')
    },
    implementation: implementationArtifacts(records, unifiedEscalated),
    alignment,
    fidelity: fidelityState(records),
    reviews: {
      a: status.merge_verdicts?.a !== undefined,
      b: status.merge_verdicts?.b !== undefined
    },
    fingerprints: {
      planningA: stableHash(sources.planningA),
      planningB: stableHash(sources.planningB),
      planningPlan: stableHash(sources.planningPlan),
      planningAlignment: stableHash(sources.planningAlignment),
      implementationA: stableHash(sources.implementationA),
      implementationB: stableHash(sources.implementationB),
      implementationPlan: stableHash(sources.implementationPlan)
    }
  };
}

export interface StandardDriveAction {
  kind: 'standard';
  id: ArtifactAction;
  slot: Slot;
  semanticKey: SemanticPromptKey;
  // The prior step this dispatch may chain warm off. Present only where the reducer can see that the
  // pane's previous step leaves exactly this step's inputs in context; the context policy still
  // decides, and only chains when the pane really did settle that step last.
  chainAfter?: ConfiguredPromptKey;
  // The role the issue's own posture staffs this dispatch at, where the step has one (W5's
  // `inspector_2`). It raises the slot's policy minimum at resolution and never lowers it.
  postureRole?: ModelRole;
}

export interface RecoveryDriveAction {
  kind: 'recovery';
  id: RecoveryActionId;
  slot: Slot;
  semanticKey: RecoverySemanticPromptKey;
  blockId: string;
  phaseFolder: BlockRouteTarget;
  fingerprint: RecoveryActionSpec['fingerprint'];
}

export type DriveAction = StandardDriveAction | RecoveryDriveAction;

export interface MergeReleaseReducerDecision {
  kind: 'merge-release';
  gate: OrchestratorMergeGate;
}

export type ReducerDecision =
  | { kind: 'dispatch'; actions: readonly DriveAction[] }
  | { kind: 'operator-gate'; reason: string; blockId?: string }
  // W4: a block no house rule covers. The target parks — one narration, then a bench — because its
  // resolution is a creation-time act (re-seed or release), never mid-pipeline Q&A.
  | { kind: 'park'; reason: string; blockId: string }
  | { kind: 'terminal'; reason: string }
  | MergeReleaseReducerDecision
  | { kind: 'refusal'; reason: RefusalClass; message: string }
  // A binary classification the alignment artifact already answers. The driver writes the record
  // this names and iterates again; no pane is touched, so the step costs a lifecycle write instead
  // of a dispatched turn. The derivation's own reason is carried so the write is auditable against
  // the artifact that produced it.
  | {
      kind: 'derived-record';
      recordKey: RunStatusRecordKey;
      recordValue: string;
      nextStep: DriverRunStatusToken;
      semanticKey: SemanticPromptKey;
      slot: Slot;
      reason: string;
    }
  | { kind: 'stale'; reason: string };

export interface ReducerInput {
  phase: IssuePhase;
  status: VersionedParsedRunStatus;
  artifacts: ArtifactState;
  mergeGate?: OrchestratorMergeGate;
  implementationSynthGate: 'operator' | 'auto';
  implementationRebuttalGate: OrchestratorImplementationRebuttalGate;
  rebuttalRounds: NonNullable<IssuesOrchestrator['rebuttal_rounds']>;
  // The seed's recorded check posture. Absent — a legacy state written before the field existed — is
  // the strict posture, exactly as `resolveIssueInspectorRole` reads it.
  inspector2?: IssueInspectorRole;
}

export function positionsComplete(positions: Readonly<Record<Slot, boolean>>): boolean {
  return positions.a && positions.b;
}

export function standardAction(
  id: ArtifactAction,
  slot: Slot,
  semanticKey: SemanticPromptKey,
  chainAfter?: ConfiguredPromptKey
): StandardDriveAction {
  return { kind: 'standard', id, slot, semanticKey, ...(chainAfter === undefined ? {} : { chainAfter }) };
}

export function actionChainAfter(action: DriveAction): ConfiguredPromptKey | undefined {
  return action.kind === 'standard' ? action.chainAfter : undefined;
}

export function isRecoveryDriveAction(action: DriveAction): action is RecoveryDriveAction {
  return action.kind === 'recovery';
}

export function recoveryActionSpec(
  route: Extract<BlockRoute, { kind: 'consult-round' | 'plan-amendment' }>
): RecoveryActionSpec {
  return RECOVERY_ACTION_SPECS[`${route.kind}:${route.route_target}`];
}
