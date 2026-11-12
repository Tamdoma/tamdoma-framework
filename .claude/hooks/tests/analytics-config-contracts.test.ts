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

// Preflight must stay non-mutating: it checks credentials and records the
// apply/decline branch, but never resolves a workspace, runs the create
// sequence, creates a version, or publishes.
const FORBIDDEN_PREFLIGHT_TARGETS = [
  'apply/execute-api-sequence',
  'api/workspace-resolver',
  'api/resolve-target'
];

// Execute stays bounded to one receiving procedure; declined-import is called
// inside apply/execute-run, and target resolution plus deliverable writing
// happen inside it too.
const FORBIDDEN_EXECUTE_TARGETS = [
  'apply/declined-import',
  'api/resolve-target',
  'api/fetch-docs',
  'output/write-deliverables'
];

interface BlueprintPhase {
  name: string;
  skill?: string;
  inputs?: { mode?: string; analytics_config_path?: string; privacy_context_path?: string };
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
    expect(!verify, `${relPath} must not define analytics-apply-verify (landing-only offer-import exception)`).toBe(true);

    const plan = findPhase(phases, 'analytics-config');
    expect(Boolean(plan), `${relPath} must define an analytics-config phase`).toBe(true);
    expect(!plan!.inputs || plan!.inputs.mode !== 'apply', `${relPath} analytics-config must remain plan-only (no inputs.mode: apply)`).toBe(true);
    expect(Boolean(plan!.inputs) && plan!.inputs!.privacy_context_path === PRIVACY_CONTEXT_PATH, `${relPath} analytics-config must declare inputs.privacy_context_path: ${PRIVACY_CONTEXT_PATH}`).toBe(true);
  }

  const targetedEntries = resolveRouteEntries('arch-create-analytics-config', null, 'targeted').entries;
  expect(targetedEntries, 'targeted route must resolve to exactly [targeted/apply-change] so bounded edits never reach derivation').toEqual(['targeted/apply-change']);

  assertDeclinedImportStep();
  assertLandingOfferImportWiring();

  // Negative case: the wiring predicate must reject an unwired execute phase.
  expectAssertionFailure(() => {
    const unwired: BlueprintPhase[] = [{ name: 'analytics-apply-execute' }];
    const execute = findPhase(unwired, 'analytics-apply-execute');
    expect(Boolean(execute!.inputs) && execute!.inputs!.mode === 'apply', 'unwired execute phase').toBe(true);
  }, 'wiring assertion must reject an analytics-apply-execute phase lacking inputs.mode: apply');
  // Negative case: the landing exception must reject the legacy programmatic route.
  expectAssertionFailure(() => {
    const legacy: BlueprintPhase[] = [{ name: 'analytics-apply-preflight', route: 'preflight' }];
    const preflight = findPhase(legacy, 'analytics-apply-preflight');
    expect(preflight!.route, 'legacy landing preflight route').toBe('offer-import-preflight');
  }, 'landing exception must reject analytics-apply-preflight still on route preflight');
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

