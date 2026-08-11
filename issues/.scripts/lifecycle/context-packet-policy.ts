#!/usr/bin/env bun

import type { ConfiguredPromptKey } from './execution-policy';
import type {
  ContextPacketOwner,
  ContextPacketPhaseFolder,
  ContextPacketSlotSection,
  ContextPacketStepKey
} from './context-packet-model';
import type { RunStatusSlot } from './lifecycle-model';

// Pure policy: no filesystem, no process, no I/O. This module is the code form of the consult
// skill's read rules (`skills/consult-issue/lanes/*.md` `## Read Rules`), so a step's permitted
// inputs are enforced by the generator instead of asked of the model.

export interface ContextPacketReadRule {
  // Which phase folder's `plan.md` is the pass's brief. `null` means the pass reads no phase brief.
  phasePlan: ContextPacketPhaseFolder | null;
  // `implementation/` passes additionally read the sibling `planning/plan.md` as inherited context.
  inheritedPlanningPlan: boolean;
  ownSlotSections: readonly ContextPacketSlotSection[];
  peerSlotSections: readonly ContextPacketSlotSection[];
  worktreeDiff: boolean;
}

const INDEPENDENT_POSITION_SECTIONS = [
  '# Position',
  '# Recommended Direction',
  '# Risks',
  '# Simpler Alternative',
  '# Checklist'
] as const satisfies readonly ContextPacketSlotSection[];

const OWNED_CONSULTANT_SECTIONS = [
  ...INDEPENDENT_POSITION_SECTIONS,
  '## Rebuttal Addendum',
  '## Addendum Log'
] as const satisfies readonly ContextPacketSlotSection[];

const NO_SECTIONS: readonly ContextPacketSlotSection[] = [];

// Exhaustive over `ConfiguredPromptKey`: adding a semantic key to the execution-policy table
// compile-fails here until that key states what its pass may read.
export const CONTEXT_PACKET_READ_RULES: Readonly<Record<ConfiguredPromptKey, ContextPacketReadRule>> = {
  // The unified lane debates in the planning folder: `planning/plan.md` is the brief and the two
  // consultant files are the positions the split lane would have read had the issue escalated, so
  // escalation needs no artifact move. There is no sibling planning plan to inherit — the unified
  // synthesis writes the one combined brief to `implementation/plan.md` instead of a second plan.
  unified_position: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  unified_rebuttal: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: INDEPENDENT_POSITION_SECTIONS,
    worktreeDiff: false
  },
  // The escalation gate weighs both sides' whole debate — positions and rebuttal addenda — because
  // what it must find is a decision-level fork that survived the round.
  unified_escalation_classify: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: OWNED_CONSULTANT_SECTIONS,
    worktreeDiff: false
  },
  unified_synthesize: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: OWNED_CONSULTANT_SECTIONS,
    worktreeDiff: false
  },
  // Peer files are forbidden as input to an independent position (`lanes/position.md`).
  planning_position: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  // Round 1 answers the peer's independent position and may not read the peer's rebuttal addendum
  // (`lanes/rebuttal.md`).
  planning_rebuttal_round1: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: INDEPENDENT_POSITION_SECTIONS,
    worktreeDiff: false
  },
  // The synthesizing slot classifies the remaining disagreement from both round-1 responses.
  planning_rebuttal_round2_classify: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: OWNED_CONSULTANT_SECTIONS,
    worktreeDiff: false
  },
  // Round 2 answers the shared frozen fork brief in `plan.md`; the peer's round-2 response is not
  // input, so no peer artifact is emitted at all.
  planning_rebuttal_round2: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  // The synthesis entry gate reads the brief plus both consultant files (`lanes/synthesis.md`).
  planning_synthesize: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: OWNED_CONSULTANT_SECTIONS,
    worktreeDiff: false
  },
  implementation_position: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  // The rebuttal gate compares the two independent positions and nothing else: no rebuttal addendum
  // exists yet, so both sides are read as the positions they are.
  implementation_rebuttal_round1_classify: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: INDEPENDENT_POSITION_SECTIONS,
    peerSlotSections: INDEPENDENT_POSITION_SECTIONS,
    worktreeDiff: false
  },
  implementation_rebuttal_round1: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: INDEPENDENT_POSITION_SECTIONS,
    worktreeDiff: false
  },
  implementation_rebuttal_round2_classify: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: OWNED_CONSULTANT_SECTIONS,
    worktreeDiff: false
  },
  implementation_rebuttal_round2: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  implementation_synthesize: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: OWNED_CONSULTANT_SECTIONS,
    worktreeDiff: false
  },
  // Audit evidence is only the two plans; the peer's implementation position is excluded
  // (`lanes/fidelity-audit.md`). The auditor's own file appears as its write surface only.
  fidelity_audit: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: ['## Fidelity Audit'],
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  // The repairing slot needs the mismatch list the auditing peer recorded, and nothing else of the
  // peer's file.
  fidelity_repair: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: ['## Fidelity Audit'],
    worktreeDiff: false
  },
  implementation_execute: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: true
  },
  check_review: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: true
  },
  repair_execute: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: true
  },
  block_recovery_consult_round_planning: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  block_recovery_consult_round_implementation: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  block_recovery_plan_amendment_planning: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  block_recovery_plan_amendment_implementation: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  },
  // The merge lane acts on run status and the branch, not on phase artifacts.
  'merge.execute': {
    phasePlan: null,
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: true
  },
  'merge.shared-logic-hold': {
    phasePlan: null,
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    worktreeDiff: false
  }
};

