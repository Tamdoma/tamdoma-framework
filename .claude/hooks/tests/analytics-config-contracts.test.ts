/**
 * Analytics Config Contract Tests
 *
 * Guards against drift/regressions in:
 * - Consent gating references (no hard-coded GTM trigger IDs)
 * - Trigger reference placeholders (no index-based placeholders)
 * - Variable dependencies (purchase requires transaction_id)
 * - Schema/example drift between kit schemas and skill docs
 */

import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';
import { rootSpecPath } from '../infrastructure/paths';
import type { ParsedPhase } from '../infrastructure/phase-actor';
import { createHandoffValidationContext, validateHandoffSchema } from '../validation/validate-handoff-schema';
import type { HandoffObject } from '../types/contracts';
const yaml = require('js-yaml');
const { resolveRouteEntries } = require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
const { hasRequiredClarityConsent } = require('../../skills/arch-create-analytics-config/scripts/gtm-import-rules.js') as {
  hasRequiredClarityConsent: (settings: ClarityConsentSettings) => boolean;
};

interface ClarityConsentSettings {
  consentStatus: string;
  consentType: string[] | {
    type: string;
    key: string;
    list: Array<{ type: string; value: string }>;
  };
}

function readText(relativePath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');
}

function expectAssertionFailure(fn: () => void, message: string): void {
  let threw = false;
  try {
    fn();
  } catch {
    threw = true;
  }
  expect(threw, message).toBe(true);
}

const WEBSITE_ANALYTICS_BLUEPRINTS = [
  '.claude/workspaces/website/blueprints/local-business-website.md',
  '.claude/workspaces/website/blueprints/national-brand-website.md',
  '.claude/workspaces/website/blueprints/ecommerce-website.md'
];

const LANDING_BLUEPRINT = '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md';

// Preflight must stay non-mutating: it checks credentials, signs in read-only
// and records the apply/decline branch, but never runs the execute procedure
// (workspace, resources, version, publish).
const FORBIDDEN_PREFLIGHT_TARGETS = [
  'apply/execute-run',
  'apply/declined-import'
];

// Execute stays bounded to one receiving procedure; declined-import is called
// inside apply/execute-run, and target resolution plus deliverable writing
// happen inside it too.
const FORBIDDEN_EXECUTE_TARGETS = [
  'apply/declined-import',
  'api/fetch-docs',
  'output/write-deliverables'
];

interface BlueprintPhase {
  name: string;
  skill?: string;
  inputs?: { mode?: string; analytics_config_path?: string; privacy_context_path?: string; analytics_election?: string; gtm_container?: string };
  scope?: string;
  route?: string;
  checkpoint?: boolean;
}

function toParsedPhases(phases: BlueprintPhase[]): ParsedPhase[] {
  return phases.map((phase) => ({
    name: phase.name,
    skill: phase.skill ?? '',
    checkpoint: phase.checkpoint ?? false,
    actor: null,
    scope: phase.scope ?? null,
    parallelizable: false,
    parallel_with: null,
    inputs: phase.inputs,
    route: phase.route
  }));
}

const PRIVACY_CONTEXT_PATH = '/.spec/shared/business/legal/privacy-context.yaml';

function parseBlueprintPhases(relPath: string): BlueprintPhase[] {
  const content = readText(relPath).replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  expect(Boolean(match), `${relPath} must have YAML frontmatter`).toBe(true);
  const frontmatter = yaml.load((match as RegExpMatchArray)[1]);
  expect(Boolean(frontmatter) && Array.isArray(frontmatter.phases), `${relPath} frontmatter must define a phases[] array`).toBe(true);
  return frontmatter.phases as BlueprintPhase[];
}

function findPhase(phases: BlueprintPhase[], name: string): BlueprintPhase | undefined {
  return phases.find((phase) => Boolean(phase) && typeof phase === 'object' && phase.name === name);
}

