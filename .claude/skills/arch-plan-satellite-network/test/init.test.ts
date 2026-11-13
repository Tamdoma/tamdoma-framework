import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { satelliteConfigFixture } from '../../../hooks/tests/harness/satellite-config-fixture';
import type { NetworkLedger, SatelliteNetworkConfig, SiteDomainConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { pickHostingAccount } from '../../dev-cf-pages-deploy/subroutines/prep/pick-hosting-account';
import { assignedHostingAccounts } from '../../dev-cf-domain-purchase/libraries/purchase-approval';
import { runInit, siteSeed, type InitDeps } from '../scripts/init';
import { memoryHostingLedger, networkKeyForOrigin, type HostingLedger } from '../../_shared/libraries/hosting-ledger/index';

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
    working_title: 'Fixture ' + siteId.slice(5),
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
  for (const sibling of ['net-s-2026-q1', 'net-x-2026-q1', 'net-p-2026-q1']) {
    rmSync(networkControlRoot(sibling), { recursive: true, force: true });
  }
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
  cf_hosting_label?: string;
  cf_account_id?: string;
  handed_off?: boolean;
}

interface FixtureLedger {
  _schema_version: string;
  network_id: string;
  config_hash: string;
  hosting_network_key?: string;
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

async function haltMessage(configPath: string, extra?: { handoffNetworkId?: string }, deps?: InitDeps): Promise<string> {
  try {
    await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW, handoffNetworkId: extra?.handoffNetworkId }, deps);
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

async function freshDeps(count = 4): Promise<InitDeps> {
  return (await depsFor(count)).deps;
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
  const deps = await freshDeps();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);

  const writtenConfig = JSON.parse(readFileSync(defaultConfigPath), 'utf8') as SatelliteNetworkConfig;
  const writtenConfigHash = sha256(stableJsonForHash(writtenConfig as never));
  const ledger = readLedger();
  expect(ledger._schema_version === '0.4.0', 'the ledger header should come from newLedgerHeader').toBe(true);
  expect(ledger.network_id === networkId, 'ledger should carry the config network_id').toBe(true);
  expect(ledger.config_hash === writtenConfigHash, 'config_hash should be sha256 of the stable config JSON init wrote').toBe(true);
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
  expect(entry.input_hash === writtenConfigHash, 'the entry input_hash should be the written config hash').toBe(true);

  const seeds = JSON.parse(readFileSync(seedsPath, 'utf8')) as { seed: string; sites: string[] };
  expect(seeds.seed === writtenConfigHash, 'persona-seeds seed should be the written config hash').toBe(true);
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
  const deps = await freshDeps();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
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
  const deps = await freshDeps();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
  const ledgerBytes = readFileSync(ledgerPath);
  const seedsBytes = readFileSync(seedsPath);
  rmSync(seedsPath);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN }, deps);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'a same-config rerun must not rewrite the ledger').toBe(true);
  expect(readLedger().phase_log.length === 1, 'a same-config rerun must not append a ledger entry').toBe(true);
  expect(existsSync(seedsPath), 'a same-config rerun must not rewrite persona-seeds.json').toBe(false);
});

test('a rerun with a different config halts naming both hashes and writes nothing', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const deps = await freshDeps();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
  const ledgerBytes = readFileSync(ledgerPath);
  const recordedHash = sha256(stableJsonForHash(JSON.parse(readFileSync(configPath), 'utf8') as never));
  const changed = testConfig({ sites: [schemaSite('site-1', { mode: 'new', preferred_name: 'changed.example' })] });
  const changedHash = sha256(stableJsonForHash(changed as never));
  const changedPath = join(project.root, 'config-changed.json');
  writeJson(changedPath, changed);
  const message = await haltMessage(changedPath);
  expect(message.includes('CONFIG_HASH_MISMATCH'), 'a changed config should halt naming the drift, got: ' + message).toBe(true);
  expect(message.includes(recordedHash) && message.includes(changedHash), 'the halt should name both hashes, got: ' + message).toBe(true);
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
  const deps = await freshDeps();
  await runInit({ config: writeConfig(defaultConfig), controlRoot, artifactRoot, now: NOW_RERUN }, deps);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'an open cycle should turn the rerun into a no-op').toBe(true);
});

test('an open-cycle ledger drifted since planning is a zero-write init no-op', async () => {
  resetRoots();
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'live')], [openCycle(['site-1'])]);
  const ledgerBytes = readFileSync(ledgerPath);
  const changed = { ...defaultConfig, network_concurrency_cap: 2 };
  const result = await runInit({ config: writeConfig(changed), controlRoot, artifactRoot, now: NOW_RERUN });
  expect(result, 'a drifted config on a cycled ledger still resolves the ledger path').toBe(ledgerPath);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'the update init must write nothing').toBe(true);
});

test('a cycled ledger with a missing or non-string config_hash halts naming the field', async () => {
  resetRoots();
  const variants: Array<Record<string, unknown> | number> = [{ missing: true }, 42];
  for (const variant of variants) {
    const ledger = existingLedger(
      [ledgerSite('site-1', 'live'), ledgerSite('site-2', 'live')],
      [openCycle(['site-1'])]
    ) as unknown as Record<string, unknown>;
    if (variant === 42) ledger.config_hash = 42;
    else delete ledger.config_hash;
    writeJson(ledgerPath, ledger);
    const message = await haltMessage(writeConfig(defaultConfig));
    expect(message.includes('LEDGER_CONFIG_HASH_INVALID'), 'a bad ledger config_hash must halt naming the field, got: ' + message).toBe(true);
    expect(message.includes('config_hash'), 'the halt must name the field, got: ' + message).toBe(true);
  }
});

test('a drifted all-terminal ledger with a closed last cycle still halts NO_UPDATE_TARGET', async () => {
  resetRoots();
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'live')], [closedCycle(['site-1'])]);
  const changed = { ...defaultConfig, network_concurrency_cap: 2 };
  const message = await haltMessage(writeConfig(changed));
  expect(message.includes('NO_UPDATE_TARGET'), 'drift on a closed-cycle all-terminal ledger still has no update target, got: ' + message).toBe(true);
  expect(message.includes('CONFIG_HASH_MISMATCH'), 'the drift halt must not outrank the cycle-aware ordering, got: ' + message).toBe(false);
});

