/**
 * CONTEXT EMBED ENFORCEMENT RULE
 * Priority: 24 (Schema/contract tier - after manifest-enforcement)
 *
 * BLOCKS unit execution if a context input was provided in the handoff but
 * not embedded in the unit spec. This enforces the spec-first contract:
 * prep must extract context into unit specs before unit execution.
 *
 * Example:
 *   - Handoff has: brand_voice_path = "/.spec/shared/business/brand/voice.md"
 *   - Skill manifest says: embed_as = "inputs.voice"
 *   - Unit spec must have: inputs.voice populated (non-null)
 *   - If inputs.voice is null/missing -> BLOCK with actionable message
 *
 * This prevents shipping neutral-tone content when brand voice was intended.
 */

import * as fs from 'fs';
import * as path from 'path';
import { makeRuleResult, pushBlock, pushNotice } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import { repoRoot } from '../../paths';
import { extractFrontmatter, isFrontmatterError } from '../../frontmatter-utils';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import { getSkillByName } from '../../skill-registry';

/**
 * Get a nested value from an object using dot notation
 */
function getNestedValue(obj: Record<string, unknown>, dotPath: string): unknown {
  if (!obj || !dotPath) return undefined;

  const parts = dotPath.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    if (typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }

  return current;
}

/**
 * Read and parse a unit spec file
 */
function readUnitSpec(specPath: string): Record<string, unknown> | null {
  try {
    // Resolve path (framework convention: / = repo root)
    let resolvedPath = specPath;
    if (specPath.startsWith('/')) {
      resolvedPath = path.join(repoRoot(), specPath.slice(1));
    } else if (!path.isAbsolute(specPath)) {
      resolvedPath = path.join(repoRoot(), specPath);
    }

    if (!fs.existsSync(resolvedPath)) {
      return null;
    }

    const content = fs.readFileSync(resolvedPath, 'utf-8');
    const frontmatter = extractFrontmatter(content);
    if (!frontmatter || isFrontmatterError(frontmatter)) {
      return null;
    }
    return frontmatter;
  } catch (e) {
    return null;
  }
}

function getCanonicalSubroutine(handoff: Record<string, unknown> | null): string | null {
  if (!handoff) {
    return null;
  }

  const topLevel = typeof handoff.subroutine === 'string' && handoff.subroutine.trim() !== ''
    ? handoff.subroutine.trim()
    : null;
  if (topLevel) {
    return topLevel;
  }

  const inputs = handoff.inputs as Record<string, unknown> | undefined;
  const mirror = typeof inputs?.subroutine === 'string' && inputs.subroutine.trim() !== ''
    ? inputs.subroutine.trim()
    : null;

  return mirror;
}

const rule = {
  id: 'context-embed',
  appliesTo: {
    tools: ['Task', 'Skill'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    // Only validate tamdoma skills
    if (!isTamdomaSkill(invocation)) {
      return result;
    }

    // Only applies to unit execution (units/* subroutines)
    const taskPrompt = invocation.taskPrompt || '';
    const handoff = invocation.handoff as Record<string, unknown> | null;
    const subroutineValue = getCanonicalSubroutine(handoff) || '';

    // Check if this is a unit execution by looking for units/ in prompt or subroutine
    const isUnitExecution = taskPrompt.includes('units/') ||
                            subroutineValue.startsWith('units/');

    if (!isUnitExecution) {
      return result;
    }

    // Must have unit_spec_path in handoff
    const handoffInputs = handoff?.inputs as Record<string, unknown> | undefined;
    const unitSpecPath = handoffInputs?.unit_spec_path as string | undefined;
    if (!unitSpecPath) {
      // No unit spec path - required input validation happens elsewhere
      return result;
    }

    // Get skill manifest to find embed_as mappings
    if (!invocation.skillName) {
      return result;
    }
    const skill = getSkillByName(invocation.skillName);
    const inputs = skill?.inputs as { optional?: Array<Record<string, unknown>> } | null;
    if (!skill || !inputs || !inputs.optional) {
      return result;
    }

    // Find inputs with embed_as defined
    const contextInputs = inputs.optional.filter((input: Record<string, unknown>) =>
      input && typeof input === 'object' && input.embed_as
    );

    if (contextInputs.length === 0) {
      return result;
    }

    // Read the unit spec once
    const unitSpec = readUnitSpec(unitSpecPath);
    if (!unitSpec) {
      // Unit spec provided but unreadable — fail closed to prevent skipping embed checks
      pushBlock(result, 'context-embed-spec-unreadable',
        `Could not read unit spec at ${unitSpecPath} for context embed validation. Fix the spec path or file before proceeding.`,
        { skill: invocation.skillName || '', unitSpecPath });
      return result;
    }

    // Check each context input
    for (const input of contextInputs) {
      const contextKey = input.key as string;
      const embedPath = input.embed_as as string;

      // Check if context was actually provided in handoff
      const contextValue = handoffInputs?.[contextKey];
      if (!contextValue) {
        // Context not provided in handoff - nothing to check
        continue;
      }

      // Context WAS provided - check if it was embedded in unit spec
      const embeddedValue = getNestedValue(unitSpec, embedPath);

      if (embeddedValue === null || embeddedValue === undefined) {
        pushBlock(result, 'context-not-embedded',
          `Context input "${contextKey}" was provided in handoff but not embedded at "${embedPath}" in unit spec.\n` +
          `Fix prep phase to embed context before unit execution.\n` +
          `Unit spec: ${unitSpecPath}`,
          { skill: invocation.skillName || '', contextKey, embedPath, unitSpecPath }
        );
      } else {
        // Context is properly embedded - emit notice
        pushNotice(result, 'context-embed-validated',
          `Context "${contextKey}" properly embedded at "${embedPath}"`,
          { skill: invocation.skillName || '', contextKey, embedPath });
      }
    }

    return result;
  }
};

export default rule;
