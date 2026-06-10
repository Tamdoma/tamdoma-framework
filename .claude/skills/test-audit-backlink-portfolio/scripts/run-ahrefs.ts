#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { DEFAULT_COMPETITOR_PULL_CAP, DISCOVERY_CANDIDATE_CAP, ProjectedPull, PullBoundHit, PullScope, projectAhrefsRunCost } from "./libraries/ahrefs-cost";
import { AhrefsHalt, AhrefsRestClient, AhrefsRow, AhrefsResult, createAhrefsRestClient, JsonValue } from "./libraries/ahrefs-rest";

type Operation =
  | "credentials-doctor"
  | "anchors"
  | "backlinks"
  | "referring-domains"
  | "competitor-pull"
  | "competitor-discovery"
  | "project-cost";

type PullEndpoint = "anchors" | "backlinks" | "referring-domains";

type Manifest = Record<string, JsonValue> & {
  run_id: string;
  site_slug: string;
  target_url: string;
  input_source: "ahrefs-api" | "user-csv";
  quota_cost?: number | null;
  pulls?: PullLineItem[];
  competitors?: DiscoveredCompetitor[];
  discovery?: DiscoveryState;
  projected_quota_cost?: number;
  projected_pulls?: ProjectedPull[];
  cost_reconciliation?: CostReconciliation;
  pull_bounds?: PullBoundHitRecord[];
  target_site_tokens?: TargetSiteTokens;
  filter_overrides?: FilterOverrideRecord[];
};

type PullLineItem = {
  endpoint: string;
  cost: number | null;
  cost_warning?: string;
};

type PullBoundHitRecord = PullBoundHit & {
  endpoint_line_item: string;
};

type CompetitorInvocationContext = {
  target_override: string;
  output_dir_override: string;
  pull_scope: PullScope;
};

type DiscoveredCompetitor = {
  competitor_slug: string;
  host: string;
  registrable_domain: string;
  discovery_rank: number;
  source_clusters: SourceCluster[];
};

type SourceCluster = {
  cluster_id: string;
  queried_keyword: string;
  serp_rank_at_discovery: number;
};

type SerpExclusionRecord = {
  candidate_host: string;
  registrable_domain: string;
  source_cluster_id: string;
  serp_rank_at_discovery: number;
  matched_filter_rule: string;
  filter_source: "default" | "override";
};

type FilterOverrideRecord = {
  filter_id: string;
  action: "disable" | "extend" | "remove_entry";
  reason: string;
  affected_patterns: string[];
  override_source: "manifest";
};

type FilterRuleId = "filter_self_and_subdomains" | "filter_domains" | "filter_aggregators";

type FilterRule = {
  pattern: string;
  matched_filter_rule: FilterRuleId;
  filter_source: "default" | "override";
};

type EffectiveFilters = {
  domains: FilterRule[];
  aggregators: FilterRule[];
  selfEnabled: boolean;
};

type DiscoveryState = {
  realised_count: number;
  discovery_cap: number;
  competitor_pull_cap?: number;
  exclusions?: SerpExclusionRecord[];
  competitor_pull_failures?: CompetitorPullFailure[];
  pull_excluded?: CompetitorPullExclusion[];
  notes?: string[];
  country?: string;
};

type CostReconciliation = {
  projected_quota_cost: number;
  actual_quota_cost: number;
  variance: number;
  status: "within_projection" | "over_projection";
};

type CompetitorPullExclusion = {
  competitor_slug: string;
  discovery_rank: number;
  reason: "competitor_pull_cap";
};

type CompetitorPullFailure = {
  competitor_slug: string;
  endpoint: string;
  halt_reason: string;
};

type TargetSiteTokens = {
  location_tokens?: string[];
};

type ClusteredAnchorRow = {
  anchor: string;
  bucket: string;
  cluster_id: string;
  refdomains: number;
  links_to_target?: number;
};

type PullContext = {
  manifestPath: string;
  manifest: Manifest;
  endpoint: PullEndpoint;
  competitorContext?: CompetitorInvocationContext;
};

