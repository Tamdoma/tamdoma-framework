#!/usr/bin/env bun

import type { ArtifactAction, ConfiguredPromptKey, SemanticPromptKey } from './diagnostics-boundaries';
import type { BlockSourceStep, DriverRunStatusToken, Slot } from './driver-model';
import type { ModelRole } from '../lifecycle';
import { resolveIssueInspectorRole } from '../lifecycle';
import type { BlockOpenedEvent, BlockResolvedEvent } from './lifecycle-boundary-model';
import type { DriveAction, ReducerDecision, ReducerInput } from './reducer-model';
import { ACTION_SPECS, positionsComplete, standardAction } from './reducer-model';

// The implementation lane's slot, read off the step that owns the lane rather than written down a
// second time. Inspector 1 is the slot opposite it and inspector 2 is the lane's own slot (W5,
// invariant 2) — a slot assignment, never a vendor or family check.
function implementationLaneSlot(): Slot {
  const owner = ACTION_SPECS.implementation_execute.owner;
  if (owner !== 'a' && owner !== 'b') throw new Error(`Expected implementation_execute to own one slot, got ${owner}`);
  return owner;
}

// Inspector 2 IS the implementation lane's slot, so it has no constant of its own — the identity is
// the rule, and a second name for it would be a second thing to keep true.
export const IMPLEMENTATION_LANE_SLOT: Slot = implementationLaneSlot();

export const INSPECTOR_1_SLOT: Slot = IMPLEMENTATION_LANE_SLOT === 'a' ? 'b' : 'a';

// The posture a dispatched action carries, where its step has one. Read at the dispatch, which is
// the only place that knows both the action and the pane it is about to be submitted to.
export function actionPostureRole(action: DriveAction): ModelRole | undefined {
  return action.kind === 'standard' ? action.postureRole : undefined;
}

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

const unifiedAlign: StageReducer = (input) =>
  positionsComplete(input.artifacts.unified.positions)
    ? singleAction(standardAction('unified-align', 'a', 'unified_align'), input.artifacts.unified.aligned)
    : joinRefusal('Unified positions must join before the alignment matcher');

// The scoped round. It runs on a contested alignment and on no other evidence: an `agree` verdict is
// the one positive record that buys the skip, and an absent or refused artifact leaves the round
// owed. Both slots chain warm off their own position where the pane still holds it — the matcher's
// context boundary means only the non-matching slot's pane ever does.
const unifiedRebuttal: StageReducer = (input) => {
  if (!positionsComplete(input.artifacts.unified.positions))
    return joinRefusal('Unified positions must join before the rebuttal round');
  return input.artifacts.unified.contested
    ? parallelActions(
        'unified_rebuttal',
        { a: 'unified-rebuttal-a', b: 'unified-rebuttal-b' },
        input.artifacts.unified.rebuttal
      )
    : joinRefusal('The unified alignment matcher must record a contested row before the rebuttal round');
};

// Retired from dispatch by W2: `unified.align` records escalation, so nothing routes here and the
// gate is never scheduled. The record key stays parseable in statuses that already carry it; a
// target still pointing at this token needs an operator re-point, not a dispatch.
const unifiedEscalationClassify: StageReducer = () =>
  joinRefusal('The unified escalation gate is retired; the alignment matcher records escalation');

// The alignment matcher always runs, always on slot A, and closes its pane behind it, so the
// synthesis starts fresh whichever path reached it. Statuses that recorded the retired escalation
// gate still satisfy the precondition it stood for.
const unifiedSynthesize: StageReducer = (input) => {
  const unified = input.artifacts.unified;
  if (unified.escalated)
    return joinRefusal('An escalated debate synthesizes through the split lane, not the unified one');
  if (!unified.aligned && !unified.escalationRecorded)
    return joinRefusal('The unified alignment matcher must record before synthesis');
  return (
    unansweredAlignmentRefusal(input) ??
    singleAction(standardAction('unified-synthesize', 'a', 'unified_synthesize'), unified.synthesized)
  );
};

// The unmatched-row forcing rule. An unmatched row the peer never answered is a decision one slot
// made and the other never saw, so the synthesis that would absorb it silently is refused by name.
function unansweredAlignmentRefusal(input: ReducerInput): ReducerDecision | undefined {
  const unanswered = input.artifacts.alignment.unansweredRowIds;
  return unanswered.length === 0
    ? undefined
    : joinRefusal(`Unmatched alignment row(s) ${unanswered.join(', ')} must record adopt, contest, or out-of-scope`);
}

const planningPosition: StageReducer = (input) =>
  parallelActions(
    'planning_position',
    { a: 'planning-position-a', b: 'planning-position-b' },
    input.artifacts.planning.positions,
    { named: statusNamedSlot(input.status.next_step), chainAfter: 'planning_position' }
  );

