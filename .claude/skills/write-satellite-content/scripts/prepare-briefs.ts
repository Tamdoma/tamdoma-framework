#!/usr/bin/env bun
// prepare-briefs.ts <network_id>
//
// Content-phase prep for one satellite network. Order: resolve roots, pool
// smell gate, pending-idea resolution (ledger mutations only through
// updateNetworkLedger), per-unit brief writes, cumulative manifest plus
// deterministic batch assignments, then batch-lane create. Empty pending set
// prints NO_UNITS and skips create. Exit 0 on success, 1 on failure.
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as yaml from 'js-yaml';
import Ajv2020 from 'ajv/dist/2020';
import { rootSpecDir } from '../../../hooks/infrastructure/paths';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import type { Sitemap } from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import {
  FACTS_FILENAME,
  loadTopicFacts,
  type TopicFactsPage,
} from '../../arch-discover-providers/scripts/topic-facts';
import { loadPersona } from '../../arch-define-entity/scripts/persona-contract';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';
import { loadDilutors, loadLinkPlan } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import type { FrozenCitation } from '../../arch-plan-satellite-network/scripts/link-allocator';
import { assignRankedWindows, printedRankedWindow, type RankedPageInventory, type RankedWindow } from '../../_shared/libraries/ranked-window';
import {
  networkArtifactRoot,
  networkControlRoot,
  networkLedgerPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { copyReviewRecordPath } from '../../../workspaces/seo/satellite-network/lib/copy-review';
import {
  affectedSites,
  openCycleSite,
  setIdeaOutcome,
  setPlannedSlug,
  type CycleIdea,
  type RejectReason,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  networkPoolPaths,
  siteRegion,
  siteRegionNames,
  slugify,
} from '../../../workspaces/seo/satellite-network/lib/pool-paths';

import {
  isNetworkLedgerSchemaValid,
  readNetworkLedger,
  readSatelliteConfig,
  updateNetworkLedger,
  type NetworkLedger,
  type SatelliteNetworkConfig,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  assertCanonicalPageKind,
  bodyLinks,
  buildSiteProperNounAllowlist,
  loadProvidersDossier,
  normalizeSuppliedFacts,
  pageBodySha256,
  parseMarkdownDocument,
  type DossierGeography,
  type SuppliedFacts,
} from './content-weaver-contract';
import { loadDirection, NO_DIRECTION_KINDS, type DirectionDoc } from './editorial-direction';
import { dilutorChoiceFields, pageBrief, unlandableFactDiagnostics, type BriefFields } from './page-brief';
import { buildUpdateBlock, ideaSlug, isValidChoiceFile } from './update-units';
import {
  requestIdFor,
  unfinishedUnits,
  unitStatus,
} from '../../_shared/scripts/unit-outcomes';
import { main as batchLaneMain } from '../../_shared/scripts/batch-lane';
import { scanPools, formatFailure, isBlockingSmell } from '../../_shared/scripts/pool-smell';
import { readPlanCitations } from '../../_shared/scripts/site-draws';

const UNITS_PER_BATCH = 8;
const PHASE = 'content-writing';
const SKILL = 'write-satellite-batch';
const BLUEPRINT = 'satellite-network-v2';
// Hub kinds list their sitemap children; every other kind carries no children.
const SKILL_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const ajv = new Ajv2020({ allErrors: true, strict: false });
// Compiled lazily: this module sits in network-plan's import graph, and an
// eager compile writes the ignored 'uri' format warning onto every consumer's
// stderr at load time. The first validate call still compiles identically.
let briefValidator: ReturnType<Ajv2020['compile']> | null = null;
const validateBriefSchema = (v: unknown): boolean => {
  briefValidator ??= ajv.compile(
    JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'page-brief.schema.json'), 'utf8')) as object
  );
  return briefValidator(v) as boolean;
};

function halt(code: string, detail: string): never {
  throw new Error('PREP_' + code + ': ' + detail);
}

function atomicWrite(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = file + '.' + process.pid + '.tmp';
  writeFileSync(tmp, content);
  renameSync(tmp, file);
}

// requirements_fingerprint canonical JSON: objects serialize with sorted keys
// (matching unit-outcomes' sortKeys) so field order never changes the hash.
type CanonicalValue = null | boolean | number | string | CanonicalValue[] | { [key: string]: CanonicalValue };

const canonicalJson = (value: unknown): string => {
  const sort = (node: unknown): CanonicalValue => {
    if (Array.isArray(node)) return node.map(sort);
    if (node !== null && typeof node === 'object') {
      return Object.fromEntries(
        Object.entries(node as Record<string, unknown>)
          .filter(([, entry]) => entry !== undefined)
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([key, entry]) => [key, sort(entry)])
      );
    }
    return node as CanonicalValue;
  };
  return JSON.stringify(sort(value)) as string;
};

// The request record under <controlRoot>/content-handoffs binds one prepared
// input set; an unreadable or partial file counts as absent (no resume).
interface ContentRequest {
  request_id: string;
  requirements_fingerprint: string;
}

function readRequest(file: string): ContentRequest | null {
  if (!existsSync(file)) return null;
  try {
    const value = JSON.parse(readFileSync(file, 'utf8')) as Partial<ContentRequest>;
    return typeof value.request_id === 'string' && typeof value.requirements_fingerprint === 'string'
      ? { request_id: value.request_id, requirements_fingerprint: value.requirements_fingerprint }
      : null;
  } catch {
    return null;
  }
}

// ---------- producer shapes, read-only at this boundary ----------

interface LinkPlanPageEntry {
  slug: string;
  page_kind: string;
  client_link?: {
    url: string;
    anchor_type: string;
    anchor_text: string;
    position: 'footer' | 'body';
    body_link_planning?: {
      target_slug: string;
      suggested_anchor: string;
      suggested_anchor_type: string;
      context_hint: string;
    };
  };
}

interface LinkPlanDoc {
  client_url?: string;
  // Recorded by the plan when a rank site names its planned top-N page;
  // absent means no page is planned (QK-O1 closed default). 0.2.0 plans
  // name the same page `rank_topn_slug`.
  planned_topn_slug?: string | null;
  rank_topn_slug?: string;
  pages: LinkPlanPageEntry[];
}

interface DilutorsDoc {
  pages: {
    slug: string;
    dilutors: { url: string; title: string; source?: string; verified_at?: string }[];
  }[];
}

interface EvidenceDoc {
  applied_ideas?: { cycle_id: string; idea_id: string }[];
  generation?: { body_sha256?: string };
}

interface WeaveManifestDoc {
  pages?: { slug: string }[];
}

interface ManifestUnit {
  unit_id: string;
  unit_type: string;
  group: string;
  path: string;
  spec_path: string;
  evidence_path: string;
  status: 'pending';
  review_only?: true;
}

