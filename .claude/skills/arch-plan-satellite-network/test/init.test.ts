import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { satelliteConfigFixture } from '../../../hooks/tests/harness/satellite-config-fixture';
import type { SatelliteNetworkConfig, SiteDomainConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { runInit, siteSeed } from '../scripts/init';

const project = createTempProjectRoot('plan-init-');
const networkId = 'plan-init-2026-q2';
const controlRoot = networkControlRoot(networkId);
const artifactRoot = networkArtifactRoot(networkId);
const ledgerPath = join(controlRoot, 'ledger.json');
const seedsPath = join(artifactRoot, '00-network', 'persona-seeds.json');
const NOW = '2026-09-26T12:00:00.000Z';
const NOW_RERUN = '2026-09-27T12:00:00.000Z';

interface TestSite {
  site_id: string;
  site_type: string;
  working_title: string;
  persona_angle: string;
  target_city: string;
  target_keywords: string[];
  domain: SiteDomainConfig;
}

function schemaSite(siteId: string, domain: SiteDomainConfig): TestSite {
  return {
    site_id: siteId,
    site_type: 'info_or_blog',
    working_title: siteId + ' Fixture Guide',
    persona_angle: 'Fixture publisher',
    target_city: 'Phoenix, AZ',
    target_keywords: ['fixture keyword'],
    domain
  };
}

function testConfig(overrides?: {
  network_id?: string;
  sites?: TestSite[];
  per_site_overrides?: SatelliteNetworkConfig['per_site_overrides'];
}): SatelliteNetworkConfig {
  const config = satelliteConfigFixture({
    network_id: overrides?.network_id ?? networkId,
    sites: (overrides?.sites ?? [
      schemaSite('site-1', { mode: 'new', preferred_name: 'site-one.example' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'site-two.example' })
    ]) as SatelliteNetworkConfig['sites']
  });
  config.per_site_overrides = overrides?.per_site_overrides ?? [];
  return config;
}

const defaultConfig = testConfig();
const defaultConfigPath = join(project.root, 'config.json');
const defaultConfigHash = sha256(stableJsonForHash(defaultConfig as never));

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeConfig(config: SatelliteNetworkConfig): string {
  writeJson(defaultConfigPath, config);
  return defaultConfigPath;
}

function resetRoots(): void {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
}

interface FixtureLedgerSite {
  site_id: string;
  site_type: string;
  current_state: string;
  artifact_root: string;
  domain: { mode: string; name: string; status: string } | null;
  drip_state: string;
  drip_last_run_ts: string | null;
  last_updated_at: string;
  handed_off?: boolean;
}

interface FixtureLedger {
  _schema_version: string;
  network_id: string;
  config_hash: string;
  current_state: string;
  created_at: string;
  updated_at: string;
  sites: FixtureLedgerSite[];
  phase_log: Array<{ phase: string; site_id: string | null; status: string; input_hash: string }>;
  drip_history: unknown[];
  teardown: null;
  indexing: unknown[];
  operator_intents: unknown[];
  update_cycles?: Array<{ cycle_id: string; opened_at: string; sites: Array<{ site_id: string; suggestions_sha256: string; baseline_revision: string; baseline_dist_tree_hash: string; ideas: unknown[]; state: string }>; gate_intent: null }>;
}

function ledgerSite(siteId: string, state: string): FixtureLedgerSite {
  return {
    site_id: siteId,
    site_type: 'info_or_blog',
    current_state: state,
    artifact_root: 'seo/satellite-network/' + networkId + '/' + siteId,
    domain: { mode: 'new', name: siteId + '.example', status: 'configured' },
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-09T00:00:00.000Z'
  };
}

function existingLedger(sites: FixtureLedgerSite[], updateCycles?: FixtureLedger['update_cycles'], version = '0.4.0'): FixtureLedger {
  const ledger: FixtureLedger = {
    _schema_version: version,
    network_id: networkId,
    config_hash: defaultConfigHash,
    current_state: 'building',
    created_at: '2026-05-09T00:00:00.000Z',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites,
    phase_log: [{ phase: 'network-init', site_id: null, status: 'completed', input_hash: defaultConfigHash }],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  };
  if (updateCycles !== undefined) ledger.update_cycles = updateCycles;
  return ledger;
}

function writeExistingLedger(sites: FixtureLedgerSite[], updateCycles?: FixtureLedger['update_cycles'], version = '0.4.0'): void {
  writeJson(ledgerPath, existingLedger(sites, updateCycles, version));
}

function openCycle(siteIds: string[]): NonNullable<FixtureLedger['update_cycles']>[number] {
  return {
    cycle_id: 'cycle-2026-q3',
    opened_at: '2026-05-09T00:00:00.000Z',
    sites: siteIds.map((siteId) => ({
      site_id: siteId,
      suggestions_sha256: 'a'.repeat(64),
      baseline_revision: 'b'.repeat(64),
      baseline_dist_tree_hash: 'c'.repeat(64),
      ideas: [],
      state: 'open'
    })),
    gate_intent: null
  };
}

function closedCycle(siteIds: string[]): NonNullable<FixtureLedger['update_cycles']>[number] {
  const cycle = openCycle(siteIds);
  return { ...cycle, sites: cycle.sites.map((site) => ({ ...site, state: 'deployed' })) };
}

function readLedger(): FixtureLedger {
  return JSON.parse(readFileSync(ledgerPath, 'utf8')) as FixtureLedger;
}

async function haltMessage(configPath: string, extra?: { handoffNetworkId?: string }): Promise<string> {
  try {
    await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW, handoffNetworkId: extra?.handoffNetworkId });
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

resetRoots();

test('siteSeed returns networkSeed|siteId', () => {
  expect(siteSeed('abc', 'site-1') === 'abc|site-1', 'siteSeed joins the seed and site id with a pipe').toBe(true);
  expect(siteSeed('seed', 'site-9') === 'seed|site-9', 'siteSeed keeps the site id verbatim').toBe(true);
});

test('invalid config halts SATELLITE_CONFIG_INVALID naming the field', async () => {
  resetRoots();
  const config = testConfig();
  (config as { network_id: string }).network_id = 'BAD';
  const configPath = writeConfig(config);
  const message = await haltMessage(configPath);
  expect(message.includes('SATELLITE_CONFIG_INVALID'), 'invalid config should halt SATELLITE_CONFIG_INVALID, got: ' + message).toBe(true);
  expect(message.includes('/network_id'), 'halt should name the failing field, got: ' + message).toBe(true);
  expect(existsSync(ledgerPath), 'an invalid config must not create the ledger').toBe(false);
});

test('fresh init creates a 0.4.0 ledger, seeds and one network-init entry', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW });

  const ledger = readLedger();
  expect(ledger._schema_version === '0.4.0', 'the ledger header should come from newLedgerHeader').toBe(true);
  expect(ledger.network_id === networkId, 'ledger should carry the config network_id').toBe(true);
  expect(ledger.config_hash === defaultConfigHash, 'config_hash should be sha256 of the stable config JSON').toBe(true);
  expect(ledger.created_at === NOW && ledger.updated_at === NOW, 'timestamps should use --now').toBe(true);
  expect(ledger.sites.length === 2, 'the ledger should list both config sites').toBe(true);
  const site1 = ledger.sites.find((site) => site.site_id === 'site-1');
  expect(site1?.current_state === 'planned', 'fresh sites start planned').toBe(true);
  expect(site1?.domain?.mode === 'new' && site1?.domain?.name === 'site-one.example' && site1?.domain?.status === 'planned', 'site-1 domain should be the planned preferred name').toBe(true);
  const site2 = ledger.sites.find((site) => site.site_id === 'site-2');
  expect(site2?.domain?.name === 'site-two.example', 'site-2 domain should be the planned preferred name').toBe(true);
  expect(ledger.phase_log.length === 1, 'init should append exactly one phase_log entry').toBe(true);
  const entry = ledger.phase_log[0];
  expect(entry.phase === 'network-init' && entry.site_id === null, 'the entry should be a network-init record').toBe(true);
  expect(entry.input_hash === defaultConfigHash, 'the entry input_hash should be the config hash').toBe(true);

  const seeds = JSON.parse(readFileSync(seedsPath, 'utf8')) as { seed: string; sites: string[] };
  expect(seeds.seed === defaultConfigHash, 'persona-seeds seed should be the config hash').toBe(true);
  expect(seeds.sites.join(',') === 'site-1,site-2', 'persona-seeds should list site ids in config order').toBe(true);
});

