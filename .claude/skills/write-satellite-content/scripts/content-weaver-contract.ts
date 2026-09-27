import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as yaml from "js-yaml";

export const BODY_LINK_SENTINEL = "[[BODY_LINK_HOST]]";
export const DILUTOR_TOKEN_PATTERN = "[[DILUTOR_PLACEHOLDER_<N>]]";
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
  "geo_cluster"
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
  | "unknown_proper_noun"
  | "methodology_note_missing";

export type LinkPlanPage = {
  slug: string;
  page_kind: string;
  client_link: {
    url: string;
    anchor_type: string;
    anchor_text: string;
    position: "footer" | "body";
  };
  qa_client_cta?: boolean;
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

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function clientLinkSource(page: LinkPlanPage): string {
  return page.client_link.position === "footer"
    ? `<footer><a href="${escapeHtmlAttribute(page.client_link.url)}">${escapeHtmlText(page.client_link.anchor_text)}</a></footer>`
    : `[${page.client_link.anchor_text}](${page.client_link.url})`;
}

export function injectClientLink(body: string, page: LinkPlanPage): { body: string; refusal: Refusal | null } {
  if ((page.page_kind === "topic_cluster" || page.page_kind === "geo_cluster") && page.client_link.position === "body") {
    throw new Error(`QA_BODY_LINK_PLAN_VIOLATION: ${page.slug}`);
  }
  if (page.page_kind === "question_detail" && page.client_link.position === "body" && page.qa_client_cta !== true) {
    throw new Error(`QA_BODY_LINK_PLAN_VIOLATION: ${page.slug}`);
  }

  if (page.client_link.position === "footer") {
    return {
      body: `${body.trimEnd()}\n\n${clientLinkSource(page)}\n`,
      refusal: null
    };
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
        planned_anchor: page.client_link.anchor_text,
        planned_position: "body",
        planned_target_url: page.client_link.url,
        reason: "no_natural_host",
        candidate_section_excerpt: "",
        probe_response: null,
        weaver_recommended_action: "Re-run link planning with this slug excluded or review the body-link target manually."
      }
    };
  }

  return {
    body: body.replace(BODY_LINK_SENTINEL, clientLinkSource(page)),
    refusal: null
  };
}

