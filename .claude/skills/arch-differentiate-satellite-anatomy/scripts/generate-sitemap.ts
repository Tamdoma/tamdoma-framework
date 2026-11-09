import { createHash } from 'node:crypto';
import Ajv2020 from 'ajv/dist/2020';
import type { ErrorObject } from 'ajv';
import { schemaErrorField } from '../../_shared/libraries/artifact-contract';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { fileURLToPath } from 'node:url';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';
import { BRAND_ARCHETYPES } from '../../arch-define-entity/scripts/generate-persona';
import type { PoolNeed, PoolPaths, QuestionPool, QuestionRecord } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { geoKey, slugify } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { PageRecord } from '../../../workspaces/seo/satellite-network/lib/page-records';
import { RESERVED_SLUGS } from '../../../workspaces/seo/satellite-network/lib/page-records';
import type { ContactPair, PageKind, SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { PAGE_KINDS, contactPairs } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

type Route = 'default' | 'by_archetype';

// The page kinds whose slug-pool value becomes the page's URL slug verbatim.
// service_city's and geo_cluster's slug-pool draws are discarded (their slugs
// come from neighborhoods and geo scopes), so they are out; service_city's
// held values are its drawn neighborhood names. build-pools sizes files for
// exactly this set across sites.
export const URL_SLUG_POOL_KINDS: ReadonlySet<PageKind> = new Set<PageKind>(['service', 'about', 'blog_post']);

interface SiteGeography {
  city: string;
  region: string;
  country: string;
}

export type PersonaRef = Pick<Persona, 'persona_id' | 'brand_archetype'> & {
  editorial_identity?: Pick<Persona['editorial_identity'], 'about_title'>;
};

export interface GenerateInput {
  site_type: SiteType;
  niche: string;
  geography: SiteGeography;
  seed: string;
  // The cell may arrive directly (the shared draw preview keeps the planner
  // write-free); otherwise the persona file at persona_path supplies it.
  persona?: PersonaRef;
  persona_path?: string;
  providers_path: string;
  pool_paths: PoolPaths;
  excluded_record_ids?: string[];
  excluded_qa?: {
    question_slugs: string[];
    topic_slugs: string[];
    geo_scope_slugs: string[];
  };
  // network-distinct-slugs: URL slugs other sites in the same network already
  // hold, per page kind; service_city carries slugified neighborhood names.
  // Only keys in URL_SLUG_POOL_KINDS plus service_city are read.
  excluded_url_slugs?: Partial<Record<PageKind, readonly string[]>>;
  // The ordered slugs a snapshot-covered site keeps at each drawn position
  // of the kind, so a recorded page survives a replan verbatim even when the
  // exclusion would move the fresh pick. For service_city the entry is the
  // recorded neighborhood name, not its slug, because the drawn value feeds
  // both the slug and the content brief name.
  retained_url_slugs?: Partial<Record<PageKind, readonly string[]>>;
  // The update path supplies the site's recorded slug here; with no input
  // the contact page draws at 'contact'. No slug pool is read either way.
  contact_slug?: string;
  contact_pair?: ContactPair;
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
  _selection?: {
    provider_review?: 'seeded-hash-round-robin';
    service_city?: 'seeded-hash-round-robin';
    _note?: string;
  };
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
  maps_read?: { url: string; observed_at: string; outcome: 'profile' | 'no_listing' } | null;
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
  label?: string;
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

interface TopicClusterPool {
  topics: string[];
}

interface GeoScopePool {
  scopes: string[];
}

interface PageRecordFile {
  _schema_version: '1.0.0';
  records: PageRecord[];
  sources: string[];
}

export interface SitemapPage {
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
  record_id?: string;
  subject?: string;
  group?: string;
  noindex?: boolean;
  contact_pair?: ContactPair;
}

export interface Sitemap {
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
const RECORD_KINDS: ReadonlySet<PageKind> = new Set<PageKind>(['article', 'topic_hub', 'topn_list', 'comparison']);
const ajv = new Ajv2020({ allErrors: true, strict: false });
const sitemapSchema = readJson<Record<string, unknown>>(path.join(skillRoot, 'data', 'sitemap.schema.json'));
const validateSitemapSchema = ajv.compile(sitemapSchema);
const providersSchema = readJson<Record<string, unknown>>(path.join(skillRoot, 'data', 'providers.schema.json'));
const validateProvidersSchema = ajv.compile(providersSchema);
const siteTypePageKinds: Record<SiteType, Set<PageKind>> = {
  partner_business: new Set(['home', 'service', 'service_city', 'about', 'contact', 'blog_post', 'thank_you']),
  review_or_comparison: new Set(['home', 'topn_list', 'provider_review', 'comparison', 'about', 'contact', 'thank_you']),
  info_or_blog: new Set(['home', 'article', 'topic_hub', 'about', 'contact', 'thank_you']),
  local_qa: new Set(['home', 'question_detail', 'topic_cluster', 'geo_cluster', 'about', 'contact', 'thank_you'])
};

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function titleize(slug: string): string {
  return slug.split('-').map((part) => `${part[0].toUpperCase()}${part.slice(1)}`).join(' ');
}

function seedDigest(persona: PersonaRef, input: GenerateInput): string {
  const seedString = `${persona.persona_id}|${input.niche}|${input.geography.city}|${input.geography.region}|${input.seed}`;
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

function poolPath(input: GenerateInput, pageKind: PageKind, route: Route, persona: PersonaRef): string {
  const routeKey = route === 'default' ? 'default' : persona.brand_archetype;
  return path.join(input.pool_paths.slug_pool_dir, pageKind, `${routeKey}.json`);
}

function validateInput(input: GenerateInput): void {
  if (!siteTypePageKinds[input.site_type]) {
    throw new SitemapGenerationError('INVALID_SITE_TYPE', { site_type: input.site_type });
  }
  if (input.niche.length === 0 || input.seed.length === 0 || input.providers_path.length === 0) {
    throw new SitemapGenerationError('INVALID_INPUT', { reason: 'empty required string' });
  }
  if (input.persona === undefined && (input.persona_path === undefined || input.persona_path.length === 0)) {
    throw new SitemapGenerationError('INVALID_INPUT', { reason: 'persona or persona_path required' });
  }
  if (input.geography.city.length === 0 || input.geography.region.length === 0 || input.geography.country.length === 0) {
    throw new SitemapGenerationError('INVALID_GEOGRAPHY', { reason: 'empty geography field' });
  }
  const poolPaths = input.pool_paths;
  if (poolPaths === undefined || poolPaths === null) {
    throw new SitemapGenerationError('INVALID_INPUT', { reason: 'missing pool_paths' });
  }
  const nameTopics = poolPaths.name_topics;
  if (nameTopics === undefined || nameTopics === null || (nameTopics.kind !== 'archetype_pool' && nameTopics.kind !== 'network')) {
    throw new SitemapGenerationError('INVALID_INPUT', { reason: 'pool_paths.name_topics.kind must be archetype_pool or network' });
  }
  const urlSlugsField = (value: object | undefined, field: string): void => {
    if (value === undefined) return;
    for (const [kind, slugs] of Object.entries(value)) {
      if (!(PAGE_KINDS as readonly string[]).includes(kind) || (!URL_SLUG_POOL_KINDS.has(kind as PageKind) && kind !== 'service_city')) {
        throw new SitemapGenerationError('INVALID_INPUT', { reason: field + ' key must be a URL-slug pool kind or service_city: ' + kind });
      }
      if (!Array.isArray(slugs) || slugs.some((slug) => typeof slug !== 'string')) {
        throw new SitemapGenerationError('INVALID_INPUT', { reason: field + ' values must be string arrays: ' + kind });
      }
    }
  };
  urlSlugsField(input.excluded_url_slugs, 'excluded_url_slugs');
  urlSlugsField(input.retained_url_slugs, 'retained_url_slugs');
  assertPoolPathsExist(poolPaths);
}

export function assertPoolPathsExist(poolPaths: PoolPaths): void {
  const nameTopics = poolPaths.name_topics;
  const requiredPaths = [
    poolPaths.name_pool_dir,
    poolPaths.slug_pool_dir,
    nameTopics.kind === 'network' ? nameTopics.name_topics_path : '',
    poolPaths.qa_questions_path,
    poolPaths.qa_topics_path,
    poolPaths.neighborhoods_path,
    poolPaths.qa_geo_scopes_path,
    poolPaths.page_records_path
  ].filter((value) => value.length > 0);
  for (const requiredPath of requiredPaths) {
    if (!fs.existsSync(requiredPath)) {
      throw new SitemapGenerationError('POOL_PATH_MISSING', { path: requiredPath });
    }
  }
}

function loadPersona(personaPath: string): PersonaRef {
  const persona = readJson<Partial<Persona>>(personaPath);
  if (typeof persona.persona_id !== 'string' || persona.persona_id.length === 0) {
    throw new SitemapGenerationError('INVALID_PERSONA', { persona_path: personaPath, reason: 'persona_id' });
  }
  if (typeof persona.brand_archetype !== 'string' || persona.brand_archetype.length === 0) {
    throw new SitemapGenerationError('INVALID_PERSONA', { persona_path: personaPath, reason: 'brand_archetype' });
  }
  if (!(BRAND_ARCHETYPES as readonly string[]).includes(persona.brand_archetype)) {
    throw new SitemapGenerationError('INVALID_PERSONA', { persona_path: personaPath, reason: persona.brand_archetype });
  }
  return {
    persona_id: persona.persona_id,
    brand_archetype: persona.brand_archetype,
    ...(persona.editorial_identity === undefined ? {} : { editorial_identity: persona.editorial_identity })
  };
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

function seededParentOrder(seed: string, pages: SitemapPage[]): SitemapPage[] {
  return [...pages].sort((left, right) => {
    const leftDigest = createHash('sha256').update(seed + left.slug).digest('hex');
    const rightDigest = createHash('sha256').update(seed + right.slug).digest('hex');
    return leftDigest < rightDigest ? -1 : leftDigest > rightDigest ? 1 : 0;
  });
}

function resolveParentUrl(pageKind: PageKind, pages: SitemapPage[], rules: ParentChildRules, siteType: SiteType, index: number, seed: string): string | null {
  if (pageKind === 'home') return null;
  const parentRule = rules.site_types[siteType].parents[pageKind];
  if (parentRule === '/') return '/';
  const candidates = seededParentOrder(seed, pages.filter((page) => page.page_kind === parentRule));
  return candidates[index % candidates.length].url_path;
}

function resolveQuestionParentUrl(record: QuestionRecord, pages: SitemapPage[], rules: ParentChildRules, siteType: SiteType, siteId: string, parentSlug: string): string {
  const parentRule = rules.site_types[siteType].parents['question_detail'];
  if (parentRule === '/') return '/';
  const parent = pages.find((page) => page.page_kind === parentRule && page.slug === parentSlug);
  if (parent === undefined) {
    throw new SitemapGenerationError('QUESTION_GROUP_CLUSTER_MISSING', { site_id: siteId, group: record.group });
  }
  return parent.url_path;
}

function makeUrlPath(parentUrlPath: string | null, slug: string): string {
  if (parentUrlPath === null) return '/';
  return parentUrlPath === '/' ? `/${slug}` : `${parentUrlPath}/${slug}`;
}

function combinations<T>(items: T[], size: number): T[][] {
  const results: T[][] = [];
  const combo: T[] = [];
  const visit = (start: number): void => {
    if (combo.length === size) {
      results.push([...combo]);
      return;
    }
    for (let index = start; index <= items.length - (size - combo.length); index += 1) {
      combo.push(items[index]);
      visit(index + 1);
      combo.pop();
    }
  };
  visit(0);
  return results;
}

interface JointPick<S, C> {
  value: C;
  section: S | null;
  parentSlug: string;
}

interface JointSelection<S, C> {
  sections: S[];
  picks: JointPick<S, C>[];
}

// Joint section/child draw (plan D7): iterate section combinations in PRNG
// order and take the first set whose exact group-matched children cover the
// child count. Exhaustive, so a feasible pool never halts on draw order.
function jointSelection<S, C>(
  random: () => number,
  siteId: string,
  sectionKind: PageKind,
  childKind: PageKind,
  sectionPool: S[],
  childPool: C[],
  sectionNeed: number,
  childNeed: number,
  sectionKey: (section: S) => string,
  childKey: (child: C) => string
): JointSelection<S, C> {
  assertPoolSize(sectionPool.length, sectionNeed, 'PAGE_RECORD_POOL_TOO_SMALL', { site_id: siteId, page_kind: sectionKind });
  assertPoolSize(childPool.length, childNeed, 'PAGE_RECORD_POOL_TOO_SMALL', { site_id: siteId, page_kind: childKind });
  const ordered = drawWithoutReplacement(random, sectionPool, sectionPool.length);
  const children = drawWithoutReplacement(random, childPool, childPool.length);
  let picked: S[] | null = null;
  let have = 0;
  for (const combo of combinations(ordered, sectionNeed)) {
    const groups = new Set(combo.map(sectionKey));
    const matched = children.filter((child) => groups.has(childKey(child)));
    have = Math.max(have, matched.length);
    if (matched.length >= childNeed) {
      picked = combo;
      break;
    }
  }
  if (picked === null) {
    throw new SitemapGenerationError('PAGE_RECORD_GROUP_CAPACITY', { site_id: siteId, page_kind: childKind, need: childNeed, have });
  }
  const groups = new Set(picked.map(sectionKey));
  const picks = children.filter((child) => groups.has(childKey(child))).slice(0, childNeed).map((child) => {
    const section = picked!.find((candidate) => sectionKey(candidate) === childKey(child)) ?? null;
    return { value: child, section, parentSlug: section === null ? '' : sectionKey(section) };
  });
  return { sections: picked, picks };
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
  if (names.filter((name) => name === clientName).length !== 1) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'providers missing exactly one client.name record' });
  }
  const providersByName = new Map(geography.providers.map((provider) => [provider.name, provider]));
  const drawable = order.filter((name) => providersByName.get(name)!.maps_read?.outcome !== 'no_listing');
  // A null criterion field is legal only for a recorded no_listing or a
  // profile read that counted zero reviews; anything else stays refused.
  const nullCriterionAllowed = (provider: Provider): boolean =>
    provider.maps_read?.outcome === 'no_listing'
    || (geography.ranking.criterion === 'google_rating' && provider.google_review_count?.value === 0);
  const nullCriterion = (provider: Provider): boolean =>
    (geography.ranking.criterion === 'google_rating' && provider.google_rating === null)
    || (geography.ranking.criterion === 'google_review_count' && provider.google_review_count === null);
  const evidence = geography.ranking.evidence;
  const evidenceProviders = evidence.map((entry) => entry.provider);
  const sortedEvidenceProviders = [...evidenceProviders].sort();
  const sortedRanked = names
    .filter((name) => !nullCriterion(providersByName.get(name)!))
    .sort();
  if (new Set(evidenceProviders).size !== evidenceProviders.length
    || evidenceProviders.length !== sortedRanked.length
    || !sortedEvidenceProviders.every((name, index) => name === sortedRanked[index])
    || !evidence.every((entry) => Number.isFinite(entry.value))) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'evidence is not exactly one finite-number entry per provider name' });
  }
  const direction = geography.ranking.direction;
  const sortedByValue = [...evidence].sort((left, right) => direction === 'desc' ? right.value - left.value : left.value - right.value);
  if (!sortedByValue.every((entry, index) => entry.provider === order[index])) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'evidence sorted by value does not equal order' });
  }
  if (geography.ranking.criterion === 'google_rating' && geography.providers.some((provider) => provider.google_rating === null && !nullCriterionAllowed(provider))) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'null google_rating under google_rating criterion' });
  }
  if (geography.ranking.criterion === 'google_review_count' && geography.providers.some((provider) => provider.google_review_count === null && !nullCriterionAllowed(provider))) {
    throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: 'null google_review_count under google_review_count criterion' });
  }
  const sliced = drawable.slice(0, requiredCount);
  if (sliced.length < requiredCount) {
    throw new SitemapGenerationError('PROVIDER_POOL_TOO_SMALL', { pool_size: sliced.length, required: requiredCount });
  }
  const slugs = sliced.map((name) => slugify(name));
  const colliding = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
  if (colliding !== undefined) {
    throw new SitemapGenerationError('PROVIDER_SLUG_COLLISION', { slug: colliding });
  }
  return drawable;
}

