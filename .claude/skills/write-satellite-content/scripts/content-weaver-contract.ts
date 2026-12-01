import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as yaml from "js-yaml";
import MarkdownIt, { type MarkdownIt as MarkdownItInstance, type StateInline, type Token } from "markdown-it";
import { type TopicFact } from "../../arch-discover-providers/scripts/topic-facts";
import { findBodyHeadings } from "../../../shared/satellite-markdown/body-h1";
import { checkProviderRanking } from "../../_shared/libraries/provider-ranking";

export const BODY_LINK_SENTINEL = "[[BODY_LINK_HOST]]";
export const CANONICAL_PAGE_KINDS = [
  "home",
  "service",
  "service_city",
  "about",
  "contact",
  "blog_post",
  "topn_list",
  "provider_review",
  "comparison",
  "article",
  "topic_hub",
  "question_detail",
  "topic_cluster",
  "geo_cluster",
  "thank_you"
] as const;

export type CanonicalPageKind = typeof CANONICAL_PAGE_KINDS[number];
export type JsonScalar = string | number | boolean | null;
export type JsonValue = JsonScalar | JsonValue[] | { [key: string]: JsonValue };
export type FrontmatterValue = JsonScalar | FrontmatterValue[] | { [key: string]: FrontmatterValue };
export type Frontmatter = { [key: string]: FrontmatterValue };
export type RefusalReason =
  | "no_natural_host"
  | "topic_mismatch"
  | "anchor_text_mismatch"
  | "planned_position_impossible"
  | "deterministic_probe_rejected"
  | "unsourced_number"
  | "unknown_proper_noun";

export type ClientLink = {
  url: string;
  anchor_type: string;
  anchor_text: string;
  position: "footer" | "body";
};

export type LinkPlanPage = {
  slug: string;
  page_kind: string;
  client_link?: ClientLink;
  cross_links: JsonValue[];
};

export type Refusal = {
  page_slug: string;
  planned_anchor: string;
  planned_position: "body" | "footer";
  planned_target_url: string;
  reason: RefusalReason;
  candidate_section_excerpt: string;
  probe_response: string | null;
  weaver_recommended_action: string;
};

export type Dilutor = {
  url: string;
  title: string;
};

export type MarkdownDocument = {
  frontmatter: Frontmatter;
  body: string;
};

export type RefusalPolicy = "halt" | "warn" | "operator_override";
export type RefusalPolicyAction = "continue" | "halt";
export type DriftAxis = "persona" | "sitemap" | "link_plan" | "dilutors" | "model" | "voice_seed_schema";
export const DRIFT_HALT_CODES: Record<DriftAxis, string> = {
  persona: "PERSONA_CONTENT_DRIFT",
  sitemap: "SITEMAP_DRIFT",
  link_plan: "LINK_PLAN_DRIFT",
  dilutors: "DILUTORS_DRIFT",
  model: "WEAVER_MODEL_DRIFT",
  voice_seed_schema: "VOICE_SEED_SCHEMA_DRIFT"
};
export type DriftAcceptance = {
  artifact: DriftAxis;
  old_hash: string;
  new_hash: string;
  reason: string;
};

export function canonicalJson(value: JsonValue): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function derivePageSeed(input: {
  site_id: string;
  page_slug: string;
  sitemap_page_hash: string;
  persona_content_hash: string;
  link_plan_page_hash: string;
  dilutors_page_hash: string;
  weaver_skill_version: string;
  model_id: string;
  network_seed: string;
}): string {
  return sha256([
    input.site_id,
    input.page_slug,
    input.sitemap_page_hash,
    input.persona_content_hash,
    input.link_plan_page_hash,
    input.dilutors_page_hash,
    input.weaver_skill_version,
    input.model_id,
    input.network_seed
  ].join("|"));
}

export function assertCanonicalPageKind(pageKind: string): CanonicalPageKind {
  if ((CANONICAL_PAGE_KINDS as readonly string[]).includes(pageKind)) {
    return pageKind as CanonicalPageKind;
  }
  throw new Error(`PAGE_KIND_ALIAS_REJECTED: ${pageKind}`);
}

export function assertNoCrossLinks(pages: LinkPlanPage[]): void {
  const slugs = pages.filter((page) => page.cross_links.length > 0).map((page) => page.slug);
  if (slugs.length > 0) {
    throw new Error(`CROSS_LINKS_NOT_SUPPORTED_V1: ${slugs.join(",")}`);
  }
}

// Footer placement is renderer-owned (0.2.0 plan site_placement), so the
// writer's only emitted form is the markdown body link.
function clientLinkSource(link: ClientLink): string {
  return `[${link.anchor_text}](${link.url})`;
}

// The writer emits a client link only when the plan page carries a body link;
// a phrased partial anchor comes through link.anchor_text already resolved by
// effectiveClientAnchor.
export function effectiveClientAnchor(link: ClientLink, draftText?: string): string {
  return link.anchor_type === "partial_match" && typeof draftText === "string" && draftText.length > 0
    ? draftText
    : link.anchor_text;
}

