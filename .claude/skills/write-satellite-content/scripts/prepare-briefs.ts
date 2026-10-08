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
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as yaml from 'js-yaml';
import Ajv2020 from 'ajv/dist/2020';
import { repoRoot, rootSpecDir } from '../../../hooks/infrastructure/paths';
import {
  networkArtifactRoot,
  networkControlRoot,
  networkLedgerPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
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
} from '../../../workspaces/seo/satellite-network/lib/pool-paths';

import {
  readNetworkLedger,
  readSatelliteConfig,
  updateNetworkLedger,
  type SatelliteNetworkConfig,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { buildBannedWordFragment } from './banned-word-fragment';
import {
  assertCanonicalPageKind,
  bodyLinks,
  buildPageProperNounAllowlist,
  buildReviewProperNounAllowlist,
  loadProvidersDossier,
  normalizeSuppliedFacts,
  pageBodySha256,
  parseMarkdownDocument,
  type DossierGeography,
  type EditorialIdentity,
  type SuppliedFacts,
} from './content-weaver-contract';
import { buildUpdateBlock, isValidChoiceFile } from './update-units';
import {
  requestIdFor,
  unfinishedUnits,
  unitStatus,
} from '../../_shared/scripts/unit-outcomes';

const UNITS_PER_BATCH = 8;
const PHASE = 'content-writing';
const SKILL = 'write-satellite-batch';
const BLUEPRINT = 'satellite-network-v2';
const SKILL_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const SHARED_SCRIPTS = join(SKILL_DIR, '..', '_shared', 'scripts');
const BANNED_TOKEN_PATH = join(
  SKILL_DIR, '..', 'arch-differentiate-satellite-anatomy', 'data', 'llm-tic-bans.json'
);
const UNIVERSAL_BANS_PATH = join(
  SKILL_DIR, '..', 'arch-define-entity', 'data', 'voice-pools', 'universal-bans.json'
);
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateBriefSchema = ajv.compile(
  JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'page-brief.schema.json'), 'utf8')) as object
);

function halt(code: string, detail: string): never {
  throw new Error('PREP_' + code + ': ' + detail);
}

function readJson<T>(file: string, code: string): T {
  if (!existsSync(file)) halt(code, file + ': missing');
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch (error) {
    halt(code, file + ': ' + (error as Error).message);
  }
}

function atomicWrite(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = file + '.' + process.pid + '.tmp';
  writeFileSync(tmp, content);
  renameSync(tmp, file);
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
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

interface SitemapPage {
  url_path: string;
  slug: string;
  page_kind: string;
  display_title: string;
  subject?: string;
  city?: string;
  geo_scope?: string;
  contact_pair?: { field_profile: string; layout: string };
}

interface SitemapDoc {
  pages: SitemapPage[];
}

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

interface PersonaDoc {
  credentials?: unknown;
  affiliations?: unknown;
  editorial_identity?: EditorialIdentity;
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
  sitemap: SitemapDoc;
  linkPlanBySlug: Map<string, LinkPlanPageEntry>;
  dilutorsBySlug: Map<string, { url: string; title: string }[]>;
  persona: PersonaDoc;
  geography: DossierGeography | null;
  allowlist: string[];
  bannedTokens: string[];
  suppliedFacts: SuppliedFacts | undefined;
  clientUrl: string;
  plannedTopnSlug: string | null;
}

function siteInputs(
  artifactRoot: string,
  siteId: string,
  targetCity: string,
  dossier: ReturnType<typeof loadProvidersDossier>,
  bannedTokens: string[],
  suppliedFacts: SuppliedFacts | undefined
): SiteInputs {
  suppliedFacts = normalizeSuppliedFacts(suppliedFacts);
  const siteRoot = join(artifactRoot, siteId);
  const sitemap = readJson<SitemapDoc>(join(siteRoot, '03-ia', 'sitemap.json'), 'SITEMAP_MISSING');
  const linkPlan = readJson<LinkPlanDoc>(join(siteRoot, '04-content', 'link-plan.json'), 'LINK_PLAN_MISSING');
  const dilutors = readJson<DilutorsDoc>(join(siteRoot, '04-content', 'dilutors.json'), 'DILUTORS_MISSING');
  const persona = readJson<PersonaDoc>(join(siteRoot, '01-persona', 'persona.json'), 'PERSONA_MISSING');
  const geography = dossier.geographies.find((g) => g.target_city === targetCity) ?? null;
  const authorName = suppliedFacts?.author_name?.trim();
  const allowlist = geography === null
    ? [dossier.client.name, targetCity, ...(authorName === undefined || authorName.length === 0 ? [] : [authorName])].sort()
    : buildReviewProperNounAllowlist(geography, persona, suppliedFacts);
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
    geography,
    allowlist,
    bannedTokens,
    suppliedFacts,
    clientUrl: linkPlan.client_url ?? dossier.client.website,
    plannedTopnSlug: typeof linkPlan.planned_topn_slug === 'string'
      ? linkPlan.planned_topn_slug
      : (typeof linkPlan.rank_topn_slug === 'string' ? linkPlan.rank_topn_slug : null),
  };
}

