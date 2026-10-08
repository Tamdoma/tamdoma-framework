// Runner aggregation contract for verify-variant-plan.ts: every failing case must be
// named and the run exits non-zero, instead of stopping at the first failure.
import { afterEach, describe, expect, test } from 'bun:test';
import { main, selfTest } from '../scripts/verify-variant-plan';

const originalLog = console.log;
const originalError = console.error;

afterEach(() => {
  console.log = originalLog;
  console.error = originalError;
});

function captureLines(): string[] {
  const lines: string[] = [];
  console.log = (message?: unknown) => {
    lines.push(String(message));
  };
  return lines;
}

describe('verify-variant-plan runner aggregation', () => {
  test('self-test names two seeded failing cases and exits non-zero', () => {
    const lines = captureLines();
    const status = selfTest([
      { name: 'explore-freely', expectedStatus: 1 },
      { name: 'fail-count-0', expectedStatus: 0 }
    ]);
    expect(status).toBe(1);
    expect(lines.some((line) => line.startsWith('FAIL explore-freely '))).toBe(true);
    expect(lines.some((line) => line.startsWith('FAIL fail-count-0 '))).toBe(true);
  });

  test('multi-dir run names two failing dirs and exits non-zero', () => {
    console.error = () => {};
    const lines = captureLines();
    const status = main([
      '.claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-count-0',
      '.claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-empty-brief'
    ]);
    expect(status).toBe(1);
    expect(lines).toContain('FAIL .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-count-0');
    expect(lines).toContain('FAIL .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-empty-brief');
  });
});
