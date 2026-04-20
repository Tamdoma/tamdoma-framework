/**
 * HANDOFF SCHEMA VALIDATOR (handoff-v1)
 *
 * Validates required fields for deterministic Skill/Task execution.
 * Used by both Task and Skill hooks when a handoff JSON is provided.
 *
 * Enhanced with input manifest validation:
 * - Required input enforcement from skill frontmatter manifest
 * - Variant-based conditional input validation
 * - Path security hardening (traversal, absolute paths, repo-relative)
 */

import * as fs from 'fs';
import * as path from 'path';
import { getSkillByName, getSkillInputs } from '../infrastructure/skill-registry';
import {
  normalizePath as normalizeRepoPath,
  resolveInClaude,
  resolveInRepo,
  workspaceSpecRelative
} from '../infrastructure/paths';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import type { InputManifest, ManifestEntry, ManifestVariant, OneOfGroup } from '../types/contracts';

// ============================================================================
// Subroutine Input Loading
// ============================================================================

function resolveSubroutinePath(skillName: string, subroutineId: string): string {
  return resolveInClaude('skills', skillName, 'subroutines', `${subroutineId}.md`);
}

function subroutineFileExists(skillName: string, subroutineId: string): boolean {
  return fs.existsSync(resolveSubroutinePath(skillName, subroutineId));
}

/**
 * Load a subroutine inputs manifest from YAML frontmatter.
 * Returns null if the file doesn't exist, has no frontmatter, or has no inputs block.
 */
function loadSubroutineInputs(skillName: string, subroutineId: string): InputManifest | null {
  const subroutinePath = resolveSubroutinePath(skillName, subroutineId);

  if (!fs.existsSync(subroutinePath)) {
    return null;
  }

  try {
    const content = fs.readFileSync(subroutinePath, 'utf8');
    const fm = extractFrontmatter(content);
    if (!fm) return null;

    if (isFrontmatterError(fm)) {
      console.warn(`[validate-handoff-schema] Could not parse subroutine frontmatter for ${skillName}/${subroutineId}: ${fm._error}`);
      return null;
    }

    const inputs = fm.inputs;
    if (!inputs || typeof inputs !== 'object') return null;

    return inputs as InputManifest;
  } catch (e) {
    console.warn(`[validate-handoff-schema] Could not load subroutine inputs for ${skillName}/${subroutineId}: ${(e as Error).message}`);
    return null;
  }
}

interface HandoffObject {
  $schema?: string;
  skill?: string;
  mode?: string;
  objective?: string;
  subroutine?: string;
  blueprint?: string;
  phase?: string;
  inputs?: Record<string, unknown>;
  outputs?: {
    log_path?: string;
    deliverable_path?: string;
    deliverable_dir?: string;
    ownership?: string;
  };
  work?: {
    items?: unknown[];
  };
  user_confirmation?: {
    proceed?: boolean;
  };
  delta?: {
    enabled?: boolean;
    reason?: string;
    base_handoff_id?: string;
    revision_id?: string | null;
    items_in_scope?: unknown;
    items_excluded?: unknown;
    apply_to?: string;
    selection_reason?: string;
    generated_at?: string;
    context_sources?: unknown;
  };
  verified_inputs?: string[];
  [key: string]: unknown;
}

interface HandoffValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// ============================================================================
// Constants
// ============================================================================

/** Allowed types for manifest entries */
const ALLOWED_TYPES: string[] = ['string', 'path', 'boolean', 'number', 'array', 'enum', 'object'];

/** Allowed one_of modes */
const ALLOWED_ONE_OF_MODES: string[] = ['any_of', 'exactly_one'];

const NO_FILL_VALUE_PATTERNS: RegExp[] = [
  /^\s*tbd\s*$/i,
  /^\s*todo\s*$/i,
  /^\s*placeholder\s*$/i,
  /^\s*lorem ipsum\s*$/i,
  /^\s*\[todo:[^\]]+\]\s*$/i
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

