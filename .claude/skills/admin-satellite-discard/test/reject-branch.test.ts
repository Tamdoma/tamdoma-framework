// Brief 3: the reject resolve-gate dispatch (D5/N1/D7). A 0.3.0 ledger and a
// 0.4.0 ledger with no cycle keep the 0.3.0 lines and DONE; a 0.4.0 ledger
// with a cycle records the intent first, discards still-open named sites,
// halts the rest, resolves stop only, and prints the JSON receipt.
// Runs the real reject script as a subprocess (D9).

import { describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { treeHash } from '../../_shared/libraries/tree-hash';
import { createFixture, treeDigest, type DiscardFixture } from './fixture';

type Receipt = { network_id: string; cycle_id: string; discarded: string[]; halted: string[]; reenter: 'review-prep' | null };

const receiptOf = (stdout: string): Receipt => JSON.parse(stdout.trim()) as Receipt;
const intentOf = (fix: DiscardFixture): { discard_sites: string[]; halt_sites: string[]; reason: string; sites: { site_id: string; build_record_hash: string; dist_tree_hash: string }[] } | null =>
  (fix.readLedger().update_cycles as { gate_intent: unknown }[]).at(-1)?.gate_intent as never;

describe('reject 0.3.0 paths (criteria 1-2)', () => {
  test('an invalid site leaves the armed legacy checkpoint and ledger unchanged', async () => {
    const fix: DiscardFixture = await createFixture({ noCycle: true });
    try {
      fix.writeGatePhase();
      fix.writeGate('awaiting_user', { approvalSkill: 'admin-satellite-approve' });
      const beforeGate = fix.readGate();
      const beforeState: string = readFileSync(fix.stateMdPath(), 'utf8');
      const beforeLedger = fix.readLedger();

      const result = fix.runReject(['misspelled-site'], 'operator rejected a selected site');

      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('SATELLITE_SITE_NOT_FOUND');
      expect(fix.readGate()).toEqual(beforeGate);
      expect(readFileSync(fix.stateMdPath(), 'utf8')).toBe(beforeState);
      expect(fix.readLedger()).toEqual(beforeLedger);
    } finally {
      fix.project.cleanup();
    }
  });

  test('a 0.3.0 ledger with named sites halts them, resolves approve, prints DONE, returns void', async () => {
    const fix = await createFixture({ frozenLedger: true });
    try {
      fix.writeGatePhase();
      fix.writeGate('awaiting_user', { approvalSkill: 'admin-satellite-approve' });
      fix.stampGate('halt site-1');
      const result = fix.runReject(['site-1'], 'frozen reason');
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toBe('DONE\n');
      const ledger = fix.readLedger();
      expect('update_cycles' in ledger).toBe(false);
      const site1 = ledger.sites.find((site) => site.site_id === 'site-1');
      const site2 = ledger.sites.find((site) => site.site_id === 'site-2');
      expect(site1?.current_state).toBe('halted');
      expect(site1?.halt_reason).toBe('frozen reason');
      expect(site2?.current_state).toBe('live');
      expect(fix.readGate()).toBeNull();
      const outcomes = JSON.parse(readFileSync(fix.hookStatePath(), 'utf8')) as { checkpoint_outcomes?: Record<string, { origin: string; outcome: string }> };
      const outcome = Object.values(outcomes.checkpoint_outcomes ?? {})[0];
      expect(outcome?.outcome, 'approved outcome recorded').toBe('approved');
      expect(outcome?.origin, 'the rejecting script is the recorded origin').toBe('admin-satellite-reject');

      // void return: the same call in-process yields undefined.
      fix.writeGatePhase();
      fix.writeGate();
      fix.stampGate('halt site-2');
      const probe = fix.runEval(
        "import { rejectSatelliteGate } from " + JSON.stringify(join(fix.project.root, '.claude', 'skills', 'admin-satellite-reject', 'scripts', 'resolve-gate.ts')) + "; " +
        "rejectSatelliteGate(" + JSON.stringify(fix.networkId) + ", ['site-2'], 'again').then((r) => { process.stdout.write('RECEIPT=' + (r === undefined ? 'void' : JSON.stringify(r)) + '\\n'); });"
      );
      expect(probe.code, probe.stderr).toBe(0);
      expect(probe.stdout).toContain('RECEIPT=void');
    } finally {
      fix.project.cleanup();
    }
  });

  test('a refused resolution on a skill-owned gate leaves the ledger and gate unchanged', async () => {
    const fix = await createFixture({ frozenLedger: true });
    try {
      fix.writeGate('awaiting_user', { approvalSkill: 'a-different-owner' });
      fix.stampGate('approve site-1');
      const beforeGate = fix.readGate();
      const beforeLedger = readFileSync(fix.ledgerPath(), 'utf8');

      const result = fix.runReject(['site-1'], 'frozen reason');

      expect(result.code, 'reject halts on the refused resolution').not.toBe(0);
      expect(result.stderr).toContain('SATELLITE_RESOLVE_REFUSED');
      expect(result.stderr).toContain('a-different-owner');
      expect(fix.readGate()).toEqual(beforeGate);
      expect(readFileSync(fix.ledgerPath(), 'utf8')).toBe(beforeLedger);
    } finally {
      fix.project.cleanup();
    }
  });

  test('a 0.3.0 ledger with no named sites stops the gate', async () => {
    const fix = await createFixture({ frozenLedger: true });
    try {
      fix.writeGate();
      const result = fix.runReject([], 'freeze it');
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toBe('DONE\n');
      const ledger = fix.readLedger();
      expect('update_cycles' in ledger).toBe(false);
      expect(ledger.sites.every((site) => site.current_state === 'live')).toBe(true);
      expect(fix.readGate()?.status).toBe('stopped');
    } finally {
      fix.project.cleanup();
    }
  });

  test('legacy partial reject preserves a stopped checkpoint until RESUME', async () => {
    const fix: DiscardFixture = await createFixture({ frozenLedger: true });
    try {
      fix.writeGatePhase();
      fix.writeGate('awaiting_user', { approvalSkill: 'admin-satellite-approve' });
      fix.stampGate('stop the network');
      const stop = fix.runReject([], 'operator stopped the network');
      expect(stop.code, stop.stderr).toBe(0);
      expect(fix.readGate()?.status).toBe('stopped');
      const beforeGate: string = readFileSync(fix.hookStatePath(), 'utf8');
      const beforeState: string = readFileSync(fix.stateMdPath(), 'utf8');
      const beforeLedger: string = readFileSync(fix.ledgerPath(), 'utf8');

      const result = fix.runReject(['site-1'], 'operator rejected a selected site');

      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('RESUME');
      expect(readFileSync(fix.hookStatePath(), 'utf8')).toBe(beforeGate);
      expect(readFileSync(fix.stateMdPath(), 'utf8')).toBe(beforeState);
      expect(readFileSync(fix.ledgerPath(), 'utf8')).toBe(beforeLedger);
    } finally {
      fix.project.cleanup();
    }
  });

  test('a 0.4.0 ledger with no cycle uses 0.3.0 semantics: named sites halt and the gate approves', async () => {
    const fix = await createFixture({ noCycle: true });
    try {
      fix.writeGatePhase();
      fix.writeGate();
      fix.stampGate('halt site-1');
      const result = fix.runReject(['site-1'], 'no cycle yet');
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toBe('DONE\n');
      const ledger = fix.readLedger();
      expect(ledger.sites.find((site) => site.site_id === 'site-1')?.current_state).toBe('halted');
      expect(ledger.sites.find((site) => site.site_id === 'site-2')?.current_state).toBe('live');
      expect(fix.readGate()).toBeNull();
    } finally {
      fix.project.cleanup();
    }
  });

  test('legacy partial reject preserves the checkpoint bound to a different network', async () => {
    const fix: DiscardFixture = await createFixture({ noCycle: true });
    try {
      fix.writeGatePhase();
      fix.writeGate('awaiting_user', { approvalSkill: 'admin-satellite-approve' });
      const boundNetwork: string = 'discard-bound-2026-q4';
      const beforeState: string = readFileSync(fix.stateMdPath(), 'utf8')
        .replace(`network_id: ${fix.networkId}`, `network_id: ${boundNetwork}`);
      writeFileSync(fix.stateMdPath(), beforeState);
      const boundLedgerPath: string = join(dirname(fix.controlRoot), boundNetwork, 'ledger.json');
      mkdirSync(dirname(boundLedgerPath), { recursive: true });
      const boundLedger: string = JSON.stringify({ ...fix.readLedger(), network_id: boundNetwork });
      writeFileSync(boundLedgerPath, boundLedger);
      fix.stampGate('reject site-1');
      const beforeGate: ReturnType<DiscardFixture['readGate']> = fix.readGate();
      const beforeLedger: string = readFileSync(fix.ledgerPath(), 'utf8');

      const result = fix.runReject(['site-1'], 'operator rejected a site on the other network');

      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain(boundNetwork);
      expect(result.stderr).toContain(fix.networkId);
      expect(fix.readGate()).toEqual(beforeGate);
      expect(readFileSync(fix.stateMdPath(), 'utf8')).toBe(beforeState);
      expect(readFileSync(fix.ledgerPath(), 'utf8')).toBe(beforeLedger);
      expect(readFileSync(boundLedgerPath, 'utf8')).toBe(boundLedger);
    } finally {
      fix.project.cleanup();
    }
  });

  test('a 0.4.0 ledger with no cycle and no named sites stops the gate', async () => {
    const fix = await createFixture({ noCycle: true });
    try {
      fix.writeGate();
      const result = fix.runReject([], 'freeze it');
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toBe('DONE\n');
      expect(fix.readGate()?.status).toBe('stopped');
    } finally {
      fix.project.cleanup();
    }
  });
});

describe('reject 0.4.0 branch (criteria 3-5)', () => {
  test('partial reject records the intent first, discards the named site, keeps the other open with recorded hashes, stops the gate, and returns reenter review-prep', async () => {
    const fix = await createFixture({});
    try {
      await fix.rebuildCycleSite('site-2');
      await fix.rereview();
      fix.writeGate();
      // A missing snapshot makes the discard itself fail; the intent must
      // already be on disk before any site byte changes.
      rmSync(join(fix.controlRoot, 'deployed', 'site-1', 'current.json'));
      const result = fix.runReject(['site-1'], 'copy regression');
      expect(result.code, result.stderr).not.toBe(0);
      expect(result.stderr).toContain('UPDATE_BASELINE_MISSING');
      const intent = intentOf(fix);
      expect(intent).not.toBeNull();
      expect(intent?.discard_sites).toEqual(['site-1']);
      expect(intent?.halt_sites).toEqual([]);
      expect(intent?.reason).toBe('copy regression');
      const intentSite = intent?.sites.map((site) => site.site_id);
      expect(intentSite).toEqual(['site-2']);
      // kept-site hashes recorded at intent time are the cycle-build values
      expect(intent?.sites[0].dist_tree_hash).toBe(await treeHash(join(fix.siteRoot('site-2'), '07-build', 'dist'), []));
      // no site bytes moved and the gate still waits
      expect(existsSync(join(fix.siteRoot('site-1'), '04-content', 'pages', 'update-draft.md'))).toBe(true);
      expect(existsSync(fix.envelopePath())).toBe(true);
      expect(fix.readGate()?.status).toBe('awaiting_user');
      const cycles = fix.readLedger().update_cycles as { sites: { site_id: string; state: string }[] }[];
      expect(cycles.at(-1)?.sites.find((site) => site.site_id === 'site-1')?.state).toBe('open');
    } finally {
      fix.project.cleanup();
    }
  });

  test('partial reject succeeds: one discarded site, gate stopped, receipt with kept-site hashes and reenter review-prep; same-args rerun is identical', async () => {
    const fix = await createFixture({});
    try {
      await fix.rebuildCycleSite('site-2');
      await fix.rereview();
      fix.writeGate();
      const site2DigestBefore = treeDigest(fix.siteRoot('site-2'));
      const result = fix.runReject(['site-1'], 'copy regression');
      expect(result.code, result.stderr).toBe(0);
      const receipt = receiptOf(result.stdout);
      expect(receipt.network_id).toBe(fix.networkId);
      expect(receipt.cycle_id).toBe('cycle-1');
      expect(receipt.discarded).toEqual(['site-1']);
      expect(receipt.halted).toEqual([]);
      expect(receipt.reenter).toBe('review-prep');

      const ledger = fix.readLedger();
      const cycle = (ledger.update_cycles as { sites: { site_id: string; state: string }[] }[]).at(-1)!;
      expect(cycle.sites.find((site) => site.site_id === 'site-1')?.state).toBe('discarded');
      expect(cycle.sites.find((site) => site.site_id === 'site-2')?.state).toBe('open');
      // site-1 restored to snapshot bytes; its cycle draft is gone; the
      // discard reconcile entries were appended; the envelope is deleted.
      expect(existsSync(join(fix.siteRoot('site-1'), '04-content', 'pages', 'update-draft.md'))).toBe(false);
      expect(ledger.phase_log.filter((entry) => entry.phase === 'update-discard').map((entry) => entry.site_id)).toEqual(['site-1']);
      expect(existsSync(fix.envelopePath())).toBe(false);
      // the kept site is untouched and the gate stopped, never approved
      expect(treeDigest(fix.siteRoot('site-2'))).toBe(site2DigestBefore);
      expect(fix.readGate()?.status).toBe('stopped');

      const digest = treeDigest(fix.project.root);
      const rerun = fix.runReject(['site-1'], 'copy regression');
      expect(rerun.code, rerun.stderr).toBe(0);
      expect(rerun.stdout).toBe(result.stdout);
      expect(treeDigest(fix.project.root)).toBe(digest);
    } finally {
      fix.project.cleanup();
    }
  });

  test('a crafted intent plus first-site-discarded plus deleted-envelope state reruns without the evidence check and discards only the second site', async () => {
    const fix = await createFixture({ openSites: ['site-2'], closedSites: ['site-1'] });
    try {
      await fix.recordGateIntent({ discardSites: ['site-1', 'site-2'], intentSites: [] });
      // Deleting the envelope makes the non-named evidence check impossible;
      // the rerun must not run it.
      rmSync(fix.envelopePath());
      fix.writeGate();
      const site1Digest = treeDigest(fix.siteRoot('site-1'));
      const result = fix.runReject(['site-1', 'site-2'], 'operator discard');
      expect(result.code, result.stderr).toBe(0);
      const receipt = receiptOf(result.stdout);
      expect(receipt.discarded).toEqual(['site-1', 'site-2']);
      expect(receipt.halted).toEqual([]);
      expect(receipt.reenter).toBeNull();
      const cycle = (fix.readLedger().update_cycles as { sites: { site_id: string; state: string }[] }[]).at(-1)!;
      expect(cycle.sites.find((site) => site.site_id === 'site-2')?.state).toBe('discarded');
      expect(cycle.sites.find((site) => site.site_id === 'site-1')?.state).toBe('discarded');
      // site-2 was restored (cycle draft gone) while site-1 was already
      // discarded in the crafted state: its bytes never moved in this run.
      expect(existsSync(join(fix.siteRoot('site-2'), '04-content', 'pages', 'update-draft.md'))).toBe(false);
      expect(treeDigest(fix.siteRoot('site-1'))).toBe(site1Digest);
      expect(fix.readLedger().phase_log.filter((entry) => entry.phase === 'update-discard').map((entry) => entry.site_id)).toEqual(['site-1', 'site-2']);
      expect(fix.readGate()?.status).toBe('stopped');
    } finally {
      fix.project.cleanup();
    }
  });

  test('mismatched targets against a recorded intent refuse GATE_INTENT_MISMATCH with zero writes', async () => {
    const fix = await createFixture({ openSites: ['site-2'], closedSites: ['site-1'] });
    try {
      await fix.recordGateIntent({ discardSites: ['site-1'], intentSites: ['site-2'] });
      fix.writeGate();
      const digest = treeDigest(fix.project.root);
      const result = fix.runReject(['site-2'], 'other reason');
      expect(result.code, result.stderr).not.toBe(0);
      expect(result.stderr).toContain('GATE_INTENT_MISMATCH');
      expect(result.stderr).toContain('network_id=' + fix.networkId);
      expect(treeDigest(fix.project.root)).toBe(digest);
    } finally {
      fix.project.cleanup();
    }
  });

  test('an unknown named site halts SATELLITE_SITE_NOT_FOUND with no write', async () => {
    const fix = await createFixture({});
    try {
      fix.writeGate();
      const digest = treeDigest(fix.project.root);
      const result = fix.runReject(['site-9'], 'bogus');
      expect(result.code, result.stderr).not.toBe(0);
      expect(result.stderr).toContain('HALT: SATELLITE_SITE_NOT_FOUND');
      expect(result.stderr).toContain('site_id=site-9');
      expect(result.stderr).toContain('siteIds=site-9');
      expect(treeDigest(fix.project.root)).toBe(digest);
    } finally {
      fix.project.cleanup();
    }
  });

  test('a dist change on a non-named site halts the evidence check with zero writes', async () => {
    const fix = await createFixture({});
    try {
      await fix.rebuildCycleSite('site-2');
      await fix.rereview();
      fix.writeGate();
      writeFileSync(join(fix.siteRoot('site-2'), '07-build', 'dist', 'index.html'), '<html>tampered</html>');
      const digest = treeDigest(fix.project.root);
      const result = fix.runReject(['site-1'], 'copy regression');
      expect(result.code, result.stderr).not.toBe(0);
      expect(result.stderr).toContain('SATELLITE_APPROVAL_DIST_STALE');
      expect(result.stderr).toContain('site=site-2');
      expect(treeDigest(fix.project.root)).toBe(digest);
      expect(intentOf(fix)).toBeNull();
    } finally {
      fix.project.cleanup();
    }
  });

  test('mixed split: a named open site discards while a named non-cycle site halts, receipt carries both', async () => {
    const fix = await createFixture({ openSites: ['site-1'] });
    try {
      await fix.rebuildCycleSite('site-1');
      await fix.rereview();
      fix.writeGate();
      const result = fix.runReject(['site-1', 'site-2'], 'bad batch');
      expect(result.code, result.stderr).toBe(0);
      const receipt = receiptOf(result.stdout);
      expect(receipt.discarded).toEqual(['site-1']);
      expect(receipt.halted).toEqual(['site-2']);
      // every open site was named, so nothing remains to re-review
      expect(receipt.reenter).toBeNull();
      const ledger = fix.readLedger();
      const cycle = (ledger.update_cycles as { sites: { site_id: string; state: string }[] }[]).at(-1)!;
      expect(cycle.sites.find((site) => site.site_id === 'site-1')?.state).toBe('discarded');
      const site2 = ledger.sites.find((site) => site.site_id === 'site-2');
      expect(site2?.current_state).toBe('halted');
      expect(site2?.halt_reason).toBe('bad batch');
      const intent = intentOf(fix);
      expect(intent?.discard_sites).toEqual(['site-1']);
      expect(intent?.halt_sites).toEqual(['site-2']);
      expect(intent?.sites).toEqual([]);
      expect(fix.readGate()?.status).toBe('stopped');
    } finally {
      fix.project.cleanup();
    }
  });

  test('whole-network reject on 0.4.0 records an intent over all open sites and returns reenter review-prep (L1)', async () => {
    const fix = await createFixture({});
    try {
      await fix.rebuildCycleSite('site-1');
      await fix.rebuildCycleSite('site-2');
      await fix.rereview();
      fix.writeGate();
      const result = fix.runReject([], 'freeze it');
      expect(result.code, result.stderr).toBe(0);
      const receipt = receiptOf(result.stdout);
      expect(receipt.discarded).toEqual([]);
      expect(receipt.halted).toEqual([]);
      expect(receipt.reenter).toBe('review-prep');
      const intent = intentOf(fix);
      expect(intent?.discard_sites).toEqual([]);
      expect(intent?.halt_sites).toEqual([]);
      expect(intent?.sites.map((site) => site.site_id)).toEqual(['site-1', 'site-2']);
      expect(fix.readGate()?.status).toBe('stopped');
      // no site was touched: both stay open with their cycle bytes
      const cycle = (fix.readLedger().update_cycles as { sites: { site_id: string; state: string }[] }[]).at(-1)!;
      expect(cycle.sites.every((site) => site.state === 'open')).toBe(true);
      expect(existsSync(join(fix.siteRoot('site-1'), '04-content', 'pages', 'update-draft.md'))).toBe(true);
    } finally {
      fix.project.cleanup();
    }
  });

  test('all-open reject returns reenter null', async () => {
    const fix = await createFixture({});
    try {
      fix.writeGate();
      const result = fix.runReject(['site-1', 'site-2'], 'freeze everything');
      expect(result.code, result.stderr).toBe(0);
      const receipt = receiptOf(result.stdout);
      expect(receipt.discarded).toEqual(['site-1', 'site-2']);
      expect(receipt.reenter).toBeNull();
      const intent = intentOf(fix);
      expect(intent?.sites).toEqual([]);
      expect(fix.readGate()?.status).toBe('stopped');
    } finally {
      fix.project.cleanup();
    }
  });
});

describe('reject on a no-baseline cycle entry (criterion 6)', () => {
  test('a named open site with the never-deployed baseline form halts; it is never discarded', async () => {
    const fix = await createFixture({});
    try {
      await fix.rebuildCycleSite('site-2');
      await fix.rereview();
      // Rewrite site-1's open entry into the never-deployed baseline form the
      // pre-deploy opener writes.
      const seeded = fix.readLedger();
      const cycles = seeded.update_cycles as { sites: Record<string, unknown>[] }[];
      const site1Entry = cycles.at(-1)!.sites.find((site) => site.site_id === 'site-1')!;
      delete site1Entry.baseline_revision;
      delete site1Entry.baseline_dist_tree_hash;
      site1Entry.baseline = 'none';
      fix.writeLedger(seeded);

      fix.writeGate();
      const site1DigestBefore = treeDigest(fix.siteRoot('site-1'));
      const site2DigestBefore = treeDigest(fix.siteRoot('site-2'));
      const result = fix.runReject(['site-1'], 'copy regression');
      expect(result.code, result.stderr).toBe(0);
      const receipt = receiptOf(result.stdout);
      expect(receipt.discarded).toEqual([]);
      expect(receipt.halted).toEqual(['site-1']);
      expect(receipt.reenter).toBe('review-prep');

      const intent = intentOf(fix);
      expect(intent).not.toBeNull();
      expect(intent?.discard_sites).toEqual([]);
      expect(intent?.halt_sites).toEqual(['site-1']);
      expect(intent?.sites.map((site) => site.site_id)).toEqual(['site-2']);

      const ledger = fix.readLedger();
      const siteRow = ledger.sites.find((site) => site.site_id === 'site-1');
      expect(siteRow?.current_state).toBe('halted');
      expect(siteRow?.halt_reason).toBe('copy regression');
      const cycle = (ledger.update_cycles as { sites: { site_id: string; state: string }[] }[]).at(-1)!;
      expect(cycle.sites.find((site) => site.site_id === 'site-1')?.state).toBe('open');
      expect(cycle.sites.find((site) => site.site_id === 'site-2')?.state).toBe('open');
      // No discard ran: no snapshot restore, no update-discard log entry, no
      // site bytes moved; the gate stopped.
      expect(ledger.phase_log.filter((entry) => entry.phase === 'update-discard')).toEqual([]);
      expect(treeDigest(fix.siteRoot('site-1'))).toBe(site1DigestBefore);
      expect(treeDigest(fix.siteRoot('site-2'))).toBe(site2DigestBefore);
      expect(fix.readGate()?.status).toBe('stopped');
    } finally {
      fix.project.cleanup();
    }
  });
});