interface SiteInputs {
  sitemap: Sitemap;
  linkPlanBySlug: Map<string, LinkPlanPageEntry>;
  dilutorsBySlug: Map<string, { url: string; title: string }[]>;
  persona: Persona;
  direction: DirectionDoc | undefined;
  geography: DossierGeography | null;
  allowlist: string[];
  suppliedFacts: SuppliedFacts | undefined;
  clientUrl: string;
  clientName: string;
  plannedTopnSlug: string | null;
  citations: FrozenCitation[];
  regions: string[];
  windowsBySlug: Map<string, RankedWindow>;
}

function siteInputs(
  artifactRoot: string,
  siteId: string,
  targetCity: string,
  dossier: ReturnType<typeof loadProvidersDossier>,
  suppliedFacts: SuppliedFacts | undefined,
  config: SatelliteNetworkConfig,
  windowsBySlug: Map<string, RankedWindow>,
  directionOptional: boolean,
  resolve: (absPath: string) => string = (absPath) => absPath
): SiteInputs {
  suppliedFacts = normalizeSuppliedFacts(suppliedFacts);
  const siteRoot = join(artifactRoot, siteId);
  const sitemap: Sitemap = loadSitemap(resolve(join(siteRoot, '03-ia', 'sitemap.json')));
  const linkPlan: LinkPlanDoc = loadLinkPlan(resolve(join(siteRoot, '04-content', 'link-plan.json')));
  const dilutors: DilutorsDoc = loadDilutors(resolve(join(siteRoot, '04-content', 'dilutors.json')));
  const persona = loadPersona(resolve(join(siteRoot, '01-persona', 'persona.json')));
  const directionPath = resolve(join(siteRoot, '04-content', 'editorial-direction.json'));
  // A forecast may run before content-prep writes the direction: the site
  // has nothing finished yet, so its briefs carry no direction block.
  const direction = directionOptional && !existsSync(directionPath) ? undefined : loadDirection(directionPath);
  const geography = dossier.geographies.find((g) => g.target_city === targetCity) ?? null;
  const citationsPath = resolve(join(artifactRoot, '00-network', 'citations.json'));
  const citations = existsSync(citationsPath) ? readPlanCitations(citationsPath) : [];
  const regions = siteRegionNames(config, siteId);
  const allowlist: string[] = buildSiteProperNounAllowlist(dossier.client.name, targetCity, geography, persona, suppliedFacts);
  return {
    sitemap,
    linkPlanBySlug: new Map(linkPlan.pages.map((p) => [p.slug, p])),
    dilutorsBySlug: new Map(
      dilutors.pages.map((p) => [
        p.slug,
        p.dilutors.map((d) => ({ url: d.url, title: d.title })),
      ])
    ),
    persona,
    direction,
    geography,
    allowlist,
    suppliedFacts,
    clientUrl: linkPlan.client_url ?? dossier.client.website,
    clientName: dossier.client.name,
    windowsBySlug,
    plannedTopnSlug: typeof linkPlan.planned_topn_slug === 'string'
      ? linkPlan.planned_topn_slug
      : (typeof linkPlan.rank_topn_slug === 'string' ? linkPlan.rank_topn_slug : null),
    citations,
    regions,
  };
}

function fallbackFields(slug: string, title: string, pageKind: string, subject?: string): BriefFields {
  return { slug, page_kind: pageKind, url_path: '/' + slug, title, ...(subject === undefined ? {} : { subject }) };
}

function sitemapFields(sitemap: Sitemap, slug: string): BriefFields {
  const page = sitemap.pages.find((p) => p.slug === slug);
  if (!page) halt('SITEMAP_PAGE_MISSING', slug);
  return {
    slug,
    page_kind: page.page_kind,
    url_path: page.url_path,
    title: page.display_title,
    ...(page.subject === undefined ? {} : { subject: page.subject }),
  };
}

// A non-affected site's already-written brief fixes its window (D3); the
// new assignment must keep it instead of claiming a fresh opening.
function briefWindow(siteRootAbs: string, slug: string): RankedWindow | null {
  const file = join(siteRootAbs, '04-content', 'briefs', slug + '.json');
  if (!existsSync(file)) return null;
  const window = (JSON.parse(readFileSync(file, 'utf8')) as { ranked_window?: unknown }).ranked_window;
  if (typeof window !== 'object' || window === null) return null;
  const { start, length } = window as { start?: unknown; length?: unknown };
  return typeof start === 'number' && typeof length === 'number' ? { start, length } : null;
}

function writtenWindow(siteRootAbs: string, slug: string, order: string[]): RankedWindow | null {
  const file: string = join(siteRootAbs, '04-content', 'pages', slug + '.md');
  return existsSync(file) ? printedRankedWindow(parseMarkdownDocument(readFileSync(file, 'utf8')).body, order) : null;
}

function unitFor(siteId: string, slug: string, unitType: string, relBase: string, reviewOnly: boolean): ManifestUnit {
  const rel = relBase + '/' + siteId;
  return {
    unit_id: siteId + '/' + slug,
    unit_type: unitType,
    group: siteId,
    path: siteId + '/04-content/pages/' + slug + '.md',
    spec_path: rel + '/04-content/briefs/' + slug + '.json',
    evidence_path: rel + '/04-content/evidence/' + slug + '.json',
    status: 'pending',
    ...(reviewOnly ? { review_only: true as const } : {}),
  };
}

// ---------- update-cycle resolution ----------

interface SiteResolution {
  units: ManifestUnit[];
  briefs: { unit: ManifestUnit; fields: BriefFields; update: Record<string, unknown> }[];
  rejections: { ideaId: string; reason: RejectReason; detail: string }[];
  plannedSlugs: { ideaId: string; slug: string }[];
  choiceDeletes: string[];
  keepSet: Set<string>;
}

// The slugs whose per-slug 04-content files survive prep and that finalize
// admits: the site's current sitemap plus the effective slug of every pending
// new_article idea rejection resolution leaves live. Content for a pending
// idea network-plan has not yet appended to the sitemap stays alive until a
// re-plan settles it.
export function keepSetSlugs(
  sitemapSlugs: ReadonlySet<string>,
  ideas: readonly CycleIdea[],
  rejectedIdeaIds?: ReadonlySet<string>
): Set<string> {
  const keep = new Set(sitemapSlugs);
  for (const entry of ideas) {
    if (entry.idea.kind !== 'new_article') continue;
    if (entry.outcome.status !== 'pending') continue;
    if (rejectedIdeaIds?.has(entry.idea.idea_id)) continue;
    keep.add(ideaSlug(entry));
  }
  return keep;
}

function pageExists(siteRootAbs: string, slug: string): boolean {
  return existsSync(join(siteRootAbs, '04-content', 'pages', slug + '.md'));
}

