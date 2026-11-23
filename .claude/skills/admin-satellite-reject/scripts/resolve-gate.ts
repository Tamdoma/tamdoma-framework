import path from 'node:path';
import { getCheckpointGate, resolveCheckpointGate } from '../../../hooks/infrastructure/hook-state';
import type { CheckpointResolutionResult, StampedCheckpointGate } from '../../../hooks/infrastructure/hook-state';
import { specPath } from '../../../hooks/infrastructure/paths';
import { networkArtifactRoot, networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { cycleBaseline, setGateIntent, type CycleSite, type GateIntent, type UpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { readNetworkLedger, readSatelliteConfig, updateNetworkLedger, writeHaltReasons, type LedgerSchemaVersion, type NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { assertReviewedBuilds, isCheckpointPending, resolutionDetail } from '../../admin-satellite-approve/scripts/resolve-gate';
import { discardUpdate } from '../../admin-satellite-discard/scripts/discard-update';
import { buildRecordFileHash, ledgerBuildContract } from '../../_shared/libraries/build-record';
import { treeHash } from '../../_shared/libraries/tree-hash';

export interface RejectReceipt {
  network_id: string;
  cycle_id: string;
  discarded: string[];
  halted: string[];
  reenter: 'review-prep' | null;
}

function haltReject(code: string, networkId: string, decidingPath: string, detail: string): never {
  throw new Error('HALT: ' + code + ': network_id=' + networkId + ' path=' + decidingPath + ' ' + detail);
}

const cyclesOf = (ledger: NetworkLedger): UpdateCycle[] =>
  (ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];

export async function rejectSatelliteGate(networkId: string, siteIds: string[], reason: string, nowIso: string = new Date().toISOString()): Promise<RejectReceipt | void> {
  const ledgerPath = networkLedgerPath(networkId);
  const ledger = await readNetworkLedger(networkId);
  const contract = ledgerBuildContract({ _schema_version: ledger._schema_version as LedgerSchemaVersion });
  const cycles = cyclesOf(ledger);
  const last = cycles.length === 0 ? null : cycles[cycles.length - 1];

  // D5/N1: the 0.3.0 contract, and a renderer ledger holding no update cycle,
  // keep the exact pre-contract lines: halt the named rows, approve when sites
  // were named else stop, DONE on stdout, void return.
  if (contract !== 'renderer' || last === null) {
    const requireResolved = (resolution: CheckpointResolutionResult): void => {
      if (resolution.status !== 'resolved') {
        haltReject('SATELLITE_RESOLVE_REFUSED', networkId, ledgerPath, String(resolutionDetail(resolution)));
      }
    };
    if (siteIds.length === 0) {
      requireResolved(resolveCheckpointGate({ action: 'stop', owner: 'admin-satellite-reject' }));
      await writeHaltReasons(networkId, siteIds, reason);
    } else {
      // Commit the prepared site halts after the gate checks pass and before it advances.
      await writeHaltReasons(networkId, siteIds, reason, (beforeResolve) => {
        const gate = getCheckpointGate();
        if (!gate?.prompt_stamp) {
          haltReject('SATELLITE_APPROVAL_UNSTAMPED', networkId, specPath('orchestrator', '.hook-state.json'), 'a stamped operator prompt is required to approve');
        }
        requireResolved(resolveCheckpointGate({
          action: 'approve',
          phase: 'network-human-gate',
          owner: 'admin-satellite-approve',
          actor: 'admin-satellite-reject',
          expectedBinding: { key: 'network_id', value: networkId },
          proof: { kind: 'stamp', stampedGate: gate as StampedCheckpointGate },
          beforeResolve
        }));
      });
    }
    return;
  }

  const openSites = last.sites.filter((site) => site.state === 'open');
  const openIds = new Set(openSites.map((site) => site.site_id));
  let intent = last.gate_intent;

  if (intent === null) {
    // N2: every named site must have a ledger row before the intent write.
    for (const siteId of siteIds) {
      if (!ledger.sites.some((site) => site.site_id === siteId)) {
        haltReject('SATELLITE_SITE_NOT_FOUND', networkId, ledgerPath, 'site_id=' + siteId + ' siteIds=' + siteIds.join(','));
      }
    }
    // D7: the kept set is the cycle's open sites minus the named ones. Its
    // sites re-enter review, so they must still pass the current envelope;
    // their record and dist hashes are pinned into the intent for the
    // --from-recorded-intent approval.
    const named = new Set(siteIds);
    const checked = openSites.map((site) => site.site_id).filter((siteId) => !named.has(siteId));
    if (checked.length > 0) {
      const config = await readSatelliteConfig(networkId);
      try {
        await assertReviewedBuilds(networkId, ledger, config, checked);
      } catch (error) {
        const message = (error as Error).message;
        if (message.startsWith('HALT:')) throw error;
        haltReject(message.split(':')[0], networkId, networkArtifactRoot(networkId), 'siteIds=' + siteIds.join(',') + ' ' + message);
      }
    }
    const sites: GateIntent['sites'] = [];
    for (const siteId of checked) {
      const siteRoot = path.join(networkArtifactRoot(networkId), siteId);
      sites.push({
        site_id: siteId,
        build_record_hash: await buildRecordFileHash(siteRoot),
        dist_tree_hash: await treeHash(path.join(siteRoot, '07-build', 'dist'), [])
      });
    }
    // D10: a named open entry with baseline 'none' has nothing to restore,
    // so it is never discarded; it joins the halted set with the not-open
    // named sites.
    const openEntries = new Map<string, CycleSite>(openSites.map((site) => [site.site_id, site]));
    const discardable = (siteId: string): boolean => {
      const entry = openEntries.get(siteId);
      return entry !== undefined && cycleBaseline(entry) !== null;
    };
    const recorded: GateIntent = {
      recorded_at: nowIso,
      reason,
      discard_sites: siteIds.filter(discardable),
      halt_sites: siteIds.filter((siteId) => !discardable(siteId)),
      sites
    };
    await updateNetworkLedger(ledgerPath, (current) => setGateIntent(current, last.cycle_id, recorded));
    intent = recorded;
  } else {
    // D7: reruns compare against the recorded union as sets, never the
    // recomputed split (an already-discarded site would otherwise flip into
    // halt_sites and false-trigger the mismatch).
    const stored = [...intent.discard_sites, ...intent.halt_sites].sort();
    const asked = [...siteIds].sort();
    if (!(stored.length === asked.length && stored.every((siteId, at) => siteId === asked[at]))) {
      haltReject('GATE_INTENT_MISMATCH', networkId, ledgerPath,
        'siteIds=' + siteIds.join(',') + ' named sites [' + asked.join(',') + '] differ from recorded intent [' + stored.join(',') + ']');
    }
  }

  for (const siteId of intent.discard_sites.filter((siteId) => openIds.has(siteId))) {
    await discardUpdate(networkId, siteId, intent.reason, nowIso);
  }
  if (intent.halt_sites.length > 0) {
    await writeHaltReasons(networkId, intent.halt_sites, intent.reason);
  }
  // The discard deleted the review envelope, so an approve would certify
  // missing evidence; this branch only ever resolves stop, and only while a
  // gate is still pending (D6 isCheckpointPending).
  if (isCheckpointPending(getCheckpointGate())) {
    const resolution = resolveCheckpointGate({ action: 'stop', owner: 'admin-satellite-reject' });
    if (resolution.status !== 'resolved') {
      haltReject('SATELLITE_RESOLVE_REFUSED', networkId, ledgerPath, String(resolutionDetail(resolution)));
    }
  }
  return {
    network_id: networkId,
    cycle_id: last.cycle_id,
    discarded: intent.discard_sites,
    halted: intent.halt_sites,
    reenter: intent.sites.length === 0 ? null : 'review-prep'
  };
}

if (require.main === module) {
  const [, , networkId, reason, ...siteIds] = process.argv;
  if (!networkId) throw new Error('MISSING_INPUT: network_id');
  if (!reason) throw new Error('MISSING_INPUT: reason');
  rejectSatelliteGate(networkId, siteIds, reason).then((receipt) => {
    process.stdout.write(receipt === undefined ? 'DONE\n' : JSON.stringify(receipt) + '\n');
  });
}
