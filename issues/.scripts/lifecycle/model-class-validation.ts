#!/usr/bin/env bun

// Fail-closed config rules for W6 routing. Every rule here rejects a configuration that would let a
// dispatch pick a weaker model than the semantic step is allowed to run on, or put both sides of a
// debate on one model family. They run at `parseIssuesConfig` time, so a violating `issues/config.yaml`
// never reaches the driver.

import type { ConfiguredPromptKey } from './execution-policy';
import { resolveExecutionPolicy } from './execution-policy';
import type { IssuesOrchestrator, RunStatusSlot } from './lifecycle-model';
import { CROSS_VENDOR_GUARDED_KEYS, modelClassRank } from './model-class-policy';

const SLOTS: readonly RunStatusSlot[] = ['a', 'b'];

export function assertModelClassConfiguration(orchestrator: Partial<IssuesOrchestrator>, field: string): void {
  assertPromotionFloor(orchestrator, field);
  assertCrossVendorGuard(orchestrator, field);
  assertRoutableRuntimes(orchestrator, field);
}

// "Owners may promote; never silently demote below the policy minimum." A step override is allowed
// to raise a class and to restate the minimum; naming anything cheaper is rejected rather than
// clamped, because a clamped override reads as honoured and is not.
function assertPromotionFloor(orchestrator: Partial<IssuesOrchestrator>, field: string): void {
  Object.entries(orchestrator.steps ?? {}).forEach(([key, override]) => {
    const minimum = resolveExecutionPolicy(key as ConfiguredPromptKey).modelClass;
    SLOTS.forEach((slot) => {
      const configured = override[slot]?.model_class;
      if (configured !== undefined && modelClassRank(configured) < modelClassRank(minimum))
        throw new Error(
          `Expected ${field}.steps.${key}.${slot}.model_class to be ${minimum} or stronger, got ${configured}`
        );
    });
  });
}

// Debate and verification steps only pay for themselves when the two takes come from different
// families. The runtime is fixed per slot and the family is declared per runtime, so the guard is
// checked once against the pair rather than once per step; the guarded key list is what makes it
// mandatory at all.
function assertCrossVendorGuard(orchestrator: Partial<IssuesOrchestrator>, field: string): void {
  const { slots, model_classes: modelClasses } = orchestrator;
  if (slots === undefined || modelClasses === undefined || CROSS_VENDOR_GUARDED_KEYS.length === 0) return;
  const families = SLOTS.map((slot) => modelClasses[slots[slot].runtime]?.family);
  if (families[0] === undefined || families[1] === undefined || families[0] !== families[1]) return;
  throw new Error(
    `Expected ${field}.model_classes to keep slots a and b on different model families for debate and verification steps (${CROSS_VENDOR_GUARDED_KEYS.join(', ')}); both resolve to ${families[0]}`
  );
}

// Enabling a tier without the adapters or the switch syntax it needs would route by falling back to
// the pane's current model, which is the one outcome a rollout tier must never silently produce.
function assertRoutableRuntimes(orchestrator: Partial<IssuesOrchestrator>, field: string): void {
  const { slots, model_classes: modelClasses, model_routing: routing } = orchestrator;
  if (routing === undefined || routing === 'shadow' || slots === undefined) return;
  SLOTS.forEach((slot) => {
    const runtime = slots[slot].runtime;
    if (modelClasses?.[runtime] === undefined)
      throw new Error(`Expected ${field}.model_classes.${runtime} when ${field}.model_routing is ${routing}`);
    if (orchestrator.grammar?.[runtime]?.model_command === undefined)
      throw new Error(`Expected ${field}.grammar.${runtime}.model_command when ${field}.model_routing is ${routing}`);
  });
}
