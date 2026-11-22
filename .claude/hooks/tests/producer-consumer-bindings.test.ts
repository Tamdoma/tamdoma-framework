
import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';
import type { ConsumerProducerWalkCheckInput, ConsumerRoutingInputs, ProducerConsumerBindingCheckInput, ProducerDeliverableBinding } from '../validation/validate-producer-consumer-bindings';
import type { InputManifest, ProducesConsumerBinding, ProducesEntry } from '../types/contracts';

import { afterAll, test, expect } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('producer-consumer-bindings-');
const tempRoot = project.root;
copySkillDefinitions(sourceRoot, tempRoot);
for (const subtree of [['workspaces'], ['extensions'], ['schemas'], ['workflow']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const {
  checkConsumerProducerWalk,
  checkProducerConsumerBindings,
  scanLiveProducerConsumerBindings
} = require('../validation/validate-producer-consumer-bindings') as typeof import('../validation/validate-producer-consumer-bindings');
const { parseBlueprintPhases, parseAllSelectablePhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { getSkillByName, getSkillContract, invalidateCache } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const { listAvailableBlueprints } = require('../infrastructure/blueprint-resolution') as typeof import('../infrastructure/blueprint-resolution');
const { resolveInRepo } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { extractFrontmatter, isFrontmatterError } = require('../infrastructure/frontmatter-utils') as typeof import('../infrastructure/frontmatter-utils');
const { ReceivingContractError, resolveReceivingManifest, resolveSubroutinePath } = require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
const { loadSkillDependencies } = require('../infrastructure/handoff-resolver') as typeof import('../infrastructure/handoff-resolver');

const SYNTHETIC_WORKSPACE = '__workspace-producer-consumer__';
const SYNTHETIC_BLUEPRINT = 'producer-consumer-bindings-fixture';
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const SYNTHETIC_CLAUDE_ROOT = path.join(tempRoot, '.claude', 'workspaces', SYNTHETIC_WORKSPACE);
const SYNTHETIC_SPEC_ROOT = path.join(tempRoot, '.spec', 'workspaces', SYNTHETIC_WORKSPACE);
const MALFORMED_PRODUCER_SKILL = 'test-malformed-binding-producer';
const MALFORMED_PRODUCER_PATH = path.join(tempRoot, '.claude', 'skills', MALFORMED_PRODUCER_SKILL, 'SKILL.md');

const producerBindings: ProducerDeliverableBinding[] = [
  {
    producerSkill: 'test-audit-technical-seo',
    deliverableKey: 'schema-recommendations',
    consumers: [{ skill: 'dev-build-astro', input: 'schema_recommendations_path' }]
  },
  {
    producerSkill: 'test-audit-technical-seo',
    deliverableKey: 'meta-mapping',
    consumers: [{ skill: 'dev-build-astro', input: 'meta_mapping_path' }]
  }
];

const consumerManifests: Record<string, InputManifest | null> = {
  'dev-build-astro': {
    required: [
      { key: 'output_path', type: 'path' },
      { key: 'project_name', type: 'string' },
      { key: 'meta_mapping_path', type: 'path' },
      { key: 'schema_recommendations_path', type: 'path' }
    ]
  }
};

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function removeSyntheticFixture(): void {
  fs.rmSync(ROOT_STATE_PATH, { force: true });
  fs.rmSync(SYNTHETIC_CLAUDE_ROOT, { recursive: true, force: true });
  fs.rmSync(SYNTHETIC_SPEC_ROOT, { recursive: true, force: true });
  resetWorkspaceCache();
}

function cleanupFixture(): void {
  project.cleanup();
}

function writeFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  resetWorkspaceCache();
}

function activateSyntheticWorkspace(): void {
  writeFile(ROOT_STATE_PATH, `---
workspace: ${SYNTHETIC_WORKSPACE}
---

# Root State
`);
}

function writeSyntheticWorkspaceBlueprint(inputsBlock: string): void {
  writeFile(path.join(SYNTHETIC_CLAUDE_ROOT, 'manifest.yaml'), `name: ${SYNTHETIC_WORKSPACE}
scope: named
default_artifact_root: ${SYNTHETIC_WORKSPACE}/
default_planning_root: .spec/workspaces/${SYNTHETIC_WORKSPACE}/
`);
  writeFile(path.join(SYNTHETIC_CLAUDE_ROOT, 'blueprints', `${SYNTHETIC_BLUEPRINT}.md`), `---
name: ${SYNTHETIC_BLUEPRINT}
version: "1.0.0"
workspace_package: ${SYNTHETIC_WORKSPACE}
workspace_scope: named
artifact_root: ${SYNTHETIC_WORKSPACE}/
planning_root: .spec/workspaces/${SYNTHETIC_WORKSPACE}/
phases:
  - name: seo-planning
    skill: test-audit-technical-seo
    checkpoint: false
  - name: development-page-assembly
    skill: dev-build-astro
    checkpoint: false
${inputsBlock}
---

# Synthetic Producer Consumer Fixture

The development phase prose mentions schema-recommendations.md and meta-mapping.md in every case.
`);
}

function parsedRoutingInputs(inputsBlock: string): Record<string, ConsumerRoutingInputs[]> {
  activateSyntheticWorkspace();
  writeSyntheticWorkspaceBlueprint(inputsBlock);
  const phases = parseBlueprintPhases(SYNTHETIC_BLUEPRINT)!;
  expect(phases !== null, 'Expected synthetic blueprint to parse').toBeTruthy();
  const routes = phases
    .filter((phase) => phase.skill === 'dev-build-astro')
    .map((phase) => ({
      blueprint: SYNTHETIC_BLUEPRINT,
      phase: phase.name,
      inputs: phase.inputs ?? {}
    }));

  return { 'dev-build-astro': routes };
}

function codesFor(inputsBlock: string): string[] {
  return checkProducerConsumerBindings({
    producerBindings,
    consumerManifests,
    routingInputs: parsedRoutingInputs(inputsBlock)
  }).violations.map((violation) => violation.code);
}

function inputBlock(entries: string[]): string {
  return [
    '    inputs:',
    '      output_path: .',
    '      project_name: fixture',
    ...entries.map((entry) => `      ${entry}: /.spec/workspaces/fixture/${entry}.md`)
  ].join('\n');
}

console.log('Producer Consumer Binding Tests');
console.log('================================');
console.log('');

test('unbound schema recommendations fires BLUEPRINT_KEY_MISSING', () => {
  const codes = codesFor(inputBlock(['meta_mapping_path']));
  expect(codes.includes('BLUEPRINT_KEY_MISSING'), `Expected BLUEPRINT_KEY_MISSING, got ${JSON.stringify(codes)}`).toBeTruthy();
});

test('bound schema recommendations and meta mapping pass', () => {
  const result = checkProducerConsumerBindings({
    producerBindings,
    consumerManifests,
    routingInputs: parsedRoutingInputs(inputBlock(['meta_mapping_path', 'schema_recommendations_path']))
  });
  expect(result.violations.length === 0, `Expected no violations, got ${JSON.stringify(result.violations)}`).toBeTruthy();
});

test('undeclared consumer input fires CONSUMER_INPUT_UNDECLARED', () => {
  const result = checkProducerConsumerBindings({
    producerBindings: [{
      producerSkill: 'test-audit-technical-seo',
      deliverableKey: 'dead-key',
      consumers: [{ skill: 'dev-build-astro', input: 'missing_manifest_key' }]
    }],
    consumerManifests,
    routingInputs: parsedRoutingInputs(inputBlock(['meta_mapping_path']))
  });
  const codes = result.violations.map((violation) => violation.code);
  expect(codes.includes('CONSUMER_INPUT_UNDECLARED'), `Expected CONSUMER_INPUT_UNDECLARED, got ${JSON.stringify(codes)}`).toBeTruthy();
});

test('shared-state binding accepts one producer-owned stored-field to record-field pair', () => {
  const result = checkProducerConsumerBindings({
    producerBindings: [{
      producerSkill: 'admin-activate-partner',
      deliverableKey: 'partner_identity_path',
      consumers: [{
        skill: 'dev-lens-connector',
        shared_state: { stored_field: 'name', record_field: 'id' }
      }]
    }],
    consumerManifests: {},
    routingInputs: {}
  });
  expect(result.violations.length === 0, `Expected shared-state binding to pass, got ${JSON.stringify(result.violations)}`).toBeTruthy();
});

test('shared-state binding permits equal stored and record field names', () => {
  const result = checkProducerConsumerBindings({
    producerBindings: [{
      producerSkill: 'admin-activate-partner',
      deliverableKey: 'partner_identity_path',
      consumers: [{
        skill: 'dev-lens-connector',
        shared_state: { stored_field: 'id', record_field: 'id' }
      }]
    }],
    consumerManifests: {},
    routingInputs: {}
  });
  expect(result.violations.length === 0, `Expected equal shared-state fields to pass, got ${JSON.stringify(result.violations)}`).toBeTruthy();
});

test('malformed shared-state bindings are violations', () => {
  const malformedBindings = [
    { skill: 'dev-lens-connector', shared_state: { stored_field: '', record_field: 'id' } },
    { skill: 'dev-lens-connector', shared_state: { stored_field: 'name' } },
    { skill: 'dev-lens-connector', input: 'partner_identity_path', shared_state: { stored_field: 'name', record_field: 'id' } }
  ] as unknown as ProducesConsumerBinding[];
  const result = checkProducerConsumerBindings({
    producerBindings: [{
      producerSkill: 'admin-activate-partner',
      deliverableKey: 'partner_identity_path',
      consumers: malformedBindings
    }],
    consumerManifests: {},
    routingInputs: {}
  });
  expect(result.violations.length === malformedBindings.length
      && result.violations.every((violation) => violation.code === 'SHARED_STATE_BINDING_INVALID'), `Expected malformed shared-state violations, got ${JSON.stringify(result.violations)}`).toBeTruthy();
});

test('non-object consumer entries are stable violations in the pure check', () => {
  const malformedBindings: unknown[] = [null, 'scalar', []];
  const result = checkProducerConsumerBindings({
    producerBindings: [{
      producerSkill: MALFORMED_PRODUCER_SKILL,
      deliverableKey: 'malformed-binding-fixture',
      consumers: malformedBindings
    }],
    consumerManifests: {},
    routingInputs: {}
  });
  expect(result.violations.length === malformedBindings.length
      && result.violations.every((violation) => violation.code === 'SHARED_STATE_BINDING_INVALID'), `Expected stable non-object violations, got ${JSON.stringify(result.violations)}`).toBeTruthy();
});

test('live registry scan reports non-object consumer entries without throwing', () => {
  writeFile(MALFORMED_PRODUCER_PATH, `---
name: ${MALFORMED_PRODUCER_SKILL}
argument-kind: handoff
output-type: log
produces:
  - key: malformed-binding-fixture
    consumers:
      - null
      - scalar
      - []
---

# Malformed Producer Binding Fixture
`);
  invalidateCache();
  try {
    const result = scanLiveProducerConsumerBindings();
    const violations = result.violations.filter((violation) => violation.producerSkill === MALFORMED_PRODUCER_SKILL);
    expect(violations.length === 3
        && violations.every((violation) => violation.code === 'SHARED_STATE_BINDING_INVALID'), `Expected three live non-object violations, got ${JSON.stringify(violations)}`).toBeTruthy();
  } finally {
    fs.rmSync(path.dirname(MALFORMED_PRODUCER_PATH), { recursive: true, force: true });
    invalidateCache();
  }
});

test('registry parse preserves produces consumer bindings', () => {
  invalidateCache();
  const contract = getSkillContract('test-audit-technical-seo');
  const schemaRecommendations = contract?.produces?.find((entry) => entry.key === 'schema-recommendations');
  const metaMapping = contract?.produces?.find((entry) => entry.key === 'meta-mapping');
  expect(schemaRecommendations?.consumers?.[0]?.input === 'schema_recommendations_path', `Expected schema recommendations consumer binding, got ${JSON.stringify(schemaRecommendations)}`).toBeTruthy();
  expect(metaMapping?.consumers?.[0]?.input === 'meta_mapping_path', `Expected meta mapping consumer binding, got ${JSON.stringify(metaMapping)}`).toBeTruthy();
});

test('registry parse preserves the partner shared-state binding', () => {
  invalidateCache();
  const contract = getSkillContract('admin-activate-partner');
  const partnerIdentity = contract?.produces?.find((entry) => entry.key === 'partner_identity_path');
  const consumer = partnerIdentity?.consumers?.[0];
  expect(consumer !== undefined
      && 'shared_state' in consumer
      && consumer.shared_state?.stored_field === 'name'
      && consumer.shared_state.record_field === 'id', `Expected partner shared-state binding, got ${JSON.stringify(partnerIdentity)}`).toBeTruthy();
});

test('live blueprints bind declared producer deliverables to consumer inputs', () => {
  removeSyntheticFixture();
  const result = scanLiveProducerConsumerBindings();
  // Walk findings report known mid-chain producer gaps (landing composition
  // ia_path/content_path). They are census data with full naming, asserted
  // in the walk reporting test below; this test keeps the hard contract
  // violations at zero.
  expect(result.violations.length === 0, `Expected live producer-consumer scan to pass, got ${JSON.stringify(result.violations, null, 2)}`).toBeTruthy();
  expect(result.compositionFailures.length === 0, `Expected live all-selectable composition to pass, got ${JSON.stringify(result.compositionFailures, null, 2)}`).toBeTruthy();
});

// ---------------------------------------------------------------------------
// Consumer-to-producer walk direction (producer-walk-check leaf).
//
// Pure cases inject walk rows; the receiving-manifest selector is a stub
// returning per-phase manifests, so no fixture contract is consulted.
// Live cases read the real blueprint folders, registry and
// skill-dependencies.yaml through scanLiveProducerConsumerBindings.
// ---------------------------------------------------------------------------

type WalkManifestStub = Record<string, InputManifest>;

function stubSelector(manifests: WalkManifestStub) {
  return (skill: string, route: string | null): InputManifest | null =>
    manifests[`${skill}#${route ?? 'none'}`] ?? null;
}

function walkCase(
  blueprint: string,
  phases: Array<{ name: string; skill: string; route?: string | null; inputs?: Record<string, unknown> }>,
  manifests: WalkManifestStub,
  deps: Record<string, unknown>,
  bindings: unknown[] = []
) {
  return checkConsumerProducerWalk({
    blueprint,
    phases,
    dependencyRegistry: { input_producers: deps as never },
    skillRoutes: {
      'test-producer': ['default'],
      'test-consumer': ['default', 'check'],
      'test-consumer-two': ['default']
    },
    receivingManifest: stubSelector(manifests),
    producerBindings: bindings as never
  });
}

const REQUIRED_SINGLETON = (key: string, pathClass?: 'write-destination'): InputManifest => ({
  required: [{ key, type: 'path', ...(pathClass ? { path_class: pathClass } : {}) }]
});

test('walk: producer in a later phase only fails as PRODUCER_PHASE_AFTER with full naming', () => {
  const phases = [
    { name: 'consumer-phase', skill: 'test-consumer', route: 'default', inputs: {} },
    { name: 'producer-phase', skill: 'test-producer', route: null }
  ];
  const result = walkCase(
    'fixture-blueprint',
    phases,
    { 'test-consumer#default': REQUIRED_SINGLETON('audit_pack') },
    { audit_pack: { producer_skill: 'test-producer' } }
  );
  const finding = result.walkFindings.find((entry) => entry.code === 'PRODUCER_PHASE_AFTER')!;
  expect(finding, `expected PRODUCER_PHASE_AFTER, got ${JSON.stringify(result, null, 2)}`).toBeTruthy();
  expect(finding).toEqual(expect.objectContaining({
    blueprint: 'fixture-blueprint',
    phase: 'consumer-phase',
    route: 'default',
    key: 'audit_pack',
    producer: 'test-producer',
    edge: 'producer-only-later'
  }));
  // A non-excluded active-lane producer edge is what fails the check.
  expect(result.blockedFindings).toEqual([finding]);
});

test('walk: producer absent from the walk fails as PRODUCER_PHASE_MISSING with full naming', () => {
  const phases = [{ name: 'consumer-phase', skill: 'test-consumer', route: 'check', inputs: {} }];
  const result = walkCase(
    'fixture-blueprint',
    phases,
    { 'test-consumer#check': REQUIRED_SINGLETON('ghost_path') },
    { ghost_path: { producer_skill: 'test-ghost-producer' } }
  );
  const finding = result.walkFindings.find((entry) => entry.code === 'PRODUCER_PHASE_MISSING')!;
  expect(finding, `expected PRODUCER_PHASE_MISSING, got ${JSON.stringify(result, null, 2)}`).toBeTruthy();
  expect(finding).toEqual(expect.objectContaining({
    blueprint: 'fixture-blueprint',
    phase: 'consumer-phase',
    route: 'check',
    key: 'ghost_path',
    producer: 'test-ghost-producer',
    edge: 'missing-producer'
  }));
  expect(result.blockedFindings).toEqual([finding]);
});

test('walk: a produces consumer input the route manifest does not declare is CONSUMER_INPUT_UNDECLARED with route naming', () => {
  const phases = [{ name: 'consumer-phase', skill: 'test-consumer', route: 'check', inputs: {} }];
  const result = walkCase(
    'fixture-blueprint',
    phases,
    { 'test-consumer#check': REQUIRED_SINGLETON('audit_pack') },
    { audit_pack: { producer_skill: 'test-producer' } },
    [{
      producerSkill: 'test-producer',
      deliverableKey: 'audit_pack',
      consumers: [{ skill: 'test-consumer', input: 'misspelled_pack' }]
    }]
  );
  const violation = result.violations.find((entry) => entry.code === 'CONSUMER_INPUT_UNDECLARED');
  expect(violation, `expected CONSUMER_INPUT_UNDECLARED, got ${JSON.stringify(result, null, 2)}`).toBeTruthy();
  expect(violation).toEqual(expect.objectContaining({
    blueprint: 'fixture-blueprint',
    phase: 'consumer-phase',
    route: 'check',
    key: 'misspelled_pack',
    producer: 'test-producer',
    edge: 'wrong-key'
  }));
});

test('walk: a phase route the skill does not declare is CONSUMER_ROUTE_UNKNOWN with full naming', () => {
  const phases = [{ name: 'consumer-phase', skill: 'test-consumer', route: 'bogus', inputs: {} }];
  const result = walkCase(
    'fixture-blueprint',
    phases,
    {},
    {},
    [{
      producerSkill: 'test-producer',
      deliverableKey: 'audit_pack',
      consumers: [{ skill: 'test-consumer', input: 'audit_pack' }]
    }]
  );
  const violation = result.violations.find((entry) => entry.code === 'CONSUMER_ROUTE_UNKNOWN');
  expect(violation, `expected CONSUMER_ROUTE_UNKNOWN, got ${JSON.stringify(result, null, 2)}`).toBeTruthy();
  expect(violation).toEqual(expect.objectContaining({
    blueprint: 'fixture-blueprint',
    phase: 'consumer-phase',
    route: 'bogus',
    producer: 'test-producer',
    edge: 'wrong-route'
  }));
});

test('walk: operator/business inputs, output destinations and phase-bound inputs pass', () => {
  const phases = [
    { name: 'producer-phase', skill: 'test-producer', route: null },
    { name: 'consumer-phase', skill: 'test-consumer', route: 'check', inputs: { bound_path: '/x' } }
  ];
  const manifests: WalkManifestStub = {
    'test-consumer#check': {
      required: [
        { key: 'bound_path', type: 'path' },
        { key: 'shared_business', type: 'path' },
        { key: 'output_path', type: 'path', path_class: 'write-destination' },
        { key: 'produced_path', type: 'path' }
      ]
    }
  };
  const result = walkCase('fixture-blueprint', phases, manifests, {
    shared_business: { producer_skill: null, shared_business_mode: 'exact' },
    produced_path: { producer_skill: 'test-producer' }
  });
  expect(result.violations, JSON.stringify(result.violations)).toEqual([]);
  expect(result.walkFindings, JSON.stringify(result.walkFindings)).toEqual([]);
  const byKey = Object.fromEntries(result.classes.map((entry) => [entry.key, entry.class]));
  expect(byKey).toEqual(expect.objectContaining({
    bound_path: 'phase-bound',
    shared_business: 'operator-business',
    output_path: 'output-destination',
    produced_path: 'producer'
  }));
});

test('walk: mutually exclusive blueprint variants are never combined into one requirement set', () => {
  const manifests: WalkManifestStub = {
    'test-consumer#check': {
      variants: [
        {
          when: { blueprint: ['fixture-landing'] },
          required: [{ key: 'landing_copy_path', type: 'path' }]
        },
        {
          when: { blueprint: ['fixture-website'] },
          required: [{ key: 'ia_path', type: 'path' }, { key: 'content_path', type: 'path' }]
        }
      ]
    }
  };
  const landingPhases = [{ name: 'consumer-phase', skill: 'test-consumer', route: 'check', inputs: {} }];
  const deps = {
    landing_copy_path: { producer_skill: 'test-producer' },
    ia_path: { producer_skill: 'test-producer' },
    content_path: { producer_skill: 'test-producer' }
  };
  const landing = walkCase('fixture-landing', landingPhases, manifests, deps);
  expect(landing.violations, JSON.stringify(landing.violations)).toEqual([]);
  const landingKeys = landing.classes.map((entry) => entry.key).sort();
  expect(landingKeys).toEqual(['landing_copy_path']);

  const website = walkCase('fixture-website', landingPhases, manifests, deps);
  const websiteKeys = website.classes.map((entry) => entry.key).sort();
  expect(websiteKeys).toEqual(['content_path', 'ia_path']);
});

test('walk: required keys with no modelled source are listed by name and counted, never violations', () => {
  const manifests: WalkManifestStub = {
    'test-consumer#check': {
      required: [
        { key: 'opaque_path', type: 'path' },
        { key: 'another_unmodelled', type: 'string' }
      ]
    }
  };
  const result = walkCase('fixture-blueprint',
    [{ name: 'consumer-phase', skill: 'test-consumer', route: 'check', inputs: {} }],
    manifests, {});
  expect(result.unmodelledCount).toBe(2);
  const keys = result.unmodelled.map((entry) => entry.key).sort();
  expect(keys).toEqual(['another_unmodelled', 'opaque_path']);
  expect(result.unmodelled.every((entry) =>
    entry.blueprint === 'fixture-blueprint' && entry.phase === 'consumer-phase' && entry.route === 'check')).toBeTruthy();
  expect(result.violations).toEqual([]);
  expect(result.walkFindings).toEqual([]);
});

test('walk: an undetermined when branch is evaluated alone, not merged into the active set', () => {
  const manifests: WalkManifestStub = {
    'test-consumer#check': {
      required: [{ key: 'produced_path', type: 'path' }],
      variants: [
        {
          when: { consent_mode: 'explicit' },
          required: [{ key: 'consent_path', type: 'path' }]
        }
      ]
    }
  };
  const result = walkCase('fixture-blueprint',
    [{ name: 'consumer-phase', skill: 'test-consumer', route: 'check', inputs: {} }],
    manifests,
    {
      produced_path: { producer_skill: 'test-producer' },
      consent_path: { producer_skill: 'test-ghost-producer' }
    });
  // consent_mode cannot be evaluated statically; the branch is still checked
  // and its producer gap is reported as a finding, never merged into the
  // always-active requirement set.
  const keys = result.classes.map((entry) => entry.key).sort();
  expect(keys).toEqual(['consent_path', 'produced_path']);
  expect(result.walkFindings.find((entry) => entry.key === 'consent_path' && entry.code === 'PRODUCER_PHASE_MISSING')).toBeTruthy();
  // A branch that cannot be active at runtime reports but never blocks.
  expect(result.blockedFindings.find((entry) => entry.key === 'consent_path')).toBeUndefined();
});

test('live: every shipped blueprint resolves and the walk scan reports its classes', () => {
  removeSyntheticFixture();
  const folderCount = fs.readdirSync(path.join(tempRoot, '.claude', 'workspaces'))
    .filter((workspace) => fs.existsSync(path.join(tempRoot, '.claude', 'workspaces', workspace, 'blueprints')))
    .flatMap((workspace) => fs.readdirSync(path.join(tempRoot, '.claude', 'workspaces', workspace, 'blueprints')))
    .filter((name) => name.endsWith('.md') && !name.startsWith('_')).length;
  const result = scanLiveProducerConsumerBindings();
  expect(result.coveredBlueprints.length >= folderCount,
    `expected coverage of ${folderCount} folder blueprints, got ${JSON.stringify(result.coveredBlueprints)}`).toBeTruthy();
  expect(result.coveredBlueprints).toContain('landing-pages/advertising-landing-page');
  expect(result.violations, JSON.stringify(result.violations, null, 2)).toEqual([]);
  expect(result.compositionFailures, JSON.stringify(result.compositionFailures, null, 2)).toEqual([]);
  expect(result.unmodelledCount === result.unmodelled.length,
    `unmodelledCount ${result.unmodelledCount} must equal the listed entries ${result.unmodelled.length}`).toBeTruthy();
  for (const entry of result.unmodelled) {
    expect(entry.key.length > 0 && entry.phase.length > 0,
      `unmodelled entry must name key and phase: ${JSON.stringify(entry)}`).toBeTruthy();
  }
  for (const finding of result.walkFindings) {
    expect(finding.blueprint.length > 0 && finding.phase.length > 0 && finding.key.length > 0,
      `walk finding must carry full naming: ${JSON.stringify(finding)}`).toBeTruthy();
  }
  // The repository gate: only excluded out-of-chart gaps may survive as
  // operator findings; any other producer edge fails the check.
  expect(result.blockedFindings, JSON.stringify(result.blockedFindings, null, 2)).toEqual([]);
  expect(result.operatorFindings.map((finding) => [finding.blueprint, finding.phase, finding.key].join(' | ')).sort()).toEqual([
    'landing-pages/advertising-landing-page | design-components | content_path',
    'landing-pages/advertising-landing-page | mockups-refine | content_path'
  ]);
  // Emit the census through the check surface: names, count and excluded
  // operator findings must appear in the check's own output on success.
  console.log(JSON.stringify({
    unmodelledCount: result.unmodelledCount,
    unmodelled: result.unmodelled,
    operatorFindings: result.operatorFindings,
    blockedFindings: result.blockedFindings
  }));
});

test('live: redirect-rebuild resolves to the rebuild route and reports no producer gap', () => {
  removeSyntheticFixture();
  // #676: redirect-continuity's redirect-rebuild phase dispatches
  // dev-build-astro route rebuild carrying only project_path; the same
  // extension phase is inserted for the three website blueprints, whose
  // development-build-verify phases keep route build-verify with their
  // required inputs bound. The rebuild route's receiving manifest is the
  // single-entry phases/rebuild.md, so the walk sees project_path alone.
  const result = scanLiveProducerConsumerBindings();
  expect(result.walkFindings.filter((finding) => finding.phase === 'redirect-rebuild'),
    `redirect-rebuild walk findings: ${JSON.stringify(result.walkFindings.filter((finding) => finding.phase === 'redirect-rebuild'))}`).toEqual([]);
  const rebuildClasses = result.classes.filter((entry) => entry.phase === 'redirect-rebuild');
  expect(rebuildClasses.map((entry) => `${entry.blueprint} | ${entry.route} | ${entry.key} | ${entry.class}`).sort()).toEqual([
    'website/ecommerce-website | rebuild | project_path | phase-bound',
    'website/local-business-website | rebuild | project_path | phase-bound',
    'website/national-brand-website | rebuild | project_path | phase-bound',
    'website/technical-seo-fix | rebuild | project_path | phase-bound'
  ]);
  const receiving = resolveReceivingManifest('dev-build-astro', 'rebuild');
  const required = receiving.kind === 'manifest' ? (receiving.manifest.required ?? []) : [];
  const optional = receiving.kind === 'manifest' ? (receiving.manifest.optional ?? []) : [];
  expect(receiving.kind === 'manifest'
    && required.length === 1
    && required[0].key === 'project_path'
    && required[0].type === 'path'
    && optional.length === 0,
    `rebuild receiving manifest must require project_path alone, got ${JSON.stringify(receiving)}`).toBeTruthy();
  for (const entry of result.classes.filter((row) => row.phase === 'development-build-verify')) {
    expect(entry.route === 'build-verify',
      `development-build-verify must keep route build-verify, got ${JSON.stringify(entry)}`).toBeTruthy();
  }
});

afterAll(() => {
  cleanupFixture();
});

test('live: walk receiving contracts preserve absent manifests and reject missing receiving files', () => {
  removeSyntheticFixture();
  const result: ReturnType<typeof scanLiveProducerConsumerBindings> = scanLiveProducerConsumerBindings();
  const batchPhases: string[] = ['mockups', 'composition-maps'];
  expect(result.classes.filter((entry) => entry.blueprint === 'landing-pages/advertising-landing-page'
    && batchPhases.includes(entry.phase))).toEqual([]);

  const entry: string = getSkillByName('write-draft-landing-copy')!.routes!.prep[0];
  const receivingPath: string = resolveSubroutinePath('write-draft-landing-copy', entry);
  const contents: string = fs.readFileSync(receivingPath, 'utf8');
  fs.unlinkSync(receivingPath);
  try {
    expect(() => scanLiveProducerConsumerBindings()).toThrow(ReceivingContractError);
  } finally {
    fs.writeFileSync(receivingPath, contents, 'utf8');
  }
});

test('walk: landing execution needs an earlier prep occurrence of its producer skill', () => {
  removeSyntheticFixture();
  const phases: NonNullable<ReturnType<typeof parseBlueprintPhases>> = parseBlueprintPhases('landing-pages/advertising-landing-page')!;
  const receivingManifest = (skill: string, route: string | null): InputManifest | null => {
    const resolved: ReturnType<typeof resolveReceivingManifest> = resolveReceivingManifest(skill, route);
    return resolved.kind === 'manifest' ? resolved.manifest : null;
  };
  const input: Omit<ConsumerProducerWalkCheckInput, 'phases'> = {
    blueprint: 'landing-pages/advertising-landing-page',
    dependencyRegistry: loadSkillDependencies(),
    skillRoutes: {},
    receivingManifest
  };
  const missingPrep: ReturnType<typeof checkConsumerProducerWalk> = checkConsumerProducerWalk({
    ...input,
    phases: phases.filter((phase) => phase.name !== 'copy-prep')
  });
  expect(missingPrep.walkFindings).toContainEqual(expect.objectContaining({
    code: 'PRODUCER_PHASE_AFTER',
    blueprint: input.blueprint,
    phase: 'copy-execution',
    route: 'execution',
    key: 'section_sequence_path',
    producer: 'write-draft-landing-copy',
    edge: 'producer-only-later'
  }));
  const healthy: ReturnType<typeof checkConsumerProducerWalk> = checkConsumerProducerWalk({ ...input, phases });
  expect(healthy.walkFindings.filter((finding) => finding.phase === 'copy-execution'
    && finding.key === 'section_sequence_path')).toEqual([]);

  const concurrent: NonNullable<ReturnType<typeof parseBlueprintPhases>> = phases.map((phase) =>
    phase.name === 'copy-execution' ? { ...phase, parallel_with: 'copy-prep' } : phase);
  const sameSlot: ReturnType<typeof checkConsumerProducerWalk> = checkConsumerProducerWalk({ ...input, phases: concurrent });
  expect(sameSlot.walkFindings).toContainEqual(expect.objectContaining({
    phase: 'copy-execution', key: 'section_sequence_path', code: 'PRODUCER_PHASE_AFTER'
  }));
});

test('bindings: website assembly keeps its blueprint-variant-required schema binding', () => {
  removeSyntheticFixture();
  const manifest: InputManifest = getSkillByName('dev-build-astro')!.inputs!;
  const declaration: ProducesEntry =
    getSkillContract('test-audit-technical-seo')!.produces!.find((entry) => entry.key === 'schema-recommendations')!;
  const phases: NonNullable<ReturnType<typeof parseBlueprintPhases>> = parseBlueprintPhases('website/local-business-website')!;
  const phase: (typeof phases)[number] = phases.find((entry) => entry.skill === 'dev-assemble-batch')!;
  const binding: ProducerDeliverableBinding = {
    producerSkill: 'test-audit-technical-seo',
    deliverableKey: declaration.key,
    consumers: declaration.consumers!
  };
  const routing: ConsumerRoutingInputs = {
    blueprint: 'website/local-business-website',
    phase: phase.name,
    inputs: phase.inputs!
  };
  const input: Omit<ProducerConsumerBindingCheckInput, 'routingInputs'> = {
    producerBindings: [binding],
    consumerManifests: { 'dev-assemble-batch': manifest }
  };
  const missing: ReturnType<typeof checkProducerConsumerBindings> = checkProducerConsumerBindings({
    ...input,
    routingInputs: {
      'dev-assemble-batch': [{
        ...routing,
        inputs: Object.fromEntries(Object.entries(routing.inputs).filter(([key]) => key !== 'schema_recommendations_path'))
      }]
    }
  });
  expect(missing.violations).toContainEqual(expect.objectContaining({
    code: 'BLUEPRINT_KEY_MISSING',
    blueprint: routing.blueprint,
    phase: phase.name,
    consumerSkill: 'dev-assemble-batch',
    expectedInput: 'schema_recommendations_path'
  }));
  expect(checkProducerConsumerBindings({
    ...input, routingInputs: { 'dev-assemble-batch': [routing] }
  }).violations).toEqual([]);
  expect(checkProducerConsumerBindings({
    ...input,
    routingInputs: { 'dev-assemble-batch': [{ ...routing, blueprint: 'landing-pages/advertising-landing-page', inputs: {} }] }
  }).violations).toEqual([]);
});

// dead-variant-conditions leaf: the four skills' manifests must not carry a
// `when` keyed on `subroutines` or `target` (never matchable), the deletions
// must not keep emptied keys, and the live walk must lose exactly the
// undetermined branches those variants produced.
const DEAD_VARIANT_SKILLS = ['write-content', 'dev-build-astro', 'design-create-design-system', 'dev-lens-connector'];

test('live: the four skills carry no variant keyed on subroutines or target', () => {
  removeSyntheticFixture();
  for (const skillName of DEAD_VARIANT_SKILLS) {
    const skill = getSkillByName(skillName);
    expect(skill, `expected registry entry for ${skillName}`).toBeTruthy();
    const variants = skill!.inputs?.variants ?? [];
    for (const variant of variants) {
      const deadKeys = Object.keys(variant.when).filter((key) => key === 'subroutines' || key === 'target');
      expect(deadKeys, `${skillName} variant must not key on ${deadKeys.join(', ')}`).toEqual([]);
    }
    // Variants on other fields stay: dev-build-astro keeps its blueprint
    // variants (website inputs, and offer_slug for the landing blueprint).
    if (skillName === 'dev-build-astro') {
      for (const variant of variants) {
        expect(Object.keys(variant.when ?? {}), 'dev-build-astro variants key on blueprint').toEqual(['blueprint']);
      }
      const keepsWebsite = variants.some((variant) => {
        const blueprint = (variant.when as Record<string, unknown>).blueprint;
        return Array.isArray(blueprint) && blueprint.includes('local-business-website');
      });
      expect(keepsWebsite, 'dev-build-astro keeps its website blueprint variant').toBe(true);
    }
  }
  // Emptied keys are removed, not left as shells (registry normalizes both
  // absent and empty inputs to null, so check the raw front matter).
  const rawInputsOf = (skillName: string): Record<string, unknown> | undefined => {
    const fm = extractFrontmatter(fs.readFileSync(resolveInRepo(`.claude/skills/${skillName}/SKILL.md`), 'utf8'));
    expect(fm !== null && !isFrontmatterError(fm), `${skillName} front matter must parse`).toBe(true);
    return (fm as Record<string, unknown>).inputs as Record<string, unknown> | undefined;
  };
  for (const skillName of ['write-content', 'design-create-design-system']) {
    const raw = rawInputsOf(skillName);
    expect(raw !== undefined && typeof raw === 'object' && !Object.hasOwn(raw, 'variants'), `${skillName} drops its emptied variants key`).toBeTruthy();
  }
  expect(rawInputsOf('dev-lens-connector') === undefined, 'dev-lens-connector drops its emptied inputs block').toBe(true);
});

test('live: no undetermined walk finding remains on the four skills phases', () => {
  removeSyntheticFixture();
  const relevant = new Set(DEAD_VARIANT_SKILLS);
  const phaseSkill = new Map<string, string>();
  for (const blueprint of listAvailableBlueprints()) {
    const resolution = parseAllSelectablePhases(blueprint.qualified_name);
    if (resolution.status !== 'resolved') continue;
    for (const phase of resolution.phases) {
      phaseSkill.set(`${blueprint.qualified_name}::${phase.name}`, phase.skill);
    }
  }
  const onRelevantPhase = (entry: { blueprint: string; phase: string; producer?: string }): boolean =>
    relevant.has(phaseSkill.get(`${entry.blueprint}::${entry.phase}`) ?? '') ||
    (entry.producer !== undefined && relevant.has(entry.producer));

  const result = scanLiveProducerConsumerBindings();
  expect(result.walkFindings.filter((entry) => entry.lane === 'undetermined' && onRelevantPhase(entry)),
    'undetermined walk findings the deleted variants produced must be gone').toEqual([]);
  expect(result.blockedFindings.filter(onRelevantPhase),
    'blocked findings on the four skills phases').toEqual([]);
  expect(result.classes.filter((entry) => onRelevantPhase(entry)
    && phaseSkill.get(`${entry.blueprint}::${entry.phase}`) === 'design-create-design-system'
    && entry.key === 'design_system_path'),
    'design_system_path classes the deleted design-system variant produced must be gone').toEqual([]);
});