function pageHash(siteRootAbs: string, slug: string): string {
  return pageBodySha256(join(siteRootAbs, '04-content', 'pages', slug + '.md'));
}

function pageBodyOf(siteRootAbs: string, slug: string): string | null {
  const file = join(siteRootAbs, '04-content', 'pages', slug + '.md');
  return existsSync(file) ? parseMarkdownDocument(readFileSync(file, 'utf8')).body : null;
}

function manifestSlugs(siteRootAbs: string): Set<string> {
  const file = join(siteRootAbs, '04-content', 'weave-manifest.json');
  if (!existsSync(file)) return new Set();
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as WeaveManifestDoc;
  return new Set((manifest.pages ?? []).map((p) => p.slug));
}

function sitemapSlugs(sitemap: Sitemap): Set<string> {
  return new Set(sitemap.pages.map((p) => p.slug));
}

function evidenceFor(siteRootAbs: string, slug: string): EvidenceDoc | null {
  const file = join(siteRootAbs, '04-content', 'evidence', slug + '.json');
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf8')) as EvidenceDoc;
}

function evidencedIds(evidence: EvidenceDoc | null, cycleId: string): Set<string> {
  const out = new Set<string>();
  for (const entry of evidence?.applied_ideas ?? []) {
    if (entry.cycle_id === cycleId) out.add(entry.idea_id);
  }
  return out;
}

