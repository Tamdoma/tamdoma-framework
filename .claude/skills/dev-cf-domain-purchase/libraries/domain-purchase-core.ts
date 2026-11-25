import { createHash, randomBytes } from 'node:crypto';
import { cloudflareTransport } from '../../_shared/libraries/cf-transport';
import type { CloudflareTransport, DohResolverOutcome } from '../../_shared/libraries/cf-transport';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { dirname, join } from 'node:path';
import type { PurchaseSelection, Result } from '../src/generated/domain-purchase-types';
import type { NetworkLedger, SatelliteNetworkConfig, SiteDomainConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export type CfApiError =
  | { kind: '429-retry'; account_id: string; endpoint: string; purpose: string; status: 429; response_body: string }
  | { kind: 'quota-exhausted'; account_id: string; endpoint: string; purpose: string; status: number; response_body: string }
  | { kind: 'billing-failure'; account_id: string; endpoint: string; purpose: string; status: number; response_body: string }
  | { kind: 'currency-mismatch'; account_id: string; endpoint: string; purpose: string; status: number; response_body: string }
  | { kind: '5xx-retry'; account_id: string; endpoint: string; purpose: string; status: number; response_body: string }
  | { kind: '4xx-other-immediate-halt'; account_id: string; endpoint: string; purpose: string; status: number; response_body: string }
  | { kind: 'network-error'; account_id: string; endpoint: string; purpose: string; message: string };

// purchase-command Q2/D17: one row per work-set site. 'done' includes a
// site whose purchase obligation discharged without a POST (ready, adopted,
// terminal-log ledger write); 'failed' keeps the site's own halt code,
// message and context; 'not_run' marks sites a run-scoped halt left behind.
export interface SiteOutcome {
  site_id: string;
  result: 'done' | 'failed' | 'not_run';
  code?: string;
  message?: string;
  context?: Record<string, string | number | boolean>;
}

export class DomainPurchaseHalt extends Error {
  readonly code: string;
  readonly context: Record<string, string | number | boolean>;
  site_outcomes: SiteOutcome[] = [];

  constructor(code: string, message: string, context: Record<string, string | number | boolean>) {
    super(`${code}: ${message}`);
    this.name = 'DomainPurchaseHalt';
    this.code = code;
    this.context = context;
  }
}

export interface ApprovalMatrix {
  total_cost: number;
  per_account_cost: Record<string, number>;
  currency: string;
}

export interface HomepageLinks {
  outbound: string[];
  internal: string[];
}

export interface LabelInference {
  label_source: 'ledger' | 'registrar_list' | 'homepage_outbound_links' | 'unlabeled';
  confidence: number | null;
  ambiguous: boolean;
  matched_domain: string | null;
}

export interface PublicHomepageResult {
  html: string;
  redirect_chain: string[];
  final_url: string;
  http_status: number;
}

export interface ZoneRecord {
  id: string;
  name: string;
  status: string;
  name_servers: string[];
  created_on: string | null;
  modified_on: string | null;
}

export interface FetchLikeResponse {
  readonly status: number;
  readonly ok: boolean;
  text(): Promise<string>;
  json(): Promise<unknown>;
  headers: { get(name: string): string | null };
}

export type FetchLike = (url: string, init: RequestInit) => Promise<FetchLikeResponse>;

export const HALT_CODES = [
  'CF_ACCOUNT_FINGERPRINT_MISMATCH',
  'CF_REGISTRAR_NOT_ENROLLED',
  'CF_REGISTRAR_TOS_NOT_ACCEPTED',
  'CF_HOSTING_ACCOUNT_NO_PAYMENT_METHOD',
  'CF_BILLING_CURRENCY_MISMATCH',
  'WHOIS_PRIVACY_NOT_ENABLED',
  'CF_HOSTING_ACCOUNT_ZONE_LIMIT_APPROACHING',
  'CF_HOSTING_ACCOUNT_QUOTA_EXHAUSTED',
  'CF_HOSTING_ACCOUNT_BILLING_FAILURE',
  'NETWORK_TOTAL_SPEND_CAP_EXCEEDED',
  'EMPIRICAL_VERIFICATION_ACCOUNT_MISMATCH',
  'CF_REGISTRAR_OUTAGE',
  'CF_REGISTRATION_REJECTED',
  'CF_REGISTRATION_NETWORK_FAILURE',
  'CF_REGISTRATION_PENDING',
  'CF_REGISTRATION_ACTION_REQUIRED',
  'CF_REPLY_UNREADABLE',
  'PROJECT_MONEY_SITE_REQUIRED',
  'POST_PURCHASE_VALIDATION_FAILED',
  'CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT',
  'CF_ZONE_NOT_ACTIVE',
  'CF_ZONE_DELEGATION_MISMATCH',
  'CF_ZONE_DELEGATION_UNVERIFIED',
  'SATELLITE_SITE_NOT_FOUND',
  'LEDGER_DOMAIN_NAME_INVALID',
  'PLANNED_DOMAIN_UNAVAILABLE',
  'PURCHASE_APPROVAL_MISSING',
  'PURCHASE_APPROVAL_STALE',
  'PURCHASE_CAPS_MISSING',
  'PURCHASE_ACCOUNT_UNASSIGNED',
  'MISSING_ENV',
  'PURCHASE_LOG_OCCUPIED',
  'PURCHASE_LOCK_HELD',
  'PURCHASE_LOG_MISSING',
  'PURCHASE_LOG_INVALID',
  'PURCHASE_COST_UNKNOWN',
  'PURCHASE_LEGACY_CONTRACT',
  'SATELLITE_ILLEGAL_SITE_TRANSITION',
  'INVALID_HANDOFF',
  'NETWORK_INCOMPLETE',
  'EARLY_CHECK_FAILED'
] as const;

export type HaltCode = typeof HALT_CODES[number];

export interface CfApiRequestOptions {
  maxRetries: number;
  initialBackoffSeconds: number;
  sleep: (milliseconds: number) => Promise<void>;
}

export interface PropagationRecord {
  all_resolved: boolean;
  min_ttl_seconds: number | null;
  max_ttl_seconds: number | null;
  attempts: Array<Record<string, unknown>>;
}

export interface TerminalPurchaseLog {
  _schema_version: '1.0.0';
  _purchase_run_id: string;
  network_id: string;
  site_id: string;
  domain: string;
  cf_assigned_hosting_account_id: string;
  cf_assigned_hosting_account_label?: string;
  slug_generation_seed?: string;
  slug_type: 'exact' | 'partial' | 'branded' | 'operator-supplied';
  status: 'registered' | 'zone_ready' | 'domain_ready' | 'failed';
  candidates_filtered_pre_approval?: Array<{ candidate: string; reason: 'format_invalid' | 'premium_manual_only' | 'unavailable' | 'price_cap_exceeded' }>;
  approval?: { approved_at: string; approved_by: string; registration_cost: number; renewal_cost?: number; currency: string };
  registration_response?: { terminal_status: 'succeeded' | 'failed' | 'action_required' | 'blocked' | 'timeout'; attempts: Array<Record<string, unknown>>; workflow_id?: string | null; expires_at?: string | null; auto_renew_requested?: boolean; auto_renew_returned?: boolean | null };
  zone?: { branch: 'auto' | 'explicit' | 'adopted'; id: string; name_servers: string[] };
  propagation_check?: PropagationRecord;
  preflight_notes?: Array<Record<string, unknown>>;
  phase_log: Array<{ phase: string; status: 'started' | 'completed' | 'failed'; timestamp: string; halt_reason?: string }>;
}

export interface JsonObjectSchema {
  additionalProperties?: boolean;
  required?: string[];
  properties?: Record<string, JsonPropertySchema>;
}

export interface JsonPropertySchema {
  const?: string;
  enum?: Array<string | number | boolean | null>;
  type?: string | string[];
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  format?: string;
  additionalProperties?: boolean;
  required?: string[];
  properties?: Record<string, JsonPropertySchema>;
  items?: JsonPropertySchema;
}

export function stableJson(value: unknown): string {
  return `${JSON.stringify(sortJson(value), null, 2)}\n`;
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJson);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)).map(([key, entry]) => [key, sortJson(entry)]));
  }
  return value;
}

