// domain-ready-command criterion tests (C1-C5) at the command boundary:
// runDomainReady over fixture networks with the injected fetcher and
// injected queryDns, plus the managed CLI. The active zone reply is the
// recorded test/fixtures/recorded/zones-active.json; absent and pending
// zones and nameserver mismatches are hand-written negatives.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'bun:test';
import { readLogFacts } from '../../../hooks/infrastructure/log-facts';
import { removeFrontmatter } from '../../../hooks/infrastructure/frontmatter-utils';
import { SecretHalt } from '../../_shared/libraries/secret-env';
import type { CloudflareTransport, DohOutcome } from '../../_shared/libraries/cf-transport';
import { installOfflineCloudflare, readOfflineCalls, type OfflineWorld } from '../../dev-cf-pages-deploy/test/offline-cloudflare/index';
import { DomainPurchaseHalt, validateTerminalPurchaseLog, type FetchLike, type FetchLikeResponse, type SiteOutcome, type TerminalPurchaseLog } from '../libraries/domain-purchase-core';
import { runDomainReady } from '../scripts/domain-ready';
import { writeSiteDomainAt, type NetworkLedger, type SatelliteNetworkConfig, type SiteLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const NETWORK_ID = 'domain-ready-2026-11';
const NOW = '2026-11-20T00:00:00.000Z';
const REPO_ROOT = join(__dirname, '..', '..', '..', '..');
const RECORDED_ZONES = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'recorded', 'zones-active.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
const RECORDED_DOMAIN = String(RECORDED_ZONES.result[0].name);
const RECORDED_NS = RECORDED_ZONES.result[0].name_servers as string[];

interface FixtureSite {
  siteId: string;
  mode: 'new' | 'existing';
  state: string;
  domainStatus: 'planned' | 'purchased' | 'configured';
  domain?: string;
}

interface FixtureNet {
  root: string;
  networkRoot: string;
  configPath: string;
  ledgerPath: string;
}

const domainOf = (site: FixtureSite): string => site.domain ?? `${site.siteId}.fixture-2026.com`;

function makeNetwork(sites: FixtureSite[]): FixtureNet {
  const root = mkdtempSync(join(tmpdir(), 'domain-ready-'));
  const networkRoot = join(root, 'network');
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
    domain: { mode: site.mode, preferred_name: domainOf(site) }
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
  const ledger = {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: 'fixture-hash',
    current_state: 'approved',
    created_at: NOW,
    updated_at: NOW,
    sites: sites.map((site): SiteLedger => ({
      site_id: site.siteId,
      site_type: 'info_or_blog',
      current_state: site.state,
      artifact_root: `seo/satellite-network/${NETWORK_ID}/${site.siteId}`,
      domain: { mode: site.mode, name: domainOf(site), status: site.domainStatus },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: NOW
    } as SiteLedger)),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  } as unknown as NetworkLedger;
  const configPath = join(networkRoot, 'satellite-network-config.json');
  const ledgerPath = join(networkRoot, 'ledger.json');
  mkdirSync(networkRoot, { recursive: true });
  writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
  writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
  for (const site of sites) mkdirSync(join(networkRoot, site.siteId, '08-domain'), { recursive: true });
  return { root, networkRoot, configPath, ledgerPath };
}

const APPROVAL = { approved_at: NOW, approved_by: 'gate:gate-fixture-1', registration_cost: 11.17, currency: 'USD' };
const ATTEMPTS = [{ kind: 'registration-status', at: NOW, reply_state: 'succeeded', raw_reply: { success: true, result: { state: 'succeeded' } } }];

function writeLog(net: FixtureNet, siteId: string, domain: string, over: Record<string, unknown>): string {
  const log = {
    _schema_version: '1.0.0',
    _purchase_run_id: 'purchase-fixture-1',
    network_id: NETWORK_ID,
    site_id: siteId,
    domain,
    cf_assigned_hosting_account_id: 'acct-a',
    slug_type: 'operator-supplied',
    status: 'registered',
    approval: APPROVAL,
    registration_response: { terminal_status: 'succeeded', attempts: ATTEMPTS },
    phase_log: [{ phase: 'register', status: 'completed', timestamp: NOW }],
    ...over
  };
  const path = logPath(net, siteId);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(log, null, 2) + '\n');
  return path;
}

const logPath = (net: FixtureNet, siteId: string): string => join(net.networkRoot, siteId, '08-domain', 'purchase_log.json');
const indexPath = (net: FixtureNet): string => join(net.networkRoot, '09-network', 'purchase-index.json');
const readJson = (path: string): Record<string, unknown> => JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
const ledgerSite = (net: FixtureNet, siteId: string): SiteLedger => (readJson(net.ledgerPath) as unknown as NetworkLedger).sites.find((site) => site.site_id === siteId) as SiteLedger;

