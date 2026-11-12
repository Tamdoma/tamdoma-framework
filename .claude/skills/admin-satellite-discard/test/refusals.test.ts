// Criterion 1: every refusal exits nonzero with the D11 halt shape and
// changes zero bytes anywhere in the temp tree.

import { describe, expect, test } from 'bun:test';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createFixture, treeDigest, type CliResult, type DiscardFixture } from './fixture';

async function expectRefusal(fix: DiscardFixture, siteId: string, code: string, setup?: () => void): Promise<CliResult> {
  setup?.();
  const before = treeDigest(fix.project.root);
  const result = fix.runDiscard(siteId);
  expect(result.code).not.toBe(0);
  const pattern = 'HALT: ' + code + ': network_id=' + fix.networkId + ' site_id=' + siteId + ' path=';
  expect(result.stderr).toContain(pattern);
  const after = treeDigest(fix.project.root);
  expect(after).toBe(before);
  return result;
}

describe('discard-update refusals', () => {
  test('no open cycle refuses NO_OPEN_UPDATE and writes nothing', async () => {
    const fix = await createFixture({ openSites: [] });
    try {
      await expectRefusal(fix, 'site-1', 'NO_OPEN_UPDATE');
    } finally {
      fix.project.cleanup();
    }
  });

  test('a closed cycle entry refuses NO_OPEN_UPDATE on the second discard', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const first = fix.runDiscard('site-1');
      expect(first.code).toBe(0);
      await expectRefusal(fix, 'site-1', 'NO_OPEN_UPDATE');
    } finally {
      fix.project.cleanup();
    }
  });

  test('a deploy_pending file refuses DEPLOY_PENDING_RECONCILIATION', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      await expectRefusal(fix, 'site-1', 'DEPLOY_PENDING_RECONCILIATION', () => {
        writeFileSync(join(fix.siteRoot('site-1'), '09-deploy', 'deploy_pending.json'), '{"pending":true}\n');
      });
    } finally {
      fix.project.cleanup();
    }
  });

  // A site owes a deploy while its ledger holds a DEPLOY_RESET_SUPERSEDED
  // reset entry after its last completed 09-deploy entry; discard refuses it
  // with the same DEPLOY_PENDING_RECONCILIATION refusal it gives a holder.
  const deployEntry = (status: 'completed' | 'failed', error: string | null, completedAt: string) => ({
    phase: '09-deploy',
    site_id: 'site-1',
    started_at: completedAt,
    completed_at: completedAt,
    status,
    input_hash: '',
    output_hash: '',
    deliverables: [],
    error
  });

  test('a site owing a deploy refuses DEPLOY_PENDING_RECONCILIATION', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      await expectRefusal(fix, 'site-1', 'DEPLOY_PENDING_RECONCILIATION', () => {
        const ledger = fix.readLedger();
        ledger.phase_log.push(
          deployEntry('completed', null, '2026-10-01T13:00:00.000Z'),
          deployEntry('failed', 'DEPLOY_RESET_SUPERSEDED:attempt-stuck-9', '2026-10-01T14:00:00.000Z')
        );
        fix.writeLedger(ledger);
      });
    } finally {
      fix.project.cleanup();
    }
  });

  test('a completed deploy after the marker clears the refusal; a legacy reconcile entry never refuses', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      const ledger = fix.readLedger();
      ledger.phase_log.push(
        deployEntry('completed', null, '2026-10-01T13:00:00.000Z'),
        deployEntry('failed', 'DEPLOY_RESET_SUPERSEDED:attempt-stuck-9', '2026-10-01T14:00:00.000Z'),
        deployEntry('failed', 'DEPLOY_PENDING_RECONCILIATION', '2026-10-01T14:30:00.000Z'),
        deployEntry('completed', null, '2026-10-01T15:00:00.000Z')
      );
      fix.writeLedger(ledger);
      const result = fix.runDiscard('site-1');
      expect(result.code).toBe(0);
      expect(JSON.parse(result.stdout).cycle_id).toBe('cycle-1');
    } finally {
      fix.project.cleanup();
    }
  });

  test('a missing snapshot refuses UPDATE_BASELINE_MISSING', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      await expectRefusal(fix, 'site-1', 'UPDATE_BASELINE_MISSING', () => {
        rmSync(join(fix.controlRoot, 'deployed', 'site-1', 'current.json'));
      });
    } finally {
      fix.project.cleanup();
    }
  });

  test('a baseline tuple drift refuses UPDATE_BASELINE_MISMATCH', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      await expectRefusal(fix, 'site-1', 'UPDATE_BASELINE_MISMATCH', () => {
        const ledger = fix.readLedger();
        const cycle = ledger.update_cycles as { sites: { site_id: string; baseline_revision: string }[] }[];
        cycle[0].sites.find((site) => site.site_id === 'site-1')!.baseline_revision = 'c'.repeat(64);
        fix.writeLedger(ledger);
      });
    } finally {
      fix.project.cleanup();
    }
  });

  test('a corrupted snapshot tree halts SNAPSHOT_INVALID in the refusal shape', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      await expectRefusal(fix, 'site-1', 'SNAPSHOT_INVALID', () => {
        writeFileSync(join(fix.snapshotTreeRoot('site-1'), '04-content', 'pages', 'index.md'), 'tampered\n');
      });
    } finally {
      fix.project.cleanup();
    }
  });

  test('a mid-run v2 blueprint bound to this network refuses UPDATE_RUN_IN_PROGRESS', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'], boundRun: true });
    try {
      await expectRefusal(fix, 'site-1', 'UPDATE_RUN_IN_PROGRESS');
    } finally {
      fix.project.cleanup();
    }
  });

  test('a ledger without the site row refuses SATELLITE_SITE_NOT_FOUND', async () => {
    const fix = await createFixture({ haltedSites: ['site-1'] });
    try {
      await expectRefusal(fix, 'site-1', 'SATELLITE_SITE_NOT_FOUND', () => {
        const ledger = fix.readLedger();
        ledger.sites = ledger.sites.filter((site) => site.site_id !== 'site-1');
        fix.writeLedger(ledger);
      });
    } finally {
      fix.project.cleanup();
    }
  });
});
