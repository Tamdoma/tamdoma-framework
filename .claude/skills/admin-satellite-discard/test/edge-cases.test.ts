// Criterion 6: one test per listed case.

import { describe, expect, test } from 'bun:test';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { treeHash } from '../../_shared/libraries/tree-hash';
import { parseBuildRecord, staleBuildInputs } from '../../_shared/libraries/build-record';
import { affectedSites } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { createFixture, treeDigest } from './fixture';

describe('discard edge cases', () => {
  test('the peer site tree, ledger row and cycle entry stay untouched', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const peerTreeBefore = treeDigest(fix.siteRoot('site-2'));
      const ledgerBefore = fix.readLedger();
      expect(fix.runDiscard('site-1').code).toBe(0);
      expect(treeDigest(fix.siteRoot('site-2'))).toBe(peerTreeBefore);
      const ledgerAfter = fix.readLedger();
      const row2 = ledgerAfter.sites.find((site) => site.site_id === 'site-2');
      expect(row2).toEqual(ledgerBefore.sites.find((site) => site.site_id === 'site-2'));
      const cycle = (ledgerAfter.update_cycles as { sites: { site_id: string }[] }[])[0];
      const cycleBefore = (ledgerBefore.update_cycles as { sites: { site_id: string }[] }[])[0];
      expect(cycle.sites.find((site) => site.site_id === 'site-2'))
        .toEqual(cycleBefore.sites.find((site) => site.site_id === 'site-2'));
    } finally {
      fix.project.cleanup();
    }
  });

  test('discarding the last open site empties affectedSites', async () => {
    const fix = await createFixture({ haltedSites: ['site-1', 'site-2'] });
    try {
      expect(fix.runDiscard('site-1').code).toBe(0);
      expect(fix.runDiscard('site-2').code).toBe(0);
      expect(affectedSites(fix.readLedger(), fix.readConfig())).toEqual([]);
    } finally {
      fix.project.cleanup();
    }
  });

  test('discarding a site whose row is live restores the tree but leaves the row live', async () => {
    const fix = await createFixture({ openSites: ['site-1'] });
    try {
      const result = fix.runDiscard('site-1');
      expect(result.code).toBe(0);
      const receipt = JSON.parse(result.stdout.trim()) as { restored_dist_tree_hash: string };
      const ledger = fix.readLedger();
      const row = ledger.sites.find((site) => site.site_id === 'site-1')!;
      expect(row.current_state).toBe('live');
      expect(row.last_updated_at).toBe('2026-10-01T12:00:00.000Z');
      const render = ledger.phase_log.at(-2)!;
      expect(render.phase).toBe('site-render');
      const siteRoot = fix.siteRoot('site-1');
      const distHash = await treeHash(join(siteRoot, '07-build', 'dist'), []);
      expect(render.output_hash).toBe(receipt.restored_dist_tree_hash);
      expect(render.output_hash).toBe(distHash);
      const record = await parseBuildRecord(siteRoot);
      expect(await staleBuildInputs(siteRoot, record, 'https://site-1.example')).toEqual([]);
    } finally {
      fix.project.cleanup();
    }
  });

  test('a reconciled deploy (pending written then removed) followed by discard leaves no deploy_pending.json', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const pending = join(fix.siteRoot('site-1'), '09-deploy', 'deploy_pending.json');
      writeFileSync(pending, '{"pending":true}\n');
      rmSync(pending, { force: true });
      expect(fix.runDiscard('site-1').code).toBe(0);
      expect(existsSync(pending)).toBe(false);
    } finally {
      fix.project.cleanup();
    }
  });
});
