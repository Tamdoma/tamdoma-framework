import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { EnforcementContext, NormalizedInvocation, RuleResult } from '../../../types';
import { validateModeSource } from '../../../validation/validate-mode-source';

const rule = {
  id: 'mode-drift',
  appliesTo: {
    tools: ['Task'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    const modeResult = validateModeSource();

    if (!modeResult.allowed && modeResult.code) {
      pushBlock(result, modeResult.code, modeResult.message);
    }

    return result;
  }
};

export default rule;