function resolveSiteIdeas(
  artifactRoot: string,
  siteId: string,
  networkRel: string,
  sitemap: Sitemap,
  cycleId: string,
  ideas: CycleIdea[],
  withdrawn: ReadonlySet<string>
): SiteResolution {
  const siteRootAbs = join(artifactRoot, siteId);
  const manifest = manifestSlugs(siteRootAbs);
  const sitemapPageSlugs: Set<string> = sitemapSlugs(sitemap);
  const out: SiteResolution = { units: [], briefs: [], rejections: [], plannedSlugs: [], choiceDeletes: [], keepSet: new Set() };

  const pending = ideas.filter((entry) => entry.outcome.status === 'pending');
  const nonRejected = ideas.filter((entry) => entry.outcome.status !== 'rejected');

  // Page ideas grouped by slug; dilutor ideas handled separately.
  const pageIdeas = new Map<string, CycleIdea[]>();
  for (const entry of nonRejected) {
    const idea = entry.idea;
    if (idea.kind === 'dilutor_refresh') continue;
    const slug: string = ideaSlug(entry);
    if (!slug) halt('PREP_SITEMAP_PAGE_MISSING', idea.idea_id);
    pageIdeas.set(slug, [...(pageIdeas.get(slug) ?? []), entry]);
  }

  // Resolve each pending idea before emitting; rejections are recorded, never halting.
  const rejected = new Set<string>();
  for (const entry of pending) {
    const idea = entry.idea;
    if (idea.kind === 'dilutor_refresh') continue;
    const slug: string = ideaSlug(entry);
    if (!slug) halt('PREP_SITEMAP_PAGE_MISSING', idea.idea_id);
    const evidence = evidenceFor(siteRootAbs, slug);
    if (evidencedIds(evidence, cycleId).has(idea.idea_id)) continue;
    if (idea.kind === 'new_article') {
      if (entry.planned_slug === null) {
        if (sitemapPageSlugs.has(slug) || manifest.has(slug) || pageExists(siteRootAbs, slug)) {
          rejected.add(idea.idea_id);
          out.rejections.push({ ideaId: idea.idea_id, reason: 'TITLE_COLLISION', detail: 'slug ' + slug + ' already exists' });
          continue;
        }
        out.plannedSlugs.push({ ideaId: idea.idea_id, slug });
      }
      continue;
    }
    if (!pageExists(siteRootAbs, slug) || !manifest.has(slug)) {
      rejected.add(idea.idea_id);
      out.rejections.push({ ideaId: idea.idea_id, reason: 'SOURCE_MISSING', detail: 'page ' + slug + ' missing or not in weave-manifest' });
      continue;
    }
    if (pageHash(siteRootAbs, slug) !== idea.source_body_sha256) {
      rejected.add(idea.idea_id);
      out.rejections.push({ ideaId: idea.idea_id, reason: 'SOURCE_CHANGED', detail: 'page ' + slug + ' body hash differs from source_body_sha256' });
      continue;
    }
    if (idea.kind === 'internal_link' && !sitemapPageSlugs.has(idea.target_slug)) {
      rejected.add(idea.idea_id);
      out.rejections.push({ ideaId: idea.idea_id, reason: 'SOURCE_MISSING', detail: 'internal_link target ' + idea.target_slug + ' not in sitemap' });
      continue;
    }
  }

  out.keepSet = keepSetSlugs(sitemapPageSlugs, ideas, rejected);

  for (const [slug, entries] of [...pageIdeas.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const live = entries.filter((entry) => !rejected.has(entry.idea.idea_id) && entry.outcome.status !== 'rejected');
    if (live.length === 0) continue;
    // A pending idea whose slug left the keep-set emits nothing this run: a
    // unit written for it would have its brief survive the prune and point a
    // worker at a removed page. The prune then makes it reject SOURCE_MISSING
    // on the next run.
    if (!out.keepSet.has(slug)) continue;
    // The unit carries exactly the pending ideas the worker must apply; ideas
    // already evidenced under this cycle stay out so a resume never re-applies.
    const pendingForSlug = live.filter(
      (entry) => entry.outcome.status === 'pending' && !evidencedIds(evidenceFor(siteRootAbs, slug), cycleId).has(entry.idea.idea_id)
    );
    if (pendingForSlug.length === 0) continue;
    const unitIdeas = pendingForSlug;
    const isNew = pendingForSlug.every((entry) => entry.idea.kind === 'new_article');
    const exists = pageExists(siteRootAbs, slug);
    const currentHash = exists ? pageHash(siteRootAbs, slug) : null;

    const fields = exists
      ? (() => {
          const doc = parseMarkdownDocument(readFileSync(join(siteRootAbs, '04-content', 'pages', slug + '.md'), 'utf8'));
          const fm = doc.frontmatter;
          return {
            slug,
            page_kind: typeof fm.kind === 'string' ? fm.kind : 'article',
            url_path: typeof fm.url_path === 'string' ? fm.url_path : '/' + slug,
            title: typeof fm.title === 'string' ? fm.title : slug,
          };
        })()
      : isNew
        ? fallbackFields(slug, (pendingForSlug[0].idea as { title?: string }).title ?? slug, (pendingForSlug[0].idea as { page_kind?: string }).page_kind ?? 'article', (pendingForSlug[0].idea as { subject?: string }).subject)
        : sitemapFields(sitemap, slug);
    const unit = unitFor(siteId, slug, fields.page_kind, networkRel, exists);
    out.units.push(unit);
    out.briefs.push({
      unit,
      fields,
      update: {
        ...buildUpdateBlock(
          cycleId,
          unitIdeas.map((entry) => ({
            idea: entry.idea,
            outcome: entry.outcome,
            planned_slug: entry.idea.kind === 'new_article' ? ideaSlug(entry) : entry.planned_slug,
          })),
          exists ? currentHash : null
        ),
      },
    });
  }

  // Dilutor ideas: one choice unit each, source pages resolved from current bodies.
  for (const entry of nonRejected) {
    const idea = entry.idea;
    if (idea.kind !== 'dilutor_refresh') continue;
    if (entry.outcome.status !== 'pending') continue;
    if (rejected.has(idea.idea_id)) continue;
    // A candidate-less withdrawn idea emits no unit and no refusal: nothing
    // is left to choose, and the withdrawn drop lane (verify/finalize) owns
    // its resolution.
    if (!idea.candidate_urls.some((url) => !withdrawn.has(url))) continue;
    const choiceRel = siteId + '/04-content/update-choices/' + cycleId + '/' + idea.idea_id + '.json';
    const choiceAbs = join(artifactRoot, choiceRel);
    // null = no stored choice, true = valid (suppress re-emit), false = stale
    // (deleted so a re-emitted unit cannot collide with it).
    const storedChoice = (): boolean | null => {
      if (!existsSync(choiceAbs)) return null;
      const choice = JSON.parse(readFileSync(choiceAbs, 'utf8')) as unknown;
      const valid = isValidChoiceFile(
        choice,
        { cycle_id: cycleId, idea_id: idea.idea_id, candidate_urls: idea.candidate_urls, replace_url: idea.replace_url, slugs: idea.slugs },
        (slug) => out.keepSet.has(slug) ? pageBodyOf(siteRootAbs, slug) : null
      );
      if (!valid) out.choiceDeletes.push(choiceAbs);
      return valid;
    };
    const linksReplaceUrl = (slug: string): boolean =>
      bodyLinks(pageBodyOf(siteRootAbs, slug) ?? '').some((link) => link.target_url === idea.replace_url);
    const memberSlugs = (slugs: string[]): string[] =>
      slugs.filter((slug) => manifest.has(slug) && out.keepSet.has(slug) && pageExists(siteRootAbs, slug)).sort();

    let sources: string[];
    if (idea.slugs !== undefined) {
      // A grouped idea's declared members replace the link scan, and a stored
      // valid choice resolves it even when no member still links replace_url,
      // so the choice check precedes the SOURCE_MISSING probe.
      if (storedChoice() === true) continue;
      const members = memberSlugs(idea.slugs);
      if (members.length !== idea.slugs.length) {
        out.rejections.push({ ideaId: idea.idea_id, reason: 'SOURCE_MISSING', detail: 'group source missing: ' + idea.slugs.filter((slug) => !members.includes(slug)).join(',') });
        continue;
      }
      if (!members.some(linksReplaceUrl)) {
        out.rejections.push({ ideaId: idea.idea_id, reason: 'SOURCE_MISSING', detail: 'no current body links ' + idea.replace_url });
        continue;
      }
      sources = members;
    } else {
      // Legacy ideas keep the original ordering: link-filtered sources first,
      // then the stored-choice check.
      sources = memberSlugs(manifest.size > 0 ? [...manifest] : []).filter(linksReplaceUrl);
      if (sources.length === 0) {
        out.rejections.push({ ideaId: idea.idea_id, reason: 'SOURCE_MISSING', detail: 'no current body links ' + idea.replace_url });
        continue;
      }
      if (storedChoice() === true) continue;
    }
    const slug = 'dilutor-choice-' + slugify(cycleId) + '-' + slugify(idea.idea_id);
    const unit: ManifestUnit = {
      unit_id: siteId + '/' + slug,
      unit_type: 'dilutor_choice',
      group: siteId,
      path: choiceRel,
      spec_path: networkRel + '/' + siteId + '/04-content/briefs/' + slug + '.json',
      evidence_path: networkRel + '/' + siteId + '/04-content/update-choices/' + cycleId + '/' + idea.idea_id + '.json',
      status: 'pending',
    };
    out.units.push(unit);
    out.briefs.push({
      unit,
      fields: dilutorChoiceFields(slug, idea.idea_id),
      update: {
        ...buildUpdateBlock(
          cycleId,
          [{ idea: entry.idea, outcome: entry.outcome, planned_slug: entry.planned_slug }],
          null
        ),
        sources: sources.map((sourceSlug) => ({
          slug: sourceSlug,
          body_sha256: pageHash(siteRootAbs, sourceSlug),
          body: parseMarkdownDocument(readFileSync(join(siteRootAbs, '04-content', 'pages', sourceSlug + '.md'), 'utf8')).body,
        })),
      },
    });
  }
  return out;
}

export function plannedDirectionPages(
  artifactRoot: string,
  siteId: string,
  sitemap: Sitemap,
  cycle: ReturnType<typeof openCycleSite>
): BriefFields[] {
  if (cycle === null) return projectDirectionPages(sitemap, null);
  const pageIdeas: CycleIdea[] = cycle.site.ideas.filter((entry) => entry.idea.kind !== 'dilutor_refresh');
  // Only fields are consumed, so the unit paths do not need a network prefix.
  const resolution: SiteResolution = resolveSiteIdeas(artifactRoot, siteId, '', sitemap, cycle.cycle_id, pageIdeas, new Set());
  return projectDirectionPages(sitemap, resolution);
}

function projectDirectionPages(sitemap: Sitemap, resolution: SiteResolution | null): BriefFields[] {
  // brief-direction-kinds: required-fact landability ignores the kinds whose
  // briefs carry no direction, in the sitemap seed and the resolution loop.
  const pages: Map<string, BriefFields> = new Map(
    sitemap.pages.filter((page) => !NO_DIRECTION_KINDS.has(page.page_kind)).map((page) => [page.slug, sitemapFields(sitemap, page.slug)])
  );
  for (const { fields } of resolution?.briefs ?? []) {
    if (!NO_DIRECTION_KINDS.has(fields.page_kind)) pages.set(fields.slug, fields);
  }
  return [...pages.values()];
}

// Per-slug 04-content files a prune removes for slugs outside the keep-set:
// bodies, pages, evidence, page briefs and repair briefs. dilutor-choice
// briefs are not page briefs — stale-choice handling already deletes them
// when the idea re-emits — and update-choices plus other support data are
// untouched.
export function pruneTargets(siteRootAbs: string, keepSet: ReadonlySet<string>): string[] {
  const contentDir = join(siteRootAbs, '04-content');
  const dirs: { dir: string; suffix: string }[] = [
    { dir: join(contentDir, 'bodies'), suffix: '.body.md' },
    { dir: join(contentDir, 'pages'), suffix: '.md' },
    { dir: join(contentDir, 'evidence'), suffix: '.json' },
    { dir: join(contentDir, 'briefs'), suffix: '.json' },
    { dir: join(contentDir, 'briefs', 'repairs'), suffix: '.json' },
  ];
  const targets: string[] = [];
  for (const { dir, suffix } of dirs) {
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir)) {
      if (!file.endsWith(suffix)) continue;
      const slug = file.slice(0, -suffix.length);
      if (dir.endsWith('briefs') && slug.startsWith('dilutor-choice-')) continue;
      if (!keepSet.has(slug)) targets.push(join(dir, file));
    }
  }
  return targets;
}

