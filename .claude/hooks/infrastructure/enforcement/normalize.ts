/**
 * INVOCATION NORMALIZER
 *
 * Converts tool-specific inputs into a canonical shape for unified enforcement.
 * Supports Skill, Bash, Write, and Edit tools.
 *
 * Usage:
 *   const { normalizeInvocation } = require('./normalize');
 *   const invocation = normalizeInvocation(tool_name, tool_input);
 */

import * as fs from 'fs';
import { resolveInRepo } from '../paths';
import { parseHandoffFile } from '../handoff';
import { prepareHandoffOwnershipForExecution } from '../shared-promotion';
import type { NormalizedInvocation } from '../../types';
import { getSkillByName } from '../skill-registry';

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Resolve skill path from skill name
 */
function resolveSkillPath(skillName: string): string | null {
  // First try registry lookup (preferred method)
  const registrySkill = getSkillByName(skillName.toLowerCase());
  if (registrySkill && registrySkill.path) {
    const fullPath = resolveInRepo(registrySkill.path);
    if (fs.statSync(fullPath, { throwIfNoEntry: false })?.isFile() === true) {
      return fullPath;
    }
  }

  // Fallback to flat structure lookup
  const flatPath = resolveInRepo('.claude', 'skills', skillName, 'SKILL.md');
  if (fs.statSync(flatPath, { throwIfNoEntry: false })?.isFile() === true) {
    return flatPath;
  }

  return null;
}

function normalizeInvocation(toolName: string, toolInput: Record<string, unknown>): NormalizedInvocation {
  const canonicalToolName = toolName;
  const invocation: NormalizedInvocation = {
    tool: canonicalToolName,
    skillName: null,
    skillNameFromText: null,
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: toolInput
  };

  switch (canonicalToolName) {
    case 'Skill': {
      invocation.skillName = (toolInput.skill || null) as string | null;
      invocation.subagentType = 'skill'; // Fixed for Skill tool

      const skill = invocation.skillName ? getSkillByName(invocation.skillName) : null;
      if (skill?.argumentKind === 'handoff') {
        invocation.handoffPath = (toolInput.args || null) as string | null;
        // Parse handoff
        if (invocation.handoffPath) {
          const parsed = prepareHandoffOwnershipForExecution(invocation.handoffPath, invocation.skillName || undefined)
            || parseHandoffFile(invocation.handoffPath);
          invocation.handoff = parsed?.handoff || null;
        }
      }

      // Resolve skill path
      if (invocation.skillName) {
        invocation.skillPath = resolveSkillPath(invocation.skillName);
      }
      break;
    }

    case 'Write':
    case 'Edit': {
      invocation.filePath = (toolInput.file_path || toolInput.path || null) as string | null;
      invocation.content = (toolInput.content || null) as string | null;
      break;
    }

    case 'Bash': {
      invocation.command = (toolInput.command || '') as string;
      break;
    }

    default:
      // Unknown tool - just preserve raw input
      break;
  }

  return invocation;
}

/**
 * Check if this is a framework skill invocation (registry-based)
 */
function isFrameworkSkill(invocation: NormalizedInvocation): boolean {
  const name = invocation.skillName || invocation.skillNameFromText;
  if (!name) return false;
  // Use registry lookup instead of string prefix check
  const skill = getSkillByName(name);
  return skill !== null;
}

// Legacy alias for backwards compatibility
const isTamdomaSkill = isFrameworkSkill;

export {
  normalizeInvocation,
  resolveSkillPath,
  isFrameworkSkill,
  isTamdomaSkill  // Legacy alias
};
