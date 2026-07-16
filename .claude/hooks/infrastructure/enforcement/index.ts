/**
 * ENFORCEMENT MODULE
 *
 * Unified enforcement engine for hook validation.
 * Provides normalized invocations and rule-based enforcement.
 *
 * Usage:
 *   const { normalizeInvocation, runEnforcement, formatResult } = require('./enforcement');
 *
 *   const invocation = normalizeInvocation(tool_name, tool_input);
 *   const result = await runEnforcement(invocation, { phase: 'pre', sessionId: null });
 *   if (!result.allowed) {
 *     console.error(formatResult(result));
 *     process.exit(1);
 *   }
 */

import { normalizeInvocation, isTamdomaSkill, isAllowedSkillSubagentType } from './normalize';
import { runEnforcement, formatResult, listRules, RULE_PRIORITIES } from './engine';

export {
  // Normalization
  normalizeInvocation,
  isTamdomaSkill,
  isAllowedSkillSubagentType,

  // Engine
  runEnforcement,
  formatResult,
  listRules,
  RULE_PRIORITIES
};
