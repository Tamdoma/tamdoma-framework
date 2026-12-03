#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { checkProviderRanking, compareRanked } from '../../_shared/libraries/provider-ranking';
import { resolveRepoPathArg } from './path-args';

declare const Bun: { argv: string[] };

type JsonScalar = string | number | boolean | null;
type JsonValue = JsonScalar | JsonValue[] | { [key: string]: JsonValue };

export interface Sourced<T> {
  value: T;
  source_url: string;
  observed_at: string;
}

export interface Fact {
  claim: string;
  source_url: string;
  observed_at: string;
}

export interface MapsRead {
  url: string;
  observed_at: string;
  outcome: 'profile' | 'no_listing';
}

export interface Provider {
  name: string;
  maps_read?: MapsRead | null;
  website: Sourced<string>;
  city: Sourced<string>;
  google_rating: Sourced<number> | null;
  google_review_count: Sourced<number> | null;
  google_business_profile: Sourced<string> | null;
  facts: Fact[];
}

export interface Observation extends Provider {
  target_city: string;
}

export interface ObservationsFile {
  network_id: string;
  observations: Observation[];
}

export interface Evidence {
  provider: string;
  value: number;
  source_url: string;
  observed_at: string;
}

export interface Ranking {
  criterion: string;
  label: string;
  direction: 'desc' | 'asc';
  evidence: Evidence[];
  order: string[];
}

export interface Geography {
  target_city: string;
  providers: Provider[];
  ranking: Ranking;
}

export interface ProvidersFile {
  _schema_version: '1.0.0';
  network_id: string;
  active: boolean;
  client: { name: string; website: string };
  geographies: Geography[];
}

export interface NetworkConfig {
  network_id: string;
  client: { name: string; primary_site: string };
  sites: Array<{ site_type: string; target_city: string }>;
}

export interface OperatorRanking {
  criterion: string;
  label: string;
  direction: 'desc' | 'asc';
  evidence: Evidence[];
}

export interface BuildOptions {
  minProviders?: number;
  operatorRanking?: OperatorRanking;
  excluded?: readonly ExcludedProvider[];
}

export interface ExcludedProvider {
  domain?: string;
  name?: string;
  reason?: string;
}

export interface ExclusionDrop {
  target_city: string;
  name: string;
  website: string;
  entry: ExcludedProvider;
}

export class HaltError extends Error {
  readonly code: string;
  readonly detail: string;
  readonly table?: string;

  constructor(code: string, detail: string, table?: string) {
    super(`${code}: ${detail}`);
    this.name = 'HaltError';
    this.code = code;
    this.detail = detail;
    this.table = table;
  }
}

const scriptDir = import.meta.dir;
const schemasDir = join(scriptDir, '..', 'schemas');
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateObservationsSchema = ajv.compile(
  JSON.parse(readFileSync(join(schemasDir, 'provider-observations.schema.json'), 'utf8')) as object
);
const validateProvidersSchema = ajv.compile(
  JSON.parse(readFileSync(join(schemasDir, 'providers.schema.json'), 'utf8')) as object
);
const validateExclusionSchema = ajv.compile(
  JSON.parse(readFileSync(join(schemasDir, 'excluded-providers.schema.json'), 'utf8')) as object
);

function schemaInvalid(detail: string): never {
  throw new HaltError('PROVIDERS_SCHEMA_INVALID', detail);
}

const GBP_PLACE_PATTERN = /^https:\/\/www\.google\.com\/maps\/place\/\S+/;
const GBP_SEARCH_PATTERN = /^https:\/\/www\.google\.com\/maps\/search\/\?(\S+)$/;

// Plan D9: a non-null google_business_profile is a resolved Google Maps profile
// URL, either a /maps/place/ path or a /maps/search/? link carrying api=1 plus
// nonempty query and query_place_id params.
function gbpUrlInvalid(value: string): boolean {
  if (GBP_PLACE_PATTERN.test(value)) return false;
  const params = GBP_SEARCH_PATTERN.exec(value);
  if (params === null) return true;
  const search = new URLSearchParams(params[1]);
  return search.get('api') !== '1' || !search.get('query') || !search.get('query_place_id');
}

