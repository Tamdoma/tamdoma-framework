/**
 * HANDOFF SCHEMA VALIDATOR (handoff-v1)
 *
 * Validates required fields for deterministic Skill/Agent execution.
 * Used by both Agent and Skill hooks when a handoff JSON is provided.
 *
 * Enhanced with input manifest validation:
 * - Required input enforcement from skill frontmatter manifest
 * - Variant-based conditional input validation
 * - Path security hardening (traversal, absolute paths, repo-relative)
 */

import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { getSkillByName, getSkillEffortPin, skillLogPath } from '../infrastructure/skill-registry';
import { classifyDeclaredBusinessPath } from './business-write-gate';
import { BUSINESS_RECORD_AMEND_SKILL } from '../infrastructure/hook-state';
import {
  activeWorkspace,
  repoRelativePath,
  resolveInRepo,
  resolveRepoPathField,
} from '../infrastructure/paths';
import {
  BATCH_SCRATCH_ROOT,
  normalizeBatchScratchDir,
  normalizeRepoRelativePath,
  validateOutputPathPolicy,
  validatePathSecurity
} from '../infrastructure/path-security';
import {
  formatInvalidSelection,
  formatPhaseSkillRefusal,
  phaseAdmitsSkill,
  phaseRouteForSkill,
  readEffectivePhases,
  type EffectivePhasesResult,
  type ParsedPhase
} from '../infrastructure/phase-actor';
import { sameBlueprintIdentity } from '../infrastructure/blueprint-resolution';
import {
  declaredOutputShape,
  loadSubroutineOutputsWrittenResult,
  normalizeDeclaredOutputPath,
  outputPathSatisfiesDeclaredPath,
  readSubroutineInputs,
  resolveRouteEntries,
  resolveSubroutinePath,
  subroutineFileExists,
  substituteTemplateSegments,
  ReceivingContractError,
  resolveReceivingManifest
} from '../infrastructure/subroutine-registry';
import type { ReceivingManifest } from '../infrastructure/subroutine-registry';
import type { DeclaredOutputShape } from '../infrastructure/subroutine-registry';
import {
  activeApplicableRefs,
  invalidSupersessionRefs,
  loadActiveInvariants,
  releasedBySupersession,
  resolveInvariantRef
} from '../infrastructure/operator-invariants';
import { normalizePath as normalizeSpecPath, packageWorkspaceOf, specPathFamily, validateSpecPath } from './validate-spec-path';
import { MANIFEST_INPUT_TYPES, MANIFEST_PATH_CLASSES } from '../types/contracts';
import type { HandoffObject, InputManifest, ManifestEntry, ManifestInputType, ManifestPathClass, ManifestVariant, OneOfGroup, OperatorInvariantDeclaration } from '../types/contracts';

// Untyped require: context-build/context-pages sit under skills/_shared/scripts, outside
// the hooks tsconfig's checked set; a static import would pull that module's pending
// type errors into this program.
const { buildContext, buildSlotRender, resolveHandoffPath, skillBuildable, buildSeesProjectDir } = require('../../skills/_shared/scripts/context-build');
const { checkFit, formatRefusal } = require('../../skills/_shared/scripts/context-pages');

export interface HandoffValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

interface HandoffValidationContext {
  invariantDeclarationsByWorkspace: Map<string, OperatorInvariantDeclaration[]>;
  resolveEffectivePhases: () => EffectivePhasesResult;
  handoffPath?: string;
  deliverySkill?: string;
}

interface HandoffPhaseContext {
  phases: ParsedPhase[] | null;
  phaseOrder: string[] | undefined;
}

interface OperatorInvariantPropagationInput {
  handoff: HandoffObject;
  phaseContext: HandoffPhaseContext;
  errors: string[];
  context: HandoffValidationContext;
}

interface SubroutineOutputCandidate {
  subroutine: string;
  rawPath: string;
  substitutedPath: string;
  normalizedPath: string;
  shape: DeclaredOutputShape;
}

function createHandoffValidationContext(
  resolveEffectivePhases: () => EffectivePhasesResult = readEffectivePhases,
  options: { handoffPath?: string; deliverySkill?: string } = {}
): HandoffValidationContext {
  return {
    invariantDeclarationsByWorkspace: new Map(),
    resolveEffectivePhases,
    handoffPath: options.handoffPath,
    deliverySkill: options.deliverySkill
  };
}

// ============================================================================
// Constants
// ============================================================================

/** Allowed one_of modes */
const ALLOWED_ONE_OF_MODES: string[] = ['any_of', 'exactly_one', 'at_most_one'];

const NO_FILL_VALUE_PATTERNS: RegExp[] = [
  /^\s*tbd\s*$/i,
  /^\s*todo\s*$/i,
  /^\s*placeholder\s*$/i,
  /^\s*lorem ipsum\s*$/i,
  /^\s*\[todo:[^\]]+\]\s*$/i,
  /^\s*<filled-by-orchestrator[^>]*>\s*$/i
];

function validateNoFillInputValue(value: unknown, key: string): string | null {
  if (typeof value === 'string') {
    for (const pattern of NO_FILL_VALUE_PATTERNS) {
      if (pattern.test(value)) {
        return `Invalid placeholder value for input ${key}: ${JSON.stringify(value)}`;
      }
    }
    return null;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const error = validateNoFillInputValue(value[i], `${key}[${i}]`);
      if (error) return error;
    }
    return null;
  }

  if (typeof value === 'object' && value !== null) {
    for (const [nestedKey, nestedValue] of Object.entries(value as Record<string, unknown>)) {
      const error = validateNoFillInputValue(nestedValue, `${key}.${nestedKey}`);
      if (error) return error;
    }
  }

  return null;
}

const VALID_DELTA_REASONS: string[] = ['revision', 'followup', 'retry'];
// Slot invocations render through buildSlotRender, not buildContext. Same contract
// hook-state-tracking's SLOT_SKILL_PATTERN carries; kept local to avoid an import cycle.
const SLOT_NAME: RegExp = /^meta-batch-slot-\d+$/;
const HANDOFF_ID_MAX_LENGTH = 200;
const CONTROL_CHARACTER_PATTERN = new RegExp('[\\u0000-\\u001F\\u007F]');

/** Framework/operational skill prefixes exempt from the business_data_path check */
const BUSINESS_DATA_EXEMPT_PREFIXES: string[] = ['admin-', 'meta-', 'cast-'];

/** Unresolved binding token: trimmed value shaped like [some-placeholder] */
const UNRESOLVED_BINDING_PATTERN: RegExp = /^\s*\[.*\]\s*$/i;

/** Unit types whose contracts.md block requires inputs.business.usps */
const USPS_REQUIRED_UNIT_TYPES: ReadonlySet<string> = new Set([
  'service-page',
  'location-page',
  'solution-page',
  'industry-page',
  'resource-page',
  'case-study-page',
  'core-pricing'
]);

function resolveHandoffPhaseContext(
  h: HandoffObject,
  errors: string[],
  context: HandoffValidationContext
): HandoffPhaseContext {
  if (h.mode !== 'blueprint') {
    return { phases: null, phaseOrder: undefined };
  }
  const resolution = context.resolveEffectivePhases();
  if (resolution.status === 'invalid-selection') {
    errors.push(`handoff-invalid: ${formatInvalidSelection(resolution)}`);
    return { phases: null, phaseOrder: undefined };
  }
  if (resolution.status === 'unavailable') {
    return { phases: null, phaseOrder: undefined };
  }
  if (h.blueprint && !sameBlueprintIdentity(h.blueprint, resolution.blueprint)) {
    errors.push(`handoff-blueprint-mismatch: handoff declares ${h.blueprint} but active workspace resolves ${resolution.blueprint}`);
    return { phases: null, phaseOrder: undefined };
  }
  return {
    phases: resolution.phases,
    phaseOrder: resolution.phases.map((phase) => phase.name)
  };
}

function resolveBlueprintPhase(input: {
  handoff: HandoffObject;
  phaseContext: HandoffPhaseContext;
  errors: string[];
}): ParsedPhase | null {
  const { handoff: h, phaseContext, errors } = input;
  if (h.mode !== 'blueprint' || !h.blueprint || !h.phase || !phaseContext.phases) {
    return null;
  }

  const nameMatches = phaseContext.phases.filter((candidate) => candidate.name === h.phase);
  if (nameMatches.length === 0) {
    errors.push(`phase-not-in-blueprint: ${h.phase} was not found in blueprint ${h.blueprint}`);
    return null;
  }

  const skillMatches = nameMatches.filter((candidate) => phaseAdmitsSkill(candidate, h.skill ?? ''));
  if (skillMatches.length === 0) {
    errors.push(`skill-not-allowed-in-phase: phase ${h.phase} in blueprint ${h.blueprint} is assigned to ${nameMatches.map((candidate) => formatPhaseSkillRefusal(candidate)).join(', ')}, not ${h.skill}`);
    return null;
  }

  const phaseScope = typeof h.scope === 'string' ? h.scope : undefined;
  if (phaseScope !== undefined) {
    const scoped = skillMatches.filter((candidate) => candidate.scope === phaseScope);
    if (scoped.length === 0) {
      errors.push(`phase-scope-mismatch: phase ${h.phase} in blueprint ${h.blueprint} declares scope ${skillMatches.map((candidate) => String(candidate.scope)).join(', ')}, handoff carries ${phaseScope}`);
      return null;
    }
    if (scoped.length > 1) {
      errors.push(`phase-scope-mismatch: phase ${h.phase} scope ${phaseScope} matches ${scoped.length} phases in blueprint ${h.blueprint}`);
      return null;
    }
    return scoped[0];
  }

  if (skillMatches.length > 1) {
    errors.push(`phase-scope-mismatch: phase ${h.phase} matches ${skillMatches.length} phases in blueprint ${h.blueprint} (scopes: ${skillMatches.map((candidate) => String(candidate.scope)).join(', ')}); handoff needs scope`);
    return null;
  }
  return skillMatches[0];
}

