#!/usr/bin/env bun

import type { ArtifactAction, SemanticPromptKey } from './diagnostics-boundaries';
import type { DriverRunStatusToken, Slot } from './driver-model';
import type { DriveAction, ReducerDecision, ReducerInput } from './reducer-model';
import { positionsComplete, standardAction } from './reducer-model';

type StageReducer = (input: ReducerInput) => ReducerDecision;

export function parallelActions(
  semanticKey: SemanticPromptKey,
  ids: Readonly<Record<Slot, ArtifactAction>>,
  completed: Readonly<Record<Slot, boolean>>,
  named?: Slot
): ReducerDecision {
  const actions = (['a', 'b'] as const)
    .filter((slot) => slot === named || !completed[slot])
    .map((slot): DriveAction => standardAction(ids[slot], slot, semanticKey));
  return actions.length === 0
    ? { kind: 'stale', reason: `${semanticKey} is already substantive in both slot artifacts` }
    : { kind: 'dispatch', actions };
}

export function statusNamedSlot(token: DriverRunStatusToken): Slot {
  return token.endsWith('.b') ? 'b' : 'a';
}

export function singleAction(action: DriveAction, complete: boolean): ReducerDecision {
  return complete
    ? { kind: 'stale', reason: `${action.id} is already substantive` }
    : { kind: 'dispatch', actions: [action] };
}

export function joinRefusal(message: string): ReducerDecision {
  return { kind: 'refusal', reason: 'stage-join', message };
}

export function configuredRoundTwoRequired(
  configured: ReducerInput['rebuttalRounds'],
  artifactRequired: boolean
): boolean {
  return configured === 2 || (configured === 'auto' && artifactRequired);
}

const planningPosition: StageReducer = (input) =>
  parallelActions(
    'planning_position',
    { a: 'planning-position-a', b: 'planning-position-b' },
    input.artifacts.planning.positions,
    statusNamedSlot(input.status.next_step)
  );

const planningRebuttalRoundOne: StageReducer = (input) =>
  positionsComplete(input.artifacts.planning.positions)
    ? parallelActions(
        'planning_rebuttal_round1',
        { a: 'planning-rebuttal-round1-a', b: 'planning-rebuttal-round1-b' },
        input.artifacts.planning.rebuttalRound1
      )
    : joinRefusal('Planning positions must join before round-1 rebuttals');

const planningRebuttalRoundTwoClassify: StageReducer = (input) =>
  input.rebuttalRounds !== 1 && positionsComplete(input.artifacts.planning.rebuttalRound1)
    ? singleAction(
        standardAction('planning-rebuttal-round2-classify', 'a', 'planning_rebuttal_round2_classify'),
        input.artifacts.planning.classificationRecorded
      )
    : joinRefusal('Planning round 2 must be configured and round-1 rebuttals joined before classification');

const planningRebuttalRoundTwo: StageReducer = (input) =>
  input.rebuttalRounds !== 1 && input.artifacts.planning.classificationRecorded
    ? parallelActions(
        'planning_rebuttal_round2',
        { a: 'planning-rebuttal-round2-a', b: 'planning-rebuttal-round2-b' },
        input.artifacts.planning.rebuttalRound2
      )
    : joinRefusal('Planning round 2 must be classified before responses');

const planningSynthesize: StageReducer = (input) => {
  const planning = input.artifacts.planning;
  const roundTwoJoined =
    !configuredRoundTwoRequired(input.rebuttalRounds, planning.requiresRoundTwo) ||
    positionsComplete(planning.rebuttalRound2);
  return positionsComplete(planning.positions) && positionsComplete(planning.rebuttalRound1) && roundTwoJoined
    ? singleAction(standardAction('planning-synthesize', 'a', 'planning_synthesize'), planning.synthesized)
    : joinRefusal('Planning stages must join before synthesis');
};

const implementationPosition: StageReducer = (input) =>
  parallelActions(
    'implementation_position',
    { a: 'implementation-position-a', b: 'implementation-position-b' },
    input.artifacts.implementation.positions,
    statusNamedSlot(input.status.next_step)
  );

const implementationRebuttalRoundOne: StageReducer = (input) =>
  positionsComplete(input.artifacts.implementation.positions)
    ? parallelActions(
        'implementation_rebuttal_round1',
        { a: 'implementation-rebuttal-round1-a', b: 'implementation-rebuttal-round1-b' },
        input.artifacts.implementation.rebuttalRound1
      )
    : joinRefusal('Implementation positions must join before round-1 rebuttals');

