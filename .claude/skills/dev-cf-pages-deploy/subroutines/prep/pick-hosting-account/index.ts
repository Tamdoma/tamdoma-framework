import { CfHostingPoolEntry } from "../../../scripts/libraries/contracts";
import { halt } from "../../../scripts/libraries/halt-codes";

export type PickedHostingAccount = CfHostingPoolEntry;

// Minimal shapes so the same assignment rule serves both the deploy run's own
// contract types and the satellite workspace's SatelliteNetworkConfig /
// NetworkLedger (dev-cf-domain-purchase purchase-approval.ts calls this for
// the renderer-contract account binding).
export interface HostingPoolConfig {
  infrastructure: {
    cf_hosting_pool: CfHostingPoolEntry[];
    cf_deploy_rotation_strategy?: "round_robin" | "sticky";
  };
  per_site_overrides?: Array<{
    site_id: string;
    overrides: { cf_hosting_label?: string };
  }>;
}

export interface HostingAccountLedgerSite {
  site_id: string;
  cf_hosting_label?: string;
  cf_account_id?: string;
}

export interface HostingAccountLedger {
  sites: HostingAccountLedgerSite[];
}

const hostingOverride = (config: HostingPoolConfig, siteId: string): string | undefined =>
  config.per_site_overrides?.find((override) => override.site_id === siteId)?.overrides.cf_hosting_label;

const byLabel = (config: HostingPoolConfig, label: string, driftCode: "INVALID_HOSTING_LABEL" | "POOL_ACCOUNT_DRIFT"): PickedHostingAccount =>
  config.infrastructure.cf_hosting_pool.find((entry) => entry.cf_hosting_label === label)
  ?? halt(driftCode, label, "prep/pick-hosting-account", { cf_hosting_label: label });

export const pickHostingAccount = (config: HostingPoolConfig, ledger: HostingAccountLedger, siteId: string): PickedHostingAccount => {
  const pool = config.infrastructure.cf_hosting_pool;
  if (pool.length === 0) halt("EMPTY_HOSTING_POOL", "infrastructure.cf_hosting_pool is empty", "prep/pick-hosting-account");
  const site = ledger.sites.find((candidate) => candidate.site_id === siteId)
    ?? halt("INVALID_HANDOFF", "site not found in ledger: " + siteId, "prep/pick-hosting-account", { site_id: siteId });
  const stickyLabel = site.cf_hosting_label ?? hostingOverride(config, siteId);
  if (stickyLabel) {
    const match = byLabel(config, stickyLabel, site.cf_hosting_label ? "POOL_ACCOUNT_DRIFT" : "INVALID_HOSTING_LABEL");
    if (site.cf_account_id && site.cf_account_id !== match.account_id) {
      halt("POOL_ACCOUNT_DRIFT", stickyLabel, "prep/pick-hosting-account", { prior_account_id: site.cf_account_id, current_account_id: match.account_id });
    }
    return match;
  }
  const strategy = config.infrastructure.cf_deploy_rotation_strategy ?? "round_robin";
  if (strategy === "sticky") halt("STICKY_REQUIRES_LABEL", siteId, "prep/pick-hosting-account", { site_id: siteId });
  const counts = new Map(pool.map((entry) => [entry.cf_hosting_label, 0]));
  for (const candidate of ledger.sites) {
    if (candidate.cf_hosting_label && counts.has(candidate.cf_hosting_label)) {
      counts.set(candidate.cf_hosting_label, (counts.get(candidate.cf_hosting_label) ?? 0) + 1);
    }
  }
  return pool.reduce((best, candidate) =>
    (counts.get(candidate.cf_hosting_label) ?? 0) < (counts.get(best.cf_hosting_label) ?? 0) ? candidate : best,
  );
};
