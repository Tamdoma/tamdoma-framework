// Single producer/consumer pair for the renderer-contract (0.4.0) purchase
// approval. admin-satellite-approve's renderer branch writes the approval into
// the ledger's top-level purchase_approval field through updateNetworkLedger;
// the per-network purchase route reads it back here and treats it as the sole
// approval. There is no matrix and no selection on this contract (Q33).

import type { AvailabilityResult, PurchaseSelection, Result } from '../src/generated/domain-purchase-types';
import { cloudflareTransport } from '../../_shared/libraries/cf-transport';
import type { CfHostingPoolEntry } from '../../dev-cf-pages-deploy/scripts/libraries/contracts';
import { pickHostingAccount } from '../../dev-cf-pages-deploy/subroutines/prep/pick-hosting-account';
import { DeployHalt } from '../../dev-cf-pages-deploy/scripts/libraries/halt-codes';
import type { NetworkLedger, PurchaseApproval, PurchaseApprovalSite, SatelliteHostingPoolEntry, SatelliteNetworkConfig, SiteLedger, SiteLedgerDomain } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { affectedSites } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  DomainPurchaseHalt,
  adoptExistingZone,
  assertPlannedDomainPurchasable,
  buildApprovalMatrix,
  cfApiRequestWithRetry,
  cloudflareErrorToHaltCode,
  enforceSpendCaps,
  plannedDomainCandidate,
  registrationRequestWithLookupRetry,
  type FetchLike,
  type PropagationRecord,
  type ResolveNs,
  type ZoneRecord,
  resolveNsDefault
} from './domain-purchase-core';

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

export interface RendererPurchaseDeps {
  checkAvailability(fetcher: FetchLike, token: string, account: CfHostingPoolEntry, name: string): Promise<Result<AvailabilityResult[], DomainPurchaseHalt>>;
  registerDomain(fetcher: FetchLike, token: string, account: CfHostingPoolEntry, name: string): Promise<Result<{ terminal_status: string; payload: unknown }, DomainPurchaseHalt>>;
  adoptZone(fetcher: FetchLike, token: string, account: CfHostingPoolEntry, name: string): Promise<Result<{ zone: ZoneRecord; propagation: PropagationRecord }, DomainPurchaseHalt>>;
}

export interface RendererPurchaseOptions {
  ledger: NetworkLedger;
  config: SatelliteNetworkConfig;
  fetcher?: FetchLike;
  resolveToken: (account: CfHostingPoolEntry) => string;
  deps: RendererPurchaseDeps;
}

export type PurchaseSiteOutcome =
  | { site_id: string; status: 'skipped_ready' }
  | { site_id: string; status: 'adopted'; domain: string; zone: ZoneRecord; propagation: PropagationRecord }
  | { site_id: string; status: 'registered'; domain: string; registration_cost: number; currency: string; terminal_status: string }
  | { site_id: string; status: 'halted'; code: string; message: string };

export interface RendererPurchaseResult {
  approval: PurchaseApproval | null;
  outcomes: PurchaseSiteOutcome[];
}

// Site states in which the domain no longer needs purchase work. 'deploying',
// 'live' and 'handed_off' all sit past domain_ready on the site-state machine;
// a purchased/configured domain record also counts so a crash between the
// domain write and the state write does not demand a second approval.
const DOMAIN_READY_STATES: ReadonlySet<string> = new Set(['domain_ready', 'deploying', 'live', 'handed_off']);
const DOMAIN_READY_STATUSES: ReadonlySet<string> = new Set(['purchased', 'configured']);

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

// Sites left without a ready domain after the run, in config order. The
// terminal rule: successes keep, every halted/unready site is named.
export function pendingNetworkDomains(ledger: NetworkLedger, config: SatelliteNetworkConfig, outcomes: PurchaseSiteOutcome[]): string[] {
  const succeeded = new Set(outcomes.filter((outcome) => outcome.status === 'registered' || outcome.status === 'adopted').map((outcome) => outcome.site_id));
  return sitesNeedingPurchase(ledger, config)
    .filter((site) => !siteDomainReady(site) && !succeeded.has(site.site_id))
    .map((site) => site.site_id);
}

export function assertNetworkPurchaseComplete(ledger: NetworkLedger, config: SatelliteNetworkConfig, outcomes: PurchaseSiteOutcome[]): Result<string[], DomainPurchaseHalt> {
  const pending = pendingNetworkDomains(ledger, config, outcomes);
  if (pending.length === 0) return { ok: true, value: pending };
  return { ok: false, error: new DomainPurchaseHalt('NETWORK_INCOMPLETE', 'Purchase finished with sites lacking a ready domain.', { sites: pending.join(','), pending_count: pending.length }) };
}

