import * as fs from 'fs';
import * as path from 'path';
import { getSkillByName, getSkillInputs, getSkillRegistry } from '../infrastructure/skill-registry';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { repoRoot } from '../infrastructure/paths';
import { formatInvalidSelection, parseAllSelectablePhases } from '../infrastructure/phase-actor';
import type {
  InputManifest,
  ManifestEntry,
  ProducesConsumerBinding,
  ProducesDeliverableConsumerBinding
} from '../types/contracts';

const LIVE_BLUEPRINTS = [
  'website/local-business-website',
  'website/national-brand-website',
  'website/ecommerce-website'
] as const;

export type BindingViolationCode =
  | 'CONSUMER_INPUT_UNDECLARED'
  | 'BLUEPRINT_KEY_MISSING'
  | 'SHARED_STATE_BINDING_INVALID';

export interface ProducerDeliverableBinding {
  producerSkill: string;
  deliverableKey: string;
  consumers: unknown[];
}

export interface ConsumerRoutingInputs {
  blueprint: string;
  phase: string;
  inputs: Record<string, unknown>;
}

export interface ProducerConsumerBindingCheckInput {
  producerBindings: ProducerDeliverableBinding[];
  consumerManifests: Record<string, InputManifest | null>;
  routingInputs: Record<string, ConsumerRoutingInputs[]>;
}

export interface BindingViolation {
  code: BindingViolationCode;
  producerSkill: string;
  deliverableKey: string;
  consumerSkill: string;
  expectedInput?: string;
  storedField?: string;
  recordField?: string;
  blueprint?: string;
  phase?: string;
}

export interface ProducerConsumerBindingCheckResult {
  violations: BindingViolation[];
  compositionFailures: CompositionFailure[];
}

export interface CompositionFailure {
  blueprint: string;
  message: string;
}

function manifestEntries(manifest: InputManifest): ManifestEntry[] {
  return [
    ...(manifest.required ?? []),
    ...(manifest.optional ?? []),
    ...(manifest.variants ?? []).flatMap((variant) => variant.required ?? [])
  ];
}

function manifestDeclaresInput(manifest: InputManifest | null, input: string): boolean {
  return manifest !== null && manifestEntries(manifest).some((entry) => entry.key === input);
}

function inputExists(inputs: Record<string, unknown>, input: string): boolean {
  return Object.prototype.hasOwnProperty.call(inputs, input);
}

interface SharedStateFields {
  storedField: string;
  recordField: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonBlankString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function sharedStateFields(binding: Record<string, unknown>): SharedStateFields | null {
  if (!('shared_state' in binding)) return null;
  if ('input' in binding) return null;
  const sharedState = binding.shared_state;
  if (!isRecord(sharedState)) return null;
  const storedField = nonBlankString(sharedState.stored_field);
  if (storedField === null) return null;
  const recordField = nonBlankString(sharedState.record_field);
  return recordField === null ? null : { storedField, recordField };
}

function parseConsumerBinding(value: unknown): ProducesConsumerBinding | null {
  if (!isRecord(value)) return null;
  const skill = nonBlankString(value.skill);
  if (skill === null) return null;
  if ('input' in value) {
    const input = nonBlankString(value.input);
    return input !== null && !('shared_state' in value) ? { skill, input } : null;
  }
  const fields = sharedStateFields(value);
  return fields === null
    ? null
    : { skill, shared_state: { stored_field: fields.storedField, record_field: fields.recordField } };
}

function invalidConsumerBinding(
  producerSkill: string,
  deliverableKey: string,
  value: unknown
): BindingViolation {
  return {
    code: 'SHARED_STATE_BINDING_INVALID',
    producerSkill,
    deliverableKey,
    consumerSkill: isRecord(value) ? nonBlankString(value.skill) ?? '<invalid>' : '<invalid>'
  };
}

export function checkProducerConsumerBindings(
  input: ProducerConsumerBindingCheckInput
): ProducerConsumerBindingCheckResult {
  const violations = input.producerBindings.flatMap((binding) =>
    binding.consumers.flatMap((value) => {
      const consumer = parseConsumerBinding(value);
      if (consumer === null) {
        return [invalidConsumerBinding(binding.producerSkill, binding.deliverableKey, value)];
      }
      if ('shared_state' in consumer) {
        return [];
      }
      const manifest = input.consumerManifests[consumer.skill] ?? null;
      const manifestViolations: BindingViolation[] = manifestDeclaresInput(manifest, consumer.input)
        ? []
        : [{
            code: 'CONSUMER_INPUT_UNDECLARED',
            producerSkill: binding.producerSkill,
            deliverableKey: binding.deliverableKey,
            consumerSkill: consumer.skill,
            expectedInput: consumer.input
          }];
      const blueprintViolations = (input.routingInputs[consumer.skill] ?? [])
        .filter((route) => !inputExists(route.inputs, consumer.input))
        .map((route): BindingViolation => ({
          code: 'BLUEPRINT_KEY_MISSING',
          producerSkill: binding.producerSkill,
          deliverableKey: binding.deliverableKey,
          consumerSkill: consumer.skill,
          expectedInput: consumer.input,
          blueprint: route.blueprint,
          phase: route.phase
        }));

      return [...manifestViolations, ...blueprintViolations];
    })
  );

  return { violations, compositionFailures: [] };
}

function producerBindingsFromRegistry(): ProducerDeliverableBinding[] {
  return getSkillRegistry().skills.flatMap((skill) =>
    (skill.produces ?? [])
      .filter((entry) => (entry.consumers ?? []).length > 0)
      .map((entry) => ({
        producerSkill: skill.name,
        deliverableKey: entry.key,
        consumers: entry.consumers ?? []
      }))
  );
}

function batchParentSkill(skillName: string): string | null {
  const skill = getSkillByName(skillName);
  if (!skill?.path) return null;
  let content: string;
  try {
    content = fs.readFileSync(path.join(repoRoot(), skill.path), 'utf8');
  } catch {
    return null;
  }
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) return null;
  const batch = frontmatter.batch;
  if (typeof batch !== 'object' || batch === null || Array.isArray(batch)) return null;
  const parent = (batch as Record<string, unknown>).parent;
  return typeof parent === 'string' && parent.trim() !== '' ? parent : null;
}

