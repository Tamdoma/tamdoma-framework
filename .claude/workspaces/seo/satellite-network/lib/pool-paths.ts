import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PageKind } from './satellite-vocabulary';

export interface SiteGeography {
  city: string;
  region: string;
  country: string;
}

export type NameTopicSource =
  | { kind: 'archetype_pool' }
  | { kind: 'network'; name_topics_path: string };

export interface PoolPaths {
  name_pool_dir: string;
  slug_pool_dir: string;
  name_topics: NameTopicSource;
  qa_questions_path: string;
  qa_topics_path: string;
  neighborhoods_path: string;
  qa_geo_scopes_path: string;
  page_records_path: string;
}

export interface NameTopics {
  _schema_version: '1.0.0';
  topics: string[];
}

export interface QuestionRecord {
  question: string;
  slug: string;
  group: string;
}

export interface QuestionPool {
  _schema_version: '2.0.0';
  questions: QuestionRecord[];
}

export type PoolKind =
  | 'name_topics'
  | 'slug'
  | 'qa_questions'
  | 'qa_topics'
  | 'neighborhoods'
  | 'qa_geo_scopes'
  | 'page_records';

export interface PoolNeed {
  pool: PoolKind;
  page_kind: PageKind | null;
  route_key: string | null;
  count: number;
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..');
const sitemapSkillData = path.join(
  repoRoot,
  '.claude',
  'skills',
  'arch-differentiate-satellite-anatomy',
  'data'
);
const personaNamePoolDir = path.join(
  repoRoot,
  '.claude',
  'skills',
  'arch-define-entity',
  'data',
  'name-pools'
);

export function slugify(value: string): string {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}

export function geoKey(geography: SiteGeography): string {
  return `${slugify(geography.city)}-${geography.region.toLowerCase()}`;
}

export function siteRegion(site: { region?: string }, networkRegion: string): string {
  return site.region ?? networkRegion;
}

export function siteGeography(
  network: { geography: SiteGeography },
  site: { target_city: string; region?: string }
): SiteGeography {
  return {
    city: site.target_city,
    region: siteRegion(site, network.geography.region),
    country: network.geography.country
  };
}

export interface EffectiveSiteConfigShape {
  geography: { region: string; country: string; service_area?: string[] };
  sites: Array<{ site_id: string; target_city: string; region?: string }>;
  per_site_overrides?: Array<{ site_id: string; overrides?: { target_city?: string } }>;
}

export function siteOverrideFor(config: EffectiveSiteConfigShape, siteId: string): { target_city?: string } | undefined {
  return (config.per_site_overrides ?? []).find((entry) => entry.site_id === siteId)?.overrides;
}

// The region names a page may print: the site's effective region plus the
// network's recorded service_area entries. An absent site entry contributes
// nothing, so the result is only the service-area names.
export function siteRegionNames(config: EffectiveSiteConfigShape, siteId: string): string[] {
  const site = config.sites.find((entry) => entry.site_id === siteId);
  const names = site === undefined ? [] : [siteRegion(site, config.geography.region)];
  return [...names, ...(config.geography.service_area ?? [])];
}

// The one effective-site geography rule (network-build-audit-repairs D5):
// per_site_overrides target_city wins, region inherits from the network when
// the site omits it. Planner (network-plan effectiveSite), shared draws
// (site-draws effectivePreviewSite) and the audit's identityBindingFor all
// consume this.
export function effectiveSiteGeography(config: EffectiveSiteConfigShape, siteId: string): SiteGeography {
  const site = config.sites.find((entry) => entry.site_id === siteId);
  if (site === undefined) throw new Error('PLAN_SITE_NOT_IN_CONFIG: ' + siteId);
  const override = siteOverrideFor(config, siteId);
  return {
    city: override?.target_city ?? site.target_city,
    region: siteRegion(site, config.geography.region),
    country: config.geography.country
  };
}

export function skillPoolPaths(niche: string, geography: SiteGeography): PoolPaths {
  const key = geoKey(geography);
  return {
    name_pool_dir: personaNamePoolDir,
    slug_pool_dir: path.join(sitemapSkillData, 'slug-pools', niche),
    name_topics: { kind: 'archetype_pool' },
    qa_questions_path: path.join(sitemapSkillData, 'qa-questions', niche, 'default.json'),
    qa_topics_path: path.join(sitemapSkillData, 'qa-topics', niche, 'default.json'),
    neighborhoods_path: path.join(sitemapSkillData, 'neighborhoods', `${key}.json`),
    qa_geo_scopes_path: path.join(sitemapSkillData, 'qa-geo-scopes', `${key}.json`),
    page_records_path: path.join(sitemapSkillData, 'page-records', `${niche}.json`)
  };
}

export function networkPoolPaths(networkRoot: string, geography: SiteGeography): PoolPaths {
  const key = geoKey(geography);
  const poolsDir = path.join(networkRoot, '00-network', 'pools');
  return {
    name_pool_dir: personaNamePoolDir,
    slug_pool_dir: path.join(poolsDir, 'slug-pools'),
    name_topics: { kind: 'network', name_topics_path: path.join(poolsDir, 'name-topics.json') },
    qa_questions_path: path.join(poolsDir, 'qa-questions.json'),
    qa_topics_path: path.join(poolsDir, 'qa-topics.json'),
    neighborhoods_path: path.join(poolsDir, 'neighborhoods', `${key}.json`),
    qa_geo_scopes_path: path.join(poolsDir, 'qa-geo-scopes', `${key}.json`),
    page_records_path: path.join(poolsDir, 'page-records.json')
  };
}
