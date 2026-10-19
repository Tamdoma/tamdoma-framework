import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import {
  resetRepoRootCache,
  setRepoRootOverride,
  TEST_SPEC_ROOT_ENV
} from '../../../../skills/_shared/libraries/repo-paths/index';
import { sha256, stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';
import { siteSeed } from '../../../../skills/arch-plan-satellite-network/scripts/init';
import {
  identityBindingHash,
  type EntityIntake
} from '../../../../skills/arch-plan-satellite-network/scripts/schema-mapper';
import type { SiteGeography } from '../lib/pool-paths';
import { assertValidSatelliteConfig, readSatelliteConfig } from '../scripts/satellite-ledger';
import { bannedOutboundDomains } from '../../../../skills/write-satellite-publish-cadence/scripts/proposal-inputs';

// Frozen historical configs: byte-identical to
// test/fixture-network/control/satellite-network-config.json at dda95eaaa~1
// (legacy path keys) and at the commit this file landed with (inline list).
// They are never regenerated; a required-field addition to drip_cadence must
// turn this file's tests red (brief criterion 7).
const fixtureDir = resolve(import.meta.dir, 'fixtures/frozen-configs');
const legacyBytes = readFileSync(join(fixtureDir, 'pre-dda95eaaa.satellite-network-config.json'), 'utf8');
const inlineBytes = readFileSync(join(fixtureDir, 'inline-0-6-0.satellite-network-config.json'), 'utf8');
const legacyConfig = JSON.parse(legacyBytes) as Record<string, unknown> & {
  drip_cadence: Record<string, unknown>;
};
const inlineConfig = JSON.parse(inlineBytes) as Record<string, unknown>;

// A temp repo root the readers resolve through; repo-paths caches the root it
// first sees, so reset before pinning the override and again on cleanup.
const project = createTempProjectRoot('legacy-config-compat-');
resetRepoRootCache();
setRepoRootOverride(project.root);
const specRoot = join(project.root, '.spec');
const networkId = 'fixture-network-2026-q1';
const controlRoot = join(specRoot, 'workspaces', 'seo', 'satellite-network', networkId);
const configPath = join(controlRoot, 'satellite-network-config.json');
const planScript = resolve(import.meta.dir, '../../../../skills/arch-plan-satellite-network/scripts/network-plan.ts');

const writeFile = (path: string, bytes: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes, 'utf8');
};

const seedLegacyNetwork = (bytes: string): void => {
  writeFile(configPath, bytes);
};

const captureError = (action: () => unknown): string => {
  try {
    action();
    return '';
  } catch (error) {
    return (error as Error).message;
  }
};

test('frozen pre-dda95eaaa config passes the shared config readers', async () => {
  seedLegacyNetwork(legacyBytes);
  assertValidSatelliteConfig(JSON.parse(legacyBytes), configPath);
  const parsed = await readSatelliteConfig(networkId);
  expect(parsed.network_id === networkId, 'readSatelliteConfig returns the legacy config').toBe(true);
});

test('frozen inline 0.6.0 config passes the shared config readers', async () => {
  seedLegacyNetwork(inlineBytes);
  assertValidSatelliteConfig(JSON.parse(inlineBytes), configPath);
  const parsed = await readSatelliteConfig(networkId);
  expect(parsed.network_id === networkId, 'readSatelliteConfig returns the inline config').toBe(true);
});

test('reading the legacy config leaves bytes, config hash, site seed and identity binding unchanged', async () => {
  seedLegacyNetwork(legacyBytes);
  const bytesBefore = createHash('sha256').update(legacyBytes).digest('hex');
  const configHashBefore = sha256(stableJsonForHash(legacyConfig as never));
  const site = legacyConfig.sites[0] as { entity_intake?: EntityIntake; target_city: string; region?: string };
  const geography: SiteGeography = {
    city: site.target_city,
    region: site.region as string,
    country: (legacyConfig.geography as { country: string }).country
  };
  const seedBefore = siteSeed(configHashBefore, 'site-1');
  const bindingBefore = identityBindingHash(site.entity_intake ?? null, 'fixture-persona', geography, seedBefore);

  const parsed = await readSatelliteConfig(networkId);

  expect(createHash('sha256').update(readFileSync(configPath, 'utf8')).digest('hex') === bytesBefore,
    'readSatelliteConfig must not rewrite the config bytes').toBe(true);
  const configHashAfter = sha256(stableJsonForHash(parsed as never));
  expect(configHashAfter === configHashBefore, 'canonical config hash must equal the pre-read hash').toBe(true);
  expect(siteSeed(configHashAfter, 'site-1') === seedBefore, 'site seed must be unchanged').toBe(true);
  expect(identityBindingHash(site.entity_intake ?? null, 'fixture-persona', geography, siteSeed(configHashAfter, 'site-1')) === bindingBefore,
    '_identity_binding_hash inputs must be unchanged').toBe(true);
});

