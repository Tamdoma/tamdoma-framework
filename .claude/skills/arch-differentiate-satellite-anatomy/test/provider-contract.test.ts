// provider-ranking-contract: the sitemap's copy of the ranking-evidence rule
// must agree with the producer's rule on every dossier. Cases are built on
// real producer output (buildProviders over the shipped two-city fixtures) so
// the suite also proves a producer-written dossier with an unrated competitor
// loads here — the dossier loader previously refused it.
//
// The mock tests additionally prove all three scripts evaluate dossiers
// through one definition: stubbing the shared check flips every script's
// verdict on the same input.

import { describe, expect, test, spyOn } from 'bun:test';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSitemap, SitemapGenerationError } from '../scripts/generate-sitemap';
import { skillPoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { buildProviders, validateProviders, type NetworkConfig, type ObservationsFile, type ProvidersFile } from '../../arch-discover-providers/scripts/build-providers';
import { loadProvidersDossier } from '../../write-satellite-content/scripts/content-weaver-contract';

const skillRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const fixtureDir = path.join(skillRoot, 'test', 'fixtures');
const producerFixtures = path.join(skillRoot, '..', 'arch-discover-providers', 'test', 'fixtures');
const sharedRankingPath = path.join(skillRoot, '..', '_shared', 'libraries', 'provider-ranking.ts');

function readJson<T>(rel: string): T {
  return JSON.parse(readFileSync(rel, 'utf8')) as T;
}

function builtDossier(): ProvidersFile {
  return buildProviders(
    readJson<ObservationsFile>(path.join(producerFixtures, 'observations-two-cities.json')),
    readJson<NetworkConfig>(path.join(producerFixtures, 'config-two-review-cities.json')),
    { minProviders: 12 }
  );
}

function denver(doc: ProvidersFile) {
  return doc.geographies.find((g) => g.target_city === 'Denver')!;
}

function writeDossier(doc: unknown): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'provider-contract-'));
  const file = path.join(dir, 'providers.json');
  writeFileSync(file, JSON.stringify(doc));
  return file;
}

function denverInput(providersPath: string) {
  // The rule being tested is dossier-side; geo-scoped pool content is not.
  // denver-co files do not ship in the skill data dir, so those two paths
  // point at the existing phoenix-az pools while every other path resolves
  // for the Denver geography.
  const pools = skillPoolPaths('hvac', { city: 'Denver', region: 'CO', country: 'US' });
  const phoenixPools = skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' });
  pools.neighborhoods_path = phoenixPools.neighborhoods_path;
  pools.qa_geo_scopes_path = phoenixPools.qa_geo_scopes_path;
  return {
    site_type: 'review_or_comparison' as const,
    niche: 'hvac',
    geography: { city: 'Denver', region: 'CO', country: 'US' },
    seed: '0x01',
    persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
    providers_path: providersPath,
    pool_paths: pools
  };
}

