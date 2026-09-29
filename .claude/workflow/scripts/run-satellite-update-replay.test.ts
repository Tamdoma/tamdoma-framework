/**
 * Checkpoint-compare tests (brief C8): the cadence allowlist passes, and a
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
});

describe('compareCheckpoints cadence', () => {
  test('allows the cadence-only diff for processed sites', () => {
    expect(compareCheckpoints(before, cadenceAfter(), 'cadence')).toEqual([]);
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
