// schema-mapper.ts: renders each sitemap page through its arch-discover-page-schema
// mapping cell (template_id + flat token substitution) into the 02-schema document.
// Owns plan D5: the #50.3 top-entity reorder, the process.md purity gates inline,
// and the #50.1 identity-binding preimage.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import type { ValidateFunction } from 'ajv';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { geoKey } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { SiteGeography } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { PageKind, SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';

// EntityIntake mirrors $defs.entity_intake in satellite-network-config.schema.json.
export interface EntityIntake {
  address_mode?: 'street' | 'service_area_only';
  streetAddress: string;
  addressLocality: string;
  addressRegion: string;
  addressCountry: string;
  postalCode: string;
  telephone: string;
  geo: { latitude: number; longitude: number };
  openingHours: string;
  priceRange: string;
  relationship_to_client: 'owned' | 'authorized_partner' | 'subsidiary' | 'franchise' | 'affiliate';
  authorization_note: string;
}

// Sitemap mirrors arch-differentiate-satellite-anatomy/data/sitemap.schema.json.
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

export interface SchemaClient {
  name: string;
  primary_site: string;
  expert_name?: string;
  expert_title?: string;
}

// SchemaProvider is the dossier record shape used by providers.schema.json geographies[].providers.
export interface SchemaProvider {
  name: string;
  website: { value: string };
}

export interface SchemaPage {
  page_kind: PageKind;
  template_id: string;
  entities: string[];
  payload: Record<string, unknown>[];
}

export interface SiteSchema {
  _schema_version: '0.1.0';
  _identity_binding_hash: string;
  site_id: string;
  site_type: SiteType;
  pages: Record<string, SchemaPage>;
}

export interface MappingCell {
  template_id: string;
  top_entity: string;
  entities: string[];
}

export interface ForbiddenException {
  page_kind: string;
  path: string;
}

export interface ForbiddenRule {
  type: string;
  // enforcePurity only narrows 'top_level': 'outside_qapage' and
  // 'outside_question' are enforced as any-depth (fail-closed), so the
  // exceptions list is the only relief from a match.
  scope: 'top_level' | 'any_depth' | 'outside_qapage' | 'outside_question';
  exceptions: ForbiddenException[];
}

export interface MappingFile {
  site_types: string[];
  cells: Record<string, Record<string, MappingCell>>;
  forbidden_entities_per_site_type: Record<string, ForbiddenRule[]>;
}

export interface SchemaTemplate {
  template_id: string;
  page_kind: string;
  '@graph': Record<string, unknown>[];
}

export interface SchemaMapperSources {
  mapping: MappingFile;
  templates: Record<string, SchemaTemplate>;
  outputSchema: Record<string, unknown>;
}

export class SchemaMapperError extends Error {
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(code: string, details: Record<string, unknown>) {
    super(JSON.stringify({ error_code: code, ...details }));
    this.name = 'SchemaMapperError';
    this.code = code;
    this.details = details;
  }
}

function refuse(code: string, details: Record<string, unknown>): never {
  throw new SchemaMapperError(code, details);
}

const schemaSkillDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'arch-discover-page-schema');

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

interface SourceFileStat {
  mtimeMs: number;
  size: number;
}

let sourcesCache: { stats: Map<string, SourceFileStat>; sources: SchemaMapperSources } | null = null;

function statSourceFiles(mapping: MappingFile): Map<string, SourceFileStat> {
  const files = [path.join(schemaSkillDir, 'mapping.json'), path.join(schemaSkillDir, 'schema.schema.json')];
  for (const siteType of Object.keys(mapping.cells)) {
    for (const cell of Object.values(mapping.cells[siteType])) {
      files.push(path.join(schemaSkillDir, 'templates', cell.template_id + '.json'));
    }
  }
  const stats = new Map<string, SourceFileStat>();
  for (const file of files) {
    const s = fs.statSync(file);
    stats.set(file, { mtimeMs: s.mtimeMs, size: s.size });
  }
  return stats;
}

function statsMatch(a: Map<string, SourceFileStat>, b: Map<string, SourceFileStat>): boolean {
  if (a.size !== b.size) return false;
  for (const [file, stat] of a) {
    const other = b.get(file);
    if (other === undefined || other.mtimeMs !== stat.mtimeMs || other.size !== stat.size) return false;
  }
  return true;
}

