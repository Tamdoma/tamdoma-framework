import { describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { lstatSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Deliberate breaks (done-criterion 2): the capture command must refuse a
// missing grant literal and a dirty worktree before any launch, and its
// spend gate must halt when the recorded spend is below the sum of the
// session result files. These import the command's exported seams; they are
// red until record-homepage-chain.ts exists.
import { parseGrantFlag, runPreflight, spendGate, reviewHandoffs, snapshotRound1, reviewManifestRel, assertAcceptance, writeRecordingSet, injectDesignSelfCheck, injectDisplayLineBound, parseAuditContrastHalt, buildSessionRoot } from '../record-homepage-chain';
import { palettePairFindings } from '../check-homepage-contrast';
import { parseContrastTokens } from '../../../skills/test-audit-satellite-network/scripts/contrast-core';
import { displayLineOverruns } from '../lib/homepage-lookalike';
import type { ReplayConsumer } from '../lib/satellite-replay-consumer';
import type { WaveRecord } from '../record-homepage-chain';
import type { ConsumerPaths } from '../run-satellite-live-replay';
import type { SessionRecord } from '../lib/session-trace';
import { existsSync, readdirSync } from 'node:fs';

const GRANT = 'G23: the two-site rerun replacing failed G22 under per-session working roots and the sampled-route contrast check (operator, 2026-10-24)';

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

// Operator direction 2026-10-24: design sessions self-check rendered contrast
// before their log, and an audited-build homepage contrast halt routes into
// the designed site's one repair instead of killing the run.
describe('injectDesignSelfCheck', () => {
  const RELS = [
    '.claude/skills/design-satellite-homepage/subroutines/units/site-design.md',
    '.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md',
  ];
  const consumerWithSubroutines = (): { root: string; consumer: ReplayConsumer } => {
    const root = mkdtempSync(join(tmpdir(), 'record-chain-inject-'));
    for (const rel of RELS) {
      mkdirSync(join(root, rel, '..'), { recursive: true });
      writeFileSync(join(root, rel), '# Subroutine\n');
    }
    return { root, consumer: { root } as ReplayConsumer };
  };

  test('appends the self-check block to both design subroutines', () => {
    const { root, consumer } = consumerWithSubroutines();
    try {
      injectDesignSelfCheck(consumer);
      for (const rel of RELS) {
        const text = readFileSync(join(root, rel), 'utf8');
        expect(text).toContain('check-homepage-contrast.ts');
        expect(text).toContain('injected-by-record-homepage-chain');
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('is idempotent across re-runs', () => {
    const { root, consumer } = consumerWithSubroutines();
    try {
      injectDesignSelfCheck(consumer);
      injectDesignSelfCheck(consumer);
      const text = readFileSync(join(root, RELS[0]), 'utf8');
      expect(text.split('injected-by-record-homepage-chain').length - 1).toBe(1);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('parseAuditContrastHalt', () => {
  const stderr = (body: string): string => 'HALT NETWORK_BUILD_FAILED site=site-2: ' + body;

  test('parses the G17 shape: measured findings on the homepage route', () => {
    const body = '{"findings":[{"route":"index","scheme":"dark","measuredRatio":1.07,"requiredRatio":4.5}]}';
    const parsed = parseAuditContrastHalt(stderr(body));
    expect(parsed).not.toBeNull();
    expect(parsed!.site).toBe('site-2');
    expect(parsed!.homepageFindings).toHaveLength(1);
  });

  test('returns null when no homepage finding is present', () => {
    const body = '{"findings":[{"route":"/about","measuredRatio":1.07}]}';
    expect(parseAuditContrastHalt(stderr(body))).toBeNull();
  });

  test('returns null on non-contrast halts and malformed stderr', () => {
    expect(parseAuditContrastHalt('HALT NETWORK_BUILD_FAILED site=site-1: BODY_H1_PRESENT')).toBeNull();
    expect(parseAuditContrastHalt('some other failure')).toBeNull();
    expect(parseAuditContrastHalt(stderr('{findings: not-json}'))).toBeNull();
  });
});

// Operator direction 2026-10-24 (G19 postmortem): a planted look-alike dies
// when site-1's authored home.html binds {{display.line.<n>}} past site-2's
// display lines. Design sessions get the peer bound plus a self-check, and
// the overrange scan is shared with the planted precondition.
describe('injectDisplayLineBound', () => {
  const RELS = [
    '.claude/skills/design-satellite-homepage/subroutines/units/site-design.md',
    '.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md',
  ];

  test('appends the bound and self-check to both design subroutines', () => {
    const root = mkdtempSync(join(tmpdir(), 'record-chain-lines-'));
    try {
      for (const rel of RELS) {
        mkdirSync(join(root, rel, '..'), { recursive: true });
        writeFileSync(join(root, rel), '# Subroutine\n');
      }
      injectDisplayLineBound({ root } as ReplayConsumer, join(root, 'artifacts'));
      for (const rel of RELS) {
        const text = readFileSync(join(root, rel), 'utf8');
        expect(text).toContain('check-homepage-line-bindings.ts');
        expect(text).toContain('injected-line-bound-by-record-homepage-chain');
        expect(text).toContain('home-display.json');
      }
      injectDisplayLineBound({ root } as ReplayConsumer, join(root, 'artifacts'));
      const text = readFileSync(join(root, RELS[0]), 'utf8');
      expect(text.split('injected-line-bound-by-record-homepage-chain').length - 1).toBe(1);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('displayLineOverruns', () => {
  test('flags only indexes beyond the display lines count', () => {
    const html = '<h1>{{display.headline}}</h1><p>{{display.line.1}}</p><p>{{display.line.2}}</p><p>{{display.line.3}}</p>';
    expect(displayLineOverruns(html, 3)).toEqual([]);
    expect(displayLineOverruns(html, 2)).toEqual([3]);
    expect(displayLineOverruns(html, 1)).toEqual([2, 3]);
    expect(displayLineOverruns(html, 0)).toEqual([1, 2, 3]);
  });

  test('ignores non-line display bindings and other kinds', () => {
    const html = '<h1>{{display.headline}}</h1><a href="{{route.about}}">x</a>{{copy.opening}}';
    expect(displayLineOverruns(html, 0)).toEqual([]);
  });
});

// Criterion 1 / review F2: each session launches under its own working root,
// a fresh dir whose top level links the consumer's tree (shared artifacts and
// .spec lane state resolve through it) with a real .temp holding the
// session's own hook-capture dir.
describe('buildSessionRoot', () => {
  test('links the consumer entries and carries a real .temp/hook-capture', () => {
    const consumer = mkdtempSync(join(tmpdir(), 'record-chain-consumer-'));
    const runRoot = mkdtempSync(join(tmpdir(), 'record-chain-runroot-'));
    try {
      mkdirSync(join(consumer, 'seo'), { recursive: true });
      mkdirSync(join(consumer, '.spec'), { recursive: true });
      mkdirSync(join(consumer, '.temp'), { recursive: true });
      writeFileSync(join(consumer, 'package.json'), '{}');
      const root = buildSessionRoot({ root: consumer } as ReplayConsumer, runRoot, 'W2-site-1');
      expect(root.startsWith(join(runRoot, 'sessions') + '/')).toBe(true);
      expect(root !== consumer).toBe(true);
      expect(lstatSync(join(root, 'seo')).isSymbolicLink()).toBe(true);
      expect(lstatSync(join(root, '.spec')).isSymbolicLink()).toBe(true);
      // .temp is a real per-session dir with the capture dir ready.
      expect(lstatSync(join(root, '.temp')).isSymbolicLink()).toBe(false);
      expect(existsSync(join(root, '.temp', 'hook-capture'))).toBe(true);
      // Writes through the linked tree land in the consumer.
      writeFileSync(join(root, 'seo', 'out.json'), '{}');
      expect(existsSync(join(consumer, 'seo', 'out.json'))).toBe(true);
      // A second session root shares the consumer but not the .temp dir.
      const root2 = buildSessionRoot({ root: consumer } as ReplayConsumer, runRoot, 'W2-site-2');
      expect(root2 !== root).toBe(true);
    } finally {
      rmSync(consumer, { recursive: true, force: true });
      rmSync(runRoot, { recursive: true, force: true });
    }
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
      const verdict = spendGate([join(dir, 'capture')], join(dir, 'spend.json'));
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
      expect(spendGate([join(dir, 'capture')], join(dir, 'spend.json')).ok).toBe(true);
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

describe('reviewManifestRel', () => {
  test('prefers the dispatch manifest the review wave wrote', () => {
    const dir = mkdtempSync(join(tmpdir(), 'record-chain-manifest-'));
    try {
      mkdirSync(join(dir, '08-review'), { recursive: true });
      writeFileSync(join(dir, '08-review', '_dispatch-manifest.yaml'), 'dispatch: true\n');
      expect(reviewManifestRel(dir, '/seo/satellite-network/net')).toBe('/seo/satellite-network/net/08-review/_dispatch-manifest.yaml');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  test('falls back to the prep review-manifest when the wave wrote none', () => {
    const dir = mkdtempSync(join(tmpdir(), 'record-chain-manifest-'));
    try {
      expect(reviewManifestRel(dir, '/seo/satellite-network/net')).toBe('/seo/satellite-network/net/08-review/review-manifest.yaml');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('assertAcceptance', () => {
  const pathsWith = (dir: string, acceptance: Record<string, unknown>): ConsumerPaths => {
    const artifactRoot = join(dir, 'artifact');
    for (const site of ['site-1', 'site-2']) {
      const dir2 = join(artifactRoot, site, '05-design-system', 'homepage-design');
      mkdirSync(dir2, { recursive: true });
      writeFileSync(join(dir2, 'manifest.json'), JSON.stringify({ acceptance: acceptance[site] ?? null }));
    }
    return { artifactRoot } as ConsumerPaths;
  };
  test('passes when both design manifests carry acceptance', () => {
    const dir = mkdtempSync(join(tmpdir(), 'record-chain-accept-'));
    try {
      expect(() => assertAcceptance(pathsWith(dir, { 'site-1': { pass: true }, 'site-2': { pass: true } }))).not.toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  test('fails when a manifest carries acceptance null', () => {
    const dir = mkdtempSync(join(tmpdir(), 'record-chain-accept-'));
    try {
      expect(() => assertAcceptance(pathsWith(dir, { 'site-1': { pass: true } }))).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// G11 died on the first copy of this block; the post-gate path must be
// fully stub-run before another paid run burns.
describe('writeRecordingSet stub-run', () => {
  const consumerRoot = '/virtual/consumer';

  const session = (id: string, capDir: string, transcript: string): SessionRecord => {
    const dispatch = {
      session_id: id,
      skill: 'dev-render-satellite',
      handoff_path: 'handoffs/' + id + '.json',
      tool_use_id: 'tu-' + id,
      agent_id: 'ag-' + id,
      child_transcript_path: transcript,
      dispatched_at: 't0',
      stopped_at: 't1',
    };
    // Per-session working roots (criterion 1 / review F2): captures live
    // under <cwd>/.temp/hook-capture, so fabricate that shape per session.
    const root = join(capDir, 'session-' + id);
    mkdirSync(join(root, '.temp', 'hook-capture'), { recursive: true });
    const cap = join(root, '.temp', 'hook-capture');
    writeFileSync(join(cap, 'pretool-tu-' + id + '.json'), '{}');
    writeFileSync(join(cap, 'posttool-tu-' + id + '.json'), '{}');
    writeFileSync(join(cap, 'subagentstop-ag-' + id + '.json'), '{}');
    writeFileSync(join(cap, 'result-' + id + '.json'), JSON.stringify({ total_cost_usd: 0.5 }));
    return { argv: ['claude'], cwd: root, session_id: id, dispatches: [dispatch] };
  };

  test('writes every stage dir, dispatch capture, meta and spend ledger', () => {
    const dir = mkdtempSync(join(tmpdir(), 'record-chain-set-'));
    try {
      const artifactRoot = join(dir, 'artifact');
      const controlRoot = join(dir, 'control');
      const planted = join(dir, 'planted');
      const capDir = join(dir, 'capture');
      const round1Dir = join(dir, 'round1');
      mkdirSync(capDir, { recursive: true });
      mkdirSync(planted, { recursive: true });
      writeFileSync(join(planted, 'palette.json'), '{}');
      writeFileSync(join(planted, 'PLANTED.md'), '# planted\n');

      for (const site of ['site-1', 'site-2']) {
        mkdirSync(join(artifactRoot, site, '04-content'), { recursive: true });
        writeFileSync(join(artifactRoot, site, '04-content', 'home-display.json'), '{"consumer":"' + consumerRoot + '/x"}');
        mkdirSync(join(artifactRoot, site, '05-design-system', 'homepage-design'), { recursive: true });
        writeFileSync(join(artifactRoot, site, '05-design-system', 'homepage-design', 'manifest.json'), '{"a":1}');
        mkdirSync(join(artifactRoot, site, '08-review'), { recursive: true });
        writeFileSync(join(artifactRoot, site, '08-review', 'site-review.json'), '{"r":1}');
      }
      mkdirSync(join(artifactRoot, '00-network'), { recursive: true });
      writeFileSync(join(artifactRoot, '00-network', 'homepage-directions.json'), '{"d":1}');
      writeFileSync(join(artifactRoot, '00-network', 'renderer-upgrade.json'), '{"to_version":"1.11.0","site_ids":["site-2","site-1"]}');
      writeFileSync(join(artifactRoot, 'site-2', '05-design-system', 'design-review-request.json'), '{"q":1}');
      // The planted snapshot is captured at plant time, separate from the
      // live design dir the W5 repair later rewrites.
      const snapshotDir = join(dir, 'snapshots');
      const stageSnapshot = (stage: string, body: string): string => {
        const d = join(snapshotDir, stage);
        mkdirSync(d, { recursive: true });
        writeFileSync(join(d, 'manifest.json'), body);
        return d;
      };
      const snapshots = {
        site1: stageSnapshot('s3-site-1-design', '{"revision":1,"acceptance":null}'),
        planted: stageSnapshot('s3-site-2-planted', '{"revision":1,"acceptance":null}'),
        repair: stageSnapshot('r4-site-2-repair', '{"revision":2,"repairs_used":1,"acceptance":null}'),
      };
      mkdirSync(join(artifactRoot, '08-review'), { recursive: true });
      writeFileSync(join(artifactRoot, '08-review', 'variety-findings.json'), '{"f":1}');
      mkdirSync(join(controlRoot, 'network-review-verify'), { recursive: true });
      writeFileSync(join(controlRoot, 'network-review-verify', 'gate1.json'), '{"g":1}');
      writeFileSync(join(controlRoot, 'network-review-verify', 'gate2.json'), '{"g":2}');

      const transcript = join(capDir, 'transcript.jsonl');
      writeFileSync(transcript, '{"type":"assistant"}\n');
      const wave = (id: string): WaveRecord => ({
        sessions: [session(id, capDir, transcript)],
        expectedTierFor: () => ({ model: 'm', effort: 'e' }),
      });
      const waves: Record<string, WaveRecord> = { W1: wave('w1'), W2: wave('w2'), W3: wave('w3'), W4: wave('w4'), W5: wave('w5'), W6: wave('w6') };
      const spendPath = join(dir, 'spend.json');
      writeFileSync(spendPath, JSON.stringify({ cumulative: 1 }));
      const round1 = snapshotRound1(artifactRoot, round1Dir);
      const recordingsRoot = join(dir, 'recordings');

      const consumer = { root: consumerRoot } as ReplayConsumer;
      const paths = { artifactRoot, networkOut: '/seo/satellite-network/net' } as ConsumerPaths;
      writeRecordingSet({
        consumer,
        paths,
        waves,
        reviewGate1RepairsAbs: join(controlRoot, 'network-review-verify', 'gate1.json'),
        reviewGate2RepairsAbs: join(controlRoot, 'network-review-verify', 'gate2.json'),
        round1,
        designSnapshotsAbs: snapshots,
        out: { recordingsRoot, plantedRoot: planted, spendPath },
      });
      // The planted stage carries the plant-time snapshot, not the repaired dir.
      const plantedManifest = JSON.parse(readFileSync(join(recordingsRoot, 's3-site-2-planted/homepage-design/manifest.json'), 'utf8')) as { revision: number };
      expect(plantedManifest.revision).toBe(1);
      // Stage-boundary state (review F1): the recorded manifests carry no
      // post-gate acceptance, and r4 reads the repair snapshot's revision 2.
      const s3aManifest = JSON.parse(readFileSync(join(recordingsRoot, 's3-site-1-design/homepage-design/manifest.json'), 'utf8')) as { acceptance: unknown };
      const r4Manifest = JSON.parse(readFileSync(join(recordingsRoot, 'r4-site-2-repair/homepage-design/manifest.json'), 'utf8')) as { revision: number; repairs_used: number };
      expect(s3aManifest.acceptance).toBeNull();
      expect(r4Manifest.revision).toBe(2);

      // Stage dirs and their pinned files exist; dispatch captures landed.
      for (const rel of [
        's1-display-copy/site-1/04-content/home-display.json',
        's1-display-copy/site-2/04-content/home-display.json',
        's1-display-copy/meta.json',
        's1-display-copy/dispatch-1/session.json',
        's1-display-copy/dispatch-1/transcript.jsonl',
        's2-network-design-plan/homepage-directions.json',
        's2-network-design-plan/renderer-upgrade.json',
        's2-network-design-plan/meta.json',
        's3-site-1-design/homepage-design/manifest.json',
        's3-site-1-design/meta.json',
        's3-site-2-planted/homepage-design/manifest.json',
        's3-site-2-planted/homepage-design/',
        's3-site-2-planted/palette.json',
        's3-site-2-planted/PLANTED.md',
        's3-site-2-planted/spec-note.md',
        's3-site-2-planted/meta.json',
        'r4-site-2-repair/homepage-design/manifest.json',
        'r4-site-2-repair/design-review-request.json',
        'r4-site-2-repair/meta.json',
        's5-review-negative/variety-findings.json',
        's5-review-negative/site-1/site-review.json',
        's5-review-negative/site-2/site-review.json',
        's5-review-negative/repairs.json',
        's5-review-negative/design-review-request.json',
        's5-review-negative/meta.json',
        's5-review-accept/variety-findings.json',
        's5-review-accept/site-1/site-review.json',
        's5-review-accept/site-2/site-review.json',
        's5-review-accept/repairs.json',
        's5-review-accept/meta.json',
        'spend.json',
      ]) {
        expect(existsSync(join(recordingsRoot, rel))).toBe(true);
      }
      // Consumer paths are rewritten to the placeholder.
      const display = JSON.parse(readFileSync(join(recordingsRoot, 's1-display-copy/site-1/04-content/home-display.json'), 'utf8')) as { consumer: string };
      expect(display.consumer).toBe('{{CONSUMER_ROOT}}/x');
      // The staged dir does not survive the swap.
      expect(existsSync(recordingsRoot + '.next')).toBe(false);
      // Six waves, one dispatch each: three dispatch dirs per stage with a
      // wave; site-2 planted carries no dispatches.
      expect(readdirSync(join(recordingsRoot, 's5-review-accept')).filter((n) => n.startsWith('dispatch-'))).toEqual(['dispatch-1']);
      expect(readdirSync(join(recordingsRoot, 's3-site-2-planted')).filter((n) => n.startsWith('dispatch-'))).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('keeps landed recordings when a copy mid-set fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'record-chain-set-'));
    try {
      const recordingsRoot = join(dir, 'recordings');
      mkdirSync(join(recordingsRoot, 'prior'), { recursive: true });
      writeFileSync(join(recordingsRoot, 'prior', 'meta.json'), '{}');
      const artifactRoot = join(dir, 'artifact');
      mkdirSync(artifactRoot, { recursive: true });
      const capDir = join(dir, 'capture');
      mkdirSync(capDir, { recursive: true });
      const planted = join(dir, 'planted');
      mkdirSync(planted, { recursive: true });
      const consumer = { root: consumerRoot } as ReplayConsumer;
      const paths = { artifactRoot, networkOut: '/n' } as ConsumerPaths;
      // site-1 display copy missing → the first copyRewritten throws.
      expect(() => writeRecordingSet({
        consumer,
        paths,
        designSnapshotsAbs: {
          site1: join(dir, 'absent-site1'),
          planted: join(dir, 'absent-planted'),
          repair: join(dir, 'absent-repair'),
        },
        waves: {},
        reviewGate1RepairsAbs: join(dir, 'g1.json'),
        reviewGate2RepairsAbs: join(dir, 'g2.json'),
        round1: { findings: null, reviews: {}, request: join(dir, 'req.json') },
        out: { recordingsRoot, plantedRoot: planted, spendPath: join(dir, 'spend.json') },
      })).toThrow();
      expect(existsSync(join(recordingsRoot, 'prior', 'meta.json'))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// G21 postmortem: the audited frozen bundle halts SEMANTIC_CONTRAST on every
// scheme/surface/role pair below 4.5 while the dev-source stylesheet never
// asserts them — site-1's palette died on light/base/inverse (1.03) after the
// session's own contrast check passed. palettePairFindings mirrors the
// bundle's flat 4.5 rule over the token model.
describe('palettePairFindings', () => {
  // The committed G20 s3-site-1 palette passed the audited frozen bundle;
  // mutating light.base/inverse reproduces G21's halted pair.
  const recordedPalette = (): Parameters<typeof parseContrastTokens>[0] => (JSON.parse(readFileSync(
    join(__dirname, '..', '..', '..', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'homepage-chain', 'recordings', 's3-site-1-design', 'homepage-design', 'manifest.json'),
    'utf8',
  )) as { palette: Parameters<typeof parseContrastTokens>[0] }).palette;

  test('passes the committed G20 palette', () => {
    expect(palettePairFindings(parseContrastTokens(recordedPalette()))).toEqual([]);
  });

  test('flags the G21 inverse-on-base pair at 1.03', () => {
    const palette = recordedPalette() as { semantic: { colors: Record<string, { surface: Record<string, string>; surface_foreground: Record<string, Record<string, string>>; text: Record<string, string> }> } };
    palette.semantic.colors.light.surface.base = '#fbf5ea';
    palette.semantic.colors.light.surface_foreground.base.inverse = 'text.inverse';
    palette.semantic.colors.light.text.inverse = '#fff8ee';
    const findings = palettePairFindings(parseContrastTokens(palette));
    expect(findings.some((f) => f.selector === 'semantic.colors.light.surface_foreground.base.inverse')).toBe(true);
    expect(findings.every((f) => (f.measuredRatio ?? 99) < 4.5)).toBe(true);
  });
});
