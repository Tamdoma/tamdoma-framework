#!/usr/bin/env bun

import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import { aboutTitleScope, selectFitSites, drawSeedHash, isPlanRecorded, type DrawPreview, type FitPageSource } from '../../_shared/scripts/site-draws';
import { ABOUT_TITLES_FILENAME, AboutTitlesStop, assertAboutTitlesValid, loadAboutTitles } from '../../../workspaces/seo/satellite-network/lib/about-titles';
import {
  clientLinkSitesForPreview,
  configHash,
  eligibleBySlug,
  loadDilutorEligibility,
  missingClientLinkWords,
  pagesHash,
  staleAxis,
  type ClientLinkSite,
  type EligibilityFile,
  type ExpectedFit,
  type FitAxis
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import {
  boundFactsInput,
  factsStaleAxis,
  loadTopicFacts,
  type TopicFactsFile
} from './topic-facts';
import type { NetworkLedger, SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  assignPersonaCell,
  BRAND_ARCHETYPES,
  type BlacklistCell,
  type HandoffInputs,
  type PersonaCell
} from '../../arch-define-entity/scripts/generate-persona';
import { requiredPoolCounts, URL_SLUG_POOL_KINDS, type GenerateInput } from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import { isBlockingSmell, loadPoolSmellBans, poolCopyGroupsFromData, smellPoolValues } from '../../_shared/scripts/pool-smell';
import {
  assertValidPageRecord,
  type PageRecord,
  type PageRecordError,
  type PageRecordObservation
} from '../../../workspaces/seo/satellite-network/lib/page-records';
import {
  networkPoolPaths,
  siteGeography,
  siteRegion,
  type PoolPaths,
  type QuestionRecord,
  type SiteGeography
} from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { PAGE_KINDS, SITE_TYPES, type PageKind, type SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { hostOrSubdomainOf, normalizeHost } from './build-providers';
import { resolveRepoPathArg } from './path-args';
import {
  bindTopicOwnership,
  frozenStockBinding,
  loadTopicOwnership,
  TOPIC_OWNERSHIP_FILENAME,
  TopicOwnershipStop,
  type OwnershipBinding,
  type TopicOwnership
} from '../../../workspaces/seo/satellite-network/lib/topic-ownership';
import { networkLiveStatus } from '../../../workspaces/seo/satellite-network/lib/deployed-set';

declare const Bun: { argv: string[] };

type JsonScalar = string | number | boolean | null;
type JsonValue = JsonScalar | JsonValue[] | { [key: string]: JsonValue };
type JsonObject = { [key: string]: JsonValue };

interface SourcedString {
  value: string;
  source_url: string;
  observed_at: string;
}

interface SlugEntry extends SourcedString {
  page_kind: string;
  route_key: string;
}

interface QuestionEntry {
  question: string;
  slug: string;
  group: string;
  source_url: string;
  observed_at: string;
}

interface GeoEntry extends SourcedString {
  geo_key: string;
}

interface ProbeEntry {
  http_status: number;
  final_url: string;
  fetched_title: string;
  probed_at: string;
}

interface CitationEntry {
  url: string;
  title: string;
  publisher?: string;
  source_url: string;
  observed_at: string;
  probe: ProbeEntry;
}

interface ChoiceRecord {
  choice: 'keep' | 'rewrite';
  reason: string;
  evidence: string;
}

interface ObservationsFile {
  network_id: string;
  name_topics: SourcedString[];
  slug_pools: SlugEntry[];
  qa_questions: QuestionEntry[];
  qa_topics: SourcedString[];
  neighborhoods: GeoEntry[];
  qa_geo_scopes: GeoEntry[];
  page_records: PageRecordObservation[];
  citations: CitationEntry[];
  choices?: ChoiceRecord[];
}

interface ConfigSite {
  site_id: string;
  site_type: string;
  target_city: string;
  region?: string;
}

interface NetworkConfig {
  network_id: string;
  client: { industry: string };
  geography: SiteGeography;
  sites: ConfigSite[];
}

interface ItemSource {
  source_url: string;
  observed_at: string;
}

interface PoolFile {
  path: string;
  def: 'name-topics' | 'slug-pool' | 'qa-questions' | 'qa-topics' | 'neighborhoods' | 'qa-geo-scopes' | 'page-records' | 'citations';
  arrayKey: 'topics' | 'slugs' | 'questions' | 'neighborhoods' | 'scopes' | 'records' | 'citations';
  itemSourced: boolean;
  label: string;
  body: JsonObject;
}

export class HaltError extends Error {
  readonly code: string;
  readonly detail: string;

  constructor(code: string, detail: string) {
    super(`${code}: ${detail}`);
    this.name = 'HaltError';
    this.code = code;
    this.detail = detail;
  }
}

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const RECORD_PAGE_KINDS = ['article', 'topic_hub', 'topn_list', 'comparison'] as const;
// research-counts: the group minimums have no source; a thin group prints
// POOLS_EVIDENCE for the research session instead of halting.
const GROUP_MINIMUMS = { article: { parent: 'topic_hub', min: 3 }, comparison: { parent: 'topn_list', min: 2 } } as const;
// Plan D4: fetched-title substrings split into bot-check pages and error pages;
// match is case-insensitive and reports the constant token. http-status,
// bot-check and empty-title rejections halt; error-page hits print as
// POOLS_EVIDENCE for the research session.
const BOT_CHECK_TOKENS = ['attention required', 'just a moment', 'verify you are human', 'checking your browser'];
export const ERROR_PAGE_TOKENS = ['access denied', 'forbidden', 'not found', 'page not found', '403', '404'];

function citationRejection(citation: CitationEntry): string | undefined {
  if (citation.probe.http_status < 200 || citation.probe.http_status > 299) {
    return `http-status-${citation.probe.http_status}`;
  }
  const title = citation.probe.fetched_title.toLowerCase();
  for (const token of BOT_CHECK_TOKENS) {
    if (title.includes(token)) return `bot-check:${token}`;
  }
  for (const token of ERROR_PAGE_TOKENS) {
    if (title.includes(token)) return `error-page:${token}`;
  }
  if (citation.probe.fetched_title === '') return 'empty-title';
  return undefined;
}

function assertCitationsAccepted(observations: ObservationsFile, evidence?: (line: string) => void): void {
  const rejected: Array<{ citation: CitationEntry; reason: string }> = [];
  for (const citation of observations.citations) {
    const reason = citationRejection(citation);
    if (reason === undefined) continue;
    if (reason.startsWith('error-page:')) {
      evidence?.(`POOLS_EVIDENCE citation ${citation.url} -> ${reason}\n`);
    } else {
      rejected.push({ citation, reason });
    }
  }
  if (rejected.length > 0) {
    throw new HaltError(
      'POOLS_SOURCE_REJECTED',
      rejected.map((entry) => `${entry.citation.url} -> ${entry.reason}`).join('\n')
    );
  }
}
// provider-site-citations D2: the ranked providers' and client's sites a
// citation build, append or check keeps out of citations.json. Schema compile
// only — validateProviders' deep assertions are the producer's concern. A
// missing file halts the way the frozen-state family does; a website that
// does not parse as a URL contributes no host.
interface ProviderSite {
  host: string;
  name: string;
}

function citationHost(url: string): string | null {
  // An unparsable citation URL is specified as not a provider-site match.
  return URL.canParse(url) ? new URL(url).hostname : null;
}

export function loadProviderSites(outputDir: string, config: unknown): ProviderSite[] {
  const providersPath = join(outputDir, 'providers.json');
  if (!existsSync(providersPath)) {
    throw new HaltError('FROZEN_POOLS_INVALID', 'providers.json: file missing');
  }
  let doc: unknown;
  try {
    doc = JSON.parse(readFileSync(providersPath, 'utf8')) as unknown;
  } catch (error) {
    throw new HaltError('FROZEN_POOLS_INVALID', `providers.json: cannot parse: ${(error as Error).message}`);
  }
  if (!validateProvidersSchema(doc)) {
    throw new HaltError('FROZEN_POOLS_INVALID', `providers.json: providers schema: ${ajv.errorsText(validateProvidersSchema.errors)}`);
  }
  const file = doc as {
    client: { name: string; website: string };
    geographies: Array<{ providers: Array<{ name: string; website: { value: string } }> }>
  };
  const entries: Array<{ url: string; name: string }> = [{ url: file.client.website, name: file.client.name }];
  for (const geography of file.geographies) {
    for (const provider of geography.providers) entries.push({ url: provider.website.value, name: provider.name });
  }
  const client = (config as { client?: { name?: string; primary_site?: unknown } }).client;
  if (typeof client?.primary_site === 'string') {
    entries.push({ url: client.primary_site, name: typeof client.name === 'string' ? client.name : 'client' });
  }
  const sites: ProviderSite[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!URL.canParse(entry.url)) continue;
    const host = normalizeHost(new URL(entry.url).hostname);
    if (seen.has(host)) continue;
    seen.add(host);
    sites.push({ host, name: entry.name });
  }
  return sites;
}

// D3: the first matching site — the citation url's host first, then the
// probe's final_url host for fresh entries; frozen entries carry no probe.
function providerSiteMatch(
  entry: { url: string; probe?: { final_url: string } },
  sites: readonly ProviderSite[]
): ProviderSite | undefined {
  const urlHost = citationHost(entry.url);
  if (urlHost !== null) {
    const match = sites.find((site) => hostOrSubdomainOf(urlHost, site.host));
    if (match !== undefined) return match;
  }
  if (entry.probe === undefined) return undefined;
  const finalHost = citationHost(entry.probe.final_url);
  if (finalHost === null) return undefined;
  return sites.find((site) => hostOrSubdomainOf(finalHost, site.host));
}

// D3: drop every provider-site entry, one printed line per drop naming the
// url and the provider; returns the kept entries in order.
function dropProviderSiteEntries<T extends { url: string; probe?: { final_url: string } }>(
  entries: readonly T[],
  sites: readonly ProviderSite[],
  evidence?: (line: string) => void
): T[] {
  return entries.filter((entry) => {
    const match = providerSiteMatch(entry, sites);
    if (match === undefined) return true;
    evidence?.(`drop citation ${entry.url}: provider site ${match.name}\n`);
    return false;
  });
}

// D6: a --check that finds a frozen provider-site citation refuses it: one
// line per offender, then the repair — rebuild from the network's existing
// observations, refit, then swap the removed URLs out of citing pages.
function assertNoProviderSiteCitations(
  frozenPoolFile: PoolFile,
  sites: readonly ProviderSite[],
  ctx: { networkId: string; networkConfig: string; outputDir: string; pages: FitPageSource }
): void {
  const offenders: Array<{ url: string; name: string }> = [];
  for (const entry of frozenPoolFile.body.citations as Array<{ url: string }>) {
    const match = providerSiteMatch(entry, sites);
    if (match !== undefined) offenders.push({ url: entry.url, name: match.name });
  }
  if (offenders.length === 0) return;
  const lines = offenders.map((offender) => `citations.json: provider-site citation ${offender.url} (${offender.name})`);
  const pagesPart = ctx.pages === 'plan' ? ' --pages plan' : '';
  lines.push(
    `repair: rerun bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config ${ctx.networkConfig}` +
    ` --observations ${join(ctx.outputDir, 'pool-observations.json')} --output-dir ${ctx.outputDir}${pagesPart}` +
    // The command ends at whitespace so a copied line reruns verbatim.
    ' ; rerun the dilutor-fit and topic-facts refit;' +
    ` then run bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts ${ctx.networkId} <url> for each page citing the removed URL`
  );
  throw new HaltError('FROZEN_POOLS_INVALID', lines.join('\n'));
}

const scriptDir = import.meta.dir;
const schemasDir = join(scriptDir, '..', 'schemas');
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateObservationsSchema = ajv.compile(
  JSON.parse(readFileSync(join(schemasDir, 'pool-observations.schema.json'), 'utf8')) as object
);
const frozenSchemaId = 'frozen-pools.schema.json';
ajv.addSchema(JSON.parse(readFileSync(join(schemasDir, frozenSchemaId), 'utf8')) as object, frozenSchemaId);
ajv.addSchema(JSON.parse(readFileSync(join(schemasDir, 'citations.schema.json'), 'utf8')) as object, 'citations.schema.json');
const validateProvidersSchema = ajv.compile(
  JSON.parse(readFileSync(join(schemasDir, 'providers.schema.json'), 'utf8')) as object
);
type SchemaValidator = ReturnType<typeof ajv.compile>;
const frozenValidators = {
  'name-topics': ajv.getSchema(`${frozenSchemaId}#/$defs/name-topics`),
  'slug-pool': ajv.getSchema(`${frozenSchemaId}#/$defs/slug-pool`),
  'qa-questions': ajv.getSchema(`${frozenSchemaId}#/$defs/qa-questions`),
  'qa-topics': ajv.getSchema(`${frozenSchemaId}#/$defs/qa-topics`),
  'neighborhoods': ajv.getSchema(`${frozenSchemaId}#/$defs/neighborhoods`),
  'qa-geo-scopes': ajv.getSchema(`${frozenSchemaId}#/$defs/qa-geo-scopes`),
  'page-records': ajv.getSchema(`${frozenSchemaId}#/$defs/page-records`),
  'citations': ajv.getSchema('citations.schema.json')
} as Record<PoolFile['def'], SchemaValidator | undefined>;
for (const [def, validator] of Object.entries(frozenValidators)) {
  if (validator === undefined) throw new Error(`frozen schema def missing: ${def}`);
}

function schemaInvalid(detail: string): never {
  throw new HaltError('POOLS_SCHEMA_INVALID', detail);
}

function validateConfig(doc: unknown): asserts doc is NetworkConfig {
  const config = doc as Partial<NetworkConfig> | null;
  if (config === null || typeof config !== 'object') {
    schemaInvalid('network config is not an object');
  }
  if (typeof config.network_id !== 'string' || config.network_id.length === 0) {
    schemaInvalid('network config missing network_id');
  }
  if (typeof config.client?.industry !== 'string' || config.client.industry.length === 0) {
    schemaInvalid('network config missing client.industry');
  }
  const geography = config.geography;
  if (
    geography === undefined || geography === null ||
    typeof geography.city !== 'string' || geography.city.length === 0 ||
    typeof geography.region !== 'string' || geography.region.length === 0 ||
    typeof geography.country !== 'string' || geography.country.length === 0
  ) {
    schemaInvalid('network config missing geography.city, geography.region or geography.country');
  }
  if (!Array.isArray(config.sites) || config.sites.length === 0) {
    schemaInvalid('network config missing sites array');
  }
  for (const site of config.sites) {
    if (typeof site?.site_id !== 'string' || site.site_id.length === 0) {
      schemaInvalid('network config site missing site_id');
    }
    // research-worker-commands binding decision 3: a site_id becomes an
    // artifact directory name, so it must be exactly one path segment — a
    // '/' separator or a '.'/'..' segment escapes the network root.
    if (site.site_id.includes('/') || site.site_id.includes('\\') || site.site_id === '.' || site.site_id === '..') {
      schemaInvalid(`${site.site_id}: site_id is not one path segment`);
    }
    if (typeof site?.site_type !== 'string' || typeof site?.target_city !== 'string' || site.target_city.length === 0) {
      schemaInvalid(`${String(site?.site_id)}: site missing site_type or target_city`);
    }
    if (!(SITE_TYPES as readonly string[]).includes(site.site_type)) {
      schemaInvalid(`${site.site_id}: site_type ${site.site_type} is outside SITE_TYPES`);
    }
  }
}

export function validateObservations(doc: unknown): asserts doc is ObservationsFile {
  if (!validateObservationsSchema(doc)) {
    schemaInvalid(`pool-observations schema: ${ajv.errorsText(validateObservationsSchema.errors)}`);
  }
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

interface SitePlan {
  site: ConfigSite;
  cell: PersonaCell;
  geography: SiteGeography;
  needs: ReturnType<typeof requiredPoolCounts>;
}

// Pool needs are drawn by the plan consumer (arch-plan-satellite-network
// network-plan.ts): each site's seed is siteSeed(configHash, site_id) and the
// persona geography string is 'city, region'. Reproduce both here so the
// provisioned counts match what the plan draws, not a parallel seeding scheme.
// update-cycle-seed: seedHash is the draw seed of record — the ledger
// config_hash once a ledger exists, the live hash only before init writes one.
function planSites(config: NetworkConfig, seedHash: string): SitePlan[] {
  const blacklist: BlacklistCell[] = [];
  return config.sites.map((site) => {
    const geography = siteGeography(config, site);
    const seed = `${seedHash}|${site.site_id}`;
    const inputs: HandoffInputs = {
      niche: config.client.industry,
      geography: `${site.target_city}, ${siteRegion(site, config.geography.region)}`,
      site_type: site.site_type as SiteType,
      seed,
      archetype_blacklist: blacklist,
      identity_blacklist: [],
      pool_paths: bogusPoolPaths
    };
    const cell = assignPersonaCell(inputs);
    blacklist.push({ brand_archetype: cell.brand_archetype, temperament: cell.temperament });
    const input: GenerateInput = {
      site_type: site.site_type as SiteType,
      niche: config.client.industry,
      geography,
      seed,
      persona_path: '/nonexistent/persona.json',
      providers_path: '/nonexistent/providers.json',
      pool_paths: bogusPoolPaths
    };
    return { site, cell, geography, needs: requiredPoolCounts(input, cell) };
  });
}

interface ExpectedFile {
  path: string;
  need: number;
  kind: PoolFile['def'];
  label: string;
}

function expectedFiles(outputDir: string, plans: SitePlan[]): Map<string, ExpectedFile> {
  const poolsDir = join(outputDir, 'pools');
  const expected = new Map<string, ExpectedFile>();
  const put = (path: string, need: number, kind: PoolFile['def'], label: string): void => {
    const current = expected.get(path);
    if (current === undefined || need > current.need) expected.set(path, { path, need, kind, label });
  };
  const geographies = new Map<string, SiteGeography>();
  for (const plan of plans) {
    const paths = networkPoolPaths(dirname(outputDir), plan.geography);
    const key = basename(paths.neighborhoods_path, '.json');
    if (!geographies.has(key)) geographies.set(key, plan.geography);
    for (const need of plan.needs) {
      if (need.pool === 'slug') {
        const pageKind = need.page_kind as PageKind;
        const routeKey = need.route_key as string;
        const path = join(paths.slug_pool_dir, pageKind, `${routeKey}.json`);
        // network-distinct-slugs: kinds whose pool value becomes the URL
        // slug are shared without replacement, so the file sizes to the
        // summed need; other kinds keep the largest single-site need.
        const current = expected.get(path);
        const next = URL_SLUG_POOL_KINDS.has(pageKind)
          ? (current?.need ?? 0) + need.count
          : Math.max(current?.need ?? 0, need.count);
        expected.set(path, { path, need: next, kind: 'slug-pool', label: `slug pool ${pageKind}/${routeKey}` });
      } else if (need.pool === 'name_topics') {
        const path = paths.name_topics.kind === 'network' ? paths.name_topics.name_topics_path : join(poolsDir, 'name-topics.json');
        put(path, need.count, 'name-topics', 'name-topics.json');
      } else if (need.pool === 'qa_questions') {
        const path = paths.qa_questions_path;
        const current = expected.get(path);
        expected.set(path, { path, need: (current?.need ?? 0) + need.count, kind: 'qa-questions', label: 'qa-questions.json' });
      } else if (need.pool === 'qa_topics') {
        const path = paths.qa_topics_path;
        const current = expected.get(path);
        expected.set(path, { path, need: (current?.need ?? 0) + need.count, kind: 'qa-topics', label: 'qa-topics.json' });
      } else if (need.pool === 'page_records') {
        const path = paths.page_records_path;
        const current = expected.get(path);
        expected.set(path, { path, need: (current?.need ?? 0) + need.count, kind: 'page-records', label: 'page-records.json' });
      } else if (need.pool === 'neighborhoods') {
        // service_city names are shared without replacement across sites in
        // the same geography; the file sizes to the summed need.
        const path = paths.neighborhoods_path;
        const current = expected.get(path);
        expected.set(path, { path, need: (current?.need ?? 0) + need.count, kind: 'neighborhoods', label: `neighborhoods ${basename(paths.neighborhoods_path, '.json')}` });
      } else {
        const path = paths.qa_geo_scopes_path;
        const current = expected.get(path);
        expected.set(path, { path, need: (current?.need ?? 0) + need.count, kind: 'qa-geo-scopes', label: `qa-geo-scopes ${basename(path, '.json')}` });
      }
    }
  }
  for (const geography of geographies.values()) {
    const paths = networkPoolPaths(dirname(outputDir), geography);
    for (const [path, kind] of [[paths.neighborhoods_path, 'neighborhoods'], [paths.qa_geo_scopes_path, 'qa-geo-scopes']] as const) {
      const key = basename(path, '.json');
      const current = expected.get(path);
      expected.set(path, { path, need: Math.max(current?.need ?? 0, 1), kind, label: `${kind} ${key}` });
    }
  }
  put(join(outputDir, 'citations.json'), 0, 'citations', 'citations.json');
  return expected;
}

function itemSourcesOf<T extends { source_url: string; observed_at: string }>(
  entries: readonly T[],
  keyOf: (entry: T) => string
): Record<string, ItemSource> {
  const table: Record<string, ItemSource> = {};
  for (const entry of entries) {
    const key = keyOf(entry);
    if (!(key in table)) table[key] = { source_url: entry.source_url, observed_at: entry.observed_at };
  }
  return table;
}

function sourcesOf(entries: ReadonlyArray<{ source_url: string }>): string[] {
  return [...new Set(entries.map((entry) => entry.source_url))];
}

function checkObservationsNonEmpty(observations: ObservationsFile): void {
  const total =
    observations.name_topics.length + observations.slug_pools.length + observations.qa_questions.length +
    observations.qa_topics.length + observations.neighborhoods.length + observations.qa_geo_scopes.length +
    observations.page_records.length + observations.citations.length;
  if (total === 0) schemaInvalid('observations file is empty: every pool array plus citations has zero entries');
}

// The page-records stock after appending additions to existing (frozen)
// records: each addition gets the value checks, the merged set the slug and
// title uniqueness and group minimums. Existing records pass through as
// frozen. A pattern hit on a record title or slug is evidence at the
// aggregate smell gate, not a per-record halt (research-counts V7).
function checkedPageRecords(existing: PageRecord[], additions: PageRecordObservation[], evidence?: (line: string) => void): PageRecord[] {
  const entryError = (entry: string, rule: string): never => schemaInvalid(`${entry}: ${rule}`);
  const records: PageRecord[] = [...existing];
  for (const entry of additions) {
    try {
      assertValidPageRecord({ ...entry, record_id: entry.slug });
    } catch (error) {
      entryError('page_records ' + (error as PageRecordError).detail, 'record value check failed');
    }
    if (!(RECORD_PAGE_KINDS as readonly string[]).includes(entry.page_kind)) {
      entryError(`page_records ${entry.slug} ${entry.page_kind}`, 'page_kind is not a record page kind');
    }
    if (entry.route_key !== 'default' && !(BRAND_ARCHETYPES as readonly string[]).includes(entry.route_key)) {
      entryError(`page_records ${entry.slug} route_key ${entry.route_key}`, 'route_key is not default or a BRAND_ARCHETYPES entry');
    }
    records.push({
      record_id: entry.slug,
      subject: entry.subject,
      title: entry.title,
      slug: entry.slug,
      group: entry.group,
      page_kind: entry.page_kind,
      route_key: entry.route_key
    });
  }
  const seenSlugs = new Map<string, string>();
  const seenTitles = new Map<string, string>();
  const parentGroups = { topic_hub: new Set<string>(), topn_list: new Set<string>() };
  const childGroups = { article: new Map<string, { count: number; slug: string }>(), comparison: new Map<string, { count: number; slug: string }>() };
  for (const entry of records) {
    const slugKey = entry.slug.toLowerCase();
    if (seenSlugs.has(slugKey)) entryError(`page_records ${entry.slug}`, `record slug duplicates ${seenSlugs.get(slugKey)} case-insensitively`);
    seenSlugs.set(slugKey, entry.slug);
    const titleKey = entry.title.toLowerCase();
    if (seenTitles.has(titleKey)) entryError(`page_records ${entry.slug}`, `record title duplicates ${seenTitles.get(titleKey)} case-insensitively`);
    seenTitles.set(titleKey, entry.title);
    if (entry.page_kind === 'topic_hub' || entry.page_kind === 'topn_list') parentGroups[entry.page_kind].add(entry.group);
    if (entry.page_kind === 'article' || entry.page_kind === 'comparison') {
      const bucket = childGroups[entry.page_kind];
      const group = bucket.get(entry.group);
      if (group === undefined) bucket.set(entry.group, { count: 1, slug: entry.slug });
      else group.count += 1;
    }
  }
  for (const [childKind, { parent, min }] of Object.entries(GROUP_MINIMUMS)) {
    const children = childGroups[childKind as keyof typeof childGroups];
    const parents = parentGroups[parent as keyof typeof parentGroups];
    for (const [group, { count, slug }] of children) {
      if (!parents.has(group)) {
        entryError(`page_records ${slug}`, `group ${group} names no ${parent} record group (dangling group)`);
      }
    }
    for (const group of parents) {
      const have = children.get(group)?.count ?? 0;
      if (have < min) evidence?.(`POOLS_EVIDENCE page-records group ${group} has ${have} ${childKind} records below minimum ${min}\n`);
    }
  }
  return records;
}

function buildFiles(observations: ObservationsFile, outputDir: string, niche: string, evidence?: (line: string) => void): Map<string, PoolFile> {
  const files = new Map<string, PoolFile>();
  const poolsDir = join(outputDir, 'pools');
  const entryError = (entry: string, rule: string): never => schemaInvalid(`${entry}: ${rule}`);

  const slugGroups = new Map<string, SlugEntry[]>();
  for (const entry of observations.slug_pools) {
    // D5: a recorded contact entry provisions no pool; contact uses the
    // fixed slug, so the entry is skipped rather than rejected.
    if (entry.page_kind === 'contact') continue;
    if (!(PAGE_KINDS as readonly string[]).includes(entry.page_kind)) {
      entryError(`slug_pools ${entry.page_kind}`, 'page_kind is outside PAGE_KINDS');
    }
    if (entry.route_key !== 'default' && !(BRAND_ARCHETYPES as readonly string[]).includes(entry.route_key)) {
      entryError(`slug_pools ${entry.page_kind}/${entry.route_key}`, 'route_key is not default or a BRAND_ARCHETYPES entry');
    }
    if (!SLUG_PATTERN.test(entry.value)) {
      entryError(`slug_pools ${entry.page_kind}/${entry.route_key} ${entry.value}`, 'slug does not match ^[a-z0-9]+(-[a-z0-9]+)*$');
    }
    const key = `${entry.page_kind}/${entry.route_key}`;
    const group = slugGroups.get(key) ?? [];
    group.push(entry);
    slugGroups.set(key, group);
  }

  const geoGroups = (entries: GeoEntry[]): Map<string, GeoEntry[]> => {
    const groups = new Map<string, GeoEntry[]>();
    for (const entry of entries) {
      const group = groups.get(entry.geo_key) ?? [];
      group.push(entry);
      groups.set(entry.geo_key, group);
    }
    return groups;
  };

  files.set(join(poolsDir, 'name-topics.json'), {
    path: join(poolsDir, 'name-topics.json'),
    def: 'name-topics',
    arrayKey: 'topics',
    itemSourced: false,
    label: 'name-topics.json',
    body: {
      _schema_version: '1.0.0',
      topics: observations.name_topics.map((entry) => entry.value),
      sources: sourcesOf(observations.name_topics)
    }
  });

  for (const [key, entries] of slugGroups) {
    const [pageKind, routeKey] = key.split('/');
    const path = join(poolsDir, 'slug-pools', pageKind, `${routeKey}.json`);
    files.set(path, {
      path,
      def: 'slug-pool',
      arrayKey: 'slugs',
      itemSourced: false,
      label: `slug pool ${key}`,
      body: {
        _schema_version: '0.1.0',
        niche,
        page_kind: pageKind,
        route_key: routeKey,
        slugs: entries.map((entry) => entry.value),
        sources: sourcesOf(entries)
      }
    });
  }

  files.set(join(poolsDir, 'qa-questions.json'), {
    path: join(poolsDir, 'qa-questions.json'),
    def: 'qa-questions',
    arrayKey: 'questions',
    itemSourced: false,
    label: 'qa-questions.json',
    body: {
      _schema_version: '2.0.0',
      questions: observations.qa_questions.map(({ question, slug, group }) => ({ question, slug, group })),
      sources: sourcesOf(observations.qa_questions)
    }
  });

  files.set(join(poolsDir, 'qa-topics.json'), {
    path: join(poolsDir, 'qa-topics.json'),
    def: 'qa-topics',
    arrayKey: 'topics',
    itemSourced: false,
    label: 'qa-topics.json',
    body: {
      _schema_version: '0.1.0',
      niche,
      topics: observations.qa_topics.map((entry) => entry.value),
      sources: sourcesOf(observations.qa_topics)
    }
  });

  const geoFile = (
    dirName: string,
    def: 'neighborhoods' | 'qa-geo-scopes',
    arrayKey: 'neighborhoods' | 'scopes',
    groups: Map<string, GeoEntry[]>
  ): void => {
    for (const [geoKey, entries] of groups) {
      const path = join(poolsDir, dirName, `${geoKey}.json`);
      files.set(path, {
        path,
        def,
        arrayKey,
        itemSourced: true,
        label: `${dirName} ${geoKey}`,
        body: {
          _schema_version: '0.1.0',
          geography_key: geoKey,
          [arrayKey]: entries.map((entry) => entry.value),
          sources: sourcesOf(entries),
          item_sources: itemSourcesOf(entries, (entry) => entry.value) as unknown as JsonValue
        }
      });
    }
  };
  geoFile('neighborhoods', 'neighborhoods', 'neighborhoods', geoGroups(observations.neighborhoods));
  geoFile('qa-geo-scopes', 'qa-geo-scopes', 'scopes', geoGroups(observations.qa_geo_scopes));

  const records = checkedPageRecords([], observations.page_records, evidence);
  const recordsPath = join(poolsDir, 'page-records.json');
  files.set(recordsPath, {
    path: recordsPath,
    def: 'page-records',
    arrayKey: 'records',
    itemSourced: false,
    label: 'page-records.json',
    body: {
      _schema_version: '1.0.0',
      records: records as unknown as JsonValue,
      sources: sourcesOf(observations.page_records)
    }
  });

  files.set(join(outputDir, 'citations.json'), citationsPoolFile(outputDir, observations.citations));

  return files;
}

// The one citations.json body builder: fresh builds call it through
// buildFiles, the recorded build calls it for the accepted new entries.
function citationsPoolFile(outputDir: string, citations: CitationEntry[]): PoolFile {
  return {
    path: join(outputDir, 'citations.json'),
    def: 'citations',
    arrayKey: 'citations',
    itemSourced: true,
    label: 'citations.json',
    body: {
      _schema_version: '1.0.0',
      citations: citations.map((entry) => ({
        url: entry.url,
        title: entry.probe.fetched_title,
        ...(entry.publisher === undefined ? {} : { publisher: entry.publisher }),
        source_url: entry.url,
        observed_at: entry.observed_at
      })),
      sources: sourcesOf(citations.map((entry) => ({ source_url: entry.url }))),
      item_sources: itemSourcesOf(
        citations.map((entry) => ({ key: entry.url, source_url: entry.url, observed_at: entry.observed_at })),
        (entry) => entry.key
      ) as unknown as JsonValue
    }
  };
}

function checkPoolFile(file: PoolFile, code: 'POOLS_SCHEMA_INVALID' | 'FROZEN_POOLS_INVALID'): void {
  const halt = (rule: string): never => {
    throw new HaltError(code, `${file.label}: ${rule}`);
  };
  const validator = frozenValidators[file.def] as SchemaValidator;
  if (!validator(file.body)) halt(`${file.def} schema: ${ajv.errorsText(validator.errors)}`);

  const array = file.body[file.arrayKey] as unknown[];
  const lowered = array.map((item) =>
    typeof item === 'string' ? item.toLowerCase() : String((item as { url?: string }).url ?? JSON.stringify(item)).toLowerCase()
  );
  if (new Set(lowered).size !== lowered.length) halt('values are not unique case-insensitively');

  if (file.def === 'slug-pool') {
    const pageKind = file.body.page_kind as string;
    const routeKey = file.body.route_key as string;
    if (!(PAGE_KINDS as readonly string[]).includes(pageKind)) halt(`page_kind ${pageKind} is outside PAGE_KINDS`);
    if (routeKey !== 'default' && !(BRAND_ARCHETYPES as readonly string[]).includes(routeKey)) {
      halt(`route_key ${routeKey} is not default or a BRAND_ARCHETYPES entry`);
    }
    const slugs = file.body.slugs as string[];
    const badSlug = slugs.find((slug) => !SLUG_PATTERN.test(slug));
    if (badSlug !== undefined) halt(`slug ${badSlug} does not match ^[a-z0-9]+(-[a-z0-9]+)*$`);
  }

  if (file.def === 'qa-questions') {
    const questions = file.body.questions as unknown as QuestionRecord[];
    const badSlug = questions.find((record) => !SLUG_PATTERN.test(record.slug));
    if (badSlug !== undefined) halt(`question slug ${badSlug.slug} does not match ^[a-z0-9]+(-[a-z0-9]+)*$`);
    const loweredSlugs = questions.map((record) => record.slug.toLowerCase());
    if (new Set(loweredSlugs).size !== loweredSlugs.length) halt('question slugs are not unique case-insensitively');
  }

  if (file.def === 'page-records') {
    const slugs = (file.body.records as unknown as PageRecord[]).map((record) => record.slug.toLowerCase());
    if (new Set(slugs).size !== slugs.length) halt('record slugs are not unique case-insensitively');
  }

  const sources = file.body.sources;
  if (!Array.isArray(sources) || sources.length === 0) halt('sources array is empty');

  if (file.itemSourced) {
    const itemSources = file.body.item_sources as unknown as Record<string, ItemSource> | undefined;
    for (const item of array) {
      const value = typeof item === 'string' ? item : (item as CitationEntry).url;
      const source = itemSources?.[value] as ItemSource | undefined;
      if (source === undefined) {
        halt(`value ${value} has no item_sources entry`);
      } else if (typeof source.source_url !== 'string' || !source.source_url.startsWith('https://')) {
        halt(`value ${value} source_url is not https`);
      }
    }
  }
}

// The first blocking finding (an exact duplicate) halts; every other finding
// prints POOL_SMELL_EVIDENCE for the pool research session.
function assertPoolsSmellClean(files: PoolFile[], outputDir: string, evidence?: (line: string) => void): void {
  const bans = loadPoolSmellBans();
  for (const file of files) {
    const relpath = relative(outputDir, file.path);
    for (const group of poolCopyGroupsFromData(file.body)) {
      for (const reason of smellPoolValues(group.values, bans)) {
        if (isBlockingSmell(reason)) {
          throw new HaltError('POOL_SMELL_FAILED', relpath + ': ' + group.field + ': ' + reason);
        }
        evidence?.('POOL_SMELL_EVIDENCE ' + relpath + ': ' + group.field + ': ' + reason + '\n');
      }
    }
  }
}

function readPoolFile(path: string, expected: ExpectedFile): PoolFile {
  let doc: unknown;
  try {
    doc = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch (error) {
    throw new HaltError('FROZEN_POOLS_INVALID', `${expected.label}: cannot parse: ${(error as Error).message}`);
  }
  const arrayKeyByDef: Record<PoolFile['def'], PoolFile['arrayKey']> = {
    'name-topics': 'topics',
    'slug-pool': 'slugs',
    'qa-questions': 'questions',
    'qa-topics': 'topics',
    'neighborhoods': 'neighborhoods',
    'qa-geo-scopes': 'scopes',
    'page-records': 'records',
    'citations': 'citations'
  };
  return {
    path,
    def: expected.kind,
    arrayKey: arrayKeyByDef[expected.kind],
    itemSourced: expected.kind === 'neighborhoods' || expected.kind === 'qa-geo-scopes' || expected.kind === 'citations',
    label: expected.label,
    body: doc as JsonObject
  };
}

interface ParityGateArgs {
  mode: 'check' | 'build';
  configRaw: unknown;
  networkConfig: string;
  outputDir: string;
  artifactRoot: string;
  ledgerPath: string;
  pages: FitPageSource;
  stdout: (chunk: string) => void;
  // topic-stock-contract: the bound ownership the prospective draw honors.
  ownership?: TopicOwnership;
}

type EvidenceVerdict =
  | { kind: 'bound'; file: EligibilityFile }
  | { kind: 'missing' }
  | { kind: 'invalid'; message: string }
  | { kind: 'stale'; axis: FitAxis }
  | { kind: 'missing_words'; sites: string[] };

// dilutor-fit --check's verdict vocabulary: bound, or why the artifact is not.
// Plan source also passes the listed client-link sites: a bound file missing
// their words is missing_words, never bound.
function evidenceVerdict(path: string, expected: ExpectedFit, listed?: readonly ClientLinkSite[]): EvidenceVerdict {
  if (!existsSync(path)) return { kind: 'missing' };
  let file: EligibilityFile;
  try {
    file = loadDilutorEligibility(path);
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    return { kind: 'invalid', message: error.message };
  }
  const axis = staleAxis(file, expected);
  if (axis !== null) return { kind: 'stale', axis };
  if (listed !== undefined) {
    const sites = missingClientLinkWords(listed, file);
    if (sites.length > 0) return { kind: 'missing_words', sites };
  }
  return { kind: 'bound', file };
}

type FactsVerdict =
  | { kind: 'bound' }
  | { kind: 'missing' }
  | { kind: 'invalid'; message: string }
  | { kind: 'stale'; axis: 'config' | 'pages' | 'citations' | 'captures' };

// topic-facts --check's verdict vocabulary: bound, or why the artifact is not.
// The expected axes come from the producer's own bound input so the gate reads
// the same captures/citations/config/pages hashes the freeze wrote.
async function factsVerdict(path: string, args: ParityGateArgs): Promise<FactsVerdict> {
  if (!existsSync(path)) return { kind: 'missing' };
  let file: TopicFactsFile;
  try {
    file = loadTopicFacts(path);
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    return { kind: 'invalid', message: error.message };
  }
  const bound = await boundFactsInput(args.networkConfig, args.outputDir, args.ledgerPath, args.pages);
  const axis = factsStaleAxis(file, {
    configHash: bound.binding.config_sha256,
    pagesHash: bound.binding.pages_sha256,
    citationsSha256: bound.binding.citations_sha256,
    capturesSha256: bound.binding.captures_sha256
  });
  return axis === null ? { kind: 'bound' } : { kind: 'stale', axis };
}

// One line per failing observation, in plan order: run failures, then per site
// its independent failures, the first failed draw (or blocked) in config order.
function drawReport(preview: DrawPreview): string[] {
  const one = (code: string, detail: string): string => (detail === code ? code : `${code} ${detail}`);
  const lines = preview.run_failures.map((failure) => one(failure.code, failure.detail));
  for (const site of preview.sites) {
    for (const failure of site.independent_failures ?? []) {
      lines.push(`${site.site_id}: independent: ${one(failure.code, failure.detail)}`);
    }
    if (site.status === 'failed') {
      const failure = site.failure;
      lines.push([
        `${site.site_id}:`,
        failure === undefined ? 'DRAW_FAILED' : one(failure.code, failure.detail),
        failure?.page_kind === undefined ? '' : `page_kind ${failure.page_kind}`,
        failure?.need === undefined ? '' : `need ${failure.need}`,
        failure?.have === undefined ? '' : `have ${failure.have}`
      ].filter((part) => part.length > 0).join(' '));
    } else if (site.status === 'blocked') {
      lines.push(`${site.site_id}: blocked`);
    }
  }
  return lines;
}

// A bound artifact gates page by page like allocateEligibleDilutors; without
// one (build mode before the fit step) the only evaluable bound is per-page
// need against the whole citation supply — aggregate supply is not a bound
// because eligible URLs are reused across pages.
function shortageLines(preview: DrawPreview, verdict: EvidenceVerdict, citationCount: number): string[] {
  if (verdict.kind !== 'bound') {
    return preview.sites.flatMap((site) => (site.sitemap?.pages ?? []).flatMap((page) => {
      const need = site.dilutor_counts?.[page.slug] ?? 0;
      return need > citationCount
        ? [`${site.site_id}/${page.slug}: subject ${page.subject ?? page.display_title} need ${need} candidates ${citationCount}`]
        : [];
    }));
  }
  const eligible = eligibleBySlug(verdict.file);
  return preview.sites.flatMap((site) => (site.sitemap?.pages ?? []).flatMap((page) => {
    const need = site.dilutor_counts?.[page.slug] ?? 0;
    const have = eligible.get(`${site.site_id}/${page.slug}`)?.size ?? 0;
    return have < need
      ? [`${site.site_id}/${page.slug}: subject ${page.subject ?? page.display_title} need ${need} candidates ${have}`]
      : [];
  }));
}

// The binding a record over the frozen stock must carry, for the ownership step.
function ownershipBindingLine(seedHash: string, poolsDir: string): string {
  return `ownership binding: ${stableJsonForHash(frozenStockBinding(seedHash, poolsDir) as unknown as JsonValue)}\n`;
}

// Fails exactly when network-plan's draws would fail on the same pool bytes.
// The caller-stated fit page selection comes first (replan-fit-selection):
// 'plan' draws the pages network-plan will emit, 'recorded' keeps the
// recorded sitemaps; then the dilutor eligibility gate a fresh plan applies
// after its draws succeed.
async function parityGate(args: ParityGateArgs): Promise<number> {
  const configHashValue = configHash(args.configRaw);
  const ledger = existsSync(args.ledgerPath)
    ? (JSON.parse(readFileSync(args.ledgerPath, 'utf8')) as NetworkLedger)
    : null;
  const seedHash = drawSeedHash(ledger, configHashValue, args.ledgerPath);
  const rawConfig = args.configRaw as SatelliteNetworkConfig & {
    dilutor_count_range?: { min: number; max: number };
  };
  let preview: DrawPreview;
  try {
    preview = await selectFitSites({
      // D2: a config that never provisioned dilutors or overrides previews as
      // zero counts and no overrides, so no shortage is invented for it.
      config: {
        ...rawConfig,
        dilutor_count_range: rawConfig.dilutor_count_range ?? { min: 0, max: 0 },
        per_site_overrides: rawConfig.per_site_overrides ?? []
      } as Parameters<typeof selectFitSites>[0]['config'],
      config_hash: seedHash,
      artifact_root: args.artifactRoot,
      ledger,
      ...(args.ownership === undefined ? {} : { ownership: args.ownership })
    }, args.pages);
  } catch (error) {
    // network-about-titles: on --check a fresh site without a valid title is
    // a resume request for the title step, answered before the other verdicts.
    if (error instanceof AboutTitlesStop && args.mode === 'check') {
      args.stdout(error.code === 'ABOUT_TITLES_MISSING'
        ? error.sites.map((siteId) => `MISSING ${ABOUT_TITLES_FILENAME} ${siteId}\n`).join('')
        : `INVALID ${ABOUT_TITLES_FILENAME} ${error.detail}\n`);
      return 4;
    }
    // D5: on --check a not-live draw without a bound record is a resume
    // request for the ownership step, answered before the other verdicts.
    if (!(error instanceof TopicOwnershipStop) || args.mode !== 'check') throw error;
    const verdict = error.code === 'TOPIC_OWNERSHIP_MISSING' ? 'MISSING' : error.code === 'TOPIC_OWNERSHIP_STALE' ? 'STALE' : 'INVALID';
    args.stdout(`${verdict} ${TOPIC_OWNERSHIP_FILENAME}${verdict === 'MISSING' ? '' : ' ' + error.detail}\n`);
    args.stdout(ownershipBindingLine(seedHash, join(args.outputDir, 'pools')));
    return 4;
  }
  if (preview.status === 'uncertified') {
    throw new HaltError('POOL_DRAWS_UNCERTIFIED', preview.missing_inputs.join(', '));
  }
  const draws = drawReport(preview);
  if (draws.length > 0) throw new HaltError('POOL_DRAWS_FAILED', draws.join('\n'));

  const citationsBytes = readFileSync(join(args.artifactRoot, '00-network', 'citations.json'));
  const verdict = evidenceVerdict(join(args.outputDir, 'dilutor-eligibility.json'), {
    configHash: configHashValue,
    pagesHash: pagesHash(preview.sites),
    citationsSha256: sha256(citationsBytes)
  }, args.pages === 'plan' && args.mode === 'check' ? clientLinkSitesForPreview(args.configRaw, preview) : undefined);
  if (verdict.kind !== 'bound' && args.mode === 'check') {
    args.stdout(verdict.kind === 'missing'
      ? 'MISSING dilutor-eligibility.json\n'
      : verdict.kind === 'invalid' ? `INVALID ${verdict.message}\n`
        : verdict.kind === 'missing_words' ? `MISSING_WORDS ${verdict.sites.join(' ')}\n`
          : `STALE ${verdict.axis}\n`);
    return 4;
  }
  if (args.mode === 'check') {
    const facts = await factsVerdict(join(args.outputDir, 'topic-facts.json'), args);
    if (facts.kind !== 'bound') {
      args.stdout(facts.kind === 'missing'
        ? 'MISSING topic-facts.json\n'
        : facts.kind === 'invalid' ? `INVALID ${facts.message}\n` : `STALE ${facts.axis}\n`);
      return 4;
    }
  }
  const citationCount = (JSON.parse(citationsBytes.toString('utf8')) as { citations?: unknown[] }).citations?.length ?? 0;
  const shortages = shortageLines(preview, verdict, citationCount);
  if (shortages.length > 0) throw new HaltError('POOL_FIT_SHORTAGE', shortages.join('\n'));
  return 0;
}

async function runCheck(
  outputDir: string,
  expected: Map<string, ExpectedFile>,
  configRaw: unknown,
  networkConfig: string,
  ledgerPath: string,
  pages: FitPageSource,
  stdout: (chunk: string) => void
): Promise<number> {
  const poolsDir = join(outputDir, 'pools');
  const citationsPath = join(outputDir, 'citations.json');
  const poolsEmpty = !existsSync(poolsDir) ||
    readdirSync(poolsDir, { recursive: true }).every((entry) => !statSync(join(poolsDir, String(entry))).isFile());
  if (poolsEmpty && !existsSync(citationsPath)) {
    stdout('EMPTY\n');
    return 3;
  }
  const checked: PoolFile[] = [];
  for (const file of expected.values()) {
    if (!existsSync(file.path)) {
      throw new HaltError('FROZEN_POOLS_INVALID', `${file.label}: file missing`);
    }
    const poolFile = readPoolFile(file.path, file);
    checkPoolFile(poolFile, 'FROZEN_POOLS_INVALID');
    checked.push(poolFile);
    const array = poolFile.body[poolFile.arrayKey] as unknown[];
    if (array.length < file.need) {
      throw new HaltError(
        'FROZEN_POOLS_INVALID',
        `${file.label}: size ${array.length} below need ${file.need}`
      );
    }
  }
  assertPoolsSmellClean(checked, outputDir, stdout);
  const frozenCitations = checked.find((file) => file.def === 'citations');
  if (frozenCitations !== undefined && (frozenCitations.body.citations as unknown[]).length > 0) {
    assertNoProviderSiteCitations(frozenCitations, loadProviderSites(outputDir, configRaw), {
      networkId: (configRaw as NetworkConfig).network_id,
      networkConfig,
      outputDir,
      pages
    });
  }
  const gate = await parityGate({ mode: 'check', configRaw, networkConfig, outputDir, artifactRoot: dirname(outputDir), ledgerPath, pages, stdout });
  if (gate !== 0) return gate;
  stdout(`OK ${expected.size} files pass\n`);
  return 0;
}

// recorded-citation-refresh: once the ledger carries a completed
// network-plan entry the pool set is frozen by the plan; --check validates
// citations.json alone, then the fit/facts verdicts against the recorded
// pages. No EMPTY branch: the pre-plan signal does not apply, a missing
// file is FROZEN_POOLS_INVALID.
async function runRecordedCheck(
  outputDir: string,
  configRaw: unknown,
  networkConfig: string,
  ledgerPath: string,
  pages: FitPageSource,
  stdout: (chunk: string) => void
): Promise<number> {
  const citationsPath = join(outputDir, 'citations.json');
  const def: ExpectedFile = { path: citationsPath, need: 0, kind: 'citations', label: 'citations.json' };
  if (!existsSync(citationsPath)) {
    throw new HaltError('FROZEN_POOLS_INVALID', 'citations.json: file missing');
  }
  const poolFile = readPoolFile(citationsPath, def);
  checkPoolFile(poolFile, 'FROZEN_POOLS_INVALID');
  assertPoolsSmellClean([poolFile], outputDir, stdout);
  if ((poolFile.body.citations as unknown[]).length > 0) {
    assertNoProviderSiteCitations(poolFile, loadProviderSites(outputDir, configRaw), {
      networkId: (configRaw as NetworkConfig).network_id,
      networkConfig,
      outputDir,
      pages
    });
  }
  const gate = await parityGate({ mode: 'check', configRaw, networkConfig, outputDir, artifactRoot: dirname(outputDir), ledgerPath, pages, stdout });
  if (gate !== 0) return gate;
  stdout('OK 1 files pass\n');
  return 0;
}

// The recorded build appends accepted new citation observations to the
// frozen citations.json and writes nothing else: the plan owns every other
// pool file. Deduping against the frozen URLs happens before the probe
// gate, so re-observed frozen citations are skipped, never re-judged.
function runRecordedBuild(
  observations: ObservationsFile,
  outputDir: string,
  config: unknown,
  stdout: (chunk: string) => void
): number {
  const citationsPath = join(outputDir, 'citations.json');
  const merged = mergedCitations(observations, outputDir, loadProviderSites(outputDir, config), stdout);
  if (merged === null) {
    stdout('citations.json unchanged: no new citations\n');
    return 0;
  }
  const tmpPath = `${citationsPath}.tmp-${process.pid}`;
  writeFileSync(tmpPath, stableJsonForHash(merged.body as JsonValue), 'utf8');
  renameSync(tmpPath, citationsPath);
  stdout(`wrote ${citationsPath}\n`);
  return 0;
}

// The frozen citations.json with accepted new citation observations
// appended, checked. D5: provider-site entries leave both sides — the frozen
// list (url host only, frozen entries carry no probe) and the surviving fresh
// observations (url plus probe.final_url), one printed line per drop. Fresh
// observations dedupe against the ORIGINAL frozen URL set, so a re-observed
// dropped URL is skipped silently as a duplicate and the post-repair rebuild
// is idempotent. null only when nothing dropped from frozen and no fresh
// entry survives; otherwise the merged body is re-derived from the kept
// entries through the same derivation the fresh builder uses.
function mergedCitations(
  observations: ObservationsFile,
  outputDir: string,
  sites: readonly ProviderSite[],
  evidence?: (line: string) => void
): PoolFile | null {
  const citationsPath = join(outputDir, 'citations.json');
  const frozen = readPoolFile(citationsPath, { path: citationsPath, need: 0, kind: 'citations', label: 'citations.json' });
  checkPoolFile(frozen, 'FROZEN_POOLS_INVALID');
  const frozenEntries = frozen.body.citations as Array<{
    url: string; title: string; publisher?: string; source_url: string; observed_at: string
  }>;
  const frozenKept = dropProviderSiteEntries(frozenEntries, sites, evidence);
  const frozenUrls = new Set(frozenEntries.map((entry) => entry.url.toLowerCase()));
  const freshUnique = observations.citations.filter((entry) => !frozenUrls.has(entry.url.toLowerCase()));
  const fresh = dropProviderSiteEntries(freshUnique, sites, evidence);
  assertCitationsAccepted({ ...observations, citations: fresh }, evidence);
  if (frozenKept.length === frozenEntries.length && fresh.length === 0) return null;
  const entries = [
    ...frozenKept,
    ...fresh.map((entry) => ({
      url: entry.url,
      title: entry.probe.fetched_title,
      ...(entry.publisher === undefined ? {} : { publisher: entry.publisher }),
      source_url: entry.url,
      observed_at: entry.observed_at
    }))
  ];
  const merged: PoolFile = {
    ...frozen,
    body: {
      ...frozen.body,
      citations: entries as unknown as JsonValue[],
      sources: sourcesOf(entries),
      item_sources: itemSourcesOf(entries, (entry) => entry.url) as unknown as JsonValue
    }
  };
  checkPoolFile(merged, 'POOLS_SCHEMA_INVALID');
  assertPoolsSmellClean([merged], outputDir, evidence);
  return merged;
}

interface CliArgs {
  networkConfig: string;
  observations?: string;
  ownership?: string;
  aboutTitles?: string;
  outputDir: string;
  check: boolean;
  pages: FitPageSource;
}

const USAGE = 'usage: build-pools.ts --network-config <path> --output-dir <00-network path> [--observations <path>] [--ownership <path>] [--check] [--pages <plan|recorded>] | --about-titles <research path>\n';

function parseArgs(argv: string[]): CliArgs {
  const flags = new Map<string, string>();
  let check = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--check') {
      check = true;
      continue;
    }
    if (!arg.startsWith('--')) throw new Error(`unexpected argument: ${arg}`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`missing value for ${arg}`);
    flags.set(arg, value);
    index += 1;
  }
  for (const flag of ['--network-config', '--output-dir']) {
    if (!flags.has(flag)) throw new Error(`missing required flag ${flag}`);
  }
  if (flags.has('--about-titles') && (check || flags.has('--observations') || flags.has('--ownership'))) {
    throw new Error('--about-titles is a title freeze; it takes no --check, --observations or --ownership');
  }
  if (!check && !flags.has('--observations') && !flags.has('--about-titles')) throw new Error('missing required flag --observations');
  if (check && flags.has('--ownership')) throw new Error('--ownership is a build input; --check takes none');
  // replan-fit-selection: the fit page source is caller-stated; the default
  // keeps the recorded sitemaps (maintenance), --pages plan the prospective
  // draw (plan research).
  const pages = flags.get('--pages') ?? 'recorded';
  if (pages !== 'plan' && pages !== 'recorded') throw new Error('--pages must be plan or recorded');
  // provider-path-resolve: every present path flag resolves once here, so
  // the script reads the same inputs from any working directory and a
  // leading '..' escape is refused at parse.
  for (const flag of ['--network-config', '--observations', '--output-dir', '--ownership', '--about-titles']) {
    const value = flags.get(flag);
    if (value !== undefined) flags.set(flag, resolveRepoPathArg(flag, value));
  }
  return {
    networkConfig: flags.get('--network-config') ?? '',
    ...(flags.has('--observations') ? { observations: flags.get('--observations') ?? '' } : {}),
    ...(flags.has('--ownership') ? { ownership: flags.get('--ownership') ?? '' } : {}),
    ...(flags.has('--about-titles') ? { aboutTitles: flags.get('--about-titles') ?? '' } : {}),
    outputDir: flags.get('--output-dir') ?? '',
    check,
    pages
  };
}

const STOCK_NAMES = ['page-records.json', 'qa-topics.json', 'qa-questions.json'] as const;
type StockName = (typeof STOCK_NAMES)[number];
// A topic stock file as a write would leave it: its exact bytes and body.
interface StagedStockFile {
  bytes: string;
  body: JsonObject;
}
type StagedStock = Record<StockName, StagedStockFile>;

// The binding an ownership record over the staged stock must carry; equals
// frozenStockBinding once the staged bytes are written.
function stagedBinding(seedHash: string, stock: StagedStock): OwnershipBinding {
  return {
    config_sha256: seedHash,
    page_records_sha256: sha256(stock['page-records.json'].bytes),
    qa_topics_sha256: sha256(stock['qa-topics.json'].bytes),
    qa_questions_sha256: sha256(stock['qa-questions.json'].bytes)
  };
}

// Loads the --ownership input and binds it to the draw seed hash and the
// staged stock (the bytes the build is about to write), before any write.
function bindStagedOwnership(path: string, config: NetworkConfig, seedHash: string, stock: StagedStock): TopicOwnership {
  const records = stock['page-records.json'].body;
  const topics = stock['qa-topics.json'].body;
  const questions = stock['qa-questions.json'].body;
  return bindTopicOwnership(loadTopicOwnership(path), path, {
    binding: stagedBinding(seedHash, stock),
    siteIds: config.sites.map((site) => site.site_id),
    recordIds: (records.records as Array<{ record_id: string }>).map((entry) => entry.record_id),
    qaTopics: topics.topics as string[],
    questionSlugs: (questions.questions as Array<{ slug: string }>).map((entry) => entry.slug)
  });
}

function writeFileAtomic(path: string, bytes: string, stdout: (chunk: string) => void): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmpPath = `${path}.tmp-${process.pid}`;
  writeFileSync(tmpPath, bytes, 'utf8');
  renameSync(tmpPath, path);
  stdout(`wrote ${path}\n`);
}

