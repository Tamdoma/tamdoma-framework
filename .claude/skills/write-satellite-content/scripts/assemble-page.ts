#!/usr/bin/env bun
// assemble-page.ts <brief_path> <body_path>
//
// Turns a session-written body plus its evidence draft into the final page:
// SOURCE_CHANGED guard, proper-noun scan, client-link
// injection via content-weaver-contract, writer-link and claim-binding checks
// on the final body, front matter, then page plus evidence writes through
// temp files and renames. Any finding exits 1 with
// "ASSEMBLY_FINDING <kind> <slug> paragraph-<N> <detail>" lines (paragraph-0
// scopes the whole page) and writes nothing. A clean run exits 0 printing
// "ASSEMBLY_OK <slug> <body_sha256>".
//
// Layout by convention from the brief path:
//   <site>/04-content/briefs/<slug>.json   the brief
//   <site>/04-content/pages/<slug>.md      the final page
//   <site>/04-content/evidence/<slug>.json the evidence draft and final evidence
//
// The script never generates prose and never writes link-plan.json or
// dilutors.json. The session body carries dilutor links as writer-written
// Markdown; assembly validates them via assertClaimBindings (exactly once,
// nonempty non-URL anchors, no unplanned outbound targets) and binds every
// dossier number through the draft's claim_bindings. Swap-repair mode triggers
// when brief.update.ideas carries a dilutor_refresh idea with an applied
// outcome: the body is the published Markdown after repair, injection is
// skipped, and the swap counts plus judgments are re-checked.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import {
  assertCanonicalPageKind,
  assertClaimBindings,
  assertTopicBindings,
  BODY_LINK_SENTINEL,
  bodyLinks,
  buildPageProperNounAllowlist,
  buildReviewProperNounAllowlist,
  effectiveClientAnchor,
  injectClientLink,
  isReviewPageKind,
  parseMarkdownDocument,
  parseRanking,
  pageBodySha256,
  runReviewPageChecks,
  serializeMarkdownDocument,
  sha256,
  linkRouteFindings,
  unknownProperNoun,
  type AnchorJudgment,
  type ClaimBinding,
  type Dilutor,
  type DossierGeography,
  type LinkPlanPage,
  type Refusal,
  type TopicBinding,
} from './content-weaver-contract';
import { checkRankedList, type RankedWindow } from '../../_shared/libraries/ranked-window';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { FINDING_RECORDS, parseEmittedCode, type RepairableCode, type RepairKind } from './finding-records';
import { readPlanCitations } from '../../_shared/scripts/site-draws';
import { networkConfigPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { siteRegionNames } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { type SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { findBodyH1s, findBodyHeadings } from '../../../shared/satellite-markdown/body-h1';
import { type TopicFact } from '../../arch-discover-providers/scripts/topic-facts';

// Re-exported for home-display and verify-network, which imported the local
// copy deleted for the shared scan.
export { unknownProperNoun };

const SKILL_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
const ajv = addFormats(new Ajv2020({ allErrors: true, strict: false }));
const validateBriefSchema = ajv.compile(
  JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'page-brief.schema.json'), 'utf8')) as object
);
const validateEvidenceSchema = ajv.compile(
  JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'page-evidence.schema.json'), 'utf8')) as object
);
const validateFrontmatterSchema = ajv.compile(
  JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'page-frontmatter.schema.json'), 'utf8')) as object
);
const manifestSchema = JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'weave-manifest.schema.json'), 'utf8')) as { $defs: Record<string, unknown> };
const validateManifestPageSchema = ajv.compile({ ...(manifestSchema.$defs.page as object), $defs: manifestSchema.$defs });
const validateManifestSchema = ajv.compile(manifestSchema as object);

// Non-review pages have no dossier requirement, so when the brief carries a
// null provider_context the claim-binding validator runs against this empty
// geography: bindings reference nothing and the dossier-number set is empty,
// while the link-shape checks still apply. When provider_context is populated
// (prep fills it for every page on a review site), the validator uses it and
// dossier-number binding plus provider-link rules apply to non-review pages
// too; verify-network passes the same fallback as site.geography ?? EMPTY_GEOGRAPHY.
export const EMPTY_GEOGRAPHY: DossierGeography = {
  target_city: '',
  providers: [],
  ranking: { criterion: '', direction: 'desc', evidence: [], order: [] },
};

type JsonRecord = Record<string, unknown>;
type Finding = { kind: RepairKind | 'SOURCE_CHANGED'; paragraph: number; detail: string };

interface ClientLink {
  url: string;
  anchor_type: string;
  anchor_text: string;
  position: 'footer' | 'body';
}

