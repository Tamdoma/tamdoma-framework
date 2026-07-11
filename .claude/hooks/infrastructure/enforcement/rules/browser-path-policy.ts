import {
  BROWSER_POLICY_CODE,
  CANONICAL_BROWSER_REPLACEMENT,
  classifyBrowserCommand,
  classifyBrowserSkillName,
  classifyBrowserToolName,
  type BrowserPolicyDecision,
} from '../../browser-policy';
import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { EnforcementContext, NormalizedInvocation, Rule, RuleResult } from '../../../types';

function classifyInvocation(invocation: NormalizedInvocation): BrowserPolicyDecision {
  if (invocation.tool === 'Bash') {
    return classifyBrowserCommand(invocation.command || '');
  }
  if (invocation.tool === 'WebFetch') {
    return {
      status: 'blocked',
      code: BROWSER_POLICY_CODE,
      violationKind: 'host-web-fetch',
      replacement: CANONICAL_BROWSER_REPLACEMENT,
    };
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

    const replacement = decision.violationKind === 'host-web-fetch'
      ? 'connectors/browser-automation for rendered pages, or an honest plain HTTP client for APIs and raw resources'
      : decision.replacement;
    pushBlock(
      result,
      decision.code,
      `Framework browser work must use ${replacement}; ${decision.violationKind} is not an approved framework browser path.`,
      { tool: invocation.tool, violationKind: decision.violationKind }
    );
    return result;
  },
};

export default rule;