function getCanonicalSubroutineId(
  handoff: HandoffObject,
  warnings: string[],
  errors: string[]
): string | null {
  const topLevel = typeof handoff.subroutine === 'string' && handoff.subroutine.trim() !== ''
    ? handoff.subroutine.trim()
    : null;
  const mirrorRaw = handoff.inputs && typeof handoff.inputs.subroutine === 'string'
    ? handoff.inputs.subroutine
    : null;
  const mirror = mirrorRaw && mirrorRaw.trim() !== '' ? mirrorRaw : null;

  if (topLevel && mirror && topLevel !== mirror) {
    errors.push(`Subroutine mismatch: handoff.subroutine "${topLevel}" and inputs.subroutine "${mirror}" differ`);
  }

  if (!topLevel && mirror) {
    warnings.push('inputs.subroutine is accepted as a backward-compatibility mirror, but top-level handoff.subroutine is canonical');
  }

  return topLevel || mirror;
}

// ============================================================================
// Path Security
// ============================================================================

function getWorkspaceSpecPrefixes(): string[] {
  const relativePath = workspaceSpecRelative();
  return relativePath !== '.spec' ? [`/${relativePath}/`, `${relativePath}/`] : [];
}

function normalizeRepoRelativePath(value: string): string {
  return normalizeRepoPath(value).replace(/^\/+/, '').replace(/\/+$/, '');
}

/**
 * Validate path input security
 * Rejects traversal attacks, absolute Windows paths, UNC paths, and sensitive paths
 *
 * @param inputPath - The path to validate
 * @param key - Input key name (for error messages)
 * @returns Error message or null if valid
 */
function validatePathSecurity(inputPath: unknown, key: string): string | null {
  if (typeof inputPath !== 'string') {
    return `Invalid path for input ${key}: expected string, got ${typeof inputPath}`;
  }

  // Reject empty paths
  if (inputPath.trim() === '') {
    return `Invalid path for input ${key}: path cannot be empty`;
  }

  // Reject traversal attempts
  if (inputPath.includes('..')) {
    return `Invalid path for input ${key}: path traversal (..) not allowed`;
  }

  // Reject absolute Windows paths (C:\, D:\, etc.)
  if (/^[A-Za-z]:[/\\]/.test(inputPath)) {
    return `Invalid path for input ${key}: absolute Windows paths not allowed`;
  }

  // Reject UNC paths (\\server\share, //server/share)
  if (/^[/\\]{2}/.test(inputPath)) {
    return `Invalid path for input ${key}: UNC paths not allowed`;
  }

  // Reject sensitive paths (.git, .env, credentials, etc.)
  const sensitivePatterns: RegExp[] = [
    /^\.git([/\\]|$)/i,      // .git or .git/anything
    /[/\\]\.git([/\\]|$)/i,  // any/.git or any/.git/anything
    /^\.env/i,               // .env, .env.local, etc.
    /credentials/i,          // any path with credentials
    /secrets?[/\\]/i         // secrets/ or secret/
  ];
  for (const pattern of sensitivePatterns) {
    if (pattern.test(inputPath)) {
      return `Invalid path for input ${key}: access to sensitive paths not allowed`;
    }
  }

  // Validate repo-relative paths
  // Must start with: /.spec/, .spec/, /.claude/, .claude/, /.temp/, .temp/, or be clearly relative
  const validPrefixes: string[] = [
    '/.spec/', '.spec/',
    '/.claude/', '.claude/',
    '/.temp/', '.temp/',
    './',
    ...getWorkspaceSpecPrefixes()
  ];
  const isValidPrefix: boolean = validPrefixes.some(prefix => inputPath.startsWith(prefix));

  // Relative path check: single dot, or starts with alphanumeric/underscore (no leading slash or drive letter)
  const isRelative: boolean = inputPath === '.' || /^[a-zA-Z0-9_]/.test(inputPath);

  if (!isValidPrefix && !isRelative) {
    return `Invalid path for input ${key}: must be repo-relative (start with /.spec/, .spec/, /.claude/, .claude/, /.temp/, .temp/, or relative path)`;
  }

  return null;
}

/**
 * Validate output path policy
 * Outputs must target artifact destinations only (/.spec/ or /.temp/).
 * This is stricter than input path validation which also allows /.claude/.
 *
 * @param outputPath - The output path to validate
 * @param key - Output key name (for error messages)
 * @returns Error message or null if valid
 */
