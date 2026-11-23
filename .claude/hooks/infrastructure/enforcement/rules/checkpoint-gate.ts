/**
 * CHECKPOINT GATE RULE
 * Priority: 12 (Critical blocking)
 *
 * Blocks advancing to later phases until user explicitly approves.
 * - STOP status: Block ALL spawns until RESUME
 * - Pending status: Block spawns to later phases until approved
 *
 * SKIP resolves the gate through UserPromptSubmit (CHECKPOINT OVERRIDE:
 * SKIP), never from Agent prompt content (which orchestrator can spoof).
 *
 * checkpoint-stopped: prevents any skill from running after the operator
 * chose Stop at a checkpoint. Accepts every spawn again after RESUME.
 *
 * checkpoint-gate (invalid selection): prevents the gate from judging phase
 * order against phases resolved from an invalid extension selection.
 * Accepts a blueprint whose selection resolves.
 *
 * checkpoint-ambiguous: prevents a skill listed in several phases from being
 * matched to the wrong phase and slipping past the gate when its handoff
 * names neither phase nor scope. Accepts the same skill with a phase or scope.
 *
 * checkpoint-gate: prevents a skill in a slot after the gated phase from
 * running before the operator approves the checkpoint. Accepts spawns in the
 * gated phase's own slot or an earlier one.
 */

import { makeRuleResult, pushBlock, pushWarn } from '../../hook-logger';
import type { ParsedHandoff, NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { formatCheckpointApprovalCommand, getCheckpointGate } from '../../hook-state';
import {
  computePhaseSlots,
  formatInvalidSelection,
  getSlotForPhaseIndex,
  phaseAdmitsSkill,
  readEffectivePhaseSnapshot,
  type ParsedPhase,
  type WorkspaceStateSnapshot
} from '../../phase-actor';

function readHandoffString(handoff: ParsedHandoff | null, key: string): string | null {
  const value = handoff?.[key];
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function resolveCheckpointPhases(result: RuleResult): { phases: ParsedPhase[]; bindings: Record<string, string> } | null {
  const read = readEffectivePhaseSnapshot();
  const phaseResolution = read.resolution;
  if (phaseResolution.status === 'invalid-selection') {
    pushBlock(result, 'checkpoint-gate', formatInvalidSelection(phaseResolution), {
      blueprint: phaseResolution.blueprint,
      failures: phaseResolution.failures
    });
  }
  if (phaseResolution.status !== 'resolved') {
    return null;
  }
  const snapshot: WorkspaceStateSnapshot | null = read.kind === 'snapshot' ? read.snapshot : null;
  return { phases: phaseResolution.phases, bindings: snapshot?.blueprintBindings ?? {} };
}

const rule: Rule = {
  id: 'checkpoint-gate',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const checkpointGate = getCheckpointGate();
    if (!checkpointGate || checkpointGate.status === 'approved') {
      return result;
    }

    // A stopped gate blocks all spawns until RESUME.
    if (checkpointGate.status === 'stopped') {
      pushBlock(result, 'checkpoint-stopped',
        `Workflow stopped for phase "${checkpointGate.phase}". Type RESUME to continue workflow.`,
        { gatedPhase: checkpointGate.phase, gatedSkill: checkpointGate.skill });
      return result;
    }

    // Get blueprint to determine phase ordering
    const blueprint = invocation.handoff?.blueprint || checkpointGate.blueprint;
    if (!blueprint) {
      return result;
    }

    try {
      const resolved = resolveCheckpointPhases(result);
      if (!resolved) {
        return result;
      }
      const { phases, bindings } = resolved;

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
      }

      let requestedPhaseIndex = -1;
      let ambiguousMatch = false;

      // PRIORITY 1: an explicit phase discriminator judges the named phase
      // (which admits the phase skill or its repairs_with batch skill). It
      // runs before the skill-only fallbacks so a batch skill's own earlier
      // phase never preempts a named gate phase.
      if (requestedPhase) {
        const namedIndex = phases.findIndex(
          (phase) => phase.name === requestedPhase && phaseAdmitsSkill(phase, spawnedSkill)
        );
        if (namedIndex >= 0) {
          requestedPhaseIndex = namedIndex;
        }
      } else {
        for (let i = 0; i < phases.length; i++) {
          const phase = phases[i];

          // PRIORITY 2: For duplicate skills, match by scope
          if (isDuplicateSkill && phase.skill === spawnedSkill) {
            if (requestedScope && phase.scope === requestedScope) {
              requestedPhaseIndex = i;
              break;
            }
            if (!requestedScope) {
              ambiguousMatch = true;
            }
          }

          // PRIORITY 3: Only if skill is unique, allow skill-only match
          if (!isDuplicateSkill && phase.skill === spawnedSkill) {
            requestedPhaseIndex = i;
            break;
          }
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
          `Checkpoint required for phase "${checkpointGate.phase}".\n${formatCheckpointApprovalCommand(checkpointGate, bindings)}`,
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
