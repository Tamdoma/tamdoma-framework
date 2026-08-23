#!/usr/bin/env bun

import type { ConfiguredPromptKey } from './execution-policy';
import type { ContextPacketOwner, ContextPacketStepKey } from './context-packet-model';
import type { RunStatusSlot } from './lifecycle-model';
import type { ContextPacketReadRule } from './context-packet-policy';
import { CONTEXT_PACKET_READ_RULES } from './context-packet-policy';

// The dispatchable steps and what each one owes when it closes. Read restrictions are keyed by
// semantic key and live in `context-packet-policy.ts`; this table is keyed by step, because owner,
// slot, and postconditions are properties of the dispatched step rather than of its prompt.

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

// Both lanes debate in `planning/`, so both matchers write the one alignment artifact there.
function alignmentPostconditions(recordKey: string, values: string): readonly string[] {
  return [
    '`planning/alignment.yaml` classifies every row pair as `agree`, `conflict`, or `unmatched`, cites the source fork ids, and states an escalation verdict with its reason.',
    `One \`status-record\` writes \`${recordKey}\` with \`${values}\`.`
  ];
}

// The owning slot per step follows `lanes/synthesis.md`: slot A synthesizes `planning/`, slot B
// synthesizes `implementation/`, and the retired implementation fidelity audit belonged to slot A
// as the non-synthesizing peer.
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
  'unified.align': {
    semanticKey: 'unified_align',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: alignmentPostconditions('unified.align', 'agree`, `contested`, or `split')
  },
  'unified.synthesize': {
    semanticKey: 'unified_synthesize',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: [
      '`implementation/plan.md` is one combined brief carrying stable `D1..Dn` decision IDs and `## Execution Packets`, each citing an active `D`.',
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
  'planning.align': {
    semanticKey: 'planning_align',
    slot: 'a',
    owner: 'a',
    expectedPostconditions: alignmentPostconditions('planning.align', 'agree` or `contested')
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
      '`planning/plan.md` is one coherent decision brief with stable `D1..Dn` decision IDs and `## Execution Packets`, each citing an active `D`.',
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
      '`implementation/plan.md` is one execution brief carrying `## Execution Packets`, each citing an active `D`.',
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
