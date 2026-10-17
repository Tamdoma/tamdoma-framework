/**
 * USER PHASE GATE RULE
 * Priority: 13 (after checkpoint-gate at 11)
 *
 * Blocks Agent and Skill spawns during phases where the actor is "user".
 * In a user phase the operator supplies the inputs (e.g., the
 * /.spec/shared/business/ files during info-gathering), or asks the agent in
 * the main session to fill them. Skills and tasks still do not run here.
 *
 * Actor resolution:
 * - Explicit `actor: user` in blueprint phase -> blocked
 * - `skill: manual` + `checkpoint: true` (inferred user) -> blocked
 * - All other actors (system, skill) -> allowed
 *
 * Unavailable state remains fail-open. Invalid extension selection blocks.
 *
 * user-phase-gate: prevents a skill from producing what the operator must
 * supply in a user phase, such as the /.spec/shared/business/ files during
 * info-gathering. Accepts the main-session agent filling those files on the
 * operator's request, since that spawns no skill.
 *
 * extension-selection-invalid: prevents skills from running when the current
 * phase actor cannot be resolved from the extension selection. Accepts
 * unavailable phase state, which stays fail-open.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import { formatInvalidSelection, getCurrentPhaseActor } from '../../phase-actor';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';

const rule: Rule = {
  id: 'user-phase-gate',
  appliesTo: {
    tools: ['Skill'],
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
      `Phase "${phaseInfo.phase}" is a user phase. Present the requirements to the operator, who supplies the inputs or asks you to fill them here in the main session, and wait for them to confirm completion. Do not spawn tasks or skills during this phase.`,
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