function haltOutcome(siteId: string, error: unknown): PurchaseSiteOutcome {
  if (error instanceof DomainPurchaseHalt || error instanceof DeployHalt) {
    return { site_id: siteId, status: 'halted', code: error.code, message: error.message };
  }
  throw error;
}

// Renderer-contract (0.4.0) per-network route. The recorded gate approval is
// the sole approval: it is checked before the first site touches the network,
// and immediately before each registration POST the planned name is rechecked
// for availability, premium status and the approved caps. A 'new' site buys
// exactly its planned name or halts PLANNED_DOMAIN_UNAVAILABLE; an 'existing'
// site adopts only its planned name. Reruns skip sites whose domain is ready.
export async function runRendererPurchase(options: RendererPurchaseOptions): Promise<RendererPurchaseResult> {
  const fetcher = options.fetcher ?? cloudflareTransport().fetch;
  const needing = sitesNeedingPurchase(options.ledger, options.config);
  const pending = needing.filter((site) => !siteDomainReady(site));
  if (pending.length === 0) {
    return { approval: null, outcomes: needing.map((site): PurchaseSiteOutcome => ({ site_id: site.site_id, status: 'skipped_ready' })) };
  }
  const approvalCheck = checkPurchaseApproval(options.ledger.purchase_approval ?? null, options.ledger, options.config);
  if (!approvalCheck.ok) throw approvalCheck.error;
  const approval = approvalCheck.value;
  const accounts = assignedHostingAccounts(options.config, options.ledger, needing.map((site) => site.site_id));
  const selections: PurchaseSelection[] = [];
  const outcomes: PurchaseSiteOutcome[] = [];
  for (const site of needing) {
    if (siteDomainReady(site)) {
      outcomes.push({ site_id: site.site_id, status: 'skipped_ready' });
      continue;
    }
    try {
      const account = accounts.get(site.site_id) as CfHostingPoolEntry;
      const token = options.resolveToken(account);
      if (site.domain.mode === 'existing') {
        const adopted = await options.deps.adoptZone(fetcher, token, account, site.domain.name);
        if (!adopted.ok) throw adopted.error;
        outcomes.push({ site_id: site.site_id, status: 'adopted', domain: site.domain.name, zone: adopted.value.zone, propagation: adopted.value.propagation });
        continue;
      }
      // Caps are recorded by the gate whenever a pending site is new-mode; a
      // new-mode site reaching this branch without them means the record was
      // written under a different rule and cannot safely bill.
      if (approval.max_network_spend === undefined || approval.max_account_spend === undefined) {
        throw new DomainPurchaseHalt('PURCHASE_CAPS_MISSING', 'Recorded purchase approval carries no spend caps for a new-mode purchase.', { site_id: site.site_id });
      }
      const caps: SpendCaps = { max_network_spend: approval.max_network_spend, max_account_spend: approval.max_account_spend };
      const candidate = plannedDomainCandidate(site.domain);
      const availability = await options.deps.checkAvailability(fetcher, token, account, candidate.domain);
      if (!availability.ok) throw availability.error;
      const purchasable = assertPlannedDomainPurchasable(site.site_id, candidate.domain, account.account_id, availability.value, selections, caps);
      if (!purchasable.ok) throw purchasable.error;
      const selection = purchasable.value;
      const registered = await options.deps.registerDomain(fetcher, token, account, candidate.domain);
      if (!registered.ok) throw registered.error;
      selections.push(selection);
      outcomes.push({ site_id: site.site_id, status: 'registered', domain: candidate.domain, registration_cost: selection.registration_cost, currency: selection.currency, terminal_status: registered.value.terminal_status });
    } catch (error) {
      outcomes.push(haltOutcome(site.site_id, error));
    }
  }
  return { approval, outcomes };
}

export function parseAvailabilityResult(payload: unknown): AvailabilityResult[] {
  const result = (payload as { result?: unknown }).result;
  if (!Array.isArray(result)) return [];
  return result.map((entry): AvailabilityResult => {
    const record = (entry ?? {}) as Record<string, unknown>;
    const pricing = (record.pricing ?? null) as { registration_cost?: unknown; renewal_cost?: unknown; currency?: unknown } | null;
    return {
      name: String(record.name ?? ''),
      registrable: record.registrable === true,
      reason: typeof record.reason === 'string' ? record.reason : null,
      premium: record.tier === 'premium' || record.premium === true,
      pricing: pricing === null ? null : {
        registration_cost: typeof pricing.registration_cost === 'number' ? pricing.registration_cost : 0,
        renewal_cost: typeof pricing.renewal_cost === 'number' ? pricing.renewal_cost : 0,
        currency: typeof pricing.currency === 'string' ? pricing.currency : 'USD'
      }
    };
  });
}

