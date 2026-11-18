import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import { stableJsonForHash } from '../infrastructure/hash-canonical';
import { networkArtifactRoot, networkConfigPath, networkControlRoot } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { rootSpecDir } from '../infrastructure/paths';
import { createTempProjectRoot } from './harness/temp-project-root';
import { satelliteConfigFixture } from './harness/satellite-config-fixture';
import { readSatelliteConfig, type SatelliteNetworkConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const project = createTempProjectRoot('satellite-config-gate-');
const networkId = 'config-gate-2026-q2';
const controlRoot = networkControlRoot(networkId);
const artifactRoot = networkArtifactRoot(networkId);

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

async function haltMessage(config: object): Promise<string> {
  writeJson(networkConfigPath(networkId), config);
  try {
    await readSatelliteConfig(networkId);
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

test('a schema-valid config loads and returns network_id and network_concurrency_cap', async () => {
  const config = satelliteConfigFixture({ network_id: networkId, network_concurrency_cap: 3 });
  writeJson(networkConfigPath(networkId), config);
  const loaded = await readSatelliteConfig(networkId);
  expect(loaded.network_id === networkId, 'loaded config should return the fixture network_id').toBe(true);
  expect(loaded.network_concurrency_cap === 3, 'loaded config should return the fixture concurrency cap').toBe(true);
});

test('a config with package.size outside the enum halts naming the stamped version and first failing path', async () => {
  const config = satelliteConfigFixture({ network_id: networkId });
  (config.package as { size: number }).size = 7;
  const message = await haltMessage(config);
  expect(message.includes('SATELLITE_CONFIG_SCHEMA_MISMATCH'), 'halt should name the schema-mismatch code').toBe(true);
  expect(message.includes('0.6.0'), 'halt should name the stamped schema version').toBe(true);
  expect(message.includes('/package/size'), 'halt should name the first failing path').toBe(true);
});

test('a config stamped with an older schema version halts naming that version and the version path', async () => {
  const config = satelliteConfigFixture({ network_id: networkId });
  config._schema_version = '0.4.0';
  const message = await haltMessage(config);
  expect(message.includes('SATELLITE_CONFIG_SCHEMA_MISMATCH'), 'halt should name the schema-mismatch code').toBe(true);
  expect(message.includes('0.4.0'), 'halt should name the stamped schema version').toBe(true);
  expect(message.includes('/_schema_version'), 'halt should name the first failing path').toBe(true);
});

test('a null config halts with the schema-mismatch error instead of a TypeError', async () => {
  mkdirSync(dirname(networkConfigPath(networkId)), { recursive: true });
  writeFileSync(networkConfigPath(networkId), 'null', 'utf8');
  let message = '';
  try {
    await readSatelliteConfig(networkId);
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('SATELLITE_CONFIG_SCHEMA_MISMATCH'), 'null config should halt with the schema-mismatch code').toBe(true);
  expect(message.includes('_schema_version=<missing>'), 'null config should report a missing stamped version').toBe(true);
});

test('the image-bootstrap-handoff-inputs command halts on a schema-invalid config', () => {
  const site: SatelliteNetworkConfig['sites'][number] = {
    site_id: 'site-1',
    site_type: 'info_or_blog',
    working_title: 'Gate Fixture Site',
    persona_angle: 'Fixture persona',
    target_city: 'Phoenix, AZ',
    target_keywords: ['fixture keyword'],
    domain: { mode: 'new', preferred_name: 'gatefixture.example' }
  };
  const config = satelliteConfigFixture({ network_id: networkId, sites: [site] });
  (config.package as { size: number }).size = 7;
  writeJson(networkConfigPath(networkId), config);
  const result = spawnSync(process.execPath, [
    '.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts',
    'image-bootstrap-handoff-inputs',
    networkId,
    'site-1',
    artifactRoot
  ], { encoding: 'utf8', env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: rootSpecDir() } });
  expect(result.status !== 0, 'the command should exit non-zero on a schema-invalid config').toBe(true);
  expect(result.stderr.includes('SATELLITE_CONFIG_SCHEMA_MISMATCH'), 'stderr should carry the halt text').toBe(true);
  expect(result.stderr.includes('0.6.0'), 'stderr should name the stamped schema version').toBe(true);
  expect(result.stderr.includes('/package/size'), 'stderr should name the first failing path').toBe(true);
});

test('the schema description no longer promises a migration step', () => {
  const schemaPath = join(
    resolve(import.meta.dir, '../../..'),
    '.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json'
  );
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8')) as {
    properties: { _schema_version: { description: string } };
  };
  expect(
    !schema.properties._schema_version.description.includes('migration'),
    'the _schema_version description should not mention migration'
  ).toBe(true);
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  project.cleanup();
});