function pruneSiteContent(siteRootAbs: string, keepSet: ReadonlySet<string>): void {
  for (const file of pruneTargets(siteRootAbs, keepSet)) rmSync(file, { force: true });
}

// ---------- smell gate ----------

// batch-lane's main writes its own CLI streams; capture both so callers can
// replay stderr/stdout the way the old spawn did (refusal text, passthrough).
function captureStdio(fn: () => number): { code: number; stdout: string; stderr: string } {
  const out: string[] = [];
  const err: string[] = [];
  const origOut = process.stdout.write.bind(process.stdout);
  const origErr = process.stderr.write.bind(process.stderr);
  process.stdout.write = ((chunk: unknown): boolean => { out.push(String(chunk)); return true; }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: unknown): boolean => { err.push(String(chunk)); return true; }) as typeof process.stderr.write;
  try {
    return { code: fn(), stdout: out.join(''), stderr: err.join('') };
  } finally {
    process.stdout.write = origOut;
    process.stderr.write = origErr;
  }
}

// Runs pool-smell's scanPools in-process per unique geography, collecting one
// POOL_SMELL_FAILED line per blocking finding; pattern and repetition evidence
// is filtered out here, and the caller decides whether to print and stop.
function smellFailures(artifactRoot: string, sites: string[], siteGeos: Map<string, { city: string; region: string; country: string }>, providersPath: string): string[] {
  const seen = new Set<string>();
  const failures: string[] = [];
  for (const siteId of sites) {
    const geo = siteGeos.get(siteId);
    if (!geo) continue;
    const key = geo.city + '|' + geo.region + '|' + geo.country;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const failure of scanPools(networkPoolPaths(artifactRoot, geo), providersPath).filter((f) => isBlockingSmell(f.reason))) {
      failures.push(formatFailure(failure));
    }
  }
  return failures;
}

// Runs batch-lane fit on the staged candidate assignments the same way
// create runs below. A context-over-limit refusal names the batch to
// split: units in one batch share a group, so bisecting it keeps that
// invariant; rewrite the candidate file with renumbered ids and re-check.
// unit-over-limit, handoff-over-limit, line-over-page and every other failure
// remove the candidate, print stderr verbatim and return null like a create
// refusal; 32 refusals without a clean fit is the hard cap.
const FIT_REGROUP_CAP = 32;

function fitRegroup(opts: {
  fitArgs: string[];
  batches: { batch_id: number; unit_ids: string[] }[];
  assignmentsPath: string;
}): { batch_id: number; unit_ids: string[] }[] | null {
  let batches = opts.batches;
  for (let refusal = 1; ; refusal++) {
    const res = captureStdio(() => batchLaneMain(opts.fitArgs));
    if (res.code === 0) return batches;
    const err = res.stderr;
    const m = /reason=context-over-limit\s.*batch=(\S+)/.exec(err);
    const batch = m === null ? undefined : batches.find((b) => String(b.batch_id) === m[1]);
    if (m !== null && batch !== undefined && batch.unit_ids.length > 1 && refusal <= FIT_REGROUP_CAP) {
      const mid = Math.ceil(batch.unit_ids.length / 2);
      batches = batches.flatMap((b) =>
        b === batch
          ? [
              { batch_id: b.batch_id, unit_ids: b.unit_ids.slice(0, mid) },
              { batch_id: b.batch_id, unit_ids: b.unit_ids.slice(mid) },
            ]
          : [b]
      );
      batches.forEach((b, i) => {
        b.batch_id = i + 1;
      });
      atomicWrite(opts.assignmentsPath, yaml.dump({ batches }));
      continue;
    }
    rmSync(opts.assignmentsPath, { force: true });
    process.stderr.write(err);
    if (m !== null && refusal > FIT_REGROUP_CAP) {
      process.stderr.write('batch-size-fit: fit still refuses after ' + String(FIT_REGROUP_CAP) + ' regroups\n');
    } else if (m !== null) {
      const why = batch === undefined
        ? 'context-over-limit names unknown batch ' + m[1]
        : 'batch ' + m[1] + ' cannot be split smaller';
      process.stderr.write('batch-size-fit: ' + why + '\n');
    }
    return null;
  }
}

// ---------- plan ----------

// A staged plan file overrides its artifact-tree counterpart for the inputs a
// re-plan produces (sitemap, link-plan, dilutors, persona, editorial
// direction, citations, topic facts); recorded outcomes, bodies and page
// evidence always come from the real tree.
export function planFile(planRoot: string | undefined, artifactRoot: string, absPath: string): string {
  if (planRoot === undefined) return absPath;
  const override = join(planRoot, relative(artifactRoot, absPath));
  return existsSync(override) ? override : absPath;
}

export interface PlannedBriefWrite { specPath: string; absPath: string; content: string }

export interface PlannedRun {
  networkId: string;
  artifactRoot: string;
  controlRoot: string;
  relBase: string;
  affected: string[];
  covered: Map<string, boolean>;
  units: ManifestUnit[];
  briefWrites: PlannedBriefWrite[];
  keepSets: Map<string, ReadonlySet<string>>;
  choiceDeletes: string[];
  ledgerOps: { siteId: string; rejections: { ideaId: string; reason: RejectReason; detail: string }[]; plannedSlugs: { ideaId: string; slug: string }[] }[];
  requestUnits: ManifestUnit[];
  requestId: string;
  fingerprint: string;
  smellFailures: string[];
  factDiagnostics: string[];
  windowsDoc: Record<string, unknown>;
  ledger: NetworkLedger;
  siteGeos: Map<string, { city: string; region: string; country: string; suppliedFacts: SuppliedFacts | undefined }>;
}

