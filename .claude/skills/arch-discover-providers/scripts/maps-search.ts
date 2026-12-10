#!/usr/bin/env bun

import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '../../_shared/libraries/repo-paths';
import { resolveRepoPathArg } from './path-args';

declare const Bun: { argv: string[] };

// One named constant beside the measured $0.002 per question (design C):
// every question runs through the integration command with this cap.
const MAX_COST_USD = 0.01;
const DEFAULT_DEPTH = 20;
const NO_RESULT_TASK_STATUS = 40102;
const US_COUNTRIES: ReadonlySet<string> = new Set(['us', 'usa', 'united states']);

class MapsHalt extends Error {
  constructor(detail: string) {
    super(`HALT: PROVIDER_MAPS_READ_FAILED: ${detail}`);
    this.name = 'MapsHalt';
  }
}

interface Sourced<T> {
  value: T;
  source_url: string;
  observed_at: string;
}

interface MapsResult {
  name: string;
  website: Sourced<string> | null;
  city: Sourced<string> | null;
  address: string | null;
  google_rating: Sourced<number> | null;
  google_review_count: Sourced<number>;
  google_business_profile: Sourced<string> | null;
}

interface QuestionPrint {
  question: string;
  city: string;
  search_url: string;
  observed_at: string;
  outcome: 'answered' | 'no_result';
  results: MapsResult[];
}

interface ConfigSite {
  site_type?: unknown;
  target_city?: unknown;
  region?: unknown;
}

interface NetworkConfig {
  clientIndustry: string | null;
  geographyRegion: string | null;
  geographyCountry: string | null;
  sites: ConfigSite[];
}

interface Question {
  city: string;
  keyword: string;
  depth: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseArgs(argv: string[]): { networkConfig: string; outputDir: string; city?: string; name?: string; depth?: number } {
  const flags = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (!flag.startsWith('--')) throw new MapsHalt(`unexpected argument: ${flag}`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) throw new MapsHalt(`missing value for ${flag}`);
    flags.set(flag, value);
    index += 1;
  }
  for (const flag of ['--network-config', '--output-dir']) {
    if (!flags.has(flag)) throw new MapsHalt(`missing required flag ${flag}`);
  }
  const depthRaw = flags.get('--depth');
  const depth = depthRaw === undefined ? undefined : Number(depthRaw);
  if (depth !== undefined && (!Number.isInteger(depth) || depth < 1)) {
    throw new MapsHalt('--depth must be a positive integer');
  }
  const name = flags.get('--name');
  const city = flags.get('--city');
  if (name !== undefined && city === undefined) throw new MapsHalt('--name needs --city');
  return {
    networkConfig: resolveRepoPathArg('--network-config', flags.get('--network-config')!),
    outputDir: resolveRepoPathArg('--output-dir', flags.get('--output-dir')!),
    ...(city === undefined ? {} : { city }),
    ...(name === undefined ? {} : { name }),
    ...(depth === undefined ? {} : { depth })
  };
}

function readConfig(path: string): NetworkConfig {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch (error) {
    throw new MapsHalt(`cannot read network config ${path}: ${(error as Error).message}`);
  }
  if (!isRecord(raw)) throw new MapsHalt(`network config ${path} is not an object`);
  const client = isRecord(raw.client) ? raw.client : {};
  const geography = isRecord(raw.geography) ? raw.geography : {};
  const sites = Array.isArray(raw.sites) ? raw.sites.filter(isRecord) : [];
  return {
    clientIndustry: stringOrNull(client.industry),
    geographyRegion: stringOrNull(geography.region),
    geographyCountry: stringOrNull(geography.country),
    sites
  };
}

function regionForCity(config: NetworkConfig, city: string): string {
  const site = config.sites.find(
    (entry) => entry.site_type === 'review_or_comparison' && entry.target_city === city
  );
  const region = stringOrNull(site?.region) ?? config.geographyRegion;
  if (region === null) throw new MapsHalt(`no region for city ${city} in the network config`);
  return region;
}

