#!/usr/bin/env bun

import type { ConfiguredPromptKey } from './execution-policy';
import type { ContextPacketPhaseFolder, ContextPacketSlotSection } from './context-packet-model';
import type { IssuePhase, RunStatusSlot } from './lifecycle-model';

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
  // The alignment artifact plus the peer claim bodies its contested rows cite. Only a scoped round
  // reads them: they are the rows it must answer and the evidence behind them.
  contestedRows: boolean;
  // The alignment artifact plus the `## Decisions` section `decisions-merge` renders from its agreed
  // rows. Only the coherence judge reads them: agreed content enters its plan by script, so what the
  // judge is left to author is the rulings and the packets.
  mergedDecisions: boolean;
  // The surviving decision-table risks, with fork id and ruling. Only the check review reads them:
  // they are what inspector 1 verifies or refutes on top of its own independent pass.
  riskClaims: boolean;
  // The alignment artifact whole — every row's verdict and response, plus the escalation record.
  // Only a binary classification reads it: the fork census IS the question a classify step answers,
  // and it is the input the two positions' prose was previously being carried to reconstruct.
  alignmentCensus: boolean;
  worktreeDiff: boolean;
}

// What a rule states after the step's observable conditions are applied. The three fields exist here
// rather than in the table because no step key states them: they are refinements of one step's rule
// under a phase and a seat the table cannot see. Everything else defaults, stated once below.
export interface ResolvedContextPacketReadRule extends ContextPacketReadRule {
  // The phase brief the pass receives, whole or by named heading. A recheck receives the prior
  // review's own record instead of the brief it already read in full one cycle ago.
  phasePlanSections: readonly string[] | 'whole-file';
  // Which changed-file list the diff block carries, and with it which paths the configured index is
  // sliced against. `changed-since-recorded` is the delta a recheck is scoped to; the diff's
  // fingerprint and every derived judgement stay on the full observation, so scoping the list
  // narrows what is read, never what the gate covers. The index slice narrows with it rather than
  // being dropped: an empty `indexScopes` instructs the pass to read the whole index, which would
  // make a recheck read more, not less.
  diffScope: 'full' | 'changed-since-recorded';
}

// The active `## Review Addendum` container and the recent `## Addendum Log` lines: the prior
// findings in full plus the repair's own summary of what it changed, which is what
// `check-issue/SKILL.md` `## Delta-Scoped Recheck` names as the recheck's input.
export const RECHECK_PLAN_SECTIONS: readonly string[] = ['## Review Addendum', '## Addendum Log'];

// What a block-recovery pass receives of the plan it amends: the findings thread and the amendment
// log it continues, never the whole brief. The plan artifact still carries its path and whole-file
// hash, so the pass opens the live plan by reference when its amendment asserts about a section this
// slice does not carry — the same shape the bounded-QA brief uses for live surfaces.
export const BLOCK_RECOVERY_PLAN_SECTIONS: readonly string[] = ['## Review Addendum', '## Addendum Log'];

// A block-recovery request refines its semantic key's rule the way a recheck refines the check
// review's: the pass answers one recorded block, so it is handed the plan's addendum thread and the
// worktree delta rather than the brief it was mid-executing when the block opened.
export function resolveBlockRecoveryReadRule(rule: ContextPacketReadRule): ResolvedContextPacketReadRule {
  return { ...rule, phasePlanSections: BLOCK_RECOVERY_PLAN_SECTIONS, diffScope: 'full' };
}

// Which review seat a slot sits in. The lens contracts in `check-issue/SKILL.md` `## Inspector
// Lenses` assign inspector 2 to the implementation-lane slot, and the lifecycle's own statement of
// that slot is `context-packet-steps.ts`'s `implementation.execute`. Passed in rather than imported
// so this module stays free of the step table it is keyed beside.
export type CheckReviewSeat = 'inspector-1' | 'inspector-2';

export type CheckReviewMode = 'first-check' | 'recheck';

export interface CheckReviewShape {
  seat: CheckReviewSeat;
  mode: CheckReviewMode;
}

// A review pass entering at `C-fix` is a recheck: the cycle's findings are already on record and a
// repair has answered them. Every other phase reads the whole change.
export function checkReviewMode(phase: IssuePhase, priorReviewPresent: boolean): CheckReviewMode {
  return phase === 'C-fix' && priorReviewPresent ? 'recheck' : 'first-check';
}

export function checkReviewSeat(slot: RunStatusSlot, implementationLaneSlot: RunStatusSlot): CheckReviewSeat {
  return slot === implementationLaneSlot ? 'inspector-2' : 'inspector-1';
}