function needsFromCounts(mix: PageMixForType, persona: PersonaRef, counts: Map<PageKind, number>): PoolNeed[] {
  const needs: PoolNeed[] = [];
  for (const entry of mix.page_kinds) {
    const count = counts.get(entry.page_kind) ?? 0;
    // contact draws no slug pool: new plans resolve it to 'contact' and
    // update cycles take the recorded slug through input.contact_slug.
    if (entry.page_kind === 'home' || entry.page_kind === 'provider_review' || entry.page_kind === 'contact' || count === 0) continue;
    needs.push(RECORD_KINDS.has(entry.page_kind)
      ? { pool: 'page_records', page_kind: entry.page_kind, route_key: null, count }
      : {
          pool: 'slug',
          page_kind: entry.page_kind,
          route_key: entry.route === 'default' ? 'default' : persona.brand_archetype,
          count
        });
  }
  const serviceCityCount = counts.get('service_city') ?? 0;
  if (serviceCityCount > 0) {
    needs.push({ pool: 'neighborhoods', page_kind: 'service_city', route_key: null, count: serviceCityCount });
  }
  const qaNeeds: Array<{ pool: PoolNeed['pool']; kind: PageKind }> = [
    { pool: 'qa_questions', kind: 'question_detail' },
    { pool: 'qa_topics', kind: 'topic_cluster' },
    { pool: 'qa_geo_scopes', kind: 'geo_cluster' }
  ];
  for (const { pool, kind } of qaNeeds) {
    const count = counts.get(kind) ?? 0;
    if (count > 0) needs.push({ pool, page_kind: kind, route_key: null, count });
  }
  needs.push({ pool: 'name_topics', page_kind: null, route_key: null, count: 1 });
  return needs;
}