function loadSchemaSources(): SchemaMapperSources {
  if (sourcesCache !== null && statsMatch(sourcesCache.stats, statSourceFiles(sourcesCache.sources.mapping))) {
    return sourcesCache.sources;
  }
  const mapping = readJson<MappingFile>(path.join(schemaSkillDir, 'mapping.json'));
  const templates: Record<string, SchemaTemplate> = {};
  for (const siteType of Object.keys(mapping.cells)) {
    for (const cell of Object.values(mapping.cells[siteType])) {
      templates[cell.template_id] = readJson<SchemaTemplate>(path.join(schemaSkillDir, 'templates', cell.template_id + '.json'));
    }
  }
  const sources: SchemaMapperSources = {
    mapping,
    templates,
    outputSchema: readJson<Record<string, unknown>>(path.join(schemaSkillDir, 'schema.schema.json'))
  };
  sourcesCache = { stats: statSourceFiles(mapping), sources };
  return sources;
}

const OMIT = '\u0000omit';  // sentinel: drop the key carrying this rendered value (service_area_only streetAddress)

const RELATIONSHIPS = ['owned', 'authorized_partner', 'subsidiary', 'franchise', 'affiliate'] as const;

// entity-intake.md: required fields for partner_business; missing or empty halts
// MISSING_ENTITY_INTAKE, malformed geo or enum values halt INVALID_ENTITY_INTAKE.
function requireIntake(intake: EntityIntake | null, siteType: SiteType): EntityIntake | null {
  if (siteType !== 'partner_business') return intake;
  if (intake === null || intake === undefined) {
    refuse('MISSING_ENTITY_INTAKE', { site_type: siteType, message: 'entity_intake is required for partner_business.' });
  }
  const record = JSON.parse(JSON.stringify(intake)) as Record<string, unknown>;
  const missing = [
    'streetAddress',
    'addressLocality',
    'addressRegion',
    'addressCountry',
    'postalCode',
    'telephone',
    'geo',
    'openingHours',
    'priceRange',
    'relationship_to_client',
    'authorization_note'
  ].filter((field) => {
    const value = record[field];
    if (value === undefined || value === null) return true;
    if (field === 'streetAddress' || field === 'postalCode') return false; // may be empty (service_area_only / not applicable)
    return typeof value === 'string' && value.length === 0;
  });
  if (missing.length > 0) {
    refuse('MISSING_ENTITY_INTAKE', { site_type: siteType, missing: missing.join(','), message: 'entity_intake is missing required fields.' });
  }
  const mode = intake.address_mode ?? 'street';
  if (mode === 'street' && intake.streetAddress.length === 0) {
    refuse('MISSING_ENTITY_INTAKE', { site_type: siteType, missing: 'streetAddress', message: 'streetAddress is empty outside service_area_only.' });
  }
  if (typeof intake.geo.latitude !== 'number' || !Number.isFinite(intake.geo.latitude)
    || typeof intake.geo.longitude !== 'number' || !Number.isFinite(intake.geo.longitude)
    || !RELATIONSHIPS.includes(intake.relationship_to_client)) {
    refuse('INVALID_ENTITY_INTAKE', { site_type: siteType, message: 'entity_intake carries malformed geo or relationship_to_client.' });
  }
  return intake;
}

// sha256(canonical_json(intake) + "|" + personaId + "|" + geoKey(geography) + "|" + seedHex);
// canonical JSON is stableJsonForHash; the intake slot is JSON null when intake is absent (#50.1).
export function identityBindingHash(intake: EntityIntake | null, personaId: string, geography: SiteGeography, seedHex: string): string {
  const canonical = stableJsonForHash(intake === null ? null : JSON.parse(JSON.stringify(intake)));
  return sha256(canonical + '|' + personaId + '|' + geoKey(geography) + '|' + seedHex);
}

function substituteString(template: string, tokens: Readonly<Record<string, string>>, context: Record<string, unknown>): string {
  return template.replace(/\{\{([^{}]+)\}\}/g, (_match, rawToken: string) => {
    const token = rawToken.trim();
    const value = tokens[token];
    if (value === undefined) {
      refuse('MISSING_TOKEN', { ...context, token, message: 'Producer-bound token has no source value.' });
    }
    return value;
  });
}

function renderValue(value: unknown, tokens: Readonly<Record<string, string>>, context: Record<string, unknown>): unknown {
  if (typeof value === 'string') return substituteString(value, tokens, context);
  if (Array.isArray(value)) return value.map((entry) => renderValue(entry, tokens, context));
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record['$ref'] === 'string') return { $ref: record['$ref'] }; // content-weaver markers pass verbatim
    const rendered: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(record)) {
      const next = renderValue(entry, tokens, context);
      if (next !== OMIT) rendered[key] = next;
    }
    return rendered;
  }
  return value;
}