function response(status: number, body: unknown): FetchLikeResponse {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => JSON.stringify(body),
    json: async () => body,
    headers: { get: () => null }
  };
}

// The recorded envelope verbatim for its own zone name; for another fixture
// name the same envelope with result[0].name set to that name.
const activeZonesFor = (name: string): unknown => (name === RECORDED_DOMAIN
  ? RECORDED_ZONES
  : { ...RECORDED_ZONES, result: [{ ...RECORDED_ZONES.result[0], name }] });
const pendingZonesFor = (name: string): unknown => ({ ...RECORDED_ZONES, result: [{ ...RECORDED_ZONES.result[0], name, status: 'pending' }] });
const noZones = (): unknown => ({ ...RECORDED_ZONES, result: [], result_info: { page: 1, per_page: 20, total_pages: 0, count: 0, total_count: 0 } });

interface CallLog { url: string; method: string; domain: string; account: string }

// Zones stub: answers only GET /zones?account.id=<id>&name=<domain>. Any
// other method or path is recorded and fails the run loudly.
function zonesStub(reply: (domain: string) => unknown = activeZonesFor): { fetcher: FetchLike; calls: CallLog[] } {
  const calls: CallLog[] = [];
  const fetcher: FetchLike = async (url, init) => {
    const parsed = new URL(url);
    const call = { url, method: init.method ?? 'GET', domain: parsed.searchParams.get('name') ?? '', account: parsed.searchParams.get('account.id') ?? '' };
    calls.push(call);
    if (call.method !== 'GET' || !parsed.pathname.endsWith('/client/v4/zones')) {
      return response(405, { success: false, errors: [{ code: 405, message: 'stub refuses ' + call.method + ' ' + url }] });
    }
    return response(200, reply(call.domain));
  };
  return { fetcher, calls };
}

const CF_DOH = 'https://cloudflare-dns.com/dns-query';
const GOOGLE_DOH = 'https://dns.google/resolve';

const matchingOutcome: DohOutcome = { kind: 'addresses', addresses: RECORDED_NS.map((entry) => entry + '.') };

// DoH injection shaped as CloudflareTransport['queryDns']: the adoption
// makes one single-resolver call per resolver, so the double answers the
// resolver of the input. Overrides pair a domain with a per-resolver outcome
// map; absent entries answer the zone's nameservers.
const delegatedDoh = (overrides: Record<string, Record<string, DohOutcome>> = {}): CloudflareTransport['queryDns'] =>
  async (input) => {
    const resolver = input.resolvers[0];
    const outcome = overrides[input.hostname]?.[resolver] ?? matchingOutcome;
    return {
      positive: outcome.kind === 'addresses' ? new Map([[2, outcome.addresses]]) : new Map(),
      outcomes: [{ resolver, type: 2, outcome }]
    };
  };

async function run(net: FixtureNet, stub: { fetcher: FetchLike }, queryDns: CloudflareTransport['queryDns'] = delegatedDoh(), siteId?: string): Promise<{ ok: true; site_outcomes: SiteOutcome[] }> {
  return runDomainReady({
    configPath: net.configPath,
    ledgerPath: net.ledgerPath,
    networkRoot: net.networkRoot,
    siteId,
    fetcher: stub.fetcher,
    resolveToken: async () => 'fixture-token',
    queryDns,
    now: () => NOW
  });
}

async function runIncomplete(net: FixtureNet, stub: { fetcher: FetchLike }, queryDns: CloudflareTransport['queryDns'] = delegatedDoh()): Promise<DomainPurchaseHalt> {
  try {
    await run(net, stub, queryDns);
  } catch (error) {
    expect(error).toBeInstanceOf(DomainPurchaseHalt);
    const halt = error as DomainPurchaseHalt;
    expect(halt.code).toBe('NETWORK_INCOMPLETE');
    return halt;
  }
  throw new Error('expected NETWORK_INCOMPLETE');
}

const failedSites = (halt: DomainPurchaseHalt): Record<string, string> =>
  Object.fromEntries(halt.site_outcomes.filter((outcome) => outcome.result === 'failed').map((outcome) => [outcome.site_id, outcome.code ?? 'UNKNOWN']));

const onlyGets = (calls: CallLog[]): void => {
  expect(calls.filter((call) => call.method !== 'GET')).toEqual([]);
};

// ---------- C1: new-mode registered/zone_ready -> domain_ready ------------

