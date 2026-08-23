#!/usr/bin/env bun

// Staffing roles, not models. `execution-policy.ts` states the policy minimum per semantic step;
// this module applies configuration and risk on top of it and answers two questions the driver asks
// at every dispatch: which role this step runs at, and whether the active rollout tier routes it.
// A concrete model is named only by `orchestrator.model_roles`, which is configuration — nothing
// here, and nothing in `execution-policy.ts`, names a vendor, a model, or a slot-to-vendor binding.

import type { ConfiguredPromptKey } from './execution-policy';
import { EXECUTION_POLICIES, resolveExecutionPolicy } from './execution-policy';
import type {
  IssuesOrchestratorStepOverride,
  ModelEffort,
  ModelRole,
  ModelRoutingTier,
  RunStatusSlot
} from './lifecycle-model';
import { MODEL_EFFORTS, MODEL_ROLES } from './lifecycle-model';

// Ascending capability. Promotion is the maximum over this order, which is what makes "owners may
// promote, never demote" a property of the resolution function rather than a rule callers remember.
const MODEL_ROLE_RANK: Readonly<Record<ModelRole, number>> = { implementer: 0, consultant: 1, judge: 2 };

// The fallback effort per role, used only where the runtime's binding omits one. A binding's own
// effort is the operator's evidence-based statement about the model it names, so it outranks this
// table; a step override outranks both.
export const MODEL_ROLE_DEFAULT_EFFORT: Readonly<Record<ModelRole, ModelEffort>> = {
  judge: 'high',
  consultant: 'medium',
  implementer: 'medium'
};

export function modelRoleRank(modelRole: ModelRole): number {
  return MODEL_ROLE_RANK[modelRole];
}

// `MODEL_EFFORTS` is written in ascending order, so its index is the tier. An escalation that named a
// weaker tier than the dispatch already runs at would be a demotion wearing the escalation's name, so
// the ladder takes the stronger of the two rather than trusting the configuration to be ordered.
export function modelEffortRank(effort: ModelEffort): number {
  return MODEL_EFFORTS.indexOf(effort);
}

export function maxModelEffort(left: ModelEffort, right: ModelEffort): ModelEffort {
  return modelEffortRank(left) >= modelEffortRank(right) ? left : right;
}

export function maxModelRole(left: ModelRole, right: ModelRole): ModelRole {
  return modelRoleRank(left) >= modelRoleRank(right) ? left : right;
}

// Every step the default table already routes implementer, and no other. The plan's downgrade rule —
// legal only on single-owner steps with no cross-check — is enforced by resolution refusing to lower
// any step below its policy minimum, so this set is exactly the set of legally implementer steps.
export const IMPLEMENTER_STEP_KEYS: readonly ConfiguredPromptKey[] = (
  Object.keys(EXECUTION_POLICIES) as ConfiguredPromptKey[]
).filter((key) => EXECUTION_POLICIES[key].modelRole === 'implementer');

// The archive's lesson: a cheap model handed a whole-role remit burns 40-70 calls over a huge
// context and fails more often. An implementer-routed step therefore carries its own narrow remit
// into the dispatched prompt, so the role and the task description can never drift apart.
// One remit for both lanes: the matcher's duty is the same whichever debate produced the tables.
const ALIGN_REMIT =
  'Read the two decision tables, their outside frames, and the seed brief, classify each row pair, and write the alignment artifact. Write no argument, no plan, and no addendum.';

// One remit for all three syntheses: the pane's duty is the same plumbing whichever lane it closes —
// the synthesis judgment itself belongs to the bounded judge child.
const SYNTHESIZE_REMIT =
  'Run the synthesis step: spawn the bounded judgment child with its packet, validate the returned artifact mechanically, and record completion. Author the synthesis yourself only when the funded child attempts are exhausted.';

export const IMPLEMENTER_STEP_REMITS: Readonly<Record<string, string>> = {
  seed_import:
    'Import the named seed through the lifecycle scaffold and record the import token. Author no position and make no planning judgement.',
  implementation_execute:
    'Execute the named target’s authored plan from its context packet, run the verification the policy names, and record status. Author no plan and widen no scope.',
  repair_execute:
    'Fix the recorded findings for the named target, run the focused verification, and record status. Re-judge no verdict and expand no scope.',
  unified_escalation_classify:
    'Read both unified decision tables, Outside Frames, rebuttal addenda, and the alignment census, then record one escalation token. Write no argument, no plan, and no addendum.',
  unified_align: ALIGN_REMIT,
  planning_align: ALIGN_REMIT,
  unified_synthesize: SYNTHESIZE_REMIT,
  planning_synthesize: SYNTHESIZE_REMIT,
  implementation_synthesize: SYNTHESIZE_REMIT,
  planning_rebuttal_round2_classify:
    'Read both planning decision tables, Outside Frames, rebuttal addenda, and the alignment census, then record one classification token. Write no argument, no plan, and no addendum.',
  implementation_rebuttal_round1_classify:
    'Read both implementation decision tables and Outside Frames, then record one convergence token. Write no argument, no plan, and no addendum.',
  implementation_rebuttal_round2_classify:
    'Read both implementation decision tables, Outside Frames, and rebuttal addenda, then record one classification token. Write no argument, no plan, and no addendum.',
  fidelity_audit:
    'Compare the two named plans and record one verdict token. Read no implementation position and no repository code.',
  // Inspector 2 at the `implementer` posture. The seat's lens lives in the check lane text, which the
  // pass reads in full; the remit only fences the role — one review, one verdict, no repair.
  check_review:
    'Review the named target under the check lane contract for your slot and record your findings and one verdict. Repair no code and expand no scope.',
  'merge.execute':
    'Run the merge lane for the named target. Make no code change and no lifecycle judgement of your own.',
  'merge.shared-logic-hold': 'Relay the hold notice for the named target. Take no other action.'
};