export interface ContextPacketStepSpec {
  semanticKey: ConfiguredPromptKey;
  slot: RunStatusSlot | null;
  owner: ContextPacketOwner;
  expectedPostconditions: readonly string[];
}

function consultantPostconditions(section: string, recordKey: string): readonly string[] {
  return [
    `The active slot's own consultant file carries a substantive \`${section}\`.`,
    `One \`status-record\` writes \`${recordKey}\` with the successor derived from live artifacts.`
  ];
}

// The owning slot per step follows `lanes/synthesis.md`: slot A synthesizes `planning/`, slot B
// synthesizes `implementation/`, and the implementation fidelity audit belongs to slot A as the
// non-synthesizing peer.
export const CONTEXT_PACKET_STEPS: Readonly<Record<ContextPacketStepKey, ContextPacketStepSpec>> = {
  'unified.position.a': {
    semanticKey: 'unified_position',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: consultantPostconditions('# Position', 'unified.position.a complete')
  },
  'unified.position.b': {
    semanticKey: 'unified_position',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: consultantPostconditions('# Position', 'unified.position.b complete')
  },
  'unified.rebuttal.a': {
    semanticKey: 'unified_rebuttal',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: consultantPostconditions('## Rebuttal Addendum', 'unified.rebuttal.a complete')
  },
  'unified.rebuttal.b': {
    semanticKey: 'unified_rebuttal',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: consultantPostconditions('## Rebuttal Addendum', 'unified.rebuttal.b complete')
  },
  'unified.escalation.classify': {
    semanticKey: 'unified_escalation_classify',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: [
      'A debate with no decision-level fork continues into the unified synthesis in the same invocation; a real fork leaves the split lane to run and names the fork in the active `plan.md`.',
      'One `status-record` writes `unified.escalation.classify` with `required` or `not-required`.'
    ]
  },
  'unified.synthesize': {
    semanticKey: 'unified_synthesize',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: [
      '`implementation/plan.md` is one combined brief carrying stable `D1..Dn` decision IDs and the execution checklist whose items each cite an active `D`.',
      'The applicable advisory quality standards appear as named execution constraints.',
      'One `status-record` writes `unified.synthesize` with `complete`.'
    ]
  },
  'planning.position.a': {
    semanticKey: 'planning_position',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: consultantPostconditions('# Position', 'planning.position.a complete')
  },
  'planning.position.b': {
    semanticKey: 'planning_position',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: consultantPostconditions('# Position', 'planning.position.b complete')
  },
  'planning.rebuttal.round1.a': {
    semanticKey: 'planning_rebuttal_round1',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: consultantPostconditions('## Rebuttal Addendum', 'planning.rebuttal.round1.a complete')
  },
  'planning.rebuttal.round1.b': {
    semanticKey: 'planning_rebuttal_round1',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: consultantPostconditions('## Rebuttal Addendum', 'planning.rebuttal.round1.b complete')
  },
  'planning.rebuttal.round2.classify': {
    semanticKey: 'planning_rebuttal_round2_classify',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: [
      'No real fork continues into synthesis in the same invocation; a real fork writes `## Frozen Fork Brief - <fork-id>` into the active `plan.md`.',
      'One `status-record` writes `planning.rebuttal.round2.classify` with `required` or `not-required`.'
    ]
  },
  'planning.rebuttal.round2.a': {
    semanticKey: 'planning_rebuttal_round2',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: consultantPostconditions('### Rebuttal Round 2', 'planning.rebuttal.round2.a complete')
  },
  'planning.rebuttal.round2.b': {
    semanticKey: 'planning_rebuttal_round2',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: consultantPostconditions('### Rebuttal Round 2', 'planning.rebuttal.round2.b complete')
  },
  'planning.synthesize': {
    semanticKey: 'planning_synthesize',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: [
      '`planning/plan.md` is one coherent decision brief with stable `D1..Dn` decision IDs.',
      '`## Review Addendum` and `## Addendum Log` survive the rewrite.',
      'One `status-record` writes `planning.synthesize` with `complete`.'
    ]
  },
  'implementation.position.a': {
    semanticKey: 'implementation_position',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: consultantPostconditions('# Position', 'implementation.position.a complete')
  },
  'implementation.position.b': {
    semanticKey: 'implementation_position',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: consultantPostconditions('# Position', 'implementation.position.b complete')
  },
  'implementation.rebuttal.round1.a': {
    semanticKey: 'implementation_rebuttal_round1',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: consultantPostconditions(
      '## Rebuttal Addendum',
      'implementation.rebuttal.round1.a complete'
    )
  },
  'implementation.rebuttal.round1.classify': {
    semanticKey: 'implementation_rebuttal_round1_classify',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: [
      'Convergent positions continue into synthesis in the same invocation; a real fork leaves the rebuttal round to run.',
      'One `status-record` writes `implementation.rebuttal.round1.classify` with `required` or `not-required`.'
    ]
  },
  'implementation.rebuttal.round1.b': {
    semanticKey: 'implementation_rebuttal_round1',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: consultantPostconditions(
      '## Rebuttal Addendum',
      'implementation.rebuttal.round1.b complete'
    )
  },
  'implementation.rebuttal.round2.classify': {
    semanticKey: 'implementation_rebuttal_round2_classify',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: [
      'No real fork continues into synthesis in the same invocation; a real fork writes `## Frozen Fork Brief - <fork-id>` into the active `plan.md`.',
      'One `status-record` writes `implementation.rebuttal.round2.classify` with `required` or `not-required`.'
    ]
  },
  'implementation.rebuttal.round2.a': {
    semanticKey: 'implementation_rebuttal_round2',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: consultantPostconditions(
      '### Rebuttal Round 2',
      'implementation.rebuttal.round2.a complete'
    )
  },
  'implementation.rebuttal.round2.b': {
    semanticKey: 'implementation_rebuttal_round2',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: consultantPostconditions(
      '### Rebuttal Round 2',
      'implementation.rebuttal.round2.b complete'
    )
  },
  'implementation.synthesize': {
    semanticKey: 'implementation_synthesize',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: [
      '`implementation/plan.md` is one execution brief whose executable items each cite an active `D`.',
      'The applicable advisory quality standards appear as named execution constraints.',
      'One `status-record` writes `implementation.synthesize` with `complete`.'
    ]
  },
  'fidelity.audit': {
    semanticKey: 'fidelity_audit',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: [
      "Slot A's `## Fidelity Audit` records the verdict, the audited implementation-plan revision, and the mismatch list.",
      'One `status-record` writes `fidelity.audit` with `faithful` or `drift`.'
    ]
  },
  'fidelity.repair': {
    semanticKey: 'fidelity_repair',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: [
      'Every mismatch the audit listed is repaired in `implementation/plan.md`.',
      'One `status-record` writes `fidelity.repair` with `complete`.'
    ]
  },
  'implementation.execute': {
    semanticKey: 'implementation_execute',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: [
      "The worktree carries the plan's checklist items and its listed verification steps have run.",
      'One `status-record` writes `implementation.execute` with `complete` or `incomplete`.'
    ]
  },
  'check.review': {
    semanticKey: 'check_review',
    slot: null,
    owner: 'review-sequence',
    expectedPostconditions: [
      'Findings are reported severity-ordered against the implementation contract.',
      'One `status-verdict` records the reviewing slot as `merge-ready` or `not-yet-merge-ready`.'
    ]
  },
  'repair.execute': {
    semanticKey: 'repair_execute',
    slot: 'b',
    owner: 'b',
    expectedPostconditions: [
      'The active `## Review Addendum` repair checklist is satisfied in the worktree.',
      'One `status-record` writes `repair.execute` with `complete` or `incomplete`.'
    ]
  },
  'merge.execute': {
    semanticKey: 'merge.execute',
    slot: null,
    owner: 'merger',
    expectedPostconditions: [
      'The issue branch is merged, the issue folder and managed worktree are cleaned up, and the run stores are cleared.'
    ]
  },
  'merge.shared-logic-hold': {
    semanticKey: 'merge.shared-logic-hold',
    slot: null,
    owner: 'merger',
    expectedPostconditions: ['The hold is reported to the operator; no merge is performed.']
  }
};

export function resolveContextPacketStep(stepKey: ContextPacketStepKey): ContextPacketStepSpec {
  return CONTEXT_PACKET_STEPS[stepKey];
}

export function resolveContextPacketReadRule(stepKey: ContextPacketStepKey): ContextPacketReadRule {
  return CONTEXT_PACKET_READ_RULES[CONTEXT_PACKET_STEPS[stepKey].semanticKey];
}

export function peerSlot(slot: RunStatusSlot): RunStatusSlot {
  return slot === 'a' ? 'b' : 'a';
}