// Writer-facing projection: a plan page's client_link carries planner-only
// fields (body_link_planning); briefs receive only the four-field body link
// or none. Fresh object each call — callers must never see the plan row.
export function projectWriterClientLink(link: ClientLink | undefined): { url: string; anchor_type: string; anchor_text: string; position: 'body' } | null {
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

export function injectClientLink(body: string, page: LinkPlanPage): { body: string; refusal: Refusal | null } {
  const link = page.client_link;
  if (link === undefined || link.position !== "body") {
    return { body, refusal: null };
  }

  const sentinelCount = body.split(BODY_LINK_SENTINEL).length - 1;
  if (sentinelCount > 1) {
    throw new Error(`MULTIPLE_BODY_LINK_HOSTS_EMITTED: ${page.slug}`);
  }
  if (sentinelCount === 0) {
    return {
      body,
      refusal: {
        page_slug: page.slug,
        planned_anchor: link.anchor_text,
        planned_position: "body",
        planned_target_url: link.url,
        reason: "no_natural_host",
        candidate_section_excerpt: "",
        probe_response: null,
        weaver_recommended_action: "Re-run link planning with this slug excluded or review the body-link target manually."
      }
    };
  }

  return {
    body: body.replace(BODY_LINK_SENTINEL, clientLinkSource(link)),
    refusal: null
  };
}

export function assertNoDilutorCollision(plannedUrls: string[], ledgerUrls: string[]): void {
  const ledger = new Set(ledgerUrls);
  const collision = plannedUrls.find((url) => ledger.has(url));
  if (collision !== undefined) {
    throw new Error(`DILUTOR_URL_COLLISION: ${collision}`);
  }
}

export function refusalPolicyAction(policy: RefusalPolicy, refusalCount: number): RefusalPolicyAction {
  if (refusalCount === 0 || policy === "warn") {
    return "continue";
  }
  return "halt";
}

// Only planned body links are writer-authored; pages without one (including
// renderer-owned footer placements) are skipped.
function plannedBodyLink(page: LinkPlanPage): ClientLink | null {
  return page.client_link !== undefined && page.client_link.position === "body" ? page.client_link : null;
}

export function assertNoSilentlyDroppedClientLinks(
  linkPlanPages: LinkPlanPage[],
  manifestLinksBySlug: Record<string, Array<{ kind: string }>>,
  refusals: Refusal[]
): void {
  const refusedSlugs = new Set(refusals.map((refusal) => refusal.page_slug));
  const dropped = linkPlanPages
    .filter((page) => plannedBodyLink(page) !== null)
    .filter((page) => !(manifestLinksBySlug[page.slug] ?? []).some((link) => link.kind === "client") && !refusedSlugs.has(page.slug))
    .map((page) => page.slug);
  if (dropped.length > 0) {
    throw new Error(`CLIENT_LINK_SILENTLY_DROPPED: ${dropped.join(",")}`);
  }
}

export function assertClientLinkSourceParity(
  linkPlanPages: LinkPlanPage[],
  emittedSourceBySlug: Record<string, string>,
  refusals: Refusal[],
  draftTextBySlug: Record<string, string> = {}
): void {
  const planned = linkPlanPages.filter((page) => plannedBodyLink(page) !== null);
  const sentinelSlugs = planned
    .filter((page) => emittedSourceBySlug[page.slug]?.includes(BODY_LINK_SENTINEL))
    .map((page) => page.slug);
  if (sentinelSlugs.length > 0) {
    throw new Error(`BODY_LINK_SENTINEL_NOT_REPLACED: ${sentinelSlugs.join(",")}`);
  }

  const refusedSlugs = new Set(refusals.map((refusal) => refusal.page_slug));
  const mismatches = planned
    .filter((page) => {
      const link = plannedBodyLink(page) as ClientLink;
      const emitted = clientLinkSource({ ...link, anchor_text: effectiveClientAnchor(link, draftTextBySlug[page.slug]) });
      return !refusedSlugs.has(page.slug) && !emittedSourceBySlug[page.slug]?.includes(emitted);
    })
    .map((page) => page.slug);
  if (mismatches.length > 0) {
    throw new Error(`CLIENT_LINK_SOURCE_MISMATCH: ${mismatches.join(",")}`);
  }
}

export function detectDrift(
  previous: Record<DriftAxis, string>,
  current: Record<DriftAxis, string>,
  acceptances: DriftAcceptance[]
): string[] {
  return (Object.keys(previous) as DriftAxis[])
    .filter((axis) => previous[axis] !== current[axis])
    .filter((axis) => !acceptances.some((acceptance) => (
      acceptance.artifact === axis
      && acceptance.old_hash === previous[axis]
      && acceptance.new_hash === current[axis]
    )))
    .map((axis) => DRIFT_HALT_CODES[axis]);
}

export function buildDryRunReport(input: {
  site_id: string;
  linkPlanPages: LinkPlanPage[];
  noHostKinds: string[];
  plannedDilutorUrls: string[];
  ledgerUrls: string[];
}): { site_id: string; prose_generated: false; blocking_codes: string[] } {
  const bodyLinkNoHost = input.linkPlanPages.some((page) => page.client_link?.position === "body" && input.noHostKinds.includes(page.page_kind));
  const hasCollision = input.plannedDilutorUrls.some((url) => input.ledgerUrls.includes(url));
  return {
    site_id: input.site_id,
    prose_generated: false,
    blocking_codes: [
      ...(bodyLinkNoHost ? ["BODY_LINK_HOST_INFEASIBLE"] : []),
      ...(hasCollision ? ["DILUTOR_URL_COLLISION"] : [])
    ]
  };
}

export function parseMarkdownDocument(content: string): MarkdownDocument {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  if (lines[0] !== "---") {
    throw new Error("FRONTMATTER_NOT_FOUND");
  }
  const closeIndex = lines.findIndex((line, index) => index > 0 && line === "---");
  if (closeIndex < 0) {
    throw new Error("FRONTMATTER_NOT_CLOSED");
  }
  const rawFrontmatter = lines.slice(1, closeIndex).join("\n");
  const loaded = yaml.load(rawFrontmatter) as Frontmatter;
  return {
    frontmatter: loaded,
    body: lines.slice(closeIndex + 1).join("\n")
  };
}

export function serializeMarkdownDocument(frontmatter: Frontmatter, body: string): string {
  const serialized = yaml.dump(frontmatter, {
    sortKeys: true,
    lineWidth: -1,
    noRefs: true
  }).trimEnd();
  return `---\n${serialized}\n---\n\n${body.trimStart()}`;
}

export function renderRefusals(refusals: Refusal[]): string {
  if (refusals.length === 0) {
    return "";
  }
  return refusals
    .slice()
    .sort((left, right) => left.page_slug.localeCompare(right.page_slug) || left.planned_anchor.localeCompare(right.planned_anchor))
    .map((refusal) => [
      `## ${refusal.page_slug}`,
      "",
      `- Planned anchor: ${refusal.planned_anchor}`,
      `- Planned position: ${refusal.planned_position}`,
      `- Planned target URL: ${refusal.planned_target_url}`,
      `- Reason: ${refusal.reason}`,
      `- Candidate excerpt: ${refusal.candidate_section_excerpt}`,
      `- Probe response: ${refusal.probe_response ?? "not run"}`,
      `- Recommended action: ${refusal.weaver_recommended_action}`
    ].join("\n"))
    .join("\n\n");
}

export function assertRefusalsRenderingMatches(refusals: Refusal[], rendered: string): void {
  const expected = renderRefusals(refusals);
  if (expected !== rendered) {
    throw new Error("REFUSALS_RENDERING_DRIFT");
  }
}

export function probeRefusalFromResponse(page: LinkPlanPage, candidateSectionExcerpt: string, probeResponse: string): Refusal | null {
  if (/^\s*YES\b/i.test(probeResponse) || page.client_link === undefined) {
    return null;
  }
  if (/^\s*NO\b/i.test(probeResponse)) {
    return {
      page_slug: page.slug,
      planned_anchor: page.client_link.anchor_text,
      planned_position: page.client_link.position,
      planned_target_url: page.client_link.url,
      reason: "anchor_text_mismatch",
      candidate_section_excerpt: candidateSectionExcerpt,
      probe_response: probeResponse,
      weaver_recommended_action: "Re-run link planning with a topically compatible body-link target."
    };
  }
  throw new Error(`ANCHOR_PROBE_INVALID_RESPONSE: ${page.slug}`);
}

export type EditorialIdentity = {
  identity_id: string;
  site_reason: string;
  topic_focus: string;
  research_method: string;
  voice: string;
};
export type SuppliedFacts = {
  author_name?: string;
  narrator_headcount?: string;
  background?: string;
};

// Config supplied_facts is all-optional, so {} is legal there but the brief
// schema requires minProperties: 1. Both reader entries normalize {} to absent
// so briefs and repair briefs omit the key instead of carrying an empty object.
export function normalizeSuppliedFacts(facts: SuppliedFacts | undefined): SuppliedFacts | undefined {
  if (facts === undefined || Object.keys(facts).length === 0) {
    return undefined;
  }
  return facts;
}

export function safeIsoTimestamp(isoTimestamp: string): string {
  return isoTimestamp.replace(/:/g, "-");
}

export function nextFailedContentDir(activeContentDir: string, isoTimestamp: string): string {
  const parent = path.dirname(activeContentDir);
  const base = path.join(parent, `04-content.failed.${safeIsoTimestamp(isoTimestamp)}`);
  if (!fs.existsSync(base)) {
    return base;
  }
  for (let counter = 1; ; counter += 1) {
    const candidate = `${base}.${counter}`;
    if (!fs.existsSync(candidate)) {
      return candidate;
    }
  }
}


export type Sourced<T> = { value: T; source_url: string; observed_at: string };
export type ProviderFact = { claim: string; source_url: string; observed_at: string };
export type DossierProvider = {
  name: string;
  website: Sourced<string>;
  city: Sourced<string>;
  google_rating: Sourced<number> | null;
  google_review_count: Sourced<number> | null;
  google_business_profile: Sourced<string> | null;
  facts: ProviderFact[];
};
export type DossierRanking = {
  criterion: string;
  direction: "desc" | "asc";
  evidence: Array<{ provider: string; value: number; source_url: string; observed_at: string }>;
  order: string[];
  label?: string;
};
export type DossierGeography = {
  target_city: string;
  providers: DossierProvider[];
  ranking: DossierRanking;
};
export type ProvidersDossier = {
  _schema_version: "1.0.0";
  network_id: string;
  active: boolean;
  client: { name: string; website: string };
  geographies: DossierGeography[];
};

const OBSERVED_AT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const REVIEW_PAGE_KINDS = new Set<string>(["provider_review", "topn_list", "comparison"]);

function isGbpProfileUrl(value: string): boolean {
  if (/^https:\/\/www\.google\.com\/maps\/place\/\S+/.test(value)) {
    return true;
  }
  if (!/^https:\/\/www\.google\.com\/maps\/search\/\?\S+/.test(value)) {
    return false;
  }
  try {
    const params = new URL(value).searchParams;
    return params.get("api") === "1" && (params.get("query") ?? "").length > 0 && (params.get("query_place_id") ?? "").length > 0;
  } catch {
    return false;
  }
}

export function isReviewPageKind(pageKind: string): boolean {
  return REVIEW_PAGE_KINDS.has(pageKind);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function providersInvalid(cause: string): never {
  throw new Error(`PROVIDERS_SCHEMA_INVALID: ${cause}`);
}

function assertSourcedShape(value: unknown, cause: string): asserts value is { value: unknown; source_url: string; observed_at: string } {
  if (!isRecord(value) || typeof value.source_url !== "string" || typeof value.observed_at !== "string" || !OBSERVED_AT_PATTERN.test(value.observed_at)) {
    providersInvalid(cause);
  }
}

function assertNullableSourcedNumber(value: unknown, cause: string): asserts value is { value: number; source_url: string; observed_at: string } | null {
  if (value === null) {
    return;
  }
  assertSourcedShape(value, cause);
  if (typeof value.value !== "number") {
    providersInvalid(cause);
  }
}

function validateDossierProvider(raw: unknown, cause: string): void {
  if (!isRecord(raw) || typeof raw.name !== "string") {
    providersInvalid(cause);
  }
  assertSourcedShape(raw.website, `${cause} website`);
  if (typeof raw.website.value !== "string") {
    providersInvalid(`${cause} website`);
  }
  assertSourcedShape(raw.city, `${cause} city`);
  if (typeof raw.city.value !== "string") {
    providersInvalid(`${cause} city`);
  }
  assertNullableSourcedNumber(raw.google_rating, `${cause} google_rating`);
  assertNullableSourcedNumber(raw.google_review_count, `${cause} google_review_count`);
  if (raw.google_review_count !== null && !Number.isInteger(raw.google_review_count.value)) {
    providersInvalid(`${cause} google_review_count`);
  }
  const gbp = raw.google_business_profile;
  if (gbp !== null) {
    const providerName = raw.name;
    if (!isRecord(gbp) || typeof gbp.value !== "string" || typeof gbp.source_url !== "string" || typeof gbp.observed_at !== "string" || !OBSERVED_AT_PATTERN.test(gbp.observed_at)) {
      throw new Error(`PROVIDERS_GBP_INVALID: ${providerName}`);
    }
    if (!isGbpProfileUrl(gbp.value)) {
      throw new Error(`PROVIDERS_GBP_INVALID: ${providerName}`);
    }
  }
  if (!Array.isArray(raw.facts)) {
    providersInvalid(`${cause} facts`);
  }
  raw.facts.forEach((fact, index) => {
    if (!isRecord(fact) || typeof fact.claim !== "string" || typeof fact.source_url !== "string" || typeof fact.observed_at !== "string" || !OBSERVED_AT_PATTERN.test(fact.observed_at)) {
      providersInvalid(`${cause} facts[${index}]`);
    }
  });
}

// The label is the writer-facing name of the criterion. A stored label that
// differs from its criterion is a real label and wins trimmed; a missing or
// byte-equal stored label derives: the two Google labels for the Google
// criteria, else the criterion's leading snake_case identifier with spaces.
// A criterion with no identifier head returns null so callers can halt rather
// than print the raw key (#528, #539).
export function deriveRankingLabel(criterion: string, stored?: string): string | null {
  if (stored !== undefined && stored !== criterion) {
    return stored.trim();
  }
  if (criterion === "google_rating") {
    return "Google rating";
  }
  if (criterion === "google_review_count") {
    return "number of Google reviews";
  }
  const head = criterion.match(/^[A-Za-z][A-Za-z0-9_]*/)?.[0].replace(/_/g, " ").trim();
  return head === undefined || head.length === 0 ? null : head;
}

export function parseRanking(ranking: DossierRanking): DossierRanking & { label: string } {
  const derived = deriveRankingLabel(ranking.criterion, ranking.label);
  return { ...ranking, label: derived ?? providersInvalid(`ranking criterion ${ranking.criterion} requires a label`) };
}

function validateDossierRanking(raw: unknown, cause: string, providersPath: string): void {
  if (!isRecord(raw) || typeof raw.criterion !== "string" || (raw.direction !== "desc" && raw.direction !== "asc") || !Array.isArray(raw.evidence) || !Array.isArray(raw.order) || raw.order.some((entry) => typeof entry !== "string")) {
    providersInvalid(cause);
  }
  if (raw.label !== undefined && (typeof raw.label !== "string" || raw.label.trim().length === 0)) {
    providersInvalid(cause);
  }
  if ((raw.label === undefined || raw.label === raw.criterion) && deriveRankingLabel(raw.criterion, raw.label as string | undefined) === null) {
    providersInvalid(`${providersPath}: ${cause} criterion ${raw.criterion} requires a label`);
  }
  raw.evidence.forEach((entry, index) => {
    if (!isRecord(entry) || typeof entry.provider !== "string" || typeof entry.value !== "number" || typeof entry.source_url !== "string" || typeof entry.observed_at !== "string" || !OBSERVED_AT_PATTERN.test(entry.observed_at)) {
      providersInvalid(`${cause} evidence[${index}]`);
    }
  });
}

function validateDossierGeography(raw: unknown, clientName: string, providersPath: string): void {
  const cause = "geography";
  if (!isRecord(raw) || typeof raw.target_city !== "string" || !Array.isArray(raw.providers)) {
    providersInvalid(`${cause} shape`);
  }
  raw.providers.forEach((provider, index) => {
    validateDossierProvider(provider, `geography ${raw.target_city} providers[${index}]`);
  });
  validateDossierRanking(raw.ranking, `geography ${raw.target_city} ranking`, providersPath);
  const geography = raw as unknown as DossierGeography;
  const names = geography.providers.map((provider) => provider.name);
  if (names.filter((name) => name === clientName).length !== 1) {
    providersInvalid(`geography ${geography.target_city} client record`);
  }
  const lowered = names.map((name) => name.toLowerCase());
  if (new Set(lowered).size !== lowered.length) {
    providersInvalid(`geography ${geography.target_city} duplicate provider name`);
  }
  const order = geography.ranking.order;
  if (new Set(order).size !== order.length || order.length !== names.length || !order.every((name) => names.includes(name))) {
    providersInvalid(`geography ${geography.target_city} order is not a duplicate-free permutation`);
  }
  const violation = checkProviderRanking(geography.providers, geography.ranking);
  if (violation !== null) providersInvalid(`geography ${geography.target_city} ${violation}`);
}

export function loadProvidersDossier(providersPath: string): ProvidersDossier {
  if (!fs.existsSync(providersPath)) {
    throw new Error(`MISSING_INPUT: providers_path ${providersPath}`);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(providersPath, "utf8"));
  } catch (error) {
    providersInvalid(`malformed JSON: ${(error as Error).message}`);
  }
  if (!isRecord(raw) || raw._schema_version !== "1.0.0" || typeof raw.network_id !== "string" || typeof raw.active !== "boolean" || !Array.isArray(raw.geographies)) {
    providersInvalid("top-level shape");
  }
  if (!isRecord(raw.client) || typeof raw.client.name !== "string" || typeof raw.client.website !== "string") {
    providersInvalid("client shape");
  }
  if (raw.active === false && raw.geographies.length > 0) {
    providersInvalid("inactive dossier carries geographies");
  }
  if (raw.active === true) {
    for (const geography of raw.geographies) validateDossierGeography(geography, (raw.client as { name: string }).name, providersPath);
  }
  const dossier = raw as unknown as ProvidersDossier;
  for (const geography of dossier.geographies) {
    geography.ranking = parseRanking(geography.ranking);
  }
  return dossier;
}

export function selectGeography(dossier: ProvidersDossier, targetCity: string): DossierGeography {
  const geography = dossier.geographies.find((candidate) => candidate.target_city === targetCity);
  if (geography === undefined) {
    providersInvalid(`no geography for target_city ${targetCity}`);
  }
  return geography;
}

function stripMarkdownLinks(body: string): string {
  return body.replace(/\[[^\]]*\]\([^)]*\)/g, " ");
}