function unresolvedTemplateKeys(outputPath: string): string[] {
  const keys = new Set<string>();
  const matches = outputPath.matchAll(/\[([^\]]+)\]/g);
  for (const match of matches) {
    const key = match[1].trim();
    if (key !== '') {
      keys.add(key);
    }
  }
  return Array.from(keys);
}

// A trailing-slash directory input substituted before `/name` yields `dir//name`.
function collapseSlashes(outputPath: string): string {
  return outputPath.replace(/\/{2,}/g, '/');
}

function validateSubroutineOutputParity(h: HandoffObject, entries: string[], errors: string[]): void {
  if (entries.length === 0 || !h.skill || !getSkillByName(h.skill)) {
    return;
  }

  const candidates: SubroutineOutputCandidate[] = [];
  let hasUnresolvedPlaceholder = false;

  for (const entry of entries) {
    const result = loadSubroutineOutputsWrittenResult(h.skill, entry);

    if (result.status === 'file-missing') {
      continue;
    }

    if (result.status === 'frontmatter-unparseable') {
      errors.push(`subroutine-outputs-written-unparseable: ${h.skill}/${entry} could not load outputs_written from ${result.path}: ${result.error}`);
      continue;
    }

    if (result.status === 'absent') {
      continue;
    }

    for (let index = 0; index < result.entries.length; index++) {
      const declared = result.entries[index];
      if (typeof declared.path !== 'string' || declared.path.trim() === '') {
        errors.push(`subroutine-output-invalid: ${h.skill}/${entry} outputs_written[${index}].path must be a non-empty string`);
        continue;
      }

      const substitutedPath = collapseSlashes(substituteTemplateSegments(declared.path, h.inputs));
      const unresolvedKeys = unresolvedTemplateKeys(substitutedPath);
      if (unresolvedKeys.length > 0) {
        hasUnresolvedPlaceholder = true;
        for (const key of unresolvedKeys) {
          errors.push(`subroutine-output-placeholder-unresolved: ${h.skill}/${entry} outputs_written path ${declared.path} still contains unresolved [${key}]`);
        }
        continue;
      }

      candidates.push({
        subroutine: entry,
        rawPath: declared.path,
        substitutedPath,
        normalizedPath: normalizeDeclaredOutputPath(substitutedPath),
        shape: declaredOutputShape(declared.path)
      });
    }
  }

  if (hasUnresolvedPlaceholder || candidates.length === 0) {
    return;
  }

  const deliverableDir = typeof h.outputs?.deliverable_dir === 'string' ? h.outputs.deliverable_dir : null;
  if (!deliverableDir) {
    return;
  }

  const parityCandidates = candidates.filter((candidate) => {
    const specPath = normalizeSpecPath(candidate.normalizedPath);
    return specPath === null || specPathFamily(specPath, activeWorkspace()) !== 'context';
  });
  if (parityCandidates.length === 0) {
    return;
  }

  const uncovered = parityCandidates.filter(
    (candidate) => !outputPathSatisfiesDeclaredPath(
      normalizeRepoRelativePath(deliverableDir),
      'directory',
      normalizeRepoRelativePath(candidate.normalizedPath)
    )
  );
  if (uncovered.length === 0) {
    return;
  }

  const uncoveredSummary = uncovered
    .map((candidate) => `${h.skill}/${candidate.subroutine} ${candidate.shape} ${candidate.normalizedPath} (from ${candidate.rawPath})`)
    .join('; ');
  errors.push(
    `output-parity-mismatch: outputs.deliverable_dir ${normalizeDeclaredOutputPath(deliverableDir)} does not cover resolved route outputs_written candidates: ${uncoveredSummary}`
  );
}

// ============================================================================
// Manifest Validation
// ============================================================================

/**
 * Validate manifest entry shape
 * @param entry - A manifest entry { key, type, description, ... }
 * @param context - Where the entry came from (e.g., "required[0]")
 * @returns Error message or null if valid
 */
function validateManifestEntryIdentity(entry: Record<string, unknown>, context: string): string | null {
  if (!entry.key || typeof entry.key !== 'string' || entry.key.trim() === '') {
    return `Malformed manifest entry at ${context}: 'key' must be a non-empty string`;
  }
  return null;
}

function validateManifestTypeOptions(entry: Record<string, unknown>, context: string): string | null {
  if (entry.type === 'enum' && (!entry.values || !Array.isArray(entry.values))) {
    return `Malformed manifest entry at ${context}: enum type requires 'values' array`;
  }
  if (entry.type === 'array' && entry.items_type !== undefined &&
      (typeof entry.items_type !== 'string' || !['path', 'string'].includes(entry.items_type))) {
    return `Malformed manifest entry at ${context}: array type 'items_type' must be 'path' or 'string' when provided`;
  }
  return null;
}

function validateManifestEntryType(entry: Record<string, unknown>, context: string): string | null {
  if (!entry.type || typeof entry.type !== 'string') {
    return `Malformed manifest entry at ${context}: 'type' must be a string`;
  }
  if (!MANIFEST_INPUT_TYPES.includes(entry.type as ManifestInputType)) {
    return `Malformed manifest entry at ${context}: 'type' must be one of [${MANIFEST_INPUT_TYPES.join(', ')}], got '${entry.type}'`;
  }
  return validateManifestTypeOptions(entry, context);
}

function validateManifestEntryPathClass(entry: Record<string, unknown>, context: string): string | null {
  if (entry.path_class === undefined) return null;
  if (typeof entry.path_class !== 'string' || !MANIFEST_PATH_CLASSES.includes(entry.path_class as ManifestPathClass)) {
    return `Malformed manifest entry at ${context}: 'path_class' must be one of [${MANIFEST_PATH_CLASSES.join(', ')}], got '${entry.path_class}'`;
  }
  if (entry.type !== 'path') {
    return `Malformed manifest entry at ${context}: 'path_class' is only valid for type 'path'`;
  }
  return null;
}

function validateManifestEntrySource(entry: Record<string, unknown>, context: string): string | null {
  if (entry.source !== undefined && entry.source !== 'deliverable') {
    return `Malformed manifest entry at ${context}: 'source' must be 'deliverable' when provided, got '${entry.source}'`;
  }
  return null;
}

function validateManifestEntryBounds(entry: Record<string, unknown>, context: string): string | null {
  if (entry.minimum !== undefined &&
      (typeof entry.minimum !== 'number' || !Number.isFinite(entry.minimum) ||
       (entry.type !== 'integer' && entry.type !== 'number'))) {
    return `Malformed manifest entry at ${context}: 'minimum' must be a finite number on an integer/number entry`;
  }
  if (entry.default !== undefined &&
      (entry.default === null || Array.isArray(entry.default) || typeof entry.default === 'object')) {
    return `Malformed manifest entry at ${context}: 'default' must be a primitive value`;
  }
  if (entry.nonempty !== undefined &&
      (entry.nonempty !== true || (entry.type !== 'path' && entry.type !== 'array'))) {
    return `Malformed manifest entry at ${context}: 'nonempty: true' is only valid for type 'path' or 'array'`;
  }
  if (entry.max_items_from !== undefined &&
      (entry.type !== 'array' || typeof entry.max_items_from !== 'string' || entry.max_items_from.trim() === '')) {
    return `Malformed manifest entry at ${context}: 'max_items_from' must be a non-empty string on an array entry`;
  }
  return null;
}

function validateManifestEntry(entry: unknown, context: string): string | null {
  if (!entry || typeof entry !== 'object') {
    return `Malformed manifest entry at ${context}: expected object`;
  }
  const e = entry as Record<string, unknown>;
  return validateManifestEntryIdentity(e, context) ??
    validateManifestEntryType(e, context) ??
    validateManifestEntryPathClass(e, context) ??
    validateManifestEntrySource(e, context) ??
    validateManifestEntryBounds(e, context);
}

/**
 * Build a map of input key -> type from manifest entries
 */
