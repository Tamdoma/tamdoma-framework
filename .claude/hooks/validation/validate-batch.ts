/**
 * BATCH VALIDATION HOOK
 *
 * Validates batched deliverables:
 * 1. Batch files must not exceed 30K tokens (~120K chars) - output limit
 * 2. Batch files must have BATCH_BOUNDARY marker
 * 3. Manifests must have required fields
 *
 * Token Budget Model:
 * - Overall context budget: ~80K tokens (40-50% of 160K)
 * - System prompt + CLAUDE.md: ~8K
 * - Agent + Skill definitions: ~6K + MCP tool overhead
 * - Input from orchestrator: ~10K
 * - Thinking/reasoning: ~20K
 * - Output/deliverable: ~30K max (leaves buffer)
 *
 * Claude Code has a ~32K output token limit per response.
 * We target 30K for deliverables to leave room for response framing.
 *
 * MCP Tool Context: Tools are loaded per-skill. Budget is calculated
 * dynamically based on skill's declared tools.
 *
 * Reliability gain: Prevents context overflow in sub-agents
 */

import { CONTENT_PATHS, matchesContentPath, repoRelativePath } from '../infrastructure/paths';

// Token limits
// Output limit: what agent can WRITE per response (~32K API limit, we target 30K)
// Context limit: what agent can HOLD in memory (~80K target for optimal performance)
export const MAX_BATCH_TOKENS: number = 30000;         // Hard block for batch output
const MAX_BATCH_CHARS: number = MAX_BATCH_TOKENS * 4;
export const WARNING_THRESHOLD_TOKENS: number = 25000; // Warning threshold
const WARNING_THRESHOLD_CHARS: number = WARNING_THRESHOLD_TOKENS * 4;

// Overall context budget (for documentation, not enforced here)
export const CONTEXT_BUDGET_TOKENS: number = 80000;    // Target context size for sub-agents

interface BaseOverhead {
  systemPrompt: number;
  agentSkill: number;
  input: number;
  thinking: number;
  buffer: number;
}

interface ContextBudget {
  base: number;
  overhead: BaseOverhead;
  toolOverhead: number;
  totalOverhead: number;
  availableOutput: number;
  outputLimit: number;
  effectiveLimit: number;
}

/**
 * Calculate dynamic context budget based on skill's MCP tools
 * Used by orchestrator when spawning agents
 */
export function calculateContextBudget(skillToolTokens: number = 0): ContextBudget {
  const baseOverhead: BaseOverhead = {
    systemPrompt: 8000,
    agentSkill: 6000,
    input: 10000,
    thinking: 20000,
    buffer: 6000
  };

  const totalOverhead: number = Object.values(baseOverhead).reduce((a, b) => a + b, 0) + skillToolTokens;
  const availableOutput: number = Math.max(20000, CONTEXT_BUDGET_TOKENS - totalOverhead);

  return {
    base: CONTEXT_BUDGET_TOKENS,
    overhead: baseOverhead,
    toolOverhead: skillToolTokens,
    totalOverhead,
    availableOutput,
    outputLimit: MAX_BATCH_TOKENS,
    effectiveLimit: Math.min(availableOutput, MAX_BATCH_TOKENS)
  };
}

// Required manifest fields
const REQUIRED_MANIFEST_FIELDS: string[] = [
  'deliverable_name',
  'agent',
  'total_batches',
  'completed_batches',
  'status'
];

// Valid status values
const VALID_STATUS_VALUES: string[] = ['in_progress', 'complete', 'failed'];

const BATCH_FILE_PATTERN = /\/batch-\d{3}\.md$/;
const MANIFEST_STATUS_PATTERN = /^status:\s*(\S+)/m;
const MANIFEST_AGENT_PATTERN = /^agent:\s*(\S+)/m;
const AGENT_PREFIX_PATTERN = /^(admin|arch|cast|design|dev|meta|test|write)-[a-z0-9-]+$/;
const SPEC_PATH_PATTERN = /^(?:[^/]+\/)?\.spec\//i;

const REQUIRED_FIELD_PATTERNS: ReadonlyArray<{ field: string; pattern: RegExp }> =
  REQUIRED_MANIFEST_FIELDS.map((field) => ({ field, pattern: new RegExp(`^${field}:`, 'm') }));

interface BatchValidationResult {
  allowed: boolean;
  message?: string;
}

interface SingleFileSizeResult {
  shouldWarn: boolean;
  warning?: string;
}

/**
 * Estimate tokens from content length
 * Conservative: 4 characters per token
 */
export function estimateTokens(content: string): number {
  return Math.ceil(content.length / 4);
}

/**
 * Check if path is a batch file (batch-NNN.md)
 */
export function isBatchFile(filePath: string): boolean {
  return BATCH_FILE_PATTERN.test(filePath.replace(/\\/g, '/'));
}

/**
 * Check if path is a batch manifest (_batch.yaml)
 */
export function isBatchManifest(filePath: string): boolean {
  return filePath.replace(/\\/g, '/').endsWith('/_batch.yaml');
}

/**
 * Page content deliverables are ALWAYS atomic (one file per page).
 * Batching is forbidden under:
 * - .spec/workspaces/[workspace]/deliverables/writing/pages/**
 * - .spec/writing/deliverables/pages/** (no-workspace fallback)
 */
export function isWritingPagesDeliverable(filePath: string): boolean {
  const normalized = repoRelativePath(filePath).toLowerCase();
  return matchesContentPath(normalized, CONTENT_PATHS.WRITING_PAGES);
}

/**
 * Validate batch file content
 */