function assertGbpValid(providers: readonly Provider[], cause: string): void {
  for (const provider of providers) {
    const gbp = provider.google_business_profile;
    if (gbp !== null && gbpUrlInvalid(gbp.value)) {
      throw new HaltError('PROVIDERS_GBP_INVALID', `${cause}: ${provider.name}: google_business_profile ${gbp.value}`);
    }
  }
}

// Plan D1: a profile read binds the observation's non-null Google fields to
// the read URL; a no_listing read binds them all to null.
function assertMapsReadConsistent(provider: Provider, cause: string): void {
  const read = provider.maps_read;
  if (read === undefined || read === null) return;
  const fail = (field: string, reason: string): never => {
    throw new HaltError('PROVIDER_MAPS_READ_INVALID', `${cause}: ${provider.name}: ${field} ${reason}`);
  };
  if (read.outcome === 'no_listing') {
    const fields: Array<[string, unknown]> = [
      ['google_rating', provider.google_rating],
      ['google_review_count', provider.google_review_count],
      ['google_business_profile', provider.google_business_profile]
    ];
    const violations = fields.filter(([, field]) => field !== null);
    if (violations.length > 0) {
      fail(violations.map(([name]) => name).join(', '), 'non-null under no_listing outcome');
    }
    return;
  }
  if (gbpUrlInvalid(read.url)) fail('maps_read', `url ${read.url} is not an accepted GBP form`);
  const gbp = provider.google_business_profile
    ?? fail('google_business_profile', 'null under profile outcome');
  if (gbp.value !== read.url) fail('google_business_profile', `value ${gbp.value} != read url ${read.url}`);
  if (gbp.source_url !== read.url) fail('google_business_profile', `source_url ${gbp.source_url} != read url ${read.url}`);
  const fields: Array<[string, Sourced<string> | Sourced<number> | null]> = [
    ['google_rating', provider.google_rating],
    ['google_review_count', provider.google_review_count]
  ];
  for (const [name, field] of fields) {
    if (field !== null && field.source_url !== read.url) {
      fail(name, `source_url ${field.source_url} != read url ${read.url}`);
    }
  }
  const count = provider.google_review_count
    ?? fail('google_review_count', 'null under profile outcome');
  if (provider.google_rating === null && count.value !== 0) {
    fail('google_rating', `null under profile outcome with review count ${count.value}`);
  }
}

// Plan D2/D8: assertGbpValid runs before the read check so an invalid GBP
// value keeps its PROVIDERS_GBP_INVALID contract; a profile read whose url
// is outside the GBP form reports PROVIDER_MAPS_READ_INVALID through the
// consistency check below (a malformed record), regardless of order.
function assertMapsReads(observations: readonly Observation[], reviewCities: readonly string[]): void {
  const cities = new Set(reviewCities);
  for (const observation of observations) {
    if (!cities.has(observation.target_city)) continue;
    if (observation.maps_read === undefined || observation.maps_read === null) {
      throw new HaltError(
        'PROVIDER_MAPS_READ_MISSING',
        `${observation.target_city}: ${observation.name}: maps_read absent`
      );
    }
    assertMapsReadConsistent(observation, observation.target_city);
  }
}

function reviewCitiesOf(config: NetworkConfig): string[] {
  return [...new Set(
    config.sites.filter((s) => s.site_type === 'review_or_comparison').map((s) => s.target_city)
  )];
}

export function validateObservations(doc: unknown): asserts doc is ObservationsFile {
  if (!validateObservationsSchema(doc)) {
    schemaInvalid(`provider-observations schema: ${ajv.errorsText(validateObservationsSchema.errors)}`);
  }
}

