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
  // The fit-chosen words for a branded/partial_match site off rank; required
  // there, ignored for rank (client name), naked (host) and exact_match.
  clientAnchorText?: string;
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

// Anchor text by type: rank branded is the client name, naked is the host,
// exact is the page title; off-rank branded/partial_match take the planned
// words the fit file carries (required there, refused in allocateSiteLinks).
function anchorText(
  type: AnchorType,
  page: SitemapPage,
  sitemap: Sitemap,
  clientUrl: string,
  clientName: string,
  plannedText: string | undefined,
  placement: SitePlacement
): string {
  if (type === 'branded') return placement === 'rank' ? clientName : plannedText as string;
  if (type === 'naked') return hostnameOf(clientUrl);
  if (type === 'partial_match') return plannedText ?? sitemap.niche;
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
  if (
    (args.anchorType === 'branded' || args.anchorType === 'partial_match')
    && args.placement !== 'rank'
    && (args.clientAnchorText === undefined || args.clientAnchorText.trim().length === 0)
  ) {
    refuse('MISSING_REQUIRED_INPUT', { input: 'client_anchor_text', site_id: args.siteId });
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
    const text = anchorText(args.anchorType, page, sitemap, args.clientUrl, clientName, args.clientAnchorText, args.placement);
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

export interface SitePlacementSpec {
  site_id: string;
  site_type: Sitemap['site_type'];
  sitemap: Sitemap;
  seed: string;
}

export interface SitePlacementResult {
  placement: SitePlacement;
  rankSlug?: string;
  homeSlug?: string;
}

function placementHalt(code: string, detail: string): never {
  throw new Error('HALT: ' + code + ': ' + detail);
}

// anchor-allocation.md placement: review sites rank; ceil(sites/5) of the
// non-review ids (first entries of hashOrder by the picker seed) are footer
// sites; the rest are home. A rank site links only its picked top-N page, a
// home site only its homepage. Deterministic: a rerun picks the same set.
export function planSitePlacements(
  sites: SitePlacementSpec[],
  pickSeed: string
): Map<string, SitePlacementResult> {
  const nonReview = sites.filter((site) => site.site_type !== 'review_or_comparison');
  const footerCount = Math.ceil(sites.length / 5);
  if (nonReview.length < footerCount) {
    placementHalt('INSUFFICIENT_FOOTER_CANDIDATES', 'needed ' + String(footerCount) + ' non-review sites, available ' + String(nonReview.length));
  }
  const footerIds = new Set(hashOrder(nonReview.map((site) => site.site_id), '|footer-site', pickSeed).slice(0, footerCount));
  const placements = new Map<string, SitePlacementResult>();
  for (const site of sites) {
    if (site.site_type === 'review_or_comparison') {
      const topn = site.sitemap.pages.filter((page) => page.page_kind === 'topn_list').map((page) => page.slug);
      if (topn.length === 0) placementHalt('RANK_TOPN_PAGE_MISSING', site.site_id);
      placements.set(site.site_id, { placement: 'rank', rankSlug: hashOrder(topn, '|rank-topn', site.seed)[0] });
      continue;
    }
    if (footerIds.has(site.site_id)) {
      placements.set(site.site_id, { placement: 'footer' });
      continue;
    }
    const home = site.sitemap.pages.find((page) => page.page_kind === 'home');
    if (home === undefined) placementHalt('HOME_PAGE_MISSING', site.site_id);
    placements.set(site.site_id, { placement: 'home', homeSlug: home.slug });
  }
  return placements;
}

// anchor-allocation.md anchor mix (fresh plans only): desired counts are
// largest-remainder shares over the site total. Rank needs branded,
// partial_match needs home, footer needs branded|naked, ties by hashOrder;
// any home site beyond the deficit cycles the placeable order like the old
// allocator. Unplaceable mixes halt ANCHOR_MIX_UNPLACEABLE.
export function assignSiteAnchors(
  placements: Map<string, SitePlacementResult>,
  siteIds: string[],
  distribution: AnchorDistribution,
  plannedTotal: number,
  seed: string
): Map<string, AnchorType> {
  const desired = largestRemainder(
    { branded: distribution.branded * plannedTotal, partial_match: distribution.partial_match * plannedTotal, naked: distribution.naked * plannedTotal, exact_match: distribution.exact_match * plannedTotal },
    plannedTotal
  );
  const affectedCapacity = { rank: 0, footer: 0, home: 0 };
  for (const [siteId, entry] of placements) {
    if (siteIds.includes(siteId)) affectedCapacity[entry.placement] += 1;
  }
  const deficit = (type: AnchorType): number => desired[type];
  const need = ANCHOR_ORDER.map((type) => [type, deficit(type)] as const)
    .filter((entry): entry is [AnchorType, number] => entry[1] > 0);
  const unplaceable = (why: string): never =>
    placementHalt('ANCHOR_MIX_UNPLACEABLE', JSON.stringify({ needed: Object.fromEntries(need), available: affectedCapacity, reason: why }));
  if (desired.exact_match > 0) unplaceable('exact_match has no placement');
  const assignments = new Map<string, AnchorType>();
  const ranks = siteIds.filter((id) => placements.get(id)!.placement === 'rank');
  const footers = siteIds.filter((id) => placements.get(id)!.placement === 'footer');
  const homes = siteIds.filter((id) => placements.get(id)!.placement === 'home');
  const poolDeficit = deficit('branded') + deficit('naked');
  const poolLeft = poolDeficit;
  const partialLeft = deficit('partial_match');
  const brandedLeft = Math.min(poolLeft, deficit('branded'));
  const nakedLeft = Math.min(poolLeft - brandedLeft, deficit('naked'));
  const tokens: AnchorType[] = [
    ...Array<AnchorType>(brandedLeft).fill('branded'),
    ...Array<AnchorType>(nakedLeft).fill('naked'),
    ...Array<AnchorType>(partialLeft).fill('partial_match')
  ];
  const brandedTokens = tokens.filter((type) => type === 'branded').length;
  if (brandedTokens < ranks.length) unplaceable('rank sites need branded; change anchor_distribution');
  for (const id of hashOrder(ranks, '|anchor-rank', seed)) assignments.set(id, 'branded');
  const pool = tokens.filter((type) => type === 'branded' || type === 'naked').slice(ranks.length);
  const partials = tokens.filter((type) => type === 'partial_match').length;
  if (partials > 0 && homes.length === 0) unplaceable('partial_match needs a home site');
  const homeQueue = hashOrder(homes, '|anchor-home', seed);
  const restHomes = homeQueue.slice(partials);
  for (const id of homeQueue.slice(0, partials)) assignments.set(id, 'partial_match');
  if (pool.length < footers.length) unplaceable('footer sites need branded or naked; change anchor_distribution');
  for (const [index, id] of hashOrder(footers, '|anchor-footer', seed).entries()) assignments.set(id, pool[index]);
  const leftovers = pool.slice(footers.length);
  // Leftover homes past the deficit cycle placeable types only: exact_match
  // has no placement and must halt (above), never fill.
  const placeableOrder = ANCHOR_ORDER.filter((type) => type !== 'exact_match');
  for (const [index, id] of restHomes.entries()) {
    assignments.set(id, index < leftovers.length ? leftovers[index] : placeableOrder[(index - leftovers.length) % placeableOrder.length]);
  }
  return assignments;
}

export interface PlacementConfigSite {
  site_id: string;
  site_type: Sitemap['site_type'];
}

export interface PlacementDraw {
  site_id: string;
  seed?: string;
  sitemap?: Sitemap;
}

// The one placement-input builder: config order, site type from the config
// site, sitemap and seed from its draw. The fit preview and the fresh
// planner both feed their draws through it so the listed set and the plan
// cannot drift apart. A site whose draw failed carries no sitemap or seed
// and is skipped: its own draw failure halts every path that consumes the
// preview, so the listed set only ever covers drawn sites.
export function placementInputs(
  configSites: readonly PlacementConfigSite[],
  draws: readonly PlacementDraw[]
): SitePlacementSpec[] {
  const bySite = new Map(draws.map((draw) => [draw.site_id, draw]));
  const specs: SitePlacementSpec[] = [];
  for (const site of configSites) {
    const draw = bySite.get(site.site_id);
    if (draw?.sitemap === undefined || draw.seed === undefined) continue;
    specs.push({ site_id: site.site_id, site_type: site.site_type, sitemap: draw.sitemap, seed: draw.seed });
  }
  return specs;
}

export interface ListedClientLinkSite {
  site_id: string;
  anchor_type: 'branded' | 'partial_match';
  placement: 'footer' | 'home';
}

// The sites whose client-link words the fit step must choose: off-rank
// branded/partial_match sites only. Rank keeps the client name and naked
// keeps the bare host, so neither is listed.
export function listedClientLinkSites(
  sites: SitePlacementSpec[],
  distribution: AnchorDistribution,
  pickSeed: string
): ListedClientLinkSite[] {
  const placements = planSitePlacements(sites, pickSeed);
  const anchors = assignSiteAnchors(placements, sites.map((site) => site.site_id), distribution, sites.length, pickSeed);
  const listed: ListedClientLinkSite[] = [];
  for (const site of sites) {
    const placement = placements.get(site.site_id)!.placement;
    const anchor = anchors.get(site.site_id)!;
    if (placement === 'rank') continue;
    if (anchor !== 'branded' && anchor !== 'partial_match') continue;
    listed.push({ site_id: site.site_id, anchor_type: anchor, placement });
  }
  return listed;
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
