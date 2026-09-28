import type { NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { openUpdateCycle, type UpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';

export interface DripPatchEntry {
  site_id: string;
  drip_last_run_ts: string;
}

// Drip cadence ledger commit: opens the update cycle (in-lock UPDATE_CYCLE_OPEN
// recheck) and stamps the listed live sites. Pure: one NetworkLedger -> next.
export function applyCadenceCommit(
  ledger: NetworkLedger,
  cycle: UpdateCycle,
  patch: readonly DripPatchEntry[],
): NetworkLedger {
  const next = openUpdateCycle(ledger, cycle);
  return {
    ...next,
    updated_at: cycle.opened_at,
    sites: next.sites.map((site) => {
      const entry = patch.find((candidate) => candidate.site_id === site.site_id);
      if (entry === undefined) return site;
      return { ...site, drip_state: 'active', drip_last_run_ts: entry.drip_last_run_ts };
    }),
  };
}
