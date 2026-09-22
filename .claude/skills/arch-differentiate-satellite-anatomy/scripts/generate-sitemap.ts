import { createHash } from 'node:crypto';
import Ajv2020 from 'ajv/dist/2020';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { fileURLToPath } from 'node:url';

type SiteType = 'partner_business' | 'review_or_comparison' | 'info_or_blog' | 'local_qa';
type PageKind =
  | 'home'
  | 'service'
  | 'service_city'
  | 'about'
  | 'contact'
  | 'blog_post'
  | 'topn_list'
  | 'provider_review'
  | 'comparison'
  | 'article'
  | 'topic_hub'
  | 'question_detail'
  | 'topic_cluster'
  | 'geo_cluster';
type Route = 'default' | 'by_archetype';

interface SiteGeography {
  city: string;
  region: string;
  country: string;
}

interface Persona {
  id: string;
  brand_archetype: string;
}

interface GenerateInput {
  site_type: SiteType;
  niche: string;
  geography: SiteGeography;
  seed: string;
  persona_path: string;
  providers_path: string;
}

interface Handoff {
  $schema: 'handoff-v1';
  inputs: GenerateInput;
  outputs: {
    sitemap_path: string;
  };
}

interface PageMixEntry {
  page_kind: PageKind;
  min: number;
  max: number;
  route: Route;
}

interface PageMixForType {
  min_total_pages: number;
  filler_kind: PageKind;
  page_kinds: PageMixEntry[];
}

interface PageMixTables {
  site_types: Record<SiteType, PageMixForType>;
}

interface ParentChildRules {
  site_types: Record<SiteType, { parents: Partial<Record<PageKind, string>> }>;
}

interface SlugPool {
  slugs: string[];
}

interface NeighborhoodPool {
  neighborhoods: string[];
}

interface Sourced<T> {
  value: T;
  source_url: string;
  observed_at: string;
}

interface Fact {
  claim: string;
  source_url: string;
  observed_at: string;
}

interface Provider {
  name: string;
  website: Sourced<string>;
  city: Sourced<string>;
  google_rating: Sourced<number> | null;
  google_review_count: Sourced<number> | null;
  facts: Fact[];
}

interface Evidence {
  provider: string;
  value: number;
  source_url: string;
  observed_at: string;
}

interface Ranking {
  criterion: string;
  direction: 'desc' | 'asc';
  evidence: Evidence[];
  order: string[];
}

interface Geography {
  target_city: string;
  providers: Provider[];
  ranking: Ranking;
}

interface ProvidersFile {
  _schema_version: '1.0.0';
  network_id: string;
  active: boolean;
  client: { name: string; website: string };
  geographies: Geography[];
}

interface QuestionPool {
  questions: string[];
}

interface TopicClusterPool {
  topics: string[];
}

interface GeoScopePool {
  scopes: string[];
}

interface SitemapPage {
  url_path: string;
  slug: string;
  page_kind: PageKind;
  parent_url_path: string | null;
  display_title: string;
  depth: number;
  provider_name?: string;
  providers?: string[];
  city?: string;
  question_text?: string;
  topic_slug?: string;
  geo_scope?: string;
}

interface Sitemap {
  _schema_version: '0.1.0';
  site_id: string;
  site_type: SiteType;
  niche: string;
  geography: SiteGeography;
  seed: string;
  pages: SitemapPage[];
}

export class SitemapGenerationError extends Error {
  readonly code: string;
  readonly details: Record<string, string | number>;

  constructor(code: string, details: Record<string, string | number>) {
    super(code);
    this.code = code;
    this.details = details;
  }
}

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reservedSlugs = new Set(['home', 'index', 'admin', 'wp-admin', 'api', 'sitemap', 'robots', 'feed', 'rss']);
const ajv = new Ajv2020({ allErrors: true, strict: false });
const sitemapSchema = readJson<Record<string, unknown>>(path.join(skillRoot, 'data', 'sitemap.schema.json'));
const validateSitemapSchema = ajv.compile(sitemapSchema);
const providersSchema = readJson<Record<string, unknown>>(path.join(skillRoot, 'data', 'providers.schema.json'));
const validateProvidersSchema = ajv.compile(providersSchema);
const siteTypePageKinds: Record<SiteType, Set<PageKind>> = {
  partner_business: new Set(['home', 'service', 'service_city', 'about', 'contact', 'blog_post']),
  review_or_comparison: new Set(['home', 'topn_list', 'provider_review', 'comparison', 'about']),
  info_or_blog: new Set(['home', 'article', 'topic_hub', 'about']),
  local_qa: new Set(['home', 'question_detail', 'topic_cluster', 'geo_cluster', 'about'])
};

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}

