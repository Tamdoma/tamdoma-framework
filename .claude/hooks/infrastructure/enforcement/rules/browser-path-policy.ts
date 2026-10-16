/**
 * BROWSER PATH POLICY RULE
 *
 * Prevents a framework Skill or Agent spawn from driving a browser through a
 * browser-, chrome-, playwright-, puppeteer- or cdp-named skill instead of
 * blepsis. Accepts the `blepsis` skill itself and `claude-in-chrome`, which
 * pass unblocked.
 */

import {
  BROWSER_POLICY_CODE,
  classifyBrowserSkillName,
  type BrowserPolicyDecision,
} from '../../browser-policy';
import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { EnforcementContext, NormalizedInvocation, Rule, RuleResult } from '../../../types';

function classifyInvocation(invocation: NormalizedInvocation): BrowserPolicyDecision {
  return classifyBrowserSkillName(invocation.skillName || invocation.skillNameFromText || '');
}

const rule: Rule = {
  id: BROWSER_POLICY_CODE,
  appliesTo: {
    tools: ['Skill', 'Agent'],
    phase: 'pre',
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    const decision = classifyInvocation(invocation);
    if (decision.status !== 'blocked') {
      return result;
    }

    pushBlock(
      result,
      decision.code,
      `Framework browser work must use ${decision.replacement}; ${decision.violationKind} is not an approved framework browser path.`,
      { tool: invocation.tool, violationKind: decision.violationKind }
    );
    return result;
  },
};

export default rule;
