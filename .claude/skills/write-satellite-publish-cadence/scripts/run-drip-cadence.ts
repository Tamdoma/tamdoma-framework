#!/usr/bin/env bun

import { randomUUID } from "crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import { currentSnapshot } from "../../../workspaces/seo/satellite-network/lib/deployed-snapshot";
import { networkConfigPath, networkControlRoot, networkLedgerPath, siteArtifactRoot } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import type { CycleIdea, UpdateCycle, UpdateIdea } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import { updateNetworkLedger } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { resolveRepoPathField } from "../../_shared/libraries/repo-paths";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { pageBodySha256 } from "../../write-satellite-content/scripts/content-weaver-contract";
import { applyCadenceCommit } from "./cycle-commit";
import type { DripPatchEntry } from "./cycle-commit";

type TriggerReason =
  | "scheduled_quarterly"
  | "persona_content_changed"
  | "force_flag"
  | "manual_invocation";
type PageKind = "blog_post" | "article";
type OutputMode = "full" | "typed_empty";
type DripState = "pending" | "active" | "paused" | "archived";
type PromptTemplateName =
  | "new-article"
  | "refresh-without-rewrite"
  | "internal-linking"
  | "outbound-authority-linking"
  | "dilutor-refresh";
type PromptTemplateVersions = Record<PromptTemplateName, string>;

type Args = {
  readonly networkId: string;
  readonly dryRun: boolean;
  readonly apply: boolean;
  readonly force: boolean;
};

type Config = {
  readonly network_id: string;
  readonly drip_cadence: {
    readonly quarter_length_days: number;
    readonly new_article_count_per_quarter: readonly [number, number];
    readonly refresh_cap_per_page_days: number;
    readonly internal_link_count_per_quarter: readonly [number, number];
    readonly internal_link_recency_window_days: number;
    readonly outbound_authority_count_per_quarter: readonly [number, number];
    readonly dilutor_refresh_quarter_days: number;
    readonly approved_authority_pool_path: string;
    readonly approved_dilutor_pool_path: string;
    readonly banned_outbound_domains?: readonly string[];
  };
};

type LedgerPhaseLogEntry = {
  readonly phase: string;
  readonly site_id: string | null;
  readonly status: string;
  readonly output_hash: string;
};

type Ledger = {
  readonly _schema_version: string;
  readonly config_hash?: string;
  readonly network_id: string;
  readonly current_state: string;
  readonly updated_at: string;
  readonly sites: readonly LedgerSite[];
  readonly phase_log: readonly LedgerPhaseLogEntry[];
  readonly update_cycles?: readonly UpdateCycle[] | null;
};

type LedgerSite = {
  readonly site_id: string;
  readonly site_type: string;
  readonly current_state: string;
  readonly domain: null | { readonly name: string };
  readonly drip_state: DripState;
  readonly drip_last_run_ts: string | null;
  readonly last_updated_at: string;
};

type Persona = {
  readonly _schema_version: string;
  readonly persona_id: string;
  readonly business_name: string;
  readonly voice: string;
};

type SitemapPage = {
  readonly url_path: string;
  readonly slug: string;
  readonly page_kind: string;
  readonly display_title: string;
  readonly topic_slug?: string;
  readonly subject?: string;
  readonly group?: string;
};

type Sitemap = {
  readonly site_id: string;
  readonly site_type: string;
  readonly pages: readonly SitemapPage[];
};

type WeaveManifest = {
  readonly site_id: string;
  readonly pages: readonly { readonly slug: string }[];
};

type SitePage = {
  readonly page_id: string;
  readonly slug: string;
  readonly title: string;
  readonly subject: string;
  readonly url: string;
  readonly topic_tags: readonly string[];
  readonly body_sha256: string;
};

type AuthorityPool = {
  readonly _schema_version: string;
  readonly network_id: string;
  readonly last_curated_at: string;
  readonly banned_domains: readonly string[];
  readonly site_domains: readonly { readonly site_id: string; readonly domain: string }[];
  readonly entries: readonly AuthorityEntry[];
};

type AuthorityEntry = {
  readonly url: string;
  readonly domain: string;
  readonly title: string;
  readonly source_url: string;
  readonly topic_category: string;
  readonly authority_rationale: string;
  readonly last_curated_at: string;
};

type DilutorPool = {
  readonly _schema_version: string;
  readonly network_id: string;
  readonly last_curated_at: string;
  readonly candidates: readonly DilutorCandidate[];
};

type DilutorCandidate = {
  readonly url: string;
  readonly title: string;
  readonly topic_category: string;
};

type DripHistory = {
  readonly refreshes: readonly { readonly page_id: string; readonly last_suggested_at: string }[];
  readonly internal_links: readonly { readonly source_page_id: string; readonly target_page_id: string; readonly last_suggested_at: string }[];
  readonly dilutor_refreshes: readonly { readonly replace_url: string; readonly last_suggested_at: string }[];
};

type Provenance = {
  readonly model_used: string;
  readonly prompt_template_version: string;
  readonly persona_id: string;
  readonly persona_schema_version: string;
};

type NewArticleDraft = {
  readonly idea_id: string;
  readonly subject: string;
  readonly title: string;
  readonly slug: string;
  readonly page_kind: PageKind;
  readonly group: string | null;
  readonly topic_tags: readonly string[];
  readonly rationale: string;
};
type RefreshDraft = {
  readonly idea_id: string;
  readonly page_id: string;
  readonly angle: string;
  readonly rationale: string;
};
type InternalLinkDraft = {
  readonly idea_id: string;
  readonly source_page_id: string;
  readonly target_page_id: string;
  readonly anchor_text_options: readonly string[];
  readonly topical_authority_rationale: string;
};
type OutboundAuthorityDraft = {
  readonly idea_id: string;
  readonly source_page_id: string;
  readonly target_url: string;
  readonly target_domain: string;
  readonly anchor_text_options: readonly string[];
  readonly authority_rationale: string;
};
type DilutorRefreshDraft = {
  readonly idea_id: string;
  readonly replace_url: string;
  readonly candidates: readonly { readonly url: string; readonly title: string; readonly verified: false }[];
  readonly rationale: string;
};