function titleize(slug: string): string {
  return slug.split('-').map((part) => `${part[0].toUpperCase()}${part.slice(1)}`).join(' ');
}

function geoKey(geography: SiteGeography): string {
  return `${slugify(geography.city)}-${geography.region.toLowerCase()}`;
}

function seedDigest(persona: Persona, input: GenerateInput): string {
  const seedString = `${persona.id}|${input.niche}|${input.geography.city}|${input.geography.region}|${input.seed}`;
  return createHash('sha256').update(seedString).digest('hex');
}

function makePrng(hexSeed: string): () => number {
  let state = Number.parseInt(hexSeed.slice(0, 8), 16);
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 1_000_000) / 1_000_000;
  };
}

function drawInt(random: () => number, min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}

function drawWithoutReplacement<T>(random: () => number, pool: T[], count: number): T[] {
  const remaining = [...pool];
  return Array.from({ length: count }, () => {
    const index = Math.floor(random() * remaining.length);
    const [value] = remaining.splice(index, 1);
    return value;
  });
}

function poolPath(input: GenerateInput, pageKind: PageKind, route: Route, persona: Persona): string {
  const routeKey = route === 'default' ? 'default' : persona.brand_archetype;
  return path.join(skillRoot, 'data', 'slug-pools', input.niche, pageKind, `${routeKey}.json`);
}

function validateInput(input: GenerateInput): void {
  if (!siteTypePageKinds[input.site_type]) {
    throw new SitemapGenerationError('INVALID_SITE_TYPE', { site_type: input.site_type });
  }
  if (input.niche.length === 0 || input.seed.length === 0 || input.persona_path.length === 0 || input.providers_path.length === 0) {
    throw new SitemapGenerationError('INVALID_INPUT', { reason: 'empty required string' });
  }
  if (input.geography.city.length === 0 || input.geography.region.length === 0 || input.geography.country.length === 0) {
    throw new SitemapGenerationError('INVALID_GEOGRAPHY', { reason: 'empty geography field' });
  }
}

function loadPersona(personaPath: string): Persona {
  const persona = readJson<Persona>(personaPath);
  if (persona.id.length === 0 || persona.brand_archetype.length === 0) {
    throw new SitemapGenerationError('INVALID_PERSONA', { persona_path: personaPath });
  }
  return persona;
}

function resolveCounts(random: () => number, mix: PageMixForType): Map<PageKind, number> {
  const counts = new Map<PageKind, number>();
  for (const entry of mix.page_kinds) counts.set(entry.page_kind, drawInt(random, entry.min, entry.max));
  while ([...counts.values()].reduce((sum, count) => sum + count, 0) < mix.min_total_pages) {
    counts.set(mix.filler_kind, (counts.get(mix.filler_kind) ?? 0) + 1);
  }
  return counts;
}

function assertPoolSize(poolSize: number, required: number, code: string, details: Record<string, string | number>): void {
  if (poolSize < required) throw new SitemapGenerationError(code, { ...details, pool_size: poolSize, required });
}

function resolveParentUrl(pageKind: PageKind, pages: SitemapPage[], rules: ParentChildRules, siteType: SiteType, index: number): string | null {
  if (pageKind === 'home') return null;
  const parentRule = rules.site_types[siteType].parents[pageKind];
  if (parentRule === '/') return '/';
  const candidates = pages.filter((page) => page.page_kind === parentRule);
  return candidates[index % candidates.length].url_path;
}

function makeUrlPath(parentUrlPath: string | null, slug: string): string {
  if (parentUrlPath === null) return '/';
  return parentUrlPath === '/' ? `/${slug}` : `${parentUrlPath}/${slug}`;
}