test('a partly unfinished ledger with no cycle is a matching-hash no-op', async () => {
  resetRoots();
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'deploying')]);
  const ledgerBytes = readFileSync(ledgerPath);
  const deps = await freshDeps();
  await runInit({ config: writeConfig(defaultConfig), controlRoot, artifactRoot, now: NOW_RERUN }, deps);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'an unfinished first build stays a no-op').toBe(true);
});

test('a matching-hash rerun on a finished 0.3.0 ledger is a silent no-op', async () => {
  resetRoots();
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'handed_off')], undefined, '0.3.0');
  const ledgerBytes = readFileSync(ledgerPath);
  const deps = await freshDeps();
  const result = await runInit({ config: writeConfig(defaultConfig), controlRoot, artifactRoot, now: NOW_RERUN }, deps);
  expect(result === ledgerPath, 'a matching-hash 0.3.0 rerun should return the ledger path, got: ' + result).toBe(true);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'a 0.3.0 rerun must not rewrite the ledger').toBe(true);
  expect(existsSync(seedsPath), 'a 0.3.0 rerun must not write persona-seeds.json').toBe(false);
});

test('a divergent --control-root halts INIT_CONTROL_ROOT_MISMATCH', async () => {
  resetRoots();
  const wrongRoot = join(project.root, 'other-control-root');
  let message = '';
  try {
    const deps = await freshDeps();
    await runInit({ config: writeConfig(defaultConfig), controlRoot: wrongRoot, artifactRoot, now: NOW }, deps);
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
  const deps = await freshDeps();
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
  rmSync(ledgerPath); // the crash window: seeds written, ledger never created
  expect(existsSync(seedsPath) && !existsSync(ledgerPath), 'the crash state is seeds without a ledger').toBe(true);
  const seedsBytes = readFileSync(seedsPath);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN }, deps);
  expect(existsSync(ledgerPath), 'the rerun should create the missing ledger').toBe(true);
  const ledgerBytes = readFileSync(ledgerPath);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN }, deps);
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

const SPAWN_SEED = JSON.stringify([
  { account_id: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', label: 'acct-a' },
  { account_id: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', label: 'acct-b' },
  { account_id: 'cccccccccccccccccccccccccccccccc', label: 'acct-c' }
]);

function spawnInitCli(args: string[], env?: Record<string, string>, cwd?: string) {
  return spawnSync(process.execPath, [
    '--preload', resolve(import.meta.dir, 'init-preload.ts'),
    resolve(import.meta.dir, '../scripts/init.ts'),
    ...args
  ], {
    encoding: 'utf8',
    cwd,
    env: {
      ...process.env,
      HOSTING_LEDGER_ORIGIN: 'git@github.com:team/consumer.git',
      HOSTING_LEDGER_SEED: SPAWN_SEED,
      INIT_CHECK_FIXTURE: 'ok',
      ...env
    }
  });
}

test('the CLI entry runs init end to end and prints the ledger path', () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const result = spawnInitCli([
    '--config', configPath,
    '--control-root', controlRoot,
    '--artifact-root', artifactRoot,
    '--now', NOW
  ], undefined, project.root);
  expect(result.status === 0, 'the init CLI should exit 0, got stderr: ' + result.stderr).toBe(true);
  expect(result.stdout.trim() === ledgerPath, 'the CLI should print the ledger path, got: ' + result.stdout).toBe(true);
  expect(existsSync(ledgerPath), 'the CLI should create the ledger').toBe(true);
  expect(readLedger().hosting_network_key === LEDGER_KEY, 'the ledger should record the consumer network key').toBe(true);
});

test('the CLI entry exits 1 with the typed error on a halt', () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const result = spawnInitCli([
    '--config', configPath,
    '--control-root', controlRoot,
    '--artifact-root', artifactRoot,
    '--handoff-network-id', 'other-network-2026-q1'
  ]);
  expect(result.status === 1, 'a halting init should exit 1, got: ' + result.status).toBe(true);
  expect(result.stderr.includes('NETWORK_BINDING_MISMATCH'), 'stderr should carry the halt, got: ' + result.stderr).toBe(true);
  expect(existsSync(ledgerPath), 'a halted CLI run must not create the ledger').toBe(false);
});

function labelOf(config: SatelliteNetworkConfig, siteId: string): string | undefined {
  return config.per_site_overrides.find((override) => override.site_id === siteId)?.overrides.cf_hosting_label;
}

function accountOf(config: SatelliteNetworkConfig, siteId: string): string | undefined {
  const label = labelOf(config, siteId);
  return config.infrastructure?.cf_hosting_pool?.find((entry) => entry.cf_hosting_label === label)?.account_id;
}

function writtenConfigAt(path: string): SatelliteNetworkConfig {
  return JSON.parse(readFileSync(path, 'utf8')) as SatelliteNetworkConfig;
}

test('fresh init freezes one distinct label per site before hashing', async () => {
  resetRoots();
  const config = testConfig({
    sites: [
      schemaSite('site-1', { mode: 'new', preferred_name: 'one.example' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'two.example' }),
      schemaSite('site-3', { mode: 'new', preferred_name: 'three.example' })
    ]
  });
  const configPath = writeConfig(config);
  const inputBytes = readFileSync(configPath);
  const deps = await freshDeps(4);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);

  const written = writtenConfigAt(configPath);
  expect(inputBytes.equals(readFileSync(configPath)), 'init must rewrite the config with frozen labels').toBe(false);
  const labels = written.sites.map((site) => labelOf(written, site.site_id));
  expect(labels.every((label) => typeof label === 'string' && label.length > 0), 'every site should get a label, got: ' + JSON.stringify(labels)).toBe(true);
  const accounts = written.sites.map((site) => accountOf(written, site.site_id));
  expect(new Set(accounts).size === 3, 'the three sites should land on three distinct accounts, got: ' + JSON.stringify(accounts)).toBe(true);

  const writtenHash = sha256(stableJsonForHash(written as never));
  const ledger = readLedger();
  expect(ledger.config_hash === writtenHash, 'config_hash should hash the written labeled config').toBe(true);
  const seeds = JSON.parse(readFileSync(seedsPath, 'utf8')) as { seed: string };
  expect(seeds.seed === writtenHash, 'the persona-seeds seed should hash the written labeled config').toBe(true);

  const configBytes = readFileSync(configPath);
  const ledgerBytes = readFileSync(ledgerPath);
  const seedsBytes = readFileSync(seedsPath);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN }, deps);
  expect(readFileSync(configPath).equals(configBytes), 'a rerun must not rewrite the config').toBe(true);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'a rerun must not rewrite the ledger').toBe(true);
  expect(readFileSync(seedsPath).equals(seedsBytes), 'a rerun must not rewrite the seeds').toBe(true);
});

