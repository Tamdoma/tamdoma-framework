import { BoundaryParseError } from './boundary-error';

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
