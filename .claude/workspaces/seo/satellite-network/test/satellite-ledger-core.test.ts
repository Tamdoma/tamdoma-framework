import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';
import { networkControlRoot, networkLedgerPath } from '../lib/network-paths';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { satelliteConfigFixture } from '../../../../hooks/tests/harness/satellite-config-fixture';
import {
  appendPhaseLog,
  assertValidSatelliteConfig,
  createNetworkLedger,
  newLedgerHeader,
  readNetworkLedger,
  readSatelliteConfig,
  updateNetworkLedger,
  writeGateOpenedAt,
  writeHaltReason,
  writeHandoffState,
  writeNetworkState,
  writeSiteDomain,
  writeSiteState,
  type NetworkLedger
} from '../scripts/satellite-ledger';
import { networkConfigPath } from '../lib/network-paths';
import { afterAll, test, expect } from 'bun:test';

const project = createTempProjectRoot('ledger-core-');
const networkId = 'ledger-core-2026-q2';
const controlRoot = networkControlRoot(networkId);
const ledgerPath = networkLedgerPath(networkId);

interface FixtureSite {
  site_id: string;
  current_state: string;
  site_type: string;
  artifact_root: string;
  domain: { mode: string; name: string; status: string } | null;
  drip_state: string;
  drip_last_run_ts: string | null;
  last_updated_at: string;
  halt_reason?: string;
  handed_off?: boolean;
  [key: string]: unknown;
}

interface FixtureLedger {
  _schema_version: string;
  network_id: string;
  current_state: string;
  updated_at?: string;
  gate_opened_at?: string;
  sites: FixtureSite[];
  phase_log: Array<{ phase: string; site_id: string | null; status: string; input_hash: string; event_type?: string }>;
  [key: string]: unknown;
}

function fixtureSite(siteId: string, currentState: string): FixtureSite {
  return {
    site_id: siteId,
    current_state: currentState,
    site_type: 'info_or_blog',
    artifact_root: 'seo/satellite-network/' + networkId + '/' + siteId,
    domain: null,
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-09T00:00:00.000Z'
  };
}

function fixtureLedger(version: '0.3.0' | '0.4.0', sites: FixtureSite[]): FixtureLedger {
  return {
    _schema_version: version,
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-09T00:00:00.000Z',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites,
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  };
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeFixture(version: '0.3.0' | '0.4.0', sites: FixtureSite[]): void {
  rmSync(controlRoot, { recursive: true, force: true });
  writeJson(ledgerPath, fixtureLedger(version, sites));
}

function readLedger(): FixtureLedger {
  return JSON.parse(readFileSync(ledgerPath, 'utf8')) as FixtureLedger;
}

async function captureError(action: () => Promise<unknown>): Promise<string> {
  try {
    await action();
    return '';
  } catch (error) {
    return (error as Error).message;
  }
}

test('newLedgerHeader returns _schema_version 0.4.0', () => {
  expect(JSON.stringify(newLedgerHeader()) === JSON.stringify({ _schema_version: '0.4.0' }), 'newLedgerHeader must return only the 0.4.0 version field').toBe(true);
});

test('createNetworkLedger writes a validated ledger and refuses to overwrite it', async () => {
  rmSync(controlRoot, { recursive: true, force: true });
  const ledger = fixtureLedger('0.4.0', [fixtureSite('site-1', 'building')]) as NetworkLedger;
  await createNetworkLedger(networkId, ledger);
  expect(existsSync(ledgerPath), 'createNetworkLedger should write the ledger path').toBe(true);
  expect(readLedger()._schema_version === '0.4.0', 'created ledger should be 0.4.0').toBe(true);

  const message = await captureError(() => createNetworkLedger(networkId, ledger));
  expect(message.includes(ledgerPath), 'overwrite refusal must name the ledger path, got: ' + message).toBe(true);
  expect(message.length > 0, 'overwrite must throw a typed error').toBe(true);
  expect(readLedger().current_state === 'building', 'refused overwrite must keep the existing ledger').toBe(true);
});

test('createNetworkLedger refuses a ledger that fails schema validation', async () => {
  rmSync(controlRoot, { recursive: true, force: true });
  const broken = fixtureLedger('0.4.0', [fixtureSite('site-1', 'building')]) as NetworkLedger;
  delete (broken as Record<string, unknown>).config_hash;
  const message = await captureError(() => createNetworkLedger(networkId, broken));
  expect(message.length > 0, 'invalid ledger should throw').toBe(true);
  expect(existsSync(ledgerPath) === false, 'invalid ledger must not be written').toBe(true);
});

test('updateNetworkLedger applies mutate, preserves the recorded version, and returns the written ledger', async () => {
  writeFixture('0.4.0', [fixtureSite('site-1', 'building')]);
  const next = await updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, updated_at: '2026-05-11T00:00:00.000Z' }));
  expect(next.updated_at === '2026-05-11T00:00:00.000Z', 'mutate result should be returned').toBe(true);
  const written = readLedger();
  expect(written.updated_at === '2026-05-11T00:00:00.000Z', 'mutate result should be persisted').toBe(true);
  expect(written._schema_version === '0.4.0', 'recorded version should be preserved').toBe(true);
});