export function sha256Short(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 16);
}

export function writeAtomic(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  const tempPath = `${path}.tmp.${process.pid}.${randomBytes(4).toString('hex')}`;
  writeFileSync(tempPath, content);
  renameSync(tempPath, path);
}

export function persistIdempotencyKey(logPath: string, key: string, scope: string): void {
  const current = existsSync(logPath) ? JSON.parse(readFileSync(logPath, 'utf8')) as Record<string, unknown> : {};
  const idempotency = { ...(current.idempotency as Record<string, string> | undefined), [scope]: key };
  writeAtomic(logPath, stableJson({ ...current, idempotency }));
}

export function classifyCloudflareError(account_id: string, endpoint: string, purpose: string, status: number, response_body: string): CfApiError {
  const lower = response_body.toLowerCase();
  if (status === 429) return { kind: '429-retry', account_id, endpoint, purpose, status, response_body };
  if (lower.includes('quota')) return { kind: 'quota-exhausted', account_id, endpoint, purpose, status, response_body };
  if (lower.includes('billing') || lower.includes('payment')) return { kind: 'billing-failure', account_id, endpoint, purpose, status, response_body };
  if (lower.includes('currency')) return { kind: 'currency-mismatch', account_id, endpoint, purpose, status, response_body };
  if (status >= 500) return { kind: '5xx-retry', account_id, endpoint, purpose, status, response_body };
  return { kind: '4xx-other-immediate-halt', account_id, endpoint, purpose, status, response_body };
}

export function cloudflareErrorToHaltCode(error: CfApiError): HaltCode {
  if (error.kind === 'quota-exhausted') return 'CF_HOSTING_ACCOUNT_QUOTA_EXHAUSTED';
  if (error.kind === 'billing-failure') return 'CF_HOSTING_ACCOUNT_BILLING_FAILURE';
  if (error.kind === 'currency-mismatch') return 'CF_BILLING_CURRENCY_MISMATCH';
  if (error.kind === '5xx-retry') return 'CF_REGISTRAR_OUTAGE';
  if (error.kind === 'network-error') return 'CF_REGISTRATION_NETWORK_FAILURE';
  return 'CF_REGISTRATION_REJECTED';
}

export async function cfApiRequest<T>(fetcher: FetchLike, token: string, account_id: string, endpoint: string, purpose: string, init: RequestInit): Promise<Result<T, CfApiError>> {
  const url = `https://api.cloudflare.com/client/v4${endpoint}`;
  try {
    const response = await fetcher(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'tamdoma-dev-cf-domain-purchase/1.0.0',
        ...(init.headers as Record<string, string> | undefined)
      }
    });
    if (!response.ok) {
      const body = await response.text();
      return { ok: false, error: classifyCloudflareError(account_id, endpoint, purpose, response.status, body) };
    }
    return { ok: true, value: await response.json() as T };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: { kind: 'network-error', account_id, endpoint, purpose, message } };
  }
}

export async function cfApiRequestWithRetry<T>(fetcher: FetchLike, token: string, account_id: string, endpoint: string, purpose: string, init: RequestInit, options: CfApiRequestOptions): Promise<Result<T, CfApiError>> {
  let attempt = 0;
  let lastError: CfApiError | null = null;
  while (attempt <= options.maxRetries) {
    const result = await cfApiRequest<T>(fetcher, token, account_id, endpoint, purpose, init);
    if (result.ok) return result;
    lastError = result.error;
    if (result.error.kind === '4xx-other-immediate-halt' || result.error.kind === 'quota-exhausted' || result.error.kind === 'billing-failure' || result.error.kind === 'currency-mismatch') return result;
    if (attempt === options.maxRetries) return result;
    await options.sleep(options.initialBackoffSeconds * 1000 * (2 ** attempt));
    attempt += 1;
  }
  return { ok: false, error: lastError as CfApiError };
}