export function validateBatchFile(filePath: string, content: string): BatchValidationResult {
  const estimatedTokens = estimateTokens(content);

  // Hard block: exceeds maximum
  if (content.length > MAX_BATCH_CHARS) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][batch] BLOCKED: Batch exceeds size limit.\n` +
               `Estimated tokens: ${estimatedTokens.toLocaleString()}\n` +
               `Maximum allowed: ${MAX_BATCH_TOKENS.toLocaleString()}\n` +
               `Characters: ${content.length.toLocaleString()} / ${MAX_BATCH_CHARS.toLocaleString()}\n\n` +
               `Split into smaller batches at logical boundaries (H2 headings).`
    };
  }

  // Check for BATCH_BOUNDARY marker
  if (!content.includes('BATCH_BOUNDARY')) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][batch] BLOCKED: Batch file missing BATCH_BOUNDARY marker.\n` +
               `Add at end of batch content:\n` +
               `<!-- BATCH_BOUNDARY -->\n` +
               `<!-- Next batch starts with: [section name] -->`
    };
  }

  // Warning: approaching limit (non-blocking)
  if (content.length > WARNING_THRESHOLD_CHARS) {
    console.warn(
      `WARNING: Batch approaching size limit.\n` +
      `Estimated tokens: ${estimatedTokens.toLocaleString()}\n` +
      `Warning threshold: ${WARNING_THRESHOLD_TOKENS.toLocaleString()}\n` +
      `Maximum: ${MAX_BATCH_TOKENS.toLocaleString()}`
    );
  }

  return {
    allowed: true,
    message: `Batch file validated - ${estimatedTokens.toLocaleString()} tokens estimated`
  };
}

/**
 * Validate batch manifest content
 */
export function validateBatchManifest(filePath: string, content: string): BatchValidationResult {
  const missingFields: string[] = [];

  for (const { field, pattern } of REQUIRED_FIELD_PATTERNS) {
    if (!pattern.test(content)) {
      missingFields.push(field);
    }
  }

  if (missingFields.length > 0) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][batch] BLOCKED: Batch manifest missing required field(s):\n` +
               `- ${missingFields.join('\n- ')}\n\n` +
               `Required fields: ${REQUIRED_MANIFEST_FIELDS.join(', ')}`
    };
  }

  const statusMatch = content.match(MANIFEST_STATUS_PATTERN);
  if (statusMatch) {
    const status = statusMatch[1].replace(/['"]/g, '');
    if (!VALID_STATUS_VALUES.includes(status)) {
      return {
        allowed: false,
        message: `[tamdoma][BLOCK][batch] BLOCKED: Invalid status value: "${status}"\n` +
                 `Valid values: ${VALID_STATUS_VALUES.join(', ')}`
      };
    }
  }

  const agentMatch = content.match(MANIFEST_AGENT_PATTERN);
  if (agentMatch) {
    const agent = agentMatch[1].replace(/['"]/g, '');
    if (!AGENT_PREFIX_PATTERN.test(agent)) {
      return {
        allowed: false,
        message: `[tamdoma][BLOCK][batch] BLOCKED: Invalid agent name: "${agent}"\n` +
                 `Agent names must use category prefix format (e.g., arch-*, dev-*, test-*)`
      };
    }
  }

  return {
    allowed: true,
    message: 'Batch manifest validated - all required fields present'
  };
}

/**
 * Validate single file size (for non-batched deliverables)
 * Returns warning object if file is large but not blocked
 */
export function checkSingleFileSize(filePath: string, content: string): SingleFileSizeResult {
  const normalized = repoRelativePath(filePath);
  if (!SPEC_PATH_PATTERN.test(normalized) || !normalized.includes('/deliverables/')) {
    return { shouldWarn: false };
  }

  // Skip batch files (they have their own validation)
  if (isBatchFile(filePath) || isBatchManifest(filePath)) {
    return { shouldWarn: false };
  }

  const estimatedTokens = estimateTokens(content);

  if (content.length > WARNING_THRESHOLD_CHARS) {
    // Page deliverables get a different warning - no batching allowed
    if (isWritingPagesDeliverable(filePath)) {
      return {
        shouldWarn: true,
        warning:
          `WARNING: Large page deliverable (~${estimatedTokens.toLocaleString()} tokens).\n` +
          `Do NOT use batched delivery for page content.\n` +
          `Instead: shorten, split into additional atomic pages/appendices, or refactor sections.\n` +
          `Track completeness via manifest.yaml under /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/`
      };
    }
    return {
      shouldWarn: true,
      warning: `WARNING: Large deliverable (~${estimatedTokens.toLocaleString()} tokens).\n` +
               `Consider using batched delivery for files > ${WARNING_THRESHOLD_TOKENS.toLocaleString()} tokens.\n` +
               `See: /.claude/workflow/orchestrator/batching.md`
    };
  }

  return { shouldWarn: false };
}

/**
 * Main validation function
 */
export function validateBatch(filePath: string, content: string): BatchValidationResult {
  // Hard block: batching is not allowed for per-page writing deliverables
  if ((isBatchFile(filePath) || isBatchManifest(filePath)) && isWritingPagesDeliverable(filePath)) {
    return {
      allowed: false,
      message:
        `[tamdoma][BLOCK][batch] BLOCKED: Batched delivery is not allowed for page content deliverables.\n` +
        `Path: ${filePath}\n\n` +
        `Required behavior:\n` +
        `- One file per page at: /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[page_type]-pages/[slug].md\n` +
        `- Track all pages in: /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/manifest.yaml\n`
    };
  }

  if (isBatchFile(filePath)) {
    return validateBatchFile(filePath, content);
  }

  if (isBatchManifest(filePath)) {
    return validateBatchManifest(filePath, content);
  }

  // Non-batch files: size warnings are handled separately
  return { allowed: true };
}
