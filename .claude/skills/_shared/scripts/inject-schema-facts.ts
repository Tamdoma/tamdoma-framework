#!/usr/bin/env bun
// Schema-facts injector: reads the marked machine plan in
// schema-recommendations.md through the shared schema-plan reader, resolves
// declared bracket tokens from a facts file, and prints one
// { "<route>": schema_facts } map to stdout. schema_facts shape:
// { route, template, graph, token_values, required_relationships } — graph is
// the bound template's entity array with resolved values substituted into its
// strings ([site-url] and {site-url} spellings both match the declared token
// site-url); the worker emits it as the page's @graph verbatim. token_values
// records the resolved map; required_relationships carries the template's
// derived relationships with the same substitution applied.
//
// Usage: bun inject-schema-facts.ts <schema-recommendations.md> <facts.json>
// facts.json: { "tokens": { "<name>": "<value>" }, "routes": { "<route>": { "<name>": "<value>" } } }
// — tokens holds site/business-wide values, routes holds per-route values.
// Every planned route needs a routes entry ({} is enough when globals cover
// it); merge order is globals, then route facts, then the plan's own
// route tokens (producer-stamped values win). A declared token with no value
// stays unresolved in the graph and out of token_values — the verifier owns
// that failure, not dispatch.
//
// Exit 0 prints the facts map. Input failures exit 1 with SCHEMA_PLAN_* codes
// (reader, verbatim) or SCHEMA_FACTS_MISSING:<route|path> on stderr.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { parseSchemaPlan } = createRequire(import.meta.url)('../libraries/schema-plan/index.js') as {
  parseSchemaPlan(markdown: string):
    | { plan: SchemaPlan; error?: never }
    | { plan?: never; error: { code: string; message: string } };
};

type Json = Record<string, unknown>;
interface SchemaPlan {
  tokens: string[];
  templates: Record<string, Json>;
  routes: Record<string, { template: string; tokens: Record<string, string> }>;
}

const fail = (line: string): never => {
  process.stderr.write(line + '\n');
  process.exit(1);
};

const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

const isStringRecord = (v: unknown): v is Record<string, string> =>
  isRecord(v) && Object.values(v).every((e) => typeof e === 'string');

// Token spelling canonicalization, same rule the producers document:
// [Business Name] -> business-name, [Home_URL] -> home-url.
const canonical = (spelling: string): string => spelling.trim().toLowerCase().replace(/[\s_]+/g, '-');

const substitute = (value: unknown, resolved: Map<string, string>): unknown => {
  if (typeof value === 'string') {
    return value.replace(/[[{]([^\]{}[\]]+)[\]}]/g, (whole, name: string) => {
      const hit = resolved.get(canonical(name));
      return hit === undefined ? whole : hit;
    });
  }
  if (Array.isArray(value)) return value.map((e) => substitute(e, resolved));
  if (isRecord(value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, substitute(v, resolved)]));
  }
  return value;
};

const usage = (): never => {
  process.stderr.write('usage: inject-schema-facts.ts <schema-recommendations.md> <facts.json>\n');
  process.exit(2);
};

const main = (): void => {
  const [mdPath, factsPath] = process.argv.slice(2);
  if (!mdPath || !factsPath || process.argv.length !== 4) usage();

  let markdown: string;
  try {
    markdown = readFileSync(mdPath, 'utf8');
  } catch {
    fail('SCHEMA_PLAN_MISSING:' + mdPath + ' (unreadable schema-recommendations file)');
  }
  const parsed = parseSchemaPlan(markdown!);
  if (parsed.error) fail(parsed.error.code + ': ' + parsed.error.message);
  const plan = parsed.plan!;

  let facts: unknown;
  try {
    facts = JSON.parse(readFileSync(factsPath, 'utf8'));
  } catch (err) {
    fail('SCHEMA_FACTS_MISSING:' + factsPath + ' (' + (err instanceof Error ? err.message : String(err)) + ')');
  }
  if (!isRecord(facts)) fail('SCHEMA_FACTS_MISSING:' + factsPath + ' (facts must be a JSON object)');
  const globals = facts.tokens === undefined ? {} : facts.tokens;
  const routes = facts.routes === undefined ? {} : facts.routes;
  if (!isStringRecord(globals)) fail('SCHEMA_FACTS_MISSING:' + factsPath + ' (tokens must be a string map)');
  if (!isRecord(routes)) fail('SCHEMA_FACTS_MISSING:' + factsPath + ' (routes must be an object of per-route token maps)');
  for (const [route, entry] of Object.entries(routes)) {
    if (!isStringRecord(entry)) fail('SCHEMA_FACTS_MISSING:' + route + ' (routes entry must be a string map)');
  }

  const out: Record<string, Json> = {};
  for (const [route, binding] of Object.entries(plan.routes)) {
    if (!(route in routes)) fail('SCHEMA_FACTS_MISSING:' + route);
    const tokenValues: Record<string, string> = {
      ...globals,
      ...(routes[route] as Record<string, string>),
      ...binding.tokens,
    };
    const resolved = new Map(Object.entries(tokenValues).map(([k, v]) => [canonical(k), v]));
    const template = plan.templates[binding.template];
    out[route] = {
      route,
      template: binding.template,
      graph: substitute(template.graph, resolved) as Json[],
      token_values: tokenValues,
      required_relationships: substitute(template.required_relationships, resolved) as Json[],
    };
  }
  process.stdout.write(JSON.stringify(out, null, 2) + '\n');
};

if (import.meta.main) main();
