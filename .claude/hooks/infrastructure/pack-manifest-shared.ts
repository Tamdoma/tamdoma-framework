import { SECRET_FIELD_ALLOWLIST, isSecretFieldAllowed } from './secret-field-registry';

export type PackInputType = 'string' | 'integer' | 'boolean' | 'enum';
export type PackOutputFormat = 'file' | 'string' | 'json';
export type PackStatus = 'candidate' | 'verified' | 'deprecated';

export const PACK_STATUSES: readonly PackStatus[] = ['candidate', 'verified', 'deprecated'];
export const CANONICAL_BROWSER_OPS = [
  'list_tabs',
  'open_tab',
  'navigate',
  'click',
  'click_xy',
  'type',
  'eval',
  'snapshot',
  'screenshot',
  'html',
  'network',
  'stop',
  'set_geolocation',
  'press_key',
  'scroll',
  'select_option',
  'wait_for_selector',
  'upload_file',
  'back',
  'reload',
  'render_html',
  'capture_creative',
] as const;
export type CanonicalBrowserOp = (typeof CANONICAL_BROWSER_OPS)[number];

export interface PackInput {
  name: string;
  type: PackInputType;
  required?: boolean;
  default?: string;
  values?: string[];
  description?: string;
}

export interface PackOp {
  op: CanonicalBrowserOp;
  with?: Record<string, unknown>;
}

export interface PackInputReference {
  input: string;
}

export interface PackSecretEnvNameReference {
  secret_env: string;
}

export interface PackSecretEnvInputReference {
  secret_env: PackInputReference;
}

export type PackSecretEnvReference = PackSecretEnvNameReference | PackSecretEnvInputReference;

export interface PackOutput {
  name: string;
  format: PackOutputFormat;
  description?: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings?: ValidationError[];
}

