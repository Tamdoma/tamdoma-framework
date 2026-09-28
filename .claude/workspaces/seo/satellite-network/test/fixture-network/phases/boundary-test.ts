// Persona -> sitemap boundary tests (plan D4, D6).
// (a) A persona generated through generatePersona with the skill's skillPoolPaths
//     handoff feeds generateSitemap unmodified.
// (b) requiredPoolCounts(input, assignPersonaCell(inputs)) runs with no pool files
//     on disk and its needs match a real generated sitemap's per-kind page counts.
//
// Usage: bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/boundary-test.ts

import { join } from 'node:path';
import type { HandoffInputs } from '../../../../../../skills/arch-define-entity/scripts/generate-persona';
import type { GenerateInput } from '../../../../../../skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import type { PoolPaths } from '../../../lib/pool-paths';
import {
  configSites,
  fail,
  freshCtx,
  readJson,
  runSteps,
  siteRoot,
  stepsThrough,
  REPO,
  type Ctx,
  type FixtureSite
} from './phase-lib';

type PersonaModule = typeof import('../../../../../../skills/arch-define-entity/scripts/generate-persona');
type SitemapModule = typeof import('../../../../../../skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap');
type PoolsModule = typeof import('../../../lib/pool-paths');

const loadModules = async (): Promise<{ persona: PersonaModule; sitemap: SitemapModule; pools: PoolsModule }> => ({
  persona: (await import(join(REPO, '.claude', 'skills', 'arch-define-entity', 'scripts', 'generate-persona.ts'))) as PersonaModule,
  sitemap: (await import(join(REPO, '.claude', 'skills', 'arch-differentiate-satellite-anatomy', 'scripts', 'generate-sitemap.ts'))) as SitemapModule,
  pools: (await import(join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'lib', 'pool-paths.ts'))) as PoolsModule
});

const GEO = { city: 'Phoenix', region: 'AZ', country: 'US' };
const NICHE = 'plumbing';

// network-plan seeds each site with siteSeed(configHash, siteId): `${configHash}|${siteId}`.
const planSeed = (ctx: Ctx, siteId: string): string => {
  const ledger = readJson<{ config_hash: string }>(join(ctx.controlRoot, 'ledger.json'));
  return ledger.config_hash + '|' + siteId;
};

interface SitemapForCounts {
  pages: Array<{ page_kind: string }>;
}

const bogusPoolPaths: PoolPaths = {
  name_pool_dir: '/nonexistent/name-pools',
  slug_pool_dir: '/nonexistent/slug-pools',
  name_topics: { kind: 'network', name_topics_path: '/nonexistent/name-topics.json' },
  qa_questions_path: '/nonexistent/qa-questions.json',
  qa_topics_path: '/nonexistent/qa-topics.json',
  neighborhoods_path: '/nonexistent/neighborhoods.json',
  qa_geo_scopes_path: '/nonexistent/qa-geo-scopes.json',
  page_records_path: '/nonexistent/page-records.json'
};

const handoffInputs = (ctx: Ctx, site: FixtureSite, blacklist: HandoffInputs['archetype_blacklist'], identityBlacklist: string[]): HandoffInputs => ({
  niche: NICHE,
  // generatePersona receives city + ', ' + region from network-plan (geography
  // line in planSites); the sitemap side takes the structured {city,region,country}.
  geography: site.target_city + ', ' + site.region,
  site_type: site.site_type,
  seed: planSeed(ctx, site.site_id),
  archetype_blacklist: blacklist,
  identity_blacklist: identityBlacklist,
  pool_paths: bogusPoolPaths
});

const countsByKind = (sitemap: SitemapForCounts): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const page of sitemap.pages) counts.set(page.page_kind, (counts.get(page.page_kind) ?? 0) + 1);
  return counts;
};

