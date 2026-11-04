import assert from 'node:assert/strict';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createTempProjectRoot } from '/home/ivan/.akrogon/worktrees/framework/republish-update-cycle/.claude/hooks/tests/harness/temp-project-root.ts';
import { networkLedgerPath } from '/home/ivan/.akrogon/worktrees/framework/republish-update-cycle/.claude/workspaces/seo/satellite-network/lib/network-paths.ts';
import { publishSnapshot } from '/home/ivan/.akrogon/worktrees/framework/republish-update-cycle/.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts';
import { writeHandoffState } from '/home/ivan/.akrogon/worktrees/framework/republish-update-cycle/.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts';
import { republishSite } from '/home/ivan/.akrogon/worktrees/framework/republish-update-cycle/.claude/skills/admin-satellite-republish/scripts/republish.ts';

const project = createTempProjectRoot('review-b-republish-race-');
const networkId = 'republish-fixture-2026-q2';
const siteId = 'site-1';
const ledgerPath = networkLedgerPath(networkId);
const siteRoot = join(project.root, 'sites', siteId);
const now = '2026-05-09T00:30:00.000Z';
try {
  await mkdir(join(siteRoot, '07-build', 'dist'), { recursive: true });
  await writeFile(join(siteRoot, '07-build', 'dist', 'index.html'), '<title>deployed</title>');
  await publishSnapshot(networkId, siteId, siteRoot, {
    revision: 'b'.repeat(64), dist_tree_hash: 'a'.repeat(64), version_id: 'version-1', deployed_at: now,
  });
  await writeFile(ledgerPath, JSON.stringify({
    _schema_version: '0.4.0', network_id: networkId, config_hash: 'hash', current_state: 'live',
    created_at: now, updated_at: now,
    sites: [{ site_id: siteId, current_state: 'live', site_type: 'partner_business',
      artifact_root: `seo/satellite-network/${networkId}/${siteId}`,
      domain: { mode: 'new', name: 'site-1.example.test', status: 'configured' },
      drip_state: 'pending', drip_last_run_ts: null, last_updated_at: now }],
    phase_log: [{ phase: '09-deploy', site_id: siteId, started_at: now, completed_at: now,
      status: 'completed', input_hash: '', output_hash: 'a'.repeat(64), deliverables: [], error: null }],
    drip_history: [], teardown: null, indexing: [], operator_intents: [], update_cycles: [],
  }));
  await mkdir(`${ledgerPath}.lock`);
  const pending = republishSite(networkId, siteId).then(
    result => ({ kind: 'resolved', result }),
    error => ({ kind: 'rejected', message: error.message }),
  );
  await Bun.sleep(80);
  await rm(`${ledgerPath}.lock`, { recursive: true });
  await writeHandoffState(networkId, siteId);
  const handedOff = JSON.parse(await readFile(ledgerPath, 'utf8'));
  console.log(JSON.stringify({ event: 'real_handoff_completed', state: handedOff.sites[0].current_state, cycles: handedOff.update_cycles.length }));
  const result = await pending;
  const final = JSON.parse(await readFile(ledgerPath, 'utf8'));
  console.log(JSON.stringify({ event: 'republish_finished', result, state: final.sites[0].current_state, cycles: final.update_cycles }));
  assert.equal(result.kind, 'rejected', 'republish must refuse the now handed-off site before adding an open cycle');
} finally {
  project.cleanup();
}
