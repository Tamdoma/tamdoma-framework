#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { RefusalClass } from './command-boundaries';
import {
  IMPLEMENTATION_SYNTHESIS_AUTHORIZATION,
  MERGE_RELEASE_AUTHORIZATION,
  PARK_RELEASE_FORM,
  PLANNING_SYNTHESIS_AUTHORIZATION
} from './driver-model';
import type { TargetRef } from './lifecycle-boundary-model';
import {
  renderActionPrompt,
  renderDispatchPrompt,
  renderTemplate,
  slotAwareSemanticKeys,
  slotAwareStandardKeys,
  slotGrammarOffenders,
  validateTemplates
} from './prompt-templates';
import { standardAction } from './reducer-model';
import { requiredSemanticKeys } from './reducer-policy';
import { targetFixture, templateConfig } from './self-test-fixtures';
import { assert, assertThrows } from './test-harness';

export function runSlotGrammarSelfTests(config: IssuesOrchestrator): void {
  const slotAware = slotAwareStandardKeys();
  assert(
    slotAware.includes('planning_position') && slotAware.includes('check_review'),
    'expected consult-issue and check-issue keys to be slot-aware'
  );
  assert(
    !slotAware.includes('implementation_execute') && !slotAware.includes('repair_execute'),
    'expected implement-issue keys to stay slotless'
  );
  assert(
    !(slotAware as readonly string[]).includes('implementation_approve'),
    'expected the code-owned authorization key to stay outside the slot-aware set'
  );
  assert(
    slotGrammarOffenders(config, 'claude').length === 0,
    'expected the delivered fixture grammar to prove the slot from the step template'
  );

  const invocationCarried = {
    ...config,
    prompts: Object.fromEntries(requiredSemanticKeys().map((key) => [key, '{skill} {target_path}'])),
    grammar: { ...config.grammar, claude: { invocation: '/{skill} slot {slot}', clear_command: '/clear' } }
  };
  assert(
    slotGrammarOffenders(invocationCarried, 'claude').length === 0,
    'expected a slot carried by the runtime invocation to prove the grammar'
  );

  const slotless = { ...config, prompts: { ...config.prompts, planning_position: '{skill} {target_path}' } };
  assert(
    JSON.stringify(slotGrammarOffenders(slotless, 'claude')) === JSON.stringify(['planning_position']),
    'expected a slotless slot-aware template to be the only offender'
  );

  const invocationWithoutSkill = {
    ...slotless,
    prompts: { ...config.prompts, planning_position: 'consult-issue {target_path}' },
    grammar: { ...config.grammar, claude: { invocation: '/{skill} slot {slot}', clear_command: '/clear' } }
  };
  assert(
    JSON.stringify(slotGrammarOffenders(invocationWithoutSkill, 'claude')) === JSON.stringify(['planning_position']),
    'expected an invocation slot not to compose into a template that never renders skill'
  );

  const slotlessImplement = {
    ...config,
    prompts: { ...config.prompts, implementation_execute: '{skill} {target_path}' }
  };
  assert(
    slotGrammarOffenders(slotlessImplement, 'claude').length === 0,
    'expected a slotless implement-issue template to stay lawful'
  );

  const overriddenRecovery = {
    ...config,
    prompts: { ...config.prompts, block_recovery_consult_round_planning: '{skill} block {block_id}' }
  };
  assert(
    JSON.stringify(slotGrammarOffenders(overriddenRecovery, 'claude')) ===
      JSON.stringify(['block_recovery_consult_round_planning']),
    'expected an overridden recovery prompt to enter the proof'
  );
  assert(
    slotAwareSemanticKeys(config).every((key) => !key.startsWith('block_recovery')),
    'expected unoverridden recovery defaults to stay outside the proof'
  );
}

function runTemplateConfigSelfTests(covered: Set<RefusalClass>): void {
  const config = templateConfig();
  assert(validateTemplates(config).missingRequired.length === 0, 'expected complete template config');
  runSlotGrammarSelfTests(config);
  const target: TargetRef = {
    target: 'issue',
    slug: 'fixture-issue',
    phase: 'I-ready',
    stateFilePath: 'issues/open/fixture-issue/state.yaml'
  };
  const consultPrompt = renderDispatchPrompt(
    standardAction('planning-position-a', 'a', 'planning_position'),
    'claude',
    config,
    target
  );
  assert(consultPrompt.includes('slot a'), 'expected a rendered consult dispatch to carry its assigned slot');
  const executePrompt = renderDispatchPrompt(
    standardAction('implementation-execute', 'b', 'implementation_execute'),
    'claude',
    config,
    target
  );
  assert(!executePrompt.includes('slot '), 'expected a rendered implement-issue dispatch to carry no slot token');
  const missing = validateTemplates({
    ...config,
    prompts: { planning_position: '{skill} {phase_folder} {slot} {target_path}' }
  });
  assert(missing.missingRequired.includes('planning_synthesize'), 'expected permanent missing-template gates');
  assert(
    validateTemplates({ ...config, prompts: { ...config.prompts, planning_position: '{skill}' } }).missingRequired
      .length === 0,
    'expected templates to use any supported placeholder subset'
  );
  assert(
    validateTemplates({
      ...config,
      prompts: {
        ...config.prompts,
        'merge.execute': '/merge-issue {target}',
        'merge.shared-logic-hold': 'Target held; continuing drain for {target}: {reason}'
      }
    }).missingRequired.length === 0,
    'expected merge-lane templates to share the configured prompt namespace'
  );
  covered.add('template-missing');
}

