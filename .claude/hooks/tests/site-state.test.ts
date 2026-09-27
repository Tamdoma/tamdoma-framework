
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { stableJsonForHash } from '../infrastructure/hash-canonical';
import { networkControlRoot, networkLedgerPath } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { canForceResetSiteState, canTransitionSiteState, SITE_STATE_TRANSITIONS } from '../../workspaces/seo/satellite-network/lib/site-state';
import { writeHaltReasons, writeHandoffState, writeSiteDomain, writeSiteState } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { createTempProjectRoot } from './harness/temp-project-root';
import { afterAll, test, expect } from 'bun:test';

const project = createTempProjectRoot('site-state-');
const networkId = 'site-state-fixture-2026-q2';
const controlRoot = networkControlRoot(networkId);

interface FixtureSite {
  site_id: string;
  current_state: string;
  site_type?: string;
  artifact_root?: string;
  drip_state?: string;
  drip_last_run_ts?: string | null;
  last_updated_at?: string;
  halt_reason?: string;
  handed_off?: boolean;
  domain?: { mode: string; name: string; status: string } | null;
}

interface FixtureLedger {
  network_id: string;
  current_state: string;
  updated_at?: string;
  sites: FixtureSite[];
  phase_log: object[];
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeFixture(sites: FixtureSite[]): void {
  rmSync(controlRoot, { recursive: true, force: true });
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.3.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: sites.map((site) => ({
      site_type: 'info_or_blog',
      artifact_root: 'seo/satellite-network/' + networkId + '/' + site.site_id,
      domain: null,
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z',
      ...site
    })),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
}

function readLedger(): FixtureLedger {
  return JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as FixtureLedger;
}

test('transition table covers exactly the schema site_state enum', () => {
  const schemaPath = join(resolve(import.meta.dir, '../../..'), '.claude', 'workspaces', 'seo', 'satellite-network', 'schemas', 'ledger.schema.json');
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8')) as { $defs: { site_state: { enum: string[] } } };
  const enumStates = [...schema.$defs.site_state.enum].sort();
  const tableStates = Object.keys(SITE_STATE_TRANSITIONS).sort();
  expect(tableStates, 'every schema site_state enum value must be a table key and vice versa').toEqual(enumStates);
});

test('canTransitionSiteState allows declared edges and refuses undeclared ones', () => {
  expect(canTransitionSiteState('domain_ready', 'deploying'), 'domain_ready -> deploying must be allowed').toBe(true);
  expect(canTransitionSiteState('built', 'deploying'), 'built -> deploying must be refused').toBe(false);
  expect(canTransitionSiteState('live', 'built'), 'live -> built must be allowed').toBe(true);
  expect(canTransitionSiteState('halted', 'building'), 'halted -> building must be allowed').toBe(true);
  expect(canTransitionSiteState('archived', 'halted'), 'archived is terminal and must refuse halted').toBe(false);
  expect(canTransitionSiteState('invented', 'built'), 'unknown source state must be refused').toBe(false);
});

test('canForceResetSiteState permits states with a building edge and refuses delivered or terminal states', () => {
  expect(canForceResetSiteState('planned'), 'planned -> building must permit force reset').toBe(true);
  expect(canForceResetSiteState('halted'), 'halted -> building must permit force reset').toBe(true);
  expect(canForceResetSiteState('live'), 'live must refuse force reset').toBe(false);
  expect(canForceResetSiteState('handed_off'), 'handed_off must refuse force reset').toBe(false);
  expect(canForceResetSiteState('archived'), 'archived must refuse force reset').toBe(false);
});

test('writeSiteState advances a site along a declared edge and stamps timestamps', async () => {
  writeFixture([{ site_id: 'site-1', current_state: 'building', last_updated_at: '2026-05-10T00:00:00.000Z' }]);
  await writeSiteState(networkId, 'site-1', 'built', '2026-05-11T00:00:00.000Z');
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'built', 'writeSiteState should set current_state').toBe(true);
  expect(ledger.sites[0].last_updated_at === '2026-05-11T00:00:00.000Z', 'writeSiteState should stamp last_updated_at').toBe(true);
  expect(ledger.updated_at === '2026-05-11T00:00:00.000Z', 'writeSiteState should stamp root updated_at').toBe(true);
});