interface BriefFields {
  slug: string;
  page_kind: string;
  url_path: string;
  title: string;
  subject?: string;
}

function fallbackFields(inputs: SiteInputs, slug: string, title: string, pageKind: string, subject?: string): BriefFields {
  return { slug, page_kind: pageKind, url_path: '/' + slug, title, ...(subject === undefined ? {} : { subject }) };
}

function sitemapFields(inputs: SiteInputs, slug: string): BriefFields {
  const page = inputs.sitemap.pages.find((p) => p.slug === slug);
  if (!page) halt('SITEMAP_PAGE_MISSING', slug);
  return {
    slug,
    page_kind: page.page_kind,
    url_path: page.url_path,
    title: page.display_title,
    ...(page.subject === undefined ? {} : { subject: page.subject }),
  };
}

interface BriefClientLink {
  url: string;
  anchor_type: string;
  anchor_text: string;
  position: 'body';
}

// Briefs carry a client link only for body placements (home homepage, rank
// top-N page); footer-site links belong to the renderer and a missing plan
// entry means no link.
function clientLinkFor(inputs: SiteInputs, slug: string): BriefClientLink | null {
  const link = inputs.linkPlanBySlug.get(slug)?.client_link;
  if (link === undefined || link.position !== 'body') {
    return null;
  }
  return {
    url: link.url,
    anchor_type: link.anchor_type,
    anchor_text: link.anchor_text,
    position: 'body',
  };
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
}

function pageExists(siteRootAbs: string, slug: string): boolean {
  return existsSync(join(siteRootAbs, '04-content', 'pages', slug + '.md'));
}

function pageHash(siteRootAbs: string, slug: string): string {
  return pageBodySha256(join(siteRootAbs, '04-content', 'pages', slug + '.md'));
}

function manifestSlugs(siteRootAbs: string): Set<string> {
  const file = join(siteRootAbs, '04-content', 'weave-manifest.json');
  if (!existsSync(file)) return new Set();
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as WeaveManifestDoc;
  return new Set((manifest.pages ?? []).map((p) => p.slug));
}