function consumerSkillInputs(skillName: string): InputManifest | null {
  const manifest = getSkillInputs(skillName);
  if (manifest !== null) return manifest;
  const parent = batchParentSkill(skillName);
  return parent === null ? null : getSkillInputs(parent);
}

function consumerManifestsFor(bindings: ProducerDeliverableBinding[]): Record<string, InputManifest | null> {
  return Object.fromEntries(
    [...new Set(bindings.flatMap((binding) => binding.consumers
      .map(parseConsumerBinding)
      .filter((consumer): consumer is ProducesDeliverableConsumerBinding => consumer !== null && 'input' in consumer)
      .map((consumer) => consumer.skill)))]
      .map((skill) => [skill, consumerSkillInputs(skill)])
  );
}

function liveRoutingInputsFor(bindings: ProducerDeliverableBinding[]): {
  routingInputs: Record<string, ConsumerRoutingInputs[]>;
  compositionFailures: CompositionFailure[];
} {
  const consumerSkills = new Set(bindings.flatMap((binding) => binding.consumers
    .map(parseConsumerBinding)
    .filter((consumer): consumer is ProducesDeliverableConsumerBinding => consumer !== null && 'input' in consumer)
    .map((consumer) => consumer.skill)));
  const resolutions = LIVE_BLUEPRINTS.map((blueprint) => ({
    blueprint,
    resolution: parseAllSelectablePhases(blueprint)
  }));
  const compositionFailures = resolutions.flatMap(({ blueprint, resolution }): CompositionFailure[] => {
    if (resolution.status === 'resolved') return [];
    return [{
      blueprint,
      message: resolution.status === 'invalid-selection'
        ? formatInvalidSelection(resolution)
        : `Blueprint ${blueprint} is unavailable: ${resolution.reason}`
    }];
  });
  const entries = [...consumerSkills].map((consumerSkill) => {
    const routes = resolutions.flatMap(({ blueprint, resolution }) =>
      (resolution.status === 'resolved' ? resolution.phases : [])
        .filter((phase) => phase.skill === consumerSkill)
        .map((phase) => ({
          blueprint,
          phase: phase.name,
          inputs: phase.inputs ?? {}
        }))
    );

    return [consumerSkill, routes] as const;
  });

  return { routingInputs: Object.fromEntries(entries), compositionFailures };
}

export function scanLiveProducerConsumerBindings(): ProducerConsumerBindingCheckResult {
  const producerBindings = producerBindingsFromRegistry();
  const liveRouting = liveRoutingInputsFor(producerBindings);
  const bindingResult = checkProducerConsumerBindings({
    producerBindings,
    consumerManifests: consumerManifestsFor(producerBindings),
    routingInputs: liveRouting.routingInputs
  });
  return { ...bindingResult, compositionFailures: liveRouting.compositionFailures };
}
