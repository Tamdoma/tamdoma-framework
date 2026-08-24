import { BoundaryParseError, type JsonObject, type JsonValue } from './liveness-model';
import {
  SESSION_REGISTRATION_JOURNAL_PROTOCOL,
  SESSION_REGISTRY_PROTOCOL,
  type SessionDeclaration,
  type SessionRegistrationJournalEntry
} from './session-registry-model';

function asObject(value: JsonValue, field: string, boundary = 'session-registry'): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new BoundaryParseError(boundary, field, 'expected an object');
  return value;
}

function asString(value: JsonValue | undefined, field: string, boundary = 'session-registry'): string {
  if (typeof value !== 'string' || value.length === 0)
    throw new BoundaryParseError(boundary, field, 'expected a non-empty string');
  return value;
}

function asPositiveInteger(value: JsonValue | undefined, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0)
    throw new BoundaryParseError('session-registry', field, 'expected a positive integer');
  return value;
}

function assertExactKeys(
  record: JsonObject,
  keys: readonly string[],
  field: string,
  boundary = 'session-registry'
): void {
  const actual = Object.keys(record).sort();
  const expected = [...keys].sort();
  if (actual.join('|') !== expected.join('|'))
    throw new BoundaryParseError(boundary, field, `expected exact keys ${expected.join(', ')}`);
}

function parseTimestamp(value: JsonValue | undefined, field: string, boundary = 'session-registry'): string {
  const timestamp = asString(value, field, boundary);
  if (!Number.isFinite(Date.parse(timestamp)) || new Date(timestamp).toISOString() !== timestamp)
    throw new BoundaryParseError(boundary, field, 'expected an ISO timestamp');
  return timestamp;
}

function asNullableString(value: JsonValue | undefined, field: string, boundary: string): string | null {
  if (value === null) return null;
  if (typeof value !== 'string') throw new BoundaryParseError(boundary, field, 'expected a string or null');
  return value;
}

export { decodeSessionRegistrySegment, encodeSessionRegistrySegment } from '../lifecycle/path-segment-codec';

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

export function parseSessionRegistrationJournalEntry(raw: string, source: string): SessionRegistrationJournalEntry {
  const boundary = 'session-registration-journal';
  let value: JsonValue;
  try {
    value = JSON.parse(raw) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError(boundary, source, error.message);
    throw error;
  }
  const record = asObject(value, source, boundary);
  assertExactKeys(
    record,
    ['protocol', 'source', 'sessionId', 'workspaceId', 'paneId', 'attemptedAt', 'result', 'failureCategory', 'message'],
    source,
    boundary
  );
  if (asString(record.protocol, `${source}.protocol`, boundary) !== SESSION_REGISTRATION_JOURNAL_PROTOCOL)
    throw new BoundaryParseError(boundary, source, `expected ${SESSION_REGISTRATION_JOURNAL_PROTOCOL}`);
  const journalSource = asString(record.source, `${source}.source`, boundary);
  if (journalSource !== 'session-start' && journalSource !== 'stop-repair')
    throw new BoundaryParseError(boundary, `${source}.source`, 'expected a registration journal source');
  const result = asString(record.result, `${source}.result`, boundary);
  if (result !== 'registered' && result !== 'skipped-live' && result !== 'failed')
    throw new BoundaryParseError(boundary, `${source}.result`, 'expected a registration journal result');
  return {
    protocol: SESSION_REGISTRATION_JOURNAL_PROTOCOL,
    source: journalSource,
    sessionId: asString(record.sessionId, `${source}.sessionId`, boundary),
    workspaceId: asString(record.workspaceId, `${source}.workspaceId`, boundary),
    paneId: asString(record.paneId, `${source}.paneId`, boundary),
    attemptedAt: parseTimestamp(record.attemptedAt, `${source}.attemptedAt`, boundary),
    result,
    failureCategory: asNullableString(record.failureCategory, `${source}.failureCategory`, boundary),
    message: asNullableString(record.message, `${source}.message`, boundary)
  };
}

export function renderSessionRegistrationJournalEntry(entry: SessionRegistrationJournalEntry): string {
  return JSON.stringify(entry);
}