interface TypeOccurrence {
  type: string;
  path: string;
  topLevel: boolean;
}

function collectTypes(value: unknown, pathLabel: string, topLevel: boolean, found: TypeOccurrence[]): void {
  if (Array.isArray(value)) {
    for (const entry of value) collectTypes(entry, pathLabel + '[*]', false, found);
    return;
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record['@type'] === 'string') found.push({ type: record['@type'], path: pathLabel, topLevel });
    for (const [key, entry] of Object.entries(record)) collectTypes(entry, pathLabel + '.' + key, false, found);
  }
}

// process.md steps 26-29: payload[0] must be the cell top_entity (the mapper reorders the
// rendered graph to put it first, fixing #50.3) and forbidden types must not appear.
// The brief's hard gate adds a blanket refusal for Review and Person at any depth; the
// Person half lifts only for local_qa when a client expert backs the answer author.
function enforcePurity(
  siteType: SiteType,
  pageKind: PageKind,
  slug: string,
  cell: MappingCell,
  rules: ForbiddenRule[],
  payload: Record<string, unknown>[],
  hasExpert: boolean
): void {
  const context = { site_type: siteType, page_kind: pageKind, slug };
  const topIndex = payload.findIndex((node) => node['@type'] === cell.top_entity);
  if (topIndex === -1) {
    refuse('TYPE_PURITY_POSITIVE', { ...context, top_entity: cell.top_entity, message: 'No payload node matches the mapping top entity.' });
  }
  const [topNode] = payload.splice(topIndex, 1);
  payload.unshift(topNode);
  const occurrences: TypeOccurrence[] = [];
  for (const node of payload) collectTypes(node, 'payload[*]', true, occurrences);
  const banned = occurrences.find(
    (occurrence) => occurrence.type === 'Review' || (occurrence.type === 'Person' && !(siteType === 'local_qa' && hasExpert))
  );
  if (banned !== undefined) {
    refuse('TYPE_PURITY_NEGATIVE', { ...context, type: banned.type, path: banned.path, message: 'Review and Person markup are never emitted.' });
  }
  for (const rule of rules) {
    for (const occurrence of occurrences.filter((item) => item.type === rule.type)) {
      const excepted = rule.exceptions.some((exception) => exception.page_kind === pageKind && exception.path === occurrence.path);
      const applies = rule.scope === 'top_level' ? occurrence.topLevel : true;
      if (applies && !excepted) {
        refuse('TYPE_PURITY_NEGATIVE', { ...context, type: rule.type, path: occurrence.path, scope: rule.scope, message: 'Forbidden entity type appears outside its documented exception.' });
      }
    }
  }
}

function hasExpertAuthor(client: SchemaClient): boolean {
  return client.expert_name !== undefined && client.expert_name.length > 0;
}

function pageTokens(page: SitemapPage, args: RenderArgs, context: Record<string, unknown>): Record<string, string> {
  const tokens: Record<string, string> = {
    'persona.business_name': args.persona.business_name,
    'site.base_url': args.siteBaseUrl.replace(/\/+$/, ''),
    'page.path': page.url_path,
    'page.display_title': page.display_title
  };
  // entity-intake.md: for partner_business the address fields come from intake, not geography.
  const intake = args.intake;
  const bindAddress = args.siteType === 'partner_business' && intake !== null ? intake : null;
  tokens['geography.city'] = bindAddress?.addressLocality ?? args.geography.city;
  tokens['geography.region'] = bindAddress?.addressRegion ?? args.geography.region;
  tokens['geography.country'] = bindAddress?.addressCountry ?? args.geography.country;
  // nap.* resolves from entity_intake only; without intake the tokens stay undefined so a
  // nap-bearing template refuses MISSING_TOKEN instead of silently emitting empty strings.
  if (intake !== null) {
    tokens['nap.streetAddress'] = (intake.address_mode ?? 'street') === 'service_area_only' ? OMIT : intake.streetAddress;
    tokens['nap.postalCode'] = intake.postalCode;
    tokens['nap.telephone'] = intake.telephone;
    tokens['nap.geo.latitude'] = String(intake.geo.latitude);
    tokens['nap.geo.longitude'] = String(intake.geo.longitude);
    tokens['nap.openingHours'] = intake.openingHours;
    tokens['nap.priceRange'] = intake.priceRange;
  }
  if (page.city !== undefined) tokens['page.locality'] = page.city;
  if (page.question_text !== undefined) tokens['page.question_text'] = page.question_text;
  if (page.topic_slug !== undefined) tokens['page.topic_slug'] = page.topic_slug;
  if (page.geo_scope !== undefined) tokens['page.geo_scope'] = page.geo_scope;
  if (page.page_kind === 'provider_review') {
    if (page.provider_name === undefined || page.provider_name.length === 0) {
      refuse('SITEMAP_MISSING_PROVIDER_NAME', { ...context, message: 'provider_review page is missing provider_name.' });
    }
    tokens['provider.name'] = page.provider_name;
    const record = (args.providers ?? []).find((provider) => provider.name === page.provider_name);
    if (record !== undefined) tokens['provider.website'] = record.website.value;
  }
  if (args.client !== undefined) {
    const hasExpert = hasExpertAuthor(args.client);
    tokens['client.name'] = args.client.name;
    tokens['client.primary_site'] = args.client.primary_site;
    tokens['client.expert_name'] = args.client.expert_name ?? '';
    tokens['client.expert_title'] = args.client.expert_title ?? '';
    tokens['answer_author.type'] = hasExpert ? 'Person' : 'Organization';
    tokens['answer_author.name'] = hasExpert ? args.client.expert_name! : args.client.name;
    tokens['answer_author.job_title'] = args.client.expert_title !== undefined && args.client.expert_title.length > 0 ? args.client.expert_title : OMIT;
  }
  return tokens;
}