export type ClaimBindingRefKind = "fact" | "google_rating" | "google_review_count" | "ranking_evidence";
export type ClaimBinding = {
  claim: string;
  provider: string;
  dossier_ref: { kind: ClaimBindingRefKind; key: string };
  source_url: string;
  observed_at: string;
};

export type RankItem = { item: number; line: string };

export function rankItems(body: string): RankItem[] {
  return body.split("\n")
    .map((line) => ({ match: line.match(/^(\d+)\.\s/), line }))
    .filter((entry): entry is { match: RegExpMatchArray; line: string } => entry.match !== null)
    .map((entry) => ({ item: Number(entry.match[1]), line: entry.line }));
}

export const CLAIM_BINDING_FAIL_CODES: readonly string[] = [
  "CLAIM_BINDING_MISSING",
  "CLAIM_BINDING_UNKNOWN_FACT",
  "CLAIM_BINDING_WRONG_PROVIDER",
  "PROVIDER_LINK_WRONG_TARGET",
  "PROVIDER_WEBSITE_LINKED",
  "CLIENT_LINK_MISPLACED",
  "DILUTOR_LINK_MISSING",
  "DILUTOR_LINK_DUPLICATE",
  "DILUTOR_ANCHOR_EMPTY",
  "DILUTOR_ANCHOR_IS_URL",
  "OUTBOUND_LINK_UNPLANNED"
];
const CLAIM_BINDING_CODE_SET = new Set<string>(CLAIM_BINDING_FAIL_CODES);

function urlHost(url: string): string | null {
  const match = url.match(/^https?:\/\/([^/]+)/);
  return match === null ? null : match[1].toLowerCase().replace(/^www\./, "");
}

type PageLink = { anchor: string; target: string; proseStart: number; line: string; image: boolean };
type LinkSpan = { start: number; end: number; anchor: string; target: string; image: boolean };

// Page links are read by the repo's Markdown parser, not a regex: `[^)]*`
// stops a destination at its first ')' and truncates URLs with balanced
// parentheses (#289). Inline tokens carry no source map, so the parser's
// link and image rules are wrapped to record each accepted span against the
// inline content string it was parsed from; `state.src` is the same string
// instance as the owning inline token's `content`.
const FOOTER_LINK_PATTERN = /<footer><a href="([^"]*)">([^<]*)<\/a><\/footer>/g;
const LINK_SPANS_KEY = "pageLinkSpans";
type CapturedSpan = { src: string; start: number; end: number };
type InlineRule = (state: StateInline, silent: boolean) => boolean;
type RulerInternals = { __rules__: Array<{ name: string; fn: InlineRule }> };

