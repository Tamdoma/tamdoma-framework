/**
 * HANDOFF SCHEMA RULE
 * Priority: 20 (Schema/contract)
 *
 * Validates handoff JSON structure for Skill invocations.
 * For Skill tool: handoff is required
 */

import { makeRuleResult, pushBlock, pushWarn } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';

// Untyped require: these call sites pass skillName as string | null, which the
// validator's declared invokedSkill?: string parameter rejects under a typed import.
const { createHandoffValidationContext, validateHandoffSchema } = require('../../../validation/validate-handoff-schema');

const rule = {
  id: 'handoff-schema',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    const validationContext = createHandoffValidationContext();

    // Only validate tamdoma skills
    if (!isTamdomaSkill(invocation)) {
      return result;
    }

    if (invocation.tool === 'Skill') {
      // Skill tool REQUIRES handoff path
      if (!invocation.handoffPath) {
        pushBlock(result, 'handoff-missing',
          `Skill ${invocation.skillName} requires handoff JSON path as argument.`,
          { skill: invocation.skillName || '' });
        return result;
      }

      // Handoff file doesn't exist or invalid
      if (!invocation.handoff) {
        pushBlock(result, 'handoff-invalid',
          `Handoff at ${invocation.handoffPath} not found or invalid JSON.`,
          { skill: invocation.skillName || '', path: invocation.handoffPath });
        return result;
      }

      // Validate schema
      const schemaResult = validateHandoffSchema(invocation.handoff, invocation.skillName, validationContext);
      if (!schemaResult.valid) {
        pushBlock(result, 'handoff-schema-invalid',
          `Handoff validation failed:\n${schemaResult.errors.map((e: string) => `  - ${e}`).join('\n')}`,
          { skill: invocation.skillName || '', errors: schemaResult.errors });
      }
      if (schemaResult.warnings?.length) {
        for (const w of schemaResult.warnings) {
          pushWarn(result, 'handoff-warning', w, { skill: invocation.skillName || '' });
        }
      }

    }

    return result;
  }
};

export default rule;
