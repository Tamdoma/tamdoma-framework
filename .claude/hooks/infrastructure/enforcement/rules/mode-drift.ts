import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { EnforcementContext, NormalizedInvocation, Rule, RuleResult } from '../../../types';
import { validateModeSource } from '../../../validation/validate-mode-source';

const rule: Rule = {
  id: 'mode-drift',
  appliesTo: {
    tools: ['Agent'],
    phase: 'pre'
  },

  run(_invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    const modeResult = validateModeSource();

    if (!modeResult.allowed && modeResult.code) {
      pushBlock(result, modeResult.code, modeResult.message);
    }

    return result;
  }
};

export default rule;