export function implementerStepRemit(key: ConfiguredPromptKey): string {
  const remit = IMPLEMENTER_STEP_REMITS[key];
  if (remit === undefined)
    throw new Error(`Expected a narrow remit for implementer step ${key} before routing it to the implementer role`);
  return remit;
}

// Which roles a rollout tier actually routes. `shadow` routes nothing: the recommendation is
// recorded and the dispatch is unchanged.
const ROUTED_ROLES: Readonly<Record<ModelRoutingTier, readonly ModelRole[]>> = {
  shadow: [],
  implementer: ['implementer'],
  consultant: ['implementer', 'consultant'],
  all: MODEL_ROLES
};

export function routesModelRole(tier: ModelRoutingTier, modelRole: ModelRole): boolean {
  return ROUTED_ROLES[tier].includes(modelRole);
}

// The question the driver actually asks: does this tier route this dispatch? A risk promotion raises
// the role above what the configuration asked for, and asking only about the promoted role would
// drop the dispatch out of the routed set exactly when it matters most — the pane would keep
// whatever model it happened to hold for the riskiest pass on the target. So a tier routes a
// dispatch when it routes either the resolved role or the role the dispatch would have run at with
// no promotion: promotion may raise staffing, never reduce how managed the dispatch is.
export function routesResolvedModelRole(tier: ModelRoutingTier, resolved: ResolvedModelRole): boolean {
  return routesModelRole(tier, resolved.modelRole) || routesModelRole(tier, resolved.configuredModelRole);
}

export type ModelRoleSource = 'policy-default' | 'issue-posture' | 'step-override' | 'risk-promotion';

// Where the resolved effort came from. A step override is the operator's statement about this one
// step and outranks the runtime binding; anything else leaves the binding free to supply its own.
export type ModelEffortSource = 'step-override' | 'role-default';

export interface ResolvedModelRole {
  modelRole: ModelRole;
  // The role this dispatch resolved to before any risk promotion — policy minimum, posture, and step
  // override, but not the classifier. Kept beside the resolved role because routing is answered for
  // both: a promotion that is not routed must still be routed when the role it promoted from is.
  configuredModelRole: ModelRole;
  effort: ModelEffort;
  effortSource: ModelEffortSource;
  source: ModelRoleSource;
}

export interface ModelRoleRequest {
  key: ConfiguredPromptKey;
  slot: RunStatusSlot;
  steps?: Record<string, IssuesOrchestratorStepOverride>;
  // The per-issue posture the reducer resolved for this dispatch (W5's `inspector_2`). It raises the
  // slot minimum and never lowers it, so a posture naming a cheaper role than the policy states
  // changes nothing.
  postureRole?: ModelRole;
  // The role the risk classifier promoted this action to, if it promoted at all. Applied after the
  // step override so a risky action is never held down by a configured ceiling. This is the single
  // promotion input: the W6 thermostat (chunk 08) forces `judge` through it rather than through a
  // second path of its own.
  promotedTo?: ModelRole;
}

// The staffing floor for one dispatch: the step's own minimum, lowered only where the policy itself
// declares a per-slot split. An absent slot entry is the step minimum, so nothing is demoted by
// omission.
export function slotModelRoleMinimum(key: ConfiguredPromptKey, slot: RunStatusSlot): ModelRole {
  const policy = resolveExecutionPolicy(key);
  return policy.slotModelRole?.[slot] ?? policy.modelRole;
}

// Precedence: the slot's policy minimum is the floor, the issue posture may raise it, a step override
// may raise it again, and a risk promotion may raise it last. An override that names a role below the
// minimum is rejected at config parse, so this function has no demotion path to guard at dispatch time.
export function resolveModelRole(request: ModelRoleRequest): ResolvedModelRole {
  const override = request.steps?.[request.key]?.[request.slot];
  const ladder = roleLadder(request);
  return {
    modelRole: ladder.resolved,
    configuredModelRole: ladder.configured,
    effort: override?.effort ?? MODEL_ROLE_DEFAULT_EFFORT[ladder.resolved],
    effortSource: override?.effort === undefined ? 'role-default' : 'step-override',
    source: sourceOf(ladder)
  };
}

interface ModelRoleLadder {
  minimum: ModelRole;
  postured: ModelRole;
  configured: ModelRole;
  resolved: ModelRole;
}

// Each rung is the maximum of the one below it and its own input, so every step of the ladder can
// only raise the role. Keeping the rungs is what lets the source be named rather than guessed.
function roleLadder(request: ModelRoleRequest): ModelRoleLadder {
  const minimum = slotModelRoleMinimum(request.key, request.slot);
  const postured = maxModelRole(minimum, request.postureRole ?? minimum);
  const configured = maxModelRole(postured, request.steps?.[request.key]?.[request.slot]?.model_role ?? postured);
  return { minimum, postured, configured, resolved: maxModelRole(configured, request.promotedTo ?? configured) };
}

function sourceOf(ladder: ModelRoleLadder): ModelRoleSource {
  if (ladder.resolved !== ladder.configured) return 'risk-promotion';
  if (ladder.configured !== ladder.postured) return 'step-override';
  return ladder.postured === ladder.minimum ? 'policy-default' : 'issue-posture';
}