function createLinkParser(): MarkdownItInstance {
  const md = new MarkdownIt({ html: true, linkify: false });
  // autolink and linkify stay off so a printed address is plain text: the
  // renderer makes no link from it, so no unplanned link reaches a page.
  md.disable("autolink");
  const rules = (md.inline.ruler as unknown as RulerInternals).__rules__;
  for (const name of ["link", "image"]) {
    const rule = rules.find((entry) => entry.name === name) as { name: string; fn: InlineRule };
    const original = rule.fn;
    rule.fn = (state: StateInline, silent: boolean): boolean => {
      const start = state.pos;
      const accepted = original(state, silent);
      if (accepted && !silent) {
        (state.env[LINK_SPANS_KEY] as CapturedSpan[] | undefined)?.push({ src: state.src, start, end: state.pos });
      }
      return accepted;
    };
  }
  return md;
}

const LINK_PARSER = createLinkParser();

// A content offset maps back to a body offset through its content line: a
// content line is always a verbatim substring of its raw line (block prefixes
// are stripped, inner text is not), so the body column is where that line
// first appears at or after the raw line's start.
function contentOffsetToBody(body: string, lineStarts: number[], token: Token, contentOffset: number): number {
  const contentLines = token.content.split("\n");
  let remaining = contentOffset;
  let line = 0;
  while (line < contentLines.length - 1 && remaining > contentLines[line].length) {
    remaining -= contentLines[line].length + 1;
    line += 1;
  }
  const lineStart = lineStarts[(token.map?.[0] ?? 0) + line] ?? body.length;
  const column = body.indexOf(contentLines[line], lineStart);
  return (column === -1 ? lineStart : column) + remaining;
}

// Spans for one inline token: captured link/image spans plus the inline
// `<footer><a href>` form, merged by content offset. The anchor is the
// concatenated child content, the rendered text a reader sees.
function inlineLinkSpans(token: Token, captured: CapturedSpan[], body: string, lineStarts: number[]): LinkSpan[] {
  const events: LinkSpan[] = [];
  const children = token.children ?? [];
  let linkIndex = 0;
  for (let index = 0; index < children.length; index += 1) {
    const child = children[index];
    if (child.type !== "link_open" && child.type !== "image") continue;
    const span = captured[linkIndex];
    linkIndex += 1;
    if (span === undefined) continue;
    let anchor = child.content;
    if (child.type === "link_open") {
      anchor = "";
      for (let inner = index + 1; inner < children.length && children[inner].type !== "link_close"; inner += 1) {
        anchor += children[inner].type === "softbreak" || children[inner].type === "hardbreak" ? "\n" : children[inner].content;
      }
    }
    events.push({
      start: contentOffsetToBody(body, lineStarts, token, span.start),
      end: contentOffsetToBody(body, lineStarts, token, span.end),
      anchor,
      target: String(child.attrGet(child.type === "link_open" ? "href" : "src") ?? ""),
      image: child.type === "image"
    });
  }
  for (const match of token.content.matchAll(FOOTER_LINK_PATTERN)) {
    events.push({
      start: contentOffsetToBody(body, lineStarts, token, match.index),
      end: contentOffsetToBody(body, lineStarts, token, match.index + match[0].length),
      anchor: unescapeHtml(match[2]),
      target: unescapeHtml(match[1]),
      image: false
    });
  }
  return events;
}

// Every link span in document order: markdown links from the parser, the
// footer form from its html_block or inline html token. Nothing else inside
// raw HTML or fenced code is a link.
function pageLinkSpans(body: string): LinkSpan[] {
  const env: Record<string, unknown> = { [LINK_SPANS_KEY]: [] };
  const tokens = LINK_PARSER.parse(body, env);
  const captured = env[LINK_SPANS_KEY] as CapturedSpan[];
  const lineStarts: number[] = [];
  let offset = 0;
  for (const line of body.split("\n")) {
    lineStarts.push(offset);
    offset += line.length + 1;
  }
  const spans: LinkSpan[] = [];
  for (const token of tokens) {
    if (token.type === "inline") {
      spans.push(...inlineLinkSpans(token, captured.filter((span) => span.src === token.content), body, lineStarts));
    } else if (token.type === "html_block") {
      for (const match of token.content.matchAll(FOOTER_LINK_PATTERN)) {
        spans.push({
          start: contentOffsetToBody(body, lineStarts, token, match.index),
          end: contentOffsetToBody(body, lineStarts, token, match.index + match[0].length),
          anchor: unescapeHtml(match[2]),
          target: unescapeHtml(match[1]),
          image: false
        });
      }
    }
  }
  spans.sort((left, right) => left.start - right.start);
  return spans;
}

// Reader view: every link span collapses to its anchor text, so printed numbers
// and URL scans see exactly what a reader sees. Link targets are checked
// separately against the plan and dossier; nothing strips links before checking.
export function scanPageLinks(body: string): { links: PageLink[]; prose: string; linkStripped: string } {
  const spans = pageLinkSpans(body);
  const links: PageLink[] = [];
  let cursor = 0;
  let prose = "";
  let linkStripped = "";
  for (const span of spans) {
    prose += body.slice(cursor, span.start);
    linkStripped += body.slice(cursor, span.start);
    const proseStart = prose.length;
    prose += span.anchor;
    links.push({
      anchor: span.anchor,
      target: span.target,
      proseStart,
      image: span.image,
      line: body.slice(Math.max(0, body.lastIndexOf("\n", span.start - 1) + 1), (() => { const next = body.indexOf("\n", span.end); return next === -1 ? body.length : next; })())
    });
    cursor = span.end;
  }
  prose += body.slice(cursor);
  linkStripped += body.slice(cursor);
  return { links, prose, linkStripped };
}

// One number reader for every scan site (#953): strict 3-digit comma groups
// are tried before the plain digit run, and commas are removed before the
// value is read. "1,800" reads as 1800; "1, 2" and "in 2026, patients" stay
// separate numbers; "1,8000" fails the trailing digit lookahead and falls
// back to the plain reading (1 and 8000).
const NUMBER_PATTERN_SOURCE = "\\d{1,3}(?:,\\d{3})+(?!\\d)(?:\\.\\d+)?|\\d+(?:\\.\\d+)?";
const NUMBER_PATTERN = new RegExp(NUMBER_PATTERN_SOURCE, "g");
const OF_NUMBER_PATTERN = new RegExp(`of\\s+(?:the\\s+)?(${NUMBER_PATTERN_SOURCE})`, "g");

function readNumbers(text: string): Array<{ raw: string; index: number; digits: string; value: number }> {
  const numbers: Array<{ raw: string; index: number; digits: string; value: number }> = [];
  for (const match of text.matchAll(NUMBER_PATTERN)) {
    const digits = match[0].replace(/,/g, "");
    numbers.push({ raw: match[0], index: match.index, digits, value: Number(digits) });
  }
  return numbers;
}

type ResolvedBinding = { binding: ClaimBinding; provider: DossierProvider; numbers: number[] };

function resolveBinding(binding: ClaimBinding, providerByName: Map<string, DossierProvider>, ranking: DossierRanking): ResolvedBinding {
  const fail = (): never => {
    throw new Error(`CLAIM_BINDING_UNKNOWN_FACT: ${binding.dossier_ref.kind} ${binding.dossier_ref.key} for ${binding.provider}`);
  };
  const provider = providerByName.get(binding.provider);
  if (provider === undefined) {
    throw new Error(`CLAIM_BINDING_UNKNOWN_FACT: ${binding.provider}`);
  }
  let numbers: number[] = [];
  let source: { source_url: string; observed_at: string } | null = null;
  if (binding.dossier_ref.kind === "fact") {
    const fact = provider.facts.find((entry) => entry.claim === binding.dossier_ref.key);
    if (fact === undefined) {
      fail();
    } else {
      // A fact carries no digit requirement: numberless claims resolve and
      // contribute no sentence-scan candidates.
      numbers = readNumbers(fact.claim).map((entry) => entry.value);
      source = fact;
    }
  } else if (binding.dossier_ref.kind === "google_rating" || binding.dossier_ref.kind === "google_review_count") {
    if (binding.dossier_ref.key !== binding.dossier_ref.kind) {
      fail();
    } else {
      const measurement = provider[binding.dossier_ref.kind];
      if (measurement == null) {
        fail();
      } else {
        numbers = [measurement.value];
        source = measurement;
      }
    }
  } else if (binding.dossier_ref.kind === "ranking_evidence") {
    if (binding.dossier_ref.key !== "ranking_evidence" && binding.dossier_ref.key !== ranking.criterion) {
      fail();
    } else {
      const entry = ranking.evidence.find((candidate) => candidate.provider === binding.provider);
      if (entry === undefined) {
        fail();
      } else {
        numbers = [entry.value];
        source = entry;
      }
    }
  } else {
    fail();
  }
  if (source === null || source.source_url !== binding.source_url || source.observed_at !== binding.observed_at) {
    fail();
  }
  return { binding, provider, numbers };
}

