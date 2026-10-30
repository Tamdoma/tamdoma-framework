#!/usr/bin/env bun
// verify-network.ts <network_id> <gate_handoff_path>
//
// Content-verify gate for one satellite network: reruns the assembly check
// set over every finalized page (weave-manifest slugs of each affected site)
// plus update-cycle findings, writes one repair brief per repair unit under
// <site>/04-content/briefs/repairs/, then hands the findings doc to
// gate-repairs.ts emit, which owns all envelope writes.
//
// Findings doc: route content-verify, verdict pass|fail|halt, blueprint
// satellite-network-v2, output_dir /seo/satellite-network/<network_id>,
// units_per_batch 8, gate_handoff_id from the gate handoff. One entry per
// unit: unit_id, kind (first present of paragraphs, review, links; a finding
// with no mapped kind keeps its code and emit blocks on it), path, items,
// group (site id), spec_path (the repair brief).
//
// Exit 0 when emit succeeds (repairs: [] on pass, repair entries on fail);
// exit 1 on halt (no file written), on an unmappable finding, or on an emit
// error; exit 2 is usage.
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import MarkdownIt, { type Token } from 'markdown-it';
import { SentenceSplitterSyntax, split } from 'sentence-splitter';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { gateRunDir, main as gateRepairsMain } from '../../_shared/scripts/gate-repairs';
import {
  ChromeCopyHalt,
  MAX_LABEL_LENGTH,
  chromeStrings,
  parseChromeJson,
  sectionRoots,
  type ChromeJson,
} from '../../_shared/libraries/chrome-copy';
import { loadSitemap, sitemapChildren } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import type { Sitemap } from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import {
  FACTS_FILENAME,
  loadTopicFacts,
  type TopicFactsPage,
} from '../../arch-discover-providers/scripts/topic-facts';
import { loadPersona } from '../../arch-define-entity/scripts/persona-contract';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';
import { loadDilutors, loadLinkPlan, parseDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import { applyDilutorSwaps } from '../../arch-plan-satellite-network/scripts/link-allocator';
import {
  DILUTOR_MAX_SITES_PER_URL,
  dilutorKeepers,
  dilutorsUrlSet,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { deployedSiteIds } from '../../../workspaces/seo/satellite-network/lib/deployed-set';
import type { UpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { findChromeCollisions } from './dedupe-chrome';
import { resolveRendererVersion, siteUsesNavRoutes } from '../../dev-render-satellite/scripts/render-sites';
import type { SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { networkArtifactRoot, networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  affectedSites,
  effectiveIdeas,
  openCycleSite,
  setIdeaOutcome,
  type CycleIdea,
  type IdeaOutcome,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  readNetworkLedger,
  readSatelliteConfig,
  updateNetworkLedger,
  type NetworkLedger,
  type SatelliteNetworkConfig,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  assertClaimBindings,
  assertTopicBindings,
  bodyLinks,
  buildPageProperNounAllowlist,
  buildReviewProperNounAllowlist,
  isReviewPageKind,
  loadProvidersDossier,
  parseMarkdownDocument,
  runReviewPageChecks,
  sha256,
  validateAnchorJudgments,
  type AnchorJudgment,
  type ClaimBinding,
  type DossierGeography,
  type EditorialIdentity,
  type Refusal,
  type LinkPlanPage,
  type MarkdownDocument,
  normalizeSuppliedFacts,
  type SuppliedFacts,
  type TopicBinding,
} from './content-weaver-contract';
import { ideaSlug, resolveDilutorEntry, slugify } from './update-units';
import { requireIntentsFor, loadDirection, type DirectionDoc } from './editorial-direction';
import { EMPTY_GEOGRAPHY, paragraphs, unknownProperNoun } from './assemble-page';
import {
  HomeDisplayHalt,
  homeDisplayFieldErrors,
  loadDisplayCheckCtx,
  parseHomeDisplay,
  type HomeDisplay,
  type HomeDisplayField,
} from './home-display';
import { findBodyH1s } from '../../../shared/satellite-markdown/body-h1';

const ROUTE = 'content-verify';
const SKILL_NAME = 'write-satellite-content';
const BLUEPRINT = 'satellite-network-v2';
const UNITS_PER_BATCH = 8;
const KIND_ORDER = ['paragraphs', 'review', 'links', 'chrome'] as const;
const SKILL_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateManifest = ajv.compile(
  JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'weave-manifest.schema.json'), 'utf8')) as object
);

// Every produced item code maps to a repair kind; anything else on a unit is
// emitted verbatim and emit's fail-closed rule blocks it (AC7.2).
const ITEM_KIND: Record<string, string> = {
  unknown_proper_noun: 'paragraphs',
  unsourced_number: 'paragraphs',
  update_idea_pending: 'paragraphs',
  body_h1: 'paragraphs',
  part_label_heading: 'paragraphs',
  methodology_note_missing: 'review',
  meta_description_missing_or_invalid: 'review',
  provider_context_missing: 'review',
  evidence_missing: 'links',
  evidence_slug_mismatch: 'links',
  body_hash_mismatch: 'links',
  anchor_judgment_body_mismatch: 'links',
  anchor_judgments_missing: 'links',
  anchor_judgment_missing: 'links',
  anchor_judgment_unmatched: 'links',
  anchor_text_mismatch: 'links',
  link_target_missing: 'links',
  hub_child_link_missing: 'links',
  client_link_missing: 'links',
  client_link_extra: 'links',
  dilutor_choice_stale: 'links',
  dilutor_swap_pending: 'links',
  claim_bindings_missing: 'links',
  generation_missing: 'links',
  raw_url_in_text: 'paragraphs',
  claim_binding_missing: 'paragraphs',
  claim_binding_wrong_provider: 'paragraphs',
  claim_binding_unknown_fact: 'links',
  topic_binding_unknown_fact: 'links',
  topic_binding_passage_absent: 'links',
  topic_bindings_missing: 'links',
  provider_link_wrong_target: 'links',
  provider_website_linked: 'links',
  rank_item_link_forbidden: 'links',
  client_link_misplaced: 'links',
  dilutor_link_missing: 'links',
  dilutor_link_duplicate: 'links',
  dilutor_anchor_empty: 'links',
  dilutor_anchor_is_url: 'links',
  outbound_link_unplanned: 'links',
  cross_site_heading_repeat: 'paragraphs',
  cross_site_sentence_repeat: 'paragraphs',
  cross_site_copy_review: 'paragraphs',
  chrome_copy_invalid: 'chrome',
  chrome_copy_repeat: 'chrome',
  home_display_invalid: 'display',
  display_link_forbidden: 'display',
};

type JsonRecord = Record<string, unknown>;
type Item = { code: string; detail: string };

interface Bucket {
  unit_id: string;
  path: string;
  site_id: string;
  slug: string;
  unit_type: string;
  page_unit: boolean;
  cycle_id: string | null;
  items: Item[];
}

interface ManifestLink {
  kind: 'client' | 'dilutor';
  anchor_text: string;
  anchor_type: string;
  target_url: string;
  position: string;
}

// Read side of the 0.2.0 link plan: the site-level placement decides which
// page (if any) must carry the one authored client-domain link.
interface LinkPlanDoc {
  site_placement?: string;
  rank_topn_slug?: string;
  pages: {
    slug: string;
    page_kind: string;
    client_link?: { url: string; anchor_type: string; anchor_text: string; position: 'footer' | 'body' };
  }[];
}

interface ManifestPage {
  slug: string;
  kind: string;
  generation: { body_sha256: string };
  links: ManifestLink[];
  anchor_judgments_body_sha256: string;
  anchor_judgments: AnchorJudgment[];
}

interface WeaveManifest {
  _schema_version: string;
  site_id: string;
  placed_dilutor_urls: { site_id: string; page_slug: string; url: string; iso_timestamp: string }[];
  pages: ManifestPage[];
}

interface EvidenceDoc {
  slug?: string;
  meta_description?: unknown;
  generation?: { body_sha256?: string };
  anchor_judgments_body_sha256?: string;
  anchor_judgments?: AnchorJudgment[];
  claim_bindings?: ClaimBinding[];
  topic_bindings?: unknown;
  refusals?: Refusal[];
  disclaimer_sentences?: string[];
  quotations?: string[];
}

interface SiteCtx {
  siteId: string;
  contentDir: string;
  city: string;
  allowlist: string[];
  geography: DossierGeography | null;
  editorialIdentity: EditorialIdentity | undefined;
  persona: Persona;
  direction: DirectionDoc | undefined;
  suppliedFacts: SuppliedFacts | undefined;
  manifest: WeaveManifest;
  linkPlan: LinkPlanDoc;
  sitemap: Sitemap;
  bodies: Map<string, MarkdownDocument | null>;
  briefsBySlug: Map<string, JsonRecord> | null;
  chromeRoots: { route: string; kind: string; display_title: string }[];
  pagesBySlug: Map<string, { city?: string; geo_scope?: string }>;
  topicFacts: Map<string, TopicFactsPage>;
  usesNavRoutes: boolean;
}

function haltErr(detail: string): Error {
  return new Error('VERIFY_' + detail);
}

function atomicWrite(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = file + '.' + process.pid + '.tmp';
  writeFileSync(tmp, content);
  renameSync(tmp, file);
}

function atomicWriteIfChanged(file: string, content: string): void {
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return;
  atomicWrite(file, content);
}

// ---------- inputs ----------

interface Handoff {
  id: string;
  phase?: string;
  outputs: { report_dir?: string; run_dir?: string; log_path?: string };
}

function readHandoff(file: string): Handoff {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw haltErr('GATE_HANDOFF: ' + file + ': ' + (error instanceof Error ? error.message : String(error)));
  }
  const doc = parsed as { id?: unknown; phase?: unknown; outputs?: unknown };
  if (typeof doc?.id !== 'string' || doc.id === '') {
    throw haltErr('GATE_HANDOFF: ' + file + ': missing id');
  }
  const outputs = (typeof doc.outputs === 'object' && doc.outputs !== null ? doc.outputs : {}) as Handoff['outputs'];
  const phase = typeof doc.phase === 'string' ? doc.phase : undefined;
  return { id: doc.id, phase, outputs };
}

// The gate run dir: the shared gateRunDir derivation (declared dirs first,
// else dirname(log_path)/<handoff id>) — the same binding batch-lane repair
// and advance-phase enforce when reading the receipt back.
function resolveOutDir(handoff: Handoff): { outDir: string; logPath: string | null } {
  const outputs = handoff.outputs;
  const logPath = typeof outputs.log_path === 'string' && outputs.log_path !== '' ? outputs.log_path : null;
  let outDir: string;
  try {
    outDir = gateRunDir(handoff);
  } catch {
    throw haltErr('GATE_HANDOFF_OUTPUTS: need report_dir, run_dir, or log_path');
  }
  return { outDir, logPath };
}

