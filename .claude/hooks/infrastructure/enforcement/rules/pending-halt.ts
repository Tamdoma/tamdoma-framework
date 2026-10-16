/**
 * PENDING HALT RULE
 * Priority: 13 (Critical blocking)
 *
 * Blocks new spawns until HALT from previous skill is resolved.
 * HALT indicates missing required inputs that must be gathered.
 *
 * Prevents later skills from running without the inputs a previous skill
 * halted on. Accepts every spawn once that halt is cleared.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { getPendingHalt, readHookState } from '../../hook-state';
import { haltProblemId, readResidueFreshness, residueDisposition } from '../../residue-triage';

const rule: Rule = {
  id: 'pending-halt',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre'
  },

  run(_invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const pendingHalt = getPendingHalt();
    if (!pendingHalt) {
      return result;
    }

    // Halts consult the disposition like every admission reader; nothing
    // records halt acceptances, so a live halt keeps blocking until its
    // inputs are gathered.
    const disposition = residueDisposition(readHookState(), haltProblemId(pendingHalt.skill), readResidueFreshness());
    if (disposition.status === 'accepted' && disposition.current) {
      return result;
    }
    pushBlock(result, 'pending-halt',
      `Pending HALT from ${pendingHalt.skill}: ${pendingHalt.missingInputs.join(', ')}. Get inputs, then PROCEED (disposition: ${disposition.status})`,
      { skill: pendingHalt.skill, missing: pendingHalt.missingInputs });

    return result;
  }
};

export default rule;
