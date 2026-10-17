// Legacy 0.3.0 recorded-approval gate. The 0.3.0 ledger carries no
// purchase_approval field, so the approval lives in a sidecar file beside the
// ledger and adds the per-site price/currency the 0.4.0 record does not carry —
// those two fields are what a stale operator approval is caught on. The
// registration entry point re-checks the plan, fresh availability and pricing,
// and the recorded caps before the single billable POST.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { cloudflareTransport } from '../../_shared/libraries/cf-transport';
import type { CfHostingPoolEntry } from '../../dev-cf-pages-deploy/scripts/libraries/contracts';
import type { NetworkLedger, SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import type { AvailabilityResult, PurchaseSelection, Result } from '../src/generated/domain-purchase-types';
import {
  DomainPurchaseHalt,
  assertAvailabilityStillRegistrable,
  buildApprovalMatrix,
  enforceSpendCaps,
  stableJson,
  validateAgainstSchemaBoundary,
  writeAtomic,
  type FetchLike,
  type JsonObjectSchema
} from './domain-purchase-core';
import { assignedHostingAccounts, checkAvailabilityRequest, registerDomainRequest, type PurchaseSiteOutcome } from './purchase-approval';

export interface LegacyPurchaseApprovalSite {
  site_id: string;
  domain: string;
  account_id: string;
  price: number;
  currency: string;
}

export interface LegacyPurchaseApproval {
  _schema_version: '1.0.0';
  network_id: string;
  recorded_at: string;
  max_network_spend?: number;
  max_account_spend?: number;
  sites: LegacyPurchaseApprovalSite[];
}

export interface LegacyRegistrationOptions {
  config: SatelliteNetworkConfig;
  ledger: NetworkLedger;
  siteId: string;
  ledgerPath: string;
  pendingNewSiteIds?: string[];
  approvalPath?: string;
  fetcher?: FetchLike;
  resolveToken: (account: CfHostingPoolEntry) => string;
}

export function legacyPurchaseApprovalPath(ledgerPath: string): string {
  return join(dirname(ledgerPath), 'legacy-purchase-approval.json');
}

export function loadLegacyApprovalSchema(schemaPath = join('.claude', 'skills', 'dev-cf-domain-purchase', 'data', 'legacy-purchase-approval.schema.json')): JsonObjectSchema {
  return JSON.parse(readFileSync(schemaPath, 'utf8')) as JsonObjectSchema;
}

// Absent or schema-invalid both read as MISSING: an unreadable record is not an
// approval, and the run must not fall through to an unbilled purchase.
export async function readLegacyPurchaseApproval(approvalPath: string): Promise<Result<LegacyPurchaseApproval, DomainPurchaseHalt>> {
  const missing = (reason: string): Result<LegacyPurchaseApproval, DomainPurchaseHalt> => ({
    ok: false,
    error: new DomainPurchaseHalt('PURCHASE_APPROVAL_MISSING', 'Legacy 0.3.0 purchase requires the recorded approval file beside the ledger.', { approval_path: approvalPath, reason })
  });
  if (!existsSync(approvalPath)) return missing('absent');
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(approvalPath, 'utf8'));
  } catch {
    return missing('unparseable');
  }
  if (!isJsonObject(parsed) || !validateAgainstSchemaBoundary(parsed, loadLegacyApprovalSchema())) return missing('schema_invalid');
  return { ok: true, value: parsed as unknown as LegacyPurchaseApproval };
}

export async function writeLegacyPurchaseApproval(approvalPath: string, record: LegacyPurchaseApproval): Promise<void> {
  writeAtomic(approvalPath, stableJson(record));
}

// The gate-side record: one row per pending new-mode site with the account the
// run will bill and the price the registrar quoted at gate time.
export function buildLegacyApprovalMatrix(
  config: SatelliteNetworkConfig,
  ledger: NetworkLedger,
  siteIds: string[],
  accounts: Map<string, CfHostingPoolEntry>,
  availability: (siteId: string) => AvailabilityResult
): LegacyPurchaseApproval {
  const sites = siteIds.map((siteId): LegacyPurchaseApprovalSite => {
    const site = ledger.sites.find((entry) => entry.site_id === siteId);
    if (site === undefined || site.domain === null) {
      throw new DomainPurchaseHalt('PURCHASE_APPROVAL_STALE', 'Legacy approval matrix names a site with no planned domain in the ledger.', { site_id: siteId });
    }
    const account = accounts.get(siteId);
    if (account === undefined) {
      throw new DomainPurchaseHalt('PURCHASE_ACCOUNT_UNASSIGNED', 'No Cloudflare hosting pool entry is assigned to the site.', { site_id: siteId });
    }
    const pricing = availability(siteId).pricing;
    if (pricing === null) {
      throw new DomainPurchaseHalt('PLANNED_DOMAIN_UNAVAILABLE', 'Registrar returned no pricing for the planned domain.', { site_id: siteId, domain: site.domain.name });
    }
    return { site_id: siteId, domain: site.domain.name, account_id: account.account_id, price: pricing.registration_cost, currency: pricing.currency };
  });
  return { _schema_version: '1.0.0', network_id: config.network_id, recorded_at: new Date().toISOString(), sites };
}

