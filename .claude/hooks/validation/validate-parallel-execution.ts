/**
 * PARALLEL EXECUTION VALIDATOR
 *
 * Enforces parallelization policy at Agent spawn time.
 * Checks if a parallelizable skill is being spawned with multiple items
 * but without proper parallel execution protocol.
 *
 * Layer C from consultant solution: Enforce at PreToolUse Agent hook.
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
import { isFrontmatterError, normalizeNewlines } from '../infrastructure/frontmatter-utils';
import { specPath } from '../infrastructure/paths';
import {
  formatInvalidSelection,
  parseEffectivePhases,
  parseWorkspaceStateSnapshot,
  type EffectivePhasesResult
} from '../infrastructure/phase-actor';
import { extractFrontmatter } from './validate-yaml-frontmatter';
import { resolveRouteEntries } from '../infrastructure/subroutine-registry';

import type { DiagnosticEntry, Frontmatter, HandoffOptions, ParallelOverride } from '../types';

export const PARALLEL_EXECUTION_MANDATE_CODE = 'PARALLEL_EXECUTION_MANDATE_VIOLATION';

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
  code?: string;
  notices?: DiagnosticEntry[];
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
  handoffSubroutines?: string[] | null;
  handoffInputs?: Record<string, unknown> | null;
  handoffOptions?: HandoffOptions | null;
  blueprint?: string | null;
  phase?: string | null;
}

interface ParallelSkillContext {
  fm: SkillFrontmatter;
  params: ValidateParallelParams;
  selectedSubroutines: string[];
  readStateOnce: () => string | null;
  parallelOverride: ParallelOverride | null;
}

type UnitExecutionGateResult =
  | { kind: 'continue' }
  | { kind: 'result'; value: ParallelValidationResult };

type FrontmatterReadResult =
  | { kind: 'not-found' }
  | { kind: 'unreadable'; error: string }
  | { kind: 'no-frontmatter' }
  | { kind: 'parse-error'; frontmatter: Frontmatter & { _error: string } }
  | { kind: 'ok'; frontmatter: Frontmatter };

function readSkillFrontmatterResult(fullSkillPath: string): FrontmatterReadResult {
  let content: string;
  try {
    content = fs.readFileSync(fullSkillPath, 'utf8');
  } catch (error) {
    if (!fs.existsSync(fullSkillPath)) {
      return { kind: 'not-found' };
    }
    return { kind: 'unreadable', error: error instanceof Error ? error.message : String(error) };
  }

  const frontmatter = extractFrontmatter(content);
  if (frontmatter === null) {
    return { kind: 'no-frontmatter' };
  }
  if (isFrontmatterError(frontmatter)) {
    return { kind: 'parse-error', frontmatter };
  }
  return { kind: 'ok', frontmatter };
}

/**
 * Read skill frontmatter from SKILL.md path
 * @param fullSkillPath - Full path to SKILL.md
 * @returns Frontmatter object (may have _error), or null if file unreadable
 */
export function readSkillFrontmatter(fullSkillPath: string): Frontmatter | null {
  const result = readSkillFrontmatterResult(fullSkillPath);
  return result.kind === 'ok' || result.kind === 'parse-error'
    ? result.frontmatter
    : null;
}

function frontmatterFailureResult(
  result: Exclude<FrontmatterReadResult, { kind: 'ok' }>,
  fullSkillPath: string
): ParallelValidationResult {
  switch (result.kind) {
    case 'not-found':
      return {
        allowed: false,
        code: 'skill-not-found',
        message: `SKILL.md not found at ${fullSkillPath}`
      };
    case 'unreadable':
      return {
        allowed: false,
        code: 'skill-path-unreadable',
        message: `Could not read ${path.basename(fullSkillPath)}: ${result.error}`
      };
    case 'no-frontmatter':
      return {
        allowed: false,
        code: 'skill-frontmatter-missing',
        message: `Frontmatter missing from ${path.basename(fullSkillPath)}`
      };
    case 'parse-error':
      return {
        allowed: false,
        code: 'frontmatter-parse-error',
        message: `YAML parse error in ${path.basename(fullSkillPath)}: ${result.frontmatter._error}`
      };
  }
}

