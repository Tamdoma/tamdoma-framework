// purchase-command criterion tests: parser boundary (criterion 1), script
// boundary over fixture networks (criteria 2-5), and removed-surface checks
// (criterion 6). Registrar replies are replayed from test/fixtures/recorded/;
// negative inputs are hand-written per the Cloudflare OpenAPI (design C6).

import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'bun:test';
import { readLogFacts } from '../../../hooks/infrastructure/log-facts';
import { removeFrontmatter } from '../../../hooks/infrastructure/frontmatter-utils';
import type { SiteOutcome } from '../libraries/domain-purchase-core';
import {
  DomainPurchaseHalt,
  assertPlannedDomainRegistrable,
  parseDomainCheckDomains,
  type FetchLike,
  type FetchLikeResponse,
} from '../libraries/domain-purchase-core';
import {
  checkEarlyDomains,
  type EarlyCheckInput,
  type EarlyCheckProblem,
  type EarlyCheckResult,
} from '../libraries/early-check';
import { runPurchase } from '../scripts/purchase-domains';
import type { NetworkLedger, PurchaseApproval, SatelliteNetworkConfig, SiteLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const NETWORK_ID = 'purchase-command-2026-11';
const NOW = '2026-11-12T00:00:00.000Z';
const FIXTURES = join(__dirname, 'fixtures', 'recorded');
const REPO_ROOT = join(__dirname, '..', '..', '..', '..');

const recorded = (name: string): unknown => JSON.parse(readFileSync(join(FIXTURES, name), 'utf8')) as unknown;

function response(status: number, body: unknown): FetchLikeResponse {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => typeof body === 'string' ? body : JSON.stringify(body),
    json: async () => body,
    headers: { get: () => null }
  };
}

const domainCheckFor = (name: string, overrides: Record<string, unknown> = {}): unknown => ({
  result: { domains: [{ name, registrable: true, tier: 'standard', pricing: { currency: 'USD', registration_cost: '11.17', renewal_cost: '11.17' }, ...overrides }] },
  success: true
});

// The preflight batches every uncovered new-mode name into one domain-check
// POST; a reply that names fewer than the batch is could_not_verify for the
// rest, so the stub's default route covers all of them.
const domainCheckForAll = (names: string[], overrides: Record<string, unknown> = {}): unknown => ({
  result: { domains: names.map((name) => ({ name, registrable: true, tier: 'standard', pricing: { currency: 'USD', registration_cost: '11.17', renewal_cost: '11.17' }, ...overrides })) },
  success: true
});

const statusSucceededFor = (name: string): unknown => {
  const envelope = recorded('registration-status-succeeded.json') as { result: { context: { domain_name: string } } };
  envelope.result.context.domain_name = name;
  return envelope;
};

const statusWith = (state: string, name: string, extra: Record<string, unknown> = {}): unknown => ({
  errors: [], messages: [], success: true,
  result: { completed: false, context: { domain_name: name, ...extra }, error: null, state }
});

interface CallLog { url: string; method: string; body?: string }

type StubReply = { status: number; body: unknown } | { throw: string };

function registrarStub(routes: { check?: (names: string[]) => StubReply; post?: (body: { domain_name: string; auto_renew?: boolean }) => StubReply; status?: (domain: string, count: number) => StubReply }): { fetcher: FetchLike; calls: CallLog[] } {
  const calls: CallLog[] = [];
  const statusCounts = new Map<string, number>();
  const fetcher: FetchLike = async (url, init) => {
    const method = init.method ?? 'GET';
    calls.push({ url, method, body: typeof init.body === 'string' ? init.body : undefined });
    let reply: StubReply;
    if (url.includes('/registrar/domain-check')) {
      const body = JSON.parse(String(init.body)) as { domains: string[] };
      reply = routes.check ? routes.check(body.domains) : { status: 200, body: domainCheckForAll(body.domains) };
    } else if (url.includes('/registrar/registrations') && method === 'POST') {
      const body = JSON.parse(String(init.body)) as { domain_name: string; auto_renew?: boolean };
      reply = routes.post ? routes.post(body) : { status: 202, body: { success: true, result: { id: 'reg-fixture' } } };
    } else if (url.includes('/registration-status')) {
      const domain = decodeURIComponent(url.split('/registrations/')[1].split('/registration-status')[0]);
      const count = (statusCounts.get(domain) ?? 0) + 1;
      statusCounts.set(domain, count);
      reply = routes.status ? routes.status(domain, count) : { status: 200, body: statusSucceededFor(domain) };
    } else {
      reply = { status: 404, body: { success: false, errors: [{ code: 404, message: 'unmatched ' + url }] } };
    }
    if ('throw' in reply) throw new Error(reply.throw);
    return response(reply.status, reply.body);
  };
  return { fetcher, calls };
}

interface FixtureSite {
  siteId: string;
  mode: 'new' | 'existing';
  state: string;
  domainStatus: 'planned' | 'purchased' | 'configured';
}

interface FixtureNet {
  root: string;
  networkRoot: string;
  configPath: string;
  ledgerPath: string;
  ledger: NetworkLedger;
  approval: PurchaseApproval;
}

const siteDomain = (siteId: string): string => `${siteId}.fixture-2026.com`;

function siteRow(site: FixtureSite): SiteLedger {
  return {
    site_id: site.siteId,
    site_type: 'info_or_blog',
    current_state: site.state,
    artifact_root: `seo/satellite-network/${NETWORK_ID}/${site.siteId}`,
    domain: { mode: site.mode, name: siteDomain(site.siteId), status: site.domainStatus },
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: NOW
  };
}

function makeNetwork(sites: FixtureSite[], options: { accountOf?: (siteId: string) => string; approvalSites?: string[]; approval?: Partial<PurchaseApproval>; schemaVersion?: string; noApproval?: boolean } = {}): FixtureNet {
  const root = mkdtempSync(join(tmpdir(), 'purchase-command-'));
  const networkRoot = join(root, 'network');
  // pickHostingAccount round-robins unlabeled sites across the pool in
  // order: site-1, site-3 ... -> acct-a; site-2, site-4 ... -> acct-b. The
  // recorded approval must match the same derivation.
  const accountOf = options.accountOf ?? ((siteId: string) => (Number(siteId.split('-').pop()) % 2 === 0 ? 'acct-b' : 'acct-a'));
  // A 0.6.0-valid config like the deploy fixtures: read from the fixture
  // control file so schema-required fields stay honest.
  const control = readFileSync(join(REPO_ROOT, '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'), 'utf8');
  const config = JSON.parse(control) as SatelliteNetworkConfig & { sites: Array<Record<string, unknown>>; infrastructure: Record<string, unknown>; per_site_overrides: unknown[] };
  config.network_id = NETWORK_ID;
  config.sites = sites.map((site) => ({
    site_id: site.siteId,
    site_type: 'info_or_blog',
    working_title: site.siteId,
    persona_angle: site.siteId + ' fixture angle',
    target_city: 'Tucson',
    target_keywords: [site.siteId + ' keyword'],
    domain: { mode: site.mode, preferred_name: siteDomain(site.siteId) }
  }));
  config.infrastructure = {
    ...config.infrastructure,
    cf_hosting_pool: [
      { cf_hosting_label: 'pool-a', account_id: 'acct-a', account_id_env: 'CF_A_ID', api_token_env: 'CF_A_TOKEN' },
      { cf_hosting_label: 'pool-b', account_id: 'acct-b', account_id_env: 'CF_B_ID', api_token_env: 'CF_B_TOKEN' }
    ],
    cf_deploy_rotation_strategy: 'round_robin'
  };
  config.per_site_overrides = [];
  const approval: PurchaseApproval = {
    gate_handoff_id: 'gate-fixture-1',
    approved_at: NOW,
    currency: 'USD',
    max_network_spend: 100,
    max_account_spend: 60,
    sites: sites
      .filter((site) => options.approvalSites === undefined || options.approvalSites.includes(site.siteId))
      .map((site) => ({ site_id: site.siteId, name: siteDomain(site.siteId), mode: site.mode, account_id: accountOf(site.siteId) })),
    ...(options.approval ?? {})
  };
  const ledger: NetworkLedger = {
    _schema_version: options.schemaVersion ?? '0.4.0',
    network_id: NETWORK_ID,
    config_hash: 'fixture-hash',
    current_state: 'approved',
    created_at: NOW,
    updated_at: NOW,
    sites: sites.map(siteRow),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    ...(options.noApproval ? {} : { purchase_approval: approval })
  } as unknown as NetworkLedger;
  const configPath = join(networkRoot, 'satellite-network-config.json');
  const ledgerPath = join(networkRoot, 'ledger.json');
  mkdirSync(networkRoot, { recursive: true });
  writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
  writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
  for (const site of sites) {
    mkdirSync(join(networkRoot, site.siteId, '08-domain'), { recursive: true });
  }
  return { root, networkRoot, configPath, ledgerPath, ledger, approval };
}

