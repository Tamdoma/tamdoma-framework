import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createAhrefsRestClient } from "../libraries/ahrefs-rest";
import { runOperation } from "../run-ahrefs";
import { installAhrefsFetchMock, jsonResponse, RecordedRequest } from "./_helpers/ahrefs-rest-mock";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const requests: RecordedRequest[] = [];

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
    target_site_tokens: { location_tokens: ["us"] },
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
  globalThis.fetch = async (): Promise<Response> => new Response("{", { status: 200 });
  await expect(client.anchors("https://fixture.test/")).rejects.toThrow("API_ERROR: status=200");
});

test("missing API key uses the shared MISSING_ENV halt", () => {
  delete process.env.AHREFS_API_KEY;
  expect(() => createAhrefsRestClient()).toThrow("MISSING_ENV");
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

test("runner records absent cost headers as manifest warnings", async () => {
  const root = mkdtempSync(join(tmpdir(), "ahrefs-cost-warning-"));
  try {
    const manifestPath = manifestFor(root);
    installAhrefsFetchMock(requests, (url) =>
      url.includes("anchors")
        ? jsonResponse({ rows: [{ anchor: "repair", links_to_target: 4, refdomains: 3 }] })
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
      competitors: [{ competitor_slug: "broken-test", host: "broken.test", registrable_domain: "broken.test", source_clusters: [] }],
    }, null, 2)}\n`, "utf8");
    installAhrefsFetchMock(requests, (url) => {
      if (url.includes("anchors")) return jsonResponse({ rows: [{ anchor: "repair" }] }, "1");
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
        ? jsonResponse({ rows: [{ position: 1, title: "missing url" }] }, "2")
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
    const clusteredAnchorsPath = join(root, "clusters.json");
    writeFileSync(clusteredAnchorsPath, `${JSON.stringify([
      { anchor: "repair service", bucket: "exact-match", cluster_id: "repair", refdomains: 30, links_to_target: 10 },
    ], null, 2)}\n`, "utf8");
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      competitors: Array<{ competitor_slug: string; source_clusters: object[] }>;
      discovery: { exclusions: object[]; discovery_cap: number };
      pulls: Array<{ endpoint: string; cost: number }>;
      quota_cost: number;
    };
    expect(manifest.competitors).toHaveLength(1);
    expect(manifest.competitors[0].competitor_slug).toBe("acme-test");
    expect(manifest.competitors[0].source_clusters).toHaveLength(2);
    expect(manifest.discovery.exclusions).toHaveLength(1);
    expect(manifest.discovery.discovery_cap).toBe(15);
    expect(manifest.quota_cost).toBe(2);
    expect(manifest.pulls).toContainEqual({ endpoint: "analysis/competitor-discovery@cluster:repair", cost: 2 });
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
        ? jsonResponse({ rows: [{ position: 1, url: "https://override.test/service", title: "override" }] }, "2")
        : undefined);
    await runOperation("competitor-discovery", manifestPath, ["--manifest", manifestPath, "--clustered-anchors-json", clusteredAnchorsPath]);
    const updated = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      discovery: { exclusions: Array<{ matched_filter_rule: string; filter_source: string }> };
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
        ? jsonResponse({ rows: [{ position: 1, url: "https://www.acme.co.uk/service", title: "Acme" }] }, "2")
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
