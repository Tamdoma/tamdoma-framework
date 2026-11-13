// Criterion 5: the three crash states plus a corrupted staged copy rerun to
// the clean end state (D8 rule; crafted by hand, no prod hooks).

import { describe, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { snapshotTreeHash, type SnapshotMeta } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { createFixture, type DiscardFixture } from './fixture';
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';

function snapshotMeta(fix: DiscardFixture, siteId: string): SnapshotMeta {
  return JSON.parse(readFileSync(join(dirname(fix.snapshotTreeRoot(siteId)), 'snapshot.json'), 'utf8')) as SnapshotMeta;
}

function assertEndState(fix: DiscardFixture, siteId: string): void {
  const siteRoot = fix.siteRoot(siteId);
  const cycleId = 'cycle-1';
  expect(existsSync(siteRoot + '.discard-' + cycleId)).toBe(false);
  expect(existsSync(siteRoot + '.discard-old-' + cycleId)).toBe(false);
  expect(existsSync(siteRoot)).toBe(true);
  const meta = snapshotMeta(fix, siteId);
  expect(snapshotTreeHash(siteRoot, ['09-maintenance'])).toBe(meta.tree_hash);
  expect(existsSync(join(siteRoot, '04-content', 'pages', 'update-draft.md'))).toBe(false);
  expect(readFileSync(join(siteRoot, '09-maintenance', 'session.json'), 'utf8')).toBe('{"cycle":"update-1"}');
  const ledger = fix.readLedger();
  const cycle = (ledger.update_cycles as { sites: { site_id: string; state: string }[] }[])[0];
  expect(cycle.sites.find((site) => site.site_id === siteId)?.state).toBe('discarded');
  expect(existsSync(fix.envelopePath())).toBe(false);
}

function roots(fix: DiscardFixture, siteId: string): { S: string; T: string; O: string } {
  const S = fix.siteRoot(siteId);
  return { S, T: S + '.discard-cycle-1', O: S + '.discard-old-cycle-1' };
}

describe('discard restart states', () => {
  test('staged T alone is deleted and the discard rebuilds from scratch', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const { S, T } = roots(fix, 'site-1');
      cpSync(S, T, { recursive: true });
      writeFileSync(join(T, 'stale-marker.txt'), 'stale');
      expect(fix.runDiscard('site-1').code).toBe(0);
      assertEndState(fix, 'site-1');
    } finally {
      fix.project.cleanup();
    }
  });

  test('O plus staged T with S absent finishes the rename and clears O', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const { S, T, O } = roots(fix, 'site-1');
      cpSync(fix.snapshotTreeRoot('site-1'), T, { recursive: true });
      cpSync(join(S, '09-maintenance'), join(T, '09-maintenance'), { recursive: true });
      rmSync(S, { recursive: true });
      // O keeps the drifted pre-restore tree; contents are irrelevant
      mkdirSync(O, { recursive: true });
      writeFileSync(join(O, 'old-marker.txt'), 'old');
      expect(fix.runDiscard('site-1').code).toBe(0);
      assertEndState(fix, 'site-1');
    } finally {
      fix.project.cleanup();
    }
  });

  test('O plus restored S removes only O', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const { S, O } = roots(fix, 'site-1');
      cpSync(fix.snapshotTreeRoot('site-1'), S + '.restored-tmp', { recursive: true });
      cpSync(join(S, '09-maintenance'), join(S + '.restored-tmp', '09-maintenance'), { recursive: true });
      rmSync(S, { recursive: true });
      cpSync(S + '.restored-tmp', S, { recursive: true });
      rmSync(S + '.restored-tmp', { recursive: true, force: true });
      mkdirSync(O, { recursive: true });
      writeFileSync(join(O, 'old-marker.txt'), 'old');
      expect(fix.runDiscard('site-1').code).toBe(0);
      assertEndState(fix, 'site-1');
    } finally {
      fix.project.cleanup();
    }
  });

  test('a corrupted staged T is rebuilt and the run finishes clean', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const { S, T } = roots(fix, 'site-1');
      cpSync(fix.snapshotTreeRoot('site-1'), T, { recursive: true });
      writeFileSync(join(T, '04-content', 'pages', 'index.md'), 'corrupted');
      rmSync(join(T, '07-build', 'dist', 'index.html'));
      void S;
      expect(fix.runDiscard('site-1').code).toBe(0);
      assertEndState(fix, 'site-1');
    } finally {
      fix.project.cleanup();
    }
  }, 30_000);
});