// Legacy 0.3.0 per-site registration. Ordering matters: the record, the plan,
// the assigned account and the pricing are all checked before the billable
// POST, and the domain/account comparison happens before the first fetch.
export async function runLegacyRegistration(options: LegacyRegistrationOptions): Promise<PurchaseSiteOutcome> {
  const { config, ledger, siteId } = options;
  const approvalPath = options.approvalPath ?? legacyPurchaseApprovalPath(options.ledgerPath);
  const fetcher = options.fetcher ?? cloudflareTransport().fetch;
  const recorded = await readLegacyPurchaseApproval(approvalPath);
  if (!recorded.ok) throw recorded.error;
  const record = recorded.value;

  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (site === undefined || site.domain === null || site.domain.mode !== 'new') {
    throw new DomainPurchaseHalt('PURCHASE_APPROVAL_STALE', 'Ledger site has no pending new-mode domain for a legacy registration.', {
      site_id: siteId,
      planned_mode: site?.domain?.mode ?? ''
    });
  }
  const domain = site.domain.name;
  const account = assignedHostingAccounts(config, ledger, record.sites.map((entry) => entry.site_id)).get(siteId) as CfHostingPoolEntry;
  const row = record.sites.find((entry) => entry.site_id === siteId);
  if (row === undefined || row.domain !== domain || row.account_id !== account.account_id) {
    throw new DomainPurchaseHalt('PURCHASE_APPROVAL_STALE', 'Recorded legacy approval no longer matches the ledger plan or the config assignment.', {
      site_id: siteId,
      recorded_domain: row?.domain ?? '',
      planned_domain: domain,
      recorded_account_id: row?.account_id ?? '',
      assigned_account_id: account.account_id
    });
  }

  const token = options.resolveToken(account);
  const checked = await checkAvailabilityRequest(fetcher, token, account, domain);
  if (!checked.ok) throw checked.error;
  const available = assertAvailabilityStillRegistrable(domain, checked.value);
  if (!available.ok) throw available.error;
  const pricing = available.value.pricing;
  if (pricing === null) {
    throw new DomainPurchaseHalt('PURCHASE_APPROVAL_STALE', 'Fresh registrar availability returned no pricing for the recorded domain.', { site_id: siteId, domain });
  }
  if (pricing.registration_cost !== row.price || pricing.currency !== row.currency) {
    throw new DomainPurchaseHalt('PURCHASE_APPROVAL_STALE', 'Fresh registrar pricing no longer matches the recorded legacy approval.', {
      site_id: siteId,
      domain,
      recorded_price: row.price,
      fresh_price: pricing.registration_cost,
      recorded_currency: row.currency,
      fresh_currency: pricing.currency
    });
  }

  if (record.max_network_spend === undefined || record.max_account_spend === undefined) {
    throw new DomainPurchaseHalt('PURCHASE_CAPS_MISSING', 'Legacy approval record carries no spend caps for a new-mode purchase.', { site_id: siteId, domain });
  }
  const pending = new Set(options.pendingNewSiteIds ?? [siteId]);
  const selections: PurchaseSelection[] = record.sites
    .filter((entry) => pending.has(entry.site_id))
    .map((entry) => ({ site_id: entry.site_id, account_id: entry.account_id, domain: entry.domain, registration_cost: entry.price, currency: entry.currency }));
  const capped = enforceSpendCaps(buildApprovalMatrix(selections), record.max_network_spend, record.max_account_spend);
  if (!capped.ok) throw capped.error;

  const registered = await registerDomainRequest(fetcher, token, account, domain);
  if (!registered.ok) throw registered.error;
  return { site_id: siteId, status: 'registered', domain, registration_cost: pricing.registration_cost, currency: pricing.currency, terminal_status: registered.value.terminal_status };
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