export function injectDilutors(body: string, dilutors: Dilutor[], pageSlug: string, min: number, max: number): string {
  const tokens = [...body.matchAll(/\[\[DILUTOR_PLACEHOLDER_(\d+)\]\]/g)];
  if (tokens.length < min || tokens.length > max || tokens.length !== dilutors.length) {
    throw new Error(`DILUTOR_COUNT_MISMATCH: ${pageSlug}`);
  }
  return dilutors.reduce(
    (current, dilutor, index) => current.replace(`[[DILUTOR_PLACEHOLDER_${index + 1}]]`, `[${dilutor.title}](${dilutor.url})`),
    body
  );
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

export function assertNoSilentlyDroppedClientLinks(
  linkPlanPages: LinkPlanPage[],
  manifestLinksBySlug: Record<string, Array<{ kind: string }>>,
  refusals: Refusal[]
): void {
  const refusedSlugs = new Set(refusals.map((refusal) => refusal.page_slug));
  const dropped = linkPlanPages
    .filter((page) => !(manifestLinksBySlug[page.slug] ?? []).some((link) => link.kind === "client") && !refusedSlugs.has(page.slug))
    .map((page) => page.slug);
  if (dropped.length > 0) {
    throw new Error(`CLIENT_LINK_SILENTLY_DROPPED: ${dropped.join(",")}`);
  }
}

export function assertClientLinkSourceParity(
  linkPlanPages: LinkPlanPage[],
  emittedSourceBySlug: Record<string, string>,
  refusals: Refusal[]
): void {
  const sentinelSlugs = linkPlanPages
    .filter((page) => emittedSourceBySlug[page.slug]?.includes(BODY_LINK_SENTINEL))
    .map((page) => page.slug);
  if (sentinelSlugs.length > 0) {
    throw new Error(`BODY_LINK_SENTINEL_NOT_REPLACED: ${sentinelSlugs.join(",")}`);
  }

  const refusedSlugs = new Set(refusals.map((refusal) => refusal.page_slug));
  const mismatches = linkPlanPages
    .filter((page) => !refusedSlugs.has(page.slug) && !emittedSourceBySlug[page.slug]?.includes(clientLinkSource(page)))
    .map((page) => page.slug);
  if (mismatches.length > 0) {
    throw new Error(`CLIENT_LINK_SOURCE_MISMATCH: ${mismatches.join(",")}`);
  }
}

export function scanBannedParagraphs(input: {
  paragraphs: string[];
  bannedTokens: string[];
  rerollCandidates: Record<number, string[]>;
  perParagraphBudget: number;
  runCeiling: number;
}): { paragraphs: string[]; rerolls: number } {
  let runRerolls = 0;
  const banned = input.bannedTokens.map((token) => token.toLowerCase());
  const cleanParagraphs = input.paragraphs.map((paragraph, paragraphIndex) => {
    let current = paragraph;
    let paragraphRerolls = 0;
    while (banned.some((token) => current.toLowerCase().includes(token))) {
      if (paragraphRerolls >= input.perParagraphBudget) {
        throw new Error(`BANNED_WORD_REROLL_EXHAUSTED: paragraph-${paragraphIndex + 1}`);
      }
      if (runRerolls >= input.runCeiling) {
        throw new Error("WEAVER_REROLL_CEILING_EXCEEDED");
      }
      const candidate = input.rerollCandidates[paragraphIndex]?.[paragraphRerolls];
      if (candidate === undefined) {
        throw new Error(`BANNED_WORD_REROLL_EXHAUSTED: paragraph-${paragraphIndex + 1}`);
      }
      current = candidate;
      paragraphRerolls += 1;
      runRerolls += 1;
    }
    return current;
  });
  return { paragraphs: cleanParagraphs, rerolls: runRerolls };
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
  const bodyLinkNoHost = input.linkPlanPages.some((page) => page.client_link.position === "body" && input.noHostKinds.includes(page.page_kind));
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
  if (/^\s*YES\b/i.test(probeResponse)) {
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

export function voiceSeedPromptFragment(voiceSeed: {
  vocabulary_register: string;
  sentence_length_target_cv: number;
  sentence_starter_avoidance: string[];
  idiom_preference: string;
}): string {
  return [
    `Vocabulary register: ${voiceSeed.vocabulary_register}.`,
    `Sentence length CV target: ${voiceSeed.sentence_length_target_cv}.`,
    `Avoid sentence starters: ${voiceSeed.sentence_starter_avoidance.slice().sort().join(", ")}.`,
    `Idiom preference: ${voiceSeed.idiom_preference}.`
  ].join("\n");
}

export function personaPromptFragment(persona: {
  brand_archetype: string;
  tone_of_voice: string;
  writing_instructions: string[];
  voice_seed: Parameters<typeof voiceSeedPromptFragment>[0];
}): string {
  return [
    `Brand archetype: ${persona.brand_archetype}.`,
    `Tone of voice: ${persona.tone_of_voice}.`,
    `Writing instructions: ${persona.writing_instructions.slice().sort().join(" ")}`,
    voiceSeedPromptFragment(persona.voice_seed)
  ].join("\n");
}

export function bannedWordSystemPrompt(siteTokens: string[], universalTokens: string[]): string {
  const tokens = Array.from(new Set([...siteTokens, ...universalTokens].map((token) => token.trim()).filter((token) => token.length > 0))).sort();
  return `Avoid these banned tokens exactly: ${tokens.join(", ")}.`;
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
  facts: ProviderFact[];
};
export type DossierRanking = {
  criterion: string;
  direction: "desc" | "asc";
  evidence: Array<{ provider: string; value: number; source_url: string; observed_at: string }>;
  order: string[];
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
  if (!Array.isArray(raw.facts)) {
    providersInvalid(`${cause} facts`);
  }
  raw.facts.forEach((fact, index) => {
    if (!isRecord(fact) || typeof fact.claim !== "string" || typeof fact.source_url !== "string" || typeof fact.observed_at !== "string" || !OBSERVED_AT_PATTERN.test(fact.observed_at)) {
      providersInvalid(`${cause} facts[${index}]`);
    }
  });
}

function validateDossierRanking(raw: unknown, cause: string): void {
  if (!isRecord(raw) || typeof raw.criterion !== "string" || (raw.direction !== "desc" && raw.direction !== "asc") || !Array.isArray(raw.evidence) || !Array.isArray(raw.order) || raw.order.some((entry) => typeof entry !== "string")) {
    providersInvalid(cause);
  }
  raw.evidence.forEach((entry, index) => {
    if (!isRecord(entry) || typeof entry.provider !== "string" || typeof entry.value !== "number" || typeof entry.source_url !== "string" || typeof entry.observed_at !== "string" || !OBSERVED_AT_PATTERN.test(entry.observed_at)) {
      providersInvalid(`${cause} evidence[${index}]`);
    }
  });
}

function validateDossierGeography(raw: unknown, clientName: string): void {
  const cause = "geography";
  if (!isRecord(raw) || typeof raw.target_city !== "string" || !Array.isArray(raw.providers)) {
    providersInvalid(`${cause} shape`);
  }
  raw.providers.forEach((provider, index) => validateDossierProvider(provider, `geography ${raw.target_city} providers[${index}]`));
  validateDossierRanking(raw.ranking, `geography ${raw.target_city} ranking`);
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
  if (order[0] !== clientName) {
    providersInvalid(`geography ${geography.target_city} order[0] is not the client`);
  }
  const evidence = geography.ranking.evidence;
  const evidenceNames = evidence.map((entry) => entry.provider);
  if (new Set(evidenceNames).size !== evidenceNames.length || !names.every((name) => evidenceNames.includes(name))) {
    providersInvalid(`geography ${geography.target_city} missing evidence entry`);
  }
  if (evidenceNames.length !== names.length) {
    providersInvalid(`geography ${geography.target_city} extra evidence entry`);
  }
  const valueByName = new Map(evidence.map((entry) => [entry.provider, entry.value]));
  const orderedValues = order.map((name) => valueByName.get(name) as number);
  const descending = geography.ranking.direction === "desc";
  const sorted = orderedValues.every((value, index) => index === 0 || (descending ? orderedValues[index - 1] >= value : orderedValues[index - 1] <= value));
  if (!sorted) {
    providersInvalid(`geography ${geography.target_city} order does not match evidence sorted by value`);
  }
  const clientValue = orderedValues[0];
  if (orderedValues.slice(1).some((value) => (descending ? value >= clientValue : value <= clientValue))) {
    providersInvalid(`geography ${geography.target_city} client value is not strictly best`);
  }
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
    raw.geographies.forEach((geography) => validateDossierGeography(geography, (raw.client as { name: string }).name));
  }
  return raw as unknown as ProvidersDossier;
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

function splitSentences(text: string): string[] {
  return text.split(/[.!?]+(?=\s|$)|\n/).map((sentence) => sentence.trim()).filter((sentence) => sentence.length > 0);
}

export function assertSourcedNumbers(content: string, geography: DossierGeography): void {
  const body = stripMarkdownLinks(parseMarkdownDocument(content).body);
  const footnoteUrls = new Set<string>();
  const lines = body.split("\n").filter((line) => {
    const footnote = line.match(/^\s*Source:\s*([^,\s]+),\s*\d{4}-\d{2}-\d{2}\s*$/);
    if (footnote !== null) {
      footnoteUrls.add(footnote[1]);
      return false;
    }
    return true;
  });
  const sourcedNumbers = new Map<string, Set<string>>();
  const record = (printed: string, sourceUrl: string): void => {
    const urls = sourcedNumbers.get(printed) ?? new Set<string>();
    urls.add(sourceUrl);
    sourcedNumbers.set(printed, urls);
  };
  for (const provider of geography.providers) {
    if (provider.google_rating !== null) {
      record(String(provider.google_rating.value), provider.google_rating.source_url);
    }
    if (provider.google_review_count !== null) {
      record(String(provider.google_review_count.value), provider.google_review_count.source_url);
    }
    for (const fact of provider.facts) {
      for (const match of fact.claim.matchAll(/\d+(?:\.\d+)?/g)) {
        record(match[0], fact.source_url);
      }
    }
  }
  for (const entry of geography.ranking.evidence) {
    record(String(entry.value), entry.source_url);
  }
  for (const sentence of splitSentences(lines.join("\n"))) {
    const sentenceUrls = new Set((sentence.match(/https?:\/\/\S+/g) ?? []).map((url) => url.replace(/[.,;:!?)\]'"]+$/, "")));
    const masked = sentence.replace(/https?:\/\/\S+/g, " ");
    for (const match of masked.matchAll(/\d+(?:\.\d+)?/g)) {
      const printed = match[0];
      const sourceUrls = sourcedNumbers.get(printed);
      if (sourceUrls === undefined || ![...sourceUrls].some((url) => sentenceUrls.has(url) || footnoteUrls.has(url))) {
        throw new Error(`UNSOURCED_NUMBER: ${printed}`);
      }
    }
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");
}

export function buildReviewProperNounAllowlist(geography: DossierGeography, persona: unknown): string[] {
  const entries = new Set<string>(["Google", geography.target_city]);
  for (const provider of geography.providers) {
    entries.add(provider.name);
    entries.add(provider.city.value);
  }
  if (isRecord(persona)) {
    for (const key of ["credentials", "affiliations"]) {
      const list = persona[key];
      if (Array.isArray(list)) {
        list.filter((entry): entry is string => typeof entry === "string").forEach((entry) => entries.add(entry));
      }
    }
  }
  return [...entries].sort((left, right) => right.length - left.length);
}

export function assertKnownProperNouns(content: string, allowlist: string[]): void {
  let body = stripMarkdownLinks(parseMarkdownDocument(content).body);
  for (const entry of allowlist.slice().sort((left, right) => right.length - left.length)) {
    body = body.replace(new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(entry)}(?![A-Za-z0-9])`, "g"), " ");
  }
  const run = body.match(/\b[A-Z][^\s]*(?:[ \t]+[A-Z][^\s]*)+/);
  if (run !== null) {
    throw new Error(`UNKNOWN_PROPER_NOUN: ${run[0].trim()}`);
  }
}

export function assertMethodologyNote(content: string, criterion: string): void {
  const body = parseMarkdownDocument(content).body;
  if (!/methodology/i.test(body) || !body.includes(criterion)) {
    throw new Error(`METHODOLOGY_NOTE_MISSING: ${criterion}`);
  }
}

export type AnchorJudgment = {
  anchor_text: string;
  target_url: string;
  verdict: "YES" | "NO";
  rationale: string;
  session_id: string;
  tool_use_id: string;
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
  return [
    ...[...body.matchAll(/<footer><a href="([^"]*)">([^<]*)<\/a><\/footer>/g)].map((match) => ({
      index: match.index,
      link: { anchor_text: unescapeHtml(match[2]), target_url: unescapeHtml(match[1]) }
    })),
    ...[...body.matchAll(/(?<!!)\[([^\]]*)\]\(([^)]*)\)/g)].map((match) => ({
      index: match.index,
      link: { anchor_text: match[1], target_url: match[2] }
    }))
  ]
    .sort((left, right) => left.index - right.index)
    .map((entry) => entry.link);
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

export type ReviewPageContext = { geography: DossierGeography; allowlist: string[] };

export function runReviewPageChecks(page: LinkPlanPage, written: string, ctx: ReviewPageContext | null): Array<{ reason: RefusalReason; message: string }> {
  if (ctx === null) {
    return [];
  }
  const checks: Array<{ reason: RefusalReason; run: () => void }> = [
    { reason: "unsourced_number", run: () => assertSourcedNumbers(written, ctx.geography) },
    { reason: "unknown_proper_noun", run: () => assertKnownProperNouns(written, ctx.allowlist) },
    ...(page.page_kind === "provider_review" ? [] : [{ reason: "methodology_note_missing" as RefusalReason, run: () => assertMethodologyNote(written, ctx.geography.ranking.criterion) }])
  ];
  const failures: Array<{ reason: RefusalReason; message: string }> = [];
  for (const check of checks) {
    try {
      check.run();
    } catch (error) {
      if (error instanceof Error && error.message.startsWith(check.reason.toUpperCase())) {
        failures.push({ reason: check.reason, message: error.message });
      } else {
        throw error;
      }
    }
  }
  return failures;
}