export function assertClaimBindings(
  body: string,
  bindings: ClaimBinding[],
  geography: DossierGeography,
  opts: { dilutorUrls: string[]; clientUrl: string; clientName?: string; pageKind: string; pageSlug: string; plannedTopnSlug: string | null }
): void {
  const { links, prose } = scanPageLinks(body);
  // The client's ranked item is its earned rank in the dossier order; an
  // absent name gives k = 0, which exempts nothing.
  const clientRank = opts.clientName === undefined ? 0 : geography.ranking.order.indexOf(opts.clientName) + 1;
  const providerByName = new Map(geography.providers.map((provider) => [provider.name, provider]));
  const gbpByName = new Map(geography.providers.filter((provider) => provider.google_business_profile != null).map((provider) => [provider.name, (provider.google_business_profile as Sourced<string>).value]));
  const providerByGbp = new Map(geography.providers.filter((provider) => provider.google_business_profile != null).map((provider) => [(provider.google_business_profile as Sourced<string>).value, provider.name]));
  const providerByWebsiteHost = new Map(geography.providers.filter((provider) => urlHost(provider.website.value) !== null).map((provider) => [urlHost(provider.website.value) as string, provider.name]));

  // Shared page-level lines `Source: [Name](profile-url), YYYY-MM-DD` cover the
  // named provider for every sentence on the page; they are detected on the raw
  // body where the link syntax still exists. Source: lines are masked out of
  // sentence scanning either way.
  const sharedProviders = new Set<string>();
  for (const line of body.split("\n")) {
    const shared = line.match(/^\s*Source:\s*\[([^\]]+)\]\(([^)]*)\),\s*\d{4}-\d{2}-\d{2}\s*$/);
    if (shared !== null) {
      const owner = providerByGbp.get(shared[2]);
      if (owner !== undefined && shared[1].includes(owner)) {
        sharedProviders.add(owner);
      }
    }
  }
  // Rank-item markers ("3. Alpha") are list numbering, not printed numbers:
  // the marker is masked like a Source: line so a dossier value equal to an
  // item index never demands a binding. Provider names are masked too, so a
  // dossier value inside a printed name ("Perfect Med Spa 57") never demands
  // a binding either. All masks are offset-preserving.
  let reviewText = maskProviderNames(
    prose.split("\n").map((line) => /^\s*Source:/.test(line)
      ? " ".repeat(line.length)
      : line.replace(/^\d+\.\s/, (match) => " ".repeat(match.length))).join("\n"),
    geography
  );

  // Image spans are collapsed for the prose/URL view but are not links.
  const anchors = links.filter((link) => !link.image);

  assertPageLinks(body, anchors, opts, clientRank, { providerByName, gbpByName, providerByGbp, providerByWebsiteHost });

  const resolved = bindings.map((binding) => resolveBinding(binding, providerByName, geography.ranking));

  // Heading sections: a figure printed inside a heading is credited by a
  // non-heading sentence inside its own section, the heading's line through
  // the line before the next heading of equal or higher level, subsections
  // included. Offsets come from the prose coordinate space; findBodyHeadings
  // line numbers are relative to the same text, and reviewText shares its
  // line starts with prose.
  const sentences = claimSentences(reviewText);
  const proseLineStarts: number[] = [];
  let proseOffset = 0;
  for (const line of prose.split("\n")) {
    proseLineStarts.push(proseOffset);
    proseOffset += line.length + 1;
  }
  const sections = findBodyHeadings(prose).map((heading, index, headings) => ({
    start: proseLineStarts[heading.line - 1] ?? prose.length,
    headingEnd: proseLineStarts[heading.line - 1 + heading.text.split("\n").length] ?? prose.length,
    end: (() => {
      const level = Number(heading.tag.slice(1));
      const boundary = headings.slice(index + 1).find((next) => Number(next.tag.slice(1)) <= level);
      return boundary === undefined ? prose.length : proseLineStarts[boundary.line - 1] ?? prose.length;
    })()
  }));
  reviewText = maskCategoryTotalFigures(reviewText, prose, geography, sentences, sections);
  const printedBySentence = new Map(sentences.map((sentence) => [sentence, printedNumbers(reviewText.slice(sentence.start, sentence.end))]));
  const headingBySentence = new Map(sentences.map((sentence) => [sentence, sections.find((section) =>
    sentence.start >= section.start && sentence.start < section.headingEnd)]));
  const sentenceCredit = (entry: ResolvedBinding, sentence: ClaimSentence): boolean => {
    if (googleForm(entry)) {
      const gbp = entry.provider.google_business_profile as Sourced<string>;
      return anchors.some((link) => link.target === gbp.value && link.proseStart >= sentence.start && link.proseStart < sentence.end);
    }
    const host = urlHost(entry.binding.source_url);
    return host !== null && namesHost(sentence.text, host);
  };
  // covered(): a heading sentence credits nothing; its figure is credited
  // by a same-binding sentence inside its section. Every other sentence
  // needs the credit form inside its own text. sharedProviders covers both.
  const covered = (entry: ResolvedBinding, sentence: ClaimSentence): boolean => {
    if (sharedProviders.has(entry.provider.name)) {
      return true;
    }
    const section = headingBySentence.get(sentence);
    if (section !== undefined) {
      return sentences.some((candidate) =>
        headingBySentence.get(candidate) === undefined
        && candidate.start > section.start
        && candidate.start < section.end
        && (printedBySentence.get(candidate) ?? []).some((text) => entry.numbers.includes(Number(text)))
        && sentenceCredit(entry, candidate));
    }
    return sentenceCredit(entry, sentence);
  };

  const dossierNumbers = dossierNumberSet(geography);
  assertNumberCoverage(sentences, dossierNumbers, resolved, covered, printedBySentence);
}

// The claim rule display fields share with page bodies: every printed dossier
// number needs a binding that resolves against the dossier. Fields carry no
// links, so coverage means a resolved binding exists; the page-only credit
// checks (inline Source links, CLAIM_BINDING_WRONG_PROVIDER) stay in
// assertClaimBindings.
export function assertFieldClaimCoverage(text: string, bindings: ClaimBinding[], geography: DossierGeography): void {
  const { prose } = scanPageLinks(text);
  const providerByName = new Map(geography.providers.map((provider) => [provider.name, provider]));
  assertNumberCoverage(
    claimSentences(maskProviderNames(prose, geography)),
    dossierNumberSet(geography),
    bindings.map((binding) => resolveBinding(binding, providerByName, geography.ranking)),
    () => true
  );
}

export type TopicBinding = {
  fact_id: string;
  passage: string;
};

// Topic-fact bindings record which supplied fact each written passage states:
// every binding names a fact the brief supplied and quotes a passage that
// appears verbatim in the body.
export function assertTopicBindings(bindings: TopicBinding[], facts: TopicFact[], body: string): void {
  const factIds = new Set(facts.map((fact) => fact.id));
  for (const binding of bindings) {
    if (!factIds.has(binding.fact_id)) {
      throw new Error(`TOPIC_BINDING_UNKNOWN_FACT: ${binding.fact_id}: ${binding.passage}`);
    }
    if (!body.includes(binding.passage)) {
      throw new Error(`TOPIC_BINDING_PASSAGE_ABSENT: ${binding.fact_id}: ${binding.passage}`);
    }
  }
}

function dossierNumberSet(geography: DossierGeography): Set<number> {
  const dossierNumbers = new Set<number>();
  for (const provider of geography.providers) {
    if (provider.google_rating != null) {
      dossierNumbers.add(provider.google_rating.value);
    }
    if (provider.google_review_count != null) {
      dossierNumbers.add(provider.google_review_count.value);
    }
    for (const fact of provider.facts) {
      for (const entry of readNumbers(fact.claim)) {
        dossierNumbers.add(entry.value);
      }
    }
  }
  for (const entry of geography.ranking.evidence) {
    dossierNumbers.add(entry.value);
  }
  return dossierNumbers;
}

// The ranking's category totals: every "of N"/"of the N" figure the
// criterion or its label carries is a derived total, not a provider figure.
function rankingCategoryTotals(texts: string[]): Set<number> {
  const totals = new Set<number>();
  for (const text of texts) {
    for (const match of text.matchAll(OF_NUMBER_PATTERN)) {
      totals.add(Number(match[1].replace(/,/g, "")));
    }
  }
  return totals;
}

// A provider owns a total N when any of its dossier figures — the same
// sources dossierNumberSet unions, partitioned by provider — equals N.
function categoryTotalOwners(geography: DossierGeography, totals: Set<number>): Map<number, Set<string>> {
  const owners = new Map<number, Set<string>>();
  for (const provider of geography.providers) {
    const figures = new Set<number>();
    if (provider.google_rating != null) {
      figures.add(provider.google_rating.value);
    }
    if (provider.google_review_count != null) {
      figures.add(provider.google_review_count.value);
    }
    for (const fact of provider.facts) {
      for (const entry of readNumbers(fact.claim)) {
        figures.add(entry.value);
      }
    }
    for (const entry of geography.ranking.evidence) {
      if (entry.provider === provider.name) {
        figures.add(entry.value);
      }
    }
    for (const total of totals) {
      if (figures.has(total)) {
        const names = owners.get(total) ?? new Set<string>();
        names.add(provider.name);
        owners.set(total, names);
      }
    }
  }
  return owners;
}

