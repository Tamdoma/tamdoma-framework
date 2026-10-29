// deployed-set.ts: the deployed-site rule shared by the dilutor openers and
// the site-cap keeper order. A site counts as deployed when the ledger holds
// a completed 09-deploy entry for it or a current snapshot exists.

import { currentSnapshot } from './deployed-snapshot';

// Only these fields are read; callers pass their own config and ledger shapes
// (the cadence engine's narrower ledger satisfies both).
export async function deployedSiteIds(
  networkId: string,
  config: { sites: readonly { site_id: string }[] },
  ledger: { phase_log: readonly { phase: string; site_id: string | null; status: string }[] }
): Promise<Set<string>> {
  const fromLedger = new Set(
    ledger.phase_log
      .filter((entry) => entry.phase === '09-deploy' && entry.status === 'completed')
      .map((entry) => entry.site_id)
  );
  const deployed = new Set<string>();
  for (const site of config.sites) {
    if (fromLedger.has(site.site_id) || (await currentSnapshot(networkId, site.site_id)) !== null) {
      deployed.add(site.site_id);
    }
  }
  return deployed;
}
