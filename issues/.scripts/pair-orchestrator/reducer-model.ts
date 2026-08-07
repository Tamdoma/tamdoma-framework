#!/usr/bin/env bun

import type {
  IssuePhase,
  IssuesOrchestrator,
  OrchestratorMergeGate,
  RunStatusRecordKey,
  RunStatusRecords
} from '../lifecycle';
import type { RefusalClass } from './command-boundaries';
import type {
  ActionSpec,
  ArtifactAction,
  RecoveryActionId,
  RecoveryActionSpec,
  RecoverySemanticPromptKey,
  SemanticPromptKey
} from './diagnostics-boundaries';
import { RECOVERY_ACTION_SPECS } from './diagnostics-boundaries';
import type { BlockRouteTarget, DriverRunStatusToken, Slot } from './driver-model';
import type { BlockRoute, VersionedParsedRunStatus } from './lifecycle-boundary-model';

export const ACTION_SPECS: Readonly<Record<SemanticPromptKey, ActionSpec>> = {
  planning_position: {
    semanticKey: 'planning_position',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    owner: 'both'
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
  'planning.position.a': { kind: 'driveable', semanticKey: 'planning_position' },
  'planning.position.b': { kind: 'driveable', semanticKey: 'planning_position' },
  'planning.rebuttal.round1.a': { kind: 'driveable', semanticKey: 'planning_rebuttal_round1' },
  'planning.rebuttal.round1.b': { kind: 'driveable', semanticKey: 'planning_rebuttal_round1' },
  'planning.rebuttal.round2.classify': { kind: 'driveable', semanticKey: 'planning_rebuttal_round2_classify' },
  'planning.rebuttal.round2.a': { kind: 'driveable', semanticKey: 'planning_rebuttal_round2' },
  'planning.rebuttal.round2.b': { kind: 'driveable', semanticKey: 'planning_rebuttal_round2' },
  'planning.synthesize': { kind: 'driveable', semanticKey: 'planning_synthesize' },
  'planning.approve': { kind: 'operator-gate', reason: 'planning approval is operator-owned' },
  'implementation.position.a': { kind: 'driveable', semanticKey: 'implementation_position' },
  'implementation.position.b': { kind: 'driveable', semanticKey: 'implementation_position' },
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
    reason: 'implementation approval requires the configured faithful-audit gate'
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
  implementationA: string;
  implementationB: string;
  implementationPlan: string;
}

export interface ArtifactState {
  planning: {
    positions: Readonly<Record<Slot, boolean>>;
    rebuttalRound1: Readonly<Record<Slot, boolean>>;
    classificationRecorded: boolean;
    requiresRoundTwo: boolean;
    rebuttalRound2: Readonly<Record<Slot, boolean>>;
    synthesized: boolean;
  };
  implementation: {
    positions: Readonly<Record<Slot, boolean>>;
    rebuttalRound1: Readonly<Record<Slot, boolean>>;
    classificationRecorded: boolean;
    requiresRoundTwo: boolean;
    rebuttalRound2: Readonly<Record<Slot, boolean>>;
    synthesized: boolean;
    executed: boolean;
    repaired: boolean;
  };
  fidelity: FidelityState;
  reviews: Readonly<Record<Slot, boolean>>;
  fingerprints: {
    planningA: string;
    planningB: string;
    planningPlan: string;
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
  key: 'planning.rebuttal.round2.classify' | 'implementation.rebuttal.round2.classify'
): 'required' | 'not-required' | undefined {
  const value = records[key];
  return value === undefined ? undefined : value;
}

export function fidelityState(records: RunStatusRecords): FidelityState {
  const verdict = records['fidelity.audit'];
  const repaired = recordComplete(records, 'fidelity.repair');
  return verdict === undefined
    ? { verdict: 'absent', fresh: true, entryIndex: -1, repaired }
    : { verdict, fresh: true, entryIndex: 0, repaired };
}

export function parseArtifactState(sources: ArtifactSources, status: VersionedParsedRunStatus): ArtifactState {
  const records = status.records;
  const planningRoundTwo = recordVerdict(records, 'planning.rebuttal.round2.classify');
  const implementationRoundTwo = recordVerdict(records, 'implementation.rebuttal.round2.classify');
  return {
    planning: {
      positions: {
        a: recordComplete(records, 'planning.position.a'),
        b: recordComplete(records, 'planning.position.b')
      },
      rebuttalRound1: {
        a: recordComplete(records, 'planning.rebuttal.round1.a'),
        b: recordComplete(records, 'planning.rebuttal.round1.b')
      },
      classificationRecorded: planningRoundTwo !== undefined,
      requiresRoundTwo: planningRoundTwo === 'required',
      rebuttalRound2: {
        a: recordComplete(records, 'planning.rebuttal.round2.a'),
        b: recordComplete(records, 'planning.rebuttal.round2.b')
      },
      synthesized: recordComplete(records, 'planning.synthesize')
    },
    implementation: {
      positions: {
        a: recordComplete(records, 'implementation.position.a'),
        b: recordComplete(records, 'implementation.position.b')
      },
      rebuttalRound1: {
        a: recordComplete(records, 'implementation.rebuttal.round1.a'),
        b: recordComplete(records, 'implementation.rebuttal.round1.b')
      },
      classificationRecorded: implementationRoundTwo !== undefined,
      requiresRoundTwo: implementationRoundTwo === 'required',
      rebuttalRound2: {
        a: recordComplete(records, 'implementation.rebuttal.round2.a'),
        b: recordComplete(records, 'implementation.rebuttal.round2.b')
      },
      synthesized: recordComplete(records, 'implementation.synthesize'),
      executed: recordComplete(records, 'implementation.execute'),
      repaired: recordComplete(records, 'repair.execute')
    },
    fidelity: fidelityState(records),
    reviews: {
      a: status.merge_verdicts?.a !== undefined,
      b: status.merge_verdicts?.b !== undefined
    },
    fingerprints: {
      planningA: stableHash(sources.planningA),
      planningB: stableHash(sources.planningB),
      planningPlan: stableHash(sources.planningPlan),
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
  | { kind: 'terminal'; reason: string }
  | MergeReleaseReducerDecision
  | { kind: 'refusal'; reason: RefusalClass; message: string }
  | { kind: 'stale'; reason: string };

export interface ReducerInput {
  phase: IssuePhase;
  status: VersionedParsedRunStatus;
  artifacts: ArtifactState;
  mergeGate?: OrchestratorMergeGate;
  implementationSynthGate: 'operator' | 'auto';
  rebuttalRounds: NonNullable<IssuesOrchestrator['rebuttal_rounds']>;
}

export function positionsComplete(positions: Readonly<Record<Slot, boolean>>): boolean {
  return positions.a && positions.b;
}

export function standardAction(id: ArtifactAction, slot: Slot, semanticKey: SemanticPromptKey): StandardDriveAction {
  return { kind: 'standard', id, slot, semanticKey };
}

export function isRecoveryDriveAction(action: DriveAction): action is RecoveryDriveAction {
  return action.kind === 'recovery';
}

export function recoveryActionSpec(
  route: Extract<BlockRoute, { kind: 'consult-round' | 'plan-amendment' }>
): RecoveryActionSpec {
  return RECOVERY_ACTION_SPECS[`${route.kind}:${route.route_target}`];
}

export function stableHash(value: string): string {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
