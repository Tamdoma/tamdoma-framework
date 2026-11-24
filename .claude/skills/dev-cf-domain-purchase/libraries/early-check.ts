// early-check D1/D2: one shared pre-approval availability check, read-only
// and caps-free. The work set is the ledger's purchase surface minus ready
// sites and sites a live purchase_log.json already claims; per assigned
// hosting account the token is read first (a miss is a problem, never a
// call), then the new-mode names go to one domain-check POST per account in
// bodies of at most 20. Every rejection, unverifiable reply and missing
// token lands in one problem list; verified names carry the recorded price
// strings verbatim. The manual entry scripts/check-domains.ts and init's
// fresh path share this function; init injects its own fetcher and token
// reader through deps.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readSecret, type SecretRead } from '../../_shared/libraries/secret-env';
import { cloudflareTransport } from '../../_shared/libraries/cf-transport';
import type { CfHostingPoolEntry } from '../../dev-cf-pages-deploy/scripts/libraries/contracts';
import {
  DomainPurchaseHalt,
  assertPlannedDomainRegistrable,
  cfApiRequest,
  parseDomainCheckDomains,
  type FetchLike,
  type ParsedDomainCheckEntry,
} from './domain-purchase-core';
import {
  assignedHostingAccounts,
  siteDomainReady,
  sitesNeedingPurchase,
  type PurchaseConfigView,
  type PurchaseLedgerView,
} from './purchase-approval';

const DOMAIN_CHECK_BATCH = 20;

export interface EarlyCheckInput {
  ledger: PurchaseLedgerView;
  config: PurchaseConfigView;
  liveLogSiteIds: Set<string>;
  siteId?: string;
}

export interface EarlyCheckProblem {
  kind: 'missing_token' | 'domain_rejected' | 'could_not_verify';
  site_ids: string[];
  account_label?: string;
  env_var?: string;
  domain?: string;
  code?: string;   // DomainPurchaseHalt code, e.g. 'CF_BILLING_CURRENCY_MISMATCH'
  detail: string;  // human-readable reason; rejected names carry the registrable reason
}

// renewal-at-approval: the numeric pair from RegistrableQuote replaces the
// old price string so the gate's totals print and cap check read numbers.
export interface VerifiedName { site_ids: string[]; name: string; registration_cost: number; registration_cost_cents: number; renewal_cost: number; renewal_cost_cents: number; currency: string; }

export type EarlyCheckResult =
  | { ok: true; verified: VerifiedName[]; problems: [] }
  | { ok: false; verified: VerifiedName[]; problems: EarlyCheckProblem[] };

export interface EarlyCheckDeps {
  fetcher?: FetchLike;                                        // default cloudflareTransport().fetch
  readToken?: (envVar: string) => SecretRead;                 // default readSecret
  expectedCurrency?: string;                                  // default 'USD'
}

const contextString = (context: Record<string, string | number | boolean>): string =>
  Object.entries(context).map(([key, value]) => key + '=' + String(value)).join(' ');

