/**
 * PHASE SEQUENCE RULE
 * Priority: 21 (Schema/contract)
 *
 * Ensures blueprint phases execute in declared order (Blueprint mode only).
 * Uses state.current_phase_index as authoritative source.
 * Blocks skipping phases; allows returning to previous phases (revisions).
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import { getCanonicalSubroutines } from '../../subroutine-registry';
import { formatInvalidSelection, parseAllSelectablePhases } from '../../phase-actor';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import {
  validatePhaseSequence,
  type PhaseSequenceRequest
} from '../../../validation/validate-phase-sequence';

function phaseRequest(invocation: NormalizedInvocation): PhaseSequenceRequest | null {
  const handoff = invocation.handoff;
  if (!handoff || (invocation.tool !== 'Agent' && invocation.tool !== 'Skill') || handoff.mode === 'direct') {
    return null;
  }
  const subroutines = getCanonicalSubroutines(handoff).entries;
  const work = handoff.work as { items?: string[] } | undefined;
  return {
    skillName: invocation.skillName,
    blueprintName: handoff.blueprint || null,
    phaseName: handoff.phase || null,
    scope: handoff.scope || null,
    subroutine: subroutines[0] || null,
    workItems: Array.isArray(work?.items) ? work.items : null,
    deltaItemsInScope: Array.isArray(handoff.delta?.items_in_scope) ? handoff.delta.items_in_scope as string[] : null,
    pageToWrite: (handoff.inputs?.page_to_write as string | string[] | null | undefined) ?? null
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
  if (!phases?.some((phase) => phase.name === handoff.phase && phase.skill === invocation.skillName?.toLowerCase())) {
    return `Unknown phase "${handoff.phase}" for skill ${invocation.skillName} in blueprint ${handoff.blueprint}`;
  }
  return null;
}

const rule = {
  id: 'phase-sequence',
  appliesTo: {
    tools: ['Agent', 'Skill'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    if (!isTamdomaSkill(invocation)) {
      return result;
    }
    const declarationError = skillPhaseDeclarationError(invocation);
    if (declarationError) {
      pushBlock(result, 'phase-sequence', declarationError);
      return result;
    }
    const request = phaseRequest(invocation);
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