function assertApplyDefaultWiring(): void {
  for (const relPath of WEBSITE_ANALYTICS_BLUEPRINTS) {
    const phases = parseBlueprintPhases(relPath);

    const componentBuild = findPhase(phases, 'development-component-build');
    expect(Boolean(componentBuild), `${relPath} must define a development-component-build phase`).toBe(true);
    expect(Boolean(componentBuild!.inputs) && Boolean(componentBuild!.inputs!.analytics_config_path), `${relPath} development-component-build must take analytics_config_path`).toBe(true);

    const pageAssemblyPrep = findPhase(phases, 'development-page-assembly-prep');
    expect(Boolean(pageAssemblyPrep), `${relPath} must define a development-page-assembly-prep phase`).toBe(true);
    expect(Boolean(pageAssemblyPrep!.inputs) && Boolean(pageAssemblyPrep!.inputs!.analytics_config_path), `${relPath} development-page-assembly-prep must take analytics_config_path`).toBe(true);

    const pageAssemblyFinalize = findPhase(phases, 'development-page-assembly-finalize');
    expect(Boolean(pageAssemblyFinalize!.inputs) && Boolean(pageAssemblyFinalize!.inputs!.analytics_config_path), `${relPath} development-page-assembly-finalize must take analytics_config_path`).toBe(true);

    const execute = findPhase(phases, 'analytics-apply-execute');
    expect(Boolean(execute), `${relPath} must define an analytics-apply-execute phase`).toBe(true);
    expect(Boolean(execute!.inputs) && execute!.inputs!.mode === 'apply', `${relPath} analytics-apply-execute must set inputs.mode: apply so programmatic apply is the reachable default`).toBe(true);
    expect(Boolean(execute!.inputs) && Boolean(execute!.inputs!.analytics_config_path), `${relPath} analytics-apply-execute must take analytics_config_path`).toBe(true);
    expect(execute!.route, `${relPath} analytics-apply-execute must stay on the programmatic route`).toBe('execute');
    const executeEntries = resolveRouteEntries('arch-create-analytics-config', null, 'execute').entries;
    expect(executeEntries, `${relPath} execute route must resolve to exactly [apply/execute-run]`).toEqual(['apply/execute-run']);
    for (const target of FORBIDDEN_EXECUTE_TARGETS) {
      expect(!executeEntries.includes(target), `${relPath} execute route must not resolve ${target} (declined-import owns the post-plan steps)`).toBe(true);
    }

    const blueprint = readText(relPath);
    const integrationsLine = blueprint.split('\n').find((line) => line.includes('gtm.container_public_id')) ?? '';
    expect(integrationsLine.length > 0, `${relPath} must keep the integrations-file validation line in the analytics handoff section`).toBe(true);
    for (const key of ['gtm.container_public_id', 'ga4.measurement_id', 'ga4.property_id']) {
      expect(integrationsLine.includes(key), `${relPath} integrations line must name the operator key ${key}`).toBe(true);
    }

    const preflight = findPhase(phases, 'analytics-apply-preflight');
    expect(Boolean(preflight), `${relPath} must define an analytics-apply-preflight phase`).toBe(true);
    expect(Boolean(preflight!.inputs) && preflight!.inputs!.mode === 'apply', `${relPath} analytics-apply-preflight must set inputs.mode: apply`).toBe(true);
    expect(preflight!.route, `${relPath} analytics-apply-preflight must declare a bounded route`).toBe('preflight');
    const preflightEntries = resolveRouteEntries('arch-create-analytics-config', null, 'preflight').entries;
    expect(preflightEntries.length > 0, 'preflight route must resolve to a bounded entry list').toBe(true);
    for (const target of FORBIDDEN_PREFLIGHT_TARGETS) {
      expect(!preflightEntries.includes(target), `${relPath} analytics-apply-preflight must stay non-mutating: route must not resolve ${target}`).toBe(true);
    }

    const verify = findPhase(phases, 'analytics-apply-verify');
    expect(!verify, `${relPath} must not define analytics-apply-verify (execute proves the live version by readback)`).toBe(true);

    const plan = findPhase(phases, 'analytics-config');
    expect(Boolean(plan), `${relPath} must define an analytics-config phase`).toBe(true);
    expect(!plan!.inputs || plan!.inputs.mode !== 'apply', `${relPath} analytics-config must remain plan-only (no inputs.mode: apply)`).toBe(true);
    expect(Boolean(plan!.inputs) && plan!.inputs!.privacy_context_path === PRIVACY_CONTEXT_PATH, `${relPath} analytics-config must declare inputs.privacy_context_path: ${PRIVACY_CONTEXT_PATH}`).toBe(true);
  }

  const targetedEntries = resolveRouteEntries('arch-create-analytics-config', null, 'targeted').entries;
  expect(targetedEntries, 'targeted route must resolve to exactly [targeted/apply-change] so bounded edits never reach derivation').toEqual(['targeted/apply-change']);

  assertDeclinedImportStep();
  assertLandingApiWiring();

  // Negative case: the wiring predicate must reject an unwired execute phase.
  expectAssertionFailure(() => {
    const unwired: BlueprintPhase[] = [{ name: 'analytics-apply-execute' }];
    const execute = findPhase(unwired, 'analytics-apply-execute');
    expect(Boolean(execute!.inputs) && execute!.inputs!.mode === 'apply', 'unwired execute phase').toBe(true);
  }, 'wiring assertion must reject an analytics-apply-execute phase lacking inputs.mode: apply');
  // Negative case: the landing wiring must reject the retired offer-import route.
  expectAssertionFailure(() => {
    const legacy: BlueprintPhase[] = [{ name: 'analytics-apply-preflight', route: 'offer-import-preflight' }];
    const preflight = findPhase(legacy, 'analytics-apply-preflight');
    expect(preflight!.route, 'legacy landing preflight route').toBe('preflight');
  }, 'landing wiring must reject analytics-apply-preflight still on route offer-import-preflight');
}

