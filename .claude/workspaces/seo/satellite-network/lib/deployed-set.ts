// deployed-set.ts: the deployed-site rule shared by the dilutor openers and
// the site-cap keeper order. A site counts as deployed when the ledger holds
// a completed 09-deploy entry for it or a current snapshot exists.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { currentSnapshot } from './deployed-snapshot';
import { DEPLOY_PENDING_PATH } from '../../../../skills/dev-cf-pages-deploy/scripts/libraries/paths';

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

export interface NetworkLiveStatus {
  live: boolean;
  deployed: Set<string>;
  pendingDeploys: string[];
}

// predeploy-replan-route: the single "is this network live" test the plan
// route and its preview share. Live means any site counts as deployed (a
// completed 09-deploy entry or a current snapshot — snapshot read errors
// propagate, never "not deployed") or any configured site holds an
// unfinished deploy record. A present pending record is enough; its
// contents are never read. artifactRoot is the network's artifact root.
export async function networkLiveStatus(
  networkId: string,
  config: { sites: readonly { site_id: string }[] },
  ledger: { phase_log: readonly { phase: string; site_id: string | null; status: string }[] },
  artifactRoot: string
): Promise<NetworkLiveStatus> {
  const deployed = await deployedSiteIds(networkId, config, ledger);
  const pendingDeploys = config.sites
    .filter((site) => existsSync(join(artifactRoot, site.site_id, DEPLOY_PENDING_PATH)))
    .map((site) => site.site_id);
  return { live: deployed.size > 0 || pendingDeploys.length > 0, deployed, pendingDeploys };
}
