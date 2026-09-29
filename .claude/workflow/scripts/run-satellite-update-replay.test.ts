/**
 * Checkpoint-compare tests: the cadence member/non-member split passes, and a
 * peer's byte change, maintenance change, or ledger-entry change each fail.
 * Fixtures construct CheckpointRun records directly; no consumer or ledger
 * files are touched.
 */

import { describe, expect, test } from 'bun:test';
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
