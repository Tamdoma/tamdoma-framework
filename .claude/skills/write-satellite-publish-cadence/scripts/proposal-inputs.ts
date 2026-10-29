// Shared drip-cadence inputs: site classification, run trigger, recency
// derivation, domain policy, citations and the recorded proposal load. The
// engine (run-drip-cadence.ts) and the producer context helper
// (proposal-context.ts) import these so one module owns every rule.

import { existsSync, readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import { repoRoot } from "../../../hooks/infrastructure/paths";
import type { UpdateCycle } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import { deployedSiteIds } from "../../../workspaces/seo/satellite-network/lib/deployed-set";
import { siteArtifactRoot } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import {
  DILUTOR_MAX_SITES_PER_URL,
  dilutorKeepers,
  dilutorsUrlSet,
  projectedDilutorTally
} from "../../arch-plan-satellite-network/scripts/dilutor-contract";
import type { DilutorTally } from "../../arch-plan-satellite-network/scripts/dilutor-contract";
import { loadDilutors } from "../../arch-plan-satellite-network/scripts/link-plan-contract";

export type TriggerReason = "scheduled_quarterly" | "persona_content_changed" | "force_flag" | "manual_invocation";
export type OutputMode = "full" | "typed_empty";
export type SiteClassification = "full" | "typed_empty" | "skipped";
export type DripState = "pending" | "active" | "paused" | "archived";
export type CountRange = readonly [number, number];

export type DripCadenceConfig = {
  readonly quarter_length_days: number;
  readonly new_article_count_per_quarter: CountRange;
  readonly refresh_cap_per_page_days: number;
  readonly internal_link_count_per_quarter: CountRange;
  readonly internal_link_recency_window_days: number;
  readonly outbound_authority_count_per_quarter: CountRange;
  readonly dilutor_refresh_quarter_days: number;
  readonly banned_outbound_domains?: readonly string[];
  readonly banned_outbound_domains_path?: string;
};

export type NetworkConfig = {
  readonly network_id: string;
  readonly dilutor_count_range: { readonly min: number; readonly max: number };
  readonly drip_cadence: DripCadenceConfig;
};

export type LedgerSite = {
  readonly site_id: string;
  readonly site_type: string;
  readonly current_state: string;
  readonly domain: null | { readonly name: string };
  readonly drip_state: DripState;
  readonly drip_last_run_ts: string | null;
  readonly last_updated_at: string;
};

export type LedgerPhaseLogEntry = {
  readonly phase: string;
  readonly site_id: string | null;
  readonly status: string;
  readonly output_hash: string;
};

// The ledger's drip_history item: one entry per handed-off full site per run.
// suggestions.internal_link_pairs items are "<source_page_id>-><target_page_id>".
export type DripHistoryItem = {
  readonly site_id: string;
  readonly published_at: string;
  readonly artifact_path: string;
  readonly suggested_at?: string;
  readonly suggestions?: {
    readonly refresh_page_ids?: readonly string[];
    readonly internal_link_pairs?: readonly string[];
    readonly dilutor_replace_urls?: readonly string[];
  };
  readonly notes: string;
};

export type Ledger = {
  readonly _schema_version: string;
  readonly config_hash?: string;
  readonly network_id: string;
  readonly current_state: string;
  readonly updated_at: string;
  readonly sites: readonly LedgerSite[];
  readonly phase_log: readonly LedgerPhaseLogEntry[];
  readonly update_cycles?: readonly UpdateCycle[] | null;
  readonly drip_history?: readonly DripHistoryItem[] | null;
};

export type SourcedUrl = {
  readonly url: string;
  readonly title: string;
  readonly source_url: string;
  readonly rationale: string;
};

export type ProposalNewArticle = {
  readonly idea_id: string;
  readonly subject: string;
  readonly title: string;
  readonly slug: string;
  readonly page_kind: "article" | "blog_post";
  readonly group: string | null;
  readonly topic_tags: readonly string[];
  readonly rationale: string;
  readonly dilutor_fit: readonly SourcedUrl[];
};

export type ProposalRefresh = {
  readonly idea_id: string;
  readonly page_id: string;
  readonly angle: string;
  readonly rationale: string;
};

export type ProposalInternalLink = {
  readonly idea_id: string;
  readonly source_page_id: string;
  readonly target_page_id: string;
  readonly anchor_text_options: readonly string[];
  readonly topical_authority_rationale: string;
};

export type ProposalOutboundAuthority = {
  readonly idea_id: string;
  readonly source_page_id: string;
  readonly target_url: string;
  readonly anchor_text_options: readonly string[];
  readonly authority_rationale: string;
  readonly source_url: string;
};

export type ProposalDilutorRefresh = {
  readonly idea_id: string;
  readonly replace_url: string;
  readonly candidates: readonly SourcedUrl[];
  readonly rationale: string;
};

export type ProposalSite = {
  readonly site_id: string;
  readonly output_mode: OutputMode;
  readonly persona_id: string;
  readonly persona_schema_version: string;
  readonly paused_reason?: string;
  readonly halt_evidence?: string;
  readonly new_articles: readonly ProposalNewArticle[];
  readonly refresh_without_rewrite: readonly ProposalRefresh[];
  readonly internal_links: readonly ProposalInternalLink[];
  readonly outbound_authority_links: readonly ProposalOutboundAuthority[];
  readonly dilutor_refreshes: readonly ProposalDilutorRefresh[];
};

export type Proposal = {
  readonly _schema_version: string;
  readonly network_id: string;
  readonly generated_at: string;
  readonly producer: {
    readonly skill: string;
    readonly skill_version: string;
    readonly model_used: string;
  };
  readonly input_binding: {
    readonly config_hash: string;
    readonly ledger_updated_at: string;
  };
  readonly sites: readonly ProposalSite[];
};

export type Citation = {
  readonly url: string;
  readonly source_url: string;
};

export type RecencyEntry = {
  readonly key: string;
  readonly at: string;
};

export type SiteRecency = {
  readonly refresh: readonly RecencyEntry[];
  readonly internal_link: readonly RecencyEntry[];
  readonly dilutor_refresh: readonly RecencyEntry[];
};

export class DripCadenceError extends Error {
  constructor(readonly code: string, message: string) {
    super(`${code}: ${message}`);
  }
}

export const assert: (condition: boolean, code: string, message: string) => asserts condition = (condition, code, message) => {
  if (!condition) throw new DripCadenceError(code, message);
};

export const runTimestamp = (): string => {
  const fixtureNow = process.env.DRIP_CADENCE_FIXTURE_NOW;
  const value = fixtureNow === undefined ? new Date().toISOString() : fixtureNow;
  assert(!Number.isNaN(Date.parse(value)), "INVALID_INPUT", `DRIP_CADENCE_FIXTURE_NOW ${value}`);
  return value;
};

export const domainOf = (url: string): string => new URL(url).hostname.replace(/^www\./, "").toLowerCase();

export const classifySite = (site: LedgerSite): SiteClassification => {
  if (site.current_state === "halted") return "typed_empty";
  if ((site.current_state === "live" || site.current_state === "handed_off") && (site.drip_state === "pending" || site.drip_state === "active")) return "full";
  if ((site.current_state === "live" || site.current_state === "handed_off") && site.drip_state === "paused") return "typed_empty";
  return "skipped";
};

export const daysSince = (timestamp: string, now: string): number =>
  (Date.parse(now) - Date.parse(timestamp)) / (24 * 60 * 60 * 1000);

// Quarterly cadence is advisory in the proposal model: the proposal decides the
// work, the trigger only labels the run.
export const triggerReasonFor = (
  site: LedgerSite,
  personaContentHash: string,
  latestPersonaHashes: ReadonlyMap<string, string>,
  force: boolean,
  now: string,
  quarterLengthDays: number
): TriggerReason => {
  if (force) return "force_flag";
  const latestPersonaHash = latestPersonaHashes.get(site.site_id);
  if (latestPersonaHash !== undefined && latestPersonaHash !== personaContentHash) return "persona_content_changed";
  if (site.drip_state === "pending" || site.drip_last_run_ts === null) return "scheduled_quarterly";
  return daysSince(site.drip_last_run_ts, now) >= quarterLengthDays ? "scheduled_quarterly" : "manual_invocation";
};

export const resolveRunTrigger = (reasons: ReadonlySet<TriggerReason>): TriggerReason => {
  if (reasons.has("force_flag")) return "force_flag";
  if (reasons.has("persona_content_changed")) return "persona_content_changed";
  if (reasons.has("scheduled_quarterly")) return "scheduled_quarterly";
  return "manual_invocation";
};

// The ban policy source is the drip_cadence block's inline list or the legacy
// banned_outbound_domains_path file (relative to the repo root); siblings come
// from the ledger's site domains.
export const bannedOutboundDomains = (drip: DripCadenceConfig): readonly string[] => {
  const inline = drip.banned_outbound_domains;
  const legacyPath = drip.banned_outbound_domains_path;
  assert(!(inline !== undefined && legacyPath !== undefined), "INVALID_INPUT", "drip_cadence.banned_outbound_domains and drip_cadence.banned_outbound_domains_path are mutually exclusive");
  let domains: readonly string[];
  if (legacyPath !== undefined) {
    const resolved = resolve(repoRoot(), legacyPath);
    assert(existsSync(resolved), "MISSING_INPUT", resolved);
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(resolved, "utf8")) as unknown;
    } catch (error) {
      throw new DripCadenceError("INVALID_INPUT", `${resolved}: ${(error as Error).message}`);
    }
    assert(parsed !== null && typeof parsed === "object", "INVALID_INPUT", resolved);
    const entries = (parsed as { readonly domains?: unknown }).domains;
    assert(Array.isArray(entries) && entries.every((domain) => typeof domain === "string"), "INVALID_INPUT", resolved);
    domains = entries as readonly string[];
  } else {
    assert(inline !== undefined, "MISSING_INPUT", "drip_cadence.banned_outbound_domains or drip_cadence.banned_outbound_domains_path");
    domains = inline;
  }
  return [...new Set(domains.map((domain) => domain.toLowerCase()))];
};

