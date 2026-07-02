/**
 * USER PHASE GATE RULE
 * Priority: 14 (after pending-halt at 13)
 *
 * Blocks Task and Skill spawns during phases where the actor is "user".
 * This prevents the AI from doing work that the human should perform
 * (e.g., populating /.spec/shared/business/ during info-gathering phases).
 *
 * Actor resolution:
 * - Explicit `actor: user` in blueprint phase -> blocked
 * - `skill: manual` + `checkpoint: true` (inferred user) -> blocked
 * - All other actors (system, skill) -> allowed
 *
 * Fail-open: if state.md is missing, not in blueprint mode, or blueprint
 * unreadable, the rule allows the operation.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import { getCurrentPhaseActor } from '../../phase-actor';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';

const rule: Rule = {
  id: 'user-phase-gate',
  appliesTo: {
    tools: ['Task', 'Skill'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const phaseInfo = getCurrentPhaseActor();

    // Fail-open: no phase info or not a user phase
    if (!phaseInfo || phaseInfo.actor !== 'user') {
      return result;
    }

    // Block Task/Skill spawns during user phases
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