test('C1: a registered new-mode site ends domain_ready through the recorded zones reply', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased', domain: RECORDED_DOMAIN },
    { siteId: 'site-2', mode: 'new', state: 'domain_ready', domainStatus: 'purchased' }
  ]);
  try {
    writeLog(net, 'site-1', RECORDED_DOMAIN, { status: 'registered' });
    writeLog(net, 'site-2', 'site-2.fixture-2026.com', { status: 'domain_ready', cf_assigned_hosting_account_id: 'acct-b', zone: { branch: 'explicit', id: 'z-2', name_servers: RECORDED_NS } });
    const stub = zonesStub();
    const outcome = await run(net, stub);
    expect(outcome.ok).toBe(true);
    onlyGets(stub.calls);
    expect(stub.calls.map((call) => [call.domain, call.account])).toEqual([[RECORDED_DOMAIN, 'acct-a']]);
    const log = readJson(logPath(net, 'site-1')) as unknown as TerminalPurchaseLog;
    expect(log.status).toBe('domain_ready');
    expect(log.zone).toEqual({ branch: 'explicit', id: String(RECORDED_ZONES.result[0].id), name_servers: RECORDED_NS });
    expect(log.approval).toEqual(APPROVAL);
    expect(log.registration_response?.attempts).toEqual(ATTEMPTS);
    expect(log.propagation_check?.all_resolved).toBe(true);
    expect(log.propagation_check?.min_ttl_seconds).toBeNull();
    expect(log.propagation_check?.max_ttl_seconds).toBeNull();
    expect(validateTerminalPurchaseLog(log).ok).toBe(true);
    const site = ledgerSite(net, 'site-1');
    expect(site.current_state).toBe('domain_ready');
    expect(site.domain?.status).toBe('purchased');
    const index = readJson(indexPath(net)) as { sites: Array<{ site_id: string; status: string }> };
    expect(index.sites.map((row) => [row.site_id, row.status])).toEqual([['site-1', 'domain_ready'], ['site-2', 'domain_ready']]);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C1: a zone_ready new-mode site also ends domain_ready with branch explicit', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'audited', domainStatus: 'purchased' }]);
  try {
    writeLog(net, 'site-1', 'site-1.fixture-2026.com', { status: 'zone_ready' });
    const stub = zonesStub();
    await run(net, stub);
    const log = readJson(logPath(net, 'site-1')) as unknown as TerminalPurchaseLog;
    expect(log.status).toBe('domain_ready');
    expect(log.zone?.branch).toBe('explicit');
    expect(log.approval).toEqual(APPROVAL);
    expect(ledgerSite(net, 'site-1').current_state).toBe('domain_ready');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('F2: an interrupted purchase stays unready until its ledger status is reconciled', async () => {
  const domain = 'site-1.fixture-2026.com';
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned', domain }]);
  try {
    const path = writeLog(net, 'site-1', domain, { status: 'registered' });
    const confirmedLog = readFileSync(path, 'utf8');
    const stub = zonesStub();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      expect(failedSites(await runIncomplete(net, stub))).toEqual({ 'site-1': 'POST_PURCHASE_VALIDATION_FAILED' });
      expect(ledgerSite(net, 'site-1').current_state).toBe('approved');
      expect(readFileSync(path, 'utf8')).toBe(confirmedLog);
    }
    expect(stub.calls).toEqual([]);

    await writeSiteDomainAt(net.ledgerPath, 'site-1', { mode: 'new', name: domain, status: 'purchased' });
    expect((await run(net, stub)).ok).toBe(true);
    expect(ledgerSite(net, 'site-1').current_state).toBe('domain_ready');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

// ---------- C2: domain_ready log, unready state -> ledger write only ------

test('C2: a domain_ready log with an unready state gets only the ledger write and validation', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }]);
  try {
    const path = writeLog(net, 'site-1', 'site-1.fixture-2026.com', { status: 'domain_ready', zone: { branch: 'explicit', id: 'z-1', name_servers: RECORDED_NS } });
    const before = readFileSync(path, 'utf8');
    const stub = zonesStub();
    let dohCalls = 0;
    await run(net, stub, async (input) => { dohCalls += 1; return delegatedDoh()(input); });
    expect(stub.calls).toEqual([]);
    expect(dohCalls).toBe(0);
    expect(readFileSync(path, 'utf8')).toBe(before);
    expect(ledgerSite(net, 'site-1').current_state).toBe('domain_ready');
    const index = readJson(indexPath(net)) as { sites: Array<{ site_id: string; status: string }> };
    expect(index.sites).toEqual([expect.objectContaining({ site_id: 'site-1', status: 'domain_ready' })]);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

// ---------- C3: existing-mode adoption ------------------------------------

test('C3: an existing-mode site with an active delegated zone is adopted', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'existing', state: 'approved', domainStatus: 'planned' }]);
  try {
    const stub = zonesStub();
    await run(net, stub);
    onlyGets(stub.calls);
    expect(stub.calls.map((call) => [call.domain, call.account])).toEqual([['site-1.fixture-2026.com', 'acct-a']]);
    const log = readJson(logPath(net, 'site-1')) as unknown as TerminalPurchaseLog;
    expect(log.status).toBe('domain_ready');
    expect(log.zone?.branch).toBe('adopted');
    expect(validateTerminalPurchaseLog(log).ok).toBe(true);
    const site = ledgerSite(net, 'site-1');
    expect(site.domain).toEqual({ mode: 'existing', name: 'site-1.fixture-2026.com', status: 'configured' });
    expect(site.current_state).toBe('domain_ready');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

// ---------- C4: pending zones halt per site; rerun finishes ---------------

test('C4: absent, inactive and undelegated zones halt their site unchanged while the others finish', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'purchased' },
    { siteId: 'site-3', mode: 'new', state: 'approved', domainStatus: 'purchased' },
    { siteId: 'site-4', mode: 'new', state: 'approved', domainStatus: 'purchased' }
  ]);
  try {
    const paths = ['site-1', 'site-2', 'site-3', 'site-4'].map((siteId) => writeLog(net, siteId, `${siteId}.fixture-2026.com`, { status: 'registered' }));
    const before = paths.map((path) => readFileSync(path, 'utf8'));
    const notReady = (domain: string): unknown => domain.startsWith('site-1.') ? noZones() : domain.startsWith('site-2.') ? pendingZonesFor(domain) : activeZonesFor(domain);
    const stub = zonesStub(notReady);
    const halt = await runIncomplete(net, stub, delegatedDoh({ 'site-3.fixture-2026.com': { [CF_DOH]: { kind: 'addresses', addresses: ['ns1.registrar-parking.example.', 'ns2.registrar-parking.example.'] }, [GOOGLE_DOH]: { kind: 'addresses', addresses: ['ns1.registrar-parking.example.', 'ns2.registrar-parking.example.'] } } }));
    onlyGets(stub.calls);
    expect(failedSites(halt)).toEqual({
      'site-1': 'CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT',
      'site-2': 'CF_ZONE_NOT_ACTIVE',
      'site-3': 'CF_ZONE_DELEGATION_MISMATCH'
    });
    expect(halt.message).toContain('site-1');
    expect(halt.message).toContain('site-2');
    expect(halt.message).toContain('site-3');
    for (const [position, siteId] of ['site-1', 'site-2', 'site-3'].entries()) {
      expect(readFileSync(paths[position], 'utf8')).toBe(before[position]);
      expect(ledgerSite(net, siteId).current_state).toBe('approved');
    }
    expect(ledgerSite(net, 'site-4').current_state).toBe('domain_ready');

    const rerun = zonesStub();
    const outcome = await run(net, rerun);
    expect(outcome.ok).toBe(true);
    expect(rerun.calls.map((call) => call.domain).sort()).toEqual(['site-1.fixture-2026.com', 'site-2.fixture-2026.com', 'site-3.fixture-2026.com']);
    for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
      expect(ledgerSite(net, siteId).current_state).toBe('domain_ready');
      expect(readJson(logPath(net, siteId)).status).toBe('domain_ready');
    }
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C4: a new-mode site not yet registered counts toward NETWORK_INCOMPLETE with no lookup', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'purchased' }
  ]);
  try {
    writeLog(net, 'site-2', 'site-2.fixture-2026.com', { status: 'registered', cf_assigned_hosting_account_id: 'acct-b' });
    const stub = zonesStub();
    const halt = await runIncomplete(net, stub);
    expect(Object.keys(failedSites(halt))).toEqual(['site-1']);
    expect(stub.calls.map((call) => call.domain)).toEqual(['site-2.fixture-2026.com']);
    expect(existsSync(logPath(net, 'site-1'))).toBe(false);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('F4: a missing account token halts only the affected site', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'existing', state: 'approved', domainStatus: 'planned' },
    { siteId: 'site-2', mode: 'existing', state: 'approved', domainStatus: 'planned' }
  ]);
  try {
    const stub = zonesStub();
    await expect(runDomainReady({
      configPath: net.configPath,
      ledgerPath: net.ledgerPath,
      networkRoot: net.networkRoot,
      fetcher: stub.fetcher,
      resolveToken: async (account): Promise<string> => {
        if (account.account_id === 'acct-a') throw new SecretHalt('MISSING_ENV', account.api_token_env, '.env');
        return 'fixture-token';
      },
      queryDns: delegatedDoh()
    })).rejects.toMatchObject({
      code: 'NETWORK_INCOMPLETE',
      site_outcomes: [
        { site_id: 'site-1', result: 'failed', code: 'MISSING_ENV', context: { env_var: 'CF_A_TOKEN' } },
        { site_id: 'site-2', result: 'done' }
      ]
    });
    expect(stub.calls.map((call) => call.account)).toEqual(['acct-b']);
    expect(ledgerSite(net, 'site-1').current_state).toBe('approved');
    expect(ledgerSite(net, 'site-2').current_state).toBe('domain_ready');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C4: the managed CLI log reads FAILED while a site is pending and DONE once every site is ready', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }]);
  try {
    writeLog(net, 'site-1', 'site-1.fixture-2026.com', { status: 'registered' });
    const specRoot = join(net.root, '.spec');
    const handoffReference = '/.spec/orchestrator/handoffs/domain-ready.json';
    const outputReference = '/.spec/domain-ready.md';
    const handoffPath = join(specRoot, 'orchestrator', 'handoffs', 'domain-ready.json');
    const outputPath = join(specRoot, 'domain-ready.md');
    mkdirSync(dirname(handoffPath), { recursive: true });
    writeFileSync(handoffPath, JSON.stringify({
      $schema: 'handoff-v1', id: 'domain-ready-1', skill: 'dev-cf-domain-purchase', mode: 'direct', route: 'default',
      inputs: { network_config_path: net.configPath, ledger_path: net.ledgerPath, network_root: net.networkRoot },
      outputs: { log_path: outputReference }
    }));
    // The child replays a pending zone through the global fetch the skill's
    // transport delegates to; a pending zone halts before any NS read. Any
    // non-GET call is refused.
    const launch = (): { exitCode: number; stderr: string } => {
      const preloadPath = join(net.root, 'dispatch.ts');
      writeFileSync(preloadPath, `
import { openDeclaredOutputWindow } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/hook-state'))};
import { normalizeRepoRelative } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/paths'))};
openDeclaredOutputWindow(normalizeRepoRelative(${JSON.stringify(handoffReference)}), {
  handoff_path: ${JSON.stringify(handoffReference)},
  exact_paths: [normalizeRepoRelative(${JSON.stringify(outputReference)})], directory_roots: []
});
const zones = JSON.parse(await Bun.file(${JSON.stringify(join(__dirname, 'fixtures', 'recorded', 'zones-active.json'))}).text());
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  if ((init?.method ?? 'GET') !== 'GET') return new Response('refused', { status: 405 });
  const name = new URL(url).searchParams.get('name');
  return Response.json({ ...zones, result: [{ ...zones.result[0], name, status: 'pending' }] });
}) as typeof fetch;
`);
      const child = Bun.spawnSync({
        cmd: [process.execPath, '--preload', preloadPath, join(REPO_ROOT, '.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts'), handoffPath],
        cwd: REPO_ROOT,
        env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot, CF_A_TOKEN: 'fixture-token', CF_B_TOKEN: 'fixture-token' },
        stdout: 'pipe', stderr: 'pipe'
      });
      return { exitCode: child.exitCode, stderr: child.stderr.toString() };
    };
    const facts = (): { outcome: string; outcomes: SiteOutcome[] } => {
      const content = readFileSync(outputPath, 'utf8');
      const parsed = readLogFacts(outputPath, { skill: 'dev-cf-domain-purchase', route: 'default', entries: ['phases/per-network'], unit_ids: [] });
      return { outcome: parsed.outcome, outcomes: (JSON.parse(removeFrontmatter(content)) as { site_outcomes: SiteOutcome[] }).site_outcomes };
    };
    const pending = launch();
    expect(pending.exitCode, pending.stderr).toBe(1);
    expect(facts().outcome).toBe('FAILED');
    expect(facts().outcomes).toEqual([expect.objectContaining({ site_id: 'site-1', result: 'failed', code: 'CF_ZONE_NOT_ACTIVE' })]);
    expect(ledgerSite(net, 'site-1').current_state).toBe('approved');

    await run(net, zonesStub());
    const ready = launch();
    expect(ready.exitCode, ready.stderr).toBe(0);
    expect(facts().outcome).toBe('DONE');
    expect(ledgerSite(net, 'site-1').current_state).toBe('domain_ready');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

// delegation-reads-public-dns criterion 2 at the command boundary: no
// resolver returned a set, so the site halts CF_ZONE_DELEGATION_UNVERIFIED
// with its purchase log and ledger state unchanged and the run reports the
// code in NETWORK_INCOMPLETE.
test('delegation-unverified: the command leaves the log and ledger unchanged and reports the code in NETWORK_INCOMPLETE', async () => {
  const cases: Array<{ name: string; outcome: DohOutcome }> = [
    { name: 'nxdomain', outcome: { kind: 'nxdomain' } },
    { name: 'no-answer', outcome: { kind: 'no-answer' } },
    { name: 'failure', outcome: { kind: 'failure', error: 'ECONNREFUSED' } }
  ];
  for (const edge of cases) {
    const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }]);
    try {
      const path = writeLog(net, 'site-1', 'site-1.fixture-2026.com', { status: 'registered' });
      const logBefore = readFileSync(path, 'utf8');
      const ledgerBefore = readFileSync(net.ledgerPath, 'utf8');
      const stub = zonesStub();
      const queryDns: CloudflareTransport['queryDns'] = async (input) => ({
        positive: new Map(),
        outcomes: [{ resolver: input.resolvers[0], type: 2, outcome: edge.outcome }]
      });
      const halt = await runIncomplete(net, stub, queryDns);
      expect(failedSites(halt), edge.name).toEqual({ 'site-1': 'CF_ZONE_DELEGATION_UNVERIFIED' });
      const site = halt.site_outcomes.find((outcome) => outcome.site_id === 'site-1');
      expect(String(site?.context?.resolver_outcomes), edge.name).toContain(CF_DOH + ': ');
      expect(String(site?.context?.resolver_outcomes), edge.name).toContain(GOOGLE_DOH + ': ');
      expect(String(site?.context?.resolver_outcomes), edge.name).toContain(edge.outcome.kind === 'failure' ? 'ECONNREFUSED' : edge.outcome.kind);
      expect(readFileSync(path, 'utf8'), edge.name).toBe(logBefore);
      expect(readFileSync(net.ledgerPath, 'utf8'), edge.name).toBe(ledgerBefore);
    } finally {
      rmSync(net.root, { recursive: true, force: true });
    }
  }
});

