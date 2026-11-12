// Single producer/consumer pair for the renderer-contract (0.4.0) purchase
// approval. admin-satellite-approve's renderer branch writes the approval into
// the ledger's top-level purchase_approval field through updateNetworkLedger;
// the per-network purchase route reads it back here and treats it as the sole
// approval. There is no matrix and no selection on this contract (Q33).

import type { Result } from '../src/generated/domain-purchase-types';
import type { CfHostingPoolEntry } from '../../dev-cf-pages-deploy/scripts/libraries/contracts';
import { pickHostingAccount } from '../../dev-cf-pages-deploy/subroutines/prep/pick-hosting-account';
import type { NetworkLedger, PurchaseApproval, PurchaseApprovalSite, SatelliteHostingPoolEntry, SatelliteNetworkConfig, SiteLedger, SiteLedgerDomain } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { affectedSites } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { DomainPurchaseHalt } from './domain-purchase-core';

export interface SpendCaps {
  max_network_spend: number;
  max_account_spend: number;
}

export type { PurchaseApproval, PurchaseApprovalSite };

// The narrow field sets the purchase derivation actually reads, so STATUS
// can pass its own ledger/config view without the strict config assertion
// (which rejects a live 0.5.0 config shape).
export interface PurchaseLedgerSite {
  site_id: string;
  current_state: string;
  domain: SiteLedgerDomain | null;
  cf_hosting_label?: string;
  cf_account_id?: string;
}

export interface PurchaseLedgerView {
  network_id: string;
  sites: PurchaseLedgerSite[];
  update_cycles?: unknown;
}

export interface PurchaseConfigView {
  sites: Array<{ site_id: string }>;
  infrastructure?: {
    cf_hosting_pool?: SatelliteHostingPoolEntry[];
    cf_deploy_rotation_strategy?: 'round_robin' | 'sticky';
  };
  per_site_overrides?: Array<{
    site_id: string;
    overrides: { cf_hosting_label?: string };
  }>;
}

// Site states in which the domain no longer needs purchase work. 'deploying',
// 'live' and 'handed_off' all sit past domain_ready on the site-state machine;
// a purchased/configured domain record also counts so a crash between the
// domain write and the state write does not demand a second approval.
export const DOMAIN_READY_STATES: ReadonlySet<string> = new Set(['domain_ready', 'deploying', 'live', 'handed_off']);
export const DOMAIN_READY_STATUSES: ReadonlySet<string> = new Set(['purchased', 'configured']);

export function siteDomainReady(site: Pick<SiteLedger, 'current_state' | 'domain'>): boolean {
  return site.domain !== null && (DOMAIN_READY_STATES.has(site.current_state) || DOMAIN_READY_STATUSES.has(site.domain.status));
}

type PlannedSite = PurchaseLedgerSite & { domain: SiteLedgerDomain & { mode: 'new' | 'existing' } };

// The renderer purchase surface: affected sites that carry a non-deferred
// planned domain on the ledger, in config order. Ready sites stay in the list
// so approval names/accounts still bind them (staleness check), and the runner
// emits skipped_ready without any POST for them.
export function sitesNeedingPurchase(ledger: PurchaseLedgerView, config: PurchaseConfigView): PlannedSite[] {
  const byId = new Map(ledger.sites.map((site) => [site.site_id, site]));
  return affectedSites(ledger, config)
    .map((siteId) => byId.get(siteId))
    .filter((site): site is PlannedSite => site !== undefined && site.domain !== null && (site.domain.mode === 'new' || site.domain.mode === 'existing'));
}

