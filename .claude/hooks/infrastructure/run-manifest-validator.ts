import {
  PACK_ID_PATTERN,
  isPlainRecord,
  validatePackOps,
} from './pack-manifest-shared';
import type { ValidationError, ValidationResult } from './pack-manifest-shared';

const ALLOWED_RUN_KEYS: ReadonlySet<string> = new Set([
  'workspace',
  'phase',
  'pack_id',
  'recipe_id',
  'inputs',
  'ops',
  'outputs',
  'started_at',
  'ended_at',
]);

const ISO_8601_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/;

function push(errors: ValidationError[], source: string, field: string, message: string): void {
  errors.push({ field: `${source}:${field}`, message });
}

function isOptionalId(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || typeof value === 'string';
}

export function validateRunManifest(raw: unknown, source: string): ValidationResult {
  const errors: ValidationError[] = [];

  if (!isPlainRecord(raw)) {
    push(errors, source, '<root>', 'manifest must be a JSON object');
    return { valid: false, errors, warnings: [] };
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_RUN_KEYS.has(key)) {
      push(errors, source, key, `field "${key}" is not allowed in run manifests`);
    }
  }

  if (typeof raw.workspace !== 'string' || raw.workspace.length === 0) {
    push(errors, source, 'workspace', 'required string is missing');
  }
  if (typeof raw.phase !== 'string' || raw.phase.length === 0) {
    push(errors, source, 'phase', 'required string is missing');
  }

  if (!isOptionalId(raw.pack_id)) {
    push(errors, source, 'pack_id', 'must be a string or null when present');
  } else if (typeof raw.pack_id === 'string' && !PACK_ID_PATTERN.test(raw.pack_id)) {
    push(errors, source, 'pack_id', `must match pattern ${PACK_ID_PATTERN.source}`);
  }

  if (!isOptionalId(raw.recipe_id)) {
    push(errors, source, 'recipe_id', 'must be a string or null when present');
  } else if (typeof raw.recipe_id === 'string' && !PACK_ID_PATTERN.test(raw.recipe_id)) {
    push(errors, source, 'recipe_id', `must match pattern ${PACK_ID_PATTERN.source}`);
  }

  if (typeof raw.pack_id === 'string' && typeof raw.recipe_id === 'string') {
    push(errors, source, 'pack_id', 'exactly one of pack_id or recipe_id may be set');
    push(errors, source, 'recipe_id', 'exactly one of pack_id or recipe_id may be set');
  }

  if (!isPlainRecord(raw.inputs)) {
    push(errors, source, 'inputs', 'required object is missing');
  }
  if (!isPlainRecord(raw.outputs)) {
    push(errors, source, 'outputs', 'required object is missing');
  }

  const declaredInputNames = isPlainRecord(raw.inputs) ? Object.keys(raw.inputs) : [];
  validatePackOps(raw.ops, source, 'ops', errors, declaredInputNames);

  if (typeof raw.started_at !== 'string') {
    push(errors, source, 'started_at', 'required string is missing');
  } else if (!ISO_8601_PATTERN.test(raw.started_at) || Number.isNaN(Date.parse(raw.started_at))) {
    push(errors, source, 'started_at', 'must be an ISO-8601 timestamp');
  }

  if (typeof raw.ended_at !== 'string') {
    push(errors, source, 'ended_at', 'required string is missing');
  } else if (!ISO_8601_PATTERN.test(raw.ended_at) || Number.isNaN(Date.parse(raw.ended_at))) {
    push(errors, source, 'ended_at', 'must be an ISO-8601 timestamp');
  }

  return { valid: errors.length === 0, errors, warnings: [] };
}