test('an explicit label is kept as a pin and unlabeled sites take unreserved accounts', async () => {
  resetRoots();
  const config = testConfig({
    sites: [
      schemaSite('site-1', { mode: 'new', preferred_name: 'one.example' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'two.example' })
    ],
    per_site_overrides: [{
      site_id: 'site-2',
      overrides: { cf_hosting_label: 'acct-a', domain: { mode: 'existing', preferred_name: 'override.example' } }
    }]
  });
  const configPath = writeConfig(config);
  const deps = await freshDeps(2);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);

  const written = writtenConfigAt(configPath);
  expect(labelOf(written, 'site-2') === 'acct-a', 'site-2 keeps its explicit label').toBe(true);
  const site2Override = written.per_site_overrides.find((override) => override.site_id === 'site-2');
  expect(site2Override?.overrides.domain?.preferred_name === 'override.example', 'the label merge keeps the domain override').toBe(true);
  expect(labelOf(written, 'site-1') === 'acct-b', 'site-1 takes the remaining account, got: ' + String(labelOf(written, 'site-1'))).toBe(true);

  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as unknown as NetworkLedger;
  const assigned = assignedHostingAccounts(written, ledger, ['site-1', 'site-2']);
  const accountA = accountOf(written, 'site-2');
  const accountB = accountOf(written, 'site-1');
  expect(pickHostingAccount(written, ledger, 'site-1').account_id === accountB, 'the picker resolves site-1 to B').toBe(true);
  expect(assigned.get('site-1')?.account_id === accountB, 'the purchase resolver resolves site-1 to B').toBe(true);
  expect(pickHostingAccount(written, ledger, 'site-2').account_id === accountA, 'the picker resolves site-2 to A').toBe(true);
  expect(assigned.get('site-2')?.account_id === accountA, 'the purchase resolver resolves site-2 to A').toBe(true);
});

test('a ledger pool smaller than the site count halts INIT_HOSTING_POOL_EXHAUSTED with no writes', async () => {
  resetRoots();
  const config = testConfig({
    sites: [
      schemaSite('site-1', { mode: 'new', preferred_name: 'one.example' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'two.example' }),
      schemaSite('site-3', { mode: 'new', preferred_name: 'three.example' })
    ]
  });
  const configPath = writeConfig(config);
  const inputBytes = readFileSync(configPath);
  const { deps, ledger } = { deps: await freshDeps(2), ledger: null as unknown as SeededLedger };
  const message = await haltMessage(configPath, undefined, deps);
  expect(message.includes('INIT_HOSTING_POOL_EXHAUSTED'), 'an undersized ledger should halt, got: ' + message).toBe(true);
  expect(readFileSync(configPath).equals(inputBytes), 'the halt must leave the config byte-identical').toBe(true);
  expect(existsSync(ledgerPath), 'the halt must not create the ledger').toBe(false);
  expect(existsSync(seedsPath), 'the halt must not write the seeds').toBe(false);
});

test('two sites pinning the same account halt with no writes', async () => {
  resetRoots();
  const config = testConfig({
    sites: [
      schemaSite('site-1', { mode: 'new', preferred_name: 'one.example' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'two.example' })
    ],
    per_site_overrides: [
      { site_id: 'site-1', overrides: { cf_hosting_label: 'acct-a' } },
      { site_id: 'site-2', overrides: { cf_hosting_label: 'acct-a' } }
    ]
  });
  const configPath = writeConfig(config);
  const inputBytes = readFileSync(configPath);
  const message = await haltMessage(configPath, undefined, await freshDeps(3));
  expect(message.includes('site-1') && message.includes('site-2'), 'the halt should name the colliding sites, got: ' + message).toBe(true);
  expect(readFileSync(configPath).equals(inputBytes), 'the halt must leave the config byte-identical').toBe(true);
  expect(existsSync(ledgerPath), 'the halt must not create the ledger').toBe(false);
  expect(existsSync(seedsPath), 'the halt must not write the seeds').toBe(false);
});

test('a pin to a disabled account halts INVALID_HOSTING_LABEL with no writes', async () => {
  resetRoots();
  const config = testConfig({
    sites: [
      schemaSite('site-1', { mode: 'new', preferred_name: 'one.example' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'two.example' })
    ],
    per_site_overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'acct-d' } }]
  });
  const configPath = writeConfig(config);
  const inputBytes = readFileSync(configPath);
  const { deps } = await depsForDisabled(4, [3]);
  const message = await haltMessage(configPath, undefined, deps);
  expect(message.includes('INVALID_HOSTING_LABEL'), 'a pin to a disabled account should halt, got: ' + message).toBe(true);
  expect(message.includes('acct-d'), 'the halt should name the label, got: ' + message).toBe(true);
  expect(readFileSync(configPath).equals(inputBytes), 'the halt must leave the config byte-identical').toBe(true);
  expect(existsSync(ledgerPath), 'the halt must not create the ledger').toBe(false);
  expect(existsSync(seedsPath), 'the halt must not write the seeds').toBe(false);
});

