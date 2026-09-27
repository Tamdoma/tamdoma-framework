// link-allocator.ts: production-mode link allocation for plan D6. Implements the
// write-network-link-plan anchor-distribution.md largest-remainder quotas, process.md
// placement derivations, and the dilutor-pool contract over a frozen citation input.
// Returns the 04-content/link-plan.json and 04-content/dilutors.json documents; the
// caller (network-plan.ts) owns the write. applyDilutorSwaps is the design block verbatim.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import type { Sitemap, SitemapPage } from './schema-mapper';

export type AnchorType = 'branded' | 'partial_match' | 'naked' | 'exact_match';
export type AnchorDistribution = Record<AnchorType, number>;
export type AnchorSummary = Record<AnchorType, number>;

export interface FrozenCitation {
  url: string;
  title: string;
}

export interface LinkPayloadConfig {
  bodyLinkRatePerSite?: number;
  bodyLinkExcludedKinds?: string[];
  qaClientCtaDensity?: number;
}

export interface AllocateSiteLinksArgs {
  sitemap: Sitemap;
  // The config site_id is the file identity (design exclusion); link ids
  // keep deriving from sitemap.site_id.
  siteId: string;
  citations: FrozenCitation[];
  clientUrl: string;
  seed: string;
  anchorDistribution: AnchorDistribution;
  dilutorRange: { min: number; max: number };
  plannedNetworkClientLinkTotal: number;
  networkAnchorUsedSoFar: AnchorSummary;
  clientName?: string;
  linkPayloadConfig?: LinkPayloadConfig;
  excludedSlugs?: string[];
  now?: string;
}

// Parsed shapes of write-network-link-plan/{link-plan,dilutors}.schema.json.
export interface DilutorEntry {
  url: string;
  title: string;
  source: 'fresh';
  verified_at: string;
}

export interface DilutorsFile {
  schema_version: '0.1.0';
  site_id: string;
  mode: 'production' | 'direct';
  generated_at: string;
  dilutor_count_range: { min: number; max: number };
  pages: Array<{ slug: string; dilutors: DilutorEntry[] }>;
}

export interface BodyLinkPlanning {
  target_slug: string;
  suggested_anchor: string;
  suggested_anchor_type: AnchorType;
  context_hint: string;
}

export interface ClientLink {
  url: string;
  anchor_type: AnchorType;
  anchor_text: string;
  position: 'footer' | 'body';
  body_link_planning?: BodyLinkPlanning;
}

export interface LinkPlanPage {
  slug: string;
  page_kind: string;
  client_link: ClientLink;
  cross_links: never[];
  qa_client_cta?: boolean;
}

export interface LinkPlanFile {
  schema_version: '0.1.0';
  site_id: string;
  mode: 'production' | 'direct';
  generated_at: string;
  client_url: string;
  total_pages: number;
  anchor_summary: AnchorSummary;
  pages: LinkPlanPage[];
}

export class LinkAllocatorError extends Error {
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(code: string, details: Record<string, unknown>) {
    super(JSON.stringify({ error_code: code, ...details }));
    this.name = 'LinkAllocatorError';
    this.code = code;
    this.details = details;
  }
}

function refuse(code: string, details: Record<string, unknown>): never {
  throw new LinkAllocatorError(code, details);
}

const linkSkillDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'write-network-link-plan');
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateLinkPlan = ajv.compile<LinkPlanFile>(readJson<Record<string, unknown>>(path.join(linkSkillDir, 'link-plan.schema.json')));
const validateDilutors = ajv.compile<DilutorsFile>(readJson<Record<string, unknown>>(path.join(linkSkillDir, 'dilutors.schema.json')));

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

const ANCHOR_ORDER: readonly AnchorType[] = ['branded', 'partial_match', 'naked', 'exact_match'];

function hashOrder(values: string[], label: string, seed: string): string[] {
  return [...values].sort((a, b) => {
    const left = sha256(a + '|' + seed + label);
    const right = sha256(b + '|' + seed + label);
    return left < right ? -1 : left > right ? 1 : a < b ? -1 : a > b ? 1 : 0;
  });
}

function digestMod(input: string, modulus: number): number {
  return Number(BigInt('0x' + sha256(input)) % BigInt(modulus));
}

// Largest-remainder: floor every raw share, then hand the leftover slots to the
// largest fractional remainders, ties in ANCHOR_ORDER.
function largestRemainder(rawShares: Record<AnchorType, number>, slots: number): AnchorSummary {
  const floors = Object.fromEntries(ANCHOR_ORDER.map((t) => [t, Math.floor(rawShares[t])])) as AnchorSummary;
  let remaining = slots - ANCHOR_ORDER.reduce((sum, t) => sum + floors[t], 0);
  const ranked = [...ANCHOR_ORDER].sort((a, b) => {
    const diff = rawShares[b] - floors[b] - (rawShares[a] - floors[a]);
    if (diff !== 0) return diff < 0 ? -1 : 1;
    return ANCHOR_ORDER.indexOf(a) - ANCHOR_ORDER.indexOf(b);
  });
  for (const type of ranked) {
    if (remaining <= 0) break;
    floors[type] += 1;
    remaining -= 1;
  }
  return floors;
}