test('a drip_cadence edit makes network-plan refuse the ledger bound hash', () => {
  writeFile(configPath, JSON.stringify(
    { ...legacyConfig, drip_cadence: { ...legacyConfig.drip_cadence, quarter_length_days: 91 } },
    null,
    2
  ) + '\n');
  writeFile(join(controlRoot, 'ledger.json'), JSON.stringify({
    _schema_version: '0.4.0',
    network_id: networkId,
    config_hash: sha256(stableJsonForHash(legacyConfig as never)),
    current_state: 'live',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites: [],
    phase_log: []
  }));
  const result = Bun.spawnSync(
    ['bun', planScript, '--config', configPath, '--control-root', controlRoot, '--artifact-root', join(project.root, 'seo', 'satellite-network', networkId)],
    {
      cwd: project.root,
      env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, [TEST_SPEC_ROOT_ENV]: specRoot },
      stdout: 'pipe',
      stderr: 'pipe'
    }
  );
  const output = `${result.stdout.toString()}\n${result.stderr.toString()}`;
  expect(result.exitCode !== 0, `edited config must fail the plan\n${output}`).toBe(true);
  expect(output.includes('CONFIG_HASH_MISMATCH'), `plan must refuse the bound hash\n${output}`).toBe(true);
});

test('both ban sources present refuse at the config boundary naming drip_cadence', () => {
  const dual = { ...legacyConfig, drip_cadence: { ...legacyConfig.drip_cadence, banned_outbound_domains: ['banned.example'] } };
  const message = captureError(() => assertValidSatelliteConfig(dual, configPath));
  expect(message.includes('SATELLITE_CONFIG_INVALID') && message.includes('/drip_cadence'),
    `dual ban sources must refuse naming drip_cadence, got: ${message}`).toBe(true);
});

test('neither ban source present refuses at the config boundary naming drip_cadence', () => {
  const cadence = { ...legacyConfig.drip_cadence };
  delete cadence.banned_outbound_domains_path;
  const bare = { ...legacyConfig, drip_cadence: cadence };
  const message = captureError(() => assertValidSatelliteConfig(bare, configPath));
  expect(message.includes('SATELLITE_CONFIG_INVALID') && message.includes('/drip_cadence'),
    `missing ban policy must refuse naming drip_cadence, got: ${message}`).toBe(true);
});

test('ban resolver reads the legacy path file, accepts empty policies and ignores retired keys', () => {
  seedLegacyNetwork(legacyBytes);
  writeFile(join(project.root, '.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/banned-outbound-domains.json'),
    JSON.stringify({ domains: ['Banned.Example', 'banned.example', 'second.example'] }));
  expect(bannedOutboundDomains(legacyConfig.drip_cadence as never)).toEqual(['banned.example', 'second.example']);

  const emptyFile = { ...legacyConfig.drip_cadence, banned_outbound_domains_path: 'empty-domains.json' };
  writeFile(join(project.root, 'empty-domains.json'), JSON.stringify({ domains: [] }));
  expect(bannedOutboundDomains(emptyFile as never)).toEqual([]);

  const inlineEmpty = { ...legacyConfig.drip_cadence, banned_outbound_domains: [] };
  delete inlineEmpty.banned_outbound_domains_path;
  expect(bannedOutboundDomains(inlineEmpty as never)).toEqual([]);
});

test('ban resolver resolves the frozen inline 0.6.0 config policy', () => {
  const drip = (inlineConfig as { drip_cadence: Record<string, unknown> }).drip_cadence;
  expect(bannedOutboundDomains(drip as never)).toEqual(['banned.example']);
});

test('ban resolver refuses a missing or malformed legacy file naming the path', () => {
  const missing = { ...legacyConfig.drip_cadence, banned_outbound_domains_path: 'no-such-domains.json' };
  const missingMessage = captureError(() => bannedOutboundDomains(missing as never));
  expect(missingMessage.includes('MISSING_INPUT') && missingMessage.includes('no-such-domains.json'),
    `missing file must refuse MISSING_INPUT naming the path, got: ${missingMessage}`).toBe(true);

  writeFile(join(project.root, 'malformed-domains.json'), JSON.stringify({ entries: ['banned.example'] }));
  const malformed = { ...legacyConfig.drip_cadence, banned_outbound_domains_path: 'malformed-domains.json' };
  const malformedMessage = captureError(() => bannedOutboundDomains(malformed as never));
  expect(malformedMessage.includes('malformed-domains.json'),
    `missing domains array must refuse naming the path, got: ${malformedMessage}`).toBe(true);
});

test('ban resolver refuses dual sources naming the cause', () => {
  const dual = { ...legacyConfig.drip_cadence, banned_outbound_domains: ['banned.example'] };
  const message = captureError(() => bannedOutboundDomains(dual as never));
  expect(message.includes('banned_outbound_domains'),
    `dual sources must refuse naming the ban keys, got: ${message}`).toBe(true);
});

afterAll(() => {
  resetRepoRootCache();
  rmSync(controlRoot, { recursive: true, force: true });
  project.cleanup();
});
