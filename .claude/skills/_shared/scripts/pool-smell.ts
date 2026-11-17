#!/usr/bin/env bun
// One pool smell gate for every text-bearing pool derived from a PoolPaths,
// plus the providers file. An exact duplicate is a blocking finding and
// halts; phrase-pattern hits and the repetition share are printed evidence
// for the pool research session. The phrase key is the first five
// non-numeric word tokens; only copy fields are keyed, never source URLs or
// other provenance fields.
//
// Usage: pool-smell.ts <pool-paths-json> <providers-path>
// Prints 'POOL_SMELL_FAILED <pool>: <reason>' per blocking finding and
// 'POOL_SMELL_EVIDENCE <pool>: <reason>' per evidence finding; exit 0 when
// no blocking finding exists, 1 on blocking findings, 2 on usage error.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';

export interface PoolSmellFailure {
  pool: string;
  reason: string;
}

export interface BanFile {
  phrase_patterns: string[];
  phrase_repetition_threshold: number;
}

interface PoolFileEntry {
  pool: string;
  filePath: string;
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const copyFields = ['topics', 'question', 'neighborhoods', 'scopes', 'slugs', 'stems', 'descriptors', 'geo_suffixes', 'type_suffixes', 'publication_suffixes'];

export function poolPhraseKey(value: string): string {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0 && !/^[0-9]+$/.test(token))
    .slice(0, 5)
    .join(' ');
}

function walkJsonFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    return entry.isDirectory() ? walkJsonFiles(fullPath) : entry.name.endsWith('.json') ? [fullPath] : [];
  });
}

function poolLabel(filePath: string): string {
  const relative = path.relative(repoRoot, filePath).replace(/\\/g, '/');
  return relative.startsWith('..') ? path.basename(filePath) : relative;
}

