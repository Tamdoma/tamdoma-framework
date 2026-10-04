import { SECRET_FIELD_ALLOWLIST, isSecretFieldAllowed } from './secret-field-registry';
import { INTERCEPTION_OP_ALLOWLIST, isInterceptionOpAllowed } from './interception-capability-registry';

export type PackInputType = 'string' | 'integer' | 'boolean' | 'enum';
export type PackOutputFormat = 'file' | 'string' | 'json';
export type PackStatus = 'candidate' | 'verified' | 'deprecated';

export const PACK_STATUSES: readonly PackStatus[] = ['candidate', 'verified', 'deprecated'];
export const CANONICAL_BROWSER_OPS = [
  'launch',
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
  'set_locale',
  'set_timezone',
  'set_viewport',
  'set_user_agent',
  'emulate_device',
  'emulate_media',
  'set_script_enabled',
  'wheel',
  'press_key',
  'scroll',
  'select_option',
  'wait_for_selector',
  'upload_file',
  'back',
  'reload',
  'render_html',
  'extract_text_style_evidence',
  'capture_creative',
  'render_pdf',
] as const;
export type CanonicalBrowserOp = (typeof CANONICAL_BROWSER_OPS)[number];
export const RESERVED_INTERCEPTION_OPS = ['block_request', 'intercept_request'] as const;
export type ReservedInterceptionOp = (typeof RESERVED_INTERCEPTION_OPS)[number];
export const PACK_MANIFEST_BROWSER_OPS = [...CANONICAL_BROWSER_OPS, ...RESERVED_INTERCEPTION_OPS] as const;
export type PackManifestBrowserOp = (typeof PACK_MANIFEST_BROWSER_OPS)[number];
export const PACK_INTERCEPTION_MUTATION_MODES = ['block', 'intercept'] as const;
export type PackInterceptionMutationMode = (typeof PACK_INTERCEPTION_MUTATION_MODES)[number];
export const PACK_INTERCEPTION_SCOPE_SCHEMES = ['http', 'https'] as const;
export type PackInterceptionScopeScheme = (typeof PACK_INTERCEPTION_SCOPE_SCHEMES)[number];

export interface PackInput {
  name: string;
  type: PackInputType;
  required?: boolean;
  default?: string;
  values?: string[];
  description?: string;
}

export interface PackOp {
  op: PackManifestBrowserOp;
  with?: Record<string, unknown>;
}

export interface PackInterceptionScopeEntry {
  scheme: PackInterceptionScopeScheme;
  host: string;
  path_prefix: string;
}

