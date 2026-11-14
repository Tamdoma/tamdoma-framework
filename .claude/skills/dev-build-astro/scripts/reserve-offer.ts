#!/usr/bin/env bun
/**
 * reserve-offer.ts — reserve one offer's slug, folders and routes before assembly.
 *
 * Usage:
 *   bun reserve-offer.ts --workspace-root <dir> --slug <slug> --variants <csv>
 *       --forms-source-ref <receipt-path> --project-root <dir>
 *
 * Appends the offer's entry to <workspace-root>/deliverables/development/offers.yaml
 * (schema offers-v1). Refuses any slug, folder, or route already reserved by
 * another offer in offers.yaml or already present in the built site under
 * <project-root>/src/pages, src/offers, or public/offers, naming the collision.
 * Prints the OfferReservation result as JSON; exits 1 on collision.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import yaml from 'js-yaml';
import { offerRoutes } from '../../_shared/scripts/offer-routes';
import { routeKey } from '../../_shared/scripts/route-key';

export interface ReserveOfferInput {
  /** Directory holding deliverables/development/offers.yaml (the resolved /.spec/workspaces/<workspace>/ root). */
  workspaceRoot: string;
  /** Offer slug, e.g. offer-b. Also the route and folder namespace. */
  slug: string;
  /** Variant ids; one /<slug>/v/<variant> route per entry. */
  variants: string[];
  /** Provision receipt path recorded verbatim as forms_source_ref; never resolved or existence-checked here. */
  formsSourceRef: string;
  /** Astro project root used for the built-site collision scan. */
  projectRoot: string;
  /** Deterministic timestamp override for fixtures. */
  reservedAt?: string;
}

export interface OfferEntry {
  slug: string;
  reserved_at: string;
  folders: string[];
  routes: string[];
  optional_routes: string[];
  sitemap_urls: string[];
  form_entries: string[];
  forms_key_env: string;
  forms_source_ref: string;
}

export type OfferReservation =
  | { ok: true; entry: OfferEntry; offersYamlPath: string }
  | { ok: false; kind: 'slug' | 'folder' | 'route'; value: string; owner: string; message: string };

const OFFERS_SCHEMA = 'offers-v1';
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Single rule shared by reservation and forms-declaration: FORM_ACCESS_KEY_<SLUG>. */
export function formsKeyEnvFor(slug: string): string {
  return `FORM_ACCESS_KEY_${slug.toUpperCase().replaceAll('-', '_')}`;
}

function offersYamlPathFor(workspaceRoot: string): string {
  return join(workspaceRoot, 'deliverables', 'development', 'offers.yaml');
}

function loadOffersFile(offersYamlPath: string): { offers: OfferEntry[] } {
  if (!existsSync(offersYamlPath)) return { offers: [] };
  const doc = yaml.load(readFileSync(offersYamlPath, 'utf8'));
  if (doc === null || doc === undefined) return { offers: [] };
  if (typeof doc !== 'object' || !Array.isArray((doc as { offers?: unknown }).offers)) {
    throw new Error(`offers.yaml at ${offersYamlPath} is not an offers-v1 document`);
  }
  return doc as { offers: OfferEntry[] };
}

function buildEntry(input: ReserveOfferInput): OfferEntry {
  const slug = input.slug;
  const { routes, optional_routes, sitemap_urls } = offerRoutes(slug, input.variants);
  return {
    slug,
    reserved_at: input.reservedAt ?? new Date().toISOString(),
    folders: [`src/offers/${slug}/`, `public/offers/${slug}/`],
    routes,
    optional_routes,
    sitemap_urls,
    form_entries: [],
    forms_key_env: formsKeyEnvFor(slug),
    forms_source_ref: input.formsSourceRef,
  };
}

/** Extensions Astro file-based routing routes under src/pages: page and endpoint source forms. */
const ROUTED_EXTENSIONS = ['astro', 'md', 'mdx', 'ts', 'js', 'mts', 'mjs', 'cjs'];