// ---------- C5: lock, transition and GET-only ------------------------------

test('C5: a held purchase lock refuses before any outside call and changes nothing', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'approved', domainStatus: 'purchased' }]);
  try {
    const path = writeLog(net, 'site-1', 'site-1.fixture-2026.com', { status: 'registered' });
    const before = readFileSync(path, 'utf8');
    const ledgerBefore = readFileSync(net.ledgerPath, 'utf8');
    writeFileSync(join(dirname(net.ledgerPath), 'purchase-domains.lock'), JSON.stringify({ pid: 1, host: 'other-host', started_at: NOW }));
    const stub = zonesStub();
    let dohCalls = 0;
    let caught: unknown = null;
    try {
      await run(net, stub, async (input) => { dohCalls += 1; return delegatedDoh()(input); });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(DomainPurchaseHalt);
    expect((caught as DomainPurchaseHalt).code).toBe('PURCHASE_LOCK_HELD');
    expect(stub.calls).toEqual([]);
    expect(dohCalls).toBe(0);
    expect(readFileSync(path, 'utf8')).toBe(before);
    expect(readFileSync(net.ledgerPath, 'utf8')).toBe(ledgerBefore);
    expect(existsSync(join(dirname(net.ledgerPath), 'purchase-domains.lock'))).toBe(true);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('F1: a site completed by the preceding lock holder is skipped', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'existing', state: 'approved', domainStatus: 'planned' }]);
  try {
    const ledgerBefore = readFileSync(net.ledgerPath, 'utf8');
    await run(net, zonesStub());
    const ledgerAfter = readFileSync(net.ledgerPath, 'utf8');
    const adoptionLogPath = logPath(net, 'site-1');
    const adoptionLog = readFileSync(adoptionLogPath, 'utf8');
    writeFileSync(net.ledgerPath, ledgerBefore);
    const stub = zonesStub();
    const result = await runDomainReady({
      configPath: net.configPath,
      ledgerPath: net.ledgerPath,
      networkRoot: net.networkRoot,
      fetcher: stub.fetcher,
      resolveToken: async () => 'fixture-token',
      queryDns: delegatedDoh(),
      now: () => {
        // The preceding holder finishes just before this run creates the lock.
        writeFileSync(net.ledgerPath, ledgerAfter);
        return NOW;
      }
    });
    expect(result.ok).toBe(true);
    expect(stub.calls).toEqual([]);
    expect(readFileSync(adoptionLogPath, 'utf8')).toBe(adoptionLog);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('C5: a site whose state cannot reach domain_ready is refused before its lookup while the others finish', async () => {
  const net = makeNetwork([
    { siteId: 'site-1', mode: 'new', state: 'building', domainStatus: 'purchased' },
    { siteId: 'site-2', mode: 'new', state: 'approved', domainStatus: 'purchased' },
    { siteId: 'site-3', mode: 'existing', state: 'built', domainStatus: 'planned' }
  ]);
  try {
    const refusedLog = writeLog(net, 'site-1', 'site-1.fixture-2026.com', { status: 'registered' });
    const before = readFileSync(refusedLog, 'utf8');
    writeLog(net, 'site-2', 'site-2.fixture-2026.com', { status: 'registered', cf_assigned_hosting_account_id: 'acct-b' });
    const stub = zonesStub();
    const halt = await runIncomplete(net, stub);
    onlyGets(stub.calls);
    expect(failedSites(halt)).toEqual({ 'site-1': 'SATELLITE_ILLEGAL_SITE_TRANSITION', 'site-3': 'SATELLITE_ILLEGAL_SITE_TRANSITION' });
    expect(stub.calls.map((call) => call.domain)).toEqual(['site-2.fixture-2026.com']);
    expect(readFileSync(refusedLog, 'utf8')).toBe(before);
    expect(existsSync(logPath(net, 'site-3'))).toBe(false);
    expect(ledgerSite(net, 'site-1').current_state).toBe('building');
    expect(ledgerSite(net, 'site-3').current_state).toBe('built');
    expect(ledgerSite(net, 'site-2').current_state).toBe('domain_ready');
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

// ---------- delegation-reads-public-dns criterion 6: offline seam ---------
// The managed CLI runs with no injected DoH dependency under
// installOfflineCloudflare, so the production default wiring (the purchase
// core's resolver list, type 2, cloudflareTransport().queryDns and its
// offline fetch) answers the NS reads from the seam's zones.

const SEAM_DOMAIN = 'site-1.fixture-2026.com';
const SEAM_NS = ['margo.ns.cloudflare.com', 'trace.ns.cloudflare.com'];

const seamWorld: OfflineWorld = {
  account_id: 'acct-a',
  zones: [{ name: SEAM_DOMAIN, name_servers: SEAM_NS }],
  workers: []
};

// The child preload opens the declared-output window and records DoH inputs
// before forwarding each query to the offline seam.
const launchSeamCli = (net: FixtureNet, preloadPath: string): { exitCode: number; stdout: string; stderr: string; outputPath: string } => {
  const specRoot = join(net.root, '.spec');
  const handoffReference = '/.spec/orchestrator/handoffs/domain-ready.json';
  const outputReference = '/.spec/domain-ready.md';
  const handoffPath = join(specRoot, 'orchestrator', 'handoffs', 'domain-ready.json');
  const outputPath = join(specRoot, 'domain-ready.md');
  mkdirSync(dirname(handoffPath), { recursive: true });
  writeFileSync(handoffPath, JSON.stringify({
    $schema: 'handoff-v1', id: 'domain-ready-1', skill: 'dev-cf-domain-purchase', mode: 'direct', route: 'default',
    inputs: { network_config_path: net.configPath, ledger_path: net.ledgerPath, network_root: net.networkRoot },
    outputs: { log_path: outputReference }
  }));
  const wrapper = join(net.root, 'seam-dispatch.ts');
  writeFileSync(wrapper, `
import ${JSON.stringify(preloadPath)};
import { openDeclaredOutputWindow } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/hook-state'))};
import { normalizeRepoRelative } from ${JSON.stringify(join(REPO_ROOT, '.claude/hooks/infrastructure/paths'))};
import { cloudflareTransport } from ${JSON.stringify(join(REPO_ROOT, '.claude/skills/_shared/libraries/cf-transport'))};
openDeclaredOutputWindow(normalizeRepoRelative(${JSON.stringify(handoffReference)}), {
  handoff_path: ${JSON.stringify(handoffReference)},
  exact_paths: [normalizeRepoRelative(${JSON.stringify(outputReference)})], directory_roots: []
});
const transport = cloudflareTransport();
const queryDns = transport.queryDns;
// Give the registered fetch a different identity from the seam's global fetch.
transport.fetch = transport.fetch.bind(transport);
transport.queryDns = (input) => {
  console.log(JSON.stringify({
    perRequestCapMs: input.perRequestCapMs,
    usesTransportFetch: input.fetcher === transport.fetch
  }));
  return queryDns(input);
};
`);
  const child = Bun.spawnSync({
    cmd: [process.execPath, '--preload', wrapper, join(REPO_ROOT, '.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts'), handoffPath],
    cwd: REPO_ROOT,
    env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot, CF_A_TOKEN: 'fixture-token', CF_B_TOKEN: 'fixture-token' },
    stdout: 'pipe', stderr: 'pipe'
  });
  return { exitCode: child.exitCode, stdout: child.stdout.toString(), stderr: child.stderr.toString(), outputPath };
};

const seamFacts = (outputPath: string): { outcome: string; outcomes: SiteOutcome[] } => {
  const content = readFileSync(outputPath, 'utf8');
  const parsed = readLogFacts(outputPath, { skill: 'dev-cf-domain-purchase', route: 'default', entries: ['phases/per-network'], unit_ids: [] });
  return { outcome: parsed.outcome, outcomes: (JSON.parse(removeFrontmatter(content)) as { site_outcomes: SiteOutcome[] }).site_outcomes };
};

const dohQuestion = (detail: string): string | null => {
  const match = /name=([^&]+)&type=(\d+)/.exec(detail);
  return match === null ? null : `${match[1]} type ${match[2]}`;
};

test('delegation-reads-public-dns criterion 6: the offline seam answers production-wired NS reads and the site reaches domain_ready', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'existing', state: 'approved', domainStatus: 'planned', domain: SEAM_DOMAIN }]);
  const seamRoot = join(net.root, 'seam');
  try {
    const seam = await installOfflineCloudflare(seamRoot, seamWorld, { liveness: {}, kill_parent_after: null });
    const run = launchSeamCli(net, seam.preload_path);
    expect(run.exitCode, run.stderr).toBe(0);
    expect(run.stdout.trim().split('\n').map((line) => JSON.parse(line))).toEqual([
      { perRequestCapMs: 5000, usesTransportFetch: true },
      { perRequestCapMs: 5000, usesTransportFetch: true }
    ]);
    expect(seamFacts(run.outputPath).outcome).toBe('DONE');
    expect(ledgerSite(net, 'site-1').current_state).toBe('domain_ready');
    const log = readJson(logPath(net, 'site-1')) as unknown as TerminalPurchaseLog;
    expect(log.status).toBe('domain_ready');
    expect(log.zone?.branch).toBe('adopted');
    expect(log.propagation_check?.all_resolved).toBe(true);
    expect(log.propagation_check?.attempts).toHaveLength(2);
    const dohCalls = (await readOfflineCalls(seam)).filter((call) => call.kind === 'fetch' && (call.detail.includes('cloudflare-dns.com/dns-query') || call.detail.includes('dns.google/resolve')));
    expect(dohCalls).toHaveLength(2);
    expect(dohCalls.every((call) => dohQuestion(call.detail) === `${SEAM_DOMAIN} type 2`)).toBe(true);
    expect(dohCalls.some((call) => call.detail.includes('cloudflare-dns.com/dns-query'))).toBe(true);
    expect(dohCalls.some((call) => call.detail.includes('dns.google/resolve'))).toBe(true);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});

