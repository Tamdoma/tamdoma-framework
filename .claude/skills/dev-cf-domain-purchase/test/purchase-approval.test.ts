// purchase-command: the kept approval surface — purchaseApprovalFor,
// checkPurchaseApproval, the work-set derivation, the registrable/caps split,
// and the frozen 0.3.0 matrix surface.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'bun:test';
import { approveSatelliteGate } from '../../admin-satellite-approve/scripts/resolve-gate';
import { networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import type { PurchaseSelection } from '../src/generated/domain-purchase-types';
import {
  assertPlannedDomainRegistrable,
  assertPurchaseTotalsWithinCaps,
  assertPurchaseWithinCaps,
  buildApprovalMatrix,
  enforceSpendCaps,
  parseDomainCheckDomains,
  purchaseTotalMatrices,
} from '../libraries/domain-purchase-core';
import {
  assignedHostingAccounts,
  checkPurchaseApproval,
  purchaseApprovalFor,
  siteDomainReady,
  sitesNeedingPurchase,
} from '../libraries/purchase-approval';
import type { NetworkLedger, PurchaseApproval, SatelliteNetworkConfig, SiteLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const NETWORK_ID = 'purchase-renderer-2026-q3';

function configFixture(siteIds: string[], modes: Record<string, 'new' | 'existing'> = {}, networkId: string = NETWORK_ID): SatelliteNetworkConfig {
  return {
    _schema_version: '1.0.0',
    network_id: networkId,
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

function ledgerFixture(sites: SiteLedger[], approval?: PurchaseApproval, networkId: string = NETWORK_ID, schemaVersion: string = '0.4.0'): NetworkLedger {
  const ledger: NetworkLedger = {
    _schema_version: schemaVersion,
    network_id: networkId,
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

test('checkPurchaseApproval halts PURCHASE_APPROVAL_STALE when a site mode drifted after approval', () => {
  const config = configFixture(['site-1'], { 'site-1': 'existing' });
  const ledger = ledgerFixture([siteRow('site-1', 'existing', 'approved')]);
  const approval = recordedApproval(config, ledger);
  approval.sites[0].mode = 'new';
  const result = checkPurchaseApproval(approval, ledger, config);
  expect(!result.ok && result.error.code === 'PURCHASE_APPROVAL_STALE').toBe(true);
});


test('sitesNeedingPurchase and siteDomainReady split ready from pending surfaces', () => {
  const config = configFixture(['site-1', 'site-2', 'site-3'], { 'site-3': 'existing' });
  const ledger = ledgerFixture([
    siteRow('site-1', 'new', 'approved'),
    siteRow('site-2', 'new', 'domain_ready', 'purchased'),
    siteRow('site-3', 'existing', 'approved')
  ]);
  const needing = sitesNeedingPurchase(ledger, config).map((site) => site.site_id);
  expect(needing).toEqual(['site-1', 'site-2', 'site-3']);
  expect(siteDomainReady(ledger.sites[0])).toBe(false);
  expect(siteDomainReady(ledger.sites[1])).toBe(true);
  expect(siteDomainReady(ledger.sites[2])).toBe(false);
  const accounts = assignedHostingAccounts(config, ledger, needing);
  expect(accounts.get('site-1')?.account_id).toBe('acct-a');
  expect(accounts.get('site-2')?.account_id).toBe('acct-b');
});

test('the registrable step and caps step compose the pre-POST gate', () => {
  const entry = parseDomainCheckDomains({ result: { domains: [{ name: 'site-1.example', registrable: true, tier: 'standard', pricing: { registration_cost: '20', renewal_cost: '20', currency: 'USD' } }] } })[0];
  const ok = assertPlannedDomainRegistrable('site-1', entry, 'USD');
  expect(ok.ok && ok.value.registration_cost === 20 && ok.value.currency === 'USD').toBe(true);
  if (!ok.ok) return;
  const overCap = assertPurchaseWithinCaps({ total_cost: 50, per_account_cost: { 'acct-a': 50 } }, ok.value, 'acct-a', { max_network_spend: 60, max_account_spend: 60 });
  expect(!overCap.ok && overCap.error.code === 'NETWORK_TOTAL_SPEND_CAP_EXCEEDED').toBe(true);
  const flipped = assertPlannedDomainRegistrable('site-1', { name: 'site-1.example', registrable: false, tier: 'standard', reason: 'taken', pricing: null }, 'USD');
  expect(!flipped.ok && flipped.error.code === 'PLANNED_DOMAIN_UNAVAILABLE').toBe(true);
  const within = assertPurchaseWithinCaps({ total_cost: 10, per_account_cost: { 'acct-a': 10 } }, ok.value, 'acct-a', { max_network_spend: 60, max_account_spend: 60 });
  expect(within.ok).toBe(true);
});

test('a new name with no finite positive renewal_cost is not registrable with reason renewal_unpriced', () => {
  for (const renewal of ['0', '-9', 'not-a-price', null]) {
    const entry = parseDomainCheckDomains({ result: { domains: [{ name: 'site-1.example', registrable: true, tier: 'standard', pricing: { currency: 'USD', registration_cost: '11.17', renewal_cost: renewal } }] } })[0];
    const quote = assertPlannedDomainRegistrable('site-1', entry, 'USD');
    expect(quote.ok, 'renewal ' + String(renewal) + ' must not be registrable').toBe(false);
    if (!quote.ok) {
      expect(quote.error.code).toBe('PLANNED_DOMAIN_UNAVAILABLE');
      expect(quote.error.context.reason).toBe('renewal_unpriced');
    }
  }
  const missing = parseDomainCheckDomains({ result: { domains: [{ name: 'site-1.example', registrable: true, tier: 'standard' }] } })[0];
  const noPricing = assertPlannedDomainRegistrable('site-1', missing, 'USD');
  expect(noPricing.ok).toBe(false);
  if (!noPricing.ok) expect(noPricing.error.context.reason === 'unpriced' || noPricing.error.context.reason === 'renewal_unpriced', 'missing pricing is rejected, reason: ' + String(noPricing.error.context.reason)).toBe(true);
  const ok = assertPlannedDomainRegistrable('site-1', parseDomainCheckDomains({ result: { domains: [{ name: 'site-1.example', registrable: true, tier: 'standard', pricing: { currency: 'USD', registration_cost: '11.17', renewal_cost: '11.17' } }] } })[0], 'USD');
  expect(ok.ok, 'a positive renewal stays registrable').toBe(true);
  if (ok.ok) {
    expect(ok.value.renewal_cost).toBeCloseTo(11.17, 2);
    expect(ok.value.renewal_cost_cents).toBe(1117);
  }
});

test('purchaseTotalMatrices sums integer cents once: equal caps pass, a per-account renewal breach names yearly renewal', () => {
  const selections = [
    { site_id: 'site-1', account_id: 'acct-a', registration_cost: 10.10, renewal_cost: 10.10, currency: 'USD' },
    { site_id: 'site-2', account_id: 'acct-b', registration_cost: 10.20, renewal_cost: 30.20, currency: 'USD' }
  ];
  const prior = { total_cost: 10.30, per_account_cost: { 'acct-a': 10.30 } };
  const { registration, renewal } = purchaseTotalMatrices(selections, prior);
  // 10.10 + 10.20 + 10.30 = 30.6 exactly in cents; a dollar sum drifts
  // (30.59999...) and an equal cap of 30.6 reads as exceeded.
  expect(registration.total_cost).toBe(30.6);
  expect(registration.per_account_cost['acct-a']).toBe(20.4);
  expect(registration.per_account_cost['acct-b']).toBe(10.2);
  expect(renewal.total_cost).toBe(40.3);
  expect(renewal.per_account_cost['acct-b']).toBe(30.2);
  expect(renewal.currency).toBe('USD');

  const caps = { max_network_spend: 40.3, max_account_spend: 30.2 };
  const within = assertPurchaseTotalsWithinCaps(selections, { total_cost: 0, per_account_cost: {} }, caps);
  expect(within.ok, 'caps equal to the printed totals pass').toBe(true);
  const breach = assertPurchaseTotalsWithinCaps(
    [{ site_id: 'site-1', account_id: 'acct-a', registration_cost: 10.10, renewal_cost: 10.10, currency: 'USD' }, { site_id: 'site-2', account_id: 'acct-b', registration_cost: 10.20, renewal_cost: 30.20, currency: 'USD' }],
    { total_cost: 0, per_account_cost: {} },
    { max_network_spend: 100, max_account_spend: 20.15 }
  );
  expect(breach.ok).toBe(false);
  if (!breach.ok) {
    expect(breach.error.code).toBe('NETWORK_TOTAL_SPEND_CAP_EXCEEDED');
    expect(breach.error.message.includes('yearly renewal')).toBe(true);
    expect(breach.error.context.account_id).toBe('acct-b');
    expect(breach.error.context.account_cost).toBeCloseTo(30.2, 2);
  }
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
    await expect(approveSatelliteGate(NETWORK_ID, '2026-09-01T00:00:00.000Z', undefined, { kind: 'recorded_intent', recordedAt: '2026-09-01T00:00:00.000Z' })).rejects.toThrow('SATELLITE_APPROVAL_REFUSED');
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