const implementationRebuttalRoundTwoClassify: StageReducer = (input) =>
  input.rebuttalRounds !== 1 && positionsComplete(input.artifacts.implementation.rebuttalRound1)
    ? singleAction(
        standardAction('implementation-rebuttal-round2-classify', 'b', 'implementation_rebuttal_round2_classify'),
        input.artifacts.implementation.classificationRecorded
      )
    : joinRefusal('Implementation round 2 must be configured and round-1 rebuttals joined before classification');

const implementationRebuttalRoundTwo: StageReducer = (input) =>
  input.rebuttalRounds !== 1 && input.artifacts.implementation.classificationRecorded
    ? parallelActions(
        'implementation_rebuttal_round2',
        { a: 'implementation-rebuttal-round2-a', b: 'implementation-rebuttal-round2-b' },
        input.artifacts.implementation.rebuttalRound2
      )
    : joinRefusal('Implementation round 2 must be classified before responses');

const implementationSynthesize: StageReducer = (input) => {
  const implementation = input.artifacts.implementation;
  const roundTwoJoined =
    !configuredRoundTwoRequired(input.rebuttalRounds, implementation.requiresRoundTwo) ||
    positionsComplete(implementation.rebuttalRound2);
  return positionsComplete(implementation.positions) &&
    positionsComplete(implementation.rebuttalRound1) &&
    roundTwoJoined
    ? singleAction(
        standardAction('implementation-synthesize', 'b', 'implementation_synthesize'),
        implementation.synthesized && !input.artifacts.fidelity.repaired
      )
    : joinRefusal('Implementation stages must join before synthesis');
};

const implementationApprove: StageReducer = () => ({
  kind: 'operator-gate',
  reason: 'implementation approval requires a fresh faithful audit and auto gate'
});

const fidelityAudit: StageReducer = (input) =>
  singleAction(
    standardAction('fidelity-audit', 'a', 'fidelity_audit'),
    input.artifacts.fidelity.verdict !== 'absent' && input.artifacts.fidelity.fresh
  );

const fidelityRepair: StageReducer = (input) =>
  singleAction(standardAction('fidelity-repair', 'b', 'fidelity_repair'), input.artifacts.fidelity.verdict !== 'drift');

const implementationExecute: StageReducer = (input) =>
  singleAction(
    standardAction('implementation-execute', 'b', 'implementation_execute'),
    input.artifacts.implementation.executed
  );

const checkReview: StageReducer = (input) => {
  const verdicts = input.status.merge_verdicts;
  const actions: DriveAction[] = [
    ...(verdicts?.a === undefined ? [standardAction('check-review-a', 'a', 'check_review')] : []),
    ...(verdicts?.b === undefined ? [standardAction('check-review-b', 'b', 'check_review')] : [])
  ];
  return actions.length > 0
    ? { kind: 'dispatch', actions }
    : { kind: 'stale', reason: 'both slot verdicts are recorded for this check cycle' };
};

const repairExecute: StageReducer = (input) =>
  singleAction(standardAction('repair-execute', 'b', 'repair_execute'), input.artifacts.implementation.repaired);

const DRIVEABLE_STAGE_REDUCERS: Readonly<Record<SemanticPromptKey, StageReducer>> = {
  planning_position: planningPosition,
  planning_rebuttal_round1: planningRebuttalRoundOne,
  planning_rebuttal_round2_classify: planningRebuttalRoundTwoClassify,
  planning_rebuttal_round2: planningRebuttalRoundTwo,
  planning_synthesize: planningSynthesize,
  implementation_position: implementationPosition,
  implementation_rebuttal_round1: implementationRebuttalRoundOne,
  implementation_rebuttal_round2_classify: implementationRebuttalRoundTwoClassify,
  implementation_rebuttal_round2: implementationRebuttalRoundTwo,
  implementation_synthesize: implementationSynthesize,
  implementation_approve: implementationApprove,
  fidelity_audit: fidelityAudit,
  fidelity_repair: fidelityRepair,
  implementation_execute: implementationExecute,
  check_review: checkReview,
  repair_execute: repairExecute
};

export function reduceDriveableStage(input: ReducerInput, semanticKey: SemanticPromptKey): ReducerDecision {
  return DRIVEABLE_STAGE_REDUCERS[semanticKey](input);
}