export const ledgerSiblingDomains = (ledger: Ledger): readonly string[] =>
  [...new Set(ledger.sites.flatMap((site) =>
    site.domain === null || site.domain.name.length === 0 ? [] : [site.domain.name.toLowerCase()]
  ))];

export const configHashOf = (config: NetworkConfig): string => sha256(stableJsonForHash(config as never));

export const internalLinkKey = (sourcePageId: string, targetPageId: string): string => `${sourcePageId}->${targetPageId}`;

// D7: recency is the union of every committed update cycle (discarded cycles
// still count: recency is last-suggested, not applied) plus the ledger's
// drip_history for handed-off sites. Site bundle files are never a source.
export const recencyForSite = (ledger: Ledger, siteId: string): SiteRecency => {
  const refresh: RecencyEntry[] = [];
  const internal_link: RecencyEntry[] = [];
  const dilutor_refresh: RecencyEntry[] = [];
  for (const cycle of ledger.update_cycles ?? []) {
    for (const site of cycle.sites) {
      if (site.site_id !== siteId) continue;
      for (const { idea } of site.ideas) {
        if (idea.kind === "refresh") refresh.push({ key: idea.slug, at: cycle.opened_at });
        if (idea.kind === "internal_link") internal_link.push({ key: internalLinkKey(idea.slug, idea.target_slug), at: cycle.opened_at });
        if (idea.kind === "dilutor_refresh") dilutor_refresh.push({ key: idea.replace_url, at: cycle.opened_at });
      }
    }
  }
  for (const item of ledger.drip_history ?? []) {
    if (item.site_id !== siteId || item.suggested_at === undefined || item.suggestions === undefined) continue;
    for (const pageId of item.suggestions.refresh_page_ids ?? []) refresh.push({ key: pageId, at: item.suggested_at });
    for (const pair of item.suggestions.internal_link_pairs ?? []) internal_link.push({ key: pair, at: item.suggested_at });
    for (const url of item.suggestions.dilutor_replace_urls ?? []) dilutor_refresh.push({ key: url, at: item.suggested_at });
  }
  return { refresh, internal_link, dilutor_refresh };
};