export function validateProviders(doc: unknown): asserts doc is ProvidersFile {
  if (!validateProvidersSchema(doc)) {
    schemaInvalid(`providers schema: ${ajv.errorsText(validateProvidersSchema.errors)}`);
  }
  const file = doc as ProvidersFile;
  for (const geography of file.geographies) {
    assertGbpValid(geography.providers, geography.target_city);
    for (const provider of geography.providers) {
      assertMapsReadConsistent(provider, geography.target_city);
    }
    const names = geography.providers.map((p) => p.name);
    const lowered = names.map((n) => n.toLowerCase());
    const clients = names.filter((n) => n === file.client.name);
    if (clients.length !== 1) {
      schemaInvalid(`${geography.target_city}: expected exactly one provider named ${file.client.name}, found ${clients.length}`);
    }
    if (new Set(lowered).size !== names.length) {
      schemaInvalid(`${geography.target_city}: provider names are not unique case-insensitively`);
    }
    const order = geography.ranking.order;
    if (new Set(order.map((n) => n.toLowerCase())).size !== order.length) {
      schemaInvalid(`${geography.target_city}: ranking.order has duplicates`);
    }
    if ([...order].sort().join('\n') !== [...names].sort().join('\n')) {
      schemaInvalid(`${geography.target_city}: ranking.order is not a permutation of provider names`);
    }
    const violation = checkProviderRanking(geography.providers, geography.ranking);
    if (violation !== null) schemaInvalid(`${geography.target_city}: ${violation}`);
  }
}

function validateConfig(doc: unknown): asserts doc is NetworkConfig {
  const config = doc as Partial<NetworkConfig> | null;
  if (config === null || typeof config !== 'object') {
    schemaInvalid('network config is not an object');
  }
  if (typeof config.network_id !== 'string' || config.network_id.length === 0) {
    schemaInvalid('network config missing network_id');
  }
  if (typeof config.client?.name !== 'string' || config.client.name.length === 0) {
    schemaInvalid('network config missing client.name');
  }
  if (typeof config.client.primary_site !== 'string' || config.client.primary_site.length === 0) {
    schemaInvalid('network config missing client.primary_site');
  }
  if (!Array.isArray(config.sites)) {
    schemaInvalid('network config missing sites array');
  }
  for (const site of config.sites) {
    if (typeof site?.site_type !== 'string' || typeof site?.target_city !== 'string') {
      schemaInvalid('network config site missing site_type or target_city');
    }
  }
}

function comparisonTable(criterion: string, sorted: Evidence[]): string {
  const lines = [
    `provider | ${criterion}`,
    `--- | ---`,
    ...sorted.map((entry) => `${entry.provider} | ${entry.value}`)
  ];
  return lines.join('\n');
}

function rankGeography(
  city: string,
  providers: Provider[],
  clientName: string,
  operatorRanking: OperatorRanking | undefined
): Ranking {
  if (operatorRanking !== undefined) {
    return rankWithOverride(city, providers, clientName, operatorRanking);
  }
  const usable = providers.filter((p) => p.google_rating !== null);
  const nullTail = providers
    .filter((p) => p.google_rating === null)
    .map((p) => p.name)
    .sort((a, b) => a.localeCompare(b));
  const secondary = (provider: string): number => {
    const count = providers.find((p) => p.name === provider)?.google_review_count;
    return count === null || count === undefined ? Number.NEGATIVE_INFINITY : count.value;
  };
  const sorted = [...usable].sort((a, b) =>
    compareRanked(
      { provider: a.name, value: a.google_rating?.value ?? 0 },
      { provider: b.name, value: b.google_rating?.value ?? 0 },
      'desc',
      secondary
    )
  );
  const client = providers.find((p) => p.name === clientName);
  const clientRating = client?.google_rating;
  const evidence: Evidence[] = sorted.map((p) => ({
    provider: p.name,
    value: p.google_rating?.value ?? 0,
    source_url: p.google_rating?.source_url ?? '',
    observed_at: p.google_rating?.observed_at ?? ''
  }));
  if (clientRating === null || clientRating === undefined) {
    throw new HaltError(
      'CLIENT_NOT_RANKABLE',
      `${city}: client ${clientName} has no google_rating value under criterion google_rating`,
      comparisonTable('google_rating', evidence)
    );
  }
  return {
    criterion: 'google_rating',
    label: 'Google rating',
    direction: 'desc',
    evidence,
    order: [...sorted.map((p) => p.name), ...nullTail]
  };
}

