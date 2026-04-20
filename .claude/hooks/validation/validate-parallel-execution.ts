/**
 * PARALLEL EXECUTION VALIDATOR
 *
 * Enforces parallelization policy at Task spawn time.
 * Checks if a parallelizable skill is being spawned with multiple items
 * but without proper parallel execution protocol.
 *
 * Layer C from consultant solution: Enforce at PreToolUse Task hook.
 *
 * Behavior:
 * - BLOCK when itemCount >= parallel_mandatory_min_items (default: 10) without parallel markers
 * - WARN when itemCount > parallel_recommend_min_items (default: 3)
 * - Allow when parallel markers are present or item count is low
 *
 * Consultant review fixes (2026-01-05):
 * - Skill-specific parallel state check (not global "active somewhere")
 * - One-shot override (returns overrideUsed flag for caller to clear)
 */

import * as fs from 'fs';
import * as path from 'path';
import { specPath } from '../infrastructure/paths';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import { normalizeNewlines } from '../infrastructure/frontmatter-utils';
import { extractFrontmatter } from './validate-yaml-frontmatter';

import type { Frontmatter } from '../types';

interface UnitExecutionConfig {
  spec_path_pattern?: string;
  manifest_path_pattern?: string;
  subroutine_path?: string;
  batching?: {
    units_per_agent_per_round?: number;
  };
  allowed_prep?: string[];
}

interface SkillFrontmatter extends Frontmatter {
  name?: string;
  parallelizable?: boolean;
  parallel_mode?: 'internal';
  unit_execution?: UnitExecutionConfig | boolean;
  parallel_recommend_min_items?: number;
  parallel_mandatory_min_items?: number;
}

interface ParallelValidationResult {
  allowed: boolean;
  message?: string;
  warning?: string;
  overrideUsed?: boolean;
}

interface BatchValidationResult {
  valid: boolean;
  missing?: string[];
}

interface ValidateParallelParams {
  taskContent: string;
  fullSkillPath: string;
  skillName: string;
  workItems?: string[];
  handoffSubroutine?: string | null;
  handoffInputs?: Record<string, unknown> | null;
}

/**
 * Read skill frontmatter from SKILL.md path
 * @param fullSkillPath - Full path to SKILL.md
 * @returns Frontmatter object (may have _error), or null if file unreadable
 */
export function readSkillFrontmatter(fullSkillPath: string): Frontmatter | null {
  try {
    const content = fs.readFileSync(fullSkillPath, 'utf8');
    return extractFrontmatter(content); // Returns null, {_error}, or valid frontmatter
  } catch {
    return null;
  }
}

/**
 * Check if orchestrator state.md has parallel_execution enabled FOR THIS SKILL
 * Tightened check: requires active=true AND skill match AND valid group_id
 * @param skillName - Name of the skill being spawned
 * @returns True if parallel execution is active for this skill
 */
