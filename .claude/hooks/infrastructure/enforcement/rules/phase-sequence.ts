/**
 * PHASE SEQUENCE RULE
 * Priority: 21 (Schema/contract)
 *
 * Ensures blueprint phases execute in declared order (Blueprint mode only).
 * Uses state.current_phase_index as authoritative source.
 * Blocks skipping phases; allows returning to previous phases (revisions).
 *
 * Declaration refusal: prevents a blueprint handoff from naming a phase the
 * blueprint does not declare for that skill, or from resolving phases under an
 * invalid extension selection. Accepts direct-mode handoffs, which skip it.
 *
 * Sequence refusal: prevents a phase from running before earlier phases are
 * done or recorded as skipped, or outside an active revision's items, or under
 * contradictory phase_reset state. Accepts a return to an earlier phase.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import { formatInvalidSelection, parseAllSelectablePhases, phaseAdmitsSkill, formatPhaseSkillRefusal } from '../../phase-actor';
import { resolveDispatchIdentity } from '../../hook-state';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import {
  validatePhaseSequence,
  type PhaseSequenceRequest
} from '../../../validation/validate-phase-sequence';

function phaseRequest(invocation: NormalizedInvocation): PhaseSequenceRequest | null {
  const handoff = invocation.handoff;
  if (!handoff || invocation.tool !== 'Skill' || handoff.mode === 'direct') {
    return null;
  }
  const work = handoff.work as { items?: string[] } | undefined;
  return {
    skillName: invocation.skillName,
    blueprintName: handoff.blueprint || null,
    phaseName: handoff.phase || null,
    scope: handoff.scope || null,
    workItems: Array.isArray(work?.items) ? work.items : null,
    deltaItemsInScope: Array.isArray(handoff.delta?.items_in_scope) ? handoff.delta.items_in_scope as string[] : null,
    pageToWrite: (handoff.inputs?.page_to_write as string | string[] | null | undefined) ?? null,
    skippedPhases: Array.isArray(handoff.skipped_phases) ? handoff.skipped_phases.filter((s) => typeof s === 'string') : null
  };
}

function skillPhaseDeclarationError(invocation: NormalizedInvocation): string | null {
  const handoff = invocation.handoff;
  if (invocation.tool !== 'Skill' || handoff?.mode !== 'blueprint' || !handoff.blueprint || !handoff.phase) {
    return null;
  }
  const selectable = parseAllSelectablePhases(handoff.blueprint);
  if (selectable.status === 'invalid-selection') {
    return formatInvalidSelection(selectable);
  }
  const phases = selectable.status === 'resolved' ? selectable.phases : null;
  const named = phases?.find((phase) => phase.name === handoff.phase);
  if (!named) {
    return `Unknown phase "${handoff.phase}" for skill ${invocation.skillName} in blueprint ${handoff.blueprint}`;
  }
  if (!phaseAdmitsSkill(named, invocation.skillName?.toLowerCase() ?? '')) {
    return `Phase "${handoff.phase}" in blueprint ${handoff.blueprint} is assigned to ${formatPhaseSkillRefusal(named)}, not ${invocation.skillName}`;
  }
  return null;
}

const rule = {
  id: 'phase-sequence',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    if (!isTamdomaSkill(invocation)) {
      return result;
    }
    const resolvedSkillName = invocation.skillName ? resolveDispatchIdentity(invocation.skillName, invocation.handoff ?? invocation.handoffPath) : invocation.skillName;
    const resolvedInvocation = resolvedSkillName === invocation.skillName ? invocation : { ...invocation, skillName: resolvedSkillName };
    const declarationError = skillPhaseDeclarationError(resolvedInvocation);
    if (declarationError) {
      pushBlock(result, 'phase-sequence', declarationError);
      return result;
    }
    const request = phaseRequest(resolvedInvocation);
    if (!request) {
      return result;
    }
    const phaseResult = validatePhaseSequence(request);
    if (!phaseResult.allowed) {
      pushBlock(result, 'phase-sequence', phaseResult.message);
    }
    return result;
  }
};

export default rule;
