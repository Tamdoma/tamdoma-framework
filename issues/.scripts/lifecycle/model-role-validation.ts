#!/usr/bin/env bun

// Fail-closed config rules for routing. Every rule here rejects a configuration that would let a
// dispatch pick a weaker role than the semantic step is allowed to run on, or route a runtime the
// configuration never described. They run at `parseIssuesConfig` time, so a violating
// `issues/config.yaml` never reaches the driver.
//
// There is no cross-vendor rule: independence is per-instance, not per-vendor, so binding both slots
// to one family — or to one model — is a legal configuration.

import type { ConfiguredPromptKey } from './execution-policy';
import { resolveExecutionPolicy } from './execution-policy';
import type { IssuesOrchestrator, RunStatusSlot } from './lifecycle-model';
import { modelRoleRank } from './model-role-policy';

const SLOTS: readonly RunStatusSlot[] = ['a', 'b'];

export function assertModelRoleConfiguration(orchestrator: Partial<IssuesOrchestrator>, field: string): void {
  assertPromotionFloor(orchestrator, field);
  assertRoutableRuntimes(orchestrator, field);
  assertLaunchableRuntimes(orchestrator, field);
  assertEscalatableRuntimes(orchestrator, field);
}

// An escalation entry for a runtime nobody bound escalates nothing: the ladder raises the effort of
// the role's own binding, so without the binding there is nothing to raise. The entry is rejected by
// name rather than ignored at dispatch, where a silently unused escalation reads as an applied one.
function assertEscalatableRuntimes(orchestrator: Partial<IssuesOrchestrator>, field: string): void {
  Object.keys(orchestrator.model_escalation ?? {}).forEach((runtime) => {
    if (orchestrator.model_roles?.[runtime] === undefined)
      throw new Error(`Expected ${field}.model_roles.${runtime} when ${field}.model_escalation.${runtime} is set`);
  });
}

// "Owners may promote; never silently demote below the policy minimum." A step override is allowed
// to raise a role and to restate the minimum; naming anything cheaper is rejected rather than
// clamped, because a clamped override reads as honoured and is not.
function assertPromotionFloor(orchestrator: Partial<IssuesOrchestrator>, field: string): void {
  Object.entries(orchestrator.steps ?? {}).forEach(([key, override]) => {
    const minimum = resolveExecutionPolicy(key as ConfiguredPromptKey).modelRole;
    SLOTS.forEach((slot) => {
      const configured = override[slot]?.model_role;
      if (configured !== undefined && modelRoleRank(configured) < modelRoleRank(minimum))
        throw new Error(
          `Expected ${field}.steps.${key}.${slot}.model_role to be ${minimum} or stronger, got ${configured}`
        );
    });
  });
}

// Enabling a tier without the bindings or both switch commands would leave the pane on an inherited
// model or effort, which is the one outcome a rollout tier must never silently produce.
function assertRoutableRuntimes(orchestrator: Partial<IssuesOrchestrator>, field: string): void {
  const { slots, model_roles: modelRoles, model_routing: routing } = orchestrator;
  if (routing === undefined || routing === 'shadow' || slots === undefined) return;
  SLOTS.forEach((slot) => {
    const runtime = slots[slot].runtime;
    if (modelRoles?.[runtime] === undefined)
      throw new Error(`Expected ${field}.model_roles.${runtime} when ${field}.model_routing is ${routing}`);
    if (orchestrator.grammar?.[runtime]?.model_command === undefined)
      throw new Error(`Expected ${field}.grammar.${runtime}.model_command when ${field}.model_routing is ${routing}`);
    if (orchestrator.grammar[runtime].effort_command === undefined)
      throw new Error(`Expected ${field}.grammar.${runtime}.effort_command when ${field}.model_routing is ${routing}`);
  });
}

// Pair creation staffs each pane from its runtime's bindings, so a runtime that has bindings must
// also declare how its command line spells them. Without both flags the launch would fall back to
// the runtime's global default — a model nobody configured, silently carrying every dispatch the
// tier does not route.
function assertLaunchableRuntimes(orchestrator: Partial<IssuesOrchestrator>, field: string): void {
  const { slots, model_roles: modelRoles } = orchestrator;
  if (slots === undefined || modelRoles === undefined) return;
  SLOTS.forEach((slot) => {
    const runtime = slots[slot].runtime;
    if (modelRoles[runtime] === undefined) return;
    (['model_flag', 'effort_flag'] as const).forEach((flag) => {
      if (orchestrator.grammar?.[runtime]?.[flag] === undefined)
        throw new Error(`Expected ${field}.grammar.${runtime}.${flag} when ${field}.model_roles.${runtime} is set`);
    });
  });
}