test('a domain override becomes the planned name', async () => {
  resetRoots();
  const config = testConfig({
    per_site_overrides: [{
      site_id: 'site-1',
      overrides: { domain: { mode: 'existing', preferred_name: 'override-domain.example' } }
    }]
  });
  const configPath = writeConfig(config);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const site1 = readLedger().sites.find((site) => site.site_id === 'site-1');
  expect(site1?.domain?.mode === 'existing' && site1?.domain?.name === 'override-domain.example' && site1?.domain?.status === 'planned', 'the override domain should win the planned record').toBe(true);
});

test('a deferred site halts PLANNED_DOMAIN_UNBUILDABLE naming the site', async () => {
  resetRoots();
  const config = testConfig({ sites: [schemaSite('site-1', { mode: 'deferred', preferred_name: 'deferred.example' })] });
  const configPath = writeConfig(config);
  const message = await haltMessage(configPath);
  expect(message.includes('PLANNED_DOMAIN_UNBUILDABLE'), 'a deferred domain should halt PLANNED_DOMAIN_UNBUILDABLE, got: ' + message).toBe(true);
  expect(message.includes('site-1'), 'the halt should name the site, got: ' + message).toBe(true);
  expect(existsSync(ledgerPath), 'a deferred halt must not create the ledger').toBe(false);
});