class RunnerHalt extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(`${code}: ${message}`);
    this.name = "RunnerHalt";
    this.code = code;
  }
}

const endpointConfig: Record<PullEndpoint, { id: string; file: string; headers: string[] }> = {
  anchors: {
    id: "data/ahrefs-anchors-pull",
    file: "anchors.csv",
    headers: ["anchor", "links_to_target", "refdomains", "refpages", "dofollow_links", "top_domain_rating", "first_seen", "last_seen", "is_spam"],
  },
  backlinks: {
    id: "data/ahrefs-backlinks-pull",
    file: "backlinks.csv",
    headers: ["url_from", "url_to", "anchor", "link_type", "domain_rating_source", "url_rating_source", "first_seen_link", "last_visited", "is_dofollow", "url_from_domain", "is_nofollow", "is_ugc", "is_sponsored", "is_redirect", "is_spam", "traffic", "last_seen", "link_status", "snippet_left", "snippet_right"],
  },
  "referring-domains": {
    id: "data/ahrefs-referring-domains-pull",
    file: "referring-domains.csv",
    headers: ["domain", "domain_rating", "links_to_target", "first_seen", "last_seen", "traffic_domain", "is_spam"],
  },
};

const defaultFilterDomains = ["wikipedia.org", "en.wikipedia.org", "*.gov", "*.edu"];
const defaultAggregators = ["yelp.com", "bbb.org", "yellowpages.com", "manta.com", "thumbtack.com"];

const readJsonFile = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

const writeJsonAtomic = (path: string, value: JsonValue): void => {
  const tempPath = join(dirname(path), `.${basename(path)}.tmp`);
  writeFileSync(tempPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(tempPath, path);
};

const assertApiMode = (manifest: Manifest): void => {
  if (manifest.input_source !== "ahrefs-api") throw new RunnerHalt("INPUT_SOURCE_MISMATCH", "expected ahrefs-api");
};

const runRoot = (manifestPath: string): string => dirname(manifestPath);

const rawDir = (manifestPath: string): string => join(runRoot(manifestPath), "raw");

const csvEscape = (value: JsonValue | undefined): string => {
  const raw = value === undefined || value === null ? "" : String(value);
  return /[",\r\n]/.test(raw) ? `"${raw.replaceAll('"', '""')}"` : raw;
};

const hostFromUrl = (value: string): string => {
  const url = value.startsWith("http://") || value.startsWith("https://") ? new URL(value) : new URL(`https://${value}`);
  return url.hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
};

const rowValue = (row: AhrefsRow, header: string): JsonValue | undefined => {
  if (header === "url_from_domain" && row.url_from !== undefined) return hostFromUrl(String(row.url_from));
  if (header === "link_status" && row.link_status === undefined) return "live";
  return row[header];
};

const writeCsvAtomic = (path: string, headers: string[], rows: AhrefsRow[]): void => {
  const tempPath = join(dirname(path), `.${basename(path)}.tmp`);
  const body = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => csvEscape(rowValue(row, header))).join(",")),
  ].join("\n");
  writeFileSync(tempPath, `${body}\n`, "utf8");
  renameSync(tempPath, path);
};

const recordCost = (manifest: Manifest, endpoint: string, result: AhrefsResult<AhrefsRow>): void => {
  const lineItem: PullLineItem = {
    endpoint,
    cost: result.costUnits,
    ...(result.costWarning === undefined ? {} : { cost_warning: result.costWarning }),
  };
  manifest.pulls = [...(manifest.pulls ?? []), lineItem];
  if (result.costUnits !== null) {
    manifest.quota_cost = (manifest.quota_cost ?? 0) + result.costUnits;
  }
  if (result.boundHits !== undefined) {
    manifest.pull_bounds = [
      ...(manifest.pull_bounds ?? []),
      ...result.boundHits.map((boundHit) => ({ ...boundHit, endpoint_line_item: endpoint })),
    ];
  }
  updateCostReconciliation(manifest);
};

