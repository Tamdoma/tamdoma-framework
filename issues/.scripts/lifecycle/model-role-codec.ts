#!/usr/bin/env bun

// Exact-key parsing for the routing orchestrator keys: per-step staffing overrides, the per-runtime
// role-to-binding adapters, and the rollout tier. Kept beside `config-state-codec.ts` rather than in
// it because the step key space is the execution-policy table's, and the config codec has no other
// reason to know that table exists.

import { EXECUTION_POLICIES } from './execution-policy';
import type {
  ChildModelSeat,
  IssuesOrchestrator,
  IssuesOrchestratorModelEscalation,
  IssuesOrchestratorModelRoleBinding,
  IssuesOrchestratorModelRoles,
  IssuesOrchestratorStepOverride,
  IssuesOrchestratorStepSlotOverride,
  ModelRoutingTier
} from './lifecycle-model';
import { CHILD_MODEL_SEATS, MODEL_EFFORTS, MODEL_ROLES, MODEL_ROUTING_TIERS } from './lifecycle-model';
import type { YamlMap, YamlNode } from './run-status-protocol';
import { asClosedString, asMap, asString, assertExactKeys } from './run-status-protocol';

function parseStepSlotOverride(value: YamlNode, field: string): IssuesOrchestratorStepSlotOverride {
  const record = asMap(value, field);
  assertExactKeys(record, ['model_role', 'effort'], field);
  const override = {
    ...(record.model_role === undefined
      ? {}
      : { model_role: asClosedString(record.model_role, `${field}.model_role`, MODEL_ROLES) }),
    ...(record.effort === undefined ? {} : { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) })
  };
  if (override.model_role === undefined && override.effort === undefined)
    throw new Error(`Expected ${field} to contain model_role, effort, or both`);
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

// Operator staple: gpt-5.6-luna runs at effort max, always. The refusal lives at binding parse so a
// weaker effort — or one left to the per-role default table — never reaches a launch or a routed
// dispatch. The model is named here rather than in model-role-validation.ts, which is
// vendor-neutral by self-test.
const MAX_ONLY_MODEL = 'gpt-5.6-luna';

function maxOnlyModel(model: string): boolean {
  return model === MAX_ONLY_MODEL || model.endsWith(`/${MAX_ONLY_MODEL}`);
}

// `effort` is optional because the in-code per-role default table is its fallback; `model` is not,
// because a role with no model is a role a routed dispatch cannot staff.
function parseModelRoleBinding(value: YamlNode, field: string): IssuesOrchestratorModelRoleBinding {
  const record = asMap(value, field);
  assertExactKeys(record, ['model', 'effort'], field);
  const binding = {
    model: asString(record.model, `${field}.model`),
    ...(record.effort === undefined ? {} : { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) })
  };
  if (maxOnlyModel(binding.model) && binding.effort !== 'max')
    throw new Error(`Expected ${field}.effort to be max: ${binding.model} runs at effort max only`);
  return binding;
}

// The child seats are optional per seat: a seat left absent binds nothing, and the children it
// names ride their step's seat exactly as before it existed.
function parseChildSeats(
  mapping: YamlMap,
  field: string
): Partial<Record<ChildModelSeat, IssuesOrchestratorModelRoleBinding>> {
  return Object.fromEntries(
    CHILD_MODEL_SEATS.filter((seat) => mapping[seat] !== undefined).map((seat) => [
      seat,
      parseModelRoleBinding(mapping[seat], `${field}.${seat}`)
    ])
  );
}

export function parseModelRoles(value: YamlNode, field: string): Record<string, IssuesOrchestratorModelRoles> {
  const record = asMap(value, field);
  return Object.fromEntries(
    Object.entries(record).map(([runtime, entry]) => {
      const mapping = asMap(entry, `${field}.${runtime}`);
      // Every pane role is required: a partial adapter would make a routed dispatch fall back to the
      // pane's current model, which is exactly the silent outcome the tier rollout must not have.
      // The child seats are the only optional keys.
      assertExactKeys(mapping, [...MODEL_ROLES, ...CHILD_MODEL_SEATS, 'merger'], `${field}.${runtime}`);
      return [
        runtime,
        {
          judge: parseModelRoleBinding(mapping.judge, `${field}.${runtime}.judge`),
          consultant: parseModelRoleBinding(mapping.consultant, `${field}.${runtime}.consultant`),
          implementer: parseModelRoleBinding(mapping.implementer, `${field}.${runtime}.implementer`),
          ...parseChildSeats(mapping, `${field}.${runtime}`),
          ...(mapping.merger === undefined
            ? {}
            : { merger: parseModelRoleBinding(mapping.merger, `${field}.${runtime}.merger`) })
        }
      ];
    })
  );
}

// One key, required when the block names a runtime at all: an escalation entry with no effort states
// nothing, and defaulting it here would hide the operator's silence behind an in-code number.
function parseModelEscalationEntry(value: YamlNode, field: string): IssuesOrchestratorModelEscalation {
  const record = asMap(value, field);
  assertExactKeys(record, ['effort'], field);
  return { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) };
}

export function parseModelEscalation(
  value: YamlNode,
  field: string
): Record<string, IssuesOrchestratorModelEscalation> {
  const record = asMap(value, field);
  return Object.fromEntries(
    Object.entries(record).map(([runtime, entry]) => [runtime, parseModelEscalationEntry(entry, `${field}.${runtime}`)])
  );
}

export function parseModelRouting(value: YamlNode, field: string): ModelRoutingTier {
  return asClosedString(value, field, MODEL_ROUTING_TIERS);
}

export function parseModelRoleFields(record: YamlMap, field: string): Partial<IssuesOrchestrator> {
  return {
    ...(record.steps === undefined ? {} : { steps: parseOrchestratorSteps(record.steps, `${field}.steps`) }),
    ...(record.model_roles === undefined
      ? {}
      : { model_roles: parseModelRoles(record.model_roles, `${field}.model_roles`) }),
    ...(record.model_escalation === undefined
      ? {}
      : { model_escalation: parseModelEscalation(record.model_escalation, `${field}.model_escalation`) }),
    ...(record.model_routing === undefined
      ? {}
      : { model_routing: parseModelRouting(record.model_routing, `${field}.model_routing`) })
  };
}
