import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_COMPETITOR_PULL_CAP, projectAhrefsRunCost } from "../libraries/ahrefs-cost";
import { createAhrefsRestClient } from "../libraries/ahrefs-pull";
import { runOperation } from "../run-ahrefs";
import { installAhrefsFetchMock, jsonResponse, RecordedRequest } from "./_helpers/ahrefs-rest-mock";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const requests: RecordedRequest[] = [];

type SerpExclusion = {
  candidate_host: string;
  registrable_domain: string;
  source_cluster_id: string;
  serp_rank_at_discovery: number;
  matched_filter_rule: string;
  filter_source: string;
};

const manifestFor = (root: string): string => {
  const runRoot = join(root, "seo", "fixture.test", "backlink-pulls", "run-1");
  mkdirSync(join(runRoot, "raw"), { recursive: true });
  const manifestPath = join(runRoot, "manifest.json");
  writeFileSync(manifestPath, `${JSON.stringify({
    run_id: "run-1",
    site_slug: "fixture.test",
    target_url: "https://fixture.test/",
    input_source: "ahrefs-api",
    quota_cost: null,
    target_site_tokens: { location_tokens: ["local repair"] },
  }, null, 2)}\n`, "utf8");
  return manifestPath;
};

beforeEach(() => {
  process.env = { ...originalEnv, AHREFS_API_KEY: "ahrefs-secret" };
  requests.length = 0;
  installAhrefsFetchMock(requests);
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
});

test("Ahrefs REST resolves the key once and redacts error bodies", async () => {
  const client = createAhrefsRestClient(0);
  const result = await client.anchors("https://fixture.test/");
  expect(result.costUnits).toBe(3);
  expect(requests[0].authorization).toBe("Bearer ahrefs-secret");
  installAhrefsFetchMock(requests, () => jsonResponse({ error: "ahrefs-secret" }, undefined, 500));
  await expect(client.backlinks("https://fixture.test/")).rejects.toThrow("<redacted>");
});

test("Ahrefs REST malformed success JSON halts API_ERROR", async () => {
  const client = createAhrefsRestClient(0);
  const malformedFetch = async (): Promise<Response> => new Response("{", { status: 200 });
  globalThis.fetch = Object.assign(malformedFetch, { preconnect: originalFetch.preconnect });
  await expect(client.anchors("https://fixture.test/")).rejects.toThrow("API_ERROR: status=200");
});

test("missing API key uses the shared MISSING_ENV halt", () => {
  delete process.env.AHREFS_API_KEY;
  expect(() => createAhrefsRestClient()).toThrow("MISSING_ENV");
});