// The category total is a derived figure, not a provider claim: a printed
// total demands a binding except inside a verbatim criterion/label
// occurrence, or as "of N"/"of the N" where neither the sentence nor the
// heading of any section containing it names a provider owning N. Every
// other occurrence — a provider's own figure without the of-form, an
// equal-valued stray — stays demanded. The mask blanks digit characters
// only, so offsets and sentence spans are preserved; guards read names from
// prose because reviewText has them blanked.
function maskCategoryTotalFigures(
  reviewText: string,
  prose: string,
  geography: DossierGeography,
  sentences: ClaimSentence[],
  sections: Array<{ start: number; headingEnd: number; end: number }>
): string {
  // Claim checks stay label-agnostic: a criterion that cannot derive a
  // label contributes only its own text, never a providersInvalid halt.
  const derived = deriveRankingLabel(geography.ranking.criterion, geography.ranking.label);
  const texts = derived === null ? [geography.ranking.criterion] : [geography.ranking.criterion, derived];
  const totals = rankingCategoryTotals(texts);
  if (totals.size === 0) {
    return reviewText;
  }
  const owners = categoryTotalOwners(geography, totals);
  const spans: Array<{ start: number; end: number }> = [];
  for (const phrase of texts) {
    for (const match of prose.matchAll(new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(phrase)}(?![A-Za-z0-9])`, "g"))) {
      spans.push({ start: match.index, end: match.index + match[0].length });
    }
  }
  const namePattern = (name: string): RegExp => new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(name)}(?![A-Za-z0-9])`);
  const namesOwner = (ownerNames: Set<string>, text: string): boolean => [...ownerNames].some((name) => namePattern(name).test(text));
  const masked = reviewText.split("");
  const blank = (start: number, end: number): void => {
    for (let index = start; index < end; index += 1) {
      if (/\d/.test(masked[index] ?? "")) {
        masked[index] = " ";
      }
    }
  };
  for (const entry of readNumbers(reviewText)) {
    const total = entry.value;
    if (!totals.has(total)) {
      continue;
    }
    if (spans.some((span) => entry.index >= span.start && entry.index < span.end)) {
      blank(entry.index, entry.index + entry.raw.length);
      continue;
    }
    const before = reviewText.slice(0, entry.index);
    if (!before.endsWith("of ") && !before.endsWith("of the ")) {
      continue;
    }
    const ownerNames = owners.get(total) ?? new Set<string>();
    const sentence = sentences.find((candidate) => entry.index >= candidate.start && entry.index < candidate.end);
    const sentenceNames = sentence !== undefined && namesOwner(ownerNames, prose.slice(sentence.start, sentence.end));
    const headingNames = sections
      .filter((section) => entry.index >= section.start && entry.index < section.end)
      .some((section) => namesOwner(ownerNames, prose.slice(section.start, section.headingEnd)));
    if (!sentenceNames && !headingNames) {
      blank(entry.index, entry.index + entry.raw.length);
    }
  }
  return masked.join("");
}

type ClaimSentence = { start: number; end: number; text: string };

// Printed figures in a text: digit runs minus letter-attached runs. A match
// whose left neighbour is a letter, or a hyphen after a letter, is part of a
// code or name ("GLP-1", "glp-3", "NATE-15") and is not a printed figure.
// Token-leading figures ("4.9-star", "190-review") still count.
function printedNumbers(text: string): string[] {
  const printed: string[] = [];
  for (const entry of readNumbers(text)) {
    const left = text[entry.index - 1] ?? "";
    const beforeLeft = text[entry.index - 2] ?? "";
    if (/[A-Za-z]/.test(left) || (left === "-" && /[A-Za-z]/.test(beforeLeft))) {
      continue;
    }
    printed.push(entry.digits);
  }
  return printed;
}

// Provider names print dossier figures legitimately ("Perfect Med Spa 57"):
// masking each name offset-preserving before the digit scan keeps name digits
// from demanding bindings. Longest name first so a prefix name cannot steal
// a longer name's mask.
function maskProviderNames(text: string, geography: DossierGeography): string {
  let masked = text;
  const names = geography.providers.map((provider) => provider.name).sort((left, right) => right.length - left.length);
  for (const name of names) {
    masked = masked.replace(new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(name)}(?![A-Za-z0-9])`, "g"), (match) => " ".repeat(match.length));
  }
  return masked;
}

// Google-form bindings credit only through the provider's own profile link:
// a google_rating or google_review_count of a provider with a profile, or
// any binding whose source_url is that profile. Every other binding,
// including a Google kind of a provider with no profile, credits by naming
// its source host inside the sentence.
function googleForm(entry: ResolvedBinding): boolean {
  const gbp = entry.provider.google_business_profile;
  return gbp != null
    && ((entry.binding.dossier_ref.kind === "google_rating" || entry.binding.dossier_ref.kind === "google_review_count")
      || entry.binding.source_url === gbp.value);
}

function namesHost(sentenceText: string, host: string): boolean {
  return new RegExp(`(?<![A-Za-z0-9.:/-])(?:www\\.)?${escapeRegExp(host)}(?![A-Za-z0-9-])`, "i").test(sentenceText);
}

function claimSentences(text: string): ClaimSentence[] {
  const sentences: ClaimSentence[] = [];
  let cursor = 0;
  for (const match of text.matchAll(/[.!?]+(?=\s|$)|\n/g)) {
    sentences.push({ start: cursor, end: match.index, text: text.slice(cursor, match.index) });
    cursor = match.index + match[0].length;
  }
  sentences.push({ start: cursor, end: text.length, text: text.slice(cursor) });
  return sentences;
}

// Printed dossier figures in document order, per printedNumbers: a figure
// with no resolved binding fails CLAIM_BINDING_MISSING; a covered() that
// returns false for every candidate fails CLAIM_BINDING_WRONG_PROVIDER
// (unreachable on the field path, where every resolved binding covers).
function assertNumberCoverage(
  sentences: ClaimSentence[],
  dossierNumbers: Set<number>,
  resolved: ResolvedBinding[],
  covered: (entry: ResolvedBinding, sentence: ClaimSentence) => boolean,
  printedBySentence: Map<ClaimSentence, string[]> = new Map(sentences.map((sentence) => [sentence, printedNumbers(sentence.text)]))
): void {
  for (const sentence of sentences) {
    for (const printed of printedBySentence.get(sentence) ?? []) {
      if (!dossierNumbers.has(Number(printed))) {
        continue;
      }
      const candidates = resolved.filter((entry) => entry.numbers.includes(Number(printed)));
      if (candidates.length === 0) {
        throw new Error(`CLAIM_BINDING_MISSING: ${printed}`);
      }
      if (!candidates.some((entry) => covered(entry, sentence))) {
        throw new Error(`CLAIM_BINDING_WRONG_PROVIDER: ${printed}`);
      }
    }
  }
}

// Page-only link checks: rank-item placement, provider target rules, dilutor
// anchors and the outbound allowlist. Display fields never run this.
function assertPageLinks(
  body: string,
  anchors: PageLink[],
  opts: { dilutorUrls: string[]; clientUrl: string; pageKind: string; pageSlug: string; plannedTopnSlug: string | null },
  clientRank: number,
  maps: {
    providerByName: Map<string, DossierProvider>;
    gbpByName: Map<string, string>;
    providerByGbp: Map<string, string>;
    providerByWebsiteHost: Map<string, string>;
  }
): void {
  // QK-O1: the client-link exemption holds only inside the client's ranked
  // item on the planned top-N page; a null plannedTopnSlug exempts nothing.
  const plannedTopnPage = opts.pageKind === "topn_list"
    && opts.plannedTopnSlug !== null
    && opts.pageSlug === opts.plannedTopnSlug;
  const items = opts.pageKind === "topn_list" ? rankItems(body) : [];
  const itemByLine = new Map(items.map((item) => [item.line, item.item]));
  for (const link of anchors) {
    const item = itemByLine.get(link.line);
    if (item !== undefined) {
      const clientTarget = link.target === opts.clientUrl;
      if (clientTarget && plannedTopnPage && item === clientRank) {
        continue;
      }
      if (clientTarget) {
        throw new Error(`CLIENT_LINK_MISPLACED: rank item ${item}`);
      }
    }
    const targetHost = urlHost(link.target);
    if (targetHost !== null && maps.providerByWebsiteHost.has(targetHost) && link.target !== opts.clientUrl) {
      throw new Error(`PROVIDER_WEBSITE_LINKED: ${link.target}`);
    }
    const mentioned = [...maps.providerByName.keys()].filter((name) => link.anchor.includes(name));
    // Only absolute off-site targets are wrong here; relative targets are
    // internal links, route-checked by linkRouteFindings at assembly/verify.
    if (mentioned.length > 0 && /^https?:\/\//.test(link.target) && link.target !== opts.clientUrl && !mentioned.some((name) => maps.gbpByName.get(name) === link.target)) {
      throw new Error(`PROVIDER_LINK_WRONG_TARGET: ${link.anchor} -> ${link.target}`);
    }
  }

  for (const url of opts.dilutorUrls) {
    const matches = anchors.filter((link) => link.target === url);
    if (matches.length === 0) {
      throw new Error(`DILUTOR_LINK_MISSING: ${url}`);
    }
    if (matches.length > 1) {
      throw new Error(`DILUTOR_LINK_DUPLICATE: ${url}`);
    }
    const anchor = matches[0].anchor;
    if (anchor.trim().length === 0) {
      throw new Error(`DILUTOR_ANCHOR_EMPTY: ${url}`);
    }
    if (/^https?:\/\//.test(anchor.trim()) || anchor.trim() === url) {
      throw new Error(`DILUTOR_ANCHOR_IS_URL: ${url}`);
    }
  }

  const allowedTargets = new Set<string>([...opts.dilutorUrls, opts.clientUrl, ...maps.providerByGbp.keys()]);
  for (const link of anchors) {
    if (/^https?:\/\//.test(link.target) && !allowedTargets.has(link.target)) {
      throw new Error(`OUTBOUND_LINK_UNPLANNED: ${link.target}`);
    }
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");
}

// Capitalized runs carried by sourced text (a fact claim or the ranking
// label). Each run contributes every contiguous token sub-sequence of two or
// more tokens in two forms: verbatim (interior punctuation kept, so "Dr.
// Vaidehi Patel, MD" and "GLP-1, IV" list as printed) and edge-trimmed
// (leading/trailing non-alphanumeric characters off the first and last token,
// so "Vaidehi Patel" also lists). Removing a contiguous chunk leaves only
// single tokens or punctuation-broken leftovers, which the checker's run
// shape cannot match, so an unsourced name still fails.
const PROPER_NOUN_RUN = /\b[A-Z][^\s]*(?:[ \t]+[A-Z][^\s]*)+/g;

function runEntries(text: string): string[] {
  const entries = new Set<string>();
  for (const match of text.matchAll(PROPER_NOUN_RUN)) {
    const tokens = match[0].split(/[ \t]+/);
    for (let start = 0; start < tokens.length; start++) {
      for (let end = start + 2; end <= tokens.length; end++) {
        const slice = tokens.slice(start, end);
        entries.add(slice.join(" "));
        const trimmed = [slice[0].replace(/^[^A-Za-z0-9]+/, ""), ...slice.slice(1)];
        trimmed[trimmed.length - 1] = trimmed[trimmed.length - 1].replace(/[^A-Za-z0-9]+$/, "");
        const joined = trimmed.join(" ").trim();
        if (joined.length > 0) {
          entries.add(joined);
        }
      }
    }
  }
  return [...entries];
}

// Proper nouns sourced from the geography itself: every provider fact claim
// and the ranking label (parsed so a label-less pre-fix provider_context still
// contributes its derived label). Prep bakes these through
// buildReviewProperNounAllowlist; assembly unions them over provider_context so
// briefs baked before this rule still pass without re-prep.
export function sourcedProperNouns(geography: DossierGeography): string[] {
  const entries = new Set<string>();
  for (const provider of geography.providers) {
    for (const fact of provider.facts) {
      for (const entry of runEntries(fact.claim)) {
        entries.add(entry);
      }
    }
  }
  for (const entry of runEntries(parseRanking(geography.ranking).label)) {
    entries.add(entry);
  }
  return [...entries].sort((left, right) => right.length - left.length);
}

export function buildReviewProperNounAllowlist(geography: DossierGeography, persona: unknown, suppliedFacts?: SuppliedFacts): string[] {
  const entries = new Set<string>(["Google", geography.target_city]);
  for (const entry of sourcedProperNouns(geography)) {
    entries.add(entry);
  }
  const authorName = suppliedFacts?.author_name?.trim();
  if (authorName !== undefined && authorName.length > 0) {
    entries.add(authorName);
  }
  for (const provider of geography.providers) {
    entries.add(provider.name);
    entries.add(provider.city.value);
  }
  if (isRecord(persona)) {
    for (const key of ["credentials", "affiliations"]) {
      const list = persona[key];
      if (Array.isArray(list)) {
        list.filter((entry): entry is string => typeof entry === "string").forEach((entry) => {
          entries.add(entry);
        });
      }
    }
  }
  return [...entries].sort((left, right) => right.length - left.length);
}

export function buildSiteProperNounAllowlist(
  clientName: string,
  city: string,
  geography: DossierGeography | null,
  persona: unknown,
  suppliedFacts?: SuppliedFacts
): string[] {
  const authorName: string | undefined = suppliedFacts?.author_name?.trim();
  return geography === null
    ? [clientName, city, ...(authorName === undefined || authorName.length === 0 ? [] : [authorName])].sort()
    : buildReviewProperNounAllowlist(geography, persona, suppliedFacts);
}

export function extractPageSubjectEntities(title: string, page: { city?: string; geo_scope?: string }): string[] {
  const entries = new Set<string>();
  for (const match of title.matchAll(/\b[A-Z][^\s]*(?:[ \t]+[A-Z][^\s]*)+/g)) {
    entries.add(match[0].trim());
  }
  for (const geo of [page.city, page.geo_scope]) {
    const trimmed = geo?.trim();
    if (trimmed !== undefined && trimmed.length > 0) {
      entries.add(trimmed);
    }
  }
  return [...entries].sort((left, right) => right.length - left.length);
}


// excerpt-allowlist-names: an excerpt is captured source text verified
// verbatim against its capture, so a page may repeat the names its own facts
// print. Within each segment split on the delimiters, maximal capitalized
// runs are found; a one-token run gives that token, a multi-token run gives
// its contiguous sub-runs of two or more tokens, never its tokens one by one.
// A token is skipped only when it opens its run, follows the excerpt start or
// . ! ? across intervening whitespace, and is plain Title-case on the raw
// token (no mark, no internal capital, digit or colon); the skip drops that
// one token, never the run after it. Entries are stripped of marks and edge
// punctuation.
const EXCERPT_MARK_STRIP = /[\u00ae\u2122\u2120]/g;

function stripExcerptEntry(value: string): string {
  return value.replace(EXCERPT_MARK_STRIP, "").replace(/^[^A-Za-z0-9]+/, "").replace(/[^A-Za-z0-9]+$/, "");
}

function isPlainTitleOpener(token: string): boolean {
  if (!/^[A-Z]/.test(token)) return false;
  if (/[\u00ae\u2122\u2120]/.test(token)) return false;
  if (/[0-9:]/.test(token)) return false;
  return !/[A-Z]/.test(token.slice(1));
}

export function excerptProperNouns(excerpt: string): string[] {
  const entries = new Set<string>();
  const segments: { text: string; start: number }[] = [];
  let cursor = 0;
  for (const match of excerpt.matchAll(/[,;()\[\]]/g)) {
    segments.push({ text: excerpt.slice(cursor, match.index), start: cursor });
    cursor = match.index + 1;
  }
  segments.push({ text: excerpt.slice(cursor), start: cursor });
  for (const segment of segments) {
    const tokens: { raw: string; at: number }[] = [];
    for (const match of segment.text.matchAll(/\S+/g)) {
      tokens.push({ raw: match[0], at: segment.start + match.index });
    }
    let index = 0;
    while (index < tokens.length) {
      if (!/^[A-Z]/.test(tokens[index].raw)) {
        index += 1;
        continue;
      }
      let end = index;
      while (end + 1 < tokens.length && /^[A-Z]/.test(tokens[end + 1].raw)) {
        end += 1;
      }
      const run = tokens.slice(index, end + 1);
      const first = run[0];
      // A token opens a sentence when the last non-whitespace character
      // before it is the excerpt start or one of . ! ? — the whitespace
      // after sentence punctuation is spacing, not part of the boundary.
      let boundary = first.at - 1;
      while (boundary >= 0 && /\s/.test(excerpt[boundary])) {
        boundary -= 1;
      }
      const opensSentence = boundary < 0 || ".!?".includes(excerpt[boundary]);
      const effective = opensSentence && isPlainTitleOpener(first.raw) ? run.slice(1) : run;
      if (effective.length === 1) {
        const entry = stripExcerptEntry(effective[0].raw);
        if (entry.length > 0) entries.add(entry);
      } else {
        for (let start = 0; start < effective.length; start += 1) {
          for (let stop = start + 2; stop <= effective.length; stop += 1) {
            const entry = stripExcerptEntry(effective.slice(start, stop).map((token) => token.raw).join(" "));
            if (entry.length > 0) entries.add(entry);
          }
        }
      }
      index = end + 1;
    }
  }
  return [...entries].sort((left, right) => right.length - left.length);
}

// The one page-noun allowlist (page-noun-builder): the site list, the
// page's own subject entities, each fact's verbatim publisher and the names
// printed inside its excerpt, plus — when named inputs are passed —
// capitalized runs from each page dilutor's title, the verbatim recorded
// publisher of citations whose URL is a page dilutor, and the site's region
// names. No name is ever derived from a URL host.
export function buildPageProperNounAllowlist(
  siteAllowlist: string[],
  title: string,
  page: { city?: string; geo_scope?: string },
  facts: { publisher: string; excerpt: string }[] = [],
  named?: {
    dilutors?: { url: string; title: string }[];
    citations?: { url: string; title: string; publisher?: string }[];
    regions?: string[];
  }
): string[] {
  const dilutorUrls = new Set((named?.dilutors ?? []).map((dilutor) => dilutor.url));
  const entries = new Set<string>([...siteAllowlist, ...extractPageSubjectEntities(title, page)]);
  for (const fact of facts) {
    entries.add(fact.publisher);
    for (const entry of excerptProperNouns(fact.excerpt)) {
      entries.add(entry);
    }
  }
  for (const dilutor of named?.dilutors ?? []) {
    for (const entry of runEntries(dilutor.title)) {
      entries.add(entry);
    }
  }
  for (const citation of named?.citations ?? []) {
    if (dilutorUrls.has(citation.url) && citation.publisher !== undefined) {
      entries.add(citation.publisher);
    }
  }
  for (const region of named?.regions ?? []) {
    entries.add(region);
  }
  return [...entries].sort((left, right) => right.length - left.length);
}

// The one noun scan (page-noun-builder): strip links, drop heading lines
// unless told to judge them, erase every allowlist entry longest-first, then
// yield the remaining capitalized runs. findBodyHeadings runs
// on the link-stripped text because stripping is in-place and preserves line
// numbers.
export function* unknownProperNouns(text: string, allowlist: string[], opts?: { skipHeadings?: boolean }): Generator<string, void, undefined> {
  let body = stripMarkdownLinks(text);
  if (opts?.skipHeadings !== false) {
    const headingLines = new Set(findBodyHeadings(body).flatMap((heading) =>
      heading.text.split("\n").map((_, offset) => heading.line + offset)
    ));
    body = body
      .split("\n")
      .filter((_, index) => !headingLines.has(index + 1))
      .join("\n");
  }
  for (const entry of allowlist.slice().sort((left, right) => right.length - left.length)) {
    body = body.replace(new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(entry)}(?![A-Za-z0-9])`, "g"), " ");
  }
  for (const run of body.matchAll(PROPER_NOUN_RUN)) {
    yield run[0].trim();
  }
}