function loadProviderOrder(input: GenerateInput, requiredCount: number): string[] {
  const file = readJson<ProvidersFile>(resolveRepoPathField(input.providers_path));
  if (!validateProvidersSchema(file)) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: JSON.stringify(validateProvidersSchema.errors ?? []) });
  }
  const city = input.geography.city;
  if (!file.active) throw new SitemapGenerationError('PROVIDER_GEOGRAPHY_MISSING', { city });
  const geography = file.geographies.find((entry) => entry.target_city === city);
  if (geography === undefined) throw new SitemapGenerationError('PROVIDER_GEOGRAPHY_MISSING', { city });

  const clientName = file.client.name;
  const names = geography.providers.map((provider) => provider.name);
  const lowerNames = names.map((name) => name.toLowerCase());
  if (new Set(lowerNames).size !== lowerNames.length) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'provider names not unique case-insensitively' });
  }
  const order = geography.ranking.order;
  const sortedNames = [...names].sort();
  if (new Set(order).size !== order.length || order.length !== names.length || ![...order].sort().every((name, index) => name === sortedNames[index])) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'order is not a duplicate-free permutation of provider names' });
  }
  if (order[0] !== clientName) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'order[0] is not client.name' });
  }
  if (names.filter((name) => name === clientName).length !== 1) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'providers missing exactly one client.name record' });
  }
  const evidence = geography.ranking.evidence;
  const evidenceProviders = evidence.map((entry) => entry.provider);
  const sortedEvidenceProviders = [...evidenceProviders].sort();
  if (new Set(evidenceProviders).size !== evidenceProviders.length
    || evidenceProviders.length !== names.length
    || !sortedEvidenceProviders.every((name, index) => name === sortedNames[index])
    || !evidence.every((entry) => Number.isFinite(entry.value))) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'evidence is not exactly one finite-number entry per provider name' });
  }
  const direction = geography.ranking.direction;
  const sortedByValue = [...evidence].sort((left, right) => direction === 'desc' ? right.value - left.value : left.value - right.value);
  if (!sortedByValue.every((entry, index) => entry.provider === order[index])) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'evidence sorted by value does not equal order' });
  }
  const clientEvidence = evidence.find((entry) => entry.provider === clientName)!;
  if (!evidence.every((entry) => entry.provider === clientName || (direction === 'desc' ? clientEvidence.value > entry.value : clientEvidence.value < entry.value))) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'client value is not strictly best' });
  }
  if (geography.ranking.criterion === 'google_rating' && geography.providers.some((provider) => provider.google_rating === null)) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'null google_rating under google_rating criterion' });
  }
  if (geography.ranking.criterion === 'google_review_count' && geography.providers.some((provider) => provider.google_review_count === null)) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'null google_review_count under google_review_count criterion' });
  }
  const sliced = order.slice(0, requiredCount);
  if (sliced.length < requiredCount) {
    throw new SitemapGenerationError('PROVIDER_POOL_TOO_SMALL', { pool_size: sliced.length, required: requiredCount });
  }
  const slugs = sliced.map((name) => slugify(name));
  const colliding = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
  if (colliding !== undefined) {
    throw new SitemapGenerationError('PROVIDER_SLUG_COLLISION', { slug: colliding });
  }
  return order;
}

