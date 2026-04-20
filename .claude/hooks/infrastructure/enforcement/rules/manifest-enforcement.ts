/**
 * MANIFEST ENFORCEMENT RULE
 * Priority: 23 (Schema/contract)
 *
 * Validates that unit execution spawns reference valid manifest entries.
 * Prevents orchestrator from bypassing unit execution manifests.
 *
 * Level 2 enforcement: semantic validation that unit exists and is pending.
 * Level 1 (DRY) is handled by handoff-schema rule validating required inputs.
 */

import * as fs from 'fs';
import * as path from 'path';
import { makeRuleResult, pushBlock, pushNotice } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import { parseYamlObject } from '../../frontmatter-utils';
import { repoRoot, rootSpecDir, workspaceSpecDir } from '../../paths';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';

interface ManifestUnit {
  unit_id?: string;
  status?: string;
  [key: string]: unknown;
}

interface ParsedManifest {
  units: ManifestUnit[];
}

function resolveRepoRelativePath(inputPath: string): string {
  if (inputPath.startsWith('/')) {
    return path.join(repoRoot(), inputPath.slice(1));
  }
  if (!path.isAbsolute(inputPath)) {
    return path.join(repoRoot(), inputPath);
  }
  return inputPath;
}

function canonicalizeSpecBoundary(resolvedPath: string): { canonicalPath: string; canonicalSpecRoots: string[] } {
  let canonicalPath: string;
  const canonicalSpecRoots = new Set<string>();
  try {
    canonicalPath = fs.realpathSync.native(resolvedPath);
  } catch {
    canonicalPath = path.resolve(resolvedPath);
  }
  for (const candidate of [rootSpecDir(), workspaceSpecDir()]) {
    try {
      canonicalSpecRoots.add(fs.realpathSync.native(path.resolve(candidate)));
    } catch {
      canonicalSpecRoots.add(path.resolve(candidate));
    }
  }
  return { canonicalPath, canonicalSpecRoots: [...canonicalSpecRoots] };
}

function isUnderSpec(canonicalPath: string, canonicalSpecRoots: string[]): boolean {
  return canonicalSpecRoots.some((canonicalSpecRoot) =>
    canonicalPath === canonicalSpecRoot || canonicalPath.startsWith(canonicalSpecRoot + path.sep)
  );
}