function runTemplateRefusalSelfTests(): void {
  const config = templateConfig();
  assertThrows(
    () => validateTemplates({ ...config, prompts: { ...config.prompts, unknown_action: 'x' } }),
    'unknown semantic key'
  );
  assertThrows(
    () => validateTemplates({ ...config, prompts: { ...config.prompts, planning_position: '{mystery}' } }),
    'unresolved placeholder'
  );
  assertThrows(
    () =>
      validateTemplates({
        ...config,
        prompts: { ...config.prompts, planning_position: PLANNING_SYNTHESIS_AUTHORIZATION }
      }),
    'forbidden operator-owned text'
  );
  assertThrows(
    () =>
      validateTemplates({ ...config, prompts: { ...config.prompts, planning_position: MERGE_RELEASE_AUTHORIZATION } }),
    'forbidden operator-owned text'
  );
  assertThrows(
    () => validateTemplates({ ...config, prompts: { ...config.prompts, planning_position: PARK_RELEASE_FORM } }),
    'forbidden operator-owned text'
  );
  assertThrows(
    () =>
      validateTemplates({
        ...config,
        prompts: { ...config.prompts, planning_position: IMPLEMENTATION_SYNTHESIS_AUTHORIZATION }
      }),
    'implementation authorization is code-owned'
  );
  assertThrows(
    () =>
      validateTemplates({
        ...config,
        prompts: { ...config.prompts, implementation_approve: IMPLEMENTATION_SYNTHESIS_AUTHORIZATION }
      }),
    'code-owned and cannot be configured'
  );
}

function runRecoveryTemplateRefusalSelfTests(): void {
  const config = templateConfig();
  assert(
    validateTemplates({
      ...config,
      prompts: { ...config.prompts, block_recovery_consult_round_planning: '{skill} block {block_id}' }
    }).missingRequired.length === 0,
    'expected recovery prompt override to remain optional'
  );
  assertThrows(
    () =>
      validateTemplates({
        ...config,
        prompts: { ...config.prompts, block_recovery_consult_round_planning: '{skill} {unknown}' }
      }),
    'unresolved placeholder'
  );
  assertThrows(
    () =>
      validateTemplates({
        ...config,
        prompts: { ...config.prompts, block_recovery_consult_round_planning: IMPLEMENTATION_SYNTHESIS_AUTHORIZATION }
      }),
    'implementation authorization is code-owned'
  );
  assertThrows(
    () =>
      validateTemplates({
        ...config,
        grammar: { ...config.grammar, claude: { invocation: 'consult-issue', clear_command: '/clear' } }
      }),
    'missing required placeholder skill'
  );
  assertThrows(
    () =>
      validateTemplates({
        ...config,
        grammar: { ...config.grammar, claude: { invocation: '/{skill}', clear_command: PARK_RELEASE_FORM } }
      }),
    'forbidden authorization or release text'
  );
}

function runTemplateRenderingSelfTests(): void {
  const config = templateConfig();
  const rendered = renderActionPrompt(
    standardAction('planning-position-a', 'a', 'planning_position'),
    config.prompts?.planning_position ?? '',
    config.grammar?.claude.invocation ?? '',
    targetFixture()
  );
  assert(rendered === '/consult-issue planning slot a target series/sample', `unexpected rendered prompt ${rendered}`);
  const recoveryRendered = renderDispatchPrompt(
    {
      kind: 'recovery',
      id: 'block-recovery-plan-amendment-planning',
      slot: 'b',
      semanticKey: 'block_recovery_plan_amendment_planning',
      blockId: 'block-9',
      phaseFolder: 'planning',
      fingerprint: 'planning-plan'
    },
    'claude',
    config,
    targetFixture('C-fix')
  );
  assert(
    recoveryRendered === '/consult-issue planning slot b target series/sample block block-9',
    `unexpected recovery prompt ${recoveryRendered}`
  );
  const implementationApproval = renderDispatchPrompt(
    standardAction('implementation-approve', 'b', 'implementation_approve'),
    'pi',
    { ...config, prompts: {}, grammar: {} },
    targetFixture()
  );
  assert(
    implementationApproval === IMPLEMENTATION_SYNTHESIS_AUTHORIZATION,
    'expected exact code-owned implementation authorization'
  );
  assertThrows(
    () =>
      renderTemplate('{skill} {unknown}', {
        skill: 'x',
        phase_folder: 'planning',
        slot: 'a',
        target_path: 'sample',
        block_id: ''
      }),
    'unresolved placeholder'
  );
}

export function runTemplateSelfTests(covered: Set<RefusalClass>): void {
  runTemplateConfigSelfTests(covered);
  runTemplateRefusalSelfTests();
  runRecoveryTemplateRefusalSelfTests();
  runTemplateRenderingSelfTests();
}
