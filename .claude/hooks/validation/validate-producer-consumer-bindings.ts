import * as fs from 'fs';
import * as path from 'path';
import { getSkillByName, getSkillInputs, getSkillRegistry } from '../infrastructure/skill-registry';
import { batchParentFromContent } from '../infrastructure/frontmatter-utils';
import { listAvailableBlueprints } from '../infrastructure/blueprint-resolution';
import { repoRoot } from '../infrastructure/paths';
import { computePhaseSlots, formatInvalidSelection, parseAllSelectablePhases, type ParsedPhase, type PhaseSlot } from '../infrastructure/phase-actor';
import { loadSkillDependencies } from '../infrastructure/handoff-resolver';
import { resolveReceivingManifest } from '../infrastructure/subroutine-registry';
import type {
  InputManifest,
  ManifestEntry,
  ProducesConsumerBinding,
  ProducesDeliverableConsumerBinding
} from '../types/contracts';

export type BindingViolationCode =
  | 'CONSUMER_INPUT_UNDECLARED'
  | 'BLUEPRINT_KEY_MISSING'
  | 'SHARED_STATE_BINDING_INVALID'
  | 'CONSUMER_ROUTE_UNKNOWN';

export interface ProducerDeliverableBinding {
  producerSkill: string;
  deliverableKey: string;
  consumers: unknown[];
}

export interface ConsumerRoutingInputs {
  blueprint: string;
  phase: string;
  route?: string | null;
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
  route?: string | null;
  key?: string;
  producer?: string;
  edge?: 'wrong-key' | 'wrong-route';
}

export type WalkFindingCode = 'PRODUCER_PHASE_MISSING' | 'PRODUCER_PHASE_AFTER';

export interface WalkFinding {
  code: WalkFindingCode;
  blueprint: string;
  phase: string;
  route: string | null;
  key: string;
  producer: string;
  edge: 'missing-producer' | 'producer-only-later';
  // 'active' findings come from inputs admission actually requires;
  // 'undetermined' findings come from a when branch that cannot be
  // evaluated statically and can never activate on this walk.
  lane: 'active' | 'undetermined';
}

export type WalkInputClass = 'producer' | 'phase-bound' | 'operator-business' | 'output-destination' | 'unmodelled';

export interface WalkInputClassification {
  blueprint: string;
  phase: string;
  route: string | null;
  key: string;
  class: WalkInputClass;
  producer?: string;
}

export interface UnmodelledInput {
  blueprint: string;
  phase: string;
  route: string | null;
  key: string;
}

export interface ProducerConsumerBindingCheckResult {
  violations: BindingViolation[];
  compositionFailures: CompositionFailure[];
}

export interface WalkPhaseInput {
  name: string;
  skill: string;
  actor?: 'user' | 'system' | 'skill' | null;
  route?: string | null;
  parallel_with?: string | null;
  inputs?: Record<string, unknown>;
}

export interface ProducerDependencyEntry {
  producer_skill?: string | string[] | null;
  resolver_skip?: boolean;
  shared_business_mode?: string;
  canonical_paths?: string[];
  output_path_pattern?: string | null;
}

export type WalkGapExclusion = (finding: WalkFinding) => boolean;

export interface ConsumerProducerWalkCheckInput {
  blueprint: string;
  phases: WalkPhaseInput[];
  dependencyRegistry: { input_producers?: Record<string, ProducerDependencyEntry>;
  };
  skillRoutes: Record<string, string[] | null>;
  receivingManifest: (skill: string, route: string | null) => InputManifest | null;
  producerBindings?: ProducerDeliverableBinding[];
  // Out-of-chart gaps the design excludes from repair: they report as
  // operatorFindings and never block. Any other active finding blocks.
  exclusions?: WalkGapExclusion;
}