const updateCostReconciliation = (manifest: Manifest): void => {
  if (manifest.projected_quota_cost === undefined) return;
  const actualQuotaCost = manifest.quota_cost ?? 0;
  const variance = actualQuotaCost - manifest.projected_quota_cost;
  manifest.cost_reconciliation = {
    projected_quota_cost: manifest.projected_quota_cost,
    actual_quota_cost: actualQuotaCost,
    variance,
    status: variance > 0 ? "over_projection" : "within_projection",
  };
};

const pullEndpoint = async (client: AhrefsRestClient, context: PullContext): Promise<void> => {
  assertApiMode(context.manifest);
  const config = endpointConfig[context.endpoint];
  const target = context.competitorContext?.target_override ?? context.manifest.target_url;
  const outputDir = context.competitorContext?.output_dir_override ?? rawDir(context.manifestPath);
  const pullScope = context.competitorContext?.pull_scope ?? "target";
  if (!existsSync(outputDir)) throw new RunnerHalt("WORKSPACE_NOT_FOUND", outputDir);
  const result = await ({
    anchors: () => client.anchors(target, pullScope),
    backlinks: () => client.backlinks(target, pullScope),
    "referring-domains": () => client.referringDomains(target, pullScope),
  }[context.endpoint])();
  writeCsvAtomic(join(outputDir, config.file), config.headers, result.rows);
  const endpoint = context.competitorContext === undefined
    ? config.id
    : `${config.id}@competitor:${basename(outputDir)}`;
  recordCost(context.manifest, endpoint, result);
  writeJsonAtomic(context.manifestPath, context.manifest);
};

const remainingUnits = (rows: AhrefsRow[]): number => {
  const values = rows.flatMap((row) => Object.entries(row))
    .filter(([key]) => /remaining/i.test(key))
    .map(([, value]) => Number(value))
    .filter((value) => Number.isFinite(value));
  if (values.length === 0) throw new RunnerHalt("API_ERROR", "limits-and-usage response does not expose remaining units");
  return values[0];
};

const credentialsDoctor = async (client: AhrefsRestClient, manifestPath: string, minQuotaThreshold: number): Promise<void> => {
  const manifest = readJsonFile<Manifest>(manifestPath);
  assertApiMode(manifest);
  if (!Number.isFinite(minQuotaThreshold)) throw new RunnerHalt("MISSING_QUOTA_THRESHOLD", "min_quota_threshold is required for API mode");
  const result = await client.limitsAndUsage();
  const remaining = remainingUnits(result.rows);
  if (remaining < minQuotaThreshold) throw new RunnerHalt("QUOTA_BELOW_THRESHOLD", `remaining=${remaining}; threshold=${minQuotaThreshold}`);
  manifest.preflight_doctor_status = "ok";
  manifest.preflight_doctor_notes = `quota=${remaining}; threshold=${minQuotaThreshold}; mode=ahrefs-api`;
  writeJsonAtomic(manifestPath, manifest);
};

const projectCost = (manifestPath: string, competitorPullCapOverride?: number): void => {
  const manifest = readJsonFile<Manifest>(manifestPath);
  assertApiMode(manifest);
  const competitorPullCap = competitorPullCapOverride ?? manifest.discovery?.competitor_pull_cap ?? DEFAULT_COMPETITOR_PULL_CAP;
  const projection = projectAhrefsRunCost(competitorPullCap);
  manifest.projected_quota_cost = projection.projected_quota_cost;
  manifest.projected_pulls = projection.projected_pulls;
  manifest.discovery = {
    ...(manifest.discovery ?? { realised_count: 0, discovery_cap: DISCOVERY_CANDIDATE_CAP }),
    realised_count: manifest.discovery?.realised_count ?? 0,
    discovery_cap: manifest.discovery?.discovery_cap ?? DISCOVERY_CANDIDATE_CAP,
    competitor_pull_cap: competitorPullCap,
  };
  updateCostReconciliation(manifest);
  writeJsonAtomic(manifestPath, manifest);
};

