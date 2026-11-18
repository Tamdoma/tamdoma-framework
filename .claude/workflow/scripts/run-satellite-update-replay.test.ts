/**
 * Checkpoint-compare tests: the cadence member/non-member split passes, and a
 * peer's byte change, maintenance change, or ledger-entry change each fail.
 * Fixtures construct CheckpointRun records directly; no consumer or ledger
 * files are touched.
 */

import { describe, expect, test } from 'bun:test';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { spawnSync } from 'node:child_process';
import * as os from 'os';
import {
  compareCheckpoints,
  type CheckpointRun,
  type CheckpointSite,
} from './run-satellite-update-replay';
import type { CycleSite } from '../../workspaces/seo/satellite-network/lib/update-cycle';
import type { SiteLedger } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const cycleEntry = (siteId: string): CycleSite => ({
  site_id: siteId,
  suggestions_sha256: 'a'.repeat(64),
  baseline_revision: 'rev1',
  baseline_dist_tree_hash: 'b'.repeat(64),
  ideas: [],
  state: 'open',
});

const siteEntry = (siteId: string, overrides: Partial<CheckpointSite> = {}): CheckpointSite => ({
  site_id: siteId,
  tree_hash: 't-' + siteId,
  maintenance: { 'page-inventory.json': 'm-' + siteId },
  ledger_entry_sha256: 'l-' + siteId,
  cycle_entry: null,
  ...overrides,
});

const ledgerEntry = (siteId: string): SiteLedger => ({
  site_id: siteId,
  current_state: 'live',
  domain: { mode: 'existing', name: siteId + '.example', status: 'configured' },
  drip_state: 'idle',
  drip_last_run_ts: null,
});

// Two sites: site-1 processed/intended, site-2 the peer.
const before: CheckpointRun = {
  checkpoint: {
    label: 'before-cycle-1-cadence',
    intended_sites: ['site-1'],
    sites: [siteEntry('site-1'), siteEntry('site-2')],
  },
  detail: new Map([
    ['site-1', { ledger_entry: ledgerEntry('site-1'), cycle_id: null }],
    ['site-2', { ledger_entry: ledgerEntry('site-2'), cycle_id: null }],
  ]),
  cycle_ids: [],
  cycle_sites: {},
};

const cadenceAfter = (): CheckpointRun => ({
  checkpoint: {
    label: 'after-cycle-1-cadence',
    intended_sites: ['site-1'],
    sites: [
      siteEntry('site-1', {
        maintenance: {
          'page-inventory.json': 'm-site-1',
          'drip-suggestions.json': 'new-suggestions',
          'drip-history.json': 'new-history',
        },
        ledger_entry_sha256: 'l-site-1-drip',
        cycle_entry: cycleEntry('site-1'),
      }),
      siteEntry('site-2'),
    ],
  },
  detail: new Map([
    ['site-1', {
      ledger_entry: { ...ledgerEntry('site-1'), drip_state: 'suggested', drip_last_run_ts: '2026-05-10T00:00:00Z' } as SiteLedger,
      cycle_id: 'cycle-1',
    }],
    ['site-2', { ledger_entry: ledgerEntry('site-2'), cycle_id: null }],
  ]),
  cycle_ids: ['cycle-1'],
  cycle_sites: { 'cycle-1': ['site-1'] },
});

// Cycle-2 pair: a member may hold a prior deployed entry and still gain a
// fresh entry in the appended cycle.
const cycle2Pair = (): { before2: CheckpointRun; after: CheckpointRun } => {
  const before2: CheckpointRun = {
    checkpoint: {
      label: 'before-cycle-2-cadence',
      intended_sites: ['site-1'],
      sites: [siteEntry('site-1', { cycle_entry: cycleEntry('site-1') }), siteEntry('site-2')],
    },
    detail: new Map([
      ['site-1', { ledger_entry: ledgerEntry('site-1'), cycle_id: 'cycle-1' }],
      ['site-2', { ledger_entry: ledgerEntry('site-2'), cycle_id: null }],
    ]),
    cycle_ids: ['cycle-1'],
    cycle_sites: { 'cycle-1': ['site-1'] },
  };
  const after = cadenceAfter();
  after.cycle_ids = ['cycle-1', 'cycle-2'];
  after.cycle_sites = { 'cycle-1': ['site-1'], 'cycle-2': ['site-1'] };
  after.detail.set('site-1', {
    ledger_entry: { ...ledgerEntry('site-1'), drip_state: 'active', drip_last_run_ts: '2026-08-10T00:00:00Z' } as SiteLedger,
    cycle_id: 'cycle-2',
  });
  return { before2, after };
};