function buildInputTypeMap(manifest: InputManifest): Map<string, string> {
  const map = new Map<string, string>();

  function addEntry(entry: unknown): void {
    if (entry && typeof entry === 'object' && typeof (entry as ManifestEntry).key === 'string' && typeof (entry as ManifestEntry).type === 'string') {
      const e = entry as ManifestEntry;
      if (!map.has(e.key)) {
        map.set(e.key, e.type);
      }
    }
  }

  if (Array.isArray(manifest.required)) {
    for (const entry of manifest.required) addEntry(entry);
  }
  if (Array.isArray(manifest.optional)) {
    for (const entry of manifest.optional) addEntry(entry);
  }
  if (Array.isArray(manifest.variants)) {
    for (const variant of manifest.variants) {
      if (variant && Array.isArray(variant.required)) {
        for (const entry of variant.required) addEntry(entry);
      }
    }
  }

  return map;
}

/**
 * Validate entire manifest structure (entry-level validation)
 * @param manifest - The skill's input manifest
 * @param skillName - Skill name for error messages
 * @returns Array of error messages
 */
function validateManifestStructure(manifest: InputManifest, skillName: string): string[] {
  const errors: string[] = [];

  // Validate required entries
  if (manifest.required) {
    for (let i = 0; i < manifest.required.length; i++) {
      const err = validateManifestEntry(manifest.required[i], `${skillName}.inputs.required[${i}]`);
      if (err) errors.push(err);
    }
  }

  // Validate optional entries
  if (manifest.optional) {
    for (let i = 0; i < manifest.optional.length; i++) {
      const err = validateManifestEntry(manifest.optional[i], `${skillName}.inputs.optional[${i}]`);
      if (err) errors.push(err);
    }
  }

  // Validate variant entries
  if (manifest.variants) {
    for (let i = 0; i < manifest.variants.length; i++) {
      const variant = manifest.variants[i];
      if (!variant || typeof variant !== 'object') {
        errors.push(`Malformed manifest at ${skillName}.inputs.variants[${i}]: expected object`);
        continue;
      }
      for (const key of Object.keys(variant)) {
        if (key !== 'when' && key !== 'required') {
          errors.push(`Malformed manifest at ${skillName}.inputs.variants[${i}]: key '${key}' is not allowed; variant keys are limited to 'when' and 'required'`);
        }
      }
      if (!variant.when || typeof variant.when !== 'object') {
        errors.push(`Malformed manifest at ${skillName}.inputs.variants[${i}]: 'when' must be an object`);
      }
      if (variant.required) {
        if (!Array.isArray(variant.required)) {
          errors.push(`Malformed manifest at ${skillName}.inputs.variants[${i}]: 'required' must be an array`);
        } else {
          for (let j = 0; j < variant.required.length; j++) {
            const err = validateManifestEntry(variant.required[j], `${skillName}.inputs.variants[${i}].required[${j}]`);
            if (err) errors.push(err);
          }
        }
      }
    }
  }

  // Validate one_of groups (optional)
  if (manifest.one_of !== undefined) {
    if (!Array.isArray(manifest.one_of)) {
      errors.push(`Malformed manifest for ${skillName}: 'one_of' must be an array`);
    } else {
      const declaredKeys = buildInputTypeMap(manifest);
      for (let i = 0; i < manifest.one_of.length; i++) {
        const group = manifest.one_of[i];
        const ctx = `${skillName}.inputs.one_of[${i}]`;
        if (!group || typeof group !== 'object') {
          errors.push(`Malformed manifest at ${ctx}: expected object`);
          continue;
        }
        if (!group.mode || typeof group.mode !== 'string' || !ALLOWED_ONE_OF_MODES.includes(group.mode)) {
          errors.push(`Malformed manifest at ${ctx}: 'mode' must be one of [${ALLOWED_ONE_OF_MODES.join(', ')}]`);
        }
        if (!group.keys || !Array.isArray(group.keys) || group.keys.length < 2) {
          errors.push(`Malformed manifest at ${ctx}: 'keys' must be an array of 2+ strings`);
        } else {
          const seen = new Set<string>();
          for (let k = 0; k < group.keys.length; k++) {
            const key = group.keys[k];
            if (typeof key !== 'string' || key.trim() === '') {
              errors.push(`Malformed manifest at ${ctx}.keys[${k}]: must be a non-empty string`);
              continue;
            }
            if (seen.has(key)) {
              errors.push(`Malformed manifest at ${ctx}.keys[${k}]: duplicate key '${key}'`);
            } else {
              seen.add(key);
            }
            if (!declaredKeys.has(key)) {
              errors.push(`Malformed manifest at ${ctx}.keys[${k}]: key '${key}' must be declared in inputs.required/optional/variants.required`);
            }
          }
        }
        if (group.description !== undefined && typeof group.description !== 'string') {
          errors.push(`Malformed manifest at ${ctx}: 'description' must be a string when provided`);
        }
        if (group.when_mode !== undefined) {
          if (!Array.isArray(group.when_mode)) {
            errors.push(`Malformed manifest at ${ctx}: 'when_mode' must be an array of mode strings when provided`);
          } else if (group.when_mode.length === 0) {
            errors.push(`Malformed manifest at ${ctx}: 'when_mode' must be non-empty when provided`);
          } else {
            for (let m = 0; m < group.when_mode.length; m++) {
              const modeVal = group.when_mode[m];
              if (typeof modeVal !== 'string' || modeVal.trim() === '') {
                errors.push(`Malformed manifest at ${ctx}.when_mode[${m}]: must be a non-empty string`);
              } else if (!['blueprint', 'direct'].includes(modeVal)) {
                errors.push(`Malformed manifest at ${ctx}.when_mode[${m}]: must be 'blueprint' or 'direct', got '${modeVal}'`);
              }
            }
          }
        }
      }
    }
  }

  return errors;
}

// ============================================================================
// Value Presence & One-of Validation
// ============================================================================

/**
 * Check if a value is "present" given its expected type hint
 */
type PresenceValidator = (value: unknown) => boolean;

const PRESENT_VALUE_VALIDATORS: Record<ManifestInputType, PresenceValidator> = {
  boolean: (value) => value === true,
  number: (value) => typeof value === 'number' && Number.isFinite(value),
  integer: (value) => typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value),
  string: (value) => typeof value === 'string' && value.trim() !== '',
  path: (value) => typeof value === 'string' && value.trim() !== '',
  enum: (value) => typeof value === 'string' && value.trim() !== '',
  array: (value) => Array.isArray(value) && value.length > 0,
  object: (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
};

