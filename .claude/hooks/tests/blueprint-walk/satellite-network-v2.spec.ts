// satellite-network-v2 row of the blueprint-essentials walk (leaf blueprint-walk).

import { afterAll, beforeAll, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { setupNetwork, runNetworkDeploy, readOfflineCalls } from '../../../skills/dev-cf-pages-deploy/test/_helpers/network-fixture';
import { runPurchase, type RunPurchaseOptions } from '../../../skills/dev-cf-domain-purchase/scripts/purchase-domains';
import { purchaseApprovalFor } from '../../../skills/dev-cf-domain-purchase/libraries/purchase-approval';
import type { NetworkLedger, SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { recordPurchase } from '../../../workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-domain-purchaser';
import { recordDeploy } from '../../../workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-deployer';
import {
  prepareWalkRoot,
  finishWalkRoot,
  runWalkRow,
  type WalkRowDef,
  type WalkRoot
} from './driver';

const NETWORK_ID = 'walk-net-2026-q1';

const row: WalkRowDef = {
  workspace: 'seo',
  blueprint: 'satellite-network-v2',
  bindings: { network_id: NETWORK_ID },
  inputs: {
    // The recorded fixture network is the producer output: control (config
    // and ledger), the 00-network artifact tree and the per-site trees land
    // where the real pipeline wrote them.
    'write-satellite-content:*:network_config_path': { fixtureDir: 'satellite/control', as: '/.spec/workspaces/seo/satellite-network/' + NETWORK_ID + '/', subpath: 'satellite-network-config.json' },
    'write-satellite-content:*:network_root': { fixtureDir: 'satellite/network-artifacts', as: '/seo/satellite-network/' + NETWORK_ID + '/' },
    'write-satellite-content:prep:network_root': { fixtureDir: 'satellite/network-artifacts', as: '/seo/satellite-network/' + NETWORK_ID + '/' },
    '*:*:network_id': NETWORK_ID
  },
  checkpointClose: {
    // The operator answers the human gate by rejecting one site: the gate
    // approves through admin-satellite-reject (the partial-deploy leg —
    // site-4 halts, the rest of the network deploys past the gate), which
    // is the rejection path the real first-run review offers.
    'network-human-gate': { skill: 'admin-satellite-reject', args: ['walk rejection of site-4', 'site-4'] }
  },
  stepFiles: {
    // The photo gate proves this visit's targets record postdates phase
    // entry and each affected site's photos.json is fresh; the walk plants
    // the visit record and rewrites the recorded photos the way the real
    // photo pass would have rewritten them this visit.
    'network-photo-gate': {
      'seo/satellite-network/walk-net-2026-q1/00-network/photo-gate-targets.json': JSON.stringify({
        network_id: 'walk-net-2026-q1',
        site_ids: ['site-1', 'site-2', 'site-3', 'site-4']
      }),
      ...Object.fromEntries(['site-1', 'site-2', 'site-3', 'site-4'].map((site): [string, string] => [
        'seo/satellite-network/walk-net-2026-q1/' + site + '/06-images/photos.json',
        fs.readFileSync(path.join(__dirname, '../fixtures/blueprint-walk/satellite-network-v2/satellite/network-artifacts', site, '06-images/photos.json'), 'utf8')
      ]))
    }
  }
};

let walk: WalkRoot;
let previousCwd: string;

beforeAll((): void => {
  previousCwd = process.cwd();
  walk = prepareWalkRoot();
  process.env.SCRIPT_EXECUTION_STUB_STATE = walk.root + '/script-execution-stub-state.json';
});

afterAll((): void => {
  finishWalkRoot(walk, previousCwd);
});

test('satellite-network-v2 chain walks every phase through the real machinery', async (): Promise<void> => {
  const purchases: { siteId: string; domain: string }[] = [];
  const deploys: { siteId: string; distPath: string }[] = [];
  const { records, finalState, rejectedInputs } = runWalkRow(row);
  expect(rejectedInputs).toHaveLength(1);
  expect(rejectedInputs[0].schemaValid).toBe(false);
  expect(rejectedInputs[0].completionOutcome).toBeNull();
  for (const record of records) {
    if (record.kind === 'skill') {
      expect(record.outputRefusal?.completionCode).toBe('NO_LOG');
      expect(record.outputRefusal?.advanceStatus).toBe('refused');
    }
    console.log('[' + record.phase + ']', JSON.stringify({
      kind: record.kind,
      schemaValid: record.schemaValid,
      completion: record.completionOutcome,
      advancedTo: record.advancedTo,
      notes: record.notes,
      errors: record.schemaErrors
    }));
  }
  expect(finalState.phase).toBe('completed');
  // Chain essentials the walk must show: the gate stopped awaiting the
  // operator, advance refused the checkpoint, and purchase plus deploy ran
  // strictly after the operator answered. site-4's halt rides in the
  // ledger the rejection wrote.
  const gateRecord = records.find((r) => r.phase === 'network-human-gate');
  expect(gateRecord?.notes.some((n) => n.includes('gate awaiting_user'))).toBe(true);
  expect(gateRecord?.notes.some((n) => n.includes('advance refused naming checkpoint rule'))).toBe(true);
  const order = records.map((r) => r.phase);
  expect(order.indexOf('network-human-gate')).toBeLessThan(order.indexOf('per-site-domain-purchase'));
  expect(order.indexOf('per-site-domain-purchase')).toBeLessThan(order.indexOf('network-deploy'));
  expect(order.indexOf('network-deploy')).toBeLessThan(order.indexOf('url-indexing-quote'));
  expect(order.indexOf('url-indexing-quote')).toBeLessThan(order.indexOf('url-indexing'));
  const ledger = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), '.spec/workspaces/seo/satellite-network/walk-net-2026-q1/ledger.json'), 'utf8')
  ) as { sites: { site_id: string; current_state: string; halt_reason?: string }[] };
  const halted = ledger.sites.find((site) => site.site_id === 'site-4');
  expect(halted?.current_state).toBe('halted');
  expect(halted?.halt_reason).toBe('walk rejection of site-4');
  const live = ledger.sites.find((site) => site.site_id === 'site-1');
  expect(live?.current_state).not.toBe('halted');

  const fixture = await setupNetwork('blueprint-walk', [
    { siteId: 'site-1', state: 'domain_ready', domainStatus: 'configured', deployedVersionId: null },
    { siteId: 'site-2', state: 'domain_ready', domainStatus: 'configured', deployedVersionId: null },
    { siteId: 'site-3', state: 'halted', domainStatus: 'configured', deployedVersionId: null }
  ]);
  const config = JSON.parse(fs.readFileSync(fixture.configPath, 'utf8')) as SatelliteNetworkConfig;
  const purchaseLedger = JSON.parse(fs.readFileSync(fixture.ledgerPath, 'utf8')) as NetworkLedger;
  const configuredLedger = JSON.parse(fs.readFileSync(fixture.ledgerPath, 'utf8')) as NetworkLedger;
  const purchaseLogPath = path.join(fixture.siteRoot('site-1'), '08-domain/purchase_log.json');
  const configuredPurchaseLog = fs.readFileSync(purchaseLogPath);
  const otherPurchaseLogs = ['site-2', 'site-3'].map((siteId): { file: string; bytes: Buffer } => {
    const file = path.join(fixture.siteRoot(siteId), '08-domain/purchase_log.json');
    const bytes = fs.readFileSync(file);
    fs.rmSync(file);
    return { file, bytes };
  });
  const domain = purchaseLedger.sites[0].domain!.name;
  purchaseLedger.sites[0] = { ...purchaseLedger.sites[0], current_state: 'audited', domain: { mode: 'new', name: domain, status: 'planned' } };
  fs.rmSync(purchaseLogPath);
  fs.writeFileSync(fixture.ledgerPath, JSON.stringify(purchaseLedger));
  const registrarRoot = path.resolve(__dirname, '../../../skills/dev-cf-domain-purchase/test/fixtures/recorded');
  const quote = JSON.parse(fs.readFileSync(path.join(registrarRoot, 'domain-check-available.json'), 'utf8')) as { result: { domains: { name: string }[] } };
  const registered = JSON.parse(fs.readFileSync(path.join(registrarRoot, 'registration-status-succeeded.json'), 'utf8')) as { result: { context: { domain_name: string } } };
  quote.result.domains[0].name = domain;
  registered.result.context.domain_name = domain;
  const requests: string[] = [];
  const options: RunPurchaseOptions = {
    configPath: fixture.configPath, ledgerPath: fixture.ledgerPath, networkRoot: fixture.networkRoot,
    siteId: 'site-1',
    earlyCheck: async () => ({ ok: true, verified: [], problems: [] }),
    resolveToken: async () => 'offline-token',
    fetcher: async (url, init) => {
      requests.push(url);
      if (url.endsWith('/registrar/domain-check')) return Response.json(quote);
      if (url.endsWith('/registrar/registrations') && init.method === 'POST') {
        purchases.push(recordPurchase({ siteId: 'site-1', domain }));
        return Response.json(registered);
      }
      if (url.endsWith('/registration-status')) return Response.json(registered);
      throw new Error('Unrecorded registrar request: ' + url);
    }
  };
  await expect(runPurchase(options)).rejects.toMatchObject({ code: 'PURCHASE_APPROVAL_MISSING' });
  expect(requests).toHaveLength(0);
  expect(purchases).toHaveLength(0);
  fs.writeFileSync(fixture.ledgerPath, JSON.stringify({
    ...purchaseLedger,
    sites: purchaseLedger.sites.map((site) => site.current_state === 'halted' ? site : {
      ...site, current_state: 'audited', domain: { ...site.domain, status: 'planned' }
    })
  }));
  expect((await runNetworkDeploy(fixture)).exitCode).toBe(1);
  expect((await readOfflineCalls(fixture.offline)).filter((call) => call.kind === 'wrangler')).toHaveLength(0);
  purchaseLedger.purchase_approval = purchaseApprovalFor(purchaseLedger, config, 'recorded-human-gate', { max_network_spend: 100, max_account_spend: 100 });
  fs.writeFileSync(fixture.ledgerPath, JSON.stringify(purchaseLedger));
  expect((await runPurchase(options)).site_outcomes).toEqual([{ site_id: 'site-1', result: 'done' }]);

  // Replay the zone-configuration producer output before the deploy consumer.
  fs.writeFileSync(fixture.ledgerPath, JSON.stringify({ ...configuredLedger, purchase_approval: purchaseLedger.purchase_approval }));
  fs.writeFileSync(purchaseLogPath, configuredPurchaseLog);
  for (const log of otherPurchaseLogs) fs.writeFileSync(log.file, log.bytes);
  const failedDist = path.join(fixture.siteRoot('site-2'), '07-build/dist/index.html');
  const cleanDist = fs.readFileSync(failedDist);
  fs.writeFileSync(failedDist, '<title>unreviewed drift</title>');
  expect((await runNetworkDeploy(fixture)).exitCode).toBe(1);
  const partial = await fixture.readLedger();
  expect(partial.sites.find((site) => site.site_id === 'site-1')!.current_state).toBe('live');
  expect(partial.sites.find((site) => site.site_id === 'site-2')!.current_state).toBe('domain_ready');
  const firstCalls = (await readOfflineCalls(fixture.offline)).filter((call) => call.kind === 'wrangler' && call.detail.startsWith('deploy '));
  expect(firstCalls).toHaveLength(1);
  deploys.push(recordDeploy({ siteId: 'site-1', distPath: path.join(fixture.siteRoot('site-1'), '07-build/dist') }));
  fs.writeFileSync(failedDist, cleanDist);
  expect((await runNetworkDeploy(fixture)).exitCode).toBe(1);
  const recovered = await fixture.readLedger();
  expect(recovered.sites.find((site) => site.site_id === 'site-2')!.current_state).toBe('live');
  expect(recovered.sites.find((site) => site.site_id === 'site-3')!.current_state).toBe('halted');
  const allCalls = (await readOfflineCalls(fixture.offline)).filter((call) => call.kind === 'wrangler' && call.detail.startsWith('deploy '));
  expect(allCalls).toHaveLength(2);
  expect(allCalls[1].detail).toContain('site-2');
  deploys.push(recordDeploy({ siteId: 'site-2', distPath: path.join(fixture.siteRoot('site-2'), '07-build/dist') }));
  expect(purchases).toHaveLength(1);
  expect(deploys.map((entry) => entry.siteId)).toEqual(['site-1', 'site-2']);
});