function buildPages(input: GenerateInput, persona: Persona, random: () => number, mix: PageMixForType, rules: ParentChildRules): SitemapPage[] {
  const counts = resolveCounts(random, mix);
  const providerOrder = input.site_type === 'review_or_comparison'
    ? loadProviderOrder(input, counts.get('provider_review') ?? 0)
    : [];
  const geographyKey = geoKey(input.geography);
  const neighborhoods = readJson<NeighborhoodPool>(path.join(skillRoot, 'data', 'neighborhoods', `${geographyKey}.json`)).neighborhoods;
  const qaQuestions = input.site_type === 'local_qa'
    ? readJson<QuestionPool>(path.join(skillRoot, 'data', 'qa-questions', input.niche, 'default.json')).questions
    : [];
  const qaTopics = input.site_type === 'local_qa'
    ? readJson<TopicClusterPool>(path.join(skillRoot, 'data', 'qa-topics', input.niche, 'default.json')).topics
    : [];
  const qaGeoScopes = input.site_type === 'local_qa'
    ? readJson<GeoScopePool>(path.join(skillRoot, 'data', 'qa-geo-scopes', `${geographyKey}.json`)).scopes
    : [];
  const pages: SitemapPage[] = [{ url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'Home', depth: 0 }];

  for (const entry of mix.page_kinds.filter((item) => item.page_kind !== 'home')) {
    const count = counts.get(entry.page_kind) ?? 0;
    const slugs = entry.page_kind === 'provider_review'
      ? []
      : (() => {
          const attemptedPath = poolPath(input, entry.page_kind, entry.route, persona);
          if (!fs.existsSync(attemptedPath)) {
            const routeKey = entry.route === 'default' ? 'default' : persona.brand_archetype;
            throw new SitemapGenerationError('SLUG_POOL_MISSING', { niche: input.niche, page_kind: entry.page_kind, route_key: routeKey, attempted_path: attemptedPath });
          }
          const pool = readJson<SlugPool>(attemptedPath).slugs;
          assertPoolSize(pool.length, count, 'SLUG_POOL_TOO_SMALL', { page_kind: entry.page_kind, attempted_path: attemptedPath });
          return drawWithoutReplacement(random, pool, count);
        })();
    const serviceCities = drawWithoutReplacement(random, neighborhoods, Math.min(neighborhoods.length, count));
    const providerNames = providerOrder.slice(0, count);
    const questionTexts = drawWithoutReplacement(random, qaQuestions, Math.min(qaQuestions.length, count));
    const topicNames = drawWithoutReplacement(random, qaTopics, Math.min(qaTopics.length, count));
    const geoScopes = drawWithoutReplacement(random, qaGeoScopes, Math.min(qaGeoScopes.length, count));
    assertPoolSize(serviceCities.length, entry.page_kind === 'service_city' ? count : 0, 'NEIGHBORHOOD_POOL_TOO_SMALL', { geography_key: geographyKey });
    assertPoolSize(questionTexts.length, entry.page_kind === 'question_detail' ? count : 0, 'QA_QUESTION_POOL_TOO_SMALL', { niche: input.niche });
    assertPoolSize(topicNames.length, entry.page_kind === 'topic_cluster' ? count : 0, 'QA_TOPIC_POOL_TOO_SMALL', { niche: input.niche });
    assertPoolSize(geoScopes.length, entry.page_kind === 'geo_cluster' ? count : 0, 'QA_GEO_SCOPE_POOL_TOO_SMALL', { geography_key: geographyKey });

    for (let index = 0; index < count; index += 1) {
      const rawSlug = entry.page_kind === 'service_city'
        ? slugify(serviceCities[index])
        : entry.page_kind === 'provider_review'
          ? slugify(providerNames[index])
          : entry.page_kind === 'topic_cluster'
            ? slugify(topicNames[index])
            : entry.page_kind === 'geo_cluster'
              ? slugify(geoScopes[index])
              : slugs[index];
      if (reservedSlugs.has(rawSlug)) throw new SitemapGenerationError('RESERVED_SLUG', { slug: rawSlug });
      const parentUrlPath = resolveParentUrl(entry.page_kind, pages, rules, input.site_type, index);
      const urlPath = makeUrlPath(parentUrlPath, rawSlug);
      pages.push({
        url_path: urlPath,
        slug: rawSlug,
        page_kind: entry.page_kind,
        parent_url_path: parentUrlPath,
        display_title: titleize(rawSlug),
        depth: urlPath === '/' ? 0 : urlPath.split('/').length - 1,
        ...(entry.page_kind === 'provider_review' ? { provider_name: providerNames[index] } : {}),
        ...(entry.page_kind === 'topn_list' ? { providers: providerOrder } : {}),
        ...(entry.page_kind === 'service_city' ? { city: serviceCities[index] } : {}),
        ...(entry.page_kind === 'question_detail' ? { question_text: questionTexts[index] } : {}),
        ...(entry.page_kind === 'topic_cluster' ? { topic_slug: slugify(topicNames[index]) } : {}),
        ...(entry.page_kind === 'geo_cluster' ? { geo_scope: geoScopes[index] } : {})
      });
    }
  }
  return pages;
}