test('a rerun on the same config writes nothing', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const ledgerBytes = readFileSync(ledgerPath);
  const seedsBytes = readFileSync(seedsPath);
  rmSync(seedsPath);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'a same-config rerun must not rewrite the ledger').toBe(true);
  expect(readLedger().phase_log.length === 1, 'a same-config rerun must not append a ledger entry').toBe(true);
  expect(existsSync(seedsPath), 'a same-config rerun must not rewrite persona-seeds.json').toBe(false);
});

test('a rerun with a different config halts naming both hashes and writes nothing', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const ledgerBytes = readFileSync(ledgerPath);
  const changed = testConfig({ sites: [schemaSite('site-1', { mode: 'new', preferred_name: 'changed.example' })] });
  const changedHash = sha256(stableJsonForHash(changed as never));
  const changedPath = join(project.root, 'config-changed.json');
  writeJson(changedPath, changed);
  const message = await haltMessage(changedPath);
  expect(message.includes('CONFIG_HASH_MISMATCH'), 'a changed config should halt naming the drift, got: ' + message).toBe(true);
  expect(message.includes(defaultConfigHash) && message.includes(changedHash), 'the halt should name both hashes, got: ' + message).toBe(true);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'a changed-config halt must not touch the ledger').toBe(true);
});

test('an all-terminal 0.4.0 ledger with no open cycle halts NO_UPDATE_TARGET', async () => {
  resetRoots();
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'handed_off')]);
  const message = await haltMessage(writeConfig(defaultConfig));
  expect(message.includes('NO_UPDATE_TARGET'), 'an all-terminal ledger without an open cycle should halt, got: ' + message).toBe(true);
  expect(message.includes(networkId), 'the halt should name the network, got: ' + message).toBe(true);
});

test('an all-terminal 0.4.0 ledger whose last cycle is closed still halts NO_UPDATE_TARGET', async () => {
  resetRoots();
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'live')], [closedCycle(['site-1'])]);
  const message = await haltMessage(writeConfig(defaultConfig));
  expect(message.includes('NO_UPDATE_TARGET'), 'a closed last cycle still leaves no update target, got: ' + message).toBe(true);
});

test('an all-terminal ledger with an open cycle is a matching-hash no-op', async () => {
  resetRoots();
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'live')], [openCycle(['site-1'])]);
  const ledgerBytes = readFileSync(ledgerPath);
  await runInit({ config: writeConfig(defaultConfig), controlRoot, artifactRoot, now: NOW_RERUN });
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'an open cycle should turn the rerun into a no-op').toBe(true);
});

test('a partly unfinished ledger with no cycle is a matching-hash no-op', async () => {
  resetRoots();
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'deploying')]);
  const ledgerBytes = readFileSync(ledgerPath);
  await runInit({ config: writeConfig(defaultConfig), controlRoot, artifactRoot, now: NOW_RERUN });
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'an unfinished first build stays a no-op').toBe(true);
});