describe('compareCheckpoints cadence', () => {
  test('allows the cadence-only diff for processed sites', () => {
    expect(compareCheckpoints(before, cadenceAfter(), 'cadence')).toEqual([]);
  });

  test('member keeps a prior deployed entry on cycle 2', () => {
    const pair = cycle2Pair();
    expect(compareCheckpoints(pair.before2, pair.after, 'cadence')).toEqual([]);
  });

  test('processed non-member keeps its entry bytes and passes', () => {
    const beforeRun = cycle2BeforeWithSite2();
    const after: CheckpointRun = {
      checkpoint: {
        label: 'after-cycle-2-cadence',
        intended_sites: ['site-1', 'site-2'],
        sites: [
          siteEntry('site-1', {
            maintenance: { 'page-inventory.json': 'm-site-1', 'drip-suggestions.json': 's', 'drip-history.json': 'h' },
            ledger_entry_sha256: 'l-site-1-drip',
            cycle_entry: cycleEntry('site-1'),
          }),
          siteEntry('site-2', {
            maintenance: { 'page-inventory.json': 'm-site-2', 'drip-suggestions.json': 's2', 'drip-history.json': 'h2' },
            ledger_entry_sha256: 'l-site-2-drip',
            cycle_entry: cycleEntry('site-2'),
          }),
        ],
      },
      detail: new Map([
        ['site-1', { ledger_entry: { ...ledgerEntry('site-1'), drip_state: 'active' } as SiteLedger, cycle_id: 'cycle-2' }],
        ['site-2', { ledger_entry: { ...ledgerEntry('site-2'), drip_state: 'active' } as SiteLedger, cycle_id: 'cycle-1' }],
      ]),
      cycle_ids: ['cycle-1', 'cycle-2'],
      cycle_sites: { 'cycle-1': ['site-2'], 'cycle-2': ['site-1'] },
    };
    expect(compareCheckpoints(beforeRun, after, 'cadence')).toEqual([]);
  });

  test('non-member cycle entry change fails', () => {
    const beforeRun = cycle2BeforeWithSite2();
    const after = cadenceAfter();
    after.checkpoint.intended_sites = ['site-1', 'site-2'];
    after.cycle_ids = ['cycle-1', 'cycle-2'];
    after.cycle_sites = { 'cycle-1': ['site-2'], 'cycle-2': ['site-1'] };
    after.checkpoint.sites[1] = siteEntry('site-2', { cycle_entry: { ...cycleEntry('site-2'), state: 'deployed' } });
    const violations = compareCheckpoints(beforeRun, after, 'cadence');
    expect(violations.some((v) => v.includes('site-2') && v.includes('non-member cycle entry'))).toBe(true);
  });

  test('member with no cycle entry fails', () => {
    const after = cadenceAfter();
    after.checkpoint.sites[0] = siteEntry('site-1', {
      maintenance: { 'page-inventory.json': 'm-site-1', 'drip-suggestions.json': 's', 'drip-history.json': 'h' },
      ledger_entry_sha256: 'l-site-1-drip',
      cycle_entry: null,
    });
    const violations = compareCheckpoints(before, after, 'cadence');
    expect(violations.some((v) => v.includes('site-1') && v.includes('holds no cycle entry'))).toBe(true);
  });

  test('fails when a processed site changes a non-drip ledger field', () => {
    const after = cadenceAfter();
    after.detail.set('site-1', {
      ledger_entry: { ...ledgerEntry('site-1'), drip_state: 'suggested', current_state: 'halted' } as SiteLedger,
      cycle_id: 'cycle-1',
    });
    const violations = compareCheckpoints(before, after, 'cadence');
    expect(violations.some((v) => v.includes('site-1') && v.includes('non-drip ledger field'))).toBe(true);
  });

  test('fails when no update_cycles entry was appended', () => {
    const after = cadenceAfter();
    after.cycle_ids = [];
    expect(compareCheckpoints(before, after, 'cadence').length).toBeGreaterThan(0);
  });

  test('fails when cadence touches a peer maintenance file', () => {
    const after = cadenceAfter();
    after.checkpoint.sites[1].maintenance['page-inventory.json'] = 'changed';
    const violations = compareCheckpoints(before, after, 'cadence');
    expect(violations.some((v) => v.includes('site-2') && v.includes('maintenance'))).toBe(true);
  });
});