interface Inputs {
  config: SatelliteNetworkConfig;
  ledger: NetworkLedger;
  dossier: ReturnType<typeof loadProvidersDossier>;
  topicFacts: Map<string, TopicFactsPage>;
}

async function loadInputs(networkId: string, artifactRoot: string): Promise<Inputs> {
  const config = await readSatelliteConfig(networkId).catch((e) => { throw haltErr('CONFIG: ' + (e as Error).message); });
  const ledger = await readNetworkLedger(networkId).catch((e) => { throw haltErr('LEDGER: ' + (e as Error).message); });
  const dossier = (() => {
    try {
      return loadProvidersDossier(join(artifactRoot, '00-network', 'providers.json'));
    } catch (error) {
      throw haltErr('PROVIDERS: ' + (error as Error).message);
    }
  })();
  // An absent facts file is an empty set; a present but invalid one halts
  // the run like every other artifact read.
  const factsPath = join(artifactRoot, '00-network', FACTS_FILENAME);
  const topicFacts: Map<string, TopicFactsPage> = existsSync(factsPath)
    ? new Map(loadTopicFacts(factsPath).pages.map((page) => [page.site_id + '/' + page.slug, page]))
    : new Map();
  return { config, ledger, dossier, topicFacts };
}

function siteCity(config: SatelliteNetworkConfig, siteId: string): string | null {
  const site = config.sites.find((s) => s.site_id === siteId);
  if (!site) return null;
  const override = config.per_site_overrides.find((o) => o.site_id === siteId)?.overrides;
  return (override?.target_city as string | undefined) ?? site.target_city;
}

// ---------- per-site context ----------

async function loadSite(
  artifactRoot: string,
  siteId: string,
  inputs: Inputs,
  config: SatelliteNetworkConfig,
  upgrade?: { to_version: string; site_ids: string[] },
): Promise<SiteCtx> {
  const siteRoot = join(artifactRoot, siteId);
  const contentDir = join(siteRoot, '04-content');
  // Sitemap supplies the chrome gate's section roots and their display
  // titles plus the per-page geography the allowlist builder reads.
  const sitemap = loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'));
  const persona = loadPersona(join(siteRoot, '01-persona', 'persona.json'));
  // Pre-direction sites still verify: an absent file leaves direction unset
  // and repair fallbacks simply omit the key.
  const directionFile = join(contentDir, 'editorial-direction.json');
  const direction = existsSync(directionFile) ? loadDirection(directionFile) : undefined;
  const linkPlan: LinkPlanDoc = loadLinkPlan(join(contentDir, 'link-plan.json'));
  const manifestFile = join(contentDir, 'weave-manifest.json');
  if (!existsSync(manifestFile)) throw haltErr('WEAVE_MANIFEST_MISSING: ' + manifestFile);
  let manifest: unknown;
  try {
    manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
  } catch (error) {
    throw haltErr('WEAVE_MANIFEST_INVALID: ' + manifestFile + ': ' + (error as Error).message);
  }
  if (!validateManifest(manifest)) {
    throw haltErr('WEAVE_MANIFEST_INVALID: ' + manifestFile + ': ' + JSON.stringify(validateManifest.errors));
  }
  const woven = new Set((manifest as WeaveManifest).pages.map((page) => page.slug));
  const missingPlanned = linkPlan.pages.map((page) => page.slug).filter((slug) => !woven.has(slug));
  if (missingPlanned.length > 0) {
    throw haltErr('PLANNED_PAGES_MISSING: site=' + siteId + ' slugs=' + missingPlanned.join(','));
  }
  const city = siteCity(config, siteId) ?? '';
  const geography = inputs.dossier.geographies.find((g) => g.target_city === city) ?? null;
  const suppliedFacts = normalizeSuppliedFacts((config.sites.find((s) => s.site_id === siteId) as { supplied_facts?: SuppliedFacts } | undefined)?.supplied_facts);
  const authorName = suppliedFacts?.author_name?.trim();
  const allowlist = geography === null
    ? [inputs.dossier.client.name, city, ...(authorName === undefined || authorName.length === 0 ? [] : [authorName])].sort()
    : buildReviewProperNounAllowlist(geography, persona, suppliedFacts);
  const titles = new Map(sitemap.pages.map((page) => [page.url_path, page.display_title]));
  const chromeRoots: SiteCtx['chromeRoots'] = sectionRoots(sitemap.pages, sitemap.site_type)
    .map((root) => ({ ...root, display_title: titles.get(root.route) ?? root.route }));
  const pagesBySlug: SiteCtx['pagesBySlug'] = new Map(
    sitemap.pages.map((page) => [page.slug, { city: page.city, geo_scope: page.geo_scope }])
  );
  // Sites resolving to renderer >= 1.12.0 verify chrome.json against the
  // nav_routes selection; below it the section-roots contract applies.
  const usesNavRoutes = siteUsesNavRoutes(await resolveRendererVersion({ siteRoot, siteId, upgrade }));
  return {
    siteId,
    contentDir,
    city,
    allowlist,
    geography,
    editorialIdentity: persona.editorial_identity,
    persona,
    direction,
    suppliedFacts,
    manifest: manifest as WeaveManifest,
    linkPlan,
    sitemap,
    bodies: new Map(),
    briefsBySlug: null,
    chromeRoots,
    pagesBySlug,
    topicFacts: inputs.topicFacts,
    usesNavRoutes,
  };
}

function siteBody(site: SiteCtx, slug: string): MarkdownDocument | null {
  if (!site.bodies.has(slug)) {
    const file = join(site.contentDir, 'pages', slug + '.md');
    let doc: MarkdownDocument | null = null;
    if (existsSync(file)) {
      try {
        doc = parseMarkdownDocument(readFileSync(file, 'utf8'));
      } catch {
        doc = null;
      }
    }
    site.bodies.set(slug, doc);
  }
  return site.bodies.get(slug) ?? null;
}

// The committed evidence doc for one page, or null on an absent or
// unparseable file; repair briefs only ride bindings they can read.
function evidenceDoc(site: SiteCtx, slug: string): EvidenceDoc | null {
  const file = join(site.contentDir, 'evidence', slug + '.json');
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as EvidenceDoc;
  } catch {
    return null;
  }
}

function briefsOf(site: SiteCtx): Map<string, JsonRecord> {
  if (site.briefsBySlug === null) {
    site.briefsBySlug = new Map();
    const dir = join(site.contentDir, 'briefs');
    if (existsSync(dir)) {
      for (const file of readdirSync(dir).filter((name) => name.endsWith('.json')).sort()) {
        site.briefsBySlug.set(file.slice(0, -'.json'.length), JSON.parse(readFileSync(join(dir, file), 'utf8')) as JsonRecord);
      }
    }
  }
  return site.briefsBySlug;
}

// ---------- checks ----------

function isHubKind(kind: string): boolean {
  return kind === 'topic_hub' || kind === 'topic_cluster';
}

// A body link matches a sitemap child by URL path: relative targets are their
// own path, absolute ones keep only the path.
function targetPath(target: string): string {
  return URL.canParse(target) ? new URL(target).pathname : target;
}

// The repair-entry unit_type for a page unit: the kind the batch worker needs
// to pick its subroutine. Same resolution order as the synthesized repair
// brief (prep brief, then frontmatter), defaulting to article like it does.
function pageUnitType(site: SiteCtx, slug: string): string {
  const prep = briefsOf(site).get(slug);
  if (typeof prep?.page_kind === 'string') return prep.page_kind;
  const kind = siteBody(site, slug)?.frontmatter.kind;
  return typeof kind === 'string' ? kind : 'article';
}

function pageBucket(buckets: Map<string, Bucket>, site: SiteCtx, slug: string): Bucket {
  const unitId = site.siteId + '/' + slug;
  let bucket = buckets.get(unitId);
  if (bucket === undefined) {
    bucket = {
      unit_id: unitId,
      path: site.siteId + '/04-content/pages/' + slug + '.md',
      site_id: site.siteId,
      slug,
      unit_type: pageUnitType(site, slug),
      page_unit: true,
      cycle_id: null,
      items: [],
    };
    buckets.set(unitId, bucket);
  }
  return bucket;
}

function add(buckets: Map<string, Bucket>, site: SiteCtx, slug: string, code: string, detail: string): void {
  pageBucket(buckets, site, slug).items.push({ code, detail });
}

