/**
 * Shared assertion helpers for hook test files.
 *
 * Each helper reproduces the throw-message format that its adopting test
 * files already use, byte-for-byte; helpers never normalize expected
 * values. Files whose local helper carries a different message format
 * keep that local helper (throw messages are a frozen surface).
 */

export function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

export function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

export function assertTrue(actual: unknown, message: string): void {
  if (!actual) {
    throw new Error(`${message}: expected truthy value`);
  }
}

export function assertFalse(actual: unknown, message: string): void {
  if (actual) {
    throw new Error(`${message}: expected falsy value`);
  }
}

export function assertNotNull(actual: unknown, msg: string): void {
  if (actual === null || actual === undefined) {
    throw new Error(`${msg}: expected non-null value`);
  }
}

export function assertNull(actual: unknown, msg: string): void {
  if (actual !== null && actual !== undefined) {
    throw new Error(`${msg}: expected null, got ${JSON.stringify(actual)}`);
  }
}

export function assertContains(actual: string, expected: string, msg: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(actual)} to include ${JSON.stringify(expected)}`);
  }
}

export function assertDeepEqual(actual: unknown, expected: unknown, msg: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}
