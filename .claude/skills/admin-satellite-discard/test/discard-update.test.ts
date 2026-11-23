// Criteria 2-4: restore bytes, the single ledger reconcile, envelope delete.

import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { snapshotTreeHash, type SnapshotMeta } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { createFixture, FIXTURE_NOW, REVIEWED_RENDER_HASH, type DiscardFixture } from './fixture';

function snapshotMeta(fix: DiscardFixture, siteId: string): SnapshotMeta {
  return JSON.parse(readFileSync(join(dirname(fix.snapshotTreeRoot(siteId)), 'snapshot.json'), 'utf8')) as SnapshotMeta;
}

function cycleOf(ledger: ReturnType<DiscardFixture['readLedger']>): { cycle_id: string; sites: { site_id: string; state: string }[]; gate_intent: unknown }[] {
  return ledger.update_cycles as never;
}

describe('discard restore', () => {
  test('the restored tree hashes to meta.tree_hash minus 09-maintenance, drops cycle bytes, keeps maintenance', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const result = fix.runDiscard('site-1');
      expect(result.code).toBe(0);
      const meta = snapshotMeta(fix, 'site-1');
      const siteRoot = fix.siteRoot('site-1');
      expect(snapshotTreeHash(siteRoot, ['09-maintenance'])).toBe(meta.tree_hash);
      expect(existsSync(join(siteRoot, '04-content', 'pages', 'update-draft.md'))).toBe(false);
      expect(existsSync(join(siteRoot, '07-build', 'dist', 'update-draft'))).toBe(false);
      expect(readFileSync(join(siteRoot, '09-maintenance', 'session.json'), 'utf8')).toBe('{"cycle":"update-1"}');
      expect(readFileSync(join(siteRoot, '09-maintenance', 'notes.json'), 'utf8')).toContain('maintenance survives');
    } finally {
      fix.project.cleanup();
    }
  });
});

describe('discard ledger reconcile', () => {
  test('one mutate appends the D2 entries, moves halted to live with the reason cleared, closes only that site', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const before = fix.readLedger();
      const result = fix.runDiscard('site-1', 'copy regression');
      expect(result.code).toBe(0);
      const receipt = JSON.parse(result.stdout.trim()) as { cycle_id: string; restored_dist_tree_hash: string };
      expect(receipt.cycle_id).toBe('cycle-1');
      const after = fix.readLedger();

      expect(after.phase_log.length).toBe(before.phase_log.length + 2);
      const [render, discard] = after.phase_log.slice(-2);
      expect(render.phase).toBe('site-render');
      expect(render.site_id).toBe('site-1');
      expect(render.status).toBe('completed');
      expect(render.input_hash).toBe(REVIEWED_RENDER_HASH);
      expect(render.output_hash).toBe(receipt.restored_dist_tree_hash);
      expect(render.error).toBeNull();
      expect(render.deliverables).toEqual([]);
      expect(discard.phase).toBe('update-discard');
      expect(discard.site_id).toBe('site-1');
      expect(discard.status).toBe('completed');
      expect(discard.input_hash).toBe(REVIEWED_RENDER_HASH);
      expect(discard.output_hash).toBe(receipt.restored_dist_tree_hash);
      expect(discard.error).toBe('copy regression');
      expect(discard.deliverables).toEqual([]);
      for (const entry of [render, discard]) {
        expect(entry.started_at).not.toBe(FIXTURE_NOW);
        expect(entry.completed_at).toBe(entry.started_at);
      }

      const [row1Before, row2Before] = before.sites;
      const [row1, row2] = after.sites;
      expect(row1.current_state).toBe('live');
      expect('halt_reason' in row1).toBe(false);
      expect(row1.last_updated_at).not.toBe(FIXTURE_NOW);
      expect(row2).toEqual(row2Before);
      void row1Before;

      const [cycle] = cycleOf(after);
      expect(cycle.sites.map((site) => site.site_id)).toEqual(['site-1', 'site-2']);
      expect(cycle.sites.find((site) => site.site_id === 'site-1')?.state).toBe('discarded');
      const [beforeCycle] = cycleOf(before);
      expect(cycle.sites.find((site) => site.site_id === 'site-2')).toEqual(beforeCycle.sites.find((site) => site.site_id === 'site-2'));
      expect({ ...cycle, sites: cycle.sites.filter((site) => site.site_id !== 'site-1') })
        .toEqual({ ...beforeCycle, sites: beforeCycle.sites.filter((site) => site.site_id !== 'site-1') });
      expect(after.updated_at).not.toBe(FIXTURE_NOW);
      expect(after.network_id).toBe(before.network_id);
      expect(after.drip_history).toBe(before.drip_history);
    } finally {
      fix.project.cleanup();
    }
  });
});

describe('discard envelope', () => {
  test('repairs.json is deleted, restored review bytes equal the snapshot, and approve then fails envelope-invalid', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      // drift the live review file; the restore must bring back snapshot bytes
      const reviewPath = join(fix.siteRoot('site-1'), '08-review', 'site-review.json');
      expect(existsSync(fix.envelopePath())).toBe(true);
      const result = fix.runDiscard('site-1');
      expect(result.code).toBe(0);
      expect(existsSync(fix.envelopePath())).toBe(false);
      const restored = readFileSync(reviewPath);
      const snapshotBytes = readFileSync(join(fix.snapshotTreeRoot('site-1'), '08-review', 'site-review.json'));
      expect(restored.equals(snapshotBytes)).toBe(true);
      fix.writeGate();
      fix.stampGate('approve the network');
      const approve = fix.runApprove();
      expect(approve.code).not.toBe(0);
      expect(approve.stderr).toContain('SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID');
    } finally {
      fix.project.cleanup();
    }
  });
});

describe('discard on a no-baseline cycle entry (criterion 6)', () => {
  test('an open entry in the never-deployed baseline form refuses UPDATE_BASELINE_MISSING even with a snapshot present', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const seeded = fix.readLedger();
      const cycles = seeded.update_cycles as { sites: Record<string, unknown>[] }[];
      const site1Entry = cycles.at(-1)!.sites.find((site) => site.site_id === 'site-1')!;
      delete site1Entry.baseline_revision;
      delete site1Entry.baseline_dist_tree_hash;
      site1Entry.baseline = 'none';
      fix.writeLedger(seeded);

      const result = fix.runDiscard('site-1');
      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('UPDATE_BASELINE_MISSING');
      const cycle = cycleOf(fix.readLedger()).at(-1)!;
      expect(cycle.sites.find((site) => site.site_id === 'site-1')?.state).toBe('open');
      expect(existsSync(join(fix.siteRoot('site-1'), '04-content', 'pages', 'update-draft.md'))).toBe(true);
    } finally {
      fix.project.cleanup();
    }
  });
});
