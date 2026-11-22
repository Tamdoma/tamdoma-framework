/**
 * HANDOFF ROUTE RESOLUTION
 *
 * Resolves the subroutine entries a handoff dispatches against. Mirrors the
 * validator's phase lookup (validate-handoff-schema resolveBlueprintPhase):
 * name match -> skill match -> scope match, unique match required. Direct
 * mode, absent phases, and unresolvable lookups resolve no route
 * (route: null, entries: []); the handoff-schema rule and inject-context
 * refuse those dispatches before a fork can run them.
 */

import {
  computePhaseSlots,
  formatInvalidSelection,
  getSlotForPhaseIndex,
  phaseAdmitsSkill,
  readEffectivePhases,
  type EffectivePhaseReadOptions,
  type EffectivePhaseSnapshotResult,
  type ParsedPhase
} from './phase-actor';
import { resolveRouteEntries } from './subroutine-registry';
import { sameBlueprintIdentity } from './blueprint-resolution';

export interface HandoffRouteCarrier {
  mode?: string;
  blueprint?: string;
  phase?: string;
  scope?: string;
  skill?: string;
  route?: string;
}

export type HandoffPhaseResolution =
  | { status: 'resolved'; phase: ParsedPhase }
  | { status: 'unavailable'; reason: string }
  | { status: 'blueprint-mismatch'; reason: string }
  | { status: 'not-found'; reason: string }
  | { status: 'ambiguous'; reason: string };

/**
 * Resolve the blueprint phase a handoff targets, with a discriminated result.
 * Phase-only lookup: the handoff's route override is never consulted.
 * Matching mirrors the validator: name match -> skill match (the skill
 * argument, falling back to handoff.skill) -> scope match, unique required.
 */
export function resolveHandoffPhaseDetailed(
  handoff: HandoffRouteCarrier,
  skill: string | undefined,
  opts?: EffectivePhaseReadOptions
): HandoffPhaseResolution {
  if (handoff.mode !== 'blueprint') {
    return { status: 'unavailable', reason: `handoff mode "${String(handoff.mode)}" is not "blueprint"` };
  }
  if (!handoff.blueprint) {
    return { status: 'unavailable', reason: 'handoff is missing "blueprint"' };
  }

  const resolution = readEffectivePhases(opts);
  if (resolution.status === 'unavailable') {
    return { status: 'unavailable', reason: `effective phases unavailable: ${resolution.reason}` };
  }
  if (resolution.status === 'invalid-selection') {
    return { status: 'unavailable', reason: formatInvalidSelection(resolution) };
  }
  if (!sameBlueprintIdentity(handoff.blueprint, resolution.blueprint)) {
    return {
      status: 'blueprint-mismatch',
      reason: `handoff blueprint "${handoff.blueprint}" does not match state blueprint "${resolution.blueprint}"`
    };
  }

  if (handoff.phase === undefined) {
    return {
      status: 'not-found',
      reason: `handoff names no phase in blueprint "${handoff.blueprint}"`
    };
  }

  const effectiveSkill = skill ?? handoff.skill;
  const matches = resolution.phases.filter(
    (candidate) => candidate.name === handoff.phase && phaseAdmitsSkill(candidate, effectiveSkill ?? '')
  );
  const scoped = handoff.scope !== undefined
    ? matches.filter((candidate) => candidate.scope === handoff.scope)
    : matches;

  if (scoped.length === 0) {
    const scopeClause = matches.length > 0
      ? ` for scope "${String(handoff.scope)}"`
      : '';
    return {
      status: 'not-found',
      reason: `no phase "${handoff.phase}" in blueprint "${handoff.blueprint}" matches the handoff${scopeClause}`
    };
  }
  if (scoped.length === 1) {
    return { status: 'resolved', phase: scoped[0] };
  }
  return {
    status: 'ambiguous',
    reason: `${scoped.length} phases named "${handoff.phase}" in blueprint "${handoff.blueprint}" match the handoff; the handoff needs scope`
  };
}

export function resolveHandoffPhase(handoff: HandoffRouteCarrier): ParsedPhase | null {
  const resolution = resolveHandoffPhaseDetailed(handoff, handoff.skill);
  return resolution.status === 'resolved' ? resolution.phase : null;
}

// Walk-gate carry (#816): a walk phase whose (skill, route) matches the unique
// repairs_with blueprint phase before the current slot runs as that phase, so
// its findings become routed repair units. Shared by handoff-resolver draft
// (which derives the identity) and gate-repairs runDir (which refuses a direct
// handoff that should have carried it).
export type WalkRepairsPhaseMatch =
  | { status: 'earlier'; phase: ParsedPhase }
  | { status: 'current-or-later'; phase: ParsedPhase }
  | { status: 'none' };

export function resolveWalkRepairsPhaseMatch(
  carrier: { skill?: string; route?: string },
  read: EffectivePhaseSnapshotResult
): WalkRepairsPhaseMatch {
  if (read.kind === 'missing-state' || read.resolution.status !== 'resolved') {
    return { status: 'none' };
  }
  const phases = read.resolution.phases;
  const candidates = phases.filter(
    (phase) =>
      phase.repairs_with !== undefined &&
      phase.skill === carrier.skill?.toLowerCase() &&
      phase.route === carrier.route
  );
  if (candidates.length !== 1) {
    return { status: 'none' };
  }
  const match = candidates[0];
  const slots = computePhaseSlots(phases);
  const matchSlot = getSlotForPhaseIndex(slots, phases.indexOf(match));
  const { snapshot } = read;
  const currentSlot =
    snapshot.currentPhaseIndex === null ||
    snapshot.phase === 'completed' ||
    snapshot.currentPhaseIndex >= phases.length
      ? null
      : getSlotForPhaseIndex(slots, snapshot.currentPhaseIndex);
  const earlier = currentSlot === null || (matchSlot?.index ?? -1) < currentSlot.index;
  return earlier ? { status: 'earlier', phase: match } : { status: 'current-or-later', phase: match };
}

// The one refusal text both callers print: a walk handoff whose (skill, route)
// match sits at the current slot or later may not be carried as that phase.
export function walkSlotRefusal(phase: ParsedPhase): string {
  return `walk handoff matches repairs phase "${phase.name}" at the current slot or later; only a phase earlier than the current slot may be carried`;
}

export function resolveHandoffRouteEntries(
  handoff: HandoffRouteCarrier | null,
  skillName: string
): { route: string | null; entries: string[] } {
  const override = typeof handoff?.route === 'string' && handoff.route.trim() !== '' ? handoff.route : undefined;
  return resolveRouteEntries(skillName || handoff?.skill || '', handoff ? resolveHandoffPhase(handoff) : null, override);
}
