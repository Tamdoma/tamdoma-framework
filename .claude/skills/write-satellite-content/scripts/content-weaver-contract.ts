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
  | "deterministic_probe_rejected";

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