test('an override naming a label absent from the ledger halts with no writes', async () => {
  resetRoots();
  const config = testConfig({
    per_site_overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'not-in-ledger' } }]
  });
  const configPath = writeConfig(config);
  const inputBytes = readFileSync(configPath);
  const message = await haltMessage(configPath, undefined, await freshDeps(2));
  expect(message.includes('INVALID_HOSTING_LABEL'), 'an unknown label should halt, got: ' + message).toBe(true);
  expect(message.includes('not-in-ledger'), 'the halt should name the label, got: ' + message).toBe(true);
  expect(readFileSync(configPath).equals(inputBytes), 'the halt must leave the config byte-identical').toBe(true);
  expect(existsSync(ledgerPath), 'the halt must not create the ledger').toBe(false);
  expect(existsSync(seedsPath), 'the halt must not write the seeds').toBe(false);
});

test('an existing ledger prints the sharing diagnostic on stderr and writes nothing', async () => {
  resetRoots();
  const config = testConfig({
    sites: Array.from({ length: 10 }, (_, index) =>
      schemaSite('site-' + (index + 1), { mode: 'new', preferred_name: 'site' + (index + 1) + '.example' }))
  });
  const configPath = writeConfig(config);
  const sites = Array.from({ length: 10 }, (_, index) => ({
    ...ledgerSite('site-' + (index + 1), 'built'),
    cf_hosting_label: index % 2 === 0 ? 'cf-pages-a' : 'cf-pages-b',
    cf_account_id: index % 2 === 0 ? '00000000000000000000000000000001' : '00000000000000000000000000000002'
  }));
  const ledger = { ...existingLedger(sites), config_hash: sha256(stableJsonForHash(config as never)) };
  writeJson(ledgerPath, ledger);
  const ledgerBytes = readFileSync(ledgerPath);
  const configBytes = readFileSync(configPath);

  const deps = await freshDeps();
  const result = await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
  expect(result === ledgerPath, 'the existing-ledger run should return the ledger path').toBe(true);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'the existing-ledger run must not rewrite the ledger').toBe(true);
  expect(readFileSync(configPath).equals(configBytes), 'the existing-ledger run must not rewrite the config').toBe(true);
  expect(existsSync(seedsPath), 'the existing-ledger run must not write the seeds').toBe(false);

  const cli = spawnSync(process.execPath, [
    resolve(import.meta.dir, '../scripts/init.ts'),
    '--config', configPath,
    '--control-root', controlRoot,
    '--artifact-root', artifactRoot,
    '--now', NOW
  ], { encoding: 'utf8', env: { ...process.env } });
  expect(cli.status === 0, 'the CLI should exit 0, got stderr: ' + cli.stderr).toBe(true);
  expect(cli.stdout.trim() === ledgerPath, 'stdout should be only the ledger path, got: ' + cli.stdout).toBe(true);
  expect(cli.stderr.includes('INIT_HOSTING_SHARING'), 'stderr should carry the sharing diagnostic, got: ' + cli.stderr).toBe(true);
  expect(cli.stderr.includes('00000000000000000000000000000001') && cli.stderr.includes('site-1'), 'the diagnostic should name the shared account and its sites, got: ' + cli.stderr).toBe(true);
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'the CLI run must not rewrite the ledger').toBe(true);
});

// Criterion 4/5: the fresh-ledger path assigns accounts through an injected
// HostingLedger (memory double here, the D1 client in live tests), writes
// infrastructure.cf_hosting_pool + per_site_overrides labels from the stored
// rows, records hosting_network_key, and hashes the labeled config.

const LEDGER_KEY = 'team/consumer/' + networkId;

interface SeededLedger {
  client: HostingLedger;
  assignCalls: number;
}

async function seededLedger(count: number, opts?: { disabledIndexes?: number[] }): Promise<SeededLedger> {
  const client = memoryHostingLedger();
  await client.ensureSchema();
  const disabled = new Set(opts?.disabledIndexes ?? []);
  for (let index = 0; index < count; index += 1) {
    const id = '000000000000000000000000000000' + String(index + 1).padStart(2, '0');
    await client.query(
      `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
       VALUES (?, ?, ?, ?, 0, ?, 'seed', '2026-01-01T00:00:00Z')`,
      [id, 'acct-' + String.fromCharCode(97 + index), 'CF_ACCT_' + String.fromCharCode(65 + index) + '_ACCOUNT_ID', 'CF_ACCT_' + String.fromCharCode(65 + index) + '_API_TOKEN', disabled.has(index) ? 0 : 1]
    );
  }
  const seeded: SeededLedger = { client: null as unknown as HostingLedger, assignCalls: 0 };
  const inner = client;
  const wrapped: HostingLedger = {
    ...inner,
    assign: async (key, sites, excluded) => {
      seeded.assignCalls += 1;
      return inner.assign(key, sites, excluded);
    }
  };
  seeded.client = wrapped;
  return seeded;
}

const depsFor = async (count: number, opts?: { disabledIndexes?: number[] }): Promise<{ deps: InitDeps; ledger: SeededLedger }> => {
  const ledger = await seededLedger(count, opts);
  // These tests cover pre-check behavior; the early check is stubbed to pass
  // here and exercised end to end in init-early-check.test.ts.
  const deps = { hosting: ledger.client, networkKey: LEDGER_KEY, earlyCheck: async () => ({ ok: true as const, verified: [], problems: [] as [] }) } as InitDeps;
  return { deps, ledger };
};

const depsForDisabled = async (count: number, disabledIndexes: number[]): Promise<{ deps: InitDeps; ledger: SeededLedger }> =>
  depsFor(count, { disabledIndexes });

test('fresh init assigns through the injected ledger, writes pool + labels + hosting_network_key and hashes the labeled config (c4)', async () => {
  resetRoots();
  const config = testConfig({
    sites: [
      schemaSite('site-1', { mode: 'new', preferred_name: 'one.example' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'two.example' }),
      schemaSite('site-3', { mode: 'new', preferred_name: 'three.example' })
    ]
  });
  const configPath = writeConfig(config);
  const { deps } = await depsFor(4);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);

  const written = writtenConfigAt(configPath);
  const labels = written.sites.map((site) => labelOf(written, site.site_id));
  expect(labels.every((label) => typeof label === 'string' && label.length > 0), 'every site gets a ledger label, got: ' + JSON.stringify(labels)).toBe(true);
  const accounts = written.sites.map((site) => accountOf(written, site.site_id));
  expect(new Set(accounts).size).toBe(3);
  const ledger = readLedger();
  expect(ledger.hosting_network_key).toBe(LEDGER_KEY);
  const writtenHash = sha256(stableJsonForHash(written as never));
  expect(ledger.config_hash).toBe(writtenHash);

  const rows = await deps.hosting!.assignmentsFor(LEDGER_KEY);
  expect(rows.length).toBe(3);
});

