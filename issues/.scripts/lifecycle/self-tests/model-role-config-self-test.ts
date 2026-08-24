#!/usr/bin/env bun

// The config-parse half of the model-role suite: the two-runtime fixture, the binding codec, and the
// fail-closed configuration guards. The resolution and risk suites stay in `model-role-self-test.ts`,
// which runs this file's entry alongside them.

import * as fs from 'fs';
import * as path from 'path';
import { parseIssuesConfig } from '../config-state-codec';
import type { ConfiguredPromptKey } from '../execution-policy';
import { EXECUTION_POLICIES } from '../execution-policy';
import type { ModelRole, RunStatusSlot } from '../lifecycle-model';
import { resolveModelRole } from '../model-role-policy';
import { assert } from '../repository-discovery';
import { assertThrowsContaining } from './fixture-repository';

export const CONFIG_PREFIX =
  'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: false\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n';

// Two runtimes, complete bindings, and the switch grammar both tiers need. Every semantic key must
// resolve to a concrete model per slot through it, with no vendor named anywhere in the domain.
// Slot b's bindings deliberately omit `effort` on two roles: the in-code default table is the
// documented fallback and must be exercised, not assumed.
export const TWO_RUNTIME_CONFIG = [
  CONFIG_PREFIX,
  '  slots:\n    a:\n      runtime: claude\n    b:\n      runtime: pi\n',
  '  grammar:\n',
  '    claude:\n      invocation: "/{skill}"\n      clear_command: "/clear"\n      model_command: "/model {model}"\n      effort_command: "/effort {effort}"\n      model_flag: "--model"\n      effort_flag: "--effort"\n',
  '    pi:\n      invocation: "/{skill}"\n      clear_command: "/clear"\n      model_command: "/model {model}"\n      effort_command: "/effort {effort}"\n      model_flag: "--model"\n      effort_flag: "--thinking"\n',
  '  model_roles:\n',
  '    claude:\n      judge:\n        model: model-one-judge\n        effort: high\n      consultant:\n        model: model-one-consultant\n        effort: medium\n      implementer:\n        model: model-one-implementer\n        effort: max\n',
  '    pi:\n      judge:\n        model: model-two-judge\n      consultant:\n        model: model-two-consultant\n      implementer:\n        model: model-two-implementer\n        effort: xhigh\n'
].join('');

const SLOTS: readonly RunStatusSlot[] = ['a', 'b'];

const CONFIGURED_KEYS = Object.keys(EXECUTION_POLICIES) as ConfiguredPromptKey[];

export function runModelRoleConfigSelfTests(): void {
  runTwoRuntimeFixtureSelfTest();
  runBindingCodecSelfTests();
  runChildSeatCodecSelfTests();
  runConfigGuardSelfTests();
  runVendorNeutralitySelfTest();
}

// The child seats are optional per seat and per runtime: bound seats round-trip through the same
// binding codec as the pane roles, absent seats parse to nothing, and the exact-key guard still
// refuses any key outside the three roles plus the three seats.
function runChildSeatCodecSelfTests(): void {
  const seated = TWO_RUNTIME_CONFIG.replace(
    '    claude:\n      judge:\n',
    '    claude:\n      docs_lens:\n        model: model-one-docs\n        effort: low\n      delta_verifier:\n        model: model-one-delta\n      utility:\n        model: model-one-utility\n        effort: low\n      judge:\n'
  );
  const roles = parseIssuesConfig(seated, 'child-seat-config.yaml').orchestrator?.model_roles;
  if (roles === undefined) throw new Error('Expected the child-seat fixture to parse model roles');
  assert(
    roles.claude.docs_lens?.model === 'model-one-docs' && roles.claude.docs_lens.effort === 'low',
    'expected a bound child seat to round-trip its model and effort through the binding codec'
  );
  assert(
    roles.claude.delta_verifier?.model === 'model-one-delta' && roles.claude.delta_verifier.effort === undefined,
    'expected a child seat that omits effort to parse without one'
  );
  assert(roles.claude.utility?.model === 'model-one-utility', 'expected the utility seat to round-trip');
  assert(
    roles.pi.docs_lens === undefined && roles.pi.delta_verifier === undefined && roles.pi.utility === undefined,
    'expected a runtime that binds no child seats to parse without them'
  );
  runChildSeatRefusalSelfTests();
}