export const withinWindow = (entries: readonly RecencyEntry[], now: string, days: number): ReadonlySet<string> =>
  new Set(entries.filter((entry) => daysSince(entry.at, now) < days).map((entry) => entry.key));

export const readCitations = (path: string): readonly Citation[] => {
  assert(existsSync(path), "MISSING_INPUT", path);
  const parsed = JSON.parse(readFileSync(path, "utf8")) as { readonly citations?: readonly { readonly url?: unknown; readonly source_url?: unknown }[] };
  assert(Array.isArray(parsed.citations), "MISSING_INPUT", `${path}: citations array missing`);
  return parsed.citations.map((entry, index) => {
    assert(typeof entry.url === "string" && typeof entry.source_url === "string", "MISSING_INPUT", `${path}: citations[${index}] needs url and source_url`);
    return { url: entry.url, source_url: entry.source_url };
  });
};

type ProposalValidator = ((data: unknown) => boolean) & { errors?: { instancePath?: string; message?: string }[] | null };

let proposalValidatorCache: ProposalValidator | null = null;

const proposalValidator = (): ProposalValidator => {
  if (proposalValidatorCache === null) {
    const schemaPath = fileURLToPath(new URL("../data/drip-proposal.schema.json", import.meta.url));
    const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as object;
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    proposalValidatorCache = ajv.compile(schema) as ProposalValidator;
  }
  return proposalValidatorCache;
};