function validateOutputPathPolicy(outputPath: string, key: string): string | null {
  const allowedOutputPrefixes: string[] = [
    '/.spec/', '.spec/',
    '/.temp/', '.temp/',
    ...getWorkspaceSpecPrefixes()
  ];
  const hasAllowedPrefix: boolean = allowedOutputPrefixes.some(prefix => outputPath.startsWith(prefix));

  if (!hasAllowedPrefix) {
    return `Invalid output path for ${key}: outputs must target /.spec/ or /.temp/ directories, got: ${outputPath}`;
  }

  return null;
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
function validateManifestEntry(entry: unknown, context: string): string | null {
  if (!entry || typeof entry !== 'object') {
    return `Malformed manifest entry at ${context}: expected object`;
  }
  const e = entry as Record<string, unknown>;
  if (!e.key || typeof e.key !== 'string' || (e.key as string).trim() === '') {
    return `Malformed manifest entry at ${context}: 'key' must be a non-empty string`;
  }
  if (!e.type || typeof e.type !== 'string') {
    return `Malformed manifest entry at ${context}: 'type' must be a string`;
  }
  if (!ALLOWED_TYPES.includes(e.type as string)) {
    return `Malformed manifest entry at ${context}: 'type' must be one of [${ALLOWED_TYPES.join(', ')}], got '${e.type}'`;
  }
  if (e.type === 'enum' && (!e.values || !Array.isArray(e.values))) {
    return `Malformed manifest entry at ${context}: enum type requires 'values' array`;
  }
  if (e.type === 'array' && e.items_type !== undefined) {
    if (typeof e.items_type !== 'string' || !['path', 'string'].includes(e.items_type as string)) {
      return `Malformed manifest entry at ${context}: array type 'items_type' must be 'path' or 'string' when provided`;
    }
  }
  if (e.source !== undefined && e.source !== 'deliverable') {
    return `Malformed manifest entry at ${context}: 'source' must be 'deliverable' when provided, got '${e.source}'`;
  }
  return null;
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
function isPresentValue(value: unknown, typeHint: string | undefined): boolean {
  // Presence semantics:
  // - boolean: true
  // - string/path/enum: non-empty string
  // - array: length > 0
  // - object: non-null object (not array)
  // - unknown: reasonable fallback based on runtime value type

  if (typeHint === 'boolean') return value === true;
  if (typeHint === 'number') return typeof value === 'number' && Number.isFinite(value);
  if (typeHint === 'string' || typeHint === 'path' || typeHint === 'enum') {
    return typeof value === 'string' && value.trim() !== '';
  }
  if (typeHint === 'array') return Array.isArray(value) && value.length > 0;
  if (typeHint === 'object') return typeof value === 'object' && value !== null && !Array.isArray(value);

  if (value === true) return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return value !== null && !Array.isArray(value);

  return false;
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
    }
  }

  return errors;
}

// ============================================================================
// Input Manifest Validation
// ============================================================================

/**
 * Validate inputs against skill manifest
 *
 * @param handoff - The handoff object
 * @param manifest - The skill's input manifest { required, optional, variants }
 * @param warningsOut - Optional array to collect non-blocking warnings
 * @returns Array of error messages
 */