function assertDeclinedImportStep(): void {
  const stepPath = '.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md';
  expect(fs.existsSync(path.join(process.cwd(), stepPath)), `${stepPath} must exist`).toBe(true);
  const step = readText(stepPath);
  expect(step.includes('_shared/mapping/goal-to-gtm'), 'declined-import must rebuild desired state via _shared/mapping/goal-to-gtm').toBe(true);
  expect(step.includes('analytics-apply-branch.json'), 'declined-import must read analytics-apply-branch.json').toBe(true);
  for (const exclusion of [
    'Re-runs decision subroutines',
    'Runs `api/fetch-docs`',
    'Writes `outputs.json`'
  ]) {
    expect(step.includes(exclusion), `declined-import must keep the exclusion: ${exclusion}`).toBe(true);
  }

  const verifier = readText('.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js');
  expect(verifier.includes('gtm-container-import.json'), 'verify-analytics-apply.js must require gtm-container-import.json on the declined GTM branch').toBe(true);
  expect(verifier.includes('verify-gtm-import.js'), 'verify-analytics-apply.js must verify the import via verify-gtm-import.js').toBe(true);
}

function assertLandingApiWiring(): void {
  const relPath = LANDING_BLUEPRINT;
  const phases = parseBlueprintPhases(relPath);
  const phaseIndex = (name: string): number => phases.findIndex((phase) => phase?.name === name);

  const preflight = findPhase(phases, 'analytics-apply-preflight');
  expect(Boolean(preflight), `${relPath} must define an analytics-apply-preflight phase`).toBe(true);
  expect(Boolean(preflight!.inputs) && preflight!.inputs!.mode === 'apply', `${relPath} analytics-apply-preflight must set inputs.mode: apply`).toBe(true);
  expect(Boolean(preflight!.inputs) && preflight!.inputs!.analytics_election === 'apply', `${relPath} analytics-apply-preflight must bind analytics_election: apply`).toBe(true);
  expect(preflight!.route, `${relPath} analytics-apply-preflight must use the API preflight route`).toBe('preflight');
  expect(Boolean(preflight!.inputs) && preflight!.inputs!.gtm_container === 'workspace', `${relPath} analytics-apply-preflight must bind gtm_container: workspace so a missing workspace container halts instead of targeting the website's`).toBe(true);
  const preflightEntries = resolveRouteEntries('arch-create-analytics-config', null, 'preflight').entries;
  for (const target of FORBIDDEN_PREFLIGHT_TARGETS) {
    expect(!preflightEntries.includes(target), `${relPath} analytics-apply-preflight must stay non-mutating: route must not resolve ${target}`).toBe(true);
  }

  const execute = findPhase(phases, 'analytics-apply-execute');
  expect(Boolean(execute), `${relPath} must define an analytics-apply-execute phase`).toBe(true);
  expect(Boolean(execute!.inputs) && execute!.inputs!.mode === 'apply', `${relPath} analytics-apply-execute must set inputs.mode: apply`).toBe(true);
  expect(Boolean(execute!.inputs) && Boolean(execute!.inputs!.analytics_config_path), `${relPath} analytics-apply-execute must take analytics_config_path`).toBe(true);
  expect(execute!.route, `${relPath} analytics-apply-execute must use the API execute route`).toBe('execute');
  const executeEntries = resolveRouteEntries('arch-create-analytics-config', null, 'execute').entries;
  expect(executeEntries, `${relPath} execute route must resolve to exactly [apply/execute-run]`).toEqual(['apply/execute-run']);

  const pageAssemblyPrep = findPhase(phases, 'development-page-assembly-prep');
  expect(Boolean(pageAssemblyPrep!.inputs) && Boolean(pageAssemblyPrep!.inputs!.analytics_config_path), `${relPath} development-page-assembly-prep must take analytics_config_path so the landing site loads its container`).toBe(true);
  const pageAssemblyFinalize = findPhase(phases, 'development-page-assembly-finalize');
  expect(Boolean(pageAssemblyFinalize!.inputs) && Boolean(pageAssemblyFinalize!.inputs!.analytics_config_path), `${relPath} development-page-assembly-finalize must take analytics_config_path`).toBe(true);
  for (const name of ['development-page-assembly-prep', 'development-page-assembly-finalize', 'development-build-verify']) {
    const phase = findPhase(phases, name);
    expect(Boolean(phase!.inputs) && phase!.inputs!.gtm_container === 'workspace', `${relPath} ${name} must bind gtm_container: workspace so the build loads only the landing container`).toBe(true);
  }

  expect(!findPhase(phases, 'analytics-apply-verify'), `${relPath} must not define analytics-apply-verify (execute proves the live version by readback)`).toBe(true);

  const plan = findPhase(phases, 'analytics-config');
  expect(Boolean(plan), `${relPath} must define an analytics-config phase`).toBe(true);
  expect(Boolean(plan!.inputs) && plan!.inputs!.privacy_context_path === PRIVACY_CONTEXT_PATH, `${relPath} analytics-config must declare inputs.privacy_context_path: ${PRIVACY_CONTEXT_PATH}`).toBe(true);

  const golive = phaseIndex('deployment-go-live');
  expect(golive > 0, `${relPath} must define deployment-go-live`).toBe(true);
  expect(phaseIndex('analytics-apply-preflight') < phaseIndex('analytics-apply-execute'), 'landing preflight must precede execute').toBe(true);
  expect(phaseIndex('analytics-apply-execute') < golive, 'landing analytics-apply-execute must run before deployment-go-live').toBe(true);

  const blueprint = readText(relPath);
  expect(blueprint.includes('gtm.workspace_containers'), 'landing blueprint must target the workspace\'s own GTM container via gtm.workspace_containers').toBe(true);
  expect(!blueprint.includes('offer-import'), 'landing blueprint must not reference the retired offer-import method').toBe(true);

  // Both runtime readers of the container ID must resolve the workspace entry first.
  for (const reader of [
    '.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md',
    '.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md'
  ]) {
    expect(readText(reader).includes('workspace_containers?[workspace]'), `${reader} must resolve gtm.workspace_containers[workspace] before gtm.container_public_id`).toBe(true);
  }
}