function checkPage(buckets: Map<string, Bucket>, site: SiteCtx, entry: ManifestPage, inputs: Inputs): void {
  const slug = entry.slug;
  const file = join(site.contentDir, 'pages', slug + '.md');
  if (!existsSync(file)) {
    add(buckets, site, slug, 'page_unreadable', 'page file missing: ' + file);
    return;
  }
  let doc: MarkdownDocument;
  try {
    doc = parseMarkdownDocument(readFileSync(file, 'utf8'));
  } catch (error) {
    add(buckets, site, slug, 'page_unreadable', (error as Error).message);
    return;
  }
  site.bodies.set(slug, doc);
  const bodyHash = sha256(doc.body);

  // The same body-h1 check assembly runs (assemble-page.ts): every h1 the
  // committed body still carries is one body_h1 finding, so pre-#343
  // networks get a paragraphs repair instead of passing verify.
  for (const h1 of findBodyH1s(doc.body)) {
    add(buckets, site, slug, 'body_h1', 'body line ' + h1.line + ' ' + h1.text);
  }

  // The same per-page allowlist prep wrote into the brief: the site list plus
  // entities from the brief title and the sitemap page's geography.
  const prepTitle = briefsOf(site).get(slug)?.title;
  const fmTitle = doc.frontmatter.title;
  const briefTitle = typeof prepTitle === 'string' ? prepTitle : typeof fmTitle === 'string' ? fmTitle : slug;
  const factsEntry = site.topicFacts.get(site.siteId + '/' + slug);
  const pageAllowlist = buildPageProperNounAllowlist(site.allowlist, briefTitle, site.pagesBySlug.get(slug) ?? {}, (factsEntry?.facts ?? []).map((fact) => fact.publisher));

  const evidenceFile = join(site.contentDir, 'evidence', slug + '.json');
  let evidence: EvidenceDoc | null = null;
  if (existsSync(evidenceFile)) {
    try {
      evidence = JSON.parse(readFileSync(evidenceFile, 'utf8')) as EvidenceDoc;
    } catch (error) {
      add(buckets, site, slug, 'evidence_missing', 'unreadable evidence: ' + (error as Error).message);
    }
  } else {
    add(buckets, site, slug, 'evidence_missing', evidenceFile);
  }
  if (evidence !== null && evidence.slug !== undefined && evidence.slug !== slug) {
    add(buckets, site, slug, 'evidence_slug_mismatch', String(evidence.slug));
  }
  if (evidence !== null && (typeof evidence.meta_description !== 'string' || evidence.meta_description.length === 0)) {
    add(buckets, site, slug, 'meta_description_missing_or_invalid', 'meta_description');
  }
  if (evidence !== null && evidence.claim_bindings !== undefined && !Array.isArray(evidence.claim_bindings)) {
    add(buckets, site, slug, 'claim_bindings_missing', slug);
  }
  if (evidence !== null && evidence.topic_bindings !== undefined && !Array.isArray(evidence.topic_bindings)) {
    add(buckets, site, slug, 'topic_bindings_missing', slug);
  }
  // A hand-written evidence draft never carries the assembly-stamped
  // generation block; finalize requires it, so the gate flags it here and
  // the repair lane reruns assembly to produce the committed form.
  if (evidence !== null && evidence.generation === undefined) {
    add(buckets, site, slug, 'generation_missing', slug);
  }

  const staleGen = [
    ...(evidence !== null && evidence.generation?.body_sha256 !== bodyHash ? ['evidence'] : []),
    ...(entry.generation.body_sha256 !== bodyHash ? ['manifest'] : []),
  ];
  if (staleGen.length > 0) {
    add(buckets, site, slug, 'body_hash_mismatch', staleGen.join(',') + ' body_sha256 stale: body=' + bodyHash);
  }
  const staleJudgments = [
    ...(evidence !== null && evidence.anchor_judgments_body_sha256 !== bodyHash ? ['evidence'] : []),
    ...(entry.anchor_judgments_body_sha256 !== bodyHash ? ['manifest'] : []),
  ];
  if (staleJudgments.length > 0) {
    add(buckets, site, slug, 'anchor_judgment_body_mismatch', staleJudgments.join(',') + ' anchor_judgments_body_sha256 stale: body=' + bodyHash);
  }

  const judgments = evidence?.anchor_judgments ?? entry.anchor_judgments;
  if (!Array.isArray(judgments)) {
    add(buckets, site, slug, 'anchor_judgments_missing', slug);
  } else {
    try {
      validateAnchorJudgments(doc.body, bodyHash, judgments);
    } catch (error) {
      const message = (error as Error).message;
      const detail = message.replace(/^ANCHOR_JUDGMENT_LINK_MISMATCH: /, '');
      const hasMissing = /unjudged links: (?!none)/.test(detail);
      add(buckets, site, slug, hasMissing ? 'anchor_judgment_missing' : 'anchor_judgment_unmatched', detail);
    }
    // A NO verdict already recorded as a refusal is terminal: assembly
    // completed the page carrying it, so verify does not re-flag it. A bare
    // NO with no matching refusal is still a finding.
    const recorded = new Set(
      (evidence?.refusals ?? [])
        .filter((refusal) => refusal.reason === 'anchor_text_mismatch')
        .map((refusal) => refusal.planned_anchor + ' -> ' + refusal.planned_target_url)
    );
    for (const judgment of judgments) {
      if (judgment.verdict === 'NO' && !recorded.has(judgment.anchor_text + ' -> ' + judgment.target_url)) {
        add(buckets, site, slug, 'anchor_text_mismatch', judgment.anchor_text + ' -> ' + judgment.target_url);
      }
    }
  }

  const bodyTargets = new Set(bodyLinks(doc.body).map((link) => link.target_url));
  for (const link of entry.links) {
    if (!bodyTargets.has(link.target_url)) {
      add(buckets, site, slug, 'link_target_missing', link.target_url);
    }
  }

  // A hub links every sitemap child. This compares the body to the sitemap, so
  // it runs outside the stale-generation gate; a childless hub emits nothing.
  const sitemapPage = site.sitemap.pages.find((page) => page.slug === slug);
  if (sitemapPage !== undefined && isHubKind(sitemapPage.page_kind)) {
    const bodyPaths = new Set(bodyLinks(doc.body).map((link) => targetPath(link.target_url)));
    for (const child of sitemapChildren(site.sitemap, sitemapPage.url_path)) {
      if (bodyPaths.has(child.url_path)) continue;
      add(buckets, site, slug, 'hub_child_link_missing', slug + ' -> ' + child.slug + ' ' + child.url_path);
    }
  }

  // The assembly scan ran pre-injection; the injected footer is not prose, so
  // it is stripped before the per-paragraph checks.
  paragraphs(doc.body.replace(/<footer>[\s\S]*?<\/footer>/g, ' ')).forEach((para, index) => {
    const noun = unknownProperNoun(para, pageAllowlist);
    if (noun !== null) {
      add(buckets, site, slug, 'unknown_proper_noun', 'paragraph-' + (index + 1) + ': ' + noun);
    }
  });

  // Binding and link-shape checks rerun only when the committed generation
  // hash still covers the body (D12): a stale body hash fails first.
  if (staleGen.length === 0) {
    const dilutorUrls = entry.links.filter((link) => link.kind === 'dilutor').map((link) => link.target_url);
    const briefLink = briefsOf(site).get(slug)?.client_link;
    const clientUrl =
      entry.links.find((link) => link.kind === 'client')?.target_url
      ?? (typeof briefLink === 'object' && briefLink !== null && typeof (briefLink as JsonRecord).url === 'string' ? (briefLink as JsonRecord).url as string : null)
      ?? inputs.dossier.client.website;
    const bindings: ClaimBinding[] = Array.isArray(evidence?.claim_bindings) ? (evidence.claim_bindings as ClaimBinding[]) : [];
    // The planned top-N slug rides the prep/repair brief when present; absent
    // or null keeps the item-1 exemption closed (QK-O1).
    const plannedField = briefsOf(site).get(slug)?.planned_topn_slug;
    const plannedTopnSlug = typeof plannedField === 'string' ? plannedField : null;
    const addCheck = (message: string): void => {
      const match = /^([A-Z_]+)(?::\s*(.*))?$/.exec(message);
      const upper = match?.[1] ?? '';
      const code = upper === '' ? message.toLowerCase() : upper.toLowerCase();
      const detail = match?.[2] ?? message;
      add(buckets, site, slug, code, detail);
    };
    if (isReviewPageKind(entry.kind)) {
      if (site.geography === null) {
        add(buckets, site, slug, 'provider_context_missing', entry.kind);
      } else {
        // Review checks read only the written body plus geography, claim
        // bindings and the client URL; the link plan no longer plays a part.
        const planPage: LinkPlanPage = {
          slug,
          page_kind: entry.kind,
          cross_links: [],
        };
        const written = '---\nslug: ' + slug + '\n---\n' + doc.body;
        for (const failure of runReviewPageChecks(planPage, written, { geography: site.geography, allowlist: pageAllowlist, claim_bindings: bindings, dilutor_urls: dilutorUrls, client_url: clientUrl, page_slug: slug, planned_topn_slug: plannedTopnSlug })) {
          if (failure.reason === 'unknown_proper_noun') continue;
          addCheck(failure.message);
        }
      }
    } else {
      try {
        assertClaimBindings(doc.body, bindings, site.geography ?? EMPTY_GEOGRAPHY, { dilutorUrls, clientUrl, pageKind: entry.kind, pageSlug: slug, plannedTopnSlug: plannedTopnSlug });
      } catch (error) {
        addCheck((error as Error).message);
      }
    }
    try {
      assertTopicBindings(
        Array.isArray(evidence?.topic_bindings) ? (evidence.topic_bindings as TopicBinding[]) : [],
        factsEntry?.facts ?? [],
        doc.body
      );
    } catch (error) {
      addCheck((error as Error).message);
    }
  }
}

// ---------- authored client-link checks ----------

