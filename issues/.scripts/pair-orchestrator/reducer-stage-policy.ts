#!/usr/bin/env bun

import type { ArtifactAction, ConfiguredPromptKey, SemanticPromptKey } from './diagnostics-boundaries';
import type { DriverRunStatusToken, Slot } from './driver-model';
import type { DriveAction, ReducerDecision, ReducerInput } from './reducer-model';
import { positionsComplete, standardAction } from './reducer-model';

type StageReducer = (input: ReducerInput) => ReducerDecision;

// `named` re-dispatches the slot the run status names even when its artifact is already substantive;
// `chainAfter` marks the warm-chain exception the context policy may spend on this hop.
export interface ParallelStageOptions {
  named?: Slot;
  chainAfter?: ConfiguredPromptKey;
}

export function parallelActions(
  semanticKey: SemanticPromptKey,
  ids: Readonly<Record<Slot, ArtifactAction>>,
  completed: Readonly<Record<Slot, boolean>>,
  options: ParallelStageOptions = {}
): ReducerDecision {
  const actions = (['a', 'b'] as const)
    .filter((slot) => slot === options.named || !completed[slot])
    .map((slot): DriveAction => standardAction(ids[slot], slot, semanticKey, options.chainAfter));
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

// The closed warm-chain list, and the only two shapes in it.
//
// A position dispatched onto a pane that last settled the same position step is a resumed interview:
// the pass stalled on operator answers, the operator answered, and the questions it asked are still
// the pane's own last turn. Nothing else re-dispatches a position onto its own pane.
//
// A round-2 classification that recorded no fork leaves the same slot holding exactly the material
// its synthesis reads next. A configured two-round run forks regardless of the verdict, and a
// one-round run never classifies at all, so neither of those chains.
function chainAfterClassify(
  rounds: ReducerInput['rebuttalRounds'],
  stage: { readonly classificationRecorded: boolean; readonly requiresRoundTwo: boolean },
  classifyKey: 'planning_rebuttal_round2_classify' | 'implementation_rebuttal_round2_classify'
): ConfiguredPromptKey | undefined {
  return rounds === 'auto' && stage.classificationRecorded && !stage.requiresRoundTwo ? classifyKey : undefined;
}

const unifiedPosition: StageReducer = (input) =>
  parallelActions(
    'unified_position',
    { a: 'unified-position-a', b: 'unified-position-b' },
    input.artifacts.unified.positions,
    { named: statusNamedSlot(input.status.next_step), chainAfter: 'unified_position' }
  );

const unifiedRebuttal: StageReducer = (input) =>
  positionsComplete(input.artifacts.unified.positions)
    ? parallelActions(
        'unified_rebuttal',
        { a: 'unified-rebuttal-a', b: 'unified-rebuttal-b' },
        input.artifacts.unified.rebuttal
      )
    : joinRefusal('Unified positions must join before the rebuttal round');

const unifiedEscalationClassify: StageReducer = (input) =>
  positionsComplete(input.artifacts.unified.rebuttal)
    ? singleAction(
        standardAction('unified-escalation-classify', 'a', 'unified_escalation_classify'),
        input.artifacts.unified.escalationRecorded
      )
    : joinRefusal('Unified rebuttals must join before the escalation gate');

// The escalation gate always runs, always on slot A, and a gate that found no fork leaves that pane
// holding exactly what the synthesis reads next — so this chain needs no configuration guard, only
// the verdict.
const unifiedSynthesize: StageReducer = (input) => {
  const unified = input.artifacts.unified;
  if (!unified.escalationRecorded) return joinRefusal('The unified escalation gate must record before synthesis');
  return unified.escalated
    ? joinRefusal('An escalated debate synthesizes through the split lane, not the unified one')
    : singleAction(
        standardAction('unified-synthesize', 'a', 'unified_synthesize', 'unified_escalation_classify'),
        unified.synthesized
      );
};

const planningPosition: StageReducer = (input) =>
  parallelActions(
    'planning_position',
    { a: 'planning-position-a', b: 'planning-position-b' },
    input.artifacts.planning.positions,
    { named: statusNamedSlot(input.status.next_step), chainAfter: 'planning_position' }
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
    ? singleAction(
        standardAction(
          'planning-synthesize',
          'a',
          'planning_synthesize',
          chainAfterClassify(input.rebuttalRounds, planning, 'planning_rebuttal_round2_classify')
        ),
        planning.synthesized
      )
    : joinRefusal('Planning stages must join before synthesis');
};

const implementationPosition: StageReducer = (input) =>
  parallelActions(
    'implementation_position',
    { a: 'implementation-position-a', b: 'implementation-position-b' },
    input.artifacts.implementation.positions,
    { named: statusNamedSlot(input.status.next_step), chainAfter: 'implementation_position' }
  );

// The W7 rebuttal gate. Under `implementation_rebuttal: auto` the synthesizing slot classifies the
// two independent positions for convergence before any rebuttal is dispatched; `not-required` skips
// the round entirely. Under `always` the step is never routed to, so the run status never carries
// the record and no target moves to protocol v4.
const implementationRebuttalGate: StageReducer = (input) =>
  positionsComplete(input.artifacts.implementation.positions)
    ? singleAction(
        standardAction('implementation-rebuttal-round1-classify', 'b', 'implementation_rebuttal_round1_classify'),
        input.artifacts.implementation.rebuttalGateRecorded
      )
    : joinRefusal('Implementation positions must join before the rebuttal gate');

const implementationRebuttalRoundOne: StageReducer = (input) =>
  !positionsComplete(input.artifacts.implementation.positions)
    ? joinRefusal('Implementation positions must join before round-1 rebuttals')
    : input.implementationRebuttalGate === 'auto' && !input.artifacts.implementation.requiresRoundOne
      ? joinRefusal('The implementation rebuttal gate must record a fork before round-1 rebuttals')
      : parallelActions(
          'implementation_rebuttal_round1',
          { a: 'implementation-rebuttal-round1-a', b: 'implementation-rebuttal-round1-b' },
          input.artifacts.implementation.rebuttalRound1
        );

// A gate that recorded no fork skipped round 1 outright, so the same slot's next step is the
// synthesis and it may chain warm off the gate rather than clearing for a step that never ran.
export function implementationRoundOneSkipped(input: ReducerInput): boolean {
  return (
    input.implementationRebuttalGate === 'auto' &&
    input.artifacts.implementation.rebuttalGateRecorded &&
    !input.artifacts.implementation.requiresRoundOne
  );
}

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
  const roundOneSkipped = implementationRoundOneSkipped(input);
  const roundTwoJoined =
    roundOneSkipped ||
    !configuredRoundTwoRequired(input.rebuttalRounds, implementation.requiresRoundTwo) ||
    positionsComplete(implementation.rebuttalRound2);
  return positionsComplete(implementation.positions) &&
    (roundOneSkipped || positionsComplete(implementation.rebuttalRound1)) &&
    roundTwoJoined
    ? singleAction(
        standardAction(
          'implementation-synthesize',
          'b',
          'implementation_synthesize',
          roundOneSkipped
            ? 'implementation_rebuttal_round1_classify'
            : chainAfterClassify(input.rebuttalRounds, implementation, 'implementation_rebuttal_round2_classify')
        ),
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
  unified_position: unifiedPosition,
  unified_rebuttal: unifiedRebuttal,
  unified_escalation_classify: unifiedEscalationClassify,
  unified_synthesize: unifiedSynthesize,
  planning_position: planningPosition,
  planning_rebuttal_round1: planningRebuttalRoundOne,
  planning_rebuttal_round2_classify: planningRebuttalRoundTwoClassify,
  planning_rebuttal_round2: planningRebuttalRoundTwo,
  planning_synthesize: planningSynthesize,
  implementation_position: implementationPosition,
  implementation_rebuttal_round1_classify: implementationRebuttalGate,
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
