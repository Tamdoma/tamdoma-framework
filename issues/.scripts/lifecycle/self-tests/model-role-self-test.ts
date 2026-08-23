#!/usr/bin/env bun

import type { ConfiguredPromptKey } from '../execution-policy';
import { EXECUTION_POLICIES, resolveExecutionPolicy } from '../execution-policy';
import type { RunStatusSlot } from '../lifecycle-model';
import { MODEL_EFFORTS, MODEL_ROLES, MODEL_ROUTING_TIERS } from '../lifecycle-model';
import {
  IMPLEMENTER_STEP_KEYS,
  implementerStepRemit,
  maxModelRole,
  modelRoleRank,
  resolveModelRole,
  routesModelRole,
  routesResolvedModelRole,
  slotModelRoleMinimum
} from '../model-role-policy';
import { classifyModelRoleRisk, modelRoleRiskFeatures } from '../model-risk-classifier';
import { runModelRiskResponseSelfTests } from './model-risk-response-self-test';
import { runModelRoleConfigSelfTests } from './model-role-config-self-test';
import { assert } from '../repository-discovery';

const SLOTS: readonly RunStatusSlot[] = ['a', 'b'];

const CONFIGURED_KEYS = Object.keys(EXECUTION_POLICIES) as ConfiguredPromptKey[];

export function runModelRoleSelfTests(): void {
  runVocabularySelfTests();
  runPromotedRoutingSelfTests();
  runResolutionSelfTests();
  runRiskClassifierSelfTests();
  runModelRiskResponseSelfTests();
  runModelRoleConfigSelfTests();
}

function runVocabularySelfTests(): void {
  assert(
    modelRoleRank('implementer') < modelRoleRank('consultant') && modelRoleRank('consultant') < modelRoleRank('judge'),
    'expected the staffing roles to be ordered implementer < consultant < judge'
  );
  MODEL_ROLES.forEach((left) =>
    MODEL_ROLES.forEach((right) =>
      assert(
        modelRoleRank(maxModelRole(left, right)) === Math.max(modelRoleRank(left), modelRoleRank(right)),
        `expected maxModelRole(${left}, ${right}) to be the stronger role`
      )
    )
  );
  // Shadow is the default state after this chunk: it routes nothing at all.
  MODEL_ROLES.forEach((modelRole) =>
    assert(!routesModelRole('shadow', modelRole), `expected the shadow tier to route no ${modelRole} step`)
  );
  assert(
    routesModelRole('implementer', 'implementer') &&
      !routesModelRole('implementer', 'consultant') &&
      routesModelRole('consultant', 'consultant') &&
      !routesModelRole('consultant', 'judge') &&
      MODEL_ROLES.every((modelRole) => routesModelRole('all', modelRole)),
    'expected each rollout tier to route its own role and every cheaper one'
  );
  assert(MODEL_ROUTING_TIERS[0] === 'shadow', 'expected shadow to be the first rollout tier');
  // The effort vocabulary the current bindings need: the implementer binding runs at `max`, and
  // `xhigh` sits between it and `high`.
  assert(
    MODEL_EFFORTS.includes('xhigh') && MODEL_EFFORTS.includes('max'),
    `expected the effort vocabulary to carry xhigh and max, got ${MODEL_EFFORTS.join(', ')}`
  );
  // The initial staffing the plan names, read straight off the default table.
  const expectedImplementer: readonly ConfiguredPromptKey[] = [
    'seed_import',
    'implementation_execute',
    'repair_execute',
    'unified_escalation_classify',
    'unified_align',
    'unified_synthesize',
    'planning_align',
    'planning_rebuttal_round2_classify',
    'planning_synthesize',
    'implementation_rebuttal_round1_classify',
    'implementation_rebuttal_round2_classify',
    'implementation_synthesize',
    'fidelity_audit',
    'merge.execute',
    'merge.shared-logic-hold'
  ];
  assert(
    IMPLEMENTER_STEP_KEYS.length === expectedImplementer.length &&
      expectedImplementer.every((key) => IMPLEMENTER_STEP_KEYS.includes(key)),
    `expected only the single-owner steps to default implementer, got ${IMPLEMENTER_STEP_KEYS.join(', ')}`
  );
  // Never a whole-role remit on the cheap role: every legally implementer step states its own.
  IMPLEMENTER_STEP_KEYS.forEach((key) =>
    assert(implementerStepRemit(key).length > 0, `expected ${key} to state a narrow implementer remit`)
  );
}