function assertImplementationGuideImportSteps(): void {
  const templatePath = '.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2';
  const template = readText(templatePath);
  const sectionStart = template.indexOf('## Loading gtm-container-import.json');
  expect(sectionStart >= 0, `${templatePath} must keep the Loading gtm-container-import.json section`).toBe(true);
  const nextSection = template.indexOf('## Consent Mode Setup', sectionStart);
  const section = nextSection >= 0 ? template.slice(sectionStart, nextSection) : template.slice(sectionStart);
  const lines = section.split('\n');
  const lineWith = (needle: string): string => lines.find((line) => line.includes(needle)) ?? '';
  const targetLine = lineWith('Target container:');
  expect(targetLine.length > 0, 'guide section must keep the Target container line').toBe(true);
  expect(targetLine.includes('{analytics_public_id_value}'), 'Target container line must name {analytics_public_id_value} so the check uses the saved public ID').toBe(true);
  expect(!targetLine.includes('{container_id}'), 'Target container line must not name {container_id} (the numeric API ID)').toBe(true);

  const numberedSteps = lines.filter((line) => /^\s*\d+\./.test(line));
  expect(numberedSteps.length > 1, 'guide section must keep numbered import steps').toBe(true);
  const finalStep = numberedSteps[numberedSteps.length - 1];
  expect(finalStep.includes('{analytics_public_id_value}'), 'final numbered step must check the container public ID shown in GTM against {analytics_public_id_value}').toBe(true);
  expect(finalStep.toLowerCase().includes('publish'), 'final numbered step must publish the imported workspace changes').toBe(true);
  expect(/stop|do not publish|mismatch/i.test(finalStep), 'final numbered step must stop without publishing on an ID mismatch').toBe(true);
}

function assertClarityConsentContract(): void {
  const clarityTag = JSON.parse(
    readText('.claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json')
  ) as { consentSettings: ClarityConsentSettings };
  expect(hasRequiredClarityConsent(clarityTag.consentSettings), 'clarity-tag.json must explicitly require analytics_storage consent').toBe(true);
  expect(hasRequiredClarityConsent({
      consentStatus: 'needed',
      consentType: {
        type: 'LIST',
        key: 'consentType',
        list: [{ type: 'TEMPLATE', value: 'analytics_storage' }]
      }
    }), 'Clarity consent assertion must accept a representation change that preserves the requirement').toBe(true);
  expect(!hasRequiredClarityConsent({ consentStatus: 'notSet', consentType: ['analytics_storage'] }), 'Clarity consent assertion must reject a weakened consent status').toBe(true);
  expect(!hasRequiredClarityConsent({ consentStatus: 'required', consentType: [] }), 'Clarity consent assertion must reject a missing analytics_storage requirement').toBe(true);
  assertConditionalImportCleanup();
}

function assertConditionalImportCleanup(): void {
  const writer = readText(
    '.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md'
  );
  const cleanup = writer.indexOf('Delete {deliverable_dir}/gtm-container-import.json if it exists.');
  const applicableBranch = writer.indexOf('IF mode == "apply" AND decision == "declined"');
  expect(cleanup >= 0 && cleanup < applicableBranch, 'write-deliverables.md must clear stale GTM imports before evaluating the conditional branch').toBe(true);
}