function isUntypedPresentValue(value: unknown): boolean {
  if (value === true) return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPresentValue(value: unknown, typeHint: string | undefined): boolean {
  // Presence semantics:
  // - boolean: true
  // - string/path/enum: non-empty string
  // - array: length > 0
  // - object: non-null object (not array)
  // - unknown: reasonable fallback based on runtime value type

  if (typeHint && MANIFEST_INPUT_TYPES.includes(typeHint as ManifestInputType)) {
    return PRESENT_VALUE_VALIDATORS[typeHint as ManifestInputType](value);
  }
  return isUntypedPresentValue(value);
}

/**
 * Validate one_of constraint groups against handoff inputs
 */
function validateOneOfGroups(handoff: HandoffObject, manifest: InputManifest): string[] {
  const errors: string[] = [];

  if (!Array.isArray(manifest.one_of) || manifest.one_of.length === 0) {
    return errors;
  }

  const typeMap = buildInputTypeMap(manifest);
  const inputs: Record<string, unknown> = handoff.inputs || {};

  for (const group of manifest.one_of) {
    if (!group || typeof group !== 'object') continue;
    const mode = group.mode;
    const keys: string[] = Array.isArray(group.keys) ? group.keys : [];
    if (!mode || keys.length < 2) continue;

    // Skip group if when_mode is set and handoff mode doesn't match
    if (Array.isArray(group.when_mode) && group.when_mode.length > 0) {
      const handoffMode = handoff.mode;
      if (!handoffMode || !group.when_mode.includes(handoffMode)) {
        continue;
      }
    }

    let presentCount = 0;
    for (const key of keys) {
      const typeHint = typeMap.get(key);
      if (isPresentValue(inputs[key], typeHint)) {
        presentCount++;
      }
    }

    const desc: string = typeof group.description === 'string' && group.description.trim() !== ''
      ? ` - ${group.description.trim()}`
      : '';

    if (mode === 'any_of') {
      if (presentCount < 1) {
        errors.push(`Missing one_of group (any_of): [${keys.join(', ')}]${desc}`);
      }
    } else if (mode === 'exactly_one') {
      if (presentCount !== 1) {
        errors.push(`Invalid one_of group (exactly_one): expected exactly one of [${keys.join(', ')}], got ${presentCount}${desc}`);
      }
    } else if (mode === 'at_most_one') {
      if (presentCount > 1) {
        errors.push(`Invalid one_of group (at_most_one): expected at most one of [${keys.join(', ')}], got ${presentCount}${desc}`);
      }
    }
  }

  return errors;
}

// ============================================================================
// Input Manifest Validation
// ============================================================================

function isManifestVariantActive(handoff: HandoffObject, variant: ManifestVariant): boolean {
  const inputs: Record<string, unknown> = handoff.inputs || {};
  return Object.entries(variant.when).every(([key, value]) => {
    const resolved = inputs[key] !== undefined ? inputs[key] : handoff[key];
    return Array.isArray(value) ? value.includes(resolved) : resolved === value;
  });
}

function activeManifestEntries(handoff: HandoffObject, manifest: InputManifest): ManifestEntry[] {
  const variantEntries = (manifest.variants || [])
    .filter((variant) => variant.when && isManifestVariantActive(handoff, variant))
    .flatMap((variant) => variant.required || []);
  return [...(manifest.required || []), ...(manifest.optional || []), ...variantEntries];
}

/**
 * Validate inputs against skill manifest
 *
 * @param handoff - The handoff object
 * @param manifest - The skill's input manifest { required, optional, variants }
 * @param warningsOut - Optional array to collect non-blocking warnings
 * @returns Array of error messages
 */
function variantConditionMatches(handoff: HandoffObject, inputs: Record<string, unknown>, variant: ManifestVariant): boolean {
  return Object.entries(variant.when).every(([key, expected]) => {
    const resolved = inputs[key] !== undefined ? inputs[key] : (handoff as Record<string, unknown>)[key];
    return Array.isArray(expected) ? expected.includes(resolved) : resolved === expected;
  });
}

function activeVariantInputs(handoff: HandoffObject, manifest: InputManifest, warningsOut?: string[]): ManifestEntry[] {
  const variants = manifest.variants || [];
  const hasBlueprintVariant = variants.some((variant) => variant.when && 'blueprint' in variant.when);
  if (hasBlueprintVariant && handoff.mode === 'blueprint' && !handoff.blueprint && warningsOut) {
    warningsOut.push('Blueprint field missing from blueprint-mode handoff; variant-required inputs cannot be evaluated');
  }

  const inputs = handoff.inputs || {};
  return variants.flatMap((variant) =>
    variant.when && variant.required && variantConditionMatches(handoff, inputs, variant)
      ? variant.required
      : []
  );
}

function manifestInputsToValidate(handoff: HandoffObject, manifest: InputManifest, warningsOut?: string[]): ManifestEntry[] {
  const inputs = handoff.inputs || {};
  const providedOptionalTypedInputs = (manifest.optional || []).filter((input) =>
    (input.type === 'integer' || input.type === 'boolean' || input.path_class !== undefined ||
     input.minimum !== undefined || input.nonempty !== undefined || input.max_items_from !== undefined) &&
    inputs[input.key] !== undefined && inputs[input.key] !== null
  );
  return [
    ...(manifest.required || []),
    ...activeVariantInputs(handoff, manifest, warningsOut),
    ...providedOptionalTypedInputs
  ];
}

type ManifestValueValidator = (value: unknown, input: ManifestEntry) => string[];

function validateWorkspaceArtifactRoot(value: string, input: ManifestEntry): string[] {
  const workspace = activeWorkspace();
  const sentinel = '/.spec/orchestrator/state.md';
  if (!workspace) {
    return [`Invalid workspace artifact root for input ${input.key}: ${sentinel} does not name an active workspace; got: ${value}`];
  }
  if (workspace === 'global') {
    return [`Invalid workspace artifact root for input ${input.key}: ${sentinel} names global, which has no physical /global/ artifact root; got: ${value}`];
  }

  const normalizedWorkspace = normalizeRepoRelativePath(workspace);
  const resolved = repoRelativePath(resolveRepoPathField(value));
  return resolved === normalizedWorkspace || resolved.startsWith(`${normalizedWorkspace}/`)
    ? []
    : [`Invalid workspace artifact root for input ${input.key}: expected ${normalizedWorkspace}/ from ${sentinel}, got: ${value}`];
}

function validatePathInput(value: unknown, input: ManifestEntry): string[] {
  const pathError = validatePathSecurity(value, input.key);
  if (pathError) return [pathError];
  return typeof value === 'string' && input.path_class === 'workspace-artifact-root'
    ? validateWorkspaceArtifactRoot(value, input)
    : [];
}

function validateStringInput(value: unknown, input: ManifestEntry): string[] {
  if (typeof value !== 'string') return [`Invalid type for input ${input.key}: expected string, got ${typeof value}`];
  return value.trim() === '' ? [`Invalid value for input ${input.key}: string cannot be empty`] : [];
}

function validateBooleanInput(value: unknown, input: ManifestEntry): string[] {
  return typeof value === 'boolean' ? [] : [`Invalid type for input ${input.key}: expected boolean, got ${typeof value}`];
}

function validateNumberInput(value: unknown, input: ManifestEntry): string[] {
  if (typeof value !== 'number') return [`Invalid type for input ${input.key}: expected number, got ${typeof value}`];
  if (!Number.isFinite(value)) return [`Invalid value for input ${input.key}: number must be finite`];
  return input.minimum !== undefined && value < input.minimum
    ? [`Invalid value for input ${input.key}: number must be >= ${input.minimum}, got ${value}`]
    : [];
}

function validateIntegerInput(value: unknown, input: ManifestEntry): string[] {
  if (typeof value !== 'number') return [`Invalid type for input ${input.key}: expected integer, got ${typeof value}`];
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    return [`Invalid value for input ${input.key}: integer must be finite and whole`];
  }
  return input.minimum !== undefined && value < input.minimum
    ? [`Invalid value for input ${input.key}: integer must be >= ${input.minimum}, got ${value}`]
    : [];
}

function validateArrayPathItem(value: unknown, key: string): string[] {
  return validatePathInput(value, { key, type: 'path' });
}

function validateArrayStringItem(value: unknown, key: string): string[] {
  return typeof value === 'string' && value.trim() !== ''
    ? []
    : [`Invalid value for input ${key}: expected non-empty string`];
}

function validateArrayInput(value: unknown, input: ManifestEntry): string[] {
  if (!Array.isArray(value)) return [`Invalid type for input ${input.key}: expected array, got ${typeof value}`];
  if (input.items_type === 'path') {
    return value.flatMap((item, index) => validateArrayPathItem(item, `${input.key}[${index}]`));
  }
  if (input.items_type === 'string') {
    return value.flatMap((item, index) => validateArrayStringItem(item, `${input.key}[${index}]`));
  }
  return [];
}

/**
 * Cross-input array bound: an entry with max_items_from must not carry more
 * items than the resolved value of the named integer input. The bound key's
 * declared `default` resolves the bound when the input itself is absent, so a
 * supplied array is judged against the same count the producer will plan.
 */
function validateInputBounds(handoff: HandoffObject, manifest: InputManifest): string[] {
  const inputs = handoff.inputs || {};
  const entries = [...(manifest.required || []), ...(manifest.optional || []),
    ...(manifest.variants || []).flatMap((variant) => variant.required || [])];
  const byKey = new Map<string, ManifestEntry>();
  for (const entry of entries) {
    if (entry && typeof entry.key === 'string' && !byKey.has(entry.key)) {
      byKey.set(entry.key, entry);
    }
  }
  const errors: string[] = [];
  for (const entry of entries) {
    if (!entry || typeof entry.max_items_from !== 'string') continue;
    const value = inputs[entry.key];
    if (!Array.isArray(value)) continue;
    const boundEntry = byKey.get(entry.max_items_from);
    const boundValue = inputs[entry.max_items_from] !== undefined
      ? inputs[entry.max_items_from]
      : boundEntry?.default;
    if (typeof boundValue !== 'number' || !Number.isInteger(boundValue)) continue;
    if (value.length > boundValue) {
      errors.push(`Invalid value for input ${entry.key}: ${value.length} items exceeds ${entry.max_items_from} bound ${boundValue}`);
    }
  }
  return errors;
}

function validateEnumInput(value: unknown, input: ManifestEntry): string[] {
  return input.values && !input.values.includes(value as string)
    ? [`Invalid value for input ${input.key}: expected one of [${input.values.join(', ')}], got ${value}`]
    : [];
}

function validateObjectInput(value: unknown, input: ManifestEntry): string[] {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? []
    : [`Invalid type for input ${input.key}: expected object, got ${Array.isArray(value) ? 'array' : typeof value}`];
}

const MANIFEST_VALUE_VALIDATORS: Record<ManifestInputType, ManifestValueValidator> = {
  path: validatePathInput,
  string: validateStringInput,
  boolean: validateBooleanInput,
  number: validateNumberInput,
  integer: validateIntegerInput,
  array: validateArrayInput,
  enum: validateEnumInput,
  object: validateObjectInput
};

function validateManifestInput(
  input: ManifestEntry,
  inputs: Record<string, unknown>
): string[] {
  const value = inputs[input.key];
  if (value === undefined || value === null) {
    const description = input.description ? ` (${input.description})` : '';
    return [`Missing required input: ${input.key}${description}`];
  }

  return MANIFEST_VALUE_VALIDATORS[input.type](value, input);
}

