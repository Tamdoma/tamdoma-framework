#!/usr/bin/env bun
// SEO planning check: one SEO planning output (meta-mapping.md, schema-recommendations.md) against the page
// plan, the wireframes and the business records. Iterates the page plan's routes and prints every fault.
// The page plan must be stamped (arch-create-ia/scripts/stamp-page-plan.ts). Each meta-mapping row's Target
// Keyword and title tag are checked against the plan entry's `keyword`. A `-` keyword skips that check.
//
// Usage:
//   check-seo-plan.ts --plan <page-plan.yaml> --wireframes <W> --business <B> --deliverables <dir>
//
// Each fault prints `<CODE> <route> <detail>` and the run exits 1. A clean pass prints `SEO_PLAN_OK pages=<n>`
// and exits 0. Unreadable input exits 2 with the message on stderr. A missing flag exits 2 with usage.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { parseArgs } from 'node:util';
import { type Wireframes, WireframeError, joinRoute, readWireframes } from '../../_shared/libraries/wireframe/wireframe';
import { IaPlanError, type StampedEntry, readStampedPlan } from '../../arch-create-ia/scripts/ia-plan';
import { BusinessFactsError, type Yaml, factsFileExists, isRecord, readFactsYaml } from '../../admin-add-business-records/scripts/business-facts';

type MetaRecord = { route: string; title: string; description: string; h1: string; primary_keyword: string };
type SchemaEntity = { '@type': string | string[]; '@id': string };
type SchemaPlan = { templates: Record<string, { graph: SchemaEntity[] }>; routes: Record<string, { template: string }> };
type SchemaSource = { section: string } | { fact: string };
type SchemaSources = { routes: Record<string, Record<string, SchemaSource>> };
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

const requireJs = createRequire(import.meta.url);
const metaMapping = requireJs('../../_shared/libraries/meta-slice/meta-mapping.js') as {
  parseMetaMapping: (markdown: string) => Map<string, MetaRecord>;
  normalizeRouteKey: (route: string) => string;
  MetaMappingError: abstract new (...args: never[]) => Error;
};
const schemaPlan = requireJs('../../_shared/libraries/schema-plan/index.js') as {
  parseSchemaPlan: (markdown: string) => { plan: SchemaPlan } | { error: { code: string; message: string } };
};
const { normalizeRouteKey } = metaMapping;

class SeoPlanError extends Error {}

const META_FILE = 'meta-mapping.md';
const SCHEMA_FILE = 'schema-recommendations.md';
const SOURCES_BLOCK = /<!--\s*schema-sources:v1\s*-->[\s\S]*?```json[^\S\n]*\n([\s\S]*?)```/;
const YAML_FILE = /\.ya?ml$/;

function need(file: string): string {
  if (!existsSync(file)) throw new SeoPlanError(`${file} is missing`);
  return file;
}

const isObject = (value: Json): value is { [key: string]: Json } => typeof value === 'object' && value !== null && !Array.isArray(value);

function byRoute<T>(record: Record<string, T>, where: string): Map<string, T> {
  const map = new Map<string, T>();
  for (const [route, value] of Object.entries(record)) {
    const key = normalizeRouteKey(route);
    if (map.has(key)) throw new SeoPlanError(`${where}: route ${route} appears twice`);
    map.set(key, value);
  }
  return map;
}

function parseSource(value: Json, where: string): SchemaSource {
  if (isObject(value) && Object.keys(value).length === 1) {
    if (typeof value.section === 'string') return { section: value.section };
    if (typeof value.fact === 'string') return { fact: value.fact };
  }
  throw new SeoPlanError(`${where} must be {"section": "<id>"} or {"fact": "<file>[#key.path]"}`);
}