const planningAlign: StageReducer = (input) =>
  positionsComplete(input.artifacts.planning.positions)
    ? singleAction(standardAction('planning-align', 'a', 'planning_align'), input.artifacts.planning.aligned)
    : joinRefusal('Planning positions must join before the alignment matcher');

const planningRebuttalRoundOne: StageReducer = (input) => {
  if (!positionsComplete(input.artifacts.planning.positions))
    return joinRefusal('Planning positions must join before round-1 rebuttals');
  return input.artifacts.planning.contested
    ? parallelActions(
        'planning_rebuttal_round1',
        { a: 'planning-rebuttal-round1-a', b: 'planning-rebuttal-round1-b' },
        input.artifacts.planning.rebuttalRound1
      )
    : joinRefusal('The planning alignment matcher must record a contested row before round-1 rebuttals');
};

// The classification the alignment artifact already made. A round-2 gate asks whether a
// decision-level fork survived round 1, and where every contested row is an unmatched row carrying a
// recorded response the artifact answers that mechanically. Offered only for a classification not
// already recorded, so a rerun after the write reduces to `stale` exactly as a dispatched one does.
function derivedPlanningRoundTwoClassification(input: ReducerInput): ReducerDecision | undefined {
  if (input.artifacts.planning.classificationRecorded) return undefined;
  const derivation = input.artifacts.alignment.roundDerivation;
  if (derivation.outcome !== 'derived') return undefined;
  return {
    kind: 'derived-record',
    recordKey: 'planning.rebuttal.round2.classify',
    recordValue: derivation.verdict,
    nextStep: derivation.verdict === 'required' ? 'planning.rebuttal.round2.a' : 'planning.synthesize',
    semanticKey: 'planning_rebuttal_round2_classify',
    slot: 'a',
    reason: derivation.reason
  };
}

