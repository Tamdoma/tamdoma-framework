#!/usr/bin/env bun

import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  DomainPurchaseHalt,
  adoptExistingZone,
  buildAdoptionPurchaseLog,
  buildApprovalMatrix,
  canonicalHostname,
  classifyCloudflareError,
  cfApiRequestWithRetry,
  fetchPublicHomepageWithCertRetry,
  effectiveSiteDomain,
  enforceSpendCaps,
  extractHomepageLinks,
  filterNoiseDomains,
  fixturePath,
  HALT_CODES,
  inferAccountLabel,
  parseZonesList,
  resolveZoneBranch,
  stableJson,
  validateTerminalPurchaseLog,
  writeAtomic,
  writePurchaseIndex,
  writeTerminalPurchaseState
} from '../libraries/domain-purchase-core';
import type { PurchaseSelection } from '../src/generated/domain-purchase-types';
import type { FetchLike, FetchLikeResponse } from '../libraries/domain-purchase-core';
import type { CloudflareTransport, DohOutcome } from '../../_shared/libraries/cf-transport';
import type { SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

interface CaseResult {
  name: string;
  status: 'pass' | 'fail';
}

const tempRoot = mkdtempSync(join(tmpdir(), 'dev-cf-domain-purchase-'));

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

async function pass(name: string, run: () => void | Promise<void>): Promise<CaseResult> {
  try {
    await run();
    return { name, status: 'pass' };
  } catch {
    return { name, status: 'fail' };
  }
}

function expectHalt(name: string, code: string, run: () => void): CaseResult {
  try {
    run();
    return { name, status: 'fail' };
  } catch (error) {
    if (error instanceof DomainPurchaseHalt && error.code === code) return { name, status: 'pass' };
    return { name, status: 'fail' };
  }
}

function response(status: number, body: unknown, headers: Record<string, string> = {}): FetchLikeResponse {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => typeof body === 'string' ? body : JSON.stringify(body),
    json: async () => body,
    headers: { get: (name: string) => headers[name.toLowerCase()] || headers[name] || null }
  };
}

const CF_DOH = 'https://cloudflare-dns.com/dns-query';
const GOOGLE_DOH = 'https://dns.google/resolve';

const dohFixture = (file: string): string => readFileSync(join('.claude', 'skills', '_shared', 'libraries', 'cf-transport', 'test-fixtures', 'doh', file), 'utf8');

// DoH injection shaped as CloudflareTransport['queryDns']: one entry in
// outcomes per resolver of the single-resolver call the adoption makes.
const dohFake = (byResolver: Record<string, DohOutcome>, delaysMs: Record<string, number> = {}): CloudflareTransport['queryDns'] =>
  async (input) => {
    const resolver = input.resolvers[0];
    const outcome = byResolver[resolver];
    const delay = delaysMs[resolver] ?? 0;
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    return {
      positive: outcome.kind === 'addresses' ? new Map([[2, outcome.addresses]]) : new Map(),
      outcomes: [{ resolver, type: 2, outcome }]
    };
  };

function reset(): void {
  rmSync(tempRoot, { recursive: true, force: true });
  mkdirSync(tempRoot, { recursive: true });
}