function run(): void {
  const filesToScan = [
    '.claude/skills/arch-create-analytics-config/SKILL.md',
    '.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md',
    '.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md',
    '.claude/docs/analytics-tracking.md'
  ];

  const forbiddenLiterals = [
    '2147479553', // GTM "All Pages" built-in trigger ID (do not rely on it)
    '__TRIGGER_REF_{index}__'
  ];

  for (const relPath of filesToScan) {
    const content = readText(relPath);
    for (const literal of forbiddenLiterals) {
      expect(!content.includes(literal), `${relPath} contains forbidden literal: ${literal}`).toBe(true);
    }
  }

  const mappingLib = readText('.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md');
  expect(mappingLib.includes('__TRIGGER_REF__{trigger_ref}__'), 'goal-event-mapping.md must use __TRIGGER_REF__{trigger_ref}__ placeholder').toBe(true);
  expect(mappingLib.includes('{{dlv - ecommerce.transaction_id}}'), 'goal-event-mapping.md must include {{dlv - ecommerce.transaction_id}} for purchase/e-commerce event tags').toBe(true);

  const sharedSubroutine = readText('.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md');
  expect(sharedSubroutine.includes('Pageview - All Pages'), 'goal-to-gtm.md must define an explicit "Pageview - All Pages" trigger').toBe(true);
  expect(sharedSubroutine.includes('"firingTriggerId": ["__TRIGGER_REF__all_pages__"]'), 'goal-to-gtm.md GA4 destination tag must reference __TRIGGER_REF__all_pages__').toBe(true);

  // Apply mode pushes the serialized import file, whose trigger refs the
  // serializer already resolved; the apply script maps import trigger IDs to
  // the real ones (covered by arch-create-analytics-config/test/apply-gtm-api.test.ts).
  const applyScript = readText('.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts');
  expect(applyScript.includes('gtm-container-import.json'), 'apply-gtm-api.ts must apply the serialized import file').toBe(true);

  assertClarityConsentContract();

  const configSchema = yaml.load(readText('.claude/skills/arch-create-analytics-config/kit/config-schema.yaml'));
  expect(configSchema && typeof configSchema === 'object', 'config-schema.yaml must parse as YAML').toBe(true);

  expect(!('metadata' in configSchema), 'config-schema.yaml must not use metadata.* nesting (schema drift)').toBe(true);
  for (const key of ['created', 'project_slug', 'mode', 'api_mode', 'container', 'analytics', 'privacy', 'security', 'example']) {
    expect(key in configSchema, `config-schema.yaml missing top-level key: ${key}`).toBe(true);
  }
  expect('goals' in configSchema, 'config-schema.yaml must include top-level goals[] (goal-based tracking)').toBe(true);

  const example = configSchema.example;
  expect(example && typeof example === 'object', 'config-schema.yaml must include an example object').toBe(true);
  for (const key of ['$schema', 'created', 'project_slug', 'mode', 'api_mode', 'container', 'analytics', 'privacy', 'security', 'goals']) {
    expect(key in example, `config-schema.yaml example missing key: ${key}`).toBe(true);
  }
  const schemaText = JSON.stringify(configSchema, null, 2);
  const exampleText = JSON.stringify(example, null, 2);
  expect(!schemaText.includes('public_env'), 'config-schema.yaml must not define public_env ID fields').toBe(true);
  expect(!schemaText.includes('PUBLIC_GTM_CONTAINER_ID'), 'config-schema.yaml must not define GTM public ID env var names').toBe(true);
  expect(!schemaText.includes('PUBLIC_GA4_MEASUREMENT_ID'), 'config-schema.yaml must not define GA4 public ID env var names').toBe(true);
  expect(configSchema.container?.public_id_sink?.path?.const === 'src/data/analytics.public.json', 'config-schema.yaml must define committed public ID sink path').toBe(true);
  expect(Array.isArray(configSchema.container?.public_id_sink?.key?.enum)
      && configSchema.container.public_id_sink.key.enum.includes('gtm_container_id')
      && configSchema.container.public_id_sink.key.enum.includes('ga4_measurement_id'), 'config-schema.yaml must define provider public ID sink keys').toBe(true);
  expect(example.container?.public_id_sink?.path === 'src/data/analytics.public.json', 'config-schema.yaml example must include committed public ID sink path').toBe(true);
  expect(example.container?.public_id_sink?.key === 'gtm_container_id', 'config-schema.yaml example must include GTM public ID sink key').toBe(true);
  expect(!exampleText.includes('public_env'), 'config-schema.yaml example must not include public_env').toBe(true);

  const analyticsConfigTemplate = readText('.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2');
  expect(analyticsConfigTemplate.includes('public_id_sink:'), 'analytics-config.yaml.j2 must render public_id_sink').toBe(true);
  expect(!analyticsConfigTemplate.includes('public_env:'), 'analytics-config.yaml.j2 must not render public_env').toBe(true);

  const goalsSchema = yaml.load(readText('.claude/skills/arch-create-analytics-config/kit/goals-schema.yaml'));
  const ecommerceProps = goalsSchema?.goals?.items?.properties?.ecommerce?.properties;
  expect(ecommerceProps && typeof ecommerceProps === 'object', 'goals-schema.yaml must define goals.items.properties.ecommerce.properties').toBe(true);
  expect(ecommerceProps.transaction_id_variable, 'goals-schema.yaml must define ecommerce.transaction_id_variable').toBeTruthy();

  assertApplyDefaultWiring();
  assertImplementationGuideImportSteps();

  console.log('Analytics config contract tests passed.');
}

