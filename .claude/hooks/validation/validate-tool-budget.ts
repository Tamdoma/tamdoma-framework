/**
 * TOOL BUDGET VALIDATION HOOK
 *
 * Validates skill MCP tool declarations against registry budgets.
 * Provides warnings (not blocks) since tools load regardless.
 *
 * Per-Skill Budget Model:
 * - MCP tools are loaded per-skill, not globally
 * - Budget is calculated based on skill's declared tools
 * - No arbitrary cap - budget is calculated dynamically
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInRepo } from '../infrastructure/paths';

// Constants
export const BASE_OUTPUT_BUDGET = 30000; // Max output tokens
export const MIN_OUTPUT_BUDGET = 20000;  // Minimum usable output
export const DEFAULT_TOOL_TOKENS = 500;  // Default for unknown tools

interface ToolRegistryEntry {
  estimated_tokens?: number;
  enabled?: boolean;
  [key: string]: unknown;
}

interface ToolRegistry {
  version: string;
  tools: Record<string, ToolRegistryEntry>;
}

interface SkillBudget {
  toolTokens: number;
  availableOutput: number;
  belowMinimum: boolean;
  toolCount: number;
}

interface ToolBudgetResult {
  valid: boolean;
  warnings: string[];
  budget?: SkillBudget | null;
}

/**
 * Load MCP tool registry from mcp-tools.json
 */
export function loadToolRegistry(): ToolRegistry {
  const configPath = resolveInRepo('.claude', 'mcp-tools.json');
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8')) as ToolRegistry;
  } catch (err) {
    // Return empty registry if file doesn't exist or is invalid
    return { version: '1.0', tools: {} };
  }
}

/**
 * Parse mcp_tools from skill frontmatter
 * Simple YAML parsing for the mcp_tools array
 */
export function parseSkillMcpTools(content: string): string[] {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return [];

  const lines = match[1].split('\n');
  const tools: string[] = [];
  let inToolsArray = false;

  for (const line of lines) {
    if (line.startsWith('mcp_tools:')) {
      inToolsArray = true;
      // Check for inline array: mcp_tools: []
      const inlineMatch = line.match(/mcp_tools:\s*\[(.*)\]/);
      if (inlineMatch) {
        const inlineTools = inlineMatch[1].split(',')
          .map(t => t.trim().replace(/['"]/g, ''))
          .filter(t => t.length > 0);
        return inlineTools;
      }
      continue;
    }
    if (inToolsArray) {
      if (line.startsWith('  - ')) {
        tools.push(line.replace('  - ', '').trim().replace(/['"]/g, ''));
      } else if (!line.startsWith(' ') && line.trim() !== '') {
        break;
      }
    }
  }

  return tools;
}

/**
 * Calculate budget for a skill based on its declared MCP tools
 */
export function calculateSkillBudget(skillTools: string[], registry: ToolRegistry): SkillBudget {
  const toolTokens = skillTools.reduce((sum: number, toolName: string): number => {
    const tool = registry.tools[toolName];
    return sum + (tool?.estimated_tokens || DEFAULT_TOOL_TOKENS);
  }, 0);

  const availableOutput = Math.max(MIN_OUTPUT_BUDGET, BASE_OUTPUT_BUDGET - toolTokens);
  const belowMinimum = (BASE_OUTPUT_BUDGET - toolTokens) < MIN_OUTPUT_BUDGET;

  return {
    toolTokens,
    availableOutput,
    belowMinimum,
    toolCount: skillTools.length
  };
}

/**
 * Validate tool budget for a skill file
 * Returns warnings, not errors (tools load anyway)
 */
export function validateToolBudget(filePath: string, content: string): ToolBudgetResult {
  // Only validate SKILL.md files
  const normalized = filePath.replace(/\\/g, '/');
  if (!normalized.endsWith('/SKILL.md')) {
    return { valid: true, warnings: [] };
  }

  const skillTools = parseSkillMcpTools(content);

  // No tools declared = no validation needed
  if (skillTools.length === 0) {
    return { valid: true, warnings: [], budget: null };
  }

  const registry = loadToolRegistry();
  const warnings: string[] = [];

  // Check for unknown tools
  for (const toolName of skillTools) {
    if (!registry.tools[toolName]) {
      warnings.push(`Unknown MCP tool: ${toolName} (using default ${DEFAULT_TOOL_TOKENS} token estimate)`);
    } else if (!registry.tools[toolName].enabled) {
      warnings.push(`MCP tool not enabled: ${toolName}`);
    }
  }

  // Calculate budget
  const budget = calculateSkillBudget(skillTools, registry);

  // Warn if below minimum output budget
  if (budget.belowMinimum) {
    warnings.push(
      `WARNING: Skill tools consume ${budget.toolTokens.toLocaleString()} tokens.\n` +
      `Available output: ${budget.availableOutput.toLocaleString()} (below ${MIN_OUTPUT_BUDGET.toLocaleString()} minimum).\n` +
      `Consider reducing MCP tool count.`
    );
  }

  return {
    valid: true, // Always valid - these are warnings, not blocks
    warnings,
    budget
  };
}

/**
 * Get budget for a skill file path
 * Used by orchestrator when spawning agents
 */
export function getSkillBudget(skillPath: string): SkillBudget {
  try {
    const content = fs.readFileSync(skillPath, 'utf8');
    const skillTools = parseSkillMcpTools(content);
    const registry = loadToolRegistry();
    return calculateSkillBudget(skillTools, registry);
  } catch (err) {
    // Return default budget if skill can't be read
    return {
      toolTokens: 0,
      availableOutput: BASE_OUTPUT_BUDGET,
      belowMinimum: false,
      toolCount: 0
    };
  }
}