const competitorPull = async (client: AhrefsRestClient, manifestPath: string): Promise<void> => {
  const manifest = readJsonFile<Manifest>(manifestPath);
  assertApiMode(manifest);
  const competitors = manifest.competitors ?? [];
  manifest.discovery = {
    ...(manifest.discovery ?? { discovery_cap: 15 }),
    realised_count: 0,
    discovery_cap: manifest.discovery?.discovery_cap ?? 15,
    competitor_pull_cap: manifest.discovery?.competitor_pull_cap ?? DEFAULT_COMPETITOR_PULL_CAP,
  };
  if (competitors.length === 0) {
    writeJsonAtomic(manifestPath, manifest);
    return;
  }
  const rankedCompetitors = [...competitors].sort((left, right) =>
    left.discovery_rank - right.discovery_rank || left.competitor_slug.localeCompare(right.competitor_slug));
  const selectedCompetitors = rankedCompetitors.slice(0, manifest.discovery.competitor_pull_cap);
  manifest.discovery.pull_excluded = rankedCompetitors.slice(manifest.discovery.competitor_pull_cap).map((competitor) => ({
    competitor_slug: competitor.competitor_slug,
    discovery_rank: competitor.discovery_rank,
    reason: "competitor_pull_cap",
  }));
  const failures = manifest.discovery.competitor_pull_failures ?? [];
  let realisedCount = 0;
  for (const competitor of selectedCompetitors) {
    const outputDir = join(rawDir(manifestPath), "competitors", competitor.competitor_slug);
    mkdirSync(outputDir, { recursive: true });
    const competitorContext: CompetitorInvocationContext = {
      target_override: competitor.host,
      output_dir_override: outputDir,
      pull_scope: "competitor",
    };
    let completedEndpoints = 0;
    for (const endpoint of ["anchors", "referring-domains", "backlinks"] as const) {
      try {
        await pullEndpoint(client, { manifestPath, manifest, endpoint, competitorContext });
        completedEndpoints += 1;
      } catch (error) {
        if (!(error instanceof AhrefsHalt || error instanceof RunnerHalt)) throw error;
        failures.push({
          competitor_slug: competitor.competitor_slug,
          endpoint: endpointConfig[endpoint].id,
          halt_reason: error.message,
        });
      }
    }
    if (completedEndpoints === 3) realisedCount += 1;
  }
  manifest.discovery.realised_count = realisedCount;
  manifest.discovery.competitor_pull_failures = failures;
  writeJsonAtomic(manifestPath, manifest);
};

const registrableDomain = (host: string): string => {
  const parts = host.split(".");
  return parts.slice(-2).join(".");
};

const slugForHost = (host: string): string =>
  registrableDomain(host).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const multiSegmentPublicSuffixLeadLabels = new Set(["ac", "co", "com", "gov", "net", "org"]);

const multiSegmentTldNote = (host: string, domain: string): string | undefined => {
  const parts = host.split(".");
  const leadLabel = domain.split(".")[0];
  if (parts.length <= 2 || !multiSegmentPublicSuffixLeadLabels.has(leadLabel)) return undefined;
  return `multi-segment-tld: ${host} collapsed to ${domain}; supply registrable_domain override if needed`;
};

const matchesPattern = (host: string, pattern: string): boolean =>
  pattern.startsWith("*.") ? host.endsWith(pattern.slice(1)) : host === pattern || host.endsWith(`.${pattern}`);

const filterRules = (patterns: string[], matched_filter_rule: FilterRuleId, filter_source: "default" | "override"): FilterRule[] =>
  patterns.map((pattern) => ({ pattern, matched_filter_rule, filter_source }));

const removeAffectedPatterns = (rules: FilterRule[], affectedPatterns: string[]): FilterRule[] =>
  rules.filter((rule) => !affectedPatterns.includes(rule.pattern));