// anchor-distribution.md steps 3-5: desired final counts, positive deficits, site slots
// allocated proportionally over the deficits by largest remainder. When the deficits
// do not cover the site (used totals already exceed the plan), the leftover slots fill
// in canonical order so anchor_summary still sums to planned_site_total.
function siteAnchorCounts(
  distribution: AnchorDistribution,
  plannedTotal: number,
  usedSoFar: AnchorSummary,
  siteTotal: number
): AnchorSummary {
  const desired = largestRemainder(
    Object.fromEntries(ANCHOR_ORDER.map((t) => [t, distribution[t] * plannedTotal])) as AnchorDistribution,
    plannedTotal
  );
  const deficits = Object.fromEntries(
    ANCHOR_ORDER.map((t) => [t, desired[t] - usedSoFar[t]])
  ) as Record<AnchorType, number>;
  const positive = ANCHOR_ORDER.filter((t) => deficits[t] > 0);
  const posSum = positive.reduce((sum, t) => sum + deficits[t], 0);
  const counts = { branded: 0, partial_match: 0, naked: 0, exact_match: 0 } as AnchorSummary;
  let remaining = siteTotal;
  if (posSum > 0) {
    const share = Math.min(remaining, posSum);
    const allocated = largestRemainder(
      Object.fromEntries(ANCHOR_ORDER.map((t) => [t, deficits[t] > 0 ? (deficits[t] / posSum) * share : 0])) as AnchorDistribution,
      share
    );
    for (const type of ANCHOR_ORDER) counts[type] += allocated[type];
    remaining -= share;
  }
  let index = 0;
  while (remaining > 0) {
    counts[ANCHOR_ORDER[index % ANCHOR_ORDER.length]] += 1;
    remaining -= 1;
    index += 1;
  }
  return counts;
}

function hostnameOf(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '');
}

function titleize(host: string): string {
  return host.split('.')[0].split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join(' ');
}

function anchorText(type: AnchorType, page: SitemapPage, clientUrl: string, clientName: string): string {
  if (type === 'branded') return clientName;
  if (type === 'naked') return hostnameOf(clientUrl);
  return page.display_title;
}

interface Placement {
  position: 'footer' | 'body';
  qaClientCta?: boolean;
}

// select-eligible-pages.md: local_qa runs the qa_client_cta derivation; other site
// types take round(rate * total_pages) eligible pages by seeded hash order.
function placementsFor(sitemap: Sitemap, config: LinkPayloadConfig, excludedSlugs: string[], seed: string): Map<string, Placement> {
  const placements = new Map<string, Placement>();
  if (sitemap.site_type === 'local_qa') {
    const density = config.qaClientCtaDensity;
    if (density === undefined) {
      refuse('MISSING_REQUIRED_INPUT', { input: 'link_payload_config.qa_client_cta_density', site_type: sitemap.site_type });
    }
    const questions = sitemap.pages.filter((page) => page.page_kind === 'question_detail');
    const ctaSlugs = new Set(
      hashOrder(questions.map((page) => page.slug), '|qa-client-cta', seed).slice(0, Math.round(density * questions.length))
    );
    for (const page of sitemap.pages) {
      const cta = ctaSlugs.has(page.slug);
      placements.set(page.slug, { position: cta ? 'body' : 'footer', qaClientCta: cta });
    }
    return placements;
  }
  const excludedKinds = new Set(config.bodyLinkExcludedKinds ?? ['home', 'about', 'contact']);
  const excluded = new Set(excludedSlugs);
  const eligible = sitemap.pages.filter((page) => !excludedKinds.has(page.page_kind) && !excluded.has(page.slug));
  const rate = config.bodyLinkRatePerSite ?? 0.4;
  const bodyCount = Math.round(rate * sitemap.pages.length);
  if (bodyCount > eligible.length) {
    refuse('INSUFFICIENT_BODY_LINK_PAGES', {
      body_count: bodyCount,
      eligible_count: eligible.length,
      total_pages: sitemap.pages.length
    });
  }
  const bodySlugs = new Set(hashOrder(eligible.map((page) => page.slug), '|body-position', seed).slice(0, bodyCount));
  for (const page of sitemap.pages) {
    placements.set(page.slug, { position: bodySlugs.has(page.slug) ? 'body' : 'footer' });
  }
  return placements;
}

