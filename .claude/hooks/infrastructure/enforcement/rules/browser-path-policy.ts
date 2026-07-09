import {
  BROWSER_POLICY_CODE,
  classifyBrowserCommand,
  classifyBrowserSkillName,
  type BrowserPolicyDecision,
} from '../../browser-policy';
import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { EnforcementContext, NormalizedInvocation, Rule, RuleResult } from '../../../types';

function classifyInvocation(invocation: NormalizedInvocation): BrowserPolicyDecision {
  return invocation.tool === 'Bash'
    ? classifyBrowserCommand(invocation.command || '')
    : classifyBrowserSkillName(invocation.skillName || invocation.skillNameFromText || '');
}

const rule: Rule = {
  id: BROWSER_POLICY_CODE,
  appliesTo: {
    tools: ['Bash', 'Skill', 'Task'],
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
