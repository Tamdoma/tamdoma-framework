// link-allocator.ts: production-mode link emission for one-client-link (plan D5).
// Each site carries exactly one client link at its assigned placement (footer,
// rank top-N, or home page); every page still draws dilutors through the shared
// pool. Returns the 04-content/link-plan.json and 04-content/dilutors.json
// documents; the caller (network-plan.ts) owns placement, anchor-type
// assignment, and the write. Validates link-plan against this skill's 0.2.0
// schema. applyDilutorSwaps is the design block verbatim.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { networkProposalPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import type { CycleSite } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import type { Sitemap, SitemapPage } from './schema-mapper';

export type AnchorType = 'branded' | 'partial_match' | 'naked' | 'exact_match';
export type AnchorDistribution = Record<AnchorType, number>;
export type AnchorSummary = Record<AnchorType, number>;
export type SitePlacement = 'footer' | 'rank' | 'home';

export interface FrozenCitation {
  url: string;
  title: string;
  publisher?: string;
}

export interface AllocateSiteLinksArgs {
  sitemap: Sitemap;
  // The config site_id is the file identity (design exclusion); link ids
  // keep deriving from sitemap.site_id.
  siteId: string;
  citations: FrozenCitation[];
  clientUrl: string;
  clientName?: string;
  seed: string;
  dilutorRange: { min: number; max: number };
  placement: SitePlacement;
  anchorType: AnchorType;
  rankSlug?: string;
  homeSlug?: string;
  now?: string;
  // Fitted networks inject the drawn dilutors; absent means the shared-pool
  // draw below.
  dilutors?: DilutorsFile;
}

// Dilutors keep the legacy write-network-link-plan schema; the link plan moved
// to this skill's 0.2.0 schema.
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
  client_link?: ClientLink;
  cross_links: never[];
}