function validateInputsAgainstManifest(
  handoff: HandoffObject,
  manifest: InputManifest,
  warningsOut?: string[]
): string[] {
  const inputs = handoff.inputs || {};
  return [
    ...manifestInputsToValidate(handoff, manifest, warningsOut)
      .flatMap((input) => validateManifestInput(input, inputs)),
    ...validateInputBounds(handoff, manifest)
  ];
}

// ============================================================================
// Operator Invariant Propagation
// ============================================================================

function loadCachedInvariantDeclarations(workspace: string, context: HandoffValidationContext): OperatorInvariantDeclaration[] {
  const cached = context.invariantDeclarationsByWorkspace.get(workspace);
  if (cached !== undefined) {
    return cached;
  }
  const declarations = loadActiveInvariants(workspace);
  context.invariantDeclarationsByWorkspace.set(workspace, declarations);
  return declarations;
}

function validateOperatorInvariantPropagation(input: OperatorInvariantPropagationInput): void {
  const { handoff: h, phaseContext, errors, context } = input;
  const workspace = activeWorkspace();
  if (!workspace) {
    return;
  }
  let declarations: OperatorInvariantDeclaration[];
  try {
    declarations = loadCachedInvariantDeclarations(workspace, context);
  } catch (e) {
    errors.push((e as Error).message);
    return;
  }

  const candidateRefs = h.operator_invariant_refs || [];
  if (!Array.isArray(candidateRefs)) {
    errors.push('operator_invariant_refs must be an array of invariant ref strings when provided');
    return;
  }

  const declarationById = new Map(declarations.map((declaration) => [declaration.id, declaration]));
  const candidateIds: string[] = [];

  for (let index = 0; index < candidateRefs.length; index++) {
    const ref = candidateRefs[index];
    if (typeof ref !== 'string' || ref.trim() === '') {
      errors.push(`operator_invariant_refs[${index}] must be a non-empty string`);
      continue;
    }

    const resolved = resolveInvariantRef(workspace, ref);
    if (!resolved.inWorkspace) {
      errors.push(`INV_DECLARATION_OUT_OF_WORKSPACE: ${ref} is outside .spec/workspaces/${workspace}/orchestrator/invariants/`);
      continue;
    }
    if (!fs.existsSync(resolveRepoPathField(resolved.repoRelativePath))) {
      errors.push(`INV_DECLARATION_NOT_FOUND: ${ref} expected at ${resolved.repoRelativePath}`);
      continue;
    }
    candidateIds.push(resolved.id);
  }

  const malformedSupersessions = new Set(invalidSupersessionRefs(declarations));
  for (const declaration of declarations) {
    if (
      declaration.status === 'superseded' &&
      candidateIds.includes(declaration.id) &&
      (declaration.superseded_by === undefined || !candidateIds.includes(declaration.superseded_by))
    ) {
      malformedSupersessions.add(declaration.id);
    }
  }
  for (const ref of malformedSupersessions) {
    errors.push(`INV_INVALID_SUPERSESSION: ${ref}`);
  }

  const activeRefs = activeApplicableRefs(workspace, {
    phase: h.phase,
    skill: h.skill,
    scope: h.scope,
    phaseOrder: phaseContext.phaseOrder
  }, declarations);
  const releasedRefs = new Set(releasedBySupersession(activeRefs, candidateIds, declarations));
  for (const ref of activeRefs) {
    if (!candidateIds.includes(ref) && !releasedRefs.has(ref)) {
      const declaration = declarationById.get(ref);
      const sourcePath = declaration ? declaration.path : `.spec/workspaces/${workspace}/orchestrator/invariants/${ref}.md`;
      errors.push(`INV_MISSING_ACTIVE_REF: ${ref} from ${sourcePath}`);
    }
  }
}

const DATA_LED_PR_CAMPAIGN_BLUEPRINT = '.claude/workspaces/seo/blueprints/data-led-pr-campaign.md';
const DATA_LED_PR_CAMPAIGN_SKILL = 'dev-create-public-relations-campaign';
const DATA_LED_PR_RESEARCH_BUILD_ENTRY = 'research/research-build';
const DATA_LED_PR_RESEARCH_BUILD_REQUIRED_INPUTS: Array<{ key: string; description: string }> = [
  { key: 'angle_options_path', description: 'angle options reviewed at the checkpoint' },
  { key: 'selected_angle_path', description: 'operator-approved selected angle artifact' },
  { key: 'checkpoint_approval_log_path', description: 'manual checkpoint approval log' },
  { key: 'ideation_evidence_path', description: 'ChatGPT ideation browser evidence' }
];

function validateDataLedPrResearchBuildHandoff(
  h: HandoffObject,
  errors: string[],
  resolvedPhase: ParsedPhase | null,
  route: string | null
): void {
  if (h.mode !== 'blueprint' || h.skill !== DATA_LED_PR_CAMPAIGN_SKILL || !h.blueprint) {
    return;
  }
  if (!sameBlueprintIdentity(h.blueprint, DATA_LED_PR_CAMPAIGN_BLUEPRINT)) {
    return;
  }
  const entries = resolveRouteEntries(h.skill, resolvedPhase, route ?? undefined).entries;
  if (resolvedPhase?.name !== 'pr-research-build' && !entries.includes(DATA_LED_PR_RESEARCH_BUILD_ENTRY)) {
    return;
  }

  const inputs = h.inputs || {};
  for (const input of DATA_LED_PR_RESEARCH_BUILD_REQUIRED_INPUTS) {
    const value = inputs[input.key];
    if (value === undefined || value === null) {
      errors.push(`Missing required PCC-DLPR-003 input: ${input.key} (${input.description})`);
      continue;
    }

    const pathError = validatePathSecurity(value, input.key);
    if (pathError) {
      errors.push(pathError);
    }
  }
}

// ============================================================================
// Main Validator
// ============================================================================

