import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runOperation } from "../run-ahrefs-pull";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

type MockRoute = (url: string) => Response | undefined;

type LimitsFixture = {
  units_limit_api_key: number | null;
  units_usage_api_key: number;
  units_limit_workspace: number | null;
  units_usage_workspace: number | null;
};

const defaultLimits: LimitsFixture = {
  units_limit_api_key: 5000,
  units_usage_api_key: 0,
  units_limit_workspace: null,
  units_usage_workspace: null,
};

const jsonResponse = (body: object, cost?: string, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: cost === undefined ? {} : { "x-api-units-cost-total-actual": cost },
  });

const installFetchMock = (route?: MockRoute): void => {
  const fetchMock = async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    const routed = route?.(url);
    if (routed !== undefined) return routed;
    if (url.includes("limits-and-usage")) return jsonResponse({ limits_and_usage: defaultLimits }, "1");
    if (url.includes("domain-rating")) return jsonResponse({ domain_rating: { domain_rating: 0, ahrefs_rank: 0 } }, "50");
    if (url.includes("backlinks-stats")) return jsonResponse({ metrics: { live_refdomains: 0, live: 0 } }, "50");
    if (url.includes("/site-explorer/metrics")) return jsonResponse({ metrics: { org_keywords: 0, org_traffic: 0, org_cost: 0 } }, "50");
    if (url.includes("organic-keywords")) {
      return jsonResponse({ keywords: [{ keyword: "repair service", best_position: 4, volume: 900, keyword_difficulty: 17, sum_traffic: 120 }] }, "100");
    }
    if (url.includes("organic-competitors")) {
      return jsonResponse({ competitors: [{ competitor_domain: "rival.test", keywords_common: 44, share: 0.2 }] }, "50");
    }
    if (url.includes("matching-terms")) {
      return jsonResponse({ keywords: [{ keyword: "boiler repair", volume: 700, difficulty: 9, cpc: 120, traffic_potential: 850 }] }, "100");
    }
    return jsonResponse({ error: "missing route" }, undefined, 500);
  };
  globalThis.fetch = Object.assign(fetchMock, { preconnect: originalFetch.preconnect });
};

const writeSourceChoice = (runPath: string, selectedSource: string): void => {
  writeFileSync(join(runPath, "source-choice.json"), `${JSON.stringify({
    selected_source: selectedSource,
    selected_at: "2026-07-07T09:00:00Z",
    ahrefs_key_status: selectedSource === "ahrefs" ? "present" : "absent",
    reason: "fixture",
    capabilities_line: `ahrefs: ${selectedSource === "ahrefs" ? "present" : "absent"} · gsc: absent · web: present`,
  }, null, 2)}\n`, "utf8");
};

beforeEach(() => {
  process.env = { ...originalEnv, AHREFS_API_KEY: "ahrefs-journey-secret" };
  installFetchMock();
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
});