function readSources(markdown: string, file: string): SchemaSources {
  const block = markdown.match(SOURCES_BLOCK);
  if (block === null) throw new SeoPlanError(`${file}: no <!-- schema-sources:v1 --> fenced json block`);
  const raw = ((): Json => {
    try {
      return JSON.parse(block[1]!) as Json;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new SeoPlanError(`${file}: schema-sources block is not valid JSON: ${error.message}`);
    }
  })();
  if (!isObject(raw) || Object.keys(raw).join() !== 'routes' || !isObject(raw.routes))
    throw new SeoPlanError(`${file}: schema-sources block must be {"routes": {"<route>": {"<@id>": <source>}}}`);
  return {
    routes: Object.fromEntries(
      Object.entries(raw.routes).map(([route, entities]): [string, Record<string, SchemaSource>] => {
        if (!isObject(entities)) throw new SeoPlanError(`${file}: schema-sources routes.${route} must map entity @id to a source`);
        return [route, Object.fromEntries(Object.entries(entities).map(([id, source]) => [id, parseSource(source, `${file}: schema-sources routes.${route}.${id}`)]))];
      })
    )
  };
}

const filled = (value: Yaml): boolean =>
  typeof value === 'string'
    ? value.trim() !== ''
    : typeof value === 'number' || typeof value === 'boolean' || (Array.isArray(value) ? value.length > 0 : isRecord(value) && Object.keys(value).length > 0);

const step = (node: Yaml, key: string): Yaml =>
  Array.isArray(node) ? (/^\d+$/.test(key) ? node[Number(key)] : undefined) : isRecord(node) && Object.hasOwn(node, key) ? node[key] : undefined;

// Returns why the fact does not resolve, or null when it does.
function factFault(business: string, fact: string): string | null {
  const at = fact.indexOf('#');
  const file = at === -1 ? fact : fact.slice(0, at);
  const relative = path.relative(path.resolve(business), path.resolve(business, file));
  if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) return 'leaves the business folder';
  if (!factsFileExists(business, file) || !statSync(path.join(business, file)).isFile()) return 'file is missing';
  if (at === -1) return readFileSync(path.join(business, file), 'utf8').trim() === '' ? 'file is empty' : null;
  if (!YAML_FILE.test(file)) return 'a #key needs a YAML file';
  return filled(fact.slice(at + 1).split('.').reduce(step, readFactsYaml(business, file))) ? null : 'key is missing or blank';
}

const words = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word: string) => word !== '');

function keywordFaults(route: string, keyword: string, record: MetaRecord): string[] {
  if (keyword === '-') return [];
  const want = words(keyword);
  const titleWords = new Set<string>(words(record.title));
  const missing = want.filter((word: string) => !titleWords.has(word));
  return [
    ...(words(record.primary_keyword).join(' ') === want.join(' ') ? [] : [`SEO_PLAN_KEYWORD ${route} primary keyword "${record.primary_keyword}" is not the plan keyword "${keyword}"`]),
    ...(missing.length === 0 ? [] : [`SEO_PLAN_KEYWORD ${route} title tag "${record.title}" misses ${missing.join(', ')} of the plan keyword "${keyword}"`])
  ];
}

const typesOf = (entity: SchemaEntity): string[] => (typeof entity['@type'] === 'string' ? [entity['@type']] : entity['@type']);

function routeFaults(
  { route, keyword }: StampedEntry,
  meta: Map<string, MetaRecord>,
  plan: SchemaPlan,
  bindings: Map<string, { template: string }>,
  sources: Map<string, Record<string, SchemaSource>>,
  dupH1: Map<string, string[]>,
  wireframes: Wireframes,
  business: string
): string[] {
  const key = normalizeRouteKey(route);
  const record = meta.get(key);
  const metaFaults: string[] =
    record === undefined
      ? [`SEO_PLAN_PAGE_MISSING ${route} ${META_FILE} has no row`]
      : (
          [
            ['SEO_PLAN_TITLE_MISSING', 'title', record.title],
            ['SEO_PLAN_META_MISSING', 'description', record.description],
            ['SEO_PLAN_H1_MISSING', 'h1', record.h1]
          ] as const
        )
          .filter(([, , value]) => value.trim() === '')
          .map(([code, field]) => `${code} ${route} blank ${field} in ${META_FILE}`)
          .concat(keywordFaults(route, keyword, record));
  const peers = dupH1.get(key);
  if (peers !== undefined && record !== undefined) metaFaults.push(`SEO_PLAN_H1_DUPLICATE ${route} h1 "${record.h1}" is shared with ${peers.join(', ')}`);
  const binding = bindings.get(key);
  if (binding === undefined) return metaFaults;
  const routeSources = sources.get(key) ?? {};
  const schemaFaults = plan.templates[binding.template]!.graph.flatMap((entity: SchemaEntity): string[] => {
    const id = entity['@id'];
    const faq = typesOf(entity).includes('FAQPage') ? [`SEO_PLAN_FAQPAGE ${route} ${id} in template ${binding.template} is FAQPage`] : [];
    const source = routeSources[id];
    if (source === undefined) return [...faq, `SEO_PLAN_SOURCE_MISSING ${route} ${id} has no schema-sources entry`];
    if ('section' in source) {
      const view = joinRoute(wireframes, route);
      return view.sections.includes(source.section) ? faq : [...faq, `SEO_PLAN_SECTION_MISSING ${route} ${id} section ${source.section} is not in stem ${view.stem}`];
    }
    const fault = factFault(business, source.fact);
    return fault === null ? faq : [...faq, `SEO_PLAN_FACT_MISSING ${route} ${id} fact ${source.fact}: ${fault}`];
  });
  return [...metaFaults, ...schemaFaults];
}

