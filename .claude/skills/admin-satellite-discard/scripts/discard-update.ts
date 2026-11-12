// update-discard plan steps 1-4: discards one site's open update-cycle entry.
// Restores the site's artifact root from the deployed snapshot (09-maintenance/
// preserved), deletes the network review envelope, and reconciles the ledger in
// one updateNetworkLedger call (D2 entries, D3 site-row rule, closeCycleSite
// 'discarded'). Refusals (D11) write nothing; restarts follow the D8/N4/N5
// rules driven by staged S.discard-<cycle> and S.discard-old-<cycle> siblings.

import { existsSync, readFileSync } from 'node:fs';
import { cp, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { getStateMdPath } from '../../../hooks/infrastructure/hook-state-core';
import { parseEffectivePhases, parseWorkspaceStateSnapshot } from '../../../hooks/infrastructure/phase-actor';
import { DEPLOY_PENDING_PATH } from '../../dev-cf-pages-deploy/scripts/libraries/paths';
import { treeHash } from '../../_shared/libraries/tree-hash';
import { currentSnapshot, deployedSnapshotRoot, snapshotTreeHash } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { networkArtifactRoot, networkLedgerPath, reviewEnvelopePath, siteArtifactRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { canTransitionSiteState } from '../../../workspaces/seo/satellite-network/lib/site-state';
import { closeCycleSite, cycleBaseline, openCycleSite, siteOwesDeploy } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { readNetworkLedger, updateNetworkLedger, type NetworkLedger, type PhaseLogEntry, type SiteLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export type DiscardRefusal =
  | 'NO_OPEN_UPDATE'
  | 'DEPLOY_PENDING_RECONCILIATION'
  | 'UPDATE_BASELINE_MISSING'
  | 'UPDATE_BASELINE_MISMATCH'
  | 'UPDATE_RUN_IN_PROGRESS';

const GATE_PHASE = 'network-human-gate';
const UPDATE_BLUEPRINT = 'satellite-network-v2';
const MAINTENANCE_DIR = '09-maintenance';

function halt(code: string, networkId: string, siteId: string, decidingPath: string, detail: string): never {
  throw new Error(`HALT: ${code}: network_id=${networkId} site_id=${siteId} path=${decidingPath} ${detail}`.trimEnd());
}

// D4: refuse while a satellite-network-v2 run bound to this network sits below
// network-human-gate. Absent, unparseable, or differently bound state.md passes.
function updateRunInProgress(networkId: string): { statePath: string; phase: string } | null {
  const statePath = getStateMdPath();
  if (!existsSync(statePath)) return null;
  const snapshot = parseWorkspaceStateSnapshot(readFileSync(statePath, 'utf8'), statePath);
  if (snapshot === null) return null;
  if (snapshot.mode !== 'blueprint' || snapshot.blueprint !== UPDATE_BLUEPRINT) return null;
  if (snapshot.blueprintBindings.network_id !== networkId) return null;
  if (snapshot.currentPhaseIndex === null) return null;
  const resolved = parseEffectivePhases(snapshot);
  if (resolved.status !== 'resolved') return null;
  const gateIndex = resolved.phases.findIndex((phase) => phase.name === GATE_PHASE);
  if (gateIndex < 0 || snapshot.currentPhaseIndex >= gateIndex) return null;
  return { statePath, phase: snapshot.phase ?? 'unknown' };
}

export async function discardUpdate(
  networkId: string,
  siteId: string,
  reason: string,
  nowIso: string = new Date().toISOString()
): Promise<{ cycle_id: string; restored_dist_tree_hash: string }> {
  const networkRoot = networkArtifactRoot(networkId);
  const siteRoot = siteArtifactRoot(networkId, siteId);
  const ledgerPath = networkLedgerPath(networkId);
  const ledger = await readNetworkLedger(networkId);

  // --- refusals (D11 shape; nothing written) ---
  const open = openCycleSite(ledger, siteId);
  if (open === null) halt('NO_OPEN_UPDATE', networkId, siteId, ledgerPath, 'the site holds no open entry in the last update cycle');
  const baseline = cycleBaseline(open.site);
  if (baseline === null) halt('UPDATE_BASELINE_MISSING', networkId, siteId, ledgerPath, 'cycle entry carries no baseline to restore');
  const pendingPath = join(siteRoot, DEPLOY_PENDING_PATH);
  if (existsSync(pendingPath)) halt('DEPLOY_PENDING_RECONCILIATION', networkId, siteId, pendingPath, 'a deploy left a pending record; reconcile it before discarding');
  if (siteOwesDeploy(ledger, siteId)) halt('DEPLOY_PENDING_RECONCILIATION', networkId, siteId, ledgerPath, 'the site owes a deploy; run the network deploy before discarding');

  let snapshot: Awaited<ReturnType<typeof currentSnapshot>>;
  try {
    snapshot = await currentSnapshot(networkId, siteId);
  } catch (error) {
    const message = (error as Error).message;
    if (message.includes('HALT: SNAPSHOT_INVALID')) {
      halt('SNAPSHOT_INVALID', networkId, siteId, join(deployedSnapshotRoot(networkId, siteId), 'current.json'), message.replace('HALT: SNAPSHOT_INVALID: ', ''));
    }
    throw error;
  }
  const snapshotPath = join(deployedSnapshotRoot(networkId, siteId), 'current.json');
  if (snapshot === null) halt('UPDATE_BASELINE_MISSING', networkId, siteId, snapshotPath, 'no deployed snapshot exists to restore');
  if (snapshot.meta.revision !== baseline.revision || snapshot.meta.dist_tree_hash !== baseline.dist_tree_hash) {
    halt('UPDATE_BASELINE_MISMATCH', networkId, siteId, snapshotPath,
      `cycle baseline revision=${baseline.revision} dist=${baseline.dist_tree_hash} snapshot revision=${snapshot.meta.revision} dist=${snapshot.meta.dist_tree_hash}`);
  }
  const running = updateRunInProgress(networkId);
  if (running !== null) {
    halt('UPDATE_RUN_IN_PROGRESS', networkId, siteId, running.statePath, `blueprint=${UPDATE_BLUEPRINT} phase=${running.phase} is below ${GATE_PHASE}`);
  }
  const siteRow = ledger.sites.find((site) => site.site_id === siteId);
  if (siteRow === undefined) halt('SATELLITE_SITE_NOT_FOUND', networkId, siteId, ledgerPath, 'no ledger site row');

  // --- restore (D8 restart rule, N4/N5; verified against meta.tree_hash D1) ---
  const stagedRoot = `${siteRoot}.discard-${open.cycle_id}`;
  const oldRoot = `${siteRoot}.discard-old-${open.cycle_id}`;
  const verifyTree = (root: string): string => snapshotTreeHash(root, [MAINTENANCE_DIR]);
  const verifyRestored = (root: string): void => {
    const hash = verifyTree(root);
    if (hash !== snapshot.meta.tree_hash) {
      halt('DISCARD_RESTORE_MISMATCH', networkId, siteId, root, `hash ${hash} differs from snapshot ${snapshot.meta.tree_hash}`);
    }
  };
  const old = existsSync(oldRoot);
  const live = existsSync(siteRoot);
  if (old && !live) {
    // crashed between S -> O and T -> S: finish the staged rename
    if (!existsSync(stagedRoot)) {
      halt('DISCARD_RESTART_STATE', networkId, siteId, oldRoot, 'staged copy missing beside the preserved old root');
    }
    verifyRestored(stagedRoot);
    await rename(stagedRoot, siteRoot);
    await rm(oldRoot, { recursive: true, force: true });
  } else if (old && live) {
    // crashed after T -> S and before O removal: S must already verify
    verifyRestored(siteRoot);
    await rm(oldRoot, { recursive: true, force: true });
    await rm(stagedRoot, { recursive: true, force: true });
  } else {
    // fresh run, or a stale staged copy from a crash before the renames
    await rm(stagedRoot, { recursive: true, force: true });
    await cp(snapshot.tree_root, stagedRoot, { recursive: true });
    const maintenanceRoot = join(siteRoot, MAINTENANCE_DIR);
    if (existsSync(maintenanceRoot)) await cp(maintenanceRoot, join(stagedRoot, MAINTENANCE_DIR), { recursive: true });
    verifyRestored(stagedRoot);
    if (live) await rename(siteRoot, oldRoot);
    await rename(stagedRoot, siteRoot);
    await rm(oldRoot, { recursive: true, force: true });
  }

  // --- envelope delete (D12) ---
  await rm(reviewEnvelopePath(networkRoot), { force: true });

  const restoredDistHash = await treeHash(join(siteRoot, '07-build', 'dist'), []);

  // --- single ledger reconcile (D2 entries, D3 row rule, closeCycleSite) ---
  const priorRenderHash = ledger.phase_log
    .filter((entry) => entry.site_id === siteId && entry.phase === 'site-render' && entry.status === 'completed')
    .at(-1)?.output_hash ?? '';
  const renderEntry: PhaseLogEntry = {
    phase: 'site-render',
    site_id: siteId,
    started_at: nowIso,
    completed_at: nowIso,
    status: 'completed',
    input_hash: priorRenderHash,
    output_hash: restoredDistHash,
    deliverables: [],
    error: null
  };
  const discardEntry: PhaseLogEntry = {
    phase: 'update-discard',
    site_id: siteId,
    started_at: nowIso,
    completed_at: nowIso,
    status: 'completed',
    input_hash: priorRenderHash,
    output_hash: restoredDistHash,
    deliverables: [],
    error: reason
  };
  await updateNetworkLedger(ledgerPath, (current) => {
    const row: SiteLedger | undefined = current.sites.find((site) => site.site_id === siteId);
    if (row === undefined) halt('SATELLITE_SITE_NOT_FOUND', networkId, siteId, ledgerPath, 'no ledger site row');
    const moved = row.current_state === 'halted'
      ? ((): SiteLedger => {
          if (!canTransitionSiteState(row.current_state, 'live')) {
            halt('SATELLITE_ILLEGAL_SITE_TRANSITION', networkId, siteId, ledgerPath, `[${row.current_state} -> live]`);
          }
          const { halt_reason: _haltReason, ...rest } = row;
          return { ...rest, current_state: 'live', last_updated_at: nowIso };
        })()
      : row;
    const next: NetworkLedger = {
      ...current,
      sites: current.sites.map((site) => (site.site_id === siteId ? moved : site)),
      phase_log: [...current.phase_log, renderEntry, discardEntry],
      ...(row.current_state === 'halted' ? { updated_at: nowIso } : {})
    };
    return closeCycleSite(next, open.cycle_id, siteId, 'discarded');
  });

  return { cycle_id: open.cycle_id, restored_dist_tree_hash: restoredDistHash };
}

if (require.main === module) {
  const [, , networkId, siteId, reason] = process.argv;
  if (!networkId) throw new Error('MISSING_INPUT: network_id');
  if (!siteId) throw new Error('MISSING_INPUT: site_id');
  if (!reason) throw new Error('MISSING_INPUT: reason');
  discardUpdate(networkId, siteId, reason)
    .then((result) => {
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error: unknown) => {
      process.stderr.write(`${(error as Error).message}\n`);
      process.exitCode = 1;
    });
}