// Before a cycle-2 cadence run: site-2 is a processed non-member (deployed
// cycle-1 entry, handed_off peer byte set stays untouched by the engine).
const cycle2BeforeWithSite2 = (): CheckpointRun => ({
  checkpoint: {
    label: 'before-cycle-2-cadence',
    intended_sites: ['site-1', 'site-2'],
    sites: [siteEntry('site-1'), siteEntry('site-2', { cycle_entry: cycleEntry('site-2') })],
  },
  detail: new Map([
    ['site-1', { ledger_entry: ledgerEntry('site-1'), cycle_id: null }],
    ['site-2', { ledger_entry: ledgerEntry('site-2'), cycle_id: 'cycle-1' }],
  ]),
  cycle_ids: ['cycle-1'],
  cycle_sites: { 'cycle-1': ['site-2'] },
});

describe('compareCheckpoints operation', () => {
  const opAfter = (mutate: (site: CheckpointSite) => void): CheckpointRun => {
    const after: CheckpointRun = {
      checkpoint: {
        label: 'after',
        intended_sites: ['site-1'],
        sites: [siteEntry('site-1'), siteEntry('site-2')],
      },
      detail: new Map([
        ['site-1', { ledger_entry: ledgerEntry('site-1'), cycle_id: null }],
        ['site-2', { ledger_entry: ledgerEntry('site-2'), cycle_id: null }],
      ]),
      cycle_ids: [],
      cycle_sites: {},
    };
    mutate(after.checkpoint.sites[1]);
    return after;
  };

  test('out-of-set byte change fails (tree_hash)', () => {
    const after = opAfter((site) => { site.tree_hash = 'different'; });
    const violations = compareCheckpoints(before, after, 'operation');
    expect(violations.some((v) => v.includes('site-2') && v.includes('tree_hash'))).toBe(true);
  });

  test('out-of-set maintenance change fails', () => {
    const after = opAfter((site) => { site.maintenance['notes.txt'] = 'x'; });
    const violations = compareCheckpoints(before, after, 'operation');
    expect(violations.some((v) => v.includes('site-2') && v.includes('maintenance'))).toBe(true);
  });

  test('out-of-set ledger-entry change fails', () => {
    const after = opAfter((site) => { site.ledger_entry_sha256 = 'different'; });
    const violations = compareCheckpoints(before, after, 'operation');
    expect(violations.some((v) => v.includes('site-2') && v.includes('ledger_entry'))).toBe(true);
  });

  test('identical peers pass', () => {
    const after = opAfter(() => {});
    expect(compareCheckpoints(before, after, 'operation')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Live step (AC9) and final receipt (AC10): pure helpers only; no wrangler,
// no Cloudflare, no consumer.
// ---------------------------------------------------------------------------

import * as path from 'path';
import {
  CRITERION_EVIDENCE,
  FINAL_CRITERIA,
  ReplayFailure,
  cadenceNowFor,
  finalReceiptRows,
  liveHosting,
  liveNetworkConfig,
  liveSpawnEnv,
  pathWithFirst,
  refreshedPageContract,
  selectHostingEntry,
  type ReplayReceipt,
} from './run-satellite-update-replay';
import type { ReplayConsumer } from './lib/satellite-replay-consumer';
import type { OfflineCloudflare } from '../../skills/dev-cf-pages-deploy/test/offline-cloudflare/index';
import type { SatelliteNetworkConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const seam: OfflineCloudflare = {
  bin_dir: '/seam/bin',
  wrangler_path: '/seam/node_modules/.bin/wrangler',
  wrangler_hidden_path: '/seam/node_modules/.bin/wrangler.seam-hidden',
  preload_path: '/seam/preload.ts',
  calls_path: '/seam/calls.jsonl',
  state_path: '/seam/state.json',
  controls_path: '/seam/controls.json',
};

const consumer = { trap_preload_flag: '--preload=/consumer/trap.ts' } as ReplayConsumer;

const criterionOf = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    if (error instanceof ReplayFailure) return error.criterion;
    throw error;
  }
  return 'none';
};

describe('live env', () => {
  test('drops the seam bin_dir and seam preload, keeps the trap preload', () => {
    const env = liveSpawnEnv({
      PATH: ['/seam/bin', '/usr/bin', '/seam/bin/'].join(path.delimiter),
      BUN_OPTIONS: '--preload=/consumer/trap.ts --preload=/seam/preload.ts',
      SATELLITE_REPLAY_SEAM_PRELOAD: '/seam/preload.ts',
      SATELLITE_REPLAY_OFFLINE_ACCOUNT_ID: 'offline',
      SATELLITE_REPLAY_OFFLINE_API_TOKEN: 'offline-token',
      HOME: '/home/op',
    }, consumer, seam);
    expect(env.PATH).toBe('/usr/bin');
    expect(env.BUN_OPTIONS).toBe('--preload=/consumer/trap.ts');
    expect(env.BUN_OPTIONS.includes(seam.preload_path)).toBe(false);
    expect(env.SATELLITE_REPLAY_SEAM_PRELOAD).toBeUndefined();
    expect(env.SATELLITE_REPLAY_OFFLINE_ACCOUNT_ID).toBeUndefined();
    expect(env.SATELLITE_REPLAY_OFFLINE_API_TOKEN).toBeUndefined();
    expect(env.HOME).toBe('/home/op');
  });

  test('kill shim dir goes first on PATH', () => {
    expect(pathWithFirst('/shim', '/usr/bin').split(path.delimiter)[0]).toBe('/shim');
  });
});

describe('live hosting flags', () => {
  test('no flags skips the live step', () => {
    expect(liveHosting({ config: null, label: null, hostname: null })).toEqual({ kind: 'skip' });
  });

  test('all flags run it', () => {
    expect(liveHosting({ config: 'h.json', label: 'a', hostname: 'z.example' }).kind).toBe('live');
  });

  test('a partial set fails AC9', () => {
    expect(criterionOf(() => liveHosting({ config: 'h.json', label: null, hostname: 'z.example' }))).toBe('AC9');
  });
});

const baseConfig = (): SatelliteNetworkConfig => ({
  network_id: 'fixture-net',
  infrastructure: { cf_hosting_pool: [] },
  page_inventory_path_pattern: 'seo/satellite-network/fixture-net/<site_id>/09-maintenance/page-inventory.json',
  sites: [
    { site_id: 'site-1', domain: { mode: 'existing', preferred_name: 'one.example' } },
    { site_id: 'site-2', domain: { mode: 'existing', preferred_name: 'two.example' } },
  ],
} as unknown as SatelliteNetworkConfig);

const entry = { cf_hosting_label: 'cf-a', account_id: 'acct', account_id_env: 'CF_A_ACCOUNT_ID', api_token_env: 'CF_A_API_TOKEN' };

describe('live network config', () => {
  test('selects the labelled hosting entry and fails AC9 on an unknown label', () => {
    const hosting = { ...baseConfig(), infrastructure: { cf_hosting_pool: [entry] } } as unknown as SatelliteNetworkConfig;
    expect(selectHostingEntry(hosting, 'cf-a')).toEqual(entry);
    expect(criterionOf(() => selectHostingEntry(hosting, 'cf-b'))).toBe('AC9');
  });

  test('one site on the hostname, mode existing, copied entry, renamed network', () => {
    const live = liveNetworkConfig(baseConfig(), entry, 'live.example.com');
    expect(live.network_id).toBe('fixture-net-live');
    expect(live.sites.map((site) => site.site_id)).toEqual(['site-1']);
    expect(live.sites[0].domain).toEqual({ mode: 'existing', preferred_name: 'live.example.com' });
    expect(live.infrastructure?.cf_hosting_pool).toEqual([entry]);
    expect(String(live.page_inventory_path_pattern)).toContain('/fixture-net-live/');
    expect(live.network_comparison_min_sites).toBe(1);
  });
});

describe('refreshed page contract', () => {
  const old = '<html><body><h1>Drain repair in Tucson</h1><p>Old paragraph about water heaters here.</p></body></html>';
  test('picks the changed route and its longest new text run', () => {
    const contract = refreshedPageContract('live.example.com',
      [{ route: '/', html: '<p>Home page stays exactly the same.</p>' }, { route: '/drains', html: old }],
      [
        { route: '/', html: '<p>Home page stays exactly the same.</p>' },
        { route: '/drains', html: old.replace('Old paragraph about water heaters here.', 'Refreshed guidance on clearing a slow kitchen drain.') },
      ]);
    expect(contract).toEqual({ live_url: 'https://live.example.com/drains', expected_text: 'Refreshed guidance on clearing a slow kitchen drain.' });
  });

  test('skips entity and multi-line runs, and fails AC9 when nothing changed', () => {
    const pages = [{ route: '/', html: '<p>Same text on every build of the page.</p>' }];
    expect(criterionOf(() => refreshedPageContract('h.example', pages, pages))).toBe('AC9');
    const onlyEntity = [{ route: '/', html: '<p>Pipes &amp; drains were refreshed today.</p>' }];
    expect(criterionOf(() => refreshedPageContract('h.example', pages, onlyEntity))).toBe('AC9');
  });
});

describe('cadence clock', () => {
  test('advances one quarter per cycle tag', () => {
    expect(cadenceNowFor('cycle-1')).toBe('2026-01-15T00:00:00.000Z');
    expect(cadenceNowFor('live')).toBe('2026-01-15T00:00:00.000Z');
    expect(cadenceNowFor('cycle-2')).toBe('2026-04-16T00:00:00.000Z');
    expect(cadenceNowFor('cycle-3')).toBe('2026-07-16T00:00:00.000Z');
  });
});

describe('final receipt', () => {
  const receiptWith = (rows: { criterion: string; evidence: string }[]): ReplayReceipt => ({
    gate_authorization: { kind: 'operator_launched_test_run', started_at: '2026-09-29T00:00:00Z', revision: 'rev' },
    criteria: rows,
  });
  const allRows = FINAL_CRITERIA.map((criterion) => ({ criterion, evidence: 'ok' }));

  test('lists AC1-AC11 with evidence when every check and file is present', () => {
    const result = finalReceiptRows(receiptWith(allRows), () => true);
    expect(result.failure).toBeNull();
    expect(result.rows.map((row) => row.criterion)).toEqual(['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9', 'AC10', 'AC11']);
    expect(result.rows.every((row) => row.evidence.length > 0)).toBe(true);
  });

  test('a missing evidence file fails naming its criterion', () => {
    const missing = CRITERION_EVIDENCE.AC6[0];
    const result = finalReceiptRows(receiptWith(allRows), (rel) => rel !== missing);
    expect(result.failure?.criterion).toBe('AC6');
  });

  test('a criterion with only a FAILED row fails naming it', () => {
    const rows = allRows.map((row) => (row.criterion === 'AC4' ? { criterion: 'AC4', evidence: 'FAILED stage=x: y' } : row));
    expect(finalReceiptRows(receiptWith(rows), () => true).failure?.criterion).toBe('AC4');
  });

  test('a skipped live step is recorded as skipped with the skip file', () => {
    const rows = allRows.map((row) => (row.criterion === 'AC9' ? { criterion: 'AC9', evidence: 'SKIPPED: no flags' } : row));
    const result = finalReceiptRows(receiptWith(rows), (rel) => !rel.startsWith('live/live-run'));
    expect(result.failure).toBeNull();
    expect(result.rows.find((row) => row.criterion === 'AC9')).toEqual({ criterion: 'AC9', status: 'skipped', evidence: ['live/skip.json'] });
  });
});

// ---------------------------------------------------------------------------
// pages-wrangler-home leaf (brief criteria 4-5): stageLive swaps the seam
// stub for the consumer's tool-folder binary, probes it through the shared
// resolver (never PATH), and the kill-shim swap preserves that real binary
// across the killed deploy session. Every consumer .bin path the replay
// touches is pagesWranglerRoot(consumerRoot)/node_modules/.bin.
// ---------------------------------------------------------------------------

import {
  applyConsumerEnv,
  assertLiveWrangler,
  installLiveKillShim,
  materialize,
  prepareLiveWrangler,
  restoreLiveWrangler,
} from './run-satellite-update-replay';

const KILL_SHIM_REL = '.claude/workflow/scripts/fixtures/satellite-update-replay/wrangler-kill-shim';
const WRANGLER_VERSION_FILE = '.claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt';
const PAGES_TOOL_REL = path.join('.claude', 'tools', 'pages-wrangler');

const writeWrangler = (file: string, version: string): void => {
  writeFileSync(file, '#!/usr/bin/env sh\nprintf "wrangler %s\\n" "' + version + '"\n');
  chmodSync(file, 0o755);
};

// A consumer after materialize: the seam stub sits at the tool folder's
// node_modules/.bin/wrangler and the real pinned binary waits beside it at
// wrangler.seam-hidden.
const fakeConsumer = (name: string, opts: { version?: string; stubOnly?: boolean; none?: boolean } = {}): { root: string; binDir: string; cleanup: () => void } => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'stage-live-' + name + '-'));
  const versionFile = path.join(root, WRANGLER_VERSION_FILE);
  mkdirSync(path.dirname(versionFile), { recursive: true });
  writeFileSync(versionFile, '4.54.0\n');
  const binDir = path.join(root, PAGES_TOOL_REL, 'node_modules', '.bin');
  mkdirSync(binDir, { recursive: true });
  if (opts.none !== true) {
    writeWrangler(path.join(binDir, 'wrangler'), 'stub-seam');
    if (opts.stubOnly !== true) writeWrangler(path.join(binDir, 'wrangler.seam-hidden'), opts.version ?? '4.54.0');
  }
  const killShimDir = path.join(root, path.dirname(KILL_SHIM_REL));
  mkdirSync(killShimDir, { recursive: true });
  writeFileSync(path.join(root, KILL_SHIM_REL), '#!/usr/bin/env sh\n# wrangler-kill-shim test copy\nexit 0\n');
  return { root, binDir, cleanup: () => rmSync(root, { recursive: true, force: true }) };
};

const decoyPath = (root: string): { livePath: string; marker: string } => {
  const dir = path.join(root, 'decoy-bin');
  mkdirSync(dir, { recursive: true });
  const marker = path.join(root, 'decoy-was-called');
  const decoy = path.join(dir, 'wrangler');
  writeFileSync(decoy, '#!/usr/bin/env sh\necho decoy > "' + marker + '"\nexit 42\n');
  chmodSync(decoy, 0o755);
  return { livePath: dir + ':' + process.env.PATH, marker };
};

describe('stageLive wrangler probe (project-wrangler C4)', () => {
  test.each(['prepared', 'kill-shim', 'parked'] as const)('prepare resumes the same consumer after %s', async (state: 'prepared' | 'kill-shim' | 'parked') => {
    const consumer: ReturnType<typeof fakeConsumer> = fakeConsumer('resume-' + state);
    try {
      const evidence: string = path.join(consumer.root, 'live');
      mkdirSync(evidence);
      prepareLiveWrangler(consumer.root, evidence);
      const bin: string = path.join(consumer.binDir, 'wrangler');
      const realBytes: Buffer<ArrayBuffer> = readFileSync(bin);
      const stubBytes: Buffer<ArrayBuffer> = readFileSync(path.join(evidence, 'wrangler.seam-stub'));
      if (state !== 'prepared') installLiveKillShim(consumer.root);
      if (state === 'parked') rmSync(bin);
      prepareLiveWrangler(consumer.root, evidence);
      await assertLiveWrangler(consumer.root, '/usr/bin');
      expect(readFileSync(bin)).toEqual(realBytes);
      expect(readFileSync(path.join(evidence, 'wrangler.seam-stub'))).toEqual(stubBytes);
      expect(existsSync(path.join(consumer.binDir, 'wrangler.real'))).toBe(false);
    } finally {
      consumer.cleanup();
    }
  });

  test('prepare creates the fresh live evidence directory', async () => {
    const consumer: ReturnType<typeof fakeConsumer> = fakeConsumer('fresh-evidence');
    try {
      const evidence: string = path.join(consumer.root, 'evidence', 'live');
      prepareLiveWrangler(consumer.root, evidence);
      await assertLiveWrangler(consumer.root, '/usr/bin');
      expect(existsSync(path.join(evidence, 'wrangler.seam-stub'))).toBe(true);
    } finally {
      consumer.cleanup();
    }
  });

  test('prepare swaps the stub for the real binary, which resolves under a decoy PATH', async () => {
    const consumer = fakeConsumer('ok');
    const evidence = mkdtempSync(path.join(os.tmpdir(), 'stage-live-ev-'));
    prepareLiveWrangler(consumer.root, evidence);
    const { livePath, marker } = decoyPath(consumer.root);
    await assertLiveWrangler(consumer.root, livePath);
    expect(existsSync(marker)).toBe(false);
    expect(existsSync(path.join(consumer.binDir, 'wrangler.seam-hidden'))).toBe(false);
    expect(existsSync(path.join(evidence, 'wrangler.seam-stub'))).toBe(true);
    rmSync(evidence, { recursive: true, force: true });
    consumer.cleanup();
  });

  test('fails AC9 on a missing binary', async () => {
    const consumer = fakeConsumer('missing', { none: true });
    await expect(assertLiveWrangler(consumer.root, '/usr/bin')).rejects.toBeInstanceOf(ReplayFailure);
    consumer.cleanup();
  });

  test('fails AC9 on a version mismatch', async () => {
    const consumer = fakeConsumer('mismatch', { version: '9.9.9' });
    const evidence = mkdtempSync(path.join(os.tmpdir(), 'stage-live-ev-'));
    prepareLiveWrangler(consumer.root, evidence);
    await expect(assertLiveWrangler(consumer.root, '/usr/bin')).rejects.toBeInstanceOf(ReplayFailure);
    rmSync(evidence, { recursive: true, force: true });
    consumer.cleanup();
  });

  test('kill-shim swap restores the real binary byte-identically', () => {
    const consumer = fakeConsumer('swap');
    const evidence = mkdtempSync(path.join(os.tmpdir(), 'kill-shim-ev-'));
    prepareLiveWrangler(consumer.root, evidence);
    const bin = path.join(consumer.binDir, 'wrangler');
    const before = readFileSync(bin);
    const install = installLiveKillShim(consumer.root);
    expect(readFileSync(bin, 'utf8')).toContain('wrangler-kill-shim');
    expect(install.realPath).toBe(path.join(consumer.binDir, 'wrangler.real'));
    expect(readFileSync(install.realPath)).toEqual(before);
    restoreLiveWrangler(consumer.root, install);
    expect(existsSync(install.realPath)).toBe(false);
    expect(readFileSync(bin)).toEqual(before);
    rmSync(evidence, { recursive: true, force: true });
    consumer.cleanup();
  });
});

// ---------------------------------------------------------------------------
// pages-wrangler-home criterion 5: materialize installs the consumer's tool
// folder before the seam, so installOfflineCloudflare hides the real tool
// binary to wrangler.seam-hidden and writes the stub in its place. A tracked
// decoy at the consumer root node_modules/.bin/wrangler and a sentinel under
// an inherited TAMDOMA_WRANGLER_ROOT outside the copy stay byte-identical.
// ---------------------------------------------------------------------------

const NL = String.fromCharCode(10);

const writeVersionBin = (dir: string, file: string, version: string): string => {
  writeFileSync(
    path.join(dir, file),
    '#!/usr/bin/env bun' + NL + 'if (process.argv.includes("--version")) { console.log("wrangler " + ' + JSON.stringify(version) + '); }' + NL,
  );
  return file;
};

const packSyntheticWrangler = (packDir: string, version: string): { tarball: string; bytes: Buffer } => {
  mkdirSync(path.join(packDir, 'bin'), { recursive: true });
  writeFileSync(path.join(packDir, 'package.json'), JSON.stringify({ name: 'wrangler', version, bin: { wrangler: 'bin/wrangler.js' } }) + NL);
  writeVersionBin(path.join(packDir, 'bin'), 'wrangler.js', version);
  const packed = spawnSync('bun', ['pm', 'pack', '--quiet'], { cwd: packDir, encoding: 'utf8' });
  if (packed.status !== 0) throw new Error('bun pm pack failed: ' + (packed.stderr ?? '').slice(0, 500));
  const file = readdirSync(packDir).find((name) => name.endsWith('.tgz'));
  if (file === undefined) throw new Error('bun pm pack produced no tarball');
  return { tarball: path.join(packDir, file), bytes: readFileSync(path.join(packDir, 'bin', 'wrangler.js')) };
};

const writeSyntheticSource = (source: string, tarball: string): void => {
  mkdirSync(source, { recursive: true });
  const gitIn = (args: string[]): void => {
    const r = spawnSync('git', args, { cwd: source, encoding: 'utf8' });
    if (r.status !== 0) throw new Error('git ' + args.join(' ') + ' failed: ' + (r.stderr ?? '').slice(0, 500));
  };
  gitIn(['init', '-q', '-b', 'main']);
  gitIn(['config', 'user.email', 'fixture@example.com']);
  gitIn(['config', 'user.name', 'Fixture']);
  gitIn(['config', 'commit.gpgsign', 'false']);
  writeFileSync(path.join(source, '.gitignore'), 'node_modules/' + NL);
  writeFileSync(path.join(source, 'package.json'), JSON.stringify({ name: 'source-framework', private: true, type: 'commonjs', engines: { bun: '>=1.3.4' }, devDependencies: { wrangler: 'file:' + tarball } }, null, 2) + NL);
  const toolDir = path.join(source, PAGES_TOOL_REL);
  mkdirSync(toolDir, { recursive: true });
  writeFileSync(path.join(toolDir, 'package.json'), JSON.stringify({ private: true, devDependencies: { wrangler: 'file:' + tarball } }, null, 2) + NL);
  const versionFile = path.join(source, WRANGLER_VERSION_FILE);
  mkdirSync(path.dirname(versionFile), { recursive: true });
  writeFileSync(versionFile, '4.54.0' + NL);
  const shim = path.join(source, KILL_SHIM_REL);
  mkdirSync(path.dirname(shim), { recursive: true });
  writeFileSync(shim, '#!/usr/bin/env sh' + NL + '# wrangler-kill-shim test copy' + NL + 'exit 0' + NL);
  // Both locks generate against the packed tarball so the copied consumer's
  // frozen installs resolve file: without a registry.
  for (const dir of [source, toolDir]) {
    const r = spawnSync('bun', ['install'], { cwd: dir, encoding: 'utf8' });
    if (r.status !== 0) throw new Error('source install failed in ' + dir + ': ' + (r.stderr ?? '').slice(0, 500));
  }
  gitIn(['add', '-A']);
  gitIn(['commit', '-qm', 'synthetic consumer source']);
  gitIn(['status', '--porcelain']);
};

test('materialize installs the tool folder, the seam hides the real binary, decoy and sentinel survive', async () => {
  const evidenceDir = mkdtempSync(path.join(os.tmpdir(), 'update-replay-materialize-'));
  const packDir = path.join(evidenceDir, 'pack');
  const { tarball, bytes } = packSyntheticWrangler(packDir, '4.54.0');
  const source = path.join(evidenceDir, 'source');
  writeSyntheticSource(source, tarball);
  const sentinelRoot = mkdtempSync(path.join(os.tmpdir(), 'wrangler-sentinel-'));
  mkdirSync(path.join(sentinelRoot, 'node_modules', '.bin'), { recursive: true });
  const sentinel = path.join(sentinelRoot, 'node_modules', '.bin', 'wrangler');
  writeFileSync(sentinel, '#!/usr/bin/env sh' + NL + '# sentinel' + NL);
  const sentinelBytes = readFileSync(sentinel);
  const claudeJson = path.join(evidenceDir, 'claude.json');

  const previousEnv = process.env.TAMDOMA_WRANGLER_ROOT;
  process.env.TAMDOMA_WRANGLER_ROOT = sentinelRoot;
  try {
    const state = await materialize(evidenceDir, { config: null, label: null, hostname: null }, { root: source, claudeJsonPath: claudeJson });
    const consumerRoot = state.consumer.root;
    const toolBinDir = path.join(consumerRoot, PAGES_TOOL_REL, 'node_modules', '.bin');
    // The seam stub sits at the tool binary path; the real tool binary is
    // hidden beside it. The site binary stays the root install's own.
    expect(readFileSync(path.join(toolBinDir, 'wrangler'), 'utf8')).toContain('answerWrangler');
    expect(readFileSync(path.join(toolBinDir, 'wrangler.seam-hidden'), 'utf8')).toBe(bytes.toString('utf8'));
    expect(readFileSync(path.join(consumerRoot, 'node_modules', 'wrangler', 'bin', 'wrangler.js'), 'utf8')).toBe(bytes.toString('utf8'));
    expect(readFileSync(sentinel, 'utf8')).toBe(sentinelBytes.toString('utf8'));
    // The live stage finds and probes the same tool binary back into place.
    const liveEvidence = path.join(evidenceDir, 'live-evidence');
    prepareLiveWrangler(consumerRoot, liveEvidence);
    const { livePath, marker } = decoyPath(consumerRoot);
    await assertLiveWrangler(consumerRoot, livePath);
    expect(existsSync(marker)).toBe(false);
    expect(readFileSync(path.join(toolBinDir, 'wrangler'), 'utf8')).toBe(bytes.toString('utf8'));
    expect(readFileSync(path.join(consumerRoot, 'node_modules', 'wrangler', 'bin', 'wrangler.js'), 'utf8')).toBe(bytes.toString('utf8'));
    expect(readFileSync(sentinel, 'utf8')).toBe(sentinelBytes.toString('utf8'));
  } finally {
    if (previousEnv === undefined) delete process.env.TAMDOMA_WRANGLER_ROOT;
    else process.env.TAMDOMA_WRANGLER_ROOT = previousEnv;
    rmSync(evidenceDir, { recursive: true, force: true });
    rmSync(sentinelRoot, { recursive: true, force: true });
  }
});

test('applyConsumerEnv strips an inherited TAMDOMA_WRANGLER_ROOT', () => {
  const ctx = {
    consumer: { env: { TAMDOMA_WRANGLER_ROOT: '/sentinel-root', PATH: '/usr/bin' } },
    seam: { bin_dir: '/seam/bin' },
  } as unknown as Parameters<typeof applyConsumerEnv>[0];
  const saved = { ...process.env };
  try {
    applyConsumerEnv(ctx);
    expect(process.env.TAMDOMA_WRANGLER_ROOT).toBeUndefined();
  } finally {
    process.env = saved;
  }
});