test("runner fails closed when source-choice.json is absent", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-missing-choice-"));
  try {
    await expect(runOperation("authority-snapshot", runPath, ["--target", "https://fixture.test/"]))
      .rejects.toThrow("SOURCE_CHOICE_MISSING");
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("runner refuses to pull when the operator recorded web-search", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-web-search-"));
  try {
    writeSourceChoice(runPath, "web-search");
    await expect(runOperation("authority-snapshot", runPath, ["--target", "https://fixture.test/"]))
      .rejects.toThrow("SOURCE_CHOICE_NOT_AHREFS");
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("runner halts when remaining quota is below the projected need", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-quota-"));
  try {
    writeSourceChoice(runPath, "ahrefs");
    installFetchMock((url) =>
      url.includes("limits-and-usage")
        ? jsonResponse({ limits_and_usage: { ...defaultLimits, units_limit_api_key: 10 } }, "1")
        : undefined);
    await expect(runOperation("authority-snapshot", runPath, ["--target", "https://fixture.test/"]))
      .rejects.toThrow("AHREFS_QUOTA_BELOW_PROJECTED_NEED");
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("runner accepts an unlimited quota state", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-unlimited-"));
  try {
    writeSourceChoice(runPath, "ahrefs");
    installFetchMock((url) => url.includes("limits-and-usage")
      ? jsonResponse({ limits_and_usage: {
        units_limit_api_key: null,
        units_usage_api_key: 0,
        units_limit_workspace: null,
        units_usage_workspace: null,
      } }, "1")
      : undefined);
    await runOperation("keyword-surfaces", runPath, ["--keywords", "boiler repair", "--date", "2026-07-07"]);
    const surfaces = JSON.parse(readFileSync(join(runPath, "ahrefs", "keyword-surfaces.json"), "utf8")) as { matching_terms: object[] };
    expect(surfaces.matching_terms).toHaveLength(1);
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("keyword pull honors the API-key cap and 3200-unit projection", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-key-quota-"));
  try {
    writeSourceChoice(runPath, "ahrefs");
    installFetchMock((url) =>
      url.includes("limits-and-usage")
        ? jsonResponse({
          limits_and_usage: {
            units_limit_workspace: 10_000,
            units_usage_workspace: 1_000,
            units_limit_api_key: 4_000,
            units_usage_api_key: 1_000,
          },
        }, "1")
        : undefined);
    await expect(runOperation("keyword-surfaces", runPath, ["--keywords", "boiler repair"]))
      .rejects.toThrow("remaining=3000; projected=3200; operation=keyword-surfaces");
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("keyword pull uses a finite API-key cap when the workspace limit is null", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-null-workspace-quota-"));
  try {
    writeSourceChoice(runPath, "ahrefs");
    installFetchMock((url) =>
      url.includes("limits-and-usage")
        ? jsonResponse({
          limits_and_usage: {
            units_limit_workspace: null,
            units_usage_workspace: 250,
            units_limit_api_key: 4_000,
            units_usage_api_key: 1_000,
          },
        }, "1")
        : undefined);
    await expect(runOperation("keyword-surfaces", runPath, ["--keywords", "boiler repair"]))
      .rejects.toThrow("remaining=3000; projected=3200; operation=keyword-surfaces");
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("runner halts when a finite workspace limit has null usage", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-null-workspace-usage-"));
  try {
    writeSourceChoice(runPath, "ahrefs");
    installFetchMock((url) =>
      url.includes("limits-and-usage")
        ? jsonResponse({
          limits_and_usage: {
            units_limit_workspace: 10_000,
            units_usage_workspace: null,
            units_limit_api_key: 4_000,
            units_usage_api_key: 1_000,
          },
        }, "1")
        : undefined);
    await expect(runOperation("authority-snapshot", runPath, ["--target", "https://fixture.test/"]))
      .rejects.toThrow("units_usage_workspace must be a number when units_limit_workspace is numeric");
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("missing API key surfaces the shared MISSING_ENV halt", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-missing-env-"));
  try {
    writeSourceChoice(runPath, "ahrefs");
    delete process.env.AHREFS_API_KEY;
    await expect(runOperation("authority-snapshot", runPath, ["--target", "https://fixture.test/"]))
      .rejects.toThrow("MISSING_ENV");
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("authority-snapshot writes provenance-stamped rows with measured zeros and appends the pull log", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-authority-"));
  try {
    writeSourceChoice(runPath, "ahrefs");
    await runOperation("authority-snapshot", runPath, ["--target", "https://fixture.test/", "--date", "2026-07-07"]);
    const snapshot = JSON.parse(readFileSync(join(runPath, "ahrefs", "authority-snapshot.json"), "utf8")) as {
      authority: Array<Record<string, unknown>>;
      organic_keywords: Array<Record<string, unknown>>;
      organic_competitors: Array<Record<string, unknown>>;
    };
    expect(snapshot.authority[0]).toMatchObject({
      domain_rating: 0,
      live_refdomains: 0,
      org_keywords: 0,
      kind: "direct",
      source: "ahrefs",
      date: "2026-07-07",
    });
    expect(snapshot.organic_keywords[0]).toMatchObject({
      keyword: "repair service",
      keyword_difficulty: 17,
      kd: 17,
      kd_source_field: "keyword_difficulty",
      kind: "direct",
      source: "ahrefs",
      date: "2026-07-07",
    });
    expect(snapshot.organic_competitors[0]).toMatchObject({ competitor_domain: "rival.test", kind: "direct" });
    const pullLog = JSON.parse(readFileSync(join(runPath, "ahrefs", "pull-log.json"), "utf8")) as Array<Record<string, unknown>>;
    expect(pullLog).toEqual([{
      operation: "authority-snapshot",
      date: "2026-07-07",
      projected_units: 300,
      actual_units: 300,
    }]);
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("keyword-surfaces normalizes kd from difficulty and appends to an existing pull log", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-keywords-"));
  try {
    writeSourceChoice(runPath, "ahrefs");
    await runOperation("authority-snapshot", runPath, ["--target", "https://fixture.test/", "--date", "2026-07-07"]);
    await runOperation("keyword-surfaces", runPath, ["--keywords", "boiler repair, boiler service", "--date", "2026-07-07"]);
    const surfaces = JSON.parse(readFileSync(join(runPath, "ahrefs", "keyword-surfaces.json"), "utf8")) as {
      seed_keywords: string[];
      matching_terms: Array<Record<string, unknown>>;
    };
    expect(surfaces.seed_keywords).toEqual(["boiler repair", "boiler service"]);
    expect(surfaces.matching_terms[0]).toMatchObject({
      keyword: "boiler repair",
      difficulty: 9,
      kd: 9,
      kd_source_field: "difficulty",
      kind: "direct",
      source: "ahrefs",
      date: "2026-07-07",
    });
    const pullLog = JSON.parse(readFileSync(join(runPath, "ahrefs", "pull-log.json"), "utf8")) as Array<{ operation: string; projected_units: number; actual_units: number | null }>;
    expect(pullLog.map((entry) => entry.operation)).toEqual(["authority-snapshot", "keyword-surfaces"]);
    expect(pullLog[1]).toMatchObject({ projected_units: 3200, actual_units: 100 });
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});

test("keyword-surfaces records cost warnings when the cost header is absent", async () => {
  const runPath = mkdtempSync(join(tmpdir(), "ahrefs-pull-cost-warning-"));
  try {
    writeSourceChoice(runPath, "ahrefs");
    installFetchMock((url) =>
      url.includes("matching-terms")
        ? jsonResponse({ keywords: [{ keyword: "boiler repair", volume: 700, difficulty: 9 }] })
        : undefined);
    await runOperation("keyword-surfaces", runPath, ["--keywords", "boiler repair", "--date", "2026-07-07"]);
    const pullLog = JSON.parse(readFileSync(join(runPath, "ahrefs", "pull-log.json"), "utf8")) as Array<Record<string, unknown>>;
    expect(pullLog[0]).toMatchObject({
      actual_units: null,
      cost_warnings: ["missing x-api-units-cost-total-actual"],
    });
  } finally {
    rmSync(runPath, { recursive: true, force: true });
  }
});