test('analytics config contracts hold', () => {
  run();
});


test('analytics plan accepts the declared privacy record path without parsed internal state', () => {
  const recordPath: string = rootSpecPath('shared/business/legal/privacy-context.yaml');
  fs.mkdirSync(path.dirname(recordPath), { recursive: true });
  fs.copyFileSync(path.join(process.cwd(), '.claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/record-us-opt-out/record.yaml'), recordPath);
  const handoff: HandoffObject = {
    $schema: 'handoff-v1',
    id: 'privacy-plan-path-only',
    mode: 'direct',
    skill: 'arch-create-analytics-config',
    route: 'plan',
    inputs: {
      project_slug: 'privacy-plan',
      privacy_context_path: PRIVACY_CONTEXT_PATH
    },
    verified_inputs: ['privacy_context_path'],
    outputs: {
      log_path: '/.spec/workspaces/website/logs/architecture/arch-create-analytics-config/2026-05-24-privacy-plan.md',
      deliverable_dir: '/.spec/workspaces/architecture/deliverables/analytics-config/privacy-plan'
    }
  };
  try {
    const result: ReturnType<typeof validateHandoffSchema> = validateHandoffSchema(handoff);
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  } finally {
    fs.unlinkSync(recordPath);
  }
});

test('security-hints emits typed csp_contributions and no header preview or first-party origins', () => {
  const doc = readText('.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md');
  for (const gone of ['lens.tamdoma.ai', 'pages.dev', 'workers.dev', 'security.headers', 'csp_hints']) {
    expect(!doc.includes(gone), `security-hints.md must not emit ${gone}`).toBe(true);
  }
  for (const required of ['csp_contributions', 'csp_posture', 'applicability', 'request_kind', "origin: analytics-config"]) {
    expect(doc.includes(required), `security-hints.md must declare ${required}`).toBe(true);
  }
});

test('analytics-config template renders csp_contributions and no header placeholder', () => {
  const template = readText('.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2');
  expect(template.includes('csp_contributions'), 'analytics-config.yaml.j2 must render security.csp_contributions').toBe(true);
  expect(template.includes('csp_posture'), 'analytics-config.yaml.j2 must render security.csp_posture').toBe(true);
  expect(!template.includes('csp_header_value'), 'analytics-config.yaml.j2 must not render a csp_header_value placeholder').toBe(true);
  expect(!template.includes('csp_hints'), 'analytics-config.yaml.j2 must not render csp_hints').toBe(true);
});

// native_tags: fixed references with one right answer the documents must name.
// The prose guidance is model-read by the reviewing seat; these assertions pin
// only the locked halt codes, validation fields, the gated CSP origins and the
// blueprint offer wording.

const expectWindow = (doc: string, label: string, needles: string[], span = 3): void => {
  const lines = doc.split('\n');
  for (const needle of needles) {
    const indexes = lines.map((line, index) => (line.includes(needle) ? index : -1)).filter((index) => index >= 0);
    expect(indexes.length > 0, `${label}: missing "${needle}"`).toBe(true);
    for (const other of needles.filter((entry) => entry !== needle)) {
      const near = lines.some((line, index) => line.includes(other) && indexes.some((hit) => Math.abs(hit - index) <= span));
      expect(near, `${label}: "${needle}" never appears within ${span} lines of "${other}"`).toBe(true);
    }
  }
};

test('native_tags consent and container halts are pinned in analyze-requirements', () => {
  const doc = readText('.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md');
  expectWindow(doc, 'analyze-requirements native consent halt', ['native_tags', 'ADS_CONSENT_MISSING', 'advertising: on']);
  expectWindow(doc, 'analyze-requirements native container halt', ['native_tags', 'INVALID_CONFIG', 'gtm']);
});

test('native_tags record validation is pinned in load-handoff', () => {
  const doc = readText('.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md');
  expectWindow(doc, 'load-handoff native validation', ['native_tags', 'conversion_id', 'AW-']);
  expectWindow(doc, 'load-handoff native labels', ['native_tags', 'labels', 'generate_lead']);
});