function validateHandoffIdentity(h: HandoffObject, errors: string[]): void {
  if (typeof h.id !== 'string' || h.id.trim().length === 0) {
    errors.push('Missing id (required non-empty handoff identity)');
  } else if (h.id.length > HANDOFF_ID_MAX_LENGTH) {
    errors.push(`Handoff id exceeds ${HANDOFF_ID_MAX_LENGTH} characters`);
  } else if (CONTROL_CHARACTER_PATTERN.test(h.id)) {
    errors.push('Handoff id must not contain control characters');
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateHandoffEnvelope(handoff: unknown): HandoffValidationResult {
  if (!isRecord(handoff)) {
    return { valid: false, errors: ['Invalid handoff: not an object'], warnings: [] };
  }

  const errors: string[] = [];
  const h = handoff as HandoffObject;
  if (h.$schema !== 'handoff-v1') {
    errors.push(`Invalid or missing $schema (expected: handoff-v1, got: ${String(h.$schema)})`);
  }
  validateHandoffIdentity(h, errors);
  if (typeof h.skill !== 'string' || h.skill.trim() === '') {
    errors.push('Missing skill field (required for deterministic handoffs)');
  }
  if (!['blueprint', 'direct'].includes(String(h.mode))) {
    errors.push(`Invalid mode "${String(h.mode)}". Must be "blueprint" or "direct".`);
  }
  if (!isRecord(h.inputs)) {
    errors.push('Missing inputs object (required for deterministic handoffs)');
  }
  if (!isRecord(h.outputs)) {
    errors.push('Missing outputs object (required for deterministic handoffs)');
  }
  if (h.subroutines !== undefined) {
    errors.push('handoff-subroutines-removed: handoff.subroutines is no longer carried; blueprint phase route selects subroutines');
  }
  if (h.libraries !== undefined) {
    errors.push('handoff-libraries-removed: handoff.libraries is no longer carried; library selection comes from the skill contract');
  }
  if (isRecord(h.inputs) && (h.inputs as Record<string, unknown>).subroutines !== undefined) {
    errors.push('inputs-subroutines-removed: inputs.subroutines is not a dispatch field; subroutine selection comes from the blueprint phase route or handoff.route');
  }
  if (isRecord(h.outputs) && (h.outputs as Record<string, unknown>).deliverable_path !== undefined) {
    errors.push('handoff-deliverable-path-removed: outputs.deliverable_path is removed; use outputs.deliverable_dir');
  }
  if (isRecord(h.outputs) && (h.outputs as Record<string, unknown>).ownership !== undefined) {
    errors.push("handoff-ownership-removed: outputs.ownership is no longer carried; ownership resolves from the route's outputs_written contracts");
  }
  return { valid: errors.length === 0, errors, warnings: [] };
}

function validateHandoffSkillMatch(h: HandoffObject, invokedSkill: string | undefined, errors: string[]): void {
  if (typeof h.skill === 'string' && invokedSkill && h.skill.toLowerCase() !== invokedSkill.toLowerCase()) {
    errors.push(`Handoff skill mismatch: handoff declares ${h.skill} but invoking ${invokedSkill}`);
  }
}

function validateBatchOutputs(h: HandoffObject, errors: string[]): void {
  if (!Array.isArray(h.work?.items) || h.work.items.length === 0) {
    return;
  }
  if (!h.outputs?.deliverable_dir) {
    errors.push('work.items requires outputs.deliverable_dir (batch/multi-file output)');
  }
  const parallelMax = h.work?.parallel_max;
  if (typeof parallelMax === 'number') {
    let groups: { name?: unknown; model?: unknown; effort?: unknown; capacity?: unknown }[];
    try {
      const raw = fs.readFileSync(resolveInRepo('.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'), 'utf8');
      const parsed = JSON.parse(raw) as { groups?: unknown };
      groups = Array.isArray(parsed.groups) ? parsed.groups.filter(isRecord) : [];
    } catch {
      // Unreadable or invalid pool file disables the bound.
      return;
    }
    const pin = h.skill ? getSkillEffortPin(h.skill) : null;
    if (!pin) {
      errors.push(`unknown-batch-worker:${String(h.skill)}`);
      return;
    }
    const group = groups.find((g) => g.model === pin.model && g.effort === pin.effort);
    if (!group) {
      errors.push(`worker-pin-matches-no-group:${pin.model}/${pin.effort}`);
      return;
    }
    const capacity = group.capacity;
    if (typeof capacity === 'number' && parallelMax > capacity) {
      errors.push(`work.parallel_max ${parallelMax} exceeds group ${String(group.name)} capacity ${capacity}`);
    }
  }
}

export function getRequiredOutputKeys(handoff: Pick<HandoffObject, 'skill' | 'work'>): Array<'outputs.log_path' | 'outputs.deliverable_dir'> {
  const keys: Array<'outputs.log_path' | 'outputs.deliverable_dir'> = ['outputs.log_path'];
  const outputType = handoff.skill ? getSkillByName(handoff.skill)?.outputType : undefined;
  const needsDirForSkill = outputType !== 'log';
  const items = handoff.work?.items;
  const needsDirForBatch = Array.isArray(items) && items.length > 0;
  if (needsDirForSkill || needsDirForBatch) {
    keys.push('outputs.deliverable_dir');
  }
  return keys;
}

function validateHandoffOutputs(h: HandoffObject, errors: string[]): void {
  const required = getRequiredOutputKeys(h);
  if (required.includes('outputs.log_path') && !h.outputs?.log_path) {
    errors.push('Missing outputs.log_path (required for log enforcement)');
  }
  const logOnlySkill = h.skill ? getSkillByName(h.skill)?.outputType === 'log' : false;
  if (required.includes('outputs.deliverable_dir') && !h.outputs?.deliverable_dir && !logOnlySkill) {
    errors.push('Missing outputs.deliverable_dir (required unless the skill output-type is log)');
  }
  validateBatchOutputs(h, errors);
  validateBusinessPaths(h, errors);
  validateEditEvidence(h, errors);
  validateAmendDecisions(h, errors);
}

// edit_evidence.source_files (page-data-build-entry): a targeted apply round
// names the input source files its edits derive from (writer pages,
// composition files) so a derived page-data round cannot close with
// untraceable provenance. When outputs.edit_evidence is present, every entry
// carries source_files as an array of non-empty repo-relative forward-slash
// paths: no leading slash, no parent traversal, no backslashes. Shape
// validation only; path existence is not checked here.
function validateEditEvidence(h: HandoffObject, errors: string[]): void {
  const evidence: unknown = h.outputs?.edit_evidence;
  if (evidence === undefined) {
    return;
  }
  const entries: unknown[] = Array.isArray(evidence) ? evidence : [evidence];
  entries.forEach((entry: unknown, index: number): void => {
    const label = `outputs.edit_evidence[${index}]`;
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      errors.push(`handoff-edit-evidence-invalid: ${label} must be an object carrying source_files`);
      return;
    }
    const sourceFiles: unknown = (entry as Record<string, unknown>).source_files;
    if (!Array.isArray(sourceFiles)) {
      errors.push(`handoff-edit-evidence-invalid: ${label}.source_files must be an array of repo-relative forward-slash source paths`);
      return;
    }
    sourceFiles.forEach((file: unknown, fileIndex: number): void => {
      const fileLabel = `${label}.source_files[${fileIndex}]`;
      if (typeof file !== 'string' || file.trim() === '') {
        errors.push(`handoff-edit-evidence-invalid: ${fileLabel} must be a non-empty string`);
        return;
      }
      if (file.startsWith('/') || file.includes('\\') || file.split('/').includes('..')) {
        errors.push(`handoff-edit-evidence-invalid: ${fileLabel} must be a repo-relative forward-slash path without parent traversal: ${file}`);
      }
    });
  });
  validateEditEvidenceDeployList(h, entries, errors);
}

// Deploy-list cross-check (page-data-build-entry): when outputs carry both
// edit_evidence and affected_files, every evidence path must reach the deploy
// list or review deploy ships a build without the file the proof claims, and
// no source_files member may reach it because review deploy refuses paths
// outside the project root. Entries lacking paths or source_files arrays are
// already reported by the shape checks above, so they are skipped here rather
// than double-reported. Handoffs without outputs.affected_files (mockup
// refine) carry no deploy list, so nothing is added.
function validateEditEvidenceDeployList(h: HandoffObject, entries: unknown[], errors: string[]): void {
  const affectedFiles: unknown = h.outputs === undefined ? undefined : (h.outputs as Record<string, unknown>).affected_files;
  if (!Array.isArray(affectedFiles)) {
    return;
  }
  entries.forEach((entry: unknown, index: number): void => {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      return;
    }
    const label = `outputs.edit_evidence[${index}]`;
    const record = entry as Record<string, unknown>;
    if (Array.isArray(record.paths)) {
      record.paths.forEach((evidencePath: unknown, pathIndex: number): void => {
        if (typeof evidencePath !== 'string') {
          return;
        }
        if (!affectedFiles.includes(evidencePath)) {
          errors.push(`handoff-edit-evidence-invalid: ${label}.paths[${pathIndex}] "${evidencePath}" must appear in outputs.affected_files: the rewritten file never reaches the deploy list`);
        }
      });
    }
    if (Array.isArray(record.source_files)) {
      record.source_files.forEach((sourceFile: unknown, fileIndex: number): void => {
        if (typeof sourceFile !== 'string') {
          return;
        }
        if (affectedFiles.includes(sourceFile)) {
          errors.push(`handoff-edit-evidence-invalid: ${label}.source_files[${fileIndex}] "${sourceFile}" must not appear in outputs.affected_files: review deploy refuses paths outside the project root`);
        }
      });
    }
  });
}

// Amend items carry the operator's quoted decision; a blank words or date
// is refused here at dispatch. Unlisted paths and missing files are refused
// by the write gate, not here.
function validateAmendDecisions(h: HandoffObject, errors: string[]): void {
  if (h.skill !== BUSINESS_RECORD_AMEND_SKILL) {
    return;
  }
  const amends: unknown = h.inputs?.amends;
  if (!Array.isArray(amends)) {
    return;
  }
  amends.forEach((item: unknown, index: number): void => {
    const record: Record<string, unknown> | null = item !== null && typeof item === 'object' && !Array.isArray(item) ? item as Record<string, unknown> : null;
    const decision: unknown = record?.decision;
    const decRecord: Record<string, unknown> | null = decision !== null && typeof decision === 'object' && !Array.isArray(decision) ? decision as Record<string, unknown> : null;
    const words: unknown = decRecord?.words;
    const date: unknown = decRecord?.date;
    if (typeof words !== 'string' || words.trim() === '') {
      errors.push(`handoff-amend-decision-invalid: inputs.amends[${index}] decision.words must be a non-blank string`);
    }
    if (typeof date !== 'string' || date.trim() === '') {
      errors.push(`handoff-amend-decision-invalid: inputs.amends[${index}] decision.date must be a non-blank string`);
    }
  });
}

function validateBusinessPaths(h: HandoffObject, errors: string[]): void {
  const businessPaths: unknown = h.outputs?.business_paths;
  if (businessPaths === undefined) {
    return;
  }
  if (!Array.isArray(businessPaths)) {
    errors.push('handoff-business-path-invalid: outputs.business_paths must be an array of file paths');
    return;
  }
  const skill: string = h.skill ?? '';
  const produces = getSkillByName(skill)?.produces ?? null;
  businessPaths.forEach((entry: unknown, index: number): void => {
    const label = `outputs.business_paths[${index}] ${String(entry)}`;
    const classification = typeof entry === 'string' ? classifyDeclaredBusinessPath(entry, produces, skill) : 'invalid';
    if (classification === 'invalid') {
      errors.push(`handoff-business-path-invalid: ${label} is not a file inside /.spec/shared/business/ (from-client, root, directory and symlink paths are refused)`);
    } else if (classification === 'undeclared') {
      errors.push(`handoff-business-path-undeclared: ${label} is not in ${skill} produces`);
    }
  });
}

