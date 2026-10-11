#!/usr/bin/env bun

import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  AccountSemaphore,
  DomainPurchaseHalt,
  adoptExistingZone,
  aggregatePreflight,
  assertAvailabilityStillRegistrable,
  buildAdoptionPurchaseLog,
  buildBrowserCoreAutomationPlan,
  buildOperatorReadinessReport,
  buildApprovalMatrix,
  buildSmokeTestGate,
  canonicalHostname,
  classifyCloudflareError,
  cfApiRequestWithRetry,
  fetchPublicHomepageWithCertRetry,
  deriveIdempotencyKey,
  effectiveSiteDomain,
  enforceSpendCaps,
  extractHomepageLinks,
  filterNoiseDomains,
  fixturePath,
  generateSlugCandidates,
  HALT_CODES,
  haltWithRename,
  inferAccountLabel,
  registrationRequestWithLookupRetry,
  parseZonesList,
  prefilterAvailability,
  resolveZoneBranch,
  stableJson,
  validateCandidateFormat,
  validateTerminalPurchaseLog,
  writeAtomic,
  writePurchaseIndex,
  writeTerminalPurchaseState
} from '../libraries/domain-purchase-core';
import type { AvailabilityResult, PurchaseSelection } from '../src/generated/domain-purchase-types';
import type { FetchLike, FetchLikeResponse, ResolveNs } from '../libraries/domain-purchase-core';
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