export interface LinkPlanFile {
  schema_version: '0.2.0';
  site_id: string;
  mode: 'production' | 'direct';
  generated_at: string;
  client_url: string;
  site_placement: SitePlacement;
  rank_topn_slug?: string;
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

const skillDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dilutorSkillDir = path.resolve(skillDir, '..', 'write-network-link-plan');
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
export const validateLinkPlan = ajv.compile<LinkPlanFile>(readJson<Record<string, unknown>>(path.join(skillDir, 'schemas', 'link-plan.schema.json')));
export const validateDilutors = ajv.compile<DilutorsFile>(readJson<Record<string, unknown>>(path.join(dilutorSkillDir, 'dilutors.schema.json')));

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

export const ANCHOR_ORDER: readonly AnchorType[] = ['branded', 'partial_match', 'naked', 'exact_match'];

export function hashOrder(values: string[], label: string, seed: string): string[] {
  return [...values].sort((a, b) => {
    const left = sha256(a + '|' + seed + label);
    const right = sha256(b + '|' + seed + label);
    return left < right ? -1 : left > right ? 1 : a < b ? -1 : a > b ? 1 : 0;
  });
}

export function digestMod(input: string, modulus: number): number {
  return Number(BigInt('0x' + sha256(input)) % BigInt(modulus));
}

// Largest-remainder: floor every raw share, then hand the leftover slots to the
// largest fractional remainders, ties in ANCHOR_ORDER.
export function largestRemainder(rawShares: Record<AnchorType, number>, slots: number): AnchorSummary {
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

function hostnameOf(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '');
}

function titleize(host: string): string {
  return host.split('.')[0].split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join(' ');
}

// Planned anchor text: branded is the client name, naked is the host, partial is
// the site niche (the writer rephrases it into evidence), exact is the page title.
function anchorText(type: AnchorType, page: SitemapPage, sitemap: Sitemap, clientUrl: string, clientName: string): string {
  if (type === 'branded') return clientName;
  if (type === 'naked') return hostnameOf(clientUrl);
  if (type === 'partial_match') return sitemap.niche;
  return page.display_title;
}

export interface RecordedDilutorFit {
  url: string;
  title: string;
}

interface ProposalSite {
  site_id: string;
  new_articles: Array<{ idea_id: string; dilutor_fit: RecordedDilutorFit[] }>;
}

// plan D8: the recorded dilutor fit per site and idea, read from the network's
// drip-proposal.json. Absent file -> null and the digest draw stays in charge.
// Present -> the file binds only open entries carrying a new_article idea,
// through the entry's suggestions_sha256; a disagreeing entry refuses
// PROPOSAL_BINDING_MISMATCH.
export function readRecordedDilutorFits(
  networkId: string,
  openEntry: (siteId: string) => CycleSite | undefined
): Map<string, Map<string, RecordedDilutorFit[]>> | null {
  const proposalPath = networkProposalPath(networkId);
  if (!fs.existsSync(proposalPath)) return null;
  const proposal = readJson<{ sites: ProposalSite[] }>(proposalPath);
  const fits = new Map<string, Map<string, RecordedDilutorFit[]>>();
  for (const site of proposal.sites) {
    const entry = openEntry(site.site_id);
    if (entry === undefined || !entry.ideas.some((held) => held.idea.kind === 'new_article')) continue;
    const expected = entry.suggestions_sha256;
    const actual = sha256(stableJsonForHash(site as never));
    if (actual !== expected) {
      refuse('PROPOSAL_BINDING_MISMATCH', { proposal: proposalPath, site_id: site.site_id, expected, actual });
    }
    fits.set(site.site_id, new Map(site.new_articles.map((idea) => [idea.idea_id, idea.dilutor_fit])));
  }
  return fits;
}

// Dilutor draw for any page list: per-page count sha256(slug|seed) mod
// (max-min+1) + min, unique citation draw across the pool after exclusions.
// Appended pages call this directly so they get dilutors with no client link.
export function allocateDilutors(
  pages: SitemapPage[],
  siteId: string,
  citations: FrozenCitation[],
  dilutorRange: { min: number; max: number },
  seed: string,
  now: string,
  excludeUrls?: ReadonlySet<string>
): DilutorsFile {
  const pool = hashOrder(
    citations.filter((citation) => excludeUrls === undefined || !excludeUrls.has(citation.url)).map((citation) => citation.url),
    '',
    seed
  ).map((url) => citations.find((citation) => citation.url === url) as FrozenCitation);
  const perPageCounts = pages.map((page) => digestMod(page.slug + '|' + seed, dilutorRange.max - dilutorRange.min + 1) + dilutorRange.min);
  const needed = perPageCounts.reduce((sum, count) => sum + count, 0);
  if (needed > pool.length) {
    refuse('INSUFFICIENT_AUTHORITIES', { needed, available: pool.length });
  }
  const offsets = perPageCounts.map((_, index) => perPageCounts.slice(0, index).reduce((sum, count) => sum + count, 0));
  const dilutors: DilutorsFile = {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: now,
    dilutor_count_range: { min: dilutorRange.min, max: dilutorRange.max },
    pages: pages.map((page, index) => ({
      slug: page.slug,
      dilutors: pool.slice(offsets[index], offsets[index] + perPageCounts[index]).map((citation) => ({
        url: citation.url,
        title: citation.title,
        source: 'fresh' as const,
        verified_at: now
      }))
    }))
  };
  if (!validateDilutors(dilutors)) {
    refuse('SCHEMA_INVALID', { artifact: 'dilutors', errors: JSON.stringify(validateDilutors.errors ?? []) });
  }
  return dilutors;
}

// Fitted draw: each page takes the first count URLs of its own eligible set in
// hashOrder(eligible, '', seed) order, count as allocateDilutors computes it.
// Eligibility is judged per site, so two pages may draw the same URL; a page
// never repeats one because its eligible set carries no duplicates. A page short
// of its count refuses naming page, subject, need and candidates.
export function allocateEligibleDilutors(
  pages: SitemapPage[],
  siteId: string,
  citations: FrozenCitation[],
  dilutorRange: { min: number; max: number },
  seed: string,
  now: string,
  eligibleBySlug: Map<string, string[]>,
  takeable?: (url: string) => boolean
): DilutorsFile {
  const perPageCounts = pages.map((page) => digestMod(page.slug + '|' + seed, dilutorRange.max - dilutorRange.min + 1) + dilutorRange.min);
  // A URL this call already drew for the site is reusable on later pages
  // regardless of the cap (K1); takeable covers every other admission.
  const siteTaken = new Set<string>();
  const draws = pages.map((page, index) => {
    const eligible = eligibleBySlug.get(page.slug) ?? [];
    const atCap = takeable === undefined
      ? []
      : eligible.filter((url) => !siteTaken.has(url) && !takeable(url));
    const filtered = takeable === undefined
      ? eligible
      : eligible.filter((url) => siteTaken.has(url) || takeable(url));
    if (filtered.length < perPageCounts[index]) {
      refuse('INSUFFICIENT_AUTHORITIES', {
        site_id: siteId,
        page: page.slug,
        subject: page.subject ?? page.display_title,
        need: perPageCounts[index],
        candidates: filtered.length,
        at_cap: atCap
      });
    }
    const drawn = hashOrder(filtered, '', seed).slice(0, perPageCounts[index]);
    for (const url of drawn) siteTaken.add(url);
    return drawn;
  });
  const dilutors: DilutorsFile = {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: now,
    dilutor_count_range: { min: dilutorRange.min, max: dilutorRange.max },
    pages: pages.map((page, index) => ({
      slug: page.slug,
      dilutors: draws[index].map((url) => {
        const citation = citations.find((entry) => entry.url === url) as FrozenCitation;
        return { url: citation.url, title: citation.title, source: 'fresh' as const, verified_at: now };
      })
    }))
  };
  if (!validateDilutors(dilutors)) {
    refuse('SCHEMA_INVALID', { artifact: 'dilutors', errors: JSON.stringify(validateDilutors.errors ?? []) });
  }
  return dilutors;
}

export function allocateSiteLinks(args: AllocateSiteLinksArgs): { linkPlan: LinkPlanFile; dilutors: DilutorsFile } {
  const sitemap = args.sitemap;
  const now = args.now ?? new Date().toISOString();
  const pages = sitemap.pages;

  if (args.anchorType === 'branded' && (args.clientName === undefined || args.clientName.length === 0)) {
    refuse('MISSING_REQUIRED_INPUT', { input: 'client_name' });
  }
  const clientName = args.clientName ?? titleize(hostnameOf(args.clientUrl));
  if (args.placement === 'rank' && args.rankSlug === undefined) {
    refuse('MISSING_REQUIRED_INPUT', { input: 'rank_topn_slug' });
  }
  if (args.placement === 'home' && args.homeSlug === undefined) {
    refuse('MISSING_REQUIRED_INPUT', { input: 'home_slug' });
  }

  const dilutors = args.dilutors ?? allocateDilutors(pages, args.siteId, args.citations, args.dilutorRange, args.seed, now);
  if (!validateDilutors(dilutors)) {
    refuse('SCHEMA_INVALID', { artifact: 'dilutors', errors: JSON.stringify(validateDilutors.errors ?? []) });
  }

  const linkPlanPages: LinkPlanPage[] = pages.map((page) => {
    const linked =
      args.placement === 'footer' ||
      (args.placement === 'rank' && page.slug === args.rankSlug) ||
      (args.placement === 'home' && page.slug === args.homeSlug);
    if (!linked) {
      return { slug: page.slug, page_kind: page.page_kind, cross_links: [] };
    }
    const text = anchorText(args.anchorType, page, sitemap, args.clientUrl, clientName);
    const clientLink: ClientLink =
      args.placement === 'footer'
        ? { url: args.clientUrl, anchor_type: args.anchorType, anchor_text: text, position: 'footer' }
        : {
            url: args.clientUrl,
            anchor_type: args.anchorType,
            anchor_text: text,
            position: 'body',
            body_link_planning: {
              target_slug: page.slug,
              suggested_anchor: text,
              suggested_anchor_type: args.anchorType,
              context_hint: args.placement === 'rank'
                ? 'Place on the client item in the ranked list only.'
                : 'Place in the homepage body only.'
            }
          };
    return { slug: page.slug, page_kind: page.page_kind, client_link: clientLink, cross_links: [] };
  });

  const linkPlan: LinkPlanFile = {
    schema_version: '0.2.0',
    site_id: args.siteId,
    mode: 'production',
    generated_at: now,
    client_url: args.clientUrl,
    site_placement: args.placement,
    ...(args.placement === 'rank' ? { rank_topn_slug: args.rankSlug as string } : {}),
    total_pages: pages.length,
    anchor_summary: Object.fromEntries(ANCHOR_ORDER.map((type) => [type, type === args.anchorType ? 1 : 0])) as AnchorSummary,
    pages: linkPlanPages
  };
  if (!validateLinkPlan(linkPlan)) {
    refuse('SCHEMA_INVALID', { artifact: 'link-plan', errors: JSON.stringify(validateLinkPlan.errors ?? []) });
  }
  return { linkPlan, dilutors };
}

export interface DilutorSwap {
  page_slugs: string[];
  replace_url: string;
  dilutor_url: string | null;
}

// design.md verbatim: for each named page, replaces its dilutor entry whose url is
// replace_url with dilutor_url; an entry already at dilutor_url is left as is; a named
// page holding neither url halts DILUTOR_SWAP_SOURCE_MISSING naming the page. A null
// dilutor_url is a withdrawal drop: replace_url is stripped wherever it appears on the
// page (the row survives, possibly empty), and a page already absent replace_url is a
// no-op, never DILUTOR_SWAP_SOURCE_MISSING.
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
      if (swap.dilutor_url === null) {
        if (page !== undefined) page.dilutors = entries.filter((entry) => entry.url !== swap.replace_url);
        continue;
      }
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