function assertLandingOfferImportWiring(): void {
  const relPath = LANDING_BLUEPRINT;
  const phases = parseBlueprintPhases(relPath);
  const phaseIndex = (name: string): number => phases.findIndex((phase) => phase?.name === name);

  const preflight = findPhase(phases, 'analytics-apply-preflight');
  expect(Boolean(preflight), `${relPath} must define an analytics-apply-preflight phase`).toBe(true);
  expect(Boolean(preflight!.inputs) && preflight!.inputs!.mode === 'apply', `${relPath} analytics-apply-preflight must set inputs.mode: apply`).toBe(true);
  expect(preflight!.route, `${relPath} analytics-apply-preflight must use the offer-import route`).toBe('offer-import-preflight');
  expect(preflight!.checkpoint, `${relPath} analytics-apply-preflight must pause for the before-export checkpoint`).toBe(true);
  const offerPreflightEntries = resolveRouteEntries('arch-create-analytics-config', null, 'offer-import-preflight').entries;
  expect(offerPreflightEntries.length > 0, 'offer-import-preflight route must resolve to a bounded entry list').toBe(true);
  for (const target of FORBIDDEN_PREFLIGHT_TARGETS) {
    expect(!offerPreflightEntries.includes(target), `${relPath} analytics-apply-preflight must stay non-mutating: route must not resolve ${target}`).toBe(true);
  }

  const execute = findPhase(phases, 'analytics-apply-execute');
  expect(Boolean(execute), `${relPath} must define an analytics-apply-execute phase`).toBe(true);
  expect(Boolean(execute!.inputs) && execute!.inputs!.mode === 'apply', `${relPath} analytics-apply-execute must set inputs.mode: apply`).toBe(true);
  expect(execute!.route, `${relPath} analytics-apply-execute must use the offer-import route`).toBe('offer-import');
  expect(execute!.checkpoint, `${relPath} analytics-apply-execute must pause for the import checkpoint`).toBe(true);
  const offerImportEntries = resolveRouteEntries('arch-create-analytics-config', null, 'offer-import').entries;
  expect(offerImportEntries.length > 0, 'offer-import route must resolve to a bounded entry list').toBe(true);

  const verify = findPhase(phases, 'analytics-apply-verify');
  expect(Boolean(verify), `${relPath} must define an analytics-apply-verify phase`).toBe(true);
  expect(Boolean(verify!.inputs) && verify!.inputs!.mode === 'apply', `${relPath} analytics-apply-verify must set inputs.mode: apply`).toBe(true);
  expect(verify!.route, `${relPath} analytics-apply-verify must use the offer-import-verify route`).toBe('offer-import-verify');
  expect(verify!.checkpoint, `${relPath} analytics-apply-verify must not add an operator checkpoint`).toBe(false);
  const offerVerifyEntries = resolveRouteEntries('arch-create-analytics-config', null, 'offer-import-verify').entries;
  expect(offerVerifyEntries.length > 0, 'offer-import-verify route must resolve to a bounded entry list').toBe(true);

  const plan = findPhase(phases, 'analytics-config');
  expect(Boolean(plan), `${relPath} must define an analytics-config phase`).toBe(true);
  expect(Boolean(plan!.inputs) && plan!.inputs!.privacy_context_path === PRIVACY_CONTEXT_PATH, `${relPath} analytics-config must declare inputs.privacy_context_path: ${PRIVACY_CONTEXT_PATH}`).toBe(true);

  const golive = phaseIndex('deployment-go-live');
  expect(golive > 0, `${relPath} must define deployment-go-live`).toBe(true);
  expect(phaseIndex('analytics-apply-preflight') < phaseIndex('analytics-apply-execute'), 'landing preflight must precede execute').toBe(true);
  expect(phaseIndex('analytics-apply-execute') < phaseIndex('analytics-apply-verify'), 'landing execute must precede verify').toBe(true);
  expect(phaseIndex('analytics-apply-verify') < golive, 'landing analytics-apply-verify must run before deployment-go-live').toBe(true);

  const blueprint = readText(relPath);
  expect(!blueprint.includes('AAO-LAND-001'), 'landing blueprint must replace the AAO-LAND-001 gate row').toBe(true);
  expect(!blueprint.includes('landing-analytics-apply-output'), 'landing blueprint must replace the landing-analytics-apply-output gate row').toBe(true);
  expect(blueprint.includes('landing-offer-import-verify'), 'landing blueprint must define the landing-offer-import-verify gate row').toBe(true);
  expect(blueprint.includes('OIV-LAND-001'), 'landing blueprint must carry failure code OIV-LAND-001').toBe(true);
  expect(blueprint.includes('offer-import-verify'), 'landing blueprint must reference the offer-import-verify gate').toBe(true);
  expect(blueprint.includes('verify-offer-import.js'), 'landing blueprint gate row must cite verify-offer-import.js').toBe(true);
  const gateRow = blueprint.split('\n').find((line) => line.includes('landing-offer-import-verify')) ?? '';
  expect(gateRow.includes('analytics-apply-verify'), 'offer-import-verify gate row must be produced by analytics-apply-verify').toBe(true);
  expect(gateRow.includes('deployment-go-live'), 'offer-import-verify gate row must target deployment-go-live').toBe(true);
  expect(blueprint.includes('landing-analytics-execute-verify-handoff'), 'landing blueprint must define the execute-verify handoff row').toBe(true);
  expect(blueprint.includes('landing-analytics-verify-golive-handoff'), 'landing blueprint must define the verify-golive handoff row').toBe(true);
  expect(blueprint.includes('`analytics-apply-verify`'), 'landing blueprint diagram table must list analytics-apply-verify').toBe(true);
}