function buildQuestions(
  config: NetworkConfig,
  args: { city?: string; name?: string; depth?: number }
): Question[] {
  if (config.geographyCountry === null || !US_COUNTRIES.has(config.geographyCountry.trim().toLowerCase())) {
    throw new MapsHalt(
      `geography.country ${config.geographyCountry ?? '(missing)'} is not United States; maps-search.ts reads US networks only`
    );
  }
  const depth = args.depth ?? DEFAULT_DEPTH;
  if (args.name !== undefined) {
    return [{ city: args.city!, keyword: `${args.name}, ${args.city}, ${regionForCity(config, args.city!)}`, depth }];
  }
  if (args.city !== undefined) {
    if (config.clientIndustry === null) throw new MapsHalt('network config missing client.industry');
    return [{ city: args.city, keyword: `${config.clientIndustry} in ${args.city}, ${regionForCity(config, args.city)}`, depth }];
  }
  if (config.clientIndustry === null) throw new MapsHalt('network config missing client.industry');
  const cities: string[] = [];
  for (const site of config.sites) {
    const city = stringOrNull(site.target_city);
    if (site.site_type === 'review_or_comparison' && city !== null && !cities.includes(city)) cities.push(city);
  }
  return cities.map((city) => ({
    city,
    keyword: `${config.clientIndustry} in ${city}, ${regionForCity(config, city)}`,
    depth
  }));
}

interface ManifestTask {
  file?: unknown;
  task_status?: unknown;
}

function manifestNames(folder: string): string[] {
  return readdirSync(folder).filter((name) => name.startsWith('manifest-') && name.endsWith('.json')).sort();
}

function readManifestTask(folder: string, name: string): ManifestTask | null {
  try {
    const doc = JSON.parse(readFileSync(join(folder, name), 'utf8')) as unknown;
    if (!isRecord(doc) || !Array.isArray(doc.tasks)) return null;
    const first = doc.tasks[0];
    return isRecord(first) ? first : null;
  } catch {
    return null;
  }
}