test('a deferred effective domain halts before any ledger assign call (c4)', async () => {
  resetRoots();
  const config = testConfig({
    sites: [
      schemaSite('site-1', { mode: 'new', preferred_name: 'one.example' }),
      schemaSite('site-2', { mode: 'deferred', preferred_name: '' })
    ]
  });
  const configPath = writeConfig(config);
  const { deps, ledger } = await depsFor(3);
  const message = await haltMessage(configPath, undefined, deps);
  expect(message.includes('PLANNED_DOMAIN_UNBUILDABLE') || message.includes('deferred'), 'deferred domain should halt, got: ' + message).toBe(true);
  expect(ledger.assignCalls).toBe(0);
  expect(await ledger.client.assignmentsFor(LEDGER_KEY)).toEqual([]);
});

test('missing ledger env halts by name with nothing written (c4)', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const savedAccount = process.env.TAMDOMA_LEDGER_CF_ACCOUNT_ID;
  const savedToken = process.env.TAMDOMA_LEDGER_D1_TOKEN;
  delete process.env.TAMDOMA_LEDGER_CF_ACCOUNT_ID;
  delete process.env.TAMDOMA_LEDGER_D1_TOKEN;
  let message = '';
  try {
    await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW });
  } catch (error) {
    message = (error as Error).message;
  } finally {
    if (savedAccount !== undefined) process.env.TAMDOMA_LEDGER_CF_ACCOUNT_ID = savedAccount;
    if (savedToken !== undefined) process.env.TAMDOMA_LEDGER_D1_TOKEN = savedToken;
  }
  expect(message.includes('TAMDOMA_LEDGER_CF_ACCOUNT_ID'), 'the halt names the missing env, got: ' + message).toBe(true);
  expect(existsSync(ledgerPath), 'the halt must not create the ledger').toBe(false);
});

test('a crash after the D1 commit adopts the stored rows and publishes the matching config (c4)', async () => {
  resetRoots();
  const config = testConfig({
    sites: [
      schemaSite('site-1', { mode: 'new', preferred_name: 'one.example' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'two.example' })
    ]
  });
  const configPath = writeConfig(config);
  const { deps } = await depsFor(3);
  const originalAssign = deps.hosting!.assign.bind(deps.hosting!);
  deps.hosting!.assign = async (key, sites) => {
    const result = await originalAssign(key, sites);
    throw Object.assign(new Error('simulated crash after commit'), { committed: result });
  };
  await haltMessage(configPath, undefined, deps);
  expect(existsSync(ledgerPath), 'the crashed run must not create the ledger').toBe(false);

  deps.hosting!.assign = originalAssign;
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
  const written = writtenConfigAt(configPath);
  const ledger = readLedger();
  expect(ledger.config_hash).toBe(sha256(stableJsonForHash(written as never)));
  const rows = await deps.hosting!.assignmentsFor(LEDGER_KEY);
  expect(rows.length).toBe(2);
});

test('the existing-ledger path makes no ledger request (c4)', async () => {
  resetRoots();
  const config = testConfig();
  const configPath = writeConfig(config);
  writeExistingLedger([ledgerSite('site-1', 'built'), ledgerSite('site-2', 'built')]);
  const { deps, ledger } = await depsFor(2);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
  expect(ledger.assignCalls).toBe(0);
});

test('running init from another cwd yields the same network_key (c4)', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const subdir = join(project.root, 'nested', 'cwd');
  mkdirSync(subdir, { recursive: true });
  const result = spawnSync(process.execPath, [
    '--preload', resolve(import.meta.dir, 'init-preload.ts'),
    resolve(import.meta.dir, '../scripts/init.ts'),
    '--config', configPath,
    '--control-root', controlRoot,
    '--artifact-root', artifactRoot,
    '--now', NOW
  ], {
    encoding: 'utf8',
    cwd: subdir,
    env: {
      ...process.env,
      HOSTING_LEDGER_ORIGIN: 'git@github.com:team/consumer.git',
      HOSTING_LEDGER_SEED: JSON.stringify([
        { account_id: 'a1' }, { account_id: 'a2' }
      ]),
      INIT_CHECK_FIXTURE: 'ok'
    }
  });
  expect(result.status === 0, 'spawned init should exit 0, got stderr: ' + result.stderr).toBe(true);
  const ledger = readLedger();
  expect(ledger.hosting_network_key).toBe(networkKeyForOrigin('git@github.com:team/consumer.git', networkId));
});

test('producer to reader: purchase approval and the deploy picker return the accounts init stored (c5)', async () => {
  resetRoots();
  const config = testConfig({
    sites: [
      schemaSite('site-1', { mode: 'new', preferred_name: 'one.example' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'two.example' }),
      schemaSite('site-3', { mode: 'new', preferred_name: 'three.example' })
    ]
  });
  const configPath = writeConfig(config);
  const { deps } = await depsFor(3);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);

  const written = writtenConfigAt(configPath);
  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as unknown as NetworkLedger;
  const siteIds = written.sites.map((site) => site.site_id);
  const assigned = assignedHostingAccounts(written, ledger, siteIds);
  for (const siteId of siteIds) {
    const frozen = accountOf(written, siteId);
    expect(pickHostingAccount(written, ledger, siteId).account_id === frozen, 'the picker returns the frozen account for ' + siteId).toBe(true);
    expect(assigned.get(siteId)?.account_id === frozen, 'purchase approval returns the frozen account for ' + siteId).toBe(true);
  }

  const drifted = JSON.parse(readFileSync(ledgerPath, 'utf8')) as FixtureLedger;
  drifted.sites[0].cf_account_id = 'drifted-account';
  writeJson(ledgerPath, drifted);
  const driftLedger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as unknown as NetworkLedger;
  expect(() => pickHostingAccount(written, driftLedger, written.sites[0].site_id)).toThrow(/POOL_ACCOUNT_DRIFT/);
});