describe('one rule in all three scripts', () => {
  const dossier = builtDossier();
  const unrated = 'Aurora Budget Plumbing';

  test('a producer dossier with an unrated competitor loads through the sitemap generator', () => {
    const providersPath = writeDossier(dossier);
    try {
      const sitemap = generateSitemap(denverInput(providersPath));
      const order = denver(dossier).ranking.order;
      const drawable = order.filter((name) => name !== unrated);
      // The unrated provider stays listed in the dossier order but keeps its
      // no_listing draw behavior: never a review page, never a top-N name.
      expect(sitemap.pages.filter((p) => p.page_kind === 'provider_review').map((p) => p.provider_name)).not.toContain(unrated);
      const topns = sitemap.pages.filter((p) => p.page_kind === 'topn_list');
      expect(topns.length).toBeGreaterThan(0);
      for (const page of topns) expect(page.providers).toEqual(drawable);
      expect(order.at(-1)).toBe(unrated);
    } finally {
      rmSync(path.dirname(providersPath), { recursive: true, force: true });
    }
  });

  test('the same dossier loads through the weaver dossier loader', () => {
    const providersPath = writeDossier(dossier);
    try {
      const loaded = loadProvidersDossier(providersPath);
      expect(loaded.geographies.find((g) => g.target_city === 'Denver')!.ranking.order.at(-1)).toBe(unrated);
    } finally {
      rmSync(path.dirname(providersPath), { recursive: true, force: true });
    }
  });

  const violations: Array<[string, (doc: ProvidersFile) => void]> = [
    ['a listed order that differs from the evidence ranking', (doc) => {
      const geo = denver(doc);
      geo.ranking.order = [geo.ranking.order[1], geo.ranking.order[0], ...geo.ranking.order.slice(2)];
    }],
    // The value sits below every rated entry so the strict all-names rule the
    // loader currently enforces still passes its order check; the membership
    // violation is the only thing under test.
    ['an evidence entry for a provider with no criterion value', (doc) => {
      denver(doc).ranking.evidence.push({ provider: unrated, value: 3.8, source_url: 'https://maps.example/aurora', observed_at: '2026-08-05' });
    }],
    ['a missing evidence entry for a rated provider', (doc) => {
      const geo = denver(doc);
      geo.ranking.evidence = geo.ranking.evidence.filter((e) => e.provider !== geo.ranking.order[0]);
    }],
    ['a non-finite evidence value', (doc) => {
      denver(doc).ranking.evidence[0].value = Number.POSITIVE_INFINITY;
    }],
  ];

  test.each(violations.map(([name]) => name))('all three scripts refuse %s', (name) => {
    const doc = structuredClone(dossier);
    violations.find(([n]) => n === name)![1](doc);
    const providersPath = writeDossier(doc);
    try {
      expect(() => validateProviders(doc)).toThrow(/PROVIDERS_SCHEMA_INVALID|providers schema/);
      expect(() => generateSitemap(denverInput(providersPath))).toThrow(SitemapGenerationError);
      try {
        generateSitemap(denverInput(providersPath));
      } catch (error) {
        expect((error as SitemapGenerationError).code).toBe('PROVIDERS_SCHEMA_INVALID');
      }
      expect(() => loadProvidersDossier(providersPath)).toThrow(/PROVIDERS_SCHEMA_INVALID/);
    } finally {
      rmSync(path.dirname(providersPath), { recursive: true, force: true });
    }
  });

  test('all three scripts accept evidence stored in any order', () => {
    const doc = structuredClone(dossier);
    denver(doc).ranking.evidence = [...denver(doc).ranking.evidence].reverse();
    const providersPath = writeDossier(doc);
    try {
      expect(() => validateProviders(doc)).not.toThrow();
      expect(() => generateSitemap(denverInput(providersPath))).not.toThrow();
      expect(() => loadProvidersDossier(providersPath)).not.toThrow();
    } finally {
      rmSync(path.dirname(providersPath), { recursive: true, force: true });
    }
  });

  // The single-definition guarantee: stub the shared check and every script's
  // verdict flips on the same dossier. The module import is lazy so the
  // file's rule cases still run while the module is absent. spyOn is the
  // planned fallback mechanism: bun's mock.module stub survives restore and
  // re-registration, leaking into the next test; a spy on the namespace
  // restores cleanly.
  test('all three scripts evaluate dossiers through the shared check', async () => {
    const providerRanking = await import(sharedRankingPath);
    const spy = spyOn(providerRanking, 'checkProviderRanking');
    const doc = structuredClone(dossier);
    const geo = denver(doc);
    geo.ranking.order = [geo.ranking.order[1], geo.ranking.order[0], ...geo.ranking.order.slice(2)];
    const badPath = writeDossier(doc);
    const goodPath = writeDossier(dossier);
    try {
      spy.mockReturnValue(null);
      expect(() => validateProviders(doc)).not.toThrow();
      expect(() => generateSitemap(denverInput(badPath))).not.toThrow();
      expect(() => loadProvidersDossier(badPath)).not.toThrow();
      spy.mockReturnValue('forced violation');
      expect(() => validateProviders(dossier)).toThrow(/forced violation/);
      try {
        generateSitemap(denverInput(goodPath));
        expect.unreachable('generateSitemap must refuse');
      } catch (error) {
        expect((error as SitemapGenerationError).details.reason).toBe('forced violation');
      }
      expect(() => loadProvidersDossier(goodPath)).toThrow(/forced violation/);
    } finally {
      spy.mockRestore();
      rmSync(path.dirname(badPath), { recursive: true, force: true });
      rmSync(path.dirname(goodPath), { recursive: true, force: true });
    }
  });

  test('a dossier without read records keeps refusing a null criterion value', () => {
    const doc = structuredClone(dossier);
    const geo = denver(doc);
    const target = geo.providers.find((p) => p.name === geo.ranking.order[0])!;
    delete (target as { maps_read?: unknown }).maps_read;
    target.google_rating = null;
    geo.ranking.evidence = geo.ranking.evidence.filter((e) => e.provider !== target.name);
    geo.ranking.order = [...geo.ranking.order.filter((n) => n !== target.name), target.name];
    const providersPath = writeDossier(doc);
    try {
      expect(() => generateSitemap(denverInput(providersPath))).toThrow(SitemapGenerationError);
      try {
        generateSitemap(denverInput(providersPath));
      } catch (error) {
        expect((error as SitemapGenerationError).code).toBe('PROVIDERS_SCHEMA_INVALID');
        expect((error as SitemapGenerationError).details.reason).toBe('null google_rating under google_rating criterion');
      }
    } finally {
      rmSync(path.dirname(providersPath), { recursive: true, force: true });
    }
  });
});
