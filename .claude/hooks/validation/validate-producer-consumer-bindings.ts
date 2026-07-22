import { getSkillInputs, getSkillRegistry } from '../infrastructure/skill-registry';
import { formatInvalidSelection, parseAllSelectablePhases } from '../infrastructure/phase-actor';
import type { InputManifest, ManifestEntry, ProducesConsumerBinding } from '../types/contracts';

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
  consumers: ProducesConsumerBinding[];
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

function validBindingSkill(binding: ProducesConsumerBinding): string | null {
  return typeof binding.skill === 'string' && binding.skill.trim() !== '' ? binding.skill : null;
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

function sharedStateFields(binding: ProducesConsumerBinding): SharedStateFields | null {
  if (!('shared_state' in binding)) return null;
  if ('input' in binding) return null;
  const sharedState: unknown = binding.shared_state;
  if (!isRecord(sharedState)) return null;
  const storedField = nonBlankString(sharedState.stored_field);
  if (storedField === null) return null;
  const recordField = nonBlankString(sharedState.record_field);
  return recordField === null ? null : { storedField, recordField };
}

function validBindingVariant(binding: ProducesConsumerBinding): boolean {
  if ('input' in binding) return nonBlankString(binding.input) !== null && !('shared_state' in binding);
  return sharedStateFields(binding) !== null;
}

function malformedBindingViolation(
  producerSkill: string,
  deliverableKey: string,
  consumer: ProducesConsumerBinding
): BindingViolation[] {
  const consumerSkill = validBindingSkill(consumer);
  if (consumerSkill !== null && validBindingVariant(consumer)) return [];
  return [{
    code: 'SHARED_STATE_BINDING_INVALID',
    producerSkill,
    deliverableKey,
    consumerSkill: consumerSkill ?? '<invalid>'
  }];
}

export function checkProducerConsumerBindings(
  input: ProducerConsumerBindingCheckInput
): ProducerConsumerBindingCheckResult {
  const violations = input.producerBindings.flatMap((binding) =>
    binding.consumers.flatMap((consumer) => {
      const malformed = malformedBindingViolation(binding.producerSkill, binding.deliverableKey, consumer);
      if (malformed.length > 0) return malformed;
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

function consumerManifestsFor(bindings: ProducerDeliverableBinding[]): Record<string, InputManifest | null> {
  return Object.fromEntries(
    [...new Set(bindings.flatMap((binding) => binding.consumers
      .filter((consumer): consumer is Extract<ProducesConsumerBinding, { input: string }> => 'input' in consumer)
      .map((consumer) => consumer.skill)))]
      .map((skill) => [skill, getSkillInputs(skill)])
  );
}

function liveRoutingInputsFor(bindings: ProducerDeliverableBinding[]): {
  routingInputs: Record<string, ConsumerRoutingInputs[]>;
  compositionFailures: CompositionFailure[];
} {
  const consumerSkills = new Set(bindings.flatMap((binding) => binding.consumers
    .filter((consumer): consumer is Extract<ProducesConsumerBinding, { input: string }> => 'input' in consumer)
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