// The defaults every step but the check review keeps: the whole brief, the index slice, the whole
// changed-file list.
export function resolveReadRule(
  rule: ContextPacketReadRule,
  shape: CheckReviewShape | undefined
): ResolvedContextPacketReadRule {
  const resolved: ResolvedContextPacketReadRule = { ...rule, phasePlanSections: 'whole-file', diffScope: 'full' };
  if (shape === undefined) return resolved;
  // Delta scoping narrows what the pass is handed, never what it must clear: the merge gate, both
  // slot verdicts, and every open finding are unchanged by this branch. Inspector 2 is delta-scoped
  // at every mode (O2/D9): its lens is a verification of inspector 1's merged repair batch, never a
  // second broad read, so it receives the review addendum thread and the changed-since-recorded
  // slice — and the carried risk claims stay inspector 1's contractual obligation alone. Inspector 1
  // reads broad at the first check and delta-scoped on its own rechecks.
  if (shape.seat === 'inspector-1' && shape.mode === 'first-check') return resolved;
  return {
    ...resolved,
    phasePlanSections: RECHECK_PLAN_SECTIONS,
    inheritedPlanningPlan: false,
    riskClaims: false,
    diffScope: 'changed-since-recorded'
  };
}

// The machine-readable conclusion of a position (W1). It is the whole position input the alignment
// matcher needs and the peer table a scoped rebuttal may read; the contested alignment-row slice and
// its backing claim bodies are attached separately.
const DECISION_SECTIONS = [
  '## Decision Table',
  '## Outside Frame'
] as const satisfies readonly ContextPacketSlotSection[];

const INDEPENDENT_POSITION_SECTIONS = [
  '# Position',
  '# Recommended Direction',
  '# Risks',
  '# Simpler Alternative',
  '# Checklist',
  ...DECISION_SECTIONS
] as const satisfies readonly ContextPacketSlotSection[];

const OWNED_CONSULTANT_SECTIONS = [
  ...INDEPENDENT_POSITION_SECTIONS,
  '## Rebuttal Addendum',
  '## Addendum Log'
] as const satisfies readonly ContextPacketSlotSection[];

const NO_SECTIONS: readonly ContextPacketSlotSection[] = [];

// What a binary classification reads of a position. The step emits one token — `required` or
// `not-required` — over the question "did a decision-level fork survive?", and a fork lives in the
// decision table, the Outside Frame, and the round's rebuttal addendum. The position prose those
// three summarize is argument for a reader who must weigh it; this step must only count it, and the
// alignment census beside it already carries every row's verdict and response.
const CLASSIFY_DEBATE_SECTIONS = [
  ...DECISION_SECTIONS,
  '## Rebuttal Addendum'
] as const satisfies readonly ContextPacketSlotSection[];

// What a recovery consult round reads of its own slot file: the machine-readable conclusions and the
// addendum threads it continues. The position prose those sections summarize is the issue history the
// recovery packet exists to stop re-carrying (`issues/closed/block-recovery-packet-economy.md`).
const BLOCK_RECOVERY_CONSULT_SECTIONS = [
  ...CLASSIFY_DEBATE_SECTIONS,
  '## Addendum Log'
] as const satisfies readonly ContextPacketSlotSection[];