function validateBlueprintModeContext(h: HandoffObject, errors: string[]): void {
  if (h.mode === 'blueprint' && !h.blueprint) {
    errors.push('Blueprint mode requires blueprint field');
  }
  if (h.mode === 'blueprint' && !h.phase) {
    errors.push('Blueprint mode requires phase field');
  }
}

function validateUserConfirmation(h: HandoffObject, errors: string[]): void {
  const value: unknown = h.user_confirmation;
  if (value === undefined) {
    return;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    errors.push('user_confirmation must be an object when provided');
    return;
  }
  const confirmation = value as Record<string, unknown>;
  if (typeof confirmation.proceed !== 'boolean') {
    errors.push('user_confirmation.proceed must be a boolean when user_confirmation is provided');
  } else if (confirmation.confirmed_at !== undefined && typeof confirmation.confirmed_at !== 'string') {
    errors.push('user_confirmation.confirmed_at must be a string when provided');
  }
}

function validateObjective(h: HandoffObject, errors: string[], warnings: string[]): void {
  const objectiveMissing = !h.objective || typeof h.objective !== 'string' || h.objective.trim() === '';
  if (h.mode === 'blueprint' && objectiveMissing) {
    errors.push('Blueprint mode requires a non-empty objective field');
  } else if (h.mode !== 'blueprint' && h.objective !== undefined && objectiveMissing) {
    warnings.push('objective field is present but empty — consider providing a meaningful objective or omitting it');
  }
}

function describeSkillRoutes(routes: Record<string, string[]>): string {
  return Object.entries(routes)
    .map(([name, subs]) => `${name} (${subs.join(', ')})`)
    .join(', ');
}

function validateRouteContracts(
  h: HandoffObject,
  phaseContext: HandoffPhaseContext,
  errors: string[]
): { route: string | null; phase: ParsedPhase | null } {
  const phase = resolveBlueprintPhase({ handoff: h, phaseContext, errors });
  const skill = h.skill ? getSkillByName(h.skill) : null;
  if (h.route !== undefined && (typeof h.route !== 'string' || h.route.trim() === '')) {
    errors.push('handoff-route-invalid: route must be a non-empty string naming a key in the skill routes map');
  }
  const override = typeof h.route === 'string' && h.route.trim() !== '' ? h.route : undefined;
  const requiresRoute = skill !== null && !skill.batch && skill.routes !== null && Object.keys(skill.routes).length > 0;
  const phaseRoute = phase === null ? undefined : phaseRouteForSkill(phase, h.skill ?? '');
  if (phase && phaseRoute === undefined && requiresRoute && skill) {
    errors.push(`phase-route-required: phase ${phase.name} declares no route for ${skill.name}; set route: on the phase (routes: ${describeSkillRoutes(skill.routes ?? {})})`);
  } else if (!h.blueprint && override === undefined && requiresRoute && skill) {
    errors.push(`direct-route-required: handoff declares no blueprint and no route; skill ${skill.name} requires a route naming one of: ${describeSkillRoutes(skill.routes ?? {})}`);
  }
  if (h.mode === 'blueprint' && !phase) {
    return { route: null, phase };
  }

  const { route, entries } = resolveRouteEntries(h.skill ?? '', phase, override);
  if (skill?.routes && route !== null && !(route in skill.routes)) {
    errors.push(`phase-route-unknown: route ${route} is not declared in ${skill.name} routes (declared: ${Object.keys(skill.routes).join(', ')})`);
  }
  if (
    h.skill === 'dev-build-astro'
    && route === 'data-extraction-prep'
    && typeof h.inputs?.offer_slug === 'string'
    && h.inputs.offer_slug.trim() !== ''
  ) {
    errors.push('offer-route-required: inputs.offer_slug is bound but route data-extraction-prep does not reserve offers; use route offer-data-extraction-prep');
  }
  validateSubroutineOutputParity(h, entries, errors);
  return { route, phase };
}

function validateSkippedPhases(
  h: HandoffObject,
  phaseContext: HandoffPhaseContext,
  resolvedPhase: ParsedPhase | null,
  errors: string[]
): void {
  if (h.skipped_phases === undefined) {
    return;
  }
  if (h.mode !== 'blueprint') {
    errors.push('skipped-phases-invalid: skipped_phases is only valid in blueprint mode');
    return;
  }
  if (!phaseContext.phases || !resolvedPhase) {
    return;
  }
  if (!Array.isArray(h.skipped_phases) || h.skipped_phases.some((name) => typeof name !== 'string' || name.trim() === '')) {
    errors.push('skipped-phases-invalid: skipped_phases must be an array of non-empty phase name strings');
    return;
  }
  const targetIndex = phaseContext.phases.indexOf(resolvedPhase);
  for (const name of h.skipped_phases) {
    const index = phaseContext.phases.findIndex((phase) => phase.name === name);
    if (index === -1) {
      errors.push(`skipped-phase-unknown: ${name} is not a phase in the active blueprint`);
    } else if (index >= targetIndex) {
      errors.push(`skipped-phase-not-prior: ${name} does not precede phase ${resolvedPhase.name}`);
    }
  }
}

function validateRequiredDeltaItems(value: unknown, errors: string[]): void {
  if (!Array.isArray(value) || value.length === 0) {
    errors.push('delta.items_in_scope must be a non-empty array');
    return;
  }
  value.forEach((item, index) => {
    if (typeof item !== 'string' || item.trim() === '') {
      errors.push(`delta.items_in_scope[${index}] must be a non-empty string`);
    }
  });
}

function validateDeltaContextSources(value: unknown, errors: string[]): void {
  if (value === undefined) {
    return;
  }
  if (!Array.isArray(value)) {
    errors.push('delta.context_sources must be an array when provided');
    return;
  }
  if (value.length === 0) {
    errors.push('delta.context_sources must be non-empty when provided');
    return;
  }
  value.forEach((item, index) => {
    if (typeof item !== 'string' || item.trim() === '') {
      errors.push(`delta.context_sources[${index}] must be a non-empty string`);
    }
  });
}

function validateDeltaAuthority(delta: NonNullable<HandoffObject['delta']>, errors: string[]): void {
  if (delta.enabled !== true) {
    errors.push('delta.enabled must be true when delta object is present');
  }
  if (!delta.reason || !VALID_DELTA_REASONS.includes(delta.reason)) {
    errors.push(`delta.reason must be one of [${VALID_DELTA_REASONS.join(', ')}], got: ${delta.reason || 'undefined'}`);
  }
  if (!delta.base_handoff_id || typeof delta.base_handoff_id !== 'string' || delta.base_handoff_id.trim() === '') {
    errors.push('delta.base_handoff_id is required and must be a non-empty string');
  }
}

function validateDeltaScope(delta: NonNullable<HandoffObject['delta']>, errors: string[]): void {
  validateRequiredDeltaItems(delta.items_in_scope, errors);
  if (delta.items_excluded !== undefined && !Array.isArray(delta.items_excluded)) {
    errors.push('delta.items_excluded must be an array when provided');
  }
}

function validateDeltaMetadata(delta: NonNullable<HandoffObject['delta']>, errors: string[]): void {
  if (!delta.apply_to || typeof delta.apply_to !== 'string' || delta.apply_to.trim() === '') {
    errors.push('delta.apply_to is required and must be a non-empty string');
  }
  if (!delta.selection_reason || typeof delta.selection_reason !== 'string' || delta.selection_reason.trim() === '') {
    errors.push('delta.selection_reason is required and must be a non-empty string');
  }
  if (!delta.generated_at || typeof delta.generated_at !== 'string') {
    errors.push('delta.generated_at is required and must be an ISO timestamp string');
  } else if (isNaN(Date.parse(delta.generated_at))) {
    errors.push('delta.generated_at must be a valid ISO timestamp');
  }
  validateDeltaContextSources(delta.context_sources, errors);
}

function validateDelta(h: HandoffObject, errors: string[]): void {
  if (!h.delta) {
    return;
  }
  validateDeltaAuthority(h.delta, errors);
  validateDeltaScope(h.delta, errors);
  validateDeltaMetadata(h.delta, errors);
}

