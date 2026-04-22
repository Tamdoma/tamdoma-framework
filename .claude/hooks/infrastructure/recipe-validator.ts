import type { PackInfo } from './pack-registry';
import {
  DESCRIPTION_MAX_LENGTH,
  PACK_ID_PATTERN,
  SEMVER_PATTERN,
  validatePackInputs,
  validatePackOps,
  validatePackOutputs,
} from './pack-manifest-shared';
import type {
  PackInput,
  PackOp,
  PackOutput,
  ValidationError,
  ValidationResult,
} from './pack-manifest-shared';

const FORKED_FROM_PATTERN = new RegExp(`^${PACK_ID_PATTERN.source.slice(1, -1)}@${SEMVER_PATTERN.source.slice(1, -1)}$`);
const ALLOWED_RECIPE_KEYS = new Set(['description', 'forked_from', 'inputs', 'ops', 'outputs']);

export interface RecipeManifest {
  description: string;
  inputs: PackInput[];
  ops: PackOp[];
  outputs: PackOutput[];
  forked_from?: string | null;
}

function push(errors: ValidationError[], source: string, field: string, message: string): void {
  errors.push({ field: `${source}:${field}`, message });
}

function coerceRecipeManifest(raw: Record<string, unknown>): RecipeManifest | null {
  const description = typeof raw.description === 'string' ? raw.description : null;
  if (!description) return null;
  const inputs = Array.isArray(raw.inputs) ? (raw.inputs as PackInput[]) : null;
  const ops = Array.isArray(raw.ops) ? (raw.ops as PackOp[]) : null;
  const outputs = Array.isArray(raw.outputs) ? (raw.outputs as PackOutput[]) : null;
  if (!inputs || !ops || !outputs) return null;
  const forkedFrom = raw.forked_from;
  if (forkedFrom !== undefined && forkedFrom !== null && typeof forkedFrom !== 'string') return null;
  return {
    description,
    inputs,
    ops,
    outputs,
    ...(forkedFrom === undefined ? {} : { forked_from: forkedFrom }),
  };
}

function findPackById(registeredPacks: readonly PackInfo[], packId: string): PackInfo | undefined {
  return registeredPacks.find((pack) => pack.id === packId);
}

function opsMatch(left: readonly PackOp[], right: readonly PackOp[]): boolean {
  if (left.length !== right.length) return false;
  return left.every((entry, index) => JSON.stringify(entry) === JSON.stringify(right[index]));
}

export function validateRecipeManifest(raw: unknown, source: string): ValidationResult {
  const errors: ValidationError[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    push(errors, source, '<root>', 'manifest must be a YAML mapping');
    return { valid: false, errors, warnings: [] };
  }

  const record = raw as Record<string, unknown>;

  for (const key of Object.keys(record)) {
    if (!ALLOWED_RECIPE_KEYS.has(key)) {
      const message = key === 'id' || key === 'version'
        ? `field "${key}" is not allowed in project recipes`
        : `unknown field "${key}"`;
      push(errors, source, key, message);
    }
  }

  if (typeof record.description !== 'string') {
    push(errors, source, 'description', 'required string is missing');
  } else if (record.description.length > DESCRIPTION_MAX_LENGTH) {
    push(errors, source, 'description', `exceeds max length ${DESCRIPTION_MAX_LENGTH} (got ${record.description.length})`);
  }

  if (record.forked_from !== undefined && record.forked_from !== null && typeof record.forked_from !== 'string') {
    push(errors, source, 'forked_from', 'must be a string or null when present');
  } else if (typeof record.forked_from === 'string' && !FORKED_FROM_PATTERN.test(record.forked_from)) {
    push(errors, source, 'forked_from', `must match pattern ${FORKED_FROM_PATTERN.source}`);
  }

  const declaredInputNames =
    Array.isArray(record.inputs)
      ? record.inputs
          .filter((input): input is Record<string, unknown> => typeof input === 'object' && input !== null && !Array.isArray(input))
          .map((input) => input.name)
          .filter((name): name is string => typeof name === 'string')
      : [];

  validatePackInputs(record.inputs, source, 'inputs', errors);
  validatePackOps(record.ops, source, 'ops', errors, declaredInputNames);
  validatePackOutputs(record.outputs, source, 'outputs', errors);

  return { valid: errors.length === 0, errors, warnings: [] };
}

export function validateForkedFromRule(manifest: RecipeManifest, registeredPacks: readonly PackInfo[]): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  const source = 'recipe';

  if (manifest.forked_from === null) {
    return { valid: true, errors, warnings };
  }

  if (typeof manifest.forked_from === 'string') {
    if (!FORKED_FROM_PATTERN.test(manifest.forked_from)) {
      push(errors, source, 'forked_from', `must match pattern ${FORKED_FROM_PATTERN.source}`);
      return { valid: false, errors, warnings };
    }

    const [packId, version] = manifest.forked_from.split('@');
    const targetPack = findPackById(registeredPacks, packId);
    if (!targetPack) {
      push(errors, source, 'forked_from', `[recipe-forked-from-target-missing] referenced pack "${packId}" is not registered`);
      return { valid: false, errors, warnings };
    }
    if (targetPack.version !== version) {
      warnings.push({
        field: `${source}:forked_from`,
        message: `[recipe-forked-from-version-drift] target pack "${packId}" is registered at ${targetPack.version}, not ${version}`,
      });
    }
    return { valid: true, errors, warnings };
  }

  if (manifest.ops.length >= 4) {
    const matchingPack = registeredPacks.find((pack) => opsMatch(manifest.ops, pack.manifest.ops));
    if (matchingPack) {
      warnings.push({
        field: `${source}:forked_from`,
        message: `[recipe-unannotated-fork] ops match registered pack "${matchingPack.id}@${matchingPack.version}" but forked_from is missing`,
      });
    }
  }

  return { valid: true, errors, warnings };
}

export function checkRecipePackIdCollision(recipeId: string, registeredPacks: readonly PackInfo[]): ValidationResult {
  const collision = findPackById(registeredPacks, recipeId);
  if (!collision) {
    return { valid: true, errors: [], warnings: [] };
  }

  return {
    valid: false,
    errors: [{
      field: `recipe:${recipeId}`,
      message: `[recipe-pack-id-collision] project recipe id "${recipeId}" collides with registered pack "${collision.id}@${collision.version}"`,
    }],
    warnings: [],
  };
}

export function coerceRecipeForValidation(raw: unknown): RecipeManifest | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  return coerceRecipeManifest(raw as Record<string, unknown>);
}
