#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';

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
  minProviders: number;
  operatorRanking?: OperatorRanking;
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
    if (field !== null && gbpUrlInvalid(field.source_url)) {
      fail(name, `source_url ${field.source_url} is not an accepted GBP form`);
    }
  }
  const count = provider.google_review_count
    ?? fail('google_review_count', 'null under profile outcome');
  if (provider.google_rating === null && count.value !== 0) {
    fail('google_rating', `null under profile outcome with review count ${count.value}`);
  }
}

// Plan D2/D8: the read check runs before assertGbpValid so a profile read
// whose url is outside the GBP form reports PROVIDER_MAPS_READ_INVALID (a
// malformed record) rather than PROVIDERS_GBP_INVALID.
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

// Plan D1/D3: a Google rating only ranks when a nonzero review count backs
// it; a count-0 listing reports null and a rating carried on zero reviews is
// treated as unrated for ranking and client rankability.
function hasRankableRating(provider: Provider): boolean {
  return provider.google_rating !== null && provider.google_review_count?.value !== 0;
}

function compareRanked(
  left: { provider: string; value: number },
  right: { provider: string; value: number },
  direction: 'desc' | 'asc',
  secondary: (provider: string) => number
): number {
  const primary = direction === 'desc' ? right.value - left.value : left.value - right.value;
  if (primary !== 0) return primary;
  const tie = secondary(right.provider) - secondary(left.provider);
  if (tie !== 0) return tie;
  return left.provider.localeCompare(right.provider);
}