export const loadProposal = (path: string): { readonly proposal: Proposal; readonly sha256: string } => {
  assert(existsSync(path), "MISSING_INPUT", path);
  const text = readFileSync(path, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (error) {
    throw new DripCadenceError("PROPOSAL_INVALID", `${path}: ${(error as Error).message}`);
  }
  const validate = proposalValidator();
  if (!validate(parsed)) {
    const first = validate.errors?.[0];
    throw new DripCadenceError("PROPOSAL_INVALID", `${path}: ${first?.instancePath ?? "(root)"}: ${first?.message ?? "schema violation"}`);
  }
  return { proposal: parsed as Proposal, sha256: sha256(text) };
};

// D1 (dilutor-cadence-admission): the URLs each ledger site already carries,
// read from <site>/04-content/dilutors.json. An absent file contributes
// nothing; an unreadable or invalid one propagates the loader's
// ArtifactLoadStop, the same rule network-plan.ts ships.
export const readDilutorCarriers = (networkId: string, ledger: Ledger): Map<string, Set<string>> => {
  const carriers = new Map<string, Set<string>>();
  for (const site of ledger.sites) {
    const file = resolve(siteArtifactRoot(networkId, site.site_id), "04-content", "dilutors.json");
    if (!existsSync(file)) continue;
    carriers.set(site.site_id, dilutorsUrlSet(loadDilutors(file)));
  }
  return carriers;
};

// One projected tally per run: saved carriers plus pending dilutor_refresh
// candidates in open cycles. The engine refuses to run while a cycle is open,
// so pending reservations are empty at validation; passing the cycles keeps
// one input contract for every caller.
export const dilutorAdmissionTally = (networkId: string, ledger: Ledger): DilutorTally => {
  const savedFiles = [...readDilutorCarriers(networkId, ledger)].map(([site_id, urls]) => ({ site_id, urls }));
  return projectedDilutorTally({ savedFiles, cycles: ledger.update_cycles ?? [] });
};

export type DilutorCapContext = {
  readonly carriedBySite: Map<string, Set<string>>;
  readonly overCapTargetsBySite: Map<string, string[]>;
  readonly remainingAdmissions: Map<string, number>;
};

// The producer context's dilutor view, derived by the same rule functions the
// engine validates with: each site's carried URLs, the over-cap URLs it
// carries as a non-keeper (deployed carriers keep first, then config order,
// first cap keep), and the remaining new-site admissions per carried URL.
export const dilutorCapContext = async (networkId: string, ledger: Ledger): Promise<DilutorCapContext> => {
  const carriedBySite = readDilutorCarriers(networkId, ledger);
  const tally = projectedDilutorTally({
    savedFiles: [...carriedBySite].map(([site_id, urls]) => ({ site_id, urls })),
    cycles: ledger.update_cycles ?? []
  });
  const overCapEntries = [...tally].filter(([, carriers]) => carriers.size > DILUTOR_MAX_SITES_PER_URL);
  const overCapTargetsBySite = new Map<string, string[]>(ledger.sites.map((site) => [site.site_id, []]));
  if (overCapEntries.length > 0) {
    const deployed = await deployedSiteIds(networkId, ledger, ledger);
    const configOrder = ledger.sites.map((site) => site.site_id);
    for (const [url, carriers] of overCapEntries) {
      const keepers = new Set(dilutorKeepers(carriers, deployed, configOrder));
      for (const [siteId, carried] of carriedBySite) {
        if (carried.has(url) && !keepers.has(siteId)) overCapTargetsBySite.get(siteId)!.push(url);
      }
    }
  }
  const remainingAdmissions = new Map<string, number>(
    [...tally].map(([url, carriers]) => [url, Math.max(0, DILUTOR_MAX_SITES_PER_URL - carriers.size)])
  );
  return { carriedBySite, overCapTargetsBySite, remainingAdmissions };
};
