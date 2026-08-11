#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { listActivePairTargets, readActivePairTargetRunStatus, resolveSlug } from '../lifecycle';
import { createFixtureRepo, writeFixtureFile } from '../lifecycle/self-test-support';
import type { RefusalClass } from './command-boundaries';
import { targetRootRepoPath } from './diagnostics-rendering';
import {
  IMPLEMENTATION_SYNTHESIS_AUTHORIZATION,
  MERGE_RELEASE_AUTHORIZATION,
  PARK_RELEASE_FORM,
  PLANNING_SYNTHESIS_AUTHORIZATION
} from './driver-model';
import { renderExecutionPolicyBlock, resolveExecutionPolicy } from '../lifecycle/execution-policy';
import {
  normalizedPromptHead,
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
import { targetRootFixture, templateConfig } from './self-test-fixtures';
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

// The rendered budgets per dispatched key: one bounded QA on implementation, the risk-gated
// delta-verifier ceiling on repair, nothing anywhere else.
function runChildBudgetSelfTests(config: IssuesOrchestrator, targetRoot: string): void {
  const repairPrompt = renderDispatchPrompt(
    standardAction('repair-execute', 'a', 'repair_execute'),
    'claude',
    config,
    targetRoot
  );
  assert(
    repairPrompt.includes('"maxChildren":1') && repairPrompt.includes('"allowedChildRoles":["bounded-delta-verifier"]'),
    'expected the repair execute dispatch to carry the risk-gated delta-verifier ceiling'
  );
  (['fidelity_audit', 'check_review'] as const).forEach((key) => {
    const rendered = renderDispatchPrompt(
      standardAction(key === 'check_review' ? 'check-review-a' : 'fidelity-audit', 'a', key),
      'claude',
      config,
      targetRoot
    );
    assert(
      rendered.includes('"maxChildren":0') && rendered.includes('"allowedChildRoles":[]'),
      `expected the rendered ${key} dispatch to carry a zero child budget`
    );
  });
}

function runTemplateConfigSelfTests(covered: Set<RefusalClass>): void {
  const config = templateConfig();
  assert(validateTemplates(config).missingRequired.length === 0, 'expected complete template config');
  runSlotGrammarSelfTests(config);
  const targetRoot = 'issues/open/fixture-issue';
  const consultPrompt = renderDispatchPrompt(
    standardAction('planning-position-a', 'a', 'planning_position'),
    'claude',
    config,
    targetRoot
  );
  assert(consultPrompt.includes('slot a'), 'expected a rendered consult dispatch to carry its assigned slot');
  assert(
    consultPrompt.endsWith(renderExecutionPolicyBlock(resolveExecutionPolicy('planning_position'))),
    'expected every configured dispatch to close with its execution policy block'
  );
  assert(
    normalizedPromptHead(consultPrompt).startsWith('/consult-issue'),
    'expected the attached policy to leave the prompt head — the delivery identity — the template invocation'
  );
  const executePrompt = renderDispatchPrompt(
    standardAction('implementation-execute', 'b', 'implementation_execute'),
    'claude',
    config,
    targetRoot
  );
  assert(!executePrompt.includes('slot '), 'expected a rendered implement-issue dispatch to carry no slot token');
  assert(
    executePrompt.includes('"maxChildren":1') && executePrompt.includes('"allowedChildRoles":["bounded-qa"]'),
    'expected the implementation execute dispatch to carry exactly one bounded-qa child budget'
  );
  runChildBudgetSelfTests(config, targetRoot);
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
    targetRootFixture()
  );
  assert(
    rendered === '/consult-issue planning slot a target issues/open/series/01-sample',
    `unexpected rendered prompt ${rendered}`
  );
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
    targetRootFixture()
  );
  assert(
    recoveryRendered ===
      `/consult-issue planning slot b target issues/open/series/01-sample block block-9

${renderExecutionPolicyBlock(resolveExecutionPolicy('block_recovery_plan_amendment_planning'))}`,
    `unexpected recovery prompt ${recoveryRendered}`
  );
  const implementationApproval = renderDispatchPrompt(
    standardAction('implementation-approve', 'b', 'implementation_approve'),
    'pi',
    { ...config, prompts: {}, grammar: {} },
    targetRootFixture()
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

// `{target_path}` is a promise a dispatched agent acts on, so it is proved against a real
// repository rather than a literal: the tri-form fixture carries a standalone issue plus all three
// leaf shapes, and every rendered value has to name a directory that exists. The same pass pins the
// two derivations of that directory together — the driver takes it from the run-status file it has
// already resolved, the issue-master from the published `pairRoot`, and a divergence would make the
// two render different prompts for one target.
function runDispatchTargetRootSelfTests(): void {
  const { root } = createFixtureRepo();
  const pairRecord = 'a: { runtime: claude, model: m, role: strategist }\n';
  ['sample', 'series/01-sample', 'series/02-folder/02p-folder'].forEach((leafRoot) =>
    writeFixtureFile(root, `issues/open/${leafRoot}/pair.yaml`, pairRecord)
  );
  const config = templateConfig();
  const targets = listActivePairTargets(root);
  assert(targets.length === 4, `expected the tri-form fixture to publish four pair targets, got ${targets.length}`);
  targets.forEach((target) => {
    assert(
      fs.statSync(path.join(root, target.pairRoot)).isDirectory(),
      `expected ${target.pairRoot} to name a directory that exists`
    );
    const statusRead = readActivePairTargetRunStatus(root, target);
    assert(
      'runStatusFilePath' in statusRead && targetRootRepoPath(statusRead.runStatusFilePath) === target.pairRoot,
      `expected the driver and the published pair root to agree for ${target.pairRoot}`
    );
    const rendered = renderDispatchPrompt(
      standardAction('planning-position-a', 'a', 'planning_position'),
      'claude',
      config,
      target.pairRoot
    );
    assert(
      rendered.includes(` target ${target.pairRoot}`),
      `expected the rendered dispatch to carry the resolvable target path, got ${rendered}`
    );
  });
  const standalone = targets.find((target) => target.target === 'issue');
  assert(
    standalone?.pairRoot === 'issues/open/sample',
    `expected a standalone issue to render its own issue root, got ${standalone?.pairRoot}`
  );
  // The bridge the skills state: the rendered path's last segment is the slug shorthand every
  // target verb accepts. It holds for the directory-form leaf, the only shape a materializer may
  // create; a marker-form leaf's root is its marker's parent and names the leaf to nobody.
  const directoryForm = 'issues/open/series/02-folder/02p-folder';
  assert(
    JSON.stringify(resolveSlug(root, path.posix.basename(directoryForm))) ===
      JSON.stringify({
        target: 'series',
        series: 'series',
        leaf: 'folder',
        phase: 'P-draft',
        stateFilePath: 'issues/open/series/state.yaml'
      }),
    'expected a directory-form leaf root to end in the slug shorthand the target verbs accept'
  );
  const seriesRoots = targets.filter((target) => target.target === 'series').map((target) => target.pairRoot);
  assert(
    JSON.stringify(seriesRoots.slice().sort()) ===
      JSON.stringify([
        'issues/open/series/01-sample',
        'issues/open/series/02-folder/02p-folder',
        'issues/open/series/03-marker'
      ]),
    `expected directory-form leaf roots for every leaf shape, got ${JSON.stringify(seriesRoots)}`
  );
  fs.rmSync(root, { recursive: true, force: true });
}

export function runTemplateSelfTests(covered: Set<RefusalClass>): void {
  runTemplateConfigSelfTests(covered);
  runTemplateRefusalSelfTests();
  runRecoveryTemplateRefusalSelfTests();
  runTemplateRenderingSelfTests();
  runDispatchTargetRootSelfTests();
}