function derivePoolFiles(poolPaths: PoolPaths, providersPath: string): PoolFileEntry[] {
  const files = walkJsonFiles(poolPaths.name_pool_dir)
    .map((filePath) => ({ pool: 'name-pools/' + path.basename(filePath), filePath }));
  files.push(...walkJsonFiles(poolPaths.slug_pool_dir).map((filePath) => ({
    pool: 'slug-pools/' + path.relative(poolPaths.slug_pool_dir, filePath).replace(/\\/g, '/'),
    filePath
  })));
  if (poolPaths.name_topics.kind === 'network') {
    files.push({ pool: 'name-topics', filePath: poolPaths.name_topics.name_topics_path });
  }
  files.push(
    { pool: 'qa-questions', filePath: poolPaths.qa_questions_path },
    { pool: 'qa-topics', filePath: poolPaths.qa_topics_path },
    { pool: 'neighborhoods', filePath: poolPaths.neighborhoods_path },
    { pool: 'qa-geo-scopes', filePath: poolPaths.qa_geo_scopes_path },
    { pool: 'page-records', filePath: poolPaths.page_records_path },
    { pool: 'providers', filePath: providersPath }
  );
  return files;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function loadPoolSmellBans(): BanFile {
  return {
    phrase_patterns: ['^the-[0-9]+-best', '^top-[0-9]+', 'you-need-to-know$', '^why-every-.+-should-.+'],
    phrase_repetition_threshold: 0.05
  };
}

export function poolCopyGroupsFromData(data: unknown): Array<{ field: string; values: string[] }> {
  const groups: Array<{ field: string; values: string[] }> = [];
  const record = data as Record<string, unknown>;
  for (const field of copyFields) {
    const fieldValue = record[field];
    if (Array.isArray(fieldValue)) groups.push({ field, values: fieldValue.filter((entry): entry is string => typeof entry === 'string') });
  }
  if (Array.isArray(record.records)) {
    const records = record.records.filter(isRecord);
    groups.push({ field: 'title', values: records.flatMap((entry) => typeof entry.title === 'string' ? [entry.title] : []) });
    groups.push({ field: 'slug', values: records.flatMap((entry) => typeof entry.slug === 'string' ? [entry.slug] : []) });
  }
  if (Array.isArray(record.questions)) {
    const records = record.questions.filter(isRecord);
    groups.push({ field: 'question', values: records.flatMap((record) => typeof record.question === 'string' ? [record.question] : []) });
    groups.push({ field: 'slug', values: records.flatMap((record) => typeof record.slug === 'string' ? [record.slug] : []) });
  }
  if (Array.isArray(record.geographies)) {
    const names = record.geographies.flatMap((geography) => isRecord(geography) && Array.isArray(geography.providers)
      ? geography.providers.flatMap((provider) => isRecord(provider) && typeof provider.name === 'string' ? [provider.name] : [])
      : []);
    groups.push({ field: 'provider name', values: [...new Set(names)] });
  }
  return groups;
}

function copyGroups(filePath: string): Array<{ field: string; values: string[] }> {
  return poolCopyGroupsFromData(JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>);
}

export function smellPoolValues(values: string[], bans: BanFile): string[] {
  const failures: string[] = [];
  const patterns = bans.phrase_patterns.map((pattern) => new RegExp(pattern));
  const seen = new Set<string>();
  for (const value of values) {
    const normalized = value.toLowerCase();
    if (seen.has(normalized)) failures.push('duplicate pool phrase: ' + value);
    seen.add(normalized);
    for (const pattern of patterns) {
      if (pattern.test(normalized.replace(/\s+/g, '-'))) failures.push('formulaic pattern: ' + value);
    }
  }
  if (values.length > 0) {
    const repetition = 1 - new Set(values.map(poolPhraseKey)).size / values.length;
    if (repetition > bans.phrase_repetition_threshold) failures.push('phrase repetition above threshold: ' + repetition.toFixed(3) + ' > ' + bans.phrase_repetition_threshold);
  }
  return [...new Set(failures)];
}

export function isBlockingSmell(reason: string): boolean {
  return reason.includes('duplicate pool phrase:');
}

export function formatFailure(failure: PoolSmellFailure): string {
  return (isBlockingSmell(failure.reason) ? 'POOL_SMELL_FAILED ' : 'POOL_SMELL_EVIDENCE ') + failure.pool + ': ' + failure.reason;
}

export function scanPools(poolPaths: PoolPaths, providersPath: string): PoolSmellFailure[] {
  const bans = loadPoolSmellBans();
  const failures: PoolSmellFailure[] = [];
  if (!fs.existsSync(poolPaths.name_pool_dir)) failures.push({ pool: 'name-pools', reason: 'pool dir missing: ' + poolLabel(poolPaths.name_pool_dir) });
  if (!fs.existsSync(poolPaths.slug_pool_dir)) failures.push({ pool: 'slug-pools', reason: 'pool dir missing: ' + poolLabel(poolPaths.slug_pool_dir) });
  for (const entry of derivePoolFiles(poolPaths, providersPath)) {
    if (!fs.existsSync(entry.filePath)) {
      failures.push({ pool: entry.pool, reason: 'pool file missing: ' + poolLabel(entry.filePath) });
      continue;
    }
    for (const group of copyGroups(entry.filePath)) {
      for (const reason of smellPoolValues(group.values, bans)) {
        failures.push({ pool: entry.pool, reason: group.field + ': ' + reason });
      }
    }
  }
  return failures;
}

if (import.meta.main) {
  const argv: string[] = process.argv.slice(2);
  if (argv.length !== 2) {
    console.error('usage: pool-smell.ts <pool-paths-json> <providers-path>');
    process.exit(2);
  }
  const poolPaths = JSON.parse(fs.readFileSync(argv[0], 'utf8')) as PoolPaths;
  const failures = scanPools(poolPaths, argv[1]);
  for (const failure of failures) console.log(formatFailure(failure));
  process.exit(failures.some((f) => isBlockingSmell(f.reason)) ? 1 : 0);
}
