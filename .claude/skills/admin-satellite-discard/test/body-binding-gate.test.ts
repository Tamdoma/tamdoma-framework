// body-binding-floor criterion 2: a satellite body edited after its review
// binding refuses plain approve, --from-recorded-intent approve and reject's
// kept-set check with the same code, before any gate write — gate pending,
// gate_intent never recorded, ledger and tree bytes identical. The green
// leg proves the same fixture with unedited bodies proceeds.

import { describe, expect, test } from 'bun:test';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createFixture, writeJson, type DiscardFixture } from './fixture';

const CODE = 'SATELLITE_BODY_BINDING_STALE';

// Post-reject state mirroring intent-approve's readyForIntentApproval:
// site-1 already discarded, site-2 open on rebuilt cycle bytes.
async function readyGate(options?: { withIntent?: boolean }): Promise<DiscardFixture> {
  const fix = await createFixture({ openSites: ['site-2'], closedSites: ['site-1'] });
  await fix.rebuildCycleSite('site-2');
  if (options?.withIntent === true) await fix.recordGateIntent();
  await fix.rereview();
  refreshReadiness(fix);
  fix.writeGate();
  fix.writeGatePhase();
  return fix;
}

// Deploy-readiness freshness is recomputed per run so the TTL check never
// ages out this fixture.
function refreshReadiness(fix: DiscardFixture): void {
  writeJson(join(fix.artifactRoot, '09-network', 'network-deploy-readiness.json'), {
    overall_status: 'pass',
    network_audit_completed_at: new Date().toISOString()
  });
}

const editBody = (fix: DiscardFixture, siteId: string, slug: string): void => {
  appendFileSync(
    join(fix.siteRoot(siteId), '04-content', 'bodies', slug + '.body.md'),
    '\nEdited after review.\n'
  );
};

const ledgerBytes = (fix: DiscardFixture): string => readFileSync(fix.ledgerPath(), 'utf8');

const intentOf = (fix: DiscardFixture): unknown =>
  (fix.readLedger().update_cycles as { gate_intent: unknown }[]).at(-1)?.gate_intent;

function expectStaleRefusal(stderr: string, siteId: string, slug: string): void {
  expect(stderr).toContain(CODE);
  expect(stderr).toContain('site=' + siteId);
  expect(stderr).toContain('page=' + slug);
  expect(stderr).toContain('content-review');
}

describe('body-binding gate refusal', () => {
  test('plain approve refuses a stale body and leaves the gate pending with identical ledger bytes', async () => {
    const fix = await readyGate();
    try {
      const ledgerBefore = ledgerBytes(fix);
      editBody(fix, 'site-2', 'about');
      const result = fix.runApprove();
      expect(result.code).not.toBe(0);
      expectStaleRefusal(result.stderr, 'site-2', 'about');
      expect(fix.readGate()?.status).toBe('awaiting_user');
      expect(ledgerBytes(fix)).toBe(ledgerBefore);
    } finally {
      fix.project.cleanup();
    }
  });

  test('--from-recorded-intent approve refuses the same code, intent intact and ledger identical', async () => {
    const fix = await readyGate({ withIntent: true });
    try {
      const ledgerBefore = ledgerBytes(fix);
      editBody(fix, 'site-2', 'about');
      const result = fix.runApproveIntent();
      expect(result.code).not.toBe(0);
      expectStaleRefusal(result.stderr, 'site-2', 'about');
      expect(fix.readGate()?.status).toBe('awaiting_user');
      expect(intentOf(fix)).not.toBeNull();
      expect(ledgerBytes(fix)).toBe(ledgerBefore);
    } finally {
      fix.project.cleanup();
    }
  });

  test('reject naming a different site refuses before recording gate intent', async () => {
    const fix = await createFixture({});
    try {
      await fix.rebuildCycleSite('site-2');
      await fix.rereview();
      fix.writeGate();
      const ledgerBefore = ledgerBytes(fix);
      editBody(fix, 'site-2', 'about');
      const result = fix.runReject(['site-1'], 'copy regression');
      expect(result.code).not.toBe(0);
      expectStaleRefusal(result.stderr, 'site-2', 'about');
      expect(intentOf(fix)).toBeNull();
      expect(fix.readGate()?.status).toBe('awaiting_user');
      const cycle = (fix.readLedger().update_cycles as { sites: { site_id: string; state: string }[] }[]).at(-1)!;
      expect(cycle.sites.every((site) => site.state === 'open')).toBe(true);
      expect(ledgerBytes(fix)).toBe(ledgerBefore);
    } finally {
      fix.project.cleanup();
    }
  });

  test('unedited fixture: approve and reject proceed as before', async () => {
    const fix = await readyGate();
    try {
      const approved = fix.runApprove();
      expect(approved.code).toBe(0);
      expect(approved.stdout).toContain('DONE');
    } finally {
      fix.project.cleanup();
    }

    const fix2 = await createFixture({});
    try {
      await fix2.rebuildCycleSite('site-2');
      await fix2.rereview();
      refreshReadiness(fix2);
      fix2.writeGate();
      const rejected = fix2.runReject(['site-1'], 'copy regression');
      expect(rejected.code).toBe(0);
      const receipt = JSON.parse(rejected.stdout.trim()) as { discarded: string[] };
      expect(receipt.discarded).toEqual(['site-1']);
    } finally {
      fix2.project.cleanup();
    }
  });
});
