/**
 * SKILL INVOCATION VALIDATOR
 *
 * Checks if Task prompts include skill specification.
 * Warns when a framework skill is invoked without an explicit skill path.
 * Advisory only - warns but does not block.
 */

import { getSkillByName, hasSkillPath, isValidSkillName } from '../infrastructure/skill-registry';

// ============================================================================
// Types
// ============================================================================

interface DevSkillInputValidation {
  valid: boolean;
  error?: string;
  hint?: string;
}

interface SkillInvocationResult {
  shouldWarn: boolean;
  warning?: string;
}

// ============================================================================
// Constants
// ============================================================================

/** Skill name pattern with category prefixes */
const SKILL_PREFIX_PATTERN: RegExp = /^(?:admin|arch|cast|design|dev|improve|meta|test|write)-[a-z0-9-]+$/;

/**
 * Development skills that require explicit inputs to prevent nested project incidents
 */
const DEVELOPMENT_SKILLS_REQUIRED_INPUTS: Record<string, string[]> = {
  'dev-build-astro': ['output_path', 'project_name'],
};

// ============================================================================
// Development Skill Validation
// ============================================================================

/**
 * Validate development skill inputs are present
 * @param skillName - The skill being invoked
 * @param prompt - The task prompt content
 * @returns { valid, error, hint }
 */
function validateDevelopmentSkillInputs(skillName: string, prompt: string): DevSkillInputValidation {
  const required: string[] | undefined = DEVELOPMENT_SKILLS_REQUIRED_INPUTS[skillName];
  if (!required) return { valid: true };

  const missing: string[] = required.filter((input: string) => !prompt.includes(`${input}:`));

  if (missing.length > 0) {
    return {
      valid: false,
      error: `BLOCKED: Missing required inputs for ${skillName}: ${missing.join(', ')}`,
      hint: 'Development skills require explicit output_path to prevent nested project incidents.'
    };
  }

  return { valid: true };
}

// ============================================================================
// Agent Name Extraction
// ============================================================================

/**
 * Extract skill/agent name from task content
 * Looks for patterns like "You are arch-create-ia" or subagent_type
 */
function extractAgentName(taskContent: string, subagentType?: string): string | null {
  // Check subagent_type first - use registry validation
  if (subagentType && (isValidSkillName(subagentType) || SKILL_PREFIX_PATTERN.test(subagentType))) {
    return subagentType;
  }

  // Look for skill prefix pattern in "You are {skill}" declarations
  const match: RegExpMatchArray | null = taskContent.match(/You are ((?:admin|arch|cast|design|dev|improve|meta|test|write)-[a-z0-9-]+)/i);
  if (match) {
    return match[1].toLowerCase();
  }

  return null;
}

// ============================================================================
// Main Validator
// ============================================================================

/**
 * Validate skill invocation in Task prompt
 *
 * @param taskContent - The task prompt content
 * @param subagentType - The subagent_type parameter (if any)
 * @returns { shouldWarn, warning, suggestion }
 */
function validateSkillInvocation(taskContent: string, subagentType: string = ''): SkillInvocationResult {
  // Skip non-framework skills (use registry or pattern check)
  const agentName: string | null = extractAgentName(taskContent, subagentType);
  if (!agentName || !(isValidSkillName(agentName) || SKILL_PREFIX_PATTERN.test(agentName))) {
    return { shouldWarn: false };
  }

  // Check if skill path already included
  if (hasSkillPath(taskContent)) {
    return { shouldWarn: false };
  }

  const skill = getSkillByName(agentName);
  if (!skill?.path) {
    return { shouldWarn: false };
  }

  const skillPath = skill.path.startsWith('/') ? skill.path : `/${skill.path}`;
  return {
    shouldWarn: true,
    warning: `[tamdoma][NOTICE][skill-path-required] Include explicit skill path path=${skillPath}`
  };
}

export { validateSkillInvocation, validateDevelopmentSkillInputs, extractAgentName };
