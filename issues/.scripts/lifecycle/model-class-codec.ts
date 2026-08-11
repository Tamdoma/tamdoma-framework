#!/usr/bin/env bun

// Exact-key parsing for the W6 orchestrator keys: per-step capability overrides, the per-runtime
// class-to-model adapters, and the rollout tier. Kept beside `config-state-codec.ts` rather than in
// it because the step key space is the execution-policy table's, and the config codec has no other
// reason to know that table exists.

import { EXECUTION_POLICIES } from './execution-policy';
import type {
  IssuesOrchestrator,
  IssuesOrchestratorModelClasses,
  IssuesOrchestratorStepOverride,
  IssuesOrchestratorStepSlotOverride,
  ModelRoutingTier
} from './lifecycle-model';
import { MODEL_CLASSES, MODEL_EFFORTS, MODEL_ROUTING_TIERS } from './lifecycle-model';
import type { YamlMap, YamlNode } from './run-status-protocol';
import { asClosedString, asMap, asString, assertExactKeys } from './run-status-protocol';

function parseStepSlotOverride(value: YamlNode, field: string): IssuesOrchestratorStepSlotOverride {
  const record = asMap(value, field);
  assertExactKeys(record, ['model_class', 'effort'], field);
  const override = {
    ...(record.model_class === undefined
      ? {}
      : { model_class: asClosedString(record.model_class, `${field}.model_class`, MODEL_CLASSES) }),
    ...(record.effort === undefined ? {} : { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) })
  };
  if (override.model_class === undefined && override.effort === undefined)
    throw new Error(`Expected ${field} to contain model_class, effort, or both`);
  return override;
}

// The step key space is the execution-policy table's, so a misspelled step name fails here rather
// than resolving to nothing at dispatch.
export function parseOrchestratorSteps(value: YamlNode, field: string): Record<string, IssuesOrchestratorStepOverride> {
  const record = asMap(value, field);
  return Object.fromEntries(
    Object.entries(record).map(([key, entry]) => {
      if (!Object.hasOwn(EXECUTION_POLICIES, key))
        throw new Error(`Expected ${field}.${key} to be a semantic step key`);
      const slots = asMap(entry, `${field}.${key}`);
      assertExactKeys(slots, ['a', 'b'], `${field}.${key}`);
      if (slots.a === undefined && slots.b === undefined)
        throw new Error(`Expected ${field}.${key} to override slot a, slot b, or both`);
      return [
        key,
        {
          ...(slots.a === undefined ? {} : { a: parseStepSlotOverride(slots.a, `${field}.${key}.a`) }),
          ...(slots.b === undefined ? {} : { b: parseStepSlotOverride(slots.b, `${field}.${key}.b`) })
        }
      ];
    })
  );
}

export function parseModelClasses(value: YamlNode, field: string): Record<string, IssuesOrchestratorModelClasses> {
  const record = asMap(value, field);
  return Object.fromEntries(
    Object.entries(record).map(([runtime, entry]) => {
      const mapping = asMap(entry, `${field}.${runtime}`);
      // Every class is required: a partial adapter would make a routed dispatch fall back to the
      // pane's current model, which is exactly the silent outcome the tier rollout must not have.
      assertExactKeys(mapping, ['family', ...MODEL_CLASSES], `${field}.${runtime}`);
      return [
        runtime,
        {
          family: asString(mapping.family, `${field}.${runtime}.family`),
          critical: asString(mapping.critical, `${field}.${runtime}.critical`),
          standard: asString(mapping.standard, `${field}.${runtime}.standard`),
          mechanical: asString(mapping.mechanical, `${field}.${runtime}.mechanical`)
        }
      ];
    })
  );
}

export function parseModelRouting(value: YamlNode, field: string): ModelRoutingTier {
  return asClosedString(value, field, MODEL_ROUTING_TIERS);
}

export function parseModelClassFields(record: YamlMap, field: string): Partial<IssuesOrchestrator> {
  return {
    ...(record.steps === undefined ? {} : { steps: parseOrchestratorSteps(record.steps, `${field}.steps`) }),
    ...(record.model_classes === undefined
      ? {}
      : { model_classes: parseModelClasses(record.model_classes, `${field}.model_classes`) }),
    ...(record.model_routing === undefined
      ? {}
      : { model_routing: parseModelRouting(record.model_routing, `${field}.model_routing`) })
  };
}
