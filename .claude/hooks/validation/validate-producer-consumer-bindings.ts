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

function sharedStateFields(binding: ProducesConsumerBinding): { storedField: string; recordField: string } | null {
  if (!('shared_state' in binding) || binding.shared_state === undefined || 'input' in binding) {
    return null;
  }
  const sharedState: unknown = binding.shared_state;
  if (typeof sharedState !== 'object' || sharedState === null || Array.isArray(sharedState)) {
    return null;
  }
  const { stored_field: storedField, record_field: recordField } = sharedState as Record<string, unknown>;
  return typeof storedField === 'string' && storedField.trim() !== ''
    && typeof recordField === 'string' && recordField.trim() !== ''
    ? { storedField, recordField }
    : null;
}

function malformedBindingViolation(
  producerSkill: string,
  deliverableKey: string,
  consumer: ProducesConsumerBinding
): BindingViolation[] {
  const consumerSkill = validBindingSkill(consumer);
  const hasInput = 'input' in consumer && typeof consumer.input === 'string' && consumer.input.trim() !== '';
  const sharedState = sharedStateFields(consumer);
  return consumerSkill !== null && ((hasInput && sharedState === null && !('shared_state' in consumer)) || (!hasInput && sharedState !== null))
    ? []
    : [{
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
        const fields = sharedStateFields(consumer) as { storedField: string; recordField: string };
        return fields.storedField === fields.recordField
          ? [{
              code: 'SHARED_STATE_BINDING_INVALID' as const,
              producerSkill: binding.producerSkill,
              deliverableKey: binding.deliverableKey,
              consumerSkill: consumer.skill,
              storedField: fields.storedField,
              recordField: fields.recordField
            }]
          : [];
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