// Runs the build-mode parity gate over candidate bytes (paths relative to the
// 00-network dir) materialized under a scratch artifact root, so the shared
// preview resolves the exact set a write would commit.
async function scratchGate(
  candidate: Map<string, string>,
  config: NetworkConfig,
  networkConfig: string,
  outputDir: string,
  ledgerPath: string,
  ownership: TopicOwnership,
  stdout: (chunk: string) => void
): Promise<number> {
  const scratch = mkdtempSync(join(tmpdir(), 'pool-parity-'));
  try {
    for (const [path, bytes] of candidate) {
      const target = join(scratch, '00-network', path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, bytes, 'utf8');
    }
    const titlesPath = join('pools', ABOUT_TITLES_FILENAME);
    if (!candidate.has(titlesPath) && existsSync(join(outputDir, titlesPath))) {
      mkdirSync(join(scratch, '00-network', 'pools'), { recursive: true });
      copyFileSync(join(outputDir, titlesPath), join(scratch, '00-network', titlesPath));
    }
    const providersPath = join(outputDir, 'providers.json');
    if (existsSync(providersPath)) copyFileSync(providersPath, join(scratch, '00-network', 'providers.json'));
    for (const site of config.sites) {
      for (const file of ['01-persona/persona.json', '03-ia/sitemap.json']) {
        const source = join(dirname(outputDir), site.site_id, file);
        if (existsSync(source)) {
          const target = join(scratch, site.site_id, file);
          mkdirSync(dirname(target), { recursive: true });
          copyFileSync(source, target);
        }
      }
    }
    return await parityGate({
      mode: 'build',
      configRaw: config,
      networkConfig,
      outputDir,
      artifactRoot: scratch,
      ledgerPath,
      pages: 'plan',
      stdout,
      ownership
    });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// One observation list split against the frozen ids: an entry whose id the
// stock already holds is kept as frozen, the rest append in source order.
function splitAdditions<T>(file: StockName, entries: T[], frozenIds: string[], idOf: (entry: T) => string): { additions: T[]; lines: string[] } {
  const known = new Set(frozenIds.map((id) => id.toLowerCase()));
  return {
    additions: entries.filter((entry) => !known.has(idOf(entry).toLowerCase())),
    lines: entries.map((entry) => `${known.has(idOf(entry).toLowerCase()) ? 'keep' : 'append'} ${file} ${idOf(entry)}\n`)
  };
}

// predeploy-topic-stock-refresh: a recorded, not-live network's --pages plan
// research appends sourced topical additions (page records, QA topics, QA
// questions) to the frozen stock; every other pool file stays as frozen. A
// plain build writes nothing and prints the candidate binding for the
// ownership step; an owned build writes the candidate stock, new citations
// and the ownership record only after the prospective draw fills (C).
async function runProspectiveBuild(
  observations: ObservationsFile,
  config: NetworkConfig,
  args: CliArgs,
  seedHash: string,
  ledgerPath: string,
  stdout: (chunk: string) => void
): Promise<number> {
  const poolsDir = join(args.outputDir, 'pools');
  const frozenBytes = Object.fromEntries(STOCK_NAMES.map((name) => [name, readFileSync(join(poolsDir, name), 'utf8')])) as Record<StockName, string>;
  const frozen = Object.fromEntries(STOCK_NAMES.map((name) => [name, JSON.parse(frozenBytes[name]) as JsonObject])) as Record<StockName, JsonObject>;
  const frozenRecords = frozen['page-records.json'].records as unknown as PageRecord[];
  const records = splitAdditions('page-records.json', observations.page_records,
    frozenRecords.flatMap((entry) => [entry.slug, entry.record_id]), (entry) => entry.slug);
  const topics = splitAdditions('qa-topics.json', observations.qa_topics, frozen['qa-topics.json'].topics as string[], (entry) => entry.value);
  const questions = splitAdditions('qa-questions.json', observations.qa_questions,
    (frozen['qa-questions.json'].questions as unknown as QuestionRecord[]).map((entry) => entry.slug), (entry) => entry.slug);

  const appended = (name: StockName, items: JsonValue[], sources: string[]): JsonObject | null => {
    const body = frozen[name];
    const key = name === 'page-records.json' ? 'records' : name === 'qa-topics.json' ? 'topics' : 'questions';
    return items.length === 0 ? null : {
      ...body,
      [key]: [...(body[key] as JsonValue[]), ...items],
      sources: [...new Set([...(body.sources as string[]), ...sources])]
    };
  };
  const changedBodies: Record<StockName, JsonObject | null> = {
    'page-records.json': records.additions.length === 0 ? null : {
      ...frozen['page-records.json'],
      records: checkedPageRecords(frozenRecords, records.additions, stdout) as unknown as JsonValue,
      sources: [...new Set([...(frozen['page-records.json'].sources as string[]), ...sourcesOf(records.additions)])]
    },
    'qa-topics.json': appended('qa-topics.json', topics.additions.map((entry) => entry.value), sourcesOf(topics.additions)),
    'qa-questions.json': appended('qa-questions.json',
      questions.additions.map(({ question, slug, group }) => ({ question, slug, group })), sourcesOf(questions.additions))
  };
  const changed: PoolFile[] = STOCK_NAMES.flatMap((name) => {
    const body = changedBodies[name];
    if (body === null) return [];
    const def = name === 'page-records.json' ? 'page-records' : name === 'qa-topics.json' ? 'qa-topics' : 'qa-questions';
    const arrayKey = name === 'page-records.json' ? 'records' : name === 'qa-topics.json' ? 'topics' : 'questions';
    return [{ path: join(poolsDir, name), def, arrayKey, itemSourced: false, label: name, body }];
  });
  for (const file of changed) checkPoolFile(file, 'POOLS_SCHEMA_INVALID');
  assertPoolsSmellClean(changed, args.outputDir, stdout);
  const stock = Object.fromEntries(STOCK_NAMES.map((name) => {
    const body = changedBodies[name];
    return [name, body === null ? { bytes: frozenBytes[name], body: frozen[name] } : { bytes: stableJsonForHash(body as JsonValue), body }];
  })) as StagedStock;
  // The forecast-era fixtures carry no citation observations; then the
  // frozen citations.json is neither read nor written. D7: the merge's
  // citations write lands before the ownership split — the plain build is
  // the operator repair command, so it writes the cleaned file.
  const citationsPath = join(args.outputDir, 'citations.json');
  const citations = observations.citations.length === 0
    ? null
    : mergedCitations(observations, args.outputDir, loadProviderSites(args.outputDir, config), stdout);
  if (citations !== null) writeFileAtomic(citationsPath, stableJsonForHash(citations.body as JsonValue), stdout);

  for (const line of [...records.lines, ...topics.lines, ...questions.lines]) stdout(line);
  if (args.ownership === undefined) {
    stdout(`ownership binding: ${stableJsonForHash(stagedBinding(seedHash, stock) as unknown as JsonValue)}\n`);
    return 0;
  }
  const ownership = bindStagedOwnership(args.ownership, config, seedHash, stock);
  const candidate = new Map<string, string>(readdirSync(poolsDir, { recursive: true })
    .map((entry) => join('pools', String(entry)))
    .filter((path) => statSync(join(args.outputDir, path)).isFile())
    .map((path) => [path, readFileSync(join(args.outputDir, path), 'utf8')]));
  if (existsSync(citationsPath)) candidate.set('citations.json', readFileSync(citationsPath, 'utf8'));
  for (const name of STOCK_NAMES) candidate.set(join('pools', name), stock[name].bytes);
  if (citations !== null) candidate.set('citations.json', stableJsonForHash(citations.body as JsonValue));
  const gate = await scratchGate(candidate, config, args.networkConfig, args.outputDir, ledgerPath, ownership, stdout);
  if (gate !== 0) return gate;

  for (const file of changed) writeFileAtomic(file.path, stock[basename(file.path) as StockName].bytes, stdout);
  writeFileAtomic(join(poolsDir, TOPIC_OWNERSHIP_FILENAME), stableJsonForHash(ownership as unknown as JsonValue), stdout);
  return 0;
}

// network-about-titles: freezes pools/about-titles.json from the research
// input. A frozen title carries over byte-identical (keep); a new site's
// title appends. The merged titles are judged against the persona titles of
// the sites that do not draw fresh. No preview and no draw gate run, so the
// freeze works before topic ownership and on live networks.
async function runAboutTitlesFreeze(
  researchPath: string,
  config: NetworkConfig,
  outputDir: string,
  seedHash: string,
  ledger: NetworkLedger | null,
  stdout: (chunk: string) => void
): Promise<number> {
  const frozenPath = join(outputDir, 'pools', ABOUT_TITLES_FILENAME);
  const frozen = existsSync(frozenPath) ? loadAboutTitles(frozenPath, outputDir).titles : {};
  const rawConfig = config as unknown as SatelliteNetworkConfig & { dilutor_count_range?: { min: number; max: number } };
  const scope = await aboutTitleScope({
    config: {
      ...rawConfig,
      dilutor_count_range: rawConfig.dilutor_count_range ?? { min: 0, max: 0 },
      per_site_overrides: rawConfig.per_site_overrides ?? []
    } as Parameters<typeof aboutTitleScope>[0]['config'],
    config_hash: seedHash,
    artifact_root: dirname(outputDir),
    ledger
  });
  if (scope.missing_inputs.length > 0) throw new HaltError('ABOUT_TITLES_SCOPE_UNCERTIFIED', scope.missing_inputs.join(', '));
  const configSiteIds = config.sites.map((site) => site.site_id);
  assertAboutTitlesValid(frozenPath, frozen, configSiteIds, scope.held, outputDir);

  const research = loadAboutTitles(researchPath, outputDir).titles;
  const merged = { ...research, ...frozen };
  assertAboutTitlesValid(researchPath, merged, configSiteIds, scope.held, outputDir);
  for (const siteId of Object.keys(research)) stdout(`${Object.hasOwn(frozen, siteId) ? 'keep' : 'append'} ${ABOUT_TITLES_FILENAME} ${siteId}\n`);
  writeFileAtomic(frozenPath, stableJsonForHash({ titles: merged }), stdout);
  return 0;
}

function readJsonFile(path: string): unknown {
  if (!existsSync(path)) {
    throw new HaltError('POOLS_SCHEMA_INVALID', `input file not found: ${path}`);
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch (error) {
    throw new HaltError('POOLS_SCHEMA_INVALID', `cannot parse ${path}: ${(error as Error).message}`);
  }
}

export async function main(
  argv: string[],
  stdout: (chunk: string) => void,
  stderr: (chunk: string) => void
): Promise<number> {
  let args: CliArgs;
  try {
    args = parseArgs(argv);
  } catch (error) {
    if ((error as Error).message.startsWith('HALT: ')) {
      stderr((error as Error).message + '\n');
      return 1;
    }
    stderr(USAGE);
    stderr(`error: ${(error as Error).message}`);
    return 2;
  }
  try {
    const config = readJsonFile(args.networkConfig);
    validateConfig(config);
    const ledgerPath = join(dirname(args.networkConfig), 'ledger.json');
    const preLedger = existsSync(ledgerPath)
      ? (JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger)
      : null;
    const seedHash = drawSeedHash(preLedger, configHash(config), ledgerPath);
    if (args.aboutTitles !== undefined) {
      return await runAboutTitlesFreeze(args.aboutTitles, config, args.outputDir, seedHash, preLedger, stdout);
    }
    const recorded = isPlanRecorded(preLedger);
    const plans = recorded ? [] : planSites(config, seedHash);
    const expected = recorded ? new Map<string, ExpectedFile>() : expectedFiles(args.outputDir, plans);

    if (args.check) {
      return recorded
        ? await runRecordedCheck(args.outputDir, config, args.networkConfig, ledgerPath, args.pages, stdout)
        : await runCheck(args.outputDir, expected, config, args.networkConfig, ledgerPath, args.pages, stdout);
    }

    const observations = readJsonFile(args.observations ?? '');
    validateObservations(observations);
    if (observations.choices !== undefined) {
      stdout(`POOLS_EVIDENCE decisions recorded: ${observations.choices.length}\n`);
    }
    if (observations.network_id !== config.network_id) {
      schemaInvalid(`observations network_id ${observations.network_id} does not match config ${config.network_id}`);
    }
    checkObservationsNonEmpty(observations);
    // B7: the planned-network arm splits on the shared live test, never on
    // a missing ownership file; live networks and maintenance stay
    // citations-only.
    if (recorded && args.pages === 'plan' &&
      !(await networkLiveStatus(config.network_id, config, preLedger as NetworkLedger, dirname(args.outputDir))).live) {
      return await runProspectiveBuild(observations, config, args, seedHash, ledgerPath, stdout);
    }
    if (recorded) {
      if (args.ownership !== undefined) {
        throw new HaltError('TOPIC_OWNERSHIP_INVALID', `${args.ownership}: the plan froze pools/; ownership is accepted only before the plan is recorded`);
      }
      return runRecordedBuild(observations, args.outputDir, config, stdout);
    }
    // provider-site-citations D4: the fresh build drops provider-site and
    // client-site citations before the probe gates; dropped entries never
    // face them. A drop emptying the list reaches the empty-sources halt in
    // checkPoolFile with the drop lines already printed.
    observations.citations = dropProviderSiteEntries(observations.citations, loadProviderSites(args.outputDir, config), stdout);
    assertCitationsAccepted(observations, stdout);
    const files = buildFiles(observations, args.outputDir, config.client.industry, stdout);

    for (const file of files.values()) {
      checkPoolFile(file, 'POOLS_SCHEMA_INVALID');
    }
    for (const file of expected.values()) {
      const built = files.get(file.path);
      if (built === undefined) {
        throw new HaltError('POOL_COUNT_INSUFFICIENT', `${file.label}: have 0 need ${file.need}`);
      }
      const size = (built.body[built.arrayKey] as unknown[]).length;
      if (size < file.need) {
        throw new HaltError('POOL_COUNT_INSUFFICIENT', `${file.label}: have ${size} need ${file.need}`);
      }
    }

    assertPoolsSmellClean([...files.values()], args.outputDir, stdout);
    // buildFiles always stages the three stock files.
    const staged = Object.fromEntries(STOCK_NAMES.map((name) => {
      const body = (files.get(join(args.outputDir, 'pools', name)) as PoolFile).body;
      return [name, { bytes: stableJsonForHash(body as JsonValue), body }];
    })) as StagedStock;
    const ownership = args.ownership === undefined ? undefined : bindStagedOwnership(args.ownership, config, seedHash, staged);

    // Parity gate, with --ownership only (a plain build is a stock freeze
    // the ownership step judges next). The build-mode gate certifies the
    // prospective draw the plan will emit.
    if (ownership !== undefined) {
      const candidate = new Map([...files.values()].map((file) => [relative(args.outputDir, file.path), stableJsonForHash(file.body as JsonValue)]));
      const gate = await scratchGate(candidate, config, args.networkConfig, args.outputDir, ledgerPath, ownership, stdout);
      if (gate !== 0) return gate;
    }

    mkdirSync(args.outputDir, { recursive: true });
    for (const file of files.values()) {
      mkdirSync(dirname(file.path), { recursive: true });
      const tmpPath = `${file.path}.tmp-${process.pid}`;
      writeFileSync(tmpPath, stableJsonForHash(file.body as JsonValue), 'utf8');
      renameSync(tmpPath, file.path);
      stdout(`wrote ${file.path}\n`);
    }
    if (ownership !== undefined) {
      const ownershipPath = join(args.outputDir, 'pools', TOPIC_OWNERSHIP_FILENAME);
      const tmpPath = `${ownershipPath}.tmp-${process.pid}`;
      writeFileSync(tmpPath, stableJsonForHash(ownership as unknown as JsonValue), 'utf8');
      renameSync(tmpPath, ownershipPath);
      stdout(`wrote ${ownershipPath}\n`);
    } else {
      stdout(ownershipBindingLine(seedHash, join(args.outputDir, 'pools')));
    }
    return 0;
  } catch (error) {
    if (error instanceof HaltError) {
      stderr(`HALT: ${error.code}: ${error.detail}\n`);
      return 1;
    }
    if (error instanceof ArtifactLoadStop) {
      stderr(`HALT: ${error.message}\n`);
      return 1;
    }
    if (error instanceof Error && error.message.startsWith('HALT: ')) {
      stderr(error.message + '\n');
      return 1;
    }
    throw error;
  }
}

if (import.meta.main) {
  process.exit(await main(
    Bun.argv.slice(2),
    (chunk) => process.stdout.write(chunk),
    (chunk) => process.stderr.write(chunk)
  ));
}