// Compute half of the run: every read main performs plus the request
// identity, staged as data. A plan performs no filesystem write, no ledger
// mutation and no output; apply reproduces today's order byte for byte.
export async function planRun(networkId: string, opts?: { planRoot?: string; ledger?: NetworkLedger; directionOptional?: boolean }): Promise<PlannedRun> {
  const artifactRoot = networkArtifactRoot(networkId);
  const controlRoot = networkControlRoot(networkId);
  const relBase = 'seo/satellite-network/' + networkId;
  const resolve = (absPath: string): string => planFile(opts?.planRoot, artifactRoot, absPath);

  const config: SatelliteNetworkConfig = await readSatelliteConfig(networkId);
  // predeploy-replan-route: a caller may supply the staged ledger (early
  // records already dropped); the schema check below still binds it.
  const ledger = opts?.ledger ?? await readNetworkLedger(networkId);
  // readNetworkLedger only JSON-parses; the update-cycle state feeds every
  // keep-set, so a schema-invalid ledger halts before anything is removed.
  if (!isNetworkLedgerSchemaValid(ledger)) {
    halt('LEDGER_SCHEMA_INVALID', networkLedgerPath(networkId));
  }
  const affected = affectedSites(ledger, config);

  const siteGeos = new Map<string, { city: string; region: string; country: string; suppliedFacts: SuppliedFacts | undefined }>();
  for (const cfgSite of config.sites) {
    const override = config.per_site_overrides.find((o) => o.site_id === cfgSite.site_id)?.overrides;
    siteGeos.set(cfgSite.site_id, {
      city: (override?.target_city as string | undefined) ?? cfgSite.target_city,
      region: siteRegion(cfgSite, config.geography.region),
      country: config.geography.country,
      suppliedFacts: (cfgSite as { supplied_facts?: SuppliedFacts }).supplied_facts,
    });
  }

  // Smell failures collect, never print, and still stop the plan before the
  // remaining inputs read.
  const providersPath = join(artifactRoot, '00-network', 'providers.json');
  const failures = smellFailures(artifactRoot, affected, siteGeos, providersPath);
  if (failures.length > 0) {
    return {
      networkId, artifactRoot, controlRoot, relBase, affected, covered: new Map(),
      units: [], briefWrites: [], keepSets: new Map(), choiceDeletes: [], ledgerOps: [],
      requestUnits: [], requestId: '', fingerprint: '', smellFailures: failures, factDiagnostics: [],
      windowsDoc: {}, ledger, siteGeos,
    };
  }

  const dossier = loadProvidersDossier(providersPath);

  // Ranked windows cover the whole network: every topn_list page across all
  // sites feeds the deterministic assignment in canonical site/page order,
  // affected or not, so a peer's printed window is reserved before the
  // affected sites claim openings.
  const orderByCity = new Map(dossier.geographies.map((geo) => [geo.target_city, geo.ranking.order]));
  const affectedSet = new Set(affected);
  const inventory: RankedPageInventory[] = [];
  for (const cfgSite of config.sites) {
    const geo = siteGeos.get(cfgSite.site_id);
    const siteRootAbs = join(artifactRoot, cfgSite.site_id);
    const sitemapPath = resolve(join(siteRootAbs, '03-ia', 'sitemap.json'));
    if (geo === undefined || !existsSync(sitemapPath)) continue;
    const sitemap = loadSitemap(sitemapPath);
    const planPath = resolve(join(siteRootAbs, '04-content', 'link-plan.json'));
    const plan = existsSync(planPath) ? loadLinkPlan(planPath) : null;
    for (const page of sitemap.pages) {
      if (page.page_kind !== 'topn_list') continue;
      inventory.push({
        site_id: cfgSite.site_id,
        slug: page.slug,
        orderKey: geo.city,
        order: orderByCity.get(geo.city) ?? [],
        planned: plan !== null && plan.site_placement === 'rank' && plan.rank_topn_slug === page.slug,
        fixedWindow: affectedSet.has(cfgSite.site_id)
          ? null
          : briefWindow(siteRootAbs, page.slug) ?? writtenWindow(siteRootAbs, page.slug, orderByCity.get(geo.city) ?? []),
        clientName: dossier.client.name,
      });
    }
  }
  const windowAssignments = assignRankedWindows(inventory);
  const windowsBySite = new Map<string, Map<string, RankedWindow>>();
  for (const row of inventory) {
    const rankedWindow = windowAssignments.get(row.site_id + '/' + row.slug);
    if (rankedWindow === undefined) continue;
    const map = windowsBySite.get(row.site_id) ?? new Map<string, RankedWindow>();
    map.set(row.slug, rankedWindow);
    windowsBySite.set(row.site_id, map);
  }
  // The audit subroutine's inspection file records every inventory row;
  // an absent ranking leaves window null. Apply stamps generated_at at write
  // time so a plan never fixes the audit clock.
  const windowsDoc = {
    _schema_version: '0.1.0',
    network_id: networkId,
    windows: inventory.map((row) => ({
      site_id: row.site_id,
      slug: row.slug,
      window: windowAssignments.get(row.site_id + '/' + row.slug) ?? null,
      planned: row.planned,
      fixed: row.fixedWindow !== null,
    })),
  };

  // An absent facts file means the research phase supplied none; a present
  // but invalid one stops the run like every other artifact read.
  const factsPath = resolve(join(artifactRoot, '00-network', FACTS_FILENAME));
  const topicFacts: Map<string, TopicFactsPage> = existsSync(factsPath)
    ? new Map(loadTopicFacts(factsPath).pages.map((page) => [page.site_id + '/' + page.slug, page]))
    : new Map();

  const withdrawn = new Set((ledger.withdrawn_dilutors ?? []).map((entry) => entry.url));

  const units: ManifestUnit[] = [];
  const briefWrites: PlannedBriefWrite[] = [];
  const ledgerOps: { siteId: string; rejections: { ideaId: string; reason: RejectReason; detail: string }[]; plannedSlugs: { ideaId: string; slug: string }[] }[] = [];
  const choiceDeletes: string[] = [];
  const keepSets = new Map<string, ReadonlySet<string>>();
  const factDiagnostics: string[] = [];
  // cycle === null || firstBuild: the site's units are sitemap-driven, so a
  // forecast can answer its emit/delete sets without an open cycle.
  const covered = new Map<string, boolean>();

  for (const siteId of affected) {
    const geo = siteGeos.get(siteId);
    if (!geo) continue;
    const siteRootAbs = join(artifactRoot, siteId);
    const inputs = siteInputs(artifactRoot, siteId, geo.city, dossier, geo.suppliedFacts, config, windowsBySite.get(siteId) ?? new Map(), opts?.directionOptional === true, resolve);
    const cycle = openCycleSite(ledger, siteId);

    // An open site the last cycle left with no ideas and no build output
    // has never been woven: its units are the whole sitemap, like a site
    // outside any cycle. An open site with ideas stays idea-driven.
    const firstBuild = cycle !== null
      && cycle.site.ideas.length === 0
      && !existsSync(join(siteRootAbs, '04-content', 'weave-manifest.json'));
    const resolution: SiteResolution | null = cycle === null || firstBuild
      ? null
      : resolveSiteIdeas(artifactRoot, siteId, relBase, inputs.sitemap, cycle.cycle_id, cycle.site.ideas, withdrawn);
    if (inputs.direction !== undefined && inputs.direction.required_facts.length > 0) {
      const pages: BriefFields[] = projectDirectionPages(inputs.sitemap, resolution);
      factDiagnostics.push(...unlandableFactDiagnostics(siteId, inputs.direction.required_facts, inputs, pages, topicFacts));
    }

    covered.set(siteId, resolution === null);
    if (resolution === null) {
      keepSets.set(siteId, sitemapSlugs(inputs.sitemap));
      for (const page of inputs.sitemap.pages) {
        assertCanonicalPageKind(page.page_kind);
        const unit = unitFor(siteId, page.slug, page.page_kind, relBase, false);
        units.push(unit);
        briefWrites.push({
          specPath: unit.spec_path,
          absPath: join(siteRootAbs, '04-content', 'briefs', page.slug + '.json'),
          content: briefJson(siteId, inputs, sitemapFields(inputs.sitemap, page.slug), null, topicFacts),
        });
      }
      continue;
    }

    keepSets.set(siteId, resolution.keepSet);
    units.push(...resolution.units);
    for (const brief of resolution.briefs) {
      const slugPart = brief.unit.spec_path.split('/').pop() as string;
      briefWrites.push({
        specPath: brief.unit.spec_path,
        absPath: join(siteRootAbs, '04-content', 'briefs', slugPart),
        content: briefJson(siteId, inputs, brief.fields, brief.update, topicFacts),
      });
    }
    choiceDeletes.push(...resolution.choiceDeletes);
    if (resolution.rejections.length > 0 || resolution.plannedSlugs.length > 0) {
      ledgerOps.push({ siteId, rejections: resolution.rejections, plannedSlugs: resolution.plannedSlugs });
    }
  }

  // request_id comes from the request manifest bytes: the same units with
  // status fixed to 'pending' (see the render below). requirements drift is
  // covered by the fingerprint over the computed inputs, so a rerun with a
  // matching file skips the brief/choice writes instead of recapturing.
  const requestUnits: ManifestUnit[] = units.map((unit) => ({ ...unit, status: 'pending' }));
  const requestId = requestIdFor({ blueprint: BLUEPRINT, output_dir: '/' + relBase, units: requestUnits });
  const fingerprint = 'sha256:' + createHash('sha256')
    .update(canonicalJson({
      networkId,
      phase: PHASE,
      units,
      briefWrites: briefWrites.map((write) => ({ absPath: write.absPath, brief: JSON.parse(write.content) as CanonicalValue })),
    }))
    .digest('hex');
  return {
    networkId, artifactRoot, controlRoot, relBase, affected, covered,
    units, briefWrites, keepSets, choiceDeletes, ledgerOps,
    requestUnits, requestId, fingerprint, smellFailures: failures, factDiagnostics,
    windowsDoc, ledger, siteGeos,
  };
}

