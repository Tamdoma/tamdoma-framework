/**
 * CHECKPOINT GATE RULE
 * Priority: 12 (Critical blocking)
 *
 * Blocks advancing to later phases until user explicitly approves.
 * - STOP status: Block ALL spawns until RESUME
 * - Pending status: Block spawns to later phases until approved
 *
 * SECURITY: Override only accepted via hook-state (set by UserPromptSubmit),
 * NOT from Agent prompt content (which orchestrator can spoof).
 */

import { makeRuleResult, pushBlock, pushWarn } from '../../hook-logger';
import type { ParsedHandoff, NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { getCheckpointGate } from '../../hook-state';
import {
  computePhaseSlots,
  formatInvalidSelection,
  getSlotForPhaseIndex,
  readEffectivePhases,
  type ParsedPhase
} from '../../phase-actor';

function readHandoffString(handoff: ParsedHandoff | null, key: string): string | null {
  const value = handoff?.[key];
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function resolveCheckpointPhases(result: RuleResult): ParsedPhase[] | null {
  const phaseResolution = readEffectivePhases();
  if (phaseResolution.status === 'invalid-selection') {
    pushBlock(result, 'checkpoint-gate', formatInvalidSelection(phaseResolution), {
      blueprint: phaseResolution.blueprint,
      failures: phaseResolution.failures
    });
  }
  return phaseResolution.status === 'resolved' ? phaseResolution.phases : null;
}

const rule: Rule = {
  id: 'checkpoint-gate',
  appliesTo: {
    tools: ['Agent', 'Skill'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const checkpointGate = getCheckpointGate();
    if (!checkpointGate || checkpointGate.status === 'approved') {
      return result;
    }

    // STOP BLOCKS ALL SPAWNS - user said "D) Stop"
    if (checkpointGate.status === 'stopped') {
      pushBlock(result, 'checkpoint-stopped',
        `Workflow stopped for phase "${checkpointGate.phase}". Type RESUME to continue workflow.`,
        { gatedPhase: checkpointGate.phase, gatedSkill: checkpointGate.skill });
      return result;
    }

    // Check if override was set via UserPromptSubmit (not spoofable from prompt)
    const hasValidOverride = checkpointGate.override === 'skip' && checkpointGate.overrideAt;
    if (hasValidOverride) {
      return result;
    }

    // Get blueprint to determine phase ordering
    const blueprint = invocation.handoff?.blueprint || checkpointGate.blueprint;
    if (!blueprint) {
      return result;
    }

    try {
      const phases = resolveCheckpointPhases(result);
      if (!phases) {
        return result;
      }

      const handoff = invocation.handoff;
      const spawnedSkill = handoff
        ? readHandoffString(handoff, 'skill')?.toLowerCase() ?? null
        : invocation.skillName?.toLowerCase() ?? null;
      if (!spawnedSkill) {
        return result;
      }

      // Count skill occurrences to detect duplicates
      const skillOccurrences = phases.filter(p => p.skill === spawnedSkill).length;
      const isDuplicateSkill = skillOccurrences > 1;

      // Get phase/scope discriminators
      let requestedPhase: string | null = null;
      let requestedScope: string | null = null;

      if (handoff) {
        requestedPhase = readHandoffString(handoff, 'phase');
        requestedScope = readHandoffString(handoff, 'scope')?.toLowerCase() ?? null;
      } else if (invocation.tool === 'Agent' && invocation.taskPrompt) {
        const phaseMatch = invocation.taskPrompt.match(/Phase:\s*(\S+)/i);
        const scopeMatch = invocation.taskPrompt.match(/Scope:\s*(\S+)/i);
        if (phaseMatch) requestedPhase = phaseMatch[1];
        if (scopeMatch) requestedScope = scopeMatch[1]?.toLowerCase();
      }

      let requestedPhaseIndex = -1;
      let ambiguousMatch = false;

      for (let i = 0; i < phases.length; i++) {
        const phase = phases[i];

        // PRIORITY 1: Match by explicit Phase discriminator
        if (requestedPhase && phase.name === requestedPhase && phase.skill === spawnedSkill) {
          requestedPhaseIndex = i;
          break;
        }

        // PRIORITY 2: For duplicate skills, match by scope
        if (isDuplicateSkill && phase.skill === spawnedSkill) {
          if (requestedScope && phase.scope === requestedScope) {
            requestedPhaseIndex = i;
            break;
          }
          if (!requestedScope && !requestedPhase) {
            ambiguousMatch = true;
          }
        }

        // PRIORITY 3: Only if skill is unique, allow skill-only match
        if (!isDuplicateSkill && phase.skill === spawnedSkill) {
          requestedPhaseIndex = i;
          break;
        }
      }

      // BLOCK if duplicate skill but missing discriminator
      if (isDuplicateSkill && ambiguousMatch && requestedPhaseIndex === -1) {
        const ambiguityMessage = handoff
          ? `Skill ${spawnedSkill} appears multiple times in blueprint. Handoff must specify phase or scope.`
          : `Skill ${spawnedSkill} appears multiple times in blueprint. Add "Phase: <phase-name>" or "Scope: <scope>" to disambiguate.`;
        pushBlock(result, 'checkpoint-ambiguous',
          ambiguityMessage,
          { skill: spawnedSkill, gatedPhase: checkpointGate.phase });
        return result;
      }

      // Slot-aware comparison: phases in the same slot as the gated phase are NOT "later"
      const slots = computePhaseSlots(phases);
      const gatedSlot = getSlotForPhaseIndex(slots, checkpointGate.phaseIndex);
      const requestedSlot = requestedPhaseIndex >= 0 ? getSlotForPhaseIndex(slots, requestedPhaseIndex) : null;

      // Block if trying to spawn a later slot (not just later index)
      const gatedSlotIdx = gatedSlot?.index ?? checkpointGate.phaseIndex;
      const requestedSlotIdx = requestedSlot?.index ?? requestedPhaseIndex;

      if (requestedSlotIdx > gatedSlotIdx) {
        pushBlock(result, 'checkpoint-gate',
          `Checkpoint required for phase "${checkpointGate.phase}". Present checkpoint options (A/B/C/D) and wait for explicit approval.`,
          {
            gatedPhase: checkpointGate.phase,
            gatedSkill: checkpointGate.skill,
            requestedSkill: spawnedSkill,
            gatedIndex: checkpointGate.phaseIndex,
            requestedIndex: requestedPhaseIndex
          });
      }

    } catch (e) {
      pushWarn(result, 'checkpoint-check-warning', `Checkpoint gate check warning: ${(e as Error).message}`);
    }

    return result;
  }
};

export default rule;