// The correctness rule the overnight run exposed: a tier that routes a dispatch's configured role
// must keep routing it after the risk classifier promotes it. `check_review` slot b is the live
// instance — its policy minimum is the implementer role, so tier `implementer` routes it, and a
// promotion to judge would otherwise drop it out of the routed set and leave the riskiest review on
// whatever model the pane happened to hold.
function runPromotedRoutingSelfTests(): void {
  const promotedRoutedBase = resolveModelRole({ key: 'check_review', slot: 'b', promotedTo: 'judge' });
  assert(
    promotedRoutedBase.modelRole === 'judge' && promotedRoutedBase.configuredModelRole === 'implementer',
    'expected the resolution to carry the pre-promotion role beside the promoted one'
  );
  assert(
    routesResolvedModelRole('implementer', promotedRoutedBase),
    'expected a promotion of a routed base role to stay routed at the implementer tier'
  );
  assert(
    !routesModelRole('implementer', promotedRoutedBase.modelRole),
    'expected the promoted role alone not to be routed, which is what made this a defect'
  );
  // The other half of the rule: routing follows the dispatch, not the promotion. A base role the
  // tier never routed stays unrouted, so a promotion cannot widen a tier either.
  const promotedUnroutedBase = resolveModelRole({ key: 'fidelity_repair', slot: 'b', promotedTo: 'judge' });
  assert(
    promotedUnroutedBase.configuredModelRole === 'consultant' &&
      !routesResolvedModelRole('implementer', promotedUnroutedBase),
    'expected an unrouted base role to stay unrouted after promotion'
  );
  assert(
    routesResolvedModelRole('consultant', promotedUnroutedBase) &&
      MODEL_ROLES.every((modelRole) =>
        routesResolvedModelRole('all', { ...promotedUnroutedBase, modelRole, configuredModelRole: modelRole })
      ),
    'expected a wider tier to route the same promoted dispatch'
  );
  assert(
    !routesResolvedModelRole('shadow', promotedRoutedBase),
    'expected the shadow tier to route nothing, promotion included'
  );
}

function runResolutionSelfTests(): void {
  assert(
    resolveExecutionPolicy('implementation_execute').modelRole === 'implementer',
    'expected the supervised implementation session to have an implementer policy minimum'
  );
  // Precedence: the policy default stands with no override, a step override raises it, and a risk
  // promotion outranks both. Effort follows the role unless the override names one.
  CONFIGURED_KEYS.forEach((key) =>
    SLOTS.forEach((slot) => {
      const resolved = resolveModelRole({ key, slot });
      assert(
        resolved.modelRole === slotModelRoleMinimum(key, slot) &&
          resolved.source === 'policy-default' &&
          resolved.effortSource === 'role-default',
        `expected ${key}.${slot} with no override to resolve to its policy default`
      );
    })
  );
  const overridden = resolveModelRole({
    key: 'fidelity_audit',
    slot: 'a',
    steps: { fidelity_audit: { a: { model_role: 'consultant' } } }
  });
  assert(
    overridden.modelRole === 'consultant' && overridden.effort === 'medium' && overridden.source === 'step-override',
    'expected a step override to raise the role and carry the role default effort'
  );
  assert(
    resolveModelRole({
      key: 'fidelity_audit',
      slot: 'b',
      steps: { fidelity_audit: { a: { model_role: 'consultant' } } }
    }).modelRole === 'implementer',
    'expected a slot-a override to leave slot b on the policy default'
  );
  const effortOverride = resolveModelRole({
    key: 'fidelity_audit',
    slot: 'a',
    steps: { fidelity_audit: { a: { effort: 'max' } } }
  });
  assert(
    effortOverride.effort === 'max' && effortOverride.effortSource === 'step-override',
    'expected an effort-only override to keep the role, replace the effort, and say where it came from'
  );
  const promoted = resolveModelRole({ key: 'fidelity_audit', slot: 'a', promotedTo: 'judge' });
  assert(
    promoted.modelRole === 'judge' && promoted.effort === 'high' && promoted.source === 'risk-promotion',
    'expected a risk promotion to raise the role above the policy default'
  );
  // The promotion floor: nothing lowers a resolved role, including a promotion that names a weaker
  // one than the step already runs at.
  assert(
    resolveModelRole({ key: 'check_review', slot: 'a', promotedTo: 'implementer' }).modelRole === 'judge',
    'expected a weaker promotion to leave a judge step at judge'
  );
  assert(
    resolveModelRole({
      key: 'check_review',
      slot: 'a',
      steps: { check_review: { a: { model_role: 'judge' } } }
    }).source === 'policy-default',
    'expected an override restating the minimum to read as the policy default'
  );
  runSlotAndPostureSelfTests();
}