test('security-hints gates exactly the documented Ads origins on native_tags', () => {
  const doc = readText('.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md');
  const hosts = ['googleadservices.com', 'googleads.g.doubleclick.net', 'pagead2.googlesyndication.com', 'ad.doubleclick.net'];
  expectWindow(doc, 'security-hints native gate', ['native_tags', 'googleadservices.com'], 10);
  // No Ads host appears outside the native_tags-gated step and the ad-signals Step 3b.
  const lines = doc.split('\n');
  const stepRange = (start: number): [number, number] => {
    const end = lines.findIndex((line, index) => index > start && /^### Step/.test(line));
    return [start, end > 0 ? end : lines.length];
  };
  const gatedIndex = lines.findIndex((line) => /native_tags/.test(line) && /step/i.test(line));
  expect(gatedIndex >= 0, 'security-hints must name the native_tags gated step').toBe(true);
  const signalsIndex = lines.findIndex((line) => /^### Step 3b/.test(line));
  expect(signalsIndex >= 0, 'security-hints must hold the ad-signals Step 3b').toBe(true);
  const allowed = [stepRange(gatedIndex), stepRange(signalsIndex)];
  const outside = lines.filter((line, index) => !allowed.some(([start, end]) => index >= start && index < end) && hosts.some((host) => line.includes(host)));
  expect(outside, `Ads origins outside the gated step: ${JSON.stringify(outside)}`).toEqual([]);
  // Per-directive pairs, Google's Ads table with script-src-elem written as script-src.
  expectWindow(doc, 'ads script-src', ['script-src', 'googleadservices.com'], 6);
  expectWindow(doc, 'ads script-src google.com', ['script-src', 'www.google.com'], 6);
  expectWindow(doc, 'ads img-src doubleclick', ['img-src', 'googleads.g.doubleclick.net'], 6);
  expectWindow(doc, 'ads img-src syndication', ['img-src', 'pagead2.googlesyndication.com'], 6);
  expectWindow(doc, 'ads connect-src ad.doubleclick', ['connect-src', 'ad.doubleclick.net'], 6);
  const contracts = readText('.claude/skills/arch-create-analytics-config/kit/contracts.md');
  expectWindow(contracts, 'contracts CSP native rows', ['native_tags', 'googleadservices.com'], 12);
});

test('native_tags is named in the blueprint and the apply-side documents', () => {
  const blueprint = readText('.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md');
  expectWindow(blueprint, 'blueprint native offer', ['native_tags', 'conversion_id', 'AW-'], 6);
  expectWindow(blueprint, 'blueprint native consent', ['native_tags', 'advertising: on'], 6);
  for (const relPath of [
    '.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md',
    '.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md',
    '.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md'
  ]) {
    expect(readText(relPath).includes('native_tags'), `${relPath} must name native_tags`).toBe(true);
  }
});

// check.fix reproductions: exact CSP table verification, route wiring and
// execute-time enforcement pins (review-B F2/F6). Fixed references only.

test('security-hints gated rows exactly match the Google Ads CSP table per directive', () => {
  const doc = readText('.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md');
  const lines = doc.split('\n');
  const gatedIndex = lines.findIndex((line) => /native_tags/.test(line) && /step/i.test(line));
  expect(gatedIndex >= 0, 'security-hints must name the native_tags gated step').toBe(true);
  const stepEnd = lines.findIndex((line, index) => index > gatedIndex && /^### Step/.test(line));
  const block = lines.slice(gatedIndex, stepEnd > 0 ? stepEnd : lines.length);
  const rows: Array<{ directive: string; source: string }> = [];
  for (const line of block) {
    const match = /directive:\s*'([a-z-]+)'\s*,\s*source:\s*'([^']+)'/.exec(line);
    if (match) rows.push({ directive: match[1], source: match[2] });
  }
  expect(rows.length, 'the gated step must carry push rows').toBeGreaterThan(0);
  const byDirective = new Map<string, string[]>();
  for (const row of rows) {
    byDirective.set(row.directive, [...(byDirective.get(row.directive) ?? []), row.source]);
  }
  // Google's Tag Platform CSP guide Google Ads table, script-src-elem written
  // as script-src per the schema enum; no regional www.google.<TLD> rows.
  const want: Record<string, string[]> = {
    'script-src': ['https://www.googleadservices.com', 'https://www.google.com'],
    'img-src': ['https://www.googleadservices.com', 'https://googleads.g.doubleclick.net', 'https://pagead2.googlesyndication.com', 'https://www.google.com'],
    'connect-src': ['https://www.googleadservices.com', 'https://googleads.g.doubleclick.net', 'https://pagead2.googlesyndication.com', 'https://www.google.com', 'https://ad.doubleclick.net']
  };
  expect(Object.fromEntries([...byDirective.entries()].map(([key, value]) => [key, [...value].sort()]))).toEqual(
    Object.fromEntries(Object.entries(want).map(([key, value]) => [key, [...value].sort()]))
  );
});

test('the SKILL routes wire output/security-hints before output/write-deliverables', () => {
  const doc = readText('.claude/skills/arch-create-analytics-config/SKILL.md');
  const frontmatter = doc.slice(doc.indexOf('---'), doc.indexOf('---', 4) + 3);
  const routesMatch = /\nroutes:\n([\s\S]*?)\n---/.exec(frontmatter);
  expect(routesMatch, 'SKILL.md frontmatter must carry a routes map').not.toBeNull();
  const routes = routesMatch![1];
  for (const route of ['default', 'plan']) {
    const block = new RegExp(`  ${route}:\\n((?:    - [^\\n]+\\n)+)`).exec(routes);
    expect(block, `route ${route} must exist`).not.toBeNull();
    const entries = block![1].split('\n').filter((line) => line.trim().startsWith('- ')).map((line) => line.trim().slice(2));
    const hintsIndex = entries.indexOf('output/security-hints');
    const writeIndex = entries.indexOf('output/write-deliverables');
    expect(hintsIndex, `route ${route} must execute output/security-hints`).toBeGreaterThanOrEqual(0);
    expect(hintsIndex < writeIndex, `route ${route} must run output/security-hints before output/write-deliverables`).toBe(true);
  }
});

test('execute-time native enforcement and blueprint scope are pinned in the apply documents', () => {
  const declined = readText('.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md');
  expectWindow(declined, 'declined-import native scope', ['native_tags', 'advertising-landing-page'], 6);
  expectWindow(declined, 'declined-import execute consent', ['native_tags', 'ADS_CONSENT_MISSING', 'privacy-context'], 6);
  expectWindow(declined, 'declined-import execute container', ['native_tags', 'INVALID_CONFIG', 'gtm'], 6);
  const execute = readText('.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md');
  expectWindow(execute, 'execute-run native consent halt', ['native_tags', 'ADS_CONSENT_MISSING', 'advertising'], 6);
});

test('execute-route handoff built from a website blueprint analytics-apply-execute phase validates', () => {
  // The execute handoff carries only values that exist at dispatch: the
  // deliverable directory, the analytics config path, the project slug and
  // the mode. Values produced inside the run (desired_state, workspace_path,
  // container_path) are never dispatch inputs.
  const deliverableRel = '/.spec/workspaces/website/deliverables/architecture/analytics-config/execute-entry-contract';
  const deliverableAbs = rootSpecPath('workspaces', 'website', 'deliverables', 'architecture', 'analytics-config', 'execute-entry-contract');
  fs.mkdirSync(deliverableAbs, { recursive: true });
  const configAbs = path.join(deliverableAbs, 'analytics-config.yaml');
  fs.writeFileSync(configAbs, 'container:\n  type: gtm\n');
  try {
    for (const relPath of WEBSITE_ANALYTICS_BLUEPRINTS) {
      const blueprintName = `website/${path.basename(relPath, '.md')}`;
      const phases = parseBlueprintPhases(relPath);
      const execute = findPhase(phases, 'analytics-apply-execute');
      expect(Boolean(execute), `${relPath} must define an analytics-apply-execute phase`).toBe(true);
      expect(execute!.route, `${relPath} analytics-apply-execute must stay on the programmatic route`).toBe('execute');
      const handoff: HandoffObject = {
        $schema: 'handoff-v1',
        id: `execute-entry-${path.basename(relPath, '.md')}`,
        mode: 'blueprint',
        skill: 'arch-create-analytics-config',
        blueprint: blueprintName,
        phase: 'analytics-apply-execute',
        scope: 'execute',
        objective: `Execute the recorded analytics apply branch for ${blueprintName}.`,
        inputs: {
          ...(execute!.inputs ?? {}),
          analytics_config_path: `${deliverableRel}/analytics-config.yaml`,
          deliverable_dir: deliverableRel,
          project_slug: 'execute-entry-contract'
        },
        verified_inputs: ['analytics_config_path', 'deliverable_dir'],
        outputs: {
          log_path: '/.spec/workspaces/website/logs/architecture/arch-create-analytics-config/2026-05-24-execute-entry-contract.md',
          deliverable_dir: deliverableRel
        }
      };
      const context = createHandoffValidationContext(() => ({
        status: 'resolved',
        blueprint: blueprintName,
        phases: toParsedPhases(phases),
        selectionFingerprint: 'test'
      }));
      const result = validateHandoffSchema(handoff, undefined, context);
      expect(result.errors, `${relPath} execute handoff errors: ${JSON.stringify(result.errors)}`).toEqual([]);
      expect(result.valid).toBe(true);
    }
  } finally {
    fs.rmSync(deliverableAbs, { recursive: true, force: true });
  }
});