test('delegation-reads-public-dns criterion 6: controls.doh halts the site unverified with log and state unchanged', async () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'existing', state: 'approved', domainStatus: 'planned', domain: SEAM_DOMAIN }]);
  const seamRoot = join(net.root, 'seam');
  try {
    const seam = await installOfflineCloudflare(seamRoot, seamWorld, { liveness: {}, kill_parent_after: null, doh: { [SEAM_DOMAIN]: 'nxdomain' } });
    const logBefore = existsSync(logPath(net, 'site-1')) ? readFileSync(logPath(net, 'site-1'), 'utf8') : null;
    const ledgerBefore = readFileSync(net.ledgerPath, 'utf8');
    const run = launchSeamCli(net, seam.preload_path);
    expect(run.exitCode, run.stderr).toBe(1);
    expect(seamFacts(run.outputPath).outcome).toBe('FAILED');
    expect(seamFacts(run.outputPath).outcomes).toEqual([expect.objectContaining({ site_id: 'site-1', result: 'failed', code: 'CF_ZONE_DELEGATION_UNVERIFIED' })]);
    expect(readFileSync(net.ledgerPath, 'utf8')).toBe(ledgerBefore);
    expect(existsSync(logPath(net, 'site-1')) ? readFileSync(logPath(net, 'site-1'), 'utf8') : null).toBe(logBefore);
    const dohCalls = (await readOfflineCalls(seam)).filter((call) => call.kind === 'fetch' && (call.detail.includes('cloudflare-dns.com/dns-query') || call.detail.includes('dns.google/resolve')));
    expect(dohCalls).toHaveLength(2);
    expect(dohCalls.every((call) => dohQuestion(call.detail) === `${SEAM_DOMAIN} type 2`)).toBe(true);
  } finally {
    rmSync(net.root, { recursive: true, force: true });
  }
});
