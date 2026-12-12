// dilutor-contract.ts: the dilutor eligibility artifact (00-network/
// dilutor-eligibility.json) as one source of truth. The research fit producer
// (arch-discover-providers/scripts/dilutor-fit.ts) and the fresh-plan consumer
// (network-plan.ts) share these functions, so the pages hash and the binding
// axes cannot drift between writer and reader. The artifact binds each planned
// page's judged eligible citation URLs to the config bytes, the fit page set
// (the recorded sitemap pages once the ledger carries a completed network-plan
// entry, the shared preview's drawn pages otherwise) and the frozen citations
// bytes.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { loadJsonArtifact, parseWithSchema } from '../../_shared/libraries/artifact-contract';
import type { DrawPreview, FitPageSource, SiteDrawResult } from '../../_shared/scripts/site-draws';
import {
  listedClientLinkSites,
  placementInputs,
  type AnchorDistribution,
  type FrozenCitation,
  type DilutorsFile,
  type ListedClientLinkSite
} from './link-allocator';
import type { UpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';

export interface FitBinding {
  config_sha256: string;
  pages_sha256: string;
  citations_sha256: string;
}

export interface FitPage {
  site_id: string;
  slug: string;
  display_title: string;
  page_kind: string;
  subject?: string;
  count: number;
}

export interface ClientLinkSite {
  site_id: string;
  about: string;
  anchor_type: 'branded' | 'partial_match';
  placement: 'footer' | 'home';
}

export interface ClientLinkWord {
  site_id: string;
  anchor_text: string;
  reason: string;
}

export interface FitInput {
  binding: FitBinding;
  pages: FitPage[];
  citations: FrozenCitation[];
  // Plan source only: the client name once, and every site whose link words
  // the fit step must choose. A recorded preview carries neither.
  client_name?: string;
  client_link_sites?: ClientLinkSite[];
}

export interface EligibilityPage {
  site_id: string;
  slug: string;
  eligible: string[];
}

export interface FitRecording {
  revision: string;
  captured_at: string;
  command: string;
}

export interface EligibilityFile {
  schema_version: '1.0.0';
  network_id: string;
  generated_at: string;
  binding: FitBinding;
  pages: EligibilityPage[];
  // Optional so a file frozen before client-link words existed still loads
  // on the recorded/live paths; a fresh plan requires it (see planSites).
  client_links?: ClientLinkWord[];
  recording?: FitRecording;
}

// The judgment the fit step writes before --freeze: exactly one entry per
// previewed page, each listing the citation URLs judged eligible for it.
export interface FitJudgments {
  pages: EligibilityPage[];
  client_links?: ClientLinkWord[];
}

export interface ExpectedFit {
  configHash: string;
  pagesHash: string;
  citationsSha256: string;
}

// The site cap (design Q1/K1/K2/K10): a dilutor URL may sit on at most this
// many sites. A site that already carries a URL reuses it freely; only a
// new site admission needs the projected carrier count below the cap.
export const DILUTOR_MAX_SITES_PER_URL = 3;

export interface DilutorTallyInput {
  // Parsed carriers per site; an absent file contributes an empty set and a
  // configured site may be omitted entirely.
  savedFiles: Array<{ site_id: string; urls: ReadonlySet<string> }>;
  // Every pending dilutor_refresh candidate in an open cycle reserves the
  // URL for its site, so independent choices cannot overflow the cap.
  cycles: readonly UpdateCycle[];
  // swap-candidate-reshare D3: keys site_id + '\u0000' + idea_id of open
  // pending dilutor_refresh entries whose lists re-enter the selector; their
  // reservations are omitted so the tally no longer holds their lists.
  omit?: ReadonlySet<string>;
}

export type DilutorTally = Map<string, Set<string>>;

export function admitDilutorUrls(tally: DilutorTally, siteId: string, urls: Iterable<string>): void {
  for (const url of urls) {
    const carriers = tally.get(url);
    if (carriers === undefined) {
      tally.set(url, new Set([siteId]));
    } else {
      carriers.add(siteId);
    }
  }
}

export function projectedDilutorTally(input: DilutorTallyInput): DilutorTally {
  const tally: DilutorTally = new Map();
  for (const file of input.savedFiles) admitDilutorUrls(tally, file.site_id, file.urls);
  for (const cycle of input.cycles) {
    for (const site of cycle.sites) {
      if (site.state !== 'open') continue;
      for (const entry of site.ideas) {
        if (entry.idea.kind !== 'dilutor_refresh' || entry.outcome.status !== 'pending') continue;
        if (input.omit?.has(site.site_id + '\u0000' + entry.idea.idea_id)) continue;
        admitDilutorUrls(tally, site.site_id, entry.idea.candidate_urls);
      }
    }
  }
  return tally;
}

// K1: reuse by a carrier is always allowed; a new admission needs fewer than
// the cap projected carriers.
export function maySiteTakeUrl(tally: DilutorTally, siteId: string, url: string): boolean {
  const carriers = tally.get(url);
  if (carriers === undefined) return true;
  return carriers.has(siteId) || carriers.size < DILUTOR_MAX_SITES_PER_URL;
}

// Deployed carriers first in config order, then never-deployed carriers in
// config order, the first cap entries keep the URL (design K3).
export function dilutorKeepers(carriers: Iterable<string>, deployed: ReadonlySet<string>, configOrder: readonly string[]): string[] {
  const carrierSet = new Set(carriers);
  const rank = (siteId: string): number => {
    const index = configOrder.indexOf(siteId);
    return index < 0 ? configOrder.length : index;
  };
  const ordered = [...deployed].filter((siteId) => carrierSet.has(siteId)).sort((a, b) => rank(a) - rank(b));
  const rest = configOrder.filter((siteId) => carrierSet.has(siteId) && !deployed.has(siteId));
  return [...ordered, ...rest].slice(0, DILUTOR_MAX_SITES_PER_URL);
}

export function dilutorsUrlSet(file: DilutorsFile): Set<string> {
  return new Set(file.pages.flatMap((page) => page.dilutors.map((entry) => entry.url)));
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const eligibilitySchemaPath = fileURLToPath(
  new URL('../../arch-discover-providers/schemas/dilutor-eligibility.schema.json', import.meta.url)
);
export const validateEligibility = ajv.compile<EligibilityFile>(
  JSON.parse(readFileSync(eligibilitySchemaPath, 'utf8')) as Record<string, unknown>
);

// Plan D1: the planned pages hash covers each site's drawn pages in config
// order, one canonical definition for the producer and the consumer.
export function pagesHash(sites: SiteDrawResult[]): string {
  return sha256(stableJsonForHash(sites.map((site) => ({
    site_id: site.site_id,
    pages: (site.sitemap?.pages ?? []).map((page) => ({
      slug: page.slug,
      display_title: page.display_title,
      page_kind: page.page_kind
    }))
  })) as never));
}

export function configHash(configRaw: unknown): string {
  return sha256(stableJsonForHash(configRaw as never));
}

function dilutorCount(site: SiteDrawResult, slug: string): number {
  const count = site.dilutor_counts?.[slug];
  if (count === undefined) {
    throw new Error('HALT: DILUTOR_FIT_PREVIEW_FAILED: ' + site.site_id + '/' + slug + ' has no dilutor count');
  }
  return count;
}

interface FitConfigSite {
  site_id: string;
  site_type: string;
  persona_angle?: string;
}

interface FitConfigRaw {
  network_id?: string;
  picker_seed?: string;
  client?: { name?: string };
  anchor_distribution?: AnchorDistribution;
  sites?: FitConfigSite[];
}

// The listed set for a plan-source preview, computed by the allocator's one
// placement/anchor calculation over the drawn sites: off-rank
// branded/partial_match sites, each with its config `persona_angle` as the
// about line. The fresh planner recomputes the same set from its draws.
export function clientLinkSitesForPreview(configRaw: unknown, preview: DrawPreview): ClientLinkSite[] {
  if (preview.update_mode === true) return [];
  const config = configRaw as FitConfigRaw;
  if (config.anchor_distribution === undefined) {
    throw new Error('HALT: DILUTOR_FIT_INVALID: missing anchor_distribution');
  }
  const configSites = config.sites ?? [];
  const inputs = placementInputs(
    configSites.map((site) => ({ site_id: site.site_id, site_type: site.site_type as never })),
    preview.sites
  );
  const aboutBySite = new Map(configSites.map((site) => [site.site_id, site.persona_angle]));
  let listedSites: ListedClientLinkSite[];
  try {
    listedSites = listedClientLinkSites(inputs, config.anchor_distribution, config.picker_seed ?? config.network_id ?? '');
  } catch (error) {
    // An unplaceable mix has no assignment to list from; the fresh planner's
    // own placement step halts ANCHOR_MIX_UNPLACEABLE for it. The preview
    // lists nothing rather than inventing a second halt here.
    if ((error as Error).message.startsWith('HALT: ANCHOR_MIX_UNPLACEABLE')) return [];
    throw error;
  }
  return listedSites.map((site) => {
    const about = aboutBySite.get(site.site_id);
    if (about === undefined || about.trim().length === 0) {
      throw new Error('HALT: DILUTOR_FIT_INVALID: ' + site.site_id + ': missing persona_angle');
    }
    return { ...site, about };
  });
}

// Listed sites whose frozen words are absent or blank (words or reason).
export function missingClientLinkWords(
  listed: readonly { site_id: string }[],
  file: EligibilityFile
): string[] {
  const words = new Map((file.client_links ?? []).map((entry) => [entry.site_id, entry]));
  return listed
    .filter((site) => {
      const entry = words.get(site.site_id);
      return entry === undefined || entry.anchor_text.trim().length === 0 || entry.reason.trim().length === 0;
    })
    .map((site) => site.site_id);
}

// The binding plus every page the fit judges (drawn pages then appended pages,
// per site in config order) and every frozen citation. Plan source also lists
// the client-link words to choose; recorded source carries no list.
export function fitInput(
  configRaw: unknown,
  preview: DrawPreview,
  citations: FrozenCitation[],
  citationsBytes: Buffer,
  pages: FitPageSource = 'plan'
): FitInput {
  const clientName = (configRaw as FitConfigRaw).client?.name;
  return {
    binding: {
      config_sha256: configHash(configRaw),
      pages_sha256: pagesHash(preview.sites),
      citations_sha256: sha256(citationsBytes)
    },
    pages: preview.sites.flatMap((site): FitPage[] =>
      [...(site.sitemap?.pages ?? []), ...(site.appended ?? [])].map((page) => ({
        site_id: site.site_id,
        slug: page.slug,
        display_title: page.display_title,
        page_kind: page.page_kind,
        ...(page.subject === undefined ? {} : { subject: page.subject }),
        count: dilutorCount(site, page.slug)
      }))),
    citations: citations.map((citation) => ({ url: citation.url, title: citation.title })),
    ...(pages === 'plan'
      ? {
          ...(clientName === undefined ? {} : { client_name: clientName }),
          client_link_sites: clientLinkSitesForPreview(configRaw, preview)
        }
      : {})
  };
}

export function parseEligibility(value: unknown, file: string): EligibilityFile {
  return parseWithSchema(value, file, 'ELIGIBILITY', validateEligibility);
}

export function loadDilutorEligibility(file: string): EligibilityFile {
  return loadJsonArtifact(file, 'ELIGIBILITY', parseEligibility);
}

export function eligibleBySlug(file: EligibilityFile): Map<string, Set<string>> {
  return new Map(file.pages.map((page) => [page.site_id + '/' + page.slug, new Set(page.eligible)]));
}

export type FitAxis = 'config' | 'citations' | 'pages';

// The first binding axis that disagrees with the values the caller computed,
// in the fixed order config, citations, pages.
export function staleAxis(file: EligibilityFile, expected: ExpectedFit): FitAxis | null {
  const axes: Array<[FitAxis, string, string]> = [
    ['config', file.binding.config_sha256, expected.configHash],
    ['citations', file.binding.citations_sha256, expected.citationsSha256],
    ['pages', file.binding.pages_sha256, expected.pagesHash]
  ];
  const stale = axes.find(([, recorded, actual]) => recorded !== actual);
  return stale === undefined ? null : stale[0];
}

export function assertFitCurrent(file: EligibilityFile, expected: ExpectedFit): void {
  const axis = staleAxis(file, expected);
  if (axis !== null) {
    throw new Error('HALT: PLAN_FIT_STALE: ' + file.network_id + '/dilutor-eligibility.json: ' + axis + ' differs');
  }
}

function assertJudgmentsUsable(judgments: FitJudgments, input: FitInput): void {
  const planned = new Set(input.pages.map((page) => page.site_id + '/' + page.slug));
  const citations = new Set(input.citations.map((citation) => citation.url));
  const judged = new Set<string>();
  for (const page of judgments.pages) {
    const key = page.site_id + '/' + page.slug;
    if (!planned.has(key)) {
      throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + key + ' is not a planned page');
    }
    if (judged.has(key)) {
      throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + key + ' is judged more than once');
    }
    for (const url of page.eligible) {
      if (!citations.has(url)) {
        throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + key + ': ' + url + ' is not a frozen citation');
      }
    }
    judged.add(key);
  }
  const unjudged = input.pages.map((page) => page.site_id + '/' + page.slug).filter((key) => !judged.has(key));
  if (unjudged.length > 0) {
    throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + unjudged[0] + ' has no judgment');
  }
}