function sitemapSlugs(inputs: SiteInputs): Set<string> {
  return new Set(inputs.sitemap.pages.map((p) => p.slug));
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
  inputs: SiteInputs,
  cycleId: string,
  ideas: CycleIdea[]
): SiteResolution {
  const siteRootAbs = join(artifactRoot, siteId);
  const manifest = manifestSlugs(siteRootAbs);
  const sitemap = sitemapSlugs(inputs);
  const out: SiteResolution = { units: [], briefs: [], rejections: [], plannedSlugs: [], choiceDeletes: [] };

  const pending = ideas.filter((entry) => entry.outcome.status === 'pending');
  const nonRejected = ideas.filter((entry) => entry.outcome.status !== 'rejected');

  // Page ideas grouped by slug; dilutor ideas handled separately.
  const pageIdeas = new Map<string, CycleIdea[]>();
  for (const entry of nonRejected) {
    const idea = entry.idea;
    if (idea.kind === 'dilutor_refresh') continue;
    const slug = idea.kind === 'new_article' ? (entry.planned_slug ?? idea.slug) : idea.slug;
    if (!slug) halt('PREP_SITEMAP_PAGE_MISSING', idea.idea_id);
    pageIdeas.set(slug, [...(pageIdeas.get(slug) ?? []), entry]);
  }

  // Resolve each pending idea before emitting; rejections are recorded, never halting.
  const rejected = new Set<string>();
  for (const entry of pending) {
    const idea = entry.idea;
    if (idea.kind === 'dilutor_refresh') continue;
    const slug = idea.kind === 'new_article' ? (entry.planned_slug ?? idea.slug) : idea.slug;
    if (!slug) halt('PREP_SITEMAP_PAGE_MISSING', idea.idea_id);
    const evidence = evidenceFor(siteRootAbs, slug);
    if (evidencedIds(evidence, cycleId).has(idea.idea_id)) continue;
    if (idea.kind === 'new_article') {
      if (entry.planned_slug === null) {
        if (sitemap.has(slug) || manifest.has(slug) || pageExists(siteRootAbs, slug)) {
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
    if (idea.kind === 'internal_link' && !sitemap.has(idea.target_slug)) {
      rejected.add(idea.idea_id);
      out.rejections.push({ ideaId: idea.idea_id, reason: 'SOURCE_MISSING', detail: 'internal_link target ' + idea.target_slug + ' not in sitemap' });
      continue;
    }
  }

  for (const [slug, entries] of [...pageIdeas.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const live = entries.filter((entry) => !rejected.has(entry.idea.idea_id) && entry.outcome.status !== 'rejected');
    if (live.length === 0) continue;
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
        ? fallbackFields(inputs, slug, (pendingForSlug[0].idea as { title?: string }).title ?? slug, (pendingForSlug[0].idea as { page_kind?: string }).page_kind ?? 'article', (pendingForSlug[0].idea as { subject?: string }).subject)
        : sitemapFields(inputs, slug);
    const unit = unitFor(siteId, slug, fields.page_kind, networkRel, exists);
    out.units.push(unit);
    out.briefs.push({
      unit,
      fields,
      update: {
        ...buildUpdateBlock(
          cycleId,
          unitIdeas.map((entry) => ({ idea: entry.idea, outcome: entry.outcome, planned_slug: entry.planned_slug })),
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
    const sources = (manifest.size > 0 ? [...manifest] : [])
      .filter((slug) => pageExists(siteRootAbs, slug))
      .sort()
      .filter((slug) => {
        const body = parseMarkdownDocument(readFileSync(join(siteRootAbs, '04-content', 'pages', slug + '.md'), 'utf8')).body;
        return bodyLinks(body).some((link) => link.target_url === idea.replace_url);
      });
    if (sources.length === 0) {
      out.rejections.push({ ideaId: idea.idea_id, reason: 'SOURCE_MISSING', detail: 'no current body links ' + idea.replace_url });
      continue;
    }
    const choiceRel = siteId + '/04-content/update-choices/' + cycleId + '/' + idea.idea_id + '.json';
    const choiceAbs = join(artifactRoot, choiceRel);
    if (existsSync(choiceAbs)) {
      const choice = JSON.parse(readFileSync(choiceAbs, 'utf8')) as unknown;
      const valid = isValidChoiceFile(
        choice,
        { cycle_id: cycleId, idea_id: idea.idea_id, candidate_urls: idea.candidate_urls },
        (slug) => (pageExists(siteRootAbs, slug) ? pageHash(siteRootAbs, slug) : null)
      );
      if (valid) continue;
      out.choiceDeletes.push(choiceAbs);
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
      fields: { slug, page_kind: 'dilutor_choice', url_path: '/', title: 'Dilutor choice ' + idea.idea_id },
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

// ---------- smell gate ----------

function smellGate(artifactRoot: string, sites: string[], siteGeos: Map<string, { city: string; region: string; country: string }>, providersPath: string): void {
  const stage = mkdtempSync(join(tmpdir(), 'prep-smell-'));
  try {
    const seen = new Set<string>();
    const failures: string[] = [];
    for (const siteId of sites) {
      const geo = siteGeos.get(siteId);
      if (!geo) continue;
      const key = geo.city + '|' + geo.region + '|' + geo.country;
      if (seen.has(key)) continue;
      seen.add(key);
      const poolPaths = networkPoolPaths(artifactRoot, geo);
      const pathsFile = join(stage, 'pool-paths-' + seen.size + '.json');
      writeFileSync(pathsFile, JSON.stringify(poolPaths));
      const res = Bun.spawnSync({
        cmd: [process.execPath, join(SHARED_SCRIPTS, 'pool-smell.ts'), pathsFile, providersPath],
        stdout: 'pipe',
        stderr: 'pipe',
      });
      const out = res.stdout.toString() + res.stderr.toString();
      failures.push(...out.split('\n').filter((line) => line.startsWith('POOL_SMELL_FAILED')));
      if (res.exitCode !== 0 && res.exitCode !== 1) {
        halt('POOL_SMELL_FAILED', 'pool-smell.ts exit ' + String(res.exitCode) + ': ' + out.trim());
      }
    }
    if (failures.length > 0) {
      process.stderr.write(failures.join('\n') + '\n');
      process.exit(1);
    }
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

// Runs batch-lane fit on the staged candidate assignments the same way
// create is spawned below. A context-over-limit refusal names the batch to
// split: units in one batch share a group, so bisecting it keeps that
// invariant; rewrite the candidate file with renumbered ids and re-check.
// unit-over-limit, handoff-over-limit, line-over-page and every other failure
// remove the candidate, print stderr verbatim and exit like a create refusal;
// 32 refusals without a clean fit is the hard cap.
const FIT_REGROUP_CAP = 32;

function fitRegroup(opts: {
  cmd: string[];
  cwd: string;
  batches: { batch_id: number; unit_ids: string[] }[];
  assignmentsPath: string;
}): { batch_id: number; unit_ids: string[] }[] {
  let batches = opts.batches;
  for (let refusal = 1; ; refusal++) {
    const res = Bun.spawnSync({ cmd: opts.cmd, cwd: opts.cwd, stdout: 'pipe', stderr: 'pipe' });
    if (res.exitCode === 0) return batches;
    const err = res.stderr.toString();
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
    process.exit(1);
  }
}

// ---------- main ----------

async function main(): Promise<void> {
  const networkId = process.argv[2];
  if (!networkId || process.argv.length !== 3) {
    process.stderr.write('usage: prepare-briefs.ts <network_id>\n');
    process.exit(2);
  }
  const root = repoRoot();
  const artifactRoot = networkArtifactRoot(networkId);
  const controlRoot = networkControlRoot(networkId);
  const relBase = 'seo/satellite-network/' + networkId;

  const config: SatelliteNetworkConfig = await readSatelliteConfig(networkId);
  const ledger = await readNetworkLedger(networkId);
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

  // Smell gate runs before any write.
  const providersPath = join(artifactRoot, '00-network', 'providers.json');
  smellGate(artifactRoot, affected, siteGeos, providersPath);

  const dossier = loadProvidersDossier(providersPath);
  const bannedTokens = buildBannedWordFragment(BANNED_TOKEN_PATH, UNIVERSAL_BANS_PATH).tokens;

  const units: ManifestUnit[] = [];
  const briefWrites: { absPath: string; content: string }[] = [];
  const ledgerOps: { siteId: string; rejections: { ideaId: string; reason: RejectReason; detail: string }[]; plannedSlugs: { ideaId: string; slug: string }[] }[] = [];
  const choiceDeletes: string[] = [];

  for (const siteId of affected) {
    const geo = siteGeos.get(siteId);
    if (!geo) continue;
    const siteRootAbs = join(artifactRoot, siteId);
    const inputs = siteInputs(artifactRoot, siteId, geo.city, dossier, bannedTokens, geo.suppliedFacts);
    const cycle = openCycleSite(ledger, siteId);

    if (cycle === null) {
      for (const page of inputs.sitemap.pages) {
        assertCanonicalPageKind(page.page_kind);
        const unit = unitFor(siteId, page.slug, page.page_kind, relBase, false);
        units.push(unit);
        briefWrites.push({
          absPath: join(siteRootAbs, '04-content', 'briefs', page.slug + '.json'),
          content: briefJson(siteId, inputs, sitemapFields(inputs, page.slug), null),
        });
      }
      continue;
    }

    const resolution = resolveSiteIdeas(artifactRoot, siteId, relBase, inputs, cycle.cycle_id, cycle.site.ideas);

    units.push(...resolution.units);
    for (const brief of resolution.briefs) {
      const slugPart = brief.unit.spec_path.split('/').pop() as string;
      briefWrites.push({
        absPath: join(siteRootAbs, '04-content', 'briefs', slugPart),
        content: briefJson(siteId, inputs, brief.fields, brief.update),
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
      briefWrites,
      ledgerOps,
      choiceDeletes,
    }))
    .digest('hex');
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
  // The request manifest is the request_id carrier handed to fit/create: its
  // units always render 'pending' so the fingerprint survives completion
  // bookkeeping (status lives only in the canonical manifest).
  const requestManifestPath = join(artifactRoot, '_request-manifest.yaml');
  atomicWrite(requestManifestPath, renderManifest(requestUnits, updatedLine, relBase, () => 'pending'));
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
    return;
  }

  const round = nextRound(handoffsRoot);
  const roundDir = join(handoffsRoot, 'round-' + round);
  mkdirSync(roundDir, { recursive: true });
  const objectivePath = join(roundDir, 'objective.md');
  writeFileSync(objectivePath, 'Write each unit body and evidence draft per its spec_path brief, then run assemble-page.ts for page units.\n');
  const logDir = join(rootSpecDir(), 'writing', 'logs', SKILL);

  batches = fitRegroup({
    cmd: [
      process.execPath,
      join(SHARED_SCRIPTS, 'batch-lane.ts'), 'fit',
      requestManifestPath,
      candidatePath,
      SKILL,
      '--objective', objectivePath,
      '--log-dir', logDir,
      '--phase', PHASE,
      '--id-prefix', 'content-' + networkId,
      '--round', String(round),
    ],
    cwd: root,
    batches,
    assignmentsPath: candidatePath,
  });
  renameSync(candidatePath, assignmentsPath);

  const res = Bun.spawnSync({
    cmd: [
      process.execPath,
      join(SHARED_SCRIPTS, 'batch-lane.ts'), 'create',
      requestManifestPath,
      assignmentsPath,
      roundDir,
      'content-' + networkId,
      String(round),
      objectivePath,
      logDir,
      PHASE,
      SKILL,
    ],
    cwd: root,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const out = res.stdout.toString();
  const err = res.stderr.toString();
  if (res.exitCode !== 0) {
    process.stderr.write(err);
    process.exit(1);
  }
  process.stdout.write(out);
}

function briefJson(
  siteId: string,
  inputs: SiteInputs,
  fields: BriefFields,
  update: Record<string, unknown> | null
): string {
  const clientLink = clientLinkFor(inputs, fields.slug);
  const sitemapPage = inputs.sitemap.pages.find((p) => p.slug === fields.slug);
  const brief: Record<string, unknown> = {
    _schema_version: '1.0.0',
    site_id: siteId,
    slug: fields.slug,
    page_kind: fields.page_kind,
    url_path: fields.url_path,
    title: fields.title,
    ...(fields.subject === undefined ? {} : { subject: fields.subject }),
    schema_payload_path: '02-schema/schema.json',
    dilutors: inputs.dilutorsBySlug.get(fields.slug) ?? [],
    proper_noun_allowlist: buildPageProperNounAllowlist(inputs.allowlist, fields.title, sitemapPage ?? {}),
    banned_tokens: inputs.bannedTokens,
    provider_context: inputs.geography,
    client_url: inputs.clientUrl,
    planned_topn_slug: inputs.plannedTopnSlug,
    editorial_identity: inputs.persona.editorial_identity,
    ...(fields.page_kind === 'contact' && sitemapPage?.contact_pair !== undefined
      ? { contact_pair: sitemapPage.contact_pair }
      : {}),
    ...(inputs.suppliedFacts === undefined ? {} : { supplied_facts: inputs.suppliedFacts }),
    ...(clientLink === null ? {} : { client_link: clientLink }),
    ...(update === null ? {} : { update }),
  };
  if (!validateBriefSchema(brief)) {
    const err = validateBriefSchema.errors?.[0];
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
  main().catch((error) => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
    process.exit(1);
  });
}