function runChildSeatRefusalSelfTests(): void {
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        TWO_RUNTIME_CONFIG.replace('      judge:\n', '      docs_lense:\n        model: m\n      judge:\n'),
        'misspelled-seat-config.yaml'
      ),
    ['orchestrator.model_roles.claude']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        TWO_RUNTIME_CONFIG.replace('      judge:\n', '      docs_lens:\n        effort: low\n      judge:\n'),
        'modelless-seat-config.yaml'
      ),
    ['orchestrator.model_roles.claude.docs_lens.model']
  );
}

// Every semantic key resolves to a concrete model on both slots through the runtime bindings alone.
function runTwoRuntimeFixtureSelfTest(): void {
  const config = parseIssuesConfig(TWO_RUNTIME_CONFIG, 'two-runtime-config.yaml');
  const orchestrator = config.orchestrator;
  if (orchestrator?.model_roles === undefined || orchestrator.slots === undefined)
    throw new Error('Expected the two-runtime fixture to carry slots and model roles');
  const resolvedModels = CONFIGURED_KEYS.flatMap((key) =>
    SLOTS.map((slot) => {
      const modelRole: ModelRole = resolveModelRole({
        key,
        slot,
        ...(orchestrator.steps === undefined ? {} : { steps: orchestrator.steps })
      }).modelRole;
      const mapping = orchestrator.model_roles?.[orchestrator.slots?.[slot].runtime ?? ''];
      if (mapping === undefined) throw new Error(`Expected a model-role binding for ${key}.${slot}`);
      return mapping[modelRole].model;
    })
  );
  assert(
    resolvedModels.length === CONFIGURED_KEYS.length * 2 && resolvedModels.every((model) => model.length > 0),
    'expected every semantic key to resolve to a concrete model on both slots'
  );
  assert(
    new Set(resolvedModels).size === 6,
    `expected the fixture to exercise all six bindings, got ${new Set(resolvedModels).size}`
  );
}

// The binding is the only place a model name and its effort travel together, so both shapes it
// accepts — with and without `effort` — have to survive a parse round trip.
function runBindingCodecSelfTests(): void {
  const roles = parseIssuesConfig(TWO_RUNTIME_CONFIG, 'binding-config.yaml').orchestrator?.model_roles;
  if (roles === undefined) throw new Error('Expected the binding fixture to parse model roles');
  assert(
    roles.claude.implementer.model === 'model-one-implementer' && roles.claude.implementer.effort === 'max',
    'expected a binding that states an effort to carry it through the parse'
  );
  assert(
    roles.pi.judge.model === 'model-two-judge' && roles.pi.judge.effort === undefined,
    'expected a binding that omits effort to parse without one, leaving the in-code default to answer'
  );
  assert(
    roles.pi.implementer.effort === 'xhigh',
    'expected the extended effort vocabulary to parse in a binding, not only in a step override'
  );
}

function runConfigGuardSelfTests(): void {
  runStepOverrideGuardSelfTests();
  runBindingGuardSelfTests();
  runTierGuardSelfTests();
  runLaunchFlagGuardSelfTests();
  runEscalationConfigSelfTests();
}