export async function fetchPublicHomepage(fetcher: FetchLike, startUrl: string, timeoutSeconds: number, maxRedirects: number): Promise<Result<PublicHomepageResult, DomainPurchaseHalt>> {
  const visited: string[] = [];
  let current = startUrl;
  let redirects = 0;
  while (redirects <= maxRedirects) {
    const response = await fetcher(current, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(timeoutSeconds * 1000) });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) return { ok: false, error: new DomainPurchaseHalt('PROJECT_MONEY_SITE_REQUIRED', 'Redirect response missing location.', { url: current, status: response.status }) };
      visited.push(current);
      current = new URL(location, current).toString();
      redirects += 1;
    } else {
      return { ok: true, value: { html: await response.text(), redirect_chain: visited, final_url: current, http_status: response.status } };
    }
  }
  return { ok: false, error: new DomainPurchaseHalt('PROJECT_MONEY_SITE_REQUIRED', 'Homepage redirect limit exceeded.', { url: startUrl, maxRedirects }) };
}

export async function fetchPublicHomepageWithCertRetry(fetcher: FetchLike, startUrl: string, timeoutSeconds: number, maxRedirects: number): Promise<Result<PublicHomepageResult, DomainPurchaseHalt>> {
  try {
    return await fetchPublicHomepage(fetcher, startUrl, timeoutSeconds, maxRedirects);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (startUrl.startsWith('https://') && /cert|certificate/i.test(message)) {
      return fetchPublicHomepage(fetcher, startUrl.replace(/^https:\/\//, 'http://'), timeoutSeconds, maxRedirects);
    }
    throw error;
  }
}

export function buildApprovalMatrix(selections: PurchaseSelection[]): ApprovalMatrix {
  const currency = selections[0]?.currency || 'USD';
  const per_account_cost = selections.reduce<Record<string, number>>((acc, selection) => ({
    ...acc,
    [selection.account_id]: (acc[selection.account_id] || 0) + selection.registration_cost
  }), {});
  return {
    currency,
    per_account_cost,
    total_cost: selections.reduce((sum, selection) => sum + selection.registration_cost, 0)
  };
}

export function enforceSpendCaps(matrix: ApprovalMatrix, maxNetworkSpend: number, maxAccountSpend: number): Result<ApprovalMatrix, DomainPurchaseHalt> {
  if (matrix.total_cost > maxNetworkSpend) {
    return { ok: false, error: new DomainPurchaseHalt('NETWORK_TOTAL_SPEND_CAP_EXCEEDED', 'Network total spend cap exceeded.', { total_cost: matrix.total_cost, maxNetworkSpend }) };
  }
  const overAccount = Object.entries(matrix.per_account_cost).find(([, cost]) => cost > maxAccountSpend);
  if (overAccount) {
    return { ok: false, error: new DomainPurchaseHalt('NETWORK_TOTAL_SPEND_CAP_EXCEEDED', 'Per-account spend cap exceeded.', { account_id: overAccount[0], account_cost: overAccount[1], maxAccountSpend }) };
  }
  return { ok: true, value: matrix };
}

export function canonicalHostname(value: string): string | null {
  try {
    const withProtocol = value.includes('://') ? value : `https://${value}`;
    const url = new URL(withProtocol);
    const port = url.port === '80' || url.port === '443' ? '' : url.port;
    return `${url.hostname.toLowerCase().replace(/^www\./, '')}${port ? `:${port}` : ''}`;
  } catch {
    return null;
  }
}

export function extractHomepageLinks(html: string, finalUrl: string): HomepageLinks {
  const base = new URL(finalUrl);
  const htmlWithoutComments = html.replace(/<!--[\s\S]*?-->/g, '');
  const matches = htmlWithoutComments.matchAll(/<a\b[^>]*\shref=(["'])([^"']+)\1[^>]*>/gi);
  return Array.from(matches).reduce<HomepageLinks>((acc, match) => {
    const previous = match.index && match.index > 0 ? htmlWithoutComments[match.index - 1] : '';
    if (previous === '"' || previous === "'") return acc;
    let url: URL;
    try {
      url = new URL(match[2], base);
    } catch {
      return acc;
    }
    const host = canonicalHostname(url.toString());
    if (!host) return acc;
    return host === canonicalHostname(base.toString())
      ? { ...acc, internal: [...acc.internal, host] }
      : { ...acc, outbound: [...acc.outbound, host] };
  }, { outbound: [], internal: [] });
}

export function filterNoiseDomains(domains: string[], noiseDomains: string[], includeNoiseDomains: boolean): string[] {
  return includeNoiseDomains ? domains : domains.filter((domain) => !noiseDomains.includes(domain));
}

export function effectiveSiteDomain(config: SatelliteNetworkConfig, siteId: string): SiteDomainConfig {
  const site = config.sites.find((entry) => entry.site_id === siteId);
  if (!site) {
    throw new DomainPurchaseHalt('SATELLITE_SITE_NOT_FOUND', 'Site is not declared in the satellite network config.', { site_id: siteId });
  }
  const override = config.per_site_overrides.find((entry) => entry.site_id === siteId);
  return override?.overrides.domain ?? site.domain;
}

// Structural config view the address lookups accept: SatelliteNetworkConfig
// and the audit's AuditConfig (sites without a domain, no per_site_overrides)
// both satisfy it. Fields the lookup never reads stay out of the type.
export interface SiteDomainLookupConfig {
  sites?: Array<{
    site_id: string;
    domain?: SiteDomainConfig | null;
  }>;
  per_site_overrides?: Array<{
    site_id: string;
    overrides?: {
      domain?: SiteDomainConfig;
      [key: string]: unknown;
    };
  }>;
}

// site-address-lookup D1: one lookup for the site's current address. A recorded
// ledger name wins once it parses as a hostname, preserving the host; a
// populated but invalid name halts and never falls back to the config name;
// no record falls back to the effective config name with its override rule.
// Fixture configs may omit per_site_overrides or a site's domain entirely;
// those resolve '' so siteUrlFor's SITE_URL_MISSING fallback decides.
export function siteAddress(config: SiteDomainLookupConfig, ledger: NetworkLedger, siteId: string): string {
  const name = ledger.sites.find((site) => site.site_id === siteId)?.domain?.name;
  if (name === undefined) {
    const site = (config.sites ?? []).find((entry) => entry.site_id === siteId);
    if (site === undefined) {
      throw new DomainPurchaseHalt('SATELLITE_SITE_NOT_FOUND', 'Site is not declared in the satellite network config.', { site_id: siteId });
    }
    const override = (config.per_site_overrides ?? []).find((entry) => entry.site_id === siteId);
    const preferred = override?.overrides?.domain ?? site.domain;
    return preferred?.preferred_name ?? '';
  }
  const host: string = name.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  if (canonicalHostname(name) === null || host === '' || /[\/\\@?#\s]/.test(host)) {
    throw new DomainPurchaseHalt('LEDGER_DOMAIN_NAME_INVALID', `${siteId}: recorded ledger domain name "${name}" is not a valid domain name`, { site_id: siteId, name });
  }
  return host;
}

// one-build-freshness-rule: the writer's site-URL derivation, moved from
// render-sites.ts so the audit can call it without a render import. Resolves
// siteAddress, else the caller's fallback (the recorded build URL when the
// site was built under a since-deleted domain), else SITE_URL_MISSING.
export function siteUrlFor(
  ledger: NetworkLedger,
  config: SiteDomainLookupConfig,
  siteId: string,
  recordSiteUrl?: () => string | undefined,
): string {
  const name = siteAddress(config, ledger, siteId);
  if (name.length > 0) return `https://${name}`;
  const fallback = recordSiteUrl?.();
  if (fallback !== undefined && fallback.length > 0) return fallback;
  throw new DomainPurchaseHalt('SITE_URL_MISSING', `no ledger or config domain for ${siteId}`, { site_id: siteId });
}

export function inferAccountLabel(ledgerDomains: string[], registrarDomains: string[], homepageOutbound: string[], projectMoneySite: string, ambiguityRatio: number): LabelInference {
  const canonicalProject = canonicalHostname(projectMoneySite);
  if (canonicalProject && ledgerDomains.map(canonicalHostname).includes(canonicalProject)) {
    return { label_source: 'ledger', confidence: null, ambiguous: false, matched_domain: canonicalProject };
  }
  if (canonicalProject && registrarDomains.map(canonicalHostname).includes(canonicalProject)) {
    return { label_source: 'registrar_list', confidence: null, ambiguous: false, matched_domain: canonicalProject };
  }
  const matches = homepageOutbound.map(canonicalHostname).filter((domain): domain is string => Boolean(domain) && domain === canonicalProject);
  if (matches.length === 0) return { label_source: 'unlabeled', confidence: 0, ambiguous: false, matched_domain: null };
  const confidence = matches.length / Math.max(homepageOutbound.length, 1);
  return { label_source: 'homepage_outbound_links', confidence, ambiguous: confidence <= ambiguityRatio, matched_domain: matches[0] };
}

export function parseZonesList(payload: unknown): ZoneRecord[] {
  const result = (payload as { result: Array<Record<string, unknown>> }).result;
  return result.map((zone) => ({
    id: String(zone.id),
    name: String(zone.name),
    status: String(zone.status),
    name_servers: (zone.name_servers as string[] | undefined) || [],
    created_on: zone.created_on ? String(zone.created_on) : null,
    modified_on: zone.modified_on ? String(zone.modified_on) : null
  }));
}

export function resolveZoneBranch(autoZoneStatus: 'blocked_pending_smoke_test' | 'enabled' | 'disabled', registrationZone: ZoneRecord | null, explicitZone: ZoneRecord): { branch: 'auto' | 'explicit'; zone: ZoneRecord } {
  return autoZoneStatus === 'enabled' && registrationZone
    ? { branch: 'auto', zone: registrationZone }
    : { branch: 'explicit', zone: explicitZone };
}

function normalizeNameserver(value: string): string {
  return value.toLowerCase().replace(/\.+$/, '');
}

// delegation-reads-public-dns Q1: the purchase lane's two public resolvers,
// stated once here and passed by the caller. No OS fallback.
export const DELEGATION_RESOLVERS = ['https://cloudflare-dns.com/dns-query', 'https://dns.google/resolve'] as const;

const DELEGATION_TYPE_NS = 2;
const DELEGATION_CAP_MS = 5000;

const renderDohOutcome = (outcome: DohResolverOutcome['outcome']): string => {
  if (outcome.kind === 'addresses') return outcome.addresses.join(',');
  if (outcome.kind === 'failure') return `failure ${outcome.error}`;
  return outcome.kind;
};

const renderResolverOutcomes = (attempts: DohResolverOutcome[]): string =>
  attempts.map((attempt) => `${attempt.resolver}: ${renderDohOutcome(attempt.outcome)}`).join('; ');

// delegation-reads-public-dns Q2: one queryDns call per resolver, both
// awaited (each capped at 5000 ms). Pass when any resolver returns exactly
// the zone's set; mismatch when at least one resolver returned a set and
// none equals it; otherwise unverified. Every resolver's attempt is
// recorded on pass in propagation_check.attempts; on a halt the log stays
// unchanged and each outcome lives in the halt's message and context.
export async function adoptExistingZone(fetcher: FetchLike, token: string, account_id: string, domain: string, queryDns: CloudflareTransport['queryDns'] = cloudflareTransport().queryDns): Promise<Result<{ zone: ZoneRecord; propagation: PropagationRecord }, DomainPurchaseHalt>> {
  const endpoint = '/zones?account.id=' + account_id + '&name=' + encodeURIComponent(domain);
  const response = await cfApiRequestWithRetry<{ result: Array<Record<string, unknown>> }>(fetcher, token, account_id, endpoint, 'adopt-zone-resolve', { method: 'GET' }, { maxRetries: 2, initialBackoffSeconds: 2, sleep: (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)) });
  if (!response.ok) {
    return { ok: false, error: new DomainPurchaseHalt(cloudflareErrorToHaltCode(response.error), 'Cloudflare zone lookup failed during adoption.', { account_id, domain, endpoint, purpose: 'adopt-zone-resolve', kind: response.error.kind }) };
  }
  const zones = parseZonesList(response.value);
  const zone = zones.find((entry) => entry.name === domain);
  if (!zone) {
    return { ok: false, error: new DomainPurchaseHalt('CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT', 'Zone is absent from the assigned Cloudflare account.', { account_id, domain }) };
  }
  if (zone.status !== 'active') {
    return { ok: false, error: new DomainPurchaseHalt('CF_ZONE_NOT_ACTIVE', 'Zone exists in the assigned account but is not active.', { account_id, domain, zone_id: zone.id, zone_status: zone.status }) };
  }
  const expected = new Set(zone.name_servers.map(normalizeNameserver));
  const results = await Promise.all(DELEGATION_RESOLVERS.map((resolver) =>
    queryDns({ hostname: domain, resolvers: [resolver], types: [DELEGATION_TYPE_NS], perRequestCapMs: DELEGATION_CAP_MS, fetcher: cloudflareTransport().fetch })
  ));
  const attempts = results.flatMap((result) => result.outcomes);
  const summary = renderResolverOutcomes(attempts);
  const answered = attempts.filter((attempt) => attempt.outcome.kind === 'addresses');
  const matches = answered.some((attempt) => {
    const actual = new Set((attempt.outcome.kind === 'addresses' ? attempt.outcome.addresses : []).map(normalizeNameserver));
    return expected.size === actual.size && [...expected].every((entry) => actual.has(entry));
  });
  if (matches) {
    return {
      ok: true,
      value: {
        zone,
        propagation: {
          all_resolved: true,
          min_ttl_seconds: null,
          max_ttl_seconds: null,
          attempts: attempts.map((attempt) => ({
            resolver: attempt.resolver,
            outcome: attempt.outcome.kind,
            ...(attempt.outcome.kind === 'addresses' ? { nameservers: attempt.outcome.addresses } : {}),
            timestamp: new Date().toISOString()
          }))
        }
      }
    };
  }
  if (answered.length === 0) {
    return { ok: false, error: new DomainPurchaseHalt('CF_ZONE_DELEGATION_UNVERIFIED', `No public resolver returned a nameserver set for ${domain} (${summary}); rerun later.`, { account_id, domain, resolver_outcomes: summary }) };
  }
  return { ok: false, error: new DomainPurchaseHalt('CF_ZONE_DELEGATION_MISMATCH', `Resolver nameserver answers for ${domain} differ from the zone delegation (${summary}); a recent nameserver change needs a later rerun.`, { account_id, domain, resolver_outcomes: summary }) };
}

export function buildAdoptionPurchaseLog(input: { purchase_run_id: string; network_id: string; site_id: string; domain: string; account_id: string; account_label?: string; zone: ZoneRecord; propagation: PropagationRecord; phase_log: TerminalPurchaseLog['phase_log'] }): TerminalPurchaseLog {
  return {
    _schema_version: '1.0.0',
    _purchase_run_id: input.purchase_run_id,
    network_id: input.network_id,
    site_id: input.site_id,
    domain: input.domain,
    cf_assigned_hosting_account_id: input.account_id,
    ...(input.account_label ? { cf_assigned_hosting_account_label: input.account_label } : {}),
    slug_type: 'operator-supplied',
    status: 'domain_ready',
    zone: { branch: 'adopted', id: input.zone.id, name_servers: input.zone.name_servers },
    propagation_check: input.propagation,
    phase_log: input.phase_log
  };
}

export function writePurchaseIndex(indexPath: string, network_id: string, sites: Array<Record<string, unknown>>): void {
  writeAtomic(indexPath, stableJson({ _schema_version: '1.0.0', network_id, updated_at: new Date().toISOString(), sites }));
}

export function loadPurchaseLogSchema(schemaPath = join('.claude', 'skills', 'dev-cf-domain-purchase', 'data', 'purchase-log.schema.json')): JsonObjectSchema {
  return JSON.parse(readFileSync(schemaPath, 'utf8')) as JsonObjectSchema;
}

export function validateAgainstSchemaBoundary(value: Record<string, unknown>, schema: JsonObjectSchema): boolean {
  return validateObject(value, schema);
}

function validateProperty(value: unknown, property: JsonPropertySchema): boolean {
  if (value === undefined) return true;
  if (property.const !== undefined && value !== property.const) return false;
  if (property.enum && !property.enum.some((entry) => entry === value)) return false;
  if (!validateType(value, property.type)) return false;
  if (property.minLength !== undefined && typeof value === 'string' && value.length < property.minLength) return false;
  if (property.maxLength !== undefined && typeof value === 'string' && value.length > property.maxLength) return false;
  if (property.minimum !== undefined && typeof value === 'number' && value < property.minimum) return false;
  if (property.maximum !== undefined && typeof value === 'number' && value > property.maximum) return false;
  if (property.format === 'date-time' && typeof value === 'string' && Number.isNaN(Date.parse(value))) return false;
  if (property.items && Array.isArray(value) && !value.every((entry) => validateProperty(entry, property.items as JsonPropertySchema))) return false;
  if (property.properties && isJsonRecord(value) && !validateObject(value, property)) return false;
  return true;
}

function validateObject(value: Record<string, unknown>, schema: JsonObjectSchema | JsonPropertySchema): boolean {
  const required = schema.required || [];
  const properties = schema.properties || {};
  const allowedKeys = new Set(Object.keys(properties));
  return required.every((key) => key in value)
    && (schema.additionalProperties !== false || Object.keys(value).every((key) => allowedKeys.has(key)))
    && Object.entries(properties).every(([key, property]) => validateProperty(value[key], property));
}

function validateType(value: unknown, type: string | string[] | undefined): boolean {
  const types = type === undefined ? [] : Array.isArray(type) ? type : [type];
  return types.length === 0 || types.some((entry) => typeMatches(value, entry));
}

function typeMatches(value: unknown, type: string): boolean {
  if (type === 'null') return value === null;
  if (type === 'array') return Array.isArray(value);
  if (type === 'object') return isJsonRecord(value);
  if (type === 'integer') return Number.isInteger(value);
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value);
  if (type === 'boolean') return typeof value === 'boolean';
  if (type === 'string') return typeof value === 'string';
  return false;
}

function isJsonRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function validateTerminalPurchaseLog(value: TerminalPurchaseLog, schema = loadPurchaseLogSchema()): Result<TerminalPurchaseLog, DomainPurchaseHalt> {
  const terminal = value.status === 'registered' || value.status === 'zone_ready' || value.status === 'domain_ready' || value.status === 'failed';
  const schemaValid = validateAgainstSchemaBoundary(value as unknown as Record<string, unknown>, schema);
  const valid = terminal && schemaValid && value.phase_log.length > 0;
  return valid
    ? { ok: true, value }
    : { ok: false, error: new DomainPurchaseHalt('POST_PURCHASE_VALIDATION_FAILED', 'Purchase log failed terminal schema validation.', { site_id: value.site_id, domain: value.domain }) };
}

export function writeTerminalPurchaseState(purchaseLogPath: string, indexPath: string, purchaseLog: TerminalPurchaseLog, indexSites: Array<Record<string, unknown>>): Result<TerminalPurchaseLog, DomainPurchaseHalt> {
  const validated = validateTerminalPurchaseLog(purchaseLog);
  if (!validated.ok) return validated;
  writeAtomic(purchaseLogPath, stableJson(purchaseLog));
  writePurchaseIndex(indexPath, purchaseLog.network_id, indexSites);
  return validated;
}

export function fixturePath(...segments: string[]): string {
  return join('.claude', 'skills', 'dev-cf-domain-purchase', 'test', 'fixtures', ...segments);
}

// purchase-command D13: the live domain-check reply reads result.domains[]
// exactly as the Registrar sends it (recorded fixtures under
// test/fixtures/recorded). An envelope without a domains array halts
// CF_REPLY_UNREADABLE; nothing is defaulted.
export interface ParsedDomainCheckEntry {
  name: string;
  registrable: boolean;
  tier: string | null;
  reason: string | null;
  pricing: { registration_cost: string; renewal_cost: string; currency: string } | null;
}

export function parseDomainCheckDomains(payload: unknown): ParsedDomainCheckEntry[] {
  const record = isJsonRecord(payload) ? payload : null;
  const result = record?.result;
  const domains = isJsonRecord(result) ? result.domains : undefined;
  if (!Array.isArray(domains)) {
    throw new DomainPurchaseHalt('CF_REPLY_UNREADABLE', 'Registrar domain-check reply carries no result.domains[] array.', {});
  }
  return domains.map((entry) => {
    const item = isJsonRecord(entry) ? entry : {};
    const pricing = isJsonRecord(item.pricing) ? item.pricing : null;
    return {
      name: typeof item.name === 'string' ? item.name : '',
      registrable: item.registrable === true,
      tier: typeof item.tier === 'string' ? item.tier : null,
      reason: typeof item.reason === 'string' ? item.reason : null,
      pricing: pricing === null ? null : {
        registration_cost: typeof pricing.registration_cost === 'string' ? pricing.registration_cost : '',
        renewal_cost: typeof pricing.renewal_cost === 'string' ? pricing.renewal_cost : '',
        currency: typeof pricing.currency === 'string' ? pricing.currency : ''
      }
    };
  });
}

export interface RegistrableQuote {
  domain: string;
  registration_cost: number;
  registration_cost_cents: number;
  renewal_cost: number;
  renewal_cost_cents: number;
  currency: string;
}

// purchase-command D14: the registrable step of the pre-POST gate, split so
// early-check reuses it with its own expected currency. Only the recorded
// standard tier is purchasable (design C5); a missing or other tier, a
// non-positive or non-finite price, or a currency other than the expected
// one never reaches a POST.
export function assertPlannedDomainRegistrable(siteId: string, entry: ParsedDomainCheckEntry, expectedCurrency: string): Result<RegistrableQuote, DomainPurchaseHalt> {
  const unavailable = (reason: string): Result<RegistrableQuote, DomainPurchaseHalt> => ({
    ok: false,
    error: new DomainPurchaseHalt('PLANNED_DOMAIN_UNAVAILABLE', 'Planned domain is not registrable at the recorded tier and price.', { site_id: siteId, domain: entry.name, reason })
  });
  if (entry.registrable !== true) return unavailable(entry.reason ?? 'unavailable');
  if (entry.tier !== 'standard') return unavailable(entry.tier === null ? 'tier_missing' : `tier_${entry.tier}`);
  const pricing = entry.pricing;
  const cost = pricing === null ? NaN : Number(pricing.registration_cost);
  if (!Number.isFinite(cost) || cost <= 0) return unavailable('unpriced');
  // renewal-at-approval: a name with no usable yearly figure is rejected on
  // its own merits before the billing environment is compared.
  const renewal = pricing === null ? NaN : Number(pricing.renewal_cost);
  if (!Number.isFinite(renewal) || renewal <= 0) return unavailable('renewal_unpriced');
  const currency = pricing === null ? '' : pricing.currency;
  if (currency !== expectedCurrency) {
    return {
      ok: false,
      error: new DomainPurchaseHalt('CF_BILLING_CURRENCY_MISMATCH', 'Registrar-quoted currency differs from the approval currency.', { site_id: siteId, domain: entry.name, quoted_currency: currency, expected_currency: expectedCurrency })
    };
  }
  return { ok: true, value: { domain: entry.name, registration_cost: cost, registration_cost_cents: Math.round(cost * 100), renewal_cost: renewal, renewal_cost_cents: Math.round(renewal * 100), currency } };
}

// purchase-command D9/D14: the caps step. Prior spend (from the purchase
// logs, summed by cf_assigned_hosting_account_id) plus this site's fresh
// quote must fit both recorded caps; the existing network-cap code names
// either breach.
export function assertPurchaseWithinCaps(prior: { total_cost: number; per_account_cost: Record<string, number> }, quote: RegistrableQuote, accountId: string, caps: { max_network_spend: number; max_account_spend: number }): Result<ApprovalMatrix, DomainPurchaseHalt> {
  const matrix: ApprovalMatrix = {
    currency: quote.currency,
    total_cost: prior.total_cost + quote.registration_cost,
    per_account_cost: { ...prior.per_account_cost, [accountId]: (prior.per_account_cost[accountId] ?? 0) + quote.registration_cost }
  };
  return enforceSpendCaps(matrix, caps.max_network_spend, caps.max_account_spend);
}

// renewal-at-approval L1: the gate's two matrices. Selections and prior
// spend are summed in integer cents and divided by 100 once, so a cap equal
// to the printed total passes where a floating-dollar sum would drift. The
// registration matrix carries prior spend (invoiced registrations); the
// renewal matrix sums only what the verified names bill yearly.
export interface PurchaseTotalSelection {
  site_id: string;
  account_id: string;
  registration_cost: number;
  renewal_cost: number;
  currency: string;
}

export function purchaseTotalMatrices(selections: PurchaseTotalSelection[], prior: PriorSpend): { registration: ApprovalMatrix; renewal: ApprovalMatrix } {
  const currency = selections[0]?.currency || 'USD';
  let registrationCents = Math.round(prior.total_cost * 100);
  let renewalCents = 0;
  const registrationAccounts = new Map<string, number>();
  const renewalAccounts = new Map<string, number>();
  for (const [account, cost] of Object.entries(prior.per_account_cost)) {
    registrationAccounts.set(account, Math.round(cost * 100));
  }
  for (const selection of selections) {
    const registration = Math.round(selection.registration_cost * 100);
    const renewal = Math.round(selection.renewal_cost * 100);
    registrationCents += registration;
    renewalCents += renewal;
    registrationAccounts.set(selection.account_id, (registrationAccounts.get(selection.account_id) ?? 0) + registration);
    renewalAccounts.set(selection.account_id, (renewalAccounts.get(selection.account_id) ?? 0) + renewal);
  }
  const dollars = (accounts: Map<string, number>): Record<string, number> => {
    const result: Record<string, number> = {};
    for (const [account, cents] of accounts) result[account] = cents / 100;
    return result;
  };
  return {
    registration: { currency, total_cost: registrationCents / 100, per_account_cost: dollars(registrationAccounts) },
    renewal: { currency, total_cost: renewalCents / 100, per_account_cost: dollars(renewalAccounts) }
  };
}

// The caps step over both matrices through the unchanged enforceSpendCaps:
// registration first (its messages fit the invoiced-spend read), then the
// yearly renewal figure with the halt rebuilt since the helper hard-codes
// its messages (design: the failed total is named).
export function assertPurchaseTotalsWithinCaps(selections: PurchaseTotalSelection[], prior: PriorSpend, caps: { max_network_spend: number; max_account_spend: number }): Result<{ registration: ApprovalMatrix; renewal: ApprovalMatrix }, DomainPurchaseHalt> {
  const matrices = purchaseTotalMatrices(selections, prior);
  const registration = enforceSpendCaps(matrices.registration, caps.max_network_spend, caps.max_account_spend);
  if (!registration.ok) return { ok: false, error: registration.error };
  const renewal = enforceSpendCaps(matrices.renewal, caps.max_network_spend, caps.max_account_spend);
  if (!renewal.ok) {
    const context = renewal.error.context;
    return 'total_cost' in context
      ? { ok: false, error: new DomainPurchaseHalt('NETWORK_TOTAL_SPEND_CAP_EXCEEDED', 'Network yearly renewal total spend cap exceeded.', context) }
      : { ok: false, error: new DomainPurchaseHalt('NETWORK_TOTAL_SPEND_CAP_EXCEEDED', 'Per-account yearly renewal spend cap exceeded.', context) };
  }
  return { ok: true, value: matrices };
}

// purchase-command D11: one workflow parser for the POST reply and the
// status GET. `state` is the raw result.state string; unknown values stay
// waiting states at the call sites, never successes.
export interface ParsedRegistrationStatus {
  state: string;
  completed: boolean;
  domain_name: string | null;
  context: Record<string, unknown>;
  error: { code: string | null; message: string | null } | null;
}

export function parseRegistrationStatus(payload: unknown): Result<ParsedRegistrationStatus, DomainPurchaseHalt> {
  const record = isJsonRecord(payload) ? payload : null;
  const result = isJsonRecord(record?.result) ? record.result : null;
  if (record?.success !== true || result === null || typeof result.state !== 'string') {
    return {
      ok: false,
      error: new DomainPurchaseHalt('CF_REPLY_UNREADABLE', 'Registrar workflow reply carries no readable result.state.', {})
    };
  }
  const context = isJsonRecord(result.context) ? result.context : {};
  const error = isJsonRecord(result.error) ? result.error : null;
  return {
    ok: true,
    value: {
      state: result.state,
      completed: result.completed === true,
      domain_name: typeof context.domain_name === 'string' ? context.domain_name : null,
      context,
      error: error === null ? null : {
        code: typeof error.code === 'string' ? error.code : typeof error.code === 'number' ? String(error.code) : null,
        message: typeof error.message === 'string' ? error.message : null
      }
    }
  };
}

// purchase-command D1/C1: a reply writes `registered` only when every part
// of the recorded success shape holds for the requested domain.
export function registrationSucceeded(status: ParsedRegistrationStatus, requestedDomain: string): boolean {
  return status.state === 'succeeded' && status.completed === true && status.domain_name === requestedDomain;
}

// purchase-command Q3/D10: the live purchase log is the spend record. Every
// status the schema permits is representable; only the schema validates the
// file (terminal-vs-non-terminal rules live in validateTerminalPurchaseLog).
export interface LivePurchaseLog {
  _schema_version: '1.0.0';
  _purchase_run_id: string;
  network_id: string;
  site_id: string;
  domain: string;
  cf_assigned_hosting_account_id: string;
  cf_assigned_hosting_account_label?: string;
  slug_generation_seed?: string;
  slug_type: 'exact' | 'partial' | 'branded' | 'operator-supplied';
  status: 'planned' | 'approved' | 'registering' | 'registered' | 'zone_ready' | 'domain_ready' | 'failed';
  candidates_filtered_pre_approval?: Array<{ candidate: string; reason: 'format_invalid' | 'premium_manual_only' | 'unavailable' | 'price_cap_exceeded' }>;
  approval?: { approved_at: string; approved_by: string; registration_cost: number; renewal_cost?: number; currency: string };
  registration_response?: { terminal_status: 'succeeded' | 'failed' | 'action_required' | 'blocked' | 'timeout'; attempts: Array<Record<string, unknown>>; workflow_id?: string | null; expires_at?: string | null; auto_renew_requested?: boolean; auto_renew_returned?: boolean | null };
  zone?: { branch: 'auto' | 'explicit' | 'adopted'; id: string; name_servers: string[] };
  propagation_check?: PropagationRecord;
  preflight_notes?: Array<Record<string, unknown>>;
  phase_log: Array<{ phase: string; status: 'started' | 'completed' | 'failed'; timestamp: string; halt_reason?: string }>;
}

export function readLivePurchaseLog(logPath: string, schema = loadPurchaseLogSchema()): LivePurchaseLog | null {
  if (!existsSync(logPath)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(logPath, 'utf8'));
  } catch {
    throw new DomainPurchaseHalt('PURCHASE_LOG_INVALID', 'Purchase log is not parseable JSON.', { file: logPath });
  }
  if (!isJsonRecord(parsed) || !validateAgainstSchemaBoundary(parsed, schema)) {
    throw new DomainPurchaseHalt('PURCHASE_LOG_INVALID', 'Purchase log fails the purchase-log schema.', { file: logPath });
  }
  return parsed as unknown as LivePurchaseLog;
}

// The non-terminal write of Q3: the same schema as the terminal path,
// atomic, no rename-on-halt anywhere (criterion 6 removes that move).
export function writeLivePurchaseLog(logPath: string, log: LivePurchaseLog, schema = loadPurchaseLogSchema()): void {
  if (!validateAgainstSchemaBoundary(log as unknown as Record<string, unknown>, schema)) {
    throw new DomainPurchaseHalt('POST_PURCHASE_VALIDATION_FAILED', 'Purchase-log write failed the purchase-log schema.', { file: logPath, site_id: log.site_id });
  }
  writeAtomic(logPath, stableJson(log));
}

// purchase-command Q3/D9: prior spend over every ledger site's live log plus
// 08-domain/superseded-*.json whose status is not failed. A cost-less log
// counts 0 only for an adoption (domain_ready + zone.branch adopted); every
// other cost-less non-failed log halts PURCHASE_COST_UNKNOWN naming the
// file. 08-domain.failed.*/ folders are never read.
export interface PriorSpend {
  total_cost: number;
  per_account_cost: Record<string, number>;
}

export function spendFromPurchaseLogRecord(record: Record<string, unknown>, file: string, approvalCurrency: string): number {
  if (record.status === 'failed') return 0;
  const approval = isJsonRecord(record.approval) ? record.approval : null;
  const cost = approval?.registration_cost;
  if (cost === undefined || cost === null) {
    const zone = isJsonRecord(record.zone) ? record.zone : null;
    if (record.status === 'domain_ready' && zone?.branch === 'adopted') return 0;
    throw new DomainPurchaseHalt('PURCHASE_COST_UNKNOWN', 'Non-failed purchase log carries no recorded registration cost.', { file, site_id: typeof record.site_id === 'string' ? record.site_id : '', step: 'write the invoiced registration_cost to the log approval block and rerun' });
  }
  if (typeof cost !== 'number' || !Number.isFinite(cost)) {
    throw new DomainPurchaseHalt('PURCHASE_COST_UNKNOWN', 'Purchase log carries a non-numeric registration cost.', { file, site_id: typeof record.site_id === 'string' ? record.site_id : '' });
  }
  const currency = approval?.currency;
  if (currency !== approvalCurrency) {
    throw new DomainPurchaseHalt('CF_BILLING_CURRENCY_MISMATCH', 'Purchase log records a cost in a currency other than the approval currency.', { file, currency: typeof currency === 'string' ? currency : '', expected_currency: approvalCurrency });
  }
  return cost;
}

export function accountFromPurchaseLogRecord(record: Record<string, unknown>): string | null {
  return typeof record.cf_assigned_hosting_account_id === 'string' ? record.cf_assigned_hosting_account_id : null;
}

export function sumPriorSpend(networkRoot: string, siteIds: string[], approvalCurrency: string): PriorSpend {
  const spend: PriorSpend = { total_cost: 0, per_account_cost: {} };
  for (const siteId of siteIds) {
    const domainDir = join(networkRoot, siteId, '08-domain');
    const files = [join(domainDir, 'purchase_log.json')];
    if (existsSync(domainDir)) {
      for (const entry of readdirSync(domainDir)) {
        if (entry.startsWith('superseded-') && entry.endsWith('.json')) files.push(join(domainDir, entry));
      }
    }
    for (const file of files) {
      const log = readLivePurchaseLog(file);
      if (log === null) continue;
      const cost = spendFromPurchaseLogRecord({ ...log }, file, approvalCurrency);
      const account = log.cf_assigned_hosting_account_id;
      spend.total_cost += cost;
      spend.per_account_cost[account] = (spend.per_account_cost[account] ?? 0) + cost;
    }
  }
  return spend;
}

// purchase-command Q3/D3: one network lock file beside the ledger. Exclusive
// create records pid, host and start time; a pre-existing file halts naming
// path and holder with the operator step.
export function acquirePurchaseLock(lockPath: string, now: () => string): void {
  try {
    writeFileSync(lockPath, JSON.stringify({ pid: process.pid, host: hostname(), started_at: now() }), { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      let holder = 'unreadable';
      try {
        holder = readFileSync(lockPath, 'utf8').trim();
      } catch { /* holder text is best-effort for the halt message */ }
      throw new DomainPurchaseHalt('PURCHASE_LOCK_HELD', `A purchase lock already exists: ${lockPath} (holder: ${holder}).`, { file: lockPath, holder, step: 'confirm no purchase run is active, delete the lock file, rerun' });
    }
    throw error;
  }
}

export function releasePurchaseLock(lockPath: string): void {
  rmSync(lockPath, { force: true });
}

// purchase-command D16: the index is rebuilt from the live logs at the end
// of each run; a site without a live log gets no row.
export function purchaseIndexStatus(logStatus: string): 'pending' | 'domain_ready' | 'failed' | null {
  if (logStatus === 'registering' || logStatus === 'registered' || logStatus === 'zone_ready' || logStatus === 'planned' || logStatus === 'approved') return 'pending';
  if (logStatus === 'domain_ready') return 'domain_ready';
  if (logStatus === 'failed') return 'failed';
  return null;
}

export function rebuildPurchaseIndex(networkRoot: string, networkId: string, siteIds: string[], indexPath: string): void {
  const sites = siteIds.flatMap((siteId) => {
    const logPath = join(networkRoot, siteId, '08-domain', 'purchase_log.json');
    const log = readLivePurchaseLog(logPath);
    if (log === null) return [];
    const status = purchaseIndexStatus(log.status);
    if (status === null) return [];
    return [{ site_id: siteId, status, purchase_log_path: `${siteId}/08-domain/purchase_log.json` }];
  });
  writePurchaseIndex(indexPath, networkId, sites);
}