export interface InterceptedRequestRecord {
  url: string;
  method: string;
  headers?: Record<string, unknown>;
  body?: unknown;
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

export function pushValidationError(errors: ValidationError[], source: string, field: string, message: string): void {
  errors.push({ field: `${source}:${field}`, message });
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

function isPackInputType(value: string): value is PackInputType {
  return (VALID_INPUT_TYPES as readonly string[]).includes(value);
}

function isPackOutputFormat(value: string): value is PackOutputFormat {
  return (VALID_OUTPUT_FORMATS as readonly string[]).includes(value);
}

function isPackManifestBrowserOp(value: string): value is PackManifestBrowserOp {
  return (PACK_MANIFEST_BROWSER_OPS as readonly string[]).includes(value);
}

function isPackInterceptionMutationMode(value: string): value is PackInterceptionMutationMode {
  return (PACK_INTERCEPTION_MUTATION_MODES as readonly string[]).includes(value);
}

function isPackInterceptionScopeScheme(value: string): value is PackInterceptionScopeScheme {
  return (PACK_INTERCEPTION_SCOPE_SCHEMES as readonly string[]).includes(value);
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

function listAllowedInterceptionOps(): string {
  const entries = [...INTERCEPTION_OP_ALLOWLIST];
  return entries.length > 0 ? entries.join(', ') : 'none';
}

export function isReservedInterceptionOp(op: string): op is ReservedInterceptionOp {
  return (RESERVED_INTERCEPTION_OPS as readonly string[]).includes(op);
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

const SENSITIVE_INTERCEPTED_HEADERS = new Set([
  'authorization',
  'cookie',
  'proxy-authorization',
  'set-cookie',
  'x-api-key',
]);

function redactInterceptedHeaders(
  headers: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (headers === undefined) return undefined;

  const redacted = redactSecretBindings(headers) ?? { ...headers };
  for (const [key] of Object.entries(redacted)) {
    if (SENSITIVE_INTERCEPTED_HEADERS.has(key.toLowerCase())) {
      redacted[key] = '<redacted>';
    }
  }
  return redacted;
}

export function redactInterceptedRequest(
  request: InterceptedRequestRecord | undefined
): InterceptedRequestRecord | undefined {
  if (request === undefined) return undefined;

  const redacted: InterceptedRequestRecord = { ...request };
  redacted.headers = redactInterceptedHeaders(request.headers);
  if (isPlainRecord(request.body)) {
    redacted.body = redactSecretBindings(request.body) ?? request.body;
  }
  return redacted;
}

function validateInterceptionMutationModes(
  raw: unknown,
  source: string,
  errors: ValidationError[]
): void {
  if (!Array.isArray(raw) || raw.length === 0) {
    errors.push({
      field: `${source}:mutation_modes`,
      message: 'must be a non-empty array when network_mutation is true',
    });
    return;
  }

  raw.forEach((mode, index) => {
    if (typeof mode !== 'string') {
      errors.push({
        field: `${source}:mutation_modes[${index}]`,
        message: 'must be a string',
      });
      return;
    }
    if (!isPackInterceptionMutationMode(mode)) {
      errors.push({
        field: `${source}:mutation_modes[${index}]`,
        message: `must be one of [${PACK_INTERCEPTION_MUTATION_MODES.join(', ')}], got "${mode}"`,
      });
    }
  });
}

function validateInterceptionScope(
  raw: unknown,
  source: string,
  errors: ValidationError[]
): void {
  if (!Array.isArray(raw) || raw.length === 0) {
    errors.push({
      field: `${source}:scope`,
      message: 'must be a non-empty array when network_mutation is true',
    });
    return;
  }

  const allowedKeys = new Set(['scheme', 'host', 'path_prefix']);
  raw.forEach((entry, index) => {
    const fieldBase = `${source}:scope[${index}]`;
    if (!isPlainRecord(entry)) {
      errors.push({ field: fieldBase, message: 'must be a YAML mapping' });
      return;
    }
    for (const key of Object.keys(entry)) {
      if (!allowedKeys.has(key)) {
        errors.push({
          field: `${fieldBase}.${key}`,
          message: `unknown scope key "${key}" - only \`scheme\`, \`host\`, and \`path_prefix\` are permitted`,
        });
      }
    }

    if (typeof entry.scheme !== 'string') {
      errors.push({ field: `${fieldBase}.scheme`, message: 'required string is missing' });
    } else if (!isPackInterceptionScopeScheme(entry.scheme)) {
      errors.push({
        field: `${fieldBase}.scheme`,
        message: `must be one of [${PACK_INTERCEPTION_SCOPE_SCHEMES.join(', ')}], got "${entry.scheme}"`,
      });
    }

    if (typeof entry.host !== 'string') {
      errors.push({ field: `${fieldBase}.host`, message: 'required string is missing' });
    } else if (entry.host.includes('*')) {
      errors.push({
        field: `${fieldBase}.host`,
        message: 'wildcard hosts are not allowed; declare a concrete host',
      });
    }

    if (typeof entry.path_prefix !== 'string') {
      errors.push({ field: `${fieldBase}.path_prefix`, message: 'required string is missing' });
    } else if (entry.path_prefix === '*' || entry.path_prefix === '**' || entry.path_prefix.includes('*')) {
      errors.push({
        field: `${fieldBase}.path_prefix`,
        message: 'wildcard path prefixes are not allowed; declare a concrete path prefix',
      });
    } else if (!entry.path_prefix.startsWith('/')) {
      errors.push({
        field: `${fieldBase}.path_prefix`,
        message: 'must start with "/"',
      });
    }
  });
}

export function validateInterceptionManifestFields(
  raw: Record<string, unknown>,
  source: string,
  errors: ValidationError[]
): void {
  const declaredNetworkMutation = raw.network_mutation;
  const hasDeclaredInterceptionContract =
    declaredNetworkMutation !== undefined ||
    raw.mutation_modes !== undefined ||
    raw.scope !== undefined;
  const usesReservedOps =
    Array.isArray(raw.ops) &&
    raw.ops.some((entry) => isPlainRecord(entry) && typeof entry.op === 'string' && isReservedInterceptionOp(entry.op));

  if (!hasDeclaredInterceptionContract && !usesReservedOps) {
    return;
  }

  if (declaredNetworkMutation !== true) {
    errors.push({
      field: `${source}:network_mutation`,
      message: 'must be literal true before interception contract fields or reserved interception ops may be declared',
    });
  }

  if (declaredNetworkMutation === true || usesReservedOps) {
    validateInterceptionMutationModes(raw.mutation_modes, source, errors);
    validateInterceptionScope(raw.scope, source, errors);
  }

  const status = raw.status;
  if ((declaredNetworkMutation === true || usesReservedOps) && status !== undefined && status !== 'candidate') {
    errors.push({
      field: `${source}:status`,
      message: 'interception-capable packs must remain at status "candidate" until the follow-on activation issue ships an explicit promotion path',
    });
  }
}

export function coerceInputs(raw: unknown): PackInput[] | null {
  if (!Array.isArray(raw)) return null;
  const inputs: PackInput[] = [];
  for (const item of raw) {
    if (!isPlainRecord(item)) return null;
    const name = typeof item.name === 'string' ? item.name : null;
    const type = typeof item.type === 'string' ? item.type : null;
    if (!name || !type) return null;
    if (!isPackInputType(type)) return null;

    const entry: PackInput = { name, type };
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
    if (!isPackManifestBrowserOp(op)) return null;

    const entry: PackOp = { op };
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
    if (!isPackOutputFormat(format)) return null;

    const entry: PackOutput = { name, format };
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
    const fieldBase = `${source}:${field}[${idx}]`;
    if (!isPlainRecord(input)) {
      errors.push({ field: fieldBase, message: 'must be a YAML mapping' });
      return;
    }
    if (typeof input.name !== 'string') {
      errors.push({ field: `${fieldBase}.name`, message: 'required string is missing' });
    } else if (!PACK_INPUT_NAME_PATTERN.test(input.name)) {
      errors.push({
        field: `${fieldBase}.name`,
        message: `must match pattern ${PACK_INPUT_NAME_PATTERN.source}`,
      });
    }

    if (typeof input.type !== 'string') {
      errors.push({ field: `${fieldBase}.type`, message: 'required string is missing' });
    } else if (!isPackInputType(input.type)) {
      errors.push({
        field: `${fieldBase}.type`,
        message: `must be one of [${VALID_INPUT_TYPES.join(', ')}], got "${input.type}"`,
      });
    }

    if (input.required !== undefined && typeof input.required !== 'boolean') {
      errors.push({ field: `${fieldBase}.required`, message: 'must be true or false' });
    }
    if (input.values !== undefined) {
      if (!Array.isArray(input.values) || !input.values.every((value) => typeof value === 'string')) {
        errors.push({ field: `${fieldBase}.values`, message: 'must be an array of strings' });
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
    const fieldBase = `${source}:${field}[${idx}]`;
    if (!isPlainRecord(entry)) {
      errors.push({ field: fieldBase, message: 'must be a YAML mapping' });
      return;
    }
    for (const key of Object.keys(entry)) {
      if (!allowedOpKeys.has(key)) {
        errors.push({
          field: `${fieldBase}.${key}`,
          message: `unknown op key "${key}" - only \`op\` and \`with\` are permitted`,
        });
      }
    }
    if (typeof entry.op !== 'string') {
      errors.push({ field: `${fieldBase}.op`, message: 'required string is missing' });
    } else if (!isPackManifestBrowserOp(entry.op)) {
      errors.push({
        field: `${fieldBase}.op`,
        message: `must be one of [${PACK_MANIFEST_BROWSER_OPS.join(', ')}], got "${entry.op}"`,
      });
    } else if (isReservedInterceptionOp(entry.op) && !isInterceptionOpAllowed(entry.op)) {
      errors.push({
        field: `${fieldBase}.op`,
        message: `reserved interception op "${entry.op}" is not activated; allowlisted ops: ${listAllowedInterceptionOps()}`,
      });
    }
    if (entry.with !== undefined && !isPlainRecord(entry.with)) {
      errors.push({ field: `${fieldBase}.with`, message: 'must be a YAML mapping when present' });
    }
    if (isPlainRecord(entry.with)) {
      const opName = typeof entry.op === 'string' ? entry.op : '<unknown-op>';
      for (const [withKey, withValue] of Object.entries(entry.with)) {
        if (hasSecretEnvBindingKey(withValue)) {
          if (!isPackSecretEnvReference(withValue)) {
            errors.push({
              field: `${fieldBase}.with.${withKey}`,
              message: '{ secret_env } binding must be { secret_env: "<UPPER_SNAKE>" } or { secret_env: { input: "<name>" } }',
            });
            continue;
          }

          if (typeof withValue.secret_env !== 'string' && !declaredInputs.includes(withValue.secret_env.input)) {
            errors.push({
              field: `${fieldBase}.with.${withKey}`,
              message: `unknown input reference "${withValue.secret_env.input}"`,
            });
            continue;
          }

          if (!isSecretFieldAllowed(opName, withKey)) {
            errors.push({
              field: `${fieldBase}.with.${withKey}`,
              message: `{ secret_env } binding is not permitted on op field "${opName}.${withKey}"; allowlisted fields: ${listAllowlistedSecretFields()}`,
            });
          }
          continue;
        }

        if (!isPackInputReference(withValue)) continue;
        if (!declaredInputs.includes(withValue.input)) {
          errors.push({
            field: `${fieldBase}.with.${withKey}`,
            message: `unknown input reference "${withValue.input}"`,
          });
        }
        if (isSecretFieldAllowed(opName, withKey)) {
          errors.push({
            field: `${fieldBase}.with.${withKey}`,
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
    const fieldBase = `${source}:${field}[${idx}]`;
    if (!isPlainRecord(entry)) {
      errors.push({ field: fieldBase, message: 'must be a YAML mapping' });
      return;
    }

    for (const key of Object.keys(entry)) {
      if (!allowedOutputKeys.has(key)) {
        errors.push({
          field: `${fieldBase}.${key}`,
          message: `unknown output key "${key}" - only \`name\`, \`format\`, and \`description\` are permitted`,
        });
      }
    }

    if (typeof entry.name !== 'string') {
      errors.push({ field: `${fieldBase}.name`, message: 'required string is missing' });
    } else if (!PACK_OUTPUT_NAME_PATTERN.test(entry.name)) {
      errors.push({
        field: `${fieldBase}.name`,
        message: `must match pattern ${PACK_OUTPUT_NAME_PATTERN.source}`,
      });
    }

    if (typeof entry.format !== 'string') {
      errors.push({ field: `${fieldBase}.format`, message: 'required string is missing' });
    } else if (!isPackOutputFormat(entry.format)) {
      errors.push({
        field: `${fieldBase}.format`,
        message: `must be one of [${VALID_OUTPUT_FORMATS.join(', ')}], got "${entry.format}"`,
      });
    }

    if (entry.description !== undefined && typeof entry.description !== 'string') {
      errors.push({ field: `${fieldBase}.description`, message: 'must be a string when present' });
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
