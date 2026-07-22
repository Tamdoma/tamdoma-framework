/**
 * HAIKU MODEL GUARD RULE
 * Priority: 32 (Execution)
 *
 * Blocks structured orchestration metadata when model is Haiku.
 * Haiku's safety heuristics may refuse patterns like:
 * - SUBROUTINE:
 * - unit_spec_path:
 * - task_id:
 * - PARALLEL EXECUTION:
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';

const rule: Rule = {
  id: 'haiku-model-guard',
  appliesTo: {
    tools: ['Agent'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    // Only applies to Agent tool
    if (invocation.tool !== 'Agent') {
      return result;
    }

    const taskModel = (invocation.model || '').toLowerCase();
    if (taskModel !== 'haiku') {
      return result;
    }

    const taskContent = invocation.taskPrompt || '';
    const structuredPatterns = /\b(SUBROUTINE|unit_spec_path|task_id|PARALLEL EXECUTION):/i;

    if (structuredPatterns.test(taskContent)) {
      const detected = taskContent.match(structuredPatterns)?.[0];
      pushBlock(result, 'haiku-structured-metadata',
        `Haiku may refuse structured orchestration metadata (${detected}). Use model: sonnet or model: opus.`,
        { model: taskModel, detectedPatterns: detected || '' });
    }

    return result;
  }
};

export default rule;
