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

const ANALYTICS_BEARING_BLUEPRINTS = [
  '.claude/workspaces/website/blueprints/local-business-website.md',
  '.claude/workspaces/website/blueprints/national-brand-website.md',
  '.claude/workspaces/website/blueprints/ecommerce-website.md',
  '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md'
];

// Preflight must stay non-mutating: it checks credentials and records the
// apply/decline branch, but never resolves a workspace, runs the create
// sequence, creates a version, or publishes.
const FORBIDDEN_PREFLIGHT_TARGETS = [
  'apply/execute-api-sequence',
  'api/workspace-resolver',
  'api/resolve-target'
];

interface BlueprintPhase {
  name: string;
  inputs?: { mode?: string };
  route?: string;
}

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
  for (const relPath of ANALYTICS_BEARING_BLUEPRINTS) {
    const phases = parseBlueprintPhases(relPath);

    const execute = findPhase(phases, 'analytics-apply-execute');
    expect(Boolean(execute), `${relPath} must define an analytics-apply-execute phase`).toBe(true);
    expect(Boolean(execute!.inputs) && execute!.inputs!.mode === 'apply', `${relPath} analytics-apply-execute must set inputs.mode: apply so programmatic apply is the reachable default`).toBe(true);

    const preflight = findPhase(phases, 'analytics-apply-preflight');
    expect(Boolean(preflight), `${relPath} must define an analytics-apply-preflight phase`).toBe(true);
    expect(Boolean(preflight!.inputs) && preflight!.inputs!.mode === 'apply', `${relPath} analytics-apply-preflight must set inputs.mode: apply`).toBe(true);
    expect(preflight!.route, `${relPath} analytics-apply-preflight must declare a bounded route`).toBe('preflight');
    const preflightEntries = resolveRouteEntries('arch-create-analytics-config', { route: 'preflight' }).entries;
    expect(preflightEntries.length > 0, 'preflight route must resolve to a bounded entry list').toBe(true);
    for (const target of FORBIDDEN_PREFLIGHT_TARGETS) {
      expect(!preflightEntries.includes(target), `${relPath} analytics-apply-preflight must stay non-mutating: route must not resolve ${target}`).toBe(true);
    }

    const plan = findPhase(phases, 'analytics-config');
    expect(Boolean(plan), `${relPath} must define an analytics-config phase`).toBe(true);
    expect(!plan!.inputs || plan!.inputs.mode !== 'apply', `${relPath} analytics-config must remain plan-only (no inputs.mode: apply)`).toBe(true);
  }

  // Negative case: the wiring predicate must reject an unwired execute phase.
  expectAssertionFailure(() => {
    const unwired: BlueprintPhase[] = [{ name: 'analytics-apply-execute' }];
    const execute = findPhase(unwired, 'analytics-apply-execute');
    expect(Boolean(execute!.inputs) && execute!.inputs!.mode === 'apply', 'unwired execute phase').toBe(true);
  }, 'wiring assertion must reject an analytics-apply-execute phase lacking inputs.mode: apply');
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

  console.log('Analytics config contract tests passed.');
}

test('analytics config contracts hold', () => {
  run();
});
