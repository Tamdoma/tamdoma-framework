import { describe, expect, test } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  sha256,
  stableJsonForHash,
  type JsonValue
} from '../../../../hooks/infrastructure/hash-canonical';
import {
  assignPersonaCell,
  selectEditorialIdentity,
  type BlacklistCell,
  type EditorialIdentity,
  type HandoffInputs
} from '../../../../skills/arch-define-entity/scripts/generate-persona';
import { buildProviders } from '../../../../skills/arch-discover-providers/scripts/build-providers';
import { main as poolsMain } from '../../../../skills/arch-discover-providers/scripts/build-pools';
import { siteRegion, type SiteGeography } from '../lib/pool-paths';
import type { SiteType } from '../lib/satellite-vocabulary';

const BOOKSTORE_ROOT = '.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore';
const IDENTITIES_PATH = '.claude/skills/arch-define-entity/data/editorial-identities.json';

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

interface SiteDraw {
  site_id: string;
  site_type: SiteType;
  brand_archetype: string;
  temperament: string;
  persona_id: string;
  identity_id: string;
}

// Mirrors the production draw order in network-plan.ts planSites: config-hash
// seed per site, cell blacklist accumulates drawn cells, identity blacklist
// accumulates drawn identity ids (canonicalized by sorted join inside
// generatePersona, so array order is irrelevant).
function drawSites(config: FixtureConfig): SiteDraw[] {
  const configHash = sha256(stableJsonForHash(config as unknown as JsonValue));
  const records = readJson<{ records: EditorialIdentity[] }>(IDENTITIES_PATH).records;
  const cellBlacklist: BlacklistCell[] = [];
  const identityBlacklist: string[] = [];
  return config.sites.map((site) => {
    const seed = `${configHash}|${site.site_id}`;
    const geography = `${site.target_city}, ${siteRegion(site, config.geography.region)}`;
    const inputs: HandoffInputs = {
      niche: config.client.industry,
      geography,
      site_type: site.site_type,
      seed,
      archetype_blacklist: cellBlacklist,
      identity_blacklist: identityBlacklist,
      pool_paths: {
        name_pool_dir: '',
        slug_pool_dir: '',
        name_topics: { kind: 'archetype_pool' },
        qa_questions_path: '',
        qa_topics_path: '',
        neighborhoods_path: '',
        qa_geo_scopes_path: '',
        page_records_path: ''
      }
    };
    const cell = assignPersonaCell(inputs);
    const identitySeed = sha256([
      config.client.industry,
      geography,
      site.site_type,
      seed,
      [...identityBlacklist].sort((left, right) => left.localeCompare(right)).join(',')
    ].join('|'));
    const identity = selectEditorialIdentity(records, identityBlacklist, identitySeed);
    const draw: SiteDraw = {
      site_id: site.site_id,
      site_type: site.site_type,
      brand_archetype: cell.brand_archetype,
      temperament: cell.temperament,
      persona_id: cell.persona_id,
      identity_id: identity.identity_id
    };
    cellBlacklist.push({ brand_archetype: cell.brand_archetype, temperament: cell.temperament });
    identityBlacklist.push(identity.identity_id);
    return draw;
  });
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

  // The draws pin against this leaf's committed bookstore config, not the
  // plumbing fixture: that file tracks main (cf_hosting_pool landed there and
  // changed its hash), so a fixed reference is required for a meaningful
  // selection invariant.
  test('same seed and config select identical cells and identities', () => {
    const draws = drawSites(configAt(BOOKSTORE_ROOT));
    expect(draws).toEqual([
      {
        site_id: 'site-1',
        site_type: 'partner_business',
        brand_archetype: 'family_owned',
        temperament: 'sharp',
        persona_id: '2e9b2d7dda056520',
        identity_id: 'ed-03'
      },
      {
        site_id: 'site-2',
        site_type: 'review_or_comparison',
        brand_archetype: 'pragmatic',
        temperament: 'warm',
        persona_id: '5ec50c9ae87816e8',
        identity_id: 'ed-04'
      },
      {
        site_id: 'site-3',
        site_type: 'info_or_blog',
        brand_archetype: 'eco',
        temperament: 'neutral',
        persona_id: '1c74c62124bc332a',
        identity_id: 'ed-17'
      },
      {
        site_id: 'site-4',
        site_type: 'local_qa',
        brand_archetype: 'master_practitioner',
        temperament: 'sharp',
        persona_id: '849435d0f98fd2b5',
        identity_id: 'ed-12'
      }
    ]);
  });
});
