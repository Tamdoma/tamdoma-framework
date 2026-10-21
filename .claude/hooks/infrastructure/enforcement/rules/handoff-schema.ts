/**
 * HANDOFF SCHEMA RULE
 * Priority: 20 (Schema/contract)
 *
 * Validates handoff JSON structure for Skill invocations.
 * For Skill tool: handoff is required
 *
 * argument-kind-invalid: prevents a skill whose frontmatter lacks a valid
 * argument-kind from running, since the hook cannot tell whether its argument
 * is a handoff to validate. Accepts `argument-kind: positional` skills, which
 * skip the handoff checks.
 *
 * handoff-missing: prevents a handoff-kind skill from starting without its
 * declared inputs because no handoff path was passed. Accepts the path as the
 * Skill argument.
 *
 * handoff-invalid: prevents a skill from running on a handoff path that does
 * not exist or is not valid JSON. Accepts any path that resolves to a JSON file.
 *
 * handoff-schema-invalid: prevents a skill from starting on a handoff whose
 * structure or inputs fail validate-handoff-schema, so it never runs on wrong
 * or missing inputs. Accepts a handoff that passes with warnings only.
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
    const resolvedSkillName = invocation.skillName ? resolveDispatchIdentity(invocation.skillName, invocation.handoff ?? invocation.handoffPath) : invocation.skillName;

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