function searchUrlFor(keyword: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(keyword)}`;
}

function answerDate(task0: Record<string, unknown>, fallback: string): string {
  const result = Array.isArray(task0.result) && isRecord(task0.result[0]) ? task0.result[0] : null;
  const datetime = stringOrNull(result?.datetime) ?? stringOrNull(task0.datetime);
  return datetime === null ? fallback : datetime.slice(0, 10);
}

function printResult(item: Record<string, unknown>, question: Question, date: string): MapsResult {
  const name = stringOrNull(item.title) ?? '(untitled)';
  const itemCity = isRecord(item.address_info) ? stringOrNull(item.address_info.city) : null;
  const placeId = stringOrNull(item.place_id);
  const searchUrl = searchUrlFor(question.keyword);
  const profileLink = placeId === null
    ? null
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${itemCity ?? question.city}`)}&query_place_id=${placeId}`;
  const sourceUrl = profileLink ?? searchUrl;
  const sourced = <T,>(value: T): Sourced<T> => ({ value, source_url: sourceUrl, observed_at: date });

  const rating = isRecord(item.rating) ? item.rating : null;
  const ratingValue = numberOrNull(rating?.value);
  const votes = numberOrNull(rating?.votes_count);
  let googleRating: Sourced<number> | null;
  let googleCount: Sourced<number>;
  if (ratingValue !== null) {
    if (votes === null) {
      throw new MapsHalt(`rating without a review count for ${name} (question "${question.keyword}")`);
    }
    googleRating = sourced(ratingValue);
    googleCount = sourced(votes);
  } else {
    if (votes !== null && votes !== 0) {
      throw new MapsHalt(`review count ${votes} without a rating for ${name} (question "${question.keyword}")`);
    }
    googleRating = null;
    googleCount = sourced(0);
  }

  const url = stringOrNull(item.url);
  return {
    name,
    website: url === null ? null : sourced(url),
    city: itemCity === null ? null : sourced(itemCity),
    address: stringOrNull(item.address),
    google_rating: googleRating,
    google_review_count: googleCount,
    google_business_profile: profileLink === null
      ? null
      : { value: profileLink, source_url: profileLink, observed_at: date }
  };
}

function runQuestion(question: Question, folder: string, runDate: string): QuestionPrint {
  const task = {
    keyword: question.keyword,
    location_name: 'United States',
    language_code: 'en',
    depth: question.depth
  };
  const inputPath = join(folder, 'input.json');
  writeFileSync(inputPath, JSON.stringify([task], null, 2), 'utf8');
  const before = new Set(manifestNames(folder));
  const child = spawnSync(
    'bun',
    ['run', 'integration', 'dataforseo', 'maps', '--input', inputPath, '--out', folder, '--max-cost', String(MAX_COST_USD)],
    { cwd: repoRoot(), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
  );
  const newManifests = manifestNames(folder).filter((name) => !before.has(name));
  const manifestTask = newManifests.length > 0 ? readManifestTask(folder, newManifests[newManifests.length - 1]!) : null;
  const searchUrl = searchUrlFor(question.keyword);

  if (child.status !== 0) {
    if (numberOrNull(manifestTask?.task_status) === NO_RESULT_TASK_STATUS) {
      return { question: question.keyword, city: question.city, search_url: searchUrl, observed_at: runDate, outcome: 'no_result', results: [] };
    }
    const combined = `${child.stdout ?? ''}\n${child.stderr ?? ''}`;
    const missing = /credential env var: ([A-Za-z_][A-Za-z0-9_]*)/.exec(combined);
    if (missing !== null) {
      throw new MapsHalt(`missing credential env var ${missing[1]} for question "${question.keyword}"`);
    }
    const lastLine = combined.split('\n').map((line) => line.trim()).filter((line) => line !== '').pop()
      ?? child.error?.message
      ?? `exit ${child.status}`;
    throw new MapsHalt(`integration command failed for question "${question.keyword}": ${lastLine}`);
  }

  const file = stringOrNull(manifestTask?.file);
  if (file === null) throw new MapsHalt(`integration command wrote no answer file for question "${question.keyword}"`);
  let answer: unknown;
  try {
    answer = JSON.parse(readFileSync(join(folder, file), 'utf8')) as unknown;
  } catch (error) {
    throw new MapsHalt(`cannot read answer ${file}: ${(error as Error).message}`);
  }
  const task0 = isRecord(answer) && Array.isArray(answer.tasks) && isRecord(answer.tasks[0]) ? answer.tasks[0] : null;
  if (task0 === null) throw new MapsHalt(`answer ${file} holds no task for question "${question.keyword}"`);
  if (numberOrNull(task0.status_code) === NO_RESULT_TASK_STATUS) {
    return {
      question: question.keyword,
      city: question.city,
      search_url: searchUrl,
      observed_at: answerDate(task0, runDate),
      outcome: 'no_result',
      results: []
    };
  }
  const result0 = Array.isArray(task0.result) && isRecord(task0.result[0]) ? task0.result[0] : null;
  if (result0 === null) throw new MapsHalt(`answer ${file} holds no result for question "${question.keyword}"`);
  const date = answerDate(task0, runDate);
  const items = Array.isArray(result0.items) ? result0.items.filter(isRecord) : [];
  return {
    question: question.keyword,
    city: question.city,
    search_url: searchUrl,
    observed_at: date,
    outcome: 'answered',
    results: items.map((item) => printResult(item, question, date))
  };
}

export function main(argv: string[], stdout: (chunk: string) => void, stderr: (chunk: string) => void): number {
  try {
    const args = parseArgs(argv);
    const config = readConfig(args.networkConfig);
    const questions = buildQuestions(config, args);
    const runDate = new Date().toISOString().slice(0, 10);
    const folder = join(args.outputDir, 'maps-answers', runDate);
    mkdirSync(folder, { recursive: true });
    const prints = questions.map((question) => runQuestion(question, folder, runDate));
    stdout(JSON.stringify(prints, null, 2) + '\n');
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr(message.startsWith('HALT: ') ? message + '\n' : `HALT: PROVIDER_MAPS_READ_FAILED: ${message}\n`);
    return 1;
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