interface RenderArgs {
  siteType: SiteType;
  sitemap: Sitemap;
  persona: Persona;
  intake: EntityIntake | null;
  geography: SiteGeography;
  seedHex: string;
  siteBaseUrl: string;
  client?: SchemaClient;
  providers?: SchemaProvider[];
}

interface RenderFromSourcesArgs extends RenderArgs {
  sources: SchemaMapperSources;
}

const outputSchemaValidators = new WeakMap<object, ValidateFunction<SiteSchema>>();

export function renderSiteSchema(args: RenderArgs): SiteSchema {
  return renderSiteSchemaFromSources({ ...args, sources: loadSchemaSources() });
}

export function renderSiteSchemaFromSources(args: RenderFromSourcesArgs): SiteSchema {
  const bound = { ...args, intake: requireIntake(args.intake, args.siteType) };
  const { mapping, templates, outputSchema } = args.sources;
  let validate = outputSchemaValidators.get(outputSchema);
  if (validate === undefined) {
    validate = new Ajv2020({ allErrors: true, strict: false }).compile<SiteSchema>(outputSchema);
    outputSchemaValidators.set(outputSchema, validate);
  }
  const pages: Record<string, SchemaPage> = {};
  for (const sitemapPage of bound.sitemap.pages) {
    const context = { site_type: bound.siteType, page_kind: sitemapPage.page_kind, slug: sitemapPage.slug };
    const cell = mapping.cells[bound.siteType]?.[sitemapPage.page_kind];
    if (cell === undefined) {
      refuse('MAPPING_MISS', { site_type: bound.siteType, page_kind: sitemapPage.page_kind, slug: sitemapPage.slug, message: 'Mapping cell is missing for the provided site_type and page_kind.' });
    }
    const template = templates[cell.template_id];
    if (template === undefined) {
      refuse('TEMPLATE_MISSING', { ...context, template_id: cell.template_id, message: 'Mapping cell names a template file that is not loaded.' });
    }
    const tokens = pageTokens(sitemapPage, bound, context);
    const payload = template['@graph'].map((node) => renderValue(node, tokens, context) as Record<string, unknown>);
    enforcePurity(
      bound.siteType,
      sitemapPage.page_kind,
      sitemapPage.slug,
      cell,
      mapping.forbidden_entities_per_site_type[bound.siteType] ?? [],
      payload,
      bound.client !== undefined && hasExpertAuthor(bound.client)
    );
    pages[sitemapPage.slug] = {
      page_kind: sitemapPage.page_kind,
      template_id: cell.template_id,
      entities: [...cell.entities],
      payload
    };
  }
  const siteSchema: SiteSchema = {
    _schema_version: '0.1.0',
    _identity_binding_hash: identityBindingHash(bound.intake, bound.persona.persona_id, bound.geography, bound.seedHex),
    site_id: bound.sitemap.site_id,
    site_type: bound.siteType,
    pages
  };
  if (!validate(siteSchema)) {
    refuse('SCHEMA_INVALID', { site_type: bound.siteType, errors: JSON.stringify(validate.errors ?? []), message: 'Rendered schema document fails schema.schema.json.' });
  }
  return siteSchema;
}
