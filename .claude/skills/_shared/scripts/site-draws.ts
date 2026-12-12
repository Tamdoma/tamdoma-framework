// site-draws.ts: the planner's pool-dependent draws as one read-only
// calculation (page-draw-preview leaf). It replays network-plan's draw order
// over config-order sites — persona cell (assignPersonaCell), contact
// pair, the sitemap group draw (generateSitemap with earlier sites'
// record exclusions) and per-page dilutor counts (digestMod like
// allocateDilutors) — and reports per site the draws, a failure with
// need/have, or blocked. It writes nothing: personas come back as cells,
// ledger mutations are simulated on an in-memory clone, and every file access
// is a read. network-plan consumes the drawn sitemap, appended pages and idea
// decisions; the pool check (pool-parity) consumes the same result.
//
// Fit page sources (replan-fit-selection): the caller states the page set.
// selectFitSites 'plan' returns previewSiteDraws re-titled by
// projectEmittedTitles — the sitemap network-plan writes, one home-title
// form; 'recorded' returns recordedFitSites, exactly the recorded
// 03-ia/sitemap.json page set — config order, counts digested over
// sitemap.seed. A missing or unloadable recorded sitemap halts naming site
// and file. Nothing infers the source from the ledger.
//
// Update mode (an open update cycle in the ledger): non-affected sites are
// peers whose recorded persona cell, sitemap record ids and contact pair
// feed the same blacklists. An affected site whose current snapshot holds
// 03-ia/sitemap.json is covered: its drawn pages are the snapshot's pages
// minus the slugs its emitted cycle ideas re-append, its record ids and QA
// identities are reserved before any fresh draw, and generateSitemap never
// runs for it. Every other affected site draws fresh. A missing peer file
// returns status 'uncertified' naming the missing input and computes
// nothing. A fresh network is always certified.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  affectedSites,
  effectiveIdeas,
  openCycleSite,
  setIdeaOutcome,
  setPlannedSlug,
  type CycleIdea,
  type IdeaOutcome,
  type UpdateCycle
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  networkPoolPaths,
  effectiveSiteGeography,
  geoKey,
  slugify,
  type PoolPaths,
  type SiteGeography
} from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { assertValidPageRecord, PageRecordError, type PageRecord } from '../../../workspaces/seo/satellite-network/lib/page-records';
import { frozenStockBinding, loadBoundOwnership, type TopicOwnership, type TopicOwnershipRow } from '../../../workspaces/seo/satellite-network/lib/topic-ownership';
import { drawableContactPairs, type ContactPair, type PageKind, type SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { currentSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { networkLiveStatus } from '../../../workspaces/seo/satellite-network/lib/deployed-set';
import { resolveAboutTitles, type HeldAboutTitle } from '../../../workspaces/seo/satellite-network/lib/about-titles';
import type { NetworkLedger, SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  assignPersonaCell,
  assertIdentityPoolFits,
  allocateBusinessName,
  businessNamesClash,
  hashIndex,
  identityDrawSeed,
  loadNamePoolData,
  personaDrawSeed,
  selectEditorialIdentity,
  workingTitleRefusal,
  type BlacklistCell,
  type EditorialIdentity,
  type HandoffInputs,
  type Persona,
  type PersonaCell
} from '../../arch-define-entity/scripts/generate-persona';
import { loadPersona } from '../../arch-define-entity/scripts/persona-contract';
import { ArtifactLoadStop } from '../libraries/artifact-contract';
import {
  generateSitemap,
  SitemapGenerationError,
  URL_SLUG_POOL_KINDS,
  type Sitemap,
  type SitemapPage
} from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { digestMod, readRecordedDilutorFits, type FrozenCitation } from '../../arch-plan-satellite-network/scripts/link-allocator';
import { siteSeed } from '../../arch-plan-satellite-network/scripts/init';

export type DrawStatus = 'drawn' | 'failed' | 'blocked' | 'peer';

export interface PreviewFailure {
  code: string;
  detail: string;
  dependent: boolean;
  page_kind?: string;
  need?: number;
  have?: number;
  error: Error;
}

export interface RecordDraw {
  record_id: string;
  page_kind: string;
  group: string;
  slug: string;
}

export interface IdeaDecision {
  kind: 'planned_slug' | 'outcome';
  idea_id: string;
  slug?: string;
  outcome?: IdeaOutcome;
}

export interface SiteDrawResult {
  site_id: string;
  status: DrawStatus;
  persona_cell?: PersonaCell;
  business_name?: string;
  // Set only on a cycle-free draw for a refused working_title: '<code>: <detail>'.
  name_reason?: string;
  sitemap?: Sitemap;
  record_draws?: RecordDraw[];
  dilutor_counts?: Record<string, number>;
  dilutor_shortage?: { needed: number; available: number };
  failure?: PreviewFailure;
  independent_failures?: Array<{ code: string; detail: string }>;
  appended?: SitemapPage[];
  contact_pair?: ContactPair;
  identity_id?: string;
  about_title?: string;
  idea_decisions?: IdeaDecision[];
  cycle_id?: string | null;
  seed?: string;
  geography?: SiteGeography;
  snapshot?: { tree_root: string } | null;
}

export interface DrawPreview {
  status: 'certified' | 'uncertified';
  missing_inputs: string[];
  run_failures: PreviewFailure[];
  sites: SiteDrawResult[];
  update_mode?: boolean;
}

export interface PreviewArgs {
  config: SatelliteNetworkConfig & { dilutor_count_range: { min: number; max: number } };
  config_hash: string;
  artifact_root: string;
  ledger: NetworkLedger | null;
  // predeploy-replan-route: whether the network is live decides whether
  // recorded cycles drive an update draw. Callers running the plan route
  // pass the shared test's answer; absent, it is computed the same way.
  live?: boolean;
  // topic-stock-contract: a bound ownership record. When set, each site draws
  // its topical pages only from its own row; absent, the draw is today's.
  ownership?: TopicOwnership;
}

// Per-page dilutor count: the digestMod formula allocateDilutors uses. The
// draw path calls it with the live siteSeed; the recorded path with the
// recorded sitemap's own seed.
export function dilutorDigestCount(slug: string, seed: string, range: { min: number; max: number }): number {
  return digestMod(slug + '|' + seed, range.max - range.min + 1) + range.min;
}

// Any completed network-plan entry marks the network recorded; a later
// failed or halted replan leaves the recorded page set in force.
export function isPlanRecorded(ledger: NetworkLedger | null): boolean {
  return ledger !== null && (ledger.phase_log ?? []).some(
    (entry) => entry.phase === 'network-plan' && entry.status === 'completed'
  );
}

export function recordedFitSites(
  config: SatelliteNetworkConfig & { dilutor_count_range: { min: number; max: number } },
  artifactRoot: string
): SiteDrawResult[] {
  return config.sites.map((site): SiteDrawResult => {
    const sitemapPath = join(artifactRoot, site.site_id, '03-ia', 'sitemap.json');
    let sitemap: Sitemap;
    try {
      sitemap = loadSitemap(sitemapPath);
    } catch (error) {
      if (!(error instanceof ArtifactLoadStop)) throw error;
      const stop = error as ArtifactLoadStop;
      throw new Error('HALT: ' + stop.code + ': ' + site.site_id + ' ' + sitemapPath + ': ' + stop.message);
    }
    const dilutor_counts: Record<string, number> = {};
    for (const page of sitemap.pages) {
      dilutor_counts[page.slug] = dilutorDigestCount(page.slug, sitemap.seed, config.dilutor_count_range);
    }
    return { site_id: site.site_id, status: 'drawn', sitemap, appended: [], dilutor_counts };
  });
}

// replan-fit-selection: the page set a fit binds is a caller choice, never
// ledger-inferred — 'plan' for plan research (the pages network-plan emits),
// 'recorded' for recorded-network maintenance.
export type FitPageSource = 'plan' | 'recorded';

// One title per page the way planSites emits it: a snapshot-covered slug
// keeps its recorded title, home takes the draw's business_name (the name
// allocation already settled, asserted equal to the staged persona by
// PLAN_DRAW_MISMATCH), every other page keeps its drawn title. A draw
// without a sitemap returns undefined. planSites and the 'plan' fit
// selection share this so a pre-plan fit stays current after the commit.
export function projectEmittedTitles(draw: SiteDrawResult): Sitemap | undefined {
  if (draw.sitemap === undefined) return undefined;
  const snapPath = draw.snapshot === null || draw.snapshot === undefined
    ? null
    : join(draw.snapshot.tree_root, '03-ia', 'sitemap.json');
  const snapSitemap = snapPath === null || !existsSync(snapPath) ? null : loadSitemap(snapPath);
  const snapTitles = new Map((snapSitemap?.pages ?? []).map((page) => [page.slug, page.display_title]));
  return {
    ...(draw.sitemap as Sitemap),
    pages: (draw.sitemap as Sitemap).pages.map((page) => ({
      ...page,
      display_title: snapTitles.get(page.slug)
        ?? (page.slug === 'home' && draw.business_name !== undefined ? draw.business_name : page.display_title)
    }))
  };
}

// The maintenance selection: the recorded sitemap page set wrapped as a
// certified preview. A missing recorded sitemap halts inside
// recordedFitSites naming site and file.
export function recordedFitPreview(args: PreviewArgs): DrawPreview {
  return {
    status: 'certified',
    missing_inputs: [],
    run_failures: [],
    sites: recordedFitSites(args.config, args.artifact_root),
    update_mode: false
  };
}

// The plan-research selection: the prospective draw re-titled by
// projectEmittedTitles — the pages network-plan will emit, final titles.
export async function plannedFitSites(args: PreviewArgs): Promise<DrawPreview> {
  const preview = await previewSiteDraws(args);
  return {
    ...preview,
    sites: preview.sites.map((site) => {
      const sitemap = projectEmittedTitles(site);
      return sitemap === undefined ? site : { ...site, sitemap };
    })
  };
}

export function selectFitSites(args: PreviewArgs, source: FitPageSource): Promise<DrawPreview> {
  return source === 'plan' ? plannedFitSites(args) : Promise.resolve(recordedFitPreview(args));
}

export interface EffectiveSite {
  site_id: string;
  site_type: SiteType;
  target_city: string;
  region: string;
  working_title: string;
  business_name_override: string | undefined;
}

interface ParentChildRules {
  site_types: Record<string, { parents: Partial<Record<PageKind, string>> }>;
}

// The persona name pool is a skill asset; the plan consumer pins it
// file-relative so test sandboxes and spawned runs match production.
const skillRoot = fileURLToPath(new URL('../..', import.meta.url));
const personaNamePoolDir = join(skillRoot, 'arch-define-entity', 'data', 'name-pools');
const sitemapSkillData = join(skillRoot, 'arch-differentiate-satellite-anatomy', 'data');
const identityPoolPath = join(skillRoot, 'arch-define-entity', 'data', 'editorial-identities.json');

function previewFailure(error: Error, code: string, detail: string, dependent: boolean, details?: Record<string, unknown>): PreviewFailure {
  const out: PreviewFailure = { code, detail, dependent, error };
  const pageKind = details?.page_kind;
  if (typeof pageKind === 'string') out.page_kind = pageKind;
  const need = details?.need;
  const have = details?.have;
  if (typeof need === 'number') out.need = need;
  if (typeof have === 'number') out.have = have;
  return out;
}

// A bound record holds one row per config site; a record without the row
// was never bound, so the draw refuses rather than drawing theme-blind.
function ownedRow(ownership: TopicOwnership, siteId: string): TopicOwnershipRow {
  const row = ownership.sites.find((entry) => entry.site_id === siteId);
  if (row === undefined) throw new Error('HALT: TOPIC_OWNERSHIP_INVALID: no ownership row for site ' + siteId);
  return row;
}

export function effectivePreviewSite(config: SatelliteNetworkConfig, siteId: string): EffectiveSite {
  const site = config.sites.find((entry) => entry.site_id === siteId);
  if (site === undefined) throw new Error('PLAN_SITE_NOT_IN_CONFIG: ' + siteId);
  const override = config.per_site_overrides.find((entry) => entry.site_id === siteId)?.overrides;
  const geography = effectiveSiteGeography(config, siteId);
  return {
    site_id: siteId,
    site_type: (override?.site_type ?? site.site_type) as SiteType,
    target_city: geography.city,
    region: geography.region,
    working_title: (site as typeof site & { working_title: string }).working_title,
    business_name_override: (site as { business_name_override?: string }).business_name_override
  };
}

function siteGeographyOf(config: SatelliteNetworkConfig, site: EffectiveSite): SiteGeography {
  return { city: site.target_city, region: site.region, country: config.geography.country };
}

export function previewPoolPaths(artifactRoot: string, geo: SiteGeography): PoolPaths {
  return { ...networkPoolPaths(artifactRoot, geo), name_pool_dir: personaNamePoolDir };
}

interface PeerDrawState {
  cell: PersonaCell;
  businessName: string;
  // 1.0.0 peers have no editorial_identity.
  editorial_identity?: EditorialIdentity;
  contactPairs: ContactPair[];
  recordIds: string[];
  recordDraws: RecordDraw[];
  qaIdentities: { questionSlugs: string[]; topicSlugs: string[]; geoScopeSlugs: string[] };
  // network-distinct-slugs: the peer's recorded URL slugs for the kinds
  // whose pool value becomes the slug (URL_SLUG_POOL_KINDS) plus
  // service_city, paired with the recorded geography so service_city holds
  // scope to its neighborhoods file.
  urlSlugs: Partial<Record<PageKind, string[]>>;
  geo: SiteGeography;
}

// A peer contributes its recorded cell, contact pair and record ids; a
// missing persona or sitemap makes the whole preview uncertified.
function peerDrawState(artifactRoot: string, siteId: string, missing: string[]): PeerDrawState | null {
  const personaPath = join(artifactRoot, siteId, '01-persona', 'persona.json');
  const sitemapPath = join(artifactRoot, siteId, '03-ia', 'sitemap.json');
  const absent = [personaPath, sitemapPath].filter((path) => !existsSync(path));
  if (absent.length > 0) {
    missing.push(...absent);
    return null;
  }
  const persona = JSON.parse(readFileSync(personaPath, 'utf8')) as Pick<Persona, 'persona_id' | 'brand_archetype' | 'temperament' | 'business_name'> & { editorial_identity?: EditorialIdentity };
  const sitemap = loadSitemap(sitemapPath);
  const contactPages = sitemap.pages.filter((page) => page.page_kind === 'contact');
  return {
    cell: {
      persona_id: persona.persona_id,
      brand_archetype: persona.brand_archetype,
      temperament: persona.temperament
    },
    businessName: persona.business_name,
    ...(persona.editorial_identity === undefined ? {} : { editorial_identity: persona.editorial_identity }),
    contactPairs: contactPages
      .map((page) => (page as SitemapPage & { contact_pair?: ContactPair }).contact_pair)
      .filter((pair): pair is ContactPair => pair !== undefined),
    recordIds: sitemap.pages.map((page) => page.record_id).filter((id): id is string => id !== undefined),
    recordDraws: sitemap.pages
      .filter((page) => page.record_id !== undefined)
      .map((page) => ({ record_id: page.record_id as string, page_kind: page.page_kind, group: page.group ?? '', slug: page.slug })),
    qaIdentities: sitemap.site_type === 'local_qa'
      ? {
          questionSlugs: sitemap.pages.filter((page) => page.page_kind === 'question_detail').map((page) => page.slug),
          topicSlugs: sitemap.pages
            .filter((page) => page.page_kind === 'topic_cluster')
            .map((page) => page.topic_slug)
            .filter((slug): slug is string => slug !== undefined),
          geoScopeSlugs: sitemap.pages
            .filter((page) => page.page_kind === 'geo_cluster')
            .map((page) => page.geo_scope)
            .filter((scope): scope is string => scope !== undefined)
            .map(slugify)
        }
      : { questionSlugs: [], topicSlugs: [], geoScopeSlugs: [] },
    urlSlugs: sitemap.pages.reduce((acc: Partial<Record<PageKind, string[]>>, page) => {
      if (URL_SLUG_POOL_KINDS.has(page.page_kind) || page.page_kind === 'service_city') {
        acc[page.page_kind] = [...(acc[page.page_kind] ?? []), page.slug];
      }
      return acc;
    }, {}),
    geo: sitemap.geography
  };
}

// Verbatim from network-plan.ts: a site's pick is hashIndex over the values
// minus the exclusions that preceded it in config order; a first pick landing
// on a trailing peer's recorded value retries once with the full reservation
// set folded in.
// The drawable pairs a site may take: those whose profile no used pair
// holds while any such profile remains, then those whose exact pair no used
// pair holds.
function openContactPairs(used: readonly ContactPair[]): ContactPair[] {
  const pairs = drawableContactPairs();
  const usedProfiles = new Set(used.map((pair) => pair.field_profile));
  const freshProfiles = pairs.filter((pair) => !usedProfiles.has(pair.field_profile));
  if (freshProfiles.length > 0) return freshProfiles;
  const usedKeys = new Set(used.map((pair) => pair.field_profile + ':' + pair.layout));
  return pairs.filter((pair) => !usedKeys.has(pair.field_profile + ':' + pair.layout));
}

export function drawContactPair(reserved: readonly ContactPair[], excluded: readonly ContactPair[], seed: string): ContactPair {
  const available = openContactPairs(excluded);
  const pick = available[hashIndex(available.length, seed, 'contact-pair')];
  const widened = openContactPairs([...excluded, ...reserved]);
  return widened.some((pair) => pair.field_profile === pick.field_profile && pair.layout === pick.layout)
    ? pick
    : widened[hashIndex(widened.length, seed, 'contact-pair:retry')];
}

// Verbatim from network-plan.ts: new_article pages append after the drawn
// pages in effectiveIdeas order; url_path and parent follow the shared
// parent-child rules, a non-root parent matching the first drawn page of that
// kind carrying the idea's group.
export function appendedPages(
  site: EffectiveSite,
  emitted: CycleIdea[],
  pages: SitemapPage[],
  rules: ParentChildRules
): SitemapPage[] {
  return emitted.map((entry): SitemapPage => {
    const idea = entry.idea;
    if (idea.kind !== 'new_article' || entry.planned_slug === null) {
      throw new Error('HALT: PLAN_IDEA_UNPLACEABLE: ' + site.site_id + ': idea ' + idea.idea_id + ' has no planned_slug');
    }
    const parentRule = rules.site_types[site.site_type]?.parents[idea.page_kind];
    if (parentRule === undefined) {
      throw new Error('HALT: PLAN_IDEA_UNPLACEABLE: ' + site.site_id + ': ' + idea.idea_id + ': ' + idea.page_kind + ' has no parent rule for ' + site.site_type);
    }
    const slug = entry.planned_slug;
    let parentUrlPath: string;
    if (parentRule === '/') {
      parentUrlPath = '/';
    } else {
      const parent = pages.find((page) => page.page_kind === parentRule && page.group === idea.group);
      if (parent === undefined) {
        throw new Error('HALT: PLAN_IDEA_UNPLACEABLE: ' + site.site_id + ': ' + idea.idea_id + ': group ' + idea.group);
      }
      parentUrlPath = parent.url_path;
    }
    const urlPath = parentUrlPath === '/' ? '/' + slug : parentUrlPath + '/' + slug;
    return {
      url_path: urlPath,
      slug,
      page_kind: idea.page_kind,
      parent_url_path: parentUrlPath,
      display_title: idea.title,
      depth: urlPath.split('/').length - 1,
      record_id: slug,
      subject: idea.subject,
      ...(idea.group === null ? {} : { group: idea.group })
    };
  });
}

// The emitted list is effectiveIdeas of the post-decision ledger, deduplicated
// on planned_slug, verbatim from network-plan.ts.
function emittedIdeas(ledger: NetworkLedger, siteId: string): CycleIdea[] {
  const emitted: CycleIdea[] = [];
  const seenSlugs = new Set<string>();
  for (const entry of effectiveIdeas(ledger, siteId)) {
    if (entry.idea.kind !== 'new_article' || entry.planned_slug === null || seenSlugs.has(entry.planned_slug)) continue;
    seenSlugs.add(entry.planned_slug);
    emitted.push(entry);
  }
  return emitted;
}

export interface SiteIdeaContext {
  ledger: NetworkLedger;
  siteId: string;
  cycleId: string;
  configSiteIds: string[];
  drawnSlugs: Set<string>;
  snapshotSlugs: Set<string>;
  collisionTitles: Map<string, string>;
  collisionSlugs: Map<string, string>;
}

// Verbatim from network-plan.ts: each unplanned new_article keeps its authored
// slug verbatim after the value check and the collision sweep; rejections are
// TITLE_COLLISION. Decisions apply to the caller's ledger view, so the preview
// simulates on a clone and network-plan applies them for real.
export function resolveSiteIdeas(ctx: SiteIdeaContext): IdeaDecision[] {
  const { ledger, siteId, cycleId } = ctx;
  const siteEntry = openCycleSite(ledger, siteId);
  if (siteEntry === null) return [];
  const ideas = effectiveIdeas(ledger, siteId);
  const plannedTaken = new Set(
    ideas
      .filter((entry) => entry.idea.kind === 'new_article' && entry.planned_slug !== null)
      .map((entry) => entry.planned_slug as string)
  );
  // D7(c): pending holders span every open site in this cycle, rebuilt per
  // site from the live ledger in config order so rejected ideas drop out and
  // exactly one holder per slug or folded title survives.
  const pendingSlugs = new Map<string, string>();
  const pendingTitles = new Map<string, string>();
  const openCycle = ((ledger.update_cycles as UpdateCycle[] | undefined) ?? [])
    .find((cycle) => cycle.cycle_id === cycleId);
  for (const configSiteId of ctx.configSiteIds) {
    const cycleSite = openCycle?.sites.find((site) => site.site_id === configSiteId);
    if (cycleSite === undefined || cycleSite.state !== 'open') continue;
    for (const entry of cycleSite.ideas) {
      if (entry.idea.kind !== 'new_article' || entry.outcome.status === 'rejected') continue;
      pendingSlugs.set(entry.idea.slug, entry.idea.idea_id);
      pendingTitles.set(entry.idea.title.trim().toLowerCase(), entry.idea.idea_id);
    }
  }
  const deployedApplied = ((ledger.update_cycles as UpdateCycle[] | undefined) ?? [])
    .flatMap((cycle) => cycle.sites)
    .filter((site) => site.site_id === siteId && site.state === 'deployed')
    .flatMap((site) => site.ideas)
    .filter((entry) => entry.outcome.status === 'applied' && entry.planned_slug !== null);
  const decisions: IdeaDecision[] = [];
  for (const entry of siteEntry.site.ideas) {
    if (entry.idea.kind !== 'new_article' || entry.planned_slug !== null || entry.outcome.status === 'rejected') continue;
    const idea = entry.idea;
    const replay = deployedApplied.find(
      (deployed) =>
        deployed.idea.kind === 'new_article' &&
        deployed.idea.idea_id === idea.idea_id &&
        deployed.idea.slug === idea.slug &&
        deployed.idea.title === idea.title &&
        deployed.idea.subject === idea.subject &&
        deployed.idea.group === idea.group
    );
    if (replay !== undefined) {
      plannedTaken.add(replay.planned_slug as string);
      decisions.push({ kind: 'planned_slug', idea_id: idea.idea_id, slug: replay.planned_slug as string });
      continue;
    }
    const slug = idea.slug;
    let collision: string | null = null;
    try {
      assertValidPageRecord({
        record_id: slug,
        subject: idea.subject,
        title: idea.title,
        slug,
        group: idea.group ?? '',
        page_kind: idea.page_kind === 'article' ? 'article' : 'topic_hub',
        route_key: 'default'
      });
    } catch (error) {
      if (!(error instanceof PageRecordError)) throw error;
      collision = error.detail;
    }
    const foldedTitle = idea.title.trim().toLowerCase();
    if (collision === null) {
      if (ctx.drawnSlugs.has(slug)) {
        collision = 'drawn page ' + slug;
      } else if (ctx.snapshotSlugs.has(slug)) {
        collision = 'deployed page ' + slug;
      } else if (plannedTaken.has(slug)) {
        collision = 'another idea planned_slug';
      } else {
        const pendingSlugHolder = pendingSlugs.get(slug);
        const pendingTitleHolder = pendingTitles.get(foldedTitle);
        collision = pendingSlugHolder !== undefined && pendingSlugHolder !== idea.idea_id
          ? 'pending idea ' + pendingSlugHolder
          : ctx.collisionSlugs.get(slug) !== undefined
            ? ctx.collisionSlugs.get(slug) as string
            : pendingTitleHolder !== undefined && pendingTitleHolder !== idea.idea_id
              ? 'pending idea ' + pendingTitleHolder
              : ctx.collisionTitles.get(foldedTitle) !== undefined
                ? ctx.collisionTitles.get(foldedTitle) as string
                : null;
      }
    }
    if (collision !== null) {
      decisions.push({
        kind: 'outcome',
        idea_id: idea.idea_id,
        outcome: {
          status: 'rejected',
          reason: 'TITLE_COLLISION',
          detail: siteId + ': ' + slug + ' collides with ' + collision
        }
      });
    } else {
      plannedTaken.add(slug);
      decisions.push({ kind: 'planned_slug', idea_id: idea.idea_id, slug });
    }
  }
  return decisions;
}

export function applyIdeaDecisions(ledger: NetworkLedger, cycleId: string, siteId: string, decisions: IdeaDecision[]): NetworkLedger {
  return decisions.reduce((next, decision) =>
    decision.kind === 'planned_slug'
      ? setPlannedSlug(next, cycleId, siteId, decision.idea_id, decision.slug as string)
      : setIdeaOutcome(next, cycleId, siteId, decision.idea_id, decision.outcome as IdeaOutcome),
    ledger);
}

// Frozen citations: a bare {url,title}[] or an object wrapping it under a
// "citations" key; uri + non-empty title are validated inline.
export function readPlanCitations(path: string): FrozenCitation[] {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch (error) {
    throw new Error('HALT: PLAN_CITATIONS_INVALID: ' + path + ': ' + (error as Error).message);
  }
  const wrapped = value !== null && typeof value === 'object'
    ? (value as { citations?: unknown }).citations
    : undefined;
  const list = Array.isArray(value) ? value : Array.isArray(wrapped) ? wrapped : null;
  if (list === null) {
    throw new Error('HALT: PLAN_CITATIONS_INVALID: ' + path + ': expected an array or {citations: []}');
  }
  return list.map((entry, index): FrozenCitation => {
    const record = entry as { url?: unknown; title?: unknown; publisher?: unknown };
    const url = record !== null && typeof record === 'object' && typeof record.url === 'string' ? record.url : '';
    try {
      new URL(url);
    } catch {
      throw new Error('HALT: PLAN_CITATIONS_INVALID: ' + path + ': citations[' + index + '].url is not a valid URI: ' + url);
    }
    const title = record !== null && typeof record === 'object' && typeof record.title === 'string' ? record.title : '';
    if (title.length === 0) {
      throw new Error('HALT: PLAN_CITATIONS_INVALID: ' + path + ': citations[' + index + '].title is empty');
    }
    return { url, title, ...(typeof record.publisher === 'string' && record.publisher.length > 0 ? { publisher: record.publisher } : {}) };
  });
}

// The one seed rule (update-cycle-seed): wherever a ledger exists its
// recorded config_hash is the draw seed of record; the live hash seeds only a
// ledger-less preview. A ledger without a string config_hash halts naming the
// field — there is no live fallback once a ledger exists.
export function drawSeedHash(ledger: NetworkLedger | null, liveConfigHash: string, ledgerPath: string): string {
  if (ledger === null) return liveConfigHash;
  if (typeof ledger.config_hash !== 'string') {
    throw new Error('HALT: LEDGER_CONFIG_HASH_INVALID: ' + ledgerPath + ': config_hash');
  }
  return ledger.config_hash;
}

interface DrawScope {
  simLedger: NetworkLedger | null;
  live: boolean;
  updateMode: boolean;
  affected: string[];
}

// predeploy-replan-route: a never-deployed network replans fresh, its early
// cycles dropped. Dropping them in the simulated ledger keeps every
// downstream read (effectiveIdeas, openCycleSite, the site-cap tally) on the
// fresh path without touching the real ledger.
async function drawScope(args: PreviewArgs): Promise<DrawScope> {
  const { config, artifact_root } = args;
  const simLedger: NetworkLedger | null = args.ledger === null ? null : structuredClone(args.ledger);
  const live = args.live ?? (simLedger === null
    ? false
    : (await networkLiveStatus(config.network_id, config, simLedger as Parameters<typeof networkLiveStatus>[2], artifact_root)).live);
  if (simLedger !== null && !live) simLedger.update_cycles = [];
  const cycles = (simLedger?.update_cycles as UpdateCycle[] | undefined) ?? [];
  const updateMode = simLedger !== null && cycles.length > 0;
  return {
    simLedger,
    live,
    updateMode,
    affected: updateMode ? affectedSites(simLedger as NetworkLedger, config) : config.sites.map((site) => site.site_id)
  };
}

export interface AboutTitleSets {
  fresh: string[];
  held: HeldAboutTitle[];
}

// network-about-titles: fresh sites are the affected sites the plan does not
// keep; held titles are the unaffected peers' and the kept docs' recorded
// persona titles (a persona without one holds nothing).
export function aboutTitleSets(
  affected: readonly string[],
  peers: ReadonlyMap<string, { editorial_identity?: EditorialIdentity }>,
  kept: ReadonlyMap<string, Persona>
): AboutTitleSets {
  const held = (kind: HeldAboutTitle['kind'], entries: Array<[string, string | undefined]>): HeldAboutTitle[] =>
    entries.flatMap(([site_id, about_title]) => (about_title === undefined ? [] : [{ site_id, kind, about_title }]));
  return {
    fresh: affected.filter((siteId) => !kept.has(siteId)),
    held: [
      ...held('peer', [...peers].map(([siteId, peer]) => [siteId, peer.editorial_identity?.about_title])),
      ...held('kept', [...kept].map(([siteId, doc]) => [siteId, doc.editorial_identity.about_title]))
    ]
  };
}

// The fresh and held title sets previewSiteDraws judges, from the same peer
// and kept-persona reads, without drawing. A missing peer input leaves the
// sets empty and is named in missing_inputs.
export async function aboutTitleScope(args: PreviewArgs): Promise<AboutTitleSets & { missing_inputs: string[] }> {
  const { config, artifact_root } = args;
  const { updateMode, affected } = await drawScope(args);
  const affectedSet = new Set(affected);
  const missing_inputs: string[] = [];
  const peers = new Map<string, PeerDrawState>();
  const kept = new Map<string, Persona>();
  if (updateMode) {
    for (const configSite of config.sites) {
      if (affectedSet.has(configSite.site_id)) continue;
      const peer = peerDrawState(artifact_root, configSite.site_id, missing_inputs);
      if (peer !== null) peers.set(configSite.site_id, peer);
    }
    if (missing_inputs.length > 0) return { fresh: [], held: [], missing_inputs };
    for (const siteId of affected) {
      const current = await currentSnapshot(config.network_id, siteId);
      if (current === null) continue;
      const personaPath = join(current.tree_root, '01-persona', 'persona.json');
      if (!existsSync(personaPath)) continue;
      let doc: Persona;
      try {
        doc = loadPersona(personaPath);
      } catch (error) {
        if (error instanceof ArtifactLoadStop) continue;
        throw error;
      }
      const override = effectivePreviewSite(config, siteId).business_name_override;
      if (override !== undefined && override !== doc.business_name) continue;
      kept.set(siteId, doc);
    }
  }
  return { ...aboutTitleSets(affected, peers, kept), missing_inputs };
}

export async function previewSiteDraws(args: PreviewArgs): Promise<DrawPreview> {
  const { config, artifact_root } = args;
  const configSiteIds = config.sites.map((site) => site.site_id);
  const missing_inputs: string[] = [];
  const run_failures: PreviewFailure[] = [];
  const sites: SiteDrawResult[] = configSiteIds.map((siteId) => ({ site_id: siteId, status: 'blocked' }));
  const runFailure = (error: Error, code: string, detail: string): void => {
    run_failures.push(previewFailure(error, code, detail, false));
  };

  // Record identity and contact capacity failures before drawing any sites.
  let identityPoolRecords: EditorialIdentity[] = [];
  try {
    identityPoolRecords = (JSON.parse(readFileSync(identityPoolPath, 'utf8')) as { records: EditorialIdentity[] }).records;
    assertIdentityPoolFits(identityPoolRecords.length, config.sites.length);
  } catch (error) {
    runFailure(error as Error, 'identity_pool_exhausted', (error as Error).message);
  }
  const identityPoolIds = new Set(identityPoolRecords.map((record) => record.identity_id));
  if (config.sites.length > drawableContactPairs().length) {
    runFailure(new Error('CONTACT_PAIRS_EXHAUSTED'), 'CONTACT_PAIRS_EXHAUSTED', config.network_id + ': ' + config.sites.length + ' sites > ' + drawableContactPairs().length + ' drawable contact pairs');
  }

  const scope = await drawScope(args);
  const { live, updateMode, affected } = scope;
  let simLedger = scope.simLedger;
  const affectedSet = new Set(affected);

  // Update mode: read every peer's recorded state before drawing. A missing
  // peer input makes the whole preview uncertified; nothing else is computed.
  const peers = new Map<string, PeerDrawState>();
  const snapshotBySiteId = new Map<string, Awaited<ReturnType<typeof currentSnapshot>>>();
  const keptPersonas = new Map<string, Persona>();
  // Mirror of network-plan's reservedIdentityIds: every peer's recorded
  // identity id plus every snapshot-covered affected site's recorded doc id.
  const previewReservedIds = new Set<string>();
  if (updateMode) {
    for (const configSite of config.sites) {
      if (affectedSet.has(configSite.site_id)) continue;
      const peer = peerDrawState(artifact_root, configSite.site_id, missing_inputs);
      if (peer !== null) {
        peers.set(configSite.site_id, peer);
        if (peer.editorial_identity !== undefined) previewReservedIds.add(peer.editorial_identity.identity_id);
      }
    }
    if (missing_inputs.length > 0) {
      return { status: 'uncertified', missing_inputs, run_failures, sites, update_mode: updateMode };
    }
    for (const siteId of affected) {
      const siteEntry = (simLedger as NetworkLedger).sites.find((site) => site.site_id === siteId);
      if (siteEntry?.current_state === 'handed_off') {
        runFailure(new Error('UPDATE_SITE_HANDED_OFF'), 'UPDATE_SITE_HANDED_OFF', siteId + ': site is handed_off');
        return { status: 'certified', missing_inputs, run_failures, sites, update_mode: updateMode };
      }
    }

    // Mirror of network-plan's kept-persona scan: a snapshot-covered affected
    // site keeps its recorded persona, so its recorded name is reserved and a
    // clashing configured override fails the run before any draw.
    for (const siteId of affected) {
      try {
        const current = await currentSnapshot(config.network_id, siteId);
        snapshotBySiteId.set(siteId, current);
        if (current === null) continue;
        const personaPath = join(current.tree_root, '01-persona', 'persona.json');
        if (!existsSync(personaPath)) continue;
        let doc: Persona;
        try {
          doc = loadPersona(personaPath);
        } catch (error) {
          if (error instanceof ArtifactLoadStop) {
            runFailure(error, error.code, siteId + ': ' + error.message);
            continue;
          }
          throw error;
        }
        const override = effectivePreviewSite(config, siteId).business_name_override;
        if (override !== undefined && override !== doc.business_name) {
          runFailure(
            new Error('PLAN_KEPT_OVERRIDE_MISMATCH'),
            'PLAN_KEPT_OVERRIDE_MISMATCH',
            siteId + ': configured business_name_override differs from the recorded persona business_name'
          );
          continue;
        }
        previewReservedIds.add(doc.editorial_identity.identity_id);
        keptPersonas.set(siteId, doc);
      } catch (error) {
        runFailure(error as Error, 'SNAPSHOT_READ_FAILED', siteId + ': ' + (error as Error).message);
      }
    }
  }

  // network-about-titles: every fresh site's title, read after the kept
  // scan and before the ownership read or any draw; a stop throws.
  const aboutTitles = resolveAboutTitles({
    poolsDir: join(artifact_root, '00-network', 'pools'),
    configSiteIds,
    ...aboutTitleSets(affected, peers, keptPersonas)
  });

  // name order step 2: an affected site that is not kept takes the name its
  // artifact persona recorded, in every mode. Only the name is reused; its
  // cell and identity still draw.
  const recordedNames = new Map<string, string>();
  for (const siteId of affected) {
    if (keptPersonas.has(siteId)) continue;
    const personaPath = join(artifact_root, siteId, '01-persona', 'persona.json');
    if (!existsSync(personaPath)) continue;
    try {
      recordedNames.set(siteId, loadPersona(personaPath).business_name);
    } catch (error) {
      if (!(error instanceof ArtifactLoadStop)) throw error;
      runFailure(error, error.code, siteId + ': ' + error.message);
    }
  }

  let citations: FrozenCitation[] = [];
  const citationsPath = join(artifact_root, '00-network', 'citations.json');
  try {
    citations = readPlanCitations(citationsPath);
  } catch (error) {
    runFailure(error as Error, 'PLAN_CITATIONS_INVALID', (error as Error).message);
  }

  // Independent per-site check: pool paths exist, reported for every affected
  // site regardless of later dependent failures.
  const independent = new Map<string, Array<{ code: string; detail: string }>>();
  for (const siteId of affected) {
    const site = effectivePreviewSite(config, siteId);
    const paths = previewPoolPaths(artifact_root, siteGeographyOf(config, site));
    const nameTopics = paths.name_topics;
    const required = [
      paths.name_pool_dir,
      paths.slug_pool_dir,
      nameTopics.kind === 'network' ? nameTopics.name_topics_path : '',
      paths.qa_questions_path,
      paths.qa_topics_path,
      paths.neighborhoods_path,
      paths.qa_geo_scopes_path,
      paths.page_records_path
    ].filter((path) => path.length > 0);
    const absent = required.filter((path) => !existsSync(path));
    if (absent.length > 0) {
      independent.set(siteId, absent.map((path) => ({ code: 'POOL_PATH_MISSING', detail: path })));
    }
  }

  // topic-stock-contract: a not-live draw uses only the bound frozen
  // ownership record, read once at the first draw (after the checks above,
  // so their codes report first) and never on a live network.
  const poolsDir = join(artifact_root, '00-network', 'pools');
  let ownership: TopicOwnership | undefined = args.ownership;
  const siteOwnership = (siteId: string): TopicOwnershipRow | undefined => {
    if (ownership === undefined && !live) {
      const stock = (name: string): Record<string, unknown> => JSON.parse(readFileSync(join(poolsDir, name), 'utf8')) as Record<string, unknown>;
      ownership = loadBoundOwnership(poolsDir, {
        binding: frozenStockBinding(args.config_hash, poolsDir),
        siteIds: configSiteIds,
        recordIds: (stock('page-records.json').records as Array<{ record_id: string }>).map((entry) => entry.record_id),
        qaTopics: stock('qa-topics.json').topics as string[],
        questionSlugs: (stock('qa-questions.json').questions as Array<{ slug: string }>).map((entry) => entry.slug)
      }, isPlanRecorded(args.ledger)
        ? 'run arch-discover-providers build-pools.ts --pages plan with --output-dir ' + join(artifact_root, '00-network') + ' per its discovery/topic-ownership step for a planned network: the plain build prints the binding, the owned build (--ownership) writes pools/topic-ownership.json'
        : 'run arch-discover-providers on the finalize route with output_path ' + join(artifact_root, '00-network') + '; its discovery/topic-ownership step writes pools/topic-ownership.json');
    }
    return ownership === undefined ? undefined : ownedRow(ownership, siteId);
  };

  // Collision inputs for new_article resolution: every record pool entry plus
  // every existing config-site sitemap (live rule reads all, skipping absent).
  const collisionTitles = new Map<string, string>();
  const collisionSlugs = new Map<string, string>();
  const recordPoolPath = join(artifact_root, '00-network', 'pools', 'page-records.json');
  const recordPool = existsSync(recordPoolPath)
    ? ((JSON.parse(readFileSync(recordPoolPath, 'utf8')) as { records?: PageRecord[] }).records ?? [])
    : [];
  for (const record of recordPool) {
    const title = record.title.trim().toLowerCase();
    if (!collisionTitles.has(title)) collisionTitles.set(title, 'record ' + record.record_id);
    if (!collisionSlugs.has(record.slug)) collisionSlugs.set(record.slug, 'record ' + record.record_id);
  }
  for (const configSite of config.sites) {
    const sitemapPath = join(artifact_root, configSite.site_id, '03-ia', 'sitemap.json');
    if (!existsSync(sitemapPath)) continue;
    for (const page of loadSitemap(sitemapPath).pages) {
      const holder = configSite.site_id + '/' + page.slug;
      const title = page.display_title.trim().toLowerCase();
      if (!collisionTitles.has(title)) collisionTitles.set(title, holder);
      if (!collisionSlugs.has(page.slug)) collisionSlugs.set(page.slug, holder);
    }
  }
  const rules = JSON.parse(readFileSync(join(sitemapSkillData, 'parent-child-rules.json'), 'utf8')) as ParentChildRules;
  // plan D8: a present drip-proposal.json binds appended pages through each
  // open entry carrying a new_article idea; absent, the digest draw stays in charge.
  const recordedFits = readRecordedDilutorFits(
    config.network_id,
    (siteId) => (simLedger === null ? undefined : openCycleSite(simLedger, siteId)?.site)
  );

  const blacklist: BlacklistCell[] = [];
  // Mirror of network-plan's identityBlacklist: peer ids and effective drawn
  // or recorded ids accumulate in config order so each site's identity pick
  // replays under the blacklist state the planner's draw saw.
  const previewIdentityBlacklist: string[] = [];
  const contactPairBlacklist: ContactPair[] = [];
  // sibling-name-distinct: every name a site may not render clashing —
  // recorded peer names, kept persona names and configured overrides, in that
  // order — plus each name drawn earlier in config order.
  const reservedNames: Array<{ name: string; site_id: string }> = [];
  for (const configSite of config.sites) {
    const peer = peers.get(configSite.site_id);
    if (peer !== undefined) reservedNames.push({ name: peer.businessName, site_id: configSite.site_id });
  }
  for (const configSite of config.sites) {
    const kept = keptPersonas.get(configSite.site_id);
    if (kept !== undefined) reservedNames.push({ name: kept.business_name, site_id: configSite.site_id });
  }
  for (const configSite of config.sites) {
    const override = effectivePreviewSite(config, configSite.site_id).business_name_override;
    if (override !== undefined) reservedNames.push({ name: override, site_id: configSite.site_id });
  }
  for (const [siteId, name] of recordedNames) reservedNames.push({ name, site_id: siteId });
  // Every accepted working_title is reserved before any draw; a refused one
  // keeps its refusal for the name block.
  const titleRefusals = new Map<string, NonNullable<ReturnType<typeof workingTitleRefusal>>>();
  for (const siteId of affected) {
    const site = effectivePreviewSite(config, siteId);
    if (site.business_name_override !== undefined || keptPersonas.has(siteId) || recordedNames.has(siteId)) continue;
    const refusal = workingTitleRefusal(siteId, site.working_title, reservedNames);
    if (refusal === null) reservedNames.push({ name: site.working_title, site_id: siteId });
    else titleRefusals.set(siteId, refusal);
  }
  const reservedContactPairs: ContactPair[] = [...peers.values()].flatMap((peer) => peer.contactPairs);
  const excludedRecordIds = new Set<string>();
  for (const peer of peers.values()) {
    for (const id of peer.recordIds) excludedRecordIds.add(id);
  }
  const excludedQaQuestionSlugs = new Set<string>();
  const excludedQaTopicSlugs = new Set<string>();
  const excludedQaGeoScopeSlugs = new Set<string>();
  for (const peer of peers.values()) {
    for (const slug of peer.qaIdentities.questionSlugs) excludedQaQuestionSlugs.add(slug);
    for (const slug of peer.qaIdentities.topicSlugs) excludedQaTopicSlugs.add(slug);
    for (const slug of peer.qaIdentities.geoScopeSlugs) excludedQaGeoScopeSlugs.add(slug);
  }
  // network-distinct-slugs: pool-drawn URL slugs held by recorded peers,
  // affected sites' recorded sitemaps, and sites drawn earlier in config
  // order, scoped per kind (brief criterion 1's "same page kind") and, for
  // service_city, per geography file (neighborhood files are discovered
  // and sized per geography; equal names in other geographies stay legal).
  // A re-planned site's own recorded slugs are subtracted at draw time (F2).
  const heldUrlSlugs = new Map<string, Set<string>>();
  const holdSlug = (key: string, slug: string): void => {
    const set = heldUrlSlugs.get(key) ?? new Set<string>();
    set.add(slug);
    heldUrlSlugs.set(key, set);
  };
  const holdKey = (page: SitemapPage, geo: SiteGeography): string =>
    page.page_kind === 'service_city' ? 'service_city/' + geoKey(geo) : page.page_kind;
  for (const peer of peers.values()) {
    for (const [kind, slugs] of Object.entries(peer.urlSlugs)) {
      for (const slug of slugs) holdSlug(kind === 'service_city' ? 'service_city/' + geoKey(peer.geo) : kind, slug);
    }
  }
  const recordedSitemapPaths: Map<string, string> = new Map<string, string>();
  // snapshot-page-reuse: a snapshot-covered affected site (snapshot sitemap
  // present) reuses its recorded drawn pages, so its record ids and QA
  // identities are reserved before any draw, whatever its config position.
  const coveredSiteIds = new Set<string>();
  if (updateMode) {
    for (const siteId of affected) {
      const current = snapshotBySiteId.get(siteId) ?? null;
      const snapshotPath: string | null = current === null ? null : join(current.tree_root, '03-ia', 'sitemap.json');
      const artifactPath: string = join(artifact_root, siteId, '03-ia', 'sitemap.json');
      const recordedPath: string | null = snapshotPath !== null && existsSync(snapshotPath)
        ? snapshotPath
        : existsSync(artifactPath) ? artifactPath : null;
      if (recordedPath === null) continue;
      recordedSitemapPaths.set(siteId, recordedPath);
      const recorded = loadSitemap(recordedPath);
      for (const page of recorded.pages) {
        if (URL_SLUG_POOL_KINDS.has(page.page_kind) || page.page_kind === 'service_city') holdSlug(holdKey(page, recorded.geography), page.slug);
      }
      if (recordedPath === snapshotPath) {
        coveredSiteIds.add(siteId);
        for (const page of recorded.pages) {
          if (page.record_id !== undefined) excludedRecordIds.add(page.record_id);
          if (page.page_kind === 'question_detail') excludedQaQuestionSlugs.add(page.slug);
          if (page.page_kind === 'topic_cluster' && page.topic_slug !== undefined) excludedQaTopicSlugs.add(page.topic_slug);
          if (page.page_kind === 'geo_cluster' && page.geo_scope !== undefined) excludedQaGeoScopeSlugs.add(slugify(page.geo_scope));
        }
      }
    }
  }

  let blocked = run_failures.length > 0;
  for (const [index, configSite] of config.sites.entries()) {
    const siteId = configSite.site_id;
    const independentFailures = independent.get(siteId) ?? [];
    if (!affectedSet.has(siteId)) {
      const peer = peers.get(siteId);
      sites[index] = {
        site_id: siteId,
        status: 'peer',
        ...(peer === undefined ? {} : {
          persona_cell: peer.cell,
          business_name: peer.businessName,
          record_draws: peer.recordDraws
        })
      };
      if (peer !== undefined) {
        blacklist.push({ brand_archetype: peer.cell.brand_archetype, temperament: peer.cell.temperament });
        contactPairBlacklist.push(...peer.contactPairs);
        if (peer.editorial_identity !== undefined) previewIdentityBlacklist.push(peer.editorial_identity.identity_id);
      }
      continue;
    }
    const site = effectivePreviewSite(config, siteId);
    const geo = siteGeographyOf(config, site);
    const seed = siteSeed(args.config_hash, siteId);

    // The recorded sitemap feeds the contact slug, the contact pair and the
    // idea-collision slugs: the deployed snapshot's copy first, then the
    // artifact copy for an update-cycle site that lacks snapshot coverage.
    // Fresh plans resolve the contact route to 'contact' with no recorded
    // input.
    const current = updateMode ? snapshotBySiteId.get(siteId) ?? null : null;
    const snapshot: { tree_root: string } | null = current === null ? null : { tree_root: current.tree_root };
    const snapshotSitemapPath = snapshot === null ? null : join(snapshot.tree_root, '03-ia', 'sitemap.json');
    const recordedSitemapPath: string | null = recordedSitemapPaths.get(siteId) ?? null;

    // Every affected site resolves its pair before the name and sitemap
    // draws can exit it: blocked and failed entries still report the pick.
    let recordedSitemap: Sitemap | null;
    let contactPair: ContactPair | undefined;
    try {
      recordedSitemap = recordedSitemapPath === null ? null : loadSitemap(recordedSitemapPath);
      // A recorded pair replays verbatim (update cycles); only a site with
      // no recorded pair draws, its pair then joining the blacklist.
      const recordedContactPair = (recordedSitemap?.pages.find((page) => page.page_kind === 'contact') as (SitemapPage & { contact_pair?: ContactPair }) | undefined)?.contact_pair;
      contactPair = recordedContactPair ?? drawContactPair(reservedContactPairs, contactPairBlacklist, seed);
      contactPairBlacklist.push(contactPair);
    } catch (error) {
      const err = error as Error;
      const details = (error as Partial<SitemapGenerationError>).details as Record<string, unknown> | undefined;
      const code = (error as Partial<SitemapGenerationError>).code ?? 'DRAW_FAILED';
      sites[index] = {
        site_id: siteId,
        status: 'failed',
        contact_pair: contactPair,
        independent_failures: independentFailures,
        failure: previewFailure(err, code, err.message, true, details),
        seed,
        geography: geo
      };
      blocked = true;
      continue;
    }
    if (blocked) {
      sites[index] = { site_id: siteId, status: 'blocked', independent_failures: independentFailures, contact_pair: contactPair };
      continue;
    }
    const personaInputs: HandoffInputs = {
      niche: config.client.industry,
      geography: geo.city + ', ' + geo.region,
      site_type: site.site_type,
      seed,
      archetype_blacklist: blacklist,
      identity_blacklist: previewIdentityBlacklist,
      pool_paths: previewPoolPaths(artifact_root, geo)
    };
    const deterministicSeed = personaDrawSeed(personaInputs);
    const cell = assignPersonaCell(personaInputs);
    blacklist.push({ brand_archetype: cell.brand_archetype, temperament: cell.temperament });

    // Mirror of network-plan's drawPersona for fresh sites: one identity
    // pick under the config-order blacklist; a pick colliding with a
    // reserved id redraws once over the widened set. Kept sites never draw
    // (the plan stages their recorded doc) so their recorded id is the
    // result verbatim — a retired non-pool id included.
    const keptDoc = keptPersonas.get(siteId);
    let identity: EditorialIdentity | undefined;
    let effectiveIdentityId: string | undefined;
    if (keptDoc !== undefined) {
      effectiveIdentityId = keptDoc.editorial_identity?.identity_id;
    } else {
      identity = selectEditorialIdentity(identityPoolRecords, previewIdentityBlacklist, identityDrawSeed(personaInputs));
      if (previewReservedIds.has(identity.identity_id)) {
        const widened = [...new Set([...previewIdentityBlacklist, ...previewReservedIds])].filter((id) => identityPoolIds.has(id));
        identity = selectEditorialIdentity(identityPoolRecords, widened, identityDrawSeed({ ...personaInputs, identity_blacklist: widened }));
        if (previewReservedIds.has(identity.identity_id)) {
          sites[index] = {
            site_id: siteId,
            status: 'failed',
            persona_cell: cell,
            independent_failures: independentFailures,
            failure: previewFailure(
              new Error('HALT: identity_pool_exhausted: ' + siteId + ': identity draw still collides with a reserved id after retry'),
              'identity_pool_exhausted',
              siteId + ': identity draw still collides with a reserved id after retry',
              true
            ),
            contact_pair: contactPair,
            seed,
            geography: geo
          };
          blocked = true;
          continue;
        }
      }
      effectiveIdentityId = identity.identity_id;
      identity = { ...identity, about_title: aboutTitles.get(siteId) };
    }
    // Kept sites blacklist their recorded id (matching the plan); a recorded
    // id retired from the pool stays reserved but never blacklists.
    if (effectiveIdentityId !== undefined && identityPoolIds.has(effectiveIdentityId)) {
      previewIdentityBlacklist.push(effectiveIdentityId);
    }

    // sibling-name-distinct: the name comes from one shared allocation.
    const reservedForSite = reservedNames.filter((entry) => entry.site_id !== siteId);
    const clashingReserved = (name: string): string | undefined =>
      reservedForSite.find((entry) => businessNamesClash(entry.name, name))?.site_id;
    let businessName: string | undefined;
    let nameReason: string | undefined;
    const keptName = keptDoc?.business_name;
    const recordedName = recordedNames.get(siteId);
    const titleRefusal = titleRefusals.get(siteId);
    if (site.business_name_override !== undefined && keptName === undefined) {
      const other = clashingReserved(site.business_name_override);
      if (other !== undefined) {
        sites[index] = {
          site_id: siteId,
          status: 'failed',
          persona_cell: cell,
          independent_failures: independentFailures,
          failure: previewFailure(
            new Error('BUSINESS_NAME_CLASH: ' + siteId + ': configured business_name_override clashes with a name held by ' + other),
            'BUSINESS_NAME_CLASH',
            siteId + ': configured business_name_override clashes with a name held by ' + other,
            true,
            { need: 1, have: 0 }
          ),
          contact_pair: contactPair,
          seed,
          geography: geo
        };
        blocked = true;
        continue;
      }
      businessName = site.business_name_override;
    } else if (keptName !== undefined) {
      businessName = keptName;
    } else if (recordedName !== undefined) {
      businessName = recordedName;
    } else if (titleRefusal === undefined) {
      businessName = site.working_title;
    } else if (updateMode) {
      sites[index] = {
        site_id: siteId,
        status: 'failed',
        persona_cell: cell,
        independent_failures: independentFailures,
        failure: previewFailure(new Error('HALT: ' + titleRefusal.code + ': ' + titleRefusal.detail), titleRefusal.code, titleRefusal.detail, true),
        contact_pair: contactPair,
        seed,
        geography: geo
      };
      blocked = true;
      continue;
    } else {
      const allocation = allocateBusinessName(siteId, personaInputs, loadNamePoolData(personaInputs, cell), deterministicSeed, reservedNames);
      if ('code' in allocation) {
        sites[index] = {
          site_id: siteId,
          status: 'failed',
          persona_cell: cell,
          independent_failures: independentFailures,
          failure: previewFailure(
            new Error('BUSINESS_NAME_EXHAUSTED: ' + allocation.detail),
            allocation.code,
            allocation.detail,
            true,
            allocation.details
          ),
          contact_pair: contactPair,
          seed,
          geography: geo
        };
        blocked = true;
        continue;
      }
      businessName = allocation.name;
      nameReason = titleRefusal.code + ': ' + titleRefusal.detail;
      reservedNames.push({ name: allocation.name, site_id: siteId });
    }
    // A covered site reuses its snapshot's drawn pages minus the ones its
    // emitted cycle ideas re-append; the pool draw below never runs for it.
    const covered = coveredSiteIds.has(siteId);
    // A site missing a pool path fails its draw on that path, never on ownership.
    const ownedStock = covered || independentFailures.length > 0 ? undefined : siteOwnership(siteId);
    let drawnSitemap: Sitemap;
    try {
      if (covered && recordedSitemap !== null) {
        // The emitted set is taken before this site's open-cycle decisions:
        // every slug a decision can add (a replayed or newly planned slug)
        // either is already emitted or never names a recorded page, so the
        // pre-decision filter drops the same pages the post-decision one
        // would.
        const preEmittedSlugs = new Set(
          emittedIdeas(simLedger as NetworkLedger, siteId)
            .map((entry) => entry.planned_slug as string)
        );
        drawnSitemap = { ...recordedSitemap, pages: recordedSitemap.pages.filter((page) => !preEmittedSlugs.has(page.slug)) };
      } else {
        const contactSlug = recordedSitemap?.pages.find((page) => page.page_kind === 'contact')?.slug ?? 'contact';
        drawnSitemap = generateSitemap({
        site_type: site.site_type,
        niche: config.client.industry,
        geography: geo,
        seed,
        persona: {
          persona_id: cell.persona_id,
          brand_archetype: cell.brand_archetype,
          // Fresh sites feed the drawn identity with the network title; kept
          // sites feed the recorded doc (which may predate about_title) so the
          // preview title matches the snapshot-retitled one the plan writes.
          editorial_identity: keptDoc?.editorial_identity ?? identity
        },
        persona_path: join(artifact_root, siteId, '01-persona', 'persona.json'),
        providers_path: join(artifact_root, '00-network', 'providers.json'),
        pool_paths: previewPoolPaths(artifact_root, geo),
        ...(ownedStock === undefined ? {} : { owned_stock: ownedStock }),
        excluded_record_ids: [...excludedRecordIds],
        excluded_qa: {
          question_slugs: [...excludedQaQuestionSlugs],
          topic_slugs: [...excludedQaTopicSlugs],
          geo_scope_slugs: [...excludedQaGeoScopeSlugs]
        },
        excluded_url_slugs: Object.fromEntries(
          [...URL_SLUG_POOL_KINDS, 'service_city' as const].map((kind) => {
            const key = kind === 'service_city' ? 'service_city/' + geoKey(geo) : kind;
            const held = heldUrlSlugs.get(key) ?? new Set<string>();
            return [
              kind,
              [...held].filter((slug) => !(recordedSitemap?.pages ?? []).some((page) => page.page_kind === kind && page.slug === slug))
            ];
          })
        ),
        retained_url_slugs: Object.fromEntries(
          [...URL_SLUG_POOL_KINDS, 'service_city' as const].map((kind) => [
            kind,
            (recordedSitemap?.pages ?? [])
              .filter((page) => page.page_kind === kind)
              .map((page) => kind === 'service_city' ? (page.city ?? page.slug) : page.slug)
          ]).filter(([, slugs]) => (slugs as string[]).length > 0)
        ),
        contact_slug: contactSlug,
        contact_pair: contactPair
      });
      }
    } catch (error) {
      const err = error as Error;
      const details = (error as Partial<SitemapGenerationError>).details as Record<string, unknown> | undefined;
      const code = (error as Partial<SitemapGenerationError>).code ?? 'DRAW_FAILED';
      sites[index] = {
        site_id: siteId,
        status: 'failed',
        persona_cell: cell,
        contact_pair: contactPair,
        independent_failures: independentFailures,
        // A sitemap pool halt names the file in details; keep it in the
        // detail consumers print (path for pool-path failures,
        // attempted_path for slug/neighborhood/record pool failures).
        failure: previewFailure(err, code, err.message + (typeof details?.path === 'string' || typeof details?.attempted_path === 'string' ? ': ' + String(details?.path ?? details?.attempted_path) : ''), true, details),
        seed,
        geography: geo
      };
      blocked = true;
      continue;
    }
    // Mirror the plan's snapshot-carry retitle (sourced-page-titles): a
    // snapshot-covered site keeps its recorded page titles so the preview
    // sitemap matches what planSites writes. The home business_name
    // projection stays write-side; the fit binding hashes drawn titles.
    if (snapshotSitemapPath !== null && recordedSitemap !== null) {
      const snapshotTitles = new Map(recordedSitemap.pages.map((page) => [page.slug, page.display_title]));
      drawnSitemap = {
        ...drawnSitemap,
        pages: drawnSitemap.pages.map((page) => ({
          ...page,
          display_title: snapshotTitles.get(page.slug) ?? page.display_title
        }))
      };
    }
    for (const page of drawnSitemap.pages) {
      if (page.record_id !== undefined) excludedRecordIds.add(page.record_id);
      if (URL_SLUG_POOL_KINDS.has(page.page_kind) || page.page_kind === 'service_city') holdSlug(holdKey(page, geo), page.slug);
    }
    if (site.site_type === 'local_qa') {
      for (const page of drawnSitemap.pages) {
        if (page.page_kind === 'question_detail') excludedQaQuestionSlugs.add(page.slug);
        if (page.page_kind === 'topic_cluster' && page.topic_slug !== undefined) excludedQaTopicSlugs.add(page.topic_slug);
        if (page.page_kind === 'geo_cluster' && page.geo_scope !== undefined) excludedQaGeoScopeSlugs.add(slugify(page.geo_scope));
      }
    }

    // Emitted pages: resolution simulates on the in-memory ledger clone.
    let emitted: CycleIdea[] = [];
    let appended: SitemapPage[] = [];
    let decisions: IdeaDecision[] = [];
    let cycleId: string | null = null;
    if (updateMode && simLedger !== null) {
      try {
        const snapshotSlugs = new Set((recordedSitemap?.pages ?? []).map((page) => page.slug));
        let ledgerView: NetworkLedger = simLedger;
        const cycleEntry = openCycleSite(ledgerView, siteId);
        if (cycleEntry !== null) {
          cycleId = cycleEntry.cycle_id;
          decisions = resolveSiteIdeas({
            ledger: ledgerView,
            siteId,
            cycleId: cycleEntry.cycle_id,
            configSiteIds,
            drawnSlugs: new Set(drawnSitemap.pages.map((page) => page.slug)),
            snapshotSlugs,
            collisionTitles,
            collisionSlugs
          });
          ledgerView = applyIdeaDecisions(ledgerView, cycleEntry.cycle_id, siteId, decisions);
          simLedger = ledgerView;
        }
        emitted = emittedIdeas(ledgerView, siteId);
        appended = appendedPages(site, emitted, drawnSitemap.pages, rules);
      } catch (error) {
        const err = error as Error;
        sites[index] = {
          site_id: siteId,
          status: 'failed',
          persona_cell: cell,
          sitemap: drawnSitemap,
          contact_pair: contactPair,
          independent_failures: independentFailures,
          failure: previewFailure(err, 'EMIT_RESOLUTION_FAILED', err.message, true),
          seed,
          geography: geo,
          snapshot
        };
        blocked = true;
        continue;
      }
    }
    // A re-planned site's own appended pages hold their slugs for later
    // sites, never for itself: the exclusion set was copied before this.
    for (const page of appended) {
      holdSlug(page.page_kind, page.slug);
    }

    // Dilutor counts through the same digestMod formula as allocateDilutors;
    // the shortage check mirrors its pool-size guard without drawing URLs.
    const range = config.dilutor_count_range;
    const dilutor_counts: Record<string, number> = {};
    const digestCount = (page: SitemapPage): number =>
      dilutorDigestCount(page.slug, seed, range);
    const drawnCounts = drawnSitemap.pages.map(digestCount);
    // plan D8: a bound proposal records an appended page's fit; its length is
    // the count, and its URLs come from outside the citation pool.
    const recordedSiteFits = recordedFits?.get(siteId);
    const appendedFits = appended.map((_, at) => recordedSiteFits?.get(emitted[at].idea.idea_id)?.length);
    const appendedCounts = appended.map((page, at) => appendedFits[at] ?? digestCount(page));
    drawnSitemap.pages.forEach((page, at) => {
      dilutor_counts[page.slug] = drawnCounts[at];
    });
    appended.forEach((page, at) => {
      dilutor_counts[page.slug] = appendedCounts[at];
    });
    const drawnNeeded = drawnCounts.reduce((sum, count) => sum + count, 0);
    const appendedNeeded = appendedCounts.reduce((sum, count, at) => sum + (appendedFits[at] === undefined ? count : 0), 0);
    const dilutor_shortage = drawnNeeded > citations.length
      ? { needed: drawnNeeded, available: citations.length }
      : appendedNeeded > Math.max(0, citations.length - drawnNeeded)
        ? { needed: drawnNeeded + appendedNeeded, available: citations.length }
        : undefined;

    sites[index] = {
      site_id: siteId,
      status: 'drawn',
      persona_cell: cell,
      business_name: businessName,
      ...(nameReason === undefined ? {} : { name_reason: nameReason }),
      sitemap: drawnSitemap,
      contact_pair: contactPair,
      identity_id: effectiveIdentityId,
      about_title: (keptDoc?.editorial_identity ?? identity)?.about_title,
      record_draws: drawnSitemap.pages
        .filter((page) => page.record_id !== undefined)
        .map((page) => ({ record_id: page.record_id as string, page_kind: page.page_kind, group: page.group ?? '', slug: page.slug })),
      dilutor_counts,
      ...(dilutor_shortage === undefined ? {} : { dilutor_shortage }),
      independent_failures: independentFailures,
      appended,
      idea_decisions: decisions,
      cycle_id: cycleId,
      seed,
      geography: geo,
      snapshot
    };
  }

  return { status: 'certified', missing_inputs, run_failures, sites, update_mode: updateMode };
}