// W5: the only sanctioned demotion is the declared per-slot minimum, and the seed's posture is the
// one thing that raises it back without an operator override.
function runSlotAndPostureSelfTests(): void {
  const policy = resolveExecutionPolicy('check_review');
  assert(
    policy.modelRole === 'judge' && policy.slotModelRole?.b === 'implementer' && policy.slotModelRole.a === undefined,
    'expected the check review to keep a judge step minimum and declare the implementation-lane slot cheaper'
  );
  assert(
    slotModelRoleMinimum('check_review', 'a') === 'judge' &&
      slotModelRoleMinimum('check_review', 'b') === 'implementer' &&
      slotModelRoleMinimum('implementation_execute', 'b') === 'implementer',
    'expected an absent slot entry to mean the step minimum and a present one to mean the slot minimum'
  );
  const cheap = resolveModelRole({ key: 'check_review', slot: 'b', postureRole: 'implementer' });
  assert(
    cheap.modelRole === 'implementer' && cheap.source === 'policy-default',
    'expected the implementer posture to leave inspector 2 at its slot minimum'
  );
  const strong = resolveModelRole({ key: 'check_review', slot: 'b', postureRole: 'judge' });
  assert(
    strong.modelRole === 'judge' && strong.source === 'issue-posture',
    'expected the judge posture to raise inspector 2 and say the posture is why'
  );
  assert(
    resolveModelRole({ key: 'check_review', slot: 'a', postureRole: 'implementer' }).modelRole === 'judge',
    'expected a posture naming a cheaper role to leave inspector 1 at the judge minimum'
  );
  assert(
    resolveModelRole({ key: 'check_review', slot: 'b', postureRole: 'implementer', promotedTo: 'judge' }).modelRole ===
      'judge',
    'expected a risk promotion to outrank the cheap posture — the single promotion input the thermostat will use'
  );
  assert(
    resolveModelRole({
      key: 'check_review',
      slot: 'b',
      postureRole: 'implementer',
      steps: { check_review: { b: { model_role: 'consultant' } } }
    }).source === 'step-override',
    'expected a step override above the posture to read as the override'
  );
}

function runRiskClassifierSelfTests(): void {
  assert(
    classifyModelRoleRisk({ records: {} }).kind === 'none',
    'expected a target with no recorded risk to leave its configured role standing'
  );
  const incomplete = classifyModelRoleRisk({ records: { 'implementation.execute': 'incomplete' } });
  assert(
    incomplete.kind === 'promote' && incomplete.to === 'judge',
    'expected a prior incomplete implementation pass to promote the role'
  );
  assert(
    modelRoleRiskFeatures({ records: { 'fidelity.audit': 'drift' } }).includes('fidelity-drift-recorded'),
    'expected recorded fidelity drift to fire its feature'
  );
  assert(
    modelRoleRiskFeatures({
      records: {},
      mergeVerdicts: { a: 'merge-ready', b: 'not-yet-merge-ready' }
    }).includes('reviewer-disagreement'),
    'expected differing merge verdicts to fire reviewer disagreement'
  );
  assert(
    modelRoleRiskFeatures({ records: {}, mergeVerdicts: { a: 'merge-ready' } }).length === 0,
    'expected one recorded verdict alone not to count as disagreement'
  );
  assert(
    modelRoleRiskFeatures({
      records: { 'implementation.execute': 'incomplete', 'fidelity.audit': 'drift' },
      mergeVerdicts: { a: 'merge-ready', b: 'not-yet-merge-ready' }
    }).length === 3,
    'expected every encoded feature to be reported, not just the first'
  );
}
