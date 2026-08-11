#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { parseIssuesConfig } from '../config-state-codec';
import type { ConfiguredPromptKey } from '../execution-policy';
import { EXECUTION_POLICIES, resolveExecutionPolicy } from '../execution-policy';
import type { ModelClass, RunStatusSlot } from '../lifecycle-model';
import { MODEL_CLASSES, MODEL_ROUTING_TIERS } from '../lifecycle-model';
import {
  CROSS_VENDOR_GUARDED_KEYS,
  MECHANICAL_STEP_KEYS,
  maxModelClass,
  mechanicalStepRemit,
  modelClassRank,
  resolveModelClass,
  routesModelClass
} from '../model-class-policy';
import { classifyModelClassRisk, modelClassRiskFeatures } from '../model-risk-classifier';
import { assert } from '../repository-discovery';
import { assertThrowsContaining } from './fixture-repository';

const CONFIG_PREFIX =
  'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: false\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n';

// Two runtimes, complete adapters, distinct families, and the switch grammar both tiers need. This
// is the fixture the chunk's verification asks for: every semantic key must resolve to a concrete
// model per slot through it, with no vendor named anywhere in the domain.
const TWO_RUNTIME_CONFIG = [
  CONFIG_PREFIX,
  '  slots:\n    a:\n      runtime: claude\n    b:\n      runtime: pi\n',
  '  grammar:\n',
  '    claude:\n      invocation: "/{skill}"\n      clear_command: "/clear"\n      model_command: "/model {model}"\n      effort_command: "/effort {effort}"\n',
  '    pi:\n      invocation: "/{skill}"\n      clear_command: "/clear"\n      model_command: "/model {model}"\n',
  '  model_classes:\n',
  '    claude:\n      family: family-one\n      critical: model-one-critical\n      standard: model-one-standard\n      mechanical: model-one-mechanical\n',
  '    pi:\n      family: family-two\n      critical: model-two-critical\n      standard: model-two-standard\n      mechanical: model-two-mechanical\n'
].join('');

const SLOTS: readonly RunStatusSlot[] = ['a', 'b'];

const CONFIGURED_KEYS = Object.keys(EXECUTION_POLICIES) as ConfiguredPromptKey[];

export function runModelClassSelfTests(): void {
  runVocabularySelfTests();
  runResolutionSelfTests();
  runRiskClassifierSelfTests();
  runTwoRuntimeFixtureSelfTest();
  runConfigGuardSelfTests();
  runVendorNeutralitySelfTest();
}

function runVocabularySelfTests(): void {
  assert(
    modelClassRank('mechanical') < modelClassRank('standard') &&
      modelClassRank('standard') < modelClassRank('critical'),
    'expected the capability classes to be ordered mechanical < standard < critical'
  );
  MODEL_CLASSES.forEach((left) =>
    MODEL_CLASSES.forEach((right) =>
      assert(
        modelClassRank(maxModelClass(left, right)) === Math.max(modelClassRank(left), modelClassRank(right)),
        `expected maxModelClass(${left}, ${right}) to be the stronger class`
      )
    )
  );
  // Shadow is the default state after this chunk: it routes nothing at all.
  MODEL_CLASSES.forEach((modelClass) =>
    assert(!routesModelClass('shadow', modelClass), `expected the shadow tier to route no ${modelClass} step`)
  );
  assert(
    routesModelClass('mechanical', 'mechanical') &&
      !routesModelClass('mechanical', 'standard') &&
      routesModelClass('standard', 'standard') &&
      !routesModelClass('standard', 'critical') &&
      MODEL_CLASSES.every((modelClass) => routesModelClass('all', modelClass)),
    'expected each rollout tier to route its own class and every cheaper one'
  );
  assert(MODEL_ROUTING_TIERS[0] === 'shadow', 'expected shadow to be the first rollout tier');
  // The initial tiering the plan names, read straight off the default table.
  const expectedMechanical: readonly ConfiguredPromptKey[] = [
    'unified_escalation_classify',
    'planning_rebuttal_round2_classify',
    'implementation_rebuttal_round1_classify',
    'implementation_rebuttal_round2_classify',
    'fidelity_audit',
    'merge.execute',
    'merge.shared-logic-hold'
  ];
  assert(
    MECHANICAL_STEP_KEYS.length === expectedMechanical.length &&
      expectedMechanical.every((key) => MECHANICAL_STEP_KEYS.includes(key)),
    `expected only the single-owner steps to default mechanical, got ${MECHANICAL_STEP_KEYS.join(', ')}`
  );
  // Never a whole-role remit on the cheap class: every legally mechanical step states its own.
  MECHANICAL_STEP_KEYS.forEach((key) =>
    assert(mechanicalStepRemit(key).length > 0, `expected ${key} to state a narrow mechanical remit`)
  );
  const guarded: readonly ConfiguredPromptKey[] = [
    'unified_position',
    'unified_rebuttal',
    'unified_synthesize',
    'planning_position',
    'planning_rebuttal_round1',
    'planning_rebuttal_round2',
    'planning_synthesize',
    'implementation_position',
    'implementation_rebuttal_round1',
    'implementation_rebuttal_round2',
    'implementation_synthesize',
    'check_review',
    'block_recovery_consult_round_planning',
    'block_recovery_consult_round_implementation',
    'block_recovery_plan_amendment_planning',
    'block_recovery_plan_amendment_implementation'
  ];
  assert(
    CROSS_VENDOR_GUARDED_KEYS.length === guarded.length &&
      guarded.every((key) => CROSS_VENDOR_GUARDED_KEYS.includes(key)),
    `expected the debate and verification steps to carry the cross-vendor guard, got ${CROSS_VENDOR_GUARDED_KEYS.join(', ')}`
  );
  assert(
    MECHANICAL_STEP_KEYS.every((key) => !CROSS_VENDOR_GUARDED_KEYS.includes(key)),
    'expected no mechanical step to be cross-vendor guarded: a downgrade is legal only where no cross-check exists'
  );
}

