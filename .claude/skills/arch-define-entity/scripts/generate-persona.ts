#!/usr/bin/env bun

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import type { NameTopics, PoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { SITE_TYPES, type SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';

declare const Bun: { argv: string[] };

export const BRAND_ARCHETYPES = [
  'family_owned',
  'clinical',
  'editorial',
  'local_expert',
  'luxury',
  'eco',
  'pragmatic',
  'disruptor',
  'master_practitioner',
  'patient_teacher',
  'field_veteran',
  'methodical_diagnostician'
] as const;

export const TEMPERAMENTS = ['warm', 'neutral', 'sharp'] as const;

export type BrandArchetype = typeof BRAND_ARCHETYPES[number];
export type Temperament = typeof TEMPERAMENTS[number];

export interface EditorialIdentity {
  identity_id: string;
  site_reason: string;
  topic_focus: string;
  research_method: string;
  voice: string;
  about_title?: string;
}

const IDENTITY_ID_PATTERN = /^ed-[0-9]{2}$/;
const EDITORIAL_IDENTITY_LABEL = 'editorial-identity';

export interface BlacklistCell {
  brand_archetype: BrandArchetype;
  temperament: Temperament;
}

interface ArchetypeOverride {
  brand_archetype: BrandArchetype;
  temperament?: Temperament;
}

export interface HandoffInputs {
  niche: string;
  geography: string;
  site_type: SiteType;
  seed: string;
  archetype_blacklist: BlacklistCell[];
  identity_blacklist: string[];
  archetype_override?: ArchetypeOverride;
  business_name_override?: string;
  business_name?: string;
  about_title?: string;
  pool_paths: PoolPaths;
}

interface HandoffOutputs {
  persona_path: string;
  log_path: string;
}

export interface PersonaHandoff {
  $schema: 'handoff-v1';
  inputs: HandoffInputs;
  outputs: HandoffOutputs;
}

interface PartialHandoffInputs {
  niche?: string;
  geography?: string;
  site_type?: string;
  seed?: string;
  archetype_blacklist?: Array<Partial<BlacklistCell> | null>;
  identity_blacklist?: unknown[];
  archetype_override?: Partial<ArchetypeOverride> | null;
  business_name_override?: string;
  business_name?: string;
  about_title?: string;
  pool_paths?: Partial<PoolPaths> | null;
}

interface PartialHandoffOutputs {
  persona_path?: string;
  log_path?: string;
}

interface PartialPersonaHandoff {
  $schema?: string;
  inputs?: PartialHandoffInputs;
  outputs?: PartialHandoffOutputs;
}

interface SentenceLengthBand {
  min: number;
  max: number;
  target_mean: number;
  target_variance: number;
}

export interface VoiceSeed {
  sentence_length_band: SentenceLengthBand;
  formality: number;
  signature_transitions: string[];
  banned_transitions: string[];
  sensory_preference: 'visual' | 'auditory' | 'tactile' | 'kinesthetic' | 'mixed';
  clause_depth_target: number;
}

export interface Persona {
  _schema_version: '1.1.0';
  persona_id: string;
  business_name: string;
  brand_archetype: BrandArchetype;
  temperament: Temperament;
  tone_of_voice: string;
  writing_instructions: string;
  voice_seed: VoiceSeed;
  editorial_identity: EditorialIdentity;
}

export type PersonaCell = Pick<Persona, 'persona_id' | 'brand_archetype' | 'temperament'>;

interface ArchetypeCell extends BlacklistCell {
  tone_of_voice_template: string;
  writing_instructions_template: string;
  sentence_length_band_seed: SentenceLengthBand;
  formality_seed: number;
  sensory_preference_seed: VoiceSeed['sensory_preference'];
  clause_depth_target_seed: number;
}

interface ArchetypesData {
  _schema_version: '1.0.0';
  cells: ArchetypeCell[];
}

interface IdentityPool {
  _schema_version: '1.0.0';
  records: EditorialIdentity[];
}

export interface NamePool {
  _schema_version: '1.0.0';
  brand_archetype: BrandArchetype;
  stems: string[];
  descriptors: string[];
  topics: string[];
  geo_suffixes: string[];
  type_suffixes: string[];
  publication_suffixes: string[];
}

interface TransitionEntry {
  phrase: string;
  archetype_affinity: BrandArchetype[];
}

interface TransitionPool {
  _schema_version: '1.0.0';
  entries: TransitionEntry[];
}

interface PersonaLog {
  skill: 'arch-define-entity';
  status: 'DONE';
  persona_path: string;
  log_path: string;
  persona_id: string;
  brand_archetype: BrandArchetype;
  temperament: Temperament;
  deterministic_seed: string;
}

export const BUSINESS_NAME_PATTERN = /^[A-Z][A-Za-z0-9 &',.\-]{2,63}$/;
const scriptPath = fileURLToPath(import.meta.url);
const skillDir = resolve(dirname(scriptPath), '..');
export const legacyBrandArchetypes: readonly BrandArchetype[] = [
  'family_owned',
  'clinical',
  'editorial',
  'local_expert',
  'luxury',
  'eco',
  'pragmatic',
  'disruptor'
];
const qaBrandArchetypes: readonly BrandArchetype[] = [
  'master_practitioner',
  'patient_teacher',
  'field_veteran',
  'methodical_diagnostician'
];
export const siteTypeEligibility: Record<SiteType, readonly BrandArchetype[]> = {
  partner_business: legacyBrandArchetypes,
  review_or_comparison: legacyBrandArchetypes,
  info_or_blog: legacyBrandArchetypes,
  local_qa: qaBrandArchetypes
};

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function halt(code: string, message: string, context: object): never {
  throw new Error(JSON.stringify({ code, message, context }));
}

function isBrandArchetype(value: unknown): value is BrandArchetype {
  return (BRAND_ARCHETYPES as readonly string[]).includes(String(value));
}

function isTemperament(value: unknown): value is Temperament {
  return (TEMPERAMENTS as readonly string[]).includes(String(value));
}

function isSiteType(value: string): value is SiteType {
  return (SITE_TYPES as readonly string[]).includes(value);
}

function requireHandoffString(value: string | undefined, path: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    halt('invalid_handoff', 'Handoff is missing a required string field.', { path, value });
  }
  return value;
}

function validateHandoff(handoff: PartialPersonaHandoff): PersonaHandoff {
  if (handoff.$schema !== 'handoff-v1') {
    halt('invalid_handoff', 'Handoff schema must be handoff-v1.', { schema: handoff.$schema });
  }
  if (!handoff.inputs) {
    halt('invalid_handoff', 'Handoff is missing inputs.', {});
  }
  if (!handoff.outputs) {
    halt('invalid_handoff', 'Handoff is missing outputs.', {});
  }

  const niche = requireHandoffString(handoff.inputs.niche, 'inputs.niche');
  const geography = requireHandoffString(handoff.inputs.geography, 'inputs.geography');
  const seed = requireHandoffString(handoff.inputs.seed, 'inputs.seed');
  const siteType = requireHandoffString(handoff.inputs.site_type, 'inputs.site_type');
  const personaPath = requireHandoffString(handoff.outputs.persona_path, 'outputs.persona_path');
  const logPath = requireHandoffString(handoff.outputs.log_path, 'outputs.log_path');

  if (!isSiteType(siteType)) {
    halt('invalid_site_type', 'site_type is outside the v1 enum.', { site_type: siteType });
  }
  if (!Array.isArray(handoff.inputs.archetype_blacklist)) {
    halt('invalid_handoff', 'Handoff is missing archetype_blacklist array.', { path: 'inputs.archetype_blacklist' });
  }
  const archetypeBlacklist = handoff.inputs.archetype_blacklist.map((cell, index): BlacklistCell => {
    if (cell === null || !isBrandArchetype(cell.brand_archetype) || !isTemperament(cell.temperament)) {
      halt('invalid_blacklist_cell', 'Blacklist cells must use the v1 taxonomy.', { index, cell });
    }
    return {
      brand_archetype: cell.brand_archetype,
      temperament: cell.temperament
    };
  });
  if (!Array.isArray(handoff.inputs.identity_blacklist)) {
    halt('invalid_handoff', 'Handoff is missing identity_blacklist array.', { path: 'inputs.identity_blacklist' });
  }
  const identityPool = loadIdentityPool();
  const poolIds = new Set(identityPool.records.map((record) => record.identity_id));
  const identityBlacklist = handoff.inputs.identity_blacklist.map((entry, index): string => {
    if (typeof entry !== 'string' || !IDENTITY_ID_PATTERN.test(entry) || !poolIds.has(entry)) {
      halt('invalid_identity_blacklist', 'identity_blacklist entries must be ids from the editorial identity pool.', { index, entry });
    }
    return entry;
  });

  let archetypeOverride: ArchetypeOverride | undefined;
  if (handoff.inputs.archetype_override !== undefined && handoff.inputs.archetype_override !== null) {
    const override = handoff.inputs.archetype_override;
    if (!isBrandArchetype(override.brand_archetype) || (override.temperament !== undefined && !isTemperament(override.temperament))) {
      halt('invalid_archetype_override', 'Override must use the v1 taxonomy.', { override });
    }
    archetypeOverride = override.temperament === undefined
      ? { brand_archetype: override.brand_archetype }
      : { brand_archetype: override.brand_archetype, temperament: override.temperament };
  }

  let businessNameOverride: string | undefined;
  if (handoff.inputs.business_name_override !== undefined) {
    businessNameOverride = requireHandoffString(handoff.inputs.business_name_override, 'inputs.business_name_override');
    if (!BUSINESS_NAME_PATTERN.test(businessNameOverride)) {
      halt('invalid_business_name_override', 'business_name_override does not match the display-name contract.', {
        business_name_override: businessNameOverride
      });
    }
  }

  let businessName: string | undefined;
  if (handoff.inputs.business_name !== undefined) {
    businessName = requireHandoffString(handoff.inputs.business_name, 'inputs.business_name');
    if (!BUSINESS_NAME_PATTERN.test(businessName)) {
      halt('invalid_business_name', 'business_name does not match the display-name contract.', {
        business_name: businessName
      });
    }
    if (businessNameOverride !== undefined && businessName !== businessNameOverride) {
      halt('invalid_business_name', 'business_name and business_name_override disagree.', {
        business_name: businessName,
        business_name_override: businessNameOverride
      });
    }
  }

  let aboutTitle: string | undefined;
  if (handoff.inputs.about_title !== undefined) {
    aboutTitle = requireHandoffString(handoff.inputs.about_title, 'inputs.about_title');
    if (aboutTitle.trim().length === 0) {
      halt('invalid_about_title', 'about_title must not be blank.', { about_title: aboutTitle });
    }
  }

  const poolPaths = validatePoolPaths(handoff.inputs.pool_paths);

  return {
    $schema: 'handoff-v1',
    inputs: {
      niche,
      geography,
      site_type: siteType,
      seed,
      archetype_blacklist: archetypeBlacklist,
      identity_blacklist: identityBlacklist,
      ...(archetypeOverride === undefined ? {} : { archetype_override: archetypeOverride }),
      ...(businessNameOverride === undefined ? {} : { business_name_override: businessNameOverride }),
      ...(businessName === undefined ? {} : { business_name: businessName }),
      ...(aboutTitle === undefined ? {} : { about_title: aboutTitle }),
      pool_paths: poolPaths
    },
    outputs: {
      persona_path: personaPath,
      log_path: logPath
    }
  };
}

function validatePoolPaths(poolPaths: Partial<PoolPaths> | null | undefined): PoolPaths {
  if (poolPaths === undefined || poolPaths === null) {
    halt('invalid_handoff', 'Handoff is missing inputs.pool_paths.', { path: 'inputs.pool_paths' });
  }
  const namePoolDir = requireHandoffString(poolPaths.name_pool_dir, 'inputs.pool_paths.name_pool_dir');
  const slugPoolDir = requireHandoffString(poolPaths.slug_pool_dir, 'inputs.pool_paths.slug_pool_dir');
  const qaQuestionsPath = requireHandoffString(poolPaths.qa_questions_path, 'inputs.pool_paths.qa_questions_path');
  const qaTopicsPath = requireHandoffString(poolPaths.qa_topics_path, 'inputs.pool_paths.qa_topics_path');
  const neighborhoodsPath = requireHandoffString(poolPaths.neighborhoods_path, 'inputs.pool_paths.neighborhoods_path');
  const qaGeoScopesPath = requireHandoffString(poolPaths.qa_geo_scopes_path, 'inputs.pool_paths.qa_geo_scopes_path');
  const pageRecordsPath = requireHandoffString(poolPaths.page_records_path, 'inputs.pool_paths.page_records_path');
  const nameTopics = poolPaths.name_topics;
  if (nameTopics === undefined || nameTopics === null || (nameTopics.kind !== 'archetype_pool' && nameTopics.kind !== 'network')) {
    halt('invalid_handoff', 'inputs.pool_paths.name_topics.kind must be archetype_pool or network.', { path: 'inputs.pool_paths.name_topics' });
  }
  const nameTopicsPath = nameTopics.kind === 'network'
    ? requireHandoffString(nameTopics.name_topics_path, 'inputs.pool_paths.name_topics.name_topics_path')
    : undefined;
  if (!existsSync(namePoolDir)) {
    halt('POOL_PATH_MISSING', 'Pool path does not exist.', { path: namePoolDir });
  }
  if (nameTopicsPath !== undefined && !existsSync(nameTopicsPath)) {
    halt('POOL_PATH_MISSING', 'Pool path does not exist.', { path: nameTopicsPath });
  }
  return {
    name_pool_dir: namePoolDir,
    slug_pool_dir: slugPoolDir,
    name_topics: nameTopicsPath === undefined ? { kind: 'archetype_pool' } : { kind: 'network', name_topics_path: nameTopicsPath },
    qa_questions_path: qaQuestionsPath,
    qa_topics_path: qaTopicsPath,
    neighborhoods_path: neighborhoodsPath,
    qa_geo_scopes_path: qaGeoScopesPath,
    page_records_path: pageRecordsPath
  };
}

export function personaId(inputs: HandoffInputs, cell: Pick<Persona, 'brand_archetype' | 'temperament'>): string {
  return sha256([
    inputs.niche,
    inputs.geography,
    inputs.site_type,
    inputs.seed,
    cell.brand_archetype,
    cell.temperament
  ].join('|')).slice(0, 16);
}

// The seed every cell-and-name draw shares; the shared preview recomputes it
// over the same pre-site blacklist state so its candidates are the generator's.
export function personaDrawSeed(inputs: Pick<HandoffInputs, 'niche' | 'geography' | 'site_type' | 'seed' | 'archetype_blacklist'>): string {
  return sha256([
    inputs.niche,
    inputs.geography,
    inputs.site_type,
    inputs.seed,
    canonicalBlacklist(inputs.archetype_blacklist)
  ].join('|'));
}

// The seed the editorial-identity draw uses; the shared preview recomputes it
// so its identity candidates are the generator's.
export function identityDrawSeed(inputs: Pick<HandoffInputs, 'niche' | 'geography' | 'site_type' | 'seed' | 'identity_blacklist'>): string {
  return sha256([
    inputs.niche,
    inputs.geography,
    inputs.site_type,
    inputs.seed,
    canonicalIdentityBlacklist(inputs.identity_blacklist)
  ].join('|'));
}

export function assignPersonaCell(inputs: HandoffInputs): PersonaCell {
  const deterministicSeed = personaDrawSeed(inputs);
  const archetypes = readJson<ArchetypesData>(join(skillDir, 'data', 'archetypes.json'));
  const cell = selectCell(inputs, archetypes.cells, deterministicSeed);
  return {
    persona_id: personaId(inputs, cell),
    brand_archetype: cell.brand_archetype,
    temperament: cell.temperament
  };
}

export function generatePersona(handoffInput: PartialPersonaHandoff): PersonaLog {
  const handoff = validateHandoff(handoffInput);
  const personaPath = resolveRepoPathField(handoff.outputs.persona_path);
  const logPath = resolveRepoPathField(handoff.outputs.log_path);
  const canonical = canonicalBlacklist(handoff.inputs.archetype_blacklist);
  const deterministicSeed = personaDrawSeed(handoff.inputs);
  const identitySeed = identityDrawSeed(handoff.inputs);
  const archetypes = readJson<ArchetypesData>(join(skillDir, 'data', 'archetypes.json'));
  const cell = selectCell(handoff.inputs, archetypes.cells, deterministicSeed);
  const identityPool = loadIdentityPool();
  const editorialIdentity = selectEditorialIdentity(identityPool.records, handoff.inputs.identity_blacklist, identitySeed);
  const businessName = renderBusinessName(handoff.inputs, cell, deterministicSeed);
  const persona: Persona = {
    _schema_version: '1.1.0',
    persona_id: personaId(handoff.inputs, cell),
    business_name: businessName,
    brand_archetype: cell.brand_archetype,
    temperament: cell.temperament,
    tone_of_voice: renderTemplate(cell.tone_of_voice_template, handoff.inputs, cell, businessName),
    writing_instructions: renderTemplate(cell.writing_instructions_template, handoff.inputs, cell, businessName),
    voice_seed: composeVoiceSeed(cell, deterministicSeed),
    editorial_identity: handoff.inputs.about_title === undefined
      ? editorialIdentity
      : { ...editorialIdentity, about_title: handoff.inputs.about_title }
  };
  validatePersona(persona);
  writeJson(personaPath, persona);
  const log: PersonaLog = {
    skill: 'arch-define-entity',
    status: 'DONE',
    persona_path: personaPath,
    log_path: logPath,
    persona_id: persona.persona_id,
    brand_archetype: persona.brand_archetype,
    temperament: persona.temperament,
    deterministic_seed: deterministicSeed
  };
  writeJson(logPath, log);
  return log;
}

export function runFromCli(handoffPath: string): void {
  if (!existsSync(handoffPath)) {
    halt('missing_handoff', 'Handoff path does not exist.', { handoffPath });
  }
  const log = generatePersona(readJson<PartialPersonaHandoff>(handoffPath));
  console.log(`DONE\nLog: ${log.log_path}`);
}

function canonicalBlacklist(blacklist: BlacklistCell[]): string {
  return blacklist
    .map((cell) => `${cell.brand_archetype}:${cell.temperament}`)
    .sort((left, right) => left.localeCompare(right))
    .join(',');
}

function canonicalIdentityBlacklist(blacklist: string[]): string {
  return [...blacklist].sort((left, right) => left.localeCompare(right)).join(',');
}

// An about title names what the site's about page explains. Normalization
// lowercases, trims, drops punctuation (not spaced, so 'About Us!' equals
// 'about   us'), and collapses whitespace.
export function normalizeAboutTitle(title: string): string {
  return title.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
}

const ABOUT_TITLE_FORMULA = /^(?:about(?:\s+.+)?|our story)$/;

function loadIdentityPool(): IdentityPool {
  return readJson<IdentityPool>(join(skillDir, 'data', 'editorial-identities.json'));
}

export interface AboutTitleEntry {
  label: string;
  about_title: string | undefined;
}

// The refusal of a set of about titles, or null. Each entry is refused when
// empty, a formula, or equal after normalization to an earlier entry or to a
// held title. Held titles are never judged against each other.
export function aboutTitleRefusal(entries: ReadonlyArray<AboutTitleEntry>, held: ReadonlyArray<AboutTitleEntry> = []): string | null {
  const seen = new Map<string, string>(held.map((entry) => [normalizeAboutTitle(entry.about_title ?? ''), entry.label]));
  for (const entry of entries) {
    const normalized = normalizeAboutTitle(entry.about_title ?? '');
    if (normalized.length === 0 || ABOUT_TITLE_FORMULA.test(normalized)) {
      return entry.label + ' has an empty or formula about_title: ' + JSON.stringify(entry.about_title ?? null) + '.';
    }
    const holder = seen.get(normalized);
    if (holder !== undefined) {
      return holder + ' and ' + entry.label + ' share a normalized about_title: ' + JSON.stringify(normalized) + '.';
    }
    seen.set(normalized, entry.label);
  }
  return null;
}

export function assertAboutTitleCatalog(records: EditorialIdentity[]): void {
  const refusal = aboutTitleRefusal(records.map((record) => ({ label: 'Record ' + record.identity_id, about_title: record.about_title })));
  if (refusal !== null) {
    halt('about_title_catalog_invalid', refusal, { refusal });
  }
}

function identityPoolExhaustedMessage(poolSize: number, needed: number): string {
  return `Editorial identity pool exhausted: pool has ${poolSize} records but ${needed} are needed.`;
}

export function assertIdentityPoolFits(poolSize: number, siteCount: number): void {
  if (siteCount > poolSize) {
    halt('identity_pool_exhausted', identityPoolExhaustedMessage(poolSize, siteCount), { pool_size: poolSize, needed: siteCount });
  }
}

export function selectEditorialIdentity(records: EditorialIdentity[], blacklist: string[], seed: string): EditorialIdentity {
  const blocked = new Set(blacklist);
  const eligible = [...records]
    .sort((left, right) => left.identity_id.localeCompare(right.identity_id))
    .filter((record) => !blocked.has(record.identity_id));
  if (eligible.length === 0) {
    halt('identity_pool_exhausted', identityPoolExhaustedMessage(records.length, blocked.size + 1), { pool_size: records.length, needed: blocked.size + 1 });
  }
  return pick(eligible, seed, EDITORIAL_IDENTITY_LABEL);
}

export function hashIndex(length: number, seed: string, label: string): number {
  const hash = sha256(`${seed}|${label}`);
  return Number(BigInt(`0x${hash.slice(0, 12)}`) % BigInt(length));
}

function pick<T>(items: readonly T[], seed: string, label: string): T {
  return items[hashIndex(items.length, seed, label)];
}

function pickMany<T>(items: readonly T[], count: number, seed: string, label: string): T[] {
  return [...new Set(items)]
    .sort((left, right) => sha256(`${seed}|${label}|${String(left)}`).localeCompare(sha256(`${seed}|${label}|${String(right)}`)))
    .slice(0, count);
}

function selectCell(inputs: HandoffInputs, cells: ArchetypeCell[], deterministicSeed: string): ArchetypeCell {
  const override = inputs.archetype_override;
  if (override?.temperament) {
    return findCell(cells, override.brand_archetype, override.temperament);
  }
  if (override) {
    const temperament = pick(TEMPERAMENTS, deterministicSeed, `override:${override.brand_archetype}`);
    return findCell(cells, override.brand_archetype, temperament);
  }

  const blocked = new Set(inputs.archetype_blacklist.map((cell) => `${cell.brand_archetype}:${cell.temperament}`));
  const eligibleBrands = siteTypeEligibility[inputs.site_type];
  const eligible = cells.filter((cell) => eligibleBrands.includes(cell.brand_archetype) && !blocked.has(`${cell.brand_archetype}:${cell.temperament}`));
  if (eligible.length === 0) {
    halt('all_cells_blacklisted', 'Automatic selection has no remaining persona cells.', { blacklist_size: blocked.size });
  }
  return pick(eligible, deterministicSeed, 'persona-cell');
}

function findCell(cells: ArchetypeCell[], brand: BrandArchetype, temperament: Temperament): ArchetypeCell {
  const cell = cells.find((candidate) => candidate.brand_archetype === brand && candidate.temperament === temperament);
  if (!cell) {
    halt('missing_archetype_cell', 'The voice prior matrix is missing a required cell.', { brand, temperament });
  }
  return cell;
}

function titleWords(value: string): string {
  return value
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .map((word) => `${word[0].toUpperCase()}${word.slice(1).toLowerCase()}`)
    .join(' ');
}

function compactBusinessName(name: string): string {
  const clean = name.replace(/[^A-Za-z0-9 &',.\-]/g, ' ').replace(/\s+/g, ' ').trim();
  if (clean.length <= 64) return clean;
  return clean.split(' ').reduce((current, word) => {
    const next = current.length === 0 ? word : `${current} ${word}`;
    return next.length <= 64 ? next : current;
  }, '');
}

const NAME_TEMPLATES: Record<SiteType, readonly string[]> = {
  partner_business: ['{descriptor} {stem} {type_suffix}', '{geo} {stem} {type_suffix}', '{stem} & {descriptor} {type_suffix}'],
  review_or_comparison: ['{descriptor} {topic} Review', '{geo} {topic} Guide', '{stem} {topic} Ratings'],
  info_or_blog: ['{geo} {topic} Journal', '{descriptor} {topic} Notes', '{stem} {publication_suffix}'],
  local_qa: ['{geo} {topic} Answers', '{descriptor} {topic} Desk', '{stem} {publication_suffix}']
};

function nameWordList(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
}

// name-rule.md: equal normalized word lists clash; otherwise strip the longest
// common prefix and suffix and clash when the shared span is at least two
// words and each remainder is at most two words.
export function businessNamesClash(left: string, right: string): boolean {
  const leftWords = nameWordList(left);
  const rightWords = nameWordList(right);
  if (leftWords.join(' ') === rightWords.join(' ')) return true;
  let prefix = 0;
  while (prefix < leftWords.length && prefix < rightWords.length && leftWords[prefix] === rightWords[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < leftWords.length - prefix && suffix < rightWords.length - prefix &&
    leftWords[leftWords.length - 1 - suffix] === rightWords[rightWords.length - 1 - suffix]
  ) suffix++;
  return prefix + suffix >= 2 && leftWords.length - prefix - suffix <= 2 && rightWords.length - prefix - suffix <= 2;
}

// The one working_title rule: a title must pass the persona name rule and
// clear every fixed name held by another site.
export function workingTitleRefusal(
  siteId: string,
  title: string,
  fixed: ReadonlyArray<{ name: string; site_id: string }>
): { code: 'WORKING_TITLE_INVALID' | 'WORKING_TITLE_CLASH'; detail: string } | null {
  if (!BUSINESS_NAME_PATTERN.test(title)) {
    return { code: 'WORKING_TITLE_INVALID', detail: siteId + ': working_title "' + title + '" fails the persona name rule ' + BUSINESS_NAME_PATTERN.source };
  }
  const holder = fixed.find((entry) => entry.site_id !== siteId && businessNamesClash(entry.name, title));
  return holder === undefined
    ? null
    : { code: 'WORKING_TITLE_CLASH', detail: siteId + ': working_title "' + title + '" clashes with ' + holder.site_id + ' name "' + holder.name + '"' };
}

export type NameInputs = Pick<HandoffInputs, 'geography' | 'site_type'>;

export interface NamePoolData {
  pool: NamePool;
  topics: string[];
}

export function loadNamePoolData(inputs: HandoffInputs, cell: Pick<ArchetypeCell, 'brand_archetype'>): NamePoolData {
  const poolPath = join(inputs.pool_paths.name_pool_dir, `${cell.brand_archetype}.json`);
  const topicsPath = inputs.pool_paths.name_topics.kind === 'archetype_pool'
    ? undefined
    : inputs.pool_paths.name_topics.name_topics_path;
  // The preview reads these files before planSites' assertPoolPathsExist can
  // name the missing path; raise the same typed failure here.
  if (!existsSync(poolPath)) {
    halt('POOL_PATH_MISSING', 'Pool path does not exist.', { path: poolPath });
  }
  if (topicsPath !== undefined && !existsSync(topicsPath)) {
    halt('POOL_PATH_MISSING', 'Pool path does not exist.', { path: topicsPath });
  }
  const pool = readJson<NamePool>(poolPath);
  const topics = topicsPath === undefined ? pool.topics : readJson<NameTopics>(topicsPath).topics;
  return { pool, topics };
}

function renderNameCandidate(pool: NamePool, topics: string[], inputs: NameInputs, deterministicSeed: string): string {
  const template = pick(NAME_TEMPLATES[inputs.site_type], deterministicSeed, 'name-template');
  const replacements: Record<string, string> = {
    descriptor: pick(pool.descriptors, deterministicSeed, 'name-descriptor'),
    stem: pick(pool.stems, deterministicSeed, 'name-stem'),
    topic: pick(topics, deterministicSeed, 'name-topic'),
    geo: titleWords(inputs.geography),
    type_suffix: pick(pool.type_suffixes, deterministicSeed, 'name-type-suffix'),
    publication_suffix: pick(pool.publication_suffixes, deterministicSeed, 'name-publication-suffix')
  };
  return compactBusinessName(template.replace(/\{([a-z_]+)\}/g, (_match, key: string) => replacements[key]));
}

// The drawn name — index 0 of businessNameCandidates without enumerating.
// The preview checks it first and enumerates only when it clashes.
export function businessNameDrawn(inputs: NameInputs, { pool, topics }: NamePoolData, deterministicSeed: string): string {
  const drawn: string = renderNameCandidate(pool, topics, inputs, deterministicSeed);
  if (!BUSINESS_NAME_PATTERN.test(drawn)) {
    halt('business_name_invalid', 'Generated business_name does not match the display-name contract.', { rendered: drawn });
  }
  return drawn;
}

// Every renderable name for this site's templates, first the drawn candidate,
// then the rest consumed in pick-order (hashIndex over the remaining list with
// swap-remove under 'name-candidates|n'). Index 0 is exactly today's rendered
// name, so renderBusinessName cannot drift from the allocation list.
export function businessNameCandidates(inputs: NameInputs, data: NamePoolData, deterministicSeed: string): string[] {
  const { pool, topics }: NamePoolData = data;
  const drawn: string = businessNameDrawn(inputs, data, deterministicSeed);
  const rendered = new Set<string>();
  for (const template of NAME_TEMPLATES[inputs.site_type]) {
    let prefixes = [''];
    for (const token of template.split(' ')) {
      const options = token === '{descriptor}' ? pool.descriptors
        : token === '{stem}' ? pool.stems
        : token === '{topic}' ? topics
        : token === '{geo}' ? [titleWords(inputs.geography)]
        : token === '{type_suffix}' ? pool.type_suffixes
        : token === '{publication_suffix}' ? pool.publication_suffixes
        : [token];
      prefixes = prefixes.flatMap((prefix) => options.map((option) => `${prefix} ${option}`.trim()));
    }
    for (const name of prefixes) rendered.add(compactBusinessName(name));
  }
  const rest = [...rendered].filter((name) => name !== drawn && BUSINESS_NAME_PATTERN.test(name));
  const ordered = [drawn];
  for (let attempt = 0; rest.length > 0; attempt++) {
    const index = hashIndex(rest.length, deterministicSeed, `name-candidates|${attempt}`);
    ordered.push(rest[index]);
    rest[index] = rest[rest.length - 1];
    rest.pop();
  }
  return ordered;
}

export interface NameAllocationSuccess {
  name: string;
}

export interface NameAllocationExhausted {
  code: 'BUSINESS_NAME_EXHAUSTED';
  detail: string;
  details: { need: number; have: number };
}

// The preview's one-name allocation step, exported so a too-small parsed pool
// exercises the production branch, not a copied loop: check the drawn name,
// enumerate only when it clashes, take the first candidate that clears every
// reserved name held by another site. `siteId` excludes the caller's own
// reserved entry and names the failure.
export function allocateBusinessName(
  siteId: string,
  inputs: NameInputs,
  data: NamePoolData,
  deterministicSeed: string,
  reserved: Array<{ name: string; site_id: string }>
): NameAllocationSuccess | NameAllocationExhausted {
  const reservedForSite = reserved.filter((entry) => entry.site_id !== siteId);
  const clears = (candidate: string): boolean => reservedForSite.every((entry) => !businessNamesClash(entry.name, candidate));
  const drawn = businessNameDrawn(inputs, data, deterministicSeed);
  const candidates = clears(drawn) ? [drawn] : businessNameCandidates(inputs, data, deterministicSeed);
  const clearing = candidates.find(clears);
  if (clearing !== undefined) return { name: clearing };
  const blockers = [...new Map(reservedForSite
    .filter((entry) => candidates.some((candidate) => businessNamesClash(entry.name, candidate)))
    .map((entry) => [entry.name + ' (' + entry.site_id + ')', entry] as const)
  ).keys()].sort().slice(0, 10);
  return {
    code: 'BUSINESS_NAME_EXHAUSTED',
    detail: siteId + ': 0 clearing of ' + candidates.length + ' candidates; clashing reserved: ' + blockers.join(', '),
    details: { need: 1, have: 0 }
  };
}

function renderBusinessName(inputs: HandoffInputs, cell: ArchetypeCell, deterministicSeed: string): string {
  if (inputs.business_name !== undefined) return inputs.business_name;
  if (inputs.business_name_override) return inputs.business_name_override;
  return businessNameDrawn(inputs, loadNamePoolData(inputs, cell), deterministicSeed);
}

function renderTemplate(template: string, inputs: HandoffInputs, cell: ArchetypeCell, businessName: string): string {
  return template
    .replaceAll('{business_name}', businessName)
    .replaceAll('{niche}', inputs.niche)
    .replaceAll('{geography}', inputs.geography)
    .replaceAll('{brand_archetype}', cell.brand_archetype.replaceAll('_', ' '))
    .replaceAll('{temperament}', cell.temperament);
}

function affinityMatches(entry: TransitionEntry, brand: BrandArchetype): boolean {
  return entry.archetype_affinity.includes(brand);
}

function composeVoiceSeed(cell: ArchetypeCell, deterministicSeed: string): VoiceSeed {
  const transitions = readJson<TransitionPool>(join(skillDir, 'data', 'voice-pools', 'transitions.json'));
  const banned = readJson<TransitionPool>(join(skillDir, 'data', 'voice-pools', 'banned-transitions.json'));
  const signatureTransitions = pickMany(
    transitions.entries.filter((entry) => affinityMatches(entry, cell.brand_archetype)).map((entry) => entry.phrase),
    7,
    deterministicSeed,
    'signature-transitions'
  );
  const signatureSet = new Set(signatureTransitions);
  const bannedTransitions = pickMany(
    banned.entries
      .filter((entry) => affinityMatches(entry, cell.brand_archetype))
      .map((entry) => entry.phrase)
      .filter((phrase) => !signatureSet.has(phrase)),
    7,
    deterministicSeed,
    'banned-transitions'
  );
  const overlap = bannedTransitions.filter((phrase) => signatureSet.has(phrase));
  if (overlap.length > 0) {
    halt('transition_intersection_nonempty', 'signature_transitions and banned_transitions must not overlap.', { overlap });
  }
  return {
    sentence_length_band: cell.sentence_length_band_seed,
    formality: cell.formality_seed,
    signature_transitions: signatureTransitions,
    banned_transitions: bannedTransitions,
    sensory_preference: cell.sensory_preference_seed,
    clause_depth_target: cell.clause_depth_target_seed
  };
}

const personaAjv = new Ajv2020({ allErrors: true, strict: false });
let personaValidator: { path: string; mtimeMs: number; size: number; validate: ValidateFunction } | null = null;

// The compiled persona.schema.json validator, shared with persona-contract.ts.
export function personaSchemaValidator(): ValidateFunction<Persona> {
  const schemaPath = join(skillDir, 'data', 'persona.schema.json');
  const { mtimeMs, size } = statSync(schemaPath);
  if (!personaValidator || personaValidator.path !== schemaPath || personaValidator.mtimeMs !== mtimeMs || personaValidator.size !== size) {
    const schema = readJson<object>(schemaPath);
    // Fresh instance per schema version: persona.schema.json carries $id, so
    // recompiling a mutated file on a shared instance throws.
    personaValidator = { path: schemaPath, mtimeMs, size, validate: new Ajv2020({ allErrors: true, strict: false }).compile(schema) };
  }
  return personaValidator.validate as ValidateFunction<Persona>;
}

function validatePersona(persona: Persona): void {
  const personaId = persona.persona_id;
  const validate = personaSchemaValidator();
  if (!validate(persona)) {
    halt('persona_schema_invalid', personaAjv.errorsText(validate.errors), { persona_id: personaId });
  }
}

if (import.meta.main) {
  const handoffPath = Bun.argv[2];
  if (!handoffPath) {
    halt('missing_handoff', 'Pass the handoff JSON path as the first argument.', {});
  }
  runFromCli(handoffPath);
}