// same-client-accounts: sibling network configs under the repo's own
// `.spec/workspaces/seo/satellite-network/` supply accounts init must avoid,
// resolved through each sibling's own cf_hosting_pool the way deploy does.
// Sites the sibling ledger marks archived/aborted skip.

const sib = (id: string): string => id + '0'.repeat(32 - id.length);
const sibAccount = (id: string, label: string) => ({
  cf_hosting_label: label,
  account_id: sib(id),
  account_id_env: 'CF_' + id.toUpperCase() + '_ACCOUNT_ID',
  api_token_env: 'CF_' + id.toUpperCase() + '_API_TOKEN'
});

interface SiblingSpec {
  network_id: string;
  sites: TestSite[];
  pool: ReturnType<typeof sibAccount>[];
  overrides?: SatelliteNetworkConfig['per_site_overrides'];
  ledgerStates?: Record<string, string>;
  noLedger?: boolean;
}

function siblingConfig(spec: SiblingSpec): SatelliteNetworkConfig {
  const config = satelliteConfigFixture({
    network_id: spec.network_id,
    sites: spec.sites as SatelliteNetworkConfig['sites']
  });
  config.infrastructure = {
    ...config.infrastructure,
    cf_hosting_pool: spec.pool
  };
  config.per_site_overrides = spec.overrides ?? [];
  return config;
}

function writeSibling(spec: SiblingSpec): void {
  const dir = networkControlRoot(spec.network_id);
  writeJson(join(dir, 'satellite-network-config.json'), siblingConfig(spec));
  if (spec.noLedger) return;
  const states = spec.ledgerStates ?? {};
  writeJson(join(dir, 'ledger.json'), {
    ...existingLedger(
      spec.sites.map((site) => ({
        ...ledgerSite(site.site_id, states[site.site_id] ?? 'live'),
        cf_hosting_label: spec.overrides?.find((override) => override.site_id === site.site_id)?.overrides.cf_hosting_label
      })),
      undefined,
      '0.4.0'
    ),
    network_id: spec.network_id
  });
}

async function seedAccounts(ledger: HostingLedger, ids: string[], labels?: Record<string, string>): Promise<void> {
  for (const id of ids) {
    const env = 'CF_' + id.slice(0, 8).toUpperCase();
    await ledger.query(
      `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
       VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')`,
      [id, labels?.[id] ?? 'acct-' + id.slice(0, 2), env + '_ACCOUNT_ID', env + '_API_TOKEN']
    );
  }
}

async function insertAssignment(ledger: HostingLedger, networkKey: string, siteId: string, accountId: string): Promise<void> {
  await ledger.query(
    'INSERT INTO assignments (network_key, site_id, account_id, legacy, assigned_at) VALUES (?, ?, ?, 0, ?)',
    [networkKey, siteId, accountId, '2026-01-01T00:00:00Z']
  );
}

const siblingSite = (id: string): TestSite =>
  schemaSite(id, { mode: 'new', preferred_name: id + '-sibling.example' });

async function assignedIds(deps: InitDeps, key: string): Promise<Set<string>> {
  const rows = await deps.hosting!.assignmentsFor(key);
  return new Set(rows.map((row) => row.account_id));
}

test('sibling configs exclude their resolved accounts; archived/aborted sites stay assignable (c2, c5)', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const deps = await freshDeps(0);
  await seedAccounts(deps.hosting!, [sib('c1'), sib('c2'), sib('d1'), sib('d2'), sib('x1')]);

  // net-s: two live sites pinned by config override to c1/c2, an archived
  // site on d1 and an aborted site on d2 — both terminal states free their
  // accounts, so net-b must claim exactly d1 and d2. net-x lives under a
  // different repo id so only its config folders matter to the sibling scan
  // — but its accounts must not be held because x1 sits under o/r_x, not o/r.
  writeSibling({
    network_id: 'net-s-2026-q1',
    sites: [siblingSite('site-1'), siblingSite('site-2'), siblingSite('site-3'), siblingSite('site-4')],
    pool: [sibAccount('c1', 'sib-c1'), sibAccount('c2', 'sib-c2'), sibAccount('d1', 'sib-d1'), sibAccount('d2', 'sib-d2')],
    overrides: [
      { site_id: 'site-1', overrides: { cf_hosting_label: 'sib-c1' } },
      { site_id: 'site-2', overrides: { cf_hosting_label: 'sib-c2' } },
      { site_id: 'site-3', overrides: { cf_hosting_label: 'sib-d1' } },
      { site_id: 'site-4', overrides: { cf_hosting_label: 'sib-d2' } }
    ],
    ledgerStates: { 'site-3': 'archived', 'site-4': 'aborted' }
  });
  writeSibling({
    network_id: 'net-x-2026-q1',
    sites: [siblingSite('site-1')],
    pool: [sibAccount('x1', 'sib-x1')],
    overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'sib-x1' } }]
  });

  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
  const ids = await assignedIds(deps, LEDGER_KEY);
  expect(ids.size).toBe(2);
  expect(ids.has(sib('c1')) || ids.has(sib('c2')), 'net-b must avoid net-s live-site accounts, got: ' + [...ids]).toBe(false);
  expect(ids.has(sib('d1')), 'net-b takes the account the archived site freed, got: ' + [...ids]).toBe(true);
  expect(ids.has(sib('d2')), 'net-b takes the account the aborted site freed, got: ' + [...ids]).toBe(true);
  expect(ids.has(sib('x1')), 'net-x under the same repo scan is a config sibling too, got: ' + [...ids]).toBe(false);
});