function urlHost(url: string): string | null {
  const match = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/([^/?#\s]+)/.exec(url);
  return match === null ? null : match[1].toLowerCase();
}

// I5: a link targets the client domain when its host equals the client host
// or is a subdomain of it.
function isClientDomain(url: string, clientHost: string): boolean {
  const host = urlHost(url);
  return host !== null && (host === clientHost || host.endsWith('.' + clientHost));
}

// Authored client-link occurrences on one page: Markdown and footer-block
// links via bodyLinks, plus bare client-domain URLs (citations count), with
// footer blocks masked so an authored <footer> link is counted once.
function authoredClientLinkCount(doc: MarkdownDocument | null, clientHost: string): number {
  if (doc === null) return 0;
  const body = doc.body;
  const linked = bodyLinks(body).filter((link) => isClientDomain(link.target_url, clientHost)).length;
  const noFooters = body.replace(/<footer>[\s\S]*?<\/footer>/g, ' ');
  const noMarkdownLinks = noFooters.replace(/\[[^\]]*\]\([^)]*\)/g, ' ');
  const bare = [...noMarkdownLinks.matchAll(/https?:\/\/\S+/g)]
    .filter((match) => isClientDomain(match[0].replace(/[.,;:!?)\]'"]+$/g, ''), clientHost))
    .length;
  return linked + bare;
}

// Pre-build authored checks per plan placement (D10): the client link is
// writer-authored only where a body position is planned — the homepage of a
// home site, the ranked top-N page of a rank site — and never authored on a
// footer site, where the renderer owns it. Repeats and citations count, so a
// refused rank link and a second or stray authored link are both findings.
function authoredClientLinkFindings(buckets: Map<string, Bucket>, site: SiteCtx, clientHost: string): void {
  const plan = site.linkPlan;
  const bodyLinkPage = plan.pages.find((page) => page.client_link?.position === 'body');
  let expectedSlug: string | null;
  if (plan.site_placement === 'rank') {
    if (typeof plan.rank_topn_slug !== 'string' || plan.rank_topn_slug === '') {
      throw haltErr('LINK_PLAN_INVALID: ' + site.siteId + ': rank placement without rank_topn_slug');
    }
    expectedSlug = plan.rank_topn_slug;
  } else if (plan.site_placement === 'footer') {
    expectedSlug = null;
  } else {
    // Home placement, or a plan without the placement field, plans the link on
    // its body-linked page.
    expectedSlug = bodyLinkPage === undefined ? null : bodyLinkPage.slug;
  }
  const slugs = site.manifest.pages.map((page) => page.slug);
  if (expectedSlug !== null && !slugs.includes(expectedSlug)) slugs.push(expectedSlug);
  for (const slug of slugs) {
    const count = authoredClientLinkCount(siteBody(site, slug), clientHost);
    const expected = slug === expectedSlug ? 1 : 0;
    if (count === expected) continue;
    if (count === 0 && expected === 1) {
      add(buckets, site, slug, 'client_link_missing', site.siteId + '/' + slug + ' carries 0 client-domain links to ' + clientHost + ', expected 1');
    } else {
      add(buckets, site, slug, 'client_link_extra', site.siteId + '/' + slug + ' carries ' + count + ' client-domain links to ' + clientHost + ', expected ' + expected);
    }
  }
}

// ---------- chrome gate ----------

// One chrome unit per site: every chrome_copy_invalid and chrome_copy_repeat
// item lands in the same site/chrome bucket so the repair rewrites chrome.json
// once. page_unit false
// makes evidence_path resolve to the unit path, like dilutor_choice.
function chromeBucket(buckets: Map<string, Bucket>, site: SiteCtx): Bucket {
  const unitId = site.siteId + '/chrome';
  let bucket = buckets.get(unitId);
  if (bucket === undefined) {
    bucket = {
      unit_id: unitId,
      path: site.siteId + '/04-content/chrome.json',
      site_id: site.siteId,
      slug: 'chrome',
      unit_type: 'chrome',
      page_unit: false,
      cycle_id: null,
      items: [],
    };
    buckets.set(unitId, bucket);
  }
  return bucket;
}

// The only halt in the gate is a missing file; every other failure is a
// chrome_copy_invalid item whose detail names site, route and field (the
// ChromeCopyHalt message already carries all three).
function checkChrome(buckets: Map<string, Bucket>, site: SiteCtx): void {
  const file = join(site.contentDir, 'chrome.json');
  if (!existsSync(file)) {
    throw haltErr('CHROME_MISSING: ' + file);
  }
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    chromeBucket(buckets, site).items.push({
      code: 'chrome_copy_invalid',
      detail: site.siteId + ' - chrome.json: unparseable: ' + (error instanceof Error ? error.message : String(error)),
    });
    return;
  }
  let chrome: ChromeJson;
  try {
    chrome = parseChromeJson(
      value,
      site.siteId,
      site.usesNavRoutes
        ? { kind: 'routes' as const, sitemap: site.sitemap.pages }
        : { kind: 'roots' as const, routes: site.chromeRoots.map((root) => root.route) },
    );
  } catch (error) {
    chromeBucket(buckets, site).items.push({
      code: 'chrome_copy_invalid',
      detail: error instanceof ChromeCopyHalt ? error.message.replace(/^CHROME_COPY_INVALID: /, '') : String(error),
    });
    return;
  }
}

// Cross-site chrome pass (chrome-copy plan D3, D4): affected sites and
// read-only ledger peers contribute chrome strings, but only affected sites
// receive chrome_copy_repeat items, in the same site/chrome bucket as
// chrome_copy_invalid so one repair rewrites the file. Each repeat row feeds
// the repair brief's colliding_fields (this site's fields) and peer_strings
// (the raw peer values to write away from).
interface ChromeRepeat {
  colliding_fields: string[];
  peer_strings: { site_id: string; field: string; value: string }[];
}

// Missing or unparseable chrome contributes nothing: an affected site's file
// is already covered by the checkChrome finding, and a peer failure is
// skipped silently like peerRepeatSource.
function chromeSource(contentDir: string, siteId: string): { siteId: string; chrome: ChromeJson } | null {
  try {
    return { siteId, chrome: parseChromeJson(JSON.parse(readFileSync(join(contentDir, 'chrome.json'), 'utf8')), siteId) };
  } catch {
    return null;
  }
}

function chromeRepeatFindings(
  buckets: Map<string, Bucket>,
  chromeRepeats: Map<string, ChromeRepeat>,
  sites: SiteCtx[],
  peers: { siteId: string; chrome: ChromeJson }[]
): void {
  const sources = [
    ...sites.map((site) => chromeSource(site.contentDir, site.siteId)),
    ...peers,
  ].filter((source): source is { siteId: string; chrome: ChromeJson } => source !== null);
  const valuesBySite = new Map(sources.map((source) => [
    source.siteId,
    new Map(chromeStrings(source.chrome).map((entry) => [entry.field, entry.value])),
  ]));
  const affectedById = new Map(sites.map((site) => [site.siteId, site]));
  for (const hit of findChromeCollisions(sources.map((source) => ({ siteId: source.siteId, chrome: source.chrome })))) {
    const site = affectedById.get(hit.siteId);
    if (site === undefined) continue;
    const unitId = site.siteId + '/chrome';
    chromeBucket(buckets, site).items.push({
      code: 'chrome_copy_repeat',
      detail: hit.siteId + ' ' + hit.field + ' repeats ' + hit.peerSiteId + ' ' + hit.peerField + ': ' + JSON.stringify(hit.value),
    });
    let repeat = chromeRepeats.get(unitId);
    if (repeat === undefined) {
      repeat = { colliding_fields: [], peer_strings: [] };
      chromeRepeats.set(unitId, repeat);
    }
    if (!repeat.colliding_fields.includes(hit.field)) repeat.colliding_fields.push(hit.field);
    repeat.peer_strings.push({
      site_id: hit.peerSiteId,
      field: hit.peerField,
      // findChromeCollisions only emits pairs whose flattened entries exist
      // on both sides, so the peer field lookup cannot miss.
      value: valuesBySite.get(hit.peerSiteId)!.get(hit.peerField)!,
    });
  }
}

// ---------- home-display sidecar ----------

// One display unit per site: every sidecar failure lands in the same
// site/home-display bucket so the repair rewrites home-display.json once.
// page_unit false makes evidence_path resolve to the unit path, like chrome.
function displayBucket(buckets: Map<string, Bucket>, site: SiteCtx): Bucket {
  const unitId = site.siteId + '/home-display';
  let bucket = buckets.get(unitId);
  if (bucket === undefined) {
    bucket = {
      unit_id: unitId,
      path: site.siteId + '/04-content/home-display.json',
      site_id: site.siteId,
      slug: 'home-display',
      unit_type: 'display',
      page_unit: false,
      cycle_id: null,
      items: [],
    };
    buckets.set(unitId, bucket);
  }
  return bucket;
}

// The sidecar is optional: a site without home-display.json verifies exactly
// as before. Unparseable JSON and shape failures are home_display_invalid
// items; field failures reuse the shared field codes, lowercased, with the
// detail naming headline or lines[n]. Anything homeDisplayFieldErrors
// rethrows propagates to halt, mirroring checkSite in check-chrome-set.ts.
function checkHomeDisplay(buckets: Map<string, Bucket>, site: SiteCtx, inputs: Inputs): void {
  const file = join(site.contentDir, 'home-display.json');
  if (!existsSync(file)) return;
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    displayBucket(buckets, site).items.push({
      code: 'home_display_invalid',
      detail: site.siteId + ' - home-display.json: unparseable: ' + (error instanceof Error ? error.message : String(error)),
    });
    return;
  }
  let display: HomeDisplay;
  try {
    display = parseHomeDisplay(value, site.siteId);
  } catch (error) {
    if (!(error instanceof HomeDisplayHalt)) throw error;
    displayBucket(buckets, site).items.push({
      code: 'home_display_invalid',
      detail: error.message.replace(/^HOME_DISPLAY_INVALID: /, ''),
    });
    return;
  }
  const ctx = loadDisplayCheckCtx(dirname(site.contentDir), site.siteId, inputs.config, inputs.dossier);
  const fields: [string, HomeDisplayField][] = [
    ['headline', display.headline],
    ...display.lines.map((line, index): [string, HomeDisplayField] => ['lines[' + index + ']', line]),
  ];
  for (const [name, field] of fields) {
    for (const failure of homeDisplayFieldErrors(field, ctx)) {
      displayBucket(buckets, site).items.push({
        code: failure.code.toLowerCase(),
        detail: name + ': ' + failure.detail,
      });
    }
  }
}

// ---------- update-cycle findings ----------

function choiceBucket(buckets: Map<string, Bucket>, site: SiteCtx, cycleId: string, ideaId: string): Bucket {
  const slug = 'dilutor-choice-' + slugify(cycleId) + '-' + slugify(ideaId);
  const unitId = site.siteId + '/' + slug;
  let bucket = buckets.get(unitId);
  if (bucket === undefined) {
    bucket = {
      unit_id: unitId,
      path: site.siteId + '/04-content/update-choices/' + cycleId + '/' + ideaId + '.json',
      site_id: site.siteId,
      slug,
      unit_type: 'dilutor_choice',
      page_unit: false,
      cycle_id: cycleId,
      items: [],
    };
    buckets.set(unitId, bucket);
  }
  return bucket;
}

// Source pages of a dilutor idea resolved from current content: manifest slugs
// whose parsed body links replace_url.
function swapSources(site: SiteCtx, replaceUrl: string): string[] {
  return site.manifest.pages
    .map((page) => page.slug)
    .sort()
    .filter((slug) => {
      const doc = siteBody(site, slug);
      return doc !== null && bodyLinks(doc.body).some((link) => link.target_url === replaceUrl);
    });
}

function updateFindings(buckets: Map<string, Bucket>, site: SiteCtx, cycleId: string, ideas: CycleIdea[]): void {
  const bodyOf = (slug: string): string | null => siteBody(site, slug)?.body ?? null;

  for (const entry of ideas) {
    if (entry.outcome.status !== 'pending') continue;
    if (entry.idea.kind === 'dilutor_refresh') {
      // A null choice is already resolved by the apply pass; only an absent or
      // invalid file still flags the choice unit stale.
      const resolved = resolveDilutorEntry(site.contentDir, cycleId, entry, bodyOf);
      if (resolved.choice === null) {
        choiceBucket(buckets, site, cycleId, entry.idea.idea_id).items.push({ code: 'dilutor_choice_stale', detail: 'choice ' + entry.idea.idea_id });
        continue;
      }
      if (resolved.choice.dilutor_url === null) continue;
      for (const source of resolved.choice.judged_sources) {
        const doc = siteBody(site, source.slug);
        if (doc === null) {
          add(buckets, site, source.slug, 'page_unreadable', 'swap source missing: ' + source.slug);
          continue;
        }
        if (bodyLinks(doc.body).some((link) => link.target_url === entry.idea.replace_url)) {
          add(buckets, site, source.slug, 'dilutor_swap_pending', entry.idea.replace_url + ' -> ' + resolved.choice.dilutor_url);
        }
      }
      continue;
    }
    add(buckets, site, ideaSlug(entry), 'update_idea_pending', entry.idea.idea_id);
  }

  for (const entry of ideas) {
    if (entry.idea.kind !== 'dilutor_refresh' || entry.outcome.status !== 'applied') continue;
    const dilutorUrl = entry.outcome.dilutor_url;
    if (typeof dilutorUrl !== 'string') continue;
    for (const slug of entry.outcome.slugs ?? []) {
      const doc = siteBody(site, slug);
      if (doc === null) continue;
      if (bodyLinks(doc.body).some((link) => link.target_url === entry.idea.replace_url)) {
        add(buckets, site, slug, 'dilutor_swap_pending', entry.idea.replace_url + ' -> ' + dilutorUrl);
      }
    }
  }
}

// ---------- pre-deploy swap apply ----------

function evidenceJson(site: SiteCtx, slug: string): EvidenceDoc | null {
  const file = join(site.contentDir, 'evidence', slug + '.json');
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as EvidenceDoc;
  } catch {
    return null;
  }
}

