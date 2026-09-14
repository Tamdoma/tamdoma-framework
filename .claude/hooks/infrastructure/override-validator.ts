import type { PackInfo, PackManifest } from './pack-registry';
import {
  PACK_ID_PATTERN,
  PACK_INPUT_NAME_PATTERN,
  isPlainRecord,
  matchesPackInputValue,
  pushValidationError,
} from './pack-manifest-shared';
import type { ValidationError, ValidationResult } from './pack-manifest-shared';

const ALLOWED_OVERRIDE_KEYS: ReadonlySet<string> = new Set(['pack_id', 'inputs']);
const FORBIDDEN_OVERRIDE_KEYS: ReadonlySet<string> = new Set(['id', 'version', 'ops', 'selectors', 'outputs', 'if', 'when', 'loop', 'retry', 'wait', 'assert']);

export interface OverrideManifest {
  pack_id: string;
  inputs?: Record<string, unknown>;
}

type TargetPack = PackInfo | PackManifest | null;

function toManifest(targetPack: TargetPack): PackManifest | null {
  if (!targetPack) return null;
  if ('manifest' in targetPack) return targetPack.manifest;
  return targetPack;
}

export function validateOverrideManifest(raw: unknown, source: string, targetPack: TargetPack): ValidationResult {
  const errors: ValidationError[] = [];

  if (!isPlainRecord(raw)) {
    pushValidationError(errors, source, '<root>', 'manifest must be a YAML mapping');
    return { valid: false, errors, warnings: [] };
  }

  for (const key of Object.keys(raw)) {
    if (FORBIDDEN_OVERRIDE_KEYS.has(key)) {
      pushValidationError(errors, source, key, `field "${key}" is not allowed in overrides`);
      continue;
    }
    if (!ALLOWED_OVERRIDE_KEYS.has(key)) {
      pushValidationError(errors, source, key, `unknown field "${key}"`);
    }
  }

  if (typeof raw.pack_id !== 'string') {
    pushValidationError(errors, source, 'pack_id', 'required string is missing');
  } else if (!PACK_ID_PATTERN.test(raw.pack_id)) {
    pushValidationError(errors, source, 'pack_id', `must match pattern ${PACK_ID_PATTERN.source}`);
  }

  if (raw.inputs !== undefined) {
    if (!isPlainRecord(raw.inputs)) {
      pushValidationError(errors, source, 'inputs', 'must be a YAML mapping when present');
    } else {
      const manifest = toManifest(targetPack);
      const declaredInputs = new Map((manifest?.inputs ?? []).map((input) => [input.name, input]));
      for (const [name, value] of Object.entries(raw.inputs)) {
        if (!PACK_INPUT_NAME_PATTERN.test(name)) {
          pushValidationError(errors, source, `inputs.${name}`, `must match pattern ${PACK_INPUT_NAME_PATTERN.source}`);
          continue;
        }
        if (!manifest) {
          continue;
        }
        const declaredInput = declaredInputs.get(name);
        if (!declaredInput) {
          pushValidationError(errors, source, `inputs.${name}`, `input "${name}" is not declared by pack "${manifest.id}"`);
          continue;
        }
        if (!matchesPackInputValue(declaredInput, value)) {
          pushValidationError(errors, source, `inputs.${name}`, `value does not match declared input type "${declaredInput.type}"`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors, warnings: [] };
}

export function checkOverrideRefIntegrity(manifest: OverrideManifest, registeredPacks: readonly PackInfo[]): ValidationResult {
  const targetPack = registeredPacks.find((pack) => pack.id === manifest.pack_id);
  if (targetPack) {
    return { valid: true, errors: [], warnings: [] };
  }

  return {
    valid: false,
    errors: [{
      field: `override:${manifest.pack_id}`,
      message: `[override-unresolved-target] override references unregistered pack "${manifest.pack_id}"`,
    }],
    warnings: [],
  };
}