function runResolutionSelfTests(): void {
  // Precedence: the policy default stands with no override, a step override raises it, and a risk
  // promotion outranks both. Effort follows the class unless the override names one.
  CONFIGURED_KEYS.forEach((key) =>
    SLOTS.forEach((slot) => {
      const resolved = resolveModelClass({ key, slot });
      assert(
        resolved.modelClass === resolveExecutionPolicy(key).modelClass && resolved.source === 'policy-default',
        `expected ${key}.${slot} with no override to resolve to its policy default`
      );
    })
  );
  const overridden = resolveModelClass({
    key: 'fidelity_audit',
    slot: 'a',
    steps: { fidelity_audit: { a: { model_class: 'standard' } } }
  });
  assert(
    overridden.modelClass === 'standard' && overridden.effort === 'medium' && overridden.source === 'step-override',
    'expected a step override to raise the class and carry the class default effort'
  );
  assert(
    resolveModelClass({
      key: 'fidelity_audit',
      slot: 'b',
      steps: { fidelity_audit: { a: { model_class: 'standard' } } }
    }).modelClass === 'mechanical',
    'expected a slot-a override to leave slot b on the policy default'
  );
  assert(
    resolveModelClass({ key: 'fidelity_audit', slot: 'a', steps: { fidelity_audit: { a: { effort: 'high' } } } })
      .effort === 'high',
    'expected an effort-only override to keep the class and replace the effort'
  );
  const promoted = resolveModelClass({ key: 'fidelity_audit', slot: 'a', promotedTo: 'critical' });
  assert(
    promoted.modelClass === 'critical' && promoted.effort === 'high' && promoted.source === 'risk-promotion',
    'expected a risk promotion to raise the class above the policy default'
  );
  // The promotion floor: nothing lowers a resolved class, including a promotion that names a weaker
  // one than the step already runs at.
  assert(
    resolveModelClass({ key: 'check_review', slot: 'a', promotedTo: 'mechanical' }).modelClass === 'critical',
    'expected a weaker promotion to leave a critical step critical'
  );
  assert(
    resolveModelClass({
      key: 'check_review',
      slot: 'a',
      steps: { check_review: { a: { model_class: 'critical' } } }
    }).source === 'policy-default',
    'expected an override restating the minimum to read as the policy default'
  );
}

function runRiskClassifierSelfTests(): void {
  assert(
    classifyModelClassRisk({ records: {} }).kind === 'none',
    'expected a target with no recorded risk to leave its configured class standing'
  );
  const incomplete = classifyModelClassRisk({ records: { 'implementation.execute': 'incomplete' } });
  assert(
    incomplete.kind === 'promote' && incomplete.to === 'critical',
    'expected a prior incomplete implementation pass to promote the class'
  );
  assert(
    modelClassRiskFeatures({ records: { 'fidelity.audit': 'drift' } }).includes('fidelity-drift-recorded'),
    'expected recorded fidelity drift to fire its feature'
  );
  assert(
    modelClassRiskFeatures({
      records: {},
      mergeVerdicts: { a: 'merge-ready', b: 'not-yet-merge-ready' }
    }).includes('reviewer-disagreement'),
    'expected differing merge verdicts to fire reviewer disagreement'
  );
  assert(
    modelClassRiskFeatures({ records: {}, mergeVerdicts: { a: 'merge-ready' } }).length === 0,
    'expected one recorded verdict alone not to count as disagreement'
  );
  assert(
    modelClassRiskFeatures({
      records: { 'implementation.execute': 'incomplete', 'fidelity.audit': 'drift' },
      mergeVerdicts: { a: 'merge-ready', b: 'not-yet-merge-ready' }
    }).length === 3,
    'expected every encoded feature to be reported, not just the first'
  );
}