/**
 * Check if orchestrator state.md has parallel_execution enabled FOR THIS SKILL
 * Tightened check: requires active=true AND skill match AND valid group_id
 * @param skillName - Name of the skill being spawned
 * @returns True if parallel execution is active for this skill
 */
/** Reads .spec/orchestrator/state.md, or null when absent. Read errors propagate to callers' catch blocks. */
function readOrchestratorStateContent(): string | null {
  const statePath = specPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) return null;
  return fs.readFileSync(statePath, 'utf8');
}

function stateHasParallelExecutionForSkill(
  skillName: string,
  readState: () => string | null = readOrchestratorStateContent
): boolean {
  try {
    const content = readState();
    if (content === null) return false;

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
 * Only accepts overrides from UserPromptSubmit (not spoofable from Agent prompts)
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

function resolveSubroutines(handoffSubroutines: string[] | null | undefined): string[] {
  if (Array.isArray(handoffSubroutines)) {
    return handoffSubroutines.filter((entry) => entry.trim() !== '');
  }
  return [];
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function hasValidParallelOverride(handoffOptions: HandoffOptions | null | undefined): ParallelOverride | null {
  const override = handoffOptions?.parallel_override;
  if (!override) return null;

  return nonEmptyString(override.reason)
    && nonEmptyString(override.authorized_by)
    && nonEmptyString(override.applies_to_round)
    ? override
    : null;
}

function parallelOverrideNotice(
  skillName: string,
  blueprint: string | null | undefined,
  phase: string | null | undefined,
  override: ParallelOverride
): DiagnosticEntry {
  return {
    code: 'parallel-mandate-override',
    message: `[tamdoma][NOTICE][parallel-mandate-override] ${skillName} used options.parallel_override to bypass ${PARALLEL_EXECUTION_MANDATE_CODE}.`,
    meta: {
      skill: skillName,
      blueprint: blueprint || null,
      phase: phase || null,
      applies_to_round: override.applies_to_round,
      reason: override.reason,
      authorized_by: override.authorized_by
    }
  };
}

function mandateViolation(
  fm: SkillFrontmatter,
  entries: string[],
  reason: string
): ParallelValidationResult {
  const unitExecution: UnitExecutionConfig = typeof fm.unit_execution === 'object' ? fm.unit_execution : {};
  const configuredEntries = entries.length > 0 ? entries.join(', ') : '(none)';
  return {
    allowed: false,
    code: PARALLEL_EXECUTION_MANDATE_CODE,
    message: `[tamdoma][BLOCK][unit-execution-required] ${fm.name} violates ${PARALLEL_EXECUTION_MANDATE_CODE}: ${reason}. Offending subroutines: ${configuredEntries}. Manifest fields: parallelizable=${String(fm.parallelizable)}, unit_execution.batching.units_per_agent_per_round=${String(unitExecution.batching?.units_per_agent_per_round)}, unit_execution.allowed_prep=${JSON.stringify(unitExecution.allowed_prep ?? [])}, unit_execution.subroutine_path=${String(unitExecution.subroutine_path ?? '')}.`
  };
}

function internalParallelModeViolation(
  fm: SkillFrontmatter,
  entries: string[]
): ParallelValidationResult {
  const configuredEntries = entries.length > 0 ? entries.join(', ') : '(none)';
  return {
    allowed: false,
    code: PARALLEL_EXECUTION_MANDATE_CODE,
    message: `[tamdoma][BLOCK][internal-parallel-required] ${fm.name} violates ${PARALLEL_EXECUTION_MANDATE_CODE}: parallel_mode: internal skills must enter their internal parallel lane instead of phases/whole-skill-default. Offending subroutines: ${configuredEntries}. Manifest fields: parallelizable=${String(fm.parallelizable)}, parallel_mode=${String(fm.parallel_mode)}.`
  };
}

/**
 * Resolve route entries for the active blueprint phase when the handoff carries
 * no explicit selection. Deterministic only when the active phase's skill matches.
 */
type InferredSubroutinesResult =
  | { status: 'resolved'; entries: string[] }
  | Extract<EffectivePhasesResult, { status: 'invalid-selection' }>;

function inferPhaseDefaultSubroutines(
  skillName: string,
  readState: () => string | null = readOrchestratorStateContent
): InferredSubroutinesResult {
  const rawContent = readState();
  if (rawContent === null) return { status: 'resolved', entries: [] };

  const snapshot = parseWorkspaceStateSnapshot(normalizeNewlines(rawContent), specPath('orchestrator', 'state.md'));
  if (!snapshot) return { status: 'resolved', entries: [] };
  const phaseResolution = parseEffectivePhases(snapshot);
  if (phaseResolution.status === 'invalid-selection') return phaseResolution;
  if (phaseResolution.status === 'unavailable' || snapshot.phase === null) {
    return { status: 'resolved', entries: [] };
  }

  const byIndex = snapshot.currentPhaseIndex === null
    ? null
    : phaseResolution.phases[snapshot.currentPhaseIndex] ?? null;
  const phase = byIndex?.name === snapshot.phase
    ? byIndex
    : phaseResolution.phases.find((candidate) => candidate.name === snapshot.phase) ?? null;
  return {
    status: 'resolved',
    entries: phase && phase.skill.toLowerCase() === skillName.toLowerCase()
      ? resolveRouteEntries(phase.skill, phase).entries
      : []
  };
}

function resolveParallelEntries(
  selectedEntries: string[],
  skillName: string,
  readState: () => string | null
): string[] | ParallelValidationResult {
  const inferred = selectedEntries.length > 0
    ? { status: 'resolved' as const, entries: selectedEntries }
    : inferPhaseDefaultSubroutines(skillName, readState);
  return inferred.status === 'invalid-selection'
    ? { allowed: false, message: `[tamdoma][BLOCK][extension-selection-invalid] ${formatInvalidSelection(inferred)}` }
    : inferred.entries;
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
 * Check if a prep subroutine is explicitly allowed for a unit_execution.batching skill.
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

  // No allowed_prep list defined â€” block all prep subroutines
  return false;
}

/**
 * Validate batch subroutine has required inputs
 * @param taskContent - Agent prompt content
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

function dispatchCarriesUnitEvidence(
  handoffInputs: Record<string, unknown> | null | undefined,
  workItems: string[] | undefined,
  entries: string[]
): boolean {
  return workItems?.some(Boolean) === true
    || handoffInputs?.unit_spec_path !== undefined
    || handoffInputs?.batch_assignments_path !== undefined
    || entries.some((entry) => isBatchSubroutine(entry) || entry.split('/')[0] === 'units');
}

function validateUnitExecutionEntries(
  fm: SkillFrontmatter,
  skillName: string,
  taskContent: string,
  handoffInputs: Record<string, unknown> | null | undefined,
  handoffSubroutines: string[] | null | undefined,
  workItems: string[] | undefined,
  parallelOverride: ParallelOverride | null,
  blueprint: string | null | undefined,
  phase: string | null | undefined,
  readStateContent: () => string | null = readOrchestratorStateContent
): ParallelValidationResult {
  const selectedEntries = resolveSubroutines(handoffSubroutines);
  const entries = resolveParallelEntries(selectedEntries, skillName, readStateContent);
  if (!Array.isArray(entries)) return entries;
  if (!dispatchCarriesUnitEvidence(handoffInputs, workItems, entries)) {
    return { allowed: true };
  }
  const skill = skillName || String(fm.name || '');
  const hasBatching = Boolean(fm.unit_execution && typeof fm.unit_execution === 'object' && fm.unit_execution.batching);
  if (entries.length === 0) {
    if (parallelOverride) {
      return {
        allowed: true,
        notices: [parallelOverrideNotice(skill, blueprint, phase, parallelOverride)]
      };
    }
    return mandateViolation(
      fm,
      entries,
      'unit_execution-required spawn omitted explicit batch/*, units/*, or allowed prep subroutines'
    );
  }

  for (const subroutine of entries) {
    const [partition] = subroutine.split('/');

    if (isBatchSubroutine(subroutine)) {
      const batchValidation = validateBatchInputs(taskContent, handoffInputs);
      if (!batchValidation.valid) {
        return {
          allowed: false,
          message: `[tamdoma][BLOCK][batch-inputs-missing] Batch subroutine '${subroutine}' requires: ${batchValidation.missing!.join(', ')}`
        };
      }
      continue;
    }

    if (partition === 'units' && !hasUnitSpecPath(taskContent, handoffInputs)) {
      return {
        allowed: false,
        message: `[tamdoma][BLOCK][unit-spec-missing] Unit subroutine '${subroutine}' requires unit_spec_path in resolved inputs.`
      };
    }

    const allowedPrep = partition === 'prep' && isAllowedPrepSubroutine(subroutine, fm);
    const allowedUnitExecutionPartition = isBatchSubroutine(subroutine) || partition === 'units' || allowedPrep;
    if (hasBatching && !allowedUnitExecutionPartition) {
      if (parallelOverride) {
        return {
          allowed: true,
          notices: [parallelOverrideNotice(skill, blueprint, phase, parallelOverride)]
        };
      }
      return mandateViolation(
        fm,
        entries,
        `unit_execution.batching skills must enter batch/*, units/*, or unit_execution.allowed_prep; '${subroutine}' uses partition '${partition}'`
      );
    }
  }

  return { allowed: true };
}

function memoizedOrchestratorStateReader(): () => string | null {
  let stateSnapshot: string | null | undefined;
  return (): string | null => {
    if (stateSnapshot === undefined) {
      stateSnapshot = readOrchestratorStateContent();
    }
    return stateSnapshot;
  };
}

function validateNonParallelizableSkill(
  fm: SkillFrontmatter,
  params: ValidateParallelParams
): ParallelValidationResult {
  if (!fm.unit_execution) {
    return { allowed: true };
  }
  return validateUnitExecutionEntries(
    fm,
    params.skillName || String(fm.name || ''),
    params.taskContent,
    params.handoffInputs,
    params.handoffSubroutines,
    params.workItems,
    null, // The no-override asymmetry is deliberate and outside this issue's scope.
    params.blueprint,
    params.phase
  );
}

function validateInternalParallelSkill(context: ParallelSkillContext): ParallelValidationResult {
  const entries = resolveParallelEntries(context.selectedSubroutines, context.params.skillName, context.readStateOnce);
  if (!Array.isArray(entries)) return entries;
  if (!entries.includes('phases/whole-skill-default')) {
    return { allowed: true };
  }
  if (context.parallelOverride) {
    return {
      allowed: true,
      notices: [parallelOverrideNotice(
        context.params.skillName || String(context.fm.name || ''),
        context.params.blueprint,
        context.params.phase,
        context.parallelOverride
      )]
    };
  }
  return internalParallelModeViolation(context.fm, entries);
}

function validateUnitExecutionGate(context: ParallelSkillContext): UnitExecutionGateResult {
  if (!context.fm.unit_execution) {
    return { kind: 'continue' };
  }
  const result = validateUnitExecutionEntries(
    context.fm,
    context.params.skillName || String(context.fm.name || ''),
    context.params.taskContent,
    context.params.handoffInputs,
    context.params.handoffSubroutines,
    context.params.workItems,
    context.parallelOverride,
    context.params.blueprint,
    context.params.phase,
    context.readStateOnce
  );
  if (!result.allowed) {
    return { kind: 'result', value: result };
  }
  if (context.selectedSubroutines.length > 0
    && context.selectedSubroutines.every((entry) => isBatchSubroutine(entry))) {
    return { kind: 'result', value: result };
  }
  return result.notices && result.notices.length > 0
    ? { kind: 'result', value: result }
    : { kind: 'continue' };
}

function validateParallelWorkItems(
  fm: SkillFrontmatter,
  params: ValidateParallelParams,
  readStateOnce: () => string | null
): ParallelValidationResult {
  const recommendMin = Number(fm.parallel_recommend_min_items ?? 3);
  const mandatoryMin = Number(fm.parallel_mandatory_min_items ?? 10);
  const normalizedWorkItems = Array.isArray(params.workItems) ? params.workItems.filter(Boolean) : null;
  const itemCount: number | null = normalizedWorkItems ? normalizedWorkItems.length : null;

  if (itemCount === null) {
    return {
      allowed: true,
      warning: `[tamdoma][NOTICE][parallel-unknown] ${fm.name} is parallelizable but spawn had no handoff.work.items; add handoff.work.items for enforcement.`
    };
  }
  if (itemCount <= recommendMin) {
    return { allowed: true };
  }

  const promptClaimsParallel = /\bPARALLEL EXECUTION\b/i.test(params.taskContent);
  const parallelState = stateHasParallelExecutionForSkill(params.skillName || fm.name || '', readStateOnce);
  if (itemCount >= mandatoryMin && !promptClaimsParallel && !parallelState) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][parallel-required] ${fm.name} has ${itemCount} items. Consult .claude/workflow/orchestrator/parallel.md and enable parallel_execution in state.md (or include a PARALLEL EXECUTION block).`
    };
  }
  return {
    allowed: true,
    warning: `[tamdoma][NOTICE][parallel-recommended] ${fm.name} has ${itemCount} items. Consider parallel execution (see .claude/workflow/orchestrator/parallel.md).`
  };
}

function validateBatchedParallelSkill(context: ParallelSkillContext): ParallelValidationResult {
  const hasUnitExecObj = context.fm.unit_execution && typeof context.fm.unit_execution === 'object';
  const hasBatching = hasUnitExecObj && (context.fm.unit_execution as UnitExecutionConfig).batching;
  if (!hasBatching) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][missing-batch-infrastructure] ${context.fm.name} declares parallelizable: true but has no unit_execution.batching or parallel_mode: internal. See invoke-contract.md#parallelizable-skills-required-infrastructure`
    };
  }

  const unitExecutionGate = validateUnitExecutionGate(context);
  if (unitExecutionGate.kind === 'result') {
    return unitExecutionGate.value;
  }
  if (hasParallelOverride()) {
    return { allowed: true, overrideUsed: true };
  }
  return validateParallelWorkItems(context.fm, context.params, context.readStateOnce);
}

/**
 * Main validation function for parallel execution policy
 * @param params - Validation parameters
 * @returns Validation result
 */
export function validateParallelExecution(params: ValidateParallelParams): ParallelValidationResult {
  const frontmatterResult = readSkillFrontmatterResult(params.fullSkillPath);
  if (frontmatterResult.kind !== 'ok') {
    return frontmatterFailureResult(frontmatterResult, params.fullSkillPath);
  }

  const fm = frontmatterResult.frontmatter as SkillFrontmatter;

  if (fm.parallelizable !== true) {
    return validateNonParallelizableSkill(fm, params);
  }

  // Block mixed mode: parallel_mode: internal + unit_execution is ambiguous
  // Only one control plane is allowed per skill â€” either internal or unit_execution
  if (fm.parallel_mode === 'internal' && fm.unit_execution && typeof fm.unit_execution === 'object') {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][mixed-parallel-mode] ${fm.name} declares both parallel_mode: internal and unit_execution â€” only one control plane is allowed. Remove one to proceed. See parallel.md#adding-batch-support-to-an-existing-skill`
    };
  }

  const context: ParallelSkillContext = {
    fm,
    params,
    selectedSubroutines: resolveSubroutines(params.handoffSubroutines),
    readStateOnce: memoizedOrchestratorStateReader(),
    parallelOverride: hasValidParallelOverride(params.handoffOptions)
  };
  return fm.parallel_mode === 'internal'
    ? validateInternalParallelSkill(context)
    : validateBatchedParallelSkill(context);
}
