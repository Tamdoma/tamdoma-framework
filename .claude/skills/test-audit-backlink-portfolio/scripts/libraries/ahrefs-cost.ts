export const REQUEST_MINIMUM = 50;
export const DEFAULT_COMPETITOR_PULL_CAP = 3;
export const DISCOVERY_SERP_REQUEST_CAP = 5;
export const DISCOVERY_CANDIDATE_CAP = 15;

export type PullScope = "target" | "competitor";
export type PullEndpoint = "anchors" | "backlinks" | "referring-domains";

export type QueryProfile = {
  query_id: string;
  endpoint: PullEndpoint;
  scope: PullScope;
  select: readonly string[];
  mode: "subdomains";
  limit: number;
  aggregation?: "all" | "1_per_domain";
  order_by?: string;
  where?: string;
  cost_fields: readonly string[];
};

export type ProjectedPull = {
  query_id: string;
  endpoint: string;
  scope: PullScope | "discovery";
  request_count: number;
  row_cap: number;
  per_row_cost: number;
  projected_cost: number;
};

export type PullBoundHit = {
  query_id: string;
  endpoint: PullEndpoint;
  scope: PullScope;
  row_count: number;
  row_cap: number;
};

export type CostProjection = {
  projected_quota_cost: number;
  projected_pulls: ProjectedPull[];
};

export type SegmentedDiscoveryProjection = {
  active_cohort_count: number;
  serp_sourced_cohort_count: number;
  serp_depth: number;
};

const fieldUnitCost: Record<string, number> = {
  traffic: 10,
  traffic_domain: 10,
};

const unique = (values: readonly string[]): string[] => [...new Set(values)];

const targetBacklinksSelect = [
  "url_from",
  "url_to",
  "anchor",
  "link_type",
  "is_nofollow",
  "is_ugc",
  "is_sponsored",
  "is_redirect",
  "is_dofollow",
  "is_spam",
  "domain_rating_source",
  "url_rating_source",
  "traffic",
  "first_seen_link",
  "last_visited",
  "last_seen",
  "snippet_left",
  "snippet_right",
] as const;

const competitorBacklinksSelect = [
  "url_from",
  "url_to",
  "anchor",
  "link_type",
  "is_nofollow",
  "is_ugc",
  "is_sponsored",
  "is_redirect",
  "is_dofollow",
  "is_spam",
  "domain_rating_source",
  "url_rating_source",
  "first_seen_link",
  "last_visited",
  "last_seen",
] as const;

const anchorsSelect = [
  "anchor",
  "links_to_target",
  "refdomains",
  "refpages",
  "dofollow_links",
  "top_domain_rating",
  "first_seen",
  "last_seen",
  "is_spam",
] as const;

const targetRefdomainsSelect = [
  "domain",
  "domain_rating",
  "links_to_target",
  "first_seen",
  "last_seen",
  "traffic_domain",
  "is_spam",
] as const;

const competitorRefdomainsSelect = [
  "domain",
  "domain_rating",
  "links_to_target",
  "first_seen",
  "last_seen",
  "is_spam",
] as const;

