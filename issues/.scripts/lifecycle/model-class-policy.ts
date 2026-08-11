#!/usr/bin/env bun

// Capability classes, not models. `execution-policy.ts` states the policy minimum per semantic step;
// this module applies configuration and risk on top of it and answers two questions the driver asks
// at every dispatch: which class this step runs at, and whether the active rollout tier routes it.
// A concrete model is named only by `orchestrator.model_classes`, which is configuration — nothing
// here, and nothing in `execution-policy.ts`, names a vendor, a model, or a slot-to-vendor binding.

import type { ConfiguredPromptKey, ExecutionRole } from './execution-policy';
import { EXECUTION_POLICIES, resolveExecutionPolicy } from './execution-policy';
import type {
  IssuesOrchestratorStepOverride,
  ModelClass,
  ModelEffort,
  ModelRoutingTier,
  RunStatusSlot
} from './lifecycle-model';
import { MODEL_CLASSES } from './lifecycle-model';

// Ascending capability. Promotion is the maximum over this order, which is what makes "owners may
// promote, never demote" a property of the resolution function rather than a rule callers remember.
const MODEL_CLASS_RANK: Readonly<Record<ModelClass, number>> = { mechanical: 0, standard: 1, critical: 2 };

// The plan's recommended tiering, expressed once: high effort on the critical class, medium on the
// standard class, low on the mechanical class. A step override may state a different effort.
const MODEL_CLASS_DEFAULT_EFFORT: Readonly<Record<ModelClass, ModelEffort>> = {
  critical: 'high',
  standard: 'medium',
  mechanical: 'low'
};

export function modelClassRank(modelClass: ModelClass): number {
  return MODEL_CLASS_RANK[modelClass];
}

export function maxModelClass(left: ModelClass, right: ModelClass): ModelClass {
  return modelClassRank(left) >= modelClassRank(right) ? left : right;
}

// Every step the default table already routes mechanical, and no other. The plan's downgrade rule —
// legal only on single-owner steps with no cross-check — is enforced by resolution refusing to lower
// any step below its policy minimum, so this set is exactly the set of legally mechanical steps.
export const MECHANICAL_STEP_KEYS: readonly ConfiguredPromptKey[] = (
  Object.keys(EXECUTION_POLICIES) as ConfiguredPromptKey[]
).filter((key) => EXECUTION_POLICIES[key].modelClass === 'mechanical');

// Debate and verification steps: two independent takes are the whole point, so the two slots must
// sit on different model families. Derived rather than listed so a new key inherits the guard from
// the role and class it declares instead of from a list somebody has to remember to extend.
const DEBATE_ROLES: readonly ExecutionRole[] = ['consultant', 'synthesizer', 'code-reviewer'];

export const CROSS_VENDOR_GUARDED_KEYS: readonly ConfiguredPromptKey[] = (
  Object.keys(EXECUTION_POLICIES) as ConfiguredPromptKey[]
).filter((key) => {
  const policy = EXECUTION_POLICIES[key];
  return policy.modelClass !== 'mechanical' && DEBATE_ROLES.includes(policy.role);
});

// The archive's lesson: a cheap model handed a whole-role remit burns 40-70 calls over a huge
// context and fails more often. A mechanical-routed step therefore carries its own narrow remit into
// the dispatched prompt, so the class and the task description can never drift apart.
export const MECHANICAL_STEP_REMITS: Readonly<Record<string, string>> = {
  unified_escalation_classify:
    'Read both unified positions and their rebuttal addenda and record one escalation token. Write no argument, no plan, and no addendum.',
  planning_rebuttal_round2_classify:
    'Read the two planning positions and record one classification token. Write no argument, no plan, and no addendum.',
  implementation_rebuttal_round1_classify:
    'Read the two implementation positions and record one convergence token. Write no argument, no plan, and no addendum.',
  implementation_rebuttal_round2_classify:
    'Read the two implementation positions and record one classification token. Write no argument, no plan, and no addendum.',
  fidelity_audit:
    'Compare the two named plans and record one verdict token. Read no implementation position and no repository code.',
  'merge.execute':
    'Run the merge lane for the named target. Make no code change and no lifecycle judgement of your own.',
  'merge.shared-logic-hold': 'Relay the hold notice for the named target. Take no other action.'
};

export function mechanicalStepRemit(key: ConfiguredPromptKey): string {
  const remit = MECHANICAL_STEP_REMITS[key];
  if (remit === undefined)
    throw new Error(`Expected a narrow remit for mechanical step ${key} before routing it to the mechanical class`);
  return remit;
}

// Which classes a rollout tier actually routes. `shadow` routes nothing: the recommendation is
// recorded and the dispatch is unchanged.
const ROUTED_CLASSES: Readonly<Record<ModelRoutingTier, readonly ModelClass[]>> = {
  shadow: [],
  mechanical: ['mechanical'],
  standard: ['mechanical', 'standard'],
  all: MODEL_CLASSES
};

export function routesModelClass(tier: ModelRoutingTier, modelClass: ModelClass): boolean {
  return ROUTED_CLASSES[tier].includes(modelClass);
}

export type ModelClassSource = 'policy-default' | 'step-override' | 'risk-promotion';

export interface ResolvedModelClass {
  modelClass: ModelClass;
  effort: ModelEffort;
  source: ModelClassSource;
}

export interface ModelClassRequest {
  key: ConfiguredPromptKey;
  slot: RunStatusSlot;
  steps?: Record<string, IssuesOrchestratorStepOverride>;
  // The class the risk classifier promoted this action to, if it promoted at all. Applied after the
  // step override so a risky action is never held down by a configured ceiling.
  promotedTo?: ModelClass;
}

// Precedence: the policy minimum is the floor, a step override may raise it, and a risk promotion may
// raise it again. An override that names a class below the minimum is rejected at config parse, so
// this function has no demotion path to guard at dispatch time.
export function resolveModelClass(request: ModelClassRequest): ResolvedModelClass {
  const minimum = resolveExecutionPolicy(request.key).modelClass;
  const override = request.steps?.[request.key]?.[request.slot];
  const configured = maxModelClass(minimum, override?.model_class ?? minimum);
  const modelClass = maxModelClass(configured, request.promotedTo ?? configured);
  return {
    modelClass,
    effort: override?.effort ?? MODEL_CLASS_DEFAULT_EFFORT[modelClass],
    source: sourceOf(minimum, configured, modelClass)
  };
}

function sourceOf(minimum: ModelClass, configured: ModelClass, resolved: ModelClass): ModelClassSource {
  if (resolved !== configured) return 'risk-promotion';
  return configured === minimum ? 'policy-default' : 'step-override';
}
