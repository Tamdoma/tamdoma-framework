import { afterEach, expect, test } from 'bun:test';
import { collectResults, report } from './run-fixtures';
import type { CaseRunner } from './run-fixtures';

// D7 proof (plan criterion 3): the fixture runner collects every case failure
// and exits non-zero instead of stopping at the first thrown error.
const originalLog = console.log;

afterEach(() => {
  console.log = originalLog;
});

function captureLog(): string[] {
  const lines: string[] = [];
  console.log = (message?: unknown) => {
    lines.push(String(message));
  };
  return lines;
}

const seededFailure = (name: string): CaseRunner => ({
  name,
  run: () => {
    throw new Error(`${name} broke`);
  }
});

test('run-fixtures names two seeded failing cases and exits non-zero', async () => {
  const results = await collectResults([seededFailure('seeded-fail-alpha'), seededFailure('seeded-fail-beta')]);
  const lines = captureLog();
  const status = report(results);
  expect(status).toBe(1);
  expect(lines.some((line) => line.startsWith('FAIL seeded-fail-alpha '))).toBe(true);
  expect(lines.some((line) => line.startsWith('FAIL seeded-fail-beta '))).toBe(true);
});

test('run-fixtures keeps collecting past a failing case', async () => {
  const results = await collectResults([
    seededFailure('seeded-fail-alpha'),
    { name: 'seeded-pass', run: () => ({ name: 'seeded-pass', status: 'pass' }) },
    seededFailure('seeded-fail-beta')
  ]);
  expect(results.map((result) => result.status)).toEqual(['fail', 'pass', 'fail']);
});
