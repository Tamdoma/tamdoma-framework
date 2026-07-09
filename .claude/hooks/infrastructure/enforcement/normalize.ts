/**
 * INVOCATION NORMALIZER
 *
 * Converts tool-specific inputs into a canonical shape for unified enforcement.
 * Supports Task, Skill, Bash, Write, and Edit tools.
 *
 * Usage:
 *   const { normalizeInvocation } = require('./normalize');
 *   const invocation = normalizeInvocation(tool_name, tool_input);
 */

import * as fs from 'fs';
import { resolveInRepo } from '../paths';
import { parseHandoffFile, extractHandoffPathFromText } from '../handoff';
import { prepareHandoffOwnershipForExecution } from '../shared-promotion';
import type { NormalizedInvocation } from '../../types';
import { getSkillByName, getSkillRegistry } from '../skill-registry';

interface DetectionCandidate {
  text: string;
  canonical: string;
  kind: 'name' | 'alias' | 'path';
  registryIndex: number;
}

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
    const registryPath = registrySkill.path.startsWith('/')
      ? registrySkill.path
      : `/${registrySkill.path}`;
    const fullPath = resolveInRepo(registryPath.slice(1));
    if (fs.existsSync(fullPath)) {
      return fullPath;
    }
  }

  // Fallback to flat structure lookup
  const flatPath = resolveInRepo('.claude', 'skills', skillName);
  if (fs.existsSync(flatPath)) {
    return flatPath;
  }

  return null;
}

function detectSkillNameFromText(text: string | null): string | null {
  if (!text) {
    return null;
  }

  const registry = getSkillRegistry();
  const normalizedText = text.replace(/\\/g, '/');
  const normalizedLower = normalizedText.toLowerCase();
  const candidates: DetectionCandidate[] = [];

  for (let i = 0; i < registry.skills.length; i++) {
    const skill = registry.skills[i];

    candidates.push({
      text: skill.name,
      canonical: skill.name,
      kind: 'name',
      registryIndex: i
    });

    for (const alias of skill.aliases) {
      candidates.push({
        text: alias,
        canonical: skill.name,
        kind: 'alias',
        registryIndex: i
      });
    }

    candidates.push({
      text: `.claude/skills/${skill.name}/`,
      canonical: skill.name,
      kind: 'path',
      registryIndex: i
    });
  }

  candidates.sort((a, b) => b.text.length - a.text.length || a.registryIndex - b.registryIndex);

  for (const candidate of candidates) {
    if (candidate.kind === 'path') {
      if (normalizedLower.includes(candidate.text.toLowerCase())) {
        return candidate.canonical;
      }
      continue;
    }

    const escaped = escapeRegex(candidate.text);
    const re = new RegExp(`(?<![a-z0-9_-])${escaped}(?![a-z0-9_-])`, 'i');
    if (re.test(normalizedText)) {
      return candidate.canonical;
    }
  }

  return null;
}

/**
 * Canonical-tool normalization for the spawn lane:
 * - Current Claude Code (v2.1.63+) exposes the canonical spawn surface as `Agent`.
 * - This layer normalizes both `Agent` and `Task` invocations to internal `Task` at PreToolUse.
 * - The canonicalization is locked by .claude/hooks/tests/test-normalize-agent-canonicalization.ts.
 */
function normalizeInvocation(toolName: string, toolInput: Record<string, unknown>): NormalizedInvocation {
  const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;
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
    case 'Task': {
      invocation.taskPrompt = (toolInput.prompt || toolInput.description || '') as string;
      invocation.subagentType = (toolInput.subagent_type || '') as string;
      invocation.model = (toolInput.model || null) as string | null;

      // Extract handoff path from prompt
      invocation.handoffPath = extractHandoffPathFromText(invocation.taskPrompt);
      if (invocation.handoffPath) {
        const parsed = prepareHandoffOwnershipForExecution(invocation.handoffPath, undefined)
          || parseHandoffFile(invocation.handoffPath);
        invocation.handoff = parsed?.handoff || null;
        invocation.skillName = typeof parsed?.handoff?.skill === 'string'
          ? parsed.handoff.skill.toLowerCase()
          : null;
      } else {
        const prompt = typeof toolInput.prompt === 'string' ? toolInput.prompt : '';
        const description = typeof toolInput.description === 'string' ? toolInput.description : '';
        const corpus = [prompt, description].join(' ');
        invocation.skillNameFromText = detectSkillNameFromText(corpus);
      }

      // Resolve skill path
      if (invocation.skillName) {
        invocation.skillPath = resolveSkillPath(invocation.skillName);
      }
      break;
    }

    case 'Skill': {
      invocation.skillName = (toolInput.skill || null) as string | null;
      invocation.handoffPath = (toolInput.args || null) as string | null;
      invocation.subagentType = 'skill'; // Fixed for Skill tool

      // Parse handoff
      if (invocation.handoffPath) {
        const parsed = prepareHandoffOwnershipForExecution(invocation.handoffPath, invocation.skillName || undefined)
          || parseHandoffFile(invocation.handoffPath);
        invocation.handoff = parsed?.handoff || null;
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

/**
 * Check if subagent_type allows skill spawns
 */
function isAllowedSkillSubagentType(subagentType: string): boolean {
  const v = (subagentType || '').toLowerCase();
  return v === '' || v === 'general-purpose';
}

export {
  normalizeInvocation,
  resolveSkillPath,
  detectSkillNameFromText,
  isFrameworkSkill,
  isTamdomaSkill,  // Legacy alias
  isAllowedSkillSubagentType
};