function rankWithOverride(
  city: string,
  providers: Provider[],
  clientName: string,
  operatorRanking: OperatorRanking
): Ranking {
  const ranking = operatorRanking as unknown;
  if (
    ranking === null ||
    typeof ranking !== 'object' ||
    !Array.isArray((ranking as OperatorRanking).evidence) ||
    (ranking as OperatorRanking).evidence.some((entry) => entry === null || typeof entry !== 'object') ||
    ((ranking as OperatorRanking).direction !== 'desc' && (ranking as OperatorRanking).direction !== 'asc')
  ) {
    schemaInvalid('operator_ranking must be an object with an evidence array of objects and direction desc or asc');
  }
  const names = providers.map((p) => p.name);
  const cityEvidence = operatorRanking.evidence.filter((entry) => names.includes(entry.provider));
  const byProvider = new Map<string, Evidence>();
  for (const entry of cityEvidence) {
    if (byProvider.has(entry.provider)) {
      schemaInvalid(`${city}: operator_ranking duplicate evidence for ${entry.provider}`);
    }
    byProvider.set(entry.provider, entry);
  }
  const missing = names.filter((n) => !byProvider.has(n));
  const sorted = [...cityEvidence].sort((a, b) => compareRanked(a, b, operatorRanking.direction, () => 0));
  const clientEntry = byProvider.get(clientName);
  const table = comparisonTable(operatorRanking.criterion, sorted);
  if (missing.length > 0) {
    throw new HaltError(
      'CLIENT_NOT_RANKABLE',
      `${city}: operator_ranking missing evidence for ${missing.join(', ')}`,
      table
    );
  }
  if (clientEntry === undefined || typeof clientEntry.value !== 'number') {
    throw new HaltError(
      'CLIENT_NOT_RANKABLE',
      `${city}: client ${clientName} has no value under criterion ${operatorRanking.criterion}`,
      table
    );
  }
  return {
    criterion: operatorRanking.criterion,
    label: operatorRanking.label,
    direction: operatorRanking.direction,
    evidence: sorted,
    order: sorted.map((e) => e.provider)
  };
}

// Plan D1: the list lives at the satellite-network root, one level above the
// <network_id>/satellite-network-config.json folder; any other layout has none.
export function exclusionListPath(configPath: string, config: NetworkConfig): string | null {
  const configDir: string = dirname(configPath);
  return basename(configPath) === 'satellite-network-config.json' && basename(configDir) === config.network_id
    ? join(dirname(configDir), 'excluded-providers.json')
    : null;
}

// provider-site-citations D1: host-or-subdomain matching on HOST strings
// (never URLs; callers extract hostnames with new URL(value).hostname).
// Both sides normalize once: lowercase, one trailing dot stripped, one
// leading www. stripped. A match is equality or the candidate ending at a
// dot boundary of the site host.
export function normalizeHost(host: string): string {
  const lowered: string = host.toLowerCase();
  const undotted: string = lowered.endsWith('.') ? lowered.slice(0, -1) : lowered;
  return undotted.startsWith('www.') ? undotted.slice(4) : undotted;
}

export function hostOrSubdomainOf(candidateHost: string, siteHost: string): boolean {
  const candidate: string = normalizeHost(candidateHost);
  const site: string = normalizeHost(siteHost);
  return candidate === site || candidate.endsWith('.' + site);
}

// Plan D3: domain entries match the host or any subdomain of it; name entries
// match whitespace- and case-normalized names exactly.
function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function matchField(entry: ExcludedProvider, name: string, website: string): 'domain' | 'name' | null {
  if (entry.domain !== undefined && hostOrSubdomainOf(new URL(website).hostname, entry.domain)) return 'domain';
  if (entry.name !== undefined && normalizeName(entry.name) === normalizeName(name)) return 'name';
  return null;
}

function assertParsable(value: string, detail: string): void {
  if (!URL.canParse(value)) schemaInvalid(detail);
}