function check(files: { plan: string; wireframes: string; business: string; deliverables: string }): { pages: number; faults: string[] } {
  const entries = readStampedPlan(need(files.plan));
  const routes = entries.map((entry: StampedEntry) => entry.route);
  const wireframes = readWireframes(need(files.wireframes));
  const business = need(files.business);
  const meta = metaMapping.parseMetaMapping(readFileSync(need(path.join(files.deliverables, META_FILE)), 'utf8'));
  const schemaFile = need(path.join(files.deliverables, SCHEMA_FILE));
  const markdown = readFileSync(schemaFile, 'utf8');
  const parsed = schemaPlan.parseSchemaPlan(markdown);
  if ('error' in parsed) throw new SeoPlanError(`${schemaFile}: ${parsed.error.code}: ${parsed.error.message}`);
  const bindings = byRoute(parsed.plan.routes, `${schemaFile} schema-plan`);
  const sources = byRoute(readSources(markdown, schemaFile).routes, `${schemaFile} schema-sources`);
  const byH1 = new Map<string, string[]>();
  for (const route of routes) {
    const h1 = meta.get(normalizeRouteKey(route))?.h1.trim() ?? '';
    if (h1 === '') continue;
    byH1.set(h1, [...(byH1.get(h1) ?? []), route]);
  }
  const dupH1 = new Map<string, string[]>();
  for (const members of byH1.values())
    for (const route of members) if (members.length > 1) dupH1.set(normalizeRouteKey(route), members.filter((member: string) => member !== route));
  return { pages: routes.length, faults: entries.flatMap((entry: StampedEntry) => routeFaults(entry, meta, parsed.plan, bindings, sources, dupH1, wireframes, business)) };
}

const { values } = parseArgs({
  options: { plan: { type: 'string' }, wireframes: { type: 'string' }, business: { type: 'string' }, deliverables: { type: 'string' } },
  strict: true
});

if (values.plan === undefined || values.wireframes === undefined || values.business === undefined || values.deliverables === undefined) {
  process.stderr.write('usage: check-seo-plan.ts --plan <page-plan.yaml> --wireframes <W> --business <B> --deliverables <dir>\n');
  process.exit(2);
}

try {
  const result = check({ plan: values.plan, wireframes: values.wireframes, business: values.business, deliverables: values.deliverables });
  process.stdout.write(result.faults.length === 0 ? `SEO_PLAN_OK pages=${result.pages}\n` : `${result.faults.join('\n')}\n`);
  process.exit(result.faults.length === 0 ? 0 : 1);
} catch (error) {
  if (
    !(error instanceof SeoPlanError) &&
    !(error instanceof metaMapping.MetaMappingError) &&
    !(error instanceof WireframeError) &&
    !(error instanceof IaPlanError) &&
    !(error instanceof BusinessFactsError)
  )
    throw error;
  process.stderr.write(`${error.message}\n`);
  process.exit(2);
}
