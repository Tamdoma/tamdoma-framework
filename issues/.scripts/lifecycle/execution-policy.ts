#!/usr/bin/env bun

// The semantic step vocabulary and its execution policy live in the lifecycle domain rather than in
// the pair driver: this repo's dispatch prompts carry each pass's context packet inline, and
// `lifecycle-domain-is-independent` (dependency-cruiser) forbids the lifecycle domain from reaching
// into `pair-orchestrator/`. The pair driver re-exports the key unions through
// `pair-orchestrator/diagnostics-boundaries.ts`, so its own vocabulary door is unchanged.

import type { ModelRole, RunStatusSlot } from './lifecycle-model';

export type SemanticPromptKey =
  | 'unified_position'
  | 'unified_rebuttal'
  | 'unified_escalation_classify'
  | 'unified_align'
  | 'unified_synthesize'
  | 'planning_position'
  | 'planning_align'
  | 'planning_rebuttal_round1'
  | 'planning_rebuttal_round2_classify'
  | 'planning_rebuttal_round2'
  | 'planning_synthesize'
  | 'implementation_position'
  | 'implementation_rebuttal_round1_classify'
  | 'implementation_rebuttal_round1'
  | 'implementation_rebuttal_round2_classify'
  | 'implementation_rebuttal_round2'
  | 'implementation_synthesize'
  | 'implementation_approve'
  | 'fidelity_audit'
  | 'fidelity_repair'
  | 'implementation_execute'
  | 'check_review'
  | 'repair_execute';

export type RecoverySemanticPromptKey =
  | 'block_recovery_consult_round_planning'
  | 'block_recovery_consult_round_implementation'
  | 'block_recovery_plan_amendment_planning'
  | 'block_recovery_plan_amendment_implementation';

export type BootstrapSemanticPromptKey = 'seed_import';

export type ConfiguredPromptKey =
  | Exclude<SemanticPromptKey, 'implementation_approve'>
  | BootstrapSemanticPromptKey
  | RecoverySemanticPromptKey
  | 'merge.execute'
  | 'merge.shared-logic-hold';

export type ExecutionRole =
  | 'consultant'
  | 'synthesizer'
  | 'aligner'
  | 'fidelity-auditor'
  | 'fidelity-repairer'
  | 'implementer'
  | 'qa-reviewer'
  | 'code-reviewer'
  | 'repairer'
  | 'merger';

export type ChildRole = 'bounded-qa' | 'bounded-delta-verifier' | 'bounded-judgment';

export interface SemanticExecutionPolicy {
  role: ExecutionRole;
  maxChildren: 0 | 1 | 3;
  allowedChildRoles: readonly ChildRole[];
  childMaySpawn: false;
  retryFullRole: false;
  // The policy minimum for this step. Configuration and the risk classifier may raise it; nothing
  // may lower it, so a step listed here as judge can never be routed to a cheaper role. `role` above
  // is the duty the dispatched session performs; this is the staffing level it performs it at.
  modelRole: ModelRole;
  // The one sanctioned demotion path (W5): a step whose two slots are staffed differently states the
  // cheaper slot's minimum here. It is a declared policy, not a config override — an absent slot
  // entry means the step minimum above, so a slot nobody listed is never lowered by omission.
  slotModelRole?: Partial<Record<RunStatusSlot, ModelRole>>;
  contextBoundaryBefore: boolean;
  contextBoundaryAfter: boolean;
  verificationMode: 'none' | 'focused' | 'affected' | 'full-required';
  // A risk promotion staffs judgment turns, never the whole pass. A step declared exempt is a
  // mechanical turn — executing an authored plan, matching tables, recording a token, merging — and
  // the promote rung of the risk ladder passes over it: the adjudication a fired feature asks for
  // lands on the pass's judgment turns (amendment authoring, review), which already carry judge
  // minimums. Absent means promotable, so a new step is staffed up on risk until someone declares
  // its duty mechanical.
  promotionExempt?: true;
}

const SOLO = {
  maxChildren: 0,
  allowedChildRoles: [],
  childMaySpawn: false,
  retryFullRole: false,
  contextBoundaryBefore: false,
  contextBoundaryAfter: false
} as const;

// One bounded judgment child on a decision pass: the pane hands the child its own context packet,
// the child returns the judgment body, and the pane validates mechanically and writes the artifact.
// The pane never ingests child context, so the expensive judgment multiplies against the packet
// rather than the pane's whole residue.
// Every step whose modelRole is judge or consultant carries this budget (operator ruling
// 2026-08-23, extending the 2026-08-21 routing ruling): such a step dispatches with a subagent-seat
// line ordering the host to spawn the role's seat, and a zero child budget in the same prompt
// contradicts that order — the seat never runs and the host silently performs the judgment on its
// implementer model.
const JUDGMENT_CHILD = {
  maxChildren: 1,
  allowedChildRoles: ['bounded-judgment'],
  childMaySpawn: false,
  retryFullRole: false
} as const;

