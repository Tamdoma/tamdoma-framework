// brief-3 criterion 7: renderer-contract (0.4.0) purchase through registrar
// fetch fixtures only, plus the frozen 0.3.0 matrix surface.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'bun:test';
import { approveSatelliteGate } from '../../admin-satellite-approve/scripts/resolve-gate';
import { networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import type { AvailabilityResult, PurchaseSelection } from '../src/generated/domain-purchase-types';
import type { FetchLike, FetchLikeResponse } from '../libraries/domain-purchase-core';
import {
  DomainPurchaseHalt,
  assertPlannedDomainPurchasable,
  buildApprovalMatrix,
  enforceSpendCaps,
  fixturePath,
  plannedDomainCandidate,
} from '../libraries/domain-purchase-core';
import {
  assertNetworkPurchaseComplete,
  checkPurchaseApproval,
  purchaseApprovalFor,
  registrarPurchaseDeps,
  runRendererPurchase,
  type RendererPurchaseDeps,
} from '../libraries/purchase-approval';
import type { NetworkLedger, PurchaseApproval, SatelliteNetworkConfig, SiteLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const NETWORK_ID = 'purchase-renderer-2026-q3';

function response(status: number, body: unknown, headers: Record<string, string> = {}): FetchLikeResponse {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => typeof body === 'string' ? body : JSON.stringify(body),
    json: async () => body,
    headers: { get: (name: string) => headers[name.toLowerCase()] || headers[name] || null }
  };
}

function configFixture(siteIds: string[], modes: Record<string, 'new' | 'existing'> = {}): SatelliteNetworkConfig {
  return {
    _schema_version: '1.0.0',
    network_id: NETWORK_ID,
    client: { industry: 'roofing' },
    geography: { region: 'AZ', country: 'US' },
    strategy: { audit_evidence_ttl_days: 30 },
    infrastructure: {
      registrar: 'cloudflare',
      hosting: 'cloudflare_workers',
      rotation_strategy: 'balanced',
      cf_hosting_pool: [
        { cf_hosting_label: 'pool-a', account_id: 'acct-a', account_id_env: 'CF_A_ID', api_token_env: 'CF_A_TOKEN' },
        { cf_hosting_label: 'pool-b', account_id: 'acct-b', account_id_env: 'CF_B_ID', api_token_env: 'CF_B_TOKEN' }
      ],
      cf_deploy_rotation_strategy: 'round_robin'
    },
    sites: siteIds.map((siteId) => ({
      site_id: siteId,
      site_type: 'info_or_blog',
      target_city: 'Tucson',
      domain: { mode: modes[siteId] ?? 'new', preferred_name: siteId + '.example' }
    })),
    per_site_overrides: []
  };
}

function siteRow(siteId: string, mode: 'new' | 'existing', state: string, domainStatus: 'planned' | 'purchased' | 'configured' = 'planned'): SiteLedger {
  return {
    site_id: siteId,
    site_type: 'info_or_blog',
    current_state: state,
    artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + siteId,
    domain: { mode, name: siteId + '.example', status: domainStatus },
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-10T00:00:00.000Z'
  };
}

function ledgerFixture(sites: SiteLedger[], approval?: PurchaseApproval): NetworkLedger {
  const ledger: NetworkLedger = {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: 'hash',
    current_state: 'approved',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites,
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  };
  if (approval !== undefined) ledger.purchase_approval = approval;
  return ledger;
}

function recordedApproval(config: SatelliteNetworkConfig, ledger: NetworkLedger, overrides?: Partial<PurchaseApproval>): PurchaseApproval {
  return { ...purchaseApprovalFor(ledger, config, 'gate-handoff-1', { max_network_spend: 100, max_account_spend: 60 }), ...overrides };
}

interface RegistrarStub {
  availability: Record<string, { registrable: boolean; premium?: boolean; cost?: number }>;
  zone?: unknown;
  calls: { url: string; method: string }[];
}

function registrarFetcher(stub: RegistrarStub): FetchLike {
  const zonesPayload = JSON.parse(readFileSync(fixturePath('empirical', 'docs-fixture-2026-05-09', 'zones-list.json'), 'utf8')) as { result: Array<Record<string, unknown>> };
  return async (url: string, init: RequestInit) => {
    stub.calls.push({ url, method: init.method ?? 'GET' });
    if (url.includes('/registrar/domain-check')) {
      const body = JSON.parse(String(init.body)) as { domains: string[] };
      return response(200, {
        success: true,
        result: body.domains.map((name) => {
          const entry = stub.availability[name] ?? { registrable: true, cost: 10 };
          return {
            name,
            registrable: entry.registrable,
            reason: entry.registrable ? null : 'taken',
            tier: entry.premium ? 'premium' : 'standard',
            pricing: { registration_cost: entry.cost ?? 10, renewal_cost: entry.cost ?? 10, currency: 'USD' }
          };
        })
      });
    }
    if (url.includes('/registrar/registrations') && init.method === 'POST') {
      return response(202, { success: true, result: { id: 'reg-1' } });
    }
    if (url.includes('/registration-status')) {
      return response(200, { success: true, result: { status: 'succeeded' } });
    }
    if (url.includes('/zones?')) {
      const name = new URL(url).searchParams.get('name') ?? '';
      const zone = (stub.zone as Record<string, unknown> | undefined) ?? { ...zonesPayload.result[0], name };
      return response(200, { ...zonesPayload, result: [{ ...zone, name }] });
    }
    return response(404, { success: false, errors: [{ code: 404, message: 'unmatched ' + url }] });
  };
}

function deps(stub: RegistrarStub): RendererPurchaseDeps {
  return registrarPurchaseDeps(async () => ['a.ns.cloudflare.com', 'b.ns.cloudflare.com']);
}

const resolveToken = (account: { cf_hosting_label: string }): string => 'token-' + account.cf_hosting_label;

test('purchaseApprovalFor records planned names, assigned accounts and caps for affected sites', () => {
  const config = configFixture(['site-1', 'site-2', 'site-3'], { 'site-3': 'existing' });
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'audited'), siteRow('site-2', 'new', 'audited'), siteRow('site-3', 'existing', 'audited')]);
  const approval = purchaseApprovalFor(ledger, config, 'gate-handoff-1', { max_network_spend: 100, max_account_spend: 60 });
  expect(approval.gate_handoff_id).toBe('gate-handoff-1');
  expect(approval.currency).toBe('USD');
  expect(approval.max_network_spend).toBe(100);
  expect(approval.max_account_spend).toBe(60);
  expect(approval.sites.map((site) => site.site_id)).toEqual(['site-1', 'site-2', 'site-3']);
  expect(approval.sites.map((site) => site.name)).toEqual(['site-1.example', 'site-2.example', 'site-3.example']);
  expect(approval.sites[0].account_id).toBe('acct-a');
  expect(approval.sites[1].account_id).toBe('acct-b');
  expect(approval.sites[2].mode).toBe('existing');
});