// The escalation block is the one place an escalated effort tier is named. It is fail-closed on both
// sides: an entry naming a runtime nobody bound is rejected, and an entry with no effort states
// nothing at all.
function runEscalationConfigSelfTests(): void {
  const configured = parseIssuesConfig(
    `${TWO_RUNTIME_CONFIG}  model_escalation:\n    pi:\n      effort: max\n`,
    'escalation-config.yaml'
  );
  assert(
    configured.orchestrator?.model_escalation?.pi.effort === 'max' &&
      configured.orchestrator.model_escalation.claude === undefined &&
      parseIssuesConfig(TWO_RUNTIME_CONFIG, 'absent-escalation.yaml').orchestrator?.model_escalation === undefined,
    'expected a per-runtime escalation effort to round-trip, stay per-runtime, and be optional'
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${TWO_RUNTIME_CONFIG}  model_escalation:\n    pi:\n      effort: maximum\n`,
        'unknown-escalation-effort.yaml'
      ),
    ['orchestrator.model_escalation.pi.effort']
  );
  assertThrowsContaining(
    () => parseIssuesConfig(`${TWO_RUNTIME_CONFIG}  model_escalation:\n    pi: {}\n`, 'empty-escalation.yaml'),
    ['orchestrator.model_escalation.pi.effort']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${TWO_RUNTIME_CONFIG}  model_escalation:\n    pi:\n      effort: max\n      model: faster\n`,
        'unknown-escalation-key.yaml'
      ),
    ['orchestrator.model_escalation.pi.model']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${TWO_RUNTIME_CONFIG}  model_escalation:\n    unbound:\n      effort: max\n`,
        'unbound-escalation.yaml'
      ),
    ['orchestrator.model_roles.unbound']
  );
}

// Pair creation staffs a pane from the runtime's bindings, so a runtime that declares bindings and
// no way to spell them on its command line is refused at parse. Silently skipping the flags would
// launch the pane on the runtime's global default — the exact silent outcome this guard exists for.
function runLaunchFlagGuardSelfTests(): void {
  assertThrowsContaining(
    () => parseIssuesConfig(TWO_RUNTIME_CONFIG.replace('      effort_flag: "--thinking"\n', ''), 'no-effort-flag.yaml'),
    ['orchestrator.grammar.pi.effort_flag']
  );
  assertThrowsContaining(
    () => parseIssuesConfig(TWO_RUNTIME_CONFIG.replace('      model_flag: "--model"\n', ''), 'no-model-flag.yaml'),
    ['orchestrator.grammar.claude.model_flag']
  );
  // A config may omit bindings until an operator supplies them, but create-pairs refuses to launch
  // that unresolved runtime instead of falling through to its global default.
  assert(
    parseIssuesConfig(
      `${CONFIG_PREFIX}  slots:\n    a:\n      runtime: claude\n    b:\n      runtime: pi\n`,
      'no-bindings.yaml'
    ).orchestrator?.slots?.a.runtime === 'claude',
    'expected an unstamped config proposal to remain parseable before pair creation'
  );
}

function runStepOverrideGuardSelfTests(): void {
  // A downgrade below the policy minimum is rejected rather than clamped.
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${CONFIG_PREFIX}  steps:\n    check_review:\n      a:\n        model_role: implementer\n`,
        'demoted-step-config.yaml'
      ),
    ['orchestrator.steps.check_review.a.model_role', 'judge or stronger']
  );
  const consultant = parseIssuesConfig(
    `${CONFIG_PREFIX}  steps:\n    implementation_execute:\n      b:\n        model_role: consultant\n`,
    'consultant-implementation-config.yaml'
  );
  assert(
    consultant.orchestrator?.steps?.implementation_execute?.b?.model_role === 'consultant',
    'expected the consultant implementation supervisor override to be accepted'
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${CONFIG_PREFIX}  steps:\n    fidelity_repair:\n      b:\n        model_role: implementer\n`,
        'demoted-repair-config.yaml'
      ),
    ['orchestrator.steps.fidelity_repair.b.model_role', 'consultant or stronger']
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
}

function runBindingGuardSelfTests(): void {
  // An effort outside the extended enum fails naming the exact field rather than clamping.
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        TWO_RUNTIME_CONFIG.replace('        effort: max\n', '        effort: maximum\n'),
        'unknown-effort-config.yaml'
      ),
    ['orchestrator.model_roles.claude.implementer.effort']
  );
  // An unknown role key, and the `family` key the cross-vendor guard used to need, are both unknown
  // under exact-key validation now.
  assertThrowsContaining(
    () => parseIssuesConfig(TWO_RUNTIME_CONFIG.replace('      judge:\n', '      adjudicator:\n'), 'unknown-role.yaml'),
    ['orchestrator.model_roles.claude']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        TWO_RUNTIME_CONFIG.replace('  model_roles:\n    claude:\n', '  model_roles:\n    claude:\n      family: one\n'),
        'leftover-family-config.yaml'
      ),
    ['orchestrator.model_roles.claude']
  );
  // An incomplete binding would silently leave a routed pass on the pane's current model.
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        TWO_RUNTIME_CONFIG.replace(
          '      implementer:\n        model: model-two-implementer\n        effort: xhigh\n',
          ''
        ),
        'partial-binding-config.yaml'
      ),
    ['orchestrator.model_roles.pi']
  );
  // Operator staple: gpt-5.6-luna binds at effort max only. A weaker effort, or one left to the
  // per-role default table, is refused at parse; an explicit max parses through.
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        TWO_RUNTIME_CONFIG.replace(
          '      implementer:\n        model: model-two-implementer\n        effort: xhigh\n',
          '      implementer:\n        model: openai-codex/gpt-5.6-luna\n        effort: xhigh\n'
        ),
        'max-only-effort-config.yaml'
      ),
    ['orchestrator.model_roles.pi.implementer.effort', 'max only']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        TWO_RUNTIME_CONFIG.replace(
          '      implementer:\n        model: model-two-implementer\n        effort: xhigh\n',
          '      implementer:\n        model: openai-codex/gpt-5.6-luna\n'
        ),
        'max-only-default-effort-config.yaml'
      ),
    ['orchestrator.model_roles.pi.implementer.effort', 'max only']
  );
  const maxOnlySatisfied = parseIssuesConfig(
    TWO_RUNTIME_CONFIG.replace(
      '      implementer:\n        model: model-two-implementer\n        effort: xhigh\n',
      '      implementer:\n        model: openai-codex/gpt-5.6-luna\n        effort: max\n'
    ),
    'max-only-satisfied-config.yaml'
  );
  assert(
    maxOnlySatisfied.orchestrator?.model_roles?.pi.implementer.effort === 'max',
    'expected a max-only model bound at effort max to parse through the binding codec'
  );
}

function runTierGuardSelfTests(): void {
  assertThrowsContaining(
    () => parseIssuesConfig(`${CONFIG_PREFIX}  model_routing: everything\n`, 'unknown-tier-config.yaml'),
    ['orchestrator.model_routing']
  );
  // Enabling a tier without the switch syntax the runtime needs is refused, not silently skipped.
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${TWO_RUNTIME_CONFIG.replace('      model_command: "/model {model}"\n      effort_command: "/effort {effort}"\n', '')}  model_routing: implementer\n`,
        'unroutable-runtime-config.yaml'
      ),
    ['orchestrator.grammar.claude.model_command', 'model_routing is implementer']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${TWO_RUNTIME_CONFIG.replace('      effort_command: "/effort {effort}"\n', '')}  model_routing: implementer\n`,
        'runtime-without-effort-switch-config.yaml'
      ),
    ['orchestrator.grammar.claude.effort_command', 'model_routing is implementer']
  );
  const routed = parseIssuesConfig(`${TWO_RUNTIME_CONFIG}  model_routing: consultant\n`, 'routed-config.yaml');
  assert(
    routed.orchestrator?.model_routing === 'consultant' &&
      routed.orchestrator.grammar?.claude.effort_command === '/effort {effort}',
    'expected a complete routed configuration to parse'
  );
  runSameModelSelfTest();
  assert(
    parseIssuesConfig(CONFIG_PREFIX, 'default-routing-config.yaml').orchestrator?.model_routing === undefined,
    'expected an absent model_routing to parse as undefined, which the driver reads as shadow'
  );
}

// Independence is per-instance, not per-vendor: both slots on one model is a legal configuration,
// and it routes. There is no family key and no guard left to reject it.
function runSameModelSelfTest(): void {
  const sameModel = parseIssuesConfig(
    `${TWO_RUNTIME_CONFIG.replaceAll('model-two-', 'model-one-')}  model_routing: all\n`,
    'same-model-config.yaml'
  );
  assert(
    sameModel.orchestrator?.model_roles?.pi.judge.model === sameModel.orchestrator?.model_roles?.claude.judge.model &&
      sameModel.orchestrator?.model_routing === 'all',
    'expected both slots bound to one model to parse and route'
  );
}

// The role vocabulary is the domain's; the models and vendors are configuration's. A quoted runtime
// or vendor name in any of these modules would be a slot-letter-to-vendor binding by another route.
function runVendorNeutralitySelfTest(): void {
  ['model-role-policy.ts', 'model-role-validation.ts', 'model-risk-classifier.ts'].forEach((name) => {
    const source = fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
    assert(
      !/claude|anthropic|openai|gpt|gemini|codex|sonnet|opus|haiku/i.test(source),
      `expected no provider, vendor, or model name in ${name}`
    );
    assert(!/['"](?:claude|pi|codex)['"]/.test(source), `expected no runtime literal bound in ${name}`);
  });
}
