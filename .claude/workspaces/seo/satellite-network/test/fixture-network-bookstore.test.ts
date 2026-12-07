import { describe, expect, test } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stableJsonForHash, type JsonValue } from '../../../../hooks/infrastructure/hash-canonical';
import { buildProviders } from '../../../../skills/arch-discover-providers/scripts/build-providers';
import { main as poolsMain } from '../../../../skills/arch-discover-providers/scripts/build-pools';
import type { SiteGeography } from '../lib/pool-paths';
import type { SiteType } from '../lib/satellite-vocabulary';

const BOOKSTORE_ROOT = '.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore';

interface FixtureSite {
  site_id: string;
  site_type: SiteType;
  target_city: string;
  region?: string;
}

interface FixtureConfig {
  network_id: string;
  client: { industry: string; name: string };
  geography: SiteGeography;
  sites: FixtureSite[];
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function configAt(root: string): FixtureConfig {
  return readJson<FixtureConfig>(join(root, 'control/satellite-network-config.json'));
}

describe('fixture-network-bookstore', () => {
  test('seeds a valid research pass', async () => {
    expect(existsSync(BOOKSTORE_ROOT)).toBe(true);
    const configPath = join(BOOKSTORE_ROOT, 'control/satellite-network-config.json');
    const observationsDir = join(BOOKSTORE_ROOT, '00-network');
    const readme = readFileSync(join(BOOKSTORE_ROOT, 'README.md'), 'utf8');
    expect(readme.toLowerCase()).toContain('synthetic');
    const config = configAt(BOOKSTORE_ROOT);
    const providerObservations = readJson<Parameters<typeof buildProviders>[0]>(
      join(observationsDir, 'provider-observations.json')
    );
    const operatorRanking = readJson<Record<string, unknown>>(
      join(observationsDir, 'operator-ranking.json')
    );
    const providers = buildProviders(providerObservations, config, {
      minProviders: 8,
      operatorRanking: operatorRanking as never
    });
    expect(providers.geographies).toHaveLength(1);
    // --output-dir is the network's 00-network dir: expectedFiles resolves
    // required pools from dirname(outputDir)/00-network/pools, matching the
    // real consumer's <artifactRoot>/00-network call.
    // research-worker-commands cutover: the script refuses path arguments
    // outside the project and spec roots, so the consumed inputs stage
    // inside a temp project root the env binds for the in-process run.
    const { createTempProjectRoot } = await import('../../../../hooks/tests/harness/temp-project-root');
    const { resetRepoRootCache } = await import('../../../../skills/_shared/libraries/repo-paths');
    const project = createTempProjectRoot('bookstore-pools-');
    resetRepoRootCache();
    try {
      const stagedConfig = join(project.root, 'control', 'satellite-network-config.json');
      const stagedObs = join(project.root, '00-network', 'pool-observations.json');
      mkdirSync(join(project.root, 'control'), { recursive: true });
      mkdirSync(join(project.root, '00-network'), { recursive: true });
      copyFileSync(configPath, stagedConfig);
      copyFileSync(join(observationsDir, 'pool-observations.json'), stagedObs);
      const outputDir = join(project.root, '00-network');
      writeFileSync(join(outputDir, 'providers.json'), stableJsonForHash(providers as unknown as JsonValue));
      const code = await poolsMain(
        [
          '--network-config', stagedConfig,
          '--observations', stagedObs,
          '--output-dir', outputDir
        ],
        () => {},
        () => {}
      );
      expect(code).toBe(0);
    } finally {
      project.cleanup();
      resetRepoRootCache();
    }
  });
});