test('checkPurchaseApproval halts PURCHASE_APPROVAL_MISSING before any network work', () => {
  const config = configFixture(['site-1']);
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'audited')]);
  const result = checkPurchaseApproval(null, ledger, config);
  expect(!result.ok && result.error.code === 'PURCHASE_APPROVAL_MISSING').toBe(true);
});

test('checkPurchaseApproval halts PURCHASE_APPROVAL_STALE naming the drifted site', () => {
  const config = configFixture(['site-1', 'site-2']);
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'audited'), siteRow('site-2', 'new', 'audited')]);
  const approval = recordedApproval(config, ledger);
  approval.sites[1].name = 'renamed.example';
  const result = checkPurchaseApproval(approval, ledger, config);
  expect(!result.ok && result.error.code === 'PURCHASE_APPROVAL_STALE').toBe(true);
  if (!result.ok) expect(result.error.context.site_id).toBe('site-2');
});

test('checkPurchaseApproval halts PURCHASE_APPROVAL_STALE when the assigned account moved', () => {
  const config = configFixture(['site-1']);
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'audited')]);
  const approval = recordedApproval(config, ledger);
  approval.sites[0].account_id = 'acct-other';
  const result = checkPurchaseApproval(approval, ledger, config);
  expect(!result.ok && result.error.code === 'PURCHASE_APPROVAL_STALE').toBe(true);
});

