/**
 * BROADCASTER CONFIG RULE
 * Priority: 31 (Execution)
 *
 * BLOCKS broadcaster spawns if webhook not configured.
 * Broadcasting to Discord requires DISCORD_WEBHOOK_URL in environment.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';

// validation/ not yet converted to TS
const { validateBroadcaster } = require('../../../validation/validate-broadcaster');

const rule = {
  id: 'broadcaster-config',
  appliesTo: {
    tools: ['Task'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    // Only applies to Task tool
    if (invocation.tool !== 'Task' || !invocation.taskPrompt) {
      return result;
    }

    const subagentType = invocation.subagentType || '';
    const broadcasterResult = validateBroadcaster(invocation.taskPrompt, subagentType);

    if (!broadcasterResult.allowed) {
      pushBlock(result, 'broadcaster-config', broadcasterResult.message, { subagentType });
    }

    return result;
  }
};

export default rule;