function stateHasParallelExecutionForSkill(skillName: string): boolean {
  try {
    const statePath = specPath('orchestrator', 'state.md');
    if (!fs.existsSync(statePath)) return false;
    const content = fs.readFileSync(statePath, 'utf8');

    // Extract the parallel_execution block only (from parallel_execution: to next top-level key or EOF)
    const blockMatch = content.match(/parallel_execution:[\s\S]*?(?=\n[a-z_]+:|$)/im);
    if (!blockMatch) return false;

    const block = blockMatch[0];

    // Check required conditions
    const active = /\bactive:\s*true\b/i.test(block);
    const hasGroupId = /\bgroup_id:\s*["']?pg-\d{4}-\d{2}-\d{2}-\d{3}["']?\b/i.test(block);

    // Skill match: look for skill: {prefix}-xxx in the block (e.g., arch-create-*, dev-build-*)
    // Escape special regex chars in skill name
    const escapedSkill = skillName.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
    const hasSkill = new RegExp(`\\bskill:\\s*["']?${escapedSkill}["']?\\b`, 'i').test(block);

    return active && hasGroupId && hasSkill;
  } catch {
    return false;
  }
}

/**
 * Check if parallel override is set in hook-state
 * Only accepts overrides from UserPromptSubmit (not spoofable from Task prompts)
 * @returns True if user has explicitly allowed sequential execution
 */
function hasParallelOverride(): boolean {
  try {
    const { getParallelOverride } = require('../infrastructure/hook-state');
    const override = getParallelOverride();
    return override && override.type === 'allow_sequential';
  } catch {
    return false;
  }
}

/**
 * Resolve subroutine from structured handoff fields.
 * Checks both top-level handoff.subroutine and handoff.inputs.subroutine.
 * @param handoffSubroutine - Subroutine from handoff.subroutine (CC2.x)
 * @param inputsSubroutine - Subroutine from handoff.inputs.subroutine (input-manifest variants)
 * @returns Subroutine path or null if not found
 */
function resolveSubroutine(
  handoffSubroutine: string | null | undefined,
  inputsSubroutine: string | null | undefined
): string | null {
  return handoffSubroutine || inputsSubroutine || null;
}

/**
 * Infer default subroutine for blueprint-mode phase when SUBROUTINE is omitted.
 * Deterministic only when active phase has exactly one subroutine and skill matches.
 */
function inferPhaseDefaultSubroutine(skillName: string): string | null {
  try {
    const statePath = specPath('orchestrator', 'state.md');
    if (!fs.existsSync(statePath)) return null;

    const content = normalizeNewlines(fs.readFileSync(statePath, 'utf8'));
    const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
    if (!fmMatch) return null;
    const fm = fmMatch[1];

    const mode = fm.match(/mode:\s*(\S+)/)?.[1];
    if (mode !== 'blueprint') return null;

    const blueprint = fm.match(/blueprint:\s*(\S+)/)?.[1];
    const phaseName = fm.match(/phase:\s*(\S+)/)?.[1];
    const phaseIndexRaw = fm.match(/current_phase_index:\s*(\d+)/)?.[1];
    const phaseIndex = phaseIndexRaw ? Number(phaseIndexRaw) : null;
    if (!blueprint || !phaseName) return null;

    const phases = parseBlueprintPhases(blueprint);
    if (!phases || phases.length === 0) return null;

    let phase = phases.find((p) => p.name === phaseName) || null;
    if (phaseIndex !== null && Number.isInteger(phaseIndex) && phaseIndex >= 0 && phaseIndex < phases.length) {
      const byIndex = phases[phaseIndex];
      if (byIndex.name === phaseName) phase = byIndex;
    }
    if (!phase) return null;

    if ((phase.skill || '').toLowerCase() !== (skillName || '').toLowerCase()) return null;
    if (!phase.subroutines || phase.subroutines.length !== 1) return null;
    return phase.subroutines[0];
  } catch {
    return null;
  }
}

/**
 * Check if subroutine is a batch subroutine (bounded parallelization)
 * Batch subroutines skip parallel enforcement because they ARE the parallelization mechanism
 * @param subroutine - Subroutine path (e.g., "batch/batch-writer")
 * @returns True if this is a batch subroutine
 */
export function isBatchSubroutine(subroutine: string | null): boolean {
  if (!subroutine) return false;
  return subroutine.startsWith('batch/');
}

/**
 * Check if skill uses batch-based prep parallelization
 * Only applies when unit_execution.subroutine_path points to batch subroutines
 * (e.g., "subroutines/batch/"). Skills using unit-based parallelization
 * (e.g., "subroutines/units/") have legitimate external prep subroutines.
 * @param fm - Skill frontmatter
 * @returns True if skill uses batch-based prep and internal prep should be blocked
 */
export function skillHasBatchPrep(fm: SkillFrontmatter): boolean {
  if (!fm.unit_execution || typeof fm.unit_execution !== 'object') return false;
  if (!fm.unit_execution.batching) return false;
  // Only enforce prep-blocking when subroutine_path indicates batch-based execution
  const subroutinePath = fm.unit_execution.subroutine_path || '';
  return subroutinePath.includes('batch');
}

/**
 * Check if a prep subroutine is allowed for direct spawning when batch prep is active.
 * Uses explicit `unit_execution.allowed_prep` list from skill frontmatter (contract-driven).
 * Falls back to naming heuristic (contains "batch-assignment") for backward compatibility.
 * @param subroutine - Subroutine path
 * @param fm - Skill frontmatter
 * @returns True if this prep subroutine is allowed as a direct spawn
 */
export function isAllowedPrepSubroutine(subroutine: string, fm: SkillFrontmatter): boolean {
  if (!subroutine.startsWith('prep/')) return false;

  // Contract-driven: check explicit allowed_prep list in unit_execution
  if (fm.unit_execution && typeof fm.unit_execution === 'object' && Array.isArray(fm.unit_execution.allowed_prep)) {
    return fm.unit_execution.allowed_prep.includes(subroutine);
  }

  // No allowed_prep list defined — block all prep subroutines
  return false;
}

/**
 * Validate batch subroutine has required inputs
 * @param taskContent - Task prompt content
 * @param handoffInputs - Inputs from handoff.inputs (CC2.x)
 * @returns Validation result { valid: boolean, missing?: string[] }
 */
export function validateBatchInputs(
  _taskContent: string,
  handoffInputs: Record<string, unknown> | null | undefined
): BatchValidationResult {
  const requiredBatchInputs = ['batch_id', 'manifest_path', 'batch_assignments_path'];
  const missing: string[] = [];

  for (const key of requiredBatchInputs) {
    const inHandoff = handoffInputs && handoffInputs[key] !== undefined;
    if (!inHandoff) {
      missing.push(key);
    }
  }

  return { valid: missing.length === 0, missing };
}

/**
 * Check if unit_spec_path exists in handoff.inputs
 * @param handoffInputs - Inputs from handoff.inputs (CC2.x)
 * @returns True if unit_spec_path is present
 */
function hasUnitSpecPath(
  _taskContent: string,
  handoffInputs: Record<string, unknown> | null | undefined
): boolean {
  return Boolean(handoffInputs?.unit_spec_path);
}

/**
 * Main validation function for parallel execution policy
 * @param params - Validation parameters
 * @returns Validation result
 */
export function validateParallelExecution({
  taskContent,
  fullSkillPath,
  skillName,
  workItems,
  handoffSubroutine,
  handoffInputs
}: ValidateParallelParams): ParallelValidationResult {
  const fm = readSkillFrontmatter(fullSkillPath) as SkillFrontmatter | null;

  // Fail-closed: if frontmatter can't be read, block the spawn
  if (fm === null) {
    // Check if file exists to give better error message
    if (fs.existsSync(fullSkillPath)) {
      return {
        allowed: false,
        message: `[tamdoma][BLOCK][frontmatter-error] Could not read frontmatter from ${path.basename(fullSkillPath)}. Check for YAML syntax errors or encoding issues.`
      };
    } else {
      return {
        allowed: false,
        message: `[tamdoma][BLOCK][skill-not-found] SKILL.md not found at ${fullSkillPath}`
      };
    }
  }

  // Fail-closed: if frontmatter has parse errors, block
  if (fm._error) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][frontmatter-parse-error] YAML parse error in ${path.basename(fullSkillPath)}: ${fm._error}`
    };
  }

  // Non-parallelizable skills are not subject to parallel rules
  if (fm.parallelizable !== true) {
    // But if skill has unit_execution, enforce spawn shape
    if (fm.unit_execution) {
      const subroutine = resolveSubroutine(
        handoffSubroutine ?? null,
        (handoffInputs?.subroutine as string) ?? null
      ) || inferPhaseDefaultSubroutine(skillName || String(fm.name || ''));
      if (!subroutine) {
        return {
          allowed: false,
          message: `[tamdoma][BLOCK][unit-execution-required] ${fm.name} defines unit_execution and cannot be spawned as monolith. Use SUBROUTINE: prep/[name], batch/[name], or units/[name] per invoke-contract.md#unit-execution-skill-spawning`
        };
      }
      const [partition] = subroutine.split('/');

      // Batch subroutines have their own validation (skip parallel enforcement)
      if (isBatchSubroutine(subroutine)) {
        const batchValidation = validateBatchInputs(taskContent, handoffInputs);
        if (!batchValidation.valid) {
          return {
            allowed: false,
            message: `[tamdoma][BLOCK][batch-inputs-missing] Batch subroutine '${subroutine}' requires: ${batchValidation.missing!.join(', ')}`
          };
        }
        return { allowed: true };
      }

      if (partition === 'units' && !hasUnitSpecPath(taskContent, handoffInputs)) {
        return {
          allowed: false,
          message: `[tamdoma][BLOCK][unit-spec-missing] Unit subroutine '${subroutine}' requires unit_spec_path in resolved inputs.`
        };
      }

      // Block internal prep subroutines when batching is configured
      // Only batch-assignment producers are allowed as direct prep spawns
      if (partition === 'prep' && skillHasBatchPrep(fm) && !isAllowedPrepSubroutine(subroutine, fm)) {
        return {
          allowed: false,
          message: `[tamdoma][BLOCK][prep-requires-batch] ${fm.name} has unit_execution.batching configured. Prep subroutine '${subroutine}' is not in allowed_prep list — use batch/* subroutine instead, or an allowed prep subroutine to produce assignments.`
        };
      }
    }
    return { allowed: true };
  }

  // Block mixed mode: parallel_mode: internal + unit_execution is ambiguous
  // Only one control plane is allowed per skill — either internal or unit_execution
  if (fm.parallel_mode === 'internal' && fm.unit_execution && typeof fm.unit_execution === 'object') {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][mixed-parallel-mode] ${fm.name} declares both parallel_mode: internal and unit_execution — only one control plane is allowed. Remove one to proceed. See parallel.md#adding-batch-support-to-an-existing-skill`
    };
  }

  // Structural check: parallelizable: true requires batching infrastructure or internal mode
  if (fm.parallel_mode === 'internal') {
    // Internal mode: skill manages its own parallelism, skip all batch enforcement
    return { allowed: true };
  }

  const hasUnitExecObj = fm.unit_execution && typeof fm.unit_execution === 'object';
  const hasBatching = hasUnitExecObj && (fm.unit_execution as UnitExecutionConfig).batching;
  if (!hasBatching) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][missing-batch-infrastructure] ${fm.name} declares parallelizable: true but has no unit_execution.batching or parallel_mode: internal. See invoke-contract.md#parallelizable-skills-required-infrastructure`
    };
  }

  // Check for user override from UserPromptSubmit (one-shot)
  if (hasParallelOverride()) {
    return { allowed: true, overrideUsed: true };
  }

  // Enforce unit_execution spawn shape for parallelizable skills too
  if (fm.unit_execution) {
    const subroutine = resolveSubroutine(
      handoffSubroutine ?? null,
      (handoffInputs?.subroutine as string) ?? null
    ) || inferPhaseDefaultSubroutine(skillName || String(fm.name || ''));
    if (!subroutine) {
      return {
        allowed: false,
        message: `[tamdoma][BLOCK][unit-execution-required] ${fm.name} defines unit_execution and cannot be spawned as monolith. Use SUBROUTINE: prep/[name], batch/[name], or units/[name] per invoke-contract.md#unit-execution-skill-spawning`
      };
    }
    const [partition] = subroutine.split('/');

    // Batch subroutines handle their own parallelization (skip parallel enforcement)
    if (isBatchSubroutine(subroutine)) {
      const batchValidation = validateBatchInputs(taskContent, handoffInputs);
      if (!batchValidation.valid) {
        return {
          allowed: false,
          message: `[tamdoma][BLOCK][batch-inputs-missing] Batch subroutine '${subroutine}' requires: ${batchValidation.missing!.join(', ')}`
        };
      }
      // Batch IS the parallelization mechanism - skip item count checks
      return { allowed: true };
    }

    if (partition === 'units' && !hasUnitSpecPath(taskContent, handoffInputs)) {
      return {
        allowed: false,
        message: `[tamdoma][BLOCK][unit-spec-missing] Unit subroutine '${subroutine}' requires unit_spec_path in resolved inputs.`
      };
    }

    // Block internal prep subroutines when batching is configured
    // Only batch-assignment producers are allowed as direct prep spawns
    if (partition === 'prep' && skillHasBatchPrep(fm) && !isAllowedPrepSubroutine(subroutine, fm)) {
      return {
        allowed: false,
        message: `[tamdoma][BLOCK][prep-requires-batch] ${fm.name} has unit_execution.batching configured. Prep subroutine '${subroutine}' is not in allowed_prep list — use batch/* subroutine instead, or an allowed prep subroutine to produce assignments.`
      };
    }
  }

  // Defaults aligned to orchestrator docs
  const recommendMin = Number(fm.parallel_recommend_min_items ?? 3);
  const mandatoryMin = Number(fm.parallel_mandatory_min_items ?? 10);

  const normalizedWorkItems = Array.isArray(workItems) ? workItems.filter(Boolean) : null;
  let itemCount: number | null = normalizedWorkItems ? normalizedWorkItems.length : null;

  if (itemCount == null) {
    return {
      allowed: true,
      warning: `[tamdoma][NOTICE][parallel-unknown] ${fm.name} is parallelizable but spawn had no handoff.work.items; add handoff.work.items for enforcement.`
    };
  }

  if (itemCount <= recommendMin) {
    return { allowed: true };
  }

  const promptClaimsParallel = /\bPARALLEL EXECUTION\b/i.test(taskContent);
  // Use skill-specific state check (not global "active somewhere")
  const parallelState = stateHasParallelExecutionForSkill(skillName || fm.name || '');

  // Hard block only for the big, obvious cases
  if (itemCount >= mandatoryMin && !promptClaimsParallel && !parallelState) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][parallel-required] ${fm.name} has ${itemCount} items. Consult .claude/workflow/orchestrator/parallel.md and enable parallel_execution in state.md (or include a PARALLEL EXECUTION block).`
    };
  }

  // Otherwise warn
  return {
    allowed: true,
    warning: `[tamdoma][NOTICE][parallel-recommended] ${fm.name} has ${itemCount} items. Consider parallel execution (see .claude/workflow/orchestrator/parallel.md).`
  };
}
