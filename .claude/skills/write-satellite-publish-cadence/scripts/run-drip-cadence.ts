#!/usr/bin/env bun

import { appendFileSync, existsSync, readFileSync } from "fs";
import { randomUUID } from "crypto";
import { resolve } from "path";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import { currentSnapshot } from "../../../workspaces/seo/satellite-network/lib/deployed-snapshot";
import { networkArtifactRoot, networkConfigPath, networkControlRoot, networkLedgerPath, networkProposalPath, siteArtifactRoot } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import type { CycleIdea, UpdateCycle, UpdateIdea } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import { updateNetworkLedger } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { pageBodySha256 } from "../../write-satellite-content/scripts/content-weaver-contract";
import { applyCadenceCommit } from "./cycle-commit";
import type { DripPatchEntry } from "./cycle-commit";
import {
  DripCadenceError,
  assert,
  bannedOutboundDomains,
  classifySite,
  configHashOf,
  dilutorAdmissionTally,
  domainOf,
  internalLinkKey,
  ledgerSiblingDomains,
  loadProposal,
  readCitations,
  recencyForSite,
  resolveRunTrigger,
  runTimestamp,
  triggerReasonFor,
  withinWindow
} from "./proposal-inputs";
import { admitDilutorUrls, maySiteTakeUrl } from "../../arch-plan-satellite-network/scripts/dilutor-contract";
import type { DilutorTally } from "../../arch-plan-satellite-network/scripts/dilutor-contract";
import type {
  Citation,
  DripCadenceConfig,
  DripHistoryItem,
  Ledger,
  LedgerSite,
  NetworkConfig,
  OutputMode,
  ProposalSite,
  SiteRecency,
  TriggerReason
} from "./proposal-inputs";