const effectiveFilters = (manifest: Manifest): EffectiveFilters => {
  const filters: EffectiveFilters = {
    domains: filterRules(defaultFilterDomains, "filter_domains", "default"),
    aggregators: filterRules(defaultAggregators, "filter_aggregators", "default"),
    selfEnabled: true,
  };
  for (const override of manifest.filter_overrides ?? []) {
    if (override.filter_id === "filter_self_and_subdomains" && override.action === "disable") filters.selfEnabled = false;
    if (override.filter_id === "filter_domains" && override.action === "extend") {
      filters.domains.push(...filterRules(override.affected_patterns, "filter_domains", "override"));
    }
    if (override.filter_id === "filter_aggregators" && override.action === "extend") {
      filters.aggregators.push(...filterRules(override.affected_patterns, "filter_aggregators", "override"));
    }
    if (override.filter_id === "filter_domains" && override.action === "remove_entry") {
      filters.domains = removeAffectedPatterns(filters.domains, override.affected_patterns);
    }
    if (override.filter_id === "filter_aggregators" && override.action === "remove_entry") {
      filters.aggregators = removeAffectedPatterns(filters.aggregators, override.affected_patterns);
    }
  }
  return filters;
};

const groupedTopClusters = (rows: ClusteredAnchorRow[]): Array<{ cluster_id: string; queried_keyword: string; refdomains: number }> => {
  const groups = new Map<string, ClusteredAnchorRow[]>();
  for (const row of rows.filter((candidate) => ["exact-match", "exact_match"].includes(candidate.bucket))) {
    groups.set(row.cluster_id, [...(groups.get(row.cluster_id) ?? []), row]);
  }
  return [...groups.entries()]
    .map(([cluster_id, entries]) => ({
      cluster_id,
      queried_keyword: [...entries].sort((left, right) =>
        (right.links_to_target ?? 0) - (left.links_to_target ?? 0) || left.anchor.localeCompare(right.anchor),
      )[0].anchor,
      refdomains: entries.reduce((sum, row) => sum + row.refdomains, 0),
    }))
    .sort((left, right) => right.refdomains - left.refdomains || left.cluster_id.localeCompare(right.cluster_id))
    .slice(0, 5);
};

const competitorDiscovery = async (client: AhrefsRestClient, manifestPath: string, clusteredAnchorsPath: string): Promise<void> => {
  const manifest = readJsonFile<Manifest>(manifestPath);
  assertApiMode(manifest);
  const clusters = groupedTopClusters(readJsonFile<ClusteredAnchorRow[]>(clusteredAnchorsPath));
  const clusterOrder = clusters.reduce<Record<string, number>>(
    (record, cluster, index) => ({ ...record, [cluster.cluster_id]: index }),
    {},
  );
  const country = manifest.discovery?.country ?? manifest.target_site_tokens?.location_tokens?.[0] ?? "us";
  const filters = effectiveFilters(manifest);
  const competitors = new Map<string, DiscoveredCompetitor>();
  const exclusions: SerpExclusionRecord[] = [];
  const discoveryNotes = new Set(manifest.discovery?.notes ?? []);
  const targetDomain = registrableDomain(hostFromUrl(manifest.target_url));
  for (const cluster of clusters) {
    const result = await client.serpOverview(cluster.queried_keyword, country);
    recordCost(manifest, `analysis/competitor-discovery@cluster:${cluster.cluster_id}`, result);
    for (const row of result.rows) {
      const candidateHost = hostFromUrl(String(row.url));
      const candidateDomain = registrableDomain(candidateHost);
      const rank = Number(row.position ?? row.rank ?? 0);
      const matchedFilter = filters.selfEnabled && candidateDomain === targetDomain
        ? { matched_filter_rule: "filter_self_and_subdomains", filter_source: "default" } as const
        : [...filters.domains, ...filters.aggregators].find((rule) => matchesPattern(candidateHost, rule.pattern));
      if (matchedFilter !== undefined) {
        exclusions.push({
          candidate_host: candidateHost,
          registrable_domain: candidateDomain,
          source_cluster_id: cluster.cluster_id,
          serp_rank_at_discovery: rank,
          matched_filter_rule: matchedFilter.matched_filter_rule,
          filter_source: matchedFilter.filter_source,
        });
      } else {
        const note = multiSegmentTldNote(candidateHost, candidateDomain);
        if (note !== undefined) discoveryNotes.add(note);
        const competitorSlug = slugForHost(candidateHost);
        const sourceCluster = {
          cluster_id: cluster.cluster_id,
          queried_keyword: cluster.queried_keyword,
          serp_rank_at_discovery: rank,
        };
        const existing = competitors.get(competitorSlug);
        competitors.set(competitorSlug, existing === undefined
          ? { competitor_slug: competitorSlug, host: candidateDomain, registrable_domain: candidateDomain, discovery_rank: 0, source_clusters: [sourceCluster] }
          : { ...existing, source_clusters: [...existing.source_clusters, sourceCluster] });
      }
    }
  }
  manifest.competitors = [...competitors.values()]
    .map((competitor) => ({
      ...competitor,
      discovery_rank: Math.min(...competitor.source_clusters.map((cluster) =>
        (clusterOrder[cluster.cluster_id] * 100) + cluster.serp_rank_at_discovery)),
    }))
    .sort((left, right) => left.discovery_rank - right.discovery_rank || left.competitor_slug.localeCompare(right.competitor_slug))
    .map((competitor, index) => ({ ...competitor, discovery_rank: index + 1 }));
  manifest.discovery = {
    ...(manifest.discovery ?? {}),
    realised_count: 0,
    discovery_cap: DISCOVERY_CANDIDATE_CAP,
    competitor_pull_cap: manifest.discovery?.competitor_pull_cap ?? DEFAULT_COMPETITOR_PULL_CAP,
    exclusions,
    ...(
      discoveryNotes.size === 0
        ? {}
        : { notes: [...discoveryNotes] }
    ),
  };
  writeJsonAtomic(manifestPath, manifest);
};

