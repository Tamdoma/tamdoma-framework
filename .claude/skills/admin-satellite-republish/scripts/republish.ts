import { randomUUID } from 'node:crypto';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { currentSnapshot, type SnapshotMeta } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  addOpenCycleSite,
  openUpdateCycle,
  type CycleSite,
  type UpdateCycle
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { readNetworkLedger, updateNetworkLedger, type NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export type RepublishOutcome =
  | { outcome: 'republished'; cycle_id: string }
  | { outcome: 'already_open'; cycle_id: string };

function halt(code: string, detail: string): never {
  throw new Error(`HALT: ${code}: ${detail}`);
}

function lastCycle(ledger: NetworkLedger): UpdateCycle | null {
  const list = (ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  return list.length === 0 ? null : list[list.length - 1];
}

function assertRepublishable(ledger: NetworkLedger, networkId: string, siteId: string): void {
  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (!site) halt('SATELLITE_SITE_NOT_FOUND', `[${siteId}]`);
  if (ledger._schema_version === '0.3.0') {
    halt('SATELLITE_REPUBLISH_REFUSED', `frozen ledger_version=0.3.0 network_id=${networkId} site_id=${siteId}`);
  }
  if (site.current_state !== 'live') {
    halt('SATELLITE_REPUBLISH_REFUSED', `[${site.current_state}] network_id=${networkId} site_id=${siteId}`);
  }
}

// The one placement check republishSite and the swap opener share, in
// republishSite's check order: republishable -> an open entry appends without
// needing a snapshot -> missing snapshot -> deployed baseline matches the last
// completed 09-deploy output -> a closed entry in an open cycle is busy ->
// where a new entry lands (add to the open cycle, or open/new cycle).
export function deployedEntryPlacement(
  ledger: NetworkLedger, networkId: string, siteId: string,
  snapshot: { meta: SnapshotMeta; tree_root: string } | null
):
  | { kind: 'append' }
  | { kind: 'add' }
  | { kind: 'open'; baseline: { revision: string; dist_tree_hash: string } }
  | { kind: 'new'; baseline: { revision: string; dist_tree_hash: string } } {
  assertRepublishable(ledger, networkId, siteId);
  const last = lastCycle(ledger);
  const held = last?.sites.find((entry) => entry.site_id === siteId);
  if (held?.state === 'open') return { kind: 'append' };
  if (snapshot === null) halt('REPUBLISH_BASELINE_MISSING', `network_id=${networkId} site_id=${siteId}`);
  const deployHash = ledger.phase_log
    .filter((log) => log.site_id === siteId && log.phase === '09-deploy' && log.status === 'completed')
    .at(-1)?.output_hash ?? null;
  if (deployHash === null || snapshot.meta.dist_tree_hash !== deployHash) {
    halt('REPUBLISH_BASELINE_MISMATCH', `network_id=${networkId} site_id=${siteId} snapshot_dist=${snapshot.meta.dist_tree_hash} deploy_output=${deployHash ?? 'none'}`);
  }
  const openIds = last === null ? [] : last.sites.filter((entry) => entry.state === 'open').map((entry) => entry.site_id);
  if (held !== undefined && openIds.length > 0) {
    halt('REPUBLISH_CYCLE_BUSY', `cycle=${last!.cycle_id} open_sites=${openIds.join(',')}`);
  }
  if (openIds.length > 0) return { kind: 'add' };
  const baseline = { revision: snapshot.meta.revision, dist_tree_hash: snapshot.meta.dist_tree_hash };
  return last === null ? { kind: 'open', baseline } : { kind: 'new', baseline };
}

// Republish = the open-cycle redeploy lane for a live renderer site: it keeps
// the site live and adds an idea-less open entry carrying the deployed snapshot
// baseline. Build/deploy then run the designed update path (affectedSites ->
// render -> run-network live branch) and close the entry.
export async function republishSite(networkId: string, siteId: string, nowIso = new Date().toISOString()): Promise<RepublishOutcome> {
  const ledger = await readNetworkLedger(networkId);
  // Read-only pass through the shared check with a null snapshot: refusals and
  // the 'append' early return run as before; REPUBLISH_BASELINE_MISSING is
  // raised exactly when a new entry would be needed, the signal to read the
  // snapshot (which keeps already_open ahead of the snapshot read).
  let openCycleId: string | null = null;
  try {
    deployedEntryPlacement(ledger, networkId, siteId, null);
    openCycleId = lastCycle(ledger)!.cycle_id;
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('HALT: REPUBLISH_BASELINE_MISSING:')) throw error;
  }
  if (openCycleId !== null) {
    return { outcome: 'already_open', cycle_id: openCycleId };
  }
  // The deployed snapshot is the baseline; unlike drip baselineFor the live
  // dist is not compared because the operator may already have rebuilt.
  const snapshot = await currentSnapshot(networkId, siteId);
  if (snapshot === null) halt('REPUBLISH_BASELINE_MISSING', `network_id=${networkId} site_id=${siteId}`);
  const entry: CycleSite = {
    site_id: siteId,
    suggestions_sha256: sha256(stableJsonForHash({ republish: siteId, baseline_revision: snapshot.meta.revision })),
    baseline_revision: snapshot.meta.revision,
    baseline_dist_tree_hash: snapshot.meta.dist_tree_hash,
    ideas: [],
    state: 'open'
  };
  let outcome: RepublishOutcome = { outcome: 'republished', cycle_id: '' };
  await updateNetworkLedger(networkLedgerPath(networkId), (current) => {
    const placement = deployedEntryPlacement(current, networkId, siteId, snapshot);
    if (placement.kind === 'append') {
      outcome = { outcome: 'already_open', cycle_id: lastCycle(current)!.cycle_id };
      return current;
    }
    let cycleId: string;
    let next: NetworkLedger;
    if (placement.kind === 'add') {
      cycleId = lastCycle(current)!.cycle_id;
      next = addOpenCycleSite(current, cycleId, entry);
    } else {
      cycleId = `republish-${randomUUID()}`;
      next = openUpdateCycle(current, { cycle_id: cycleId, opened_at: nowIso, sites: [entry], gate_intent: null });
    }
    outcome = { outcome: 'republished', cycle_id: cycleId };
    return {
      ...next,
      updated_at: nowIso,
      phase_log: [...next.phase_log, {
        phase: 'republish',
        site_id: siteId,
        started_at: nowIso,
        completed_at: nowIso,
        status: 'completed' as const,
        input_hash: 'republish',
        output_hash: '',
        deliverables: [],
        error: null,
        event_type: 'republish'
      }]
    };
  });
  return outcome;
}

if (require.main === module) {
  const [, , networkId, siteId, confirm] = process.argv;
  if (!networkId) throw new Error('MISSING_INPUT: network_id');
  if (!siteId) throw new Error('MISSING_INPUT: site_id');
  if (confirm !== '--confirm') throw new Error('MISSING_CONFIRM: --confirm');
  republishSite(networkId, siteId).then((result) => {
    process.stdout.write(result.outcome === 'already_open'
      ? `republish ${siteId}: already open in update cycle ${result.cycle_id}\n`
      : `republished ${siteId} -> update cycle ${result.cycle_id}\n`);
  });
}