export function unknownProperNoun(text: string, allowlist: string[], opts?: { skipHeadings?: boolean }): string | null {
  return unknownProperNouns(text, allowlist, opts).next().value ?? null;
}

export function assertKnownProperNouns(content: string, allowlist: string[]): void {
  const run = unknownProperNoun(parseMarkdownDocument(content).body, allowlist);
  if (run !== null) {
    throw new Error(`UNKNOWN_PROPER_NOUN: ${run}`);
  }
}

export type AnchorJudgment = {
  anchor_text: string;
  target_url: string;
  verdict: "YES" | "NO";
  rationale: string;
  session_id?: string;
  tool_use_id?: string;
};

export type BodyLink = {
  anchor_text: string;
  target_url: string;
};

export function pageBodySha256(pagePath: string): string {
  return sha256(parseMarkdownDocument(fs.readFileSync(pagePath, "utf8")).body);
}

function unescapeHtml(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export function bodyLinks(body: string): BodyLink[] {
  return pageLinkSpans(body)
    .filter((span) => !span.image)
    .map((span) => ({ anchor_text: span.anchor, target_url: span.target }));
}

// Internal link membership: a target without a URL scheme resolves against
// the page's own route and belongs only when its pathname is a sitemap
// url_path byte-for-byte — query and fragment never compare. mailto:, tel:,
// javascript: and absolute http(s) targets carry a scheme and stay out of
// scope; a protocol-relative //host/path resolving off-site is refused like
// any non-member. suggested_route folds both sides identically (lowercase,
// one non-root trailing slash, /index.html then .html) and names the single
// matching route, or null when zero or two fold together — a suggestion,
// never validity.
const ROUTE_FOLD_STRIP = (path: string): string => {
  const noSlash = path !== '/' && path.endsWith('/') ? path.slice(0, -1) : path;
  const noIndex = noSlash.endsWith('/index.html') ? noSlash.slice(0, -'/index.html'.length) : noSlash;
  return noIndex.endsWith('.html') ? noIndex.slice(0, -'.html'.length) : noIndex;
};

export function linkRouteFindings(
  ownRoute: string,
  routes: string[],
  body: string,
): { target: string; suggested_route: string | null }[] {
  const members = new Set([...routes, ownRoute]);
  const foldedRoutes = routes.map((route) => ROUTE_FOLD_STRIP(route.toLowerCase()));
  const findings: { target: string; suggested_route: string | null }[] = [];
  for (const link of bodyLinks(body)) {
    const target = link.target_url;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target)) continue;
    if (!URL.canParse(target, 'https://x.invalid' + ownRoute)) {
      findings.push({ target, suggested_route: null });
      continue;
    }
    const parsed = new URL(target, 'https://x.invalid' + ownRoute);
    const member = parsed.hostname === 'x.invalid' && members.has(parsed.pathname);
    if (member) continue;
    const foldedTarget = ROUTE_FOLD_STRIP(parsed.pathname.toLowerCase());
    const matches = routes.filter((_, index) => foldedRoutes[index] === foldedTarget);
    findings.push({ target, suggested_route: matches.length === 1 ? matches[0] : null });
  }
  return findings;
}

