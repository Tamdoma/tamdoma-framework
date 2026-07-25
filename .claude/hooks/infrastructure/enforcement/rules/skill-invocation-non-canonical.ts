/**
 * SKILL INVOCATION NON-CANONICAL RULE
 * Priority: 19
 *
 * Blocks registered framework skills that reach PreToolUse from using the native Skill tool.
 * Skills marked disable-model-invocation are rejected by the harness before this rule.
 * Framework invocation is canonical through Agent for injection and authority checks.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import { getSkillByName } from '../../skill-registry';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';

const rule: Rule = {
  id: 'skill-invocation-non-canonical',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    const skillName = invocation.skillName || '';

    if (!skillName || !getSkillByName(skillName)) {
      return result;
    }

    pushBlock(result, 'skill-invocation-non-canonical',
      `Native Skill invocation is non-canonical for framework skill "${skillName}". See .claude/workflow/orchestrator/invoke-contract.md and rule skill-invocation-non-canonical. Framework skills must spawn through the Agent tool until Skill-tool injection and authority parity is proven.`,
      { skill: skillName });

    return result;
  }
};

export default rule;