// ---------- main ----------

export async function main(args: string[]): Promise<number> {
  const networkId = args[0];
  if (!networkId || args.length !== 1) {
    process.stderr.write('usage: prepare-briefs.ts <network_id>\n');
    return 2;
  }
  const plan = await planRun(networkId);
  const { artifactRoot, controlRoot, relBase, affected, units, briefWrites, keepSets, choiceDeletes, ledgerOps, requestUnits, requestId, fingerprint, ledger } = plan;
  if (plan.smellFailures.length > 0) {
    process.stderr.write(plan.smellFailures.join('\n') + '\n');
    return 1;
  }
  if (plan.factDiagnostics.length > 0) {
    process.stderr.write(plan.factDiagnostics.join('\n') + '\n');
    return 1;
  }
  atomicWrite(join(artifactRoot, 'link-rank-windows.json'), JSON.stringify({
    _schema_version: plan.windowsDoc._schema_version,
    generated_at: new Date().toISOString(),
    network_id: plan.windowsDoc.network_id,
    windows: plan.windowsDoc.windows,
  }, null, 2) + '\n');

  // The copy-review record's only creator (verify-reviews-repairs D8): every
  // prep run leaves the canonical empty record in 00-network when none exists,
  // and an existing file is never touched — the seal is the record's writer
  // from there on.
  if (!existsSync(copyReviewRecordPath(networkId))) {
    atomicWrite(copyReviewRecordPath(networkId), JSON.stringify({
      _schema_version: '1.0.0',
      entries: {},
    }, null, 2) + '\n');
  }

  const handoffsRoot = join(controlRoot, 'content-handoffs');
  const requestFile = join(handoffsRoot, 'request.json');
  const prior = readRequest(requestFile);
  const resume = prior !== null
    && prior.request_id === requestId
    && prior.requirements_fingerprint === fingerprint;

  // Ledger mutations through the single primitive, one locked update per site.
  // They run on resume too: setIdeaOutcome/setPlannedSlug are idempotent over
  // equal input, so a resumed run writes the same outcomes it recorded before.
  for (const op of ledgerOps) {
    const cycle = openCycleSite(ledger, op.siteId);
    if (!cycle) continue;
    await updateNetworkLedger(networkLedgerPath(networkId), (current) => {
      let next = current;
      for (const rejection of op.rejections) {
        next = setIdeaOutcome(next, cycle.cycle_id, op.siteId, rejection.ideaId, {
          status: 'rejected',
          reason: rejection.reason,
          detail: rejection.detail,
        });
      }
      for (const planned of op.plannedSlugs) {
        next = setPlannedSlug(next, cycle.cycle_id, op.siteId, planned.ideaId, planned.slug);
      }
      return next;
    });
  }

  // A re-plan's dropped slugs leave stale per-slug files behind; remove them
  // now that every site's inputs resolved and the rejections for this run are
  // computed. Runs on resume too: the keep-set comes from the sitemap and the
  // pending non-rejected new_article ideas, never from emitted units. Choice
  // files and non-per-slug support data keep their existing handling.
  for (const siteId of affected) {
    const keepSet = keepSets.get(siteId);
    if (keepSet !== undefined) pruneSiteContent(join(artifactRoot, siteId), keepSet);
  }

  // Prepared inputs (briefs, stale choices) survive a resume; the request
  // record is written only after them so a matching file always implies the
  // briefs on disk are the fingerprinted ones.
  if (!resume) {
    for (const file of choiceDeletes) rmSync(file, { force: true });
    for (const write of briefWrites) atomicWrite(write.absPath, write.content);
    atomicWrite(requestFile, JSON.stringify({ request_id: requestId, requirements_fingerprint: fingerprint }, null, 2) + '\n');
  }

  const manifestPath = join(artifactRoot, '_content-manifest.yaml');
  const assignmentsPath = join(artifactRoot, '_batch-assignments.yaml');
  // The prior updated: stamp survives a rerun so unchanged input stays
  // byte-identical; batch-lane sync owns refreshing it.
  const priorUpdated = existsSync(manifestPath)
    ? /^updated:.*$/m.exec(readFileSync(manifestPath, 'utf8'))?.[0]
    : undefined;
  const updatedLine = priorUpdated
    ?? "updated: '" + new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') + "'";
  atomicWrite(manifestPath, renderManifest(units, updatedLine, relBase, (unit) => unitStatus(artifactRoot, unit)));
  let batches = chunkBatches(units);
  // The canonical assignments publish only once: candidates stage at the
  // sibling path, fit/regroup rewrites the candidate, and the file that passed
  // fit is renamed over the canonical path. A refusal removes the candidate and
  // leaves any previously published assignments untouched.
  const candidatePath = assignmentsPath.replace(/\.yaml$/, '.candidate.yaml');
  atomicWrite(candidatePath, yaml.dump({ batches }));

  const unfinished = unfinishedUnits(artifactRoot, {
    blueprint: BLUEPRINT,
    output_dir: '/' + relBase,
    units: requestUnits,
  });
  if (unfinished.size === 0) {
    renameSync(candidatePath, assignmentsPath);
    process.stdout.write('NO_UNITS\n');
    return 0;
  }

  const round = nextRound(handoffsRoot);
  const roundDir = join(handoffsRoot, 'round-' + round);
  mkdirSync(roundDir, { recursive: true });
  const parentPath = roundDir + '-parent.json';
  try {
    writeFileSync(parentPath, JSON.stringify({
      '$schema': 'handoff-v1', id: 'parent-blueprint-' + networkId, mode: 'blueprint', skill: 'write-satellite-content',
      blueprint: BLUEPRINT, phase: PHASE,
      inputs: {}, outputs: { log_path: '/parent.md' },
    }, null, 2) + '\n');
    const objectivePath = join(roundDir, 'objective.md');
    writeFileSync(objectivePath, 'Write each unit body and evidence draft per its spec_path brief, then run assemble-page.ts for page units.\n');
    const logDir = join(rootSpecDir(), 'writing', 'logs', SKILL);

    const regrouped = fitRegroup({
      fitArgs: [
        'fit',
        manifestPath,
        candidatePath,
        SKILL,
        '--objective', objectivePath,
        '--log-dir', logDir,
        '--parent', parentPath,
        '--id-prefix', 'content-' + networkId,
        '--round', String(round),
      ],
      batches,
      assignmentsPath: candidatePath,
    });
    if (regrouped === null) return 1;
    batches = regrouped;
    renameSync(candidatePath, assignmentsPath);

    const res = captureStdio(() => batchLaneMain([
      'create',
      manifestPath,
      assignmentsPath,
      roundDir,
      'content-' + networkId,
      String(round),
      objectivePath,
      logDir,
      parentPath,
      SKILL,
    ]));
    if (res.code !== 0) {
      process.stderr.write(res.stderr);
      return 1;
    }
    process.stdout.write(res.stdout);
    return 0;
  } finally {
    rmSync(parentPath, { force: true });
  }
}