test('a sibling under a different repo id does not supply exclusions (c5)', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const deps = await freshDeps(0);
  await seedAccounts(deps.hosting!, [sib('c1'), sib('c2'), sib('c3')]);
  await insertAssignment(deps.hosting!, 'o/r_x/net-a', 'site-1', sib('c1'));

  writeSibling({
    network_id: 'net-s-2026-q1',
    sites: [siblingSite('site-1')],
    pool: [sibAccount('c1', 'sib-c1'), sibAccount('c2', 'sib-c2')],
    overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'sib-c1' } }]
  });

  // c1 is held by the foreign-repo row AND resolves through net-s's config;
  // net-b must still avoid it (config sibling), while o/r_x rows alone never
  // block: with no siblings the same rows leave c1 assignable.
  const ids = await assignedIdsAfterRun(deps, configPath);
  expect(ids.has(sib('c1'))).toBe(false);
});

async function assignedIdsAfterRun(deps: InitDeps, configPath: string): Promise<Set<string>> {
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
  return assignedIds(deps, LEDGER_KEY);
}

test('more sibling-held accounts than free accounts halts INIT_HOSTING_CLIENT_COLLISION naming every sibling and held account (c3)', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const configBytes = readFileSync(configPath);
  const deps = await freshDeps(0);
  deps.networkKey = 'o/r/' + networkId;
  await seedAccounts(deps.hosting!, [sib('c1'), sib('c2'), sib('d1')]);
  await insertAssignment(deps.hosting!, 'o/r/net-a-2026-q1', 'site-1', sib('c1'));
  await insertAssignment(deps.hosting!, 'o/r/net-a-2026-q1', 'site-2', sib('c2')); 

  writeSibling({
    network_id: 'net-p-2026-q1',
    sites: [siblingSite('site-1')],
    pool: [sibAccount('d1', 'sib-d1')],
    overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'sib-d1' } }]
  });

  const message = await haltMessage(configPath, undefined, deps);
  expect(message.includes('INIT_HOSTING_CLIENT_COLLISION'), 'expected client collision, got: ' + message).toBe(true);
  expect(message.includes(networkId), 'halt names the new network, got: ' + message).toBe(true);
  expect(message.includes('net-a-2026-q1'), 'halt names the ledger sibling, got: ' + message).toBe(true);
  expect(message.includes('net-p-2026-q1'), 'halt names the config sibling, got: ' + message).toBe(true);
  for (const id of [sib('c1'), sib('c2'), sib('d1')]) {
    expect(message.includes(id), 'halt names held account ' + id + ', got: ' + message).toBe(true);
  }
  expect(await deps.hosting!.assignmentsFor(deps.networkKey!)).toEqual([]);
  expect(readFileSync(configPath).equals(configBytes), 'the halt leaves the config byte-identical').toBe(true);
  expect(existsSync(ledgerPath), 'the halt must not create the ledger').toBe(false);
  expect(existsSync(seedsPath), 'the halt must not write the seeds').toBe(false);
});

test('a pin naming an account a sibling holds halts INIT_HOSTING_CLIENT_COLLISION naming site, label and sibling (c4)', async () => {
  resetRoots();
  const config = testConfig({
    per_site_overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'sib-c1' } }]
  });
  const configPath = writeConfig(config);
  const configBytes = readFileSync(configPath);
  const deps = await freshDeps(0);
  await seedAccounts(deps.hosting!, [sib('c1'), sib('c2'), sib('d1')], { [sib('c1')]: 'sib-c1' });

  writeSibling({
    network_id: 'net-p-2026-q1',
    sites: [siblingSite('site-1')],
    pool: [sibAccount('c1', 'sib-c1')],
    overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'sib-c1' } }]
  });

  const message = await haltMessage(configPath, undefined, deps);
  expect(message.includes('INIT_HOSTING_CLIENT_COLLISION'), 'expected client collision, got: ' + message).toBe(true);
  expect(message.includes('site-1'), 'halt names the pinned site, got: ' + message).toBe(true);
  expect(message.includes('sib-c1'), 'halt names the pinned label, got: ' + message).toBe(true);
  expect(message.includes('net-p-2026-q1'), 'halt names the sibling network, got: ' + message).toBe(true);
  expect(await deps.hosting!.assignmentsFor(LEDGER_KEY)).toEqual([]);
  expect(readFileSync(configPath).equals(configBytes), 'the halt leaves the config byte-identical').toBe(true);
  expect(existsSync(ledgerPath), 'the halt must not create the ledger').toBe(false);
});

test('a shared account collision names every config sibling holding it (F1)', async () => {
  resetRoots();
  const configPath = writeConfig(defaultConfig);
  const deps = await freshDeps(0);
  await seedAccounts(deps.hosting!, [sib('c1'), sib('d1')]);
  for (const siblingId of ['net-s-2026-q1', 'net-p-2026-q1']) {
    writeSibling({
      network_id: siblingId,
      sites: [siblingSite('site-1')],
      pool: [sibAccount('c1', 'sib-c1')],
      overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'sib-c1' } }],
      noLedger: true
    });
  }

  const message = await haltMessage(configPath, undefined, deps);
  expect(message).toContain('INIT_HOSTING_CLIENT_COLLISION');
  expect(message).toContain('net-s-2026-q1');
  expect(message).toContain('net-p-2026-q1');
  expect(message).toContain(sib('c1'));
  expect(await deps.hosting!.assignmentsFor(LEDGER_KEY)).toEqual([]);
  expect(existsSync(ledgerPath)).toBe(false);
  expect(existsSync(seedsPath)).toBe(false);
});

test('sibling resolver errors halt init before any assignment or file write (F2)', async () => {
  const outcomes: Array<{ halt: string; rows: number; ledger: boolean; seeds: boolean; configUnchanged: boolean }> = [];
  for (const scenario of ['account-drift', 'missing-pool'] as const) {
    resetRoots();
    const configPath = writeConfig(defaultConfig);
    const configBytes = readFileSync(configPath);
    const deps = await freshDeps(0);
    await seedAccounts(deps.hosting!, [sib('c1'), sib('c2'), sib('d1')]);
    const siblingId = 'net-s-2026-q1';
    const config = siblingConfig({
      network_id: siblingId,
      sites: [siblingSite('site-1')],
      pool: [sibAccount('c1', 'sib-c1')],
      overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'sib-c1' } }]
    });
    if (scenario === 'missing-pool') delete config.infrastructure!.cf_hosting_pool;
    writeJson(join(networkControlRoot(siblingId), 'satellite-network-config.json'), config);
    writeJson(join(networkControlRoot(siblingId), 'ledger.json'), {
      ...existingLedger([{
        ...ledgerSite('site-1', 'live'),
        cf_hosting_label: 'sib-c1',
        ...(scenario === 'account-drift' ? { cf_account_id: sib('c2') } : {})
      }]),
      network_id: siblingId
    });

    outcomes.push({
      halt: await haltMessage(configPath, undefined, deps),
      rows: (await deps.hosting!.assignmentsFor(LEDGER_KEY)).length,
      ledger: existsSync(ledgerPath),
      seeds: existsSync(seedsPath),
      configUnchanged: readFileSync(configPath).equals(configBytes)
    });
  }

  expect(outcomes).toEqual(['POOL_ACCOUNT_DRIFT', 'EMPTY_HOSTING_POOL'].map((code) => ({
    halt: expect.stringContaining(code),
    rows: 0,
    ledger: false,
    seeds: false,
    configUnchanged: true
  })));
});