test('writeSiteState refuses an undeclared edge with the halt error', async () => {
  writeFixture([{ site_id: 'site-1', current_state: 'built' }]);
  let message = '';
  try {
    await writeSiteState(networkId, 'site-1', 'deploying', '2026-05-11T00:00:00.000Z');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message === 'HALT: SATELLITE_ILLEGAL_SITE_TRANSITION: [built -> deploying] network_id=site-state-fixture-2026-q2 site_id=site-1', 'illegal transition should halt with the named error').toBe(true);
  expect(readLedger().sites[0].current_state === 'built', 'refused transition should leave the ledger unchanged').toBe(true);
});

test('writeSiteState no-ops on self-write', async () => {
  writeFixture([{ site_id: 'site-1', current_state: 'built', last_updated_at: '2026-05-10T00:00:00.000Z' }]);
  await writeSiteState(networkId, 'site-1', 'built', '2026-05-11T00:00:00.000Z');
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'built', 'self-write should keep current_state').toBe(true);
  expect(ledger.sites[0].last_updated_at === '2026-05-10T00:00:00.000Z', 'self-write should not restamp last_updated_at').toBe(true);
});

test('writeSiteState throws on an unknown site', async () => {
  writeFixture([{ site_id: 'site-1', current_state: 'building' }]);
  let message = '';
  try {
    await writeSiteState(networkId, 'site-9', 'built', '2026-05-11T00:00:00.000Z');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message === 'HALT: SATELLITE_SITE_NOT_FOUND: [site-9]', 'unknown site should halt with the named error').toBe(true);
});

test('writeHaltReasons validates each site against the halted edge', async () => {
  writeFixture([
    { site_id: 'site-1', current_state: 'building' },
    { site_id: 'site-2', current_state: 'archived' }
  ]);
  let message = '';
  try {
    await writeHaltReasons(networkId, ['site-1', 'site-2'], 'operator rejected');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('SATELLITE_ILLEGAL_SITE_TRANSITION') && message.includes('[archived -> halted]'), 'halting an archived site should halt with the transition error').toBe(true);
  expect(readLedger().sites[0].current_state === 'building', 'a refused halt should leave other sites unchanged').toBe(true);
});

test('writeHandoffState validates the live to handed_off edge', async () => {
  writeFixture([{ site_id: 'site-1', current_state: 'building' }]);
  let message = '';
  try {
    await writeHandoffState(networkId, 'site-1');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('SATELLITE_ILLEGAL_SITE_TRANSITION') && message.includes('[building -> handed_off]'), 'handoff from a non-live state should halt with the transition error').toBe(true);
});

test('writeSiteDomain records the domain block and stamps timestamps', async () => {
  writeFixture([{ site_id: 'site-1', current_state: 'building', last_updated_at: '2026-05-10T00:00:00.000Z' }]);
  await writeSiteDomain(networkId, 'site-1', { mode: 'existing', name: 'example-fixture.com', status: 'configured' }, '2026-05-11T00:00:00.000Z');
  const ledger = readLedger();
  const domain = ledger.sites[0].domain;
  expect(domain?.mode === 'existing' && domain?.name === 'example-fixture.com' && domain?.status === 'configured', 'writeSiteDomain should set the domain record').toBe(true);
  expect(ledger.sites[0].last_updated_at === '2026-05-11T00:00:00.000Z', 'writeSiteDomain should stamp last_updated_at').toBe(true);
  expect(ledger.updated_at === '2026-05-11T00:00:00.000Z', 'writeSiteDomain should stamp root updated_at').toBe(true);
});

test('writeSiteDomain throws on an unknown site', async () => {
  writeFixture([{ site_id: 'site-1', current_state: 'building' }]);
  let message = '';
  try {
    await writeSiteDomain(networkId, 'site-9', { mode: 'existing', name: 'example-fixture.com', status: 'configured' });
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message === 'HALT: SATELLITE_SITE_NOT_FOUND: [site-9]', 'unknown site should halt with the named error').toBe(true);
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  project.cleanup();
});
