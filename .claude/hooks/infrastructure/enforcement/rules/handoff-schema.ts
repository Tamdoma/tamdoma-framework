/**
 * HANDOFF SCHEMA RULE
 * Priority: 20 (Schema/contract)
 *
 * Validates handoff JSON structure for Skill invocations.
 * For Skill tool: handoff is required
 */

import { makeRuleResult, pushBlock, pushWarn } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import { getSkillByName } from '../../skill-registry';
import { resolveDispatchIdentity } from '../../hook-state';
import { recordHardBreak } from '../../residue-triage';
import { normalizeRepoRelative } from '../../paths';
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
    const validationContext = createHandoffValidationContext(undefined, {
      handoffPath: invocation.handoffPath ?? undefined,
      deliverySkill: invocation.skillName ?? undefined
    });
    const resolvedSkillName = invocation.skillName ? resolveDispatchIdentity(ctx.sessionId, invocation.skillName) : invocation.skillName;

    // Only validate tamdoma skills
    if (!isTamdomaSkill(invocation)) {
      return result;
    }

    if (invocation.tool === 'Skill') {
      const kindName = invocation.skillName || invocation.skillNameFromText;
      const kind = kindName ? getSkillByName(kindName)?.argumentKind : undefined;
      if (kind === 'positional') return result;
      // Every refusal below records a contract-input hard-break fact from
      // this originating boundary: structured fields, never inferred.
      const refuse = (code: string, message: string, detail: Record<string, unknown>): void => {
        pushBlock(result, code, message, detail);
        recordHardBreak('contract-input', {
          category: 'invalid-contract-or-input',
          detail: `${code}: ${message}`,
          phase: typeof invocation.handoff?.phase === 'string' ? invocation.handoff.phase : 'unknown',
          dispatch: invocation.handoffPath ? normalizeRepoRelative(invocation.handoffPath) : null
        });
      };
      if (kind !== 'handoff') {
        refuse('argument-kind-invalid', `Skill ${invocation.skillName} has missing or invalid argument-kind frontmatter.`, { skill: invocation.skillName || '' });
        return result;
      }
      // Skill tool REQUIRES handoff path
      if (!invocation.handoffPath) {
        refuse('handoff-missing',
          `Skill ${invocation.skillName} requires handoff JSON path as argument.`,
          { skill: invocation.skillName || '' });
        return result;
      }

      // Handoff file doesn't exist or invalid
      if (!invocation.handoff) {
        refuse('handoff-invalid',
          `Handoff at ${invocation.handoffPath} not found or invalid JSON.`,
          { skill: invocation.skillName || '', path: invocation.handoffPath });
        return result;
      }

      // Validate schema
      const schemaResult = validateHandoffSchema(invocation.handoff, resolvedSkillName, validationContext);
      if (!schemaResult.valid) {
        refuse('handoff-schema-invalid',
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
