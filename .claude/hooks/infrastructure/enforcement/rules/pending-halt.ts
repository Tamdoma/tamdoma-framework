/**
 * PENDING HALT RULE
 * Priority: 13 (Critical blocking)
 *
 * Blocks new spawns until HALT from previous skill is resolved.
 * HALT indicates missing required inputs that must be gathered.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { getPendingHalt } from '../../hook-state';

const rule: Rule = {
  id: 'pending-halt',
  appliesTo: {
    tools: ['Agent', 'Skill'],
    phase: 'pre'
  },

  run(_invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const pendingHalt = getPendingHalt();
    if (!pendingHalt) {
      return result;
    }

    pushBlock(result, 'pending-halt',
      `Pending HALT from ${pendingHalt.skill}: ${pendingHalt.missingInputs.join(', ')}. Get inputs, then PROCEED`,
      { skill: pendingHalt.skill, missing: pendingHalt.missingInputs });

    return result;
  }
};

export default rule;