function isManifestUnit(value: unknown): value is ManifestUnit {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseManifest(content: string): ParsedManifest | null {
  try {
    const parsed = parseYamlObject(content);
    const { units } = parsed;
    if (!Array.isArray(units) || !units.every(isManifestUnit)) {
      return null;
    }
    return { units };
  } catch {
    return null;
  }
}

/**
 * Validate batch execution inputs
 */
function validateBatchExecution(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
  const result = makeRuleResult();

  // Only validate tamdoma skills
  if (!isTamdomaSkill(invocation)) {
    return result;
  }

  // Only validate if handoff exists with inputs
  if (!invocation.handoff || !(invocation.handoff as Record<string, unknown>).inputs) {
    return result;
  }

  const inputs = (invocation.handoff as Record<string, unknown>).inputs as Record<string, unknown>;
  // Support both top-level subroutine and inputs.subroutine for input-manifest variants
  const subroutine = ((invocation.handoff as Record<string, unknown>).subroutine || inputs.subroutine) as string | undefined;

  // Check if this is a batch execution (has batch_id and batch_assignments_path)
  const batchId = inputs.batch_id;
  const batchAssignmentsPath = inputs.batch_assignments_path as string | undefined;

  // If not a batch subroutine, skip
  if (!subroutine || !subroutine.startsWith('batch/')) {
    return result;
  }

  // Validate batch inputs are present
  if (batchId === undefined || batchId === null) {
    pushBlock(result, 'batch-id-missing',
      `Batch subroutine '${subroutine}' requires batch_id input`,
      { skill: invocation.skillName || '', subroutine });
    return result;
  }

  // Validate batch_id is a positive integer (prevents regex injection and type confusion)
  const numericBatchId = Number(batchId);
  if (!Number.isInteger(numericBatchId) || numericBatchId < 1) {
    pushBlock(result, 'batch-id-invalid',
      `batch_id must be a positive integer, got: ${String(batchId)}`,
      { skill: invocation.skillName || '', batchId: String(batchId) });
    return result;
  }

  if (!batchAssignmentsPath) {
    pushBlock(result, 'batch-assignments-missing',
      `Batch subroutine '${subroutine}' requires batch_assignments_path input`,
      { skill: invocation.skillName || '', subroutine });
    return result;
  }

  // Resolve path
  const resolvedPath = resolveRepoRelativePath(batchAssignmentsPath);

  // File must exist for realpath to work
  if (!fs.existsSync(resolvedPath)) {
    pushBlock(result, 'batch-assignments-not-found',
      `Batch assignments file not found: ${batchAssignmentsPath}. Run prep phase to generate batch assignments.`,
      { skill: invocation.skillName || '', batchAssignmentsPath, resolvedPath });
    return result;
  }

  // Path containment: batch assignments must resolve under .spec/
  // Canonicalize through symlinks/junctions so an in-spec link to out-of-spec is blocked.
  const { canonicalPath, canonicalSpecRoots } = canonicalizeSpecBoundary(resolvedPath);
  if (!isUnderSpec(canonicalPath, canonicalSpecRoots)) {
    pushBlock(result, 'batch-path-outside-spec',
      `Batch assignments path must be under .spec/: ${batchAssignmentsPath}`,
      { skill: invocation.skillName || '', batchAssignmentsPath, resolvedPath: canonicalPath });
    return result;
  }

  // Read and parse batch assignments (file existence verified above)
  let batchContent: string;
  try {
    batchContent = fs.readFileSync(resolvedPath, 'utf-8');
  } catch (e) {
    pushBlock(result, 'batch-assignments-read-error',
      `Failed to read batch assignments: ${(e as Error).message}`,
      { skill: invocation.skillName || '', batchAssignmentsPath, error: (e as Error).message });
    return result;
  }

  // Structured batch_id lookup: scan lines for exact "batch_id: N" match
  // Uses string comparison on sanitized integer - no regex interpolation of user input
  const batchIdStr = String(numericBatchId);
  const batchLines = batchContent.split('\n');
  const batchFound = batchLines.some(line => {
    const trimmed = line.trim();
    const match = trimmed.match(/^batch_id:\s*(\d+)\s*$/);
    return match !== null && match[1] === batchIdStr;
  });
  if (!batchFound) {
    pushBlock(result, 'batch-not-found',
      `Batch ${batchIdStr} not found in ${batchAssignmentsPath}`,
      { skill: invocation.skillName || '', batchId: batchIdStr, batchAssignmentsPath });
    return result;
  }

  // Batch validated
  pushNotice(result, 'batch-validated',
    `Batch ${batchId} validated in batch assignments`,
    { skill: invocation.skillName || '', batchId: String(batchId), batchAssignmentsPath });

  return result;
}

const rule = {
  id: 'manifest-enforcement',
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

    // Only validate if handoff exists with inputs
    if (!invocation.handoff || !(invocation.handoff as Record<string, unknown>).inputs) {
      return result;
    }

    const inputs = (invocation.handoff as Record<string, unknown>).inputs as Record<string, unknown>;
    // Support both top-level subroutine and inputs.subroutine for input-manifest variants
    const subroutine = ((invocation.handoff as Record<string, unknown>).subroutine || inputs.subroutine) as string | undefined;

    // Check if this is a batch execution - validate batch assignments first
    if (subroutine && subroutine.startsWith('batch/')) {
      return validateBatchExecution(invocation, ctx);
    }

    // Check if this is a unit execution (has manifest_path and unit_id)
    const manifestPath = inputs.manifest_path as string | undefined;
    const unitId = inputs.unit_id as string | undefined;

    // If neither present, skip and let the schema/input contract handle missing required inputs
    if (!manifestPath && !unitId) {
      return result;
    }

    // If only one is present, that is a schema issue handled by the handoff contract
    if (!manifestPath || !unitId) {
      return result;
    }

    // Framework convention: paths starting with / are repo-root relative
    const resolvedPath = resolveRepoRelativePath(manifestPath);

    // Path containment: manifest must resolve under .spec/
    const { canonicalPath, canonicalSpecRoots } = canonicalizeSpecBoundary(resolvedPath);
    if (!isUnderSpec(canonicalPath, canonicalSpecRoots)) {
      pushBlock(result, 'manifest-path-outside-spec',
        `Manifest path must be under .spec/: ${manifestPath}`,
        { skill: invocation.skillName || '', manifestPath, resolvedPath: canonicalPath });
      return result;
    }

    // Check manifest exists
    if (!fs.existsSync(resolvedPath)) {
      pushBlock(result, 'manifest-not-found',
        `Manifest file not found: ${manifestPath}`,
        { skill: invocation.skillName || '', manifestPath, resolvedPath });
      return result;
    }

    // Read and parse manifest
    let manifestContent: string;
    try {
      manifestContent = fs.readFileSync(resolvedPath, 'utf-8');
    } catch (e) {
      pushBlock(result, 'manifest-read-error',
        `Failed to read manifest: ${(e as Error).message}`,
        { skill: invocation.skillName || '', manifestPath, error: (e as Error).message });
      return result;
    }

    const manifest = parseManifest(manifestContent);
    if (!manifest || !manifest.units) {
      pushBlock(result, 'manifest-parse-error',
        `Failed to parse manifest YAML at ${manifestPath}`,
        { skill: invocation.skillName || '', manifestPath });
      return result;
    }

    // Find unit by ID
    const unit = manifest.units.find(u => u.unit_id === unitId);
    if (!unit) {
      pushBlock(result, 'unit-not-found',
        `Unit '${unitId}' not found in manifest ${manifestPath}`,
        {
          skill: invocation.skillName || '',
          unitId,
          manifestPath,
          availableUnits: manifest.units.map(u => u.unit_id || '').slice(0, 10)
        });
      return result;
    }

    // Check unit status
    const status = (unit.status || '').toLowerCase();
    if (status !== 'pending') {
      pushBlock(result, 'unit-not-pending',
        `Unit '${unitId}' has status '${status}', expected 'pending'. Cannot execute non-pending units.`,
        { skill: invocation.skillName || '', unitId, currentStatus: status, manifestPath });
      return result;
    }

    // Unit is pending - allow with notice
    pushNotice(result, 'manifest-validated',
      `Unit '${unitId}' validated as pending in manifest`,
      { skill: invocation.skillName || '', unitId, manifestPath });

    return result;
  }
};

export default rule;