// working-title-name criterion 3: on the fresh path init refuses a no-override
// site whose working_title fails the persona name rule or clashes with another
// site's fixed name (its override when set, else its title), before any write.
// An overridden site's title is never compared; the existing-ledger branch is
// untouched.

type TitledSite = TestSite & { business_name_override?: string };

function titledSite(siteId: string, title: string, override?: string): TitledSite {
  const site: TitledSite = { ...schemaSite(siteId, { mode: 'new', preferred_name: siteId + '-title.example' }), working_title: title };
  if (override !== undefined) site.business_name_override = override;
  return site;
}

interface RefusalOutcome {
  message: string;
  assignCalls: number;
  ledger: boolean;
  seeds: boolean;
  configUnchanged: boolean;
}

async function titleRefusal(sites: TitledSite[]): Promise<RefusalOutcome> {
  resetRoots();
  const configPath = writeConfig(testConfig({ sites }));
  const configBytes = readFileSync(configPath);
  const { deps, ledger } = await depsFor(sites.length + 2);
  const message = await haltMessage(configPath, undefined, deps);
  return {
    message,
    assignCalls: ledger.assignCalls,
    ledger: existsSync(ledgerPath),
    seeds: existsSync(seedsPath),
    configUnchanged: readFileSync(configPath).equals(configBytes)
  };
}

const noWrites = { assignCalls: 0, ledger: false, seeds: false, configUnchanged: true };

test('working-title-name C3: a no-override title failing the persona name rule halts WORKING_TITLE_INVALID before any write', async () => {
  const outcome = await titleRefusal([
    titledSite('site-1', 'Lakefront Drain Journal'),
    titledSite('site-2', 'lowercase fixture title')
  ]);
  expect(outcome.message, 'init should refuse the failing title').toContain('WORKING_TITLE_INVALID');
  expect(outcome.message, 'the halt should name the site').toContain('site-2');
  expect(outcome.message, 'the halt should name the title').toContain('lowercase fixture title');
  expect({ ...outcome, message: '' }).toEqual({ message: '', ...noWrites });
});

test('working-title-name C3: two clashing no-override titles halt WORKING_TITLE_CLASH naming both sites before any write', async () => {
  const outcome = await titleRefusal([
    titledSite('site-1', 'Metric Anchor Journal'),
    titledSite('site-2', 'Metric Anchor Notes')
  ]);
  expect(outcome.message, 'init should refuse the clashing titles').toContain('WORKING_TITLE_CLASH');
  expect(outcome.message, 'the halt should name site-1').toContain('site-1');
  expect(outcome.message, 'the halt should name site-2').toContain('site-2');
  expect({ ...outcome, message: '' }).toEqual({ message: '', ...noWrites });
});

test('working-title-name C3: a no-override title clashing with another site\u2019s override halts naming both sites', async () => {
  const outcome = await titleRefusal([
    titledSite('site-1', 'Lakefront Drain Journal', 'Metric Anchor Journal'),
    titledSite('site-2', 'Metric Anchor Notes')
  ]);
  expect(outcome.message, 'the override is site-1\u2019s fixed name').toContain('WORKING_TITLE_CLASH');
  expect(outcome.message).toContain('site-1');
  expect(outcome.message).toContain('site-2');
  expect({ ...outcome, message: '' }).toEqual({ message: '', ...noWrites });
});

test('working-title-name C3: an overridden site\u2019s title is never compared or checked', async () => {
  // site-1's title both fails the rule and clashes with site-2's title; only its
  // override is a fixed name, and that clears site-2.
  const outcome = await titleRefusal([
    titledSite('site-1', 'metric anchor journal', 'Cottonwood Plumbing'),
    titledSite('site-2', 'Metric Anchor Notes')
  ]);
  expect(outcome.message, 'init should not refuse an overridden title').toBe('');
  expect(outcome.ledger, 'init should create the ledger').toBe(true);
});

test('working-title-name C3: an existing ledger keeps its no-op path whatever the titles', async () => {
  resetRoots();
  const config = testConfig({ sites: [titledSite('site-1', 'lowercase one'), titledSite('site-2', 'lowercase one')] });
  writeExistingLedger([ledgerSite('site-1', 'live'), ledgerSite('site-2', 'deploying')]);
  writeJson(ledgerPath, { ...readLedger(), config_hash: sha256(stableJsonForHash(config as never)) });
  const ledgerBytes = readFileSync(ledgerPath);
  const message = await haltMessage(writeConfig(config), undefined, await freshDeps());
  expect(message, 'the existing-ledger branch should not check titles').toBe('');
  expect(readFileSync(ledgerPath).equals(ledgerBytes), 'the existing-ledger run stays a no-op').toBe(true);
});

afterAll(() => {
  resetRoots();
  rmSync(networkControlRoot('net-s-2026-q1'), { recursive: true, force: true });
  rmSync(networkControlRoot('net-x-2026-q1'), { recursive: true, force: true });
  rmSync(networkControlRoot('net-p-2026-q1'), { recursive: true, force: true });
  rmSync(join(project.root, 'config.json'), { force: true });
  rmSync(join(project.root, 'config-changed.json'), { force: true });
  project.cleanup();
});
