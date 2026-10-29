// deployed-set.ts: the deployed-site rule shared by the dilutor openers and
// the site-cap keeper order. A site counts as deployed when the ledger holds
// a completed 09-deploy entry for it or a current snapshot exists.

import { currentSnapshot } from './deployed-snapshot';
import type { NetworkLedger, SatelliteNetworkConfig } from '../scripts/satellite-ledger';

export async function deployedSiteIds(
  networkId: string,
  config: SatelliteNetworkConfig,
  ledger: NetworkLedger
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