// Exhaustive over `ConfiguredPromptKey`: adding a semantic key to the execution-policy table
// compile-fails here until that key states what its pass may read.
export const CONTEXT_PACKET_READ_RULES: Readonly<Record<ConfiguredPromptKey, ContextPacketReadRule>> = {
  seed_import: {
    phasePlan: null,
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // The unified lane debates in the planning folder: `planning/plan.md` is the brief and the two
  // consultant files are the positions the split lane would have read had the issue escalated, so
  // escalation needs no artifact move. There is no sibling planning plan to inherit — the unified
  // synthesis writes the one combined brief to `implementation/plan.md` instead of a second plan.
  unified_position: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // The matcher reads the two tables and the seed brief, and nothing else: small by packet and cheap
  // by role.
  unified_align: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: DECISION_SECTIONS,
    peerSlotSections: DECISION_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // A scoped round answers contested rows, so the peer artifact is its table, the alignment artifact
  // naming which rows are owed an answer, and the peer claims those rows cite — never its prose
  // (`lanes/rebuttal.md`).
  unified_rebuttal: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: DECISION_SECTIONS,
    contestedRows: true,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // The escalation gate looks for a decision-level fork that survived the round. Its evidence is the
  // alignment census plus both sides' tables and addenda, not both positions whole. Retired from
  // dispatch by W2 — the matcher records escalation — so this rule stands for statuses that still
  // carry the token rather than for a scheduled pass.
  unified_escalation_classify: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: CLASSIFY_DEBATE_SECTIONS,
    peerSlotSections: CLASSIFY_DEBATE_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: true,
    worktreeDiff: false
  },
  // The coherence judge. It reads BOTH whole positions, the alignment artifact, and the merged
  // decisions, and authors only what the merge could not: the rulings and the execution packets.
  unified_synthesize: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: OWNED_CONSULTANT_SECTIONS,
    contestedRows: false,
    mergedDecisions: true,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // Peer files are forbidden as input to an independent position (`lanes/position.md`).
  planning_position: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  planning_align: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: DECISION_SECTIONS,
    peerSlotSections: DECISION_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // Round 1 answers the contested rows of the peer's table against the claims they cite, and may not
  // read the peer's rebuttal addendum (`lanes/rebuttal.md`).
  planning_rebuttal_round1: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: DECISION_SECTIONS,
    contestedRows: true,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // The synthesizing slot classifies the remaining disagreement from both round-1 responses. The
  // alignment census carries each contested row's recorded response, so the two addenda are read
  // against it rather than against both positions whole.
  planning_rebuttal_round2_classify: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: CLASSIFY_DEBATE_SECTIONS,
    peerSlotSections: CLASSIFY_DEBATE_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: true,
    worktreeDiff: false
  },
  // Round 2 answers the shared frozen fork brief in `plan.md`; the peer's round-2 response is not
  // input, so no peer artifact is emitted at all.
  planning_rebuttal_round2: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // The split lane's judge, on the same read rules as the unified one (`lanes/synthesis.md`).
  planning_synthesize: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: OWNED_CONSULTANT_SECTIONS,
    contestedRows: false,
    mergedDecisions: true,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  implementation_position: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // The rebuttal gate compares the two independent positions and nothing else: no rebuttal addendum
  // exists yet, so both sides are read as the conclusions they reached. The implementation folder
  // carries no alignment artifact — the matcher runs in `planning/` on both lanes — so this gate has
  // no census to read and no inherited planning brief to weigh a convergence question against.
  implementation_rebuttal_round1_classify: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: DECISION_SECTIONS,
    peerSlotSections: DECISION_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  implementation_rebuttal_round1: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: INDEPENDENT_POSITION_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // Same shape as the planning round-2 gate, and same absent census: the fork it must find is in the
  // two implementation addenda and the tables they answer.
  implementation_rebuttal_round2_classify: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: CLASSIFY_DEBATE_SECTIONS,
    peerSlotSections: CLASSIFY_DEBATE_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  implementation_rebuttal_round2: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  implementation_synthesize: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: OWNED_CONSULTANT_SECTIONS,
    peerSlotSections: OWNED_CONSULTANT_SECTIONS,
    contestedRows: false,
    mergedDecisions: true,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // Audit evidence is only the two plans; the peer's implementation position is excluded
  // (`lanes/fidelity-audit.md`). The auditor's own file appears as its write surface only.
  fidelity_audit: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: ['## Fidelity Audit'],
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  // The repairing slot needs the mismatch list the auditing peer recorded, and nothing else of the
  // peer's file.
  fidelity_repair: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: true,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: ['## Fidelity Audit'],
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  },
  implementation_execute: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: true
  },
  // Both inspectors read the same packet: the lens contracts are lane text, and a packet that differed
  // by seat would make the two reviews incomparable. `## Risk Claims` is what the debate already
  // recorded about what could go wrong, carried mechanically.
  check_review: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: true,
    alignmentCensus: false,
    worktreeDiff: true
  },
  repair_execute: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: true
  },
  // The four recovery routes share one economy: the block report rides the packet, the worktree diff
  // is the delta grounding the block's evidence points into, and no rule re-carries the inherited
  // planning plan — the amendment answers one recorded block, not the whole debate. The plan slice is
  // route-resolved by `resolveBlockRecoveryReadRule`.
  block_recovery_consult_round_planning: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: BLOCK_RECOVERY_CONSULT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: true
  },
  block_recovery_consult_round_implementation: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: BLOCK_RECOVERY_CONSULT_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: true
  },
  block_recovery_plan_amendment_planning: {
    phasePlan: 'planning',
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: true
  },
  block_recovery_plan_amendment_implementation: {
    phasePlan: 'implementation',
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: true
  },
  // The merge lane acts on run status and the branch, not on phase artifacts.
  'merge.execute': {
    phasePlan: null,
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: true
  },
  'merge.shared-logic-hold': {
    phasePlan: null,
    inheritedPlanningPlan: false,
    ownSlotSections: NO_SECTIONS,
    peerSlotSections: NO_SECTIONS,
    contestedRows: false,
    mergedDecisions: false,
    riskClaims: false,
    alignmentCensus: false,
    worktreeDiff: false
  }
};

export function peerSlot(slot: RunStatusSlot): RunStatusSlot {
  return slot === 'a' ? 'b' : 'a';
}