// Plan source only (the input carries the listed set): every listed site
// needs judged words and a reason, and no other site may carry words.
// Whitespace-only counts as missing. The words themselves are the model's
// choice; nothing here compares them with each other or the client name.
function assertClientLinksUsable(judgments: FitJudgments, input: FitInput): void {
  const listed = input.client_link_sites;
  if (listed === undefined) return;
  const listedIds = new Set(listed.map((site) => site.site_id));
  const judged = new Set<string>();
  for (const entry of judgments.client_links ?? []) {
    if (!listedIds.has(entry.site_id)) {
      throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + entry.site_id + ' is not a listed client-link site');
    }
    if (judged.has(entry.site_id)) {
      throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + entry.site_id + ' has client-link words judged more than once');
    }
    if (entry.anchor_text.trim().length === 0) {
      throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + entry.site_id + ' has no client link words');
    }
    if (entry.reason.trim().length === 0) {
      throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + entry.site_id + ' has no reason for its client link words');
    }
    judged.add(entry.site_id);
  }
  const missing = listed.find((site) => !judged.has(site.site_id));
  if (missing !== undefined) {
    throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + missing.site_id + ' has no client link words');
  }
}

// Exact page coverage and every eligible URL inside the frozen citations, then
// the schema. A page may carry fewer eligible URLs than its drawn count: the
// shortage is the allocator's halt, not the freeze's.
export function buildEligibilityFile(
  judgments: FitJudgments,
  input: FitInput,
  now: string,
  networkId: string
): EligibilityFile {
  assertJudgmentsUsable(judgments, input);
  assertClientLinksUsable(judgments, input);
  const judged = new Map(judgments.pages.map((page) => [page.site_id + '/' + page.slug, page]));
  const file: EligibilityFile = {
    schema_version: '1.0.0',
    network_id: networkId,
    generated_at: now,
    binding: input.binding,
    pages: input.pages.map((page) => {
      const entry = judged.get(page.site_id + '/' + page.slug);
      if (entry === undefined) {
        throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + page.site_id + '/' + page.slug + ' has no judgment');
      }
      return { site_id: page.site_id, slug: page.slug, eligible: entry.eligible };
    })
  };
  if (judgments.client_links !== undefined) {
    const words = new Map(judgments.client_links.map((entry) => [entry.site_id, entry]));
    file.client_links = input.client_link_sites === undefined
      ? judgments.client_links
      : input.client_link_sites.map((site) => words.get(site.site_id) as ClientLinkWord);
  }
  if (!validateEligibility(file)) {
    throw new Error('HALT: DILUTOR_FIT_INVALID: ' + ajv.errorsText(validateEligibility.errors));
  }
  return file;
}