function expectedEvidenceProviders(geography: Geography): string[] {
  const criterion = geography.ranking.criterion;
  if (criterion === 'google_rating') {
    return geography.providers.filter((p) => hasRankableRating(p)).map((p) => p.name);
  }
  if (criterion === 'google_review_count') {
    return geography.providers.filter((p) => p.google_review_count !== null).map((p) => p.name);
  }
  return geography.providers.map((p) => p.name);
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
    const evidence = geography.ranking.evidence;
    const seen = new Set<string>();
    for (const entry of evidence) {
      if (!names.includes(entry.provider)) {
        schemaInvalid(`${geography.target_city}: evidence for unknown provider ${entry.provider}`);
      }
      const key = entry.provider.toLowerCase();
      if (seen.has(key)) {
        schemaInvalid(`${geography.target_city}: duplicate evidence for ${entry.provider}`);
      }
      seen.add(key);
    }
    const expected = expectedEvidenceProviders(geography);
    if (seen.size !== expected.length || !expected.every((n) => seen.has(n.toLowerCase()))) {
      schemaInvalid(`${geography.target_city}: evidence must have exactly one numeric entry per rankable provider`);
    }
    const secondary = (provider: string): number => {
      if (geography.ranking.criterion !== 'google_rating') return 0;
      const count = geography.providers.find((p) => p.name === provider)?.google_review_count;
      return count === null || count === undefined ? Number.NEGATIVE_INFINITY : count.value;
    };
    const sorted = [...evidence].sort((a, b) => compareRanked(a, b, geography.ranking.direction, secondary));
    const expectedOrder = [...sorted.map((e) => e.provider), ...order.filter((n) => !seen.has(n.toLowerCase()))];
    if (order.join('\n') !== expectedOrder.join('\n')) {
      schemaInvalid(`${geography.target_city}: ranking.order does not equal evidence sorted under direction`);
    }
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
  const usable = providers.filter((p) => hasRankableRating(p));
  const nullTail = providers
    .filter((p) => !hasRankableRating(p))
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
  const evidence: Evidence[] = sorted.map((p) => ({
    provider: p.name,
    value: p.google_rating?.value ?? 0,
    source_url: p.google_rating?.source_url ?? '',
    observed_at: p.google_rating?.observed_at ?? ''
  }));
  if (client !== undefined && client.google_rating !== null && !hasRankableRating(client)) {
    throw new HaltError(
      'CLIENT_NOT_RANKABLE',
      `${city}: client ${clientName} has no usable google_rating value under criterion google_rating`,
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

export function buildProviders(observations: unknown, config: unknown, opts: BuildOptions): ProvidersFile {
  validateObservations(observations);
  validateConfig(config);
  if (opts.operatorRanking !== undefined) {
    const label = (opts.operatorRanking as { label?: unknown } | null)?.label;
    if (typeof label !== 'string' || label.trim().length === 0) {
      schemaInvalid('operator_ranking missing nonblank label');
    }
  }
  const reviewCities = reviewCitiesOf(config);
  assertMapsReads(observations.observations, reviewCities);
  assertGbpValid(observations.observations, 'observation');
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
  for (const observation of observations.observations) {
    byCity.get(observation.target_city)?.push(observation);
  }
  for (const city of reviewCities) {
    const found = byCity.get(city)?.length ?? 0;
    if (found < opts.minProviders) {
      throw new HaltError(
        'PROVIDER_SEARCH_INSUFFICIENT',
        `${city}: ${found} providers found, below min_providers ${opts.minProviders}`
      );
    }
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
  minProviders: number;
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
  const minProviders = flags.has('--min-providers') ? Number(flags.get('--min-providers')) : 12;
  if (!Number.isInteger(minProviders) || minProviders < 1) {
    throw new Error('--min-providers must be a positive integer');
  }
  return {
    networkConfig: flags.get('--network-config') ?? '',
    observations: flags.get('--observations') ?? '',
    outputDir: flags.get('--output-dir') ?? '',
    minProviders,
    check,
    ...(flags.has('--operator-ranking') ? { operatorRanking: flags.get('--operator-ranking') ?? '' } : {})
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

// Plan D5: read-only preflight for SKILL.md step 2. Exits 0 only when the
// frozen providers.json canonically equals a rebuild of the current
// observations; 3 routes to provider search, 4 to the file build, 1 surfaces
// any build halt verbatim.
function runCheck(args: CliArgs, stdout: (chunk: string) => void): number {
  const observationsPath = args.observations !== ''
    ? args.observations
    : join(args.outputDir, 'provider-observations.json');
  if (!existsSync(observationsPath)) {
    stdout('MISSING provider-observations.json\n');
    return 3;
  }
  const observations = readJsonFile(observationsPath);
  validateObservations(observations);
  const config = readJsonFile(args.networkConfig);
  validateConfig(config);
  const cities = new Set(reviewCitiesOf(config));
  const recordless = observations.observations.filter(
    (o) => cities.has(o.target_city) && (o.maps_read === undefined || o.maps_read === null)
  ).length;
  if (recordless > 0) {
    stdout(`MISSING maps_read ${recordless}\n`);
    return 3;
  }
  const operatorRankingPath = args.operatorRanking ?? join(args.outputDir, 'operator-ranking.json');
  const operatorRanking = existsSync(operatorRankingPath)
    ? (readJsonFile(operatorRankingPath) as OperatorRanking)
    : undefined;
  const file = buildProviders(observations, config, {
    minProviders: args.minProviders,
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
    stderr(`usage: build-providers.ts --network-config <path> [--check] [--observations <path>] --output-dir <path> [--min-providers N] [--operator-ranking <path>]\n`);
    stderr(`error: ${(error as Error).message}\n`);
    return 2;
  }
  try {
    if (args.check) return runCheck(args, stdout);
    const observations = readJsonFile(args.observations);
    const config = readJsonFile(args.networkConfig);
    const operatorRanking = args.operatorRanking === undefined
      ? undefined
      : (readJsonFile(args.operatorRanking) as OperatorRanking);
    const file = buildProviders(observations, config, {
      minProviders: args.minProviders,
      ...(operatorRanking === undefined ? {} : { operatorRanking })
    });
    mkdirSync(args.outputDir, { recursive: true });
    const outputPath = join(args.outputDir, 'providers.json');
    writeFileSync(outputPath, stableJsonForHash(file as unknown as JsonValue), 'utf8');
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