export function validateSitemap(sitemap: Sitemap): void {
  if (!validateSitemapSchema(sitemap)) {
    throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: JSON.stringify(validateSitemapSchema.errors ?? []) });
  }

  const allowedKinds = siteTypePageKinds[sitemap.site_type];
  const urlPaths = new Set<string>();
  let homeCount = 0;
  for (const page of sitemap.pages) {
    if (!allowedKinds.has(page.page_kind)) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'cross-type page_kind', page_kind: page.page_kind });
    if (urlPaths.has(page.url_path)) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'duplicate url_path', url_path: page.url_path });
    urlPaths.add(page.url_path);
    if (page.depth > 3) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'depth exceeds maximum', url_path: page.url_path });
    if (page.page_kind === 'home') homeCount += 1;
    if (page.page_kind === 'home' && page.parent_url_path !== null) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'home has parent' });
    if (page.page_kind !== 'home' && page.parent_url_path === null) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'non-home missing parent' });
    if (page.page_kind === 'provider_review' && page.provider_name === undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'missing provider_name' });
    if (page.page_kind !== 'provider_review' && page.provider_name !== undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'unexpected provider_name' });
    if (page.page_kind === 'topn_list' && page.providers === undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'missing providers' });
    if (page.page_kind !== 'topn_list' && page.providers !== undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'unexpected providers' });
    if (page.page_kind === 'service_city' && page.city === undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'missing city' });
    if (page.page_kind !== 'service_city' && page.city !== undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'unexpected city' });
    if (page.page_kind === 'question_detail' && page.question_text === undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'missing question_text' });
    if (page.page_kind !== 'question_detail' && page.question_text !== undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'unexpected question_text' });
    if (page.page_kind === 'topic_cluster' && page.topic_slug === undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'missing topic_slug' });
    if (page.page_kind !== 'topic_cluster' && page.topic_slug !== undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'unexpected topic_slug' });
    if (page.page_kind === 'geo_cluster' && page.geo_scope === undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'missing geo_scope' });
    if (page.page_kind !== 'geo_cluster' && page.geo_scope !== undefined) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'unexpected geo_scope' });
  }
  if (homeCount !== 1) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'home count', count: homeCount });
  for (const page of sitemap.pages) {
    if (page.parent_url_path === null) continue;
    if (!urlPaths.has(page.parent_url_path)) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'orphan parent', url_path: page.url_path });
    if (page.depth !== page.url_path.split('/').length - 1) throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: 'depth mismatch', url_path: page.url_path });
  }
}

export function readProductionJaccardThreshold(): number {
  const thresholdPath = path.join(skillRoot, '..', 'test-audit-satellite-network', 'data', 'jaccard-threshold.json');
  if (!fs.existsSync(thresholdPath)) throw new SitemapGenerationError('JACCARD_THRESHOLD_UNAVAILABLE', { attempted_path: thresholdPath });
  return readJson<{ threshold: number }>(thresholdPath).threshold;
}

export function generateSitemap(input: GenerateInput): Sitemap {
  validateInput(input);
  const persona = loadPersona(resolveRepoPathField(input.persona_path));
  const mixTables = readJson<PageMixTables>(path.join(skillRoot, 'data', 'page-mix-tables.json'));
  const rules = readJson<ParentChildRules>(path.join(skillRoot, 'data', 'parent-child-rules.json'));
  const digest = seedDigest(persona, input);
  const random = makePrng(digest);
  const sitemap: Sitemap = {
    _schema_version: '0.1.0',
    site_id: `${slugify(input.niche)}-${geoKey(input.geography)}-${slugify(persona.id)}`,
    site_type: input.site_type,
    niche: input.niche,
    geography: input.geography,
    seed: input.seed,
    pages: buildPages(input, persona, random, mixTables.site_types[input.site_type], rules)
  };
  validateSitemap(sitemap);
  return sitemap;
}

if (import.meta.main) {
  const handoff = readJson<Handoff>(process.argv[2]);
  const sitemap = generateSitemap(handoff.inputs);
  const sitemapPath = resolveRepoPathField(handoff.outputs.sitemap_path);
  fs.mkdirSync(path.dirname(sitemapPath), { recursive: true });
  fs.writeFileSync(sitemapPath, `${JSON.stringify(sitemap, null, 2)}\n`, 'utf8');
}
