/**
 * HANDOFF ROUTE RESOLUTION
 *
 * Resolves the subroutine entries a handoff dispatches against. Mirrors the
 * validator's phase lookup (validate-handoff-schema resolveBlueprintPhase):
 * name match -> skill match -> scope match, unique match required. Direct
 * mode, absent phases, and unresolvable lookups fall back to the skill's
 * 'default' route; the handoff-schema rule blocks those handoffs anyway.
 */

import { readEffectivePhases, type ParsedPhase } from './phase-actor';
import { resolveRouteEntries } from './subroutine-registry';

export interface HandoffRouteCarrier {
  mode?: string;
  blueprint?: string;
  phase?: string;
  scope?: string;
  skill?: string;
  route?: string;
}

export function resolveHandoffPhase(handoff: HandoffRouteCarrier): ParsedPhase | null {
  if (handoff.mode !== 'blueprint' || !handoff.blueprint || !handoff.phase) {
    return null;
  }
  const resolution = readEffectivePhases();
  if (resolution.status !== 'resolved' || resolution.blueprint !== handoff.blueprint) {
    return null;
  }
  const matches = resolution.phases.filter(
    (candidate) => candidate.name === handoff.phase && candidate.skill === handoff.skill
  );
  const scoped = handoff.scope !== undefined
    ? matches.filter((candidate) => candidate.scope === handoff.scope)
    : matches;
  return scoped.length === 1 ? scoped[0] : null;
}

export function resolveHandoffRouteEntries(
  handoff: HandoffRouteCarrier | null,
  skillName: string
): { route: string; entries: string[] } {
  const override = typeof handoff?.route === 'string' && handoff.route.trim() !== '' ? handoff.route : undefined;
  return resolveRouteEntries(skillName || handoff?.skill || '', handoff ? resolveHandoffPhase(handoff) : null, override);
}