// The assigned account is the same hosting assignment the deploy preflight
// uses: pickHostingAccount precedence (ledger label, then config override, then
// least-count round robin over the config pool). Round robin counts prior
// labels, so sites not yet labelled must be simulated in order, since deploy
// later binds the account id each purchase log records. One deterministic map serves approval
// write, staleness check, and the purchase loop, so all three see the same
// accounts.
export function assignedHostingAccounts(config: PurchaseConfigView, ledger: PurchaseLedgerView, siteIds: string[]): Map<string, CfHostingPoolEntry> {
  const infrastructure = config.infrastructure;
  const pool = infrastructure?.cf_hosting_pool;
  if (!pool || pool.length === 0) {
    throw new DomainPurchaseHalt('PURCHASE_ACCOUNT_UNASSIGNED', 'No Cloudflare hosting pool entry can serve this network.', { network_id: ledger.network_id, site_count: siteIds.length });
  }
  const configView = { infrastructure: { ...infrastructure, cf_hosting_pool: pool }, per_site_overrides: config.per_site_overrides };
  const simulated = ledger.sites.map((site) => ({ site_id: site.site_id, cf_hosting_label: site.cf_hosting_label, cf_account_id: site.cf_account_id }));
  const bySite = new Map(simulated.map((site) => [site.site_id, site]));
  const assigned = new Map<string, CfHostingPoolEntry>();
  for (const siteId of siteIds) {
    const picked = pickHostingAccount(configView, { sites: [...bySite.values()] }, siteId);
    const row = bySite.get(siteId);
    if (row !== undefined) {
      row.cf_hosting_label = picked.cf_hosting_label;
      row.cf_account_id = picked.account_id;
    }
    assigned.set(siteId, picked);
  }
  return assigned;
}

// One derivation of the planned purchase surface with its assigned hosting
// entries: purchaseApprovalFor records it, checkPurchaseApproval re-derives
// it for the staleness check, and STATUS renders the same pairs pre-gate.
// cf_hosting_label rides beside account_id because STATUS shows the label;
// the ledger approval record keeps its own fields.
export interface PlannedPurchaseSite {
  site_id: string;
  name: string;
  mode: 'new' | 'existing';
  cf_hosting_label: string;
  account_id: string;
}

export function plannedPurchaseSites(ledger: PurchaseLedgerView, config: PurchaseConfigView): PlannedPurchaseSite[] {
  const needing = sitesNeedingPurchase(ledger, config);
  const accounts = assignedHostingAccounts(config, ledger, needing.map((site) => site.site_id));
  return needing.map((site) => ({
    site_id: site.site_id,
    name: site.domain.name,
    mode: site.domain.mode,
    cf_hosting_label: (accounts.get(site.site_id) as CfHostingPoolEntry).cf_hosting_label,
    account_id: (accounts.get(site.site_id) as CfHostingPoolEntry).account_id
  }));
}

// Caps ride the record only when the operator supplied them at the gate;
// an existing-only pending surface is approved without caps (adoption is
// free), so the fields stay absent rather than fabricated.
export function purchaseApprovalFor(ledger: NetworkLedger, config: SatelliteNetworkConfig, gateHandoffId: string, caps?: SpendCaps): PurchaseApproval {
  const sites = plannedPurchaseSites(ledger, config).map((site): PurchaseApprovalSite => ({
    site_id: site.site_id,
    name: site.name,
    mode: site.mode,
    account_id: site.account_id
  }));
  return {
    gate_handoff_id: gateHandoffId,
    approved_at: new Date().toISOString(),
    currency: 'USD',
    ...(caps === undefined ? {} : { max_network_spend: caps.max_network_spend, max_account_spend: caps.max_account_spend }),
    sites
  };
}

export function checkPurchaseApproval(approval: PurchaseApproval | null, ledger: NetworkLedger, config: SatelliteNetworkConfig): Result<PurchaseApproval, DomainPurchaseHalt> {
  if (approval === null) {
    return { ok: false, error: new DomainPurchaseHalt('PURCHASE_APPROVAL_MISSING', 'Renderer-contract purchase requires the gate-recorded purchase approval before any POST.', { network_id: ledger.network_id }) };
  }
  const planned = plannedPurchaseSites(ledger, config);
  for (const site of planned) {
    const recorded = approval.sites.find((entry) => entry.site_id === site.site_id);
    if (recorded === undefined || recorded.name !== site.name || recorded.mode !== site.mode || recorded.account_id !== site.account_id) {
      return {
        ok: false,
        error: new DomainPurchaseHalt('PURCHASE_APPROVAL_STALE', 'Recorded purchase approval no longer matches the ledger plan or the config assignment.', {
          site_id: site.site_id,
          recorded_name: recorded?.name ?? '',
          planned_name: site.name,
          recorded_mode: recorded?.mode ?? '',
          planned_mode: site.mode,
          recorded_account_id: recorded?.account_id ?? '',
          assigned_account_id: site.account_id
        })
      };
    }
  }
  return { ok: true, value: approval };
}