export const PACK_ID_PATTERN = /^[a-z][a-z0-9-]*$/;
export const SEMVER_PATTERN = /^[0-9]+\.[0-9]+\.[0-9]+$/;
export const PACK_INPUT_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;
export const PACK_OUTPUT_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;
export const SECRET_ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/;
export const VALID_INPUT_TYPES: readonly PackInputType[] = ['string', 'integer', 'boolean', 'enum'];
export const VALID_OUTPUT_FORMATS: readonly PackOutputFormat[] = ['file', 'string', 'json'];
export const DESCRIPTION_MAX_LENGTH = 200;

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isPackInputReference(value: unknown): value is PackInputReference {
  if (!isPlainRecord(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 1 && keys[0] === 'input' && typeof value.input === 'string';
}

export function isPackSecretEnvReference(value: unknown): value is PackSecretEnvReference {
  if (!isPlainRecord(value)) return false;
  const keys = Object.keys(value);
  if (keys.length !== 1 || keys[0] !== 'secret_env') return false;
  if (typeof value.secret_env === 'string') {
    return SECRET_ENV_NAME_PATTERN.test(value.secret_env);
  }
  return isPackInputReference(value.secret_env);
}

function hasSecretEnvBindingKey(value: unknown): value is Record<'secret_env', unknown> {
  if (!isPlainRecord(value)) return false;
  return Object.prototype.hasOwnProperty.call(value, 'secret_env');
}

function listAllowlistedSecretFields(): string {
  const entries = Object.entries(SECRET_FIELD_ALLOWLIST).flatMap(([op, fields]) =>
    [...fields].map((field) => `${op}.${field}`)
  );
  return entries.length > 0 ? entries.join(', ') : 'none';
}

export function redactSecretBindings(
  withMap: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (withMap === undefined) return undefined;

  const redacted = { ...withMap };
  for (const [key, value] of Object.entries(withMap)) {
    if (isPackSecretEnvReference(value)) {
      redacted[key] = { secret_env: '<redacted>' };
    }
  }
  return redacted;
}

export function coerceInputs(raw: unknown): PackInput[] | null {
  if (!Array.isArray(raw)) return null;
  const inputs: PackInput[] = [];
  for (const item of raw) {
    if (!isPlainRecord(item)) return null;
    const name = typeof item.name === 'string' ? item.name : null;
    const type = typeof item.type === 'string' ? item.type : null;
    if (!name || !type) return null;
    if (!VALID_INPUT_TYPES.includes(type as PackInputType)) return null;

    const entry: PackInput = { name, type: type as PackInputType };
    if (typeof item.required === 'boolean') entry.required = item.required;
    if (typeof item.default === 'string') entry.default = item.default;
    if (Array.isArray(item.values)) {
      entry.values = item.values.filter((value): value is string => typeof value === 'string');
    }
    if (typeof item.description === 'string') entry.description = item.description;
    inputs.push(entry);
  }
  return inputs;
}

export function coerceOps(raw: unknown): PackOp[] | null {
  if (!Array.isArray(raw)) return null;
  const ops: PackOp[] = [];
  for (const item of raw) {
    if (!isPlainRecord(item)) return null;
    const op = typeof item.op === 'string' ? item.op : null;
    if (!op) return null;
    if (!(CANONICAL_BROWSER_OPS as readonly string[]).includes(op)) return null;

    const entry: PackOp = { op: op as CanonicalBrowserOp };
    if (item.with !== undefined) {
      if (!isPlainRecord(item.with)) return null;
      entry.with = item.with;
    }
    ops.push(entry);
  }
  return ops;
}

export function coerceOutputs(raw: unknown): PackOutput[] | null {
  if (!Array.isArray(raw)) return null;
  const allowedKeys = new Set(['name', 'format', 'description']);
  const outputs: PackOutput[] = [];
  for (const item of raw) {
    if (!isPlainRecord(item)) return null;
    for (const key of Object.keys(item)) {
      if (!allowedKeys.has(key)) return null;
    }
    const name = typeof item.name === 'string' ? item.name : null;
    const format = typeof item.format === 'string' ? item.format : null;
    if (!name || !format) return null;
    if (!PACK_OUTPUT_NAME_PATTERN.test(name)) return null;
    if (!VALID_OUTPUT_FORMATS.includes(format as PackOutputFormat)) return null;

    const entry: PackOutput = { name, format: format as PackOutputFormat };
    if (typeof item.description === 'string') entry.description = item.description;
    outputs.push(entry);
  }
  return outputs;
}

export function validatePackInputs(raw: unknown, source: string, field: string, errors: ValidationError[]): void {
  if (!Array.isArray(raw)) {
    errors.push({ field: `${source}:${field}`, message: 'required array is missing' });
    return;
  }

  raw.forEach((input, idx) => {
    if (!isPlainRecord(input)) {
      errors.push({ field: `${source}:${field}[${idx}]`, message: 'must be a YAML mapping' });
      return;
    }
    if (typeof input.name !== 'string') {
      errors.push({ field: `${source}:${field}[${idx}].name`, message: 'required string is missing' });
    } else if (!PACK_INPUT_NAME_PATTERN.test(input.name)) {
      errors.push({
        field: `${source}:${field}[${idx}].name`,
        message: `must match pattern ${PACK_INPUT_NAME_PATTERN.source}`,
      });
    }

    if (typeof input.type !== 'string') {
      errors.push({ field: `${source}:${field}[${idx}].type`, message: 'required string is missing' });
    } else if (!VALID_INPUT_TYPES.includes(input.type as PackInputType)) {
      errors.push({
        field: `${source}:${field}[${idx}].type`,
        message: `must be one of [${VALID_INPUT_TYPES.join(', ')}], got "${input.type}"`,
      });
    }

    if (input.required !== undefined && typeof input.required !== 'boolean') {
      errors.push({ field: `${source}:${field}[${idx}].required`, message: 'must be true or false' });
    }
    if (input.values !== undefined) {
      if (!Array.isArray(input.values) || !input.values.every((value) => typeof value === 'string')) {
        errors.push({ field: `${source}:${field}[${idx}].values`, message: 'must be an array of strings' });
      }
    }
  });
}

export function validatePackOps(
  raw: unknown,
  source: string,
  field: string,
  errors: ValidationError[],
  declaredInputs: readonly string[] = []
): void {
  if (!Array.isArray(raw)) {
    errors.push({ field: `${source}:${field}`, message: 'required array is missing' });
    return;
  }
  if (raw.length === 0) {
    errors.push({ field: `${source}:${field}`, message: 'must contain at least one op entry' });
    return;
  }

  const allowedOpKeys = new Set(['op', 'with']);
  raw.forEach((entry, idx) => {
    if (!isPlainRecord(entry)) {
      errors.push({ field: `${source}:${field}[${idx}]`, message: 'must be a YAML mapping' });
      return;
    }
    for (const key of Object.keys(entry)) {
      if (!allowedOpKeys.has(key)) {
        errors.push({
          field: `${source}:${field}[${idx}].${key}`,
          message: `unknown op key "${key}" - only \`op\` and \`with\` are permitted`,
        });
      }
    }
    if (typeof entry.op !== 'string') {
      errors.push({ field: `${source}:${field}[${idx}].op`, message: 'required string is missing' });
    } else if (!(CANONICAL_BROWSER_OPS as readonly string[]).includes(entry.op)) {
      errors.push({
        field: `${source}:${field}[${idx}].op`,
        message: `must be one of [${CANONICAL_BROWSER_OPS.join(', ')}], got "${entry.op}"`,
      });
    }
    if (entry.with !== undefined && !isPlainRecord(entry.with)) {
      errors.push({ field: `${source}:${field}[${idx}].with`, message: 'must be a YAML mapping when present' });
    }
    if (isPlainRecord(entry.with)) {
      const opName = typeof entry.op === 'string' ? entry.op : '<unknown-op>';
      for (const [withKey, withValue] of Object.entries(entry.with)) {
        if (hasSecretEnvBindingKey(withValue)) {
          if (!isPackSecretEnvReference(withValue)) {
            errors.push({
              field: `${source}:${field}[${idx}].with.${withKey}`,
              message: '{ secret_env } binding must be { secret_env: "<UPPER_SNAKE>" } or { secret_env: { input: "<name>" } }',
            });
            continue;
          }

          if (typeof withValue.secret_env !== 'string' && !declaredInputs.includes(withValue.secret_env.input)) {
            errors.push({
              field: `${source}:${field}[${idx}].with.${withKey}`,
              message: `unknown input reference "${withValue.secret_env.input}"`,
            });
            continue;
          }

          if (!isSecretFieldAllowed(opName, withKey)) {
            errors.push({
              field: `${source}:${field}[${idx}].with.${withKey}`,
              message: `{ secret_env } binding is not permitted on op field "${opName}.${withKey}"; allowlisted fields: ${listAllowlistedSecretFields()}`,
            });
          }
          continue;
        }

        if (!isPackInputReference(withValue)) continue;
        if (!declaredInputs.includes(withValue.input)) {
          errors.push({
            field: `${source}:${field}[${idx}].with.${withKey}`,
            message: `unknown input reference "${withValue.input}"`,
          });
        }
        if (isSecretFieldAllowed(opName, withKey)) {
          errors.push({
            field: `${source}:${field}[${idx}].with.${withKey}`,
            message: `input-reference binding is not permitted on secret-typed op field "${opName}.${withKey}"; use { secret_env: "<NAME>" } instead`,
          });
        }
      }
    }
  });
}

export function validatePackOutputs(raw: unknown, source: string, field: string, errors: ValidationError[]): void {
  if (!Array.isArray(raw)) {
    errors.push({ field: `${source}:${field}`, message: 'required array is missing' });
    return;
  }

  const allowedOutputKeys = new Set(['name', 'format', 'description']);
  raw.forEach((entry, idx) => {
    if (!isPlainRecord(entry)) {
      errors.push({ field: `${source}:${field}[${idx}]`, message: 'must be a YAML mapping' });
      return;
    }

    for (const key of Object.keys(entry)) {
      if (!allowedOutputKeys.has(key)) {
        errors.push({
          field: `${source}:${field}[${idx}].${key}`,
          message: `unknown output key "${key}" - only \`name\`, \`format\`, and \`description\` are permitted`,
        });
      }
    }

    if (typeof entry.name !== 'string') {
      errors.push({ field: `${source}:${field}[${idx}].name`, message: 'required string is missing' });
    } else if (!PACK_OUTPUT_NAME_PATTERN.test(entry.name)) {
      errors.push({
        field: `${source}:${field}[${idx}].name`,
        message: `must match pattern ${PACK_OUTPUT_NAME_PATTERN.source}`,
      });
    }

    if (typeof entry.format !== 'string') {
      errors.push({ field: `${source}:${field}[${idx}].format`, message: 'required string is missing' });
    } else if (!VALID_OUTPUT_FORMATS.includes(entry.format as PackOutputFormat)) {
      errors.push({
        field: `${source}:${field}[${idx}].format`,
        message: `must be one of [${VALID_OUTPUT_FORMATS.join(', ')}], got "${entry.format}"`,
      });
    }

    if (entry.description !== undefined && typeof entry.description !== 'string') {
      errors.push({ field: `${source}:${field}[${idx}].description`, message: 'must be a string when present' });
    }
  });
}

export function matchesPackInputValue(input: PackInput, value: unknown): boolean {
  switch (input.type) {
    case 'string':
      return typeof value === 'string';
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'enum':
      return typeof value === 'string' && (!input.values || input.values.includes(value));
    default:
      return false;
  }
}