const planningRebuttalRoundTwoClassify: StageReducer = (input) =>
  input.rebuttalRounds !== 1 && positionsComplete(input.artifacts.planning.rebuttalRound1)
    ? (derivedPlanningRoundTwoClassification(input) ??
      singleAction(
        standardAction('planning-rebuttal-round2-classify', 'a', 'planning_rebuttal_round2_classify'),
        input.artifacts.planning.classificationRecorded
      ))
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
  const roundOneSkipped = planning.agreed;
  const roundTwoJoined =
    roundOneSkipped ||
    !configuredRoundTwoRequired(input.rebuttalRounds, planning.requiresRoundTwo) ||
    positionsComplete(planning.rebuttalRound2);
  const unanswered = unansweredAlignmentRefusal(input);
  if (unanswered !== undefined) return unanswered;
  return positionsComplete(planning.positions) &&
    (roundOneSkipped || positionsComplete(planning.rebuttalRound1)) &&
    roundTwoJoined
    ? singleAction(
        standardAction(
          'planning-synthesize',
          'a',
          'planning_synthesize',
          roundOneSkipped
            ? undefined
            : chainAfterClassify(input.rebuttalRounds, planning, 'planning_rebuttal_round2_classify')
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

function implementationSynthesisJoined(input: ReducerInput, roundOneSkipped: boolean): boolean {
  const implementation = input.artifacts.implementation;
  const roundTwoJoined =
    roundOneSkipped ||
    !configuredRoundTwoRequired(input.rebuttalRounds, implementation.requiresRoundTwo) ||
    positionsComplete(implementation.rebuttalRound2);
  return (
    positionsComplete(implementation.positions) &&
    (roundOneSkipped || positionsComplete(implementation.rebuttalRound1)) &&
    roundTwoJoined
  );
}

const implementationSynthesize: StageReducer = (input) => {
  const implementation = input.artifacts.implementation;
  const roundOneSkipped = implementationRoundOneSkipped(input);
  if (!implementationSynthesisJoined(input, roundOneSkipped))
    return joinRefusal('Implementation stages must join before synthesis');
  const synthesized = implementation.synthesized && !input.artifacts.fidelity.repaired;
  if (synthesized && input.status.next_step === 'implementation.synthesize') {
    return derivedImplementationSynthesisCompletion(input);
  }
  return singleAction(
    standardAction(
      'implementation-synthesize',
      'b',
      'implementation_synthesize',
      roundOneSkipped
        ? 'implementation_rebuttal_round1_classify'
        : chainAfterClassify(input.rebuttalRounds, implementation, 'implementation_rebuttal_round2_classify')
    ),
    synthesized
  );
};

// The amendment-resume completion. A resolved plan amendment re-names `implementation.synthesize`
// after invalidating its record, but a converged unified debate still reads as synthesized through
// the `unified.synthesize` substitution, so the dispatch is refused as substantive while the run
// status keeps naming the step — a silent freeze. The amendment already rewrote the plan, so the
// record it owes is derived without a model turn and the target returns where the store's canonical
// successor sends it: the resolved block's source step, else the configured synthesis gate.
function derivedImplementationSynthesisCompletion(input: ReducerInput): ReducerDecision {
  return {
    kind: 'derived-record',
    recordKey: 'implementation.synthesize',
    recordValue: 'complete',
    nextStep:
      latestAmendmentRecoverySourceStep(input.status) ??
      (input.implementationSynthGate === 'auto' ? 'implementation.execute' : 'implementation.approve'),
    semanticKey: 'implementation_synthesize',
    slot: 'b',
    reason: 'the run status names implementation.synthesize while the synthesis is already substantive'
  };
}

// Mirrors the lifecycle's `latestAmendmentRecovery` reduction: the last resolution that is not
// `resume-source`, `house-rule-debt`, or `environmental-preflight-cleared` is a plan amendment, and
// its opening names the step the target returns to.
function latestAmendmentRecoverySourceStep(status: ReducerInput['status']): BlockSourceStep | undefined {
  if (status.kind !== 'versioned-v3') return undefined;
  const amendments = status.blocked.events.filter(
    (event): event is BlockResolvedEvent =>
      event.event === 'resolved' &&
      event.resolution_action !== 'resume-source' &&
      event.resolution_action !== 'house-rule-debt' &&
      event.resolution_action !== 'environmental-preflight-cleared'
  );
  const latest = amendments[amendments.length - 1];
  if (latest === undefined) return undefined;
  return status.blocked.events.find(
    (event): event is BlockOpenedEvent => event.event === 'opened' && event.block_id === latest.block_id
  )?.source_step;
}

const implementationApprove: StageReducer = () => ({
  kind: 'operator-gate',
  reason: 'implementation approval is held by the configured implementation-synthesis gate'
});

// Retired from dispatch by W3, on both lanes. Agreed content now enters the plan by script and the
// judge reads both positions whole, so the plan-to-plan drift the audit policed has no authoring step
// left to occur in. Both record keys stay parseable in statuses that already carry them; a target
// still pointing at either token needs an operator re-point, not a dispatch.
const fidelityAudit: StageReducer = () =>
  joinRefusal('The fidelity audit is retired; the judge reads both positions and the script-merged decisions');

const fidelityRepair: StageReducer = () =>
  joinRefusal('The fidelity repair is retired with the audit that used to schedule it');

const implementationExecute: StageReducer = (input) =>
  singleAction(
    standardAction('implementation-execute', 'b', 'implementation_execute'),
    input.artifacts.implementation.executed
  );

// Permanent dual review (W5), serialized by O2/D9: inspector 1 — the slot opposite the
// implementation lane — reviews broad first, running the lens panel at the first check, and
// inspector 2 dispatches only after inspector 1's merge verdict is recorded, because its lens is a
// delta-only verification of inspector 1's merged repair batch rather than a second broad read.
// Inspector 1 carries no posture and so resolves at the step minimum, which is `judge`; inspector 2
// carries the issue's `inspector_2` posture, which raises its slot's cheaper policy minimum back to
// `judge` when the seed asked for the strong lens. A legacy state without the field resolves to
// `judge`, the fail-closed default.
const checkReview: StageReducer = (input) => {
  const verdicts = input.status.merge_verdicts;
  if (verdicts?.[INSPECTOR_1_SLOT] === undefined) {
    return {
      kind: 'dispatch',
      actions: [standardAction(`check-review-${INSPECTOR_1_SLOT}`, INSPECTOR_1_SLOT, 'check_review')]
    };
  }
  if (verdicts[IMPLEMENTATION_LANE_SLOT] === undefined) {
    const inspectorTwo: DriveAction = {
      ...standardAction(`check-review-${IMPLEMENTATION_LANE_SLOT}`, IMPLEMENTATION_LANE_SLOT, 'check_review'),
      postureRole: resolveIssueInspectorRole(input.inspector2)
    };
    return { kind: 'dispatch', actions: [inspectorTwo] };
  }
  return { kind: 'stale', reason: 'both slot verdicts are recorded for this check cycle' };
};

const repairExecute: StageReducer = (input) =>
  singleAction(standardAction('repair-execute', 'b', 'repair_execute'), input.artifacts.implementation.repaired);

const DRIVEABLE_STAGE_REDUCERS: Readonly<Record<SemanticPromptKey, StageReducer>> = {
  unified_position: unifiedPosition,
  unified_align: unifiedAlign,
  unified_rebuttal: unifiedRebuttal,
  unified_escalation_classify: unifiedEscalationClassify,
  unified_synthesize: unifiedSynthesize,
  planning_position: planningPosition,
  planning_align: planningAlign,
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