test('a matching-hash rerun on a finished 0.3.0 ledger is a silent no-op', async () => {
  resetRoots();
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'handed_off')], undefined, '0.3.0');
  const ledgerBytes = readFileSync(ledgerPath);
  const result = await runInit({ config: writeConfig(defaultConfig), controlRoot, artifactRoot, now: NOW_RERUN });
  expect(result === ledgerPath, 'a matching-hash 0.3.0 rerun should return the ledger path, got: ' + result).toBe(true);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'a 0.3.0 rerun must not rewrite the ledger').toBe(true);
  expect(existsSync(seedsPath), 'a 0.3.0 rerun must not write persona-seeds.json').toBe(false);
});

test('a divergent --control-root halts INIT_CONTROL_ROOT_MISMATCH', async () => {
  resetRoots();
  const wrongRoot = join(project.root, 'other-control-root');
  let message = '';
  try {
    await runInit({ config: writeConfig(defaultConfig), controlRoot: wrongRoot, artifactRoot, now: NOW });
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('INIT_CONTROL_ROOT_MISMATCH'), 'a divergent control root should halt, got: ' + message).toBe(true);
  expect(message.includes(wrongRoot) && message.includes(controlRoot), 'the halt should name both roots, got: ' + message).toBe(true);
  expect(existsSync(ledgerPath), 'a root mismatch must not create the ledger').toBe(false);
});

test('seeds without a ledger self-heal: rerun creates the ledger and the next run writes nothing', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW });
  rmSync(ledgerPath); // the crash window: seeds written, ledger never created
  expect(existsSync(seedsPath) && !existsSync(ledgerPath), 'the crash state is seeds without a ledger').toBe(true);
  const seedsBytes = readFileSync(seedsPath);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(existsSync(ledgerPath), 'the rerun should create the missing ledger').toBe(true);
  const ledgerBytes = readFileSync(ledgerPath);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN });
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'the third run must not rewrite the ledger').toBe(true);
  expect(readFileSync(seedsPath).equals(seedsBytes), 'the third run must not rewrite persona-seeds.json').toBe(true);
});

test('a handoff network id that differs from the config halts NETWORK_BINDING_MISMATCH', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const message = await haltMessage(configPath, { handoffNetworkId: 'other-network-2026-q1' });
  expect(message.includes('NETWORK_BINDING_MISMATCH'), 'a mismatched handoff binding should halt, got: ' + message).toBe(true);
  expect(message.includes('other-network-2026-q1') && message.includes(networkId), 'the halt should name both network ids, got: ' + message).toBe(true);
  expect(existsSync(ledgerPath), 'a binding mismatch must not create the ledger').toBe(false);
});

test('the CLI entry runs init end to end and prints the ledger path', () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const result = spawnSync(process.execPath, [
    resolve(import.meta.dir, '../scripts/init.ts'),
    '--config', configPath,
    '--control-root', controlRoot,
    '--artifact-root', artifactRoot,
    '--now', NOW
  ], { encoding: 'utf8', env: { ...process.env } });
  expect(result.status === 0, 'the init CLI should exit 0, got stderr: ' + result.stderr).toBe(true);
  expect(result.stdout.trim() === ledgerPath, 'the CLI should print the ledger path, got: ' + result.stdout).toBe(true);
  expect(existsSync(ledgerPath), 'the CLI should create the ledger').toBe(true);
});

test('the CLI entry exits 1 with the typed error on a halt', () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const result = spawnSync(process.execPath, [
    resolve(import.meta.dir, '../scripts/init.ts'),
    '--config', configPath,
    '--control-root', controlRoot,
    '--artifact-root', artifactRoot,
    '--handoff-network-id', 'other-network-2026-q1'
  ], { encoding: 'utf8', env: { ...process.env } });
  expect(result.status === 1, 'a halting init should exit 1, got: ' + result.status).toBe(true);
  expect(result.stderr.includes('NETWORK_BINDING_MISMATCH'), 'stderr should carry the halt, got: ' + result.stderr).toBe(true);
  expect(existsSync(ledgerPath), 'a halted CLI run must not create the ledger').toBe(false);
});

afterAll(() => {
  resetRoots();
  rmSync(join(project.root, 'config.json'), { force: true });
  rmSync(join(project.root, 'config-changed.json'), { force: true });
  project.cleanup();
});