function availability(name: string, registrable: boolean, premium: boolean, cost: number): AvailabilityResult {
  return {
    name,
    registrable,
    premium,
    reason: registrable ? null : 'taken',
    pricing: { registration_cost: cost, renewal_cost: cost, currency: 'USD' }
  };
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

function reset(): void {
  rmSync(tempRoot, { recursive: true, force: true });
  mkdirSync(tempRoot, { recursive: true });
}

async function run(): Promise<CaseResult[]> {
  reset();
  const results: CaseResult[] = [];

  results.push(await pass('idempotency key is deterministic and scoped', () => {
    const first = deriveIdempotencyKey('net-1', 'site-1', 'example.com', 'registration');
    const second = deriveIdempotencyKey('net-1', 'site-1', 'example.com', 'registration');
    const third = deriveIdempotencyKey('net-1', 'site-1', 'example.com', 'zone');
    assert(first === second, 'same inputs should produce same key');
    assert(first !== third, 'different scope should produce different key');
    assert(first.length === 16, 'key should be 16 chars');
  }));

  results.push(await pass('candidate generation is bounded and deterministic', () => {
    const input = {
      network_id: 'net-1',
      site_id: 'site-1',
      business_name: 'Acme Plumbing',
      city: 'Zagreb',
      tlds: ['com', 'net'],
      partial_terms: ['guide', 'local', 'advisor'],
      branded_suffixes: ['studio', 'works', 'signal'],
      include_partial: true
    };
    const candidates = generateSlugCandidates(input);
    assert(candidates.length >= 10 && candidates.length <= 15, 'candidate count should be within planning bounds');
    assert(candidates[0].domain === 'acme-plumbing.com', 'first exact candidate should be deterministic');
  }));

  results.push(await pass('candidate format rejects invalid names before approval', () => {
    assert(validateCandidateFormat('acme-plumbing.com', ['com']).ok, 'valid domain expected');
    assert(!validateCandidateFormat('bad--name.com', ['com']).ok, 'double hyphen rejected');
    assert(!validateCandidateFormat('1234.com', ['com']).ok, 'all numeric rejected');
    assert(!validateCandidateFormat('acme.unknown', ['com']).ok, 'unsupported tld rejected');
  }));

  results.push(await pass('premium candidates are manual only by default', () => {
    const filtered = prefilterAvailability([
      availability('plain.com', true, false, 12),
      availability('premium.com', true, true, 900),
      availability('taken.com', false, false, 0)
    ], false);
    assert(filtered.approved.length === 1, 'only plain registrable candidate approved');
    assert(filtered.filtered.some((item) => item.reason === 'premium_manual_only'), 'premium reason recorded');
    assert(filtered.filtered.some((item) => item.reason === 'taken'), 'unavailable reason recorded');
  }));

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

  results.push(await pass('semaphore emits quota halt instead of overbooking account', () => {
    const semaphore = new AccountSemaphore(1);
    const release = semaphore.acquire('acct-1');
    assert(release.ok, 'first acquisition should pass');
    const blocked = semaphore.acquire('acct-1');
    assert(!blocked.ok && blocked.error.code === 'CF_HOSTING_ACCOUNT_QUOTA_EXHAUSTED', 'second acquisition should halt');
    release.value();
    assert(semaphore.acquire('acct-1').ok, 'released account can acquire again');
  }));

  results.push(await pass('multi-account preflight aggregates every failure before halting', () => {
    const result = aggregatePreflight([
      { account_id: 'acct-1', ok: true, failures: [] },
      { account_id: 'acct-2', ok: false, failures: ['CF_REGISTRAR_NOT_ENROLLED'] },
      { account_id: 'acct-3', ok: false, failures: ['WHOIS_PRIVACY_NOT_ENABLED'] }
    ]);
    assert(!result.ok && result.error.code === 'MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE', 'partial preflight should halt whole network');
    assert(!result.ok && result.error.context.failed_account_count === 2, 'all failed accounts should be counted');
  }));

  results.push(await pass('operator readiness report aggregates minimum beginner setup', () => {
    const report = buildOperatorReadinessReport({
      project_id: 'net-1',
      hosting_accounts: [
        { label: 'alpha', account_id: 'acct-1', token_env: 'CF_TOKEN_ALPHA' },
        { label: 'bravo', account_id: '', token_env: 'CF_TOKEN_BRAVO' }
      ],
      manual_confirmations: [
        { key: 'registrar_enrolled', confirmed: true },
        { key: 'registrar_tos_accepted', confirmed: false },
        { key: 'payment_method_attached', confirmed: false },
        { key: 'whois_privacy_checked', confirmed: false }
      ]
    }, { CF_TOKEN_ALPHA: 'secret' });
    assert(report.status === 'needs_operator_setup', 'missing account/env setup should block live checks');
    assert(!report.safe_to_run_non_billable, 'non-billable checks need every token env present');
    assert(report.operator_manual_actions.some((action) => action.includes('bravo: Add the Cloudflare account id')), 'account id action should be beginner-readable');
    assert(report.operator_manual_actions.some((action) => action.includes('Accept Cloudflare Registrar terms')), 'manual-only confirmation should be listed');
  }));

  results.push(await pass('operator readiness separates non-billable readiness from billable gate readiness', () => {
    const nonBillable = buildOperatorReadinessReport({
      project_id: 'net-1',
      hosting_accounts: [{ label: 'alpha', account_id: 'acct-1', token_env: 'CF_TOKEN_ALPHA' }],
      manual_confirmations: [
        { key: 'registrar_enrolled', confirmed: true },
        { key: 'registrar_tos_accepted', confirmed: false },
        { key: 'payment_method_attached', confirmed: false },
        { key: 'whois_privacy_checked', confirmed: false }
      ]
    }, { CF_TOKEN_ALPHA: 'secret' });
    const billable = buildOperatorReadinessReport({
      ...nonBillable,
      hosting_accounts: [{ label: 'alpha', account_id: 'acct-1', token_env: 'CF_TOKEN_ALPHA' }],
      manual_confirmations: [
        { key: 'registrar_enrolled', confirmed: true },
        { key: 'registrar_tos_accepted', confirmed: true },
        { key: 'payment_method_attached', confirmed: true },
        { key: 'whois_privacy_checked', confirmed: true }
      ]
    }, { CF_TOKEN_ALPHA: 'secret' });
    assert(nonBillable.status === 'ready_for_non_billable', 'token-ready project can run non-billable checks');
    assert(!nonBillable.safe_to_show_billable_gate, 'human-only confirmations block billable gate');
    assert(billable.status === 'ready_for_billable_gate', 'confirmed project can show paid gate');
    assert(billable.safe_to_run_non_billable && billable.safe_to_show_billable_gate, 'ready project should expose both gates');
  }));

  results.push(await pass('smoke-test gate blocks registration until explicit approval under cost cap', () => {
    const blocked = buildSmokeTestGate({
      domain: 'fixture-test-123.com',
      account_label: 'alpha',
      account_id: 'acct-1',
      expected_cost: 12,
      currency: 'USD',
      expected_duration_minutes: 10,
      max_approved_cost: 20,
      approved: false
    });
    const overCap = buildSmokeTestGate({ ...blocked, approved: true, expected_cost: 25, max_approved_cost: 20 });
    const approved = buildSmokeTestGate({ ...blocked, approved: true });
    assert(blocked.status === 'blocked_pending_operator_approval' && !blocked.safe_to_register, 'unapproved gate blocks POST');
    assert(overCap.status === 'blocked_over_cost_cap' && !overCap.safe_to_register, 'cost cap blocks POST');
    assert(approved.status === 'approved' && approved.safe_to_register, 'explicit approval under cap permits POST');
  }));

  results.push(await pass('blepsis automation plan keeps operator oversight boundaries explicit', () => {
    const missing = buildBrowserCoreAutomationPlan({
      blepsis_available: false,
      operator_browser_session_available: false,
      dashboard_actions: ['registrar_tos_accepted', 'payment_method_attached']
    });
    const ready = buildBrowserCoreAutomationPlan({
      blepsis_available: true,
      operator_browser_session_available: true,
      dashboard_actions: ['registrar_tos_accepted', 'payment_method_attached']
    });
    assert(missing.status === 'needs_blepsis_install', 'missing blepsis should be explicit');
    assert(ready.status === 'ready_for_guided_dashboard_automation', 'available browser session should enable guided automation');
    assert(ready.framework_entrypoint === 'connectors/browser-automation', 'framework connector should be the entrypoint');
    assert(ready.proving_path === 'dry_run_then_project_recipe_then_candidate_pack', 'browser automation should follow the framework proving ladder');
    assert(ready.canonical_operations.includes('snapshot') && ready.canonical_operations.includes('click'), 'canonical browser operations should be listed');
    assert(ready.hard_boundaries.some((boundary) => boundary.includes('legal terms')), 'legal acceptance boundary should remain explicit');
    assert(ready.hard_boundaries.some((boundary) => boundary.includes('billable registration POST')), 'paid POST boundary should remain explicit');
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
      'MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE',
      'HOSTING_ACCOUNT_LOCKED_BY_OTHER_NETWORK',
      'DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE',
      'NETWORK_TOTAL_SPEND_CAP_EXCEEDED',
      'DOMAIN_REGISTRAR_HOLD_PERSISTS',
      'NO_VIABLE_CANDIDATES_FOR_SITE',
      'OPERATOR_SUPPLIED_CANDIDATES_SCHEMA_INVALID',
      'EMPIRICAL_VERIFICATION_ACCOUNT_MISMATCH',
      'CF_REGISTRAR_OUTAGE',
      'CF_REGISTRATION_REJECTED',
      'CF_REGISTRATION_NETWORK_FAILURE',
      'PROJECT_MONEY_SITE_REQUIRED',
      'POST_PURCHASE_VALIDATION_FAILED',
      'CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT',
      'CF_ZONE_NOT_ACTIVE',
      'CF_ZONE_DELEGATION_MISMATCH'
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

  results.push(expectHalt('halt utility renames forensic domain directory and releases lock', 'TEST_HALT', () => {
    const domainDir = join(tempRoot, '08-domain');
    const lockPath = join(tempRoot, 'cf-account-acct-1.lock');
    mkdirSync(domainDir, { recursive: true });
    writeAtomic(lockPath, 'locked');
    haltWithRename(domainDir, [lockPath], 'TEST_HALT', 'test halt', { account_id: 'acct-1' });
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

  results.push(await pass('pre-registration recheck halts if approved domain is no longer registrable', () => {
    const ok = assertAvailabilityStillRegistrable('fixture.com', [availability('fixture.com', true, false, 12)]);
    const flipped = assertAvailabilityStillRegistrable('fixture.com', [availability('fixture.com', false, false, 0)]);
    assert(ok.ok, 'available approved domain should pass');
    assert(!flipped.ok && flipped.error.code === 'DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE', 'unavailable approved domain should halt');
  }));

  results.push(await pass('registration network error performs lookup before retry', async () => {
    let calls = 0;
    const result = await registrationRequestWithLookupRetry(async (url) => {
      calls += 1;
      if (url.includes('/registrar/registrations') && calls === 1) throw new Error('ECONNRESET');
      return response(200, { result: [{ domain_name: 'fixture.com' }] });
    }, 'token', 'acct-1', 'fixture.com', '/accounts/acct-1/registrar/registrations', { method: 'POST' }, { maxRetries: 1, initialBackoffSeconds: 1, sleep: async () => {} });
    assert(result.ok && 'found' in result.value && result.value.found, 'lookup should detect existing registration after network error');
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

  results.push(await pass('adoption verifies an active delegated zone and persists a terminal purchase log', async () => {
    const zonesPayload = JSON.parse(readFileSync(fixturePath('empirical', 'docs-fixture-2026-05-09', 'zones-list.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
    const fetcher: FetchLike = async () => response(200, zonesPayload);
    const resolveNs: ResolveNs = async () => ['a.ns.cloudflare.com', 'b.ns.cloudflare.com'];
    const adopted = await adoptExistingZone(fetcher, 'token', 'acct-1', 'example-fixture.com', resolveNs);
    assert(adopted.ok, 'active zone with matching delegation should adopt');
    if (!adopted.ok) return;
    assert(adopted.value.propagation.all_resolved === true, 'propagation should report all_resolved');
    const purchaseLog = buildAdoptionPurchaseLog({
      purchase_run_id: 'run-adopt-1',
      network_id: 'net-1',
      site_id: 'site-1',
      domain: 'example-fixture.com',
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
    const result = await adoptExistingZone(fetcher, 'token', 'acct-1', 'missing-fixture.com', async () => ['a.ns.cloudflare.com']);
    assert(!result.ok && result.error.code === 'CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT', 'absent zone should halt not-found');
  }));

  results.push(await pass('adoption halts when the zone is not active', async () => {
    const zonesPayload = JSON.parse(readFileSync(fixturePath('empirical', 'docs-fixture-2026-05-09', 'zones-list.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
    const pendingPayload = { ...zonesPayload, result: zonesPayload.result.map((zone) => ({ ...zone, status: 'pending' })) };
    const fetcher: FetchLike = async () => response(200, pendingPayload);
    const result = await adoptExistingZone(fetcher, 'token', 'acct-1', 'example-fixture.com', async () => ['a.ns.cloudflare.com', 'b.ns.cloudflare.com']);
    assert(!result.ok && result.error.code === 'CF_ZONE_NOT_ACTIVE', 'pending zone should halt not-active');
  }));

  results.push(await pass('adoption halts when resolved nameservers do not match the zone', async () => {
    const zonesPayload = JSON.parse(readFileSync(fixturePath('empirical', 'docs-fixture-2026-05-09', 'zones-list.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
    const fetcher: FetchLike = async () => response(200, zonesPayload);
    const result = await adoptExistingZone(fetcher, 'token', 'acct-1', 'example-fixture.com', async () => ['x.ns.other-dns.com', 'y.ns.other-dns.com']);
    assert(!result.ok && result.error.code === 'CF_ZONE_DELEGATION_MISMATCH', 'mismatched delegation should halt');
  }));

  results.push(await pass('adoption treats unresolvable nameservers as a delegation mismatch', async () => {
    const zonesPayload = JSON.parse(readFileSync(fixturePath('empirical', 'docs-fixture-2026-05-09', 'zones-list.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
    const fetcher: FetchLike = async () => response(200, zonesPayload);
    const result = await adoptExistingZone(fetcher, 'token', 'acct-1', 'example-fixture.com', async () => { throw new Error('ENOTFOUND'); });
    assert(!result.ok && result.error.code === 'CF_ZONE_DELEGATION_MISMATCH', 'unresolvable NS should halt as mismatch');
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