// Every semantic key resolves to a concrete model on both slots through the runtime adapters alone.
function runTwoRuntimeFixtureSelfTest(): void {
  const config = parseIssuesConfig(TWO_RUNTIME_CONFIG, 'two-runtime-config.yaml');
  const orchestrator = config.orchestrator;
  if (orchestrator?.model_classes === undefined || orchestrator.slots === undefined)
    throw new Error('Expected the two-runtime fixture to carry slots and model classes');
  const resolvedModels = CONFIGURED_KEYS.flatMap((key) =>
    SLOTS.map((slot) => {
      const modelClass: ModelClass = resolveModelClass({
        key,
        slot,
        ...(orchestrator.steps === undefined ? {} : { steps: orchestrator.steps })
      }).modelClass;
      const mapping = orchestrator.model_classes?.[orchestrator.slots?.[slot].runtime ?? ''];
      if (mapping === undefined) throw new Error(`Expected a model-class adapter for ${key}.${slot}`);
      return mapping[modelClass];
    })
  );
  assert(
    resolvedModels.length === CONFIGURED_KEYS.length * 2 && resolvedModels.every((model) => model.length > 0),
    'expected every semantic key to resolve to a concrete model on both slots'
  );
  assert(
    new Set(resolvedModels).size === 6,
    `expected the fixture to exercise all six adapter entries, got ${new Set(resolvedModels).size}`
  );
}

function runConfigGuardSelfTests(): void {
  // A downgrade below the policy minimum is rejected rather than clamped.
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${CONFIG_PREFIX}  steps:\n    check_review:\n      a:\n        model_class: mechanical\n`,
        'demoted-step-config.yaml'
      ),
    ['orchestrator.steps.check_review.a.model_class', 'critical or stronger']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${CONFIG_PREFIX}  steps:\n    implementation_execute:\n      b:\n        model_class: standard\n`,
        'demoted-implementation-config.yaml'
      ),
    ['orchestrator.steps.implementation_execute.b.model_class']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${CONFIG_PREFIX}  steps:\n    check_reveiw:\n      a:\n        effort: low\n`,
        'typo-step-config.yaml'
      ),
    ['orchestrator.steps.check_reveiw', 'semantic step key']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${CONFIG_PREFIX}  steps:\n    check_review:\n      a:\n        model: fast\n`,
        'unknown-override-key-config.yaml'
      ),
    ['orchestrator.steps.check_review.a.model']
  );
  // Both slots on one family is the cross-vendor violation, and it fails closed at parse time.
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        TWO_RUNTIME_CONFIG.replace('family: family-two', 'family: family-one'),
        'one-family-config.yaml'
      ),
    ['orchestrator.model_classes', 'different model families']
  );
  // An incomplete adapter would silently leave a routed pass on the pane's current model.
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        TWO_RUNTIME_CONFIG.replace('      mechanical: model-two-mechanical\n', ''),
        'partial-adapter-config.yaml'
      ),
    ['orchestrator.model_classes.pi.mechanical']
  );
  assertThrowsContaining(
    () => parseIssuesConfig(`${CONFIG_PREFIX}  model_routing: everything\n`, 'unknown-tier-config.yaml'),
    ['orchestrator.model_routing']
  );
  // Enabling a tier without the switch syntax the runtime needs is refused, not silently skipped.
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${TWO_RUNTIME_CONFIG.replace('      model_command: "/model {model}"\n', '')}  model_routing: mechanical\n`,
        'unroutable-runtime-config.yaml'
      ),
    ['orchestrator.grammar.claude.model_command', 'model_routing is mechanical']
  );
  const routed = parseIssuesConfig(`${TWO_RUNTIME_CONFIG}  model_routing: standard\n`, 'routed-config.yaml');
  assert(
    routed.orchestrator?.model_routing === 'standard' &&
      routed.orchestrator.grammar?.claude.effort_command === '/effort {effort}',
    'expected a complete routed configuration to parse'
  );
  assert(
    parseIssuesConfig(CONFIG_PREFIX, 'default-routing-config.yaml').orchestrator?.model_routing === undefined,
    'expected an absent model_routing to parse as undefined, which the driver reads as shadow'
  );
}

// The class vocabulary is the domain's; the models and vendors are configuration's. A quoted runtime
// or vendor name in any of these modules would be a slot-letter-to-vendor binding by another route.
function runVendorNeutralitySelfTest(): void {
  ['model-class-policy.ts', 'model-class-validation.ts', 'model-risk-classifier.ts'].forEach((name) => {
    const source = fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
    assert(
      !/claude|anthropic|openai|gpt|gemini|codex|sonnet|opus|haiku/i.test(source),
      `expected no provider, vendor, or model name in ${name}`
    );
    assert(!/['"](?:claude|pi|codex)['"]/.test(source), `expected no runtime literal bound in ${name}`);
  });
}