export const QUERY_PROFILES = {
  anchors: {
    target: [
      {
        query_id: "target-anchors-authority",
        endpoint: "anchors",
        scope: "target",
        select: anchorsSelect,
        mode: "subdomains",
        limit: 50,
        order_by: "refdomains:desc",
        cost_fields: anchorsSelect,
      },
    ],
    competitor: [
      {
        query_id: "competitor-anchors-authority",
        endpoint: "anchors",
        scope: "competitor",
        select: anchorsSelect,
        mode: "subdomains",
        limit: 25,
        order_by: "refdomains:desc",
        cost_fields: anchorsSelect,
      },
    ],
  },
  backlinks: {
    target: [
      {
        query_id: "target-backlinks-safety-tail",
        endpoint: "backlinks",
        scope: "target",
        select: targetBacklinksSelect,
        mode: "subdomains",
        aggregation: "all",
        limit: 80,
        order_by: "domain_rating_source:asc",
        cost_fields: targetBacklinksSelect,
      },
      {
        query_id: "target-backlinks-authority-context",
        endpoint: "backlinks",
        scope: "target",
        select: targetBacklinksSelect,
        mode: "subdomains",
        aggregation: "1_per_domain",
        limit: 40,
        order_by: "domain_rating_source:desc",
        cost_fields: targetBacklinksSelect,
      },
    ],
    competitor: [
      {
        query_id: "competitor-backlinks-domain-authority",
        endpoint: "backlinks",
        scope: "competitor",
        select: competitorBacklinksSelect,
        mode: "subdomains",
        aggregation: "1_per_domain",
        limit: 40,
        order_by: "domain_rating_source:desc",
        cost_fields: competitorBacklinksSelect,
      },
    ],
  },
  "referring-domains": {
    target: [
      {
        query_id: "target-refdomains-authority",
        endpoint: "referring-domains",
        scope: "target",
        select: targetRefdomainsSelect,
        mode: "subdomains",
        limit: 50,
        order_by: "domain_rating:asc",
        cost_fields: targetRefdomainsSelect,
      },
    ],
    competitor: [
      {
        query_id: "competitor-refdomains-authority",
        endpoint: "referring-domains",
        scope: "competitor",
        select: competitorRefdomainsSelect,
        mode: "subdomains",
        limit: 25,
        order_by: "domain_rating:desc",
        cost_fields: competitorRefdomainsSelect,
      },
    ],
  },
} as const satisfies Record<PullEndpoint, Record<PullScope, readonly QueryProfile[]>>;

export const queryProfilesFor = (endpoint: PullEndpoint, scope: PullScope): readonly QueryProfile[] =>
  QUERY_PROFILES[endpoint][scope];

export const fieldCost = (field: string): number => fieldUnitCost[field] ?? 1;

export const profilePerRowCost = (profile: QueryProfile): number =>
  unique(profile.cost_fields).reduce((sum, field) => sum + fieldCost(field), 0);

export const projectPullCost = (profile: QueryProfile): ProjectedPull => {
  const perRowCost = profilePerRowCost(profile);
  return {
    query_id: profile.query_id,
    endpoint: profile.endpoint,
    scope: profile.scope,
    request_count: 1,
    row_cap: profile.limit,
    per_row_cost: perRowCost,
    projected_cost: Math.max(REQUEST_MINIMUM, profile.limit * perRowCost),
  };
};

export const projectAhrefsRunCost = (
  competitorPullCap = DEFAULT_COMPETITOR_PULL_CAP,
  segmentedDiscovery?: SegmentedDiscoveryProjection,
): CostProjection => {
  const targetPulls = (Object.keys(QUERY_PROFILES) as PullEndpoint[])
    .flatMap((endpoint) => QUERY_PROFILES[endpoint].target.map(projectPullCost));
  const competitorRequestCount = segmentedDiscovery === undefined
    ? competitorPullCap
    : segmentedDiscovery.active_cohort_count * competitorPullCap;
  const competitorPulls = (Object.keys(QUERY_PROFILES) as PullEndpoint[])
    .flatMap((endpoint) => QUERY_PROFILES[endpoint].competitor.map(projectPullCost))
    .map((pull) => ({
      ...pull,
      request_count: competitorRequestCount,
      projected_cost: pull.projected_cost * competitorRequestCount,
    }));
  const discoveryRequestCount = segmentedDiscovery?.serp_sourced_cohort_count ?? DISCOVERY_SERP_REQUEST_CAP;
  const discoveryRowCap = segmentedDiscovery?.serp_depth ?? 3;
  const discoveryPerRowCost = segmentedDiscovery === undefined ? REQUEST_MINIMUM : 1;
  const discoveryPull: ProjectedPull = {
    query_id: "competitor-discovery-serp-overview",
    endpoint: "analysis/competitor-discovery",
    scope: "discovery",
    request_count: discoveryRequestCount,
    row_cap: discoveryRowCap,
    per_row_cost: discoveryPerRowCost,
    projected_cost: segmentedDiscovery === undefined
      ? discoveryRequestCount * REQUEST_MINIMUM
      : discoveryRequestCount * Math.max(REQUEST_MINIMUM, discoveryRowCap * discoveryPerRowCost),
  };
  const projectedPulls = [...targetPulls, discoveryPull, ...competitorPulls];
  return {
    projected_quota_cost: projectedPulls.reduce((sum, pull) => sum + pull.projected_cost, 0),
    projected_pulls: projectedPulls,
  };
};
