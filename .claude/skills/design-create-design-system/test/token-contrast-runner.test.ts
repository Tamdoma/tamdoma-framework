// Runner aggregation contract (D7): the token-contrast self-test case loop
// must name every failing case and return non-zero instead of stopping at the
// first failure. Two seeded wrong expectations prove both are named.
import { describe, expect, test } from 'bun:test';

import { runCases } from '../scripts/verify-token-contrast';

describe('verify-token-contrast runner aggregation', () => {
  test('runCases names two seeded failing cases and returns non-zero', () => {
    const lines: string[] = [];
    const originalLog = console.log;
    console.log = (message?: unknown) => {
      lines.push(String(message));
    };
    try {
      const status = runCases([
        ['seeded-fail-a', () => 0, 1],
        ['seeded-fail-b', () => 1, 0]
      ]);
      expect(status).toBe(1);
    } finally {
      console.log = originalLog;
    }
    expect(lines).toContain('FAIL seeded-fail-a');
    expect(lines).toContain('FAIL seeded-fail-b');
  });
});