export interface UpdateBlock {
  cycle_id: string;
  ideas: { idea: { kind: string; idea_id: string; replace_url?: string; candidate_urls?: string[] }; outcome: { status: string; slugs?: string[]; dilutor_url?: string | null } }[];
  bound_body_sha256: string | null;
  sources?: { slug: string; body_sha256: string; body: string }[];
}

interface Brief {
  site_id: string;
  slug: string;
  page_kind: string;
  url_path: string;
  title: string;
  schema_payload_path: string;
  client_link?: ClientLink;
  dilutors: Dilutor[];
  proper_noun_allowlist: string[];
  provider_context: DossierGeography | null;
  // The planned client URL regardless of a client_link on this page: claim
  // binding needs the client target even when the page emits no link.
  client_url?: string;
  client_name?: string;
  planned_topn_slug?: string | null;
  ranked_window?: RankedWindow;
  topic_facts?: TopicFact[];
  update?: UpdateBlock;
}

interface EvidenceDraft {
  slug?: string;
  meta_description: string;
  anchor_judgments_body_sha256: string;
  anchor_judgments: AnchorJudgment[];
  claim_bindings: ClaimBinding[];
  topic_bindings?: TopicBinding[];
  applied_ideas: { cycle_id: string; idea_id: string }[];
  session_id?: string;
  tool_use_id?: string;
  client_anchor_text?: string;
  refusals?: Refusal[];
  disclaimer_sentences?: string[];
  disclaimer_body_sha256?: string;
  quotations?: string[];
}

interface ManifestLinkRow {
  kind: string;
  anchor_text: string;
  anchor_type: string;
  target_url: string;
  position: string;
}

interface ManifestPageRow {
  slug: string;
  kind: string;
  generation: { source: string; session_id?: string; tool_use_id?: string; body_sha256: string; brief?: string };
  links: ManifestLinkRow[];
  anchor_judgments_body_sha256: string;
  anchor_judgments: AnchorJudgment[];
}

interface PlacedDilutorUrl {
  site_id: string;
  page_slug: string;
  url: string;
}

interface WeaveManifest {
  _schema_version: string;
  site_id: string;
  placed_dilutor_urls: PlacedDilutorUrl[];
  pages: ManifestPageRow[];
}

function fail(detail: string): never {
  throw new Error('ASSEMBLY_' + detail);
}

function readJson(file: string, label: string): JsonRecord {
  if (!existsSync(file)) fail('INPUT_MISSING: ' + label + ' ' + file);
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as JsonRecord;
  } catch (error) {
    fail('INPUT_INVALID: ' + label + ' ' + file + ': ' + (error as Error).message);
  }
  fail('INPUT_INVALID: ' + label + ' ' + file + ': not an object');
}

function atomicWrite(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = file + '.' + process.pid + '.tmp';
  writeFileSync(tmp, content);
  renameSync(tmp, file);
}

export function paragraphs(body: string): string[] {
  return body.split(/\n[ \t]*\n/).filter((chunk) => chunk.trim().length > 0);
}

// The paragraph index (1-based) of the paragraph containing a link, or 0 when
// the link text is not present verbatim.
function linkParagraph(bodyParas: string[], anchor: string, url: string): number {
  const markdown = '[' + anchor + '](' + url + ')';
  const index = bodyParas.findIndex(
    (para) => para.includes(markdown) || para.includes('href="' + url + '"')
  );
  return index < 0 ? 0 : index + 1;
}

// One context per applied dilutor idea: a multi-swap repair body must clear
// every idea's replace_url, not just the first.
export function swapContexts(update: UpdateBlock | undefined, slug: string): { replaceUrl: string; dilutorUrl: string; sourceBody: string | null }[] {
  if (update === undefined) return [];
  const swaps: { replaceUrl: string; dilutorUrl: string; sourceBody: string | null }[] = [];
  for (const entry of update.ideas) {
    if (entry.idea.kind !== 'dilutor_refresh') continue;
    if (entry.outcome.status !== 'applied' || typeof entry.outcome.dilutor_url !== 'string') continue;
    if (typeof entry.idea.replace_url !== 'string') continue;
    if (entry.outcome.slugs !== undefined && !entry.outcome.slugs.includes(slug)) continue;
    const sources = (update.sources ?? []).filter((source) => source.slug === slug);
    const sourceBody = sources.length > 0 ? sources[0].body : null;
    swaps.push({ replaceUrl: entry.idea.replace_url, dilutorUrl: entry.outcome.dilutor_url, sourceBody });
  }
  return swaps;
}

