
import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import type { ConsumerRoutingInputs, ProducerDeliverableBinding } from '../validation/validate-producer-consumer-bindings';
import type { InputManifest, ProducesConsumerBinding } from '../types/contracts';

import { afterAll, test, expect } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('producer-consumer-bindings-');
const tempRoot = project.root;
for (const subtree of [['workspaces'], ['skills'], ['extensions'], ['schemas']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const {
  checkProducerConsumerBindings,
  scanLiveProducerConsumerBindings
} = require('../validation/validate-producer-consumer-bindings') as typeof import('../validation/validate-producer-consumer-bindings');
const { parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { getSkillContract, invalidateCache } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');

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
      { key: 'project_name', type: 'string' }
    ],
    optional: [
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
  const phases = parseBlueprintPhases(SYNTHETIC_BLUEPRINT);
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

test('prose-only schema recommendations still fires BLUEPRINT_KEY_MISSING', () => {
  const codes = codesFor(inputBlock(['meta_mapping_path']));
  expect(codes.includes('BLUEPRINT_KEY_MISSING'), `Expected BLUEPRINT_KEY_MISSING, got ${JSON.stringify(codes)}`).toBeTruthy();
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
  expect(result.violations.length === 0, `Expected live producer-consumer scan to pass, got ${JSON.stringify(result.violations, null, 2)}`).toBeTruthy();
  expect(result.compositionFailures.length === 0, `Expected live all-selectable composition to pass, got ${JSON.stringify(result.compositionFailures, null, 2)}`).toBeTruthy();
});

afterAll(() => {
  cleanupFixture();
});