// (b) Pool-free need computation must reproduce the real sitemap's per-kind counts.
// The runner blacklists earlier sites' cells and identity ids, so
// assignPersonaCell is replayed with the same accumulated blacklists to land on
// the generated persona's cell.
const assertNeedsMatchSitemap = (site: FixtureSite, ctx: Ctx, mods: { persona: PersonaModule; sitemap: SitemapModule }, blacklist: HandoffInputs['archetype_blacklist'], identityBlacklist: string[]): number => {
  const inputs = handoffInputs(ctx, site, blacklist, identityBlacklist);
  const cell = mods.persona.assignPersonaCell(inputs);
  const generated = readJson<{ persona_id: string; brand_archetype: string; temperament: string }>(join(siteRoot(ctx, site.site_id), '01-persona', 'persona.json'));
  if (cell.persona_id !== generated.persona_id) {
    fail('BOUNDARY_CELL', site.site_id + ': assignPersonaCell ' + cell.persona_id + ' != generated ' + generated.persona_id);
  }
  const sitemap = readJson<SitemapForCounts>(join(siteRoot(ctx, site.site_id), '03-ia', 'sitemap.json'));
  const input: GenerateInput = {
    site_type: site.site_type,
    niche: NICHE,
    geography: { city: site.target_city, region: site.region, country: 'US' },
    seed: planSeed(ctx, site.site_id),
    persona_path: join(siteRoot(ctx, site.site_id), '01-persona', 'persona.json'),
    providers_path: join(ctx.artifactRoot, '00-network', 'providers.json'),
    pool_paths: bogusPoolPaths
  };
  const needs = mods.sitemap.requiredPoolCounts(input, cell);
  const actual = countsByKind(sitemap);
  for (const need of needs) {
    if (need.pool === 'name_topics') {
      if (need.count !== 1) fail('BOUNDARY_NEEDS', site.site_id + ': name_topics count ' + need.count);
      continue;
    }
    if (need.page_kind === null) {
      fail('BOUNDARY_NEEDS', site.site_id + ': ' + need.pool + ' need without page_kind');
      continue;
    }
    const want = actual.get(need.page_kind) ?? 0;
    if (need.count !== want) {
      fail('BOUNDARY_NEEDS', site.site_id + ': ' + need.pool + '/' + need.page_kind + ' need ' + need.count + ' != sitemap count ' + want);
    }
  }
  return needs.length;
};

// (a) Real persona through the skill handoff path, fed unmodified to generateSitemap.
const skillBoundary = (ctx: Ctx, mods: { persona: PersonaModule; sitemap: SitemapModule; pools: PoolsModule }): void => {
  const outDir = join(ctx.runRoot, 'boundary');
  const personaPath = join(outDir, 'persona.json');
  mods.persona.generatePersona({
    $schema: 'handoff-v1',
    inputs: {
      niche: 'hvac',
      geography: 'Phoenix AZ',
      site_type: 'partner_business',
      seed: 'boundary:skill',
      archetype_blacklist: [],
      identity_blacklist: [],
      pool_paths: mods.pools.skillPoolPaths('hvac', GEO)
    },
    outputs: { persona_path: personaPath, log_path: join(outDir, 'persona-log.json') }
  });
  const sitemap = mods.sitemap.generateSitemap({
    site_type: 'partner_business',
    niche: 'hvac',
    geography: GEO,
    seed: 'boundary:skill',
    persona_path: personaPath,
    providers_path: join(ctx.artifactRoot, '00-network', 'providers.json'),
    pool_paths: mods.pools.skillPoolPaths('hvac', GEO)
  });
  if (sitemap.pages.length === 0) fail('BOUNDARY_SITEMAP', 'empty sitemap from real persona');
};

export async function runPhase(): Promise<void> {
  const ctx = freshCtx('boundary-test');
  const mods = await loadModules();
  await runSteps(ctx, stepsThrough('per-site-ia'));
  skillBoundary(ctx, mods);
  let needs = 0;
  const blacklist: HandoffInputs['archetype_blacklist'] = [];
  const identityBlacklist: string[] = [];
  for (const site of configSites()) {
    needs += assertNeedsMatchSitemap(site, ctx, mods, blacklist, identityBlacklist);
    const generated = readJson<{ brand_archetype: string; temperament: string; editorial_identity: { identity_id: string } }>(join(siteRoot(ctx, site.site_id), '01-persona', 'persona.json'));
    blacklist.push({ brand_archetype: generated.brand_archetype as never, temperament: generated.temperament as never });
    identityBlacklist.push(generated.editorial_identity.identity_id);
  }
  console.log('BOUNDARY_TEST PASS skill_boundary=green needs_checked=' + needs);
}

if (import.meta.main) {
  try {
    await runPhase();
  } catch (error) {
    console.error('BOUNDARY_TEST FAIL ' + (error as Error).message);
    process.exit(1);
  }
}