export function validateOutputPaths(h: HandoffObject, errors: string[], warnings: string[]): void {
  const scratchDir: string | undefined = h.outputs?.scratch_dir;
  if (scratchDir !== undefined && normalizeBatchScratchDir(scratchDir) === null) {
    errors.push(`outputs.scratch_dir must be a repo-relative path strictly under ${BATCH_SCRATCH_ROOT}/`);
  }

  const outputPaths: Array<{ key: string; value: string | undefined }> = [
    { key: 'log_path', value: h.outputs?.log_path },
    { key: 'deliverable_dir', value: h.outputs?.deliverable_dir }
  ];
  for (const { key, value } of outputPaths) {
    if (!value) {
      continue;
    }
    const pathError = validatePathSecurity(value, `outputs.${key}`);
    const policyError = pathError || validateOutputPathPolicy(value, `outputs.${key}`);
    if (policyError) {
      errors.push(policyError);
      continue;
    }
    if (key === 'log_path' && value.endsWith('.md')) {
      const normalized = normalizeSpecPath(value);
      if (normalized !== null) {
        const judge = validateSpecPath(value);
        if (!judge.allowed) {
          const judgeWorkspace = activeWorkspace() ?? packageWorkspaceOf(normalized);
          const expected = skillLogPath(h.skill as string, judgeWorkspace, h.id);
          errors.push(
            `outputs.log_path must satisfy the spec path rules: ${judge.message}`
            + (expected === null ? '' : ` (expected outputs.log_path: ${expected})`)
          );
          continue;
        }
      }
    }
    try {
      const parentDir = path.dirname(resolveRepoPathField(value));
      if (!fs.existsSync(parentDir)) {
        warnings.push(`Output path outputs.${key} parent directory does not exist: ${path.dirname(value)}`);
      }
    } catch {
      // Resolve failure is not blocking
    }
  }
}

function manifestShapeError(manifest: InputManifest, skill: string): string | null {
  if (typeof manifest !== 'object') return `Malformed manifest for ${skill}: expected object, got ${typeof manifest}`;
  if (manifest.required && !Array.isArray(manifest.required)) return `Malformed manifest for ${skill}: 'required' must be an array`;
  if (manifest.optional && !Array.isArray(manifest.optional)) return `Malformed manifest for ${skill}: 'optional' must be an array`;
  if (manifest.variants && !Array.isArray(manifest.variants)) return `Malformed manifest for ${skill}: 'variants' must be an array`;
  if (manifest.one_of && !Array.isArray(manifest.one_of)) return `Malformed manifest for ${skill}: 'one_of' must be an array`;
  return null;
}

interface ValidationMessages {
  errors: string[];
  warnings: string[];
}

function validateManifestInputs(
  h: HandoffObject,
  receiving: ReceivingManifest,
  route: string | null,
  messages: ValidationMessages
): void {
  const { errors, warnings } = messages;
  if (receiving.kind === 'none' || !h.skill) {
    return;
  }
  const { manifest, file } = receiving;
  try {
    const shapeError = manifestShapeError(manifest, h.skill);
    const structureErrors = shapeError ? [shapeError] : validateManifestStructure(manifest, h.skill);
    if (structureErrors.length > 0) {
      errors.push(...structureErrors);
      return;
    }
    errors.push(...validateInputsAgainstManifest(h, manifest, warnings));
    errors.push(...validateOneOfGroups(h, manifest));
  } catch (error) {
    throw new ReceivingContractError(h.skill, route ?? 'none', file, (error as Error).message);
  }
}

function validateBusinessDataPath(h: HandoffObject, errors: string[], warnings: string[]): void {
  if (!h.skill || !h.inputs || BUSINESS_DATA_EXEMPT_PREFIXES.some((prefix) => h.skill!.startsWith(prefix))) {
    return;
  }
  if (!h.inputs.business_data_path) {
    warnings.push('Missing framework input: business_data_path (.spec/shared/business/) — orchestrator should always include this');
    return;
  }
  const normalized = normalizeRepoRelativePath(String(h.inputs.business_data_path));
  if (normalized !== normalizeRepoRelativePath('.spec/shared/business/')) {
    errors.push(`Invalid business_data_path value: "${h.inputs.business_data_path}" — must target the repo-root ".spec/shared/business/" directory`);
  }
}

/**
 * Business binding check for write-content unit dispatches: when the handoff
 * carries inputs.unit_spec_path, the unit spec is the declared owner of
 * inputs.business.* values. Unreadable spec fails closed; required business
 * keys must be resolved (non-empty, non-token) per write-content/kit/contracts.md.
 */
function validateBusinessBindings(h: HandoffObject, errors: string[]): void {
  if (h.skill !== 'write-content' || !h.inputs) {
    return;
  }
  const specPath = h.inputs.unit_spec_path;
  if (typeof specPath !== 'string' || specPath.trim() === '') {
    return;
  }

  let spec: unknown;
  try {
    spec = loadYaml(fs.readFileSync(resolveRepoPathField(specPath), 'utf8'));
  } catch (error) {
    errors.push(`Invalid unit_spec_path value: "${specPath}" — spec unreadable: ${(error as Error).message}`);
    return;
  }

  const business = isRecord(spec) && isRecord(spec.inputs)
    ? spec.inputs.business
    : undefined;
  const name = isRecord(business) ? business.name : undefined;
  if (typeof name !== 'string' || name.trim() === '' || UNRESOLVED_BINDING_PATTERN.test(name)) {
    errors.push(`inputs.business.name: required business binding is unresolved in unit spec "${specPath}" (got ${JSON.stringify(name)})`);
  }

  const unitType = isRecord(spec) ? spec.unit_type : undefined;
  if (typeof unitType === 'string' && USPS_REQUIRED_UNIT_TYPES.has(unitType)) {
    const usps = isRecord(business) ? business.usps : undefined;
    const resolved =
      Array.isArray(usps) &&
      usps.length > 0 &&
      usps.every((usp) => typeof usp === 'string' && usp.trim() !== '' && !UNRESOLVED_BINDING_PATTERN.test(usp));
    if (!resolved) {
      errors.push(`inputs.business.usps: required business binding is unresolved in unit spec "${specPath}" (got ${JSON.stringify(usps)})`);
    }
  }
}

/**
 * Validate a handoff object against the handoff-v1 schema
 */
function validateHandoffSchema(
  handoff: unknown,
  invokedSkill?: string,
  context: HandoffValidationContext = createHandoffValidationContext()
): HandoffValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const envelopeResult = validateHandoffEnvelope(handoff);

  if (!isRecord(handoff)) {
    return envelopeResult;
  }

  const h = handoff as HandoffObject;
  errors.push(...envelopeResult.errors);
  if (isRecord(h.inputs)) {
    for (const [key, value] of Object.entries(h.inputs)) {
      const error = validateNoFillInputValue(value, key);
      if (error) errors.push(error);
    }
  }
  const phaseContext = resolveHandoffPhaseContext(h, errors, context);
  validateHandoffSkillMatch(h, invokedSkill, errors);
  if (isRecord(h.outputs)) {
    validateHandoffOutputs(h, errors);
  }
  validateBlueprintModeContext(h, errors);
  validateUserConfirmation(h, errors);
  validateObjective(h, errors, warnings);
  const { route, phase: resolvedPhase } = validateRouteContracts(h, phaseContext, errors);
  validateSkippedPhases(h, phaseContext, resolvedPhase, errors);

  validateDelta(h, errors);
  validateOutputPaths(h, errors, warnings);
  validateDataLedPrResearchBuildHandoff(h, errors, resolvedPhase, route);
  validateOperatorInvariantPropagation({ handoff: h, phaseContext, errors, context });
  try {
    validateManifestInputs(h, resolveReceivingManifest(h.skill ?? '', route), route, { errors, warnings });
  } catch (error) {
    if (!(error instanceof ReceivingContractError)) throw error;
    errors.push(error.message);
  }
  validateBusinessDataPath(h, errors, warnings);
  validateBusinessBindings(h, errors);

  // Dispatch-time fit: build the same context the page lines inject and refuse it
  // when it cannot be built or does not fit the page budget. Skips when the file is
  // absent at the resolved path (normalize never produced it; the build would only
  // echo 'handoff file missing'), when the builder reads a different .claude tree
  // than this process's CLAUDE_PROJECT_DIR, or when the skill is not present at the
  // builder's anchor (a real dispatch cannot name a skill the repo does not ship).
  const fitSkill = context.deliverySkill ?? invokedSkill ?? h.skill ?? '';
  const fitTarget = SLOT_NAME.test(fitSkill) ? h.skill ?? '' : fitSkill;
  if (
    errors.length === 0 &&
    context.handoffPath &&
    buildSeesProjectDir(process.env.CLAUDE_PROJECT_DIR) &&
    fs.existsSync(resolveHandoffPath(context.handoffPath)) &&
    skillBuildable(fitTarget)
  ) {
    const build = SLOT_NAME.test(fitSkill)
      ? buildSlotRender(fitSkill, context.handoffPath)
      : buildContext({ skillName: fitSkill, handoffPath: context.handoffPath });
    if (build.status === 'fail') {
      errors.push(build.reason);
    } else {
      for (const failure of checkFit({
        skill: fitSkill,
        route: build.routeName,
        batch: build.batchName,
        handoffText: build.handoffText,
        text: build.text
      })) {
        errors.push(formatRefusal(failure));
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

export {
  resolveRouteEntries,
  activeManifestEntries,
  createHandoffValidationContext,
  ReceivingContractError,
  resolveReceivingManifest,
  resolveSubroutinePath,
  subroutineFileExists,
  validateHandoffSchema,
  validateHandoffEnvelope,
  validateNoFillInputValue,
  validateOneOfGroups,
  validateManifestStructure
};
