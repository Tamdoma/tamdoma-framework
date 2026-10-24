import { describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Deliberate breaks (done-criterion 2): the capture command must refuse a
// missing grant literal and a dirty worktree before any launch, and its
// spend gate must halt when the recorded spend is below the sum of the
// session result files. These import the command's exported seams; they are
// red until record-homepage-chain.ts exists.
import { parseGrantFlag, runPreflight, spendGate, reviewHandoffs, snapshotRound1 } from '../record-homepage-chain';
import type { ReplayConsumer } from '../lib/satellite-replay-consumer';

const GRANT = 'G11: the two-site paid run replacing failed run 1qwadg under G10 (operator, 2026-10-24)';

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

describe('reviewHandoffs', () => {
  const consumer = { root: '/var/tmp/run-root/evidence/consumer', revision: '', env: {}, trap_log_path: '', trap_preload_flag: '', tracked_bytes: [] } as ReplayConsumer;

  // batch-lane.ts prints absolute handoff paths (join(handoffDirAbs, file)) —
  // proven by run fkz9tx under G8, where joining consumer.root onto the
  // printed line produced the doubled path the run died on.
  test('passes absolute handoff lines through unchanged', () => {
    const line = consumer.root + '/seo/satellite-network/net/08-review/handoffs/rendered-review-r1-b1.json';
    expect(reviewHandoffs('units=3\n' + line + '\n', consumer)).toEqual([line]);
  });

  test('resolves repo-rooted handoff lines against the consumer root', () => {
    const line = '/seo/satellite-network/net/08-review/handoffs/rendered-review-r1-b1.json';
    expect(reviewHandoffs(line + '\n', consumer)).toEqual([consumer.root + line]);
  });
});

describe('snapshotRound1', () => {
  // G11: the run died at the snapshot with ENOENT because round1/ was never
  // created before the first copyFileSync.
  const artifactRoot = (dir: string, withFindings: boolean): string => {
    const root = join(dir, 'artifact');
    for (const site of ['site-1', 'site-2']) {
      mkdirSync(join(root, site, '08-review'), { recursive: true });
      writeFileSync(join(root, site, '08-review', 'site-review.json'), JSON.stringify({ site }));
    }
    mkdirSync(join(root, 'site-2', '05-design-system'), { recursive: true });
    writeFileSync(join(root, 'site-2', '05-design-system', 'design-review-request.json'), '{}');
    if (withFindings) {
      mkdirSync(join(root, '08-review'), { recursive: true });
      writeFileSync(join(root, '08-review', 'variety-findings.json'), '{}');
    }
    return root;
  };

  test('creates the round1 directory and copies findings, reviews and request', () => {
    const dir = mkdtempSync(join(tmpdir(), 'record-chain-round1-'));
    try {
      const root = artifactRoot(dir, true);
      const target = join(dir, 'round1');
      const snap = snapshotRound1(root, target);
      expect(snap.findings).toBe(join(target, 'variety-findings.json'));
      expect(snap.request).toBe(join(target, 'design-review-request.json'));
      expect(snap.reviews['site-1']).toBe(join(target, 'site-review-site-1.json'));
      expect(snap.reviews['site-2']).toBe(join(target, 'site-review-site-2.json'));
      for (const file of [snap.findings!, snap.request, snap.reviews['site-1'], snap.reviews['site-2']]) {
        expect(file.startsWith(target)).toBe(true);
        expect(readFileSync(file, 'utf8').length).toBeGreaterThan(0);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('records findings null when the gate emitted none', () => {
    const dir = mkdtempSync(join(tmpdir(), 'record-chain-round1-'));
    try {
      const snap = snapshotRound1(artifactRoot(dir, false), join(dir, 'round1'));
      expect(snap.findings).toBeNull();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
