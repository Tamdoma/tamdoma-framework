import {
  BROWSER_POLICY_CODE,
  classifyBrowserCommand,
  classifyBrowserSkillName,
  classifyBrowserToolName,
  type BrowserPolicyDecision,
} from '../../browser-policy';
import { makeRuleResult, pushBlock } from '../../hook-logger';
import { repoRoot } from '../../paths';
import type { EnforcementContext, NormalizedInvocation, Rule, RuleResult } from '../../../types';

function classifyInvocation(invocation: NormalizedInvocation): BrowserPolicyDecision {
  if (invocation.tool === 'Bash') {
    return classifyBrowserCommand(invocation.command ?? '', repoRoot());
  }
  if (invocation.tool.startsWith('mcp__')) {
    return classifyBrowserToolName(invocation.tool);
  }
  return classifyBrowserSkillName(invocation.skillName || invocation.skillNameFromText || '');
}

const rule: Rule = {
  id: BROWSER_POLICY_CODE,
  appliesTo: {
    tools: ['*'],
    phase: 'pre',
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    const decision = classifyInvocation(invocation);
    if (decision.status === 'warned') {
      result.warnings.push({
        code: decision.code,
        message: `Personal-browser MCP tools are for explicit operator-directed personal-tab interaction; use ${decision.replacement} for framework research, verification, or fetching.`,
        meta: { tool: invocation.tool, violationKind: decision.violationKind },
      });
      return result;
    }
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
