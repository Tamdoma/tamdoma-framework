// Runner aggregation contract (D7): the token-contrast self-test case loop
// must name every failing case and return non-zero instead of stopping at the
// first failure. Two seeded wrong expectations prove both are named.
import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';

import { runCases } from '../scripts/verify-token-contrast';

test('website stamping accepts a resolvable large-heading pair below 4.5', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'declared-heading-'));
  try {
    const source: string = readFileSync(resolve(import.meta.dir,
      '../../../hooks/tests/fixtures/declared-surfaces/recordings/design-system/output/tokens.yaml'), 'utf8');
    const tokens: string = source.replace('      text:\n', '      text:\n        reviewHeading: "#888888"\n')
      .replace('heading: "text.primary"', 'heading: "text.reviewHeading"');
    const file: string = join(root, 'tokens.yaml');
    writeFileSync(file, tokens);
    for (const mode of ['--stamp', '--verify']) {
      const result = spawnSync('bun', [resolve(import.meta.dir, '../scripts/verify-token-contrast.ts'), mode, file],
        { encoding: 'utf8' });
      expect(result.status, result.stderr + result.stdout).toBe(0);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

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