// Plan D4/D5/D6: halts on a client match or an unparsable website (only when a
// domain entry needs hosts), then returns one drop per matching observation.
export function excludedObservations(observations: unknown, config: unknown, opts: BuildOptions): ExclusionDrop[] {
  validateObservations(observations);
  validateConfig(config);
  const excluded: readonly ExcludedProvider[] = opts.excluded ?? [];
  if (excluded.some((entry) => entry.domain !== undefined)) {
    assertParsable(
      config.client.primary_site,
      `client ${config.client.name}: primary_site ${config.client.primary_site} does not parse as a URL`
    );
    for (const o of observations.observations) {
      assertParsable(o.website.value, `${o.target_city}: ${o.name}: website ${o.website.value} does not parse as a URL`);
    }
  }
  for (const entry of excluded) {
    if (matchField(entry, config.client.name, config.client.primary_site) !== null) {
      throw new HaltError('EXCLUDED_PROVIDER_IS_CLIENT', `entry ${JSON.stringify(entry)} matches client ${config.client.name}`);
    }
  }
  return observations.observations.flatMap((o): ExclusionDrop[] => {
    const entry: ExcludedProvider | undefined = firstMatch(excluded, o);
    return entry === undefined ? [] : [{ target_city: o.target_city, name: o.name, website: o.website.value, entry }];
  });
}

function firstMatch(excluded: readonly ExcludedProvider[], o: Observation): ExcludedProvider | undefined {
  return excluded.find((e) => matchField(e, o.name, o.website.value) !== null);
}

// Call only after excludedObservations has passed for the same inputs.
function keptObservations(observations: ObservationsFile, excluded: readonly ExcludedProvider[]): Observation[] {
  return observations.observations.filter((o) => firstMatch(excluded, o) === undefined);
}

// Plan D7: the first review city whose kept provider count is below
// min_providers, with how many of its observations the list dropped.
function shortCity(
  observations: unknown,
  config: unknown,
  opts: BuildOptions
): { city: string; found: number; excluded: number } | null {
  const drops: ExclusionDrop[] = excludedObservations(observations, config, opts);
  const minProviders: number | undefined = opts.minProviders;
  if (minProviders === undefined) return null;
  const kept: Observation[] = keptObservations(observations as ObservationsFile, opts.excluded ?? []);
  const counts = reviewCitiesOf(config as NetworkConfig).map((city) => ({
    city,
    found: kept.filter((o) => o.target_city === city).length,
    excluded: drops.filter((d) => d.target_city === city).length
  }));
  return counts.find((c) => c.found < minProviders) ?? null;
}

export function buildProviders(observations: unknown, config: unknown, opts: BuildOptions): ProvidersFile {
  validateObservations(observations);
  validateConfig(config);
  if (opts.operatorRanking !== undefined) {
    const label = (opts.operatorRanking as { label?: unknown } | null)?.label;
    if (typeof label !== 'string' || label.trim().length === 0) {
      schemaInvalid('operator_ranking missing nonblank label');
    }
  }
  excludedObservations(observations, config, opts);
  const reviewCities = reviewCitiesOf(config);
  assertGbpValid(observations.observations, 'observation');
  assertMapsReads(observations.observations, reviewCities);
  const clientName = config.client.name;
  const file: ProvidersFile = {
    _schema_version: '1.0.0',
    network_id: config.network_id,
    active: reviewCities.length > 0,
    client: { name: clientName, website: config.client.primary_site },
    geographies: []
  };
  if (reviewCities.length === 0) {
    validateProviders(file);
    return file;
  }
  const byCity = new Map<string, Observation[]>();
  for (const city of reviewCities) byCity.set(city, []);
  for (const observation of keptObservations(observations, opts.excluded ?? [])) {
    byCity.get(observation.target_city)?.push(observation);
  }
  const short = shortCity(observations, config, opts);
  if (short !== null) {
    const excludedNote: string = short.excluded > 0 ? ` (${short.excluded} excluded by excluded-providers.json)` : '';
    throw new HaltError(
      'PROVIDER_SEARCH_INSUFFICIENT',
      `${short.city}: ${short.found} providers found, below min_providers ${opts.minProviders}${excludedNote}`
    );
  }
  file.geographies = reviewCities.map((city) => {
    const cityObservations = byCity.get(city) ?? [];
    const clients = cityObservations.filter((o) => o.name === clientName);
    if (clients.length !== 1) {
      schemaInvalid(`${city}: expected exactly one observation named ${clientName}, found ${clients.length}`);
    }
    const lowered = cityObservations.map((o) => o.name.toLowerCase());
    if (new Set(lowered).size !== lowered.length) {
      schemaInvalid(`${city}: observation names are not unique case-insensitively`);
    }
    const providers: Provider[] = cityObservations.map(({ target_city: _targetCity, ...provider }) => provider);
    return {
      target_city: city,
      providers,
      ranking: rankGeography(city, providers, clientName, opts.operatorRanking)
    };
  });
  validateProviders(file);
  return file;
}