// `contextBoundaryBefore` / `contextBoundaryAfter` are the single owning list of the lifecycle's
// durable context boundaries. `decideContextPolicy` reads them and holds no boundary list of its
// own: "after" is honoured by clearing before the pane's next dispatch, since a reset can only be
// staged ahead of a prompt.
export const EXECUTION_POLICIES: Readonly<Record<ConfiguredPromptKey, SemanticExecutionPolicy>> = {
  // Importing a seed scaffolds lane files from the seed text; the planning judgment on that seed is
  // the consult phase's own first pass, so the import itself carries the implementer minimum.
  seed_import: { ...SOLO, role: 'consultant', modelRole: 'implementer', verificationMode: 'none' },
  // The unified lane (W8). One position covers recommendation and execution plan, so it carries the
  // combined weight of both split-lane positions and stays at the judge role.
  unified_position: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'judge',
    verificationMode: 'none'
  },
  unified_rebuttal: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'consultant',
    verificationMode: 'none'
  },
  unified_escalation_classify: {
    ...SOLO,
    role: 'consultant',
    modelRole: 'implementer',
    verificationMode: 'none',
    promotionExempt: true
  },
  // The alignment matcher (W2). One mechanical pass over the two decision tables replaces two paid
  // rebuttal passes on the agreeing path, so it declares the implementer role and closes its pane
  // afterwards: what it hands on is `alignment.yaml`, never its own reasoning.
  unified_align: {
    ...SOLO,
    role: 'aligner',
    modelRole: 'implementer',
    contextBoundaryAfter: true,
    verificationMode: 'none',
    promotionExempt: true
  },
  // The one combined brief execution and review both run against — the split lane's two syntheses
  // in one pass, so it keeps the higher of their two boundaries.
  // All three synthesize steps staff the pane at implementer: the synthesis judgment runs in the
  // bounded judge child, and the pane's own pass is spawn-validate-record plumbing. No
  // promotionExempt — the risk ladder may re-staff the pane to judge, and the inline fallback after
  // an exhausted child ladder is exactly the pass that ladder should promote.
  unified_synthesize: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'synthesizer',
    modelRole: 'implementer',
    contextBoundaryAfter: true,
    verificationMode: 'none'
  },
  planning_position: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'judge',
    verificationMode: 'none'
  },
  planning_align: {
    ...SOLO,
    role: 'aligner',
    modelRole: 'implementer',
    contextBoundaryAfter: true,
    verificationMode: 'none',
    promotionExempt: true
  },
  planning_rebuttal_round1: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'consultant',
    verificationMode: 'none'
  },
  planning_rebuttal_round2_classify: {
    ...SOLO,
    role: 'consultant',
    modelRole: 'implementer',
    verificationMode: 'none',
    promotionExempt: true
  },
  planning_rebuttal_round2: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'consultant',
    verificationMode: 'none'
  },
  planning_synthesize: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'synthesizer',
    modelRole: 'implementer',
    contextBoundaryAfter: true,
    verificationMode: 'none'
  },
  implementation_position: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'judge',
    verificationMode: 'none'
  },
  implementation_rebuttal_round1_classify: {
    ...SOLO,
    role: 'consultant',
    modelRole: 'implementer',
    verificationMode: 'none',
    promotionExempt: true
  },
  implementation_rebuttal_round1: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'consultant',
    verificationMode: 'none'
  },
  implementation_rebuttal_round2_classify: {
    ...SOLO,
    role: 'consultant',
    modelRole: 'implementer',
    verificationMode: 'none',
    promotionExempt: true
  },
  implementation_rebuttal_round2: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'consultant',
    verificationMode: 'none'
  },
  implementation_synthesize: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'synthesizer',
    modelRole: 'implementer',
    contextBoundaryAfter: true,
    verificationMode: 'none'
  },
  fidelity_audit: { ...SOLO, role: 'fidelity-auditor', modelRole: 'implementer', verificationMode: 'none' },
  fidelity_repair: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'fidelity-repairer',
    modelRole: 'consultant',
    contextBoundaryAfter: true,
    verificationMode: 'none'
  },
  // Two child roles, one at a time. QA round 1 for a packet is a full-scope `bounded-qa`; every
  // round after a repair is a `bounded-delta-verifier` scoped to the repair diff and the open
  // findings, unless `delta-verifier-packet.ts` escalates the round back to full scope. The budget
  // stays one child per round — `allowedChildRoles` is the vocabulary this step may staff from, not
  // a count.
  implementation_execute: {
    role: 'implementer',
    maxChildren: 1,
    allowedChildRoles: ['bounded-qa', 'bounded-delta-verifier'],
    childMaySpawn: false,
    retryFullRole: false,
    // Supervision of an authored plan is mechanical: the packet states the work, children carry the
    // heavy edits, and the check phase's judge seats are the quality backstop.
    modelRole: 'implementer',
    contextBoundaryBefore: true,
    contextBoundaryAfter: true,
    verificationMode: 'affected',
    // The dominant recovery cost: a promoted target's amended plan re-executes here, and it is
    // mechanical once the amendment exists — it runs exactly as a first execution would, with the
    // check phase's judge seats as the quality backstop.
    promotionExempt: true
  },
  // Permanent dual review (W5), panel-staffed at the first check (O2/D5/D9). Inspector 1 sits on
  // the slot opposite the implementation lane and is never demoted, so the step minimum stays
  // `judge`; its first-`C-ready` pass funds up to three `bounded-judgment` lens children in the one
  // review tab — correctness/concurrency, test adequacy, docs freshness — whose findings the seat
  // merges into one deduplicated repair batch. The implementation-lane slot carries inspector 2,
  // now a delta-only verifier of that batch staffed from `bounded-delta-verifier`; its minimum
  // drops to the implementer role so the seed's `inspector_2` posture can staff it cheaply, and the
  // posture raises that slot back to `judge` — it never removes the seat. The budget is a ceiling
  // per pass: a recheck spends one child, never the panel.
  check_review: {
    ...SOLO,
    maxChildren: 3,
    allowedChildRoles: ['bounded-judgment', 'bounded-delta-verifier'],
    childMaySpawn: false,
    retryFullRole: false,
    role: 'code-reviewer',
    modelRole: 'judge',
    slotModelRole: { b: 'implementer' },
    contextBoundaryBefore: true,
    verificationMode: 'full-required'
  },
  // The one ceiling in this table that is not also the expected spend: a repair verifies itself, and
  // the child is warranted only when a risk trigger fires. `delta-verifier-packet.ts` owns that gate
  // and refuses a brief when none does, so the ordinary C-fix leaves this budget unspent.
  repair_execute: {
    role: 'repairer',
    maxChildren: 1,
    allowedChildRoles: ['bounded-delta-verifier'],
    childMaySpawn: false,
    retryFullRole: false,
    // Applying recorded findings is execution, not adjudication: the findings name what to fix and
    // the re-review re-judges the result. The step stays promotable, so a risky findings history
    // still staffs it up through the one promotion path.
    modelRole: 'implementer',
    contextBoundaryBefore: true,
    contextBoundaryAfter: true,
    verificationMode: 'focused'
  },
  block_recovery_consult_round_planning: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'consultant',
    verificationMode: 'none'
  },
  block_recovery_consult_round_implementation: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'consultant',
    verificationMode: 'none'
  },
  block_recovery_plan_amendment_planning: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'judge',
    verificationMode: 'none'
  },
  block_recovery_plan_amendment_implementation: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: 'consultant',
    modelRole: 'judge',
    verificationMode: 'none'
  },
  'merge.execute': {
    ...SOLO,
    role: 'merger',
    modelRole: 'implementer',
    contextBoundaryAfter: true,
    verificationMode: 'none',
    promotionExempt: true
  },
  'merge.shared-logic-hold': {
    ...SOLO,
    role: 'merger',
    modelRole: 'implementer',
    verificationMode: 'none',
    promotionExempt: true
  }
};

