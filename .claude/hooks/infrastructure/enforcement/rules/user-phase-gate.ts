/**
 * USER PHASE GATE RULE
 * Priority: 14 (after pending-halt at 13)
 *
 * Blocks Agent and Skill spawns during phases where the actor is "user".
 * This prevents the AI from doing work that the human should perform
 * (e.g., populating /.spec/shared/business/ during info-gathering phases).
 *
 * Actor resolution:
 * - Explicit `actor: user` in blueprint phase -> blocked
 * - `skill: manual` + `checkpoint: true` (inferred user) -> blocked
 * - All other actors (system, skill) -> allowed
 *
 * Unavailable state remains fail-open. Invalid extension selection blocks.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import { formatInvalidSelection, getCurrentPhaseActor } from '../../phase-actor';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';

const rule: Rule = {
  id: 'user-phase-gate',
  appliesTo: {
    tools: ['Agent', 'Skill'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const phaseResolution = getCurrentPhaseActor();

    if (phaseResolution.status === 'invalid-selection') {
      pushBlock(result, 'extension-selection-invalid', formatInvalidSelection(phaseResolution), {
        blueprint: phaseResolution.blueprint,
        failures: phaseResolution.failures,
        blockedTool: invocation.tool,
      });
      return result;
    }

    const phaseInfo = phaseResolution.status === 'resolved' ? phaseResolution.value : null;
    if (!phaseInfo || phaseInfo.actor !== 'user') {
      return result;
    }

    // Block Agent/Skill spawns during user phases
    pushBlock(result, 'user-phase-gate',
      `Phase "${phaseInfo.phase}" requires user action. Present the requirements to the user and wait for them to confirm completion. Do not spawn tasks or skills during this phase.`,
      {
        phase: phaseInfo.phase,
        phaseIndex: phaseInfo.phaseIndex,
        blueprint: phaseInfo.blueprint,
        actor: phaseInfo.actor,
        reason: phaseInfo.reason,
        blockedTool: invocation.tool,
      });

    return result;
  }
};

export default rule;