interface CliArgs {
  networkConfig: string;
  observations: string;
  outputDir: string;
  minProviders?: number;
  check: boolean;
  operatorRanking?: string;
}

function parseArgs(argv: string[]): CliArgs {
  const flags = new Map<string, string>();
  let check = false;
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (!flag.startsWith('--')) throw new Error(`unexpected argument: ${flag}`);
    if (flag === '--check') {
      check = true;
      continue;
    }
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`missing value for ${flag}`);
    flags.set(flag, value);
    index += 1;
  }
  const required = check
    ? ['--network-config', '--output-dir']
    : ['--network-config', '--observations', '--output-dir'];
  for (const flag of required) {
    if (!flags.has(flag)) throw new Error(`missing required flag ${flag}`);
  }
  const minProviders = flags.has('--min-providers') ? Number(flags.get('--min-providers')) : undefined;
  if (minProviders !== undefined && (!Number.isInteger(minProviders) || minProviders < 1)) {
    throw new Error('--min-providers must be a positive integer');
  }
  // provider-path-resolve: every present path flag resolves once here, so
  // the script reads the same inputs from any working directory and a
  // leading '..' escape is refused at parse.
  for (const flag of ['--network-config', '--observations', '--output-dir', '--operator-ranking']) {
    const value = flags.get(flag);
    if (value !== undefined) flags.set(flag, resolveRepoPathArg(flag, value));
  }
  const defaultRankingPath: string = join(flags.get('--output-dir') ?? '', 'operator-ranking.json');
  const operatorRanking: string | undefined = flags.get('--operator-ranking')
    ?? (existsSync(defaultRankingPath) ? defaultRankingPath : undefined);
  return {
    networkConfig: flags.get('--network-config') ?? '',
    observations: flags.get('--observations') ?? '',
    outputDir: flags.get('--output-dir') ?? '',
    ...(minProviders === undefined ? {} : { minProviders }),
    check,
    ...(operatorRanking === undefined ? {} : { operatorRanking })
  };
}

