/**
 * MANIFEST ENFORCEMENT RULE
 * Priority: 23 (Schema/contract)
 *
 * Validates that unit execution spawns reference valid manifest entries.
 * Prevents orchestrator from bypassing unit execution manifests.
 *
 * Level 2 enforcement: semantic validation that unit exists and is pending.
 * Level 1 (DRY) is handled by handoff-schema rule validating required inputs.
 *
 * manifest-path-outside-spec: prevents a file outside .spec/, reached by ../
 * or a symlink, from standing in as the unit manifest. Accepts a symlinked
 * path whose real path is under the root or workspace .spec/.
 *
 * manifest-not-found, manifest-read-error, manifest-parse-error: prevent a
 * unit from running against a manifest that is missing, unreadable, or not
 * YAML with a `units` list of objects. Accepts extra top-level keys.
 *
 * unit-not-found: prevents a unit_id the manifest does not list from running,
 * so no work happens outside the planned units. Accepts the unit at any
 * position in the list.
 *
 * unit-not-pending: prevents a unit that is already done, running or failed
 * from running again. Accepts status `pending` in any letter case.
 */

import * as fs from 'fs';
import * as path from 'path';
import { makeRuleResult, pushBlock, pushNotice } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import { parseYamlObject } from '../../frontmatter-utils';
import { rootSpecDir, workspaceSpecDir } from '../../paths';
import { resolveRulePath } from '../rule-path';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import type { HandoffObject } from '../../../types/contracts';

interface ManifestUnit {
  unit_id?: string;
  status?: string;
  [key: string]: unknown;
}

interface ParsedManifest {
  units: ManifestUnit[];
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

const rule = {
  id: 'manifest-enforcement',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    // Only validate tamdoma skills
    if (!isTamdomaSkill(invocation)) {
      return result;
    }

    const handoff: HandoffObject | null = invocation.handoff;

    // Only validate if handoff exists with inputs
    if (!handoff || !handoff.inputs) {
      return result;
    }

    const inputs = handoff.inputs;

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
    const resolvedPath = resolveRulePath(manifestPath);

    // Path containment: manifest must resolve under .spec/
    const { canonicalPath, canonicalSpecRoots } = canonicalizeSpecBoundary(resolvedPath);
    if (!isUnderSpec(canonicalPath, canonicalSpecRoots)) {
      pushBlock(result, 'manifest-path-outside-spec',
        `Manifest path must be under .spec/: ${manifestPath}`,
        { skill: invocation.skillName || '', manifestPath, resolvedPath: canonicalPath });
      return result;
    }

    if (!fs.existsSync(resolvedPath)) {
      pushBlock(result, 'manifest-not-found',
        `Manifest file not found: ${manifestPath}`,
        { skill: invocation.skillName || '', manifestPath, resolvedPath });
      return result;
    }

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

    const status = (unit.status || '').toLowerCase();
    if (status !== 'pending') {
      pushBlock(result, 'unit-not-pending',
        `Unit '${unitId}' has status '${status}', expected 'pending'. Cannot execute non-pending units.`,
        { skill: invocation.skillName || '', unitId, currentStatus: status, manifestPath });
      return result;
    }

    pushNotice(result, 'manifest-validated',
      `Unit '${unitId}' validated as pending in manifest`,
      { skill: invocation.skillName || '', unitId, manifestPath });

    return result;
  }
};

export default rule;