/** True when route already resolves to a page in the built site (src/pages file or directory route, or a .page-map.json route). */
function routeInBuiltSite(projectRoot: string, route: string): boolean {
  const rel = route.replace(/^\/+/, '').replace(/\/+$/, '');
  const pagesDir = join(projectRoot, 'src', 'pages');
  const pageMapPath = join(projectRoot, '.page-map.json');
  const inPageMap =
    existsSync(pageMapPath) &&
    (JSON.parse(readFileSync(pageMapPath, 'utf8')) as { route: string }[]).some(
      (entry) => routeKey(entry.route) === routeKey(route)
    );
  return (
    inPageMap ||
    ROUTED_EXTENSIONS.some(
      (ext) => existsSync(join(pagesDir, `${rel}.${ext}`)) || existsSync(join(pagesDir, rel, `index.${ext}`))
    )
  );
}

function folderInBuiltSite(projectRoot: string, folder: string): boolean {
  return existsSync(join(projectRoot, folder.replace(/\/+$/, '')));
}

export function reserveOffer(input: ReserveOfferInput): OfferReservation {
  if (!SLUG_PATTERN.test(input.slug)) {
    throw new Error(`Invalid offer slug "${input.slug}" (expected kebab-case like offer-b)`);
  }
  if (input.variants.length === 0) {
    throw new Error(`Offer ${input.slug} needs at least one variant`);
  }

  const entry = buildEntry(input);
  const offersYamlPath = offersYamlPathFor(input.workspaceRoot);
  const existing = loadOffersFile(offersYamlPath).offers;
  const others = existing.filter((offer) => offer.slug !== input.slug);

  if (existing.some((offer) => offer.slug === input.slug)) {
    const message = `OFFER_SLUG_COLLISION: slug ${input.slug} already reserved by offer ${input.slug}`;
    return { ok: false, kind: 'slug', value: input.slug, owner: input.slug, message };
  }

  for (const folder of entry.folders) {
    const owner = others.find((offer) => offer.folders.includes(folder));
    if (owner) {
      const message = `OFFER_FOLDER_COLLISION: folder ${folder} already reserved by offer ${owner.slug}`;
      return { ok: false, kind: 'folder', value: folder, owner: owner.slug, message };
    }
  }
  const declaredRoutes = (offer: OfferEntry): string[] => [...offer.routes, ...(offer.optional_routes ?? [])];
  for (const route of declaredRoutes(entry)) {
    const owner = others.find((offer) => declaredRoutes(offer).includes(route));
    if (owner) {
      const message = `OFFER_ROUTE_COLLISION: route ${route} already reserved by offer ${owner.slug}`;
      return { ok: false, kind: 'route', value: route, owner: owner.slug, message };
    }
  }

  for (const folder of entry.folders) {
    if (folderInBuiltSite(input.projectRoot, folder)) {
      const message = `OFFER_FOLDER_COLLISION: folder ${folder} already present in built site at ${input.projectRoot}`;
      return { ok: false, kind: 'folder', value: folder, owner: 'built-site', message };
    }
  }
  for (const route of declaredRoutes(entry)) {
    if (routeInBuiltSite(input.projectRoot, route)) {
      const message = `OFFER_ROUTE_COLLISION: route ${route} already present in built site at ${input.projectRoot}`;
      return { ok: false, kind: 'route', value: route, owner: 'built-site', message };
    }
  }

  const doc = { $schema: OFFERS_SCHEMA, offers: [...existing.filter((o) => o.slug !== input.slug), entry] };
  mkdirSync(dirname(offersYamlPath), { recursive: true });
  writeFileSync(offersYamlPath, yaml.dump(doc, { lineWidth: -1 }));
  return { ok: true, entry, offersYamlPath };
}

interface CliArgs {
  workspaceRoot: string;
  slug: string;
  variants: string[];
  formsSourceRef: string;
  projectRoot: string;
}

function parseArgs(argv: string[]): CliArgs {
  const read = (flag: string): string => {
    const index = argv.indexOf(flag);
    if (index < 0 || index + 1 >= argv.length) throw new Error(`Missing required flag ${flag}`);
    return argv[index + 1];
  };
  return {
    workspaceRoot: read('--workspace-root'),
    slug: read('--slug'),
    variants: read('--variants').split(',').filter((v) => v !== ''),
    formsSourceRef: read('--forms-source-ref'),
    projectRoot: read('--project-root'),
  };
}

if (import.meta.main) {
  const result = reserveOffer(parseArgs(process.argv.slice(2)));
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!result.ok) {
    process.stderr.write(`${result.message}\n`);
    process.exit(1);
  }
}