// The pre-deploy equivalent of finalize's dilutor pass: a pending refresh
// whose judged sources all carry the swap writes dilutors.json plus the
// manifest rows and records the applied outcome; a valid null choice records
// the NO_REPLACEMENT_CHOSEN reject. Returns the written ledger, or null when
// nothing resolved.
async function applyDilutorResolutions(networkId: string, site: SiteCtx, cycleId: string, ideas: CycleIdea[]): Promise<NetworkLedger | null> {
  const bodyOf = (slug: string): string | null => siteBody(site, slug)?.body ?? null;
  const resolved = ideas
    .filter((entry) => entry.idea.kind === 'dilutor_refresh' && entry.outcome.status === 'pending')
    .map((entry) => ({ entry, resolved: resolveDilutorEntry(site.contentDir, cycleId, entry, bodyOf) }));
  const appliedSwaps = resolved.flatMap(({ resolved: r }) => (r.swap !== null && r.applied ? [r.swap] : []));
  const writes: { ideaId: string; outcome: IdeaOutcome }[] = resolved.flatMap(({ entry, resolved: r }) => {
    if (r.swap !== null && r.applied) {
      return [{ ideaId: entry.idea.idea_id, outcome: { status: 'applied', slugs: r.swap.page_slugs, dilutor_url: r.swap.dilutor_url } as IdeaOutcome }];
    }
    if (r.choice !== null && r.choice.dilutor_url === null) {
      return [{ ideaId: entry.idea.idea_id, outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'choice ' + entry.idea.idea_id + ' chose null' } as IdeaOutcome }];
    }
    return [];
  });
  if (appliedSwaps.length > 0) {
    const dilutorsPath = join(site.contentDir, 'dilutors.json');
    const dilutorsDoc = loadDilutors(dilutorsPath);
    // A source page with no dilutors row gets a placeholder carrying the URL
    // being replaced so applyDilutorSwaps rewrites it like a planned swap.
    for (const swap of appliedSwaps) {
      for (const slug of swap.page_slugs) {
        if (dilutorsDoc.pages.some((page) => page.slug === slug)) continue;
        const anchor = site.manifest.pages
          .find((page) => page.slug === slug)?.links
          .find((link) => link.target_url === swap.replace_url)?.anchor_text;
        dilutorsDoc.pages.push({
          slug,
          dilutors: [{ url: swap.replace_url, title: anchor ?? swap.dilutor_url, source: 'fresh', verified_at: new Date().toISOString() }],
        });
      }
    }
    const plan = loadLinkPlan(join(site.contentDir, 'link-plan.json'));
    const nextDilutors = parseDilutors(applyDilutorSwaps(plan, dilutorsDoc, appliedSwaps).dilutors, dilutorsPath);
    atomicWriteIfChanged(dilutorsPath, JSON.stringify(nextDilutors, null, 2) + '\n');
    const isoNow = new Date().toISOString();
    for (const swap of appliedSwaps) {
      for (const slug of swap.page_slugs) {
        const row = site.manifest.pages.find((page) => page.slug === slug);
        if (row === undefined) continue;
        const body = bodyOf(slug);
        const anchor = body === null ? undefined : bodyLinks(body).find((link) => link.target_url === swap.dilutor_url)?.anchor_text;
        for (const link of row.links) {
          if (link.target_url !== swap.replace_url) continue;
          link.target_url = swap.dilutor_url;
          if (anchor !== undefined) link.anchor_text = anchor;
        }
        const evidence = evidenceJson(site, slug);
        if (typeof evidence?.generation?.body_sha256 === 'string') row.generation.body_sha256 = evidence.generation.body_sha256;
        if (typeof evidence?.anchor_judgments_body_sha256 === 'string') row.anchor_judgments_body_sha256 = evidence.anchor_judgments_body_sha256;
        if (evidence?.anchor_judgments !== undefined) row.anchor_judgments = evidence.anchor_judgments;
        const kept = site.manifest.placed_dilutor_urls.filter(
          (entry) => !(entry.site_id === site.siteId && entry.page_slug === slug && entry.url === swap.replace_url)
        );
        if (!kept.some((entry) => entry.site_id === site.siteId && entry.page_slug === slug && entry.url === swap.dilutor_url)) {
          kept.push({ site_id: site.siteId, page_slug: slug, url: swap.dilutor_url, iso_timestamp: isoNow });
        }
        site.manifest.placed_dilutor_urls = kept;
      }
    }
    if (!validateManifest(site.manifest)) {
      throw haltErr('WEAVE_MANIFEST_INVALID: ' + site.siteId + ': ' + JSON.stringify(validateManifest.errors));
    }
    atomicWrite(join(site.contentDir, 'weave-manifest.json'), JSON.stringify(site.manifest, null, 2) + '\n');
  }
  if (writes.length === 0) return null;
  return updateNetworkLedger(networkLedgerPath(networkId), (current) => {
    let next = current;
    for (const write of writes) {
      next = setIdeaOutcome(next, cycleId, site.siteId, write.ideaId, write.outcome);
    }
    return next;
  });
}

// ---------- cross-site copy floor and review ----------

// Prose is collected from markdown-it tokens: inline text inside paragraphs,
// including list-item paragraphs whose markers never reach the inline token,
// and splits each block with sentence-splitter so decimals and bare domains
// compare whole. html: true so HTML markup never reads as prose; linkify:
// false so bare URLs and domains stay text like assemble-page's instance.
// The injected <footer> block still strips first: a footer adjacent to a
// paragraph parses as html_inline plus text children, which would leak its
// inner text. Link and image labels keep their text while targets drop;
// autolinks (<https://…>) drop their label since it is the target itself.
// Headings, code, frontmatter and reference definitions never reach an inline
// token inside a paragraph.
const PROSE_MARKDOWN = new MarkdownIt({ html: true, linkify: false });

function inlineProse(token: Token): string {
  const parts: string[] = [];
  let dropLink = 0;
  for (const child of token.children ?? []) {
    if (child.type === 'link_open' && (child.markup === 'autolink' || child.markup === 'linkify')) {
      dropLink++;
      continue;
    }
    if (child.type === 'link_close' && (child.markup === 'autolink' || child.markup === 'linkify')) {
      dropLink--;
      continue;
    }
    if (dropLink > 0) continue;
    if (child.type === 'text' || child.type === 'image') {
      parts.push(child.content);
    } else if (child.type === 'softbreak' || child.type === 'hardbreak') {
      parts.push(' ');
    }
  }
  return parts.join('');
}

function rawPageSentences(body: string): string[] {
  const noFooter = body.replace(/<footer>[\s\S]*?<\/footer>/g, ' ');
  const tokens = PROSE_MARKDOWN.parse(noFooter, {});
  const sentences: string[] = [];
  let inParagraph = false;
  for (const token of tokens) {
    if (token.type === 'paragraph_open') {
      inParagraph = true;
    } else if (token.type === 'paragraph_close') {
      inParagraph = false;
    } else if (inParagraph && token.type === 'inline') {
      for (const node of split(inlineProse(token))) {
        if (node.type !== SentenceSplitterSyntax.Sentence) continue;
        const text = node.raw.trim();
        if (text.length > 0) sentences.push(text);
      }
    }
  }
  return sentences;
}

export function pageSentences(body: string): string[] {
  return rawPageSentences(body)
    .map((part) => part.replace(/[.!?…]+$/, '').trim())
    .filter((part) => part.length > 0);
}

// Kept for the test surface; the floor collects every page kind now.
export const aboutSentences = pageSentences;

export function normalizeSentence(sentence: string): string {
  return sentence.toLowerCase().replace(/\p{P}+/gu, ' ').replace(/\s+/g, ' ').trim();
}

// The collected copy surface: every manifest page of every affected site plus
// read-only ledger peers, written to 00-network/copy-evidence.json so the
// verify session can judge collisions the verbatim floor cannot see.
interface CollectedSentence {
  text: string;
  norm: string;
  exempt: boolean;
}

interface CollectedPage {
  slug: string;
  kind: string;
  body: string | null;
  headings: string[];
  section_root_titles: Set<string>;
  heading_sequence: number[];
  opening_paragraph: string;
  client_mentions: string[];
  sentences: CollectedSentence[];
  exempt_sentences: string[];
}

interface CollectedSite {
  site_id: string;
  read_only: boolean;
  pages: CollectedPage[];
}

function readBodyFile(contentDir: string, slug: string): string | null {
  try {
    return parseMarkdownDocument(readFileSync(join(contentDir, 'pages', slug + '.md'), 'utf8')).body;
  } catch {
    return null;
  }
}

// A peer's committed evidence doc, or null on an absent or unparseable file;
// peers are read-only, so unreadable inputs shrink their surface silently.
function peerEvidenceDoc(contentDir: string, slug: string): EvidenceDoc | null {
  const file = join(contentDir, 'evidence', slug + '.json');
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as EvidenceDoc;
  } catch {
    return null;
  }
}