function purchaseLog(net: FixtureNet, siteId: string, over: Record<string, unknown>, dirName = '08-domain', file = 'purchase_log.json'): string {
  const log = {
    _schema_version: '1.0.0',
    _purchase_run_id: 'run-fixture-1',
    network_id: NETWORK_ID,
    site_id: siteId,
    domain: siteDomain(siteId),
    cf_assigned_hosting_account_id: 'acct-a',
    slug_type: 'operator-supplied',
    status: 'registered',
    phase_log: [{ phase: 'register', status: 'completed', timestamp: NOW }],
    ...over
  };
  const filePath = join(net.networkRoot, siteId, dirName, file);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(log, null, 2) + '\n');
  return filePath;
}

const readJson = (path: string): Record<string, unknown> => JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;

const logPath = (net: FixtureNet, siteId: string): string => join(net.networkRoot, siteId, '08-domain', 'purchase_log.json');

const ledgerSite = (net: FixtureNet, siteId: string): SiteLedger => (readJson(net.ledgerPath) as unknown as NetworkLedger).sites.find((site) => site.site_id === siteId) as SiteLedger;

type EarlyCheckFn = (input: EarlyCheckInput) => Promise<EarlyCheckResult>;

interface RunStub { fetcher: FetchLike; earlyCheck?: EarlyCheckFn }

// The preflight-before-spend seam: existing cases keep their result by
// defaulting to an empty verified list (no extra calls, prior spend alone is
// totals-checked); the PB tests inject the real checkEarlyDomains or a
// problem stub through the same option.
const defaultEarlyCheck: EarlyCheckFn = async () => ({ ok: true, verified: [], problems: [] });

const realEarlyCheck = (stub: { fetcher: FetchLike }): EarlyCheckFn =>
  (input) => checkEarlyDomains(input, { fetcher: stub.fetcher, readToken: () => ({ ok: true, value: 'fixture-token' }) });

async function run(net: FixtureNet, stub: RunStub, siteId?: string): Promise<{ ok: true; unready: string[] }> {
  return runPurchase({
    configPath: net.configPath,
    ledgerPath: net.ledgerPath,
    networkRoot: net.networkRoot,
    siteId,
    fetcher: stub.fetcher,
    earlyCheck: stub.earlyCheck ?? defaultEarlyCheck,
    resolveToken: async () => 'fixture-token',
    sleep: async () => {},
    now: () => NOW
  });
}

// runHalt asserts the run's own thrown code. Run-scoped halts stop the run
// and surface directly; site-scoped halts are recorded per site and surface
// through the NETWORK_INCOMPLETE aggregate, which siteHalts recovers.
async function runHalt(net: FixtureNet, stub: RunStub, code: string, siteId?: string): Promise<DomainPurchaseHalt> {
  try {
    await run(net, stub, siteId);
  } catch (error) {
    expect(error).toBeInstanceOf(DomainPurchaseHalt);
    const halt = error as DomainPurchaseHalt;
    expect(halt.code).toBe(code);
    return halt;
  }
  throw new Error('expected halt ' + code);
}

function siteHalts(halt: DomainPurchaseHalt): Record<string, string> {
  return (halt.site_outcomes ?? []).reduce<Record<string, string>>((acc, outcome) => {
    if (outcome.result === 'failed') acc[outcome.site_id] = outcome.code ?? 'UNKNOWN';
    return acc;
  }, {});
}

async function runSiteHalt(net: FixtureNet, stub: { fetcher: FetchLike }, siteId: string, code: string, inputSiteId?: string): Promise<DomainPurchaseHalt> {
  const halt = await runHalt(net, stub, 'NETWORK_INCOMPLETE', inputSiteId);
  expect(siteHalts(halt)[siteId]).toBe(code);
  return halt;
}

const registrationPosts = (calls: CallLog[]): CallLog[] => calls.filter((call) => call.method === 'POST' && call.url.includes('/registrar/registrations'));

// ---------- criterion 1: domain-check reader and registrable step ----------

test('C1: recorded available reply reports registrable at 1117 cents USD', () => {
  const domains = parseDomainCheckDomains(recorded('domain-check-available.json'));
  expect(domains.length).toBe(1);
  expect(domains[0].name).toBe('fixture-available-2026.com');
  expect(domains[0].registrable).toBe(true);
  expect(domains[0].tier).toBe('standard');
  const quote = assertPlannedDomainRegistrable('site-1', domains[0], 'USD');
  expect(quote.ok).toBe(true);
  if (quote.ok) {
    expect(quote.value.registration_cost_cents).toBe(1117);
    expect(quote.value.currency).toBe('USD');
    expect(quote.value.registration_cost).toBeCloseTo(11.17, 2);
  }
});

test('C1: recorded taken reply is not registrable', () => {
  const domains = parseDomainCheckDomains(recorded('domain-check-taken.json'));
  const quote = assertPlannedDomainRegistrable('site-1', domains[0], 'USD');
  expect(quote.ok).toBe(false);
  if (!quote.ok) expect(quote.error.code).toBe('PLANNED_DOMAIN_UNAVAILABLE');
});

test('C1: envelope without result.domains[] halts CF_REPLY_UNREADABLE', () => {
  for (const payload of [{ success: true, result: [] }, { success: true }, { result: { domains: 'nope' } }, null, 'x']) {
    expect(() => parseDomainCheckDomains(payload)).toThrowError(/CF_REPLY_UNREADABLE/);
  }
});

test('C1: non-finite or non-positive prices halt as unpriced', () => {
  for (const cost of ['not-a-price', '0', '-3.50', null]) {
    const quote = assertPlannedDomainRegistrable('site-1', parseDomainCheckDomains(domainCheckFor('fixture.com', { pricing: { currency: 'USD', registration_cost: cost, renewal_cost: cost } }))[0], 'USD');
    expect(quote.ok).toBe(false);
    if (!quote.ok) expect(quote.error.code).toBe('PLANNED_DOMAIN_UNAVAILABLE');
  }
  const missing = parseDomainCheckDomains(domainCheckFor('fixture.com', { pricing: undefined }))[0];
  const noPricing = assertPlannedDomainRegistrable('site-1', missing, 'USD');
  expect(noPricing.ok).toBe(false);
});

test('C1: a tier other than "standard" is not purchasable', () => {
  for (const tier of ['premium', 'other']) {
    const quote = assertPlannedDomainRegistrable('site-1', parseDomainCheckDomains(domainCheckFor('fixture.com', { tier }))[0], 'USD');
    expect(quote.ok).toBe(false);
    if (!quote.ok) expect(quote.error.code).toBe('PLANNED_DOMAIN_UNAVAILABLE');
  }
  const noTier = assertPlannedDomainRegistrable('site-1', parseDomainCheckDomains(domainCheckFor('fixture.com', { tier: undefined }))[0], 'USD');
  expect(noTier.ok).toBe(false);
});

test('C1: quoted currency other than the expected halts CF_BILLING_CURRENCY_MISMATCH', () => {
  const domains = parseDomainCheckDomains(domainCheckFor('fixture.com', { pricing: { currency: 'EUR', registration_cost: '9.00', renewal_cost: '9.00' } }));
  const quote = assertPlannedDomainRegistrable('site-1', domains[0], 'USD');
  expect(quote.ok).toBe(false);
  if (!quote.ok) expect(quote.error.code).toBe('CF_BILLING_CURRENCY_MISMATCH');
});

// ---------- criterion 2: run buys only approved pending new-mode sites ----