type NewArticleSuggestion = NewArticleDraft & { readonly provenance: Provenance };
type RefreshSuggestion = RefreshDraft & { readonly provenance: Provenance };
type InternalLinkSuggestion = InternalLinkDraft & { readonly provenance: Provenance };
type OutboundAuthoritySuggestion = OutboundAuthorityDraft & { readonly provenance: Provenance };
type DilutorRefreshSuggestion = DilutorRefreshDraft & { readonly provenance: Provenance };

type SuggestionBundle = {
  readonly _schema_version: "1.1.0";
  readonly network_id: string;
  readonly site_id: string;
  readonly run_id: string;
  readonly generated_at: string;
  readonly output_mode: OutputMode;
  readonly model_used: string;
  readonly prompt_template_version: string;
  readonly persona_id: string;
  readonly persona_schema_version: string;
  readonly paused_reason?: string;
  readonly halt_evidence?: string;
  readonly new_articles: readonly NewArticleSuggestion[];
  readonly refresh_without_rewrite: readonly RefreshSuggestion[];
  readonly internal_links: readonly InternalLinkSuggestion[];
  readonly outbound_authority_links: readonly OutboundAuthoritySuggestion[];
  readonly dilutor_refreshes: readonly DilutorRefreshSuggestion[];
};

type CannedIdeationOutput<T extends object> = {
  readonly _schema_version: "1.0.0";
  readonly prompt_template: PromptTemplateName;
  readonly prompt_hash: string;
  readonly model_used: string;
  readonly suggestions: readonly T[];
};

class DripCadenceError extends Error {
  constructor(readonly code: string, message: string) {
    super(`${code}: ${message}`);
  }
}

const parseArgs = (argv: readonly string[]): Args => {
  const networkIdIndex = argv.indexOf("--network-id");
  if (networkIdIndex < 0) throw new DripCadenceError("MISSING_INPUT", "--network-id is required");
  const networkId = argv[networkIdIndex + 1];
  if (networkId === undefined) throw new DripCadenceError("MISSING_INPUT", "--network-id value is required");
  return {
    networkId,
    dryRun: argv.includes("--dry-run"),
    apply: argv.includes("--apply"),
    force: argv.includes("--force")
  };
};

const runTimestamp = (): string => {
  const fixtureNow = process.env.DRIP_CADENCE_FIXTURE_NOW;
  const value = fixtureNow === undefined ? new Date().toISOString() : fixtureNow;
  if (Number.isNaN(Date.parse(value))) throw new DripCadenceError("INVALID_INPUT", `DRIP_CADENCE_FIXTURE_NOW ${value}`);
  return value;
};

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const readRequiredJson = <T>(path: string, label: string): T => {
  assert(existsSync(path), "MISSING_INPUT", `${label}: ${path}`);
  return readJson<T>(path);
};
const tryReadJson = <T>(path: string): T | undefined => {
  if (!existsSync(path)) return undefined;
  try {
    return readJson<T>(path);
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
};
const waitMs = (milliseconds: number): void => {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
};
const renameAtomic = (tmpPath: string, path: string): void => {
  let lastError: NodeJS.ErrnoException | undefined;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      renameSync(tmpPath, path);
      return;
    } catch (error) {
      const renameError = error as NodeJS.ErrnoException;
      if (renameError.code !== "EPERM" && renameError.code !== "EACCES") throw error;
      lastError = renameError;
      console.warn(JSON.stringify({
        level: "warn",
        event: "atomic_rename_retry",
        attempt,
        path,
        tmp_path: tmpPath,
        code: renameError.code
      }));
      waitMs(25 * attempt);
    }
  }
  throw new DripCadenceError("ATOMIC_WRITE_FAILED", JSON.stringify({
    path,
    tmp_path: tmpPath,
    code: lastError?.code,
    message: lastError?.message
  }));
};
const writeTextAtomic = (path: string, content: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  const tmpPath = `${path}.tmp.${process.pid}.${Date.now()}.${randomUUID()}`;
  writeFileSync(tmpPath, content);
  renameAtomic(tmpPath, path);
};
const promptTemplateText = (name: PromptTemplateName): string =>
  readFileSync(resolve(".claude", "skills", "write-satellite-publish-cadence", "kit", "prompt-templates", `${name}.md`), "utf8");
