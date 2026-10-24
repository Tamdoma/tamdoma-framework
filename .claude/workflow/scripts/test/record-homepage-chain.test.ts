import { describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Deliberate breaks (done-criterion 2): the capture command must refuse a
// missing grant literal and a dirty worktree before any launch, and its
// spend gate must halt when the recorded spend is below the sum of the
// session result files. These import the command's exported seams; they are
// red until record-homepage-chain.ts exists.
import { parseGrantFlag, runPreflight, spendGate } from '../record-homepage-chain';

const GRANT = 'G8: the two-site paid run replacing failed run 1dcd4a0a under G7 (operator, 2026-10-24)';

describe('parseGrantFlag', () => {
  test('accepts the exact grant literal', () => {
    expect(parseGrantFlag(['--grant', GRANT])).toBe(GRANT);
  });
  test('refuses a missing literal', () => {
    expect(() => parseGrantFlag([])).toThrow();
    expect(() => parseGrantFlag(['--grant'])).toThrow();
  });
  test('refuses a different literal', () => {
    expect(() => parseGrantFlag(['--grant', 'anything else'])).toThrow();
  });
});

describe('runPreflight dirty-worktree refusal', () => {
  test('refuses a worktree with uncommitted changes before any consumer work', () => {
    const root = mkdtempSync(join(tmpdir(), 'record-chain-dirty-'));
    try {
      execFileSync('git', ['init', '-q'], { cwd: root });
      execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'init', '--allow-empty'], { cwd: root });
      writeFileSync(join(root, 'dirty.txt'), 'uncommitted\n');
      expect(() => runPreflight(root)).toThrow();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('spendGate', () => {
  const fixture = (recorded: number, results: number[]): string => {
    const dir = mkdtempSync(join(tmpdir(), 'record-chain-spend-'));
    const capture = join(dir, 'capture');
    mkdirSync(capture, { recursive: true });
    results.forEach((cost, index) => {
      writeFileSync(join(capture, 'result-session-' + index + '.json'), JSON.stringify({ total_cost_usd: cost }));
    });
    const ledger = join(dir, 'spend.json');
    writeFileSync(ledger, JSON.stringify({ cumulative: recorded }));
    return dir;
  };

  test('stops when the ledger total is below the recorded result-file sum', () => {
    const dir = fixture(1.0, [0.8, 0.5]);
    try {
      const verdict = spendGate(join(dir, 'capture'), join(dir, 'spend.json'));
      expect(verdict.ok).toBe(false);
      expect(verdict.actual).toBeCloseTo(1.3);
      expect(verdict.recorded).toBeCloseTo(1.0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('passes when the ledger equals the recorded result-file sum', () => {
    const dir = fixture(1.3, [0.8, 0.5]);
    try {
      expect(spendGate(join(dir, 'capture'), join(dir, 'spend.json')).ok).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