// 1-based paragraph index of the paragraph containing the URL, or 0.
function urlParagraph(bodyParas: string[], url: string): number {
  const index = bodyParas.findIndex((para) => para.includes(url));
  return index < 0 ? 0 : index + 1;
}

function countTarget(body: string, url: string): number {
  return bodyLinks(body).filter((link) => link.target_url === url).length;
}

// The deterministic source-to-final-body transform: swap-repair bodies are
// already-published Markdown so the session body is the final body; otherwise
// the client link is injected into the planPage-shaped page and
// MULTIPLE_BODY_LINK_HOSTS_EMITTED propagates for the caller to record.
export function finalBodyFor(
  page: LinkPlanPage,
  sessionBody: string,
  swapRepair: boolean,
): { final_body: string; refusal: Refusal | null } {
  if (swapRepair) {
    return { final_body: '\n' + sessionBody.trimStart(), refusal: null };
  }
  const linked = injectClientLink(sessionBody, page);
  return { final_body: '\n' + linked.body.trimStart(), refusal: linked.refusal };
}

function readBriefForBody(briefPath: string, bodyPath: string): Brief {
  if (!existsSync(briefPath)) fail('INPUT_MISSING: brief ' + briefPath);
  if (!existsSync(bodyPath)) fail('INPUT_MISSING: body ' + bodyPath);

  const rawBrief = readJson(briefPath, 'brief');
  if (!validateBriefSchema(rawBrief)) {
    fail('BRIEF_SCHEMA_INVALID: ' + briefPath + ': ' + JSON.stringify(validateBriefSchema.errors));
  }
  const brief = rawBrief as unknown as Brief;
  assertCanonicalPageKind(brief.page_kind);
  return brief;
}

function prepareBodyLink(
  clientLink: ClientLink | undefined,
  draft: Pick<EvidenceDraft, 'client_anchor_text' | 'refusals'>,
): { effectiveLink: ClientLink | undefined; draftRefusals: Refusal[] } {
  const draftRefusals: Refusal[] = Array.isArray(draft.refusals) ? draft.refusals : [];
  const clientLinkRefused: boolean = clientLink !== undefined && draftRefusals.some(
    (refusal) => refusal.planned_target_url === clientLink.url
  );
  const effectiveLink: ClientLink | undefined =
    clientLink !== undefined && clientLink.position === 'body' && !clientLinkRefused
      ? { ...clientLink, anchor_text: effectiveClientAnchor(clientLink, draft.client_anchor_text) }
      : undefined;
  return { effectiveLink, draftRefusals };
}

function printFinalBodyHash(briefPath: string, bodyPath: string, evidencePath: string): number {
  const brief: Brief = readBriefForBody(briefPath, bodyPath);
  const sessionBody: string = readFileSync(bodyPath, 'utf8');
  const draft = readJson(evidencePath, 'evidence draft') as Pick<EvidenceDraft, 'client_anchor_text' | 'refusals'>;
  const { effectiveLink } = prepareBodyLink(brief.client_link, draft);
  const swapRepair: boolean = swapContexts(brief.update, brief.slug).length > 0;
  const { final_body, refusal } = finalBodyFor(planPageFor(brief, effectiveLink), sessionBody, swapRepair);
  if (refusal !== null) fail('NO_NATURAL_HOST: ' + brief.slug + ': ' + refusal.planned_target_url);
  process.stdout.write(JSON.stringify({ final_body, hash: sha256(final_body) }));
  return 0;
}

export function main(args: string[]): number {
  try {
    if (args[0] === 'hash-final-body' && args.length === 4) {
      return printFinalBodyHash(args[1], args[2], args[3]);
    }
    if (args[0] !== 'hash-final-body' && args.length === 2) {
      return assemble(args[0], args[1]);
    }
    process.stderr.write('usage: assemble-page.ts <brief_path> <body_path> | hash-final-body <brief_path> <body_path> <evidence_path>\n');
    return 2;
  } catch (error) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
    return 1;
  }
}