const argValue = (args: string[], flag: string): string => {
  const index = args.indexOf(flag);
  if (index === -1 || args[index + 1] === undefined) throw new RunnerHalt("MISSING_INPUT", flag);
  return args[index + 1];
};

const optionalNonNegativeIntegerArg = (args: string[], flag: string): number | undefined => {
  const index = args.indexOf(flag);
  if (index === -1) return undefined;
  if (args[index + 1] === undefined) throw new RunnerHalt("MISSING_INPUT", flag);
  const value = Number(args[index + 1]);
  if (!Number.isInteger(value) || value < 0) throw new RunnerHalt("INVALID_INPUT", `${flag} must be a non-negative integer`);
  return value;
};

export const runOperation = async (
  operation: Operation,
  manifestPath: string,
  args: string[],
): Promise<void> => {
  if (operation === "project-cost") {
    projectCost(manifestPath, optionalNonNegativeIntegerArg(args, "--competitor-pull-cap"));
    return;
  }
  const client = createAhrefsRestClient();
  if (operation === "credentials-doctor") {
    await credentialsDoctor(client, manifestPath, Number(argValue(args, "--min-quota-threshold")));
    return;
  }
  if (operation === "competitor-pull") {
    await competitorPull(client, manifestPath);
    return;
  }
  if (operation === "competitor-discovery") {
    await competitorDiscovery(client, manifestPath, argValue(args, "--clustered-anchors-json"));
    return;
  }
  const manifest = readJsonFile<Manifest>(manifestPath);
  await pullEndpoint(client, { manifestPath, manifest, endpoint: operation });
};

const main = async (): Promise<void> => {
  const [, , operationRaw, ...args] = process.argv;
  const operation = operationRaw as Operation | undefined;
  if (operation === undefined || !["credentials-doctor", "anchors", "backlinks", "referring-domains", "competitor-pull", "competitor-discovery", "project-cost"].includes(operation)) {
    throw new RunnerHalt("MISSING_INPUT", "operation");
  }
  await runOperation(operation, argValue(args, "--manifest"), args);
  console.log(`ahrefs ${operation} ok`);
};

if (import.meta.main) {
  await main();
}
