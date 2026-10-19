// site-client-target leaf: sites[].client_target_url routes each site's client
// links to a same-origin location page. The shared readers accept a same-origin
// absolute URI, refuse anything else naming the site, and never materialize the
// field (so field-free configs keep identical bytes, hash and plans).

import { rmSync } from 'node:fs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import { sha256, stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';
import { networkConfigPath } from '../lib/network-paths';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { satelliteConfigFixture } from '../../../../hooks/tests/harness/satellite-config-fixture';
import {
  assertValidSatelliteConfig,
  readSatelliteConfig,
  type SatelliteNetworkConfig
} from '../scripts/satellite-ledger';

const project = createTempProjectRoot('client-target-');
const networkId = 'client-target-2026-q2';
const PRIMARY = 'https://www.lakefrontcomfort.example';
const LOCATION_URLS = [
  PRIMARY + '/locations/des-plaines-il/',
  PRIMARY + '/locations/milford-oh/',
  PRIMARY + '/locations/new-baltimore-mi/',
  PRIMARY + '/locations/oak-lawn-il/',
  PRIMARY + '/locations/columbus-westerville-oh/'
];

type SiteWithTarget = SatelliteNetworkConfig['sites'][number] & { client_target_url?: string };

function tenSiteConfig(): SatelliteNetworkConfig {
  const config = satelliteConfigFixture({ network_id: networkId });
  const sites = config.sites as SiteWithTarget[];
  const template = sites[0];
  for (let i = 6; i <= 10; i += 1) {
    sites.push({ ...JSON.parse(JSON.stringify(template)), site_id: 'site-' + String(i) } as SiteWithTarget);
  }
  sites.forEach((site, index) => {
    site.client_target_url = LOCATION_URLS[Math.floor(index / 2)];
  });
  return config;
}

async function captureError(action: () => Promise<unknown> | unknown): Promise<string> {
  try {
    await action();
    return '';
  } catch (error) {
    return (error as Error).message;
  }
}

test('a ten-site config with five client_target_url values passes both shared readers', async () => {
  const config = tenSiteConfig();
  assertValidSatelliteConfig(config, '/tmp/config.json');
  rmSync(networkConfigPath(networkId), { force: true });
  mkdirSync(dirname(networkConfigPath(networkId)), { recursive: true });
  writeFileSync(networkConfigPath(networkId), stableJsonForHash(config as never), 'utf8');
  const loaded = await readSatelliteConfig(networkId);
  const loadedSites = loaded.sites as SiteWithTarget[];
  expect(loadedSites.length).toBe(10);
  for (const site of loadedSites) {
    expect(LOCATION_URLS).toContain(site.client_target_url);
  }
});

test.each([
  ['different host', 'https://www.other-client.example/locations/x/'],
  ['different scheme', 'http://www.lakefrontcomfort.example/locations/x/'],
  ['explicit different port', 'https://www.lakefrontcomfort.example:8443/locations/x/'],
  ['empty string', ''],
  ['non-absolute value', '/locations/des-plaines-il/']
])('client_target_url %s refuses at the shared readers naming the site', async (_label, bad) => {
  const config = tenSiteConfig();
  const badSiteId = 'site-4';
  (config.sites.find((site) => site.site_id === badSiteId) as SiteWithTarget).client_target_url = bad;
  const assertMessage = await captureError(() => assertValidSatelliteConfig(config, '/tmp/config.json'));
  expect(assertMessage.startsWith('HALT: SATELLITE_CONFIG_'), 'assertValidSatelliteConfig must halt typed, got: ' + assertMessage).toBe(true);
  expect(
    assertMessage.includes(badSiteId) || assertMessage.includes('/sites/3/client_target_url'),
    'the refusal must identify the site, got: ' + assertMessage
  ).toBe(true);
  const readMessage = await captureError(async () => {
    writeFileSync(networkConfigPath(networkId), stableJsonForHash(config as never), 'utf8');
    await readSatelliteConfig(networkId);
  });
  expect(readMessage.startsWith('HALT: SATELLITE_CONFIG_'), 'readSatelliteConfig must halt typed, got: ' + readMessage).toBe(true);
  expect(
    readMessage.includes(badSiteId) || readMessage.includes('/sites/3/client_target_url'),
    'the refusal must identify the site, got: ' + readMessage
  ).toBe(true);
});

test('a config without client_target_url validates, keeps identical hash bytes, and materializes no field', async () => {
  const config = satelliteConfigFixture({ network_id: networkId });
  const hashBefore = sha256(stableJsonForHash(config as never));
  assertValidSatelliteConfig(config, '/tmp/config.json');
  const hashAfter = sha256(stableJsonForHash(config as never));
  expect(hashAfter).toBe(hashBefore);
  mkdirSync(dirname(networkConfigPath(networkId)), { recursive: true });
  writeFileSync(networkConfigPath(networkId), stableJsonForHash(config as never), 'utf8');
  const loaded = await readSatelliteConfig(networkId);
  for (const site of loaded.sites as SiteWithTarget[]) {
    expect('client_target_url' in site).toBe(false);
  }
});

afterAll(() => {
  rmSync(dirname(networkConfigPath(networkId)), { recursive: true, force: true });
  project.cleanup();
});