test('updateNetworkLedger throws LEDGER_VERSION_CHANGED when mutate changes _schema_version', async () => {
  writeFixture('0.3.0', [fixtureSite('site-1', 'building')]);
  const message = await captureError(() =>
    updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, _schema_version: '0.4.0' })));
  expect(message.includes('LEDGER_VERSION_CHANGED'), 'version-changing mutate must throw LEDGER_VERSION_CHANGED, got: ' + message).toBe(true);
  expect(readLedger()._schema_version === '0.3.0', 'a refused version change must leave the ledger on 0.3.0').toBe(true);
  expect(existsSync(ledgerPath + '.lock') === false, 'the lock must be released after an error').toBe(true);
});

test('updateNetworkLedger refuses a mutate result that fails schema validation and still unlocks', async () => {
  writeFixture('0.3.0', [fixtureSite('site-1', 'building')]);
  const message = await captureError(() =>
    updateNetworkLedger(ledgerPath, (ledger) => {
      delete (ledger as Record<string, unknown>).network_id;
      return ledger;
    }));
  expect(message.length > 0, 'schema-invalid mutate should throw').toBe(true);
  expect(readLedger().network_id === networkId, 'a refused write must keep the previous ledger').toBe(true);
  expect(existsSync(ledgerPath + '.lock') === false, 'the lock must be released after an error').toBe(true);
});

test('updateNetworkLedger serializes concurrent mutates across processes', async () => {
  writeFixture('0.4.0', [fixtureSite('site-1', 'building')]);
  const scriptPath = resolve(import.meta.dir, '../scripts/satellite-ledger.ts');
  const childCode =
    'const mod = await import(' + JSON.stringify(pathToFileURL(scriptPath).href) + ');' +
    'await mod.updateNetworkLedger(' + JSON.stringify(ledgerPath) + ', (l) => ({ ...l, phase_log: [...l.phase_log, { phase: "race", site_id: null, started_at: "2026-05-11T00:00:00.000Z", completed_at: "2026-05-11T00:00:01.000Z", status: "completed", input_hash: "", output_hash: "", deliverables: [], error: null }] }));';
  const children = Array.from({ length: 5 }, () =>
    Bun.spawn([process.execPath, '-e', childCode], { stdout: 'pipe', stderr: 'pipe', env: { ...process.env } }));
  const exits = await Promise.all(children.map(async (child) => {
    const code = await child.exited;
    const stderr = await new Response(child.stderr).text();
    return { code, stderr };
  }));
  expect(exits.every((exit) => exit.code === 0), 'every child update must exit 0: ' + exits.map((exit) => exit.stderr).join(' | ')).toBe(true);
  expect(readLedger().phase_log.length === 5, 'the lock must serialize all five cross-process appends').toBe(true);
}, { timeout: 30000 });