test('recorded approval purchases planned names and adopts existing sites through the registrar stub', async () => {
  const config = configFixture(['site-1', 'site-2'], { 'site-2': 'existing' });
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'approved'), siteRow('site-2', 'existing', 'approved')]);
  ledger.purchase_approval = recordedApproval(config, ledger);
  const stub: RegistrarStub = { availability: { 'site-1.example': { registrable: true, cost: 12 } }, calls: [] };
  const result = await runRendererPurchase({ ledger, config, fetcher: registrarFetcher(stub), resolveToken, deps: deps(stub) });
  const bySite = new Map(result.outcomes.map((outcome) => [outcome.site_id, outcome]));
  expect(bySite.get('site-1')?.status).toBe('registered');
  expect(bySite.get('site-2')?.status).toBe('adopted');
  expect(stub.calls.some((call) => call.method === 'POST' && call.url.includes('/registrar/registrations'))).toBe(true);
  expect(stub.calls.every((call) => !call.url.includes('site-2.example/registrar'))).toBe(true);
  expect(stub.calls.some((call) => call.url.includes('/zones?') && call.url.includes('site-2.example'))).toBe(true);
  const complete = assertNetworkPurchaseComplete(ledger, config, result.outcomes);
  expect(complete.ok).toBe(true);
});

test('missing approval halts before any registrar call', async () => {
  const config = configFixture(['site-1']);
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'approved')]);
  const stub: RegistrarStub = { availability: {}, calls: [] };
  await expect(runRendererPurchase({ ledger, config, fetcher: registrarFetcher(stub), resolveToken, deps: deps(stub) })).rejects.toMatchObject({ code: 'PURCHASE_APPROVAL_MISSING' });
  expect(stub.calls.length).toBe(0);
});

test('stale approval halts before any registrar call', async () => {
  const config = configFixture(['site-1']);
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'approved')]);
  const approval = recordedApproval(config, ledger);
  approval.sites[0].account_id = 'acct-other';
  ledger.purchase_approval = approval;
  const stub: RegistrarStub = { availability: {}, calls: [] };
  await expect(runRendererPurchase({ ledger, config, fetcher: registrarFetcher(stub), resolveToken, deps: deps(stub) })).rejects.toMatchObject({ code: 'PURCHASE_APPROVAL_STALE' });
  expect(stub.calls.length).toBe(0);
});

test('over-cap planned price halts that site PLANNED_DOMAIN_UNAVAILABLE and writes no POST for it', async () => {
  const config = configFixture(['site-1']);
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'approved')]);
  ledger.purchase_approval = { ...recordedApproval(config, ledger), max_network_spend: 5, max_account_spend: 60 };
  const stub: RegistrarStub = { availability: { 'site-1.example': { registrable: true, cost: 12 } }, calls: [] };
  const result = await runRendererPurchase({ ledger, config, fetcher: registrarFetcher(stub), resolveToken, deps: deps(stub) });
  const outcome = result.outcomes[0];
  expect(outcome.status === 'halted' && outcome.code === 'PLANNED_DOMAIN_UNAVAILABLE').toBe(true);
  expect(stub.calls.some((call) => call.method === 'POST' && call.url.includes('/registrar/registrations'))).toBe(false);
});

test('unavailable and premium planned names halt PLANNED_DOMAIN_UNAVAILABLE per site while peers continue', async () => {
  const config = configFixture(['site-1', 'site-2', 'site-3']);
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'approved'), siteRow('site-2', 'new', 'approved'), siteRow('site-3', 'new', 'approved')]);
  ledger.purchase_approval = recordedApproval(config, ledger);
  const stub: RegistrarStub = {
    availability: {
      'site-1.example': { registrable: false },
      'site-2.example': { registrable: true, premium: true, cost: 900 },
      'site-3.example': { registrable: true, cost: 10 }
    },
    calls: []
  };
  const result = await runRendererPurchase({ ledger, config, fetcher: registrarFetcher(stub), resolveToken, deps: deps(stub) });
  const bySite = new Map(result.outcomes.map((outcome) => [outcome.site_id, outcome]));
  expect(bySite.get('site-1')?.status === 'halted' && (bySite.get('site-1') as { code: string }).code === 'PLANNED_DOMAIN_UNAVAILABLE').toBe(true);
  expect(bySite.get('site-2')?.status === 'halted' && (bySite.get('site-2') as { code: string }).code === 'PLANNED_DOMAIN_UNAVAILABLE').toBe(true);
  expect(bySite.get('site-3')?.status).toBe('registered');
  expect(stub.calls.filter((call) => call.method === 'POST' && call.url.includes('/registrar/registrations')).length).toBe(1);
  const complete = assertNetworkPurchaseComplete(ledger, config, result.outcomes);
  expect(!complete.ok && complete.error.code === 'NETWORK_INCOMPLETE').toBe(true);
  if (!complete.ok) expect(String(complete.error.context.sites)).toContain('site-1');
  if (!complete.ok) expect(String(complete.error.context.sites)).toContain('site-2');
  if (!complete.ok) expect(String(complete.error.context.sites)).not.toContain('site-3');
});