export function validateAnchorJudgments(body: string, judgedHash: string, judgments: AnchorJudgment[]): void {
  const bodyHash = sha256(body);
  if (judgedHash !== bodyHash) {
    throw new Error(`ANCHOR_JUDGMENT_BODY_MISMATCH: judgments cover ${judgedHash}, body hashes to ${bodyHash}`);
  }
  const linkCounts = new Map<string, number>();
  for (const link of bodyLinks(body)) {
    const key = `${link.anchor_text} -> ${link.target_url}`;
    linkCounts.set(key, (linkCounts.get(key) ?? 0) + 1);
  }
  const unjudged: string[] = [];
  const unmatched: string[] = [];
  for (const judgment of judgments) {
    const key = `${judgment.anchor_text} -> ${judgment.target_url}`;
    const remaining = linkCounts.get(key) ?? 0;
    if (remaining === 0) {
      unmatched.push(key);
    } else {
      linkCounts.set(key, remaining - 1);
    }
  }
  for (const [key, count] of linkCounts) {
    for (let index = 0; index < count; index += 1) {
      unjudged.push(key);
    }
  }
  if (unjudged.length > 0 || unmatched.length > 0) {
    throw new Error(`ANCHOR_JUDGMENT_LINK_MISMATCH: unjudged links: ${unjudged.join(", ") || "none"}; judgments without a body link: ${unmatched.join(", ") || "none"}`);
  }
}

export type ReviewPageContext = {
  geography: DossierGeography;
  allowlist: string[];
  claim_bindings: ClaimBinding[];
  dilutor_urls: string[];
  client_url: string;
  client_name?: string;
  page_slug: string;
  planned_topn_slug: string | null;
};

export function runReviewPageChecks(page: LinkPlanPage, written: string, ctx: ReviewPageContext | null): Array<{ reason: RefusalReason; message: string }> {
  if (ctx === null) {
    return [];
  }
  const checks: Array<{ reason: RefusalReason; run: () => void }> = [
    { reason: "unsourced_number", run: () => assertClaimBindings(parseMarkdownDocument(written).body, ctx.claim_bindings, ctx.geography, { dilutorUrls: ctx.dilutor_urls, clientUrl: ctx.client_url, clientName: ctx.client_name ?? ctx.geography.ranking.order[0], pageKind: page.page_kind, pageSlug: ctx.page_slug, plannedTopnSlug: ctx.planned_topn_slug }) },
    { reason: "unknown_proper_noun", run: () => assertKnownProperNouns(written, ctx.allowlist) }
  ];
  const failures: Array<{ reason: RefusalReason; message: string }> = [];
  for (const check of checks) {
    try {
      check.run();
    } catch (error) {
      const code = error instanceof Error ? error.message.split(":")[0] : "";
      if (error instanceof Error && (error.message.startsWith(check.reason.toUpperCase()) || CLAIM_BINDING_CODE_SET.has(code))) {
        failures.push({ reason: check.reason, message: error.message });
      } else {
        throw error;
      }
    }
  }
  return failures;
}