export interface ConsumerProducerWalkCheckResult {
  violations: BindingViolation[];
  walkFindings: WalkFinding[];
  blockedFindings: WalkFinding[];
  operatorFindings: WalkFinding[];
  unmodelled: UnmodelledInput[];
  unmodelledCount: number;
  classes: WalkInputClassification[];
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
      // A produces binding compels binding only where the consumer manifest
      // requires the input. Optional inputs stay optional: a blueprint that
      // has no producer for them legitimately leaves the key unbound.
      const blueprintViolations = (input.routingInputs[consumer.skill] ?? [])
        .filter((route) => {
          const required: ManifestEntry[] = [
            ...(manifest?.required ?? []),
            ...matchedVariantRequiredEntries(manifest, route.inputs, {
              blueprint: route.blueprint, phase: route.phase, route: route.route ?? null, skill: consumer.skill
            })
          ];
          return required.some((entry) => entry.key === consumer.input) && !inputExists(route.inputs, consumer.input);
        })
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
  return batchParentFromContent(content);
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

export function checkConsumerProducerWalk(input: ConsumerProducerWalkCheckInput): ConsumerProducerWalkCheckResult {
  const violations: BindingViolation[] = [];
  const walkFindings: WalkFinding[] = [];
  const unmodelled: UnmodelledInput[] = [];
  const classes: WalkInputClassification[] = [];
  const registryEntries = input.dependencyRegistry.input_producers ?? {};
  const phaseSkills = input.phases.map((phase) => phase.skill);
  const slots: PhaseSlot[] = computePhaseSlots(input.phases.map((phase): ParsedPhase => ({
    ...phase,
    actor: phase.actor ?? null,
    route: phase.route ?? undefined,
    checkpoint: false,
    scope: null,
    parallelizable: false,
    parallel_with: phase.parallel_with ?? null
  })));
  const slotIndices: Map<number, number> = new Map(slots.flatMap((slot) =>
    slot.phaseIndices.map((index): [number, number] => [index, slot.index])));

  for (const [consumingIndex, phase] of input.phases.entries()) {
    if (phase.actor === 'user' || phase.actor === 'system') {
      continue;
    }
    const route = phase.route ?? null;
    const named = { blueprint: input.blueprint, phase: phase.name, route };
    const declaredRoutes = input.skillRoutes[phase.skill];
    const manifest: InputManifest | null = input.receivingManifest(phase.skill, route);

    // Route-scoped manifest violations: produces.consumers entries that name
    // this skill but a route it does not declare, or an input the resolved
    // manifest does not declare. This is the only consumer-input check that
    // knows the dispatched route; the producer-side check keeps its blind
    // lookup for the legacy (non-route) shape.
    for (const binding of input.producerBindings ?? []) {
      for (const consumer of binding.consumers) {
        const parsed = parseConsumerBinding(consumer);
        if (parsed === null || parsed.input === undefined || parsed.skill !== phase.skill) continue;
        if (declaredRoutes !== undefined && declaredRoutes !== null && route !== null && !declaredRoutes.includes(route)) {
          violations.push({
            code: 'CONSUMER_ROUTE_UNKNOWN',
            producerSkill: binding.producerSkill,
            deliverableKey: binding.deliverableKey,
            consumerSkill: parsed.skill,
            expectedInput: parsed.input,
            blueprint: input.blueprint,
            phase: phase.name,
            route,
            key: parsed.input,
            producer: binding.producerSkill,
            edge: 'wrong-route'
          });
          continue;
        }
        const entry = manifestEntryByKey(manifest, parsed.input);
        if (manifest !== null && entry === undefined) {
          violations.push({
            code: 'CONSUMER_INPUT_UNDECLARED',
            producerSkill: binding.producerSkill,
            deliverableKey: binding.deliverableKey,
            consumerSkill: parsed.skill,
            expectedInput: parsed.input,
            blueprint: input.blueprint,
            phase: phase.name,
            route,
            key: parsed.input,
            producer: binding.producerSkill,
            edge: 'wrong-key'
          });
        }
      }
    }

    const variants = manifest?.variants ?? [];
    const phaseInputs = phase.inputs ?? {};
    const handoffFields: Record<string, unknown> = {
      blueprint: input.blueprint,
      skill: phase.skill,
      phase: phase.name,
      route
    };
    const declared: ManifestEntry[] = matchedVariantRequiredEntries(manifest, phaseInputs, handoffFields);
    const undetermined = variants.filter((variant) => !variantConditionIsDeterminate(variant.when, phaseInputs, handoffFields));
    const branches: ManifestEntry[][] = [
      [
        ...(manifest?.required ?? []),
        ...(manifest?.one_of ?? []).flatMap((group) => group.keys.map((key): ManifestEntry => ({ key, type: 'path' }))),
        ...declared
      ],
      ...undetermined.map((variant) => variant.required ?? [])
    ];

    const seenKeys = new Set<string>();
    for (const [branchIndex, branch] of branches.entries()) {
      const lane: WalkFinding['lane'] = branchIndex === 0 ? 'active' : 'undetermined';
      for (const entry of branch) {
        if (seenKeys.has(entry.key)) continue;
        seenKeys.add(entry.key);
        if (entry.key in phaseInputs) {
          classes.push({ ...named, key: entry.key, class: 'phase-bound' });
          continue;
        }
        if (entry.path_class === 'write-destination') {
          classes.push({ ...named, key: entry.key, class: 'output-destination' });
          continue;
        }
        const dependency = registryEntries[entry.key];
        if (dependency === undefined || dependency.resolver_skip === true) {
          unmodelled.push({ ...named, key: entry.key });
          classes.push({ ...named, key: entry.key, class: 'unmodelled' });
          continue;
        }
        const producer = dependency.producer_skill;
        if (producer === null || producer === undefined) {
          classes.push({ ...named, key: entry.key, class: 'operator-business' });
          continue;
        }
        const producers = Array.isArray(producer) ? producer : [producer];
        const candidateIndices: number[] = phaseSkills.flatMap((skill, index) => producers.includes(skill) ? [index] : []);
        const producerIndex: number | undefined = candidateIndices.find((index) =>
          slotIndices.get(index)! < slotIndices.get(consumingIndex)!) ?? candidateIndices[0];
        if (producerIndex === undefined) {
          for (const candidate of producers) {
            if (phaseSkills.includes(candidate)) continue;
            walkFindings.push({
              code: 'PRODUCER_PHASE_MISSING',
              ...named,
              key: entry.key,
              producer: candidate,
              edge: 'missing-producer',
              lane
            });
          }
          const absent = producers.filter((candidate) => !phaseSkills.includes(candidate));
          if (absent.length > 0) {
            classes.push({ ...named, key: entry.key, class: 'producer', producer: absent[0] });
          }
          continue;
        }
        const producerSkill = phaseSkills[producerIndex];
        if (slotIndices.get(producerIndex)! >= slotIndices.get(consumingIndex)!) {
          walkFindings.push({
            code: 'PRODUCER_PHASE_AFTER',
            ...named,
            key: entry.key,
            producer: producerSkill,
            edge: 'producer-only-later',
            lane
          });
        }
        classes.push({ ...named, key: entry.key, class: 'producer', producer: producerSkill });
      }
    }
  }

  const excluded = input.exclusions ?? (() => false);
  const blockedFindings = walkFindings.filter((finding) => finding.lane === 'active' && !excluded(finding));
  const operatorFindings = walkFindings.filter((finding) => finding.lane === 'active' && excluded(finding));

  return { violations, walkFindings, blockedFindings, operatorFindings, unmodelled, unmodelledCount: unmodelled.length, classes };
}

function matchedVariantRequiredEntries(
  manifest: InputManifest | null,
  phaseInputs: Record<string, unknown>,
  handoffFields: Record<string, unknown>
): ManifestEntry[] {
  return (manifest?.variants ?? [])
    .filter((variant) => variantConditionIsDeterminate(variant.when, phaseInputs, handoffFields)
      && variantConditionMatches(variant.when, phaseInputs, handoffFields))
    .flatMap((variant) => variant.required ?? []);
}

function variantConditionIsDeterminate(
  when: Record<string, unknown> | undefined,
  phaseInputs: Record<string, unknown>,
  handoffFields: Record<string, unknown>
): boolean {
  // Determinate only when every when key has a static value: a phase input
  // declaration or a handoff identity field. Any other key (selection state,
  // runtime context) cannot be evaluated, so the branch is proven alone.
  return Object.keys(when ?? {}).every((key) => key in phaseInputs || key in handoffFields);
}

function variantConditionMatches(
  when: Record<string, unknown> | undefined,
  phaseInputs: Record<string, unknown>,
  handoffFields: Record<string, unknown>
): boolean {
  return Object.entries(when ?? {}).every(([key, expected]) => {
    const expectedValues = (Array.isArray(expected) ? expected : [expected]).filter((v): v is string => typeof v === 'string');
    const candidate: unknown = key in phaseInputs
      ? phaseInputs[key]
      : key === 'blueprint'
        ? handoffFields.blueprint
        : handoffFields[key];
    // `blueprint` conditions name blueprints either qualified
    // (workspace/blueprint) or unqualified; both forms match one walk.
    const candidates = key === 'blueprint' && typeof candidate === 'string'
      ? [candidate, candidate.split('/').pop() ?? candidate]
      : [candidate];
    return candidates.some((value) => typeof value === 'string' && expectedValues.includes(value));
  });
}

function manifestEntryByKey(manifest: InputManifest | null, key: string): ManifestEntry | undefined {
  if (manifest === null) return undefined;
  return [
    ...(manifest.required ?? []),
    ...(manifest.optional ?? []),
    ...(manifest.variants ?? []).flatMap((variant) => variant.required ?? []),
    ...(manifest.one_of ?? []).flatMap((group) => group.keys.map((key): ManifestEntry => ({ key, type: 'path' })))
  ].find((entry) => entry.key === key);
}

function skillRoutesFromRegistry(): Record<string, string[] | null> {
  return Object.fromEntries(getSkillRegistry().skills.map((skill) => [
    skill.name,
    skill.routes === null ? null : Object.keys(skill.routes)
  ]));
}

function normalizeWalkPhase(phase: ParsedPhase): WalkPhaseInput {
  return { name: phase.name, skill: phase.skill, route: phase.route ?? null, actor: phase.actor ?? null, parallel_with: phase.parallel_with, inputs: phase.inputs };
}

// The design's excluded out-of-chart gaps: documented blueprint inputs that
// presently lack an in-walk producer. They are operator findings to report
// and remove, never silent passes; removal lands with the owning blueprint
// repair, not this leaf.
const EXCLUDED_WALK_GAPS: ReadonlyArray<{ blueprint: string; phase: string; key: string }> = [
  { blueprint: 'landing-pages/advertising-landing-page', phase: 'mockups-refine', key: 'content_path' },
  { blueprint: 'landing-pages/advertising-landing-page', phase: 'design-components', key: 'content_path' },
  { blueprint: 'website/technical-seo-fix', phase: 'redirect-rebuild', key: 'component_library_path' },
  { blueprint: 'website/technical-seo-fix', phase: 'redirect-rebuild', key: 'composition_maps_path' },
  { blueprint: 'website/technical-seo-fix', phase: 'redirect-rebuild', key: 'analytics_config_path' }
];

function excludedWalkGap(finding: WalkFinding): boolean {
  return EXCLUDED_WALK_GAPS.some((gap) =>
    gap.blueprint === finding.blueprint && gap.phase === finding.phase && gap.key === finding.key);
}

export function scanLiveProducerConsumerBindings(): ProducerConsumerBindingScanResult {
  const producerBindings = producerBindingsFromRegistry();
  const coveredBlueprints: string[] = [];
  const compositionFailures: CompositionFailure[] = [];
  const violations: BindingViolation[] = [];
  const walkFindings: WalkFinding[] = [];
  const blockedFindings: WalkFinding[] = [];
  const operatorFindings: WalkFinding[] = [];
  const unmodelled: UnmodelledInput[] = [];
  const classes: WalkInputClassification[] = [];
  const routingInputs: Record<string, ConsumerRoutingInputs[]> = {};
  const dependencyRegistry = loadSkillDependencies();
  const skillRoutes = skillRoutesFromRegistry();
  const receivingManifest = (skill: string, route: string | null): InputManifest | null => {
    const resolved = resolveReceivingManifest(skill, route);
    return resolved.kind === 'manifest' ? resolved.manifest : null;
  };

  for (const listed of listAvailableBlueprints()) {
    const blueprint = listed.qualified_name;
    const resolution = parseAllSelectablePhases(blueprint);
    if (resolution.status !== 'resolved') {
      compositionFailures.push({
        blueprint,
        message: resolution.status === 'invalid-selection'
          ? formatInvalidSelection(resolution)
          : `Blueprint ${blueprint} is unavailable: ${resolution.reason}`
      });
      continue;
    }
    coveredBlueprints.push(blueprint);
    for (const phase of resolution.phases) {
      const key = phase.skill;
      routingInputs[key] = routingInputs[key] ?? [];
      routingInputs[key].push({ blueprint, phase: phase.name, route: phase.route ?? null, inputs: phase.inputs ?? {} });
    }
    const walk = checkConsumerProducerWalk({
      blueprint,
      phases: resolution.phases.map(normalizeWalkPhase),
      dependencyRegistry,
      skillRoutes,
      receivingManifest,
      producerBindings,
      exclusions: excludedWalkGap
    });
    violations.push(...walk.violations);
    walkFindings.push(...walk.walkFindings);
    blockedFindings.push(...walk.blockedFindings);
    operatorFindings.push(...walk.operatorFindings);
    unmodelled.push(...walk.unmodelled);
    classes.push(...walk.classes);
  }

  const bindingResult = checkProducerConsumerBindings({
    producerBindings,
    consumerManifests: consumerManifestsFor(producerBindings),
    routingInputs
  });
  return {
    violations: [...violations, ...bindingResult.violations],
    compositionFailures,
    walkFindings,
    blockedFindings,
    operatorFindings,
    unmodelled,
    unmodelledCount: unmodelled.length,
    classes,
    coveredBlueprints
  };
}

export interface ProducerConsumerBindingScanResult extends ProducerConsumerBindingCheckResult {
  walkFindings: WalkFinding[];
  blockedFindings: WalkFinding[];
  operatorFindings: WalkFinding[];
  unmodelled: UnmodelledInput[];
  unmodelledCount: number;
  classes: WalkInputClassification[];
  coveredBlueprints: string[];
}