const promptMetadata = (name: PromptTemplateName): { readonly version: string; readonly promptHash: string } => {
  const template = promptTemplateText(name);
  const firstLine = template.split(/\r?\n/, 1)[0];
  const match = firstLine.match(/^# version: (\d+\.\d+\.\d+)$/);
  if (match === null) throw new DripCadenceError("PROMPT_TEMPLATE_INVALID", name);
  return { version: match[1], promptHash: sha256(template) };
};
const promptVersion = (name: PromptTemplateName): string => promptMetadata(name).version;
const promptTemplateVersions = (): PromptTemplateVersions => ({
  "new-article": promptVersion("new-article"),
  "refresh-without-rewrite": promptVersion("refresh-without-rewrite"),
  "internal-linking": promptVersion("internal-linking"),
  "outbound-authority-linking": promptVersion("outbound-authority-linking"),
  "dilutor-refresh": promptVersion("dilutor-refresh")
});
const domainOf = (url: string): string => new URL(url).hostname.replace(/^www\./, "").toLowerCase();
const assert: (condition: boolean, code: string, message: string) => asserts condition = (condition, code, message) => {
  if (!condition) throw new DripCadenceError(code, message);
};

const classifySite = (site: LedgerSite): "full" | "typed_empty" | "skipped" => {
  if (site.current_state === "halted") return "typed_empty";
  if ((site.current_state === "live" || site.current_state === "handed_off") && (site.drip_state === "pending" || site.drip_state === "active")) return "full";
  if ((site.current_state === "live" || site.current_state === "handed_off") && site.drip_state === "paused") return "typed_empty";
  return "skipped";
};

const daysSince = (timestamp: string, now: string): number =>
  (Date.parse(now) - Date.parse(timestamp)) / (24 * 60 * 60 * 1000);
const isWithinDays = (timestamp: string, now: string, days: number): boolean => daysSince(timestamp, now) < days;

const resolveFullRunEligibility = (
  site: LedgerSite,
  personaContentHash: string,
  latestPersonaHashes: ReadonlyMap<string, string>,
  args: Args,
  now: string,
  quarterLengthDays: number
): { readonly shouldRun: boolean; readonly triggerReason: TriggerReason; readonly skipReason: string } => {
  if (args.force) return { shouldRun: true, triggerReason: "force_flag", skipReason: "" };
  const latestPersonaHash = latestPersonaHashes.get(site.site_id);
  if (latestPersonaHash !== undefined && latestPersonaHash !== personaContentHash) {
    return { shouldRun: true, triggerReason: "persona_content_changed", skipReason: "" };
  }
  if (site.drip_state === "pending" || site.drip_last_run_ts === null) {
    return { shouldRun: true, triggerReason: "scheduled_quarterly", skipReason: "" };
  }
  if (daysSince(site.drip_last_run_ts, now) >= quarterLengthDays) {
    return { shouldRun: true, triggerReason: "scheduled_quarterly", skipReason: "" };
  }
  return {
    shouldRun: false,
    triggerReason: "manual_invocation",
    skipReason: `cadence_current:${site.drip_last_run_ts}`
  };
};

const resolveRunTrigger = (reasons: ReadonlySet<TriggerReason>): TriggerReason => {
  if (reasons.has("force_flag")) return "force_flag";
  if (reasons.has("persona_content_changed")) return "persona_content_changed";
  if (reasons.has("scheduled_quarterly")) return "scheduled_quarterly";
  return "manual_invocation";
};

const readLatestPersonaHashes = (logPath: string): Map<string, string> => {
  if (!existsSync(logPath)) return new Map();
  const latestPersonaHashes = new Map<string, string>();
  const lines = readFileSync(logPath, "utf8").split(/\r?\n/).filter((line) => line.length > 0);
  for (const line of lines) {
    const entry = JSON.parse(line) as { readonly persona_hashes: readonly { readonly site_id: string; readonly persona_content_hash: string }[] };
    for (const personaHash of entry.persona_hashes) {
      latestPersonaHashes.set(personaHash.site_id, personaHash.persona_content_hash);
    }
  }
  return latestPersonaHashes;
};

const loadDripHistory = (siteRoot: string): DripHistory => {
  const historyPath = resolve(siteRoot, "09-maintenance", "drip-history.json");
  if (!existsSync(historyPath)) return { refreshes: [], internal_links: [], dilutor_refreshes: [] };
  return readJson<DripHistory>(historyPath);
};

const sitemapPathFor = (siteRoot: string): string => resolve(siteRoot, "03-ia", "sitemap.json");

// D1: sitemap entries (order preserved) intersected with the weave manifest,
// page bodies hashed from 04-content/pages/<slug>.md. Callers assert the
// ledger domain before this runs.
const sitePages = (siteRoot: string, domainName: string, sitemap: Sitemap): SitePage[] => {
  const manifestPath = resolve(siteRoot, "04-content", "weave-manifest.json");
  assert(existsSync(manifestPath), "MISSING_INPUT", manifestPath);
  const manifest = readJson<WeaveManifest>(manifestPath);
  const manifestSlugs = new Set(manifest.pages.map((page) => page.slug));
  return sitemap.pages.filter((page) => manifestSlugs.has(page.slug)).map((page) => {
    const pagePath = resolve(siteRoot, "04-content", "pages", `${page.slug}.md`);
    assert(existsSync(pagePath), "MISSING_INPUT", pagePath);
    return {
      page_id: page.slug,
      slug: page.slug,
      title: page.display_title,
      subject: page.subject ?? page.display_title,
      url: `https://${domainName}${page.url_path}`,
      topic_tags: page.topic_slug === undefined ? [page.page_kind] : [page.page_kind, page.topic_slug],
      body_sha256: pageBodySha256(pagePath)
    };
  });
};

// D5: every page the deployed snapshot published must still exist in the live
// inventory (sitemap, weave manifest, body). No snapshot publishes nothing.
const assertPublishedPages = async (networkId: string, siteId: string, siteRoot: string, sitemap: Sitemap): Promise<void> => {
  const snapshot = await currentSnapshot(networkId, siteId);
  if (snapshot === null) return;
  const snapshotManifestPath = resolve(snapshot.tree_root, "04-content", "weave-manifest.json");
  if (!existsSync(snapshotManifestPath)) return;
  const publishedSlugs = readJson<WeaveManifest>(snapshotManifestPath).pages.map((page) => page.slug);
  const liveManifestPath = resolve(siteRoot, "04-content", "weave-manifest.json");
  assert(existsSync(liveManifestPath), "MISSING_INPUT", liveManifestPath);
  const liveSlugs = new Set(readJson<WeaveManifest>(liveManifestPath).pages.map((page) => page.slug));
  const sitemapSlugs = new Set(sitemap.pages.map((page) => page.slug));
  for (const slug of publishedSlugs) {
    const bodyPath = resolve(siteRoot, "04-content", "pages", `${slug}.md`);
    assert(sitemapSlugs.has(slug) && liveSlugs.has(slug) && existsSync(bodyPath), "PUBLISHED_PAGE_MISSING", `${siteId}: ${slug}`);
  }
};

const openCycleId = (ledger: Ledger): string | null => {
  const cycles = ledger.update_cycles ?? [];
  const last = cycles.length === 0 ? undefined : cycles[cycles.length - 1];
  return last !== undefined && last.sites.some((site) => site.state === "open") ? last.cycle_id : null;
};

// D9: the site's deployed snapshot must equal both the last completed
// 09-deploy output_hash and the live dist tree hash (deploy-core pattern).
const baselineFor = async (networkId: string, siteId: string, siteRoot: string, ledger: Ledger): Promise<{ readonly revision: string; readonly distTreeHash: string }> => {
  const snapshot = await currentSnapshot(networkId, siteId);
  if (snapshot === null) throw new DripCadenceError("UPDATE_BASELINE_MISSING", siteId);
  const deployHash = ledger.phase_log
    .filter((entry) => entry.site_id === siteId && entry.phase === "09-deploy" && entry.status === "completed")
    .at(-1)?.output_hash ?? null;
  const distHash = await treeHash(resolve(siteRoot, "07-build", "dist"), []).catch((): null => null);
  if (deployHash === null || distHash === null || snapshot.meta.dist_tree_hash !== deployHash || snapshot.meta.dist_tree_hash !== distHash) {
    throw new DripCadenceError("UPDATE_BASELINE_MISMATCH", siteId);
  }
  return { revision: snapshot.meta.revision, distTreeHash: snapshot.meta.dist_tree_hash };
};

// D24: bundle suggestion to cycle UpdateIdea; internal_link and
// outbound_authority rationales and the outbound target_domain drop out.
const cycleIdeas = (bundle: SuggestionBundle, pages: readonly SitePage[]): CycleIdea[] => {
  const hashByPageId = new Map(pages.map((page) => [page.page_id, page.body_sha256]));
  const sourceHash = (pageId: string): string => {
    const hash = hashByPageId.get(pageId);
    assert(hash !== undefined, "MISSING_INPUT", `${bundle.site_id} page_id ${pageId}`);
    return hash;
  };
  const ideas: UpdateIdea[] = [
    ...bundle.new_articles.map((suggestion): UpdateIdea => {
      if (suggestion.page_kind === "article") {
        assert(typeof suggestion.group === "string" && suggestion.group.length > 0, "MISSING_INPUT", `${bundle.site_id}: ${suggestion.idea_id}: article group missing`);
        return {
          kind: "new_article",
          idea_id: suggestion.idea_id,
          subject: suggestion.subject,
          title: suggestion.title,
          slug: suggestion.slug,
          page_kind: "article",
          group: suggestion.group,
          rationale: suggestion.rationale
        };
      }
      assert(suggestion.group === null, "INVALID_INPUT", `${bundle.site_id}: ${suggestion.idea_id}: blog_post group must be null`);
      return {
        kind: "new_article",
        idea_id: suggestion.idea_id,
        subject: suggestion.subject,
        title: suggestion.title,
        slug: suggestion.slug,
        page_kind: "blog_post",
        group: suggestion.group,
        rationale: suggestion.rationale
      };
    }),
    ...bundle.refresh_without_rewrite.map((suggestion): UpdateIdea => ({
      kind: "refresh",
      idea_id: suggestion.idea_id,
      slug: suggestion.page_id,
      source_body_sha256: sourceHash(suggestion.page_id),
      angle: suggestion.angle,
      rationale: suggestion.rationale
    })),
    ...bundle.internal_links.map((suggestion): UpdateIdea => ({
      kind: "internal_link",
      idea_id: suggestion.idea_id,
      slug: suggestion.source_page_id,
      source_body_sha256: sourceHash(suggestion.source_page_id),
      target_slug: suggestion.target_page_id,
      anchor_text_options: [...suggestion.anchor_text_options]
    })),
    ...bundle.outbound_authority_links.map((suggestion): UpdateIdea => ({
      kind: "outbound_authority",
      idea_id: suggestion.idea_id,
      slug: suggestion.source_page_id,
      source_body_sha256: sourceHash(suggestion.source_page_id),
      target_url: suggestion.target_url,
      anchor_text_options: [...suggestion.anchor_text_options]
    })),
    ...bundle.dilutor_refreshes.map((suggestion): UpdateIdea => ({
      kind: "dilutor_refresh",
      idea_id: suggestion.idea_id,
      replace_url: suggestion.replace_url,
      candidate_urls: suggestion.candidates.map((candidate) => candidate.url)
    }))
  ];
  return ideas.map((idea): CycleIdea => ({ idea, outcome: { status: "pending" }, planned_slug: null }));
};

const assertPageKindEnum = (bundle: SuggestionBundle): void => {
  for (const suggestion of bundle.new_articles) {
    assert(suggestion.page_kind === "blog_post" || suggestion.page_kind === "article", "INVALID_PAGE_KIND", `${bundle.site_id}: ${suggestion.idea_id}`);
  }
};

// The ban policy is the control config's inline list; siblings come from the
// ledger's site domains.
const bannedOutboundDomains = (domains: readonly string[] | undefined): readonly string[] => {
  assert(Array.isArray(domains), "MISSING_INPUT", "drip_cadence.banned_outbound_domains");
  return [...new Set(domains.map((domain) => domain.toLowerCase()))];
};

const ledgerSiblingDomains = (ledger: Ledger): readonly string[] =>
  [...new Set(ledger.sites.flatMap((site) =>
    site.domain === null || site.domain.name.length === 0 ? [] : [site.domain.name.toLowerCase()]
  ))];

const validatePreflight = (
  config: Config,
  ledger: Ledger,
  authorityPool: AuthorityPool,
  dilutorPool: DilutorPool,
  effectiveBannedDomains: readonly string[],
  siblingDomains: readonly string[]
): void => {
  assert(ledger.network_id === config.network_id, "NETWORK_ID_MISMATCH", `${ledger.network_id} != ${config.network_id}`);
  assert(authorityPool.network_id === config.network_id, "NETWORK_ID_MISMATCH", "approved authority pool network mismatch");
  assert(dilutorPool.network_id === config.network_id, "NETWORK_ID_MISMATCH", "approved dilutor pool network mismatch");
  for (const entry of authorityPool.entries) {
    const entryDomain = entry.domain.toLowerCase();
    assert(typeof entry.source_url === "string" && entry.source_url.length > 0, "AUTHORITY_POOL_EVIDENCE_MISSING", entry.url);
    assert(typeof entry.topic_category === "string" && entry.topic_category.length > 0, "AUTHORITY_POOL_EVIDENCE_MISSING", entry.url);
    assert(typeof entry.authority_rationale === "string" && entry.authority_rationale.length > 0, "AUTHORITY_POOL_EVIDENCE_MISSING", entry.url);
    assert(typeof entry.last_curated_at === "string" && entry.last_curated_at.length > 0, "AUTHORITY_POOL_EVIDENCE_MISSING", entry.url);
    assert(!effectiveBannedDomains.includes(entryDomain), "BANNED_DOMAIN_TARGET", entry.url);
    assert(!siblingDomains.includes(entryDomain), "SATELLITE_SIBLING_TARGET", entry.url);
  }
};

const emptyBundle = (config: Config, site: LedgerSite, persona: Persona, now: string, reason: string, runId: string): SuggestionBundle => ({
  _schema_version: "1.1.0",
  network_id: config.network_id,
  site_id: site.site_id,
  run_id: runId,
  generated_at: now,
  output_mode: "typed_empty",
  model_used: "not_applicable",
  prompt_template_version: "not_applicable",
  persona_id: persona.persona_id,
  persona_schema_version: persona._schema_version,
  paused_reason: site.drip_state === "paused" ? reason : undefined,
  halt_evidence: site.current_state === "halted" ? reason : undefined,
  new_articles: [],
  refresh_without_rewrite: [],
  internal_links: [],
  outbound_authority_links: [],
  dilutor_refreshes: []
});

const llmIdeate = <T extends object>(
  cannedDir: string,
  templateName: PromptTemplateName,
  persona: Persona,
  siteId: string,
  liveDrafts: () => readonly T[]
): { readonly modelUsed: string; readonly promptTemplateVersion: string; readonly suggestions: readonly (T & { readonly provenance: Provenance })[] } => {
  const metadata = promptMetadata(templateName);
  const siteCannedPath = resolve(cannedDir, `${metadata.promptHash}.${siteId}.json`);
  const cannedPath = existsSync(siteCannedPath) ? siteCannedPath : resolve(cannedDir, `${metadata.promptHash}.json`);
  const cannedOutput = existsSync(cannedPath)
    ? readJson<CannedIdeationOutput<T>>(cannedPath)
    : undefined;
  if (cannedOutput !== undefined) {
    assert(cannedOutput.prompt_template === templateName, "FIXTURE_PROMPT_MISMATCH", cannedPath);
    assert(cannedOutput.prompt_hash === metadata.promptHash, "FIXTURE_PROMPT_MISMATCH", cannedPath);
  }
  const modelUsed = cannedOutput?.model_used ?? "local-deterministic";
  const provenance: Provenance = {
    model_used: modelUsed,
    prompt_template_version: metadata.version,
    persona_id: persona.persona_id,
    persona_schema_version: persona._schema_version
  };
  const drafts = cannedOutput?.suggestions ?? liveDrafts();
  return {
    modelUsed,
    promptTemplateVersion: metadata.version,
    suggestions: drafts.map((draft) => ({ ...draft, provenance }))
  };
};

const fullBundle = (
  cannedDir: string,
  config: Config,
  site: LedgerSite,
  persona: Persona,
  pages: readonly SitePage[],
  history: DripHistory,
  authorityPool: AuthorityPool,
  dilutorPool: DilutorPool,
  bannedDomains: readonly string[],
  siblingDomains: readonly string[],
  now: string,
  runId: string,
  pageKind: PageKind,
  draftGroup: string | null,
  seenTitles: Set<string>,
  seenSlugs: Set<string>
): { readonly bundle: SuggestionBundle; readonly titlesDropped: number } => {
  const firstPage = pages[0];
  assert(firstPage !== undefined, "MISSING_INPUT", `${site.site_id} site pages empty`);
  assert(pages.length >= 2, "MISSING_INPUT", `${site.site_id} needs at least two pages for internal linking`);
  const refreshPages = pages.filter((page) =>
    !history.refreshes.some((refresh) =>
      refresh.page_id === page.page_id && isWithinDays(refresh.last_suggested_at, now, config.drip_cadence.refresh_cap_per_page_days)
    )
  );
  const internalPair = pages.flatMap((source) =>
    pages.filter((target) =>
      target.page_id !== source.page_id &&
      !history.internal_links.some((link) =>
        link.source_page_id === source.page_id &&
        link.target_page_id === target.page_id &&
        isWithinDays(link.last_suggested_at, now, config.drip_cadence.internal_link_recency_window_days)
      )
    ).map((target) => ({ source, target }))
  )[0];
  const allowedAuthority = authorityPool.entries.filter((entry) =>
    !bannedDomains.includes(entry.domain.toLowerCase()) && !siblingDomains.includes(entry.domain.toLowerCase())
  );
  assert(allowedAuthority.length > 0, "MISSING_INPUT", "approved authority pool has no usable external entries");
  const dilutorCandidates = dilutorPool.candidates.slice(0, 3);
  assert(dilutorCandidates.length === 3, "MISSING_INPUT", "approved dilutor pool needs at least three candidates");
  const newArticlesRaw = llmIdeate<NewArticleDraft>(cannedDir, "new-article", persona, site.site_id, () =>
    pages.slice(0, config.drip_cadence.new_article_count_per_quarter[0]).map((page, index) => {
      if (pageKind === "article") {
        assert(draftGroup !== null, "MISSING_INPUT", `${site.site_id}: no topic_hub group in sitemap`);
      }
      return {
        idea_id: `${site.site_id}-new-${index + 1}`,
        subject: page.subject,
        title: `${page.title} seasonal guide`,
        slug: `${page.slug}-seasonal-guide`,
        page_kind: pageKind,
        group: draftGroup,
        topic_tags: page.topic_tags,
        rationale: `Extends ${persona.business_name} coverage around ${page.title}.`
      };
    })
  );
  // D3-D4: drop new_article drafts whose folded title or exact slug is
  // already taken (sibling sitemaps or an earlier draft this run; first
  // wins).
  let titlesDropped = 0;
  const newArticleSuggestions = newArticlesRaw.suggestions.filter((suggestion) => {
    const folded = suggestion.title.trim().toLowerCase();
    if (seenTitles.has(folded) || seenSlugs.has(suggestion.slug)) {
      titlesDropped += 1;
      return false;
    }
    seenTitles.add(folded);
    seenSlugs.add(suggestion.slug);
    return true;
  });
  const refreshWithoutRewrite = llmIdeate<RefreshDraft>(cannedDir, "refresh-without-rewrite", persona, site.site_id, () =>
    refreshPages.map((page, index) => ({
      idea_id: `${site.site_id}-refresh-${index + 1}`,
      page_id: page.page_id,
      angle: `Add a current maintenance note to ${page.title}.`,
      rationale: "Keeps the page useful without rewriting the core content."
    }))
  );
  const internalLinks = llmIdeate<InternalLinkDraft>(cannedDir, "internal-linking", persona, site.site_id, () =>
    internalPair === undefined ? [] : [
      {
        idea_id: `${site.site_id}-internal-1`,
        source_page_id: internalPair.source.page_id,
        target_page_id: internalPair.target.page_id,
        anchor_text_options: [internalPair.target.title, `${internalPair.target.topic_tags[0]} tips`],
        topical_authority_rationale: "Connects closely related pages within the same site."
      }
    ]
  );
  const outboundAuthorityLinks = llmIdeate<OutboundAuthorityDraft>(cannedDir, "outbound-authority-linking", persona, site.site_id, () => [
    {
      idea_id: `${site.site_id}-authority-1`,
      source_page_id: firstPage.page_id,
      target_url: allowedAuthority[0].url,
      target_domain: allowedAuthority[0].domain,
      anchor_text_options: [allowedAuthority[0].title],
      authority_rationale: allowedAuthority[0].authority_rationale
    }
  ]);
  const dilutorRefreshes = llmIdeate<DilutorRefreshDraft>(cannedDir, "dilutor-refresh", persona, site.site_id, () => [
    {
      idea_id: `${site.site_id}-dilutor-1`,
      replace_url: history.dilutor_refreshes[0]?.replace_url ?? "https://old-dilutor.example/resource",
      candidates: dilutorCandidates.map((candidate) => ({
        url: candidate.url,
        title: candidate.title,
        verified: false
      })),
      rationale: "Refreshes an old neutral authority reference with curated replacements."
    }
  ]);
  return {
    bundle: {
      _schema_version: "1.1.0",
      network_id: config.network_id,
      site_id: site.site_id,
      run_id: runId,
      generated_at: now,
      output_mode: "full",
      model_used: newArticlesRaw.modelUsed,
      prompt_template_version: newArticlesRaw.promptTemplateVersion,
      persona_id: persona.persona_id,
      persona_schema_version: persona._schema_version,
      new_articles: newArticleSuggestions,
      refresh_without_rewrite: refreshWithoutRewrite.suggestions,
      internal_links: internalLinks.suggestions,
      outbound_authority_links: outboundAuthorityLinks.suggestions,
      dilutor_refreshes: dilutorRefreshes.suggestions
    },
    titlesDropped
  };
};

const validatePostSuggest = (bundle: SuggestionBundle, config: Config, bannedDomains: readonly string[], siblingDomains: readonly string[]): void => {
  assertPageKindEnum(bundle);
  assert(bundle.new_articles.length <= config.drip_cadence.new_article_count_per_quarter[1], "CAP_OVERFLOW", `${bundle.site_id}: new_articles`);
  assert(bundle.internal_links.length <= config.drip_cadence.internal_link_count_per_quarter[1], "CAP_OVERFLOW", `${bundle.site_id}: internal_links`);
  assert(bundle.outbound_authority_links.length <= config.drip_cadence.outbound_authority_count_per_quarter[1], "CAP_OVERFLOW", `${bundle.site_id}: outbound_authority_links`);
  for (const suggestion of bundle.internal_links) {
    assert(suggestion.source_page_id !== suggestion.target_page_id, "SELF_TARGET_INTERNAL_LINK", bundle.site_id);
  }
  for (const suggestion of bundle.outbound_authority_links) {
    const domain = suggestion.target_domain.toLowerCase();
    assert(!siblingDomains.includes(domain), "SATELLITE_SIBLING_TARGET", suggestion.target_url);
    assert(!bannedDomains.includes(domain), "BANNED_DOMAIN_TARGET", suggestion.target_url);
  }
  for (const swap of bundle.dilutor_refreshes) {
    const replaced = swap.replace_url;
    for (const candidate of swap.candidates) {
      assert(candidate.url !== replaced, "SELF_REPLACEMENT_DILUTOR", candidate.url);
      assert(!bannedDomains.includes(domainOf(candidate.url)), "BANNED_DOMAIN_TARGET", candidate.url);
    }
  }
};

const main = async (): Promise<void> => {
  const args = parseArgs(process.argv.slice(2));
  const networkId = args.networkId;
  const controlRoot = networkControlRoot(networkId);
  const cannedDir = resolve(controlRoot, "..", "canned-llm-output");
  const runId = randomUUID();
  const startedAt = runTimestamp();
  const config = readRequiredJson<Config>(networkConfigPath(networkId), "network config");
  assert(config.network_id === networkId, "NETWORK_ID_MISMATCH", `config network_id ${config.network_id} != --network-id ${networkId}`);
  const ledgerPath = networkLedgerPath(networkId);
  const ledger = readRequiredJson<Ledger>(ledgerPath, "ledger");
  const isCycleLedger = ledger._schema_version === "0.4.0";
  // Frozen 0.3.0 ledgers accept no mutation; the read path (--dry-run) is unchanged.
  if (args.apply && !isCycleLedger) {
    throw new DripCadenceError("DRIP_APPLY_FROZEN_LEDGER", `ledger_version=${ledger._schema_version} --apply writes nothing on a frozen ledger`);
  }
  if (isCycleLedger) {
    const openCycle = openCycleId(ledger);
    if (openCycle !== null) {
      throw new DripCadenceError("UPDATE_CYCLE_OPEN", `cycle=${openCycle}`);
    }
    const configHash = sha256(stableJsonForHash(config as never));
    assert(ledger.config_hash === configHash, "CONFIG_HASH_MISMATCH", `${ledgerPath}: recorded ${ledger.config_hash ?? "<missing>"} != config ${configHash}`);
  }
  const authorityPool = readRequiredJson<AuthorityPool>(resolveRepoPathField(config.drip_cadence.approved_authority_pool_path), "approved authority pool");
  const dilutorPool = readRequiredJson<DilutorPool>(resolveRepoPathField(config.drip_cadence.approved_dilutor_pool_path), "approved dilutor pool");
  const bannedDomains = bannedOutboundDomains(config.drip_cadence.banned_outbound_domains);
  const siblingDomains = ledgerSiblingDomains(ledger);
  validatePreflight(config, ledger, authorityPool, dilutorPool, bannedDomains, siblingDomains);
  const logPath = resolve(controlRoot, "drip-cadence.log.jsonl");
  const latestPersonaHashes = readLatestPersonaHashes(logPath);

  // D3 seeds folded titles and exact slugs from every readable sitemap in
  // ledger order. Processed (non-skipped, eligible) sites require the
  // sitemap (D2); skipped and ineligible sites contribute opportunistically,
  // and a corrupt file contributes nothing.
  const seenTitles = new Set<string>();
  const seenSlugs = new Set<string>();
  const prepared: { readonly site: LedgerSite; readonly siteRoot: string; readonly classification: "full" | "typed_empty"; readonly persona: Persona; readonly sitemap: Sitemap }[] = [];
  const skipped: { readonly site_id: string; readonly reason: string }[] = [];
  const personaHashes: { readonly site_id: string; readonly persona_content_hash: string; readonly persona_schema_version: string }[] = [];
  const triggerReasons = new Set<TriggerReason>();
  for (const site of ledger.sites) {
    const classification = classifySite(site);
    const siteRoot = siteArtifactRoot(config.network_id, site.site_id);
    const sitemapPath = sitemapPathFor(siteRoot);
    const opportunisticSitemap = tryReadJson<Sitemap>(sitemapPath);
    if (opportunisticSitemap !== undefined) {
      for (const page of opportunisticSitemap.pages) {
        seenTitles.add(page.display_title.trim().toLowerCase());
        seenSlugs.add(page.slug);
      }
    }
    if (classification === "skipped") {
      skipped.push({ site_id: site.site_id, reason: `${site.current_state}/${site.drip_state}` });
      continue;
    }
    const personaPath = resolve(siteRoot, "01-persona", "persona.json");
    assert(existsSync(personaPath), "MISSING_INPUT", personaPath);
    const personaRaw = readFileSync(personaPath, "utf8");
    const persona = JSON.parse(personaRaw) as Persona;
    const personaContentHash = sha256(personaRaw);
    personaHashes.push({ site_id: site.site_id, persona_content_hash: personaContentHash, persona_schema_version: persona._schema_version });
    const eligibility = classification === "full"
      ? resolveFullRunEligibility(site, personaContentHash, latestPersonaHashes, args, startedAt, config.drip_cadence.quarter_length_days)
      : { shouldRun: true, triggerReason: args.force ? "force_flag" as const : "manual_invocation" as const, skipReason: "" };
    if (!eligibility.shouldRun) {
      skipped.push({ site_id: site.site_id, reason: eligibility.skipReason });
      continue;
    }
    assert(existsSync(sitemapPath), "MISSING_INPUT", sitemapPath);
    const sitemap = opportunisticSitemap ?? readJson<Sitemap>(sitemapPath);
    if (classification === "full") {
      await assertPublishedPages(networkId, site.site_id, siteRoot, sitemap);
    }
    triggerReasons.add(eligibility.triggerReason);
    prepared.push({ site, siteRoot, classification, persona, sitemap });
  }

  const bundlePathFor = (siteRoot: string): string => resolve(siteRoot, "09-maintenance", "drip-suggestions.json");
  const processed: {
    readonly site: LedgerSite;
    readonly siteRoot: string;
    readonly bundle: SuggestionBundle;
    readonly text: string;
    readonly pages: readonly SitePage[];
  }[] = [];
  const deferBundleWrites = isCycleLedger && args.apply;
  let titlesDroppedDuplicate = 0;
  for (const { site, siteRoot, classification, persona, sitemap } of prepared) {
    let bundle: SuggestionBundle;
    let pages: readonly SitePage[] = [];
    if (classification === "typed_empty") {
      bundle = emptyBundle(config, site, persona, startedAt, `${site.current_state}/${site.drip_state}`, runId);
    } else {
      const domain = site.domain;
      assert(domain !== null && typeof domain.name === "string" && domain.name.length > 0, "MISSING_INPUT", ledgerPath);
      pages = sitePages(siteRoot, domain.name, sitemap);
      const pageKind: PageKind = site.site_type === "partner_business" ? "blog_post" : "article";
      // D2: article drafts take the first topic_hub group in sitemap order;
      // blog_post drafts carry no group. Canned output supplies its own.
      const draftGroup = pageKind === "article"
        ? sitemap.pages.find((page) => page.page_kind === "topic_hub" && typeof page.group === "string" && page.group.length > 0)?.group ?? null
        : null;
      const drafted = fullBundle(cannedDir, config, site, persona, pages, loadDripHistory(siteRoot), authorityPool, dilutorPool, bannedDomains, siblingDomains, startedAt, runId, pageKind, draftGroup, seenTitles, seenSlugs);
      titlesDroppedDuplicate += drafted.titlesDropped;
      bundle = drafted.bundle;
    }
    validatePostSuggest(bundle, config, bannedDomains, siblingDomains);
    const text = `${JSON.stringify(bundle, null, 2)}
`;
    processed.push({ site, siteRoot, bundle, text, pages });
    if (!args.dryRun && !deferBundleWrites) {
      writeTextAtomic(bundlePathFor(siteRoot), text);
    }
  }

  // D9: baseline agreement on --apply and --dry-run, cycle members only
  // (live, full-output, at least one idea). Handed-off sites are excluded.
  const liveFull = processed.filter((entry) => entry.bundle.output_mode === "full" && entry.site.current_state === "live");
  const ideaCount = (bundle: SuggestionBundle): number =>
    bundle.new_articles.length + bundle.refresh_without_rewrite.length + bundle.internal_links.length + bundle.outbound_authority_links.length + bundle.dilutor_refreshes.length;
  const cycleMembers = liveFull.filter((entry) => ideaCount(entry.bundle) > 0);
  const baselines = new Map<string, { readonly revision: string; readonly distTreeHash: string }>();
  if (isCycleLedger && (args.apply || args.dryRun)) {
    for (const entry of cycleMembers) {
      baselines.set(entry.site.site_id, await baselineFor(config.network_id, entry.site.site_id, entry.siteRoot, ledger));
    }
  }

  const trigger = resolveRunTrigger(triggerReasons);
  const proposedLedgerPatch = liveFull.map((entry) => ({
    site_id: entry.bundle.site_id,
    drip_state: "active" as const,
    drip_last_run_ts: startedAt
  }));
  const runModelUsed = processed.find((entry) => entry.bundle.output_mode === "full")?.bundle.model_used ?? "not_applicable";
  let finishedAt = new Date().toISOString();
  if (finishedAt === startedAt && proposedLedgerPatch.length > 0) {
    waitMs(1);
    finishedAt = new Date().toISOString();
  }
  // D10/D22: cycle_id equals run_id; null exactly when this run did not commit.
  const cycleId = !args.dryRun && deferBundleWrites && cycleMembers.length > 0 ? runId : null;
  const logEntry = {
    _schema_version: "1.0.0",
    run_id: runId,
    cycle_id: cycleId,
    titles_dropped_duplicate: titlesDroppedDuplicate,
    started_at: startedAt,
    finished_at: finishedAt,
    runtime_ms: Date.parse(finishedAt) - Date.parse(startedAt),
    network_id: config.network_id,
    trigger_reason: trigger,
    model_used: runModelUsed,
    prompt_template_version: promptTemplateVersions(),
    persona_hashes: personaHashes,
    last_curated_at: {
      approved_authority_pool: authorityPool.last_curated_at,
      approved_dilutor_pool: dilutorPool.last_curated_at
    },
    sites_processed: processed.map((entry) => entry.bundle.site_id),
    sites_skipped: skipped,
    suggestions_emitted_per_class: {
      new_articles: processed.reduce((total, entry) => total + entry.bundle.new_articles.length, 0),
      refresh_without_rewrite: processed.reduce((total, entry) => total + entry.bundle.refresh_without_rewrite.length, 0),
      internal_links: processed.reduce((total, entry) => total + entry.bundle.internal_links.length, 0),
      outbound_authority_links: processed.reduce((total, entry) => total + entry.bundle.outbound_authority_links.length, 0),
      dilutor_refreshes: processed.reduce((total, entry) => total + entry.bundle.dilutor_refreshes.length, 0)
    },
    proposed_ledger_patch: proposedLedgerPatch
  };

  if (args.dryRun) {
    console.log(JSON.stringify({ bundles: processed.map((entry) => entry.bundle), log_entry: logEntry }, null, 2));
    return;
  }

  if (deferBundleWrites && cycleMembers.length > 0) {
    // D10-D11: hash the exact bundle bytes, commit cycle plus drip patch under
    // the ledger lock (in-lock UPDATE_CYCLE_OPEN recheck), then write bundles,
    // then append the log. Any refusal leaves all bytes unchanged.
    const cycle: UpdateCycle = {
      cycle_id: runId,
      opened_at: startedAt,
      gate_intent: null,
      sites: cycleMembers.map((entry) => {
        const baseline = baselines.get(entry.site.site_id);
        assert(baseline !== undefined, "UPDATE_BASELINE_MISSING", entry.site.site_id);
        return {
          site_id: entry.site.site_id,
          suggestions_sha256: sha256(entry.text),
          baseline_revision: baseline.revision,
          baseline_dist_tree_hash: baseline.distTreeHash,
          ideas: cycleIdeas(entry.bundle, entry.pages),
          state: "open" as const
        };
      })
    };
    const patch: DripPatchEntry[] = liveFull.map((entry) => ({ site_id: entry.site.site_id, drip_last_run_ts: startedAt }));
    await updateNetworkLedger(ledgerPath, (current) => applyCadenceCommit(current, cycle, patch));
    for (const entry of processed) {
      writeTextAtomic(bundlePathFor(entry.siteRoot), entry.text);
    }
    appendFileSync(logPath, `${JSON.stringify(logEntry)}\n`);
  } else {
    if (deferBundleWrites) {
      for (const entry of processed) {
        writeTextAtomic(bundlePathFor(entry.siteRoot), entry.text);
      }
    }
    appendFileSync(logPath, `${JSON.stringify(logEntry)}\n`);
  }

  console.log(`network_id=${config.network_id} trigger_reason=${trigger} sites_processed=${processed.length} sites_skipped=${skipped.length} ledger_patches=${proposedLedgerPatch.length} cycle_id=${cycleId ?? "null"}`);
};

await main();