export async function checkEarlyDomains(input: EarlyCheckInput, deps: EarlyCheckDeps = {}): Promise<EarlyCheckResult> {
  const fetcher: FetchLike = deps.fetcher ?? (cloudflareTransport().fetch as unknown as FetchLike);
  const readToken = deps.readToken ?? ((envVar: string) => readSecret(envVar));
  const expectedCurrency = deps.expectedCurrency ?? 'USD';

  const needing = sitesNeedingPurchase(input.ledger, input.config);
  if (input.siteId !== undefined && !needing.some((site) => site.site_id === input.siteId)) {
    throw new DomainPurchaseHalt('SATELLITE_SITE_NOT_FOUND', `No site '${input.siteId}' carries a planned domain on this ledger.`, { site_id: input.siteId, network_id: input.ledger.network_id });
  }
  const workSet = needing.filter((site) =>
    (input.siteId === undefined || site.site_id === input.siteId)
    && !siteDomainReady(site)
    && !input.liveLogSiteIds.has(site.site_id));

  const problems: EarlyCheckProblem[] = [];
  const verified: VerifiedName[] = [];
  if (workSet.length === 0) {
    return { ok: true, verified, problems: [] };
  }

  // Step 1, before any call: one token read per distinct assigned pool
  // entry that serves a new-mode name. A missing token is a problem for
  // every site that account serves; all accounts stop before any call when
  // a token is missing. Accounts serving only existing-mode sites never
  // read a token: adoption makes no Registrar call, so a mixed network is
  // not failed on an account whose names need no check.
  const assignments = assignedHostingAccounts(input.config, input.ledger, workSet.map((site) => site.site_id));
  const byAccount = new Map<CfHostingPoolEntry, typeof workSet>();
  for (const site of workSet) {
    if (site.domain.mode !== 'new') continue;
    const entry = assignments.get(site.site_id) as CfHostingPoolEntry;
    const bucket = byAccount.get(entry);
    if (bucket === undefined) byAccount.set(entry, [site]);
    else bucket.push(site);
  }
  const callable = new Map<CfHostingPoolEntry, { sites: typeof workSet; token: string }>();
  for (const [entry, sites] of byAccount) {
    const token = readToken(entry.api_token_env);
    if (!token.ok) {
      problems.push({
        kind: 'missing_token',
        site_ids: sites.map((site) => site.site_id),
        account_label: entry.cf_hosting_label,
        env_var: entry.api_token_env,
        detail: `env var ${entry.api_token_env} is unset or empty for account ${entry.cf_hosting_label} (set it in ${token.remediation})`,
      });
      continue;
    }
    callable.set(entry, { sites, token: token.value });
  }
  if (problems.length > 0) return { ok: false, verified, problems };

  // Step 2: one POST /registrar/domain-check per account per batch of 20
  // new-mode names. A CfApiError, a thrown request, an unreadable reply, or
  // a requested name absent from the parsed list is could_not_verify for
  // every name it covers; a registrable rejection is domain_rejected with
  // the halt's code and reason.
  for (const [entry, account] of callable) {
    const named = account.sites.filter((site) => site.domain.mode === 'new');
    for (let at = 0; at < named.length; at += DOMAIN_CHECK_BATCH) {
      const batch = named.slice(at, at + DOMAIN_CHECK_BATCH);
      let entries: ParsedDomainCheckEntry[] | null = null;
      let failure: string | null = null;
      try {
        const reply = await cfApiRequest<unknown>(
          fetcher,
          account.token,
          entry.account_id,
          `/accounts/${entry.account_id}/registrar/domain-check`,
          'domain-check',
          { method: 'POST', body: JSON.stringify({ domains: batch.map((site) => site.domain.name) }) },
        );
        if (reply.ok) {
          entries = parseDomainCheckDomains(reply.value);
        } else {
          failure = `registrar domain-check failed (${'status' in reply.error ? 'HTTP ' + String(reply.error.status) : reply.error.kind}${'message' in reply.error ? ': ' + reply.error.message : ''})`;
        }
      } catch (error) {
        failure = error instanceof Error ? error.message : String(error);
      }
      if (entries === null) {
        for (const site of batch) {
          problems.push({ kind: 'could_not_verify', site_ids: [site.site_id], domain: site.domain.name, detail: `could not verify: ${failure ?? 'no reply'}` });
        }
        continue;
      }
      for (const site of batch) {
        const parsed = entries.find((candidate) => candidate.name === site.domain.name);
        if (parsed === undefined) {
          problems.push({ kind: 'could_not_verify', site_ids: [site.site_id], domain: site.domain.name, detail: 'could not verify: name absent from the domain-check reply' });
          continue;
        }
        const registrable = assertPlannedDomainRegistrable(site.site_id, parsed, expectedCurrency);
        if (!registrable.ok) {
          problems.push({
            kind: 'domain_rejected',
            site_ids: [site.site_id],
            domain: site.domain.name,
            code: registrable.error.code,
            detail: `${registrable.error.code}: ${contextString(registrable.error.context)}`,
          });
          continue;
        }
        verified.push({ site_ids: [site.site_id], name: parsed.name, registration_cost: registrable.value.registration_cost, registration_cost_cents: registrable.value.registration_cost_cents, renewal_cost: registrable.value.renewal_cost, renewal_cost_cents: registrable.value.renewal_cost_cents, currency: registrable.value.currency });
      }
    }
  }

  return problems.length === 0
    ? { ok: true, verified, problems: [] }
    : { ok: false, verified, problems };
}

// The one live-log-set definition: pending unready sites whose
// <networkRoot>/<site_id>/08-domain/purchase_log.json exists. The purchase
// command owns such a site; check-domains.ts and the approve gate exclude
// it from the quote read through this set (renewal-shown correction 9).
export function liveLogSiteIds(networkRoot: string, ledger: PurchaseLedgerView, config: PurchaseConfigView): Set<string> {
  return new Set(
    sitesNeedingPurchase(ledger, config)
      .filter((site) => !siteDomainReady(site))
      .map((site) => site.site_id)
      .filter((siteId) => existsSync(join(networkRoot, siteId, '08-domain', 'purchase_log.json'))),
  );
}

// One line per problem: the name or sites, the detail, then the context's
// next step. 'init' offers the rename step (nothing is bound to the name at
// init); 'manual' names the Off route instead, since an existing ledger has
// no supported rename. A domain_unavailable reason adds the owned-name hint
// in both contexts.
export function earlyCheckProblemLines(problems: EarlyCheckProblem[], context: 'init' | 'manual'): string[] {
  const step = context === 'init'
    ? 'edit config preferred_name, rerun init'
    : 'no supported rename exists for an existing ledger; the Off route (admin-satellite-network-decommission) retires the network';
  return problems.map((problem) => {
    if (problem.kind === 'missing_token') {
      return `missing_token ${problem.env_var ?? ''} (${problem.account_label ?? ''}) sites ${problem.site_ids.join(', ')}: ${problem.detail}; add the token, rerun`;
    }
    const name = problem.domain ?? problem.site_ids.join(', ');
    const ownedHint = problem.detail.includes('domain_unavailable') ? ' switch the site to existing mode if it is yours;' : '';
    return `${name} (${problem.site_ids.join(', ')}) ${problem.kind}: ${problem.detail};${ownedHint} ${step}`;
  });
}
