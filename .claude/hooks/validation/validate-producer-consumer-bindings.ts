import { getSkillInputs, getSkillRegistry } from '../infrastructure/skill-registry';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import type { InputManifest, ManifestEntry, ProducesConsumerBinding } from '../types/contracts';

const LIVE_BLUEPRINTS = [
  'website/local-business-website',
  'website/national-brand-website',
  'website/ecommerce-website'
] as const;

export type BindingViolationCode = 'CONSUMER_INPUT_UNDECLARED' | 'BLUEPRINT_KEY_MISSING';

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
  expectedInput: string;
  blueprint?: string;
  phase?: string;
}

export interface ProducerConsumerBindingCheckResult {
  violations: BindingViolation[];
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

export function checkProducerConsumerBindings(
  input: ProducerConsumerBindingCheckInput
): ProducerConsumerBindingCheckResult {
  const violations = input.producerBindings.flatMap((binding) =>
    binding.consumers.flatMap((consumer) => {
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

  return { violations };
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
    [...new Set(bindings.flatMap((binding) => binding.consumers.map((consumer) => consumer.skill)))]
      .map((skill) => [skill, getSkillInputs(skill)])
  );
}

function liveRoutingInputsFor(bindings: ProducerDeliverableBinding[]): Record<string, ConsumerRoutingInputs[]> {
  const consumerSkills = new Set(bindings.flatMap((binding) => binding.consumers.map((consumer) => consumer.skill)));
  const entries = [...consumerSkills].map((consumerSkill) => {
    const routes = LIVE_BLUEPRINTS.flatMap((blueprint) =>
      (parseBlueprintPhases(blueprint) ?? [])
        .filter((phase) => phase.skill === consumerSkill)
        .map((phase) => ({
          blueprint,
          phase: phase.name,
          inputs: phase.inputs ?? {}
        }))
    );

    return [consumerSkill, routes] as const;
  });

  return Object.fromEntries(entries);
}

export function scanLiveProducerConsumerBindings(): ProducerConsumerBindingCheckResult {
  const producerBindings = producerBindingsFromRegistry();
  return checkProducerConsumerBindings({
    producerBindings,
    consumerManifests: consumerManifestsFor(producerBindings),
    routingInputs: liveRoutingInputsFor(producerBindings)
  });
}