function assemble(briefPath: string, bodyPath: string): number {
  const brief: Brief = readBriefForBody(briefPath, bodyPath);

  // The brief lives under <site>/04-content/briefs/, repairs one level deeper
  // at briefs/repairs/; find the 04-content ancestor either way.
  let contentDir = dirname(briefPath);
  while (basename(contentDir) !== '04-content') {
    const up = dirname(contentDir);
    if (up === contentDir) fail('BRIEF_LAYOUT_INVALID: ' + briefPath);
    contentDir = up;
  }
  // Records beside the site ancestor feed the page allowlist: frozen
  // citations sit at 00-network under the artifact root, and the network
  // config lands under the spec root keyed by the artifact root's name.
  const siteRoot = dirname(contentDir);
  // The sitemap's url_path list is the internal-link route set; a site
  // record without 03-ia contributes no set and skips the check, while a
  // malformed one halts through loadSitemap's own stop.
  const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
  const routes = existsSync(sitemapPath) ? loadSitemap(sitemapPath).pages.map((page) => page.url_path) : null;
  const networkArtifactRoot = dirname(siteRoot);
  const networkId = basename(networkArtifactRoot);
  const citationsPath = join(networkArtifactRoot, '00-network', 'citations.json');
  const citations = existsSync(citationsPath) ? readPlanCitations(citationsPath) : [];
  const configPath = networkConfigPath(networkId);
  const regions = existsSync(configPath)
    ? siteRegionNames(JSON.parse(readFileSync(configPath, 'utf8')) as SatelliteNetworkConfig, brief.site_id)
    : [];
  // The proper-noun allowlist the checkers see: the baked list plus the runs
  // sourced from provider_context (fact claims and the parsed ranking label),
  // so a brief baked before that union existed still passes, plus each topic
  // fact's publisher and the rebuilt page names (dilutor titles, citation
  // publishers for page dilutors, region names). Absent records contribute
  // nothing.
  const topicPublishers = (brief.topic_facts ?? []).map((fact) => fact.publisher);
  const properNounAllowlist = [...new Set([
    ...brief.proper_noun_allowlist,
    ...(brief.provider_context === null ? [] : buildReviewProperNounAllowlist(brief.provider_context, {})),
    ...topicPublishers,
    ...buildPageProperNounAllowlist(brief.proper_noun_allowlist, brief.title, {}, topicPublishers, { dilutors: brief.dilutors, citations, regions }),
  ])];
  const pagePath = join(contentDir, 'pages', brief.slug + '.md');
  const evidencePath = join(contentDir, 'evidence', brief.slug + '.json');
  const sessionBody = readFileSync(bodyPath, 'utf8');
  const slug = brief.slug;
  const findings: Finding[] = [];
  const addFinding = (code: RepairableCode, paragraph: number, detail: string): void => {
    findings.push({ kind: FINDING_RECORDS[code].kind, paragraph, detail: code + (detail === '' ? '' : ': ' + detail) });
  };
  const emitFindings = (): number => {
    for (const finding of findings) {
      process.stdout.write('ASSEMBLY_FINDING ' + finding.kind + ' ' + slug + ' paragraph-' + finding.paragraph + ' ' + finding.detail + '\n');
    }
    return 1;
  };

  // SOURCE_CHANGED guard: a bound hash pins the on-disk page until the page
  // evidence already lists this unit's ideas under the cycle.
  const update = brief.update;
  if (update !== undefined && update.bound_body_sha256 !== null) {
    const draftForGuard = existsSync(evidencePath) ? readJson(evidencePath, 'evidence draft') : null;
    const evidenced = new Set(
      ((draftForGuard?.applied_ideas as { cycle_id: string; idea_id: string }[] | undefined) ?? [])
        .filter((entry) => entry.cycle_id === update.cycle_id)
        .map((entry) => entry.idea_id)
    );
    const allEvidenced = update.ideas.every((entry) => evidenced.has(entry.idea.idea_id));
    if (!allEvidenced) {
      if (!existsSync(pagePath)) {
        findings.push({ kind: 'SOURCE_CHANGED', paragraph: 0, detail: 'bound_body_sha256 is set but no page file exists at ' + pagePath });
      } else {
        const onDisk = pageBodySha256(pagePath);
        if (onDisk !== update.bound_body_sha256) {
          findings.push({ kind: 'SOURCE_CHANGED', paragraph: 0, detail: 'bound=' + update.bound_body_sha256 + ' on_disk=' + onDisk });
        }
      }
    }
  }
  if (findings.length > 0) return emitFindings();

  for (const h1 of findBodyH1s(sessionBody)) {
    addFinding('body_h1', 0, 'body line ' + h1.line + ' ' + h1.text);
  }
  if (findings.length > 0) return emitFindings();

  // Prose scans on the session body, one finding per paragraph; the shared
  // scan skips heading lines itself.
  const sessionParas = paragraphs(sessionBody);
  sessionParas.forEach((para, index) => {
    const noun = unknownProperNoun(para, properNounAllowlist);
    if (noun !== null) {
      addFinding('unknown_proper_noun', index + 1, noun);
    }
  });

  // Evidence draft: must exist and carry meta_description and judgments; the
  // script owns the slug — a draft's own value is ignored and overwritten.
  if (!existsSync(evidencePath)) {
    addFinding('evidence_draft_missing', 0, evidencePath);
    return emitFindings();
  }
  const rawDraft = readJson(evidencePath, 'evidence draft');
  const draft = rawDraft as unknown as EvidenceDraft;
  if (typeof draft.meta_description !== 'string' || draft.meta_description.length === 0) {
    addFinding('meta_description_missing_or_invalid', 0, 'meta_description');
  }
  if (!Array.isArray(draft.anchor_judgments)) {
    addFinding('anchor_judgments_missing', 0, '');
  }
  // A draft that omits claim_bindings binds nothing; a present non-array is
  // malformed input worth naming.
  if (draft.claim_bindings !== undefined && !Array.isArray(draft.claim_bindings)) {
    addFinding('claim_bindings_missing', 0, '');
  }
  if (draft.topic_bindings !== undefined && !Array.isArray(draft.topic_bindings)) {
    addFinding('topic_bindings_missing', 0, '');
  }
  if (typeof draft.anchor_judgments_body_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(draft.anchor_judgments_body_sha256)) {
    addFinding('anchor_judgments_body_sha256_missing', 0, '');
  }
  // Disclaimer marking: each marked sentence must appear verbatim in the
  // session body, and disclaimer_body_sha256 pins the session body the marking
  // was written against. Only marked sentences count; prose alone never
  // implies a disclaimer.
  const disclaimerSentences = Array.isArray(draft.disclaimer_sentences) ? draft.disclaimer_sentences : [];
  disclaimerSentences.forEach((sentence) => {
    if (typeof sentence !== 'string' || !sessionBody.includes(sentence)) {
      addFinding('disclaimer_sentence_absent', 0, String(sentence));
    }
  });
  const disclaimerHash = draft.disclaimer_body_sha256;
  const sessionHash = sha256(sessionBody);
  if ((disclaimerSentences.length > 0 || disclaimerHash !== undefined) && disclaimerHash !== sessionHash) {
    addFinding('disclaimer_body_sha256_mismatch', 0, 'expected ' + sessionHash + ' found ' + String(disclaimerHash));
  }
  if (findings.length > 0) return emitFindings();

  // Client-link injection via the contract helper, skipped for swap-repair
  // bodies which are already-published Markdown. Dilutor links are written by
  // the session itself, so nothing else is injected; the final body as it
  // parses back out of the page file is what every hash and link check runs
  // on. A draft refusal whose planned_target_url is the client-link URL
  // records that the worker already refused this link: skip the body-host
  // requirement and omit the client link instead of emitting a finding. No
  // client link is emitted at all when the brief carries none, and a non-body
  // position resolves to no injection: the writer never appends a footer block.
  const clientUrl = brief.client_link?.url ?? brief.client_url;
  if (clientUrl === undefined) {
    fail('BRIEF_CLIENT_URL_MISSING: ' + slug + ': brief carries neither client_link.url nor client_url');
  }
  const clientLink = brief.client_link;
  const { effectiveLink, draftRefusals } = prepareBodyLink(clientLink, draft);
  const swaps = swapContexts(update, slug);
  const swappedUrl = (url: string): string => swaps.reduce(
    (current: string, swap): string => current === swap.replaceUrl ? swap.dilutorUrl : current,
    url
  );
  let finalBody = '\n' + sessionBody.trimStart();
  let injectionRefusal: Refusal | null | undefined;
  let linkedBody = finalBody;
  try {
    const result = finalBodyFor(planPageFor(brief, effectiveLink), sessionBody, swaps.length > 0);
    injectionRefusal = result.refusal;
    linkedBody = result.final_body;
    if (result.refusal !== null) {
      addFinding('no_natural_host', 0, result.refusal.planned_anchor + ' -> ' + result.refusal.planned_target_url);
    }
    finalBody = result.final_body;
  } catch (error) {
    const message = (error as Error).message;
    if (message.startsWith('MULTIPLE_BODY_LINK_HOSTS_EMITTED')) {
      addFinding('multiple_body_link_hosts', 0, slug);
    } else {
      throw error;
    }
  }
  if (swaps.length === 0) {
    if (effectiveLink === undefined && finalBody.includes(BODY_LINK_SENTINEL)) {
      addFinding('body_link_sentinel_leftover', 0, slug);
    }
    // Every top-N page with a dossier prints a truly-numbered contiguous
    // window of ranking.order; the brief's ranked_window pins the printed
    // run, and on the planned page the client takes its earned rank inside
    // the list or the label-naming methodology sentence when the window
    // excludes it. Checks run on refused-injection bodies too; the client
    // anchor legs stay gated on a placed link, and nothing runs on swap
    // repairs.
    if (brief.page_kind === 'topn_list' && brief.provider_context !== null) {
      const order = brief.provider_context.ranking.order;
      for (const finding of checkRankedList({
        body: linkedBody,
        order,
        label: parseRanking(brief.provider_context.ranking).label,
        window: brief.ranked_window ?? null,
        plannedPage: slug === brief.planned_topn_slug,
        clientLinkExpected: effectiveLink !== undefined && injectionRefusal === null,
        clientUrl,
        // A brief without client_name predates the field: the client is the
        // head of the dossier order, the pre-change invariant.
        clientName: brief.client_name ?? order[0] ?? '',
      })) {
        addFinding(finding.code, 0, finding.detail);
      }
    }
  } else {
    for (const swap of swaps) {
      const sourceBody = swap.sourceBody ?? (existsSync(pagePath) ? parseMarkdownDocument(readFileSync(pagePath, 'utf8')).body : null);
      if (sourceBody === null) {
        addFinding('dilutor_swap_source_missing', 0, 'no pre-repair body for ' + slug);
        continue;
      }
      const replaceCount = countTarget(sourceBody, swap.replaceUrl);
      const newParas = paragraphs(sessionBody);
      bodyLinks(sessionBody)
        .filter((link) => link.target_url === swap.replaceUrl)
        .forEach((link) => {
          addFinding('dilutor_swap_pending', linkParagraph(newParas, link.anchor_text, link.target_url), link.anchor_text + ' -> ' + link.target_url);
        });
      const dilutorCount = countTarget(sessionBody, swap.dilutorUrl);
      // replaceCount === 0 means the pre-repair source already carries the
      // swap: a second repair round would fail the count against its own clean
      // state, so only a nonzero baseline is compared.
      if (replaceCount > 0 && dilutorCount !== replaceCount) {
        addFinding('dilutor_swap_count_mismatch', 0, swap.dilutorUrl + ' links=' + dilutorCount + ' expected=' + replaceCount);
      }
    }
  }
  // Route-exact membership for every internal link: the final body's
  // schemeless targets must be sitemap url_paths byte-for-byte, with the
  // page's own route resolving fragment-only and same-page links.
  const finalParas = paragraphs(finalBody);
  if (routes !== null) {
    const rawPath = brief.url_path;
    const ownRoute = rawPath === '' ? '/' : (rawPath !== '/' && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath);
    for (const row of linkRouteFindings(ownRoute, routes, finalBody)) {
      addFinding('link_target_not_route', urlParagraph(finalParas, row.target), row.target + (row.suggested_route === null ? '' : ' -> ' + row.suggested_route));
    }
  }
  if (findings.length > 0) return emitFindings();
  // Anchor judgments cover the final body; paragraph diagnostics come from the
  // same multiset comparison as validateAnchorJudgments.
  const judgments = draft.anchor_judgments as AnchorJudgment[];
  const finalHash = sha256(finalBody);
  const hashMatches = draft.anchor_judgments_body_sha256 === finalHash;
  if (!hashMatches) {
    addFinding('anchor_judgment_body_mismatch', 0, 'judgments cover ' + draft.anchor_judgments_body_sha256 + ' body hashes to ' + finalHash);
  }
  const linkCounts = new Map<string, number>();
  const linkParas = new Map<string, number[]>();
  for (const link of bodyLinks(finalBody)) {
    const key = link.anchor_text + ' -> ' + link.target_url;
    linkCounts.set(key, (linkCounts.get(key) ?? 0) + 1);
    linkParas.set(key, [...(linkParas.get(key) ?? []), linkParagraph(finalParas, link.anchor_text, link.target_url)]);
  }
  for (const judgment of judgments) {
    const key = judgment.anchor_text + ' -> ' + judgment.target_url;
    const remaining = linkCounts.get(key) ?? 0;
    if (remaining === 0) {
      addFinding('anchor_judgment_unmatched', 0, key);
    } else {
      linkCounts.set(key, remaining - 1);
    }
  }
  for (const [key, count] of linkCounts) {
    const paras = linkParas.get(key) ?? [0];
    for (let index = 0; index < count; index += 1) {
      addFinding('anchor_judgment_missing', paras[index] ?? paras[paras.length - 1] ?? 0, key);
    }
  }
  // A NO verdict does not block: it records an anchor_text_mismatch refusal
  // into the final evidence. One entry per judgment, deduped against refusals
  // the draft already carries.
  const autoRefusals: Refusal[] = judgments
    .filter((judgment) => judgment.verdict === 'NO')
    .filter(
      (judgment) =>
        !draftRefusals.some(
          (refusal) => refusal.planned_anchor === judgment.anchor_text && refusal.planned_target_url === judgment.target_url
        )
    )
    .map((judgment) => ({
      page_slug: slug,
      planned_anchor: judgment.anchor_text,
      planned_position:
        clientLink !== undefined && judgment.target_url === clientLink.url ? clientLink.position : 'body',
      planned_target_url: judgment.target_url,
      reason: 'anchor_text_mismatch' as const,
      candidate_section_excerpt: '',
      probe_response: judgment.rationale,
      weaver_recommended_action: 'Re-run link planning with a topically compatible body-link target.',
    }));

  // Writer-link and claim-binding checks run only once the judged hash covers
  // the body: a stale hash fails first and these checks wait for the next pass
  // (plan D12). Swap repairs substitute each replaced URL with its applied
  // dilutor_url so the post-swap plan is what the checks see.
  if (hashMatches) {
    const finalParasForChecks = paragraphs(finalBody);
    const bindings: ClaimBinding[] = Array.isArray(draft.claim_bindings) ? draft.claim_bindings : [];
    const dilutorUrls = brief.dilutors.map((dilutor) => swappedUrl(dilutor.url));
    const addCheckFinding = (message: string): void => {
      const match = /^([A-Z_]+)(?::\s*(.*))?$/.exec(message);
      const upper = match?.[1] ?? '';
      const parsed = parseEmittedCode((match?.[1] ?? message).toLowerCase());
      if (parsed === null || parsed === 'page_unreadable') throw new Error('unknown check code: ' + upper);
      const detail = match?.[2] ?? '';
      addFinding(parsed, urlParagraph(finalParasForChecks, detail), detail);
    };
    if (isReviewPageKind(brief.page_kind)) {
      // Review-page checks (claim bindings, methodology note); the proper-noun
      // leg already ran per paragraph above.
      if (brief.provider_context === null) {
        addFinding('provider_context_missing', 0, brief.page_kind);
      } else {
        const written = serializeMarkdownDocument({ slug }, finalBody);
        for (const failure of runReviewPageChecks(
          planPageFor(brief, clientLink),
          written,
          {
            geography: brief.provider_context,
            allowlist: properNounAllowlist,
            claim_bindings: bindings,
            dilutor_urls: dilutorUrls,
            client_url: clientUrl,
            client_name: brief.client_name,
            page_slug: slug,
            planned_topn_slug: brief.planned_topn_slug ?? null,
          }
        )) {
          if (failure.reason === 'unknown_proper_noun') continue;
          addCheckFinding(failure.message);
        }
      }
    } else {
      try {
        assertClaimBindings(finalBody, bindings, brief.provider_context ?? EMPTY_GEOGRAPHY, { dilutorUrls, clientUrl, clientName: brief.client_name, pageKind: brief.page_kind, pageSlug: slug, plannedTopnSlug: brief.planned_topn_slug ?? null });
      } catch (error) {
        addCheckFinding((error as Error).message);
      }
    }
    try {
      assertTopicBindings(Array.isArray(draft.topic_bindings) ? draft.topic_bindings : [], brief.topic_facts ?? [], finalBody);
    } catch (error) {
      addCheckFinding((error as Error).message);
    }
  }
  if (findings.length > 0) return emitFindings();

  // Front matter: contract fields from the brief, meta_description from the
  // draft, provenance fields preserved from an existing page.
  const existingFrontmatter = existsSync(pagePath) ? parseMarkdownDocument(readFileSync(pagePath, 'utf8')).frontmatter : {};
  const pick = (key: string, fallback: string): string => {
    const value = existingFrontmatter[key];
    return typeof value === 'string' && value.length > 0 ? value : fallback;
  };
  const urlPath = brief.url_path !== '/' && brief.url_path.endsWith('/') ? brief.url_path.slice(0, -1) : brief.url_path;
  const frontmatter = {
    slug,
    kind: brief.page_kind,
    _schema_version: '2.0.0',
    title: brief.title,
    meta_description: draft.meta_description,
    schema_payload_path: brief.schema_payload_path,
    url_path: urlPath,
    _weaver_seed: pick('_weaver_seed', sha256(brief.site_id + ':' + slug).slice(0, 16)),
    _weaver_skill_version: pick('_weaver_skill_version', '1.0.0'),
    _weave_run_id: pick('_weave_run_id', 'content-batch-' + brief.site_id),
  };
  if (!validateFrontmatterSchema(frontmatter)) {
    fail('FRONTMATTER_SCHEMA_INVALID: ' + JSON.stringify(validateFrontmatterSchema.errors));
  }

  const finalEvidence = {
    ...rawDraft,
    _schema_version: '1.0.0',
    slug,
    claim_bindings: Array.isArray(draft.claim_bindings) ? draft.claim_bindings : [],
    topic_bindings: Array.isArray(draft.topic_bindings) ? draft.topic_bindings : [],
    refusals: [...draftRefusals, ...autoRefusals],
    generation: {
      source: 'session',
      ...(draft.session_id === undefined ? {} : { session_id: draft.session_id }),
      ...(draft.tool_use_id === undefined ? {} : { tool_use_id: draft.tool_use_id }),
      body_sha256: finalHash,
      // The brief this page assembled with, relative to 04-content: repair
      // briefs land at briefs/repairs/<slug>.json and every later consumer
      // (review lane, finalize's printed command, the body binding) must
      // reassemble against this brief, not the page brief.
      brief: relative(contentDir, resolve(briefPath)),
    },
  };
  if (!validateEvidenceSchema(finalEvidence)) {
    fail('EVIDENCE_SCHEMA_INVALID: ' + JSON.stringify(validateEvidenceSchema.errors));
  }
  const finalLinks = bodyLinks(finalBody);
  const manifestEntry: ManifestPageRow = {
    slug,
    kind: brief.page_kind,
    generation: finalEvidence.generation,
    links: [
      ...(effectiveLink === undefined ? [] : [{ kind: 'client', anchor_text: effectiveLink.anchor_text, anchor_type: effectiveLink.anchor_type, target_url: effectiveLink.url, position: effectiveLink.position }]),
      // Manifest anchors record the writer's worded anchor from the final body
      // (D8); a swapped dilutor records its applied URL.
      ...brief.dilutors.map((dilutor) => {
        const url = swappedUrl(dilutor.url);
        return { kind: 'dilutor', anchor_text: finalLinks.find((link) => link.target_url === url)?.anchor_text ?? dilutor.title, anchor_type: 'dilutor', target_url: url, position: 'dilutor' };
      }),
    ],
    anchor_judgments_body_sha256: draft.anchor_judgments_body_sha256,
    anchor_judgments: judgments,
  };
  if (!validateManifestPageSchema(manifestEntry)) {
    fail('MANIFEST_SCHEMA_INVALID: ' + JSON.stringify(validateManifestPageSchema.errors));
  }

  atomicWrite(pagePath, serializeMarkdownDocument(frontmatter, finalBody));
  atomicWrite(evidencePath, JSON.stringify(finalEvidence, null, 2) + '\n');

  // Manifest upsert (D9): a swap repair never reaches finalize, so the page
  // row and placed_dilutor_urls land here in the same shape finalize writes;
  // a missing file seeds an empty doc.
  const manifestPath = join(contentDir, 'weave-manifest.json');
  const priorManifest: WeaveManifest | null = existsSync(manifestPath)
    ? (JSON.parse(readFileSync(manifestPath, 'utf8')) as WeaveManifest)
    : null;
  if (priorManifest !== null && !validateManifestSchema(priorManifest)) {
    fail('MANIFEST_SCHEMA_INVALID: ' + manifestPath + ': ' + JSON.stringify(validateManifestSchema.errors));
  }
  const manifest: WeaveManifest = priorManifest ?? {
    _schema_version: '1.0.0',
    site_id: brief.site_id,
    placed_dilutor_urls: [],
    pages: [],
  };
  const manifestPages = [...manifest.pages.filter((page) => page.slug !== slug), manifestEntry];
  const placedDilutorUrls = manifestPages.flatMap((page) =>
    page.links
      .filter((link) => link.kind === 'dilutor')
      .map((link) => ({
        site_id: manifest.site_id,
        page_slug: page.slug,
        url: link.target_url,
      }))
  );
  const nextManifest: WeaveManifest = { ...manifest, placed_dilutor_urls: placedDilutorUrls, pages: manifestPages };
  if (!validateManifestSchema(nextManifest)) {
    fail('MANIFEST_SCHEMA_INVALID: ' + manifestPath + ': ' + JSON.stringify(validateManifestSchema.errors));
  }
  atomicWrite(manifestPath, JSON.stringify(nextManifest, null, 2) + '\n');
  process.stdout.write('ASSEMBLY_OK ' + slug + ' ' + finalHash + '\n');
  return 0;
}

function planPageFor(brief: Brief, clientLink: ClientLink | undefined): LinkPlanPage {
  return {
    slug: brief.slug,
    page_kind: brief.page_kind,
    ...(clientLink === undefined ? {} : { client_link: clientLink }),
    cross_links: [],
  };
}

if (import.meta.main) {
  process.exitCode = main(process.argv.slice(2));
}