type Args = {
  readonly networkId: string;
  readonly dryRun: boolean;
  readonly apply: boolean;
  readonly force: boolean;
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

type PreparedSite = {
  readonly site: LedgerSite;
  readonly siteRoot: string;
  readonly classification: OutputMode;
  readonly persona: Persona;
  readonly sitemap: Sitemap;
};

type SiteRun = PreparedSite & { readonly entry: ProposalSite };

type DomainPolicy = {
  readonly banned: readonly string[];
  readonly siblings: readonly string[];
  readonly citations: ReadonlyMap<string, Citation>;
};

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

const ideaCount = (entry: ProposalSite): number =>
  entry.new_articles.length +
  entry.refresh_without_rewrite.length +
  entry.internal_links.length +
  entry.outbound_authority_links.length +
  entry.dilutor_refreshes.length;

// Domain policy first, then citation membership: a banned or sibling target is
// named as such even when it also sits outside the frozen citations.
const requireCitation = (url: string, siteId: string, policy: DomainPolicy): Citation => {
  const domain = domainOf(url);
  assert(!policy.banned.includes(domain), "BANNED_DOMAIN_TARGET", `${siteId}: ${url}`);
  assert(!policy.siblings.includes(domain), "SATELLITE_SIBLING_TARGET", `${siteId}: ${url}`);
  const citation = policy.citations.get(url);
  assert(citation !== undefined, "UNKNOWN_CANDIDATE", `${siteId}: ${url}`);
  return citation;
};

// D5 refusal order for one processed full site: membership and domain rules,
// recency windows, caps, title/slug uniqueness, then the appended dilutor_fit.
// Every consumed citation lands in `consumed` for the audit log.
const validateSiteEntry = (
  entry: ProposalSite,
  pagesById: ReadonlyMap<string, SitePage>,
  recency: SiteRecency,
  cadence: DripCadenceConfig,
  dilutorRange: NetworkConfig["dilutor_count_range"],
  policy: DomainPolicy,
  now: string,
  seenTitles: Set<string>,
  seenSlugs: Set<string>,
  consumed: Map<string, string>,
  dilutorTally: DilutorTally
): void => {
  const siteId = entry.site_id;
  const knownPage = (pageId: string): SitePage => {
    const page = pagesById.get(pageId);
    assert(page !== undefined, "PROPOSAL_PAGE_UNKNOWN", `${siteId}: ${pageId}`);
    return page;
  };
  for (const idea of entry.refresh_without_rewrite) knownPage(idea.page_id);
  for (const idea of entry.internal_links) {
    knownPage(idea.source_page_id);
    knownPage(idea.target_page_id);
    assert(idea.source_page_id !== idea.target_page_id, "SELF_TARGET_INTERNAL_LINK", `${siteId}: ${idea.source_page_id}`);
  }
  for (const idea of entry.outbound_authority_links) {
    knownPage(idea.source_page_id);
    const citation = requireCitation(idea.target_url, siteId, policy);
    consumed.set(citation.url, citation.source_url);
  }
  for (const idea of entry.dilutor_refreshes) {
    for (const candidate of idea.candidates) {
      const citation = requireCitation(candidate.url, siteId, policy);
      assert(candidate.url !== idea.replace_url, "SELF_REPLACEMENT_DILUTOR", `${siteId}: ${candidate.url}`);
      consumed.set(citation.url, citation.source_url);
    }
  }

  const recentRefresh = withinWindow(recency.refresh, now, cadence.refresh_cap_per_page_days);
  const recentInternalLink = withinWindow(recency.internal_link, now, cadence.internal_link_recency_window_days);
  const recentDilutor = withinWindow(recency.dilutor_refresh, now, cadence.dilutor_refresh_quarter_days);
  for (const idea of entry.refresh_without_rewrite) {
    assert(!recentRefresh.has(idea.page_id), "RECENCY_VIOLATION", `${siteId}: refresh ${idea.page_id} suggested within ${cadence.refresh_cap_per_page_days} days`);
  }
  for (const idea of entry.internal_links) {
    const key = internalLinkKey(idea.source_page_id, idea.target_page_id);
    assert(!recentInternalLink.has(key), "RECENCY_VIOLATION", `${siteId}: internal_link ${key} suggested within ${cadence.internal_link_recency_window_days} days`);
  }
  for (const idea of entry.dilutor_refreshes) {
    assert(!recentDilutor.has(idea.replace_url), "RECENCY_VIOLATION", `${siteId}: dilutor_refresh ${idea.replace_url} suggested within ${cadence.dilutor_refresh_quarter_days} days`);
  }

  assert(entry.new_articles.length <= cadence.new_article_count_per_quarter[1], "CAP_OVERFLOW", `${siteId}: new_articles`);
  assert(entry.internal_links.length <= cadence.internal_link_count_per_quarter[1], "CAP_OVERFLOW", `${siteId}: internal_links`);
  assert(entry.outbound_authority_links.length <= cadence.outbound_authority_count_per_quarter[1], "CAP_OVERFLOW", `${siteId}: outbound_authority_links`);

  for (const idea of entry.new_articles) {
    const foldedTitle = idea.title.trim().toLowerCase();
    assert(!seenTitles.has(foldedTitle), "TITLE_COLLISION", `${siteId}: ${idea.idea_id}: title ${idea.title}`);
    assert(!seenSlugs.has(idea.slug), "TITLE_COLLISION", `${siteId}: ${idea.idea_id}: slug ${idea.slug}`);
    seenTitles.add(foldedTitle);
    seenSlugs.add(idea.slug);
  }

  for (const idea of entry.new_articles) {
    const fitUrls = new Set<string>();
    assert(idea.dilutor_fit.length >= dilutorRange.min && idea.dilutor_fit.length <= dilutorRange.max, "CAP_OVERFLOW", `${siteId}: ${idea.idea_id}: dilutor_fit count ${idea.dilutor_fit.length} outside ${dilutorRange.min}..${dilutorRange.max}`);
    for (const fit of idea.dilutor_fit) {
      const citation = requireCitation(fit.url, siteId, policy);
      assert(!fitUrls.has(fit.url), "PROPOSAL_INVALID", `${siteId}: ${idea.idea_id}: duplicate dilutor_fit ${fit.url}`);
      assert(maySiteTakeUrl(dilutorTally, siteId, fit.url), "DILUTOR_SITE_CAP", `${siteId}: ${idea.idea_id}: ${fit.url}`);
      admitDilutorUrls(dilutorTally, siteId, [fit.url]);
      fitUrls.add(fit.url);
      consumed.set(citation.url, citation.source_url);
    }
  }
  for (const idea of entry.dilutor_refreshes) {
    const candidateUrls = new Set<string>();
    for (const candidate of idea.candidates) {
      assert(!candidateUrls.has(candidate.url), "PROPOSAL_INVALID", `${siteId}: ${idea.idea_id}: duplicate candidate ${candidate.url}`);
      assert(maySiteTakeUrl(dilutorTally, siteId, candidate.url), "DILUTOR_SITE_CAP", `${siteId}: ${idea.idea_id}: ${candidate.url}`);
      admitDilutorUrls(dilutorTally, siteId, [candidate.url]);
      candidateUrls.add(candidate.url);
    }
  }
};

// D6: proposal entry to cycle UpdateIdea. The appended dilutor_fit stays in the
// proposal file; the swap carries the recorded candidate URLs.
const cycleIdeas = (entry: ProposalSite, pagesById: ReadonlyMap<string, SitePage>): CycleIdea[] => {
  const bodyHash = (pageId: string): string => {
    const page = pagesById.get(pageId);
    assert(page !== undefined, "PROPOSAL_PAGE_UNKNOWN", `${entry.site_id}: ${pageId}`);
    return page.body_sha256;
  };
  const ideas: UpdateIdea[] = [];
  for (const idea of entry.new_articles) {
    if (idea.page_kind === "blog_post") {
      ideas.push({
        kind: "new_article",
        idea_id: idea.idea_id,
        subject: idea.subject,
        title: idea.title,
        slug: idea.slug,
        page_kind: "blog_post",
        group: null,
        rationale: idea.rationale
      });
      continue;
    }
    const group = idea.group;
    assert(group !== null && group.length > 0, "PROPOSAL_INVALID", `${entry.site_id}: ${idea.idea_id}: article group missing`);
    ideas.push({
      kind: "new_article",
      idea_id: idea.idea_id,
      subject: idea.subject,
      title: idea.title,
      slug: idea.slug,
      page_kind: "article",
      group,
      rationale: idea.rationale
    });
  }
  for (const idea of entry.refresh_without_rewrite) {
    ideas.push({
      kind: "refresh",
      idea_id: idea.idea_id,
      slug: idea.page_id,
      source_body_sha256: bodyHash(idea.page_id),
      angle: idea.angle,
      rationale: idea.rationale
    });
  }
  for (const idea of entry.internal_links) {
    ideas.push({
      kind: "internal_link",
      idea_id: idea.idea_id,
      slug: idea.source_page_id,
      source_body_sha256: bodyHash(idea.source_page_id),
      target_slug: idea.target_page_id,
      anchor_text_options: [...idea.anchor_text_options]
    });
  }
  for (const idea of entry.outbound_authority_links) {
    ideas.push({
      kind: "outbound_authority",
      idea_id: idea.idea_id,
      slug: idea.source_page_id,
      source_body_sha256: bodyHash(idea.source_page_id),
      target_url: idea.target_url,
      anchor_text_options: [...idea.anchor_text_options]
    });
  }
  for (const idea of entry.dilutor_refreshes) {
    ideas.push({
      kind: "dilutor_refresh",
      idea_id: idea.idea_id,
      replace_url: idea.replace_url,
      candidate_urls: idea.candidates.map((candidate) => candidate.url)
    });
  }
  return ideas.map((idea): CycleIdea => ({ idea, outcome: { status: "pending" }, planned_slug: null }));
};

// Handed-off full sites never join a cycle; their suggestion identities advance
// recency through the ledger's drip_history instead.
const dripHistoryItem = (entry: ProposalSite, proposalPath: string, startedAt: string, runId: string): DripHistoryItem => ({
  site_id: entry.site_id,
  published_at: startedAt,
  artifact_path: proposalPath,
  suggested_at: startedAt,
  suggestions: {
    refresh_page_ids: entry.refresh_without_rewrite.map((idea) => idea.page_id),
    internal_link_pairs: entry.internal_links.map((idea) => internalLinkKey(idea.source_page_id, idea.target_page_id)),
    dilutor_replace_urls: entry.dilutor_refreshes.map((idea) => idea.replace_url)
  },
  notes: runId
});

const main = async (): Promise<void> => {
  const args = parseArgs(process.argv.slice(2));
  const networkId = args.networkId;
  const controlRoot = networkControlRoot(networkId);
  const runId = randomUUID();
  const startedAt = runTimestamp();
  const config = readRequiredJson<NetworkConfig>(networkConfigPath(networkId), "network config");
  assert(config.network_id === networkId, "NETWORK_ID_MISMATCH", `config network_id ${config.network_id} != --network-id ${networkId}`);
  const ledgerPath = networkLedgerPath(networkId);
  const ledger = readRequiredJson<Ledger>(ledgerPath, "ledger");
  const isCycleLedger = ledger._schema_version === "0.4.0";
  // Frozen 0.3.0 ledgers accept no mutation; the read path (--dry-run) is unchanged.
  if (args.apply && !isCycleLedger) {
    throw new DripCadenceError("DRIP_APPLY_FROZEN_LEDGER", `ledger_version=${ledger._schema_version} --apply writes nothing on a frozen ledger`);
  }
  const configHash = configHashOf(config);
  if (isCycleLedger) {
    const openCycle = openCycleId(ledger);
    if (openCycle !== null) {
      throw new DripCadenceError("UPDATE_CYCLE_OPEN", `cycle=${openCycle}`);
    }
  }

  // D2: the one recorded producer output, at the canonical network path.
  const proposalPath = networkProposalPath(networkId);
  const loaded = loadProposal(proposalPath);
  const proposal = loaded.proposal;
  assert(proposal.network_id === config.network_id, "NETWORK_ID_MISMATCH", `proposal network_id ${proposal.network_id} != config ${config.network_id}`);
  assert(proposal.input_binding.config_hash === configHash, "PROPOSAL_BINDING_MISMATCH", `${proposalPath}: config_hash ${proposal.input_binding.config_hash} != ${configHash}`);
  assert(proposal.input_binding.ledger_updated_at === ledger.updated_at, "PROPOSAL_BINDING_MISMATCH", `${proposalPath}: ledger_updated_at ${proposal.input_binding.ledger_updated_at} != ${ledger.updated_at}`);

  const policy: DomainPolicy = {
    banned: bannedOutboundDomains(config.drip_cadence),
    siblings: ledgerSiblingDomains(ledger),
    citations: new Map(readCitations(resolve(networkArtifactRoot(networkId), "00-network", "citations.json")).map((citation) => [citation.url, citation]))
  };
  const logPath = resolve(controlRoot, "drip-cadence.log.jsonl");
  const latestPersonaHashes = readLatestPersonaHashes(logPath);

  // Titles and exact slugs seed from every readable sitemap in ledger order.
  // Processed sites require their sitemap; skipped sites contribute
  // opportunistically and a corrupt file contributes nothing.
  const seenTitles = new Set<string>();
  const seenSlugs = new Set<string>();
  const prepared: PreparedSite[] = [];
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
    personaHashes.push({ site_id: site.site_id, persona_content_hash: sha256(personaRaw), persona_schema_version: persona._schema_version });
    assert(existsSync(sitemapPath), "MISSING_INPUT", sitemapPath);
    const sitemap = opportunisticSitemap ?? readJson<Sitemap>(sitemapPath);
    if (classification === "full") {
      await assertPublishedPages(networkId, site.site_id, siteRoot, sitemap);
    }
    triggerReasons.add(
      classification === "full"
        ? triggerReasonFor(site, sha256(personaRaw), latestPersonaHashes, args.force, startedAt, config.drip_cadence.quarter_length_days)
        : (args.force ? "force_flag" : "manual_invocation")
    );
    prepared.push({ site, siteRoot, classification, persona, sitemap });
  }

  // D5 site set: the proposal covers exactly the engine-processed sites.
  const proposalSites = new Map(proposal.sites.map((site) => [site.site_id, site]));
  const runs: SiteRun[] = prepared.map((preparedSite) => {
    const entry = proposalSites.get(preparedSite.site.site_id);
    assert(entry !== undefined, "PROPOSAL_SITE_MISMATCH", `${preparedSite.site.site_id}: missing from proposal`);
    return { ...preparedSite, entry };
  });
  const processedIds = new Set(runs.map((run) => run.site.site_id));
  for (const siteId of proposalSites.keys()) {
    assert(processedIds.has(siteId), "PROPOSAL_SITE_MISMATCH", `${siteId}: not an engine-processed site`);
  }

  // The site-cap tally seeds once per run from every ledger site's saved
  // dilutors.json (plus pending refresh candidates, empty here since the
  // open-cycle gate ran above), then reserves each admitted URL in run order.
  const dilutorTally = dilutorAdmissionTally(networkId, ledger);
  const consumed = new Map<string, string>();
  const cycleMembers: { readonly run: SiteRun; readonly pagesById: ReadonlyMap<string, SitePage> }[] = [];
  const handedOffHistory: DripHistoryItem[] = [];
  const cadence = config.drip_cadence;
  for (const run of runs) {
    const { site, entry, persona, classification } = run;
    assert(entry.output_mode === classification, "PROPOSAL_SITE_MISMATCH", `${site.site_id}: output_mode ${entry.output_mode} != ${classification}`);
    assert(entry.persona_id === persona.persona_id, "PROPOSAL_PERSONA_MISMATCH", `${site.site_id}: persona_id ${entry.persona_id} != ${persona.persona_id}`);
    assert(entry.persona_schema_version === persona._schema_version, "PROPOSAL_PERSONA_MISMATCH", `${site.site_id}: persona_schema_version ${entry.persona_schema_version} != ${persona._schema_version}`);
    if (classification === "typed_empty") {
      assert(ideaCount(entry) === 0, "PROPOSAL_SITE_MISMATCH", `${site.site_id}: typed_empty carries ideas`);
      continue;
    }
    const domain = site.domain;
    assert(domain !== null && domain.name.length > 0, "MISSING_INPUT", ledgerPath);
    const pagesById = new Map(sitePages(run.siteRoot, domain.name, run.sitemap).map((page) => [page.page_id, page]));
    validateSiteEntry(entry, pagesById, recencyForSite(ledger, site.site_id), cadence, config.dilutor_count_range, policy, startedAt, seenTitles, seenSlugs, consumed, dilutorTally);
    if (site.current_state === "live" && ideaCount(entry) > 0) {
      cycleMembers.push({ run, pagesById });
    }
    if (site.current_state === "handed_off") {
      handedOffHistory.push(dripHistoryItem(entry, proposalPath, startedAt, runId));
    }
  }

  // D9: baseline agreement on --apply and --dry-run, cycle members only.
  const baselines = new Map<string, { readonly revision: string; readonly distTreeHash: string }>();
  if (isCycleLedger && (args.apply || args.dryRun)) {
    for (const { run } of cycleMembers) {
      baselines.set(run.site.site_id, await baselineFor(config.network_id, run.site.site_id, run.siteRoot, ledger));
    }
  }

  const liveFull = runs.filter((run) => run.classification === "full" && run.site.current_state === "live");
  const trigger = resolveRunTrigger(triggerReasons);
  const proposedLedgerPatch = liveFull.map((run) => ({
    site_id: run.site.site_id,
    drip_state: "active" as const,
    drip_last_run_ts: startedAt
  }));
  let finishedAt = new Date().toISOString();
  if (finishedAt === startedAt && proposedLedgerPatch.length > 0) {
    waitMs(1);
    finishedAt = new Date().toISOString();
  }
  // D10/D22: cycle_id equals run_id; null exactly when this run did not commit.
  const commits = isCycleLedger && args.apply && !args.dryRun && cycleMembers.length > 0;
  const cycleId = commits ? runId : null;
  const logEntry = {
    _schema_version: "1.0.0",
    run_id: runId,
    cycle_id: cycleId,
    titles_dropped_duplicate: 0,
    started_at: startedAt,
    finished_at: finishedAt,
    runtime_ms: Date.parse(finishedAt) - Date.parse(startedAt),
    network_id: config.network_id,
    trigger_reason: trigger,
    proposal_sha256: loaded.sha256,
    producer: proposal.producer,
    citation_sources: Object.fromEntries([...consumed.entries()].sort(([left], [right]) => left.localeCompare(right))),
    persona_hashes: personaHashes,
    sites_processed: runs.map((run) => run.site.site_id),
    sites_skipped: skipped,
    suggestions_emitted_per_class: {
      new_articles: runs.reduce((total, run) => total + run.entry.new_articles.length, 0),
      refresh_without_rewrite: runs.reduce((total, run) => total + run.entry.refresh_without_rewrite.length, 0),
      internal_links: runs.reduce((total, run) => total + run.entry.internal_links.length, 0),
      outbound_authority_links: runs.reduce((total, run) => total + run.entry.outbound_authority_links.length, 0),
      dilutor_refreshes: runs.reduce((total, run) => total + run.entry.dilutor_refreshes.length, 0)
    },
    proposed_ledger_patch: proposedLedgerPatch
  };

  if (args.dryRun) {
    console.log(JSON.stringify({ sites: runs.map((run) => run.entry), log_entry: logEntry }, null, 2));
    return;
  }

  if (commits) {
    // D6: one ledger update opens the cycle, stamps the live sites and appends
    // the handed-off history; any refusal above leaves every byte unchanged.
    const cycle: UpdateCycle = {
      cycle_id: runId,
      opened_at: startedAt,
      gate_intent: null,
      sites: cycleMembers.map(({ run, pagesById }) => {
        const baseline = baselines.get(run.site.site_id);
        assert(baseline !== undefined, "UPDATE_BASELINE_MISSING", run.site.site_id);
        return {
          site_id: run.site.site_id,
          suggestions_sha256: sha256(stableJsonForHash(run.entry as never)),
          baseline_revision: baseline.revision,
          baseline_dist_tree_hash: baseline.distTreeHash,
          ideas: cycleIdeas(run.entry, pagesById),
          state: "open" as const
        };
      })
    };
    const patch: DripPatchEntry[] = liveFull.map((run) => ({ site_id: run.site.site_id, drip_last_run_ts: startedAt }));
    await updateNetworkLedger(ledgerPath, (current) => applyCadenceCommit(current, cycle, patch, handedOffHistory));
  } else if (isCycleLedger && args.apply && handedOffHistory.length > 0) {
    await updateNetworkLedger(ledgerPath, (current) => {
      assert(current.updated_at === proposal.input_binding.ledger_updated_at, "PROPOSAL_BINDING_MISMATCH", `${proposalPath}: ledger changed before commit`);
      return {
        ...current,
        updated_at: startedAt,
        drip_history: [...((current.drip_history as readonly DripHistoryItem[] | null) ?? []), ...handedOffHistory]
      };
    });
  }
  appendFileSync(logPath, `${JSON.stringify(logEntry)}\n`);

  console.log(`network_id=${config.network_id} trigger_reason=${trigger} sites_processed=${runs.length} sites_skipped=${skipped.length} ledger_patches=${proposedLedgerPatch.length} cycle_id=${cycleId ?? "null"}`);
};

await main();
