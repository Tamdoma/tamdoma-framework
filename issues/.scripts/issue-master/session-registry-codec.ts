import { BoundaryParseError, type JsonObject, type JsonValue } from './liveness-model';
import { SESSION_REGISTRY_PROTOCOL, type SessionDeclaration } from './session-registry-model';

function asObject(value: JsonValue, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new BoundaryParseError('session-registry', field, 'expected an object');
  return value;
}

function asString(value: JsonValue | undefined, field: string): string {
  if (typeof value !== 'string' || value.length === 0)
    throw new BoundaryParseError('session-registry', field, 'expected a non-empty string');
  return value;
}

function asPositiveInteger(value: JsonValue | undefined, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0)
    throw new BoundaryParseError('session-registry', field, 'expected a positive integer');
  return value;
}

function assertExactKeys(record: JsonObject, keys: readonly string[], field: string): void {
  const actual = Object.keys(record).sort();
  const expected = [...keys].sort();
  if (actual.join('|') !== expected.join('|'))
    throw new BoundaryParseError('session-registry', field, `expected exact keys ${expected.join(', ')}`);
}

function parseTimestamp(value: JsonValue | undefined, field: string): string {
  const timestamp = asString(value, field);
  if (!Number.isFinite(Date.parse(timestamp)) || new Date(timestamp).toISOString() !== timestamp)
    throw new BoundaryParseError('session-registry', field, 'expected an ISO timestamp');
  return timestamp;
}

export function encodeSessionRegistrySegment(value: string): string {
  if (value.length === 0)
    throw new BoundaryParseError('session-registry', 'path segment', 'expected a non-empty identifier');
  return Buffer.from(value, 'utf8').toString('base64url');
}

export function decodeSessionRegistrySegment(value: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(value))
    throw new BoundaryParseError('session-registry', 'path segment', 'expected a base64url path segment');
  const decoded = Buffer.from(value, 'base64url').toString('utf8');
  if (encodeSessionRegistrySegment(decoded) !== value)
    throw new BoundaryParseError('session-registry', 'path segment', 'path segment did not round trip');
  return decoded;
}

export function parseSessionDeclaration(raw: string, source: string): SessionDeclaration {
  let value: JsonValue;
  try {
    value = JSON.parse(raw) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError('session-registry', source, error.message);
    throw error;
  }
  const record = asObject(value, source);
  assertExactKeys(
    record,
    [
      'protocol',
      'sessionId',
      'workspaceId',
      'paneId',
      'cwd',
      'declaredAt',
      'claimantPid',
      'claimantStartedAt',
      'claimantExecutable'
    ],
    source
  );
  if (asString(record.protocol, `${source}.protocol`) !== SESSION_REGISTRY_PROTOCOL)
    throw new BoundaryParseError('session-registry', source, `expected ${SESSION_REGISTRY_PROTOCOL}`);
  return {
    sessionId: asString(record.sessionId, `${source}.sessionId`),
    workspaceId: asString(record.workspaceId, `${source}.workspaceId`),
    paneId: asString(record.paneId, `${source}.paneId`),
    cwd: asString(record.cwd, `${source}.cwd`),
    declaredAt: parseTimestamp(record.declaredAt, `${source}.declaredAt`),
    claimantPid: asPositiveInteger(record.claimantPid, `${source}.claimantPid`),
    claimantStartedAt: asString(record.claimantStartedAt, `${source}.claimantStartedAt`),
    claimantExecutable: asString(record.claimantExecutable, `${source}.claimantExecutable`)
  };
}

export function renderSessionDeclaration(declaration: SessionDeclaration): string {
  return `${JSON.stringify({ protocol: SESSION_REGISTRY_PROTOCOL, ...declaration }, null, 2)}\n`;
}