test('all-ready affected sites skip purchase with no approval read and no network calls', async () => {
  const config = configFixture(['site-1', 'site-2']);
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'domain_ready', 'purchased'), siteRow('site-2', 'new', 'live', 'configured')]);
  const stub: RegistrarStub = { availability: {}, calls: [] };
  const result = await runRendererPurchase({ ledger, config, fetcher: registrarFetcher(stub), resolveToken, deps: deps(stub) });
  expect(result.approval).toBeNull();
  expect(result.outcomes.every((outcome) => outcome.status === 'skipped_ready')).toBe(true);
  expect(stub.calls.length).toBe(0);
});

test('rerun skips ready sites and only purchases pending ones', async () => {
  const config = configFixture(['site-1', 'site-2']);
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'domain_ready', 'purchased'), siteRow('site-2', 'new', 'approved')]);
  ledger.purchase_approval = recordedApproval(config, ledger);
  const stub: RegistrarStub = { availability: { 'site-2.example': { registrable: true, cost: 10 } }, calls: [] };
  const result = await runRendererPurchase({ ledger, config, fetcher: registrarFetcher(stub), resolveToken, deps: deps(stub) });
  const bySite = new Map(result.outcomes.map((outcome) => [outcome.site_id, outcome]));
  expect(bySite.get('site-1')?.status).toBe('skipped_ready');
  expect(bySite.get('site-2')?.status).toBe('registered');
  expect(stub.calls.every((call) => !call.url.includes('site-1.example'))).toBe(true);
});

test('assertPlannedDomainPurchasable remaps registrar flip and cap breach to PLANNED_DOMAIN_UNAVAILABLE', () => {
  const priced: PurchaseSelection[] = [{ site_id: 'site-0', account_id: 'acct-a', domain: 'site-0.example', registration_cost: 50, currency: 'USD' }];
  const caps = { max_network_spend: 60, max_account_spend: 60 };
  const overCap = assertPlannedDomainPurchasable('site-1', 'site-1.example', 'acct-a', [availabilityResult('site-1.example', true, false, 20)], priced, caps);
  expect(!overCap.ok && overCap.error.code === 'PLANNED_DOMAIN_UNAVAILABLE').toBe(true);
  const flipped = assertPlannedDomainPurchasable('site-1', 'site-1.example', 'acct-a', [availabilityResult('site-1.example', false, false, 10)], [], caps);
  expect(!flipped.ok && flipped.error.code === 'PLANNED_DOMAIN_UNAVAILABLE').toBe(true);
  const ok = assertPlannedDomainPurchasable('site-1', 'site-1.example', 'acct-a', [availabilityResult('site-1.example', true, false, 10)], [], caps);
  expect(ok.ok && ok.value.registration_cost === 10 && ok.value.account_id === 'acct-a').toBe(true);
});

function availabilityResult(name: string, registrable: boolean, premium: boolean, cost: number): AvailabilityResult {
  return { name, registrable, premium, reason: registrable ? null : 'taken', pricing: { registration_cost: cost, renewal_cost: cost, currency: 'USD' } };
}

test('planned candidate list is exactly the ledger name and never generated', () => {
  const candidate = plannedDomainCandidate({ name: 'site-1.example' });
  expect(candidate.domain).toBe('site-1.example');
  expect(candidate.slugType).toBe('operator-supplied');
});