// A sentence is compared as authored unless it matches a mark the page's own
// evidence or the site's own config/structure supplies (plan D5): supplied
// facts, verified quotations, bound factual passages and claims, markdown
// headings and section-root display titles. Disclaimer sentences are marked
// repeats, not exemptions — a shared marked disclaimer still flags.
function collectPageCopy(
  entry: ManifestPage,
  body: string | null,
  evidence: EvidenceDoc | null,
  suppliedFacts: SuppliedFacts | undefined,
  sectionRootTitles: string[],
  pageTitle: string | undefined,
  clientTerms: string[]
): CollectedPage {
  const headings: string[] = [];
  const heading_sequence: number[] = [];
  let opening_paragraph = '';
  const section_root_titles = new Set(sectionRootTitles.map(normalizeSentence).filter((norm) => norm !== ''));
  const marks: string[] = [...sectionRootTitles, ...(pageTitle === undefined ? [] : [pageTitle])];
  if (suppliedFacts !== undefined) {
    marks.push(...[suppliedFacts.author_name, suppliedFacts.narrator_headcount, suppliedFacts.background]
      .filter((value): value is string => typeof value === 'string'));
  }
  if (evidence !== null) {
    if (Array.isArray(evidence.quotations)) marks.push(...evidence.quotations);
    if (Array.isArray(evidence.topic_bindings)) {
      marks.push(...(evidence.topic_bindings as { passage?: unknown }[]).map((b) => b.passage ?? ''));
    }
    if (Array.isArray(evidence.claim_bindings)) {
      marks.push(...evidence.claim_bindings.map((b) => b.claim));
    }
  }
  if (body === null) {
    return { slug: entry.slug, kind: entry.kind, body, headings, section_root_titles, heading_sequence, opening_paragraph, client_mentions: [], sentences: [], exempt_sentences: [] };
  }
  const prose = body.replace(/<footer>[\s\S]*?<\/footer>/g, ' ').replace(/```[\s\S]*?```/g, ' ');
  for (const line of prose.split('\n')) {
    const heading = /^\s{0,3}(#{2,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading !== null) {
      heading_sequence.push(heading[1].length);
      headings.push(heading[2]);
    }
  }
  const exemptNorms = new Set(
    [...marks, ...headings].flatMap(pageSentences).map(normalizeSentence).filter((norm) => norm !== '')
  );
  for (const chunk of prose.split(/\n[ \t]*\n/)) {
    const text = chunk.replace(/^\s*#{1,6}\s.*$/gm, ' ').trim();
    if (text.length > 0) {
      opening_paragraph = text;
      break;
    }
  }
  const sentences = rawPageSentences(body)
    .map((text) => ({ text, norm: normalizeSentence(text) }))
    .filter((sentence) => sentence.norm !== '')
    .map((sentence): CollectedSentence => ({ ...sentence, exempt: exemptNorms.has(sentence.norm) }));
  const lowerTerms = clientTerms.map((term) => term.toLowerCase());
  const client_mentions = sentences
    .map((sentence) => sentence.text)
    .filter((text) => lowerTerms.some((term) => text.toLowerCase().includes(term)));
  const exempt_sentences = [...new Set(sentences.filter((sentence) => sentence.exempt).map((sentence) => sentence.norm))].sort();
  return { slug: entry.slug, kind: entry.kind, body, headings, section_root_titles, heading_sequence, opening_paragraph, client_mentions, sentences, exempt_sentences };
}

function collectAffectedCopy(site: SiteCtx, clientTerms: string[]): CollectedSite {
  const titlesBySlug = new Map(site.sitemap.pages.map((page) => [page.slug, page.display_title]));
  return {
    site_id: site.siteId,
    read_only: false,
    pages: site.manifest.pages.map((entry) =>
      collectPageCopy(entry, siteBody(site, entry.slug)?.body ?? null, evidenceDoc(site, entry.slug), site.suppliedFacts, site.chromeRoots.map((root) => root.display_title), titlesBySlug.get(entry.slug), clientTerms)
    ),
  };
}

// A peer with a missing or unreadable content dir contributes nothing; a peer
// whose manifest, sitemap or a page file fails to parse simply has a smaller
// surface. Nothing under a peer dir is ever written.
function collectPeerCopy(artifactRoot: string, siteId: string, config: SatelliteNetworkConfig, clientTerms: string[]): CollectedSite | null {
  const siteRoot = join(artifactRoot, siteId);
  const contentDir = join(siteRoot, '04-content');
  try {
    readdirSync(contentDir);
  } catch {
    return null;
  }
  let manifest: WeaveManifest | null = null;
  try {
    manifest = JSON.parse(readFileSync(join(contentDir, 'weave-manifest.json'), 'utf8')) as WeaveManifest;
  } catch {
    manifest = null;
  }
  let sitemap: Sitemap | null = null;
  try {
    sitemap = loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'));
  } catch {
    sitemap = null;
  }
  const titlesByPath = new Map((sitemap?.pages ?? []).map((page) => [page.url_path, page.display_title]));
  const titlesBySlug = new Map((sitemap?.pages ?? []).map((page) => [page.slug, page.display_title]));
  const rootTitles = sitemap === null
    ? []
    : sectionRoots(sitemap.pages, sitemap.site_type).map((root) => titlesByPath.get(root.route) ?? root.route);
  const suppliedFacts = normalizeSuppliedFacts(
    (config.sites.find((cfgSite) => cfgSite.site_id === siteId) as { supplied_facts?: SuppliedFacts } | undefined)?.supplied_facts
  );
  return {
    site_id: siteId,
    read_only: true,
    pages: (manifest?.pages ?? []).map((entry) =>
      collectPageCopy(entry, readBodyFile(contentDir, entry.slug), peerEvidenceDoc(contentDir, entry.slug), suppliedFacts, rootTitles, titlesBySlug.get(entry.slug), clientTerms)
    ),
  };
}

// The evidence file the verdict binds: evidence_sha256 covers the serialized
// sites array, so any changed page body stales the bound verdict.
function collectCopyEvidence(artifactRoot: string, sites: SiteCtx[], peerIds: string[], config: SatelliteNetworkConfig, clientName: string, clientHost: string | null): { doc: JsonRecord; collected: CollectedSite[] } {
  const clientTerms = [clientName, ...(clientHost === null ? [] : [clientHost])];
  const collected: CollectedSite[] = [
    ...sites.map((site) => collectAffectedCopy(site, clientTerms)),
    ...peerIds.map((siteId) => collectPeerCopy(artifactRoot, siteId, config, clientTerms))
      .filter((site): site is CollectedSite => site !== null),
  ];
  const serialized = collected.map((site) => ({
    site_id: site.site_id,
    read_only: site.read_only,
    pages: site.pages.map((page) => ({
      slug: page.slug,
      kind: page.kind,
      body_sha256: page.body === null ? null : sha256(page.body),
      headings: page.headings,
      opening_paragraph: page.opening_paragraph,
      client_mentions: page.client_mentions,
      heading_sequence: page.heading_sequence,
      exempt_sentences: page.exempt_sentences,
    })),
  }));
  const doc: JsonRecord = {
    _schema_version: '1.0.0',
    evidence_sha256: sha256(JSON.stringify(serialized)),
    sites: serialized,
  };
  return { doc, collected };
}

// Collect normalized sentences per (site, page), then flag every normalized
// form carried by two or more distinct sites. Peers contribute sentences but
// never receive items; a sentence exempt on one site still flags that site's
// copies when another site carries it unmarked.
function repeatFindings(buckets: Map<string, Bucket>, sites: SiteCtx[], collected: CollectedSite[]): void {
  const occurrences = new Map<string, { sentence: string; bySite: Map<string, Set<string>> }>();
  for (const source of collected) {
    for (const page of source.pages) {
      for (const sentence of page.sentences) {
        if (sentence.exempt) continue;
        let group = occurrences.get(sentence.norm);
        if (group === undefined) {
          group = { sentence: sentence.text, bySite: new Map() };
          occurrences.set(sentence.norm, group);
        }
        let slugs = group.bySite.get(source.site_id);
        if (slugs === undefined) {
          slugs = new Set();
          group.bySite.set(source.site_id, slugs);
        }
        slugs.add(page.slug);
      }
    }
  }

  for (const group of occurrences.values()) {
    if (group.bySite.size < 2) continue;
    for (const site of sites) {
      const slugs = group.bySite.get(site.siteId);
      if (slugs === undefined) continue;
      const others = [...group.bySite.keys()].filter((id) => id !== site.siteId).sort();
      for (const slug of [...slugs].sort()) {
        add(buckets, site, slug, 'cross_site_sentence_repeat', JSON.stringify(group.sentence) + ' also on ' + others.join(', '));
      }
    }
  }
}

// Same floor applied to body headings: every collected heading whose
// normalized text is non-empty and not a section-root title of its own site
// joins the group for that norm; a norm carried by two or more distinct sites
// flags once per carrying affected page.
function headingRepeatFindings(buckets: Map<string, Bucket>, sites: SiteCtx[], collected: CollectedSite[]): void {
  const occurrences = new Map<string, { text: string; bySite: Map<string, Set<string>> }>();
  for (const source of collected) {
    for (const page of source.pages) {
      const seen = new Set<string>();
      for (const heading of page.headings) {
        const norm = normalizeSentence(heading);
        if (norm === '' || page.section_root_titles.has(norm) || seen.has(norm)) continue;
        seen.add(norm);
        let group = occurrences.get(norm);
        if (group === undefined) {
          group = { text: heading, bySite: new Map() };
          occurrences.set(norm, group);
        }
        let slugs = group.bySite.get(source.site_id);
        if (slugs === undefined) {
          slugs = new Set();
          group.bySite.set(source.site_id, slugs);
        }
        slugs.add(page.slug);
      }
    }
  }

  for (const group of occurrences.values()) {
    if (group.bySite.size < 2) continue;
    for (const site of sites) {
      const slugs = group.bySite.get(site.siteId);
      if (slugs === undefined) continue;
      const others = [...group.bySite.keys()].filter((id) => id !== site.siteId).sort();
      for (const slug of [...slugs].sort()) {
        add(buckets, site, slug, 'cross_site_heading_repeat', JSON.stringify(group.text) + ' also on ' + others.join(', '));
      }
    }
  }
}

// ---------- copy verdict ----------

interface CopyVerdictPage {
  site_id: string;
  slug: string;
  passage: string;
  direction?: string;
}

interface CopyVerdict {
  verdict: 'pass' | 'findings';
  bound_evidence_sha256: string;
  findings: { finding: string; pages: CopyVerdictPage[] }[];
}

function isCopyVerdictPage(value: unknown): value is CopyVerdictPage {
  if (typeof value !== 'object' || value === null) return false;
  const page = value as Record<string, unknown>;
  return typeof page.site_id === 'string' && typeof page.slug === 'string' && typeof page.passage === 'string'
    && (page.direction === undefined || typeof page.direction === 'string');
}

// The verdict is a session artifact parsed defensively: any unreadable file
// or wrong shape is INVALID, and anything naming a page the collected
// evidence does not cover is rejected at routing time.
function loadCopyVerdict(file: string): CopyVerdict | null {
  if (!existsSync(file)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw haltErr('COPY_VERDICT_INVALID: ' + file + ': ' + (error instanceof Error ? error.message : String(error)));
  }
  const doc = parsed as Record<string, unknown>;
  const findings = doc.findings;
  const shapeOk =
    (doc.verdict === 'pass' || doc.verdict === 'findings')
    && typeof doc.bound_evidence_sha256 === 'string'
    && Array.isArray(findings)
    && findings.every((entry) => {
      if (typeof entry !== 'object' || entry === null) return false;
      const finding = entry as Record<string, unknown>;
      return typeof finding.finding === 'string' && Array.isArray(finding.pages) && finding.pages.every(isCopyVerdictPage);
    });
  if (!shapeOk) throw haltErr('COPY_VERDICT_INVALID: ' + file + ': wrong shape');
  return {
    verdict: doc.verdict as 'pass' | 'findings',
    bound_evidence_sha256: doc.bound_evidence_sha256 as string,
    findings: findings as CopyVerdict['findings'],
  };
}

// A findings verdict routes a paragraphs repair to every named affected page;
// peer members appear in the item detail but never receive a repair. Members
// absent from the collected evidence make the verdict invalid. Every member
// that receives a repair needs a non-empty direction — the judge's distinct
// target for that page — and the item carries it verbatim beside the
// colliding-passage detail; members receiving no repair need none.
function routeCopyVerdict(buckets: Map<string, Bucket>, sites: SiteCtx[], collected: CollectedSite[], verdict: CopyVerdict): void {
  if (verdict.verdict !== 'findings') return;
  const known = new Set(collected.flatMap((site) => site.pages.map((page) => site.site_id + '/' + page.slug)));
  const sitesById = new Map(sites.map((site) => [site.siteId, site]));
  for (const entry of verdict.findings) {
    const routed: { member: CopyVerdictPage; site: SiteCtx }[] = [];
    for (const member of entry.pages) {
      const unitId = member.site_id + '/' + member.slug;
      if (!known.has(unitId)) throw haltErr('COPY_VERDICT_INVALID: finding names a page absent from the evidence: ' + unitId);
      const site = sitesById.get(member.site_id);
      if (site !== undefined) routed.push({ member, site });
    }
    const directed = routed.map(({ member, site }) => {
      const direction = member.direction;
      if (typeof direction !== 'string' || direction.trim() === '') {
        throw haltErr('COPY_VERDICT_INVALID: finding routes to ' + member.site_id + '/' + member.slug + ' without a direction');
      }
      return { member, site, direction };
    });
    for (const { member, site, direction } of directed) {
      const others = entry.pages.filter((page) => page !== member);
      const detail = JSON.stringify(entry.finding)
        + ': this page ' + JSON.stringify(member.passage)
        + ' collides with '
        + others.map((page) => page.site_id + '/' + page.slug + ' ' + JSON.stringify(page.passage)).join(', ')
        + ' direction: ' + direction;
      add(buckets, site, member.slug, 'cross_site_copy_review', detail);
    }
  }
}

// ---------- repair briefs ----------

// The four voice fields every repair input copies from the persona; the
// signature/banned transition pools and sensory preference never leave the
// persona file.
const voiceFields = (site: SiteCtx): JsonRecord => ({
  tone_of_voice: site.persona.tone_of_voice,
  temperament: site.persona.temperament,
  writing_instructions: site.persona.writing_instructions,
  voice_seed: {
    sentence_length_band: site.persona.voice_seed.sentence_length_band,
    formality: site.persona.voice_seed.formality,
    clause_depth_target: site.persona.voice_seed.clause_depth_target,
  },
});

// Repair brief = the prep brief's copy with the update block refreshed from
// the open cycle's outcomes and pre-repair source bodies under update.sources.
function repairBrief(
  bucket: Bucket,
  site: SiteCtx,
  siteId: string,
  inputs: Inputs,
  cycleIdeas: CycleIdea[] | null,
  cycleId: string | null,
  chromeRepeats: Map<string, ChromeRepeat>
): JsonRecord {
  // Display repair brief: the context the display writer had — identity,
  // the sidecar check's allowlist (site list plus home-page entities, rebuilt
  // by loadDisplayCheckCtx so check and repair can never drift) and geography.
  // Returns before the shared page path: display units never carry update.
  if (bucket.unit_type === 'display') {
    const ctx = loadDisplayCheckCtx(dirname(site.contentDir), site.siteId, inputs.config, inputs.dossier);
    return {
      site_id: siteId,
      editorial_identity: site.editorialIdentity ?? null,
      ...(site.suppliedFacts === undefined ? {} : { supplied_facts: site.suppliedFacts }),
      proper_noun_allowlist: ctx.allowlist,
      provider_context: site.geography,
    };
  }
  // Chrome repair brief: identity, section roots with display titles, and the
  // label constraints are all the repair subroutine needs to rewrite the file.
  // colliding_fields names this site's repeat fields; peer_strings carries the
  // raw peer values so the rewrite stays distinct from every peer.
  if (bucket.unit_type === 'chrome') {
    const repeat = chromeRepeats.get(bucket.unit_id);
    return {
      site_id: siteId,
      editorial_identity: site.editorialIdentity ?? null,
      section_roots: site.chromeRoots,
      label_constraints: { min_words: 1, max_words: 3, max_length: MAX_LABEL_LENGTH },
      colliding_fields: repeat?.colliding_fields ?? [],
      peer_strings: repeat?.peer_strings ?? [],
    };
  }
  const base: JsonRecord = (() => {
    const prep = briefsOf(site).get(bucket.slug);
    if (prep !== undefined) return { ...prep, provider_context: site.geography };
    if (!bucket.page_unit) {
      const title = 'Dilutor choice ' + bucket.slug;
      return {
        _schema_version: '1.0.0',
        site_id: siteId,
        slug: bucket.slug,
        page_kind: 'dilutor_choice',
        url_path: '/',
        title,
        schema_payload_path: '02-schema/schema.json',
        dilutors: [],
        proper_noun_allowlist: buildPageProperNounAllowlist(site.allowlist, title, site.pagesBySlug.get(bucket.slug) ?? {}),
        provider_context: site.geography,
        editorial_identity: site.editorialIdentity,
        ...voiceFields(site),
        ...(site.suppliedFacts === undefined ? {} : { supplied_facts: site.suppliedFacts }),
      };
    }
    const doc = siteBody(site, bucket.slug);
    const fm = doc?.frontmatter ?? {};
    const title = typeof fm.title === 'string' ? fm.title : bucket.slug;
    const kind = typeof fm.kind === 'string' ? fm.kind : 'article';
    // No prep brief to copy: the facts reload from the frozen file.
    const facts = site.topicFacts.get(siteId + '/' + bucket.slug)?.facts;
    return {
      _schema_version: '1.0.0',
      site_id: siteId,
      slug: bucket.slug,
      page_kind: kind,
      url_path: typeof fm.url_path === 'string' ? fm.url_path : '/' + bucket.slug,
      title,
      schema_payload_path: '02-schema/schema.json',
      dilutors: [],
      ...(facts === undefined ? {} : { topic_facts: facts }),
      proper_noun_allowlist: buildPageProperNounAllowlist(site.allowlist, title, site.pagesBySlug.get(bucket.slug) ?? {}, (facts ?? []).map((fact) => fact.publisher)),
      provider_context: site.geography,
      editorial_identity: site.editorialIdentity,
      // Pre-direction sites verify without the file; dilutor_choice units are
      // the only repair input that omits direction by contract.
      ...(site.direction === undefined ? {} : {
        direction: {
          reader_purpose: site.direction.reader_purpose,
          required_facts: site.direction.required_facts,
          section_intents: requireIntentsFor(site.direction, kind),
        },
      }),
      ...voiceFields(site),
      ...(site.suppliedFacts === undefined ? {} : { supplied_facts: site.suppliedFacts }),
    };
  })();

  // The sitemap owns a hub's child list, so a stale prep copy never reaches
  // the repair; non-hub units keep their brief untouched.
  const sitemapPage = site.sitemap.pages.find((page) => page.slug === bucket.slug);
  if (sitemapPage !== undefined && isHubKind(sitemapPage.page_kind)) {
    base.children = sitemapChildren(site.sitemap, sitemapPage.url_path).map((child) => ({
      slug: child.slug,
      title: child.display_title,
      url: child.url_path,
    }));
  }

  // A page repair rebinds facts in its evidence draft, so the brief rides
  // the committed bindings; a prep copy already carries topic_facts.
  if (bucket.page_unit) {
    const bindings = evidenceDoc(site, bucket.slug)?.topic_bindings;
    if (Array.isArray(bindings)) base.topic_bindings = bindings;
  }

  delete base.update;
  if (cycleIdeas === null || cycleId === null) return base;

  let update: JsonRecord;
  if (bucket.page_unit) {
    const pageIdeas = cycleIdeas.flatMap((entry): CycleIdea[] => {
      if (entry.outcome.status === 'rejected') return [];
      if (entry.idea.kind === 'dilutor_refresh') {
        if (entry.outcome.status === 'applied') return (entry.outcome.slugs ?? []).includes(bucket.slug) ? [entry] : [];
        if (entry.outcome.status !== 'pending') return [];
        // A resolved choice projects the pending idea as applied so assembly's
        // swap path runs; brief-side only, the ledger outcome stays pending.
        const resolved = resolveDilutorEntry(site.contentDir, cycleId, entry, (slug) => siteBody(site, slug)?.body ?? null);
        if (resolved.swap !== null && resolved.swap.page_slugs.includes(bucket.slug)) {
          return [{ ...entry, outcome: { status: 'applied', slugs: resolved.swap.page_slugs, dilutor_url: resolved.swap.dilutor_url } }];
        }
        return swapSources(site, entry.idea.replace_url).includes(bucket.slug) ? [entry] : [];
      }
      return ideaSlug(entry) === bucket.slug ? [entry] : [];
    });
    const doc = siteBody(site, bucket.slug);
    update = {
      cycle_id: cycleId,
      ideas: pageIdeas,
      bound_body_sha256: doc === null ? null : sha256(doc.body),
      sources: doc === null ? [] : [{ slug: bucket.slug, body_sha256: sha256(doc.body), body: doc.body }],
    };
  } else {
    const entry = cycleIdeas.find((e) => bucket.unit_id === site.siteId + '/dilutor-choice-' + slugify(cycleId) + '-' + slugify(e.idea.idea_id));
    const sources = entry !== undefined && entry.idea.kind === 'dilutor_refresh'
      ? swapSources(site, entry.idea.replace_url).map((slug) => {
          const doc = siteBody(site, slug);
          return { slug, body_sha256: doc === null ? '' : sha256(doc.body), body: doc === null ? '' : doc.body };
        }).filter((s) => s.body_sha256 !== '')
      : [];
    update = {
      cycle_id: cycleId,
      ideas: entry === undefined ? [] : [entry],
      bound_body_sha256: null,
      sources,
    };
  }
  return { ...base, update };
}

// ---------- main ----------

export async function main(args: string[]): Promise<number> {
  const [networkId, gateHandoffArg] = args;
  if (!networkId || !gateHandoffArg || args.length !== 2) {
    process.stderr.write('usage: verify-network.ts <network_id> <gate_handoff_path>\n');
    return 2;
  }
  const artifactRoot = networkArtifactRoot(networkId);
  const handoffPath = resolveRepoPathField(gateHandoffArg);
  const handoff = readHandoff(handoffPath);
  const { outDir, logPath } = resolveOutDir(handoff);
  const findingsFile = join(outDir, 'findings.json');
  const repairsFile = join(outDir, 'repairs.json');
  const outputDirField = '/seo/satellite-network/' + networkId;

  let verdict: 'pass' | 'fail' | 'halt' = 'pass';
  let haltDetail: string | null = null;
  const buckets = new Map<string, Bucket>();
  const sites: SiteCtx[] = [];
  const cyclesBySite = new Map<string, { cycle_id: string; ideas: CycleIdea[] } | null>();
  const chromeRepeats = new Map<string, ChromeRepeat>();
  // The network dilutor-overlap measure: one row per URL carried by more
  // than the cap sites, with its never-deployed non-keepers that lack a
  // pending repair idea and whether any holds a rejected one instead.
  const overlapRows: { url: string; sites: string[]; nonKeepers: string[]; haltPairs: string[]; widenFit: boolean }[] = [];

  let inputs: Inputs | null = null;
  try {
    inputs = await loadInputs(networkId, artifactRoot);
    const upgradePath = join(artifactRoot, '00-network', 'renderer-upgrade.json');
    const upgrade = existsSync(upgradePath)
      ? (JSON.parse(readFileSync(upgradePath, 'utf8')) as { to_version: string; site_ids: string[] })
      : undefined;
    const affected = affectedSites(inputs.ledger, inputs.config);
    for (const siteId of affected) {
      const site = await loadSite(artifactRoot, siteId, inputs, inputs.config, upgrade);
      sites.push(site);
      let cycle = openCycleSite(inputs.ledger, siteId);
      if (cycle !== null) {
        const applied = await applyDilutorResolutions(networkId, site, cycle.cycle_id, cycle.site.ideas);
        if (applied !== null) {
          inputs.ledger = applied;
          cycle = openCycleSite(inputs.ledger, siteId);
        }
      }
      cyclesBySite.set(siteId, cycle === null ? null : { cycle_id: cycle.cycle_id, ideas: cycle.site.ideas });
      for (const entry of site.manifest.pages) {
        checkPage(buckets, site, entry, inputs);
      }
      const clientHost = urlHost(inputs.dossier.client.website);
      if (clientHost === null) throw haltErr('CLIENT_URL_INVALID: ' + inputs.dossier.client.website);
      authoredClientLinkFindings(buckets, site, clientHost);
      checkChrome(buckets, site);
      checkHomeDisplay(buckets, site, inputs);
      if (cycle !== null) {
        updateFindings(buckets, site, cycle.cycle_id, cycle.site.ideas);
      }
    }
    // Peers are ledger sites outside the affected set; copy and chrome
    // sources are read-only, so nothing under a peer dir is ever written.
    const affectedSet = new Set(affected);
    const peerIds = inputs.ledger.sites
      .map((site) => site.site_id)
      .filter((id) => !affectedSet.has(id));
    const peerChromes = peerIds
      .map((id) => chromeSource(join(artifactRoot, id, '04-content'), id))
      .filter((source): source is { siteId: string; chrome: ChromeJson } => source !== null);
    chromeRepeatFindings(buckets, chromeRepeats, sites, peerChromes);
    // Dilutor overlap measure (K4/K8): carriers are read from every
    // configured site's final dilutors.json, after the per-site loop's
    // applyDilutorResolutions has written its swaps. A site without the file
    // carries nothing; an unreadable one halts through loadDilutors. The
    // halt waits for the copy gate below so repairs always run first.
    const carriersByUrl = new Map<string, Set<string>>();
    const configOrder = inputs.config.sites.map((site) => site.site_id);
    for (const siteId of configOrder) {
      const file = join(artifactRoot, siteId, '04-content', 'dilutors.json');
      if (!existsSync(file)) continue;
      for (const url of dilutorsUrlSet(loadDilutors(file))) {
        let carriers = carriersByUrl.get(url);
        if (carriers === undefined) {
          carriers = new Set();
          carriersByUrl.set(url, carriers);
        }
        carriers.add(siteId);
      }
    }
    const deployed = await deployedSiteIds(networkId, inputs.config, inputs.ledger);
    const pairs = new Map<string, 'pending' | 'rejected'>();
    for (const cycle of (inputs.ledger.update_cycles as UpdateCycle[] | null | undefined) ?? []) {
      for (const site of cycle.sites) {
        if (site.state !== 'open') continue;
        for (const entry of site.ideas) {
          if (entry.idea.kind !== 'dilutor_refresh') continue;
          const key = site.site_id + '\n' + entry.idea.replace_url;
          if (entry.outcome.status === 'pending' || entry.outcome.status === 'rejected') {
            if (pairs.get(key) !== 'pending') pairs.set(key, entry.outcome.status);
          }
        }
      }
    }
    for (const [url, carriers] of carriersByUrl) {
      if (carriers.size <= DILUTOR_MAX_SITES_PER_URL) continue;
      const keepers = new Set(dilutorKeepers(carriers, deployed, configOrder));
      const nonKeepers = configOrder.filter((id) => carriers.has(id) && !keepers.has(id));
      const haltPairs = nonKeepers.filter((id) => !deployed.has(id) && pairs.get(id + '\n' + url) !== 'pending');
      const widenFit = haltPairs.some((id) => pairs.get(id + '\n' + url) === 'rejected');
      overlapRows.push({ url, sites: [...carriers].sort((a, b) => configOrder.indexOf(a) - configOrder.indexOf(b)), nonKeepers, haltPairs, widenFit });
    }
    // No affected site means nothing is accepted this run: the copy gate,
    // evidence write and repair limit all stand down.
    if (sites.length > 0) {
      const clientHost = urlHost(inputs.dossier.client.website);
      const { doc: evidenceDocJson, collected } = collectCopyEvidence(
        artifactRoot,
        sites,
        peerIds,
        inputs.config,
        inputs.dossier.client.name,
        clientHost
      );
      atomicWrite(join(artifactRoot, '00-network', 'copy-evidence.json'), JSON.stringify(evidenceDocJson, null, 2) + '\n');
      repeatFindings(buckets, sites, collected);
      headingRepeatFindings(buckets, sites, collected);
      // The verdict gate blocks acceptance only: a run with findings emits them
      // regardless, so the repair loop never deadlocks on an unwritten verdict.
      const copyVerdict = loadCopyVerdict(join(artifactRoot, '00-network', 'copy-verdict.json'));
      if (copyVerdict === null && buckets.size === 0) throw haltErr('COPY_VERDICT_MISSING: 00-network/copy-verdict.json');
      if (copyVerdict !== null && copyVerdict.bound_evidence_sha256 !== evidenceDocJson.evidence_sha256) {
        throw haltErr('COPY_VERDICT_STALE: bound ' + copyVerdict.bound_evidence_sha256
          + ' but evidence is ' + String(evidenceDocJson.evidence_sha256));
      }
      if (copyVerdict !== null) routeCopyVerdict(buckets, sites, collected, copyVerdict);
    }
    // The overlap halt follows the COPY_VERDICT_MISSING precedent: only when
    // the run produced no other findings, so repairs always run first (K8).
    const haltedPairs = overlapRows.flatMap((row) => row.haltPairs.map((siteId) => ({ row, siteId })));
    if (sites.length > 0 && buckets.size === 0 && haltedPairs.length > 0) {
      const widenFit = haltedPairs.some(({ row }) => row.widenFit);
      throw haltErr(
        'DILUTOR_SITE_OVERLAP: ' +
        haltedPairs.map(({ row, siteId }) => row.url + ' carriers ' + row.sites.join(' ') + ' non-keepers ' + row.nonKeepers.join(' ') + ' uncovered ' + siteId).join('; ') +
        ': remedy: run rebalance-dilutors.ts ' + networkId +
        (widenFit
          ? '; widen fit first — rerun arch-discover-providers finalize/dilutor-fit (preview, judge, freeze); run its network-research citations step first when the citation pool is short'
          : '')
      );
    }
  } catch (error) {
    verdict = 'halt';
    haltDetail = error instanceof Error ? error.message : String(error);
    process.stderr.write(haltDetail + '\n');
  }

  const specRel = (siteId: string, slug: string): string =>
    'seo/satellite-network/' + networkId + '/' + siteId + '/04-content/briefs/repairs/' + slug + '.json';
  // A page repair's evidence draft lands at evidence/<slug>.json; a choice
  // repair's output is the choice file itself (its path).
  const evidenceRel = (bucket: Bucket): string =>
    'seo/satellite-network/' + networkId + '/' +
    (bucket.page_unit ? bucket.site_id + '/04-content/evidence/' + bucket.slug + '.json' : bucket.path);

  if (verdict !== 'halt') {
    for (const bucket of buckets.values()) {
      const unmapped = bucket.items.some((item) => !(item.code in ITEM_KIND));
      if (unmapped) continue;
      const site = sites.find((s) => s.siteId === bucket.site_id) as SiteCtx;
      const cycle = cyclesBySite.get(bucket.site_id) ?? null;
      const brief = repairBrief(
        bucket,
        site,
        bucket.site_id,
        inputs as Inputs,
        cycle === null ? null : effectiveIdeas(inputs.ledger, bucket.site_id),
        cycle === null ? null : cycle.cycle_id,
        chromeRepeats
      );
      atomicWrite(join(artifactRoot, bucket.site_id, '04-content', 'briefs', 'repairs', bucket.slug + '.json'), JSON.stringify(brief, null, 2) + '\n');
    }
  }

  const findings = [...buckets.values()].map((bucket) => {
    const unmapped = bucket.items.find((item) => !(item.code in ITEM_KIND));
    // Display buckets force the display kind: their items reuse shared
    // codes like unknown_proper_noun, which KIND_ORDER would map to a page
    // kind and strand the repair on the wrong subroutine.
    const kind = unmapped !== undefined
      ? unmapped.code
      : bucket.unit_type === 'display'
        ? 'display'
        : KIND_ORDER.find((k) => bucket.items.some((item) => ITEM_KIND[item.code] === k)) as string;
    return {
      unit_id: bucket.unit_id,
      unit_type: bucket.unit_type,
      kind,
      path: bucket.path,
      items: bucket.items.map((item) => item.code + ': ' + item.detail),
      group: bucket.site_id,
      spec_path: specRel(bucket.site_id, bucket.slug),
      evidence_path: evidenceRel(bucket),
    };
  });
  if (verdict !== 'halt') verdict = findings.length > 0 ? 'fail' : 'pass';

  const doc: JsonRecord = {
    route: ROUTE,
    verdict,
    blueprint: BLUEPRINT,
    output_dir: outputDirField,
    units_per_batch: UNITS_PER_BATCH,
    gate_handoff_id: handoff.id,
    findings,
    ...(haltDetail === null ? {} : { detail: haltDetail }),
  };

  if (logPath !== null) {
    const logAbs = resolveRepoPathField(logPath);
    mkdirSync(dirname(logAbs), { recursive: true });
    // Facts frontmatter per the log-facts contract: the gate ran its whole
    // check set, so coverage is complete. Content findings still finish
    // execution; only an operational halt is FAILED.
    writeFileSync(logAbs, [
      '---',
      'skill: ' + SKILL_NAME,
      'result: ' + (verdict === 'halt' ? 'FAILED' : 'DONE'),
      'coverage: complete',
      '---',
      '',
      '# content-verify ' + networkId,
      '',
      '## Summary',
      '',
      'verdict: ' + verdict,
      'pages: ' + sites.reduce((n, s) => n + s.manifest.pages.length, 0),
      'findings: ' + findings.length,
      ...overlapRows.map((row) => 'dilutor_overlap: ' + row.url + ' sites ' + row.sites.join(' ') + ' non-keepers ' + row.nonKeepers.join(' ')),
      ...(haltDetail === null ? [] : ['halt_detail: ' + haltDetail]),
      '',
    ].join('\n'));
  }

  // Emit owns every write rule; on halt the findings doc lives in a temp dir so
  // the gate run directory keeps neither file (AC7.3).
  const tempFindings = verdict === 'halt' ? mkdtempSync(join(tmpdir(), 'verify-findings-')) : null;
  let emitExitCode = 0;
  try {
    const emitFindingsFile = tempFindings === null ? findingsFile : join(tempFindings, 'findings.json');
    atomicWrite(emitFindingsFile, JSON.stringify(doc, null, 2) + '\n');
    emitExitCode = gateRepairsMain(['emit', emitFindingsFile, repairsFile]);
  } finally {
    if (tempFindings !== null) rmSync(tempFindings, { recursive: true, force: true });
  }
  if (emitExitCode !== 0) return emitExitCode;
  return verdict === 'halt' ? 1 : 0;
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => { process.exitCode = code; })
    .catch((error) => {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
      process.exitCode = 1;
    });
}
