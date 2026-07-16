/**
 * PHASE SEQUENCE RULE
 * Priority: 21 (Schema/contract)
 *
 * Ensures blueprint phases execute in declared order (Blueprint mode only).
 * Uses state.current_phase_index as authoritative source.
 * Blocks skipping phases; allows returning to previous phases (revisions).
 */

import * as fs from 'fs';
import { normalizeNewlines } from '../../frontmatter-utils';
import { makeRuleResult, pushBlock } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import { specPath } from '../../paths';
import {
  computePhaseSlots,
  formatInvalidSelection,
  getSlotForPhaseIndex,
  parseEffectivePhases,
  parseWorkspaceStateSnapshot,
  type ParsedPhase
} from '../../phase-actor';
import { getCanonicalSubroutines } from '../../subroutine-registry';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import type { HandoffObject } from '../../../types/contracts';
import { validatePhaseSequence } from '../../../validation/validate-phase-sequence';

function resolveSkillPhases(
  stateContent: string,
  statePath: string,
  result: RuleResult
): ParsedPhase[] | null {
  const snapshot = parseWorkspaceStateSnapshot(stateContent, statePath);
  if (!snapshot) {
    return null;
  }
  const phaseResolution = parseEffectivePhases(snapshot);
  if (phaseResolution.status === 'invalid-selection') {
    pushBlock(result, 'phase-sequence', formatInvalidSelection(phaseResolution), {
      blueprint: phaseResolution.blueprint,
      failures: phaseResolution.failures
    });
  }
  return phaseResolution.status === 'resolved' ? phaseResolution.phases : null;
}

const rule = {
  id: 'phase-sequence',
  appliesTo: {
    tools: ['Task', 'Skill'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    // Only validate tamdoma skills
    if (!isTamdomaSkill(invocation)) {
      return result;
    }

    // For Task tool, use handoff-derived validation
    const handoff: HandoffObject | null = invocation.handoff;
    if (invocation.tool === 'Task' && handoff) {
      const handoffWork = handoff.work;
      const handoffDelta = handoff.delta;
      const handoffInputs = handoff.inputs;
      const subroutines = getCanonicalSubroutines(handoff).entries;
      const phaseResult = validatePhaseSequence({
        skillName: invocation.skillName,
        phaseName: handoff.phase || null,
        scope: handoff.scope || null,
        subroutine: subroutines[0] || null,
        workItems: Array.isArray(handoffWork?.items) ? handoffWork.items as string[] : null,
        deltaItemsInScope: Array.isArray(handoffDelta?.items_in_scope) ? handoffDelta.items_in_scope as string[] : null,
        pageToWrite: (handoffInputs?.page_to_write as string | string[] | null | undefined) ?? null
      });
      if (!phaseResult.allowed) {
        pushBlock(result, 'phase-sequence', phaseResult.message);
      }
      return result;
    }

    // For Skill tool, use handoff-based validation
    if (invocation.tool === 'Skill' && handoff) {
      // Only applies to blueprint mode
      if (handoff.mode !== 'blueprint') {
        return result;
      }

      // Blueprint mode REQUIRES blueprint
      if (!handoff.blueprint) {
        pushBlock(result, 'phase-sequence', 'Blueprint mode requires blueprint field in handoff');
        return result;
      }

      // Load state file
      const statePath = specPath('orchestrator', 'state.md');
      if (!fs.existsSync(statePath)) {
        pushBlock(result, 'phase-sequence', `Blueprint mode requires state.md at ${statePath}`);
        return result;
      }

      try {
        const stateContent = normalizeNewlines(fs.readFileSync(statePath, 'utf8'));
        const phases = resolveSkillPhases(stateContent, statePath, result);
        if (!phases) {
          return result;
        }

        // Find requested phase index
        let requestedPhaseIndex = -1;
        const requestedPhase = handoff.phase;
        const requestedScope = handoff.scope?.toLowerCase();
        const skillName = invocation.skillName!.toLowerCase();

        for (let i = 0; i < phases.length; i++) {
          const phase = phases[i];

          // Priority 1: Match by phase name
          if (requestedPhase && phase.name === requestedPhase && phase.skill === skillName) {
            requestedPhaseIndex = i;
            break;
          }

          // Priority 2: Match by scope for duplicate skills
          if (requestedScope && phase.scope === requestedScope && phase.skill === skillName) {
            requestedPhaseIndex = i;
            break;
          }
        }

        // Skill-only match for unique skills
        if (requestedPhaseIndex < 0 && !requestedPhase && !requestedScope) {
          const skillPhases = phases.filter(p => p.skill === skillName);
          if (skillPhases.length === 1) {
            requestedPhaseIndex = phases.indexOf(skillPhases[0]);
          } else if (skillPhases.length > 1) {
            pushBlock(result, 'phase-sequence',
              `Skill ${invocation.skillName} appears in ${skillPhases.length} phases. Handoff must specify phase or scope.`);
            return result;
          }
        }

        if (requestedPhaseIndex < 0) {
          // If phase or scope was explicitly provided but no match found, hard-block
          if (requestedPhase || requestedScope) {
            pushBlock(result, 'phase-sequence',
              `Unknown phase "${requestedPhase || requestedScope}" for skill ${invocation.skillName} in blueprint ${handoff.blueprint}`);
            return result;
          }
          // No phase/scope provided and skill not in blueprint - utility skill, allow
          return result;
        }

        // Get last completed index from state
        let lastCompletedIndex = -1;
        const stateFmMatch = stateContent.match(/^---\n([\s\S]*?)\n---/);
        if (stateFmMatch) {
          const indexMatch = stateFmMatch[1].match(/current_phase_index:\s*(\d+)/);
          if (indexMatch) {
            lastCompletedIndex = parseInt(indexMatch[1], 10) - 1;
          }
        }

        // Slot-aware sequence validation: compare slot indices, not phase indices
        const slots = computePhaseSlots(phases);
        const expectedNextIndex = lastCompletedIndex + 1;
        const expectedSlot = expectedNextIndex < phases.length
          ? getSlotForPhaseIndex(slots, expectedNextIndex)
          : null;
        const requestedSlot = getSlotForPhaseIndex(slots, requestedPhaseIndex);

        const expectedSlotIdx = expectedSlot?.index ?? expectedNextIndex;
        const requestedSlotIdx = requestedSlot?.index ?? requestedPhaseIndex;

        if (requestedSlotIdx > expectedSlotIdx) {
          const skippedCount = requestedSlotIdx - expectedSlotIdx;
          pushBlock(result, 'phase-sequence',
            `Skipped ${skippedCount} phase slot(s); expected ${phases[expectedNextIndex]?.name ?? 'end'} (slot ${expectedSlotIdx})`,
            { skill: invocation.skillName || '', expectedIndex: expectedNextIndex, requestedIndex: requestedPhaseIndex });
        }

      } catch (e) {
        pushBlock(result, 'phase-sequence', `Phase sequence check failed: ${(e as Error).message}`);
      }
    }

    return result;
  }
};

export default rule;