test('existing-only pending surface adopts every site through a caps-free approval', async () => {
  const config = configFixture(['site-1', 'site-2'], { 'site-1': 'existing', 'site-2': 'existing' });
  const ledger = ledgerFixture([siteRow('site-1', 'existing', 'approved'), siteRow('site-2', 'existing', 'approved')]);
  ledger.purchase_approval = purchaseApprovalFor(ledger, config, 'gate-handoff-1');
  expect(!('max_network_spend' in ledger.purchase_approval), 'approval recorded without caps').toBe(true);
  const stub: RegistrarStub = { availability: {}, calls: [] };
  const result = await runRendererPurchase({ ledger, config, fetcher: registrarFetcher(stub), resolveToken, deps: deps(stub) });
  expect(result.outcomes.every((outcome) => outcome.status === 'adopted')).toBe(true);
  expect(result.approval).not.toBeNull();
  expect(stub.calls.filter((call) => call.method === 'POST' && call.url.includes('/registrar/registrations')).length).toBe(0, 'adoption never POSTs a registration');
  expect(stub.calls.filter((call) => call.url.includes('/zones?')).length).toBe(2);
  const complete = assertNetworkPurchaseComplete(ledger, config, result.outcomes);
  expect(complete.ok).toBe(true);
});

test('caps-free approval with a pending new site halts PURCHASE_CAPS_MISSING instead of billing uncapped', async () => {
  const config = configFixture(['site-1', 'site-2'], { 'site-2': 'existing' });
  const ledger = ledgerFixture([siteRow('site-1', 'new', 'approved'), siteRow('site-2', 'existing', 'approved')]);
  // Hand-built caps-free record: the gate can only produce this with no
  // pending new-mode site, so reaching a new-mode purchase with it means the
  // ledger drifted and must not bill.
  ledger.purchase_approval = purchaseApprovalFor(ledgerFixture([siteRow('site-2', 'existing', 'approved')]), configFixture(['site-2'], { 'site-2': 'existing' }), 'gate-handoff-1');
  ledger.purchase_approval.sites = [
    { site_id: 'site-1', name: 'site-1.example', mode: 'new', account_id: 'acct-a' },
    { site_id: 'site-2', name: 'site-2.example', mode: 'existing', account_id: 'acct-b' }
  ];
  const stub: RegistrarStub = { availability: { 'site-1.example': { registrable: true, cost: 10 } }, calls: [] };
  const result = await runRendererPurchase({ ledger, config, fetcher: registrarFetcher(stub), resolveToken, deps: deps(stub) });
  const bySite = new Map(result.outcomes.map((outcome) => [outcome.site_id, outcome]));
  expect(bySite.get('site-1')?.status === 'halted' && (bySite.get('site-1') as { code: string }).code === 'PURCHASE_CAPS_MISSING').toBe(true);
  expect(stub.calls.some((call) => call.method === 'POST' && call.url.includes('/registrar/registrations'))).toBe(false);
});

test('checkPurchaseApproval halts PURCHASE_APPROVAL_STALE when a site mode drifted after approval', () => {
  const config = configFixture(['site-1'], { 'site-1': 'existing' });
  const ledger = ledgerFixture([siteRow('site-1', 'existing', 'approved')]);
  const approval = recordedApproval(config, ledger);
  approval.sites[0].mode = 'new';
  const result = checkPurchaseApproval(approval, ledger, config);
  expect(!result.ok && result.error.code === 'PURCHASE_APPROVAL_STALE').toBe(true);
});

test('approve refuses a frozen 0.3.0 ledger; matrix math stays byte-identical', async () => {
  const frozen = ledgerFixture([siteRow('site-1', 'new', 'audited')]);
  frozen._schema_version = '0.3.0';
  const specRoot = mkdtempSync(join(tmpdir(), 'purchase-frozen-'));
  const previousSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  try {
    process.env.TAMDOMA_TEST_SPEC_ROOT = specRoot;
    const ledgerPath = networkLedgerPath(NETWORK_ID);
    mkdirSync(dirname(ledgerPath), { recursive: true });
    writeFileSync(ledgerPath, JSON.stringify(frozen) + '\n');
    await expect(approveSatelliteGate(NETWORK_ID)).rejects.toThrow('SATELLITE_APPROVAL_REFUSED');
  } finally {
    if (previousSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = previousSpecRoot;
    rmSync(specRoot, { recursive: true, force: true });
  }
  const selections: PurchaseSelection[] = [
    { site_id: 'site-1', account_id: 'acct-a', domain: 'one.example', registration_cost: 12, currency: 'USD' },
    { site_id: 'site-2', account_id: 'acct-b', domain: 'two.example', registration_cost: 13, currency: 'USD' }
  ];
  const matrix = buildApprovalMatrix(selections);
  expect(matrix.total_cost).toBe(25);
  expect(enforceSpendCaps(matrix, 30, 30).ok).toBe(true);
  expect(!enforceSpendCaps(matrix, 20, 30).ok).toBe(true);
});