export function resolveExecutionPolicy(key: ConfiguredPromptKey): SemanticExecutionPolicy {
  return EXECUTION_POLICIES[key];
}

export const EXECUTION_POLICY_VERSION = 'execution-policy/v1';

// The wire form the lifecycle dispatch carries for its bounded-child contract (`docs/execution-policy-contract.md`).
// Every value is a property of the semantic key alone — no target, no session, no timestamp — so
// one key renders byte-identical text on every dispatch and a prompt-cache prefix survives it.
// `childMaySpawn` and `retryFullRole` are constants rather than derived values, and they are
// rendered rather than assumed so the block stands on its own.
export function renderExecutionPolicyBlock(policy: SemanticExecutionPolicy): string {
  return `execution-policy ${JSON.stringify({
    version: EXECUTION_POLICY_VERSION,
    role: policy.role,
    maxChildren: policy.maxChildren,
    allowedChildRoles: policy.allowedChildRoles,
    childMaySpawn: policy.childMaySpawn,
    retryFullRole: policy.retryFullRole
  })}`;
}

// Only implementation dispatches receive the packet-lane clarification; repair's bounded child
// budget must not authorize packet-worker children.
export function renderExecutionPolicyScopeNote(key: ConfiguredPromptKey): string | undefined {
  return key === 'implementation_execute'
    ? 'execution-policy-scope This block budgets only lifecycle bounded children (its allowedChildRoles). Packet-lane implementer children spawned through the installed tier-only subagent_spawn API are outside this budget and do not count against maxChildren or allowedChildRoles.'
    : undefined;
}
