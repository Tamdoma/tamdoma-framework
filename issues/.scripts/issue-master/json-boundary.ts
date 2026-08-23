import type { JsonObject, JsonValue } from './liveness-model';
import { BoundaryParseError } from './liveness-model';

export function parseJson(raw: string, source: string): JsonValue {
  try {
    return JSON.parse(raw) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError('json', source, error.message);
    throw error;
  }
}

export function asArray(value: JsonValue, field: string): JsonValue[] {
  if (!Array.isArray(value)) throw new BoundaryParseError('json', field, 'expected an array');
  return value;
}

export function asBoolean(value: JsonValue, field: string): boolean {
  if (typeof value !== 'boolean') throw new BoundaryParseError('json', field, 'expected a boolean');
  return value;
}

export function asNullableString(value: JsonValue, field: string): string | null {
  return value === null ? null : asString(value, field);
}

export function asNumber(value: JsonValue, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new BoundaryParseError('json', field, 'expected a finite number');
  return value;
}

export function asObject(value: JsonValue, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new BoundaryParseError('json', field, 'expected an object');
  return value;
}

export function asString(value: JsonValue, field: string): string {
  if (typeof value !== 'string') throw new BoundaryParseError('json', field, 'expected a string');
  return value;
}

export function assertExactKeys(record: JsonObject, keys: readonly string[], field: string): void {
  const unexpected = Object.keys(record).filter((key) => !keys.includes(key));
  if (unexpected.length > 0) throw new BoundaryParseError('json', field, `unexpected key(s): ${unexpected.join(', ')}`);
  const missing = keys.filter((key) => record[key] === undefined);
  if (missing.length > 0) throw new BoundaryParseError('json', field, `missing key(s): ${missing.join(', ')}`);
}

export function assertOneOf<T extends string>(value: string, options: readonly T[], field: string): T {
  if (options.includes(value as T)) return value as T;
  throw new BoundaryParseError('json', field, `expected one of ${options.join(', ')}, got ${JSON.stringify(value)}`);
}

export function required(record: JsonObject, key: string, field: string): JsonValue {
  const value = record[key];
  if (value === undefined) throw new BoundaryParseError('json', field, `missing ${key}`);
  return value;
}