function validateInputsAgainstManifest(handoff: HandoffObject, manifest: InputManifest, warningsOut?: string[]): string[] {
  const errors: string[] = [];
  const inputs: Record<string, unknown> = handoff.inputs || {};

  // Collect all required inputs (base + active variants)
  const requiredInputs: ManifestEntry[] = [...(manifest.required || [])];

  // Check variants - add their required inputs if conditions match
  if (manifest.variants && Array.isArray(manifest.variants)) {
    // Warn if blueprint-mode handoff omits blueprint but variants reference it
    const hasBlueprintVariant = manifest.variants.some(
      (v: any) => v.when && ('blueprint' in v.when)
    );
    if (hasBlueprintVariant && handoff.mode === 'blueprint' && !handoff.blueprint && warningsOut) {
      warningsOut.push('Blueprint field missing from blueprint-mode handoff; variant-required inputs cannot be evaluated');
    }

    for (const variant of manifest.variants) {
      if (!variant.when || !variant.required) continue;

      // Check if variant condition matches
      // Conditions can reference inputs.* fields OR top-level handoff fields (blueprint, mode, etc.)
      const conditionMet: boolean = Object.entries(variant.when).every(([key, value]) => {
        // Check inputs first, then top-level handoff fields
        const resolved = inputs[key] !== undefined ? inputs[key] : (handoff as Record<string, unknown>)[key];
        // Support array-valued conditions (e.g., blueprint: ["a", "b"] matches if resolved is in the array)
        if (Array.isArray(value)) {
          return value.includes(resolved);
        }
        return resolved === value;
      });

      if (conditionMet) {
        requiredInputs.push(...variant.required);
      }
    }
  }

  // Validate each required input
  for (const input of requiredInputs) {
    const key: string = input.key;
    const type: string = input.type;
    const value: unknown = inputs[key];

    // Check existence
    if (value === undefined || value === null) {
      const description: string = input.description ? ` (${input.description})` : '';
      errors.push(`Missing required input: ${key}${description}`);
      continue;
    }

    const noFillError = validateNoFillInputValue(value, key);
    if (noFillError) {
      errors.push(noFillError);
      continue;
    }

    // Type-specific validation
    if (type === 'path') {
      const pathError = validatePathSecurity(value, key);
      if (pathError) {
        errors.push(pathError);
      } else if (typeof value === 'string') {
        // Path security passed — check file existence (blocking)
        try {
          const resolved = resolveInRepo(value.replace(/^\//, ''));
          if (!fs.existsSync(resolved)) {
            errors.push(`Input path "${key}" references non-existent file: ${value}`);
          }
        } catch {
          errors.push(`Input path "${key}" could not be resolved: ${value}`);
        }
      }
    } else if (type === 'string') {
      // String must be non-empty
      if (typeof value !== 'string') {
        errors.push(`Invalid type for input ${key}: expected string, got ${typeof value}`);
      } else if (value.trim() === '') {
        errors.push(`Invalid value for input ${key}: string cannot be empty`);
      }
    } else if (type === 'boolean') {
      if (typeof value !== 'boolean') {
        errors.push(`Invalid type for input ${key}: expected boolean, got ${typeof value}`);
      }
    } else if (type === 'number') {
      if (typeof value !== 'number') {
        errors.push(`Invalid type for input ${key}: expected number, got ${typeof value}`);
      } else if (!Number.isFinite(value)) {
        errors.push(`Invalid value for input ${key}: number must be finite`);
      }
    } else if (type === 'array') {
      if (!Array.isArray(value)) {
        errors.push(`Invalid type for input ${key}: expected array, got ${typeof value}`);
      } else if (input.items_type === 'path') {
        for (let i = 0; i < value.length; i++) {
          const pathError = validatePathSecurity(value[i], `${key}[${i}]`);
          if (pathError) {
            errors.push(pathError);
          } else if (typeof value[i] === 'string') {
            try {
              const resolved = resolveInRepo((value[i] as string).replace(/^\//, ''));
              if (!fs.existsSync(resolved)) {
                errors.push(`Input path "${key}[${i}]" references non-existent file: ${value[i]}`);
              }
            } catch {
              errors.push(`Input path "${key}[${i}]" could not be resolved: ${value[i]}`);
            }
          }
        }
      } else if (input.items_type === 'string') {
        for (let i = 0; i < value.length; i++) {
          const v = value[i];
          if (typeof v !== 'string' || v.trim() === '') {
            errors.push(`Invalid value for input ${key}[${i}]: expected non-empty string`);
          }
        }
      }
    } else if (type === 'enum' && input.values) {
      if (!input.values.includes(value as string)) {
        errors.push(`Invalid value for input ${key}: expected one of [${input.values.join(', ')}], got ${value}`);
      }
    } else if (type === 'object') {
      // Object type: existence check only (no deep validation)
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        errors.push(`Invalid type for input ${key}: expected object, got ${Array.isArray(value) ? 'array' : typeof value}`);
      }
    }
    // Unknown types: skip validation (forward compatibility)
  }

  return errors;
}

// ============================================================================
// Verified Inputs Enforcement
// ============================================================================

/**
 * Determine whether a manifest entry requires listing in verified_inputs.
 * Covers both type: path entries and source: deliverable entries.
 */
function requiresVerification(entry: ManifestEntry): boolean {
  return entry.type === 'path' || entry.source === 'deliverable';
}

/**
 * Validate the verified_inputs field on a handoff.
 *
 * Structural checks (array type, non-empty strings) always run.
 * Enforcement checks cross-reference against the manifest when available:
 * - Required entries that requiresVerification() → must be listed
 * - Optional/variant entries that requiresVerification() → must be listed when present in inputs
 *
 * @param h - The handoff object
 * @param manifest - Optional pre-loaded manifest (if null, loaded from registry via h.skill)
 * @param errors - Array to collect blocking errors
 * @param warnings - Array to collect non-blocking warnings
 */
function validateVerifiedInputs(
  h: HandoffObject,
  manifest: InputManifest | null | undefined,
  errors: string[],
  warnings: string[]
): void {
  // When verified_inputs is present, run structural checks
  if (h.verified_inputs !== undefined) {
    // Structural: must be array
    if (!Array.isArray(h.verified_inputs)) {
      errors.push('verified_inputs must be an array of input key strings when provided');
      return;
    }

    // Structural: each element must be non-empty string
    for (let i = 0; i < h.verified_inputs.length; i++) {
      if (typeof h.verified_inputs[i] !== 'string' || (h.verified_inputs[i] as string).trim() === '') {
        errors.push(`verified_inputs[${i}] must be a non-empty string`);
      }
    }

    // Cross-check: every verified_inputs key should exist in h.inputs
    if (h.inputs) {
      for (const key of h.verified_inputs) {
        if (typeof key === 'string' && !(key in h.inputs)) {
          warnings.push(`verified_inputs references key "${key}" which is not present in inputs`);
        }
      }
    }
  }

  // Resolve manifest if not provided
  let resolvedManifest = manifest;
  if (resolvedManifest === undefined) {
    if (h.skill) {
      try {
        resolvedManifest = getSkillInputs(h.skill) as InputManifest | null;
      } catch {
        // Registry unavailable — skip enforcement
        return;
      }
    }
  }

  if (!resolvedManifest) return;

  // Check if manifest has any entries requiring verification
  function manifestHasVerifiableEntries(m: InputManifest): boolean {
    if (Array.isArray(m.required)) {
      for (const entry of m.required) {
        if (entry && requiresVerification(entry)) return true;
      }
    }
    if (Array.isArray(m.optional)) {
      for (const entry of m.optional) {
        if (entry && requiresVerification(entry)) return true;
      }
    }
    if (Array.isArray(m.variants)) {
      for (const variant of m.variants) {
        if (variant && Array.isArray(variant.required)) {
          for (const entry of variant.required) {
            if (entry && requiresVerification(entry)) return true;
          }
        }
      }
    }
    return false;
  }

  // If verified_inputs is missing but manifest has verifiable entries, require it
  if (h.verified_inputs === undefined) {
    if (manifestHasVerifiableEntries(resolvedManifest)) {
      errors.push('verified_inputs is required when skill manifest declares path or deliverable-sourced inputs — orchestrator must verify inputs before writing handoff (Step 1.5)');
    }
    return;
  }

  const verifiedSet = new Set(h.verified_inputs);

  // Helper to enforce a single entry
  function enforceEntry(entry: ManifestEntry, isRequired: boolean): void {
    if (!entry || !requiresVerification(entry)) return;

    // For non-required entries, only enforce when the input is actually present
    if (!isRequired && !(h.inputs && entry.key in h.inputs)) return;

    if (!verifiedSet.has(entry.key)) {
      const label = entry.source === 'deliverable' ? 'Deliverable-sourced' : 'Required path';
      errors.push(`${label} input "${entry.key}" is not listed in verified_inputs — orchestrator must verify all path inputs before writing handoff (Step 1.5)`);
    }
  }

  // Enforce required entries
  if (Array.isArray(resolvedManifest.required)) {
    for (const entry of resolvedManifest.required) {
      enforceEntry(entry, true);
    }
  }

  // Enforce optional entries (only when present in inputs)
  if (Array.isArray(resolvedManifest.optional)) {
    for (const entry of resolvedManifest.optional) {
      enforceEntry(entry, false);
    }
  }

  // Enforce variant entries (only when present in inputs)
  if (Array.isArray(resolvedManifest.variants)) {
    for (const variant of resolvedManifest.variants) {
      if (variant && Array.isArray(variant.required)) {
        for (const entry of variant.required) {
          enforceEntry(entry, false);
        }
      }
    }
  }
}

// ============================================================================
// Main Validator
// ============================================================================

/**
 * Validate a handoff object against the handoff-v1 schema
 */
function validateHandoffSchema(handoff: unknown, invokedSkill?: string): HandoffValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  let manifest: InputManifest | null = null;

  if (!handoff || typeof handoff !== 'object') {
    return { valid: false, errors: ['Invalid handoff: not an object'], warnings: [] };
  }

  const h = handoff as HandoffObject;

  // Required: $schema
  if (!h.$schema || h.$schema !== 'handoff-v1') {
    errors.push(
      `Invalid or missing $schema (expected: handoff-v1, got: ${h.$schema || 'undefined'})`
    );
  }

  // Required: skill field (deterministic handoffs)
  if (!h.skill) {
    errors.push('Missing skill field (required for deterministic handoffs)');
  } else if (invokedSkill && h.skill.toLowerCase() !== invokedSkill.toLowerCase()) {
    errors.push(`Handoff skill mismatch: handoff declares ${h.skill} but invoking ${invokedSkill}`);
  }

  // Required: outputs.log_path (pending log enforcement)
  if (!h.outputs || !h.outputs.log_path) {
    errors.push('Missing outputs.log_path (required for log enforcement)');
  }

  // Required: outputs.deliverable_path XOR outputs.deliverable_dir
  const hasDeliverablePath: boolean = Boolean(h.outputs?.deliverable_path);
  const hasDeliverableDir: boolean = Boolean(h.outputs?.deliverable_dir);

  if (!h.outputs || (!hasDeliverablePath && !hasDeliverableDir)) {
    errors.push('Missing outputs.deliverable_path (file) or outputs.deliverable_dir (dir)');
  }

  if (hasDeliverablePath && hasDeliverableDir) {
    errors.push('Do not include both outputs.deliverable_path and outputs.deliverable_dir; choose one');
  }

  if (h.outputs?.ownership !== undefined &&
      h.outputs.ownership !== 'workspace' &&
      h.outputs.ownership !== 'shared') {
    errors.push(`Invalid outputs.ownership "${h.outputs.ownership}". Must be "workspace" or "shared".`);
  }

  // Batch contract: work.items requires deliverable_dir and must not use deliverable_path
  if (Array.isArray(h.work?.items) && h.work!.items!.length > 0) {
    if (!hasDeliverableDir) {
      errors.push('work.items requires outputs.deliverable_dir (batch/multi-file output)');
    }
    if (hasDeliverablePath) {
      errors.push('Do not use outputs.deliverable_path with work.items; use outputs.deliverable_dir');
    }
  }

  // Blueprint mode requires blueprint and phase
  if (h.mode === 'blueprint') {
    if (!h.blueprint) {
      errors.push('Blueprint mode requires blueprint field');
    }
    if (!h.phase) {
      errors.push('Blueprint mode requires phase field');
    }
  }

  // Reject invalid mode values (only "blueprint" and "direct" are allowed)
  if (h.mode && h.mode !== 'blueprint' && h.mode !== 'direct') {
    errors.push(`Invalid mode "${h.mode}". Must be "blueprint" or "direct".`);
  }

  // Objective field: required for blueprint mode, advisory for direct mode
  if (h.mode === 'blueprint') {
    if (!h.objective || typeof h.objective !== 'string' || h.objective.trim() === '') {
      errors.push('Blueprint mode requires a non-empty objective field');
    }
  } else if (h.objective !== undefined) {
    if (typeof h.objective !== 'string' || h.objective.trim() === '') {
      warnings.push('objective field is present but empty — consider providing a meaningful objective or omitting it');
    }
  }

  const canonicalSubroutine = getCanonicalSubroutineId(h, warnings, errors);

  // Optional: subroutine field (format: partition/name)
  if (canonicalSubroutine !== null) {
    if (!/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/.test(canonicalSubroutine)) {
      errors.push(`subroutine field must be in format "partition/name" (e.g., "prep/extract-unit-specs"), got: ${canonicalSubroutine}`);
    } else if (h.skill && getSkillByName(h.skill) && !subroutineFileExists(h.skill, canonicalSubroutine)) {
      errors.push(`Subroutine file not found for ${h.skill}: ${canonicalSubroutine}`);
    }
  } else if (h.subroutine !== undefined || h.inputs?.subroutine !== undefined) {
    errors.push('subroutine field must be a non-empty string when provided');
  }

  // Delta field validation (optional extension — backward compatible)
  if (h.delta) {
    const d = h.delta;
    const VALID_DELTA_REASONS = ['revision', 'followup', 'retry'];

    if (d.enabled !== true) {
      errors.push('delta.enabled must be true when delta object is present');
    }
    if (!d.reason || !VALID_DELTA_REASONS.includes(d.reason)) {
      errors.push(`delta.reason must be one of [${VALID_DELTA_REASONS.join(', ')}], got: ${d.reason || 'undefined'}`);
    }
    if (!d.base_handoff_id || typeof d.base_handoff_id !== 'string' || d.base_handoff_id.trim() === '') {
      errors.push('delta.base_handoff_id is required and must be a non-empty string');
    }
    if (!Array.isArray(d.items_in_scope) || d.items_in_scope.length === 0) {
      errors.push('delta.items_in_scope must be a non-empty array');
    } else {
      for (let i = 0; i < d.items_in_scope.length; i++) {
        if (typeof d.items_in_scope[i] !== 'string' || (d.items_in_scope[i] as string).trim() === '') {
          errors.push(`delta.items_in_scope[${i}] must be a non-empty string`);
        }
      }
    }
    if (d.items_excluded !== undefined && !Array.isArray(d.items_excluded)) {
      errors.push('delta.items_excluded must be an array when provided');
    }
    if (!d.apply_to || typeof d.apply_to !== 'string' || d.apply_to.trim() === '') {
      errors.push('delta.apply_to is required and must be a non-empty string');
    }
    if (!d.selection_reason || typeof d.selection_reason !== 'string' || d.selection_reason.trim() === '') {
      errors.push('delta.selection_reason is required and must be a non-empty string');
    }
    if (!d.generated_at || typeof d.generated_at !== 'string') {
      errors.push('delta.generated_at is required and must be an ISO timestamp string');
    } else {
      const parsed = Date.parse(d.generated_at);
      if (isNaN(parsed)) {
        errors.push('delta.generated_at must be a valid ISO timestamp');
      }
    }
    if (d.context_sources !== undefined) {
      if (!Array.isArray(d.context_sources)) {
        errors.push('delta.context_sources must be an array when provided');
      } else if (d.context_sources.length === 0) {
        errors.push('delta.context_sources must be non-empty when provided');
      } else {
        for (let i = 0; i < d.context_sources.length; i++) {
          if (typeof d.context_sources[i] !== 'string' || (d.context_sources[i] as string).trim() === '') {
            errors.push(`delta.context_sources[${i}] must be a non-empty string`);
          }
        }
      }
    }
  }

  // Required: user_confirmation.proceed (hard gate)
  if (!h.user_confirmation || h.user_confirmation.proceed !== true) {
    errors.push('Missing user_confirmation.proceed: true (required for all skill invocations)');
  }

  // OUTPUT PATH VALIDATION
  // Apply general security rules + output-specific boundary policy
  if (h.outputs) {
    const outputPaths: Array<{ key: string; value: string | undefined }> = [
      { key: 'log_path', value: h.outputs.log_path },
      { key: 'deliverable_path', value: h.outputs.deliverable_path },
      { key: 'deliverable_dir', value: h.outputs.deliverable_dir }
    ];

    for (const { key, value } of outputPaths) {
      if (value) {
        const pathError = validatePathSecurity(value, `outputs.${key}`);
        if (pathError) {
          errors.push(pathError);
          continue;
        }

        // Output-specific policy: restrict to artifact destinations only
        const policyError = validateOutputPathPolicy(value, `outputs.${key}`);
        if (policyError) {
          errors.push(policyError);
          continue;
        }

        // Check parent directory existence (warning only)
        try {
          const resolved = resolveInRepo(value.replace(/^\//, ''));
          const parentDir = path.dirname(resolved);
          if (!fs.existsSync(parentDir)) {
            warnings.push(`Output path outputs.${key} parent directory does not exist: ${path.dirname(value)}`);
          }
        } catch {
          // Resolve failure is not blocking
        }
      }
    }
  }

  // Resolve the effective manifest once for both verified_inputs enforcement
  // and full manifest validation. The subroutine manifest wins when it declares
  // inputs; otherwise we fall through to the parent skill manifest.
  if (h.skill) {
    try {
      if (canonicalSubroutine) {
        manifest = loadSubroutineInputs(h.skill, canonicalSubroutine);
      }
      if (!manifest) {
        manifest = getSkillInputs(h.skill);
      }
    } catch (e) {
      // Subroutine file not found or unparseable — fall through to skill manifest
      console.warn(`[validate-handoff-schema] Could not load manifest for ${h.skill}: ${(e as Error).message}`);
    }
  }

  // Optional: verified_inputs field (verification provenance for path/deliverable inputs)
  validateVerifiedInputs(h, manifest, errors, warnings);

  // INPUT MANIFEST VALIDATION (if manifest exists)
  // Subroutines without inputs frontmatter fall through to the parent skill manifest.
  // This is backward-compatible: skills without manifests skip this validation
  if (h.skill) {
    try {
      if (manifest) {
        // Validate manifest structure before using it
        if (typeof manifest !== 'object') {
          errors.push(`Malformed manifest for ${h.skill}: expected object, got ${typeof manifest}`);
        } else if (manifest.required && !Array.isArray(manifest.required)) {
          errors.push(`Malformed manifest for ${h.skill}: 'required' must be an array`);
        } else if (manifest.optional && !Array.isArray(manifest.optional)) {
          errors.push(`Malformed manifest for ${h.skill}: 'optional' must be an array`);
        } else if (manifest.variants && !Array.isArray(manifest.variants)) {
          errors.push(`Malformed manifest for ${h.skill}: 'variants' must be an array`);
        } else if (manifest.one_of && !Array.isArray(manifest.one_of)) {
          errors.push(`Malformed manifest for ${h.skill}: 'one_of' must be an array`);
        } else {
          // Validate manifest entry shapes (key, type, etc.)
          const structureErrors = validateManifestStructure(manifest, h.skill);
          if (structureErrors.length > 0) {
            errors.push(...structureErrors);
          } else {
            // Only validate inputs if manifest structure is valid
            const inputErrors = validateInputsAgainstManifest(h, manifest, warnings);
            errors.push(...inputErrors);
            const oneOfErrors = validateOneOfGroups(h, manifest);
            errors.push(...oneOfErrors);
          }
        }
      }
      // If manifest is null, skip input validation (backward compatible)
    } catch (e) {
      // Registry error - warn but don't block (skill might not exist yet or registry issue)
      // This preserves backward compatibility while logging the issue
      console.warn(`[validate-handoff-schema] Could not load manifest for ${h.skill}: ${(e as Error).message}`);
    }
  }

  // FRAMEWORK INPUT CHECK: business_data_path (warning mode)
  // Production skills should always receive business_data_path from the orchestrator.
  // Exempt prefixes: admin, meta, improve, cast (framework/operational skills)
  if (h.skill && h.inputs) {
    const exemptPrefixes = ['admin-', 'meta-', 'improve-', 'cast-'];
    const isExempt = exemptPrefixes.some(p => h.skill!.startsWith(p));
    if (!isExempt) {
      if (!h.inputs.business_data_path) {
        warnings.push('Missing framework input: business_data_path (.spec/shared/business/) — orchestrator should always include this');
      } else {
        // Value anchoring: business_data_path must resolve to the repo-root shared business directory.
        const normalized = normalizeRepoRelativePath(String(h.inputs.business_data_path));
        const allowedAnchors = new Set<string>([
          normalizeRepoRelativePath('.spec/shared/business/')
        ]);
        if (!allowedAnchors.has(normalized)) {
          errors.push(`Invalid business_data_path value: "${h.inputs.business_data_path}" — must target the repo-root ".spec/shared/business/" directory`);
        }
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
  getCanonicalSubroutineId,
  resolveSubroutinePath,
  subroutineFileExists,
  validateHandoffSchema,
  validateNoFillInputValue,
  validateOneOfGroups,
  validateManifestStructure,
  validateVerifiedInputs
};