async function run(): Promise<CaseResult[]> {
  reset();
  const results: CaseResult[] = [];

  results.push(await pass('spend caps enforce network and per-account limits', () => {
    const selections: PurchaseSelection[] = [
      { site_id: 'site-1', account_id: 'acct-1', domain: 'one.com', registration_cost: 12, currency: 'USD' },
      { site_id: 'site-2', account_id: 'acct-1', domain: 'two.com', registration_cost: 13, currency: 'USD' }
    ];
    const matrix = buildApprovalMatrix(selections);
    assert(matrix.total_cost === 25, 'total cost should sum selections');
    assert(enforceSpendCaps(matrix, 30, 30).ok, 'caps should pass');
    assert(!enforceSpendCaps(matrix, 20, 30).ok, 'network cap should fail');
    assert(!enforceSpendCaps(matrix, 30, 20).ok, 'account cap should fail');
  }));

  results.push(await pass('Cloudflare error classification is explicit', () => {
    assert(classifyCloudflareError('acct', '/x', 'test', 429, 'rate').kind === '429-retry', '429 expected');
    assert(classifyCloudflareError('acct', '/x', 'test', 402, 'billing failed').kind === 'billing-failure', 'billing expected');
    assert(classifyCloudflareError('acct', '/x', 'test', 500, 'oops').kind === '5xx-retry', '5xx expected');
    assert(classifyCloudflareError('acct', '/x', 'test', 400, 'bad').kind === '4xx-other-immediate-halt', '4xx expected');
  }));

  results.push(await pass('all plan halt codes are exported by the skill surface', () => {
    const expected = [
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
      'PLANNED_DOMAIN_UNAVAILABLE',
      'PURCHASE_APPROVAL_MISSING',
      'PURCHASE_APPROVAL_STALE',
      'PURCHASE_CAPS_MISSING',
      'PURCHASE_ACCOUNT_UNASSIGNED',
      'PURCHASE_LOG_OCCUPIED',
      'PURCHASE_LOCK_HELD',
      'PURCHASE_LOG_MISSING',
      'PURCHASE_LOG_INVALID',
      'PURCHASE_COST_UNKNOWN',
      'PURCHASE_LEGACY_CONTRACT',
      'SATELLITE_ILLEGAL_SITE_TRANSITION',
      'NETWORK_INCOMPLETE'
    ];
    assert(expected.every((code) => HALT_CODES.includes(code as typeof HALT_CODES[number])), 'all plan halt codes should be exported');
  }));

  results.push(await pass('atomic purchase index writes parseable JSON', () => {
    const indexPath = join(tempRoot, 'purchase-index.json');
    writePurchaseIndex(indexPath, 'net-1', [{ site_id: 'site-1', status: 'domain_ready', purchase_log_path: 'site-1/08-domain/purchase_log.json' }]);
    const parsed = JSON.parse(readFileSync(indexPath, 'utf8')) as { network_id: string; sites: unknown[] };
    assert(parsed.network_id === 'net-1', 'network id should persist');
    assert(parsed.sites.length === 1, 'site row should persist');
  }));

  results.push(await pass('terminal purchase state validates log and updates index atomically', () => {
    const purchaseLogPath = join(tempRoot, 'site-1', '08-domain', 'purchase_log.json');
    const indexPath = join(tempRoot, '09-network', 'purchase-index.json');
    const purchaseLog = {
      _schema_version: '1.0.0' as const,
      _purchase_run_id: 'run-1',
      network_id: 'net-1',
      site_id: 'site-1',
      domain: 'fixture.com',
      cf_assigned_hosting_account_id: 'acct-1',
      slug_type: 'exact' as const,
      status: 'domain_ready' as const,
      phase_log: [{ phase: 'post-purchase', status: 'completed' as const, timestamp: '2026-05-09T00:00:00.000Z' }]
    };
    const result = writeTerminalPurchaseState(purchaseLogPath, indexPath, purchaseLog, [{ site_id: 'site-1', status: 'domain_ready', purchase_log_path: purchaseLogPath }]);
    const parsedLog = JSON.parse(readFileSync(purchaseLogPath, 'utf8')) as { domain: string };
    const parsedIndex = JSON.parse(readFileSync(indexPath, 'utf8')) as { sites: unknown[] };
    assert(result.ok && parsedLog.domain === 'fixture.com', 'purchase log should validate and persist');
    assert(parsedIndex.sites.length === 1, 'purchase index should update with terminal state');
  }));

  results.push(await pass('terminal purchase log validation halts invalid terminal writes', () => {
    const invalidLog = {
      _schema_version: '1.0.0' as const,
      _purchase_run_id: '',
      network_id: 'net-1',
      site_id: 'site-1',
      domain: 'bad',
      cf_assigned_hosting_account_id: 'acct-1',
      slug_type: 'exact' as const,
      status: 'domain_ready' as const,
      phase_log: []
    };
    const result = validateTerminalPurchaseLog(invalidLog);
    assert(!result.ok && result.error.code === 'POST_PURCHASE_VALIDATION_FAILED', 'invalid terminal log should halt');
  }));

  results.push(await pass('terminal purchase log validation rejects non-terminal states even when schema permits them', () => {
    const nonTerminalLog = {
      _schema_version: '1.0.0',
      _purchase_run_id: 'run-1',
      network_id: 'net-1',
      site_id: 'site-1',
      domain: 'fixture.com',
      cf_assigned_hosting_account_id: 'acct-1',
      slug_type: 'exact',
      status: 'approved',
      phase_log: [{ phase: 'approval', status: 'completed', timestamp: '2026-05-09T00:00:00.000Z' }]
    };
    const result = validateTerminalPurchaseLog(nonTerminalLog as Parameters<typeof validateTerminalPurchaseLog>[0]);
    assert(!result.ok && result.error.code === 'POST_PURCHASE_VALIDATION_FAILED', 'non-terminal status should not validate for terminal write');
  }));

  results.push(await pass('terminal purchase log validation rejects schema-forbidden extra fields', () => {
    const extraFieldLog = {
      _schema_version: '1.0.0',
      _purchase_run_id: 'run-1',
      network_id: 'net-1',
      site_id: 'site-1',
      domain: 'fixture.com',
      cf_assigned_hosting_account_id: 'acct-1',
      slug_type: 'exact',
      status: 'domain_ready',
      phase_log: [{ phase: 'post-purchase', status: 'completed', timestamp: '2026-05-09T00:00:00.000Z' }],
      extra: 'not allowed'
    };
    const result = validateTerminalPurchaseLog(extraFieldLog as Parameters<typeof validateTerminalPurchaseLog>[0]);
    assert(!result.ok && result.error.code === 'POST_PURCHASE_VALIDATION_FAILED', 'additionalProperties false should reject top-level extras');
  }));

  results.push(await pass('terminal purchase log validation rejects malformed phase log entries', () => {
    const missingTimestampLog = {
      _schema_version: '1.0.0',
      _purchase_run_id: 'run-1',
      network_id: 'net-1',
      site_id: 'site-1',
      domain: 'fixture.com',
      cf_assigned_hosting_account_id: 'acct-1',
      slug_type: 'exact',
      status: 'domain_ready',
      phase_log: [{ phase: 'post-purchase', status: 'completed' }]
    };
    const invalidStatusLog = {
      ...missingTimestampLog,
      phase_log: [{ phase: 'post-purchase', status: 'finished', timestamp: '2026-05-09T00:00:00.000Z' }]
    };
    const missingTimestamp = validateTerminalPurchaseLog(missingTimestampLog as Parameters<typeof validateTerminalPurchaseLog>[0]);
    const invalidStatus = validateTerminalPurchaseLog(invalidStatusLog as Parameters<typeof validateTerminalPurchaseLog>[0]);
    assert(!missingTimestamp.ok && missingTimestamp.error.code === 'POST_PURCHASE_VALIDATION_FAILED', 'required nested timestamp should be enforced');
    assert(!invalidStatus.ok && invalidStatus.error.code === 'POST_PURCHASE_VALIDATION_FAILED', 'nested enum should be enforced');
  }));

  results.push(await pass('hostname canonicalization strips www and default ports', () => {
    assert(canonicalHostname('https://www.Example.com:443/path') === 'example.com', 'canonical host expected');
    assert(canonicalHostname('not a url') === null, 'invalid url becomes non-match');
  }));

  results.push(await pass('homepage extractor ignores comment and attribute traps', () => {
    const comment = readFileSync('.claude/skills/dev-cf-domain-purchase/test/fixtures/api/homepage/comment-href-trap.html', 'utf8');
    const attr = readFileSync('.claude/skills/dev-cf-domain-purchase/test/fixtures/api/homepage/attribute-value-href-trap.html', 'utf8');
    assert(extractHomepageLinks(comment, 'https://site.example/').outbound.length === 0, 'comment href must not match');
    assert(extractHomepageLinks(attr, 'https://site.example/').outbound.length === 0, 'attribute value href must not match');
  }));

  results.push(await pass('homepage extractor detects outbound and filters noise', () => {
    const html = readFileSync('.claude/skills/dev-cf-domain-purchase/test/fixtures/api/homepage/wp-default-template.html', 'utf8');
    const links = extractHomepageLinks(html, 'https://site.example/');
    const filtered = filterNoiseDomains(links.outbound, ['google-analytics.com'], false);
    assert(filtered.includes('client.example'), 'client outbound link expected');
    assert(!filtered.includes('google-analytics.com'), 'noise domain filtered');
  }));

  results.push(await pass('all eight homepage fixtures exercise expected extraction states', () => {
    const fixtureRoot = '.claude/skills/dev-cf-domain-purchase/test/fixtures/api/homepage';
    const expectations: Array<{ file: string; outbound: number }> = [
      { file: 'wp-default-template.html', outbound: 2 },
      { file: 'astro-static.html', outbound: 1 },
      { file: 'legacy-table-layout.html', outbound: 1 },
      { file: 'js-rendered-spa-stub.html', outbound: 0 },
      { file: 'redirect-to-other-domain.html', outbound: 1 },
      { file: 'no-outbound-links.html', outbound: 0 },
      { file: 'comment-href-trap.html', outbound: 0 },
      { file: 'attribute-value-href-trap.html', outbound: 0 }
    ];
    for (const expectation of expectations) {
      const html = readFileSync(join(fixtureRoot, expectation.file), 'utf8');
      const links = extractHomepageLinks(html, 'https://site.example/');
      assert(links.outbound.length === expectation.outbound, `${expectation.file} outbound count`);
    }
  }));

  results.push(await pass('homepage extractor degrades malformed hrefs to non-matches', () => {
    const links = extractHomepageLinks('<a href="http://[malformed">Broken</a><a href="/local">Local</a>', 'https://site.example/');
    assert(links.outbound.length === 0 && links.internal.length === 1, 'malformed href should not throw or become outbound');
  }));

  results.push(await pass('Cloudflare retry wrapper backs off retryable failures', async () => {
    let calls = 0;
    const sleeps: number[] = [];
    const result = await cfApiRequestWithRetry<{ ok: boolean }>(async () => {
      calls += 1;
      return calls === 1 ? response(500, 'temporary outage') : response(200, { ok: true });
    }, 'token', 'acct-1', '/test', 'fixture', { method: 'GET' }, { maxRetries: 2, initialBackoffSeconds: 2, sleep: async (milliseconds) => { sleeps.push(milliseconds); } });
    assert(result.ok && result.value.ok, 'retry should eventually pass');
    assert(sleeps[0] === 2000, 'first backoff should use configured initial seconds');
  }));

  results.push(await pass('public homepage fetch captures redirects and retries certificate errors over http', async () => {
    const seen: string[] = [];
    const result = await fetchPublicHomepageWithCertRetry(async (url) => {
      seen.push(url);
      if (url === 'https://site.example/') throw new Error('certificate verify failed');
      if (url === 'http://site.example/') return response(302, '', { location: '/final' });
      return response(200, '<html>ok</html>');
    }, 'https://site.example/', 5, 3);
    assert(result.ok && result.value.final_url === 'http://site.example/final', 'final url should follow http retry redirect');
    assert(result.ok && result.value.redirect_chain.length === 1, 'redirect chain should capture initial http url');
    assert(seen[0] === 'https://site.example/' && seen[1] === 'http://site.example/', 'cert retry should switch to http');
  }));

  results.push(await pass('label inference prefers authoritative sources before heuristics', () => {
    const ledger = inferAccountLabel(['client.example'], [], [], 'https://client.example', 0.15);
    assert(ledger.label_source === 'ledger' && ledger.confidence === null, 'ledger source is authoritative');
    const heuristic = inferAccountLabel([], [], ['client.example', 'other.example'], 'client.example', 0.15);
    assert(heuristic.label_source === 'homepage_outbound_links' && heuristic.confidence === 0.5, 'homepage heuristic has confidence');
  }));

  results.push(await pass('zone list parser and branch resolver preserve explicit fallback', () => {
    const zones = parseZonesList({ result: [{ id: 'zone-1', name: 'example.com', status: 'active', name_servers: ['a.ns', 'b.ns'] }] });
    assert(zones[0].id === 'zone-1', 'zone parsed');
    assert(resolveZoneBranch('blocked_pending_smoke_test', null, zones[0]).branch === 'explicit', 'blocked auto-zone uses explicit');
    assert(resolveZoneBranch('enabled', zones[0], zones[0]).branch === 'auto', 'enabled auto-zone uses registration zone');
  }));

  // delegation-reads-public-dns criterion 1: one resolver NXDOMAINs, the
  // other answers exactly the zone's nameservers, and the recorded bodies
  // replay through the real queryDns (trailing dots, case and order differ
  // between wire data and zone entries).
  results.push(await pass('adoption passes when one resolver NXDOMAINs and the other answers the zone nameservers', async () => {
    const zonesPayload = {
      success: true,
      result: [{ id: 'zone-fixture-1', name: 'example.com', status: 'active', name_servers: ['HERA.NS.CLOUDFLARE.COM', 'ELLIOTT.NS.CLOUDFLARE.COM'], created_on: '2026-05-09T00:00:00Z', modified_on: '2026-05-09T00:00:00Z' }]
    };
    const fetcher: FetchLike = async () => response(200, zonesPayload);
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url);
      if (url.hostname === 'cloudflare-dns.com') return new Response(dohFixture('cloudflare-zz-no-such-name-4k7q2.com-NS.json'), { status: 200, headers: { 'content-type': 'application/dns-json' } });
      if (url.hostname === 'dns.google') return new Response(dohFixture('google-example.com-NS.json'), { status: 200, headers: { 'content-type': 'application/dns-json' } });
      return originalFetch(input, init);
    }) as typeof fetch;
    let adopted: Awaited<ReturnType<typeof adoptExistingZone>>;
    try {
      adopted = await adoptExistingZone(fetcher, 'token', 'acct-1', 'example.com');
    } finally {
      globalThis.fetch = originalFetch;
    }
    assert(adopted.ok, 'one matching resolver should pass the adoption');
    if (!adopted.ok) return;
    const attempts = adopted.value.propagation.attempts as Array<Record<string, unknown>>;
    assert(attempts.length === 2, 'one attempt entry per resolver');
    const cloudflare = attempts.find((attempt) => attempt.resolver === CF_DOH);
    const google = attempts.find((attempt) => attempt.resolver === GOOGLE_DOH);
    assert(cloudflare?.outcome === 'nxdomain', 'cloudflare attempt records nxdomain');
    assert(google?.outcome === 'addresses', 'google attempt records addresses');
    assert(Array.isArray(google?.nameservers) && (google.nameservers as string[]).length === 2, 'google attempt records its nameservers');
    assert(typeof cloudflare?.timestamp === 'string' && typeof google?.timestamp === 'string', 'each attempt records a timestamp');
    assert(adopted.value.propagation.all_resolved === true, 'propagation should report all_resolved');
    const purchaseLog = buildAdoptionPurchaseLog({
      purchase_run_id: 'run-adopt-1',
      network_id: 'net-1',
      site_id: 'site-1',
      domain: 'example.com',
      account_id: 'acct-1',
      zone: adopted.value.zone,
      propagation: adopted.value.propagation,
      phase_log: [{ phase: 'adopt-existing-zone', status: 'completed', timestamp: '2026-05-09T00:00:00.000Z' }]
    });
    assert(purchaseLog.slug_type === 'operator-supplied', 'adoption log should use operator-supplied slug type');
    assert(purchaseLog.zone?.branch === 'adopted', 'adoption log should record adopted zone branch');
    const purchaseLogPath = join(tempRoot, 'site-adopted', '08-domain', 'purchase_log.json');
    const indexPath = join(tempRoot, '09-network', 'purchase-index.json');
    const persisted = writeTerminalPurchaseState(purchaseLogPath, indexPath, purchaseLog, [{ site_id: 'site-1', status: 'domain_ready', purchase_log_path: purchaseLogPath }]);
    assert(persisted.ok, 'adoption purchase log should validate against the schema');
    const parsed = JSON.parse(readFileSync(purchaseLogPath, 'utf8')) as { slug_type: string; zone: { branch: string }; propagation_check: { all_resolved: boolean } };
    assert(parsed.slug_type === 'operator-supplied' && parsed.zone.branch === 'adopted' && parsed.propagation_check.all_resolved === true, 'persisted log should keep adoption fields');
  }));

  results.push(await pass('adoption halts when the zone is absent from the assigned account', async () => {
    const fetcher: FetchLike = async () => response(200, { success: true, result: [] });
    const result = await adoptExistingZone(fetcher, 'token', 'acct-1', 'missing-fixture.com', dohFake({ [CF_DOH]: { kind: 'nxdomain' }, [GOOGLE_DOH]: { kind: 'nxdomain' } }));
    assert(!result.ok && result.error.code === 'CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT', 'absent zone should halt not-found');
  }));

  results.push(await pass('adoption halts when the zone is not active', async () => {
    const zonesPayload = JSON.parse(readFileSync(fixturePath('empirical', 'docs-fixture-2026-05-09', 'zones-list.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
    const pendingPayload = { ...zonesPayload, result: zonesPayload.result.map((zone) => ({ ...zone, status: 'pending' })) };
    const fetcher: FetchLike = async () => response(200, pendingPayload);
    const result = await adoptExistingZone(fetcher, 'token', 'acct-1', 'example-fixture.com', dohFake({ [CF_DOH]: { kind: 'nxdomain' }, [GOOGLE_DOH]: { kind: 'nxdomain' } }));
    assert(!result.ok && result.error.code === 'CF_ZONE_NOT_ACTIVE', 'pending zone should halt not-active');
  }));

  // delegation-reads-public-dns criterion 2: no resolver returned a set, in
  // every outcome combination, so the halt is CF_ZONE_DELEGATION_UNVERIFIED
  // and its context names each resolver's outcome.
  results.push(await pass('adoption halts unverified when no resolver returns a nameserver set', async () => {
    const zonesPayload = JSON.parse(readFileSync(fixturePath('empirical', 'docs-fixture-2026-05-09', 'zones-list.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
    const fetcher: FetchLike = async () => response(200, zonesPayload);
    const cases: Array<{ cloudflare: DohOutcome; google: DohOutcome; outcomes: string }> = [
      { cloudflare: { kind: 'nxdomain' }, google: { kind: 'nxdomain' }, outcomes: CF_DOH + ': nxdomain; ' + GOOGLE_DOH + ': nxdomain' },
      { cloudflare: { kind: 'nxdomain' }, google: { kind: 'no-answer' }, outcomes: CF_DOH + ': nxdomain; ' + GOOGLE_DOH + ': no-answer' },
      { cloudflare: { kind: 'failure', error: 'ECONNREFUSED' }, google: { kind: 'nxdomain' }, outcomes: CF_DOH + ': failure ECONNREFUSED; ' + GOOGLE_DOH + ': nxdomain' }
    ];
    for (const edge of cases) {
      const result = await adoptExistingZone(fetcher, 'token', 'acct-1', 'example-fixture.com', dohFake({ [CF_DOH]: edge.cloudflare, [GOOGLE_DOH]: edge.google }));
      assert(!result.ok && result.error.code === 'CF_ZONE_DELEGATION_UNVERIFIED', 'no answered set should halt unverified, not mismatch');
      if (result.ok) continue;
      assert(result.error.context.resolver_outcomes === edge.outcomes, 'context names each resolver outcome: ' + String(result.error.context.resolver_outcomes));
    }
  }));

  // delegation-reads-public-dns criterion 3: at least one resolver answered a
  // set that differs from the zone's and none matches, so the halt is
  // CF_ZONE_DELEGATION_MISMATCH, its message naming each resolver's returned
  // set and saying a recent nameserver change needs a later rerun.
  results.push(await pass('adoption halts mismatch when resolver nameservers differ from the zone', async () => {
    const zonesPayload = JSON.parse(readFileSync(fixturePath('empirical', 'docs-fixture-2026-05-09', 'zones-list.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
    const fetcher: FetchLike = async () => response(200, zonesPayload);
    const result = await adoptExistingZone(fetcher, 'token', 'acct-1', 'example-fixture.com', dohFake({
      [CF_DOH]: { kind: 'addresses', addresses: ['x.ns.other-dns.com.', 'y.ns.other-dns.com.'] },
      [GOOGLE_DOH]: { kind: 'addresses', addresses: ['z.ns.parking.example.'] }
    }));
    assert(!result.ok && result.error.code === 'CF_ZONE_DELEGATION_MISMATCH', 'differing sets should halt mismatch');
    if (result.ok) return;
    assert(result.error.message.includes('x.ns.other-dns.com.,y.ns.other-dns.com.'), 'mismatch message names the cloudflare set');
    assert(result.error.message.includes('z.ns.parking.example.'), 'mismatch message names the google set');
    assert(result.error.message.includes('a recent nameserver change needs a later rerun'), 'mismatch message says a recent change needs a rerun');
  }));

  // delegation-reads-public-dns criterion 4: the faster resolver answers a
  // different set and the slower one the matching set; both calls are
  // awaited, so the verdict passes instead of halting on the first settle.
  results.push(await pass('adoption passes when the slower resolver answers the matching set', async () => {
    const zonesPayload = JSON.parse(readFileSync(fixturePath('empirical', 'docs-fixture-2026-05-09', 'zones-list.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
    const fetcher: FetchLike = async () => response(200, zonesPayload);
    const result = await adoptExistingZone(fetcher, 'token', 'acct-1', 'example-fixture.com', dohFake(
      {
        [CF_DOH]: { kind: 'addresses', addresses: ['x.ns.other-dns.com.', 'y.ns.other-dns.com.'] },
        [GOOGLE_DOH]: { kind: 'addresses', addresses: ['a.ns.cloudflare.com.', 'b.ns.cloudflare.com.'] }
      },
      { [GOOGLE_DOH]: 50 }
    ));
    assert(result.ok, 'a slower matching resolver still passes the check');
    if (!result.ok) return;
    assert(result.value.propagation.attempts.length === 2, 'both resolver attempts are recorded');
  }));

  const satelliteConfig = (overrides: SatelliteNetworkConfig['per_site_overrides']): SatelliteNetworkConfig => ({
    _schema_version: '0.6.0',
    network_id: 'net-fixture',
    client: { industry: 'roofing' },
    geography: { region: 'AZ', country: 'US' },
    strategy: { audit_evidence_ttl_days: 30 },
    sites: [
      { site_id: 'site-1', site_type: 'partner_business', target_city: 'Phoenix', domain: { mode: 'new', preferred_name: 'site-one.example' } },
      { site_id: 'site-2', site_type: 'local_qa', target_city: 'Tucson', domain: { mode: 'new', preferred_name: 'site-two.example' } }
    ],
    per_site_overrides: overrides
  });

  results.push(await pass('effectiveSiteDomain returns the site domain when no override exists', () => {
    const domain = effectiveSiteDomain(satelliteConfig([]), 'site-1');
    assert(domain.mode === 'new' && domain.preferred_name === 'site-one.example', 'site domain should pass through');
  }));

  results.push(await pass('effectiveSiteDomain applies the per-site domain override', () => {
    const domain = effectiveSiteDomain(satelliteConfig([{ site_id: 'site-2', overrides: { domain: { mode: 'existing', preferred_name: 'adopted.example' } } }]), 'site-2');
    assert(domain.mode === 'existing' && domain.preferred_name === 'adopted.example', 'override domain should replace the site domain');
    const untouched = effectiveSiteDomain(satelliteConfig([{ site_id: 'site-2', overrides: { domain: { mode: 'existing', preferred_name: 'adopted.example' } } }]), 'site-1');
    assert(untouched.mode === 'new' && untouched.preferred_name === 'site-one.example', 'other sites keep their own domain');
  }));

  results.push(expectHalt('effectiveSiteDomain halts typed on an unknown site', 'SATELLITE_SITE_NOT_FOUND', () => {
    effectiveSiteDomain(satelliteConfig([]), 'site-9');
  }));

  results.push(await pass('stableJson preserves nested keys', () => {
    const json = stableJson({ b: { d: 1, c: 2 }, a: 3 });
    assert(json.includes('"c": 2') && json.indexOf('"a"') < json.indexOf('"b"'), 'nested keys preserved and top-level sorted');
  }));

  return results;
}

let failed: CaseResult[] = [];
try {
  const results = await run();
  failed = results.filter((result) => result.status === 'fail');
  for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}`);
} finally {
  rmSync(tempRoot, { recursive: true, force: true });
}
if (failed.length > 0) throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