const sleep = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));

export async function checkAvailabilityRequest(fetcher: FetchLike, token: string, account: CfHostingPoolEntry, name: string): Promise<Result<AvailabilityResult[], DomainPurchaseHalt>> {
  const endpoint = '/accounts/' + account.account_id + '/registrar/domain-check';
  const response = await cfApiRequestWithRetry<{ result: unknown[] }>(fetcher, token, account.account_id, endpoint, 'registrar-domain-check', { method: 'POST', body: JSON.stringify({ domains: [name] }) }, { maxRetries: 2, initialBackoffSeconds: 2, sleep });
  if (!response.ok) {
    return { ok: false, error: new DomainPurchaseHalt(cloudflareErrorToHaltCode(response.error), 'Registrar domain-check failed.', { account_id: account.account_id, domain: name, kind: response.error.kind }) };
  }
  return { ok: true, value: parseAvailabilityResult(response.value) };
}

interface RegistrationStatusPayload {
  result?: { status?: unknown; workflow_id?: string | null; expires_at?: string | null };
}

// A-N1 (2026-09-28): no request-level idempotency key is wired. The
// Cloudflare v4 API surface used here takes no idempotency key or header on
// this endpoint, and the repo's local helper (persistIdempotencyKey) writes a
// purchase-log path this route does not own. The existing replay guard is
// registrationRequestWithLookupRetry: on a network-error POST it looks the
// domain up in the account's registration list and adopts that result instead
// of re-POSTing.
export async function registerDomainRequest(fetcher: FetchLike, token: string, account: CfHostingPoolEntry, name: string): Promise<Result<{ terminal_status: string; payload: unknown }, DomainPurchaseHalt>> {
  const endpoint = '/accounts/' + account.account_id + '/registrar/registrations';
  const posted = await registrationRequestWithLookupRetry<{ result?: unknown }>(fetcher, token, account.account_id, name, endpoint, { method: 'POST', body: JSON.stringify({ domain_name: name, auto_renew: true }) }, { maxRetries: 2, initialBackoffSeconds: 2, sleep });
  if (!posted.ok) {
    return { ok: false, error: new DomainPurchaseHalt(cloudflareErrorToHaltCode(posted.error), 'Registrar registration POST failed.', { account_id: account.account_id, domain: name, kind: posted.error.kind }) };
  }
  if ('found' in posted.value && posted.value.found) {
    return { ok: true, value: { terminal_status: 'succeeded', payload: posted.value.payload } };
  }
  const statusEndpoint = '/accounts/' + account.account_id + '/registrar/registrations/' + encodeURIComponent(name) + '/registration-status';
  const maxAttempts = 10;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const status = await cfApiRequestWithRetry<RegistrationStatusPayload>(fetcher, token, account.account_id, statusEndpoint, 'registrar-registration-status', { method: 'GET' }, { maxRetries: 2, initialBackoffSeconds: 2, sleep });
    if (!status.ok) {
      return { ok: false, error: new DomainPurchaseHalt(cloudflareErrorToHaltCode(status.error), 'Registrar registration-status poll failed.', { account_id: account.account_id, domain: name, kind: status.error.kind }) };
    }
    const terminal = status.value.result?.status;
    if (terminal === 'succeeded') return { ok: true, value: { terminal_status: 'succeeded', payload: status.value } };
    if (terminal === 'failed' || terminal === 'action_required' || terminal === 'blocked') {
      return { ok: false, error: new DomainPurchaseHalt('CF_REGISTRATION_REJECTED', 'Registrar registration reached a non-success terminal status.', { account_id: account.account_id, domain: name, terminal_status: String(terminal) }) };
    }
    await sleep(2000);
  }
  return { ok: true, value: { terminal_status: 'timeout', payload: null } };
}

// Real-network dependency wiring for the renderer route: FetchLike injection
// for tests, and cloudflareTransport() for the production resolveNs default.
export function registrarPurchaseDeps(resolveNs: ResolveNs = resolveNsDefault): RendererPurchaseDeps {
  return {
    checkAvailability: checkAvailabilityRequest,
    registerDomain: registerDomainRequest,
    adoptZone: (fetcher, token, account, name) => adoptExistingZone(fetcher, token, account.account_id, name, resolveNs)
  };
}

// Re-exported so callers composing the terminal rule do not need a second
// import surface.
export { buildApprovalMatrix, enforceSpendCaps };