function readJsonFile(path: string): unknown {
  if (!existsSync(path)) {
    throw new HaltError('PROVIDERS_SCHEMA_INVALID', `input file not found: ${path}`);
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch (error) {
    throw new HaltError('PROVIDERS_SCHEMA_INVALID', `cannot parse ${path}: ${(error as Error).message}`);
  }
}

// Plan D2: an absent list (or a config outside the canonical layout) excludes
// nothing; a present list must match excluded-providers.schema.json.
function readExclusionList(configPath: string, config: NetworkConfig): ExcludedProvider[] {
  const path: string | null = exclusionListPath(configPath, config);
  if (path === null || !existsSync(path)) return [];
  const doc: unknown = readJsonFile(path);
  if (!validateExclusionSchema(doc)) {
    schemaInvalid(`${path}: excluded-providers schema: ${ajv.errorsText(validateExclusionSchema.errors)}`);
  }
  return (doc as { entries: ExcludedProvider[] }).entries;
}

function dropLine(drop: ExclusionDrop): string {
  const field: 'domain' | 'name' | null = matchField(drop.entry, drop.name, drop.website);
  const by: string = field === 'domain' ? `domain ${drop.entry.domain}` : `name ${drop.entry.name}`;
  const reason: string = drop.entry.reason === undefined ? '' : ` reason ${drop.entry.reason}`;
  return `excluded ${drop.target_city}: ${drop.name} (${drop.website}) by ${by}${reason}\n`;
}

// Plan D5: read-only preflight for SKILL.md step 2. Exits 0 only when the
// frozen providers.json canonically equals a rebuild of the current
// observations; 3 routes to provider search, 4 to the file build, 1 surfaces
// any build halt verbatim.
function runCheck(args: CliArgs, stdout: (chunk: string) => void): number {
  // provider-path-resolve D6: the config reads and validates before the
  // observations verdict, so an unreadable or unparseable config halts
  // instead of surfacing as a MISSING observations route.
  const config = readJsonFile(args.networkConfig);
  validateConfig(config);
  const excluded: ExcludedProvider[] = readExclusionList(args.networkConfig, config);
  const observationsPath = args.observations !== ''
    ? args.observations
    : join(args.outputDir, 'provider-observations.json');
  if (!existsSync(observationsPath)) {
    stdout('MISSING provider-observations.json\n');
    return 3;
  }
  const observations = readJsonFile(observationsPath);
  validateObservations(observations);
  const cities = new Set(reviewCitiesOf(config));
  const recordless = observations.observations.filter(
    (o) => cities.has(o.target_city) && (o.maps_read === undefined || o.maps_read === null)
  ).length;
  if (recordless > 0) {
    stdout(`MISSING maps_read ${recordless}\n`);
    return 3;
  }
  const short = shortCity(observations, config, { minProviders: args.minProviders, excluded });
  if (short !== null && short.excluded > 0) {
    stdout(`MISSING providers ${short.city}\n`);
    return 3;
  }
  const operatorRanking = args.operatorRanking === undefined
    ? undefined
    : (readJsonFile(args.operatorRanking) as OperatorRanking);
  const file = buildProviders(observations, config, {
    minProviders: args.minProviders,
    excluded,
    ...(operatorRanking === undefined ? {} : { operatorRanking })
  });
  const providersPath = join(args.outputDir, 'providers.json');
  if (!existsSync(providersPath)) {
    stdout('MISSING providers.json\n');
    return 4;
  }
  let frozen: unknown;
  try {
    frozen = JSON.parse(readFileSync(providersPath, 'utf8')) as unknown;
  } catch {
    stdout('STALE providers.json\n');
    return 4;
  }
  if (stableJsonForHash(frozen as JsonValue) !== stableJsonForHash(file as unknown as JsonValue)) {
    stdout('STALE providers.json\n');
    return 4;
  }
  stdout('OK providers.json\n');
  return 0;
}

export function main(argv: string[], stdout: (chunk: string) => void, stderr: (chunk: string) => void): number {
  let args: CliArgs;
  try {
    args = parseArgs(argv);
  } catch (error) {
    if ((error as Error).message.startsWith('HALT: ')) {
      stderr(`${(error as Error).message}\n`);
      return 1;
    }
    stderr(`usage: build-providers.ts --network-config <path> [--check] [--observations <path>] --output-dir <path> [--min-providers N] [--operator-ranking <path>]\n`);
    stderr(`error: ${(error as Error).message}\n`);
    return 2;
  }
  try {
    if (args.check) return runCheck(args, stdout);
    const observations = readJsonFile(args.observations);
    const config = readJsonFile(args.networkConfig);
    validateConfig(config);
    const excluded: ExcludedProvider[] = readExclusionList(args.networkConfig, config);
    const operatorRanking = args.operatorRanking === undefined
      ? undefined
      : (readJsonFile(args.operatorRanking) as OperatorRanking);
    const opts: BuildOptions = {
      minProviders: args.minProviders,
      excluded,
      ...(operatorRanking === undefined ? {} : { operatorRanking })
    };
    const file = buildProviders(observations, config, opts);
    const drops: ExclusionDrop[] = excludedObservations(observations, config, opts);
    mkdirSync(args.outputDir, { recursive: true });
    const outputPath = join(args.outputDir, 'providers.json');
    writeFileSync(outputPath, stableJsonForHash(file as unknown as JsonValue), 'utf8');
    for (const drop of drops) stdout(dropLine(drop));
    stdout(`wrote ${outputPath}\n`);
    return 0;
  } catch (error) {
    if (error instanceof HaltError) {
      stderr(`HALT: ${error.code}: ${error.detail}\n`);
      if (error.table !== undefined) stdout(`${error.table}\n`);
      return 1;
    }
    throw error;
  }
}

if (import.meta.main) {
  const code = main(
    Bun.argv.slice(2),
    (chunk) => process.stdout.write(chunk),
    (chunk) => process.stderr.write(chunk)
  );
  process.exit(code);
}