test("credentials doctor halts below the quota threshold", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-credentials-quota-"));
  try {
    const manifestPath = manifestFor(root);
    installAhrefsFetchMock(requests, (url) => url.includes("limits-and-usage")
      ? jsonResponse({ limits_and_usage: {
        units_limit_api_key: 40,
        units_usage_api_key: 0,
        units_limit_workspace: null,
        units_usage_workspace: null,
      } })
      : undefined);
    await expect(runOperation("credentials-doctor", manifestPath, ["--manifest", manifestPath, "--min-quota-threshold", "50"]))
      .rejects.toThrow("QUOTA_BELOW_THRESHOLD");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("credentials doctor accepts unlimited quota", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-credentials-unlimited-"));
  try {
    const manifestPath = manifestFor(root);
    installAhrefsFetchMock(requests, (url) => url.includes("limits-and-usage")
      ? jsonResponse({ limits_and_usage: {
        units_limit_api_key: null,
        units_usage_api_key: 0,
        units_limit_workspace: null,
        units_usage_workspace: null,
      } })
      : undefined);
    await runOperation("credentials-doctor", manifestPath, ["--manifest", manifestPath, "--min-quota-threshold", "50"]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { preflight_doctor_notes: string };
    expect(manifest.preflight_doctor_notes).toBe("quota=unlimited; threshold=50; mode=ahrefs-api");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("credentials doctor rejects the legacy limits envelope", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-credentials-legacy-"));
  try {
    const manifestPath = manifestFor(root);
    installAhrefsFetchMock(requests, (url) => url.includes("limits-and-usage")
      ? jsonResponse({ rows: [{ remaining_units: 100 }] })
      : undefined);
    await expect(runOperation("credentials-doctor", manifestPath, ["--manifest", manifestPath, "--min-quota-threshold", "50"]))
      .rejects.toThrow("expected object member 'limits_and_usage'; actual top-level keys: rows");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner writes target CSV and manifest quota line items", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-runner-"));
  try {
    const manifestPath = manifestFor(root);
    await runOperation("anchors", manifestPath, ["--manifest", manifestPath]);
    const anchorsCsv = readFileSync(join(root, "seo", "fixture.test", "backlink-pulls", "run-1", "raw", "anchors.csv"), "utf8");
    expect(anchorsCsv).toContain("anchor,links_to_target,refdomains,refpages");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { quota_cost: number; pulls: Array<{ endpoint: string; cost: number }> };
    expect(manifest.quota_cost).toBe(3);
    expect(manifest.pulls).toContainEqual({ endpoint: "data/ahrefs-anchors-pull", cost: 3 });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Ahrefs REST builds bounded target and competitor profile params", async () => {
  const client = createAhrefsRestClient(0);
  await client.anchors("https://fixture.test/", "target");
  let url = new URL(requests[0].url);
  expect(url.searchParams.get("limit")).toBe("50");
  expect(url.searchParams.get("order_by")).toBe("refdomains:desc");

  requests.length = 0;
  await client.anchors("competitor.test", "competitor");
  url = new URL(requests[0].url);
  expect(url.searchParams.get("limit")).toBe("25");
  expect(url.searchParams.get("order_by")).toBe("refdomains:desc");

  requests.length = 0;
  await client.referringDomains("https://fixture.test/", "target");
  url = new URL(requests[0].url);
  expect(url.searchParams.get("limit")).toBe("50");
  expect(url.searchParams.get("order_by")).toBe("domain_rating:asc");
  expect(url.searchParams.get("select")).toContain("traffic_domain");

  requests.length = 0;
  await client.referringDomains("competitor.test", "competitor");
  url = new URL(requests[0].url);
  expect(url.searchParams.get("limit")).toBe("25");
  expect(url.searchParams.get("order_by")).toBe("domain_rating:desc");
  expect(url.searchParams.get("select")).not.toContain("traffic_domain");

  requests.length = 0;
  const targetResult = await client.backlinks("https://fixture.test/", "target");
  expect(targetResult.costUnits).toBe(14);
  const targetUrls = requests.map((request) => new URL(request.url));
  expect(targetUrls).toHaveLength(2);
  expect(targetUrls[0].searchParams.get("limit")).toBe("80");
  expect(targetUrls[0].searchParams.get("aggregation")).toBe("all");
  expect(targetUrls[0].searchParams.get("order_by")).toBe("domain_rating_source:asc");
  expect(targetUrls[0].searchParams.has("where")).toBe(false);
  expect(targetUrls[1].searchParams.get("limit")).toBe("40");
  expect(targetUrls[1].searchParams.get("aggregation")).toBe("1_per_domain");
  expect(targetUrls[1].searchParams.get("order_by")).toBe("domain_rating_source:desc");

  requests.length = 0;
  await client.backlinks("competitor.test", "competitor");
  const competitorUrl = new URL(requests[0].url);
  const competitorSelect = competitorUrl.searchParams.get("select") ?? "";
  expect(competitorUrl.searchParams.get("limit")).toBe("40");
  expect(competitorUrl.searchParams.get("aggregation")).toBe("1_per_domain");
  expect(competitorSelect).not.toContain("traffic");
  expect(competitorSelect).not.toContain("snippet_left");
  expect(competitorSelect).not.toContain("snippet_right");
});

test("Ahrefs REST SERP overview uses v3 contract and filters organic positions", async () => {
  installAhrefsFetchMock(requests, (url) =>
    url.includes("serp-overview")
      ? jsonResponse({ positions: [
        { position: 1, url: "https://paid.test/ad", type: ["paid"] },
        { position: 2, url: "https://organic.test/service", type: ["organic"] },
      ] }, "4")
      : undefined);
  const client = createAhrefsRestClient(0);
  const result = await client.serpOverview("repair service", "us");
  const url = new URL(requests[0].url);
  expect(url.pathname).toBe("/v3/serp-overview/serp-overview");
  expect(url.searchParams.get("keyword")).toBe("repair service");
  expect(url.searchParams.get("country")).toBe("us");
  expect(url.searchParams.get("select")).toBe("position,url,type");
  expect(url.searchParams.get("top_positions")).toBe("3");
  expect(url.searchParams.has("limit")).toBe(false);
  expect(result.rows).toEqual([{ position: 2, url: "https://organic.test/service" }]);
  expect(result.costUnits).toBe(4);
});

test("runner records profile bound hits in the manifest", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-bound-hit-"));
  try {
    const manifestPath = manifestFor(root);
    installAhrefsFetchMock(requests, (url) =>
      url.includes("anchors")
        ? jsonResponse({ anchors: Array.from({ length: 50 }, (_, index) => ({ anchor: `anchor-${index}`, links_to_target: index + 1, refdomains: 1 })) }, "50")
        : undefined);
    await runOperation("anchors", manifestPath, ["--manifest", manifestPath]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      pull_bounds: Array<{ query_id: string; endpoint: string; scope: string; row_count: number; row_cap: number; endpoint_line_item: string }>;
    };
    expect(manifest.pull_bounds).toEqual([
      {
        query_id: "target-anchors-authority",
        endpoint: "anchors",
        scope: "target",
        row_count: 50,
        row_cap: 50,
        endpoint_line_item: "data/ahrefs-anchors-pull",
      },
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner projects cost without resolving Ahrefs credentials", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-project-cost-"));
  try {
    const manifestPath = manifestFor(root);
    delete process.env.AHREFS_API_KEY;
    await runOperation("project-cost", manifestPath, ["--manifest", manifestPath]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      projected_quota_cost: number;
      projected_pulls: Array<{ query_id: string; request_count: number; projected_cost: number }>;
      discovery: { competitor_pull_cap: number; discovery_cap: number };
      cost_reconciliation: { projected_quota_cost: number; actual_quota_cost: number; variance: number; status: string };
    };
    expect(manifest.projected_quota_cost).toBe(7665);
    expect(manifest.projected_quota_cost).toBe(projectAhrefsRunCost(DEFAULT_COMPETITOR_PULL_CAP).projected_quota_cost);
    expect(manifest.projected_pulls).toContainEqual(expect.objectContaining({
      query_id: "competitor-discovery-serp-overview",
      request_count: 5,
      projected_cost: 250,
    }));
    expect(manifest.projected_pulls.length).toBeGreaterThan(0);
    expect(manifest.discovery.competitor_pull_cap).toBe(DEFAULT_COMPETITOR_PULL_CAP);
    expect(manifest.discovery.discovery_cap).toBe(15);
    expect(manifest.cost_reconciliation).toEqual({
      projected_quota_cost: manifest.projected_quota_cost,
      actual_quota_cost: 0,
      variance: -manifest.projected_quota_cost,
      status: "within_projection",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner reconciles actual cost against projection", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-reconcile-"));
  try {
    const manifestPath = manifestFor(root);
    await runOperation("project-cost", manifestPath, ["--manifest", manifestPath]);
    await runOperation("anchors", manifestPath, ["--manifest", manifestPath]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      projected_quota_cost: number;
      quota_cost: number;
      cost_reconciliation: { projected_quota_cost: number; actual_quota_cost: number; variance: number; status: string };
    };
    expect(manifest.quota_cost).toBe(3);
    expect(manifest.cost_reconciliation).toEqual({
      projected_quota_cost: manifest.projected_quota_cost,
      actual_quota_cost: 3,
      variance: 3 - manifest.projected_quota_cost,
      status: "within_projection",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner records absent cost headers as manifest warnings", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-cost-warning-"));
  try {
    const manifestPath = manifestFor(root);
    installAhrefsFetchMock(requests, (url) =>
      url.includes("anchors")
        ? jsonResponse({ anchors: [{ anchor: "repair", links_to_target: 4, refdomains: 3 }] })
        : undefined);
    await runOperation("anchors", manifestPath, ["--manifest", manifestPath]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      quota_cost: null;
      pulls: Array<{ endpoint: string; cost: number | null; cost_warning?: string }>;
    };
    expect(manifest.quota_cost).toBeNull();
    expect(manifest.pulls).toContainEqual({
      endpoint: "data/ahrefs-anchors-pull",
      cost: null,
      cost_warning: "missing x-api-units-cost-total-actual",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner records competitor failures without top-level halt", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-competitor-"));
  try {
    const manifestPath = manifestFor(root);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...manifest,
      competitors: [{ competitor_slug: "broken-test", host: "broken.test", registrable_domain: "broken.test", discovery_rank: 1, source_clusters: [] }],
    }, null, 2)}\n`, "utf8");
    installAhrefsFetchMock(requests, (url) => {
      if (url.includes("anchors")) return jsonResponse({ anchors: [{ anchor: "repair" }] }, "1");
      return jsonResponse({ error: "endpoint failed" }, undefined, 500);
    });
    await runOperation("competitor-pull", manifestPath, ["--manifest", manifestPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as { discovery: { realised_count: number; competitor_pull_failures: object[] } };
    expect(updated.discovery.realised_count).toBe(0);
    expect(updated.discovery.competitor_pull_failures).toHaveLength(2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner caps competitor pulls by discovery rank and records exclusions", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-competitor-cap-"));
  try {
    const manifestPath = manifestFor(root);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...manifest,
      discovery: { competitor_pull_cap: 2 },
      competitors: [
        { competitor_slug: "third-test", host: "third.test", registrable_domain: "third.test", discovery_rank: 3, source_clusters: [] },
        { competitor_slug: "first-test", host: "first.test", registrable_domain: "first.test", discovery_rank: 1, source_clusters: [] },
        { competitor_slug: "second-test", host: "second.test", registrable_domain: "second.test", discovery_rank: 2, source_clusters: [] },
      ],
    }, null, 2)}\n`, "utf8");
    await runOperation("competitor-pull", manifestPath, ["--manifest", manifestPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      discovery: { realised_count: number; pull_excluded: Array<{ competitor_slug: string; discovery_rank: number; reason: string }> };
      pulls: Array<{ endpoint: string; cost: number }>;
    };
    expect(updated.discovery.realised_count).toBe(2);
    expect(updated.discovery.pull_excluded).toEqual([
      { competitor_slug: "third-test", discovery_rank: 3, reason: "competitor_pull_cap" },
    ]);
    expect(updated.pulls.map((pull) => pull.endpoint)).not.toContain("data/ahrefs-anchors-pull@competitor:third-test");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("project-cost competitor pull cap option drives projection and later exclusions", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-setup-cap-"));
  try {
    const manifestPath = manifestFor(root);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...manifest,
      competitors: [
        { competitor_slug: "first-test", host: "first.test", registrable_domain: "first.test", discovery_rank: 1, source_clusters: [] },
        { competitor_slug: "second-test", host: "second.test", registrable_domain: "second.test", discovery_rank: 2, source_clusters: [] },
      ],
    }, null, 2)}\n`, "utf8");
    await runOperation("project-cost", manifestPath, ["--manifest", manifestPath, "--competitor-pull-cap", "1"]);
    await runOperation("competitor-pull", manifestPath, ["--manifest", manifestPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      projected_quota_cost: number;
      discovery: { competitor_pull_cap: number; realised_count: number; pull_excluded: Array<{ competitor_slug: string; discovery_rank: number; reason: string }> };
      pulls: Array<{ endpoint: string; cost: number }>;
    };
    expect(updated.projected_quota_cost).toBe(projectAhrefsRunCost(1).projected_quota_cost);
    expect(updated.discovery.competitor_pull_cap).toBe(1);
    expect(updated.discovery.realised_count).toBe(1);
    expect(updated.discovery.pull_excluded).toEqual([
      { competitor_slug: "second-test", discovery_rank: 2, reason: "competitor_pull_cap" },
    ]);
    expect(updated.pulls.map((pull) => pull.endpoint)).not.toContain("data/ahrefs-anchors-pull@competitor:second-test");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("segmented project-cost multiplies pull projection by active cohorts", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-segmented-project-cost-"));
  try {
    const manifestPath = manifestFor(root);
    await runOperation("project-cost", manifestPath, [
      "--manifest",
      manifestPath,
      "--competitor-pull-cap",
      "2",
      "--competitive-lines",
      "repair,inspection",
      "--serp-depth",
      "3",
    ]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      projected_quota_cost: number;
      discovery: { competitor_pull_cap: number; competitive_lines: string[]; serp_depth: number };
    };
    expect(manifest.projected_quota_cost).toBe(projectAhrefsRunCost(2, { active_cohort_count: 2, serp_sourced_cohort_count: 2, serp_depth: 3 }).projected_quota_cost);
    expect(manifest.discovery.competitor_pull_cap).toBe(2);
    expect(manifest.discovery.competitive_lines).toEqual(["repair", "inspection"]);
    expect(manifest.discovery.serp_depth).toBe(3);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("segmented project-cost excludes declared-only cohorts from SERP discovery projection", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-declared-project-cost-"));
  try {
    const manifestPath = manifestFor(root);
    await runOperation("project-cost", manifestPath, [
      "--manifest",
      manifestPath,
      "--competitor-pull-cap",
      "2",
      "--declared-competitors-json",
      JSON.stringify({ repair: [{ host: "https://local-repair.test/service" }] }),
    ]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      projected_quota_cost: number;
      projected_pulls: Array<{ query_id: string; request_count: number; projected_cost: number }>;
    };
    expect(manifest.projected_quota_cost).toBe(projectAhrefsRunCost(2, { active_cohort_count: 1, serp_sourced_cohort_count: 0, serp_depth: 3 }).projected_quota_cost);
    expect(manifest.projected_pulls.find((pull) => pull.query_id === "competitor-discovery-serp-overview")).toMatchObject({
      request_count: 0,
      projected_cost: 0,
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("segmented project-cost halts above max discovery units", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-max-discovery-units-"));
  try {
    const manifestPath = manifestFor(root);
    await expect(runOperation("project-cost", manifestPath, [
      "--manifest",
      manifestPath,
      "--competitive-lines",
      "repair,inspection",
      "--max-discovery-units",
      "1",
    ])).rejects.toThrow("DISCOVERY_UNITS_ABOVE_CEILING");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("segmented competitor pull applies the cap within each cohort", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-segmented-competitor-cap-"));
  try {
    const manifestPath = manifestFor(root);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...manifest,
      discovery: {
        competitor_pull_cap: 1,
        cohorts: {
          inspection: { cluster_id: "inspection", cohort_source: "operator", members: ["third-test", "fourth-test"] },
          repair: { cluster_id: "repair", cohort_source: "operator", members: ["first-test", "second-test"] },
        },
      },
      competitors: [
        { competitor_slug: "third-test", host: "third.test", registrable_domain: "third.test", discovery_rank: 3, source_clusters: [] },
        { competitor_slug: "first-test", host: "first.test", registrable_domain: "first.test", discovery_rank: 1, source_clusters: [] },
        { competitor_slug: "second-test", host: "second.test", registrable_domain: "second.test", discovery_rank: 2, source_clusters: [] },
        { competitor_slug: "fourth-test", host: "fourth.test", registrable_domain: "fourth.test", discovery_rank: 4, source_clusters: [] },
      ],
    }, null, 2)}\n`, "utf8");
    await runOperation("competitor-pull", manifestPath, ["--manifest", manifestPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      discovery: { realised_count: number; pull_excluded: Array<{ competitor_slug: string; discovery_rank: number; source_cluster_id?: string; reason: string }> };
      pulls: Array<{ endpoint: string; cost: number }>;
    };
    expect(updated.discovery.realised_count).toBe(2);
    expect(updated.discovery.pull_excluded).toEqual([
      { competitor_slug: "fourth-test", discovery_rank: 4, source_cluster_id: "inspection", reason: "competitor_pull_cap" },
      { competitor_slug: "second-test", discovery_rank: 2, source_cluster_id: "repair", reason: "competitor_pull_cap" },
    ]);
    expect(updated.pulls.map((pull) => pull.endpoint)).toContain("data/ahrefs-anchors-pull@competitor:first-test");
    expect(updated.pulls.map((pull) => pull.endpoint)).toContain("data/ahrefs-anchors-pull@competitor:third-test");
    expect(updated.pulls.map((pull) => pull.endpoint)).not.toContain("data/ahrefs-anchors-pull@competitor:second-test");
    expect(updated.pulls.map((pull) => pull.endpoint)).not.toContain("data/ahrefs-anchors-pull@competitor:fourth-test");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner halts API_ERROR for malformed SERP rows", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-discovery-malformed-"));
  try {
    const manifestPath = manifestFor(root);
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
    ], null, 2)}\n`, "utf8");
    installAhrefsFetchMock(requests, (url) =>
      url.includes("serp-overview")
        ? jsonResponse({ positions: [{ position: 1, type: ["organic"] }] }, "2")
        : undefined);
    await expect(runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]))
      .rejects.toThrow("API_ERROR: status=200");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner discovers competitors with self filtering and slug dedupe", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-discovery-"));
  try {
    const manifestPath = manifestFor(root);
    const baseManifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...baseManifest,
      discovery: { query_location: "Riverside" },
    }, null, 2)}\n`, "utf8");
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
    ], null, 2)}\n`, "utf8");
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      competitors: Array<{ competitor_slug: string; discovery_rank: number; source_clusters: object[] }>;
      discovery: { exclusions: object[]; discovery_cap: number; competitor_pull_cap: number };
      pulls: Array<{ endpoint: string; cost: number }>;
      quota_cost: number;
    };
    expect(manifest.competitors).toHaveLength(1);
    expect(manifest.competitors[0].competitor_slug).toBe("acme-test");
    expect(manifest.competitors[0].discovery_rank).toBe(1);
    expect(manifest.competitors[0].source_clusters).toHaveLength(2);
    expect(manifest.competitors[0].source_clusters[0]).toMatchObject({ queried_keyword: "repair service Riverside" });
    expect(manifest.discovery.exclusions).toHaveLength(1);
    expect(manifest.discovery.discovery_cap).toBe(15);
    expect(manifest.discovery.competitor_pull_cap).toBe(DEFAULT_COMPETITOR_PULL_CAP);
    expect(manifest.quota_cost).toBe(2);
    expect(manifest.pulls).toContainEqual({ endpoint: "analysis/competitor-discovery@cluster:repair", cost: 2 });
    const serpRequests = requests.filter((request) => request.url.includes("serp-overview"));
    const serpUrl = new URL(serpRequests[0].url);
    expect(serpUrl.searchParams.get("country")).toBe("us");
    expect(serpUrl.searchParams.get("keyword")).toBe("repair service Riverside");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner sends no SERP query for rows without cluster_id", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-discovery-unclustered-"));
  try {
    const manifestPath = manifestFor(root);
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
      { anchor: "mystery anchor", bucket: "exact-match", refdomains: 50, links_to_target: 40 },
      { anchor: "another stray", bucket: "exact-match", refdomains: 20, links_to_target: 15 },
    ], null, 2)}\n`, "utf8");
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const serpRequests = requests.filter((request) => request.url.includes("serp-overview"));
    expect(serpRequests).toHaveLength(1);
    const serpUrl = new URL(serpRequests[0].url);
    expect(serpUrl.searchParams.get("keyword")).not.toContain("undefined");
    expect(serpUrl.searchParams.get("keyword")).toBe("repair service local repair");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      pulls: Array<{ endpoint: string; cost: number }>;
    };
    expect(manifest.pulls.every((pull) => !pull.endpoint.includes("cluster:undefined"))).toBe(true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner falls back to location token when query location is absent", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-discovery-location-token-"));
  try {
    const manifestPath = manifestFor(root);
    const baseManifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...baseManifest,
      target_site_tokens: { location_tokens: ["Metro"] },
      discovery: { country: "us" },
    }, null, 2)}\n`, "utf8");
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
    ], null, 2)}\n`, "utf8");
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      competitors: Array<{ source_clusters: object[] }>;
    };
    expect(manifest.competitors[0].source_clusters[0]).toMatchObject({ queried_keyword: "repair service Metro" });
    const serpRequests = requests.filter((request) => request.url.includes("serp-overview"));
    const serpUrl = new URL(serpRequests[0].url);
    expect(serpUrl.searchParams.get("keyword")).toBe("repair service Metro");
    expect(serpUrl.searchParams.get("keyword")).not.toBe("repair service us");
    expect(serpUrl.searchParams.get("country")).toBe("us");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner persists declared competitor cohorts and skips SERP for declared lines", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-declared-cohorts-"));
  try {
    const manifestPath = manifestFor(root);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...manifest,
      discovery: {
        competitor_pull_cap: 1,
        declared_competitors: {
          repair: [
            { host: "https://local-repair.test/service" },
            { host: "https://local-repair.co.uk/service", registrable_domain: "local-repair.co.uk" },
          ],
        },
      },
    }, null, 2)}\n`, "utf8");
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
      { anchor: "inspection service", bucket: "exact-match", cluster_id: "inspection", refdomains: 20, links_to_target: 8 },
    ], null, 2)}\n`, "utf8");
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      competitors: Array<{ competitor_slug: string; source_clusters: object[] }>;
      discovery: { cohorts: Record<string, { cluster_id: string; cohort_source: string; members: string[]; queried_keyword?: string }> };
    };
    expect(requests.filter((request) => request.url.includes("serp-overview"))).toHaveLength(1);
    expect(updated.competitors.map((competitor) => competitor.competitor_slug)).toContain("local-repair-test");
    expect(updated.competitors.map((competitor) => competitor.competitor_slug)).toContain("local-repair-co-uk");
    expect(updated.discovery.cohorts.repair).toEqual({
      cluster_id: "repair",
      cohort_source: "operator",
      members: ["local-repair-test", "local-repair-co-uk"],
    });
    expect(Object.keys(updated.discovery.cohorts)).toEqual(["repair"]);
    await runOperation("competitor-pull", manifestPath, ["--manifest", manifestPath]);
    const pulled = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      discovery: { realised_count: number };
      pulls: Array<{ endpoint: string }>;
    };
    expect(pulled.discovery.realised_count).toBeLessThanOrEqual(1);
    expect(pulled.pulls.map((pull) => pull.endpoint)).not.toContain("data/ahrefs-anchors-pull@competitor:acme-test");
    expect(pulled.pulls.map((pull) => pull.endpoint)).not.toContain("data/ahrefs-anchors-pull@competitor:local-repair-co-uk");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner persists empty SERP cohort for targeted line outside selected clusters", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-empty-targeted-cohort-"));
  try {
    const manifestPath = manifestFor(root);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...manifest,
      discovery: { competitive_lines: ["emergency"] },
    }, null, 2)}\n`, "utf8");
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
    ], null, 2)}\n`, "utf8");
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      discovery: { cohorts: Record<string, { cluster_id: string; cohort_source: string; members: string[]; queried_keyword?: string }> };
    };
    expect(updated.discovery.cohorts).toEqual({
      emergency: { cluster_id: "emergency", cohort_source: "serp", members: [] },
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner records national-brand default filter exclusions", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-discovery-national-brand-"));
  try {
    const manifestPath = manifestFor(root);
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
    ], null, 2)}\n`, "utf8");
    installAhrefsFetchMock(requests, (url) =>
      url.includes("serp-overview")
        ? jsonResponse({ positions: [{ position: 1, url: "https://www.homedepot.com/services/repair", type: ["organic"] }] }, "2")
        : undefined);
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      discovery: { exclusions: SerpExclusion[] };
    };
    expect(updated.discovery.exclusions).toContainEqual({
      candidate_host: "homedepot.com",
      registrable_domain: "homedepot.com",
      source_cluster_id: "repair",
      serp_rank_at_discovery: 1,
      matched_filter_rule: "filter_national_brands",
      filter_source: "default",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner records override filter provenance", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-discovery-override-"));
  try {
    const manifestPath = manifestFor(root);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...manifest,
      filter_overrides: [{
        filter_id: "filter_domains",
        action: "extend",
        reason: "fixture",
        affected_patterns: ["override.test"],
        override_source: "manifest",
      }],
    }, null, 2)}\n`, "utf8");
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
    ], null, 2)}\n`, "utf8");
    installAhrefsFetchMock(requests, (url) =>
      url.includes("serp-overview")
        ? jsonResponse({ positions: [{ position: 1, url: "https://override.test/service", type: ["organic"] }] }, "2")
        : undefined);
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      discovery: { exclusions: SerpExclusion[] };
    };
    expect(updated.discovery.exclusions).toContainEqual({
      candidate_host: "override.test",
      registrable_domain: "override.test",
      source_cluster_id: "repair",
      serp_rank_at_discovery: 1,
      matched_filter_rule: "filter_domains",
      filter_source: "override",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("runner preserves notes and records multi-segment TLD discovery notes", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-discovery-notes-"));
  try {
    const manifestPath = manifestFor(root);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, object>;
    writeFileSync(manifestPath, `${JSON.stringify({
      ...manifest,
      discovery: { notes: ["existing note"] },
    }, null, 2)}\n`, "utf8");
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
    ], null, 2)}\n`, "utf8");
    installAhrefsFetchMock(requests, (url) =>
      url.includes("serp-overview")
        ? jsonResponse({ positions: [{ position: 1, url: "https://www.acme.co.uk/service", type: ["organic"] }] }, "2")
        : undefined);
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      discovery: { notes: string[] };
    };
    expect(updated.discovery.notes).toContain("existing note");
    expect(updated.discovery.notes).toContain("multi-segment-tld: acme.co.uk collapsed to co.uk; supply registrable_domain override if needed");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