export function allocateSiteLinks(args: AllocateSiteLinksArgs): { linkPlan: LinkPlanFile; dilutors: DilutorsFile } {
  const sitemap = args.sitemap;
  const now = args.now ?? new Date().toISOString();
  const pages = sitemap.pages;
  const totalPages = pages.length;

  const counts = siteAnchorCounts(args.anchorDistribution, args.plannedNetworkClientLinkTotal, args.networkAnchorUsedSoFar, totalPages);
  if (counts.branded > 0 && (args.clientName === undefined || args.clientName.length === 0)) {
    refuse('MISSING_REQUIRED_INPUT', { input: 'client_name' });
  }
  const clientName = args.clientName ?? titleize(hostnameOf(args.clientUrl));

  // anchor-distribution.md step 6: shuffle the assigned multiset onto link ids by
  // sha256(link_id|seed); link ids are <site_id>:<slug> per anchor-allocator.md.
  const linkIds = hashOrder(pages.map((page) => sitemap.site_id + ':' + page.slug), '', args.seed);
  const multiset = ANCHOR_ORDER.flatMap((type) => Array.from({ length: counts[type] }, () => type));
  const anchorByLinkId = new Map(linkIds.map((id, index) => [id, multiset[index]]));
  const placements = placementsFor(sitemap, args.linkPayloadConfig ?? {}, args.excludedSlugs ?? [], args.seed);

  // process.md step 5: per-page dilutor count is sha256(slug|seed) mod (max-min+1) + min.
  const perPageCounts = pages.map((page) => digestMod(page.slug + '|' + args.seed, args.dilutorRange.max - args.dilutorRange.min + 1) + args.dilutorRange.min);
  const needed = perPageCounts.reduce((sum, count) => sum + count, 0);
  if (needed > args.citations.length) {
    refuse('INSUFFICIENT_AUTHORITIES', { needed, available: args.citations.length });
  }

  // Frozen pool, seeded order, unique draw across the site (process.md step 10's
  // duplicate avoidance; a pool too short halts above before any output exists).
  const pool = hashOrder(args.citations.map((citation) => citation.url), '', args.seed)
    .map((url) => args.citations.find((citation) => citation.url === url) as FrozenCitation);
  let cursor = 0;
  const dilutorPages = pages.map((page, index) => ({
    slug: page.slug,
    dilutors: pool.slice(cursor, (cursor += perPageCounts[index])).map((citation) => ({
      url: citation.url,
      title: citation.title,
      source: 'fresh' as const,
      verified_at: now
    }))
  }));

  const linkPlanPages: LinkPlanPage[] = pages.map((page) => {
    const linkId = sitemap.site_id + ':' + page.slug;
    const anchorType = anchorByLinkId.get(linkId) as AnchorType;
    const placement = placements.get(page.slug) as Placement;
    const text = anchorText(anchorType, page, args.clientUrl, clientName);
    const clientLink: ClientLink = {
      url: args.clientUrl,
      anchor_type: anchorType,
      anchor_text: text,
      position: placement.position,
      ...(placement.position === 'body'
        ? { body_link_planning: { target_slug: page.slug, suggested_anchor: text, suggested_anchor_type: anchorType, context_hint: 'Place in the next-steps section only.' } }
        : {})
    };
    return {
      slug: page.slug,
      page_kind: page.page_kind,
      client_link: clientLink,
      cross_links: [],
      ...(placement.qaClientCta === undefined ? {} : { qa_client_cta: placement.qaClientCta })
    };
  });

  const linkPlan: LinkPlanFile = {
    schema_version: '0.1.0',
    site_id: args.siteId,
    mode: 'production',
    generated_at: now,
    client_url: args.clientUrl,
    total_pages: totalPages,
    anchor_summary: counts,
    pages: linkPlanPages
  };
  const dilutors: DilutorsFile = {
    schema_version: '0.1.0',
    site_id: args.siteId,
    mode: 'production',
    generated_at: now,
    dilutor_count_range: { min: args.dilutorRange.min, max: args.dilutorRange.max },
    pages: dilutorPages
  };
  if (!validateLinkPlan(linkPlan)) {
    refuse('SCHEMA_INVALID', { artifact: 'link-plan', errors: JSON.stringify(validateLinkPlan.errors ?? []) });
  }
  if (!validateDilutors(dilutors)) {
    refuse('SCHEMA_INVALID', { artifact: 'dilutors', errors: JSON.stringify(validateDilutors.errors ?? []) });
  }
  return { linkPlan, dilutors };
}

export interface DilutorSwap {
  page_slugs: string[];
  replace_url: string;
  dilutor_url: string;
}

// design.md verbatim: for each named page, replaces its dilutor entry whose url is
// replace_url with dilutor_url; an entry already at dilutor_url is left as is; a named
// page holding neither url halts DILUTOR_SWAP_SOURCE_MISSING naming the page.
export function applyDilutorSwaps(
  linkPlan: LinkPlanFile,
  dilutors: DilutorsFile,
  swaps: DilutorSwap[]
): { linkPlan: LinkPlanFile; dilutors: DilutorsFile } {
  const next = structuredClone(dilutors);
  for (const swap of swaps) {
    for (const slug of swap.page_slugs) {
      const page = next.pages.find((entry) => entry.slug === slug);
      const entries = page === undefined ? [] : page.dilutors;
      const already = entries.find((entry) => entry.url === swap.dilutor_url);
      if (already !== undefined) continue;
      const target = entries.find((entry) => entry.url === swap.replace_url);
      if (target === undefined) {
        refuse('DILUTOR_SWAP_SOURCE_MISSING', { page_slug: slug });
      }
      target.url = swap.dilutor_url;
    }
  }
  return { linkPlan, dilutors: next };
}