export function requiredPoolCounts(input: GenerateInput, persona: PersonaRef): PoolNeed[] {
  const mixTables = readJson<PageMixTables>(path.join(skillRoot, 'data', 'page-mix-tables.json'));
  const mix = mixTables.site_types[input.site_type];
  if (mix === undefined) {
    throw new SitemapGenerationError('INVALID_SITE_TYPE', { site_type: input.site_type });
  }
  const random = makePrng(seedDigest(persona, input));
  return needsFromCounts(mix, persona, resolveCounts(random, mix));
}

function buildPages(input: GenerateInput, persona: PersonaRef, random: () => number, mix: PageMixForType, rules: ParentChildRules, siteId: string): SitemapPage[] {
  const counts = resolveCounts(random, mix);
  const providerOrder = input.site_type === 'review_or_comparison'
    ? loadProviderOrder(input, counts.get('provider_review') ?? 0)
    : [];
  const geographyKey = geoKey(input.geography);
  const neighborhoods = readJson<NeighborhoodPool>(input.pool_paths.neighborhoods_path).neighborhoods;
  const excludedQuestionSlugs = new Set(input.excluded_qa?.question_slugs ?? []);
  const excludedTopicSlugs = new Set(input.excluded_qa?.topic_slugs ?? []);
  const excludedGeoScopeSlugs = new Set(input.excluded_qa?.geo_scope_slugs ?? []);
  const qaQuestions = input.site_type === 'local_qa'
    ? readJson<QuestionPool>(input.pool_paths.qa_questions_path).questions.map((record, index) => {
        for (const field of ['slug', 'group'] as const) {
          if (typeof record[field] !== 'string' || record[field].length === 0) {
            throw new SitemapGenerationError('QUESTION_RECORD_FIELD_MISSING', { record_index: index, field });
          }
        }
        return record;
      }).filter((record) => !excludedQuestionSlugs.has(record.slug))
    : [];
  const qaTopics = input.site_type === 'local_qa'
    ? readJson<TopicClusterPool>(input.pool_paths.qa_topics_path).topics.filter((topic) => !excludedTopicSlugs.has(slugify(topic)))
    : [];
  const qaGeoScopes = input.site_type === 'local_qa'
    ? readJson<GeoScopePool>(input.pool_paths.qa_geo_scopes_path).scopes.filter((scope) => !excludedGeoScopeSlugs.has(slugify(scope)))
    : [];
  const excludedRecordIds = new Set(input.excluded_record_ids ?? []);
  const recordPool = new Map<PageKind, PageRecord[]>();
  for (const record of readJson<PageRecordFile>(input.pool_paths.page_records_path).records) {
    if (excludedRecordIds.has(record.record_id)) continue;
    const list = recordPool.get(record.page_kind) ?? [];
    list.push(record);
    recordPool.set(record.page_kind, list);
  }
  const jointPairs: Array<{ section: PageKind; child: PageKind }> = [
    { section: 'topic_hub', child: 'article' },
    { section: 'topn_list', child: 'comparison' }
  ];
  const recordJoints = new Map<PageKind, JointSelection<PageRecord, PageRecord>>();
  const ensureRecordJoint = (section: PageKind, child: PageKind): void => {
    if (recordJoints.has(section)) return;
    recordJoints.set(section, jointSelection(
      random, siteId, section, child,
      recordPool.get(section) ?? [], recordPool.get(child) ?? [],
      counts.get(section) ?? 0, counts.get(child) ?? 0,
      (record) => record.group, (record) => record.group
    ));
  };
  let qaJoint: JointSelection<string, QuestionRecord> | null = null;
  const ensureQaJoint = (): void => {
    if (qaJoint !== null) return;
    const sectionNeed = counts.get('topic_cluster') ?? 0;
    const childNeed = counts.get('question_detail') ?? 0;
    assertPoolSize(qaTopics.length, sectionNeed, 'QA_TOPIC_POOL_TOO_SMALL', { niche: input.niche });
    assertPoolSize(qaQuestions.length, childNeed, 'QA_QUESTION_POOL_TOO_SMALL', { niche: input.niche });
    try {
      qaJoint = jointSelection(
        random, siteId, 'topic_cluster', 'question_detail',
        qaTopics, qaQuestions, sectionNeed, childNeed,
        (topic) => slugify(topic), (record) => slugify(record.group)
      );
    } catch (error) {
      if (error instanceof SitemapGenerationError && error.code === 'PAGE_RECORD_GROUP_CAPACITY') {
        throw new SitemapGenerationError('QA_TOPIC_GROUP_CAPACITY', error.details);
      }
      throw error;
    }
  };
  const pages: SitemapPage[] = [{ url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'Home', depth: 0 }];

  for (const entry of mix.page_kinds.filter((item) => item.page_kind !== 'home')) {
    const count = counts.get(entry.page_kind) ?? 0;
    const jointPair = jointPairs.find((pair) => pair.section === entry.page_kind || pair.child === entry.page_kind);
    if (jointPair !== undefined) ensureRecordJoint(jointPair.section, jointPair.child);
    const joint = jointPair === undefined ? undefined : recordJoints.get(jointPair.section)!;
    if (entry.page_kind === 'topic_cluster' || entry.page_kind === 'question_detail') ensureQaJoint();
    const slugs = entry.page_kind === 'provider_review' || RECORD_KINDS.has(entry.page_kind) || entry.page_kind === 'question_detail' || entry.page_kind === 'topic_cluster' || entry.page_kind === 'contact'
      ? []
      : (() => {
          const attemptedPath = poolPath(input, entry.page_kind, entry.route, persona);
          if (!fs.existsSync(attemptedPath)) {
            const routeKey = entry.route === 'default' ? 'default' : persona.brand_archetype;
            throw new SitemapGenerationError('SLUG_POOL_MISSING', { niche: input.niche, page_kind: entry.page_kind, route_key: routeKey, attempted_path: attemptedPath });
          }
          const pool = readJson<SlugPool>(attemptedPath).slugs;
          assertPoolSize(pool.length, count, 'SLUG_POOL_TOO_SMALL', { page_kind: entry.page_kind, attempted_path: attemptedPath });
          const picked = drawWithoutReplacement(random, pool, count);
          // network-distinct-slugs: the pool is never filtered before the
          // draw (a filtered pool shifts every index and moves sitemaps of
          // networks with no repeat); each emitted pick that another site
          // holds is replaced by a draw from the remaining unheld values.
          // takenSlugs starts as the whole pick set: a held pick's
          // replacement may not land on a picked-but-held-later value either.
          if (!URL_SLUG_POOL_KINDS.has(entry.page_kind)) return picked;
          const retained = input.retained_url_slugs?.[entry.page_kind] ?? [];
          const heldSlugs = new Set(input.excluded_url_slugs?.[entry.page_kind] ?? []);
          const takenSlugs = new Set<string>(picked);
          return picked.map((slug, position) => {
            if (retained[position] !== undefined) return retained[position];
            if (!heldSlugs.has(slug)) return slug;
            const candidates = pool.filter((value) => !heldSlugs.has(value) && !takenSlugs.has(value) && !retained.includes(value));
            assertPoolSize(candidates.length, 1, 'SLUG_POOL_TOO_SMALL', { page_kind: entry.page_kind, attempted_path: attemptedPath });
            const replacement = drawWithoutReplacement(random, candidates, 1)[0];
            takenSlugs.add(replacement);
            return replacement;
          });
        })();
    const heldCities = entry.page_kind === 'service_city'
      ? new Set(input.excluded_url_slugs?.service_city ?? [])
      : new Set<string>();
    const neighborhoodsPath = input.pool_paths.neighborhoods_path;
    const drawnCities = drawWithoutReplacement(random, neighborhoods, Math.min(neighborhoods.length, count));
    const retainedCities = input.retained_url_slugs?.service_city ?? [];
    const takenCities = new Set<string>(drawnCities);
    const serviceCities = drawnCities
      .map((name, position) => {
        const retained = retainedCities[position];
        if (retained !== undefined) return retained;
        if (!heldCities.has(slugify(name))) return name;
        const candidates = neighborhoods.filter((other) => !heldCities.has(slugify(other)) && !takenCities.has(other) && !retainedCities.includes(other));
        assertPoolSize(candidates.length, 1, 'NEIGHBORHOOD_POOL_TOO_SMALL', { geography_key: geographyKey, attempted_path: neighborhoodsPath });
        const replacement = drawWithoutReplacement(random, candidates, 1)[0];
        takenCities.add(replacement);
        return replacement;
      });
    const providerNames = providerOrder.slice(0, count);
    const geoScopes = drawWithoutReplacement(random, qaGeoScopes, Math.min(qaGeoScopes.length, count));
    assertPoolSize(serviceCities.length, entry.page_kind === 'service_city' ? count : 0, 'NEIGHBORHOOD_POOL_TOO_SMALL', { geography_key: geographyKey, attempted_path: neighborhoodsPath });
    assertPoolSize(geoScopes.length, entry.page_kind === 'geo_cluster' ? count : 0, 'QA_GEO_SCOPE_POOL_TOO_SMALL', { geography_key: geographyKey });
    const sectionRecords = joint !== undefined && entry.page_kind === jointPair!.section
      ? joint.sections.slice(joint.sections.length - count)
      : [];
    const childPicks = joint !== undefined && entry.page_kind === jointPair!.child
      ? joint.picks.slice(joint.picks.length - count)
      : [];
    const topicNames = entry.page_kind === 'topic_cluster' ? qaJoint!.sections.slice(qaJoint!.sections.length - count) : [];
    const questionPicks = entry.page_kind === 'question_detail' ? qaJoint!.picks.slice(qaJoint!.picks.length - count) : [];

    for (let index = 0; index < count; index += 1) {
      const sectionRecord = sectionRecords[index];
      const childPick = childPicks[index];
      const pickedRecord = sectionRecord ?? childPick?.value;
      const topicName = topicNames[index];
      const questionPick = questionPicks[index];
      const questionRecord = questionPick?.value;
      const rawSlug = entry.page_kind === 'service_city'
        ? slugify(serviceCities[index])
        : entry.page_kind === 'provider_review'
          ? slugify(providerNames[index])
          : pickedRecord !== undefined
            ? pickedRecord.slug
            : entry.page_kind === 'topic_cluster'
              ? slugify(topicName)
              : entry.page_kind === 'geo_cluster'
                ? slugify(geoScopes[index])
                : entry.page_kind === 'question_detail'
                  ? questionRecord!.slug
                  : entry.page_kind === 'contact'
                    ? input.contact_slug ?? 'contact'
                    : slugs[index];
      if (RESERVED_SLUGS.has(rawSlug)) throw new SitemapGenerationError('RESERVED_SLUG', { slug: rawSlug });
      const parentUrlPath = childPick !== undefined
        ? pages.find((page) => page.page_kind === jointPair!.section && page.slug === childPick.section?.slug)!.url_path
        : entry.page_kind === 'question_detail'
          ? resolveQuestionParentUrl(questionRecord!, pages, rules, input.site_type, siteId, questionPick!.parentSlug)
          : resolveParentUrl(entry.page_kind, pages, rules, input.site_type, index, input.seed);
      const urlPath = makeUrlPath(parentUrlPath, rawSlug);
      pages.push({
        url_path: urlPath,
        slug: rawSlug,
        page_kind: entry.page_kind,
        parent_url_path: parentUrlPath,
        display_title: entry.page_kind === 'provider_review'
          ? providerNames[index]
          : entry.page_kind === 'service_city'
            ? serviceCities[index]
            : entry.page_kind === 'geo_cluster'
              ? geoScopes[index]
              : entry.page_kind === 'about'
                ? persona.editorial_identity?.about_title ?? titleize(rawSlug)
                : pickedRecord?.title ?? questionRecord?.question ?? topicName ?? titleize(rawSlug),
        depth: urlPath === '/' ? 0 : urlPath.split('/').length - 1,
        ...(entry.page_kind === 'provider_review' ? { provider_name: providerNames[index] } : {}),
        ...(entry.page_kind === 'topn_list' ? { providers: providerOrder } : {}),
        ...(entry.page_kind === 'service_city' ? { city: serviceCities[index] } : {}),
        ...(entry.page_kind === 'question_detail' ? { question_text: questionRecord!.question } : {}),
        ...(entry.page_kind === 'topic_cluster' ? { topic_slug: slugify(topicName), group: topicName } : {}),
        ...(entry.page_kind === 'geo_cluster' ? { geo_scope: geoScopes[index] } : {}),
        ...(entry.page_kind === 'contact' ? { contact_pair: input.contact_pair ?? contactPairs()[0] } : {}),
        ...(pickedRecord !== undefined ? { record_id: pickedRecord.record_id, subject: pickedRecord.subject, group: pickedRecord.group } : {})
      });
    }
  }
  const expectedByKind = new Map<PageKind, number>();
  for (const need of needsFromCounts(mix, persona, counts)) {
    if ((need.pool === 'slug' || need.pool === 'page_records') && need.page_kind !== null) {
      expectedByKind.set(need.page_kind, (expectedByKind.get(need.page_kind) ?? 0) + need.count);
    }
  }
  expectedByKind.set('provider_review', counts.get('provider_review') ?? 0);
  const builtByKind = new Map<PageKind, number>();
  for (const page of pages) {
    builtByKind.set(page.page_kind, (builtByKind.get(page.page_kind) ?? 0) + 1);
  }
  for (const [pageKind, expected] of expectedByKind) {
    const actual = builtByKind.get(pageKind) ?? 0;
    if (actual !== expected) {
      throw new SitemapGenerationError('INTERNAL_POOL_COUNT_MISMATCH', { page_kind: pageKind, expected, actual });
    }
  }
  const contactPage = pages.find((page) => page.page_kind === 'contact');
  if (contactPage !== undefined) {
    pages.push({
      url_path: `${contactPage.url_path}/thank-you`,
      slug: 'thank-you',
      page_kind: 'thank_you',
      parent_url_path: contactPage.url_path,
      display_title: titleize('thank-you'),
      depth: contactPage.depth + 1,
      noindex: true
    });
  }
  return pages;
}

export function validateSitemap(sitemap: Sitemap): void {
  if (!validateSitemapSchema(sitemap)) {
    const errors = validateSitemapSchema.errors as ErrorObject[];
    throw new SitemapGenerationError('SCHEMA_VALIDATION_FAILED', { reason: JSON.stringify(errors), field: schemaErrorField(errors[0]) });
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
  const persona = input.persona ?? loadPersona(resolveRepoPathField(input.persona_path as string));
  const mixTables = readJson<PageMixTables>(path.join(skillRoot, 'data', 'page-mix-tables.json'));
  const rules = readJson<ParentChildRules>(path.join(skillRoot, 'data', 'parent-child-rules.json'));
  const digest = seedDigest(persona, input);
  const random = makePrng(digest);
  const siteId = `${slugify(input.niche)}-${geoKey(input.geography)}-${slugify(persona.persona_id)}`;
  const sitemap: Sitemap = {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: input.site_type,
    niche: input.niche,
    geography: input.geography,
    seed: input.seed,
    pages: buildPages(input, persona, random, mixTables.site_types[input.site_type], rules, siteId)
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