test('C2: one pending new-mode site is bought through the recorded replies', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    const stub = registrarStub({});
    const outcome = await run(net, stub);
    expect(outcome.ok).toBe(true);
    const calls = stub.calls;
    expect(calls.some((call) => call.url.includes('/registrar/domain-check'))).toBe(true);
    expect(registrationPosts(calls).length).toBe(1);
    const postIndex = calls.findIndex((call) => call.method === 'POST' && call.url.includes('/registrar/registrations'));
    const statusAfter = calls.slice(postIndex + 1).some((call) => call.url.includes('/registration-status'));
    expect(statusAfter).toBe(true);
    const log = readJson(logPath(net, 'site-1'));
    expect(log.status).toBe('registered');
    const site = ledgerSite(net, 'site-1');
    expect(site.domain?.status).toBe('purchased');
    expect(site.current_state).toBe('approved');
    const index = readJson(join(net.networkRoot, '09-network', 'purchase-index.json')) as { sites: Array<{ site_id: string; status: string }> };
    expect(index.sites.find((row) => row.site_id === 'site-1')?.status).toBe('pending');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C2: the registering write lands before that site\'s POST with the quoted cost', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    let observed: Record<string, unknown> | null = null;
    const stub = registrarStub({
      post: () => {
        observed = readJson(logPath(net, 'site-1'));
        return { status: 202, body: { success: true, result: { id: 'reg-fixture' } } };
      }
    });
    await run(net, stub);
    expect(observed).not.toBeNull();
    const before = observed as unknown as Record<string, unknown>;
    expect(before.status).toBe('registering');
    const approval = before.approval as Record<string, unknown>;
    expect(approval.registration_cost).toBeCloseTo(11.17, 2);
    expect(approval.currency).toBe('USD');
    expect(approval.approved_by).toBe('gate:gate-fixture-1');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C2: skipped surfaces get no Registrar call', async () => {
  const cases: { name: string; sites: FixtureSite[]; options?: Parameters<typeof makeNetwork>[1]; expectCode?: string; expectOk?: boolean }[] = [
    { name: 'already registered', sites: [{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }], expectOk: true },
    { name: 'existing mode only', sites: [{ siteId: 'site-1', mode: 'existing', state: 'approved', domainStatus: 'planned' }], expectOk: true },
    { name: 'outside approval', sites: [{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }], options: { approvalSites: [] }, expectCode: 'PURCHASE_APPROVAL_STALE' },
    { name: 'no pending', sites: [{ siteId: 'site-1', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }], options: { noApproval: true }, expectOk: true }
  ];
  for (const testCase of cases) {
    const net = makeNetwork(testCase.sites, testCase.options);
    try {
      if (testCase.name === 'already registered') {
        purchaseLog(net, 'site-1', { status: 'registered', approval: { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' } });
      }
      const stub = registrarStub({});
      if (testCase.expectCode) {
        await runHalt(net, stub, testCase.expectCode);
      } else {
        const outcome = await run(net, stub);
        expect<boolean>(outcome.ok).toBe(testCase.expectOk ?? true);
      }
      expect(stub.calls.length).toBe(0);
    } finally {
      rmSync(net.root, { recursive: true, force: true });
    }
  }
});

// ---------- criterion 3: caps summed across runs --------------------------

test('C3: prior non-failed logs over the cap halt before any POST', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' },
    { siteId: 'site-3', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' },
    { siteId: 'site-4', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }
  ]);
  try {
    purchaseLog(net, 'site-2', { status: 'registered', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 55, currency: 'USD' }, cf_assigned_hosting_account_id: 'acct-a' });
    purchaseLog(net, 'site-3', { status: 'domain_ready', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 40, currency: 'USD' }, zone: { branch: 'explicit', id: 'z', name_servers: [] }, cf_assigned_hosting_account_id: 'acct-b' });
    purchaseLog(net, 'site-3', { status: 'failed', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 999, currency: 'USD' }, cf_assigned_hosting_account_id: 'acct-a' }, '08-domain', 'superseded-old.json');
    purchaseLog(net, 'site-4', { status: 'domain_ready', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 12, currency: 'USD' }, zone: { branch: 'adopted', id: 'z', name_servers: [] }, cf_assigned_hosting_account_id: 'acct-a' }, '08-domain', 'superseded-counted.json');
    // 55 + 40 + 12 = 107 prior spend; the superseded failed log's 999 stays
    // out, so an implementation that counts it sees a different total.
    const stub = registrarStub({});
    await runHalt(net, stub, 'NETWORK_TOTAL_SPEND_CAP_EXCEEDED');
    expect(registrationPosts(stub.calls).length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C3: a cost-less non-adoption log halts PURCHASE_COST_UNKNOWN naming the file', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }
  ]);
  try {
    const file = purchaseLog(net, 'site-2', { status: 'registered' });
    const stub = registrarStub({});
    const halt = await runHalt(net, stub, 'PURCHASE_COST_UNKNOWN');
    expect(String(halt.context.file ?? halt.message)).toContain(file.split('/').slice(-2).join('/'));
    expect(registrationPosts(stub.calls).length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C3: a quoted currency other than the approval halts CF_BILLING_CURRENCY_MISMATCH', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }
  ]);
  try {
    purchaseLog(net, 'site-2', { status: 'registered', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 10, currency: 'EUR' } });
    const stub = registrarStub({});
    await runHalt(net, stub, 'CF_BILLING_CURRENCY_MISMATCH');
    expect(registrationPosts(stub.calls).length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C3: a superseded log alone changes allow to deny', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }
  ], { approval: { max_network_spend: 100, max_account_spend: 1000 } });
  try {
    // 88 + 11.17 = 99.17 fits; the superseded 12 is what pushes over 100.
    purchaseLog(net, 'site-2', { status: 'registered', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 88, currency: 'USD' }, cf_assigned_hosting_account_id: 'acct-a' });
    purchaseLog(net, 'site-2', { status: 'domain_ready', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 12, currency: 'USD' }, zone: { branch: 'explicit', id: 'z', name_servers: [] }, cf_assigned_hosting_account_id: 'acct-b' }, '08-domain', 'superseded-counted.json');
    const stub = registrarStub({});
    const halt = await runHalt(net, stub, 'NETWORK_TOTAL_SPEND_CAP_EXCEEDED');
    expect(String(halt.context.total_cost)).toContain('111.17');
    expect(registrationPosts(stub.calls).length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C3: a failed log alone changes allow to deny', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }
  ], { approval: { max_network_spend: 100, max_account_spend: 1000 } });
  try {
    // 88 + 11.17 = 99.17 fits only while the failed 50 stays excluded.
    purchaseLog(net, 'site-2', { status: 'registered', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 88, currency: 'USD' }, cf_assigned_hosting_account_id: 'acct-a' });
    purchaseLog(net, 'site-2', { status: 'failed', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 50, currency: 'USD' }, cf_assigned_hosting_account_id: 'acct-a' }, '08-domain', 'superseded-failed.json');
    const stub = registrarStub({});
    const outcome = await run(net, stub);
    expect(outcome.ok).toBe(true);
    expect(registrationPosts(stub.calls).length).toBe(1);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C3: the recorded account alone changes allow to deny', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }
  ], { approval: { max_network_spend: 1000, max_account_spend: 100 } });
  try {
    // Site-1 buys on acct-a; the 90 already sits on acct-a too, so the
    // breach exists only if spend is summed under its recorded account.
    purchaseLog(net, 'site-2', { status: 'registered', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 90, currency: 'USD' }, cf_assigned_hosting_account_id: 'acct-a' });
    const stub = registrarStub({});
    const halt = await runHalt(net, stub, 'NETWORK_TOTAL_SPEND_CAP_EXCEEDED');
    expect(halt.context.account_id).toBe('acct-a');
    expect(String(halt.context.account_cost)).toContain('101.17');
    expect(registrationPosts(stub.calls).length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

// ---------- criterion 4: reconcile from a registering log -----------------

test('C4: registering + recorded succeeded writes registered with no POST', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    purchaseLog(net, 'site-1', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' } });
    const stub = registrarStub({});
    await run(net, stub);
    expect(readJson(logPath(net, 'site-1')).status).toBe('registered');
    expect(registrationPosts(stub.calls).length).toBe(0);
    expect(ledgerSite(net, 'site-1').domain?.status).toBe('purchased');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C4: an uncompleted or differently named workflow never writes registered', async () => {
  const variants: Array<{ name: string; body: (domain: string) => unknown }> = [
    { name: 'completed:false with state succeeded', body: (domain) => statusWith('succeeded', domain, {}) },
    { name: 'context names another domain', body: (domain) => ({ errors: [], messages: [], success: true, result: { completed: true, context: { domain_name: 'other-2026.example' }, error: null, state: 'succeeded' } }) },
    { name: 'success:false envelope', body: (domain) => ({ errors: [{ code: 1, message: 'bad' }], messages: [], success: false, result: { completed: true, context: { domain_name: domain }, error: null, state: 'succeeded' } }) }
  ];
  for (const variant of variants) {
    const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
    try {
      purchaseLog(net, 'site-1', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' } });
      const stub = registrarStub({ status: (domain) => ({ status: 200, body: variant.body(domain) }) });
      await runSiteHalt(net, stub, 'site-1', 'CF_REGISTRATION_PENDING');
      expect(readJson(logPath(net, 'site-1')).status).toBe('registering');
      expect(registrationPosts(stub.calls).length).toBe(0);
    } finally {
      rmSync(net.root, { recursive: true, force: true });
    }
  }
});

test('C4: a domain_ready log ahead of the ledger writes purchased only, current_state stays', async () => {
  // C3/C7(c): the command's ledger write is domain.status: purchased;
  // current_state domain_ready is the route's write-site-state step.
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    purchaseLog(net, 'site-1', { status: 'domain_ready', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' }, zone: { branch: 'explicit', id: 'z-fixture', name_servers: ['a.ns.example', 'b.ns.example'] } });
    const stub = registrarStub({});
    await run(net, stub);
    expect(stub.calls.length).toBe(0);
    const site = ledgerSite(net, 'site-1');
    expect(site.domain?.status).toBe('purchased');
    expect(site.current_state).toBe('approved');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C4: unreadable, non-2xx and thrown status reads halt CF_REGISTRATION_PENDING keeping registering', async () => {
  const variants: StubReply[] = [
    { status: 404, body: { success: false, errors: [{ code: 404, message: 'not found' }] } },
    { status: 500, body: { success: false, errors: [{ message: 'outage' }] } },
    { status: 200, body: { success: true, result: { state: 'weird' } } },
    { status: 200, body: { not: 'an envelope' } },
    { throw: 'ECONNRESET' }
  ];
  for (const variant of variants) {
    const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
    try {
      purchaseLog(net, 'site-1', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' } });
      const stub = registrarStub({ status: () => variant });
      await runSiteHalt(net, stub, 'site-1', 'CF_REGISTRATION_PENDING');
      expect(readJson(logPath(net, 'site-1')).status).toBe('registering');
      expect(registrationPosts(stub.calls).length).toBe(0);
    } finally {
      rmSync(net.root, { recursive: true, force: true });
    }
  }
});

test('C4: workflow failed writes failed and reruns halt until superseded', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    purchaseLog(net, 'site-1', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' } });
    const stub = registrarStub({ status: (domain) => ({ status: 200, body: statusWith('failed', domain, { code: 'registrar-rejected' }) }) });
    // A workflow 'failed' read on reconcile is a fresh failure and now stops
    // the run (brief criterion 1); the rerun over the written 'failed' log
    // stays site-scoped inside NETWORK_INCOMPLETE.
    await runHalt(net, stub, 'CF_REGISTRATION_REJECTED');
    expect(readJson(logPath(net, 'site-1')).status).toBe('failed');
    await runSiteHalt(net, stub, 'site-1', 'CF_REGISTRATION_REJECTED');
    expect(registrationPosts(stub.calls).length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C4: poll exhaustion never writes registered', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    const stub = registrarStub({ status: (domain) => ({ status: 200, body: statusWith('in_progress', domain) }) });
    await runSiteHalt(net, stub, 'site-1', 'CF_REGISTRATION_PENDING');
    const log = readJson(logPath(net, 'site-1'));
    expect(log.status).toBe('registering');
    expect(registrationPosts(stub.calls).length).toBe(1);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C4: an action_required workflow halts naming the action', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    purchaseLog(net, 'site-1', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' } });
    const stub = registrarStub({ status: (domain) => ({ status: 200, body: statusWith('action_required', domain, { action: 'verify_registrant_contact' }) }) });
    const halt = await runSiteHalt(net, stub, 'site-1', 'CF_REGISTRATION_ACTION_REQUIRED');
    const outcome = (halt.site_outcomes ?? []).find((o) => o.site_id === 'site-1');
    expect(JSON.stringify(outcome?.context ?? {}) + (outcome?.message ?? '')).toContain('verify_registrant_contact');
    expect(readJson(logPath(net, 'site-1')).status).toBe('registering');
    expect(registrationPosts(stub.calls).length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C4: hand-edited registered log gets purchased with no call; schema failure names the file', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    // The design's hand-edit step sets status + approval.registration_cost,
    // so a legitimate hand-edited log carries the invoiced cost.
    purchaseLog(net, 'site-1', { status: 'registered', approval: { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' } });
    const stub = registrarStub({});
    await run(net, stub);
    expect(stub.calls.length).toBe(0);
    expect(ledgerSite(net, 'site-1').domain?.status).toBe('purchased');
    purchaseLog(net, 'site-1', { status: 'registered', domain: 7 });
    const halt = await runHalt(net, stub, 'PURCHASE_LOG_INVALID');
    expect(JSON.stringify(halt.context) + halt.message).toContain('purchase_log.json');
    expect(stub.calls.length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

// ---------- criterion 5: precondition halts -------------------------------

test('C5: log naming another domain or account halts PURCHASE_LOG_OCCUPIED', async () => {
  const foreign = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    purchaseLog(foreign, 'site-1', { status: 'registered', domain: 'other-domain.example', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' } });
    const stub = registrarStub({});
    await runHalt(foreign, stub, 'PURCHASE_LOG_OCCUPIED');
    expect(stub.calls.length).toBe(0);
  } finally {
    rmSync(foreign.root, { recursive: true, force: true });
  }
  const otherAccount = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    purchaseLog(otherAccount, 'site-1', { status: 'registering', cf_assigned_hosting_account_id: 'acct-other', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' } });
    const stub = registrarStub({});
    await runHalt(otherAccount, stub, 'PURCHASE_LOG_OCCUPIED');
    expect(stub.calls.length).toBe(0);
  } finally {
    rmSync(otherAccount.root, { recursive: true, force: true });
  }
});

test('C5: purchased ledger without a live log halts PURCHASE_LOG_MISSING', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }]);
  try {
    const stub = registrarStub({});
    await runHalt(net, stub, 'PURCHASE_LOG_MISSING');
    expect(stub.calls.length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C5: an existing lock file halts PURCHASE_LOCK_HELD', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    const lock = join(dirname(net.ledgerPath), 'purchase-domains.lock');
    writeFileSync(lock, JSON.stringify({ pid: 1, host: 'other-host', started_at: NOW }));
    const stub = registrarStub({});
    const halt = await runHalt(net, stub, 'PURCHASE_LOCK_HELD');
    expect(halt.message).toContain('other-host');
    expect(stub.calls.length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C5: a state that cannot reach domain_ready halts SATELLITE_ILLEGAL_SITE_TRANSITION', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'building', domainStatus: 'planned' }]);
  try {
    const stub = registrarStub({});
    await runHalt(net, stub, 'SATELLITE_ILLEGAL_SITE_TRANSITION');
    expect(stub.calls.length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C5: a 0.3.0 ledger halts naming its contract before any call', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }], { schemaVersion: '0.3.0' });
  try {
    const stub = registrarStub({});
    const halt = await runHalt(net, stub, 'PURCHASE_LEGACY_CONTRACT');
    expect(halt.message).toContain('0.3.0');
    expect(stub.calls.length).toBe(0);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C5: fresh-registration logs carry auto_renew_requested and approval.renewal_cost; returned and expiry are never written', async () => {
  const scenarios: Array<{ name: string; statusReply: (domain: string) => StubReply; expected: 'succeeded' | 'failed' | 'action_required' | 'timeout' }> = [
    { name: 'succeeded', statusReply: (domain) => ({ status: 200, body: statusSucceededFor(domain) }), expected: 'succeeded' },
    { name: 'failed', statusReply: (domain) => ({ status: 200, body: statusWith('failed', domain, { code: 'registrar-rejected' }) }), expected: 'failed' },
    { name: 'action_required', statusReply: (domain) => ({ status: 200, body: statusWith('action_required', domain, { action: 'verify' }) }), expected: 'action_required' },
    { name: 'timeout', statusReply: (domain) => ({ status: 200, body: statusWith('in_progress', domain) }), expected: 'timeout' }
  ];
  for (const scenario of scenarios) {
    const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
    try {
      let sentBody: { domain_name: string; auto_renew?: boolean } | null = null;
      const stub = registrarStub({
        check: ([domain]) => ({
          status: 200,
          body: domainCheckFor(domain, { pricing: { currency: 'USD', registration_cost: '11.17', renewal_cost: '19.95' } })
        }),
        post: (body) => { sentBody = body; return { status: 202, body: { success: true, result: { id: 'reg-fixture' } } }; },
        status: (domain) => scenario.statusReply(domain)
      });
      if (scenario.expected === 'succeeded') {
        await run(net, stub);
      } else {
        await expect(run(net, stub)).rejects.toBeInstanceOf(DomainPurchaseHalt);
      }
      const log = readJson(logPath(net, 'site-1'));
      const approval = log.approval as Record<string, unknown>;
      expect(approval.renewal_cost, scenario.name + ': approval.renewal_cost rides the quote').toBe(19.95);
      const rr = log.registration_response as Record<string, unknown>;
      expect(rr !== null && typeof rr === 'object', scenario.name + ': registration_response written').toBe(true);
      expect(rr.terminal_status, scenario.name + ': terminal_status').toBe(scenario.expected);
      expect(sentBody !== null, scenario.name + ': the POST body was captured').toBe(true);
      expect(rr.auto_renew_requested, scenario.name + ': auto_renew_requested equals the sent body').toBe(sentBody!.auto_renew);
      expect('auto_renew_returned' in rr, scenario.name + ': auto_renew_returned is not written').toBe(false);
      expect('expires_at' in rr, scenario.name + ': expires_at is not written').toBe(false);

      if (scenario.expected === 'timeout') {
        const reconcile = registrarStub({});
        await run(net, reconcile);
        expect(registrationPosts(reconcile.calls)).toHaveLength(0);
        const reconciledLog: Record<string, unknown> = readJson(logPath(net, 'site-1'));
        expect(reconciledLog.approval).toMatchObject({ renewal_cost: 19.95 });
        const reconciledResponse = reconciledLog.registration_response as Record<string, unknown>;
        expect(reconciledResponse.terminal_status).toBe('succeeded');
        expect(reconciledResponse.auto_renew_requested).toBe(true);
        expect(reconciledResponse.auto_renew_requested).toBe(sentBody!.auto_renew);
        expect('auto_renew_returned' in reconciledResponse).toBe(false);
        expect('expires_at' in reconciledResponse).toBe(false);
      }
    } finally {
      rmSync(net.root, { recursive: true, force: true });
    }
  }
});

// ---------- criterion 6: removed surface and route texts ------------------

test('C6: no .claude file references the removed purchase surface', () => {
  const banned = [
    'run' + 'RendererPurchase',
    'registration' + 'RequestWithLookupRetry',
    'lookup' + 'Existing',
    'generate' + 'SlugCandidates',
    'register-' + 'legacy-domain',
    'legacy-' + 'purchase-approval',
    'DOMAIN_' + 'REGISTRAR_' + 'HOLD_' + 'PERSISTS',
    'halt' + 'WithRename',
    'client' + 'Hold',
    'server' + 'Hold',
    'operator' + '_candidates_path',
    'cf-account-<'
  ];
  const hits: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.git')) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) { walk(full); continue; }
      if (!/\.(ts|md|mjs|json|yaml|yml)$/.test(entry.name)) continue;
      if (full.includes('test/fixtures/recorded') || full.endsWith('purchase-domains.test.ts')) continue;
      const text = readFileSync(full, 'utf8');
      for (const needle of banned) {
        if (text.includes(needle)) hits.push(`${full}:${needle}`);
      }
    }
  };
  walk(join(REPO_ROOT, '.claude'));
  expect(hits).toEqual([]);
});

test('C6: route texts and blueprint name scripts/purchase-domains.ts then scripts/domain-ready.ts', () => {
  const skillText = (path: string): string => readFileSync(join(REPO_ROOT, '.claude/skills/dev-cf-domain-purchase', path), 'utf8');
  const perNetwork = skillText('subroutines/phases/per-network.md');
  expect(perNetwork).toContain('scripts/purchase-domains.ts');
  expect(perNetwork.lastIndexOf('scripts/domain-ready.ts')).toBeGreaterThan(perNetwork.indexOf('scripts/purchase-domains.ts'));
  expect(perNetwork).toContain('DONE');
  expect(perNetwork).toContain('current_state');
  for (const path of ['subroutines/phases/per-site.md', 'subroutines/prep/adopt-existing-zone.md', 'subroutines/connectors/cf-zone-resolve.md', 'subroutines/validation/verify-activation.md', 'subroutines/validation/post-purchase.md', 'SKILL.md']) {
    expect(skillText(path), path + ' names the finishing command').toContain('scripts/domain-ready.ts');
  }
  expect(skillText('subroutines/connectors/cf-zone-resolve.md')).not.toMatch(/\bcreates?\b/i);
  expect(skillText('subroutines/validation/post-purchase.md')).toContain('configured');
  expect(skillText('subroutines/validation/verify-activation.md')).toContain('null');
  const blueprint = readFileSync(join(REPO_ROOT, '.claude/workspaces/seo/blueprints/satellite-network-v2.md'), 'utf8');
  const phase = blueprint.split('\n').find((line) => line.includes('per-site-domain-purchase'));
  expect(phase).toBeDefined();
  expect(blueprint.indexOf('per-site-domain-purchase')).toBeGreaterThan(-1);
  const registrar = readFileSync(join(REPO_ROOT, '.claude/skills/dev-cf-domain-purchase/subroutines/connectors/cf-registrar-register.md'), 'utf8');
  expect(registrar).toContain('purchase-domains.ts');
});

test('F1: scoped purchase keeps the gate account assignment', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    const stub = registrarStub({});
    await run(net, stub, 'site-2');
    const approved = net.approval.sites.find((site) => site.site_id === 'site-2')!;
    expect(registrationPosts(stub.calls).map((call) => new URL(call.url).pathname)).toEqual([
      `/client/v4/accounts/${approved.account_id}/registrar/registrations`
    ]);
    expect(readJson(logPath(net, 'site-2')).cf_assigned_hosting_account_id).toBe(approved.account_id);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('F2: a succeeded POST still requires the status GET', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    const stub = registrarStub({
      post: (body) => ({ status: 201, body: statusSucceededFor(body.domain_name) }),
      status: () => ({ status: 404, body: { success: false } })
    });
    await runSiteHalt(net, stub, 'site-1', 'CF_REGISTRATION_PENDING');
    expect(stub.calls.some((call) => call.url.includes('/registration-status'))).toBe(true);
    expect(readJson(logPath(net, 'site-1')).status).toBe('registering');
    expect(registrationPosts(stub.calls).length).toBe(1);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('F3: purchased ledger resumes validate log domain and account first', async () => {
  for (const status of ['registering', 'registered'] as const) {
    for (const conflict of ['domain', 'account'] as const) {
      const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }], { noApproval: true });
      try {
        purchaseLog(net, 'site-1', {
          status,
          domain: conflict === 'domain' ? 'previous-domain.example' : siteDomain('site-1'),
          cf_assigned_hosting_account_id: conflict === 'account' ? 'acct-b' : 'acct-a',
          approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' }
        });
        const stub = registrarStub({});
        const halt = await runHalt(net, stub, 'PURCHASE_LOG_OCCUPIED');
        expect(halt.context.status).toBe(status);
        expect(halt.context.registration_cost).toBe(11.17);
        expect(halt.context.assigned_account_id).toBe('acct-a');
        expect(stub.calls).toEqual([]);
      } finally {
        rmSync(net.root, { recursive: true, force: true });
      }
    }
  }
});

test('F4: reconcile refuses an illegal domain_ready transition before any call', async () => {
  for (const domainStatus of ['planned', 'purchased'] as const) {
    const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'building', domainStatus }]);
    try {
      purchaseLog(net, 'site-1', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' } });
      const stub = registrarStub({});
      await runHalt(net, stub, 'SATELLITE_ILLEGAL_SITE_TRANSITION');
      expect(stub.calls).toEqual([]);
      expect(readJson(logPath(net, 'site-1')).status).toBe('registering');
    } finally {
      rmSync(net.root, { recursive: true, force: true });
    }
  }
});

test('F7: purchase and reconcile retain raw replies and earlier attempts', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' }]);
  try {
    const postReply = { success: true, result: { id: 'reg-fixture' } };
    await run(net, registrarStub({ post: () => ({ status: 202, body: postReply }) }));
    const registered = readJson(logPath(net, 'site-1'));
    const initial = (registered.registration_response as { attempts: Array<Record<string, unknown>> }).attempts;
    expect(initial.map((attempt) => attempt.raw_reply)).toEqual([postReply, statusSucceededFor(siteDomain('site-1'))]);
    writeFileSync(logPath(net, 'site-1'), JSON.stringify({ ...registered, status: 'registering' }));
    const pending = registrarStub({ status: () => ({ status: 404, body: { success: false, errors: [{ message: 'not found' }] } }) });
    await runSiteHalt(net, pending, 'site-1', 'CF_REGISTRATION_PENDING');
    const afterPending = (readJson(logPath(net, 'site-1')).registration_response as { attempts: Array<Record<string, unknown>> }).attempts;
    expect(afterPending.slice(0, initial.length)).toEqual(initial);
    expect(afterPending.at(-1)?.response_error).toMatchObject({ status: 404 });
    await run(net, registrarStub({}));
    const final = (readJson(logPath(net, 'site-1')).registration_response as { attempts: Array<Record<string, unknown>> }).attempts;
    expect(final.slice(0, afterPending.length)).toEqual(afterPending);
    expect(final.at(-1)?.raw_reply).toEqual(statusSucceededFor(siteDomain('site-1')));
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('F8: invalid archived spend logs halt before a new registration', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }
  ], { approval: { max_network_spend: 20, max_account_spend: 20 } });
  try {
    purchaseLog(net, 'site-2', { approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 15, currency: 'USD' } });
    const archive = purchaseLog(net, 'site-2', { approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: -100, currency: 'USD' } }, '08-domain', 'superseded-invoice.json');
    const stub = registrarStub({});
    const halt = await runHalt(net, stub, 'PURCHASE_LOG_INVALID');
    expect(halt.context.file).toBe(archive);
    expect(registrationPosts(stub.calls)).toEqual([]);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('F10: every site outcome is recorded and the run ends NETWORK_INCOMPLETE', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-3', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    const stub = registrarStub({
      check: (names) => ({
        status: 200,
        body: names[0] === siteDomain('site-3')
          ? domainCheckFor(names[0])
          : { result: { domains: [{ name: names[0], registrable: false, tier: 'standard', reason: 'domain_unavailable' }] }, success: true }
      })
    });
    const halt = await runHalt(net, stub, 'NETWORK_INCOMPLETE');
    const outcomes = halt.site_outcomes ?? [];
    expect(outcomes.map((o) => [o.site_id, o.result, o.code])).toEqual([
      ['site-1', 'failed', 'PLANNED_DOMAIN_UNAVAILABLE'],
      ['site-2', 'failed', 'PLANNED_DOMAIN_UNAVAILABLE'],
      ['site-3', 'done', undefined]
    ]);
    // All three sites were checked; only the available one reached the POST.
    expect(stub.calls.filter((call) => call.url.includes('/registrar/domain-check')).length).toBe(3);
    expect(registrationPosts(stub.calls).length).toBe(1);
    expect(ledgerSite(net, 'site-3').domain?.status).toBe('purchased');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});


test('F11: managed CLI preserves site outcomes without inventing dispatch units', () => {
  for (const status of ['registered', 'failed'] as const) {
    const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }], { noApproval: true });
    try {
      purchaseLog(net, 'site-1', { status, approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' } });
      const specRoot: string = join(net.root, '.spec');
      const handoffPath: string = join(specRoot, 'orchestrator', 'handoffs', 'purchase.json');
      const handoffReference: string = '/.spec/orchestrator/handoffs/purchase.json';
      const outputReference: string = '/.spec/purchase.md';
      const outputPath: string = join(specRoot, 'purchase.md');
      mkdirSync(dirname(handoffPath), { recursive: true });
      const preloadPath: string = join(net.root, 'dispatch.ts');
      writeFileSync(handoffPath, JSON.stringify({
        $schema: 'handoff-v1', id: 'purchase-1', skill: 'dev-cf-domain-purchase', mode: 'direct', route: 'default',
        inputs: { network_config_path: net.configPath, ledger_path: net.ledgerPath, network_root: net.networkRoot },
        outputs: { log_path: outputReference }
      }));
      writeFileSync(preloadPath, `
import { openDeclaredOutputWindow } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/hook-state'))};
import { normalizeRepoRelative } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/paths'))};
import { strict as assert } from 'node:assert';
import { logFactsContextForLogPath } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/log-facts'))};
openDeclaredOutputWindow(normalizeRepoRelative(${JSON.stringify(handoffReference)}), {
  handoff_path: ${JSON.stringify(handoffReference)},
  exact_paths: [normalizeRepoRelative(${JSON.stringify(outputReference)})], directory_roots: []
});
assert.deepEqual(logFactsContextForLogPath(${JSON.stringify(outputReference)})?.unit_ids, []);
`);
      const child = Bun.spawnSync({
        cmd: [process.execPath, '--preload', preloadPath, join(REPO_ROOT, '.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts'), handoffPath],
        cwd: REPO_ROOT,
        env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot },
        stdout: 'pipe', stderr: 'pipe'
      });
      expect(child.exitCode, child.stderr.toString()).toBe(status === 'registered' ? 0 : 1);
      const content: string = readFileSync(outputPath, 'utf8');
      const facts = readLogFacts(outputPath, { skill: 'dev-cf-domain-purchase', route: 'default', entries: ['phases/per-network'], unit_ids: [] });
      expect(facts.outcome).toBe(status === 'registered' ? 'DONE' : 'FAILED');
      expect(facts.units).toEqual([]);
      const body = JSON.parse(removeFrontmatter(content)) as { site_outcomes: SiteOutcome[] };
      expect(body.site_outcomes).toHaveLength(1);
      expect(body.site_outcomes[0]).toMatchObject({ site_id: 'site-1', result: status === 'registered' ? 'done' : 'failed' });
      if (status === 'failed') {
        expect(body.site_outcomes[0].code).toBe('CF_REGISTRATION_REJECTED');
        expect(body.site_outcomes[0].context?._purchase_run_id).toBe('run-fixture-1');
      }
    } finally {
      rmSync(net.root, { recursive: true, force: true });
    }
  }
});

// ---------- decline-stop: a fresh workflow 'failed' stops the run ---------

// The failed-status replies below are hand-written from the recorded
// succeeded envelope with state 'failed', completed true and the 'error'
// fragment quoted from issue #628 (unverified intake), never a recording.
const statusFailedEnvelope = (name: string, error: unknown): unknown => {
  const envelope = recorded('registration-status-succeeded.json') as { result: Record<string, unknown> };
  return {
    ...envelope,
    result: {
      ...envelope.result,
      state: 'failed',
      completed: true,
      context: { domain_name: name },
      error
    }
  };
};

const DECLINE_ERROR = { code: 'billing_auth_failed', message: 'Failed to charge your payment method' };

test('DS1: a fresh workflow failed after the POST stops the run and the rest stay not_run', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-3', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    const stub = registrarStub({
      status: (domain) => ({
        status: 200,
        body: domain === siteDomain('site-1') ? statusFailedEnvelope(domain, DECLINE_ERROR) : statusSucceededFor(domain)
      })
    });
    const halt = await runHalt(net, stub, 'CF_REGISTRATION_REJECTED');
    const outcomes = halt.site_outcomes ?? [];
    expect(outcomes.map((o) => [o.site_id, o.result])).toEqual([
      ['site-1', 'failed'],
      ['site-2', 'not_run'],
      ['site-3', 'not_run']
    ]);
    // Sites 2 and 3 get no domain-check and no POST: one check + one POST
    // across the whole run belong to site-1.
    expect(stub.calls.filter((call) => call.url.includes('/registrar/domain-check')).length).toBe(1);
    expect(registrationPosts(stub.calls).length).toBe(1);
    expect(readJson(logPath(net, 'site-1')).status).toBe('failed');
    expect(halt.message).toContain('billing_auth_failed');
    expect(halt.message).toContain('Failed to charge your payment method');
    expect(halt.message).toContain('08-domain/superseded-');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('DS2: a registering log reconciled to workflow failed stops the run with a pending site behind it', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    purchaseLog(net, 'site-1', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' } });
    const stub = registrarStub({ status: (domain) => ({ status: 200, body: statusFailedEnvelope(domain, DECLINE_ERROR) }) });
    const halt = await runHalt(net, stub, 'CF_REGISTRATION_REJECTED');
    const outcomes = halt.site_outcomes ?? [];
    expect(outcomes.map((o) => [o.site_id, o.result])).toEqual([
      ['site-1', 'failed'],
      ['site-2', 'not_run']
    ]);
    expect(registrationPosts(stub.calls).length).toBe(0);
    expect(stub.calls.filter((call) => call.url.includes('/registrar/domain-check')).length).toBe(0);
    expect(readJson(logPath(net, 'site-1')).status).toBe('failed');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('DS3: a rerun over the failed log continues the pending sites and reports the cause', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-3', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    purchaseLog(net, 'site-1', {
      status: 'failed',
      approval: { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' },
      registration_response: {
        terminal_status: 'failed',
        attempts: [
          { kind: 'registration-post', at: NOW, raw_reply: { success: true, result: { id: 'reg-x' } } },
          { kind: 'registration-status', at: NOW, raw_reply: statusFailedEnvelope(siteDomain('site-1'), DECLINE_ERROR) }
        ]
      }
    });
    const stub = registrarStub({});
    const halt = await runHalt(net, stub, 'NETWORK_INCOMPLETE');
    expect(String(halt.context.site_halts ?? halt.message)).toContain('site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)');
    const site1 = (halt.site_outcomes ?? []).find((o) => o.site_id === 'site-1');
    expect(site1?.message).toContain('billing_auth_failed');
    expect(site1?.message).toContain('Failed to charge your payment method');
    expect(site1?.message).toContain('08-domain/superseded-');
    // Site-1's failed log sends no request; sites 2 and 3 register.
    expect(stub.calls.filter((call) => call.url.includes(siteDomain('site-1'))).length).toBe(0);
    expect(registrationPosts(stub.calls).length).toBe(2);
    expect(readJson(logPath(net, 'site-2')).status).toBe('registered');
    expect(readJson(logPath(net, 'site-3')).status).toBe('registered');
    expect(ledgerSite(net, 'site-2').domain?.status).toBe('purchased');
    expect(ledgerSite(net, 'site-3').domain?.status).toBe('purchased');
    const outcomes = halt.site_outcomes ?? [];
    expect(outcomes.find((o) => o.site_id === 'site-2')?.result).toBe('done');
    expect(outcomes.find((o) => o.site_id === 'site-3')?.result).toBe('done');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('DS4: the managed CLI log carries the stale-halt summary and outcome message', () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }], { noApproval: true });
  try {
    purchaseLog(net, 'site-1', {
      status: 'failed',
      approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' },
      registration_response: {
        terminal_status: 'failed',
        attempts: [
          { kind: 'registration-status', at: NOW, raw_reply: statusFailedEnvelope(siteDomain('site-1'), DECLINE_ERROR) }
        ]
      }
    });
    const specRoot: string = join(net.root, '.spec');
    const handoffPath: string = join(specRoot, 'orchestrator', 'handoffs', 'purchase.json');
    const handoffReference: string = '/.spec/orchestrator/handoffs/purchase.json';
    const outputReference: string = '/.spec/purchase.md';
    const outputPath: string = join(specRoot, 'purchase.md');
    mkdirSync(dirname(handoffPath), { recursive: true });
    const preloadPath: string = join(net.root, 'dispatch.ts');
    writeFileSync(handoffPath, JSON.stringify({
      $schema: 'handoff-v1', id: 'purchase-1', skill: 'dev-cf-domain-purchase', mode: 'direct', route: 'default',
      inputs: { network_config_path: net.configPath, ledger_path: net.ledgerPath, network_root: net.networkRoot },
      outputs: { log_path: outputReference }
    }));
    writeFileSync(preloadPath, `
import { openDeclaredOutputWindow } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/hook-state'))};
import { normalizeRepoRelative } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/paths'))};
import { strict as assert } from 'node:assert';
import { logFactsContextForLogPath } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/log-facts'))};
openDeclaredOutputWindow(normalizeRepoRelative(${JSON.stringify(handoffReference)}), {
  handoff_path: ${JSON.stringify(handoffReference)},
  exact_paths: [normalizeRepoRelative(${JSON.stringify(outputReference)})], directory_roots: []
});
assert.deepEqual(logFactsContextForLogPath(${JSON.stringify(outputReference)})?.unit_ids, []);
`);
    const child = Bun.spawnSync({
      cmd: [process.execPath, '--preload', preloadPath, join(REPO_ROOT, '.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts'), handoffPath],
      cwd: REPO_ROOT,
      env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot },
      stdout: 'pipe', stderr: 'pipe'
    });
    expect(child.exitCode, child.stderr.toString()).toBe(1);
    const body = JSON.parse(removeFrontmatter(readFileSync(outputPath, 'utf8'))) as { summary: string; site_outcomes: SiteOutcome[] };
    expect(body.summary).toContain('site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)');
    expect(body.site_outcomes[0]?.message).toContain('billing_auth_failed');
    expect(body.site_outcomes[0]?.message).toContain('Failed to charge your payment method');
    expect(body.site_outcomes[0]?.message).toContain('08-domain/superseded-');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('DS5: a fresh failed reply with error null halts cleanly and its rerun names the step without a bracket', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    const stub = registrarStub({
      status: (domain) => ({
        status: 200,
        body: domain === siteDomain('site-1') ? statusFailedEnvelope(domain, null) : statusSucceededFor(domain)
      })
    });
    const halt = await runHalt(net, stub, 'CF_REGISTRATION_REJECTED');
    expect(halt.message).toContain('08-domain/superseded-');
    expect(halt.message).not.toContain('()');
    expect(halt.message).not.toContain('null');
    // Rerun over the written failed log: the cause is not recorded (the
    // failed attempt's error is null) but the superseded step stays, and
    // site_halts carries no empty bracket.
    const rerun = await runHalt(net, stub, 'NETWORK_INCOMPLETE');
    expect(String(rerun.context.site_halts ?? '')).toContain('site-1: CF_REGISTRATION_REJECTED');
    expect(String(rerun.context.site_halts ?? '')).not.toContain('site-1: CF_REGISTRATION_REJECTED (');
    const site1 = (rerun.site_outcomes ?? []).find((o) => o.site_id === 'site-1');
    expect(site1?.message).toContain('cause not recorded');
    expect(site1?.message).toContain('08-domain/superseded-');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('DS6: a failed log with no failed-parsing attempt says the cause is not recorded', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }], { noApproval: true });
  try {
    purchaseLog(net, 'site-1', {
      status: 'failed',
      approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' },
      registration_response: {
        terminal_status: 'failed',
        attempts: [
          { kind: 'registration-status', at: NOW, error: 'CF_REPLY_UNREADABLE' }
        ]
      }
    });
    const stub = registrarStub({});
    const halt = await runHalt(net, stub, 'NETWORK_INCOMPLETE');
    expect(String(halt.context.site_halts ?? '')).toContain('site-1: CF_REGISTRATION_REJECTED');
    expect(String(halt.context.site_halts ?? '')).not.toContain('site-1: CF_REGISTRATION_REJECTED (');
    const site1 = (halt.site_outcomes ?? []).find((o) => o.site_id === 'site-1');
    expect(site1?.message).toContain('cause not recorded');
    expect(site1?.message).toContain('08-domain/superseded-');
    expect(stub.calls).toEqual([]);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('DS7: a non-2xx registration POST mentioning payment stays pending while the poll waits', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    const stub = registrarStub({
      post: () => ({ status: 402, body: { success: false, errors: [{ code: 1404, message: 'payment required for this account' }] } }),
      status: (domain) => ({ status: 200, body: domain === siteDomain('site-1') ? statusWith('in_progress', domain) : statusSucceededFor(domain) })
    });
    const halt = await runSiteHalt(net, stub, 'site-1', 'CF_REGISTRATION_PENDING');
    expect(readJson(logPath(net, 'site-1')).status).toBe('registering');
    expect(readJson(logPath(net, 'site-2')).status).toBe('registered');
    expect(registrationPosts(stub.calls).length).toBe(2);
    expect((halt.site_outcomes ?? []).find((o) => o.site_id === 'site-2')?.result).toBe('done');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

// ---------- preflight-before-spend: run-start early check + totals ---------

test('PB1: an early-check problem on a later account halts EARLY_CHECK_FAILED before any POST, log write or leftover lock', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    const stub = registrarStub({});
    const problem: EarlyCheckProblem = { kind: 'missing_token', site_ids: ['site-2'], account_label: 'pool-b', env_var: 'CF_B_TOKEN', detail: 'env var CF_B_TOKEN is unset or empty for account pool-b' };
    const halt = await runHalt(net, { ...stub, earlyCheck: async () => ({ ok: false as const, verified: [], problems: [problem] }) }, 'EARLY_CHECK_FAILED');
    expect(stub.calls).toHaveLength(0);
    expect(registrationPosts(stub.calls)).toHaveLength(0);
    expect(existsSync(logPath(net, 'site-1'))).toBe(false);
    expect(existsSync(logPath(net, 'site-2'))).toBe(false);
    expect(existsSync(join(dirname(net.ledgerPath), 'purchase-domains.lock'))).toBe(false);
    expect((halt.site_outcomes ?? []).map((outcome) => [outcome.site_id, outcome.result])).toEqual([
      ['site-1', 'not_run'],
      ['site-2', 'not_run']
    ]);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('PB2a: the preflight registration total carries prior spend and the breach halts before any POST', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-3', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }
  ], { approval: { max_network_spend: 90, max_account_spend: 1000 } });
  try {
    // 80 prior + 11.17 + 11.17 = 102.34 > 90; an implementation summing only
    // this run's quotes reads 22.34 and proceeds to POST.
    purchaseLog(net, 'site-3', { status: 'registered', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 80, currency: 'USD' }, cf_assigned_hosting_account_id: 'acct-a' });
    const stub = registrarStub({});
    const halt = await runHalt(net, { ...stub, earlyCheck: realEarlyCheck(stub) }, 'NETWORK_TOTAL_SPEND_CAP_EXCEEDED');
    expect(registrationPosts(stub.calls)).toHaveLength(0);
    expect(String(halt.context.total_cost)).toContain('102.34');
    // checkEarlyDomains POSTs once per assigned account: site-1→acct-a,
    // site-2→acct-b in this fixture.
    expect(stub.calls.filter((call) => call.url.includes('/registrar/domain-check'))).toHaveLength(2);
    expect((halt.site_outcomes ?? []).map((outcome) => [outcome.site_id, outcome.result])).toEqual([
      ['site-1', 'not_run'],
      ['site-2', 'not_run'],
      ['site-3', 'not_run']
    ]);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('PB2b: the preflight yearly renewal total covers the run\'s sites and the breach halts before any POST', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ], { approval: { max_network_spend: 100, max_account_spend: 1000 } });
  try {
    // Registration 22.34 fits; renewals 60.00 + 60.00 = 120 breach the same
    // network cap, and the failing total is named in the message.
    const stub = registrarStub({
      check: (names) => ({
        status: 200,
        body: { success: true, result: { domains: names.map((name) => ({ name, registrable: true, tier: 'standard', pricing: { currency: 'USD', registration_cost: '11.17', renewal_cost: '60.00' } })) } }
      })
    });
    const halt = await runHalt(net, { ...stub, earlyCheck: realEarlyCheck(stub) }, 'NETWORK_TOTAL_SPEND_CAP_EXCEEDED');
    expect(registrationPosts(stub.calls)).toHaveLength(0);
    expect(halt.message).toContain('renewal');
    expect((halt.site_outcomes ?? []).map((outcome) => outcome.result)).toEqual(['not_run', 'not_run']);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('PB3: a rerun reconciles the registering site while the preflight checks only the uncovered site', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-3', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ], { approval: { max_network_spend: 1000, max_account_spend: 1000 } });
  try {
    purchaseLog(net, 'site-1', { status: 'registered', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' } });
    purchaseLog(net, 'site-2', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' }, cf_assigned_hosting_account_id: 'acct-b' });
    const stub = registrarStub({});
    const outcome = await run(net, { ...stub, earlyCheck: realEarlyCheck(stub) });
    expect(outcome.ok).toBe(true);
    // The preflight read lands first: one batched domain-check naming only
    // site-3, then the site-2 reconcile status GET, then site-3's own checks.
    expect(stub.calls[0].url).toContain('/registrar/domain-check');
    const names = JSON.parse(stub.calls[0].body ?? '{}') as { domains?: string[] };
    expect(names.domains).toEqual([siteDomain('site-3')]);
    expect(readJson(logPath(net, 'site-2')).status).toBe('registered');
    expect(readJson(logPath(net, 'site-3')).status).toBe('registered');
    expect(registrationPosts(stub.calls)).toHaveLength(1);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('PB4: no pending new site in the work set means the early-check seam is never invoked', async () => {
  const counting = (): { earlyCheck: EarlyCheckFn; calls: () => number } => {
    let calls = 0;
    return { earlyCheck: async () => { calls += 1; return { ok: true, verified: [], problems: [] }; }, calls: () => calls };
  };

  const existingOnly = makeNetwork([{ siteId: 'site-1', mode: 'existing', state: 'approved', domainStatus: 'planned' }]);
  try {
    const counter = counting();
    const stub = registrarStub({});
    const outcome = await run(existingOnly, { ...stub, earlyCheck: counter.earlyCheck });
    expect(outcome.ok).toBe(true);
    expect(counter.calls()).toBe(0);
    expect(stub.calls).toHaveLength(0);
  } finally {
    rmSync(existingOnly.root, { recursive: true, force: true });
  }

  const scoped = makeNetwork([
    { siteId: 'site-1', mode: 'existing', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    const counter = counting();
    const stub = registrarStub({});
    const outcome = await run(scoped, { ...stub, earlyCheck: counter.earlyCheck }, 'site-1');
    expect(outcome.ok).toBe(true);
    expect(counter.calls()).toBe(0);
    expect(registrationPosts(stub.calls)).toHaveLength(0);
  } finally {
    rmSync(scoped.root, { recursive: true, force: true });
  }
});

test('PB5: a malformed live log masks no preflight halt at the managed CLI: site outcomes and lock survive the index rebuild', () => {
  // F1/review-B: a hand-edited live log whose registration_cost is a string
  // fails the purchase-log schema. sumPriorSpend and the finally's
  // rebuildPurchaseIndex both read it; the rebuild's halt must not replace
  // the preflight halt's site_outcomes.
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    purchaseLog(net, 'site-1', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: '11.17', currency: 'USD' } });
    purchaseLog(net, 'site-2', { status: 'registering', approval: { approved_at: NOW, approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' }, cf_assigned_hosting_account_id: 'acct-b' });
    const specRoot: string = join(net.root, '.spec');
    const handoffPath: string = join(specRoot, 'orchestrator', 'handoffs', 'purchase.json');
    const handoffReference: string = '/.spec/orchestrator/handoffs/purchase.json';
    const outputReference: string = '/.spec/purchase.md';
    const outputPath: string = join(specRoot, 'purchase.md');
    mkdirSync(dirname(handoffPath), { recursive: true });
    const preloadPath: string = join(net.root, 'dispatch.ts');
    writeFileSync(handoffPath, JSON.stringify({
      $schema: 'handoff-v1', id: 'purchase-1', skill: 'dev-cf-domain-purchase', mode: 'direct', route: 'default',
      inputs: { network_config_path: net.configPath, ledger_path: net.ledgerPath, network_root: net.networkRoot },
      outputs: { log_path: outputReference }
    }));
    writeFileSync(preloadPath, `
import { openDeclaredOutputWindow } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/hook-state'))};
import { normalizeRepoRelative } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/paths'))};
import { strict as assert } from 'node:assert';
import { logFactsContextForLogPath } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/log-facts'))};
openDeclaredOutputWindow(normalizeRepoRelative(${JSON.stringify(handoffReference)}), {
  handoff_path: ${JSON.stringify(handoffReference)},
  exact_paths: [normalizeRepoRelative(${JSON.stringify(outputReference)})], directory_roots: []
});
assert.deepEqual(logFactsContextForLogPath(${JSON.stringify(outputReference)})?.unit_ids, []);
`);
    const child = Bun.spawnSync({
      cmd: [process.execPath, '--preload', preloadPath, join(REPO_ROOT, '.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts'), handoffPath],
      cwd: REPO_ROOT,
      env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot },
      stdout: 'pipe', stderr: 'pipe'
    });
    expect(child.exitCode, child.stderr.toString()).toBe(1);
    const body = JSON.parse(removeFrontmatter(readFileSync(outputPath, 'utf8'))) as { summary: string; site_outcomes: SiteOutcome[] };
    expect(body.summary).toContain('PURCHASE_LOG_INVALID');
    expect(body.site_outcomes.map((outcome) => [outcome.site_id, outcome.result])).toEqual([
      ['site-1', 'not_run'],
      ['site-2', 'not_run']
    ]);
    expect(existsSync(join(dirname(net.ledgerPath), 'purchase-domains.lock'))).toBe(false);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('PB6: a distinct index-write failure surfaces beside the in-flight halt (F3)', async () => {
  // review-B F3: site-1 buys, site-2's Registrar workflow refuses payment,
  // and the read-only 09-network directory makes the end-of-run index write
  // fail with EACCES. The primary halt must keep its outcomes and still
  // report the independent index error and path.
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  const indexDir: string = join(net.networkRoot, '09-network');
  mkdirSync(indexDir, { recursive: true });
  chmodSync(indexDir, 0o555);
  try {
    const stub = registrarStub({
      status: (domain) => ({ status: 200, body: domain === siteDomain('site-2') ? statusFailedEnvelope(domain, DECLINE_ERROR) : statusSucceededFor(domain) })
    });
    const halt = await runHalt(net, stub, 'CF_REGISTRATION_REJECTED');
    expect((halt.site_outcomes ?? []).map((o) => [o.site_id, o.result])).toEqual([
      ['site-1', 'done'],
      ['site-2', 'failed']
    ]);
    expect(halt.message).toContain('EACCES');
    expect(halt.message).toContain('09-network');
    expect(String(halt.context.purchase_index_error)).toContain('purchase-index');
    expect(existsSync(join(dirname(net.ledgerPath), 'purchase-domains.lock'))).toBe(false);
  } finally {
    chmodSync(indexDir, 0o755);
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('DS8: the same non-2xx POST followed by a workflow failed read stops the run', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    const stub = registrarStub({
      post: () => ({ status: 402, body: { success: false, errors: [{ code: 1404, message: 'payment required for this account' }] } }),
      status: (domain) => ({ status: 200, body: domain === siteDomain('site-1') ? statusFailedEnvelope(domain, DECLINE_ERROR) : statusSucceededFor(domain) })
    });
    const halt = await runHalt(net, stub, 'CF_REGISTRATION_REJECTED');
    const outcomes = halt.site_outcomes ?? [];
    expect(outcomes.map((o) => [o.site_id, o.result])).toEqual([
      ['site-1', 'failed'],
      ['site-2', 'not_run']
    ]);
    expect(readJson(logPath(net, 'site-1')).status).toBe('failed');
    expect(registrationPosts(stub.calls).length).toBe(1);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});