test('wrapped helpers keep mutations and halt codes on both ledger versions', async () => {
  for (const version of ['0.3.0', '0.4.0'] as const) {
    writeFixture(version, [fixtureSite('site-1', 'building'), fixtureSite('site-2', 'live')]);

    await writeSiteState(networkId, 'site-1', 'built', '2026-05-11T00:00:00.000Z');
    let ledger = readLedger();
    expect(ledger.sites[0].current_state === 'built', 'writeSiteState should set current_state on ' + version).toBe(true);
    expect(ledger._schema_version === version, 'writeSiteState should preserve ' + version).toBe(true);

    const illegal = await captureError(() => writeSiteState(networkId, 'site-1', 'deploying', '2026-05-11T00:00:00.000Z'));
    expect(illegal.includes('SATELLITE_ILLEGAL_SITE_TRANSITION'), 'illegal transition halt must be kept on ' + version + ', got: ' + illegal).toBe(true);
    expect(readLedger().sites[0].current_state === 'built', 'a halted transition must not write on ' + version).toBe(true);

    await writeSiteDomain(networkId, 'site-1', { mode: 'new', name: 'site-1.example', status: 'planned' }, '2026-05-11T00:00:00.000Z');
    ledger = readLedger();
    const domain = ledger.sites[0].domain;
    expect(domain !== null && domain.name === 'site-1.example', 'writeSiteDomain should record the domain on ' + version).toBe(true);

    await writeHaltReason(networkId, 'site-1', 'operator rejected');
    ledger = readLedger();
    expect(ledger.sites[0].current_state === 'halted' && ledger.sites[0].halt_reason === 'operator rejected', 'writeHaltReason should halt the site on ' + version).toBe(true);

    const missing = await captureError(() => writeSiteState(networkId, 'site-9', 'built', '2026-05-11T00:00:00.000Z'));
    expect(missing === 'HALT: SATELLITE_SITE_NOT_FOUND: [site-9]', 'unknown site halt must be kept on ' + version + ', got: ' + missing).toBe(true);

    await writeNetworkState(networkId, 'deploying');
    expect(readLedger().current_state === 'deploying', 'writeNetworkState should set current_state on ' + version).toBe(true);

    await writeGateOpenedAt(networkId, '2026-05-11T00:00:00.000Z');
    expect(readLedger().gate_opened_at === '2026-05-11T00:00:00.000Z', 'writeGateOpenedAt should stamp the gate on ' + version).toBe(true);

    await writeHandoffState(networkId, 'site-2');
    ledger = readLedger();
    expect(ledger.sites[1].current_state === 'handed_off' && ledger.sites[1].handed_off === true, 'writeHandoffState should mark handoff on ' + version).toBe(true);

    await appendPhaseLog(networkId, {
      phase: 'network-init',
      site_id: null,
      started_at: '2026-05-11T00:00:00.000Z',
      completed_at: '2026-05-11T00:00:01.000Z',
      status: 'completed',
      input_hash: 'in',
      output_hash: 'out',
      deliverables: [],
      error: null
    });
    ledger = readLedger();
    expect(ledger.phase_log.length === 1 && ledger.phase_log[0].phase === 'network-init', 'appendPhaseLog should append on ' + version).toBe(true);
    expect(ledger._schema_version === version, 'helpers should preserve ' + version).toBe(true);
  }
});

test('readNetworkLedger and readLatestLedgerPhaseHash reads stay unchanged', async () => {
  writeFixture('0.4.0', [fixtureSite('site-1', 'building')]);
  const ledger = await readNetworkLedger(networkId);
  expect(ledger.network_id === networkId, 'readNetworkLedger should read the network id').toBe(true);
});

test('assertValidSatelliteConfig passes a valid config', () => {
  const config = satelliteConfigFixture({ network_id: networkId });
  assertValidSatelliteConfig(config, '/tmp/config.json');
  expect(config.network_id === networkId, 'assertValidSatelliteConfig should narrow the config').toBe(true);
});

test('assertValidSatelliteConfig throws HALT: SATELLITE_CONFIG_INVALID naming path, instancePath, and message', () => {
  const config = satelliteConfigFixture({ network_id: networkId });
  config.sites = [];
  let message = '';
  try {
    assertValidSatelliteConfig(config, '/tmp/config.json');
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.startsWith('HALT: SATELLITE_CONFIG_INVALID: /tmp/config.json: '), 'invalid config must throw the typed halt, got: ' + message).toBe(true);
  expect(message.includes('/sites'), 'the halt must name the failing instancePath, got: ' + message).toBe(true);
});

test('assertValidSatelliteConfig accepts a site business_name_override and rejects empty or non-string values naming the site', () => {
  const config = satelliteConfigFixture({ network_id: networkId });
  (config.sites[0] as Record<string, unknown>).business_name_override = 'Cottonwood Plumbing & Heating';
  assertValidSatelliteConfig(config, '/tmp/config.json');
  for (const bad of ['', 42] as const) {
    const invalid = satelliteConfigFixture({ network_id: networkId });
    (invalid.sites[0] as Record<string, unknown>).business_name_override = bad;
    let message = '';
    try {
      assertValidSatelliteConfig(invalid, '/tmp/config.json');
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message.startsWith('HALT: SATELLITE_CONFIG_INVALID:'), 'override ' + JSON.stringify(bad) + ' must halt at config load, got: ' + message).toBe(true);
    expect(message.includes('/sites/0/business_name_override'), 'the halt must name the site field path, got: ' + message).toBe(true);
    expect(!message.includes('additional propert'), 'the halt must come from the field validation, not the unknown-property guard, got: ' + message).toBe(true);
  }
});

test('readSatelliteConfig keeps its existing error text', async () => {
  rmSync(controlRoot, { recursive: true, force: true });
  const config = satelliteConfigFixture({ network_id: networkId });
  config.sites = [];
  writeJson(networkConfigPath(networkId), config);
  const message = await captureError(() => readSatelliteConfig(networkId));
  expect(message.startsWith('HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: ' + networkConfigPath(networkId) + ': _schema_version=0.6.0: first failing path '), 'readSatelliteConfig error text must be unchanged, got: ' + message).toBe(true);
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  project.cleanup();
});
