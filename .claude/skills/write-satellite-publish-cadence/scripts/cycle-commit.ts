import type { NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { openUpdateCycle, type UpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import type { DripHistoryItem } from './proposal-inputs';

export interface DripPatchEntry {
  site_id: string;
  drip_last_run_ts: string;
}

// Drip cadence ledger commit: opens the update cycle (in-lock UPDATE_CYCLE_OPEN
// recheck), stamps the listed live sites and appends one drip_history item per
// handed-off full site in the same write. Pure: one NetworkLedger -> next.
export function applyCadenceCommit(
  ledger: NetworkLedger,
  cycle: UpdateCycle,
  patch: readonly DripPatchEntry[],
  history: readonly DripHistoryItem[],
): NetworkLedger {
  const next = openUpdateCycle(ledger, cycle);
  const storedHistory = next.drip_history;
  const existing = Array.isArray(storedHistory) ? (storedHistory as DripHistoryItem[]) : [];
  return {
    ...next,
    updated_at: cycle.opened_at,
    ...(history.length === 0 ? {} : { drip_history: [...existing, ...history] }),
    sites: next.sites.map((site) => {
      const entry = patch.find((candidate) => candidate.site_id === site.site_id);
      if (entry === undefined) return site;
      return { ...site, drip_state: 'active', drip_last_run_ts: entry.drip_last_run_ts };
    }),
  };
}