function assertImplementationGuideOfferGate(): void {
  const templatePath = '.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2';
  const template = readText(templatePath);
  const sectionStart = template.indexOf('## Loading gtm-container-import.json');
  expect(sectionStart >= 0, `${templatePath} must keep the Loading gtm-container-import.json section`).toBe(true);
  const nextSection = template.indexOf('## Consent Mode Setup', sectionStart);
  const section = nextSection >= 0 ? template.slice(sectionStart, nextSection) : template.slice(sectionStart);
  expect(section.includes('{offer_slug}'), 'guide template section must use the {offer_slug} placeholder in the gate lines').toBe(true);
  const slug = 'summer-offer';
  const rendered = section.split('{offer_slug}').join(slug).split('{deliverable_dir}').join(`/tmp/${slug}`);
  const lines = rendered.split('\n');
  const lineWith = (needle: string): string => lines.find((line) => line.includes(needle)) ?? '';
  const exportLine = lineWith('exports the container first');
  expect(exportLine.length > 0, 'guide gate must keep the export-first line').toBe(true);
  expect(exportLine.includes(slug), 'export-first gate line must carry the offer slug').toBe(true);
  expect(exportLine.includes('gtm-export-before.json'), 'export-first gate line must name gtm-export-before.json').toBe(true);
  const previewLine = lineWith('no Deleted rows');
  expect(previewLine.length > 0, 'guide gate must keep the no-Deleted-rows line').toBe(true);
  expect(previewLine.includes(slug), 'no-Deleted-rows gate line must carry the offer slug').toBe(true);
  expect(previewLine.includes(` - ${slug}`), 'overwrite rule must scope to ` - <slug>`').toBe(true);
  const screenshotLine = lineWith('gtm-import-preview.png');
  expect(screenshotLine.length > 0, 'guide gate must keep the preview-screenshot line').toBe(true);
  expect(screenshotLine.includes(slug), 'preview-screenshot gate line must carry the offer slug').toBe(true);
  const afterLine = lineWith('gtm-export-after.json');
  expect(afterLine.length > 0, 'guide gate must keep the after-export line').toBe(true);
  expect(afterLine.includes(slug), 'after-export gate line must carry the offer slug').toBe(true);
  expect(afterLine.toLowerCase().includes('publish'), 'after-export gate line must require publish').toBe(true);

  const targetLine = lineWith('Target container:');
  expect(targetLine.length > 0, 'guide section must keep the Target container line').toBe(true);
  expect(targetLine.includes('{analytics_public_id_value}'), 'Target container line must name {analytics_public_id_value} so the check uses the saved public ID').toBe(true);
  expect(!targetLine.includes('{container_id}'), 'Target container line must not name {container_id} (the numeric API ID)').toBe(true);

  const numberedSteps = lines.filter((line) => /^\s*\d+\./.test(line));
  expect(numberedSteps.length > 1, 'guide section must keep numbered import steps').toBe(true);
  const finalStep = numberedSteps[numberedSteps.length - 1];
  expect(!finalStep.includes(slug), 'final numbered step must be a general publish step outside the offer-specific bullets').toBe(true);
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

function assertOfferImportWiringDocs(): void {
  const preflightPath = '.claude/skills/arch-create-analytics-config/subroutines/apply/offer-import-preflight.md';
  const preflight = readText(preflightPath);
  expect(preflight.includes('serialize-gtm-import.js'), 'preflight must run serialize-gtm-import.js').toBe(true);
  expect(preflight.includes('--desired-state'), 'preflight serializer must pass --desired-state').toBe(true);
  expect(preflight.includes('--output'), 'preflight serializer must pass --output').toBe(true);
  expect(preflight.includes('--offer-slug'), 'preflight serializer must pass --offer-slug').toBe(true);
  expect(preflight.includes('--before-export'), 'preflight serializer must pass --before-export').toBe(true);
  expect(preflight.includes('import_path'), 'preflight must define import_path output').toBe(true);
  expect(preflight.includes('prepare-offer-import.js'), 'preflight must run prepare-offer-import.js').toBe(true);
  expect(preflight.includes('--deliverable-dir'), 'preflight prepare must pass --deliverable-dir').toBe(true);
  expect(preflight.includes('--integrations'), 'preflight prepare must pass --integrations').toBe(true);
  expect(preflight.includes('plan_backup_path'), 'preflight must define plan_backup_path output').toBe(true);
  expect(!preflight.includes('already holds gtm-container-import.json'), 'preflight must drop the already-holds import precondition').toBe(true);
  const verifyPath = '.claude/skills/arch-create-analytics-config/subroutines/apply/offer-import-verify.md';
  const verifyDoc = readText(verifyPath);
  expect(verifyDoc.includes('verify-offer-tracking.ts'), 'verify must run verify-offer-tracking.ts').toBe(true);
  expect(verifyDoc.includes('--base-url'), 'verify tracker must pass --base-url').toBe(true);
  expect(verifyDoc.includes('--offers-yaml'), 'verify tracker must pass --offers-yaml').toBe(true);
  expect(verifyDoc.includes('--desired-state-dir'), 'verify tracker must pass --desired-state-dir').toBe(true);
  expect(verifyDoc.includes('--analytics-config'), 'verify tracker must pass --analytics-config').toBe(true);
  expect(verifyDoc.includes('--out'), 'verify tracker must pass --out').toBe(true);
  expect(verifyDoc.includes('tracking_path'), 'verify must define tracking_path output').toBe(true);
  expect(verifyDoc.includes('offer-tracking.json'), 'verify must name offer-tracking.json').toBe(true);
  const blueprint = readText(LANDING_BLUEPRINT);
  const phase6aStart = blueprint.indexOf('#### Phase 6a');
  const phase6bStart = blueprint.indexOf('#### Phase 6b', phase6aStart);
  expect(phase6aStart >= 0 && phase6bStart > phase6aStart, 'landing blueprint must define Phase 6a before 6b').toBe(true);
  const phase6a = blueprint.slice(phase6aStart, phase6bStart);
  expect(phase6a.includes('serialize-gtm-import.js'), 'blueprint Phase 6a must reference the serializer run').toBe(true);
  expect(phase6a.includes('--offer-slug'), 'blueprint Phase 6a must carry --offer-slug').toBe(true);
  expect(phase6a.includes('--before-export'), 'blueprint Phase 6a must carry --before-export').toBe(true);
  expect(phase6a.includes('gtm-container-import.json'), 'blueprint Phase 6a must list the import output').toBe(true);
  expect(phase6a.includes('prepare-offer-import.js'), 'blueprint Phase 6a must reference the prepare run').toBe(true);
  expect(phase6a.includes('gtm-desired-state.plan.json'), 'blueprint Phase 6a must list the plan backup output').toBe(true);
  const phase6cStart = blueprint.indexOf('#### Phase 6c');
  expect(phase6cStart >= 0, 'landing blueprint must define Phase 6c').toBe(true);
  const phase6c = blueprint.slice(phase6cStart);
  expect(phase6c.includes('verify-offer-tracking.ts'), 'blueprint Phase 6c must reference the tracking run').toBe(true);
  expect(phase6c.includes('offer-tracking.json'), 'blueprint Phase 6c must list offer-tracking.json').toBe(true);
  expect(phase6c.includes('offer-tracking/'), 'blueprint Phase 6c must list the offer-tracking outputs').toBe(true);
  const skill = readText('.claude/skills/arch-create-analytics-config/SKILL.md');
  expect(skill.includes('import_path'), 'SKILL.md preflight row must gain import_path').toBe(true);
  expect(skill.includes('plan_backup_path'), 'SKILL.md preflight row must gain plan_backup_path').toBe(true);
  expect(skill.includes('tracking_path'), 'SKILL.md verify row must gain tracking_path').toBe(true);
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
  expect(sharedSubroutine.includes('"firingTriggerId": ["__TRIGGER_REF__all_pages__"]'), 'goal-to-gtm.md GA4 Configuration tag must reference __TRIGGER_REF__all_pages__').toBe(true);

  // Check trigger ref resolution in execute-api-sequence.md (where the logic lives)
  const executeApiSequence = readText('.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md');
  expect(executeApiSequence.includes('__TRIGGER_REF__(.+)__'), 'execute-api-sequence.md must resolve __TRIGGER_REF__ placeholders (apply mode)').toBe(true);
  expect(executeApiSequence.includes('remove_keys_starting_with(tag_payload, "$")'), 'execute-api-sequence.md must strip $-prefixed metadata keys before API calls').toBe(true);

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
  assertImplementationGuideOfferGate();
  assertOfferImportWiringDocs();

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