function briefJson(
  siteId: string,
  inputs: SiteInputs,
  fields: BriefFields,
  update: Record<string, unknown> | null,
  topicFacts: Map<string, TopicFactsPage>
): string {
  // The one construction lives in page-brief.ts; prep's own contribution is
  // resolving the run's assigned ranked window (verify resolves its own).
  const rankedWindow = fields.page_kind === 'topn_list' ? inputs.windowsBySlug.get(fields.slug) : undefined;
  const brief: Record<string, unknown> = pageBrief(
    siteId,
    inputs,
    fields,
    update,
    topicFacts,
    rankedWindow
  );
  if (!validateBriefSchema(brief)) {
    const err = briefValidator?.errors?.[0];
    halt(
      'BRIEF_SCHEMA_INVALID',
      siteId + '/' + fields.slug + ': ' + (err?.instancePath ?? '') + ' ' + (err?.message ?? '') +
        ' (schema: ' + (err?.schemaPath ?? '') + ')'
    );
  }
  return JSON.stringify(brief, null, 2) + '\n';
}

// batch-lane sync binds  path:/status: to the enclosing column-0 '- unit_id:'
// item and string-matches the unquoted path value, so the manifest needs the
// canonical fixture style: column-0 items, two-space keys, plain scalars.
// Non-plain scalars fall back to JSON.stringify, which is valid YAML; path is
// halted rather than quoted because a quoted value would never resolve.
const PLAIN_SCALAR = /^[A-Za-z0-9_/.:@-]+$/;

function yamlScalar(value: string): string {
  return PLAIN_SCALAR.test(value) ? value : JSON.stringify(value);
}

function renderManifest(units: ManifestUnit[], updatedLine: string, relBase: string, statusFor: (unit: ManifestUnit) => 'complete' | 'pending'): string {
  const lines = [
    'blueprint: ' + yamlScalar(BLUEPRINT),
    'output_dir: ' + yamlScalar('/' + relBase),
    'units_per_batch: ' + String(UNITS_PER_BATCH),
    updatedLine,
    units.length === 0 ? 'units: []' : 'units:',
  ];
  for (const unit of units) {
    if (!PLAIN_SCALAR.test(unit.path)) {
      halt('MANIFEST_PATH_UNSAFE', unit.unit_id + ' path ' + unit.path);
    }
    const status = statusFor(unit);
    lines.push('- unit_id: ' + yamlScalar(unit.unit_id));
    lines.push('  unit_type: ' + yamlScalar(unit.unit_type));
    lines.push('  group: ' + yamlScalar(unit.group));
    lines.push('  path: ' + unit.path);
    lines.push('  spec_path: ' + yamlScalar(unit.spec_path));
    lines.push('  evidence_path: ' + yamlScalar(unit.evidence_path));
    if (unit.review_only === true) lines.push('  review_only: true');
    lines.push('  status: ' + status);
  }
  return lines.join('\n') + '\n';
}

function chunkBatches(units: ManifestUnit[]): { batch_id: number; unit_ids: string[] }[] {
  const batches: { batch_id: number; unit_ids: string[] }[] = [];
  let current: string[] = [];
  let currentGroup: string | null = null;
  for (const unit of units) {
    if (current.length > 0 && (unit.group !== currentGroup || current.length >= UNITS_PER_BATCH)) {
      batches.push({ batch_id: batches.length + 1, unit_ids: current });
      current = [];
    }
    current.push(unit.unit_id);
    currentGroup = unit.group;
  }
  if (current.length > 0) batches.push({ batch_id: batches.length + 1, unit_ids: current });
  return batches;
}

function nextRound(handoffsRoot: string): number {
  if (!existsSync(handoffsRoot)) return 1;
  const rounds = readdirSync(handoffsRoot)
    .map((name) => /^round-(\d+)$/.exec(name))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => Number(m[1]));
  return rounds.length === 0 ? 1 : Math.max(...rounds) + 1;
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
      process.exitCode = 1;
    });
}
